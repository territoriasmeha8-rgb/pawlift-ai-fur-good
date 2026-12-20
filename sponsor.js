/* This starts with the original sample offers. All previews leave the donor ledger alone. */
let roundSession=null, sponsorInput={cap:50,gift:30,pool:15}
const sampleRows=()=>Round.source(seeds,Engine,trees)
const spPick=({cap,gift,pool})=>Round.select(sampleRows(),Engine,Q,cap,gift,pool)
const spNames=mask=>seeds.filter((c,i)=>mask&(1<<i)).map(c=>c[0]).join(', ')
const estimate=v=>rm((5*v/Q).toFixed(2))
function restoreRound(){
  const input=Round.parse(location.hash),plan=input&&spPick(input)
  if(!plan)return false
  roundSession={input,plan,closed:false}
  accounts=[];board=Round.layout(sampleRows(),plan.mask);board.forEach(addAccount)
  amount=input.gift||10;mode='now';ms=input.ms;tab='give'
  return true
}
function sponsorStudio(){
  const {cap,gift,pool}=sponsorInput
  const choices=(key,k,v,label)=>'<label for="'+key+'">'+label+'</label><select id="'+key+'">'+Array.from({length:key==='spCap'?17:11},(_,i)=>{
    const n=(i+k)*5
    return '<option value="'+n+'"'+(n===v?' selected':'')+'>'+(n?rm(n):L('No extra gift','Tiada derma tambahan'))+'</option>'
  }).join('')+'</select>'
  const who=sampleRows().map((c,i)=>'<button class="spPerson" data-a="pool'+i+'" aria-pressed="'+Boolean(pool&(1<<i))+'">'+pic(i,true)+
    '<span class="spBio"><b>'+c.name+'</b><small>'+rm(5*c.target)+L(' unlocks ',' membuka ')+rm(5*c.bonus)+' · '+c.hours+L('h','j')+'</small></span><span class="spMark">'+icon('check')+'</span></button>').join('')
  $('#main').innerHTML=intro(L('Sponsor  /  Fictional offers','Penaja  /  Tawaran rekaan'),L('Which bills would you back?','Bil mana yang anda pilih?'),L('Set a sponsor budget. PawLift compares all affordable offers to find the highest expected sponsor payout. This uses the four original bills.','Tetapkan bajet penaja. PawLift membandingkan gabungan dalam bajet untuk mencari anggaran bayaran tertinggi bagi empat bil asal.'))+
    '<div class="split spGrid"><article class="box" id="spOptions"><h3>'+L('Plan a matching round','Rancang pusingan tajaan')+'</h3>'+
    '<div class="spInputs"><div>'+choices('spCap',1,cap,L('Sponsor cap','Had penaja'))+'</div><div>'+choices('spGift',0,gift,L('One planned gift','Satu derma jangkaan'))+'</div></div>'+
    '<div class="variants spGift">'+[0,10,20,30].map(n=>btn('assume'+n,n?rm(n):L('None','Tiada'),'','aria-pressed="'+(gift===n)+'"')).join('')+'</div>'+
    '<p class="caption">'+L('Try no extra gift, then RM30. The forecast includes other donors in both cases.','Cuba tanpa derma tambahan, kemudian RM30. Kedua-dua ramalan mengambil kira penderma lain.')+'</p>'+
    '<div class="row section"><h3>'+L('Eligible offers','Tawaran yang layak')+'</h3>'+btn('spAll',pool===15?L('Clear','Kosongkan'):L('Select all','Pilih semua'),'link')+'</div><div class="spPeople">'+who+'</div></article>'+
    '<article class="box spResult" id="spResult" aria-live="polite" aria-atomic="true"></article></div>'+
    '<details class="box section spExplain"><summary>'+L('How does the recommendation work?','Bagaimana cadangan ini dibuat?')+'</summary><p class="prose section">'+
    L('Each selected offer needs its whole bonus reserved. For every affordable set, Most now splits the planned gift across those bills. The forest estimates how often other donors cover each remaining target. We choose the set with the highest expected sponsorship released by expiry. A different gift or later support can change the result. This measures use of the reserve. It cannot predict whether an offer attracts new donors.',
    'Setiap tawaran memerlukan peruntukan bonus penuh. Bagi setiap gabungan mengikut bajet, Maksimum kini mengagihkan derma jangkaan. Model menganggar peluang penderma lain mencapai setiap baki sasaran. Kami memilih gabungan dengan anggaran bayaran tajaan tertinggi sebelum luput. Derma atau sokongan lain boleh mengubah hasil. Analisis ini mengukur penggunaan peruntukan sahaja. Ia tidak meramal sama ada tawaran menarik penderma baharu.')+'</p></details>'
  updateSponsor()
}
function updateSponsor(){
  const {cap,gift,pool}=sponsorInput,el=$('#spResult'),q=spPick(sponsorInput)
  document.querySelectorAll('.spGift button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.a==='assume'+gift)))
  if(!q){
    el.innerHTML='<h3>'+L('No matching offer','Tiada tawaran sepadan')+'</h3><p class="sub">'+(!pool?L('Select at least one eligible bill.','Pilih sekurang-kurangnya satu bil.'):L('Raise the cap or include an offer that fits.','Naikkan had atau pilih tawaran dalam bajet.'))+'</p>'
    return
  }
  const hash=Round.hash({...sponsorInput,ms}),money=estimate(q.total)
  const chosen=seeds.map((s,i)=>q.mask&(1<<i)?'<div class="row spAward"><span class="flex">'+pic(i,true)+s[0]+'</span><strong>'+rm(s[7])+'</strong></div>':'').join('')
  el.innerHTML='<div class="row wrap"><div class="over">'+L('Suggested reserve','Cadangan dana')+'</div><span class="chip">'+q.feasible+L(' options',' pilihan')+'</span></div>'+
    '<h2>'+rm(q.reserved)+' '+L('of ','daripada ')+rm(cap)+'</h2><div class="spRail"><span style="width:'+100*q.reserved/cap+'%"></span></div>'+
    '<div class="caption">'+rm(cap-q.reserved)+L(' stays with the sponsor',' kekal dengan penaja')+'</div>'+chosen+
    '<div class="spMoney">'+kv(L('Unlocked by this gift','Dilepaskan oleh derma ini'),rm(q.immediate))+kv(L('Est. total by expiry','Anggaran sebelum luput'),money)+'</div>'+
    '<p class="caption">'+(gift?L('Without that gift, the same offers would release an estimated ','Tanpa derma itu, anggaran bayaran bagi tawaran sama ialah ')+estimate(q.alone)+'. ':L('No planned gift. Only other support is forecast. ','Tiada derma jangkaan. Hanya sokongan lain diramal. '))+
    (q.spent<gift?L('Only ','Hanya ')+rm(q.spent)+L(' of the gift fits. ',' daripada derma boleh digunakan. '):'')+L('Totals overlap.','Jumlah bertindih.')+'</p>'+
    '<a id="spOpen" class="cta primary" target="_blank" rel="noopener noreferrer" href="'+hash+'">'+L('Open donor demo','Buka demo penderma')+icon('arrow')+'</a>'+
    '<div class="spShare">'+btn('copyRound',L('Copy demo link','Salin pautan demo'),'link')+'<span id="copyResult" role="status"></span></div>'+
    '<p class="caption">'+L('Each link opens a fresh simulation. No shared balances or payments.','Setiap pautan membuka simulasi baharu. Tiada baki dikongsi atau bayaran sebenar.')+'</p>'
  const link=$('#spOpen')
  if(link&&/^https?:$/.test(location.protocol))link.href=location.origin+location.pathname+hash
}
async function copyRound(){
  const link=$('#spOpen'),msg=$('#copyResult')
  if(!link||!msg)return
  if(!/^https?:$/.test(location.protocol)){
    msg.textContent=L('Use the hosted demo to share.','Kongsi melalui demo dalam talian.');return
  }
  const url=location.origin+location.pathname+link.hash
  try{await navigator.clipboard.writeText(url);msg.textContent=L('Copied','Disalin')}
  catch{
    const field=document.createElement('input')
    field.readOnly=true;field.value=url;field.setAttribute('aria-label',L('Copy this demo link','Salin pautan demo ini'))
    msg.replaceChildren(field);field.focus();field.select()
  }
}
function sponsorBanner(){
  const {input,plan,closed}=roundSession,t=Impact.ledger(accounts)
  return '<div class="spBanner"><div><span class="tiny">'+icon('shield')+L('Sponsor demo','Demo tajaan')+' · '+(closed?L('Closed','Ditutup'):spNames(plan.mask))+'</span>'+
    '<strong>'+rm(plan.reserved)+L(' reserved from a ',' diperuntukkan daripada had ')+rm(input.cap)+L(' cap','')+'</strong>'+
    '<div class="caption">'+rm(t.paid)+L(' released',' dibayar')+' · '+rm(t.held)+L(' held',' disimpan')+' · '+rm(t.returned)+L(' returned',' dipulangkan')+'</div></div>'+
    (tab==='history'?(closed?'<span class="chip">'+L('Reconciled','Diselaraskan')+'</span>':btn('closeRound',L('End round','Tamatkan pusingan'),'outline')):btn('history',L('Sponsor report','Laporan penaja'),'outline'))+'</div>'
}
function closeRound(){
  if(!roundSession||roundSession.closed||tab!=='history')return
  const t=Impact.ledger(accounts)
  modal(L('End this demo round?','Tamatkan pusingan demo ini?'),'<p>'+L('Advance to the end of all deadlines with no further gifts. Return ','Tamatkan semua tempoh tanpa derma tambahan. Pulangkan ')+rm(t.held)+L(' to the sponsor and keep the existing receipts. No more gifts can be added to this round.',' kepada penaja dan simpan resit terdahulu. Tiada derma lanjut untuk pusingan ini.')+'</p>'+btn('settleRound',L('End and reconcile','Tamatkan dan selaraskan'),'cta primary')+btn('close',L('Keep open','Biarkan terbuka'),'cta'))
}
function settleRound(){
  if(!roundSession||roundSession.closed||tab!=='history'||!$('#dialog').open||!$('#dialog').querySelector('[data-a="settleRound"]'))return
  const accountsNext=Round.settle(accounts,roundSession.plan)
  const t=Impact.ledger(accountsNext)
  if(t.promised!==t.paid+t.returned||t.held)throw Error('Unbalanced round')
  accounts=accountsNext;roundSession.closed=true;serial++;offer=null
  board=board.map(c=>({...c,target:0,bonus:0,enabled:false}))
  $('#dialog').close();render();scrollTo(0,0)
}

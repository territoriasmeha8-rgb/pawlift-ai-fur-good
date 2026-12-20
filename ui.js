'use strict'
const $=s=>document.querySelector(s),Q=trees.length*10000
let ms=false,tab='give',amount=30,mode='now',edit=0,logs=[],board,serial=0,offer=null,toastId,observer
const L=(en,bm)=>ms?bm:en, rm=n=>'RM'+n, pct=n=>Math.round(n*100)+'%'
const icons={
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 gift:'<path d="M4 12h16v9H4zM2 7h20v5H2zm10 0v14M12 7C2 8 6-4 12 7c6-11 10 1 0 0z"/>',
 shield:'<path d="M12 2 4 5v6q0 7 8 11 8-4 8-11V5ZM8.5 12l2.5 2.5 5-6"/>',
 pin:'<path d="M19 10q0 4-7 12Q5 14 5 10a7 7 0 1 1 14 0"/><circle cx="12" cy="10" r="2"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.1"/>',
 star:'<path d="m10 4 2.4 6.5L19 13l-6.6 2.3L10 22l-2.3-6.7L1 13l6.7-2.5L10 4zm9-2v6m-3-3h6"/>'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>'
const mark='<svg aria-hidden="true" viewBox="0 0 44 44"><rect x="1" y="1" width="42" height="42" rx="15" fill="#643eab"/><g fill="#ffda88"><ellipse cx="10.6" cy="19" rx="3.3" ry="4.6" transform="rotate(-18 10.6 19)"/><ellipse cx="18.4" cy="12.9" rx="3.4" ry="4.7"/><ellipse cx="27.2" cy="13.2" rx="3.4" ry="4.7"/><ellipse cx="34.2" cy="20" rx="3.1" ry="4.4" transform="rotate(22 34.2 20)"/><path d="M22 19c5 0 14 11 9 15-4 3-6-1-9-1s-6 4-10 1c-5-4 5-15 10-15"/></g></svg>'
const heart='<svg aria-hidden="true" viewBox="0 0 56 52" class="heart"><path d="M28 46C19 34-1 25 5 11 11-1 25 7 27 19 31 5 45 1 50 11 56 24 37 34 28 46Z" stroke="#f49350" stroke-linecap="round" stroke-linejoin="round" stroke-width="5" fill="none"/></svg>'
const pic=(i,sm=false)=>'<span aria-hidden="true" class="pic p'+i+(sm?' sm':'')+'"></span>'
const btn=(id,txt,cls='',extra='')=>'<button data-a="'+id+'" class="'+cls+'" '+extra+'>'+txt+'</button>'
const kv=(k,v)=>'<div class="line"><span>'+k+'</span><b>'+v+'</b></div>'
const stat=(k,v)=>'<div class="stat"><div class="caption">'+k+'</div><strong>'+v+'</strong></div>'
const tags=['give','desk','results','history','sponsor']
let accounts=[]
function addAccount(c){
  c.ref=accounts.length
  accounts.push({name:c.name,ref:c.ref,invoice:c.total,opening:c.gap*5,promised:c.bonus*5,donor:0,paid:0,retired:false})
}
function init(){
  roundSession=null;sponsorInput={cap:50,gift:30,pool:15}
  accounts=[]
  board=seeds.map(([name,t,mt,place,total,gap,target,bonus,day,recent,hours],i)=>{
    const c={name,t,mt,place,total,gap:gap/5,target:target/5,bonus:bonus/5,day,recent,hours,i,enabled:true}
    c.p=Engine.predict(c,trees)
    addAccount(c)
    return c
  })
  amount=30;mode='now';logs=[];edit=0;serial++;offer=null
}
const policy=()=>mode==='limit'?L('RM5 limit','Had RM5'):mode==='protect'?L('Protect pledges','Lindungi tajaan'):L('Most now','Maksimum kini')
const risk=c=>c.p[c.target]/Q
const care=c=>L(c.t,c.mt)
function toast(t){
  clearTimeout(toastId);$('#toast').textContent=t
  toastId=setTimeout(()=>$('#toast').textContent='',2600)
}
function render(){
  document.documentElement.lang=ms?'ms':'en'
  if(observer){observer.disconnect();observer=null}
  if(roundSession?.closed&&tab==='give')tab='history'
  const names=[L('Give','Derma'),L('Rescue desk','Pengurusan'),L('Evidence','Kajian'),L('Receipts','Resit')+(logs.length?' ('+logs.length+')':''),L('Sponsor','Penaja')]
  $('#top').innerHTML=btn('give',mark+'PawLift','brand')+'<nav>'+tags.map((t,i)=>roundSession&&(t==='desk'||(t==='give'&&roundSession.closed))?'':btn(t,names[i],tab===t?'on':'',tab===t?'aria-current="page"':'')).join('')+'</nav><div class="flex"><span class="chip">'+L('Demo only','Demo sahaja')+'</span>'+btn('lang',ms?'EN':'BM','language','aria-label="'+L('Bahasa Melayu','English')+'"')+'</div>'
  $('#footer').innerHTML='<div class="row"><span>'+L('Fictional rescues and sponsors · No real payments · This tab only','Kes dan penaja rekaan · Tiada bayaran sebenar · Tab ini sahaja')+'</span><div class="flex">'+btn('about',L('About','Info'),'link')+btn('reset',L('Reset demo','Set semula'),'link')+'</div></div>'
  if(tab==='sponsor')sponsorStudio()
  if(tab==='give')give()
  if(tab==='desk')desk()
  if(tab==='results')evidence()
  if(tab==='history')receipts()
}
const intro=(k,h,p)=>'<div class="intro"><div class="over">'+k+'</div><h1>'+h+'</h1><p>'+p+'</p></div>'
function card(c){
  const i=c.i, gap=5*c.gap, paid=c.total-gap, t=rm(5*c.target), b=rm(5*c.bonus)
  const ask=!gap?L('Bill fully funded','Bil dibiayai penuh'):c.bonus?L('<b>'+t+'</b> unlocks <b>+'+b+'</b>','<b>'+t+'</b> membuka <b>+'+b+'</b>'):L('Direct gifts only','Derma terus sahaja')
  return '<article class="card '+(!c.enabled?'out':'')+'" id="c'+i+'"><div class="flex head">'+pic(i)+'<div class="info"><span class="tiny">'+icon('pin')+c.place+'</span><h3>'+c.name+'</h3><p>'+care(c)+'</p></div>'+
  btn('pick'+i,c.enabled?icon('check'):'','pick','aria-pressed="'+c.enabled+'" aria-label="'+L('Include ','Sertakan ')+c.name+'"'+(!gap?' disabled':''))+'</div>'+
  '<div class="track"><span style="width:'+(100*paid/c.total)+'%"></span></div><div class="row small"><b>'+rm(gap)+L(' left',' lagi')+'</b><span class="caption">'+rm(paid)+' / '+rm(c.total)+'</span></div>'+
  '<div class="advice">'+icon(c.bonus?'gift':'check')+'<span>'+ask+'</span></div>'+
  '<div class="row"><span class="tiny">'+(c.bonus?icon('clock')+c.hours+L('h left',' jam lagi'):L('No active bonus','Tiada bonus aktif'))+'</span>'+btn('case'+i,L('See details','Butiran')+' '+icon('arrow'),'details')+'</div></article>'
}
function give(){
  const checked=board.every(c=>c.enabled||!c.gap)
  $('#main').innerHTML=(roundSession?sponsorBanner():'')+'<div class="grid"><section>'+intro(L('Rescue fund  /  Malaysia','Dana haiwan  /  Malaysia'),L('One gift, more care.','Satu derma, lebih manfaat.')+heart,L('Choose a budget. PawLift splits it across rescue bills to unlock sponsor bonuses. You decide which pets to include.','Tetapkan bajet. PawLift membahagikan derma anda untuk mendapatkan bonus penaja. Pilih haiwan yang ingin dibantu.'))+
  '<div class="row"><b class="sectionTitle">'+L('Choose your rescues','Pilih haiwan')+' <span class="caption">('+board.filter(c=>c.enabled&&c.gap).length+')</span></b>'+'<div class="flex">'+(roundSession?'':btn('event',L('Event view','Mod acara (EN)'),'link'))+btn('all',checked?L('Clear selection','Kosongkan'):L('Select all','Pilih semua'),'link')+'</div></div><div class="cards">'+board.map(card).join('')+'</div>'+
  '<div class="footnote caption hint">'+icon('info')+L('Frozen demo. Each sponsor bonus is paid once when the crowd reaches its target.','Demo statik. Setiap bonus dibayar sekali apabila sasaran dicapai.')+'</div></section>'+
  '<aside class="summary" id="budget"><div class="row"><h2>'+L('Your gift','Derma anda')+'</h2><span class="tiny">'+L('In RM5 steps','Dalam gandaan RM5')+'</span></div>'+
  '<div class="presets">'+[10,20,30,50].map(n=>btn('set'+n,rm(n),amount===n?'active':'')).join('')+'<label class="amt">RM<input aria-label="'+L('Custom amount in ringgit','Amaun ringgit')+'" id="amount" type="text" maxlength="4" inputmode="numeric" value="'+amount+'"></label></div>'+
  '<div class="row"><div class="label">'+L('How should we split it?','Cara agihan')+'</div>'+btn('why',L('Compare','Banding'),'link')+'</div>'+
  '<div class="seg">'+['now','limit','protect'].map(m=>btn(m,shortName(m),mode===m?'on':'','aria-pressed="'+(mode===m)+'"')).join('')+'</div>'+
  '<div class="caption">'+(mode==='now'?L('Get the largest sponsor bonus right away.','Dapatkan bonus terbesar serta-merta.'):mode==='limit'?L('Give up at most RM5 of the best bonus now, only for an estimated gain of RM5 or more by expiry.','Lepaskan sehingga RM5 daripada bonus terbaik kini hanya jika anggaran tambahan sekurang-kurangnya RM5 sebelum luput.'):L('Favor bonuses likely to expire without you.','Utamakan bonus yang mungkin luput tanpa anda.'))+'</div>'+
  '<div id="quote" aria-live="polite"></div></aside></div>'+btn('jump','','mobilebar','hidden')
  update()
  if('IntersectionObserver' in window){
    observer=new IntersectionObserver(([e])=>{const bar=$('.mobilebar');if(bar&&e.target===$('#budget'))bar.hidden=e.isIntersecting||e.boundingClientRect.top<0})
    observer.observe($('#budget'))
  }else $('.mobilebar').hidden=false
}
const valid=()=>Number.isInteger(amount)&&amount>=5&&amount<=500&&amount%5===0
const makeQuote=(m=mode)=>m==='limit'?comparePledges(Engine,trees,board,amount/5).selective:Engine.plan(board,amount/5,m)
function limitNote(q){
  if(mode!=='limit')return ''
  const primary=makeQuote('now'),cost=(primary.now-q.now)*5,benefit=((q.lift-primary.lift)*5/Q).toFixed(2)
  return '<div class="capNote">'+icon('shield')+'<div>'+(cost?
    L('<b>'+rm(cost)+' less now</b> · estimated '+rm(benefit)+' more in sponsor funds by expiry. Later support can change.',
      '<b>Kurang '+rm(cost)+' kini</b> · anggaran tambahan '+rm(benefit)+' sebelum luput. Sokongan mungkin berubah.'):
    L('Same split as Most now. No alternative cleared both limits.','Agihan sama seperti Maksimum kini. Tiada pilihan lain memenuhi kedua-dua syarat.'))+'</div></div>'
}
function alloc(c,x,b){
  return '<div class="alloc"><span class="flex">'+pic(c.i,true)+'<strong>'+c.name+'</strong></span><b>'+rm(x*5)+(b?' <span class="sponsor">+ '+rm(5*b)+'</span>':'')+'</b></div>'
}
function update(){
  const q=valid()?makeQuote():null
  document.querySelectorAll('.presets button').forEach(el=>el.classList.toggle('active',el.innerText===rm(amount)))
  board.forEach((c,i)=>$('#c'+i).classList.toggle('chosen',!!q?.x[i]))
  $('.mobilebar').innerHTML='<span>'+L('Set your gift','Tetapkan derma')+'</span><b>'+(q?.spent?rm(5*q.spent)+' → '+rm(5*(q.now+q.spent)):L('Edit','Ubah'))+' ↓</b>'
  const warning=!q?L('Use a multiple of RM5 from RM5 to RM500.','Masukkan gandaan RM5 dari RM5 hingga RM500.'):!q.spent?L('Select an open rescue or reset the demo.','Pilih kes aktif atau set semula demo.'):q.spent*5<amount?L('Only '+rm(q.spent*5)+' fits. '+rm(amount-q.spent*5)+' stays with you.','Hanya '+rm(q.spent*5)+' diperlukan. Baki '+rm(amount-q.spent*5)+' kekal milik anda.'):''
  $('#quote').innerHTML='<hr>'+(warning?'<div class="warning">'+warning+'</div>':'')+(q?.spent?
    '<div class="row"><div><div class="caption">'+L('Care funded now','Dana terkumpul kini')+'</div><div class="amount">'+rm((q.spent+q.now)*5)+'</div></div>'+btn('why',icon('info')+' '+L('Why this split?','Sebab agihan'),'link')+'</div>'+
    '<div class="breakdown">'+rm(q.spent*5)+L(' from you + ',' daripada anda + ')+rm(q.now*5)+L(' from sponsors',' daripada penaja')+'</div><hr>'+
    board.map((c,i)=>q.x[i]?alloc(c,q.x[i],q.x[i]>=c.target?c.bonus:0):'').join('')+
    limitNote(q)+replayButton(true)+btn('review',L('Review gift','Semak derma')+' '+icon('arrow'),'cta')+ '<div class="tiny safe">'+icon('shield')+L('Simulation only. No money moves.','Simulasi sahaja. Tiada pindahan wang.')+'</div>':btn('reset',L('Reset demo','Set semula demo'),'cta'))
}
function modal(title,body){
  const d=$('#dialog')
  d.innerHTML='<div class="row"><h2 id="dt">'+title+'</h2>'+btn('close','×','close','aria-label="'+L('Close','Tutup')+'"')+'</div><div class="section">'+body+'</div>'
  d.setAttribute('aria-labelledby','dt')
  if(!d.open)d.showModal()
  d.scrollTop=0
}
function details(i){
  const c=board[i]
  modal(c.name+' · '+c.place,'<div class="flex">'+pic(i)+'<div><h3>'+care(c)+'</h3><p>'+L('Sample clinic bill','Contoh bil klinik')+' '+billId(c.ref)+'</p><b>'+rm(c.gap*5)+L(' still needed',' masih diperlukan')+'</b></div></div>'+
  (c.bonus?'<div class="note">'+L('A local sponsor adds <b>'+rm(5*c.bonus)+'</b> once donors give another <b>'+rm(c.target*5)+'</b> in '+c.hours+' hours. Smaller gifts count toward the same target.','Penaja tempatan menambah <b>'+rm(5*c.bonus)+'</b> apabila penderma memberi <b>'+rm(c.target*5)+'</b> lagi dalam '+c.hours+' jam. Derma kecil turut dikira.')+'</div>'+
  '<div class="stats">'+stat(L('Expiry risk without you','Risiko luput tanpa anda'),pct(risk(c)))+stat(L('Gifts in 24h / last 6h','Derma 24 jam / 6 jam'),c.day+' / '+c.recent)+'</div>'+
  '<p>'+L('The estimate uses recent gifts in this rescue channel and time left. A sudden spike in attention can change the outcome. All history is synthetic.','Anggaran berdasarkan derma terkini dalam saluran ini dan baki masa. Perhatian mendadak boleh mengubah hasil. Semua rekod adalah simulasi.')+'</p>':'<p class="section">'+L('No active sponsor bonus.','Tiada bonus penaja aktif.')+'</p>')+
  (c.gap?btn('only'+i,L('Give only to ','Derma hanya untuk ')+c.name,'cta primary'):'')+(roundSession?'':btn('edit'+i,L('Edit test case','Ubah kes ujian'),'cta')))
}
function compare(){
  if(!valid()||!makeQuote().spent)return modal(L('Compare','Banding'),L('Choose a valid amount and at least one rescue first.','Pilih amaun sah dan sekurang-kurangnya satu kes dahulu.'))
  const a=makeQuote('now'),b=makeQuote('protect'),limited=makeQuote('limit'),current=makeQuote()
  const line=(k,q)=>'<tr><td>'+k+'</td><td>'+rm(q.now*5)+'</td><td>'+rm((q.lift*5/Q).toFixed(2))+'</td></tr>'
  modal(L('Compare your options','Bandingkan pilihan'),(mode==='limit'?limitNote(limited):compareLead(a,b))+'<p>'+L('How much sponsor money will your gift unlock immediately? How much might otherwise go unclaimed?','Berapakah bonus yang diperoleh serta-merta? Berapakah yang mungkin luput tanpa bantuan anda?')+'</p>'+
  '<table><tr><th>'+L('Strategy','Strategi')+'</th><th>'+L('Bonus now','Kini')+'</th><th>'+L('Est. extra by expiry','Anggaran tambahan')+'</th></tr>'+line(L('Most now','Maksimum kini'),a)+line(shortName('limit'),limited)+line(L('Protect','Lindungi'),b)+'</table>'+
  '<p class="caption">'+L('These columns overlap. Never add them. The estimate assumes other gifts stay the same.','Angka bertindih. Jangan jumlahkannya. Derma lain diandaikan kekal sama.')+'</p>'+replayButton()+'<hr><h3>'+policy()+'</h3>'+
  board.map((c,i)=>{const x=current.x[i];return !x?'':kv(c.name+' · '+rm(5*x),c.bonus?pct(risk(c))+' → '+pct(c.p[Math.max(0,c.target-x)]/Q):L('Direct','Terus'))}).join('')+
  '<p class="caption">'+L('Simulated risk of sponsor expiry before → after your gift. Predictions come from 16 trees running on your device.','Risiko tajaan luput sebelum → selepas derma. Ramalan daripada 16 pepohon pada peranti anda.')+'</p>'+(mode!=='limit'?btn('limit',L('Try the RM5 limit','Cuba had RM5'),'cta primary'):'')+btn(mode==='now'?'protect':'now',mode==='now'?L('Switch to Protect pledges','Tukar ke Lindungi tajaan'):L('Switch to Most now','Tukar ke Maksimum kini'),'cta'))
}
function review(){
  if(roundSession?.closed||!valid())return
  const q=makeQuote()
  if(!q.spent)return
  offer={q,version:serial,policy:mode,value:amount}
  modal(L('Review your gift','Semak derma'),'<p>'+policy()+' · '+L('One simulated payment','Satu bayaran simulasi')+'</p>'+limitNote(q)+board.map((c,i)=>q.x[i]?alloc(c,q.x[i],q.x[i]>=c.target?c.bonus:0):'').join('')+
  kv(L('Your payment','Bayaran anda'),rm(q.spent*5))+kv(L('Sponsor bonuses','Bonus tajaan'),rm(5*q.now))+'<hr>'+kv(L('For clinic bills','Untuk bil klinik'),rm((q.now+q.spent)*5))+
  '<div class="note">'+L('In a live pilot, a verified rescue would settle each named clinic bill. Fees would be covered separately. No card details or real payments here.','Dalam projek sebenar, penyelamat yang disahkan akan membayar bil klinik. Caj ditanggung berasingan. Tiada maklumat kad atau bayaran sebenar.')+'</div>'+btn('confirm',L('Simulate ','Simulasi ')+rm(q.spent*5)+L(' gift',' derma'),'cta primary'))
}
function pay(){
  if(roundSession?.closed||!offer||offer.version!==serial||offer.policy!==mode||offer.value!==amount||!valid())return
  const {q}=offer
  offer=null
  let next
  if(mode==='limit'){
    const verified=makeQuote('limit')
    if(!q.spent||JSON.stringify(q)!==JSON.stringify(verified))throw Error('Stale limited quote')
    next=board.map((c,i)=>{
      const x=verified.x[i], paid=x>=c.target?c.bonus:0
      if(x && !c.enabled)throw Error('Disabled case')
      const v={...c,gap:c.gap-x-paid,bonus:c.bonus-paid,target:Math.max(0,c.target-x)}
      Engine.check(v)
      return v
    })
  }else next=Engine.commit(board,amount/5,mode,q)
  board.forEach((c,i)=>{
    const line=accounts[c.ref]
    line.donor+=q.x[i]*5
    line.paid+=(c.bonus-next[i].bonus)*5
  })
  logs.unshift({id:logs.length+1,mode,donor:q.spent*5,sponsor:q.now*5,lines:board.map((c,i)=>({i,ref:c.ref,name:c.name,donor:q.x[i]*5,bonus:(c.bonus-next[i].bonus)*5,remaining:next[i].gap*5})).filter(a=>a.donor>0)})
  board=next;serial++;if(mode==='limit')mode='now';render();receipt(0,true)
}
function receipts(){
  $('#main').innerHTML=intro(L('Demo ledger','Lejar demo'),L('Receipts & sponsor report','Resit dan laporan penaja'),L('These simulations live in this tab until reload or reset.','Simulasi disimpan dalam tab ini sehingga dimuat semula atau ditetapkan semula.'))+
  (roundSession?sponsorBanner():'')+sponsorPanel()+'<div class="box section"><h3>'+L('Gift history','Rekod derma')+'</h3>'+(logs.length?logs.map((r,i)=>'<div class="row log"><div><b>#'+r.id+' · '+r.lines.map(l=>l.name).join(', ')+'</b><div class="caption">'+rm(r.donor)+' + '+rm(r.sponsor)+L(' sponsor funds',' tajaan')+'</div></div>'+btn('receipt'+i,L('View','Lihat'),'outline')+'</div>').join(''):'<p>'+L('No gifts yet.','Belum ada derma.')+'</p>')+'</div>'+(roundSession?.closed?btn('sponsor',L('Design another round','Rancang pusingan baharu'),'cta primary'):btn('give',L('Back to giving','Kembali menderma'),'cta primary'))
}
function receipt(i,fresh=false){
  const r=logs[i]
  modal(L('Demo receipt','Resit demo')+' #'+r.id,(fresh?'<div class="success">'+icon('check')+L('Your simulated gift is recorded.','Simulasi derma direkodkan.')+'</div>':'')+'<div class="stats">'+stat(L('You gave','Derma anda'),rm(r.donor))+stat(L('Sponsors added','Tajaan'),rm(r.sponsor))+'</div>'+
  kv(L('Your choice','Pilihan anda'),shortName(r.mode))+r.lines.map(l=>'<div class="row log"><div class="flex">'+pic(l.i,true)+'<div><b>'+l.name+'</b><div class="caption">'+billId(l.ref)+' · '+(l.remaining?rm(l.remaining)+L(' left',' lagi'):L('Fully funded','Dibiayai penuh'))+'</div></div></div><b>'+rm(l.donor)+' + '+rm(l.bonus)+'</b></div>').join('')+
  kv(L('Total care funded','Jumlah dana'),rm(r.donor+r.sponsor))+'<p class="caption">'+L('Demo only. No money moved. This is not a tax receipt.','Demo sahaja. Tiada wang dipindahkan. Ini bukan resit cukai.')+'</p>'+btn('save'+i,L('Download receipt','Muat turun resit'),'cta primary')+btn('history',L('See sponsor report','Lihat laporan penaja'),'cta')+btn('close',L('Done','Selesai'),'cta'))
}
function download(i){
  const log=logs[i]
  const txt='PAWLIFT / DEMO ONLY / NO MONEY MOVED / NOT A TAX RECEIPT\n#'+log.id+'   '+log.mode+'\n\n'+log.lines.map(l=>billId(l.ref)+' '+l.name+'    Donor RM'+l.donor+'    Sponsor RM'+l.bonus+'    Outstanding RM'+l.remaining).join('\n')+'\n\nTotal allocated RM'+(log.donor+log.sponsor)
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain'}));a.download='PawLift-demo-'+log.id+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function field(k,label,n,min,max,step=1){
  return '<label>'+label+'<input name="'+k+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" required value="'+n+'"></label>'
}
function desk(){
  const c=board[edit]
  $('#main').innerHTML=intro(L('Rescue desk  /  Sandbox','Pengurusan  /  Simulasi'),L('Test a sponsor pledge.','Uji tawaran penaja.'),L('Try a new challenge on any demo bill. Preview the risk and see what another RM10 could change.','Uji cabaran baharu pada mana-mana bil demo. Lihat kesan tambahan RM10.'))+
  '<div class="tabs">'+board.map((r,i)=>btn('edit'+i,pic(i,true)+r.name,'choice '+(i===edit?'on':''))).join('')+'</div><div class="split"><div class="box"><h3>'+c.name+' · '+care(c)+'</h3><p class="sub">'+L('Replace this sample snapshot. Enter money in multiples of RM5.','Ganti rekod contoh ini. Masukkan wang dalam gandaan RM5.')+'</p>'+
  '<form id="editor" class="section"><div class="formgrid">'+
  field('total',L('Invoice total (RM)','Jumlah bil (RM)'),c.total,5,10000,5)+field('gap',L('Unpaid balance (RM)','Baki bil (RM)'),c.gap*5,5,10000,5)+
  field('target',L('Needed to unlock (RM)','Sasaran (RM)'),c.target*5,0,100,5)+field('bonus',L('Sponsor bonus (RM)','Bonus penaja (RM)'),c.bonus*5,0,80,5)+
  field('day',L('Channel gifts in 24h','Derma 24 jam'),c.day,0,60)+field('recent',L('Of those, in last 6h','Daripadanya, 6 jam'),c.recent,0,60)+
  field('hours',L('Hours left (1–48)','Baki jam (1–48)'),c.hours,1,48)+
  '<p class="caption" style="align-self:end">'+L('Set target and bonus to zero to try direct giving.','Sasaran dan bonus sifar untuk derma terus.')+'</p></div><div class="error" role="alert" id="err"></div><button class="cta primary" type="submit">'+L('Apply & see gift plan','Guna dan lihat pelan')+' '+icon('arrow')+'</button></form></div><div class="box" id="forecast" aria-live="polite"></div></div>'
  forecast()
}
function forecast(){
  const form=$('#editor'), o=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,Number(v)]))
  let err=''
  if(![...form.querySelectorAll('input')].every(f=>f.validity.valid))err=L('Check amounts, steps and permitted ranges.','Semak nilai, gandaan dan julat.')
  else if(o.gap>o.total)err=L('Balance cannot exceed the bill.','Baki tidak boleh melebihi bil.')
  else if(o.target+o.bonus>o.gap)err=L('Target plus bonus must fit the unpaid balance.','Jumlah sasaran dan bonus mesti dalam baki bil.')
  else if((o.target===0)!==(o.bonus===0))err=L('Enter both a target and a bonus, or set both to zero.','Isi sasaran dan bonus atau tetapkan kedua-duanya kepada sifar.')
  else if(o.recent>o.day)err=L('Six-hour gifts cannot exceed the full day.','Derma enam jam tidak boleh melebihi jumlah harian.')
  $('#err').textContent=err;form.querySelector('button').disabled=!!err
  if(err){$('#forecast').textContent=err;return null}
  const c={...board[edit],...o,gap:o.gap/5,bonus:o.bonus/5,target:o.target/5,enabled:true}
  c.p=Engine.predict(c,trees)
  const x=Math.min(2,c.gap-c.bonus),after=c.p[Math.max(0,c.target-x)]/Q
  $('#forecast').innerHTML='<div class="row"><h3>'+L('Expiry forecast','Ramalan luput')+'</h3><span class="tag">'+L('Synthetic data','Data sintetik')+'</span></div>'+
    (c.bonus?'<div class="stats">'+stat(L('Without a gift','Tanpa derma'),pct(risk(c)))+stat(L('With ','Dengan ')+rm(5*x),pct(after))+'</div>'+
    '<p class="prose">'+L('Chance the sponsor bonus expires unused. The forecast looks at recent support for this channel and the time left.','Kemungkinan bonus luput tanpa digunakan. Ramalan menggunakan sejarah derma terkini dan baki masa.')+'</p>'+
    '<div class="note">'+L('An extra ','Tambahan ')+rm(5*x)+L(' could protect about ',' boleh melindungi kira-kira ')+'<b>'+rm(((risk(c)-after)*o.bonus).toFixed(2))+'</b>'+L(' of sponsorship on average under the model.',' tajaan secara purata berdasarkan model.')+'</div>':
    '<p class="sub">'+L('Direct gifts only. The model assigns no sponsor value.','Derma terus sahaja. Tiada nilai penajaan.')+'</p>')+
    '<hr><h3>'+L('Pledge controls','Kawalan tajaan')+'</h3><p class="sub">'+L('The sandbox caps every bill and releases each bonus once. Editing creates a new example. Earlier demo receipts stay unchanged.','Simulasi mengehadkan setiap bil dan melepaskan setiap bonus sekali sahaja. Suntingan mencipta contoh baharu. Resit lama dikekalkan.')+'</p>'+
    '<p class="sub">'+L('A live pilot would require a reviewed invoice, a pre-funded sponsor reserve and a signed payment confirmation. Visits and shares earn nothing.','Projek sebenar memerlukan bil yang disemak, dana penaja terdahulu dan pengesahan bayaran bertandatangan. Lawatan dan perkongsian tidak mendapat bonus.')+'</p>'
  return c
}
function evidence(){
  const r=metrics.forecast.transfer,p=metrics.policy
  const bars=[[L('Constant','Tetap'),r.constant],[L('Target only','Sasaran'),r.threshold],[L('Target + time','Sasaran + masa'),r.time],[L('PawLift','PawLift'),r.forest]]
  const rows=[['even',L('Equal split','Agihan sama')],['soonest',L('Soonest first','Terawal')],['greedy',L('Bonus per RM','Bonus per RM')],['now',L('Most now','Maksimum kini')],['protect',L('Protect pledges','Lindungi tajaan')]]
  $('#main').innerHTML=intro(L('Evidence  /  Simulation and historical data','Kajian  /  Simulasi dan data sejarah'),L('What did the model change?','Apakah kesan model?'),L('31 published Malaysian vet bill amounts set the scale. The two studies below simulate donor and sponsor behavior. A separate Goteo test checks real gift arrivals.','31 nilai bil veterinar Malaysia menjadi rujukan. Dua kajian di bawah menggunakan simulasi penderma dan penaja. Ujian Goteo mengkaji rekod derma sebenar.'))+
  '<div class="split"><article class="box"><h3>'+L('Predicting unused pledges','Ramalan tajaan luput')+'</h3><p class="sub">'+L('Brier score on 9,031 held-out challenges. Lower means smaller probability errors.','Skor Brier bagi 9,031 cabaran ujian. Lebih rendah bermakna ralat lebih kecil.')+'</p><div class="section">'+
  bars.map(([n,v])=>'<div class="barline">'+n+'<span style="width:'+v*400+'%"></span><b>'+v.toFixed(3)+'</b></div>').join('')+'</div><hr><p class="prose">'+L('16 trees estimate the distribution of gifts still to come. Each tree learns its splits and probabilities from separate samples. The planner checks every feasible spend level for each bill.','16 pepohon menganggar taburan derma akan datang. Setiap pepohon mempelajari cabang dan kebarangkalian daripada sampel berlainan. Perancang menyemak setiap tahap derma bagi setiap bil.')+'</p><div class="note">'+
  L('Calibration error rose from 2.0 to 21.3 percentage points when future traffic tripled unexpectedly. Use Most now if conditions change.','Ralat penentukuran meningkat daripada 2.0 kepada 21.3 mata peratusan apabila trafik meningkat tiga kali ganda. Gunakan Maksimum kini apabila keadaan berubah.')+'</div></article>'+
  '<article class="box"><h3>'+L('Same gift, different choices','Derma sama, pilihan berbeza')+'</h3><p class="sub">'+L('Mean sponsor RM over 3,000 simulated boards. Extra compares each route with no routed gift by expiry.','Purata tajaan RM bagi 3,000 simulasi. Tambahan dibandingkan dengan tiada derma terancang sehingga luput.')+'</p>'+
  '<table><tr><th>'+L('Method','Kaedah')+'</th><th>'+L('Now','Kini')+'</th><th>'+L('Extra','Tambahan')+'</th></tr>'+
  rows.map(([k,n])=>'<tr><td>'+n+'</td><td>'+p[k][0].toFixed(2)+'</td><td>'+p[k][1].toFixed(2)+'</td></tr>').join('')+'</table><p class="prose">'+
  L('Protect preserved RM0.97 more per board than Most now on average (95% bootstrap interval RM0.61–1.32). They tied 91.7% of the time. Protect closed fewer bills immediately.','Lindungi mengekalkan tambahan RM0.97 secara purata berbanding Maksimum kini (selang bootstrap 95% RM0.61–1.32). Keputusan sama dalam 91.7% kes. Lebih sedikit bil selesai serta-merta.')+'</p></article></div>'+
  fieldStudy()+decisionStudy()+ablation()+'<div class="box section"><h3>'+L('Monthly scenario · 1,000 active users','Senario bulanan · 1,000 pengguna aktif')+'</h3><p class="sub">'+L('Adjust the assumptions. No observed conversion rate or committed sponsors.','Ubah andaian. Tiada kadar penukaran sebenar atau penaja terikat.')+'</p><div class="split section"><form id="cost" class="formgrid">'+
  field('donors',L('Donors per 1,000','Penderma per 1,000'),20,0,1000)+field('gift',L('Mean gift (RM)','Purata derma (RM)'),25,5,500,5)+field('pool',L('Sponsor pool (RM)','Dana tajaan (RM)'),300,0,100000)+field('use',L('Pool released (%)','Dana digunakan (%)'),80,0,100)+field('fixed',L('Monthly operating cost (RM)','Kos operasi bulanan (RM)'),100,0,100000)+field('bills',L('Total bill capacity (RM)','Had jumlah bil (RM)'),1000,0,1000000)+'</form><div id="math" aria-live="polite"></div></div><hr><p class="caption">'+
  L('The static demo runs locally without paid inference. One domestic card payment per donor at 3% + RM1, sponsor transfer assumed free. Operating cost is a scenario input. Assumes fresh offers and sufficient eligible pledges. Excludes disputes and tax.','Demo statik berjalan tanpa inferens berbayar. Satu bayaran kad tempatan setiap penderma pada 3% + RM1, pindahan tajaan diandaikan percuma. Kos operasi ialah andaian. Tawaran baharu yang mencukupi diandaikan. Pertikaian dan cukai dikecualikan.')+'</p></div>'+
  '<p class="caption section">'+L('Sources','Sumber')+' · <a href="https://pawsitivevibesborneo.com/fundraisers/" target="_blank" rel="noopener noreferrer">Pawsitive Vibes Kuching</a> · <a href="https://stripe.com/en-my/payments/pricing" target="_blank" rel="noopener noreferrer">Stripe Malaysia</a> · <a href="https://developers.cloudflare.com/pages/functions/pricing/" target="_blank" rel="noopener noreferrer">Cloudflare Pages</a></p>'
  math()
}
function math(){
  const f=$('#cost')
  if(!f.checkValidity()){$('#math').textContent=L('Check the ranges.','Semak julat.');return}
  const [n,g,p,u,fixed=100,bills=1000]=[...new FormData(f).values()].map(Number),gross=n*g,match=n?p*u/100:0,fee=n*(.03*g+1)
  if(gross+match>bills){$('#math').textContent=L('Gifts and bonuses exceed available bills. Reduce the scenario or raise bill capacity.','Derma dan bonus melebihi jumlah bil. Kurangkan amaun atau naikkan had bil.');return}
  if(match>gross*16){$('#math').textContent=L('A target of at least RM5 and a bonus of at most RM80 limit sponsor release to 16 times new gifts for fresh offers.','Sasaran minimum RM5 dan bonus maksimum RM80 mengehadkan tajaan kepada 16 kali derma baharu.');return}
  $('#math').innerHTML=kv(L('Donors + sponsors','Penderma + penaja'),rm(gross)+' + '+rm(match.toFixed(2)))+kv(L('Card fees','Caj kad'),rm(fee.toFixed(2)))+kv(L('Demo hosting + inference','Hosting demo + inferens'),'RM0')+'<div class="note row"><b>'+L('Net after fees','Bersih')+'</b><span class="thesis">'+rm((gross+match-fee).toFixed(2))+'</span></div>'+kv(L('After operating cost','Selepas kos operasi'),rm((gross+match-fee-fixed).toFixed(2)))+kv(L('Without sponsors, after costs','Tanpa penaja, selepas kos'),rm((gross-fee-fixed).toFixed(2)))+kv(L('Donors to cover costs without sponsors','Penderma untuk menampung kos tanpa penaja'),Math.ceil(fixed/(g*.97-1)))
}
$('#main').addEventListener('input',e=>{
  if(e.target.id==='amount'){amount=/^\d+$/.test(e.target.value)?Number(e.target.value):0;update()}
  else if(tab==='sponsor'&&['spGift','spCap'].includes(e.target.id)){
    sponsorInput[e.target.id==='spGift'?'gift':'cap']=Number(e.target.value);updateSponsor()
  }
  else if(tab==='desk')forecast()
  else if(tab==='results')math()
})
$('#dialog').addEventListener('change',e=>{
  if(e.target.dataset?.later!==undefined)changeFuture(e.target)
})
document.addEventListener('submit',e=>{
  e.preventDefault()
  if(!roundSession&&e.target.id==='editor'){
    const c=forecast()
    if(!c)return
    accounts[board[edit].ref].retired=true;addAccount(c);board[edit]=c;serial++;tab='give';if(!valid())amount=30
    render();scrollTo(0,0);toast(L('Test case updated','Kes dikemas kini'))
  }
})
document.addEventListener('click',e=>{
  const el=e.target.closest('button[data-a]')
  if(!el||el.disabled)return
  const a=el.dataset.a, i=Number(a.replace(/\D/g,'')),d=$('#dialog')
  if(a==='closeRound'){closeRound();return}
  if(a==='settleRound'){settleRound();return}
  if(a==='copyRound'){copyRound();return}
  if(a.startsWith('assume')){
    sponsorInput.gift=i;$('#spGift').value=String(i);updateSponsor();return
  }
  if(a.startsWith('pool')||a==='spAll'){
    sponsorInput.pool=a==='spAll'?(sponsorInput.pool===15?0:15):sponsorInput.pool^(1<<i)
    sponsorStudio();document.querySelector('[data-a="'+a+'"]')?.focus({preventScroll:true});return
  }
  if(a==='confirm'){pay();return}
  if(a==='export'){exportLedger();return}
  if(a.startsWith('bucket')){chooseField(i);return}
  if(a.startsWith('stress')){stressResult(i);return}
  if(a==='future'){future();return}
  if(a==='none'||a==='likely'||a==='full'){future(a);return}
  if(a.startsWith('save')){download(i);return}
  if(d.open){d.close();offer=null}
  if(a==='close')return
  if(tags.includes(a)){tab=a;render();scrollTo(0,0);return}
  if(a==='lang'){ms=!ms;render();return}
  if(a==='event'){openBoard();return}
  if(a==='jump'){$('#budget').scrollIntoView({block:'start'});return}
  if(a==='reset'&&roundSession){
    modal(L('Restart this round?','Mulakan semula pusingan?'),'<p>'+L('Restore the offers from this link and clear its simulated receipts.','Pulihkan tawaran asal pautan ini dan padam resit simulasinya.')+'</p>'+btn('restart',L('Restart round','Mulakan semula'),'cta primary'));return
  }
  if(a==='reset'){modal(L('Reset this demo?','Set semula demo?'),'<p>'+L('Restore all four cases and clear simulated receipts.','Pulihkan semua kes dan padam resit simulasi.')+'</p>'+btn('restart',L('Reset demo','Set semula'),'cta primary'));return}
  if(a==='restart'){const replay=roundSession,language=ms;init();tab='give';if(replay)restoreRound();ms=language;render();scrollTo(0,0);return}
  if(a==='about'){modal('PawLift', '<p>'+L('An independent AI Fur Good prototype. Animals, portraits, sponsorships and gifts are fictional. All decisions run in this page. Reload to clear the session.','Prototaip bebas AI Fur Good. Haiwan, potret, tajaan dan derma adalah rekaan. Semua pengiraan dibuat di sini. Muat semula untuk memadam sesi.')+'</p><p class="section">'+L('The organizer, clinics and rescues have not endorsed this project.','Projek ini tidak mendapat pengesahan penganjur, klinik atau penyelamat.')+'</p>'+btn('results',L('Read the study','Lihat kajian'),'cta'));return}
  if(a.startsWith('case')){details(i);return}
  if(a.startsWith('receipt')){receipt(i);return}
  if(a.startsWith('edit')){tab='desk';edit=i;render();scrollTo(0,0);return}
  if(a==='why'){compare();return}
  if(a==='review'){review();return}
  if(a.startsWith('set')){amount=i;$('#amount').value=i;update();return}
  if(a.startsWith('only'))board.forEach((c,j)=>c.enabled=j===i)
  if(a.startsWith('pick'))board[i].enabled=!board[i].enabled
  if(a==='all'){const next=board.some(c=>!c.enabled&&c.gap);board.forEach(c=>c.enabled=next)}
  if(a==='now'||a==='protect'||a==='limit')mode=a
  render()
  if(a.startsWith('only'))$('#budget').scrollIntoView({block:'start'})
  const focus=document.querySelector('[data-a="'+a+'"]')
  if(focus)focus.focus({preventScroll:true})
})
function startApp(){
  init()
  if(location.hash==='#sponsor')tab='sponsor'
  if(location.hash.startsWith('#match')&&!restoreRound()){
    tab='sponsor';render()
    $('#main').insertAdjacentHTML('afterbegin','<p class="note" role="alert">This demo link is invalid. No round was opened. Build a new one below.</p>')
    return
  }
  if(location.hash==='#limit')mode='limit'
  render()
  if(location.hash==='#event'&&innerWidth>840)openBoard()
  if(location.hash==='#replay')future()
  if(['#evidence','#external'].includes(location.hash)){tab='results';render()}
  if(location.hash==='#external')document.fonts.ready.then(()=>$('#external')?.scrollIntoView())
  if(location.hash==='#report'){tab='history';render()}
}
function openBoard(){
  const img=getComputedStyle($('.pic')).backgroundImage.slice(4,-1).replaceAll('"','').replaceAll("'",'')
  const kiosk=Kiosk(Engine,seeds,trees,metrics,img)
  const box=document.createElement('div');box.id='event';document.body.append(box)
  const before=document.activeElement
  const siblings=[...document.querySelectorAll('header,main,footer')]
  siblings.forEach(el=>el.inert=true)
  box.setAttribute('role','dialog');box.setAttribute('aria-label','Rescue event demo');box.setAttribute('aria-modal','true')
  box.innerHTML=kiosk.render()
  document.body.style.overflow='hidden'
  box.querySelector('[data-k]')?.focus()
  function leave(){document.body.style.overflow='';box.remove();siblings.forEach(el=>el.inert=false);document.removeEventListener('keydown',onkey);before?.focus()}
  function choose(e){
    const k=e.target.closest('[data-k]')?.getAttribute('data-k')
    if(k==='exit'){leave();return}
    if(k&&kiosk.send(k)){
      box.innerHTML=kiosk.render()
      const controls=[...box.querySelectorAll('[data-k]')]
      ;(controls.find(el=>el.getAttribute('data-k')===k) || controls[0])?.focus({preventScroll:true})
    }
  }
  function onkey(e){
    if(e.key==='Escape')leave()
    else if(e.key===' '||e.key==='Enter'){e.preventDefault();choose(e)}
  }
  box.addEventListener('click',choose);document.addEventListener('keydown',onkey)
}

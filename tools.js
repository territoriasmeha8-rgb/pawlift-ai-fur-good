/* Interactive replay. Both routes face the exact same assumptions about later support. */
const billId=n=>'PL-'+String(n+1).padStart(2,'0')
const activePledge=c=>c.enabled&&c.bonus>0
const alternate=()=>mode==='limit'?'limit':'protect'
const shortName=m=>m==='limit'?L('RM5 limit','Had RM5'):m==='now'?L('Most now','Maksimum kini'):L('Protect','Lindungi')
function replayButton(compact=false){
  return board.some(activePledge)?btn('future',icon('clock')+L('What if others give later?','Jika orang lain menderma nanti?')+icon('arrow'),compact?'openReplay compact':'openReplay'):''
}
function compareLead(a,b){
  if(!board.some(activePledge))return ''
  const immediate=(a.now-b.now)*5,extra=((b.lift-a.lift)*5/Q).toFixed(2)
  if(a.x.every((n,i)=>n===b.x[i]))return '<div class="callout">'+L('Both strategies choose the same split for this gift.','Kedua-dua strategi memilih agihan yang sama.')+'</div>'
  return '<div class="callout">'+L('Protect unlocks <b>'+rm(immediate)+' less now</b>. The model estimates <b>'+rm(extra)+' more</b> will depend on your gift by expiry.','Lindungi memberi <b>'+rm(immediate)+' kurang sekarang</b>. Model menganggarkan tambahan <b>'+rm(extra)+'</b> bergantung pada derma anda sehingga tamat tempoh.')+'</div>'
}
let scenario=[]
function future(choice='likely'){
  if(!valid()||!makeQuote().spent||!board.some(activePledge))return
  const a=makeQuote('now'),b=makeQuote(alternate())
  scenario=board.map(c=>activePledge(c)&&(choice==='full'||(choice==='likely'&&risk(c)<.5))?c.target:0)
  const cases=board.map((c,i)=>{
    if(!activePledge(c))return ''
    const opts=Array.from({length:c.target+1},(_,j)=>'<option value="'+j+'"'+(scenario[i]===j?' selected':'')+'>'+rm(5*j)+'</option>').join('')
    return '<tr><th scope="row"><div class="flex">'+pic(i,true)+c.name+'</div><small>'+rm(c.target*5)+' → +'+rm(c.bonus*5)+'</small></th><td>'+rm(5*Math.min(c.target,a.x[i]))+'</td><td>'+rm(5*Math.min(c.target,b.x[i]))+'</td><td><select data-later="'+i+'" aria-label="'+L('Later support for ','Derma kemudian untuk ')+c.name+'">'+opts+'</select></td></tr>'
  }).join('')
  const sets=[['none',L('No one','Tiada')],['likely',L('Likely targets','Sasaran mungkin')],['full',L('All targets','Semua sasaran')]]
  modal(L('What if others give?','Jika orang lain menderma?'),
    '<p>'+L('Keep your ','Kekalkan derma ')+rm(a.spent*5)+L(' gift fixed. Change what other donors offer before each deadline.',' anda. Ubah tawaran penderma lain sebelum tamat tempoh.')+'</p>'+
    '<div class="variants">'+sets.map(([k,s])=>btn(k,s,'','aria-pressed="'+(choice===k)+'"')).join('')+'</div>'+
    '<p class="caption">'+L('“Likely targets” fills pledges with under 50% predicted expiry risk. It’s one possible future.','“Sasaran mungkin” memenuhi sasaran berisiko luput di bawah 50%. Ini satu kemungkinan sahaja.')+'</p>'+
    '<div id="outcome" aria-live="polite">'+outcome(a,b)+'</div>'+
    '<table class="whatif"><thead><tr><th>'+L('Pledge','Tajaan')+'</th><th>'+shortName('now')+'</th><th>'+shortName(alternate())+'</th><th>'+L('Others','Lain')+'</th></tr></thead><tbody>'+cases+'</tbody></table>'+
    '<p class="caption">'+L('The middle columns show your two possible splits, capped at the target. Only selected pledges appear.','Lajur tengah menunjukkan dua agihan anda sehingga sasaran. Hanya tajaan terpilih dipaparkan.')+'</p>'+
    '<div class="actions">'+['now',alternate()].map(k=>btn(k,shortName(k),k===mode?'cta primary':'cta')).join('')+'</div>'+
    '<p class="caption end">'+L('Choose a split to return. This replay never changes balances.','Pilih agihan untuk kembali. Simulasi ini tidak mengubah baki.')+'</p>')
}
function changeFuture(el){
  const i=Number(el.dataset.later)
  scenario[i]=Number(el.value)
  document.querySelectorAll('.variants button').forEach(b=>b.setAttribute('aria-pressed','false'))
  $('#outcome').innerHTML=outcome(makeQuote('now'),makeQuote(alternate()))
}
function outcome(a,b){
  const {base,now,protect}=Impact.replay(board,a,b,scenario)
  const delta=protect-now
  const verdict=delta?shortName(delta>0?alternate():'now')+L(' saves ',' menyelamatkan ')+rm(Math.abs(delta))+L(' more.',' lagi.'):L('The two routes tie.','Kedua-dua agihan seri.')
  const scale=Math.max(1,...[now,protect].map(n=>n+base))
  function bar(k,n){
    return '<div class="barrow"><span>'+shortName(k)+'</span><div class="stack"><i style="width:'+base*100/scale+'%"></i><i style="width:'+n*100/scale+'%"></i></div><b>+'+rm(n)+'</b></div>'
  }
  return '<div class="replayResult"><h3>'+verdict+'</h3><div class="legend"><span>'+rm(base)+L(' without you',' tanpa anda')+'</span><span>'+L('Extra because of you','Tambahan kerana anda')+'</span></div>'+bar('now',now)+bar(alternate(),protect)+'</div>'
}
function sponsorPanel(){
  const t=Impact.ledger(accounts)
  const rows=accounts.map(r=>'<tr><th scope="row">'+r.name+'<small>'+billId(r.ref)+'</small></th><td>'+rm(r.donor)+'</td><td>'+rm(r.promised)+'</td><td>'+rm(r.paid)+'</td><td>'+rm(r.opening-r.donor-r.paid)+'</td><td>'+(r.expired?L('Returned','Dipulangkan'):r.retired?L('Replaced','Diganti'):!r.promised?L('Direct','Terus'):r.paid?L('Released','Dibayar'):L('Held','Disimpan'))+'</td></tr>').join('')
  return '<div class="split"><article class="box"><div class="row"><h3>'+L('Sponsor reserve','Dana penaja')+'</h3><span class="tag">'+L('Simulation','Simulasi')+'</span></div>'+
    '<div class="stats">'+stat(L('Reserved in total','Jumlah diperuntukkan'),rm(t.promised))+stat(L('Released to bills','Dibayar untuk bil'),rm(t.paid))+'</div>'+
    kv(L('Still held','Masih disimpan'),rm(t.held))+kv(roundSession?L('Returned at expiry','Dipulangkan ketika luput'):L('Returned on replacement','Dipulangkan apabila diganti'),rm(t.returned))+
    '<div class="note">'+(roundSession?L('Ending the round returns unclaimed bonuses. Previews and link opens cannot release money.','Apabila pusingan tamat, bonus tidak dituntut dipulangkan. Pratonton dan pautan tidak melepaskan wang.'):L('When you replace a case, any unused reserve returns to its sponsor. The new example gets its own bill ID.','Apabila kes diganti, dana yang belum digunakan dipulangkan kepada penaja. Contoh baharu menerima ID bil tersendiri.'))+'</div></article>'+
    '<article class="box"><h3>'+L('Where the gift goes','Agihan derma')+'</h3>'+kv(L('Simulated gifts','Derma simulasi'),rm(t.donor))+kv(L('Sponsor bonuses','Bonus tajaan'),rm(t.paid))+'<hr>'+kv(L('Allocated to clinic bills','Untuk bil klinik'),rm(t.paid+t.donor))+
    '<p class="caption">'+L('A rescue would verify each invoice, settle it with the clinic and share redacted proof. This demo records allocations only.','Penyelamat akan mengesahkan invois, membayar klinik dan berkongsi bukti yang disunting. Demo ini hanya merekodkan agihan.')+'</p>'+btn('export',L('Download demo report (CSV)','Muat turun laporan demo (CSV)'),'cta primary')+'</article></div>'+
    '<article class="box section"><h3>'+L('Bill reconciliation','Penyelarasan bil')+'</h3><div tabindex="0" class="reportScroll"><table class="accounts"><thead><tr>'+[L('Bill','Bil'),L('Gifts','Derma'),L('Reserved','Peruntukan'),L('Released','Dibayar'),L('Outstanding','Baki'),L('Status','Status')].map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div><p class="caption">'+L('Each ID is a separate example. Replaced rows are archived. No real payments or personal details.','Setiap ID ialah contoh berasingan. Baris yang diganti diarkibkan. Tiada bayaran sebenar atau butiran peribadi.')+'</p></article>'
}
function exportLedger(){
  const data=[['simulation_only','bill_id','case','status','invoice_RM','opening_due_RM','gift_RM','reserved_RM','released_RM','held_RM','returned_RM','remaining_due_RM']]
  for(const r of accounts){
    const t=Impact.ledger([r])
    data.push(['DEMO',billId(r.ref),r.name,r.expired?'returned':r.retired?'replaced':roundSession?.closed?'closed':'current',r.invoice,r.opening,t.donor,t.promised,t.paid,t.held,t.returned,r.opening-t.donor-t.paid])
  }
  const url=URL.createObjectURL(new Blob([data.map(row=>row.join(',')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'}))
  const link=document.createElement('a')
  link.download='PawLift-simulation.csv';link.href=url;link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function ablation(){
  // Format decimal half-cents consistently with the published study (1.805 -> 1.81).
  const s=validation.scenarios, t=s.steady.tieBreak
  const f=new Intl.NumberFormat('en',{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:false}).format
  const label=[L('Normal','Biasa'),L('Quiet','Perlahan'),L('Surge','Lonjakan'),L('Reversal','Terbalik')]
  const rows=['steady','quiet','surge','reversal'].map((k,i)=>{
    const d=s[k].extraRM
    return '<tr><th scope="row">'+label[i]+'</th>'+['deadline','pace','mostNow','protect'].map(key=>'<td>'+f(d[key])+'</td>').join('')+'</tr>'
  }).join('')
  return '<article class="box section"><div class="row wrap"><h3>'+L('Does the forecast help?','Adakah ramalan membantu?')+'</h3><span class="tag">'+L('Second simulation','Simulasi kedua')+'</span></div>'+
    '<p class="sub">'+L('10,000 new boards. The same allocator, budgets and future gifts for each method. Here, each channel can receive at most one gift per hour and all four share an attention shock.','10,000 set kes baharu. Kaedah agihan, bajet dan derma masa depan sama untuk setiap strategi. Setiap saluran boleh menerima satu derma sejam dan keempat-empatnya berkongsi perubahan perhatian.')+'</p>'+
    '<div class="split section"><div><h3>'+L('When the immediate bonuses tie','Apabila bonus segera seri')+'</h3><div class="stats">'+stat(L('No forecast','Tanpa ramalan'),rm(f(s.steady.extraRM.immediateOnly)))+stat(L('Forecast breaks ties','Ramalan menentukan seri'),rm(f(s.steady.extraRM.mostNow)))+'</div>'+
    '<p class="prose">'+L('Most now used the forest to break ties. It preserved an extra RM'+f(t.mean)+' per board on average by expiry (paired 95% interval RM'+f(t.low)+'–'+f(t.high)+') without giving up any immediate sponsor money. Outcomes tied on 9,384 boards.','Maksimum kini menggunakan model untuk menentukan seri. Purata tambahan RM'+f(t.mean)+' bagi setiap set apabila tamat tempoh (selang 95% RM'+f(t.low)+'–'+f(t.high)+') tanpa mengurangkan bonus segera. Hasil seri pada 9,384 set.')+'</p></div>'+
    '<div><h3>'+L('Additional sponsor RM by expiry','Tambahan tajaan RM apabila luput')+'</h3><div class="reportScroll" tabindex="0"><table class="ablation"><tr><th>'+L('Traffic','Trafik')+'</th><th>'+L('Deadline','Masa')+'</th><th>'+L('Pace','Kadar')+'</th><th>'+shortName('now')+'</th><th>'+shortName(alternate())+'</th></tr>'+rows+'</table></div>'+
    '<p class="caption">'+L('Deadline ignores past activity. Pace uses a simple arrival-rate model with the simulation’s gift sizes. Both use the same objective as Protect.','Masa mengabaikan aktiviti lalu. Kadar menggunakan model kadar ketibaan dengan saiz derma simulasi. Kedua-duanya menggunakan objektif Lindungi.')+'</p></div></div>'+
    '<div class="note">'+L('Pace was competitive under normal traffic. When busy channels went quiet and quiet ones became busy, Protect lost RM0.62 per board against Most now. If recent activity is misleading, favor the immediate bonus. These are synthetic results.','Kadar bersaing dalam trafik biasa. Apabila saluran aktif menjadi sunyi dan sebaliknya, Lindungi kehilangan RM0.62 berbanding Maksimum kini bagi setiap set. Jika aktiviti terkini mengelirukan, utamakan bonus segera. Ini hasil simulasi.')+'</div><p class="section caption"><a href="https://github.com/territoriasmeha8-rgb/pawlift-ai-fur-good/blob/main/VALIDATION.md" target="_blank" rel="noopener noreferrer">'+L('Methods and uncertainty','Kaedah dan ketidakpastian')+'</a></p></article>'
}
const stressData=[
  [0,'+0.232','0.185','0.279','+1.135'],[25,'+0.157','0.112','0.202','+0.443'],
  [50,'+0.091','0.048','0.133','−0.194'],[100,'−0.034','−0.070','0.003','−1.403']
]
function stressDisplay(index){
  const [rate,value,low,high,other]=stressData[index]
  return '<div class="studyCells">'+stat(shortName('limit'),value+' RM')+stat(shortName('protect'),other+' RM')+'</div>'+
    '<p class="caption">'+L('95% interval for the RM5 limit','Selang 95% untuk had RM5')+' · '+low+' '+L('to','hingga')+' '+high+' RM</p>'+
    '<div class="note">'+L([
      'With later gifts unchanged, the RM5 limit changed 539 of 30,000 splits. It won 192 times, tied 29,647 times and lost 161 times on sponsor money at expiry.',
      'When one in four supported cases loses later offers, both alternatives still beat Most now on average.',
      'At 50%, Protect falls behind. The limited option still has a small average advantage.',
      'At full displacement, neither option shows a reliable gain. Favor Most now.'
    ][index],[
      'Jika derma lain kekal, had RM5 mengubah 539 daripada 30,000 agihan. Dana tajaan ketika luput lebih tinggi 192 kali, sama 29,647 kali dan lebih rendah 161 kali.',
      'Jika satu dalam empat kes kehilangan derma kemudian, kedua-dua pilihan masih mengatasi Maksimum kini secara purata.',
      'Pada 50%, Lindungi ketinggalan. Had RM5 masih memberi sedikit kelebihan secara purata.',
      'Jika semua derma kemudian hilang, tiada kelebihan yang jelas. Pilih Maksimum kini.'
    ][index])+'</div>'
}
function stressResult(index){
  if(!Number.isInteger(index)||!stressData[index])return
  document.querySelectorAll('.stress button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
  $('#stressOutcome').innerHTML=stressDisplay(index)
}
function decisionStudy(){
  return '<article class="box section" id="decision"><div class="over">'+L('Donor choice  /  30,000 new simulations','Pilihan penderma  /  30,000 simulasi baharu')+'</div>'+
    '<h3>'+L('What if giving today puts off other donors?','Bagaimana jika derma hari ini menghalang penderma lain?')+'</h3>'+
    '<p class="prose">'+L('The RM5 limit gives up at most RM5 of the immediate bonus, and only for a forecast gain of at least RM5 by expiry. Protect has no such limit. The limit applies only to the immediate bonus.','Had RM5 melepaskan sehingga RM5 bonus segera hanya jika ramalan tambahan sekurang-kurangnya RM5 sebelum luput. Lindungi tiada had ini. Had ini untuk bonus segera sahaja.')+'</p>'+
    '<p class="sub">'+L('Choose the chance that a supported case loses all later offers.','Pilih kebarangkalian kes yang dibantu kehilangan semua tawaran kemudian.')+'</p>'+
    '<div class="variants stress">'+stressData.map(([p],i)=>btn('stress'+i,p+'%','','aria-pressed="'+(i===0)+'"')).join('')+'</div>'+
    '<p class="caption">'+L('Average change in sponsor funds by expiry per gift, compared with Most now','Purata perubahan dana penaja bagi setiap derma ketika luput berbanding Maksimum kini')+'</p>'+
    '<div id="stressOutcome" aria-live="polite">'+stressDisplay(0)+'</div>'+
    '<p class="caption section">'+L('Fixed simulations. These rates are assumptions.','Simulasi tetap. Kadar ini ialah andaian.')+' · <a href="https://github.com/territoriasmeha8-rgb/pawlift-ai-fur-good/blob/main/DecisionStudy.ipynb" target="_blank" rel="noopener noreferrer">'+L('Reproduce the test','Ulang kajian')+'</a></p></article>'
}
startApp()

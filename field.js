// Aggregate rows only. Replay the shipped model locally. Each row can represent many days.
function fieldScores(){
  const blank=()=>({n:0,quiet:0,sum:0}),training=Array.from({length:4},blank),groups=Array.from({length:4},blank)
  const all=blank(),loss=[0,0,0]
  for(const [split,day,recent,ref,n,quiet] of fieldData){
    if(split)continue
    for(const item of [all,training[Math.min(3,day)]]){item.n+=n;item.quiet+=quiet}
  }
  for(const [split,day,recent,ref,n,quiet] of fieldData){
    if(!split)continue
    const k=Math.min(3,day),group=groups[k],prior=training[k]
    const c={day,recent,hours:24,gap:2,target:1,bonus:1}
    const p=Engine.predict(c,trees)[1]/Q
    group.sum+=n*p;group.quiet+=quiet;group.n+=n
    const estimates=[all.quiet/all.n,(prior.quiet+1)/(prior.n+2),p]
    estimates.forEach((v,i)=>loss[i]+=quiet*(1-v)**2+(n-quiet)*v**2)
  }
  const total=groups.reduce((s,g)=>s+g.n,0)
  return {groups,brier:loss.map(x=>x/total)}
}
const fieldPct=v=>(v*100).toFixed(1)+'%'
function fieldBars({n,quiet,sum}){
  const line=(name,v,cls)=>'<div class="fieldLine"><div class="row"><span>'+name+'</span><b>'+fieldPct(v)+'</b></div><div class="fieldTrack" aria-hidden="true"><div class="'+cls+'" style="width:'+fieldPct(v)+'"></div></div></div>'
  return '<p class="sectionTitle">'+L('Chance of no gifts in the next 24 hours','Peluang tiada derma dalam 24 jam seterusnya')+'</p>'+
    line(L('PawLift forecast','Ramalan PawLift'),sum/n,'forecast')+line(L('Observed on Goteo','Rekod Goteo'),quiet/n,'observed')+
    '<p class="caption">'+L(quiet+' of '+n+' matching days had no new gift.',quiet+' daripada '+n+' hari dalam kumpulan ini tiada derma baharu.')+'</p>'
}
function chooseField(i){
  const group=fieldScores().groups[i]
  if(!group)return
  document.querySelectorAll('.fieldPick button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  $('#fieldBars').innerHTML=fieldBars(group)
}
function fieldStudy(){
  const {groups,brier}=fieldScores()
  const headings=[L('Historical average','Purata sejarah'),L('Gift count rule','Peraturan bilangan derma'),'PawLift']
  const repo='https://github.com/territoriasmeha8-rgb/pawlift-ai-fur-good/blob/main/'
  const link=(file,label)=>'<a href="'+repo+file+'" target="_blank" rel="noopener noreferrer">'+label+'</a>'
  return '<article class="box section" id="external"><div class="row wrap"><div class="over">'+L('External test  /  Goteo civic crowdfunding','Ujian luaran  /  Pendanaan awam Goteo')+'</div>'+btn('give',L('Try the planner','Cuba perancang'),'link')+'</div>'+
    '<h2>'+L('Can PawLift spot a quiet day?','Bolehkah PawLift meramal hari tanpa derma?')+'</h2>'+
    '<p class="sub">'+L('We tested the same model on 584 days from 146 later campaigns. Select how many gifts arrived in the previous 24 hours.','Kami menguji model yang sama pada 584 hari daripada 146 kempen terkemudian. Pilih bilangan derma dalam 24 jam sebelumnya.')+'</p>'+
    '<div class="split section"><div class="fieldWell"><div class="sectionTitle" id="fieldLabel">'+L('Gifts in the previous 24 hours','Derma dalam 24 jam sebelumnya')+'</div>'+
    '<div class="variants fieldPick" role="group" aria-labelledby="fieldLabel">'+['0','1','2','3+'].map((v,i)=>btn('bucket'+i,v,'','aria-pressed="'+(i===0)+'"')).join('')+'</div>'+
    '<div id="fieldBars" aria-live="polite" aria-atomic="true">'+fieldBars(groups[0])+'</div></div>'+
    '<div><h3>'+L('All 584 forecasts','Kesemua 584 ramalan')+'</h3><p class="sub">'+L('Lower Brier scores mean smaller errors. Both comparisons use 310 earlier campaigns.','Skor Brier yang rendah bermakna ralat lebih kecil. Kedua-dua kaedah perbandingan menggunakan 310 kempen terdahulu.')+'</p>'+
    '<table><thead><tr><th>'+L('Method','Kaedah')+'</th><th>Brier</th></tr></thead><tbody>'+headings.map((h,i)=>'<tr><td>'+h+'</td><td>'+brier[i].toFixed(4)+'</td></tr>').join('')+'</tbody></table>'+
    '<div class="note">'+L('The model beat a simple gift count rule. Its lead over logistic regression was uncertain. This test covers gift arrivals only. Rescue revenue and sponsor payouts still need a pilot.','Model mengatasi peraturan bilangan derma. Kelebihannya berbanding regresi logistik masih belum pasti. Ujian ini hanya menilai penerimaan derma. Hasil kutipan dan bayaran penaja masih memerlukan kajian rintis.')+'</div></div></div>'+
    '<p class="caption section">'+L('Recomputed in your browser from grouped records.','Dikira semula dalam pelayar anda daripada rekod berkumpulan.')+' · '+link('FieldCheck.ipynb',L('Run the notebook','Jalankan buku nota'))+' · '+link('FIELD.md',L('Methods and source data','Kaedah dan sumber data'))+'</p></article>'
}

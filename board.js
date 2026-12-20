/* Rescue event display. Render identical, self-contained SVG in a tab or offline. */
function Kiosk(engine,seeds,trees,metrics,photo){
  const ink='#261f3e',sub='#69617a',purple='#6440ad',panel='#35265e',gold='#ffd47e',paper='#faf8f2',white='#ffffff',lilac='#eee9fc',pale='#e4dbfa',mint='#d8f5e9',green='#196951',line='#e3dde0'
  let mode,cap,rows,view,receipt,queue,check,version,actions
  const Q=trees.length*10000,rm=v=>'RM'+v,pct=v=>Math.round(100*v)+'%'
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
  function reset(){
    rows=seeds.map(([name,care,b,city,total,g,t,z,day,recent,hours],i)=>{
      const r={name,care,city,total,gap:g/5,target:t/5,bonus:z/5,day,recent,hours,i,enabled:true}
      r.p=engine.predict(r,trees)
      return r
    })
    cap=6;mode='now';view='give';receipt=null;queue=null;version=0
  }
  reset()
  const box=(x,y,w,h,fill,r=0,stroke='none',sw=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>'
  function label(x,y,s,size=24,color=ink,bold=true,anchor='start',serif=false){
    return '<text x="'+x+'" y="'+y+'" fill="'+color+'" font-family="'+(serif?'Fraunces,Georgia':'DM Sans,Arial')+'" font-weight="'+(bold?'700':'400')+'" font-size="'+size+'" text-anchor="'+anchor+'" letter-spacing="'+(serif?-size*.041:0)+'">'+esc(s)+'</text>'
  }
  const round=(x,y,r,f)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"/>'
  const rule=(x,y,w,color=line)=>box(x,y,w,2,color)
  const money=q=>rm((q.spent+q.now)*5)
  function act(key,title,svg){
    actions[key]=title
    return '<g role="button" tabindex="0" aria-label="'+esc(title)+'" data-k="'+key+'" style="cursor:pointer">'+svg+'</g>'
  }
  function button(x,y,w,h,txt,key,bg=white,fg=ink,size=23){
    return act(key,txt,box(x,y,w,h,bg,Math.min(18,h*.4))+label(x+w/2,y+h*.5+size*.34,txt,size,fg,true,'middle'))
  }
  let ct=0
  function portrait(i,x,y,w,r=20){
    const id='face'+(ct++)
    return '<clipPath id="'+id+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+w+'" rx="'+r+'"/></clipPath><g clip-path="url(#'+id+')"><use xlink:href="#sheet" transform="translate('+(x-w*(i%2))+' '+(y-w*(i>=2?1:0))+') scale('+(w*2/1000)+')"/></g>'
  }
  const heart=(x,y,s=1)=>'<path d="M28 46C19 34-1 25 5 11 11-1 25 7 27 19 31 5 45 1 50 11 56 24 37 34 28 46Z" stroke="#f49350" stroke-linecap="round" stroke-linejoin="round" stroke-width="5" fill="none" transform="translate('+x+' '+y+') scale('+s+') rotate(12 28 25)"/>'
  function brand(x,y){
    return '<g transform="translate('+x+' '+y+')"><g transform="rotate(-12 26 26)">'+box(0,0,54,54,purple,19)+round(11,23,4.5,gold)+round(21,15,4.5,gold)+round(32,15,4.5,gold)+round(42,23,4.5,gold)+'<path d="M27 23C34 23 45 38 39 42 35 46 30 41 27 41S19 46 15 42C9 38 20 23 27 23Z" fill="'+gold+'"/></g>'+label(68,41,'PawLift',41,ink,true,'start',true)+'</g>'
  }
  function header(){
    return brand(58,26)+label(317,63,'RESCUE EVENT   /   MALAYSIA',19,sub)+
      button(760,25,170,52,'Gift planner','home',view==='give'?lilac:paper,purple,21)+
      button(940,25,165,52,'Evidence','study',view==='study'?lilac:paper,purple,21)+
      button(1116,25,135,52,'Reset','reset',paper,purple,21)+
      button(1280,25,262,52,'Exit event view','exit',ink,white,21)+rule(0,103,1600)
  }
  function pet(r,x,y,q){
    const i=r.i,active=q.x[i],shade=r.enabled?white:'#f1eee9'
    const chip=r.bonus?rm(5*r.target)+' unlocks +'+rm(r.bonus*5):r.gap?'Direct gifts only':'Bill fully funded'
    const hint=r.bonus?r.hours+'h left   ·   '+pct(r.p[r.target]/Q)+' expiry risk':'No open sponsor pledge'
    const svg=box(x,y,428,244,shade,26,active?'#9f84cf':line,2)+portrait(i,x+17,y+17,116)+
      label(x+153,y+44,r.city,19,sub,false)+label(x+153,y+84,r.name,37,ink,true,'start',true)+label(x+153,y+116,r.care,21,sub)+
      round(x+389,y+37,17,r.enabled?purple:'#d5cdd7')+(r.enabled?'<path d="M-8 0l6 6 10-12" transform="translate('+(x+389)+' '+(y+37)+')" stroke="white" fill="none" stroke-width="3" stroke-linecap="round"/>':'')+
      box(x+17,y+150,394,45,active?lilac:'#f5f2f9',12)+label(x+30,y+181,chip,23,purple)+label(x+22,y+224,hint,19,sub,false)
    return act('pet'+i,'Include '+r.name,svg)
  }
  function planPage(){
    const q=engine.plan(rows,cap,mode)
    let svg=label(58,192,'One gift, more care.',75,ink,true,'start',true)+heart(762,137,1.15)+
      label(61,245,'Pick a budget. Choose the rescues. See what sponsors add.',27,sub,false)+
      label(61,288,'Each bonus pays once when the crowd reaches its target.',22,sub,false)
    rows.forEach((r,i)=>{svg+=pet(r,60+(i%2)*448,323+Math.floor(i/2)*262,q)})
    svg+=box(978,140,564,690,panel,34)+label(1012,200,'Your gift',38,white,true,'start',true)+
      label(1508,197,'DEMO ONLY',18,gold,true,'end')
    ;[10,20,30,50,100].forEach((a,i)=>{svg+=button(1012+i*101,224,92,57,rm(a),'set'+a,cap===a/5?white:'#514074',cap===a/5?panel:white,22)})
    svg+=button(1012,307,237,58,'Most now','now',mode==='now'?'#8563c7':'#24194a',white,22)+
         button(1260,307,247,58,'Protect pledges','protect',mode==='protect'?'#8563c7':'#24194a',white,22)+
         label(1013,405,mode==='now'?'Get the biggest bonus right away.':'Prioritize pledges at risk of expiring.',22,pale,false)+rule(1013,432,494,'#685884')+
         label(1012,521,money(q),74,gold,true,'start',true)+label(1509,516,'for care now',25,white,true,'end')+
         label(1014,564,rm(q.spent*5)+' from you  +  '+rm(q.now*5)+' from sponsors',24,white,false)+
         label(1014,613,q.spent?'Your split':'Choose at least one open bill',20,pale)
    const splits=rows.map((r,i)=>q.x[i]?r.name+' '+rm(5*q.x[i]):'').filter(Boolean)
    svg+=label(1014,652,splits.join('   ·   '),splits.length>3?17:21,white)
    if(q.spent<cap)svg+=label(1014,684,rm((cap-q.spent)*5)+' stays with you.',19,gold)
    if(q.spent)svg+=button(1012,708,186,75,'Compare','compare','#514074',white,22)+button(1210,708,298,75,'Review gift','review',gold,panel,24)
    else svg+=button(1012,708,496,75,'Restore all four cases','reset',gold,panel)
    return svg
  }
  function comparison(){
    const now=engine.plan(rows,cap,'now'),safe=engine.plan(rows,cap,'protect')
    let svg=label(60,196,'Which bonus needs you?',65,ink,true,'start',true)+label(60,248,'A popular appeal might reach its sponsor target without your gift.',28,sub,false)
    ;[now,safe].forEach((q,i)=>{
      const x=60+i*753,fg=i?white:ink
      svg+=box(x,296,727,484,i?panel:white,32,line)+label(x+36,359,i?'Protect pledges':'Most now',38,fg,true,'start',true)+
        label(x+36,424,'Sponsor funds unlocked now',25,fg,false)+label(x+688,424,rm(q.now*5),32,fg,true,'end')+
        label(x+36,483,'Est. extra by the deadline',25,fg,false)+label(x+688,483,rm((q.lift*5/Q).toFixed(2)),32,i?gold:purple,true,'end')+rule(x+36,511,650,i?'#67598a':line)
      let j=0
      rows.forEach((r,k)=>{if(q.x[k]){
        const y=553+(j++)*34
        svg+=label(x+36,y,r.name+'   '+rm(q.x[k]*5),22,fg)+label(x+687,y,r.bonus?'Expiry risk   '+pct(r.p[r.target]/Q)+' → '+pct(r.p[Math.max(0,r.target-q.x[k])]/Q):'Direct gift',21,fg,false,'end')
      }})
      svg+=button(x+36,691,652,63,i?'Protect at-risk pledges':'Maximize the instant bonus',i?'protect':'now',i?gold:lilac,i?ink:purple)
    })
    return svg+label(60,831,'Estimated extra compares with no routed gift, assuming other gifts stay the same. Never add the two figures.',23,sub,false)
  }
  function proof(done){
    const q=done?receipt:queue
    let svg=label(60,193,done?'Gift recorded.':'Review your gift.',66,ink,true,'start',true)+
      label(60,246,done?'One local demo receipt. No funds moved.':'The sponsor bonus is paid once, even if you give again.',27,sub,false)+
      box(60,296,875,503,white,29,line)+label(96,350,'Rescue',23,sub)+label(588,350,'You',23,sub,true,'end')+label(738,350,'Sponsor',23,sub,true,'end')+label(894,350,'Bill left',23,sub,true,'end')
    let j=0
    q.lines.forEach(l=>{
      const y=370+101*(j++)
      svg+=rule(94,y,807)+portrait(l.i,94,y+14,72,14)+label(185,y+61,l.name,29,ink,true,'start',true)+label(588,y+61,rm(l.x),25,ink,true,'end')+
        label(738,y+61,rm(l.b),25,purple,true,'end')+label(894,y+61,l.left?rm(l.left):'Closed',25,l.left?ink:green,true,'end')
    })
    svg+=box(973,296,569,503,panel,30)+label(1012,360,done?'Care funded':'Care to fund',33,white,true,'start',true)+
       label(1012,454,money(q),80,gold,true,'start',true)+label(1012,510,rm(5*q.spent)+' gift   +   '+rm(q.now*5)+' sponsor bonus',26,white,false)+
       rule(1012,550,488,'#67598a')+label(1012,602,'Clinic bills only. Fees covered separately.',22,pale,false)+label(1012,641,'No card, personal data or real money.',22,pale,false)+
       button(1012,693,490,70,done?'Back to gift planner':'Simulate '+rm(5*q.spent)+' gift',done?'home':'confirm',gold,panel,24)
    return svg
  }
  function study(){
    let svg=label(60,195,'Does the forecast help?',65,ink,true,'start',true)+label(60,247,'31 public Malaysian invoice amounts anchor the simulation. Donor activity and sponsors are synthetic.',26,sub,false)
    const a=metrics.forecast.transfer,p=metrics.policy
    svg+=box(60,293,716,510,white,30,line)+label(95,358,'Expiry prediction',39,ink,true,'start',true)+label(95,405,'9,031 test challenges   /   Lower Brier score wins',23,sub,false)
    ;[['Constant',a.constant],['Target only',a.threshold],['Target + time',a.time],['PawLift',a.forest]].forEach(([n,v],i)=>{
      const y=471+i*66
      svg+=label(95,y,n,23,ink)+box(300,y-20,1350*v,23,i===3?purple:'#d5c8eb',11)+label(731,y,v.toFixed(3),25,ink,true,'end')
    })
    svg+=label(95,761,'Unexpected traffic spikes hurt calibration.',22,sub,false)+
      box(800,293,742,510,panel,30)+label(837,358,'Sponsor money by expiry',38,white,true,'start',true)+label(837,405,'Mean extra RM   /   3,000 simulated boards',23,pale,false)
    ;[['Equal split',p.even],['Bonus per ringgit',p.greedy],['Most now',p.now],['Protect pledges',p.protect]].forEach(([n,v],i)=>{
      const y=471+i*61
      svg+=label(837,y,n,25,white)+label(1502,y,rm(v[1].toFixed(2)),27,i===3?gold:white,true,'end')
    })
    return svg+rule(837,686,660,'#67598a')+label(837,728,'Protect vs Most now   +RM0.97   ·   91.7% ties',24,gold)+label(837,770,'95% bootstrap interval   +RM0.61 to +RM1.32',22,pale,false)
  }
  function cover(){
    let s=brand(79,70)+label(80,258,'One gift.',111,ink,true,'start',true)+label(80,379,'More care.',111,ink,true,'start',true)+heart(662,294,1.8)
    s+=label(84,490,'Help a rescue unlock sponsor money',36,sub,false)+label(84,541,'before the pledge expires.',36,sub,false)+
      box(82,629,640,94,panel,26)+label(402,689,'RM30 gift   +   RM55 sponsor bonus',32,gold,true,'middle')+
      label(84,808,'AI FUR GOOD     /     INTERACTIVE DEMO',22,purple)
    for(let i=0;i<4;i++)s+=portrait(i,826+i%2*355,104+Math.floor(i/2)*355,335,64)
    return s
  }
  function render(art=false){
    actions={};ct=0
    const foot=label(60,878,'PawLift    /    Fictional cases and simulated payments only',20,sub,false)+label(1540,878,'On-device forecast    ·    RM0 paid inference',20,sub,true,'end')
    return '<svg role="group" aria-label="PawLift event display" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1600" height="900" viewBox="0 0 1600 900"><defs><image id="sheet" width="1000" height="1000" xlink:href="'+photo+'"/></defs>'+box(0,0,1600,900,paper)+(art?cover():header()+({give:planPage,compare:comparison,review:()=>proof(false),done:()=>proof(true),study})[view]()+foot)+'</svg>'
  }
  function send(action){
    if(!Object.hasOwn(actions,action))return false
    actions={}
    if(action==='reset')reset()
    else if(action==='home')view='give'
    else if(action==='study')view='study'
    else if(action==='compare')view='compare'
    else if(action==='now'||action==='protect'){mode=action;view='give'}
    else if(action.startsWith('pet')){const r=rows[+action.slice(3)];r.enabled=!r.enabled}
    else if(action.startsWith('set'))cap=Number(action.slice(3))/5
    else if(action==='review'){
      const q=engine.plan(rows,cap,mode)
      if(!q.spent)return false
      const lines=rows.map((r,i)=>{
        const b=q.x[i]>=r.target?r.bonus:0
        return {name:r.name,i,x:q.x[i]*5,b:b*5,left:(r.gap-q.x[i]-b)*5}
      }).filter(l=>l.x)
      check=q;queue={...q,lines,version};view='review'
    }else if(action==='confirm'&&queue&&queue.version===version){
      rows=engine.commit(rows,cap,mode,check);receipt=queue;queue=null;version++;view='done'
    }
    return true
  }
  return {render,send,get state(){return {mode,cap,rows,view,receipt,queue,version}}}
}
if(typeof module!=='undefined')module.exports=Kiosk

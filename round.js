/* Build a separate, fictional matching round from the four immutable sample offers.
   Budgets in RM, engine inputs in units of RM5. No session data in a round link. */
const Round=(()=>{
  function source(seeds,engine,trees){
    return seeds.map(([name,t,mt,place,total,gap,target,bonus,day,recent,hours],i)=>{
      const c={name,t,mt,place,total,gap:gap/5,target:target/5,bonus:bonus/5,day,recent,hours,i,enabled:true}
      c.p=engine.predict(c,trees)
      return c
    })
  }
  function valid(b,g,mask){
    return [b,g,mask].every(Number.isSafeInteger)&&b>=5&&b<=85&&b%5===0&&g>=0&&g<=50&&g%5===0&&mask>0&&mask<16
  }
  function parse(hash){
    const m=/^#match1-([1-9]\d?)-(0|[1-9]\d?)-([1-9]\d?)-(en|ms)$/.exec(hash)
    if(!m||m[0]!==hash||!valid(+m[1],+m[2],+m[3]))return null
    return {cap:+m[1],gift:+m[2],pool:+m[3],ms:m[4]==='ms'}
  }
  function hash({cap,gift,pool,ms}){
    if(!valid(cap,gift,pool))throw Error('Invalid round')
    return '#match1-'+[cap,gift,pool,ms?'ms':'en'].join('-')
  }
  function layout(rows,mask){
    return rows.map((c,i)=>mask&(1<<i)?{...c,enabled:true}:{...c,enabled:false,bonus:0,target:0})
  }
  function select(rows,engine,Q,cap,gift,pool){
    if(!valid(cap,gift,pool)||rows.length!==4||!Number.isSafeInteger(Q)||Q<1)return null
    let winner=null
    const candidates=[]
    for(let mask=1;mask<16;mask++){
      if((mask&pool)!==mask)continue
      const plans=layout(rows,mask), offered=plans.filter(c=>c.enabled)
      const reserved=5*offered.reduce((s,c)=>s+c.bonus,0)
      if(reserved>cap||offered.some(c=>!c.bonus))continue
      const q=engine.plan(plans,gift/5,'now')
      let total=0,alone=0
      plans.forEach((c,i)=>{
        total+=c.bonus*(Q-c.p[Math.max(0,c.target-q.x[i])])
        alone+=c.bonus*(Q-c.p[c.target])
      })
      const a={mask,reserved,total,alone,immediate:5*q.now,spent:5*q.spent,n:offered.length}
      candidates.push(a)
      // Maximize the expected amount released, then the immediate amount,
      // number of offers, lower committed reserve and finally lower mask.
      const rank=r=>[r.total,r.immediate,r.n,-r.reserved,-r.mask]
      if(!winner||rank(a).some((v,i,x)=>v>rank(winner)[i]&&x.slice(0,i).every((s,j)=>s===rank(winner)[j])))winner=a
    }
    if(!winner)return null
    return {...winner,feasible:candidates.length}
  }
  function settle(accounts,plan){
    if(!plan||accounts.length!==4||accounts.some((a,i)=>a.retired||a.expired||
       a.ref!==i||!Number.isSafeInteger(a.promised)||a.promised<0||a.promised%5||
       (a.promised>0)!==Boolean(plan.mask&(1<<i))||![0,a.promised].includes(a.paid)||
       !Number.isSafeInteger(a.donor)||a.donor<0||a.donor+a.paid>a.opening)||
       accounts.reduce((s,a)=>s+a.promised,0)!==plan.reserved)throw Error('Reserve mismatch')
    return accounts.map(a=>({...a,expired:a.promised>a.paid}))
  }
  return {source,parse,hash,layout,select,settle}
})()
if(typeof module!=='undefined') module.exports=Round

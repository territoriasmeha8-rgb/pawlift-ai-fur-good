/* Integer money in RM5 units. Identical thresholds, splits and ties to analysis/pawlift.py. */
const Engine=(()=>{
  function check(c){
    const a=[c.gap,c.target,c.bonus,c.day,c.recent,c.hours]
    if(!a.every(Number.isSafeInteger)||Math.min(...a)<0||c.gap>2000||c.target>20||
       c.bonus>16||c.day>60||c.recent>c.day||c.hours<1||c.hours>48||
       (c.bonus>0&&(c.target<1||c.target+c.bonus>c.gap)))throw Error('Invalid campaign')
  }
  function predict(c,trees){
    check(c)
    const features=[c.day,c.recent,c.hours],cdf=Array(21).fill(0)
    for(let t of trees){
      while(t.length===4)t=features[t[0]]<=t[1]?t[2]:t[3]
      for(let i=0;i<cdf.length;i++)cdf[i]+=t[i]
    }
    return cdf
  }
  function score(c,x,mode){
    const now=x>=c.target?c.bonus:0
    const lift=c.bonus*(c.p[c.target]-c.p[Math.max(0,c.target-x)])
    return [...(mode==='protect'?[lift,now]:[now,lift]),+(x+now===c.gap),-(x>0)]
  }
  const better=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]>b[i];return false}
  function plan(cases,cap,mode){
    if(!Number.isSafeInteger(cap)||cap<0||cap>100||!['protect','now'].includes(mode))throw Error('Invalid plan')
    let states=new Map([[0,{v:[0,0,0,0],x:[]}]])
    for(const c of cases){
      check(c)
      const next=new Map(),max=c.enabled===false?0:Math.min(c.gap-c.bonus,cap)
      const scores=Array.from({length:max+1},(_,x)=>score(c,x,mode))
      for(const [s,o] of states)for(let x=0;x<=Math.min(max,cap-s);x++){
        const v=o.v.map((a,i)=>a+scores[x][i]),old=next.get(s+x)
        if(!old||better(v,old.v))next.set(s+x,{v,x:o.x.concat(x)})
      }
      states=next
    }
    const spent=Math.max(...states.keys()),best=states.get(spent)
    return {spent,x:best.x,now:best.v[mode==='now'?0:1],lift:best.v[mode==='now'?1:0]}
  }
  function commit(cases,budget,mode,quote){
    const fresh=plan(cases,budget,mode)
    if(JSON.stringify(fresh)!==JSON.stringify(quote))throw Error('Stale quote')
    if(!fresh.spent)throw Error('Empty quote')
    return cases.map((c,i)=>{
      const x=fresh.x[i],bonus=x>=c.target?c.bonus:0
      const next={...c,gap:c.gap-x-bonus,bonus:c.bonus-bonus,target:Math.max(0,c.target-x)}
      check(next)
      return next
    })
  }
  return {check,predict,score,plan,commit}
})()
if(typeof module!=='undefined')module.exports=Engine

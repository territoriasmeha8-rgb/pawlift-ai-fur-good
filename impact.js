/* Scenario arithmetic, independent of the forecast. Inputs use the planner's RM5 units. */
const Impact=(()=>{
  function replay(rows,a,b,later){
    if(![a.x,b.x,later].every(v=>v.length===rows.length))throw Error('Wrong case count')
    let base=0,now=0,protect=0
    rows.forEach((c,i)=>{
      const y=later[i]
      if(!Number.isSafeInteger(y)||y<0||y>c.target)throw Error('Invalid later support')
      if(!c.bonus||c.enabled===false)return
      if(y>=c.target)base+=c.bonus
      else {
        if(y+a.x[i]>=c.target)now+=c.bonus
        if(y+b.x[i]>=c.target)protect+=c.bonus
      }
    })
    return {base:5*base,now:5*now,protect:5*protect}
  }
  // A replaced case becomes a new example. Unused funds leave that old example.
  function ledger(rows){
    const total={promised:0,paid:0,held:0,returned:0,donor:0}
    for(const r of rows){
      if(![r.promised,r.paid,r.donor].every(n=>Number.isSafeInteger(n)&&n>=0)||r.paid>r.promised)
        throw Error('Invalid reserve')
      total.promised+=r.promised
      total.paid+=r.paid
      total.donor+=r.donor
      total[r.retired||r.expired?'returned':'held']+=r.promised-r.paid
    }
    return total
  }
  return {replay,ledger}
})()
if(typeof module!=='undefined')module.exports=Impact

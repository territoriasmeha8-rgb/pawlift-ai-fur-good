const assert=require('node:assert/strict')
const engine=require('./engine.js'),model=require('./model.json')
const fixtures=require('./parity.json')
for(const f of fixtures){
  const rows=f.data.map(([gap,target,bonus,day,recent,hours],i)=>{
    const c={gap,target,bonus,day,recent,hours}
    c.p=engine.predict(c,model)
    assert.deepEqual(c.p,f.cdf[i])
    return c
  })
  for(const mode of ['now','protect']){
    const q=engine.plan(rows,f.budget,mode)
    assert.deepEqual(q.x,f[mode])
    const paid=engine.commit(rows,f.budget,mode,q)
    assert.equal(paid.reduce((a,c,i)=>a+rows[i].gap-c.gap,0),q.spent+q.now)
    assert.throws(()=>engine.commit(rows,f.budget,mode,{...q,spent:300}))
    assert.equal(engine.plan(rows.map(c=>({...c,enabled:false})),f.budget,mode).spent,0)
  }
}
for(const bad of [-10,101,0.5,NaN])assert.throws(()=>engine.plan([],bad,'now'))
console.log('320 CDFs and 160 routes agree exactly with Python. Conservation, quote and bounds checks passed.')

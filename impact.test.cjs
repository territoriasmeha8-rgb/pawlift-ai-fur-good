const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const I=require('./impact.js'),E=require('./engine.js'),trees=require('./model.json')
const seeds=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'cases.js'),'utf8')+';seeds')
const rows=Array.from(seeds,([name,,,,,g,t,b,day,recent,hours])=>{
  const c={name,gap:g/5,target:t/5,bonus:b/5,day,recent,hours}
  return {...c,p:E.predict(c,trees)}
})
const a=E.plan(rows,6,'now'),b=E.plan(rows,6,'protect')
const run=l=>I.replay(rows,a,b,l)
assert.deepEqual(run([0,0,0,0]),{base:0,now:55,protect:50})
assert.deepEqual(run([0,4,0,0]),{base:35,now:20,protect:50})
assert.deepEqual(run([2,4,3,1]),{base:85,now:0,protect:0})
assert.throws(()=>run([2,4,3,2]))
assert.throws(()=>run([2,4,3,-1]))
assert.throws(()=>run([0,0,0]))
assert.throws(()=>run([2,.5,3,1]))
const settled=(cases,gifts)=>cases.reduce((s,c,i)=>s+(gifts[i]>=c.target?c.bonus*5:0),0)
let checks=0
for(let mask=0;mask<16;mask++){
  const visible=rows.map((c,i)=>({...c,enabled:!!(mask&(1<<i))}))
  for(const cap of [1,2,3,4,6,8,10,12,20,100]){
    const left=E.plan(visible,cap,'now'),right=E.plan(visible,cap,'protect')
    for(let x=0;x<=2;x++)for(let y=0;y<=4;y++)for(let z=0;z<=3;z++)for(let v=0;v<=1;v++){
      const other=[x,y,z,v].map((n,i)=>visible[i].enabled?n:0)
      const r=I.replay(visible,left,right,other)
      assert.equal(r.base,settled(rows,other))
      for(const [m,q] of [['now',left],['protect',right]]){
        const all=other.map((n,i)=>n+q.x[i])
        assert.equal(r[m]+r.base,settled(rows,all))
        assert.ok(r[m]+r.base<=85)
        checks++
      }
    }
  }
}
assert.deepEqual(I.ledger([{promised:35,paid:0,donor:10,retired:true},{promised:25,paid:25,donor:15},{promised:5,paid:0,donor:0}]),
  {promised:65,paid:25,donor:25,held:5,returned:35})
assert.throws(()=>I.ledger([{promised:10,paid:15,donor:5}]))
console.log(checks,'policy outcomes independently reconciled. Reserve accounting and invalid later gifts passed.')

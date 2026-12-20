// Independent enumeration of every eligible offer set and every affordable donor split.
// No call to the production planner inside the oracle.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const Round=require('./round'),E=require('./engine'),T=require('./model.json'),I=require('./impact')
const S=Array.from(vm.runInNewContext(fs.readFileSync(path.join(__dirname,'cases.js'),'utf8')+';seeds'))
const rows=Round.source(S,E,T),Q=T.length*10000
function oracle(m,g){
  const bills=rows.filter((c,i)=>m&(1<<i))
  const reserved=bills.reduce((v,c)=>v+5*c.bonus,0)
  let best
  function visit(i,left,now,total){
    if(i===bills.length){
      if(!best||left<best.left||(left===best.left&&(now>best.now||(now===best.now&&total>best.total))))best={left,now,total}
      return
    }
    const c=bills[i]
    for(let x=0;x<=Math.min(left,c.gap-c.bonus);x++){
      const cash=x>=c.target?c.bonus:0
      const expected=c.bonus*(Q-c.p[Math.max(0,c.target-x)])
      visit(i+1,left-x,now+cash,total+expected)
    }
  }
  visit(0,g/5,0,0)
  return {mask:m,reserved,n:bills.length,immediate:best.now*5,total:best.total,spent:g-5*best.left}
}
const options=new Map()
for(let g=0;g<=50;g+=5){
  const arr=Array.from({length:15},(_,i)=>oracle(i+1,g))
  options.set(g,arr.sort((a,b)=>b.total-a.total||b.immediate-a.immediate||b.n-a.n||a.reserved-b.reserved||a.mask-b.mask))
}
let tests=0,possible=0,closed=0
for(let cap=5;cap<=85;cap+=5)for(let gift=0;gift<=50;gift+=5)for(let pool=1;pool<16;pool++){
  const z={cap,gift,pool,ms:tests%2===0}
  assert.deepEqual(Round.parse(Round.hash(z)),z)
  const actual=Round.select(rows,E,Q,cap,gift,pool)
  const valid=options.get(gift).filter(p=>!(p.mask&~pool)&&p.reserved<=cap)
  const expected=valid[0]
  tests++
  if(!expected){assert.equal(actual,null);continue}
  possible++
  for(const k of Object.keys(expected))assert.equal(actual[k],expected[k],k)
  assert.equal(actual.feasible,valid.length)
  assert.equal(actual.alone,options.get(0).find(p=>p.mask===actual.mask).total)
  assert.ok(actual.immediate*Q<=actual.total*5 && actual.total*5<=Q*actual.reserved)
  const layout=Round.layout(rows,actual.mask)
  for(const budget of [0,1,2,6,10,100]){
    const v=E.plan(layout,budget,'now')
    const records=layout.map((c,i)=>({ref:i,opening:c.gap*5,paid:v.x[i]>=c.target?c.bonus*5:0,promised:c.bonus*5,donor:5*v.x[i]}))
    const settled=I.ledger(Round.settle(records,actual))
    assert.equal(settled.held,0);assert.equal(settled.paid,5*v.now)
    assert.equal(settled.paid+settled.returned,expected.reserved)
    closed++
  }
}
for(const h of ['#match1-51-30-15-en','#match1-0-30-15-en','#match1-85-55-15-en','#match1-5-0-16-en','#match1-5-0-0-en','#match1-10-5-01-en','#match1-50-30-15-ms-extra','#match1-50-30-15-en\n','#match1-10-5-9-it','#match2-10-5-9-en'])assert.equal(Round.parse(h),null)
assert.throws(()=>Round.settle([],{}))
console.log(tests,'sponsor inputs match exhaustive search.',possible,'eligible configurations.',closed,'rounds reconciled.')

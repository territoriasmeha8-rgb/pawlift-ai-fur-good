/* Additional, synthetic, out-of-model validation. Run: node replay.cjs
   All prices in RM5 units until the outcome is calculated. Uses the published
   production JS model and allocator directly. No dependencies or model fitting.
   This is a sensitivity analysis, not an estimate of actual donor behavior. */
'use strict'
const E = require('./engine.js'), trees = require('./model.json')
const fs = require('node:fs'), assert = require('node:assert/strict')
const Q = 10000 * trees.length
// Face values for the PMVet group, as in the public notebook.
const invoices = [158,295,280,330,807,461,20,180,65,690,80,200,240,52,449,463,282,195,252,250,320]
const budgets = [1,2,3,4,5,6,8,10,15,20]
const prices = [1,1,2,2,2,3,4,5,8,10]
const meanPrice = prices.reduce((a,b)=>a+b,0)/prices.length
// Deterministic, local 32-bit PRNG for repeatable simulation.
function randomStream(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function drawBoard(r) {
  const pick = a => a[Math.floor(r()*a.length)]
  // A common attention change affects the whole board. One opportunity
  // per hour, unlike the notebook's lognormal/Poisson model.
  const wave = pick([0.55,1,1,1,1.8])
  const rows = Array.from({length:4},()=>{
    const gap = Math.max(2,Math.floor(pick(invoices)/5*(.15+.81*r())))
    const bonus = r()<.75 ? 1+Math.floor(r()*Math.min(16,gap-1)) : 0
    const target = bonus ? 1+Math.floor(r()*Math.min(20,gap-bonus)) : 0
    const hours = 1+Math.floor(r()*48)
    const chance = pick([.015,.035,.075,.12,.22,.45])
    const burst = pick([.5,1,1,1.5,2])
    let day=0,recent=0
    for(let h=0;h<24;h++) {
      const hit = r()<chance*(h<6?burst:1)
      day+=+hit
      if(h<6) recent+=+hit
    }
    const gifts=Array.from({length:hours},()=>[r(),pick(prices)])
    return {gap,bonus,target,hours,day,recent,gifts,chance,burst,wave}
  })
  return {rows, budget:pick(budgets)}
}
function future(c,setting) {
  // Hold the full history and the proposed ticket sizes fixed across settings.
  // Reversal is deliberately adverse. Channels losing attention replace
  // channels gaining attention after the snapshot.
  const rate=setting==='reversal' ? .18/(1+10*c.chance) : c.chance
  const factor=setting==='quiet'?.35:setting==='surge'?3:1
  return c.gifts.reduce((a,[u,g],h)=>{
    const trend = setting==='reversal'?1:(h<6?c.burst:1)
    return a + (u<Math.min(1,rate*factor*c.wave*trend)?g:0)
  },0)
}
// An interpretable baseline using exactly the same three inputs. A smoothed
// 24-hour pace (one prior gift in 12 hours) gets 2/3 weight and a smoothed
// 6-hour pace (one in 12 hours) gets 1/3. Assume Poisson arrivals and supply
// the true simulation ticket distribution for a deliberately strong control.
// The compound-Poisson recurrence computes P(total < t), t=0..20.
function pace(c) {
  const rate=(2*(c.day+1)/36 + (c.recent+1)/18)/3
  const mu=rate*c.hours, pmf=[Math.exp(-mu)], p=[0]
  let sum=0
  for(let i=0;i<20;i++){
    if(i)pmf[i]=mu/i*prices.reduce((s,t)=>s+(t<=i?t*pmf[i-t]:0),0)/prices.length
    sum+=pmf[i]
    p.push(Math.round(sum*Q))
  }
  return p
}
const names=['immediateOnly','mostNow','deadline','pace','protect']
function interval(d,r) {
  const mean=d.reduce((a,b)=>a+b,0)/d.length
  const boot=Array.from({length:1000},()=>{
    let total=0
    for(let i=0;i<d.length;i++) total+=d[Math.floor(r()*d.length)]
    return total/d.length
  }).sort((a,b)=>a-b)
  return {mean,low:boot[24],high:boot[974],wins:d.filter(x=>x>0).length,ties:d.filter(x=>!x).length,losses:d.filter(x=>x<0).length}
}
function run(n) {
  // Learn deadline-only empirical rates on separate, independent reference
  // draws from this new process. No observations overlap the evaluation set.
  const ref=randomStream(2929301), sample=randomStream(2929302), boot=randomStream(2929303)
  const bins=Array.from({length:8},()=>({n:0,p:Array(21).fill(0)}))
  const band=c=>bins[Math.floor((c.hours-1)/6)]
  for(let i=0;i<4000;i++)for(const c of drawBoard(ref).rows){
    const y=future(c,'steady'), b=band(c)
    b.n++
    for(let t=y+1;t<=20;t++) b.p[t]++
  }
  for(const b of bins)b.p=b.p.map(k=>Math.round(Q*k/b.n))
  const scenarios=['steady','quiet','surge','reversal']
  const store=Object.fromEntries(scenarios.map(s=>[s,{count:0,brier:[0,0,0],out:[]}]))
  for(let i=0;i<n;i++) {
    const {rows,budget}=drawBoard(sample)
    // Only these inputs cross the boundary to prediction or planning.
    const visible=rows.map(({gap,bonus,target,hours,day,recent})=>({gap,bonus,target,hours,day,recent}))
    const withP=f=>visible.map(c=>({...c,p:f(c)}))
    const learned=withP(c=>E.predict(c,trees)), simple=withP(pace), deadline=withP(c=>band(c).p)
    const routes=[E.plan(withP(()=>Array(21).fill(0)),budget,'now'),
      E.plan(learned,budget,'now'), E.plan(deadline,budget,'protect'),
      E.plan(simple,budget,'protect'), E.plan(learned,budget,'protect')]
    assert.ok(routes.every(q=>q.spent===routes[0].spent))
    assert.equal(routes[0].now,routes[1].now)
    for(const scenario of scenarios){
      const record=store[scenario], y=rows.map(c=>future(c,scenario))
      rows.forEach((c,j)=>{
        if(!c.bonus)return
        record.count++
        ;[deadline,simple,learned].forEach((v,k)=>{
          record.brier[k]+=(v[j].p[c.target]/Q-Number(y[j]<c.target))**2
        })
      })
      record.out.push(routes.map(q=>rows.reduce((v,c,j)=>v+
        (y[j]<c.target && y[j]+q.x[j]>=c.target?5*c.bonus:0),0)))
    }
  }
  const report={boards:n,scenarios:{}}
  for(const [k,s] of Object.entries(store)){
    const by=names.map((_,i)=>s.out.reduce((a,row)=>a+row[i],0)/n)
    const delta=(i,j)=>interval(s.out.map(row=>row[i]-row[j]),boot)
    report.scenarios[k]={challenges:s.count,
      brier:Object.fromEntries(['deadline','pace','forest'].map((key,i)=>[key,s.brier[i]/s.count])),
      extraRM:Object.fromEntries(names.map((name,i)=>[name,by[i]])),
      protectVsDeadline:delta(4,2),protectVsPace:delta(4,3),protectVsNow:delta(4,1),tieBreak:delta(1,0)}
  }
  return report
}
const data=run(10000)
const json=JSON.stringify(data,(_,v)=>typeof v==='number'?+v.toFixed(6):v,2)+'\n'
fs.writeFileSync(__dirname+'/replay.json',json)
console.log(json)

/* Unit-test application view logic with an in-memory DOM stub. No network or real browser. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const page=fs.readFileSync(path.join(__dirname,'./index.html'),'utf8')
assert.ok(!page.includes('url(assets/'))
const source=page.split('<script>')[1].split('</script>')[0]
const listeners={},fields={},els={}
function elem(k){return els[k]??={classList:{toggle(){}},open:false,showModal(){this.open=true},close(){this.open=false},addEventListener(t,f){listeners[t]=f},setAttribute(){},focus(){},scrollIntoView(){},checkValidity(){return true},querySelectorAll(){return []},querySelector:elem}}
const ctx={document:{documentElement:{},querySelector:elem,querySelectorAll:()=>[],addEventListener(t,f){listeners[t]=f}},
  location:{hash:''},innerWidth:1280,scrollTo(){},setTimeout(){},clearTimeout(){},FormData:class{constructor(){return new Map(Object.entries(fields))}}}
ctx.window=ctx
vm.createContext(ctx);vm.runInContext(source,ctx)
const click=a=>listeners.click({target:{closest:()=>({dataset:{a}})}})
const get=s=>vm.runInContext(s,ctx)
const text=s=>elem(s).innerHTML
assert.match(text('#quote'),/RM85/)
click('why');assert.match(text('#dialog'),/RM42.77/)
click('protect');assert.match(text('#quote'),/RM80/)
click('review');click('confirm');click('confirm')
assert.equal(get('logs.length'),1)
assert.equal(get('board[0].gap'),0)
assert.equal(get('board[1].bonus'),7)
click('close');click('history');assert.match(text('#main'),/Oyen, Luna, Milo/)
click('restart');click('all');assert.match(text('#quote'),/Select an open rescue/)
click('all');listeners.input({target:{id:'amount',value:'7'}});assert.match(text('#quote'),/multiple of RM5/)
listeners.input({target:{id:'amount',value:'45'}});assert.match(text('#quote'),/RM45 from you/)
click('case0');click('only0');assert.match(text('#quote'),/RM35 stays with you/)
Object.assign(fields,{total:200,gap:60,target:20,bonus:30,day:4,recent:7,hours:2})
click('desk');assert.match(elem('#err').textContent,/Six-hour/)
fields.recent=2;fields.gap=35;listeners.input({target:{}});assert.match(elem('#err').textContent,/fit the unpaid/)
fields.gap=60;listeners.submit({target:{id:'editor'},preventDefault(){}})
assert.equal(get('board[0].bonus'),6);assert.equal(get('board[0].hours'),2)
click('lang');assert.match(text('#main'),/Derma anda/)
click('lang');for(const k in fields)delete fields[k]
Object.assign(fields,{donors:20,gift:25,pool:300,use:80})
click('results');assert.match(text('#math'),/RM705.00/)
fields.donors=0;listeners.input({target:{}});assert.match(text('#math'),/RM0.00/)
console.log('App state and generated markup passed for both languages, inputs, quote, receipt, editing and economics.')

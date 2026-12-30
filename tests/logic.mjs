import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {src} from './browser.mjs';
const bag={};
const session={get:async k=>({[k]:bag[k]}),set:async o=>Object.assign(bag,o),remove:async k=>delete bag[k]};
const ctx=vm.createContext({crypto,chrome:{storage:{session,local:{get:async()=>({})}}}});
for(const f of ['utils/currency','detectors/priceTracker','detectors/scoring','utils/storage','components/assistant'])vm.runInContext(await src(f+'.js'),ctx);
const c=ctx.CS;
test('Indian paise, fractional rupees, missing and ambiguous values',()=>{
 for(const [v,n] of [['₹1,23,456.70',12345670],['0.01',1],['₹99/month',null],['1.333',null],[null,null],['₹99 ₹20',null]])assert.equal(c.paise(v),n);
});
const p={site:'Flipkart',stage:'Product',id:'SKU1',name:'Test item',variant:'Blue',price:99900,qty:1,multiple:false,total:null,fees:[],credits:[]};
test('price changes and optional charges are counted once',()=>{
 const f={selected:true,amount:9900,removable:true,feeLabel:'Protection plan'};
 const t=c.track({...p,stage:'Cart',price:94900,total:104800,fees:[{label:'Protection plan',amount:9900}]},{price:99900},[f]);
 assert.equal(t.unitDelta,-5000);assert.equal(t.delta,4900);assert.equal(t.residual,0);assert.equal(t.savings,9900);assert.equal(t.projected,94900);
});
test('incomplete comparisons have no score',()=>assert.equal(c.score({...p,price:null},{},[]).value,null));
test('baseline persists in opener tabs and stays isolated across unrelated tabs and sites',async()=>{
 await ctx.record({id:1},p);
 assert.equal((await ctx.record({id:2,openerTabId:1},{...p,stage:'Cart'})).price,99900);
 assert.equal(await ctx.record({id:3},{...p,stage:'Cart'}),null);
 assert.equal(await ctx.record({id:1},{...p,site:'Amazon',stage:'Cart'}),null);
 assert.equal(await ctx.record({id:1},{...p,variant:'Green',stage:'Cart'}),null);
 assert.equal((await ctx.record({id:1},{...p,price:89900})).price,99900);
});

test('A perfect score and purchase follow-up use the actual assessment',async()=>{
 const t=c.track(p,null,[]);
 const state={p,t,findings:[],score:c.score(p,t,[])};
 ctx.chrome.runtime={sendMessage:async ({payload})=>({answer:payload.choices[0]})};
 const history=[];
 for(const question of ['Explain my score.', 'should i buy this', 'why?']){
   const answer=await c.answer(question,state,history);
   assert.equal(answer.mode,'Ollama-assisted');
   assert.doesNotMatch(answer.text,/duplicate|identical/);
   if(!history.length)assert.match(answer.text,/100\/100.*No scoring deductions/);
   if(question==='should i buy this')assert.match(answer.text,/₹999/);
   history.push({role:'user',content:question},{role:'assistant',content:answer.text});
 }
});

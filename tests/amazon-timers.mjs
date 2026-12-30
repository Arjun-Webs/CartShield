import {browser,delay} from './browser.mjs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const b=await browser();
try {
 await b.send('Extensions.loadUnpacked',{path:fileURLToPath(new URL('../extension',import.meta.url))});
 await b.call('Fetch.enable',{patterns:[{urlPattern:'https://www.amazon.in/*',resourceType:'Document'}]});
 b.on('Fetch.requestPaused',({params,sessionId})=>b.send('Fetch.fulfillRequest',{requestId:params.requestId,responseCode:200,body:Buffer.from('<h1 id="productTitle">Test item</h1><div id="availability">Available</div><div id="deliveryCountdown">Order within 00:15:00</div>').toString('base64')},sessionId));
 const count=()=>b.evaluate("Number(document.querySelector('#cartshield-root').shadowRoot.querySelector('.widget b').textContent)");
 for(let i=0;i<3;i++){
  await b.call('Page.navigate',{url:'https://www.amazon.in/dp/B000000001?run='+i});await delay(700);
  assert.equal(await count(),0);
  await b.evaluate("document.body.insertAdjacentHTML('beforeend','<div id=dealBadge_feature_div><span>Ends in </span><span role=timer>00:10:20</span></div>')");await delay(550);
  assert.equal(await count(),1);
  await b.evaluate("document.querySelector('[role=timer]').textContent='00:10:19'");await delay(550);assert.equal(await count(),1);
  await b.evaluate("const root=document.querySelector('#cartshield-root').shadowRoot;root.querySelector('.widget').click();root.querySelectorAll('.tab')[1].click()");
  const quotes=await b.evaluate("Array.from(root.querySelectorAll('blockquote'),e=>e.textContent)");assert.equal(quotes.length,1);assert.match(quotes[0],/00:10:19/);
  await b.evaluate("document.querySelector('#dealBadge_feature_div').hidden=true");await delay(550);assert.equal(await count(),0);
  console.log('PASS timer insertion, tick, evidence, removal and delivery exclusion, round',i+1);
 }
} finally {await b.close()}

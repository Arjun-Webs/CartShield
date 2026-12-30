import {browser,delay} from './browser.mjs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const b=await browser(),log=(name,actual)=>console.log('PASS',name,JSON.stringify(actual));
const product='<main data-product-detail><h1>Fixture headphones</h1><em>EMI ₹99</em><strong data-selling-price>₹999</strong><del data-mrp>₹1,299</del><p>Hurry up!</p><p>Only 2 left</p><p>Only 2 left</p><p>Selling fast</p><p>No thanks, I prefer paying more</p><label><input type="checkbox" checked>Extended warranty ₹99</label><label><input id="manual" type="checkbox">Paid membership ₹80</label></main><footer>Deal expires soon</footer>';
const item='<article data-cart-item data-pid="TESTPID"><a href="/headphones/p/itmtest?pid=TESTPID">Fixture headphones</a><b data-selling-price>₹999</b><input type="number" value="1"></article>';
const cart=item+'<section data-price-details><div>Delivery charges ₹49</div><div>Mandatory platform fee ₹10</div><div>Protection plan ₹99</div><div id="coupon"></div><div id="total">Total amount ₹1,157</div></section>';
const viewcheckout='<section><div>Qty: 1</div><div><div>Fixture blue jeans <span>Size: 30</span> 3.8 • (251)</div><span>52%</span><span>₹899</span><span>₹425</span></div></section><section><div>Price Details</div><div><span>Selling Price</span><span>₹899</span></div><div><span>Fees</span><span>₹10</span></div><div><span>Total Amount</span><span>₹435</span></div></section>';
const amazon='<main><h1 id="productTitle">Fixture reader</h1><div id="corePriceDisplay_desktop_feature_div"><span class="priceToPay"><span class="a-offscreen">₹8,999</span></span><span class="basisPrice"><s class="a-offscreen">₹9,999</s></span></div><div id="availability">Only 2 left</div></main>';
const productUrl='https://www.flipkart.com/headphones/p/itmtest?pid=TESTPID';
const S="document.querySelector('#cartshield-root').shadowRoot";
const click=selector=>b.evaluate(S+'.querySelector('+JSON.stringify(selector)+').click()');
const body=()=>b.evaluate(S+".querySelector('.body').innerText");
const check=async(name,needle)=>{const v=await body();assert.ok(v.includes(needle),name+' expected '+needle+' in '+v);log(name,needle)};
const nav=async url=>{await b.call('Page.navigate',{url});await delay(700)};
try{
 const {id:extensionId}=await b.send('Extensions.loadUnpacked',{path:fileURLToPath(new URL('../extension',import.meta.url))});
 await b.call('Fetch.enable',{patterns:[{urlPattern:'https://*',resourceType:'Document'}]});
 b.on('Fetch.requestPaused',({params,sessionId})=>{
  const u=params.request.url;
  const content=u.includes('amazon.in')?amazon:u.includes('/viewcheckout')?viewcheckout:u.includes('/p/')?product:u.includes('example.org')?'<p>Only 2 left</p><p>Service fee ₹10</p>':cart;
  b.send('Fetch.fulfillRequest',{requestId:params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/html; charset=utf-8'}],body:Buffer.from('<!doctype html>'+content).toString('base64')},sessionId);
 });
 // Keep the offline-assistant fixture isolated from any real localhost backend.
 await nav(productUrl);
 const {targetInfos:workers}=await b.send('Target.getTargets');
 const worker=workers.find(t=>t.type==='service_worker' && t.url.includes(extensionId));
 assert.ok(worker);
 const {sessionId:ws}=await b.send('Target.attachToTarget',{targetId:worker.targetId,flatten:true});
 await b.send('Runtime.evaluate',{expression:"globalThis.originalFetch=globalThis.fetch;globalThis.fetch=async()=>new Response(null,{status:503})"},ws);
 await nav(productUrl);await click('.widget');await check('product, selling price','Current unit price\n₹999');await check('MRP / EMI separation','MRP\n₹1,299');
 await check('unique categories and initial selected option','55\nHEURISTIC SCORE');
 await click('.tab:nth-child(3)');
 await b.evaluate(S+`.querySelector('.ask input').focus();const draftField=`+S+`.querySelector('.ask input');draftField.value='Which charges';draftField.setSelectionRange(5,5);document.querySelector('[data-selling-price]').textContent='₹998'`);
 await delay(1100);
 assert.ok(await b.evaluate(S+".activeElement===draftField && draftField.value==='Which charges' && draftField.selectionStart===5"));
 await b.evaluate("document.querySelector('[data-selling-price]').textContent='₹999'");
 await click('.body > button.primary');
 await delay(600);await check('Analyse page opens current assessment','Current unit price\n₹999');
 await click('.tab:nth-child(2)');await check('exact evidence','Only 2 left');
 await click('.card button');assert.equal(await b.evaluate("document.querySelector('main p').getAnimations().length"),1);log('highlight original node',1);
 await b.evaluate("document.querySelector('#manual').scrollIntoView()");
 const pt=await b.evaluate("(()=>{const r=document.querySelector('#manual').getBoundingClientRect();return {x:r.x+5,y:r.y+5}})()");
 for(const type of ['mousePressed','mouseReleased'])await b.call('Input.dispatchMouseEvent',{type,...pt,button:'left',clickCount:1});
 await delay(450);await click('.widget');await click('.tab:nth-child(2)');await check('manual choice','Selected add-on');await click('.tab:nth-child(1)');
 await check('score after manual choice','55\nHEURISTIC SCORE');
 await click('.icon');assert.equal(await b.evaluate(S+".querySelector('.panel').hidden"),true);log('minimize',true);
 await nav('https://www.flipkart.com/viewcart');await click('.widget');await check('journey price change','Your total increased by ₹158 (15.82%).');await check('late mandatory fee scored once','90\nHEURISTIC SCORE');
 await b.evaluate("document.querySelector('input').value='2';document.querySelector('#coupon').textContent='Coupon applied ₹20';document.querySelector('#total').textContent='Total amount ₹2,136'");await delay(500);
 await check('quantity and coupon','Your total increased by ₹138 (6.91%).');await check('coupon credit','−₹20');
 await click('.tab:nth-child(3)');await click('.questions button');await delay(1100);await check('offline status','Ollama unavailable');assert.ok(!(await body()).includes('₹138'));
 await nav('https://www.flipkart.com/checkout');await click('.widget');await check('checkout baseline','First unit price\n₹999');
 await b.call('Page.reload',{});await delay(850);await click('.widget');await check('refresh persistence','First unit price\n₹999');
 await b.evaluate("history.pushState({},'', '/checkout/orderreview');document.querySelector('#total').textContent='Total amount ₹1,162'");await delay(600);await check('order review SPA navigation','ORDER REVIEW');await check('unexplained difference','Unmatched difference\n₹5');
 await b.evaluate("document.querySelector('article').after(document.querySelector('article').cloneNode(true))");await delay(450);await check('multi-item limitation','Multiple items detected.');
 await nav(productUrl);await b.evaluate("document.querySelector('[data-selling-price]').remove()");await delay(450);await click('.widget');await check('missing price','Current unit price\nUnavailable');await check('insufficient data','Insufficient data');
 await nav('https://www.flipkart.com/viewcheckout?checkoutInitiated=true');await click('.widget');
 await check('viewcheckout stage','FLIPKART / CHECKOUT');await check('checkout item name','Fixture blue jeans');await check('checkout variant','Size: 30\nQuantity');await check('checkout selling price','Current unit price\n₹425');await check('checkout fee','Other fees\n₹10');await check('checkout total','Final payable\n₹435');await check('different SKU has no borrowed baseline','First unit price\nUnavailable');
 await nav('https://www.amazon.in/dp/B000000001');await click('.widget');await check('Amazon ASIN and price','Current unit price\n₹8,999');await check('Amazon ID','B000000001');
 await nav(productUrl);await click('.widget');await click('.tab:nth-child(2)');
 await b.evaluate("document.querySelector('main p').remove()");await delay(500);
 await check('detached evidence retained','Previously observed');
 await b.evaluate(S+".querySelector('.card:last-child button').click()");
 assert.ok((await b.evaluate(S+".querySelector('.toast').textContent")).includes('Recorded during Product'));log('evidence fallback','recorded text and stage');
 const child=b.call('Runtime.evaluate',{expression:"window.open('about:blank','child');true",userGesture:true});
 await child;await delay(250);
 const {targetInfos}=await b.send('Target.getTargets');
 const ct=targetInfos.find(t=>t.type==='page' && t.openerId);
 assert.ok(ct,'child with opener');
 const {sessionId:cs}=await b.send('Target.attachToTarget',{targetId:ct.targetId,flatten:true});
 await b.send('Fetch.enable',{patterns:[{urlPattern:'https://*',resourceType:'Document'}]},cs);
 await b.send('Page.navigate',{url:'https://www.flipkart.com/viewcart'},cs);await delay(1000);
 const childText=await b.send('Runtime.evaluate',{expression:S+".querySelector('.widget').click();"+S+".querySelector('.body').innerText",returnByValue:true},cs);
 assert.ok(childText.result.value.includes('First unit price\n₹999'));log('cross-tab baseline','₹999 in child cart');
 await b.send('Target.closeTarget',{targetId:ct.targetId});
 await nav('https://example.org/');assert.equal(await b.evaluate("!!document.querySelector('#cartshield-root')"),false);log('generic site has no retailer widget',true);
 const pop=await b.send('Target.createTarget',{url:'chrome-extension://'+extensionId+'/popup.html',background:true});
 const {sessionId:ps}=await b.send('Target.attachToTarget',{targetId:pop.targetId,flatten:true});
 const popup=async expression=>{
   const result=await b.send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},ps);
   if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
   return result.result.value;
 };
 await delay(700);
 await b.call('Page.bringToFront');
 await popup('update()');
 assert.ok((await popup("document.querySelector('#generic-results').innerText")).includes('Only 2 left'),await popup('document.body.innerText'));
 if(process.env.TEST_OLLAMA==='1'){
   const explanation=await popup(`(async()=>{
     const button=document.querySelector('#generic-results article button');
     await button.onclick();
     return {complete:button.hidden,text:button.nextElementSibling.textContent};
   })()`);
   assert.ok(explanation.complete && explanation.text.trim(),explanation.text);
   log('Ollama popup explanation',explanation.text);
 }
 await popup("document.querySelector('#generic-save').click()");await delay(150);
 await b.evaluate("document.querySelector('p:last-child').textContent='Service fee ₹20'");
 await popup("document.querySelector('#generic-refresh').click()");await delay(200);
 assert.ok((await popup("document.querySelector('#generic-changes').innerText")).includes('Service fee ₹10 → Service fee ₹20'));
 log('generic popup scan and fee checkpoint',true);
 await b.send('Target.closeTarget',{targetId:pop.targetId});
 if(process.env.TEST_OLLAMA==='1'){
   await b.send('Runtime.evaluate',{expression:"globalThis.chatRequests=[];globalThis.fetch=(url,options)=>{if(url.endsWith('/chat'))chatRequests.push(JSON.parse(options.body));return originalFetch(url,options)}"},ws);
   await nav(productUrl);await click('.widget');await click('.tab:nth-child(3)');await click('.questions button');
   for(let i=0;i<90 && !(await body()).includes('Ollama-assisted');i++)await delay(200);
   await check('Ollama retailer panel','Ollama-assisted');
   for(const question of ['Explain my score.', 'should i buy this', 'why?', 'What is evaporation?', 'why?']){
     await b.evaluate(S+`.querySelector('.ask input').value=`+JSON.stringify(question)+';'+S+".querySelector('.ask').requestSubmit()");
     for(let i=0;i<90 && await b.evaluate(S+".querySelector('.ask button').disabled");i++)await delay(200);
     assert.equal(await b.evaluate(S+".querySelector('.card:last-of-type h3').textContent"),'Ollama-assisted');
   }
   const {result}=await b.send('Runtime.evaluate',{expression:'chatRequests.at(-1)',returnByValue:true},ws);
   assert.equal(result.value.question,'why?');
   assert.equal(result.value.history.at(-2).content,'What is evaporation?');
   assert.equal(result.value.history.at(-1).role,'assistant');
   log('Local chat sent the follow-up and preceding exchange',true);
 }
 await nav('chrome-extension://'+extensionId+'/popup.html');
 assert.ok(await b.evaluate("!document.querySelector('#unsupported').hidden"));log('unsupported popup','availability message');
 await b.evaluate("document.querySelector('#clear').click()");await delay(200);assert.equal(await b.evaluate("document.querySelector('#status').textContent"),'History cleared');log('clear history','confirmed');
 await b.evaluate("document.querySelector('#enabled').click()");await delay(200);await nav(productUrl);
 assert.equal(await b.evaluate("!!document.querySelector('#cartshield-root')"),false);log('disabled protection',false);
}finally{await b.close()}

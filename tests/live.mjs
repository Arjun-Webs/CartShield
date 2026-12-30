import {browser,src,delay} from './browser.mjs';
const urls=[
 'https://www.flipkart.com/apple-iphone-16-black-128-gb/p/itmb07d67f995271',
 'https://www.flipkart.com/samsung-galaxy-m06-5g-blazing-black-64-gb/p/itm0c7e356cd6ad6',
 'https://www.flipkart.com/motorola-g45-5g-pantone-moss-128-gb/p/itm2c05672b9a986',
 'https://www.flipkart.com/boat-bluetooth-headset/p/itmb3a87c939ee82',
 'https://www.flipkart.com/apple-iphone-17-pro-black-256-gb/p/itm63a95e8ef1485'
];
const b=await browser();
try{
 for(const url of process.argv.slice(2).length?process.argv.slice(2):urls){
  try{
   await b.call('Page.navigate',{url});
   for(let i=0;i<24;i++){await delay(500);if(await b.evaluate('!!document.querySelector("h1")'))break;}
   const amazon=url.includes('amazon.in');
   for(const f of ['utils/currency','utils/helpers','extractors/flipkartCheckout','extractors/'+(amazon?'amazon':'flipkart')])await b.evaluate(await src(f+'.js'));
   const r=await b.evaluate(`(()=>{const p=CS.${amazon?'amazon':'flipkart'}();const anchor=document.querySelector('${amazon?'#corePriceDisplay_desktop_feature_div':'a[href*="/pp/price-details-bottomsheet"]'}');return {title:document.title,name:p.name,id:p.id,paise:p.price,mrp:p.mrp,visiblePriceArea:anchor?.innerText,fees:p.fees.map(f=>f.text),heading:document.querySelector('h1')?.innerText}})()`);
   const prices=(r.visiblePriceArea || '').match(/₹[\d,]+(?:\.\d{1,2})?/g) || [];
   const status=r.name && r.id && r.paise!==null && prices.length===1 ? (Math.round(Number(prices[0].slice(1).replaceAll(',',''))*100)===r.paise?'PASS':'FAIL') : 'UNVERIFIED';
   console.log(JSON.stringify({status,url,...r}));if(status==='FAIL')process.exitCode=1;
  }catch(e){console.log(url,e.message)}
 }
}finally{await b.close()}

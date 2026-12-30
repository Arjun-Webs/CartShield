import {browser,delay} from './browser.mjs';
import {fileURLToPath} from 'node:url';
const b=await browser();
try{
 const {id}=await b.send('Extensions.loadUnpacked',{path:fileURLToPath(new URL('../extension',import.meta.url))});
 console.log('Installed',id);
 for(const url of ['https://www.flipkart.com/motorola-g45-5g-pantone-moss-128-gb/p/itm2c05672b9a986','https://www.amazon.in/dp/B003D8ZT0C']){
   // Start navigation without blocking on slow retailer subresources.
   await b.evaluate('location.assign('+JSON.stringify(url)+')');
   const expectedHost=JSON.stringify(new URL(url).hostname);
   for(let i=0;i<180;i++){
     await delay(350);
     if(await b.evaluate(`location.hostname===${expectedHost} && !!document.querySelector('#cartshield-root')`))break;
   }
   await delay(1500);
   const panel=await b.evaluate(`(()=>{const root=document.querySelector('#cartshield-root')?.shadowRoot;if(location.hostname!==${expectedHost} || !root)return null;root.querySelector('.widget').click();return root.querySelector('.body').innerText})()`);
   console.log(panel ? 'PASS' : 'UNVERIFIED',url,panel || 'The retailer panel did not load in time.');
 }
}finally{await b.close()}

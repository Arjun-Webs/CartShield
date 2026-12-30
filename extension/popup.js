const $=id=>document.getElementById(id);
let tab;
async function update(){
  [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  const host=new URL(tab?.url || 'about:blank').hostname;
  const demo=new URL(tab?.url || 'about:blank').origin==='http://127.0.0.1:4173';
  const supported=demo || /^(www\.)?(flipkart\.com|amazon\.in)$/.test(host);
  const enabled=(await chrome.storage.local.get('enabled')).enabled!==false;
  $('enabled').checked=enabled;$('details').hidden=!supported;
  $('status').textContent=enabled?'Protection active':'Protection paused';
  const ordinary = /^https?:/.test(tab?.url || '');
  $('unsupported').hidden = ordinary;
  $('generic-open').hidden = !supported || !enabled;
  $('generic').hidden = !ordinary || !enabled || supported;
  if (!$('generic').hidden) await window.scanShoppingSignals();
  if(!supported)return;
  let data;
  try{data=await chrome.tabs.sendMessage(tab.id,{type:'status'})}catch{}
  if(demo && !data){
    $('details').hidden=true;
    $('generic-open').hidden=true;
    $('generic').hidden=!enabled;
    if(enabled)await window.scanShoppingSignals();
    return;
  }
  $('site').textContent=data?.site || host;
  $('stage').textContent=data?.stage || '';
  $('name').textContent=enabled?(data?.name || (data?'Product unavailable':'Reload this tab to start analysis')):'Protection paused';
  const score=data?.score;
  $('value').textContent=score??'—';$('rating').textContent=score==null?'Insufficient data':score>=80?'Low concern':score>=50?'Review recommended':'High concern';
  const ring=document.querySelector('.ring');ring.style.setProperty('--score',(score??0)+'%');ring.style.setProperty('--tone',score>=80?'#54dfaa':score>=50?'#eebe72':'#f8898a');
  $('concerns').textContent=data?.count??'—';$('fees').textContent=data?.fees??'—';
  $('open').disabled=$('ai').disabled=!enabled || !data;
}
$('enabled').onchange=async()=>{await chrome.storage.local.set({enabled:$('enabled').checked});await update()};
for(const [id,page] of [['open','Overview'],['ai','Assistant']])$(id).onclick=async()=>{if(await chrome.tabs.sendMessage(tab.id,{type:'open',page}))window.close()};
$('clear').onclick=async()=>{await chrome.runtime.sendMessage({type:'clear'});await update();$('status').textContent='History cleared'};
update();

$('generic-open').onclick = async () => {
  $('generic').hidden = false;
  await window.scanShoppingSignals();
  $('generic').scrollIntoView();
};

// Service worker owns journey writes. Session storage isolates browser runs.
const session=chrome.storage.session;
const TTL=2*60*60*1000;
async function family(tab,site){
  const key='family:'+site+':'+tab.id;
  let group=(await session.get(key))[key];
  if(!group && tab.openerTabId!=null){
    const parent='family:'+site+':'+tab.openerTabId;
    group=(await session.get(parent))[parent] || crypto.randomUUID();
    await session.set({[parent]:group});
  }
  group ||= crypto.randomUUID();
  await session.set({[key]:group});
  return group;
}
async function record(tab,d){
  if((await chrome.storage.local.get('enabled')).enabled===false || !d.id || d.multiple) return null;
  const group=await family(tab,d.site);
  const key='journey:'+group+':'+d.site+':'+d.id;
  let base=(await session.get(key))[key];
  if(base && Date.now()-base.time>TTL){await session.remove(key);base=null;}
  if(base?.variant && d.variant && base.variant!==d.variant) base=null;
  if(!base && d.stage==='Product' && Number.isSafeInteger(d.price)) base={price:d.price,variant:d.variant,fees:d.fees,stages:[]};
  if(base){
    base.time=Date.now();
    if(d.stage==='Product')base.fees=[...new Set([...base.fees,...d.fees])];
    base.disclosed ||= {};
    for(const label of d.fees)base.disclosed[label] ||= d.stage;
    if(base.stages.at(-1)!==d.stage) base.stages=[...base.stages.slice(-11),d.stage];
    await session.set({[key]:base});
  }
  return base || null;
}

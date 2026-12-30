importScripts('utils/storage.js');
chrome.storage.session.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'});
let queue=Promise.resolve();
chrome.runtime.onMessage.addListener((m,sender,reply)=>{
  if(m.type==='shoppingSignalCount' && sender.tab && Number.isInteger(m.count)){
    chrome.action.setBadgeText({tabId:sender.tab.id,text:m.count>0 ? String(m.count) : ''}).then(()=>reply(true),()=>reply(false));
    return true;
  }
  if(m.type==='ask' || m.type==='chat'){
    (async()=>{
      const res=await fetch('http://127.0.0.1:8766/'+m.type,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(m.payload),signal:AbortSignal.timeout(18000),credentials:'omit',redirect:'error'});
      return res.ok ? await res.json() : null;
    })().then(reply,()=>reply(null));
    return true;
  }
  if(m.type!=='record' && m.type!=='clear') return;
  const task=async()=>{
    if(m.type==='record') return sender.tab ? record(sender.tab,m.data) : null;
    const stored = await session.get(null);
    const historyKeys = Object.keys(stored).filter(key => /^(family:|journey:|cart\/|checkpoint\/)/.test(key));
    await session.remove(historyKeys);
    await chrome.storage.local.set({reset:Date.now()});
    return true;
  };
  queue=queue.then(task,task).then(reply,()=>reply(null));return true;
});

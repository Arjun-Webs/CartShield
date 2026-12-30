(()=>{
  if(document.querySelector('#cartshield-root'))return;
  let ui,view,state,enabled=false,observer,timer,version=0,route='',fingerprint='',stored='',cached=null;
  let history=new Map(),pauseRecording=false;
  const demo=location.origin==='http://127.0.0.1:4173';
  if(location.hostname==='127.0.0.1' && (!demo || !document.getElementById('ld-json') || !document.title.endsWith('ShieldMart') && !document.title.startsWith('ShieldMart —')))return;
  const site=demo?'ShieldMart':location.hostname.endsWith('amazon.in')?'Amazon':'Flipkart';
  const extract=demo?CS.shieldmart:site==='Amazon'?CS.amazon:CS.flipkart;
  const payload=p=>({site,stage:p.stage,id:p.id,variant:p.variant,price:p.price,multiple:p.multiple,fees:p.fees.map(f=>f.label)});
  async function assess(){
    if(!enabled)return;const run=++version;
    if(route!==location.href){route=location.href;history.clear();pauseRecording=false;CS.manualLabels.clear();stored='';fingerprint='';}
    const p=extract(), data=payload(p), sig=JSON.stringify(data);
    if(sig!==stored){
      const base=p.id && !pauseRecording?await chrome.runtime.sendMessage({type:'record',data}):null;
      if(run!==version || !enabled)return;
      cached=base;stored=sig;
    }
    const findings=CS.scan(p),t=CS.track(p,cached,findings);
    findings.push(...CS.extraFindings(p,t));
    const score=CS.score(p,t,findings);
    const current=new Set();
    for(const f of findings){
      const ref=f.evidenceKey || f.category+'|'+f.text;
      current.add(ref);history.set(ref,{...f,el:null});
      if(history.size>40)history.delete(history.keys().next().value);
    }
    const earlier=[...history].filter(([ref])=>!current.has(ref)).map(([,f])=>f);
    state={p,t,findings,score,earlier};ui.widget.querySelector('b').textContent=findings.length;
    const next=JSON.stringify([p,t,findings,score],(k,v)=>k==='el'||k==='roots'||k==='totalEl'?undefined:v);
    if(next!==fingerprint){fingerprint=next;view.refresh()}
  }
  let pendingAt=0;
  function schedule(){
    if(!enabled)return;
    pendingAt ||= performance.now();
    clearTimeout(timer);
    timer=setTimeout(()=>{pendingAt=0;assess().catch(()=>{})}, Math.max(0,Math.min(220,900-(performance.now()-pendingAt))));
  }
  function setEnabled(on){
    if(on===enabled)return;enabled=on;version++;stored='';fingerprint='';cached=null;state=null;history.clear();
    if(!on){observer?.disconnect();clearTimeout(timer);ui?.host.remove();return}
    ui=CS.mount();view=CS.panel(ui,()=>state,assess);
    observer=new MutationObserver(records=>{
      const regions=state?.p.roots || [];
      const important='h1,[data-item-key],[data-cart-item],[data-price-details],[id*=price i],[id*=buybox i],[id*=cart i],[id*=availability i],a[href*="/pp/price-details"],script[type="application/ld+json"]';
      const amazonTimers='[role="timer"],[id*="countdown" i],[id*="deal" i],[class*="dealTimer" i]';
      const relevant=records.some(r=>{
        const el=r.target.nodeType===1?r.target:r.target.parentElement;
        if(!el || el===ui.host)return false;
        if(site==='Amazon' && (el.closest(amazonTimers) || [...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1 && (n.matches(amazonTimers)||n.querySelector(amazonTimers)))))return true;
        if(el.closest(CS.skip))return false;
        if(!regions.length || route!==location.href || regions.some(root=>root.contains(el) || !root.isConnected))return true;
        return [...r.addedNodes].some(n=>n.nodeType===1 && (n.matches(important) || n.querySelector(important)));
      });
      if(relevant)schedule();
    });
    observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','role','checked','aria-checked','hidden','class','style','disabled','required','value','aria-hidden','data-asin']});
    schedule();
  }
  document.addEventListener('change',schedule,true);
  window.addEventListener('pageshow',schedule);window.addEventListener('popstate',schedule);
  window.navigation?.addEventListener('navigatesuccess',schedule);
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area!=='local')return;
    if(changes.enabled)setEnabled(changes.enabled.newValue!==false);
    if(changes.reset){pauseRecording=true;history.clear();stored='';cached=null;fingerprint='';state=null;version++;CS.manualLabels.clear();if(enabled){view.close();schedule()}}
  });
  chrome.runtime.onMessage.addListener((m,s,reply)=>{
    if(m.type==='status'){reply({site,enabled,name:state?.p.name,score:state?.score.value,count:state?.findings.length,fees:state?.t.fees.length,stage:state?.p.stage});return}
    if(m.type==='open' && enabled){view.open(m.page);reply(true)}
  });
  chrome.storage.local.get('enabled').then(r=>setEnabled(r.enabled!==false));
})();

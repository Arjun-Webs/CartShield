CS.rules=[
 ['Urgency pressure',/hurry (?:up|now)|(?:offer|deal) (?:ends|expires) (?:in|soon)|limited[- ]time offer/i,'This wording encourages a quick decision.','Check the price and terms at your own pace.'],
 ['Scarcity pressure',/only \d+ (?:items? )?(?:left|remaining)|almost sold out|limited stock(?: available)?|last few remaining/i,'The page calls attention to limited stock.','Decide whether the item fits your needs.'],
 ['Social pressure',/\d[\d,]* people (?:are viewing|(?:have )?bought)|selling fast/i,'This message highlights other shoppers’ activity.','Compare the product against your own requirements.'],
 ['Confirmshaming',/prefer paying more|don['’]t (?:want to save money|care about protection)/i,'The decline option uses emotionally loaded language.','Choose the option you actually want.']
];
CS.manual=new WeakSet();
CS.initial=new WeakMap();
CS.choiceKey=e=>e.labels?.[0]?.innerText || e.getAttribute('aria-label') || e.id;
CS.manualLabels=new Set();
const choice='input[type=checkbox],input[type=radio],[role=checkbox],[role=switch]';
for(const event of ['click','change'])document.addEventListener(event,e=>{
  if(!e.isTrusted || !e.target.matches?.(choice)) return;
  const k=CS.choiceKey(e.target);
  if(!k || k.length>180 || !/protection|warranty|insurance|membership|additional service/i.test(k))return;
  CS.manual.add(e.target);CS.manualLabels.add(k);
},true);
CS.scan=p=>{
  const found=[],seen=new Set();
  function add(category,text,el,explanation,action,extra={}){
    const key=category+'|'+text;if(seen.has(key))return;seen.add(key);
    found.push({category,text,el,stage:p.stage,explanation,action,severity:category==='Preselected add-on'?'High':'Review',...extra});
  }
  const timerRoots=[];
  if(p.site==='Amazon'){
    const candidates=document.querySelectorAll('[role="timer"],[id*="countdown" i],[class*="dealTimer" i],[id*="dealTimer" i],#dealBadge_feature_div,#dealprice_feature_div,[data-csa-c-content-id*="deal" i]');
    for(const candidate of candidates){
      if(!CS.visible(candidate) || candidate.closest('[id*=review i],[class*=review i],[id*=delivery i],[id*=sims i],[id*=recommend i]'))continue;
      let el=candidate;
      for(let depth=0;el && depth<4;depth++,el=el.parentElement){
        const text=CS.txt(el),spoken=el.getAttribute('aria-label')||'';
        if(text.length>220 || /order within|deliver(?:y|ed)|arrives/i.test(text+' '+spoken))break;
        const clock=/\b\d{1,3}\s*:\s*[0-5]\d(?:\s*:\s*[0-5]\d)?\b|\b\d+\s*(?:hours?|hrs?|minutes?|mins?|seconds?|secs?|[hms]\b)/i;
        const deal=/ends? in|expires? in|time left|deal ends|offer ends/i;
        const semantic=/deal|lightning/i.test(candidate.id+' '+candidate.className);
        const evidence=[text,spoken].find(v=>clock.test(v) && (deal.test(v)||semantic));
        if(evidence){
          if(!timerRoots.some(other=>other.contains(el)||el.contains(other))){
            timerRoots.push(el);
            add('Urgency pressure',evidence,el,'This countdown shows time remaining on a shopping offer.','Review the price and terms before deciding.',{evidenceKey:'amazon-countdown-'+timerRoots.length});
          }
          break;
        }
      }
    }
  }
  for(const r of p.roots){
    const walker=document.createTreeWalker(r,NodeFilter.SHOW_TEXT);
    let node;
    while(node=walker.nextNode()){
      const el=node.parentElement,raw=node.textContent.trim();
      if(!raw || raw.length>240 || !CS.visible(el) || el.closest('[id*=review i],[class*=review i],a[href*="/ratings"]'))continue;
      for(const [category,re,why,act] of CS.rules) if(re.test(raw) && !(category==="Urgency pressure" && timerRoots.some(timer=>timer.contains(el)))) add(category,raw,el,why,act);
    }
    for(const el of r.querySelectorAll(choice)){
      const label=el.labels?.[0] || el.closest('label') || el.parentElement;
      if(!CS.visible(label)) continue;
      const text=CS.txt(label) || el.getAttribute('aria-label') || '';
      if(text.length>180 || !/protection|warranty|insurance|membership|additional service/i.test(text))continue;
      const checked=el.checked ?? (el.getAttribute('aria-checked')==='true');
      if(!CS.initial.has(el))CS.initial.set(el,checked);
      if(!checked)continue;
      const recurring=/per (?:month|year)|\/(?:mo(?:nth)?|yr|year)|monthly|annually|from ₹/i.test(text);
      const amount=recurring?null:CS.amount(text),manual=CS.manual.has(el)||CS.manualLabels.has(CS.choiceKey(el));
      const pre=CS.initial.get(el) && !manual;
      add(pre?'Preselected add-on':'Selected add-on',text,label,pre?'This option was checked when first observed.':'This option is currently selected.', 'Review the option and its price before paying.',{selected:true,amount,feeLabel:/warranty|protection|insurance/i.test(text)?'Protection plan':'Additional service',removable:el.type==='checkbox' && !el.disabled && !el.required && !el.matches('[aria-disabled=true]')});
    }
  }
  return found;
};
CS.extraFindings=(p,t)=>{
  const out=[];
  if(t.base && p.stage!=='Product') for(const f of p.fees){
    if(f.amount>0 && !t.base.fees.includes(f.label) && f.label!=='Protection plan')out.push({
      category:'Late fee disclosure',severity:'Review',text:f.text,el:f.el,stage:p.stage,
      explanation:'This fee was first recorded at '+(t.base.disclosed?.[f.label]||p.stage).toLowerCase()+'. It was absent from the recorded product details.',action:'Check the charge in the order summary.',
      mandatory:/mandatory|required|non.optional/i.test(f.text)
    });
  }
  if(t.residual>0 && t.delta>0)out.push({category:'Unexplained increase',severity:'Review',text:CS.txt(p.totalEl),el:p.totalEl,stage:p.stage,explanation:CS.money(t.residual)+' of the total is unmatched by the visible breakdown.',action:'Review the itemised total before paying.'});
  return out;
};

CS.node=(tag,cls,text)=>{
  const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;
};
CS.button=(label,fn,cls='quiet')=>{const e=CS.node('button',cls,label);e.onclick=fn;return e};
CS.panel=(ui,get,refreshAssessment)=>{
  const {panel,widget}=ui,n=CS.node;
  const head=n('header','bar'),brand=n('strong','brand');brand.innerHTML=CS.shield+'CartShield <i>AI</i>';
  const tabs=n('nav','tabs'),body=n('div','body');
  let page='Overview',messages=[],key='',busy=false;
  const close=()=>{panel.hidden=true;widget.hidden=false;widget.focus()};
  head.append(brand,CS.button('−',close,'icon'),CS.button('×',()=>{close();page='Overview'},'icon'));
  head.children[1].ariaLabel='Minimize analysis';head.children[2].ariaLabel='Close analysis';
  const tabButtons=['Overview','Evidence','Assistant'].map(label=>CS.button(label,()=>{page=label;draw()},'tab'));
  tabs.append(...tabButtons);panel.append(head,tabs,body);
  panel.onkeydown=e=>{if(e.target.matches('input'))e.stopPropagation();if(e.key==='Escape')close()};
  function card(title){const c=n('section','card');c.append(n('h3','',title));body.append(c);return c}
  function row(c,k,v){const r=n('div','row');r.append(n('span','',k),n('strong','',v));c.append(r)}
  function evidence(f){
    close();
    const live=f.el?.isConnected && CS.visible(f.el);
    if(live){
      f.el.scrollIntoView({behavior:'smooth',block:'center'});
      f.el.animate([{outline:'4px solid #f2b34c',outlineOffset:'4px'},{outline:'4px solid #f2b34c',outlineOffset:'4px'},{outline:'0px solid transparent'}],{duration:4200});
    }
    const note=n('div','toast',live?f.explanation:'Recorded during '+f.stage+' · “'+f.text+'”');
    note.setAttribute('role','status');ui.shadow.append(note);setTimeout(()=>note.remove(),4800);
  }
  async function analysePage(){
    page='Overview';
    draw();
    await refreshAssessment();
  }
  async function ask(q){
    if(!q.trim() || busy)return;
    if(/^(?:please\s+)?analy[sz]e (?:this |the )?page[.!?]?$/i.test(q.trim()))return analysePage();
    const history=messages.filter((m,i)=>m.who!=='Status' && messages[i+1]?.who!=='Status').slice(-4).map(m=>({
      role:m.who==='You'?'user':'assistant',content:m.text.slice(0,1200)
    }));
    const requestKey=key;busy=true;messages.push({who:'You',text:q.slice(0,300)});draw();
    try{const a=await CS.answer(q,get(),history);if(key===requestKey)messages.push({who:a.mode,text:a.text});}
    finally{if(requestKey===key){busy=false;if(page==='Assistant')draw()}}
  }
  function draw(){
    const a=get();if(panel.hidden || !a)return;
    const {p,t,score,findings}=a;
    const identity=[p.site,p.id,p.stage].join('|');
    if(key!==identity){key=identity;messages=[];busy=false}
    const scroll=body.scrollTop;body.replaceChildren();
    tabButtons.forEach(b=>b.setAttribute('aria-pressed',b.textContent===page));
    if(page==='Assistant'){
      body.append(n('div','eyebrow','SHOPPING ASSISTANT'),n('h2','','Ask CartShield'),n('p','muted','Your question, recent chat and page assessment go to Ollama on this computer.'));
      body.append(CS.button('Analyse page',analysePage,'primary'));
      const qs=n('div','questions');CS.questions.forEach(q=>qs.append(CS.button(q,()=>ask(q))));body.append(qs);
      for(const m of messages){const c=card(m.who);c.append(n('p','',m.text))}
      const form=n('form','ask'),input=n('input');input.placeholder='Ask a question…';input.spellcheck=true;input.maxLength=300;input.ariaLabel='Shopping question';
      const send=n('button','primary',busy?'Thinking…':'Ask');send.disabled=busy;
      form.append(input,send);form.onsubmit=e=>{e.preventDefault();ask(input.value)};body.append(form);
      body.scrollTop=messages.length?body.scrollHeight:0;return;
    }
    if(page==='Evidence'){
      body.append(n('div','eyebrow','PAGE INSPECTION'),n('h2','','Recorded evidence'));
      if(!findings.length && !a.earlier.length)body.append(n('p','muted','No matching cues in the inspected purchase details.'));
      for(const f of [...findings,...a.earlier]){const c=card(f.category);c.append(n('small','flag '+(f.severity==='High'?'high':''),(f.el?f.severity:'Previously observed')+' · '+f.stage),n('blockquote','',f.text),n('p','',f.explanation+' '+f.action),CS.button('Show evidence',()=>evidence(f)))}
      body.scrollTop=scroll;return;
    }
    body.append(n('div','eyebrow',p.site.toUpperCase()+'  /  '+p.stage.toUpperCase()),n('h2','',p.name || (p.stage==='Browsing'?'Waiting for a product':p.stage==='Checkout'?'Checkout summary':'Product unavailable')));
    if(p.stage==='Browsing'){body.append(n('p','muted','Open a product to start tracking its price.'));return}
    const hero=n('div','hero'),dial=n('div','dial');dial.style.setProperty('--score',(score.value??0)+'%');
    const tone=score.value===null?'#8495a5':score.value>=80?'#44dda8':score.value>=50?'#f2bd69':'#ff898c';
    dial.style.setProperty('--tone',tone);dial.append(n('strong','',score.value??'—'));
    const caption=n('div');caption.append(n('div','eyebrow','HEURISTIC SCORE'),n('h3','',score.label),n('small','muted',findings.length+' recorded '+(findings.length===1?'signal':'signals')));hero.append(dial,caption);body.append(hero);
    if(Object.keys(score.reasons).length){const c=card('Score deductions');for(const [k,v] of Object.entries(score.reasons))row(c,k,'−'+v)}
    if(p.multiple || (p.stage!=='Product' && !t.base))body.append(n('p','notice',p.multiple?'Multiple items detected. Product comparison is limited.':'This checkout could not be matched to a recorded product variant. Amounts below come from this page.'));
    let c=card('Product details');row(c,'Product ID',p.id||'Unavailable');row(c,'Variant',p.variant||'Unavailable');row(c,'Quantity',p.qty??'Unavailable');row(c,'MRP',CS.money(p.mrp));row(c,'Discount',p.discount===null?'Unavailable':p.discount+'%');
    c=card('Price breakdown');row(c,'First unit price',CS.money(t.base?.price));row(c,'Current unit price',CS.money(p.price));
    if(t.unitDelta)row(c,'Unit price change',CS.money(t.unitDelta));
    if(t.baseline!==null && p.qty>1)row(c,'Original price × '+p.qty,CS.money(t.baseline));
    for(const v of p.credits)row(c,'Applied coupon','−'+CS.money(v.amount));
    row(c,'Final payable',CS.money(p.total));if(t.delta!==null)c.append(n('p','summary',CS.deltaText(t)));
    if(t.residual)row(c,'Unmatched difference',CS.money(t.residual));
    c=card('Additional charges');if(!t.fees.length)c.append(n('p','muted','No itemised charges identified.'));for(const v of t.fees)row(c,v.label,CS.money(v.amount));
    c=card('Potentially avoidable expenses');c.append(n('p','',t.savings?CS.money(t.savings)+' in selected, optional controls.':'No priced, removable option verified.'));
    body.append(CS.button('View evidence ('+findings.length+')',()=>{page='Evidence';draw()}),CS.button('Ask CartShield AI',()=>{page='Assistant';draw()},'primary'));
    body.scrollTop=scroll;
  }
  function open(target='Overview'){page=target;widget.hidden=true;panel.hidden=false;draw();head.children[1].focus()}
  widget.onclick=e=>{if(!e.detail || !ui.wasDragged())open()};
  function refresh(){
    const p=get()?.p;
    if(page==='Assistant' && p && key===[p.site,p.id,p.stage].join('|'))return;
    draw();
  }
  return {open,refresh,close,get page(){return page}};
};

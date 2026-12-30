CS.shield = '<svg viewBox="0 0 32 36" width="26" height="29" fill="none" aria-hidden="true"><path d="M16 2 29 7v10c0 8-7 13-13 17C10 30 3 25 3 17V7Z" fill="#32dda0"/><path d="m9 17 5 5 9-10" stroke="#092822" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
CS.mount = () => {
  const host=document.createElement('div');
  host.id='cartshield-root';
  host.style.cssText='all:initial!important;position:fixed!important;inset:0!important;z-index:2147483646!important;pointer-events:none!important;';
  const shadow=host.attachShadow({mode:'open'});
  const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href=chrome.runtime.getURL('components/styles.css');
  shadow.append(sheet);
  const widget=document.createElement('button');
  widget.className='widget'; widget.innerHTML=CS.shield+'<span>CartShield <small>Protection active</small></span><b>0</b>';
  const panel=document.createElement('section'); panel.className='panel';panel.hidden=true;panel.setAttribute('aria-label','CartShield analysis');
  shadow.append(widget,panel);
  document.documentElement.append(host);
  let start, dragged=false;
  widget.onpointerdown=e=>{start=[e.clientX,e.clientY,widget.offsetLeft,widget.offsetTop];dragged=false;widget.setPointerCapture(e.pointerId)};
  widget.onpointermove=e=>{
    if (!start) return;
    const dx=e.clientX-start[0],dy=e.clientY-start[1];
    if(Math.abs(dx)+Math.abs(dy)>5) dragged=true;
    if(dragged) Object.assign(widget.style,{left:Math.max(0,Math.min(innerWidth-widget.offsetWidth,start[2]+dx))+'px',top:Math.max(0,Math.min(innerHeight-widget.offsetHeight,start[3]+dy))+'px',right:'auto',bottom:'auto'});
  };
  widget.onpointerup=widget.onpointercancel=()=>{start=null};
  return {host,shadow,widget,panel,wasDragged:()=>dragged};
};

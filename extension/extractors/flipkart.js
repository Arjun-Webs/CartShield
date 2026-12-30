CS.flipkart = () => {
  const p=CS.blank('Flipkart',CS.stage(location.pathname,'Flipkart'));
  if (p.stage==='Browsing') return p;
  if (p.stage!=='Product') {
    const links=[...document.querySelectorAll('a[href*="/p/"]')].filter(CS.visible);
    const items=links.map(a=>{
      const known=a.closest('[data-cart-item],.zab8Yh,._1AtVbE:has(input)');
      if(known)return known;
      let r=a.parentElement;
      for(let i=0;r && i<8;i++,r=r.parentElement){
        if(r.querySelector('input[type=number],input.p6sArZ,input._253qQJ,select[name=quantity]') && CS.txt(r).includes('₹'))return r;
      }
      return null;
    }).filter(Boolean);
    const summary=[...document.querySelectorAll('[data-price-details],.U79UWc,.BgmRze')];
    for (const el of document.querySelectorAll('main span,main h2,#container span')) {
      if (CS.txt(el).toLowerCase()==='price details' && CS.visible(el)) {
        let r=el.parentElement;
        for(let i=0;r&&i<6;i++,r=r.parentElement) if(/total amount|amount payable/i.test(CS.txt(r)) && CS.txt(r).length<1500){summary.push(r);break;}
      }
    }
    CS.cart(p,items,summary,'a[href*="/p/"]','[data-selling-price]|.LAlF6k|._2-ut7f','input[type=number]|input.p6sArZ|input._253qQJ|select');
    const unmatched=links.some(a=>!items.some(r=>r.contains(a)) && CS.id(a.href,p.site)!==p.id);
    if(items.length && unmatched){p.multiple=true;p.id=null;p.name=null;p.qty=null;p.price=null;}
    return CS.flipkartCheckout(p);
  }
  const heading=CS.first(document,'h1');
  const name=CS.txt(heading);
  let products=[];
  for(const s of document.querySelectorAll('script[type="application/ld+json"]')){
    try{const data=JSON.parse(s.textContent);products.push(...[data].flat().flatMap(v=>v?.['@graph']||v).filter(v=>v?.['@type']==='Product'));}catch{}
  }
  const pid=new URL(location.href).searchParams.get('pid');
  const matches=products.filter(v=>(!pid || !v.sku || v.sku===pid) && (!name || name===v.name));
  const product=matches.length===1 ? matches[0] : null;
  p.id=pid || product?.sku || CS.id(location.href,p.site);
  p.name=name || product?.name || null;
  p.variant=product?.color || null;
  const priceLink=[...document.querySelectorAll('a[href*="/pp/price-details-bottomsheet"]')].find(e=>CS.visible(e) && (!pid || new URL(e.href).searchParams.get('pid')===pid));
  const region=heading?.closest('[data-product-detail],.C7fEHH,.aMaAEs') || heading?.parentElement?.parentElement;
  p.roots=[region,priceLink?.closest('[data-item-key]'),...document.querySelectorAll('[data-purchase-options],a[href*="/pp-protect-promise-fee"]')].filter(Boolean);
  const current=region && CS.first(region,'[data-selling-price]|.Nx9bqj.CxhGGd|._30jeq3._16Jk6d');
  p.price=CS.paise(CS.txt(current));
  if(priceLink){
    p.id=pid || new URL(priceLink.href).searchParams.get('pid') || p.id;
    const leaves=[...priceLink.querySelectorAll('*')].filter(e=>!e.childElementCount && CS.visible(e));
    const prices=leaves.filter(e=>CS.paise(CS.txt(e))!==null && CS.txt(e).startsWith('₹'));
    const selling=prices.filter(e=>!e.closest('del,s') && !/line-through/.test(getComputedStyle(e).textDecorationLine));
    if(selling.length===1) p.price=CS.paise(CS.txt(selling[0]));
    const original=leaves.find(e=>CS.paise(CS.txt(e))!==null && (e.closest('del,s') || /line-through/.test(getComputedStyle(e).textDecorationLine)));
    if(original) p.mrp=CS.paise(CS.txt(original));
  }
  if(p.price===null && product?.offers?.['@type']==='Offer' && product.offers.priceCurrency==='INR') p.price=CS.paise(product.offers.price);
  if(region && p.mrp===null) p.mrp=CS.paise(CS.txt(CS.first(region,'[data-mrp]|.yRaY8j.A6\\+E6v|._3I9_wc._2p6lqe')));
  if(p.mrp && p.price!==null && p.price<=p.mrp) p.discount=Math.round(100*(p.mrp-p.price)/p.mrp);
  for(const block of document.querySelectorAll('[data-item-key]')){
    if(block.querySelector('[data-item-key]'))continue;
    const text=CS.txt(block);
    if(text.length<1500 && /^(shop with peace of mind|digital plans with this product|limited time offer|only \d+ left|delivery & installation)/i.test(text))p.roots.push(block);
  }
  CS.rows(p);
  return p;
};

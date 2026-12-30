CS.skip = 'nav,footer,aside,script,style,textarea,input[type=password],[hidden],[aria-hidden=true],[inert],#cartshield-root,[class*=recommend i],[id*=recommend i],[id*=carousel i],[class*=carousel i],[id*=customerReview i],[data-component-type="sp-sponsored-result"],[data-asin][data-index],a[href*="ctx="][href*="/p/"]';
CS.visible = e => !!e && !e.closest(CS.skip) && e.checkVisibility({visibilityProperty:true,opacityProperty:true}) && !!e.getClientRects().length;
CS.txt = e => e?.innerText?.trim().replace(/\s+/g,' ') || '';
CS.first = (r, selectors) => {
  for (const s of selectors.split('|')) {
    const e = [...r.querySelectorAll(s)].find(CS.visible);
    if (e) return e;
  }
};
CS.stage = (path,site) => {
  if (/order.?review|\/spc(?:\/|$)|revieworder/i.test(path)) return 'Order review';
  if (/\/(?:viewcheckout|checkout)(?:\/|$)|\/buy\/|\/checkouts\//i.test(path)) return 'Checkout';
  if (/viewcart|\/cart(?:\/|$)|\/cart\/view/i.test(path)) return 'Cart';
  if ((site==='Flipkart' ? /\/p\/itm[\w]+/i : /\/(?:dp|gp\/product)\/[A-Z0-9]{10}/i).test(path)) return 'Product';
  return 'Browsing';
};
CS.id = (s,site) => {
  try {
    const u=new URL(s,location.href);
    return site==='Flipkart' ? (u.searchParams.get('pid') || u.pathname.match(/\/p\/(itm\w+)/i)?.[1]) : u.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i)?.[1];
  } catch { return null; }
};
CS.blank = (site,stage) => ({site,stage,id:null,name:null,variant:null,price:null,mrp:null,discount:null,qty:stage==='Product'?1:null,total:null,fees:[],credits:[],roots:[],multiple:false});
CS.amount = text => {
  const amounts = text.match(/₹\s*[\d,]+(?:\.\d{1,2})?/g) || [];
  return amounts.length===1 ? CS.paise(amounts[0]) : null;
};
CS.feeTypes = [
 ['Delivery',/delivery (?:fee|charge)|shipping (?:fee|charge)/i],['Platform',/platform fee/i],
 ['Handling',/handling (?:fee|charge)/i],['Packaging',/packag(?:ing|e) (?:fee|charge)/i],
 ['Protection',/protect(?:ion| promise) fee/i],['Tax',/^(?:additional tax|tax payable|estimated tax)/i],
 ['Service',/service (?:fee|charge)/i],['Protection plan',/protection plan|extended warranty|insurance/i]
];
// Read short label/value pairs inside identified purchase regions only.
CS.rows = p => {
  const seen = new Set();
  for (const root of p.roots) for (const el of [root,...root.querySelectorAll('span,div,li,tr,p,label,a')]) {
    if (el.childElementCount>4 || !CS.visible(el)) continue;
    const t=CS.txt(el);
    if (!t || t.length>96 || seen.has(t) || /emi|bank offer|you (?:will )?save|inclusive of|cashback/i.test(t)) continue;
    if ([...el.children].some(c=>CS.txt(c)===t)) continue;
    let n=CS.amount(t);
    if (n===null && /\bfree\b/i.test(t) && !t.includes('₹')) n=0;
    if (n===null) continue;
    if (/^(?:total amount|amount payable|grand total|order total|total payable|total payment)\s*[:₹\s]/i.test(t)) {
      p.total=n; p.totalEl=el;
    }
    const fee=CS.feeTypes.find(([,pattern])=>pattern.test(t));
    if (fee && !/\b(?:up to|from|worth|save|waived|offer|add for)\b/i.test(t) && !el.closest('label') && !el.querySelector('input,[role=checkbox]') && (!/plan|warranty|insurance/i.test(t) || p.stage!=='Product')) {
      if (!p.fees.some(f=>f.label===fee[0] && f.amount===n)) p.fees.push({label:fee[0],amount:n,text:t,el});
    } else if (/^(?:coupon (?:applied|discount|savings)|promotional discount|promo applied|coupon applied)/i.test(t)) {
      if (!p.credits.some(c=>c.text===t)) p.credits.push({text:t,amount:n});
    }
    seen.add(t);
  }
};
CS.cart = (p, items, summary, links, price, quantity) => {
  const rows=[...new Set(items)].filter(CS.visible);
  p.roots=[...rows,...summary.filter(CS.visible)];
  p.multiple=rows.length>1;
  if (rows.length===1) {
    const r=rows[0], link=[...r.querySelectorAll(links.replaceAll('|',','))].find(el=>CS.visible(el) && CS.txt(el)) || CS.first(r,links);
    p.id=r.dataset.asin || r.dataset.pid || (link && CS.id(link.href,p.site));
    p.name=CS.txt(link) || null;
    p.price=CS.paise(CS.txt(CS.first(r,price)));
    const q=CS.first(r,quantity);
    const v=q?.value || CS.txt(q).match(/^(?:Qty:?\s*)?(\d+)$/i)?.[1];
    if (/^[1-9]\d{0,2}$/.test(v)) p.qty=Number(v);
    p.variant=CS.txt(CS.first(r,'[data-variant]|.sc-product-variation')) || null;
  }
  CS.rows(p);
  return p;
};

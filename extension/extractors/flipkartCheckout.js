// Newer Flipkart checkout cards have visible quantity and price text but no product link.
CS.flipkartCheckout = p => {
  const quantity = /^Qty\s*:\s*([1-9]\d{0,2})$/i;
  const priceTitle = /^Price details$/i;
  const totalLabel = /\b(?:total amount|amount payable|grand total|total payable)\b/i;
  const quantities = [], headings = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node; node = walker.nextNode();) {
    const text = node.nodeValue.trim();
    if (!quantity.test(text) && !priceTitle.test(text)) continue;
    const el = node.parentElement;
    if (!CS.visible(el)) continue;
    (quantity.test(text) ? quantities : headings).push(el);
  }
  for (const heading of headings) {
    for (let r = heading.parentElement; r && r !== document.body; r = r.parentElement) {
      const text = CS.txt(r);
      if (text.length > 1200) break;
      if (!totalLabel.test(text) || !text.includes('₹')) continue;
      p.roots.push(r);
      break;
    }
  }
  const cards = [];
  for (const el of quantities) {
    for (let r = el.parentElement; r && r !== document.body; r = r.parentElement) {
      const text = CS.txt(r);
      if (text.length > 650 || totalLabel.test(text) || /delivery address|contact number/i.test(text)) break;
      if (!text.includes('₹')) continue;
      cards.push({r, qty:Number(CS.txt(el).match(quantity)?.[1]) || null});
      p.roots.push(r);
      break;
    }
  }
  p.multiple ||= quantities.length > 1;
  if (cards.length === 1 && !p.multiple) {
    const {r,qty} = cards[0];
    const leaves = [...r.querySelectorAll('*')].filter(el => !el.childElementCount && CS.visible(el));
    // The name and size can share a text container with a nested span.
    const candidates = [...r.querySelectorAll('div,span,p,h2,h3,a')].filter(CS.visible)
      .map(CS.txt).filter(s => s.length <= 180 && !/[₹%]/.test(s) && !/qty\s*:|delivery by/i.test(s))
      .map(s=>s.replace(/\s+\d(?:\.\d)?\s*[•·]\s*\([\d,]+\).*$/,'').trim())
      .sort((a,b)=>a.length-b.length);
    const title = candidates.find(s => /^.{4,160}\bsize\s*:\s*\S+/i.test(s));
    const anchor = CS.first(r,'a[href*="/p/"]');
    p.id ||= r.dataset.pid || (anchor && CS.id(anchor.href,p.site)) || null;
    p.name ||= title?.replace(/\s*\bsize\s*:.*$/i,'').trim() || CS.txt(anchor) || null;
    p.variant ||= title?.match(/\bsize\s*:\s*(.{1,32})$/i)?.[0] || null;
    p.qty ||= qty;
    const amounts = leaves.filter(el => /^₹/.test(CS.txt(el)) && CS.paise(CS.txt(el)) !== null);
    const crossed = el => el.closest('del,s') || getComputedStyle(el).textDecorationLine.includes('line-through');
    const current = amounts.filter(el => !crossed(el));
    const prior = amounts.filter(crossed);
    if (current.length === 1) p.price ??= CS.paise(CS.txt(current[0]));
    if (prior.length === 1) p.mrp ??= CS.paise(CS.txt(prior[0]));
    // Some layouts paint the strike separately. Require both amounts and corroborating discount.
    const percent = leaves.map(CS.txt).find(s => /^\d{1,2}%$/.test(s));
    if (amounts.length === 2 && percent) {
      const [low,high] = amounts.map(el => CS.paise(CS.txt(el))).sort((a,b)=>a-b);
      const actual = 100*(high-low)/high;
      if (low < high && [Math.floor(actual),Math.round(actual)].includes(parseInt(percent,10))) {
        p.price ??= low;
        p.mrp ??= high;
        p.discount = parseInt(percent,10);
      }
    }
  }
  p.roots = [...new Set(p.roots)];
  CS.rows(p);
  // Read the compact summary row even when its label and amount are separate visual columns.
  for (const root of p.roots) {
    const labels = [...root.querySelectorAll('div,span,p,dt,th')].filter(el => !el.childElementCount && CS.visible(el));
    for (const label of labels) {
      const text = CS.txt(label);
      if (!/^(?:fees|total amount|amount payable|grand total|total payable)$/i.test(text)) continue;
      for (let row = label.parentElement; row && root.contains(row); row = row.parentElement) {
        const pair = CS.txt(row);
        if (pair.length > 80) break;
        const amount = CS.amount(pair);
        if (amount === null) continue;
        if (/^fees$/i.test(text)) {
          const listed = p.fees.reduce((sum,f)=>sum+f.amount,0);
          if (listed < amount && !p.fees.some(f=>f.label==='Other fees')) {
            p.fees.push({label:'Other fees',amount:amount-listed,text:pair,el:row});
          }
        } else { p.total=amount; p.totalEl=row; }
        break;
      }
    }
  }
  return p;
};

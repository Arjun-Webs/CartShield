// The extension injects this self-contained function after a toolbar click.
function inspectPage() {
  const rules = [
    ['Low-stock claim', /\b(?:only|just)\s+\d+\s+(?:(?:items?|rooms?|seats?|units?)\s+)?(?:left|remaining|in stock)\b/i, 'Check whether this claim affects the option you actually want.'],
    ['Time pressure', /\b(?:offer|deal|sale|discount)\s+(?:ends?|expires?)\s+(?:in\s+\d|soon|tonight|today)/i, 'Take time to compare the offer before paying.'],
    ['Activity claim', /\b\d+\s+(?:other\s+)?(?:people|shoppers|customers)\s+(?:are viewing|are watching|bought|purchased|are looking at)\b/i, 'Base your choice on the item and price. The activity count is a claim by the site.'],
    ['Renewal terms', /\b(?:auto(?:matically)?[- ]?renew(?:s|al)?|renews? (?:at|every|monthly|annually)|then\s+[$£€₹]\s*\d[\d.,]*\s*(?:\/|per )\s*(?:month|year|week))/i, 'Check the renewal price, billing interval and cancellation deadline.'],
    ['Fee disclosure', /\b(?:service|handling|processing|booking|convenience|platform|resort) fees?\b/i, 'Check the amount and whether it is included in the displayed total.'],
    ['Loaded refusal', /\b(?:no thanks|no,? thank you)[, –—-]+I (?:hate saving|prefer (?:paying|to pay) full price|don.t (?:like|want) (?:saving|to save))/i, 'Look for the decline control if you want to continue without the offer.']
  ];
  const entries = new Map();
  const normalize = value => value.replace(/\s+/g, ' ').trim();
  const add = (type, quote, advice) => {
    const key = type + '|' + quote.toLowerCase();
    if (entries.size >= 300) {partial = true; return;}
    if (!entries.has(key)) entries.set(key, {type, quote, advice});
  };
  // Pair an amount only with a standalone, explicitly labelled fee line.
  const feeLine = /^((?:service|handling|processing|booking|convenience|platform|resort) fee)\s*[:–-]?\s*([$€£₹])\s*(\d+(?:[.,]\d+)*)$/i;
  const fees = new Map();
  let partial = false;
  let embedded = false;
  let visited = 0;
  function walk(element) {
    if (!element || visited >= 30000) {partial = true; return;}
    visited++;
    if (element.matches('#cartshield-root,script,style,noscript,template,textarea,select,[contenteditable]:not([contenteditable="false"])')) return;
    const css = getComputedStyle(element);
    if (css.display === 'none' || css.contentVisibility === 'hidden' || css.opacity === '0') return;
    const visible = css.visibility === 'visible' && element.getClientRects().length > 0;
    if (visible && element.matches('iframe')) {
      const body = element.contentDocument?.body;
      if (body) walk(body);
      else embedded = true;
      return;
    }
    if (visible && element.matches('canvas')) embedded = true;
    if (visible && element.matches('input[type=checkbox]:checked,[role=checkbox][aria-checked=true]')) {
      const label = normalize(element.getAttribute('aria-label') || Array.from(element.labels || [], el => el.innerText).join(' ') || element.innerText || '');
      if (label.length <= 200 && /\b(?:protection|insurance|gift wrap|warranty|donation|newsletter|marketing)\b/i.test(label))
        add('Selected extra', label, 'Check whether you chose this extra and want to keep it selected.');
    }
    // Read short blocks, including phrases split between inline elements.
    if (visible && element.children.length <= 8 && element.childNodes.length &&
        Array.from(element.childNodes).some(n => n.nodeType === 3 && n.textContent.trim() || n.nodeType === 1 && n.matches('span,strong,b,em,small,time,i,td,th,dt,dd'))) {
      const block = normalize(element.innerText || '');
      if (block && block.length <= 420) {
        const fee = feeLine.exec(block);
        if (fee) {
          const label = fee[1].toLowerCase();
          const value = fee[2] + fee[3];
          if (!fees.has(label)) fees.set(label, {label, currency:fee[2], value, quote:block});
          else if (fees.get(label)?.value !== value) fees.set(label, null);
        }
        for (const [type, pattern, advice] of rules) {
          const match = pattern.exec(block);
          if (!match) continue;
          const sentence = block.split(/(?<=[.!?])\s+/).find(part => pattern.test(part)) || block;
          add(type, sentence, advice);
        }
      }
    }
    for (const child of element.shadowRoot?.children || element.children) {
      if (visited >= 30000) {partial = true; break;}
      walk(child);
    }
  }
  walk(document.body);
  const all = [...entries.values()];
  const minimal = all.filter(row => !all.some(other => other !== row && other.type === row.type && row.quote.includes(other.quote)));
  return {origin: location.origin, fees: [...fees.values()].filter(Boolean), entries: minimal.slice(0, 100), partial: partial || minimal.length > 100, embedded};
}

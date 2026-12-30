CS.shieldmart = () => {
  const path = location.pathname;
  const stage = path.startsWith('/products/') ? 'Product' :
    path === '/payment' ? 'Order review' : CS.stage(path, 'ShieldMart');
  const p = CS.blank('ShieldMart', stage);
  if (stage === 'Browsing') return p;
  if (stage === 'Product') {
    const region = document.querySelector('[data-product-detail]');
    if (!region) return p;
    p.roots = [region];
    p.id = path.split('/')[2];
    p.name = CS.txt(CS.first(region, 'h1'));
    p.price = CS.paise(CS.txt(CS.first(region, '[data-selling-price]')));
    p.mrp = CS.paise(CS.txt(CS.first(region, '[data-mrp]')));
    if (p.mrp && p.price !== null) p.discount = Math.round(100 * (p.mrp-p.price)/p.mrp);
  } else {
    const items = [...document.querySelectorAll('[data-cart-item]')];
    const summary = document.querySelector('[data-price-details]');
    p.roots = [...items, summary, document.querySelector('.item-title')?.closest('section')].filter(Boolean);
    p.multiple = items.length > 1;
    if (!p.multiple) {
      // ShieldMart keeps the selected slug across checkout screens without product links.
      let state = {};
      try { state = JSON.parse(sessionStorage.getItem('shieldmart_state')) || {}; } catch {}
      p.id = typeof state.slug === 'string' ? state.slug : null;
      p.name = CS.txt(document.querySelector('.item-title')) || null;
      p.qty = Number(document.querySelector('#cart-qty')?.value || state.qty) || null;
      p.price = CS.paise(CS.txt(document.querySelector('[data-selling-price]')));
      const subtotal = CS.amount(CS.txt(summary?.querySelector('.row')));
      if (path === '/order-review') p.name = CS.txt(summary?.querySelector('.row span')).replace(/ × \d+$/, '');
      if (path !== '/payment' && p.price === null && subtotal !== null && p.qty > 0) p.price = Math.round(subtotal/p.qty);
    }
  }
  CS.rows(p);
  return p;
};

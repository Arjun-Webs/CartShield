CS.amazon=()=>{
  const p=CS.blank('Amazon',CS.stage(location.pathname,'Amazon'));
  if(p.stage==='Browsing')return p;
  if(p.stage!=='Product'){
    const rows=[...document.querySelectorAll('#sc-active-cart .sc-list-item[data-asin],[data-cart-item][data-asin],#orderSummary .shipment-item')];
    return CS.cart(p,rows,[...document.querySelectorAll('#sc-buy-box,#subtotals-marketplace-table,#order-summary,#subtotals')],'a.sc-product-link|a[href*="/dp/"]','.sc-product-price|.sc-price|[data-selling-price]','select[name=quantity]|.sc-quantity-textfield|[data-a-selector=quantity]');
  }
  p.id=CS.id(location.href,'Amazon');
  p.name=CS.txt(CS.first(document,'#productTitle'))||null;
  p.variant=CS.txt(CS.first(document,'#variation_color_name .selection|#variation_size_name .selection'))||null;
  const cost=CS.first(document,'#corePriceDisplay_desktop_feature_div|#corePrice_feature_div|#apex_desktop');
  const price=cost && CS.first(cost,'.priceToPay|.apex-pricetopay-value|.a-price:not(.a-text-price):not([data-a-strike])');
  if(price && !/emi|installment/i.test(price.parentElement.id)){
    const hidden=price.querySelector('.a-offscreen')?.textContent;
    p.price=CS.paise(hidden) ?? CS.paise(CS.txt(price).replace(/\s/g,''));
  }
  if(p.price===null)p.price=CS.paise(CS.txt(CS.first(document,'#priceblock_ourprice|#priceblock_dealprice')));
  const mrp=cost?.querySelector('.basisPrice .a-offscreen,.a-text-price[data-a-strike="true"] .a-offscreen');
  p.mrp=CS.paise(mrp?.textContent);
  if(p.mrp && p.price!==null && p.price<=p.mrp)p.discount=Math.round(100*(p.mrp-p.price)/p.mrp);
  p.roots=[cost,...document.querySelectorAll('#availability,#merchantInfoFeature_feature_div,#buybox,#attach-warranty-display,#dealBadge_feature_div,#socialProofingAsinFaceout_feature_div')].filter(Boolean);
  CS.rows(p);
  return p;
};

CS.track = (p,base,findings) => {
  const addon=findings.filter(f=>f.selected);
  const fees=p.fees.map(f=>({...f}));
  for(const f of addon){
    if(f.amount!==null && !fees.some(v=>v.label===f.feeLabel && v.amount===f.amount))
      fees.push({label:f.feeLabel,amount:f.amount,text:f.text,el:f.el});
  }
  const baseline=base && p.qty && !p.multiple ? base.price*p.qty : null;
  const compared=p.stage==='Product'?p.price:p.total;
  const delta=baseline!==null && compared!==null ? compared-baseline : null;
  const feeTotal=fees.reduce((sum,v)=>sum+v.amount,0);
  const coupon=p.credits.reduce((sum,v)=>sum+v.amount,0);
  const residual=p.stage!=='Product' && p.qty && p.price!==null && p.total!==null && !p.multiple ? p.total-p.price*p.qty-feeTotal+coupon : null;
  const savings=addon.filter(f=>f.removable && f.amount!==null).reduce((s,f)=>s+f.amount,0);
  return {base,baseline,delta,percent:delta!==null && baseline ? Math.abs(delta*100/baseline).toFixed(2):null,
    unitDelta:base && p.price!==null?p.price-base.price:null,fees,feeTotal,coupon,residual,savings,
    projected:savings && p.total!==null && residual===0?p.total-savings:null};
};

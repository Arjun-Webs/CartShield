CS.score=(p,t,findings)=>{
  const costs={'Urgency pressure':5,'Scarcity pressure':5,'Social pressure':5,'Confirmshaming':10,'Preselected add-on':20,'Late fee disclosure':10,'Unexplained increase':15};
  const reasons={};
  for(const f of findings){
    if(f.category==='Preselected add-on' && !(f.amount>0)) continue;
    if(f.category==='Late fee disclosure' && !f.mandatory)continue;
    if(costs[f.category]) reasons[f.category]=costs[f.category];
  }
  const enough=!!(p.id && p.name && p.price!==null && !p.multiple && (p.stage==='Product' || (t.baseline!==null && p.total!==null)));
  const value=enough?Math.max(0,100-Object.values(reasons).reduce((s,n)=>s+n,0)):null;
  return {value,reasons,label:value===null?'Insufficient data':value>=80?'Low concern':value>=50?'Review recommended':'High concern'};
};

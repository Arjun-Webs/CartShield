CS.questions=['Why did my price change?','Which charges can I avoid?','Is this page pressuring me?','Explain my score.'];
CS.answer=async (q,{p,t,findings,score},history=[])=>{
  const previous=history.at(-2)?.content || '';
  const followUp=/^why(?: is that)?[?!.]*$/i.test(q.trim());
  const topic=followUp ? previous : q;
  const purchase=/\b(?:should i|should we|can i|would you) (?:buy|purchase|order)\b|\bworth (?:it|buying)\b/i.test(topic);
  const charge=t.fees.map(f=>f.label+' '+CS.money(f.amount)).join(', ');
  const categories=[...new Set(findings.map(f=>f.category))];
  const facts={
    price:t.delta===null?'A price comparison needs a matched product price and a current amount.':'The original unit price was '+CS.money(t.base.price)+'. '+CS.deltaText(t),
    fees:charge?'Visible charges include '+charge+'.':'No itemised fees were identified in the available details.',
    savings:t.savings?'Selected optional controls account for '+CS.money(t.savings)+'. Review them before paying.'+(t.projected!==null?' With the same other charges, the estimated total is '+CS.money(t.projected)+'.':''):'I could not verify a priced option that you can remove.',
    pressure:categories.length?'Recorded findings include '+categories.join(', ')+'. Use Show evidence to inspect the wording.':'No matching pressure cues were found in the inspected regions.',
    score:score.value===null?'There is insufficient information to score this stage.':'The heuristic score is '+score.value+'/100. '+(Object.keys(score.reasons).length?Object.entries(score.reasons).map(([k,v])=>k+' costs '+v+' points').join('. ')+'.':'No scoring deductions applied.'),
    review:p.multiple?'Several items are visible. Product-level comparison is limited.':'Check the quantity, selected options and final payable amount before buying.'
  };
  if(t.delta===null && !p.multiple && p.price!==null && p.qty && p.total!==null)facts.price='The checkout shows '+CS.money(p.price*p.qty)+' in merchandise and '+CS.money(p.total)+' payable. The difference is '+CS.money(p.total-p.price*p.qty)+'.';
  if(t.coupon)facts.price+=' Applied coupons total '+CS.money(t.coupon)+'.';
  if(t.residual)facts.price+=' The unmatched difference is '+CS.money(t.residual)+'.';
  let choices=[];
  if(/\b(?:my|this|the|page|cartshield|risk|heuristic) score\b|^score[?!.]*$/i.test(topic.trim())){
    const meaning='CartShield starts at 100 and deducts points for shopping concerns it detects.';
    choices=[meaning+' '+facts.score, facts.score+' '+meaning];
  }
  if(purchase){
    const price=p.total ?? p.price;
    const amount=price==null ? 'Check the price before deciding.' :
      (p.total==null?'The listed unit price is ':'The final total is ')+CS.money(price)+'.';
    const reason=t.residual>0 ? 'The visible breakdown leaves '+CS.money(t.residual)+' unexplained.' :
      t.savings ? 'You could save '+CS.money(t.savings)+' by removing optional extras.' :
      categories.length ? facts.pressure :
      score.value===100 ? 'CartShield found no scoring concerns. The score measures shopping practices, so compare the price and features with your needs.' :
      'Check the item details and compare prices before deciding.';
    const advice=t.residual>0 || t.savings || categories.length ? 'Review the charges and findings before buying.' :
      'Consider buying if it meets your needs and fits your budget.';
    choices=followUp ? [reason] : [[advice,amount,reason].join(' '), [amount,reason,advice].join(' ')];
  }
  const shopping=/\b(?:price|fee|fees|cart|checkout|item|product|page|score|charges|buy|shopping|discount|delivery|order|total|savings|pressure)\b/i.test(topic);
  const pageFacts=[p.site+' / '+p.stage, ...Object.values(facts)];
  if(p.price!=null)pageFacts.push('Current unit price: '+CS.money(p.price));
  if(p.total!=null)pageFacts.push('Final payable: '+CS.money(p.total));
  try{
    const r=await chrome.runtime.sendMessage({type:'chat',payload:{
      question:q,history,choices,page_facts:shopping ? pageFacts.join('\n').slice(0,3000) : ''
    }});
    if(typeof r?.answer==='string' && r.answer.trim())return {mode:'Ollama-assisted',text:r.answer};
  }catch{}
  return {mode:'Status',text:'Ollama unavailable. Check the local server and try again.'};
};
CS.deltaText=t=>t.delta===null?'Comparison unavailable':t.delta===0?'The amount matches the recorded baseline.':'Your total '+(t.delta>0?'increased':'decreased')+' by '+CS.money(Math.abs(t.delta))+(t.percent?' ('+t.percent+'%)':'')+'.';

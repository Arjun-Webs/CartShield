globalThis.CS = {};
CS.paise = value => {
  const s = String(value ?? '').trim().replace(/^₹\s*/, '');
  if (!/^(?:\d+|\d{1,3}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(s)) return null;
  const [whole, part = ''] = s.replaceAll(',', '').split('.');
  const n = Number(whole) * 100 + Number(part.padEnd(2, '0'));
  return Number.isSafeInteger(n) ? n : null;
};
CS.money = n => n == null ? 'Unavailable' : new Intl.NumberFormat('en-IN', {
  style:'currency', currency:'INR', minimumFractionDigits:n % 100 ? 2 : 0
}).format(n / 100);

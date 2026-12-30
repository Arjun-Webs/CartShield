(() => {
const el = id => document.getElementById('generic-' + id);
let report, key, legacyKey, saved;
const signature = row => JSON.stringify([row.type, row.quote.toLowerCase()]);
function render() {
  const prior = new Set(saved?.signatures || []);
  const fresh = report.entries.filter(row => !prior.has(signature(row)));
  el('site').textContent = report.origin;
  el('status').textContent = report.entries.length ? report.entries.length + (report.entries.length === 1 ? ' signal' : ' signals') + ' found on this scan.' : 'No matching signals found on this scan.';
  el('checkpoint').hidden = false;
  el('details').textContent = saved ? fresh.length + (fresh.length === 1 ? ' quote is' : ' quotes are') + ' new or changed since ' + new Date(saved.time).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) + '.' : 'Save this scan, then open Cart Shield at checkout in this tab to compare wording.';
  if (saved?.origin) el('details').textContent += ' Checkpoint from ' + saved.origin + '.';
  const previousFees = new Map((saved?.fees || []).map(fee => [fee.label, fee]));
  const changes = report.fees.flatMap(fee => {
    const before = previousFees.get(fee.label);
    if (!before || before.currency !== fee.currency || before.value === fee.value) return [];
    const card = document.createElement('article');
    const title = document.createElement('h3');
    title.textContent = 'Displayed fee changed';
    const evidence = document.createElement('blockquote');
    evidence.textContent = before.quote + ' → ' + fee.quote;
    card.append(title, evidence);
    return [card];
  });
  el('changes').replaceChildren(...changes);
  el('save').textContent = saved ? 'Replace checkpoint' : 'Save checkpoint';
  el('clear').hidden = !saved;
  const ordered = saved ? [...fresh, ...report.entries.filter(row => prior.has(signature(row)))] : report.entries;
  el('results').replaceChildren(...ordered.map(row => {
    const card = document.createElement('article');
    function append(tag, text, cls) {
      const node = document.createElement(tag);
      node.textContent = text;
      if (cls) node.className = cls;
      card.append(node);
    }
    if (saved && !prior.has(signature(row))) append('span','New or changed','new');
    append('h3', row.type);
    append('blockquote', row.quote);
    append('p', row.advice);
    attachExplanation(card, row);
    return card;
  }));
  el('limits').textContent = 'English wording and visible controls in accessible page content. A match alone cannot establish deception.' + (report.embedded ? ' Embedded content was skipped.' : '') + (report.partial ? ' Scan limit reached. Results are partial.' : '');
}
async function scan() {
  const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
  report = await chrome.tabs.sendMessage(tab.id, {type:'scanShoppingSignals'});
  if (!report) throw Error('Scan unavailable');
  key = 'cart/' + tab.id;
  legacyKey = 'checkpoint/' + tab.id + '/' + report.origin;
  const snapshots = await chrome.storage.session.get([key, legacyKey]);
  saved = snapshots[key] || snapshots[legacyKey];
  render();
}
async function run(action) {
  document.querySelectorAll('#generic-refresh,#generic-save,#generic-clear').forEach(b => b.disabled = true);
  try {await action();} catch {
    el('status').textContent = 'Unable to inspect this page. Open a regular website and rescan.';
    el('checkpoint').hidden = true;
    el('changes').replaceChildren();
    el('results').replaceChildren();
    el('limits').textContent = el('site').textContent = '';
  } finally {document.querySelectorAll('#generic-refresh,#generic-save,#generic-clear').forEach(b => b.disabled = false);}
}
el('refresh').onclick = () => run(scan);
el('save').onclick = () => run(async () => {
  const snapshot = {time:Date.now(),origin:report.origin,fees:report.fees,signatures:report.entries.map(signature)};
  await chrome.storage.session.set({[key]:snapshot});
  saved = snapshot;
  render();
});
el('clear').onclick = () => run(async () => {
  await chrome.storage.session.remove([key, legacyKey]);
  saved = null;
  render();
});
window.scanShoppingSignals = () => run(scan);

function attachExplanation(card, row) {
  const local = document.createElement('button');
  local.textContent = 'Explain with Ollama';
  local.title = 'Explain this quote on this computer';
  const localAnswer = document.createElement('p');
  localAnswer.setAttribute('role','status');
  card.append(local, localAnswer);
  local.onclick = async () => {
    local.disabled = true;
    localAnswer.textContent = 'Asking Ollama…';
    try {
      const response = await fetch('http://127.0.0.1:8766/explain', {
        method:'POST', headers:{'Content-Type':'application/json'}, credentials:'omit',
        redirect:'error', signal:AbortSignal.timeout(18000),
        body:JSON.stringify({signal:row.type, quote:row.quote})
      });
      if (!response.ok) throw Error();
      localAnswer.textContent = (await response.json()).explanation;
      local.hidden = true;
    } catch {
      localAnswer.textContent = 'Local model unavailable. Start the CartShield backend and Ollama to retry.';
    } finally {local.disabled = false;}
  };
 }
})();

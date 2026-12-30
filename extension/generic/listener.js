chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message.type !== 'scanShoppingSignals') return;
  chrome.storage.local.get('enabled').then(({enabled}) => {
    reply(enabled === false ? null : inspectPage());
  }).catch(() => reply(null));
  return true;
});

// Show a local count on ordinary sites. Opening the popup always scans again.
if (!/^(www\.)?(flipkart\.com|amazon\.in)$/.test(location.hostname)) {
  const updateBadge = async () => {
    const {enabled} = await chrome.storage.local.get('enabled');
    const count = enabled === false ? 0 : inspectPage().entries.length;
    await chrome.runtime.sendMessage({type:'shoppingSignalCount', count});
  };
  const schedule = () => requestIdleCallback(() => updateBadge().catch(() => {}), {timeout:2000});
  schedule();
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.enabled) schedule();
  });
}

// Use the extension's panel and price tracker in a standalone browser tab.
function runPreview() {
  if (document.getElementById('cartshield-root')) return;

  const demoSession = {
    get: async key => ({[key]: JSON.parse(sessionStorage.getItem(key))}),
    set: async data => {
      for (const [key, value] of Object.entries(data)) {
        sessionStorage.setItem(key, JSON.stringify(value));
      }
    },
    remove: async key => sessionStorage.removeItem(key)
  };
  const chrome = {
    storage: {
      session: demoSession,
      local: {get: async () => ({})},
      onChanged: {addListener() {}}
    },
    runtime: {
      getURL: () => '/cartshield.css',
      onMessage: {addListener() {}},
      async sendMessage(message) {
        if (message.type === 'record') return record({id: 1}, message.data);
        if (message.type === 'chat') {
          const response = await fetch('/chat', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(message.payload)
          });
          return response.ok ? response.json() : null;
        }
      }
    }
  };
  return chrome;
}

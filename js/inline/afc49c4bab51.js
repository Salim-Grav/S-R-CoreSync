
    async function fetchJson(url) {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error('Network error');
      return await resp.json();
    }
    async function loadCockpit() {
      try {
        const rag = await fetchJson('/api/rag/stats');
        document.getElementById('rag-stats').textContent = JSON.stringify(rag, null, 2);
      } catch (e) { document.getElementById('rag-stats').textContent = e; }
      try {
        const sub = await fetchJson('/api/subagent/status');
        document.getElementById('subagent-status').textContent = JSON.stringify(sub, null, 2);
      } catch (e) { document.getElementById('subagent-status').textContent = e; }
      try {
        const sess = await fetchJson('/api/sessions?limit=10');
        document.getElementById('sessions-list').textContent = JSON.stringify(sess, null, 2);
      } catch (e) { document.getElementById('sessions-list').textContent = e; }
    }
    loadCockpit();
    // Auto‑refresh every 30 seconds
    setInterval(loadCockpit, 30000);
  
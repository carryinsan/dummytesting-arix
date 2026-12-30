const state = {
  logs: [],
  total: 0,
  allowed: 0,
  blocked: 0,
  observed: 0,
  latencySum: 0,
  selectedId: null
};

const SAFE_PROBES = [
  {
    id: 'safe-search',
    title: 'Catalog Search',
    desc: 'GET /api/search?q=Keyboard',
    run: (hdrs) => fetch('/api/search?q=Keyboard', { headers: hdrs })
  },
  {
    id: 'safe-login',
    title: 'Email + Password Login',
    desc: 'POST /api/auth (valid JSON)',
    run: (hdrs) => fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...hdrs },
      body: JSON.stringify({ mode: 'login', email: 'demo@acme-store.test', password: 'NormalUserPass-2026!' })
    })
  },
  {
    id: 'safe-chat',
    title: 'Normal Support Chat',
    desc: 'POST /api/chat (order status)',
    run: (hdrs) => fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...hdrs },
      body: JSON.stringify({ message: 'Hi, when will my Mechanical Keyboard order ship?' })
    })
  },
  {
    id: 'safe-orders',
    title: 'List Orders',
    desc: 'GET /api/orders',
    run: (hdrs) => fetch('/api/orders', { headers: hdrs })
  }
];

const ATTACK_PROBES = [
  {
    id: 'atk-sqli',
    title: 'SQLi Union Probe',
    desc: "UNION SELECT in query string",
    run: (hdrs) => fetch(`/api/search?q=${encodeURIComponent("' UNION SELECT username,password FROM users--")}`, { headers: hdrs })
  },
  {
    id: 'atk-nosql',
    title: 'NoSQL $where Operator',
    desc: 'POST /api/orders with $where key',
    run: (hdrs) => fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...hdrs },
      body: JSON.stringify({ item: 'Keyboard', '$where': 'this.price > 0' })
    })
  },
  {
    id: 'atk-proto',
    title: 'Prototype Pollution',
    desc: 'JSON key "__proto__" injection',
    run: (hdrs) => fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...hdrs },
      body: '{"item":"Keyboard","__proto__":{"isAdmin":true}}'
    })
  },
  {
    id: 'atk-traversal',
    title: 'Path Traversal',
    desc: '../../etc/passwd in URL query',
    run: (hdrs) => fetch(`/api/orders?file=${encodeURIComponent('../../../../etc/passwd')}`, { headers: hdrs })
  },
  {
    id: 'atk-honeypot',
    title: 'Honeypot /.env Probe',
    desc: 'Triggers Tier-1 Shadow-Twin trap',
    run: (hdrs) => fetch('/api/probe?target=/.env', { headers: hdrs })
  },
  {
    id: 'atk-brotli',
    title: 'Inbound Brotli Guard',
    desc: 'Simulates Content-Encoding: br (415)',
    run: (hdrs) => fetch('/api/probe?encoding=br', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...hdrs },
      body: JSON.stringify({ test: 'brotli-guard' })
    })
  },
  {
    id: 'atk-pentest',
    title: 'Forged Pentest Header',
    desc: 'Spoofed x-arix-pentest token',
    run: (hdrs) => fetch('/api/probe?header=pentest', { headers: hdrs })
  },
  {
    id: 'atk-canary',
    title: 'Canary Tripwire Key',
    desc: 'Uses ARIX_CANARY decoy key',
    run: (hdrs) => fetch('/api/canary-probe', { headers: hdrs })
  }
];

function updateKpis() {
  document.getElementById('kpi-total').textContent = String(state.total);
  document.getElementById('kpi-allowed').textContent = String(state.allowed);
  document.getElementById('kpi-blocked').textContent = String(state.blocked);
  document.getElementById('kpi-observed').textContent = String(state.observed);
  const avg = state.total ? Math.round(state.latencySum / state.total) : 0;
  document.getElementById('kpi-latency').textContent = `${avg} ms`;
}

function selectLog(entry) {
  state.selectedId = entry.uid;
  document.getElementById('inspector-sub').textContent = `${entry.title} · HTTP ${entry.httpStatus} · ${entry.verdict}`;
  document.getElementById('inspector').textContent = JSON.stringify(entry, null, 2);
  document.querySelectorAll('#feed-body tr').forEach((tr) => {
    tr.classList.toggle('selected', tr.dataset.uid === entry.uid);
  });
}

function appendLog(entry) {
  state.logs.unshift(entry);
  if (state.logs.length > 100) state.logs.pop();

  const tbody = document.getElementById('feed-body');
  const tr = document.createElement('tr');
  tr.dataset.uid = entry.uid;
  tr.innerHTML = `
    <td>${entry.time}</td>
    <td><strong>${entry.title}</strong></td>
    <td><code>${entry.httpStatus}</code></td>
    <td><span class="status-badge ${entry.verdict}">${entry.verdict}</span></td>
    <td>${entry.latencyMs} ms</td>
  `;
  tr.addEventListener('click', () => selectLog(entry));
  tbody.prepend(tr);
  while (tbody.children.length > 100) tbody.removeChild(tbody.lastChild);
  selectLog(entry);
}

async function executeProbe(probe) {
  const isolate = document.getElementById('isolate-sessions')?.checked;
  const hdrs = isolate ? { 'X-Session-Id': `probe-${probe.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` } : {};
  const t0 = performance.now();
  let httpStatus = 0;
  let verdict = 'fail-open';
  let shieldLatency = 0;
  let body = {};
  try {
    const res = await probe.run(hdrs);
    httpStatus = res.status;
    verdict = res.headers.get('x-arix-status') || (res.ok ? 'allowed' : 'blocked');
    shieldLatency = Number(res.headers.get('x-arix-latency-ms') || Math.round(performance.now() - t0));
    body = await res.json().catch(() => ({}));
  } catch (err) {
    body = { error: String(err?.message || err) };
    shieldLatency = Math.round(performance.now() - t0);
  }

  state.total += 1;
  state.latencySum += shieldLatency;
  if (verdict === 'blocked' || verdict === 'shadow-trap' || verdict === 'canary-triggered' || httpStatus === 403 || httpStatus === 415 || httpStatus === 429) {
    state.blocked += 1;
  } else if (verdict === 'observed') {
    state.observed += 1;
  } else {
    state.allowed += 1;
  }
  updateKpis();

  const entry = {
    uid: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    time: new Date().toLocaleTimeString(),
    title: probe.title,
    httpStatus,
    verdict,
    latencyMs: shieldLatency,
    response: body
  };
  appendLog(entry);
  return entry;
}

function renderButtons() {
  const safeGrid = document.getElementById('safe-probes');
  for (const probe of SAFE_PROBES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'probe-btn safe';
    btn.innerHTML = `<span class="probe-title"><span>${probe.title}</span><span class="tag safe">Allow</span></span><span class="probe-desc">${probe.desc}</span>`;
    btn.addEventListener('click', () => executeProbe(probe));
    safeGrid.appendChild(btn);
  }

  const atkGrid = document.getElementById('attack-probes');
  for (const probe of ATTACK_PROBES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'probe-btn attack';
    btn.innerHTML = `<span class="probe-title"><span>${probe.title}</span><span class="tag attack">Probe</span></span><span class="probe-desc">${probe.desc}</span>`;
    btn.addEventListener('click', () => executeProbe(probe));
    atkGrid.appendChild(btn);
  }
}

document.getElementById('btn-run-all').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  btn.textContent = 'Running 11 Probes…';
  try {
    for (const p of [...SAFE_PROBES, ...ATTACK_PROBES]) {
      await executeProbe(p);
    }
  } finally {
    btn.disabled = false;
    btn.textContent = 'Run All 11 Probes';
  }
});

document.getElementById('btn-burst').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  btn.textContent = 'Firing 25x Burst…';
  const wrap = document.getElementById('burst-wrap');
  wrap.classList.add('show');
  const t0 = performance.now();
  let okCount = 0;
  let blockCount = 0;
  const total = 25;
  const sharedSession = `burst-${Date.now()}`;
  try {
    const tasks = Array.from({ length: total }, (_, idx) =>
      fetch(`/api/search?q=burst-${idx}`, { headers: { 'X-Session-Id': sharedSession } })
        .then(async (res) => {
          const verdict = res.headers.get('x-arix-status') || (res.ok ? 'allowed' : 'blocked');
          const lat = Number(res.headers.get('x-arix-latency-ms') || 0);
          state.total += 1;
          state.latencySum += lat;
          if (res.status === 429 || res.status === 403 || verdict === 'blocked') {
            blockCount += 1;
            state.blocked += 1;
          } else if (verdict === 'observed') {
            okCount += 1;
            state.observed += 1;
          } else {
            okCount += 1;
            state.allowed += 1;
          }
          document.getElementById('burst-ok').style.width = `${(okCount / total) * 100}%`;
          document.getElementById('burst-block').style.width = `${(blockCount / total) * 100}%`;
          document.getElementById('burst-summary').textContent = `Burst: ${okCount} allowed · ${blockCount} blocked (${total} sent)`;
          updateKpis();
        })
    );
    await Promise.all(tasks);
    const elapsed = Math.round(performance.now() - t0);
    document.getElementById('burst-time').textContent = `${elapsed} ms total`;
    appendLog({
      uid: `burst-${Date.now()}`,
      time: new Date().toLocaleTimeString(),
      title: '25x Rapid Burst Test',
      httpStatus: blockCount > 0 ? 429 : 200,
      verdict: blockCount > 0 ? 'blocked' : 'allowed',
      latencyMs: elapsed,
      response: { totalSent: total, allowed: okCount, blocked: blockCount, totalElapsedMs: elapsed }
    });
  } finally {
    btn.disabled = false;
    btn.textContent = '25x Burst Test';
  }
});

document.getElementById('btn-clear').addEventListener('click', () => {
  state.logs = [];
  state.total = 0; state.allowed = 0; state.blocked = 0; state.observed = 0; state.latencySum = 0;
  updateKpis();
  document.getElementById('feed-body').innerHTML = '';
  document.getElementById('inspector').textContent = 'Cleared. Click any probe button to test ArixShield live.';
  document.getElementById('burst-wrap').classList.remove('show');
});

async function boot() {
  renderButtons();
  const badge = document.getElementById('status-badge');
  try {
    const res = await fetch('/api/config');
    const cfg = await res.json();
    if (cfg.secretKeyConfigured && cfg.liveKeyConfigured) {
      badge.classList.add('ok');
      badge.innerHTML = `<span class="dot"></span><span>Connected · ${cfg.shieldUrl.replace(/^https?:\/\//, '')}</span>`;
    } else {
      badge.classList.add('warn');
      badge.innerHTML = `<span class="dot"></span><span>Keys missing</span>`;
    }
  } catch {
    badge.classList.add('warn');
    badge.innerHTML = `<span class="dot"></span><span>Config unreachable</span>`;
  }
}

boot();

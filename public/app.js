const out = document.getElementById('output');
const badge = document.getElementById('status-badge');

function show(title, status, arixStatus, data) {
  out.textContent = JSON.stringify({ endpoint: title, httpStatus: status, xArixStatus: arixStatus, response: data }, null, 2);
}

async function callApi(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  show(url, res.status, res.headers.get('x-arix-status') || 'none', data);
}

async function boot() {
  try {
    const res = await fetch('/api/config');
    const cfg = await res.json();
    if (cfg.secretKeyConfigured && cfg.liveKeyConfigured) {
      badge.textContent = `Connected to ${cfg.shieldUrl}`;
      badge.classList.add('ok');
    } else {
      badge.textContent = 'Set ARIX_LIVE_KEY & ARIX_SECRET_KEY in Vercel Env';
      badge.classList.add('warn');
    }
  } catch {
    badge.textContent = 'Config check failed';
    badge.classList.add('warn');
  }
}

document.getElementById('btn-login').addEventListener('click', () => {
  callApi('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: 'login',
      email: document.getElementById('email').value,
      password: document.getElementById('password').value
    })
  });
});

document.getElementById('btn-signup').addEventListener('click', () => {
  callApi('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: 'signup',
      email: document.getElementById('email').value,
      password: document.getElementById('password').value
    })
  });
});

document.getElementById('btn-search').addEventListener('click', () => {
  const q = encodeURIComponent(document.getElementById('search-q').value);
  callApi(`/api/search?q=${q}`);
});

document.getElementById('btn-search-probe').addEventListener('click', () => {
  const q = encodeURIComponent("' OR '1'='1");
  callApi(`/api/search?q=${q}`);
});

document.getElementById('btn-chat').addEventListener('click', () => {
  callApi('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: document.getElementById('chat-msg').value })
  });
});

document.getElementById('btn-orders').addEventListener('click', () => {
  callApi('/api/orders');
});

document.getElementById('btn-canary').addEventListener('click', () => {
  callApi('/api/canary-probe');
});

boot();

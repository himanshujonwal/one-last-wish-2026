(() => {
  const SESSION_KEY = 'olw_admin_token';

  const floatingLayer = document.getElementById('floatingLayer');
  const loginCard = document.getElementById('loginCard');
  const inboxCard = document.getElementById('inboxCard');
  const loginForm = document.getElementById('loginForm');
  const passwordInput = document.getElementById('passwordInput');
  const loginBtn = document.getElementById('loginBtn');
  const loginError = document.getElementById('loginError');
  const inboxError = document.getElementById('inboxError');
  const wishesList = document.getElementById('wishesList');
  const responseCount = document.getElementById('responseCount');
  const refreshBtn = document.getElementById('refreshBtn');
  const logoutBtn = document.getElementById('logoutBtn');

  // Subtle ambient hearts
  if (floatingLayer) {
    for (let i = 0; i < 12; i++) {
      const el = document.createElement('span');
      el.className = i % 3 === 0 ? 'float-item sparkle' : 'float-item';
      el.textContent = i % 3 === 0 ? '✦' : '♡';
      const duration = 15 + Math.random() * 12;
      el.style.left = `${Math.random() * 100}%`;
      el.style.fontSize = `${11 + Math.random() * 11}px`;
      el.style.animationDuration = `${duration}s`;
      el.style.animationDelay = `${-(Math.random() * duration)}s`;
      el.style.setProperty('--sway', `${(Math.random() - 0.5) * 40}px`);
      el.style.setProperty('--max-opacity', '0.25');
      floatingLayer.appendChild(el);
    }
  }

  function showError(el, msg) {
    el.textContent = msg;
    el.hidden = false;
  }

  function clearError(el) {
    el.textContent = '';
    el.hidden = true;
  }

  function formatDate(iso) {
    try {
      return new Date(iso).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short'
      });
    } catch {
      return iso;
    }
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  async function fetchWishes(password) {
    const res = await fetch('/.netlify/functions/admin-wishes', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${password}`
      }
    });

    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      throw new Error('UNAUTHORIZED');
    }
    if (!res.ok) {
      throw new Error(data.error || 'Could not load responses.');
    }
    return data.wishes || [];
  }

  async function deleteWish(id) {
    const password = sessionStorage.getItem(SESSION_KEY);
    if (!password) return;
    if (!confirm('Delete this saved response permanently?')) return;

    try {
      const res = await fetch(`/.netlify/functions/admin-wishes?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${password}`
        }
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to delete response.');
      }
      await loadInbox(password);
    } catch (err) {
      showError(inboxError, err.message);
    }
  }

  function renderWishes(wishes) {
    responseCount.textContent = `${wishes.length} ${wishes.length === 1 ? 'response' : 'responses'}`;
    if (wishes.length === 0) {
      wishesList.innerHTML =
        '<div class="empty-state">No wishes yet… once she sends her answer, it will appear right here 💗</div>';
      return;
    }

    wishesList.innerHTML = wishes
      .map(
        (wish) => `
        <article class="wish-item" data-id="${escapeHtml(wish.id)}">
          <div class="wish-item-meta">
            <span>💌 Received</span>
            <span>${escapeHtml(formatDate(wish.created_at || wish.submittedAt))}</span>
          </div>
          <div class="wish-item-body">${escapeHtml(wish.answer)}</div>
          <div class="wish-item-actions">
            <button type="button" class="chip-btn copy-btn" data-answer="${escapeHtml(wish.answer)}">Copy</button>
            <button type="button" class="chip-btn chip-danger delete-btn" data-id="${escapeHtml(wish.id)}">Delete</button>
          </div>
        </article>
      `
      )
      .join('');

    wishesList.querySelectorAll('.copy-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(btn.getAttribute('data-answer'));
          btn.textContent = 'Copied ✓';
          setTimeout(() => (btn.textContent = 'Copy'), 1500);
        } catch {
          btn.textContent = 'Copy failed';
        }
      });
    });

    wishesList.querySelectorAll('.delete-btn').forEach((btn) => {
      btn.addEventListener('click', () => deleteWish(btn.getAttribute('data-id')));
    });
  }

  async function loadInbox(password) {
    clearError(inboxError);
    const wishes = await fetchWishes(password);
    sessionStorage.setItem(SESSION_KEY, password);
    loginCard.hidden = true;
    inboxCard.hidden = false;
    renderWishes(wishes);
  }

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearError(loginError);
    const password = passwordInput.value;
    if (!password) {
      showError(loginError, 'Please enter your admin password.');
      return;
    }

    loginBtn.disabled = true;
    loginBtn.classList.add('loading');

    try {
      await loadInbox(password);
      passwordInput.value = '';
    } catch (err) {
      if (err.message === 'UNAUTHORIZED') {
        showError(loginError, 'Incorrect password. Please try again.');
      } else {
        showError(loginError, err.message);
      }
    } finally {
      loginBtn.disabled = false;
      loginBtn.classList.remove('loading');
    }
  });

  refreshBtn.addEventListener('click', async () => {
    const password = sessionStorage.getItem(SESSION_KEY);
    if (!password) return;
    try {
      await loadInbox(password);
    } catch (err) {
      showError(inboxError, err.message);
    }
  });

  logoutBtn.addEventListener('click', () => {
    sessionStorage.removeItem(SESSION_KEY);
    inboxCard.hidden = true;
    loginCard.hidden = false;
    wishesList.innerHTML = '';
  });

  // Auto-restore session if tab is still open
  const savedToken = sessionStorage.getItem(SESSION_KEY);
  if (savedToken) {
    loadInbox(savedToken).catch(() => {
      sessionStorage.removeItem(SESSION_KEY);
    });
  }
})();

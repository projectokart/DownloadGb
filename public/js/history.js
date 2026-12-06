(function () {
  const STORAGE_KEY = 'downloadgb_history';
  const MAX_ITEMS = 10;

  function getHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveHistoryItem(item) {
    if (!item || !item.url) return;
    const list = getHistory().filter((x) => x.url !== item.url);
    list.unshift({
      url: item.url,
      title: item.title || item.url,
      thumbnail: item.thumbnail || '',
      platform: item.platform || 'web',
      ts: Date.now()
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_ITEMS)));
    } catch {}
  }

  function highlightMatch(text, q) {
    const safe = (text || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    if (!q) return safe;
    const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return safe.replace(new RegExp(`(${escapedQ})`, 'gi'), '<strong class="recent-match">$1</strong>');
  }

  function renderSuggestions(query) {
    const container = document.getElementById('recent-searches');
    if (!container) return;
    const form = document.getElementById('download-form');
    const q = (query || '').trim().toLowerCase();
    if (!q) {
      container.classList.add('hidden');
      container.innerHTML = '';
      if (form) form.classList.remove('dropdown-open');
      return;
    }

    const list = getHistory().filter((item) =>
      (item.title && item.title.toLowerCase().includes(q)) ||
      (item.url && item.url.toLowerCase().includes(q))
    );

    if (!list.length) {
      container.classList.add('hidden');
      container.innerHTML = '';
      if (form) form.classList.remove('dropdown-open');
      return;
    }

    if (form) form.classList.add('dropdown-open');
    container.classList.remove('hidden');
    container.innerHTML = `
      <div class="recent-dropdown-list">
        ${list.map((item) => `
          <button type="button" class="recent-row" data-url="${item.url.replace(/"/g, '&quot;')}">
            ${item.thumbnail
              ? `<img src="${item.thumbnail}" alt="" class="recent-thumb" loading="lazy" onerror="this.style.display='none'" />`
              : `<span class="material-symbols-outlined recent-thumb-icon">history</span>`}
            <span class="recent-inline">
              <span class="recent-title">${highlightMatch(item.title || item.url, q)}</span>
              <span class="recent-sep"> - </span>
              <span class="recent-url">${highlightMatch(item.url, q)}</span>
            </span>
          </button>
        `).join('')}
      </div>
    `;

    const clearBtn = document.getElementById('clear-history-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        localStorage.removeItem(STORAGE_KEY);
        renderSuggestions('');
      });
    }

    container.querySelectorAll('.recent-row').forEach((btn) => {
      btn.addEventListener('click', () => {
        const url = btn.getAttribute('data-url');
        const input = document.getElementById('url-input');
        const form = document.getElementById('download-form');
        if (url && input && form) {
          input.value = url;
          container.classList.add('hidden');
          form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
        }
      });
    });
  }

  const origFetch = window.fetch;
  window.fetch = async function (...args) {
    const res = await origFetch.apply(this, args);
    try {
      const reqUrl = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url) || '';
      if (reqUrl.includes('/api/analyze') && res.ok) {
        const clone = res.clone();
        const body = args[1] && args[1].body ? JSON.parse(args[1].body) : {};
        clone.json().then((data) => {
          if (data && !data.error && body.url) {
            saveHistoryItem({
              url: body.url,
              title: data.title || body.url,
              thumbnail: data.thumbnail || '',
              platform: data.platform || 'web'
            });
          }
        }).catch(() => {});
      }
    } catch {}
    return res;
  };

  document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('url-input');
    const container = document.getElementById('recent-searches');
    if (input) {
      input.addEventListener('input', (e) => renderSuggestions(e.target.value));
    }
    document.addEventListener('click', (e) => {
      if (container && !container.contains(e.target) && e.target !== input) {
        container.classList.add('hidden');
      }
    });
  });
})();

/* ============================================
   CodeAnalyzer — UI Helpers
   DOM manipulation & toast notifications
   ============================================ */

const UI = (() => {
  /* ── DOM Helpers ── */
  function $(selector, parent = document) {
    return parent.querySelector(selector);
  }

  function $$(selector, parent = document) {
    return [...parent.querySelectorAll(selector)];
  }

  function create(tag, attrs = {}, children = []) {
    const el = document.createElement(tag);
    Object.entries(attrs).forEach(([key, val]) => {
      if (key === 'className') el.className = val;
      else if (key === 'textContent') el.textContent = val;
      else if (key === 'innerHTML') el.innerHTML = val;
      else if (key.startsWith('on')) el.addEventListener(key.slice(2).toLowerCase(), val);
      else if (key === 'dataset') Object.assign(el.dataset, val);
      else el.setAttribute(key, val);
    });
    children.forEach(child => {
      if (typeof child === 'string') el.appendChild(document.createTextNode(child));
      else if (child) el.appendChild(child);
    });
    return el;
  }

  /* ── Toast Notifications ── */
  let toastContainer = null;

  function ensureToastContainer() {
    if (!toastContainer) {
      toastContainer = create('div', { className: 'toast-container', id: 'toast-container' });
      document.body.appendChild(toastContainer);
    }
    return toastContainer;
  }

  function toast(message, type = 'info', duration = 4000) {
    const container = ensureToastContainer();
    const iconMap = {
      success: '✓',
      error: '✕',
      info: 'ℹ',
    };

    const el = create('div', { className: `toast toast--${type}` }, [
      create('span', { textContent: iconMap[type] || 'ℹ', className: 'toast__icon' }),
      create('span', { textContent: message }),
    ]);

    container.appendChild(el);

    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(40px)';
      el.style.transition = 'all 0.3s ease';
      setTimeout(() => el.remove(), 300);
    }, duration);
  }

  /* ── Modal Helpers ── */
  function showModal(id) {
    const modal = $(`#${id}`);
    if (modal) {
      modal.classList.remove('hidden');
      modal.style.display = 'flex';
      const input = $('input, textarea', modal);
      if (input) setTimeout(() => input.focus(), 100);
    }
  }

  function hideModal(id) {
    const modal = $(`#${id}`);
    if (modal) {
      modal.classList.add('hidden');
      modal.style.display = 'none';
    }
  }

  /* ── Loading ── */
  function showLoading(text = 'Analyzing your code...') {
    let overlay = $('#loading-overlay');
    if (!overlay) {
      overlay = create('div', { className: 'loading-overlay', id: 'loading-overlay' }, [
        create('div', { className: 'loading-overlay__spinner' }),
        create('div', { className: 'loading-overlay__text', id: 'loading-text', textContent: text }),
      ]);
      document.body.appendChild(overlay);
    } else {
      $('#loading-text').textContent = text;
      overlay.style.display = 'flex';
    }
  }

  function hideLoading() {
    const overlay = $('#loading-overlay');
    if (overlay) overlay.remove();
  }

  /* ── Visibility ── */
  function show(el) {
    if (typeof el === 'string') el = $(el);
    if (el) {
      el.classList.remove('hidden');
      el.style.display = '';
    }
  }

  function hide(el) {
    if (typeof el === 'string') el = $(el);
    if (el) {
      el.classList.add('hidden');
      el.style.display = 'none';
    }
  }

  /* ── Escape HTML ── */
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  return { $, $$, create, toast, showModal, hideModal, showLoading, hideLoading, show, hide, escapeHtml };
})();

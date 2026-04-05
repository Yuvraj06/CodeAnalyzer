/* ============================================
   CodeAnalyzer — Hints Module
   Debounced live suggestions while typing
   ============================================ */

const Hints = (() => {
  let debounceTimer = null;
  let abortController = null;
  let lastHint = null;
  let isVisible = false;

  const DEBOUNCE_MS = 1800; // 1.8s after user stops typing
  const MIN_CODE_LENGTH = 15; // don't hint on tiny snippets

  function init() {
    // The hint bar is rendered in HTML, just need to ensure it's hidden
    const bar = UI.$('#hint-bar');
    if (bar) bar.style.display = 'none';
  }

  /* Called by Editor on every keystroke */
  function onCodeChange(code, currentLine, language) {
    // Clear any pending request
    clearTimeout(debounceTimer);
    if (abortController) {
      abortController.abort();
      abortController = null;
    }

    // Hide stale hint
    if (lastHint) hideHint();

    // Don't bother if too short or no API key
    if (code.trim().length < MIN_CODE_LENGTH) return;
    if (!Storage.hasApiKey()) return;

    // Schedule a new hint
    debounceTimer = setTimeout(() => {
      fetchHint(code, currentLine, language);
    }, DEBOUNCE_MS);
  }

  async function fetchHint(code, currentLine, language) {
    abortController = new AbortController();

    try {
      const hint = await API.getLiveHint(code, language, currentLine);
      if (hint && hint.trim()) {
        showHint(hint.trim());
      }
    } catch (e) {
      // Silent — hints are non-critical
    }
  }

  function showHint(text) {
    const bar = UI.$('#hint-bar');
    const textEl = UI.$('#hint-text');
    if (!bar || !textEl) return;

    textEl.textContent = text;
    bar.style.display = 'flex';
    bar.classList.remove('hint-bar--fade');
    isVisible = true;
    lastHint = text;

    // Auto-dismiss after 6s
    setTimeout(() => {
      if (isVisible && lastHint === text) hideHint();
    }, 6000);
  }

  function hideHint() {
    const bar = UI.$('#hint-bar');
    if (!bar) return;
    bar.classList.add('hint-bar--fade');
    setTimeout(() => {
      bar.style.display = 'none';
      bar.classList.remove('hint-bar--fade');
    }, 300);
    isVisible = false;
    lastHint = null;
  }

  function dismiss() {
    clearTimeout(debounceTimer);
    if (abortController) abortController.abort();
    hideHint();
  }

  return { init, onCodeChange, dismiss };
})();

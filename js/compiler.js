/* ============================================
   CodeAnalyzer — Compiler Module
   Runs code via Piston API, renders output
   ============================================ */

const Compiler = (() => {
  let isRunning = false;

  function init() {
    const runBtn = UI.$('#run-btn');
    const stdinToggle = UI.$('#stdin-toggle');
    const stdinArea = UI.$('#stdin-area');
    const clearOutputBtn = UI.$('#clear-output-btn');

    if (runBtn) runBtn.addEventListener('click', handleRun);

    if (stdinToggle) {
      stdinToggle.addEventListener('click', () => {
        const isHidden = stdinArea.style.display === 'none';
        stdinArea.style.display = isHidden ? 'block' : 'none';
        stdinToggle.textContent = isHidden ? 'Hide Input' : 'Stdin Input';
      });
    }

    if (clearOutputBtn) {
      clearOutputBtn.addEventListener('click', clearOutput);
    }
  }

  async function handleRun() {
    if (isRunning) return;

    const code = Editor.getCode();
    if (!code.trim()) {
      UI.toast('Write some code first.', 'error');
      return;
    }

    const language = UI.$('#language-select')?.value || 'python';
    const stdin = UI.$('#stdin-input')?.value || '';

    isRunning = true;
    setRunningState(true);
    clearOutput();
    showOutput();

    try {
      const result = await API.runCode(code, language, stdin);
      renderOutput(result, language);
    } catch (err) {
      renderError(err.message);
    } finally {
      isRunning = false;
      setRunningState(false);
    }
  }

  function renderOutput(result, language) {
    const panel = UI.$('#output-panel');
    if (!panel) return;

    panel.innerHTML = '';

    // Compile errors (Java/C++)
    if (result.compile_output && result.compile_output.trim()) {
      panel.appendChild(buildOutputBlock('Compile Error', result.compile_output, 'error'));
    }

    // Runtime output
    if (result.stdout && result.stdout.trim()) {
      panel.appendChild(buildOutputBlock('Output', result.stdout, 'success'));
    }

    // Runtime errors
    if (result.stderr && result.stderr.trim()) {
      panel.appendChild(buildOutputBlock('Error', result.stderr, 'error'));
    }

    // If nothing printed
    if (!result.stdout?.trim() && !result.stderr?.trim() && !result.compile_output?.trim()) {
      const empty = UI.create('div', {
        className: 'output-empty',
        textContent: 'Program ran successfully with no output.',
      });
      panel.appendChild(empty);
    }

    // Exit info
    const exitEl = UI.create('div', {
      className: `output-exit output-exit--${result.code === 0 ? 'ok' : 'err'}`,
      textContent: result.signal
        ? `Killed by signal: ${result.signal}`
        : `Exited with code ${result.code ?? '?'}`,
    });
    panel.appendChild(exitEl);
  }

  function buildOutputBlock(label, text, type) {
    const wrapper = UI.create('div', { className: `output-block output-block--${type}` });
    const lbl = UI.create('div', { className: 'output-block__label', textContent: label });
    const pre = UI.create('pre', { className: 'output-block__pre', textContent: text });
    wrapper.appendChild(lbl);
    wrapper.appendChild(pre);
    return wrapper;
  }

  function renderError(message) {
    const panel = UI.$('#output-panel');
    if (!panel) return;
    panel.innerHTML = '';
    panel.appendChild(buildOutputBlock('Error', message, 'error'));
  }

  function clearOutput() {
    const panel = UI.$('#output-panel');
    if (panel) panel.innerHTML = '';
  }

  function showOutput() {
    const outputSection = UI.$('#output-section');
    if (outputSection) outputSection.style.display = 'block';
  }

  function setRunningState(running) {
    const runBtn = UI.$('#run-btn');
    if (!runBtn) return;
    if (running) {
      runBtn.disabled = true;
      runBtn.innerHTML = `
        <span class="run-spinner"></span>
        Running...
      `;
    } else {
      runBtn.disabled = false;
      runBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
        Run Code
      `;
    }
  }

  return { init };
})();

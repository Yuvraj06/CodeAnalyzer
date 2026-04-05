/* ============================================
   CodeAnalyzer — Main Application
   Orchestrates all modules
   ============================================ */

const App = (() => {
  /* ── Initialization ── */
  function init() {
    bindHeaderActions();
    bindModalActions();
    bindEditorActions();

    // Initialize sub-modules
    Questions.init(onQuestionSelected);
    Editor.init(onEditorInput);   // pass live-hint callback
    Compiler.init();
    Hints.init();

    populateModels();

    const lang = Storage.getLanguage();
    const langSelect = UI.$('#language-select');
    if (langSelect) langSelect.value = lang;

    if (!Storage.hasApiKey()) {
      UI.showModal('api-key-modal');
    } else {
      updateApiStatus(true);
    }

    const selectedId = Storage.getSelectedId();
    if (selectedId && Storage.getQuestion(selectedId)) {
      onQuestionSelected(selectedId);
    } else {
      showWelcome();
    }
  }

  /* ── Live Hint Callback ── */
  function onEditorInput(code, currentLine) {
    const language = UI.$('#language-select')?.value || 'python';
    Hints.onCodeChange(code, currentLine, language);
  }

  /* ── Header ── */
  function bindHeaderActions() {
    const settingsBtn = UI.$('#settings-btn');
    if (settingsBtn) {
      settingsBtn.addEventListener('click', () => {
        UI.showModal('settings-modal');
        const keyInput = UI.$('#settings-api-key');
        if (keyInput) keyInput.value = Storage.getApiKey();
        const modelSelect = UI.$('#settings-model');
        if (modelSelect) modelSelect.value = Storage.getModel();
      });
    }
  }

  /* ── Modal Bindings ── */
  function bindModalActions() {
    const apiSaveBtn = UI.$('#api-key-save');
    if (apiSaveBtn) apiSaveBtn.addEventListener('click', handleApiKeySave);

    const apiInput = UI.$('#api-key-input');
    if (apiInput) {
      apiInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleApiKeySave();
      });
    }

    const addBtn = UI.$('#add-question-btn');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        UI.showModal('add-question-modal');
        UI.$('#question-title-input').value = '';
        UI.$('#question-desc-input').value = '';
      });
    }

    const addQSave = UI.$('#add-question-save');
    if (addQSave) addQSave.addEventListener('click', handleAddQuestion);

    const addQCancel = UI.$('#add-question-cancel');
    if (addQCancel) addQCancel.addEventListener('click', () => UI.hideModal('add-question-modal'));

    const settingsSave = UI.$('#settings-save');
    if (settingsSave) settingsSave.addEventListener('click', handleSettingsSave);

    const settingsCancel = UI.$('#settings-cancel');
    if (settingsCancel) settingsCancel.addEventListener('click', () => UI.hideModal('settings-modal'));

    UI.$$('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop && !backdrop.id.includes('api-key-modal')) {
          backdrop.style.display = 'none';
        }
      });
    });

    const titleInput = UI.$('#question-title-input');
    if (titleInput) {
      titleInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleAddQuestion();
      });
    }

    // Dismiss hint button
    const hintDismiss = UI.$('#hint-dismiss');
    if (hintDismiss) hintDismiss.addEventListener('click', () => Hints.dismiss());
  }

  /* ── Editor Actions ── */
  function bindEditorActions() {
    const langSelect = UI.$('#language-select');
    if (langSelect) {
      langSelect.addEventListener('change', (e) => {
        const lang = e.target.value;
        Storage.setLanguage(lang);
        const selectedQ = Questions.getSelected();
        if (selectedQ) {
          Storage.updateQuestion(selectedQ.id, { language: lang });
          Editor.loadTemplate(lang);
        }
        Hints.dismiss();
        hideOutput();
      });
    }

    const analyzeBtn = UI.$('#analyze-btn');
    if (analyzeBtn) analyzeBtn.addEventListener('click', handleAnalyze);

    const clearBtn = UI.$('#clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        const lang = UI.$('#language-select')?.value || 'python';
        // Force-set template regardless of current code content
        Editor.setCode(Editor.getTemplateFor(lang));
        Editor.saveCode();
        hideAnalysis();
        hideOutput();
        Hints.dismiss();
        UI.toast('Editor cleared.', 'info');
      });
    }
  }

  /* ── Handlers ── */
  async function handleApiKeySave() {
    const input = UI.$('#api-key-input');
    const key = input?.value?.trim();
    if (!key) {
      UI.toast('Please enter your Groq API key.', 'error');
      return;
    }

    UI.showLoading('Validating API key...');
    const valid = await API.validateApiKey(key);
    UI.hideLoading();

    if (valid) {
      Storage.setApiKey(key);
      UI.hideModal('api-key-modal');
      updateApiStatus(true);
      UI.toast('API key saved successfully!', 'success');
    } else {
      UI.toast('Invalid API key. Please check and try again.', 'error');
    }
  }

  function handleAddQuestion() {
    const title = UI.$('#question-title-input')?.value;
    const desc = UI.$('#question-desc-input')?.value;
    const q = Questions.addQuestion(title, desc);
    if (q) UI.hideModal('add-question-modal');
  }

  function handleSettingsSave() {
    const key = UI.$('#settings-api-key')?.value?.trim();
    const model = UI.$('#settings-model')?.value;
    if (key) { Storage.setApiKey(key); updateApiStatus(true); }
    if (model) Storage.setModel(model);
    UI.hideModal('settings-modal');
    UI.toast('Settings saved!', 'success');
  }

  async function handleAnalyze() {
    const question = Questions.getSelected();
    if (!question) { UI.toast('Please select a question first.', 'error'); return; }

    const code = Editor.getCode();
    if (!code.trim()) { UI.toast('Please write some code before analyzing.', 'error'); return; }

    if (!Storage.hasApiKey()) { UI.showModal('api-key-modal'); return; }

    const language = UI.$('#language-select')?.value || 'python';

    Hints.dismiss();
    UI.showLoading('Analyzing your code with AI...');
    hideAnalysis();

    try {
      const result = await API.analyzeCode(question, code, language);
      renderAnalysis(result);
      UI.toast('Analysis complete!', 'success');
    } catch (err) {
      UI.toast(err.message, 'error');
      console.error('Analysis error:', err);
    } finally {
      UI.hideLoading();
    }
  }

  /* ── Question Selection ── */
  function onQuestionSelected(id) {
    if (!id) { showWelcome(); return; }

    const question = Storage.getQuestion(id);
    if (!question) { showWelcome(); return; }

    hideWelcome();
    hideAnalysis();
    hideOutput();
    Hints.dismiss();

    const view = UI.$('#question-view');
    if (view) view.style.display = 'block';

    const idx = Storage.getQuestions().findIndex(q => q.id === id);
    const numEl = UI.$('#question-number');
    const titleEl = UI.$('#question-title');
    const descEl = UI.$('#question-description');

    if (numEl) numEl.textContent = `Question ${String(idx + 1).padStart(2, '0')}`;
    if (titleEl) titleEl.textContent = question.title;
    if (descEl) descEl.textContent = question.description || 'No description provided.';

    const langSelect = UI.$('#language-select');
    if (langSelect && question.language) langSelect.value = question.language;

    Editor.loadForQuestion(id);

    const editorSection = UI.$('#editor-section');
    if (editorSection) editorSection.style.display = 'block';
  }

  /* ── Welcome Screen ── */
  function showWelcome() {
    const welcome = UI.$('#welcome-screen');
    const view = UI.$('#question-view');
    const editorSection = UI.$('#editor-section');
    if (welcome) welcome.style.display = 'flex';
    if (view) view.style.display = 'none';
    if (editorSection) editorSection.style.display = 'none';
    hideAnalysis();
    hideOutput();
  }

  function hideWelcome() {
    const welcome = UI.$('#welcome-screen');
    if (welcome) welcome.style.display = 'none';
  }

  /* ── Output ── */
  function hideOutput() {
    const outputSection = UI.$('#output-section');
    if (outputSection) outputSection.style.display = 'none';
    const panel = UI.$('#output-panel');
    if (panel) panel.innerHTML = '';
  }

  /* ── Analysis Rendering ── */
  function renderAnalysis(result) {
    const container = UI.$('#analysis-container');
    if (!container) return;

    container.style.display = 'block';
    container.innerHTML = '';

    const header = UI.create('div', { className: 'analysis__header' }, [
      UI.create('h3', { textContent: 'Analysis Results' }),
      UI.create('span', {
        className: `analysis__badge analysis__badge--${result.overall_rating}`,
        textContent: ratingLabel(result.overall_rating),
      }),
    ]);
    container.appendChild(header);

    const sections = UI.create('div', { className: 'analysis__sections' });

    if (result.errors?.length > 0) {
      sections.appendChild(buildSection('Errors', 'errors', '🔴', result.errors));
    }
    if (result.common_mistakes?.length > 0) {
      sections.appendChild(buildSection('Common Mistakes', 'mistakes', '🟡', result.common_mistakes));
    }
    if (result.optimizations?.length > 0) {
      sections.appendChild(buildSection('Optimizations', 'optimizations', '🔵', result.optimizations));
    }
    if (result.tips?.length > 0) {
      sections.appendChild(buildTipsSection(result.tips));
    }

    // If everything is clean
    if (!result.errors?.length && !result.common_mistakes?.length && !result.optimizations?.length) {
      sections.appendChild(UI.create('div', {
        className: 'analysis-clean',
        innerHTML: `<span>✨</span><span>Looks clean! No issues found in your code.</span>`,
      }));
    }

    container.appendChild(sections);

    if (result.corrected_code) {
      container.appendChild(buildCorrectedCode(result.corrected_code));
    }

    container.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function buildSection(title, type, icon, items) {
    const section = UI.create('div', { className: 'analysis-section' });
    const header = UI.create('div', { className: `analysis-section__header analysis-section__header--${type}` }, [
      UI.create('span', { textContent: icon }),
      UI.create('span', { textContent: title }),
      UI.create('span', { className: 'analysis-section__count', textContent: items.length }),
    ]);
    const body = UI.create('div', { className: 'analysis-section__body' });

    items.forEach(item => {
      const el = UI.create('div', { className: 'analysis-item' });
      const titleRow = UI.create('div', { className: 'analysis-item__title' }, [
        document.createTextNode(item.title || 'Issue'),
      ]);
      if (item.line) {
        titleRow.appendChild(UI.create('span', { className: 'analysis-item__line', textContent: `Line ${item.line}` }));
      }
      el.appendChild(titleRow);
      if (item.description) el.appendChild(UI.create('div', { className: 'analysis-item__desc', textContent: item.description }));
      if (item.suggestion) el.appendChild(UI.create('div', { className: 'analysis-item__suggestion', textContent: `💡 ${item.suggestion}` }));
      body.appendChild(el);
    });

    section.appendChild(header);
    section.appendChild(body);
    return section;
  }

  function buildTipsSection(tips) {
    const section = UI.create('div', { className: 'analysis-section' });
    const header = UI.create('div', { className: 'analysis-section__header analysis-section__header--tips' }, [
      UI.create('span', { textContent: '💡' }),
      UI.create('span', { textContent: 'Pro Tips' }),
      UI.create('span', { className: 'analysis-section__count', textContent: tips.length }),
    ]);
    const body = UI.create('div', { className: 'analysis-section__body' });
    tips.forEach(tip => {
      body.appendChild(UI.create('div', { className: 'analysis-tip' }, [
        UI.create('span', { className: 'analysis-tip__icon', textContent: '→' }),
        UI.create('span', { textContent: tip }),
      ]));
    });
    section.appendChild(header);
    section.appendChild(body);
    return section;
  }

  function buildCorrectedCode(code) {
    const wrapper = UI.create('div', { className: 'corrected-code' });
    const toggle = UI.create('button', { className: 'corrected-code__toggle' }, [
      UI.create('span', { className: 'corrected-code__toggle-arrow', textContent: '▶' }),
      UI.create('span', { textContent: 'View Corrected Code' }),
    ]);
    const content = UI.create('div', { className: 'corrected-code__content' });
    content.style.display = 'none';
    const pre = UI.create('pre', { className: 'corrected-code__pre', textContent: code });
    content.appendChild(pre);
    toggle.addEventListener('click', () => {
      const arrow = UI.$('.corrected-code__toggle-arrow', toggle);
      const isOpen = content.style.display !== 'none';
      content.style.display = isOpen ? 'none' : 'block';
      if (arrow) arrow.classList.toggle('open', !isOpen);
    });
    wrapper.appendChild(toggle);
    wrapper.appendChild(content);
    return wrapper;
  }

  function hideAnalysis() {
    const container = UI.$('#analysis-container');
    if (container) { container.style.display = 'none'; container.innerHTML = ''; }
  }

  function ratingLabel(rating) {
    const labels = {
      excellent: '⭐ Excellent',
      good: '👍 Good',
      needs_improvement: '⚠ Needs Improvement',
      poor: '❌ Needs Work',
    };
    return labels[rating] || rating;
  }

  /* ── Models ── */
  function populateModels() {
    const select = UI.$('#settings-model');
    if (!select) return;
    select.innerHTML = '';
    API.MODELS.forEach(m => {
      const opt = UI.create('option', { value: m.id, textContent: m.name });
      select.appendChild(opt);
    });
    select.value = Storage.getModel();
  }

  /* ── API Status ── */
  function updateApiStatus(connected) {
    const status = UI.$('#api-status');
    if (status) status.style.display = connected ? 'flex' : 'none';
  }

  document.addEventListener('DOMContentLoaded', init);
  return { init };
})();

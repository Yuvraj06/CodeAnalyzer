/* ============================================
   CodeAnalyzer — Storage Module
   Handles all localStorage operations
   ============================================ */

const Storage = (() => {
  const KEYS = {
    API_KEY:    'codeanalyzer_api_key',
    QUESTIONS:  'codeanalyzer_questions',
    SELECTED:   'codeanalyzer_selected',
    LANGUAGE:   'codeanalyzer_language',
    MODEL:      'codeanalyzer_model',
  };

  function get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error('Storage write failed:', e);
    }
  }

  function remove(key) {
    localStorage.removeItem(key);
  }

  /* ── API Key ── */
  function getApiKey() {
    return get(KEYS.API_KEY, '');
  }

  function setApiKey(key) {
    set(KEYS.API_KEY, key);
  }

  function hasApiKey() {
    return !!getApiKey();
  }

  /* ── Questions ── */
  function getQuestions() {
    return get(KEYS.QUESTIONS, []);
  }

  function setQuestions(questions) {
    set(KEYS.QUESTIONS, questions);
  }

  function addQuestion(question) {
    const questions = getQuestions();
    const newQ = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      title: question.title,
      description: question.description || '',
      createdAt: new Date().toISOString(),
      code: '',
      language: 'python',
    };
    questions.push(newQ);
    setQuestions(questions);
    return newQ;
  }

  function updateQuestion(id, updates) {
    const questions = getQuestions();
    const idx = questions.findIndex(q => q.id === id);
    if (idx === -1) return null;
    questions[idx] = { ...questions[idx], ...updates };
    setQuestions(questions);
    return questions[idx];
  }

  function deleteQuestion(id) {
    const questions = getQuestions().filter(q => q.id !== id);
    setQuestions(questions);
    return questions;
  }

  function getQuestion(id) {
    return getQuestions().find(q => q.id === id) || null;
  }

  /* ── Selected Question ── */
  function getSelectedId() {
    return get(KEYS.SELECTED, null);
  }

  function setSelectedId(id) {
    set(KEYS.SELECTED, id);
  }

  /* ── Language ── */
  function getLanguage() {
    return get(KEYS.LANGUAGE, 'python');
  }

  function setLanguage(lang) {
    set(KEYS.LANGUAGE, lang);
  }

  /* ── Model ── */
  function getModel() {
    return get(KEYS.MODEL, 'llama-3.3-70b-versatile');
  }

  function setModel(model) {
    set(KEYS.MODEL, model);
  }

  return {
    getApiKey, setApiKey, hasApiKey,
    getQuestions, setQuestions, addQuestion, updateQuestion, deleteQuestion, getQuestion,
    getSelectedId, setSelectedId,
    getLanguage, setLanguage,
    getModel, setModel,
  };
})();

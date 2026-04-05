/* ============================================
   CodeAnalyzer — Editor Module
   Code editor with line numbers, tab support,
   live hints trigger & per-question state
   ============================================ */

const Editor = (() => {
  let textarea = null;
  let lineNumbers = null;
  let currentQuestionId = null;
  let onInputCallback = null;  // called with (code, currentLine) for live hints

  const TEMPLATES = {
    python: `# Write your solution here\n\ndef solution():\n    pass\n`,
    java: `// Write your solution here\n\npublic class Solution {\n    public static void main(String[] args) {\n        \n    }\n}\n`,
    cpp: `// Write your solution here\n\n#include <iostream>\nusing namespace std;\n\nint main() {\n    \n    return 0;\n}\n`,
  };

  function init(inputCallback) {
    textarea = UI.$('#code-textarea');
    lineNumbers = UI.$('#line-numbers');
    onInputCallback = inputCallback || null;

    if (!textarea || !lineNumbers) return;

    textarea.addEventListener('input', onInput);
    textarea.addEventListener('scroll', syncScroll);
    textarea.addEventListener('keydown', onKeyDown);

    updateLineNumbers();
  }

  function getCurrentLine() {
    if (!textarea) return '';
    const pos = textarea.selectionStart;
    const text = textarea.value;
    const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
    const lineEnd = text.indexOf('\n', pos);
    return text.substring(lineStart, lineEnd === -1 ? text.length : lineEnd);
  }

  function onInput() {
    updateLineNumbers();
    saveCode();
    if (onInputCallback) {
      onInputCallback(textarea.value, getCurrentLine());
    }
  }

  function syncScroll() {
    if (lineNumbers && textarea) {
      lineNumbers.scrollTop = textarea.scrollTop;
    }
  }

  function onKeyDown(e) {
    // Tab support
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;

      if (e.shiftKey) {
        // Un-indent
        const lineStart = textarea.value.lastIndexOf('\n', start - 1) + 1;
        const lineText = textarea.value.substring(lineStart, start);
        const spaces = lineText.match(/^(\s{1,4}|\t)/);
        if (spaces) {
          textarea.value = textarea.value.substring(0, lineStart) +
            textarea.value.substring(lineStart + spaces[0].length);
          textarea.selectionStart = textarea.selectionEnd = start - spaces[0].length;
        }
      } else {
        textarea.value = textarea.value.substring(0, start) + '    ' + textarea.value.substring(end);
        textarea.selectionStart = textarea.selectionEnd = start + 4;
      }

      updateLineNumbers();
      saveCode();
    }

    // Auto-close brackets
    const pairs = { '(': ')', '[': ']', '{': '}', "'": "'", '"': '"', '`': '`' };
    const closers = new Set([')', ']', '}', "'", '"', '`']);

    if (pairs[e.key]) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      e.preventDefault();

      if (start !== end) {
        // Wrap selected text with the pair
        const selected = textarea.value.substring(start, end);
        textarea.value = textarea.value.substring(0, start) + e.key + selected + pairs[e.key] + textarea.value.substring(end);
        textarea.selectionStart = start + 1;
        textarea.selectionEnd = end + 1;
      } else {
        // Insert pair and place cursor between them
        textarea.value = textarea.value.substring(0, start) + e.key + pairs[e.key] + textarea.value.substring(end);
        textarea.selectionStart = textarea.selectionEnd = start + 1;
      }

      updateLineNumbers();
      saveCode();
      return;
    }

    // Skip over closing bracket if next char already matches
    if (closers.has(e.key)) {
      const start = textarea.selectionStart;
      const nextChar = textarea.value[start];
      if (nextChar === e.key) {
        e.preventDefault();
        textarea.selectionStart = textarea.selectionEnd = start + 1;
        return;
      }
    }

    // Enter — auto-indent
    if (e.key === 'Enter') {
      const start = textarea.selectionStart;
      const lineStart = textarea.value.lastIndexOf('\n', start - 1) + 1;
      const currentLine = textarea.value.substring(lineStart, start);
      const indent = currentLine.match(/^\s*/)[0];
      const lastChar = currentLine.trimEnd().slice(-1);
      const extraIndent = (lastChar === '{' || lastChar === ':') ? '    ' : '';

      e.preventDefault();
      textarea.value = textarea.value.substring(0, start) + '\n' + indent + extraIndent + textarea.value.substring(textarea.selectionEnd);
      textarea.selectionStart = textarea.selectionEnd = start + 1 + indent.length + extraIndent.length;

      updateLineNumbers();
      saveCode();
    }
  }

  function updateLineNumbers() {
    if (!textarea || !lineNumbers) return;
    const lines = textarea.value.split('\n').length;
    let text = '';
    for (let i = 1; i <= Math.max(lines, 10); i++) {
      text += i + '\n';
    }
    lineNumbers.textContent = text;
  }

  function getCode() {
    return textarea ? textarea.value : '';
  }

  function setCode(code) {
    if (textarea) {
      textarea.value = code;
      updateLineNumbers();
    }
  }

  function loadForQuestion(questionId) {
    currentQuestionId = questionId;
    const question = Storage.getQuestion(questionId);
    if (question) {
      const lang = UI.$('#language-select')?.value || question.language || 'python';
      setCode(question.code || TEMPLATES[lang] || '');
    }
  }

  function loadTemplate(language) {
    if (!getCode().trim() || isTemplate(getCode())) {
      setCode(TEMPLATES[language] || '');
      saveCode();
    }
  }

  function isTemplate(code) {
    return Object.values(TEMPLATES).some(t => code.trim() === t.trim());
  }

  function getTemplateFor(language) {
    return TEMPLATES[language] || '';
  }

  function saveCode() {
    if (currentQuestionId && textarea) {
      Storage.updateQuestion(currentQuestionId, { code: textarea.value });
    }
  }

  function clear() {
    setCode('');
    currentQuestionId = null;
  }

  function focus() {
    if (textarea) textarea.focus();
  }

  return { init, getCode, setCode, loadForQuestion, loadTemplate, getTemplateFor, clear, saveCode, focus, getCurrentLine };
})();

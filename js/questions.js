/* ============================================
   CodeAnalyzer — Questions Module
   Renders question list & manages CRUD
   ============================================ */

const Questions = (() => {
  let onSelectCallback = null;

  function init(onSelect) {
    onSelectCallback = onSelect;
    render();
  }

  function render() {
    const list = UI.$('#questions-list');
    if (!list) return;

    const questions = Storage.getQuestions();
    const selectedId = Storage.getSelectedId();

    if (questions.length === 0) {
      list.innerHTML = `
        <div class="sidebar__empty">
          <div class="sidebar__empty-icon">📝</div>
          <div class="sidebar__empty-text">
            No questions yet.<br>Click <strong>+ Add</strong> to create your first coding challenge.
          </div>
        </div>
      `;
      return;
    }

    list.innerHTML = '';
    questions.forEach((q, idx) => {
      const card = UI.create('div', {
        className: `question-card ${q.id === selectedId ? 'active' : ''}`,
        dataset: { id: q.id },
        onClick: () => selectQuestion(q.id),
      }, [
        UI.create('div', { className: 'question-card__number', textContent: String(idx + 1).padStart(2, '0') }),
        UI.create('div', { className: 'question-card__content' }, [
          UI.create('div', { className: 'question-card__title', textContent: q.title }),
          UI.create('div', { className: 'question-card__preview', textContent: q.description || 'No description' }),
        ]),
        createDeleteBtn(q.id),
      ]);
      list.appendChild(card);
    });
  }

  function createDeleteBtn(id) {
    const btn = UI.create('button', {
      className: 'btn btn--ghost btn--icon btn--sm question-card__delete',
      title: 'Delete question',
      innerHTML: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`,
      onClick: (e) => {
        e.stopPropagation();
        deleteQuestion(id);
      },
    });
    return btn;
  }

  function selectQuestion(id) {
    Storage.setSelectedId(id);
    render();
    if (onSelectCallback) onSelectCallback(id);
  }

  function addQuestion(title, description) {
    if (!title.trim()) {
      UI.toast('Please enter a question title.', 'error');
      return null;
    }
    const q = Storage.addQuestion({ title: title.trim(), description: description.trim() });
    render();
    selectQuestion(q.id);
    UI.toast('Question added!', 'success');
    return q;
  }

  function deleteQuestion(id) {
    const selectedId = Storage.getSelectedId();
    Storage.deleteQuestion(id);

    if (selectedId === id) {
      const questions = Storage.getQuestions();
      if (questions.length > 0) {
        selectQuestion(questions[0].id);
      } else {
        Storage.setSelectedId(null);
        if (onSelectCallback) onSelectCallback(null);
      }
    }

    render();
    UI.toast('Question deleted.', 'info');
  }

  function getSelected() {
    const id = Storage.getSelectedId();
    return id ? Storage.getQuestion(id) : null;
  }

  return { init, render, addQuestion, deleteQuestion, selectQuestion, getSelected };
})();

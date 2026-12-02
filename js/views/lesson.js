import * as store from '../data/store.js';
import { icon } from '../icons.js';
import { emptyState, toast, haptic } from '../ui.js';
import { esc, debounce, formatTime } from '../utils.js';
import { createEditor } from '../editor.js';
import { openLessonForm } from './forms.js';

function completeBtn(done) {
  return `${icon('check')}<span>${done ? 'Aula concluída' : 'Marcar como concluída'}</span>`;
}

function autoGrow(el) {
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
}

export default {
  tab: 'cursos',
  render({ id }) {
    const lesson = store.getLesson(id);
    if (!lesson) {
      return `<div class="page">${emptyState({
        iconName: 'feather',
        title: 'Aula não encontrada',
        text: 'Ela pode ter sido excluída.',
        action: '<a class="btn primary" href="#/cursos">Ver meus cursos</a>',
      })}</div>`;
    }
    const course = store.getCourse(lesson.courseId);
    const list = store.lessonsOf(course.id);
    const index = list.findIndex((l) => l.id === id);
    const prev = list[index - 1];
    const next = list[index + 1];
    const note = store.noteFor(id);

    return `
      <div class="page lesson">
        <header class="topbar sticky">
          <a class="icon-btn" href="#/curso/${course.id}" aria-label="Voltar para o curso">${icon('back')}</a>
          <div class="topbar-title">
            <span>${esc(course.title)}</span>
            <small>Aula ${index + 1} de ${list.length}</small>
          </div>
          <button class="icon-btn fav-btn ${note?.favorite ? 'on' : ''}" data-action="fav"
            aria-pressed="${!!note?.favorite}" aria-label="Favoritar anotação">${icon(note?.favorite ? 'star-fill' : 'star')}</button>
          <button class="icon-btn" data-action="edit" aria-label="Editar aula">${icon('more')}</button>
        </header>

        <section class="lesson-hero reveal">
          <span class="eyebrow">Aula ${String(index + 1).padStart(2, '0')}</span>
          <h1 class="display-sm">${esc(lesson.title)}</h1>
          <button class="complete-btn ${lesson.completed ? 'on' : ''}" data-action="complete" aria-pressed="${lesson.completed}">
            ${completeBtn(lesson.completed)}
          </button>
        </section>

        <section class="note-block reveal d1">
          <div class="block-head">
            <h2>${icon('feather')} Anotações</h2>
            <span class="save-status" data-status>${note?.updatedAt ? `Salvo · ${formatTime(note.updatedAt)}` : ''}</span>
          </div>
          <div data-editor></div>
        </section>

        <section class="note-block reveal d2">
          <div class="block-head">
            <h2>${icon('leaf')} Reflexão pessoal</h2>
            <span class="optional">opcional</span>
          </div>
          <textarea class="soft-area" data-field="reflection" rows="3"
            placeholder="O que essa aula despertou em mim?">${esc(note?.reflection || '')}</textarea>
        </section>

        <section class="note-block reveal d3">
          <div class="block-head">
            <h2>${icon('compass')} Aplicação prática</h2>
            <span class="optional">opcional</span>
          </div>
          <textarea class="soft-area" data-field="practice" rows="3"
            placeholder="Como vou viver esse aprendizado no meu dia a dia?">${esc(note?.practice || '')}</textarea>
        </section>

        <nav class="lesson-nav reveal d4" aria-label="Navegar entre aulas">
          ${
            prev
              ? `<a class="lesson-nav-btn" href="#/aula/${prev.id}">${icon('back')}<span><small>Anterior</small>${esc(prev.title)}</span></a>`
              : '<span></span>'
          }
          ${
            next
              ? `<a class="lesson-nav-btn next" href="#/aula/${next.id}"><span><small>Próxima</small>${esc(next.title)}</span>${icon('chevron')}</a>`
              : `<a class="lesson-nav-btn next" href="#/curso/${course.id}"><span><small>Fim do curso</small>Voltar às aulas</span>${icon('chevron')}</a>`
          }
        </nav>
      </div>`;
  },

  mount(root, { params, navigate }) {
    const lesson = store.getLesson(params.id);
    if (!lesson) return;
    store.setLastLesson(lesson.id);

    const status = root.querySelector('[data-status]');
    const fields = [...root.querySelectorAll('[data-field]')];
    let dirty = false;

    const save = () => {
      if (!dirty || !store.getLesson(lesson.id)) return;
      dirty = false;
      const patch = {
        content: editor.getHTML(),
        reflection: fields.find((f) => f.dataset.field === 'reflection').value,
        practice: fields.find((f) => f.dataset.field === 'practice').value,
      };
      const exists = store.noteFor(lesson.id);
      if (!exists && !patch.content && !patch.reflection.trim() && !patch.practice.trim()) {
        status.textContent = '';
        return;
      }
      const note = store.upsertNote(lesson.id, patch);
      status.textContent = `Salvo · ${formatTime(note.updatedAt)}`;
      status.classList.remove('saving');
      status.classList.add('saved');
      setTimeout(() => status.classList.remove('saved'), 1200);
    };
    const debouncedSave = debounce(save, 700);
    const markDirty = () => {
      dirty = true;
      status.textContent = 'Salvando…';
      status.classList.add('saving');
      debouncedSave();
    };

    const editor = createEditor(root.querySelector('[data-editor]'), {
      value: store.noteFor(lesson.id)?.content || '',
      placeholder: 'Escreva aqui o que tocou seu coração nesta aula…',
      onChange: markDirty,
    });

    fields.forEach((f) => {
      autoGrow(f);
      f.addEventListener('input', () => {
        autoGrow(f);
        markDirty();
      });
      f.addEventListener('blur', () => debouncedSave.flush());
    });
    editor.area.addEventListener('blur', () => debouncedSave.flush());
    requestAnimationFrame(() => fields.forEach(autoGrow));

    const flush = () => debouncedSave.flush();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);

    root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      switch (btn.dataset.action) {
        case 'complete': {
          const done = store.toggleLesson(lesson.id);
          btn.classList.toggle('on', done);
          btn.setAttribute('aria-pressed', done);
          btn.innerHTML = completeBtn(done);
          haptic();
          if (done) toast('Aula concluída. Que orgulho!', { iconName: 'sparkle' });
          break;
        }
        case 'fav': {
          debouncedSave.flush();
          const fav = store.toggleFavorite(lesson.id);
          btn.classList.toggle('on', fav);
          btn.setAttribute('aria-pressed', fav);
          btn.innerHTML = icon(fav ? 'star-fill' : 'star');
          haptic();
          toast(fav ? 'Adicionada aos favoritos' : 'Removida dos favoritos', { iconName: fav ? 'star-fill' : 'star' });
          break;
        }
        case 'edit':
          debouncedSave.flush();
          openLessonForm(lesson.courseId, lesson.id, {
            onSaved: () => navigate(`#/aula/${lesson.id}`, { replace: true, force: true }),
            onDeleted: () => navigate(`#/curso/${lesson.courseId}`, { replace: true }),
          });
          break;
      }
    });

    return () => {
      debouncedSave.flush();
      editor.destroy();
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
    };
  },
};

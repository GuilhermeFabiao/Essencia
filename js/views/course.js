import * as store from '../data/store.js';
import { icon } from '../icons.js';
import { coverBackground, ringHtml, barHtml, emptyState, toast, haptic } from '../ui.js';
import { esc } from '../utils.js';
import { openCourseForm, openLessonForm } from './forms.js';

const FILTERS = [
  { id: 'todas', label: 'Todas', test: () => true },
  { id: 'pendentes', label: 'Pendentes', test: (l) => !l.completed },
  { id: 'concluidas', label: 'Concluídas', test: (l) => l.completed },
  { id: 'anotadas', label: 'Com anotações', test: (l) => store.lessonHasNote(l.id) },
];

const ui = { filter: 'todas', organize: false, courseId: null };

function lessonRow(l, index, total) {
  const hasNote = store.lessonHasNote(l.id);
  const fav = store.noteFor(l.id)?.favorite;
  return `
    <li class="lesson-row ${l.completed ? 'done' : ''}" data-id="${l.id}">
      <button class="check" data-action="toggle" aria-pressed="${l.completed}"
        aria-label="${l.completed ? 'Desmarcar aula' : 'Marcar aula como concluída'}">${icon('check')}</button>
      <a class="lesson-link" href="#/aula/${l.id}">
        <span class="lesson-num">${String(index + 1).padStart(2, '0')}</span>
        <span class="lesson-title">${esc(l.title)}</span>
      </a>
      ${
        ui.organize
          ? `<div class="row-tools">
              <button class="icon-btn sm" data-action="up" aria-label="Mover para cima" ${index === 0 ? 'disabled' : ''}>${icon('up')}</button>
              <button class="icon-btn sm" data-action="down" aria-label="Mover para baixo" ${index === total - 1 ? 'disabled' : ''}>${icon('down')}</button>
              <button class="icon-btn sm" data-action="edit" aria-label="Editar aula">${icon('edit')}</button>
            </div>`
          : `<span class="lesson-badges">
              ${fav ? `<span class="badge fav" title="Favorita">${icon('star-fill')}</span>` : ''}
              ${hasNote ? `<span class="badge note" title="Possui anotação">${icon('pen')}</span>` : ''}
              <span class="chev">${icon('chevron')}</span>
            </span>`
      }
    </li>`;
}

function listHtml(course) {
  const all = store.lessonsOf(course.id);
  if (!all.length) {
    return emptyState({
      iconName: 'feather',
      title: 'Nenhuma aula cadastrada',
      text: 'Adicione as aulas deste curso para acompanhar seu progresso.',
    });
  }
  const filter = FILTERS.find((f) => f.id === ui.filter) || FILTERS[0];
  const rows = all
    .map((l, i) => ({ l, i }))
    .filter(({ l }) => ui.organize || filter.test(l))
    .map(({ l, i }) => lessonRow(l, i, all.length));
  if (!rows.length) return `<p class="list-empty">Nenhuma aula neste filtro.</p>`;
  return `<ol class="lesson-list">${rows.join('')}</ol>`;
}

function summaryHtml(course) {
  const p = store.courseProgress(course.id);
  const next = store.nextPendingLesson(course.id);
  const finished = p.total && p.done === p.total;
  return `
    <div class="ring-wrap">${ringHtml(p.pct, { size: 76, stroke: 4 })}</div>
    <div class="summary-info">
      <p><strong>${p.done}</strong> de ${p.total} ${p.total === 1 ? 'aula concluída' : 'aulas concluídas'}</p>
      ${barHtml(p.pct)}
      ${
        next
          ? `<a class="btn primary sm" href="#/aula/${next.id}">${icon('play')} ${finished ? 'Revisitar' : p.done ? 'Continuar' : 'Começar'}</a>`
          : ''
      }
    </div>`;
}

function chipsHtml(course) {
  const all = store.lessonsOf(course.id);
  return FILTERS.map((f) => {
    const n = all.filter(f.test).length;
    return `<button class="chip ${ui.filter === f.id ? 'on' : ''}" data-filter="${f.id}">${f.label}<span>${n}</span></button>`;
  }).join('');
}

export default {
  tab: 'cursos',
  render({ id }) {
    const course = store.getCourse(id);
    if (!course) {
      return `<div class="page">${emptyState({
        iconName: 'book',
        title: 'Curso não encontrado',
        text: 'Ele pode ter sido excluído.',
        action: '<a class="btn primary" href="#/cursos">Ver meus cursos</a>',
      })}</div>`;
    }
    if (ui.courseId !== id) Object.assign(ui, { filter: 'todas', organize: false, courseId: id });
    return `
      <div class="page course">
        <section class="course-hero" style="${coverBackground(course.cover)}">
          <div class="course-hero-veil"></div>
          <header class="topbar on-cover">
            <a class="icon-btn glass" href="#/cursos" aria-label="Voltar para cursos">${icon('back')}</a>
            <button class="icon-btn glass" data-action="edit-course" aria-label="Editar curso">${icon('edit')}</button>
          </header>
          <div class="course-hero-text reveal">
            ${course.author ? `<span class="eyebrow light">${esc(course.author)}</span>` : ''}
            <h1 class="display">${esc(course.title)}</h1>
            ${course.description ? `<p>${esc(course.description)}</p>` : ''}
          </div>
        </section>

        <section class="card course-summary reveal d1" data-summary>${summaryHtml(course)}</section>

        <div class="section-head lessons-head reveal d2">
          <h2>Aulas</h2>
          <button class="link-btn ${ui.organize ? 'on' : ''}" data-action="organize">${icon(ui.organize ? 'check' : 'sort')} ${ui.organize ? 'Pronto' : 'Organizar'}</button>
        </div>
        <div class="chips reveal d2" data-chips ${ui.organize ? 'hidden' : ''}>${chipsHtml(course)}</div>

        <div class="reveal d3" data-list>${listHtml(course)}</div>

        <button class="add-row reveal d3" data-action="add-lesson">${icon('plus')}<span>Adicionar aula</span></button>
      </div>`;
  },
  mount(root, { params, navigate, rerender }) {
    const course = store.getCourse(params.id);
    if (!course) return;

    const refresh = () => {
      root.querySelector('[data-list]').innerHTML = listHtml(course);
      root.querySelector('[data-summary]').innerHTML = summaryHtml(course);
      root.querySelector('[data-chips]').innerHTML = chipsHtml(course);
    };

    root.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-filter]');
      if (chip) {
        ui.filter = chip.dataset.filter;
        refresh();
        return;
      }
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const row = btn.closest('.lesson-row');
      const lessonId = row?.dataset.id;
      switch (btn.dataset.action) {
        case 'toggle': {
          const done = store.toggleLesson(lessonId);
          haptic();
          refresh();
          if (done) toast('Aula concluída', { iconName: 'sparkle' });
          break;
        }
        case 'up':
        case 'down':
          store.moveLesson(lessonId, btn.dataset.action === 'up' ? -1 : 1);
          refresh();
          break;
        case 'edit':
          openLessonForm(course.id, lessonId, { onSaved: refresh, onDeleted: refresh });
          break;
        case 'add-lesson':
          openLessonForm(course.id, null, { onSaved: refresh });
          break;
        case 'organize':
          ui.organize = !ui.organize;
          rerender();
          break;
        case 'edit-course':
          openCourseForm(course.id, { onSaved: rerender, onDeleted: () => navigate('#/cursos') });
          break;
      }
    });
  },
};

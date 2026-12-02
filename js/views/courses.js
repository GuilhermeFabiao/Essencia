import * as store from '../data/store.js';
import { icon } from '../icons.js';
import { coverHtml, barHtml, emptyState } from '../ui.js';
import { plural } from '../utils.js';
import { openCourseForm } from './forms.js';

function courseCard(c) {
  const p = store.courseProgress(c.id);
  const notes = store.lessonsOf(c.id).filter((l) => store.lessonHasNote(l.id)).length;
  return `
    <a class="course-card" href="#/curso/${c.id}">
      ${coverHtml(c, { size: 'md' })}
      <div class="course-card-body">
        <div class="course-meta">
          <span>${plural(p.total, 'aula', 'aulas')}</span>
          <span class="dot"></span>
          <span>${plural(notes, 'anotação', 'anotações')}</span>
        </div>
        <div class="row-between">
          <span class="muted">${p.done === p.total && p.total ? 'Concluído ✦' : `${p.done} concluídas`}</span>
          <strong class="pct">${p.pct}%</strong>
        </div>
        ${barHtml(p.pct)}
      </div>
    </a>`;
}

export default {
  tab: 'cursos',
  render() {
    const courses = store.sortedCourses();
    return `
      <div class="page courses">
        <header class="page-head reveal">
          <div>
            <p class="eyebrow">Minha biblioteca</p>
            <h1 class="display">Meus cursos</h1>
          </div>
          <button class="icon-btn filled" data-action="new" aria-label="Adicionar curso">${icon('plus')}</button>
        </header>
        ${
          courses.length
            ? `<div class="course-grid reveal d1">${courses.map(courseCard).join('')}
                <button class="course-add" data-action="new">${icon('plus')}<span>Adicionar curso</span></button>
              </div>`
            : emptyState({
                iconName: 'book',
                title: 'Sua biblioteca está vazia',
                text: 'Adicione os cursos que você está fazendo para acompanhar aulas e anotações.',
                action: `<button class="btn primary" data-action="new">${icon('plus')} Adicionar curso</button>`,
              })
        }
      </div>`;
  },
  mount(root, { query, navigate }) {
    const create = () => openCourseForm(null, { onSaved: (c) => navigate(`#/curso/${c.id}`) });
    root.querySelectorAll('[data-action="new"]').forEach((b) => b.addEventListener('click', create));
    if (query.get('novo')) {
      history.replaceState(null, '', '#/cursos');
      create();
    }
  },
};

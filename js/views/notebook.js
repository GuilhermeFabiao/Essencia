import * as store from '../data/store.js';
import { icon } from '../icons.js';
import { emptyState, openSheet } from '../ui.js';
import { esc, htmlToText, normalize, debounce } from '../utils.js';
import { noteCard, noteSnippet } from './home.js';

const ui = { query: '', filter: 'todas' };

// Mapeia cada caractere individualmente para manter os índices alinhados ao texto original.
const fold = (text) => [...text].map((ch) => normalize(ch)).join('');

function highlightSnippet(text, query, radius = 60) {
  const q = fold(query.trim());
  const folded = fold(text);
  const i = q ? folded.indexOf(q) : -1;
  if (i < 0) return null;
  const start = Math.max(0, i - radius);
  const end = Math.min(text.length, i + q.length + radius);
  return `${start > 0 ? '…' : ''}${esc(text.slice(start, i))}<mark>${esc(text.slice(i, i + q.length))}</mark>${esc(
    text.slice(i + q.length, end)
  )}${end < text.length ? '…' : ''}`;
}

function results() {
  let items = store.notesList();
  if (ui.filter === 'fav') items = items.filter((x) => x.note.favorite);
  else if (ui.filter !== 'todas') items = items.filter((x) => x.course.id === ui.filter);

  const q = ui.query.trim();
  if (!q) return items.map((x) => ({ ...x, snippet: null }));

  const nq = fold(q);
  return items
    .map((x) => {
      const fieldsText = [htmlToText(x.note.content), x.note.reflection, x.note.practice];
      const haystack = fold([x.lesson.title, x.course.title, ...fieldsText].join(' '));
      if (!haystack.includes(nq)) return null;
      const snippet = fieldsText.map((t) => highlightSnippet(t || '', q)).find(Boolean);
      return { ...x, snippet: snippet || esc(noteSnippet(x.note)) };
    })
    .filter(Boolean);
}

function listHtml() {
  const items = results();
  if (!items.length) {
    if (ui.query.trim()) {
      return emptyState({ iconName: 'search', title: 'Nada encontrado', text: `Nenhuma anotação com "${ui.query.trim()}".` });
    }
    if (ui.filter === 'fav') {
      return emptyState({ iconName: 'star', title: 'Nenhuma favorita ainda', text: 'Toque na estrela dentro de uma aula para guardar suas anotações preferidas aqui.' });
    }
    return emptyState({
      iconName: 'feather',
      title: 'Seu caderno está esperando',
      text: 'Escolha uma aula e comece a registrar seus aprendizados.',
      action: `<button class="btn primary" data-action="write">${icon('pen')} Escrever anotação</button>`,
    });
  }
  return `
    <p class="results-count">${items.length} ${items.length === 1 ? 'anotação' : 'anotações'}</p>
    <div class="note-stack">${items.map((x) => noteCard(x, x.snippet)).join('')}</div>`;
}

function chipsHtml() {
  const courses = store.sortedCourses();
  const chips = [
    { id: 'todas', label: 'Todas' },
    { id: 'fav', label: 'Favoritas', iconName: 'star' },
    ...courses.map((c) => ({ id: c.id, label: c.title })),
  ];
  return chips
    .map(
      (c) =>
        `<button class="chip ${ui.filter === c.id ? 'on' : ''}" data-filter="${c.id}">${c.iconName ? icon(c.iconName) : ''}${esc(c.label)}</button>`
    )
    .join('');
}

function openLessonPicker(navigate) {
  const courses = store.sortedCourses();
  const currentCourseId = store.continueLesson()?.courseId;
  const body = courses.length
    ? courses
        .map(
          (c) => `
        <details class="picker-group" ${courses.length === 1 || c.id === currentCourseId ? 'open' : ''}>
          <summary><span>${esc(c.title)}</span>${icon('down')}</summary>
          <ul>
            ${store
              .lessonsOf(c.id)
              .map(
                (l, i) => `
              <li><button data-lesson="${l.id}">
                <span class="lesson-num">${String(i + 1).padStart(2, '0')}</span>
                <span>${esc(l.title)}</span>
                ${store.lessonHasNote(l.id) ? icon('pen', 'muted-ico') : ''}
              </button></li>`
              )
              .join('')}
          </ul>
        </details>`
        )
        .join('')
    : '<p class="sheet-message">Cadastre um curso e suas aulas para começar a escrever.</p>';

  openSheet({
    title: 'Escrever sobre qual aula?',
    body: `<div class="picker">${body}</div>`,
    onMount(sheet, close) {
      sheet.addEventListener('click', (e) => {
        const b = e.target.closest('[data-lesson]');
        if (!b) return;
        close();
        navigate(`#/aula/${b.dataset.lesson}`);
      });
    },
  });
}

export default {
  tab: 'caderno',
  render({ query }) {
    const f = query.get('f');
    if (f) ui.filter = f;
    if (ui.filter !== 'todas' && ui.filter !== 'fav' && !store.getCourse(ui.filter)) ui.filter = 'todas';
    return `
      <div class="page notebook">
        <header class="page-head reveal">
          <div>
            <p class="eyebrow">Caderno de estudos</p>
            <h1 class="display">Minhas anotações</h1>
          </div>
          <button class="icon-btn filled" data-action="write" aria-label="Escrever anotação">${icon('pen')}</button>
        </header>

        <div class="search reveal d1">
          ${icon('search')}
          <input type="search" placeholder="Pesquisar nas anotações" value="${esc(ui.query)}" enterkeyhint="search" aria-label="Pesquisar nas anotações" />
          <button class="icon-btn sm ghost" data-action="clear" aria-label="Limpar pesquisa" ${ui.query ? '' : 'hidden'}>${icon('close')}</button>
        </div>

        <div class="chips scroll reveal d1" data-chips>${chipsHtml()}</div>
        <div class="reveal d2" data-list>${listHtml()}</div>
      </div>`;
  },
  mount(root, { query, navigate }) {
    if (query.get('f')) history.replaceState(null, '', '#/caderno');
    const input = root.querySelector('input[type="search"]');
    const clearBtn = root.querySelector('[data-action="clear"]');
    const list = root.querySelector('[data-list]');
    const refresh = () => {
      list.innerHTML = listHtml();
      root.querySelector('[data-chips]').innerHTML = chipsHtml();
      clearBtn.hidden = !ui.query;
    };
    const onSearch = debounce(refresh, 150);

    input.addEventListener('input', () => {
      ui.query = input.value;
      clearBtn.hidden = !ui.query;
      onSearch();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') input.blur();
    });

    root.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-filter]');
      if (chip) {
        ui.filter = chip.dataset.filter;
        refresh();
        return;
      }
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      if (btn.dataset.action === 'clear') {
        ui.query = '';
        input.value = '';
        refresh();
        input.focus();
      }
      if (btn.dataset.action === 'write') openLessonPicker(navigate);
    });
  },
};

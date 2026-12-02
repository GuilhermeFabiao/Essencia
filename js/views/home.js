import * as store from '../data/store.js';
import { icon } from '../icons.js';
import { coverHtml, coverBackground, ringHtml, barHtml, emptyState } from '../ui.js';
import { esc, greeting, formatLongDate, htmlToText, relativeDate, plural } from '../utils.js';
import { avatarHtml } from './profile.js';

const MESSAGES = [
  'Que bom te ver por aqui. Este é o seu espaço para florescer, no seu tempo.',
  'Cada aula é um passo de volta para você mesma.',
  'Respire fundo. Hoje é um ótimo dia para se conhecer um pouco mais.',
  'Seu crescimento é bonito, mesmo quando é silencioso.',
  'Aprender sobre si é um ato de amor. Siga com leveza.',
  'Pequenos passos também transformam. Continue florescendo.',
  'Aqui cabe tudo o que você sente e tudo o que você aprende.',
];

function dailyMessage() {
  const d = new Date();
  const day = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  return MESSAGES[day % MESSAGES.length];
}

export function noteSnippet(note, max = 120) {
  const text = htmlToText(note.content) || note.reflection || note.practice || '';
  return text.length > max ? `${text.slice(0, max).trim()}…` : text;
}

function continueCard() {
  const lesson = store.continueLesson();
  if (!lesson) return '';
  const course = store.getCourse(lesson.courseId);
  const list = store.lessonsOf(course.id);
  const index = list.findIndex((l) => l.id === lesson.id) + 1;
  const p = store.courseProgress(course.id);
  return `
    <a class="continue-card" href="#/aula/${lesson.id}" style="${coverBackground(course.cover)}">
      <div class="continue-veil"></div>
      <div class="continue-body">
        <span class="eyebrow light">Continuar de onde parou</span>
        <span class="continue-course">${esc(course.title)} · Aula ${index} de ${list.length}</span>
        <strong class="continue-title">${esc(lesson.title)}</strong>
        <div class="continue-foot">
          <span class="play-btn">${icon('play')}</span>
          <span>${lesson.completed ? 'Revisitar aula' : 'Continuar aula'}</span>
          <span class="continue-pct">${p.pct}%</span>
        </div>
      </div>
    </a>`;
}

function progressCard() {
  const s = store.overallStats();
  return `
    <section class="card progress-card">
      ${ringHtml(s.pct, { size: 92, stroke: 5 })}
      <div class="progress-info">
        <span class="eyebrow">Sua jornada</span>
        <p class="progress-line"><strong>${s.done}</strong> de ${s.total} aulas concluídas</p>
        <div class="mini-stats">
          <a href="#/cursos"><strong>${s.courses}</strong><span>${s.courses === 1 ? 'curso' : 'cursos'}</span></a>
          <a href="#/caderno"><strong>${s.notes}</strong><span>${s.notes === 1 ? 'anotação' : 'anotações'}</span></a>
          <a href="#/caderno?f=fav"><strong>${s.favorites}</strong><span>${s.favorites === 1 ? 'favorita' : 'favoritas'}</span></a>
        </div>
      </div>
    </section>`;
}

function coursesRow() {
  const courses = store.sortedCourses();
  if (!courses.length) {
    return emptyState({
      iconName: 'book',
      title: 'Nenhum curso ainda',
      text: 'Cadastre seu primeiro curso para começar a registrar sua jornada.',
      action: '<a class="btn primary" href="#/cursos?novo=1">Adicionar curso</a>',
    });
  }
  const inProgress = courses.filter((c) => store.courseProgress(c.id).pct < 100);
  const list = inProgress.length ? inProgress : courses;
  return `
    <div class="h-scroll">
      ${list
        .map((c) => {
          const p = store.courseProgress(c.id);
          return `
          <a class="course-tile" href="#/curso/${c.id}">
            ${coverHtml(c, { size: 'sm' })}
            <div class="course-tile-info">
              <div class="row-between"><span>${plural(p.done, 'aula', 'aulas')} de ${p.total}</span><strong>${p.pct}%</strong></div>
              ${barHtml(p.pct)}
            </div>
          </a>`;
        })
        .join('')}
    </div>`;
}

function recentNotes() {
  const items = store.notesList().filter((x) => store.noteHasContent(x.note)).slice(0, 3);
  if (!items.length) {
    return `<div class="card soft-empty">${icon('feather')}<p>Suas anotações aparecerão aqui. Abra uma aula e escreva o que tocou seu coração.</p></div>`;
  }
  return `<div class="note-stack">${items.map(noteCard).join('')}</div>`;
}

export function noteCard({ note, lesson, course }, snippetHtml) {
  return `
    <a class="note-card" href="#/aula/${lesson.id}">
      <div class="note-card-top">
        <span class="note-course">${esc(course.title)}</span>
        ${note.favorite ? `<span class="fav-dot" aria-label="Favorita">${icon('star-fill')}</span>` : ''}
      </div>
      <strong class="note-title">${esc(lesson.title)}</strong>
      <p class="note-snippet">${snippetHtml ?? esc(noteSnippet(note))}</p>
      <span class="note-date">${relativeDate(note.updatedAt)}</span>
    </a>`;
}

export default {
  tab: 'inicio',
  render() {
    const { profile } = store.getState();
    const name = profile.name?.trim() || 'Victoria';
    return `
      <div class="page home">
        <header class="home-head">
          <div class="brand-mini"><svg viewBox="0 0 64 64"><use href="#logo"/></svg><span>Essência</span></div>
          <a href="#/perfil" class="avatar-link" aria-label="Abrir perfil">${avatarHtml(profile, 'sm')}</a>
        </header>

        <section class="hello reveal">
          <p class="eyebrow">${esc(formatLongDate())}</p>
          <h1 class="display">${greeting()},<br /><em>${esc(name)}</em></h1>
          <p class="welcome">${esc(dailyMessage())}</p>
          ${profile.intention?.trim() ? `<blockquote class="intention">${icon('sparkle')}<span>${esc(profile.intention)}</span></blockquote>` : ''}
        </section>

        <div class="reveal d1">${continueCard()}</div>
        <div class="reveal d2">${progressCard()}</div>

        <section class="block reveal d3">
          <div class="section-head"><h2>Cursos em andamento</h2><a href="#/cursos" class="link">Ver todos</a></div>
          ${coursesRow()}
        </section>

        <section class="block reveal d4">
          <div class="section-head"><h2>Anotações recentes</h2><a href="#/caderno" class="link">Caderno</a></div>
          ${recentNotes()}
        </section>

        <footer class="signature">
          <span class="ornament-line"></span>
          <p>feito com carinho, para você ${icon('heart-fill')}</p>
        </footer>
      </div>`;
  },
};

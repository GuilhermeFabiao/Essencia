import { createSeed, SCHEMA_VERSION } from './seed.js';
import { uid, htmlToText, sanitizeHtml } from '../utils.js';

let adapter = null;
let state = null;
const listeners = new Set();
let errorHandler = () => {};

const nowIso = () => new Date().toISOString();

export async function initStore(storageAdapter, { onError } = {}) {
  adapter = storageAdapter;
  if (onError) errorHandler = onError;
  const loaded = await adapter.load();
  state = loaded ? normalizeState(loaded) : createSeed();
  if (!loaded) await persist();
  return state;
}

export const getState = () => state;

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

async function persist() {
  try {
    await adapter.save(state);
  } catch (err) {
    errorHandler(err);
  }
}

function commit(reason) {
  persist();
  listeners.forEach((fn) => fn(state, reason));
}

/* ---------- Normalização / validação ---------- */

function normalizeState(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('Arquivo inválido.');
  if (!Array.isArray(raw.courses) || !Array.isArray(raw.lessons)) {
    throw new Error('O arquivo não parece ser um backup do Essência.');
  }
  const seed = createSeed();
  const courses = raw.courses
    .filter((c) => c && c.id && c.title)
    .map((c, i) => ({
      id: String(c.id),
      title: String(c.title),
      author: String(c.author || '').replace(/^Nicole Freire$/i, 'Nicole Freya'),
      description: String(c.description || ''),
      cover: c.cover && c.cover.type ? { type: c.cover.type, value: String(c.cover.value || '') } : { type: 'preset', value: 'vinho' },
      order: Number.isFinite(c.order) ? c.order : i,
      createdAt: c.createdAt || nowIso(),
      updatedAt: c.updatedAt || nowIso(),
    }));
  const courseIds = new Set(courses.map((c) => c.id));
  const lessons = raw.lessons
    .filter((l) => l && l.id && l.title && courseIds.has(l.courseId))
    .map((l, i) => ({
      id: String(l.id),
      courseId: String(l.courseId),
      title: String(l.title),
      order: Number.isFinite(l.order) ? l.order : i,
      completed: !!l.completed,
      completedAt: l.completedAt || null,
      createdAt: l.createdAt || nowIso(),
      updatedAt: l.updatedAt || nowIso(),
    }));
  const lessonIds = new Set(lessons.map((l) => l.id));
  const notes = (Array.isArray(raw.notes) ? raw.notes : [])
    .filter((n) => n && n.lessonId && lessonIds.has(n.lessonId))
    .map((n) => ({
      id: String(n.id || uid('n')),
      lessonId: String(n.lessonId),
      content: sanitizeHtml(n.content || ''),
      reflection: String(n.reflection || ''),
      practice: String(n.practice || ''),
      favorite: !!n.favorite,
      createdAt: n.createdAt || nowIso(),
      updatedAt: n.updatedAt || nowIso(),
    }));
  return {
    version: SCHEMA_VERSION,
    profile: { ...seed.profile, ...(raw.profile || {}) },
    settings: { ...seed.settings, ...(raw.settings || {}) },
    courses,
    lessons,
    notes,
    meta: { ...seed.meta, lastLessonId: null, ...(raw.meta || {}) },
  };
}

/* ---------- Seletores ---------- */

export const sortedCourses = () => [...state.courses].sort((a, b) => a.order - b.order);
export const getCourse = (id) => state.courses.find((c) => c.id === id);
export const getLesson = (id) => state.lessons.find((l) => l.id === id);
export const lessonsOf = (courseId) =>
  state.lessons.filter((l) => l.courseId === courseId).sort((a, b) => a.order - b.order);
export const noteFor = (lessonId) => state.notes.find((n) => n.lessonId === lessonId);

export function noteHasContent(note) {
  if (!note) return false;
  return !!(htmlToText(note.content) || note.reflection.trim() || note.practice.trim());
}

export const lessonHasNote = (lessonId) => noteHasContent(noteFor(lessonId));

export function courseProgress(courseId) {
  const list = lessonsOf(courseId);
  const done = list.filter((l) => l.completed).length;
  return { total: list.length, done, pct: list.length ? Math.round((done / list.length) * 100) : 0 };
}

export function overallStats() {
  const total = state.lessons.length;
  const done = state.lessons.filter((l) => l.completed).length;
  const written = state.notes.filter(noteHasContent);
  return {
    total,
    done,
    pct: total ? Math.round((done / total) * 100) : 0,
    notes: written.length,
    favorites: state.notes.filter((n) => n.favorite).length,
    courses: state.courses.length,
  };
}

export function notesList() {
  return state.notes
    .filter((n) => noteHasContent(n) || n.favorite)
    .map((n) => {
      const lesson = getLesson(n.lessonId);
      return { note: n, lesson, course: lesson ? getCourse(lesson.courseId) : null };
    })
    .filter((x) => x.lesson && x.course)
    .sort((a, b) => b.note.updatedAt.localeCompare(a.note.updatedAt));
}

export function nextPendingLesson(courseId) {
  const list = lessonsOf(courseId);
  return list.find((l) => !l.completed) || list[list.length - 1] || null;
}

// Aula sugerida para "continuar de onde parou".
export function continueLesson() {
  const last = state.meta.lastLessonId && getLesson(state.meta.lastLessonId);
  if (last) return last;
  for (const c of sortedCourses()) {
    const p = courseProgress(c.id);
    if (p.total && p.done < p.total) return nextPendingLesson(c.id);
  }
  return null;
}

/* ---------- Ações: cursos ---------- */

export function saveCourse(data) {
  if (data.id && getCourse(data.id)) {
    const c = getCourse(data.id);
    Object.assign(c, {
      title: data.title.trim(),
      author: (data.author || '').trim(),
      description: (data.description || '').trim(),
      cover: data.cover || c.cover,
      updatedAt: nowIso(),
    });
    commit('course');
    return c;
  }
  const course = {
    id: uid('c'),
    title: data.title.trim(),
    author: (data.author || '').trim(),
    description: (data.description || '').trim(),
    cover: data.cover || { type: 'preset', value: 'vinho' },
    order: state.courses.reduce((m, c) => Math.max(m, c.order), -1) + 1,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  state.courses.push(course);
  commit('course');
  return course;
}

export function deleteCourse(id) {
  const lessonIds = new Set(lessonsOf(id).map((l) => l.id));
  state.courses = state.courses.filter((c) => c.id !== id);
  state.lessons = state.lessons.filter((l) => l.courseId !== id);
  state.notes = state.notes.filter((n) => !lessonIds.has(n.lessonId));
  if (lessonIds.has(state.meta.lastLessonId)) state.meta.lastLessonId = null;
  commit('course');
}

/* ---------- Ações: aulas ---------- */

export function saveLesson(data) {
  if (data.id && getLesson(data.id)) {
    const l = getLesson(data.id);
    l.title = data.title.trim();
    if (typeof data.completed === 'boolean') setCompleted(l, data.completed);
    l.updatedAt = nowIso();
    commit('lesson');
    return l;
  }
  const list = lessonsOf(data.courseId);
  const lesson = {
    id: uid('l'),
    courseId: data.courseId,
    title: data.title.trim(),
    order: list.length ? list[list.length - 1].order + 1 : 0,
    completed: !!data.completed,
    completedAt: data.completed ? nowIso() : null,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  state.lessons.push(lesson);
  commit('lesson');
  return lesson;
}

function setCompleted(lesson, value) {
  lesson.completed = value;
  lesson.completedAt = value ? nowIso() : null;
}

export function toggleLesson(id, value) {
  const l = getLesson(id);
  if (!l) return;
  setCompleted(l, typeof value === 'boolean' ? value : !l.completed);
  l.updatedAt = nowIso();
  commit('lesson');
  return l.completed;
}

export function deleteLesson(id) {
  state.lessons = state.lessons.filter((l) => l.id !== id);
  state.notes = state.notes.filter((n) => n.lessonId !== id);
  if (state.meta.lastLessonId === id) state.meta.lastLessonId = null;
  commit('lesson');
}

export function moveLesson(id, direction) {
  const l = getLesson(id);
  if (!l) return;
  const list = lessonsOf(l.courseId);
  const i = list.findIndex((x) => x.id === id);
  const j = i + direction;
  if (j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  list.forEach((x, k) => (x.order = k));
  commit('lesson');
}

export function setLastLesson(id) {
  state.meta.lastLessonId = id;
  state.meta.lastOpenedAt = nowIso();
  persist();
}

/* ---------- Ações: anotações ---------- */

export function upsertNote(lessonId, patch) {
  let note = noteFor(lessonId);
  if (!note) {
    note = {
      id: uid('n'),
      lessonId,
      content: '',
      reflection: '',
      practice: '',
      favorite: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    state.notes.push(note);
  }
  Object.assign(note, patch, { updatedAt: nowIso() });
  commit('note');
  return note;
}

export function toggleFavorite(lessonId) {
  const note = noteFor(lessonId);
  const value = !(note && note.favorite);
  if (note) {
    note.favorite = value;
    commit('note');
  } else {
    upsertNote(lessonId, { favorite: value });
  }
  return value;
}

/* ---------- Perfil, preferências e backup ---------- */

export function updateProfile(patch) {
  Object.assign(state.profile, patch);
  commit('profile');
}

export function updateSettings(patch) {
  Object.assign(state.settings, patch);
  commit('settings');
}

export function exportData() {
  state.meta.lastBackupAt = nowIso();
  persist();
  return JSON.stringify({ app: 'essencia', exportedAt: nowIso(), ...state }, null, 2);
}

export function importData(text) {
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('Não foi possível ler o arquivo JSON.');
  }
  state = normalizeState(raw);
  commit('import');
  return state;
}

export async function resetData() {
  state = createSeed();
  commit('import');
}

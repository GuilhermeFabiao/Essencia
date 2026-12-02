import { LocalAdapter, StorageQuotaError } from './data/storage.js';
import * as store from './data/store.js';
import { hydrateIcons } from './icons.js';
import { toast } from './ui.js';
import { hasSeenWelcome, showWelcome } from './welcome.js';
import home from './views/home.js';
import courses from './views/courses.js';
import course from './views/course.js';
import lesson from './views/lesson.js';
import notebook from './views/notebook.js';
import profile from './views/profile.js';

const ROUTES = [
  { pattern: /^\/?(inicio)?$/, view: home },
  { pattern: /^\/cursos$/, view: courses },
  { pattern: /^\/curso\/([\w-]+)$/, view: course, keys: ['id'] },
  { pattern: /^\/aula\/([\w-]+)$/, view: lesson, keys: ['id'] },
  { pattern: /^\/caderno$/, view: notebook },
  { pattern: /^\/perfil$/, view: profile },
];

const host = document.getElementById('view');
const scrollMemory = new Map();
let current = { hash: null, cleanup: null };

/* ---------- Preferências visuais ---------- */

const darkQuery = matchMedia('(prefers-color-scheme: dark)');

function applySettings() {
  const { settings } = store.getState();
  const root = document.documentElement;
  const theme = settings.theme === 'auto' ? (darkQuery.matches ? 'noite' : 'creme') : settings.theme;
  root.dataset.theme = theme;
  root.dataset.accent = settings.accent;
  root.dataset.size = settings.textSize;
  root.classList.toggle('no-motion', !settings.motion);
  document.querySelector('meta[name="theme-color"]').content = theme === 'creme' ? '#f6efe6' : '#0e0b0c';
}
darkQuery.addEventListener?.('change', () => store.getState().settings.theme === 'auto' && applySettings());

/* ---------- Roteamento ---------- */

function parseHash() {
  const raw = decodeURIComponent(location.hash.replace(/^#/, '')) || '/inicio';
  const [path, qs = ''] = raw.split('?');
  for (const r of ROUTES) {
    const m = path.match(r.pattern);
    if (m) {
      const params = {};
      (r.keys || []).forEach((k, i) => (params[k] = m[i + 1]));
      return { route: r, params, query: new URLSearchParams(qs), path };
    }
  }
  return { route: ROUTES[0], params: {}, query: new URLSearchParams(), path: '/inicio' };
}

export function navigate(hash, { replace = false, force = false } = {}) {
  if (location.hash === hash) {
    if (force) render();
    return;
  }
  if (replace) {
    history.replaceState(null, '', hash);
    render();
  } else {
    location.hash = hash;
  }
}

function render({ keepScroll = false } = {}) {
  const { route, params, query, path } = parseHash();
  const prevHash = current.hash;
  if (prevHash) scrollMemory.set(prevHash, window.scrollY);
  if (current.cleanup) {
    try {
      current.cleanup();
    } catch (e) {
      console.error(e);
    }
  }

  const view = route.view;
  const el = document.createElement('div');
  el.className = 'view';
  el.innerHTML = view.render({ ...params, query });
  host.replaceChildren(el);

  const ctx = { params, query, navigate, rerender: () => render({ keepScroll: true }) };
  current = { hash: path, cleanup: (view.mount && view.mount(el, ctx)) || null };

  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === view.tab));
  document.body.dataset.route = path.split('/')[1] || 'inicio';

  const y = keepScroll ? scrollMemory.get(path) ?? window.scrollY : scrollMemory.get(path) ?? 0;
  window.scrollTo(0, keepScroll ? window.scrollY : y);
}

/* ---------- Teclado do iPhone ---------- */

function setupKeyboard() {
  const root = document.documentElement;
  const coarse = matchMedia('(pointer: coarse)');
  const vv = window.visualViewport;
  const update = () => {
    if (!vv) return;
    const offset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    root.style.setProperty('--kb', `${offset}px`);
  };
  vv?.addEventListener('resize', update);
  vv?.addEventListener('scroll', update);

  const isField = (el) => el && (el.matches?.('input:not([type=checkbox]):not([type=file]), textarea') || el.isContentEditable);
  document.addEventListener('focusin', (e) => {
    if (coarse.matches && isField(e.target)) root.classList.add('kb-open');
    update();
  });
  document.addEventListener('focusout', () => {
    setTimeout(() => {
      if (!isField(document.activeElement)) root.classList.remove('kb-open');
      update();
    }, 80);
  });
}

/* ---------- Inicialização ---------- */

async function boot() {
  await store.initStore(LocalAdapter, {
    onError(err) {
      if (err instanceof StorageQuotaError) toast('Armazenamento cheio. Exporte um backup e use imagens menores.', { iconName: 'close' });
      else console.error(err);
    },
  });
  applySettings();
  hydrateIcons(document.getElementById('tabbar'));

  store.subscribe((_, reason) => {
    if (reason === 'settings') applySettings();
    if (reason === 'import') {
      applySettings();
      scrollMemory.clear();
      render();
    }
  });

  window.addEventListener('hashchange', () => render());
  setupKeyboard();
  render();

  const splash = document.getElementById('splash');
  if (!hasSeenWelcome()) {
    showWelcome();
    setTimeout(() => splash.remove(), 300);
  } else {
    const delay = store.getState().settings.motion ? 1100 : 150;
    setTimeout(() => {
      splash.classList.add('hide');
      setTimeout(() => splash.remove(), 800);
    }, delay);
  }

  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker
      .register('sw.js', { updateViaCache: 'none' })
      .then((reg) => document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && reg.update()))
      .catch(() => {});
  }
}

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

boot().catch((err) => {
  console.error(err);
  host.innerHTML = `<div class="page"><div class="empty"><h3>Algo não saiu como esperado</h3><p>${String(err.message || err)}</p></div></div>`;
  document.getElementById('splash')?.remove();
});

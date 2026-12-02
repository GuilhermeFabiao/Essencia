import { esc } from './utils.js';
import { icon } from './icons.js';

/* ---------- Capas ---------- */

export const COVERS = {
  vinho: { label: 'Vinho', bg: 'radial-gradient(120% 90% at 85% 10%, #b8574f55 0%, transparent 55%), linear-gradient(150deg, #2a0b14 0%, #6e1a2f 55%, #a5473e 100%)' },
  cobre: { label: 'Cobre', bg: 'radial-gradient(120% 90% at 15% 0%, #f3cf9f66 0%, transparent 50%), linear-gradient(160deg, #3b1f15 0%, #8a4f2e 50%, #d39a6a 100%)' },
  noite: { label: 'Noite', bg: 'radial-gradient(100% 80% at 80% 0%, #7a1f3540 0%, transparent 60%), linear-gradient(160deg, #0f0c0d 0%, #241b1e 60%, #3a2a2f 100%)' },
  rose: { label: 'Rosé', bg: 'radial-gradient(120% 90% at 80% 10%, #ffd9d455 0%, transparent 55%), linear-gradient(150deg, #4a1d2a 0%, #a35d68 60%, #e2b2a7 100%)' },
  creme: { label: 'Creme', bg: 'radial-gradient(120% 90% at 20% 0%, #ffffffaa 0%, transparent 55%), linear-gradient(160deg, #efe2cf 0%, #d8bc98 60%, #b98a5f 100%)' },
  grafite: { label: 'Grafite', bg: 'radial-gradient(100% 80% at 90% 10%, #c0845733 0%, transparent 60%), linear-gradient(160deg, #1b1b1d 0%, #34302f 60%, #57504c 100%)' },
};

export function coverBackground(cover) {
  if (cover && cover.type === 'image' && cover.value) {
    return `background-image: linear-gradient(180deg, transparent 35%, rgba(10,6,8,.78) 100%), url('${cover.value}'); background-size: cover; background-position: center;`;
  }
  const preset = COVERS[cover?.value] || COVERS.vinho;
  return `background: ${preset.bg};`;
}

const isLightCover = (cover) => cover?.type === 'preset' && cover.value === 'creme';

export function coverHtml(course, { size = 'md', showTitle = true } = {}) {
  const light = isLightCover(course.cover);
  return `
    <div class="cover cover-${size} ${light ? 'cover-light' : ''}" style="${coverBackground(course.cover)}">
      <div class="cover-ornament" aria-hidden="true">
        <svg viewBox="0 0 64 64"><use href="#logo"/></svg>
      </div>
      ${showTitle ? `
        <div class="cover-text">
          ${course.author ? `<span class="cover-author">${esc(course.author)}</span>` : ''}
          <span class="cover-title">${esc(course.title)}</span>
        </div>` : ''}
    </div>`;
}

/* ---------- Progresso ---------- */

export function ringHtml(pct, { size = 96, stroke = 5, label = true } = {}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c * (1 - pct / 100);
  return `
    <div class="ring" style="width:${size}px;height:${size}px">
      <svg viewBox="0 0 ${size} ${size}">
        <defs>
          <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="var(--accent-2)"/>
            <stop offset="1" stop-color="var(--copper)"/>
          </linearGradient>
        </defs>
        <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--line-strong)" stroke-width="${stroke}"/>
        <circle class="ring-bar" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#ringGrad)" stroke-width="${stroke}"
          stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}" style="--ring-c:${c}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
      </svg>
      ${label ? `<span class="ring-label"><strong>${pct}</strong><small>%</small></span>` : ''}
    </div>`;
}

export const barHtml = (pct) =>
  `<div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>`;

/* ---------- Toast ---------- */

export function toast(message, { iconName = 'check' } = {}) {
  const root = document.getElementById('toast-root');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${icon(iconName)}<span>${esc(message)}</span>`;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 400);
  }, 2400);
}

/* ---------- Bottom sheet ---------- */

let openCount = 0;

export function openSheet({ title = '', body = '', className = '', onMount, onClose } = {}) {
  const root = document.getElementById('overlay-root');
  const wrap = document.createElement('div');
  wrap.className = 'sheet-backdrop';
  wrap.innerHTML = `
    <section class="sheet ${className}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-grip"><span></span></div>
      <header class="sheet-head">
        <h2>${esc(title)}</h2>
        <button class="icon-btn ghost" data-close aria-label="Fechar">${icon('close')}</button>
      </header>
      <div class="sheet-body">${body}</div>
    </section>`;
  root.appendChild(wrap);
  const sheet = wrap.querySelector('.sheet');
  const previousFocus = document.activeElement;
  openCount++;
  document.documentElement.classList.add('sheet-open');

  let closed = false;
  const close = (result) => {
    if (closed) return;
    closed = true;
    wrap.classList.remove('show');
    wrap.classList.add('hide');
    document.removeEventListener('keydown', onKey);
    setTimeout(() => {
      wrap.remove();
      openCount--;
      if (!openCount) document.documentElement.classList.remove('sheet-open');
      if (previousFocus && previousFocus.focus) previousFocus.focus({ preventScroll: true });
    }, 320);
    onClose && onClose(result);
  };

  const onKey = (e) => {
    if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKey);
  wrap.addEventListener('click', (e) => {
    if (e.target === wrap || e.target.closest('[data-close]')) close();
  });

  // Arrastar para baixo para fechar
  const grip = wrap.querySelector('.sheet-grip');
  const head = wrap.querySelector('.sheet-head');
  let startY = null;
  let dy = 0;
  const onStart = (e) => {
    startY = e.touches[0].clientY;
    dy = 0;
    sheet.style.transition = 'none';
  };
  const onMove = (e) => {
    if (startY === null) return;
    dy = Math.max(0, e.touches[0].clientY - startY);
    sheet.style.transform = `translateY(${dy}px)`;
  };
  const onEnd = () => {
    if (startY === null) return;
    sheet.style.transition = '';
    sheet.style.transform = '';
    if (dy > 90) close();
    startY = null;
  };
  [grip, head].forEach((el) => {
    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: true });
    el.addEventListener('touchend', onEnd);
  });

  requestAnimationFrame(() => wrap.classList.add('show'));
  onMount && onMount(sheet, close);
  return { el: sheet, close };
}

export function confirmSheet({ title, message, confirmLabel = 'Confirmar', danger = false }) {
  return new Promise((resolve) => {
    let answered = false;
    openSheet({
      title,
      className: 'sheet-compact',
      body: `
        <p class="sheet-message">${esc(message)}</p>
        <div class="sheet-actions">
          <button class="btn ghost" data-close>Cancelar</button>
          <button class="btn ${danger ? 'danger' : 'primary'}" data-confirm>${esc(confirmLabel)}</button>
        </div>`,
      onMount(el, close) {
        el.querySelector('[data-confirm]').addEventListener('click', () => {
          answered = true;
          close(true);
        });
      },
      onClose() {
        resolve(answered);
      },
    });
  });
}

/* ---------- Diversos ---------- */

export function emptyState({ iconName = 'sparkle', title, text, action = '' }) {
  return `
    <div class="empty">
      <div class="empty-ico">${icon(iconName)}</div>
      <h3>${esc(title)}</h3>
      ${text ? `<p>${esc(text)}</p>` : ''}
      ${action}
    </div>`;
}

export function haptic() {
  if (navigator.vibrate) navigator.vibrate(8);
}

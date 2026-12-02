export const uid = (prefix = 'id') =>
  `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function debounce(fn, wait = 500) {
  let t;
  let pending = false;
  const wrapped = (...args) => {
    clearTimeout(t);
    pending = true;
    t = setTimeout(() => {
      pending = false;
      fn(...args);
    }, wait);
  };
  wrapped.flush = (...args) => {
    clearTimeout(t);
    if (!pending) return;
    pending = false;
    fn(...args);
  };
  wrapped.cancel = () => {
    clearTimeout(t);
    pending = false;
  };
  return wrapped;
}

const ALLOWED = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'H3', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'P', 'BR', 'DIV', 'MARK']);
const RENAME = { H1: 'H3', H2: 'H3', H4: 'H3', H5: 'H3', H6: 'H3', SPAN: null };

export function sanitizeHtml(html) {
  if (!html) return '';
  const tpl = document.createElement('template');
  tpl.innerHTML = String(html);
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) return;
      if (child.nodeType !== Node.ELEMENT_NODE) {
        child.remove();
        return;
      }
      walk(child);
      let tag = child.tagName;
      if (tag in RENAME) {
        const target = RENAME[tag];
        if (!target) {
          child.replaceWith(...child.childNodes);
          return;
        }
        const el = document.createElement(target);
        el.append(...child.childNodes);
        child.replaceWith(el);
        return;
      }
      if (!ALLOWED.has(tag)) {
        if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED'].includes(tag)) child.remove();
        else child.replaceWith(...child.childNodes);
        return;
      }
      [...child.attributes].forEach((a) => child.removeAttribute(a.name));
    });
  };
  walk(tpl.content);
  return tpl.innerHTML;
}

export function htmlToText(html) {
  if (!html) return '';
  const tpl = document.createElement('template');
  tpl.innerHTML = String(html).replace(/<(br|\/p|\/div|\/li|\/h3|\/blockquote)[^>]*>/gi, ' $&');
  return (tpl.content.textContent || '').replace(/\s+/g, ' ').trim();
}

export const normalize = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const dateFmt = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' });
const longDateFmt = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const timeFmt = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });

export const formatLongDate = (d = new Date()) => longDateFmt.format(d);
export const formatTime = (d) => timeFmt.format(new Date(d));

export function relativeDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const diff = (now - d) / 1000;
  if (diff < 60) return 'agora há pouco';
  if (diff < 3600) return `há ${Math.floor(diff / 60)} min`;
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (d >= startOfDay) return `hoje, ${timeFmt.format(d)}`;
  const yesterday = new Date(startOfDay);
  yesterday.setDate(yesterday.getDate() - 1);
  if (d >= yesterday) return `ontem, ${timeFmt.format(d)}`;
  return dateFmt.format(d).replace('.', '');
}

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

export function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsText(file);
  });
}

// Reduz imagens para caber com folga no armazenamento local.
export async function compressImage(file, maxSize = 900, quality = 0.82) {
  const src = await readFileAsDataURL(file);
  const img = await new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = src;
  });
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

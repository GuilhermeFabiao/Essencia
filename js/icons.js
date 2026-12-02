const P = {
  home: '<path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.5h-6v5.5H5.5A1.5 1.5 0 0 1 4 19z"/>',
  book: '<path d="M4.5 5.5c2.6-1 5.1-.8 7.5 1 2.4-1.8 4.9-2 7.5-1v13c-2.6-1-5.1-.8-7.5 1-2.4-1.8-4.9-2-7.5-1z"/><path d="M12 6.5v13"/>',
  feather: '<path d="M19.5 4.5c-6 0-11 4.5-11.5 11L6 20"/><path d="M19.5 4.5C19.5 11 15 16 8.5 16"/><path d="M11 12.5h4.5"/>',
  user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.8 20c1-3.6 3.8-5.6 7.2-5.6s6.2 2 7.2 5.6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  chevron: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  down: '<path d="m5.5 9.5 6.5 6.5 6.5-6.5"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  star: '<path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
  edit: '<path d="M4.5 19.5h4l10-10a2.8 2.8 0 0 0-4-4l-10 10z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M5 7h14M10 4h4M7 7l.8 12a1.5 1.5 0 0 0 1.5 1.4h5.4a1.5 1.5 0 0 0 1.5-1.4L17 7"/><path d="M10 11v6M14 11v6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.4-4.4"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  image: '<rect x="4" y="5" width="16" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4.5 17 4.5-4.5 3.5 3.5 2.5-2.5 4.5 4.5"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 16V5M7 9.5l5-5 5 5M5 20h14"/>',
  sparkle: '<path d="M12 3.5c.6 4.4 2.6 6.9 7.5 8.5-4.9 1.6-6.9 4.1-7.5 8.5-.6-4.4-2.6-6.9-7.5-8.5 4.9-1.6 6.9-4.1 7.5-8.5Z"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  up: '<path d="m6 14.5 6-6 6 6"/>',
  more: '<circle cx="5.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18.5" cy="12" r="1.2"/>',
  pen: '<path d="M14 5.5 18.5 10M4.5 19.5l1-4.5L15.5 5a2 2 0 0 1 3 3l-10 10z"/>',
  bold: '<path d="M7.5 5h5.2a3.3 3.3 0 0 1 0 6.6H7.5zM7.5 11.6h6a3.4 3.4 0 0 1 0 6.9h-6z"/>',
  italic: '<path d="M10.5 5h7M6.5 19h7M14 5l-4 14"/>',
  underline: '<path d="M7 4.5v6a5 5 0 0 0 10 0v-6M6 20h12"/>',
  heading: '<path d="M6 5v14M16 5v14M6 12h10"/><path d="M19.5 19v-5l-1.5 1"/>',
  list: '<path d="M9.5 7h10M9.5 12h10M9.5 17h10"/><circle cx="5" cy="7" r=".9"/><circle cx="5" cy="12" r=".9"/><circle cx="5" cy="17" r=".9"/>',
  olist: '<path d="M10 7h9.5M10 12h9.5M10 17h9.5"/><path d="M4.5 5.5 6 5v4M4.5 13c.3-1 2-1.2 2 0 0 .8-2 1.6-2 2.5h2"/>',
  quote: '<path d="M6 17c-1-1-1.5-2.3-1.5-4 0-3 2-5.4 5-6.5l.5 1c-1.8 1-2.8 2.4-2.8 4h2.3V17zM14.5 17c-1-1-1.5-2.3-1.5-4 0-3 2-5.4 5-6.5l.5 1c-1.8 1-2.8 2.4-2.8 4H18V17z"/>',
  highlight: '<path d="m9 15 7.5-9.5 3 3L12 18H9z"/><path d="M4 20.5h9"/>',
  eraser: '<path d="M8.5 19.5 4 15l9.5-9.5 6.5 6.5-8 7.5z"/><path d="M8.5 19.5H20M9 10.5l5.5 5.5"/>',
  heart: '<path d="M12 19.5s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.6-7.5 10-7.5 10Z"/>',
  sort: '<path d="M8 4.5v15M4.5 8 8 4.5 11.5 8M16 19.5v-15M12.5 16l3.5 3.5 3.5-3.5"/>',
  leaf: '<path d="M5 19c0-8 5-13.5 14-14 0 9-5.5 14-14 14Z"/><path d="M5 19 13 11"/>',
  compass: '<circle cx="12" cy="12" r="8"/><path d="m15 9-1.8 4.2L9 15l1.8-4.2z"/>',
  moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z"/>',
  refresh: '<path d="M19 8a7.5 7.5 0 1 0 .9 6"/><path d="M19.5 4v4.5H15"/>',
  camera: '<path d="M4.5 8.5A1.5 1.5 0 0 1 6 7h2l1.5-2h5L16 7h2a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 18 19H6a1.5 1.5 0 0 1-1.5-1.5z"/><circle cx="12" cy="13" r="3.2"/>',
};

export function icon(name, cls = '') {
  const filled = name === 'star-fill' || name === 'heart-fill' || name === 'play';
  const key = name.replace('-fill', '');
  return `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${P[key] || ''}</svg>`;
}

export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    el.innerHTML = icon(el.dataset.icon);
  });
}

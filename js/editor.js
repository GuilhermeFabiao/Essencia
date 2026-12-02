import { icon } from './icons.js';
import { sanitizeHtml, htmlToText } from './utils.js';

const TOOLS = [
  { cmd: 'bold', icon: 'bold', label: 'Negrito', state: 'bold' },
  { cmd: 'italic', icon: 'italic', label: 'Itálico', state: 'italic' },
  { cmd: 'underline', icon: 'underline', label: 'Sublinhado', state: 'underline' },
  { cmd: 'mark', icon: 'highlight', label: 'Destacar' },
  { sep: true },
  { cmd: 'h3', icon: 'heading', label: 'Título' },
  { cmd: 'ul', icon: 'list', label: 'Lista', state: 'insertUnorderedList' },
  { cmd: 'ol', icon: 'olist', label: 'Lista numerada', state: 'insertOrderedList' },
  { cmd: 'quote', icon: 'quote', label: 'Citação' },
  { cmd: 'clear', icon: 'eraser', label: 'Limpar formatação' },
];

export function createEditor(host, { value = '', placeholder = '', onChange } = {}) {
  host.classList.add('editor');
  host.innerHTML = `
    <div class="editor-toolbar" role="toolbar" aria-label="Formatação">
      <div class="editor-tools">
        ${TOOLS.map((t) =>
          t.sep
            ? '<span class="tool-sep" aria-hidden="true"></span>'
            : `<button type="button" class="tool" data-cmd="${t.cmd}" aria-label="${t.label}" title="${t.label}">${icon(t.icon)}</button>`
        ).join('')}
      </div>
      <button type="button" class="tool tool-done" data-cmd="done" aria-label="Concluir edição">OK</button>
    </div>
    <div class="editor-area" contenteditable="true" role="textbox" aria-multiline="true"
      aria-label="Anotações" spellcheck="true" autocapitalize="sentences" data-placeholder="${placeholder}"></div>`;

  const area = host.querySelector('.editor-area');
  const toolbar = host.querySelector('.editor-toolbar');
  area.innerHTML = sanitizeHtml(value);

  try {
    document.execCommand('defaultParagraphSeparator', false, 'p');
  } catch {}

  const emit = () => {
    refreshEmpty();
    onChange && onChange(getHTML());
  };

  const refreshEmpty = () => {
    const empty = !htmlToText(area.innerHTML) && !area.querySelector('li, blockquote, h3');
    area.classList.toggle('is-empty', empty);
  };

  const getHTML = () => {
    const html = sanitizeHtml(area.innerHTML);
    return htmlToText(html) ? html : '';
  };

  const currentBlock = () => {
    const sel = window.getSelection();
    if (!sel.rangeCount) return null;
    let node = sel.getRangeAt(0).startContainer;
    while (node && node !== area) {
      if (node.nodeType === 1 && /^(H3|BLOCKQUOTE|P|DIV|LI)$/.test(node.tagName)) return node;
      node = node.parentNode;
    }
    return null;
  };

  const closestTag = (tag) => {
    const sel = window.getSelection();
    if (!sel.rangeCount) return null;
    let node = sel.getRangeAt(0).commonAncestorContainer;
    while (node && node !== area) {
      if (node.nodeType === 1 && node.tagName === tag) return node;
      node = node.parentNode;
    }
    return null;
  };

  const unwrap = (el) => el.replaceWith(...el.childNodes);

  const toggleMark = () => {
    const sel = window.getSelection();
    if (!sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    if (!area.contains(range.commonAncestorContainer)) return;
    const existing = closestTag('MARK');
    if (existing) {
      unwrap(existing);
      return;
    }
    if (range.collapsed) return;
    const mark = document.createElement('mark');
    mark.appendChild(range.extractContents());
    mark.querySelectorAll('mark').forEach(unwrap);
    range.insertNode(mark);
    sel.removeAllRanges();
    const r = document.createRange();
    r.selectNodeContents(mark);
    sel.addRange(r);
  };

  const toggleBlock = (tag) => {
    const block = currentBlock();
    const inside = block && block.tagName === tag.toUpperCase();
    document.execCommand('formatBlock', false, inside ? '<p>' : `<${tag}>`);
  };

  const run = (cmd) => {
    if (cmd === 'done') {
      area.blur();
      return;
    }
    if (document.activeElement !== area) area.focus();
    switch (cmd) {
      case 'bold':
      case 'italic':
      case 'underline':
        document.execCommand(cmd);
        break;
      case 'ul':
        document.execCommand('insertUnorderedList');
        break;
      case 'ol':
        document.execCommand('insertOrderedList');
        break;
      case 'h3':
        toggleBlock('h3');
        break;
      case 'quote':
        toggleBlock('blockquote');
        break;
      case 'mark':
        toggleMark();
        break;
      case 'clear':
        document.execCommand('removeFormat');
        closestTag('MARK') && unwrap(closestTag('MARK'));
        document.execCommand('formatBlock', false, '<p>');
        break;
    }
    updateActive();
    emit();
  };

  // Mantém a seleção ao tocar nos botões
  toolbar.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.tool')) e.preventDefault();
  });
  toolbar.addEventListener('mousedown', (e) => {
    if (e.target.closest('.tool')) e.preventDefault();
  });
  toolbar.addEventListener('click', (e) => {
    const btn = e.target.closest('.tool');
    if (btn) run(btn.dataset.cmd);
  });

  const updateActive = () => {
    if (!area.contains(window.getSelection().anchorNode)) return;
    const block = currentBlock();
    TOOLS.forEach((t) => {
      if (t.sep) return;
      const btn = toolbar.querySelector(`[data-cmd="${t.cmd}"]`);
      let on = false;
      try {
        if (t.state) on = document.queryCommandState(t.state);
      } catch {}
      if (t.cmd === 'h3') on = block?.tagName === 'H3';
      if (t.cmd === 'quote') on = !!block?.closest?.('blockquote');
      if (t.cmd === 'mark') on = !!closestTag('MARK');
      btn.classList.toggle('on', !!on);
    });
  };

  const onSelection = () => {
    if (document.activeElement === area) updateActive();
  };
  document.addEventListener('selectionchange', onSelection);

  area.addEventListener('input', emit);
  area.addEventListener('paste', (e) => {
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData('text/plain');
    document.execCommand('insertText', false, text);
  });
  area.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && ['b', 'i', 'u'].includes(e.key.toLowerCase())) {
      e.preventDefault();
      run({ b: 'bold', i: 'italic', u: 'underline' }[e.key.toLowerCase()]);
    }
  });
  area.addEventListener('focus', () => host.classList.add('focused'));
  area.addEventListener('blur', () => {
    host.classList.remove('focused');
    toolbar.querySelectorAll('.tool.on').forEach((b) => b.classList.remove('on'));
  });

  refreshEmpty();

  return {
    area,
    getHTML,
    focus: () => area.focus(),
    destroy: () => document.removeEventListener('selectionchange', onSelection),
  };
}

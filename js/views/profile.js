import * as store from '../data/store.js';
import { icon } from '../icons.js';
import { toast, confirmSheet } from '../ui.js';
import { esc, debounce, compressImage, readFileAsText, relativeDate } from '../utils.js';
import { showWelcome } from '../welcome.js';

export function avatarHtml(profile, size = 'md') {
  const name = profile.name?.trim() || 'Victoria';
  if (profile.avatar) {
    return `<span class="avatar avatar-${size}"><img src="${profile.avatar}" alt="${esc(name)}" /></span>`;
  }
  return `<span class="avatar avatar-${size}"><span>${esc(name.charAt(0).toUpperCase())}</span></span>`;
}

const THEMES = [
  { id: 'noite', label: 'Noite' },
  { id: 'creme', label: 'Creme' },
  { id: 'auto', label: 'Automático' },
];
const ACCENTS = [
  { id: 'vinho', label: 'Vinho' },
  { id: 'cobre', label: 'Cobre' },
  { id: 'rose', label: 'Rosé' },
];
const SIZES = [
  { id: 'padrao', label: 'Padrão' },
  { id: 'grande', label: 'Grande' },
];

const segmented = (name, options, value) => `
  <div class="segmented" role="radiogroup" data-setting="${name}">
    ${options
      .map(
        (o) =>
          `<button type="button" role="radio" aria-checked="${o.id === value}" class="${o.id === value ? 'on' : ''}" data-value="${o.id}">${o.label}</button>`
      )
      .join('')}
  </div>`;

const sinceFmt = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });

function backupFileName() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `essencia-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
}

async function exportBackup() {
  const json = store.exportData();
  const name = backupFileName();
  const file = new File([json], name, { type: 'application/json' });
  const coarse = matchMedia('(pointer: coarse)').matches;
  if (coarse && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Backup do Essência' });
      toast('Backup pronto');
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  toast('Backup exportado', { iconName: 'download' });
}

export default {
  tab: 'perfil',
  render() {
    const { profile, settings, meta } = store.getState();
    const s = store.overallStats();
    return `
      <div class="page profile">
        <header class="page-head reveal">
          <div>
            <p class="eyebrow">Meu cantinho</p>
            <h1 class="display">Perfil</h1>
          </div>
        </header>

        <section class="card profile-card reveal d1">
          <label class="avatar-edit" aria-label="Alterar foto">
            ${avatarHtml(profile, 'lg')}
            <span class="avatar-badge">${icon('camera')}</span>
            <input type="file" accept="image/*" data-avatar hidden />
          </label>
          <div class="profile-id">
            <h2 class="display-sm" data-name-preview>${esc(profile.name || 'Victoria')}</h2>
            <p class="muted">Estudando desde ${sinceFmt.format(new Date(profile.joinedAt || Date.now()))}</p>
            ${profile.avatar ? `<button class="link-btn" data-action="remove-avatar">Remover foto</button>` : ''}
          </div>
          <div class="profile-stats">
            <div><strong>${s.done}</strong><span>aulas concluídas</span></div>
            <div><strong>${s.notes}</strong><span>anotações</span></div>
            <div><strong>${s.pct}%</strong><span>da jornada</span></div>
          </div>
        </section>

        <section class="group reveal d2">
          <h2 class="group-title">Informações pessoais</h2>
          <div class="card form">
            <label class="field">
              <span>Como você gosta de ser chamada</span>
              <input data-profile="name" maxlength="40" value="${esc(profile.name || '')}" placeholder="Victoria" autocomplete="given-name" />
            </label>
            <label class="field">
              <span>Minha intenção <em>aparece na tela inicial</em></span>
              <textarea data-profile="intention" rows="2" maxlength="200" placeholder="Ex.: Quero me comunicar com mais leveza e amor-próprio.">${esc(profile.intention || '')}</textarea>
            </label>
            <span class="save-status" data-profile-status></span>
          </div>
        </section>

        <section class="group reveal d3">
          <h2 class="group-title">Aparência</h2>
          <div class="card settings">
            <div class="setting">
              <span class="setting-label">Tema</span>
              ${segmented('theme', THEMES, settings.theme)}
            </div>
            <div class="setting">
              <span class="setting-label">Cor de destaque</span>
              <div class="swatches" role="radiogroup" data-setting="accent">
                ${ACCENTS.map(
                  (a) => `
                  <button type="button" role="radio" aria-checked="${a.id === settings.accent}" class="swatch swatch-${a.id} ${a.id === settings.accent ? 'on' : ''}" data-value="${a.id}">
                    <span></span>${a.label}
                  </button>`
                ).join('')}
              </div>
            </div>
            <div class="setting">
              <span class="setting-label">Tamanho do texto</span>
              ${segmented('textSize', SIZES, settings.textSize)}
            </div>
            <label class="switch-row">
              <span class="setting-label">Animações suaves</span>
              <input type="checkbox" class="switch" data-motion ${settings.motion ? 'checked' : ''} />
            </label>
          </div>
        </section>

        <section class="group reveal d4">
          <h2 class="group-title">Backup</h2>
          <div class="card backup">
            <p class="muted">Seus dados ficam salvos neste aparelho. Exporte um backup de vez em quando para guardá-los com segurança.</p>
            <p class="backup-date">${icon('refresh')} Último backup: <strong>${meta.lastBackupAt ? relativeDate(meta.lastBackupAt) : 'nunca'}</strong></p>
            <div class="btn-row">
              <button class="btn primary" data-action="export">${icon('download')} Exportar</button>
              <label class="btn ghost">
                ${icon('upload')} Importar
                <input type="file" accept="application/json,.json" data-import hidden />
              </label>
            </div>
          </div>
        </section>

        <section class="group reveal d4">
          <h2 class="group-title">Dados</h2>
          <div class="card">
            <button class="list-btn danger-text" data-action="reset">${icon('refresh')}<span>Restaurar conteúdo inicial</span></button>
          </div>
        </section>

        <footer class="signature">
          <button type="button" class="message-link" data-action="welcome">${icon('heart')}<span>Uma mensagem para você</span></button>
          <svg viewBox="0 0 64 64" class="signature-logo"><use href="#logo"/></svg>
          <p><strong>Essência</strong> · meu espaço de evolução</p>
          <p class="muted">versão 1.0 · feito com carinho para ${esc(profile.name || 'Victoria')} ${icon('heart-fill')}</p>
        </footer>
      </div>`;
  },

  mount(root, { rerender }) {
    const status = root.querySelector('[data-profile-status]');
    const preview = root.querySelector('[data-name-preview]');
    const inputs = [...root.querySelectorAll('[data-profile]')];
    const saveProfile = debounce(() => {
      const patch = {};
      inputs.forEach((el) => (patch[el.dataset.profile] = el.value.trim()));
      if (!patch.name) delete patch.name;
      store.updateProfile(patch);
      status.textContent = 'Salvo';
      setTimeout(() => (status.textContent = ''), 1500);
    }, 600);
    inputs.forEach((el) =>
      el.addEventListener('input', () => {
        if (el.dataset.profile === 'name') preview.textContent = el.value.trim() || 'Victoria';
        status.textContent = 'Salvando…';
        saveProfile();
      })
    );

    root.querySelectorAll('[data-setting]').forEach((group) =>
      group.addEventListener('click', (e) => {
        const b = e.target.closest('[data-value]');
        if (!b) return;
        store.updateSettings({ [group.dataset.setting]: b.dataset.value });
        group.querySelectorAll('[data-value]').forEach((x) => {
          const on = x === b;
          x.classList.toggle('on', on);
          x.setAttribute('aria-checked', on);
        });
      })
    );
    root.querySelector('[data-motion]').addEventListener('change', (e) => store.updateSettings({ motion: e.target.checked }));

    root.querySelector('[data-avatar]').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        store.updateProfile({ avatar: await compressImage(file, 360, 0.85) });
        toast('Foto atualizada', { iconName: 'camera' });
        rerender();
      } catch {
        toast('Não foi possível carregar a foto', { iconName: 'close' });
      }
    });

    root.querySelector('[data-import]').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      const ok = await confirmSheet({
        title: 'Importar backup?',
        message: 'Os dados atuais deste aparelho serão substituídos pelos dados do arquivo selecionado.',
        confirmLabel: 'Importar',
      });
      if (!ok) return;
      try {
        store.importData(await readFileAsText(file));
        toast('Backup importado com sucesso', { iconName: 'upload' });
      } catch (err) {
        toast(err.message || 'Arquivo inválido', { iconName: 'close' });
      }
    });

    root.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      switch (btn.dataset.action) {
        case 'export':
          saveProfile.flush();
          await exportBackup();
          rerender();
          break;
        case 'welcome':
          showWelcome({ revisit: true });
          break;
        case 'remove-avatar':
          store.updateProfile({ avatar: null });
          rerender();
          break;
        case 'reset': {
          const ok = await confirmSheet({
            title: 'Restaurar conteúdo inicial?',
            message: 'Cursos, aulas e anotações voltarão ao estado original. Suas anotações serão apagadas. Recomendamos exportar um backup antes.',
            confirmLabel: 'Restaurar',
            danger: true,
          });
          if (!ok) return;
          await store.resetData();
          toast('Conteúdo inicial restaurado', { iconName: 'refresh' });
          break;
        }
      }
    });

    return () => saveProfile.flush();
  },
};

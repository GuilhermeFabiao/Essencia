import * as store from '../data/store.js';
import { icon } from '../icons.js';
import { openSheet, confirmSheet, toast, COVERS, coverHtml } from '../ui.js';
import { esc, compressImage } from '../utils.js';

export function openCourseForm(courseId, { onSaved, onDeleted } = {}) {
  const existing = courseId ? store.getCourse(courseId) : null;
  const draft = existing
    ? { ...existing, cover: { ...existing.cover } }
    : { title: '', author: 'Nicole Freya', description: '', cover: { type: 'preset', value: 'vinho' } };

  const presetTiles = Object.entries(COVERS)
    .map(
      ([key, c]) => `
      <button type="button" class="cover-opt" data-preset="${key}" aria-label="Capa ${c.label}" style="background:${c.bg}">
        <span>${c.label}</span>
      </button>`
    )
    .join('');

  openSheet({
    title: existing ? 'Editar curso' : 'Novo curso',
    body: `
      <form class="form" novalidate>
        <div class="cover-preview" data-preview></div>

        <label class="field">
          <span>Nome do curso</span>
          <input name="title" required maxlength="80" value="${esc(draft.title)}" placeholder="Ex.: Comunicação Feminina" autocomplete="off" />
        </label>
        <label class="field">
          <span>Mentora / autora</span>
          <input name="author" maxlength="60" value="${esc(draft.author)}" placeholder="Ex.: Nicole Freya" autocomplete="off" />
        </label>
        <label class="field">
          <span>Descrição <em>opcional</em></span>
          <textarea name="description" rows="2" maxlength="240" placeholder="Uma frase sobre o que esse curso significa para você">${esc(draft.description)}</textarea>
        </label>

        <div class="field">
          <span>Capa</span>
          <div class="cover-grid">
            ${presetTiles}
            <label class="cover-opt cover-upload" data-upload>
              ${icon('image')}
              <span>Sua imagem</span>
              <input type="file" accept="image/*" hidden />
            </label>
          </div>
        </div>

        <p class="form-error" data-error hidden></p>

        <div class="sheet-actions">
          ${existing ? `<button type="button" class="btn ghost danger-text" data-delete>${icon('trash')} Excluir</button>` : '<span></span>'}
          <button type="submit" class="btn primary">${existing ? 'Salvar' : 'Criar curso'}</button>
        </div>
      </form>`,
    onMount(sheet, close) {
      const form = sheet.querySelector('form');
      const preview = sheet.querySelector('[data-preview]');
      const errorEl = sheet.querySelector('[data-error]');

      const paint = () => {
        draft.title = form.elements.title.value;
        draft.author = form.elements.author.value;
        preview.innerHTML = coverHtml({ ...draft, title: draft.title || 'Nome do curso' }, { size: 'lg' });
        sheet.querySelectorAll('[data-preset]').forEach((b) =>
          b.classList.toggle('on', draft.cover.type === 'preset' && draft.cover.value === b.dataset.preset)
        );
        sheet.querySelector('[data-upload]').classList.toggle('on', draft.cover.type === 'image');
      };
      paint();

      form.elements.title.addEventListener('input', paint);
      form.elements.author.addEventListener('input', paint);
      sheet.querySelectorAll('[data-preset]').forEach((b) =>
        b.addEventListener('click', () => {
          draft.cover = { type: 'preset', value: b.dataset.preset };
          paint();
        })
      );
      sheet.querySelector('[data-upload] input').addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        try {
          draft.cover = { type: 'image', value: await compressImage(file, 1000, 0.8) };
          paint();
        } catch {
          toast('Não foi possível carregar a imagem', { iconName: 'close' });
        }
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!form.elements.title.value.trim()) {
          errorEl.textContent = 'Dê um nome ao curso.';
          errorEl.hidden = false;
          form.elements.title.focus();
          return;
        }
        const saved = store.saveCourse({
          id: existing?.id,
          title: form.elements.title.value,
          author: form.elements.author.value,
          description: form.elements.description.value,
          cover: draft.cover,
        });
        close();
        toast(existing ? 'Curso atualizado' : 'Curso criado');
        onSaved && onSaved(saved);
      });

      sheet.querySelector('[data-delete]')?.addEventListener('click', async () => {
        const ok = await confirmSheet({
          title: 'Excluir curso?',
          message: `"${existing.title}" e todas as suas aulas e anotações serão removidos. Essa ação não pode ser desfeita.`,
          confirmLabel: 'Excluir curso',
          danger: true,
        });
        if (!ok) return;
        store.deleteCourse(existing.id);
        close();
        toast('Curso excluído', { iconName: 'trash' });
        onDeleted && onDeleted();
      });
    },
  });
}

export function openLessonForm(courseId, lessonId, { onSaved, onDeleted } = {}) {
  const existing = lessonId ? store.getLesson(lessonId) : null;
  const course = store.getCourse(courseId);

  openSheet({
    title: existing ? 'Editar aula' : 'Nova aula',
    className: 'sheet-compact',
    body: `
      <form class="form" novalidate>
        <p class="form-hint">${icon('book')} ${esc(course.title)}</p>
        <label class="field">
          <span>Título da aula</span>
          <input name="title" required maxlength="140" value="${esc(existing?.title || '')}" placeholder="Ex.: Introdução" autocomplete="off" />
        </label>
        <label class="switch-row">
          <span>Aula concluída</span>
          <input type="checkbox" name="completed" class="switch" ${existing?.completed ? 'checked' : ''} />
        </label>
        ${existing ? '' : `
        <label class="switch-row">
          <span>Adicionar outra em seguida</span>
          <input type="checkbox" name="another" class="switch" />
        </label>`}
        <p class="form-error" data-error hidden></p>
        <div class="sheet-actions">
          ${existing ? `<button type="button" class="btn ghost danger-text" data-delete>${icon('trash')} Excluir</button>` : '<span></span>'}
          <button type="submit" class="btn primary">${existing ? 'Salvar' : 'Adicionar aula'}</button>
        </div>
      </form>`,
    onMount(sheet, close) {
      const form = sheet.querySelector('form');
      const errorEl = sheet.querySelector('[data-error]');
      if (!existing) setTimeout(() => form.elements.title.focus(), 350);

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!form.elements.title.value.trim()) {
          errorEl.textContent = 'Escreva o título da aula.';
          errorEl.hidden = false;
          form.elements.title.focus();
          return;
        }
        const saved = store.saveLesson({
          id: existing?.id,
          courseId,
          title: form.elements.title.value,
          completed: form.elements.completed.checked,
        });
        onSaved && onSaved(saved);
        if (!existing && form.elements.another?.checked) {
          toast('Aula adicionada');
          form.elements.title.value = '';
          form.elements.completed.checked = false;
          errorEl.hidden = true;
          form.elements.title.focus();
          return;
        }
        close();
        toast(existing ? 'Aula atualizada' : 'Aula adicionada');
      });

      sheet.querySelector('[data-delete]')?.addEventListener('click', async () => {
        const hasNote = store.lessonHasNote(existing.id);
        const ok = await confirmSheet({
          title: 'Excluir aula?',
          message: hasNote
            ? `"${existing.title}" e a anotação vinculada a ela serão removidas.`
            : `"${existing.title}" será removida do curso.`,
          confirmLabel: 'Excluir aula',
          danger: true,
        });
        if (!ok) return;
        store.deleteLesson(existing.id);
        close();
        toast('Aula excluída', { iconName: 'trash' });
        onDeleted && onDeleted();
      });
    },
  });
}

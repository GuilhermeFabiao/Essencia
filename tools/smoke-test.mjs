// Teste de fumaça no Edge headless via DevTools Protocol.
// Uso: node tools/serve.mjs  (em outro terminal)  e  node tools/smoke-test.mjs [pasta-de-capturas]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { launch, sleep } from './cdp.mjs';

const BASE = process.env.BASE || 'http://localhost:4317/';
const OUT = process.argv[2] || join(tmpdir(), 'essencia-screens');
mkdirSync(OUT, { recursive: true });

const browser = await launch({ out: OUT, port: Number(process.env.CDP_PORT) || 9333 });
const { send, evaluate, shot, go, click, errors } = browser;
// Sem foco emulado o Edge headless não dispara eventos de foco e desacelera os timers.
const device = async (w, h, mobile) => {
  await browser.device(w, h, mobile);
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
};

const results = [];
async function check(name, fn) {
  const t = Date.now();
  let line;
  try {
    const v = await fn();
    if (v === false) throw new Error('falhou');
    line = `ok   ${name}${v !== true && v !== undefined ? ` (${JSON.stringify(v)})` : ''}`;
  } catch (err) {
    line = `FAIL ${name}: ${err.message.split('\n')[0]}`;
  }
  results.push(line);
  console.log(`${line}  [${Date.now() - t} ms]`);
}

const S = `const s = await import(new URL('js/data/store.js', location.href).href);`;

await device(390, 844, true);
await send('Page.navigate', { url: `${BASE}#/inicio` });
await sleep(5200);

/* ---------- Boas-vindas ---------- */
const WELCOME_TEXT = [
  'Essência',
  'Um espaço feito especialmente para você.',
  'Meu amor, criei esse cantinho para que você possa guardar seus aprendizados, suas reflexões e cada pequeno passo da sua evolução.',
  'Que ele seja um espaço só seu, onde você possa aprender, crescer e florescer.',
  'Com amor, Guilherme.',
  'Começar minha jornada ♡',
];
await check('boas-vindas no primeiro acesso com o texto exato', () =>
  evaluate(`const w = document.querySelector('.welcome-screen'); if (!w) throw new Error('não exibida');
    const parts = [...w.querySelectorAll('h1, p, button')].map(e => e.textContent.trim());
    const expected = ${JSON.stringify(WELCOME_TEXT)};
    const missing = expected.filter(t => !parts.includes(t));
    if (missing.length) throw new Error('faltando: ' + missing.join(' | '));
    return true;`)
);
await shot('00-boas-vindas');
await check('botão fecha as boas-vindas', async () => {
  await click('.welcome-btn');
  await sleep(1200);
  return evaluate(`return !document.querySelector('.welcome-screen')`);
});
await check('boas-vindas não reaparecem ao recarregar', async () => {
  await send('Page.reload');
  await sleep(2400);
  return evaluate(`return !document.querySelector('.welcome-screen')`);
});
await check('autora corrigida para Nicole Freya', () =>
  evaluate(`${S} const a = s.getState().courses.map(c => c.author); return a.every(x => x === 'Nicole Freya') && !document.body.innerHTML.includes('Freire');`)
);

/* ---------- Conteúdo inicial ---------- */
await check('conteúdo inicial: 2 cursos, 22 + 15 aulas, 16 concluídas', () =>
  evaluate(`${S}
    const st = s.getState();
    const cf = s.courseProgress('c-comunicacao'), fe = s.courseProgress('c-feridas');
    if (st.courses.length !== 2 || cf.total !== 22 || cf.done !== 16 || fe.total !== 15 || fe.done !== 0) throw new Error(JSON.stringify({cf, fe}));
    const titles = st.lessons.map(l => l.title);
    if (new Set(titles).size !== titles.length) throw new Error('duplicadas');
    return cf.pct + '% / ' + fe.pct + '%';`)
);
await check('saudação para Victoria', () => evaluate(`return document.querySelector('.hello h1').textContent.includes('Victoria')`));
await shot('01-inicio');
await shot('01-inicio-completa', true);

/* ---------- Cursos ---------- */
await go('#/cursos');
await shot('02-cursos', true);
await go('#/curso/c-comunicacao');
await shot('03-curso', true);

await check('marcar e desmarcar aula na lista', () =>
  evaluate(`${S}
    document.querySelector('[data-id="l-cf-04"] [data-action="toggle"]').click();
    const a = s.getLesson('l-cf-04').completed;
    document.querySelector('[data-id="l-cf-04"] [data-action="toggle"]').click();
    const b = s.getLesson('l-cf-04').completed;
    return a === true && b === false;`)
);
await check('filtro "Pendentes" mostra 6 aulas', () =>
  evaluate(`document.querySelector('[data-filter="pendentes"]').click(); return document.querySelectorAll('.lesson-row').length === 6;`)
);
await click('[data-filter="todas"]');
await check('organizar: mover aula para baixo e de volta', async () => {
  await click('[data-action="organize"]');
  await sleep(300);
  return evaluate(`${S}
    document.querySelector('[data-id="l-cf-02"] [data-action="down"]').click();
    const moved = s.lessonsOf('c-comunicacao')[2].id === 'l-cf-02';
    document.querySelector('[data-id="l-cf-02"] [data-action="up"]').click();
    const back = s.lessonsOf('c-comunicacao')[1].id === 'l-cf-02';
    return moved && back;`);
});
await shot('04-curso-organizar');
await click('[data-action="organize"]');
await sleep(300);

/* ---------- Aula + caderno ---------- */
await go('#/aula/l-cf-04');
await check('editor salva automaticamente', async () => {
  await evaluate(`
    const area = document.querySelector('.editor-area');
    area.focus();
    document.execCommand('insertText', false, 'Aprendi que a intenção importa tanto quanto as palavras.');`);
  await sleep(1300);
  return evaluate(`${S} return (s.noteFor('l-cf-04')?.content || '').includes('intenção');`);
});
await shot('05-aula-editando');
await check('negrito aplicado e salvo', async () => {
  await evaluate(`
    const area = document.querySelector('.editor-area');
    const r = document.createRange(); r.selectNodeContents(area.querySelector('p') || area);
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
    document.querySelector('[data-cmd="bold"]').click();`);
  await sleep(1200);
  return evaluate(`${S} return /<(b|strong)>/.test(s.noteFor('l-cf-04').content);`);
});
await check('destaque (marca-texto)', async () => {
  await evaluate(`
    const area = document.querySelector('.editor-area');
    const r = document.createRange(); r.selectNodeContents(area.querySelector('b, strong'));
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
    document.querySelector('[data-cmd="mark"]').click();`);
  await sleep(1200);
  return evaluate(`${S} return s.noteFor('l-cf-04').content.includes('<mark>');`);
});
await check('reflexão e aplicação prática salvas', async () => {
  await evaluate(`
    document.querySelector('.editor-area').blur();
    for (const [f, v] of [['reflection', 'Quero falar com mais calma.'], ['practice', 'Respirar antes de responder.']]) {
      const t = document.querySelector('[data-field="' + f + '"]');
      t.value = v; t.dispatchEvent(new Event('input', { bubbles: true }));
    }`);
  await sleep(1200);
  return evaluate(`${S} const n = s.noteFor('l-cf-04'); return n.reflection.includes('calma') && n.practice.includes('Respirar');`);
});
await check('favoritar anotação', () =>
  evaluate(`${S} document.querySelector('[data-action="fav"]').click(); return s.noteFor('l-cf-04').favorite === true;`)
);
await check('marcar aula concluída pela tela da aula', () =>
  evaluate(`${S} document.querySelector('[data-action="complete"]').click(); const v = s.getLesson('l-cf-04').completed; document.querySelector('[data-action="complete"]').click(); return v && !s.getLesson('l-cf-04').completed;`)
);
await sleep(2600);
await shot('06-aula', true);

await check('anotação persiste após recarregar', async () => {
  await send('Page.reload');
  await sleep(2200);
  return evaluate(`return document.querySelector('.editor-area').innerHTML.includes('<mark>') && document.querySelector('[data-field="practice"]').value.includes('Respirar');`);
});

await go('#/curso/c-comunicacao');
await check('indicador de anotação na lista de aulas', () => evaluate(`return !!document.querySelector('[data-id="l-cf-04"] .badge.note')`));

await go('#/caderno');
await check('pesquisa sem acento encontra "intenção"', async () => {
  await evaluate(`const i = document.querySelector('.search input'); i.value = 'intencao'; i.dispatchEvent(new Event('input', { bubbles: true }));`);
  await sleep(400);
  return evaluate(`return document.querySelectorAll('.note-card').length === 1 && !!document.querySelector('.note-snippet mark');`);
});
await shot('07-caderno-pesquisa');
await check('filtro de favoritas', async () => {
  await evaluate(`const i = document.querySelector('.search input'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('[data-filter="fav"]').click();`);
  await sleep(300);
  return evaluate(`return document.querySelectorAll('.note-card').length === 1`);
});
await click('[data-filter="todas"]');
await check('escolher aula para escrever', async () => {
  await click('.page-head [data-action="write"]');
  await sleep(500);
  await shot('08-escolher-aula');
  await click('[data-lesson="l-fe-03"]');
  await sleep(1000);
  return evaluate(`return location.hash === '#/aula/l-fe-03'`);
});

/* ---------- Cadastro de curso e aula ---------- */
await go('#/cursos');
await check('criar curso pelo formulário', async () => {
  await click('.page-head [data-action="new"]');
  await sleep(500);
  await evaluate(`
    const f = document.querySelector('.sheet form');
    f.elements.title.value = 'Amor-próprio'; f.elements.title.dispatchEvent(new Event('input'));
    document.querySelector('[data-preset="rose"]').click();`);
  await shot('09-novo-curso');
  await evaluate(`document.querySelector('.sheet form').requestSubmit();`);
  await sleep(1200);
  return evaluate(`${S} return location.hash.startsWith('#/curso/c-') && s.getState().courses.some(c => c.title === 'Amor-próprio' && c.cover.value === 'rose');`);
});
await check('adicionar aula ao novo curso', async () => {
  await click('[data-action="add-lesson"]');
  await sleep(500);
  await evaluate(`const f = document.querySelector('.sheet form'); f.elements.title.value = 'Primeira aula'; f.requestSubmit();`);
  await sleep(700);
  return evaluate(`return document.querySelectorAll('.lesson-row').length === 1`);
});
await check('editar curso e excluir', async () => {
  await click('[data-action="edit-course"]');
  await sleep(500);
  await click('.sheet [data-delete]');
  await sleep(500);
  await click('.sheet [data-confirm]');
  await sleep(1200);
  return evaluate(`${S} return location.hash === '#/cursos' && s.getState().courses.length === 2;`);
});

/* ---------- Perfil ---------- */
await go('#/perfil');
await shot('10-perfil', true);
await check('tema Creme e cor Cobre', async () => {
  await click('[data-setting="theme"] [data-value="creme"]');
  await click('[data-setting="accent"] [data-value="cobre"]');
  await sleep(500);
  return evaluate(`return document.documentElement.dataset.theme === 'creme' && document.documentElement.dataset.accent === 'cobre'`);
});
await go('#/inicio', 1200);
await shot('11-inicio-creme');
await go('#/perfil');
await click('[data-setting="theme"] [data-value="noite"]');
await click('[data-setting="accent"] [data-value="vinho"]');
await check('editar nome atualiza saudação', async () => {
  await evaluate(`const i = document.querySelector('[data-profile="name"]'); i.value = 'Vic'; i.dispatchEvent(new Event('input'));`);
  await sleep(900);
  await go('#/inicio');
  const ok = await evaluate(`return document.querySelector('.hello h1').textContent.includes('Vic')`);
  await evaluate(`${S} s.updateProfile({ name: 'Victoria' });`);
  return ok;
});
await go('#/perfil');
await check('"Uma mensagem para você" reabre a mensagem', async () => {
  await click('[data-action="welcome"]');
  await sleep(800);
  const open = await evaluate(`return !!document.querySelector('.welcome-screen')`);
  await click('.welcome-btn');
  await sleep(1200);
  return open && (await evaluate(`return !document.querySelector('.welcome-screen')`));
});
await check('exportar e importar backup (ida e volta)', () =>
  evaluate(`${S}
    const before = JSON.stringify({ c: s.getState().courses.length, l: s.getState().lessons.length, n: s.getState().notes.length });
    const json = s.exportData();
    s.importData(json);
    const after = JSON.stringify({ c: s.getState().courses.length, l: s.getState().lessons.length, n: s.getState().notes.length });
    return before === after && JSON.parse(json).app === 'essencia';`)
);
await check('importação rejeita arquivo inválido', () =>
  evaluate(`${S} try { s.importData('{"foo":1}'); return false; } catch (e) { return e.message; }`)
);

/* ---------- Teclado: barra de navegação some ao focar ---------- */
await go('#/aula/l-cf-04');
await check('barra inferior oculta com teclado / barra de formatação fixa', async () => {
  await evaluate(`document.querySelector('.editor-area').focus();`);
  await sleep(400);
  return evaluate(`return document.documentElement.classList.contains('kb-open') && getComputedStyle(document.querySelector('.editor-toolbar')).position === 'fixed'`);
});
await shot('12-aula-teclado');
await evaluate(`document.activeElement.blur()`);

/* ---------- Offline (service worker) ---------- */
await check('service worker ativo', () =>
  evaluate(`const r = await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(r, 8000))]); return !!(r && r.active) && !!navigator.serviceWorker.controller;`)
);
await check('abre e salva anotações sem internet', async () => {
  await send('Network.enable');
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await send('Page.reload');
  await sleep(3000);
  const ok = await evaluate(`${S}
    if (!document.querySelector('.view .page')) throw new Error('app não carregou offline');
    location.hash = '#/aula/l-fe-01';
    await new Promise(r => setTimeout(r, 900));
    const a = document.querySelector('.editor-area'); a.focus();
    document.execCommand('insertText', false, 'Escrito sem internet.');
    await new Promise(r => setTimeout(r, 1200));
    return (s.noteFor('l-fe-01')?.content || '').includes('sem internet');`);
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  return ok;
});

/* ---------- Telas pequenas e desktop ---------- */
await device(320, 640, true);
await go('#/curso/c-feridas');
await check('sem rolagem horizontal em 320px', () => evaluate(`return document.documentElement.scrollWidth <= innerWidth`));
await shot('13-feridas-320', true);

await device(1280, 820, false);
await go('#/inicio', 1200);
await shot('14-desktop-inicio');
await go('#/aula/l-cf-04', 1200);
await shot('15-desktop-aula');
await go('#/cursos', 1200);
await shot('16-desktop-cursos');
await check('sem rolagem horizontal no desktop', () => evaluate(`return document.documentElement.scrollWidth <= innerWidth`));

console.log(`\n${results.filter((r) => r.startsWith('ok')).length}/${results.length} verificações passaram.`);
console.log(errors.length ? `\nErros no console:\n${errors.join('\n')}` : '\nNenhum erro no console.');
console.log(`\nCapturas em: ${OUT}`);
browser.close();
process.exit(results.some((r) => r.startsWith('FAIL')) ? 1 : 0);

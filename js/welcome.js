// Tela de boas-vindas exibida no primeiro acesso de cada navegador/instalação.
const KEY = 'essencia:boas-vindas';

export function hasSeenWelcome() {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return true;
  }
}

function markSeen() {
  try {
    localStorage.setItem(KEY, new Date().toISOString());
  } catch {}
}

const FLOWER = `
  <svg class="welcome-flower" viewBox="0 0 120 120" aria-hidden="true">
    <defs>
      <linearGradient id="wfStroke" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#f0c9a4" />
        <stop offset="1" stop-color="#b06a42" />
      </linearGradient>
      <radialGradient id="wfFill" cx="0.5" cy="0.4" r="0.6">
        <stop offset="0" stop-color="#c84a68" stop-opacity=".55" />
        <stop offset="1" stop-color="#7a1f35" stop-opacity="0" />
      </radialGradient>
    </defs>
    <circle class="wf-halo" cx="60" cy="56" r="34" fill="url(#wfFill)" />
    <g fill="none" stroke="url(#wfStroke)" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">
      <circle class="wf-ring" pathLength="1" cx="60" cy="60" r="56" stroke-width=".6" />
      <path class="wf-p wf-1" pathLength="1" d="M60 20C71 36 73 57 60 78 47 57 49 36 60 20Z" />
      <path class="wf-p wf-2" pathLength="1" d="M60 78C43 72 31 58 29 38 44 42 55 55 60 78Z" />
      <path class="wf-p wf-2" pathLength="1" d="M60 78C77 72 89 58 91 38 76 42 65 55 60 78Z" />
      <path class="wf-p wf-3" pathLength="1" d="M58 80C40 83 23 75 14 60 29 57 46 65 58 80Z" />
      <path class="wf-p wf-3" pathLength="1" d="M62 80C80 83 97 75 106 60 91 57 74 65 62 80Z" />
      <path class="wf-p wf-4" pathLength="1" d="M60 80C60 90 58 98 53 107" />
      <path class="wf-p wf-4" pathLength="1" d="M57.5 95C51 90 44 91 39 97 46 101 52 100 57.5 95Z" />
      <path class="wf-p wf-4" pathLength="1" d="M59.5 89C65 85 71 86 75 91 69 94 64 93 59.5 89Z" />
      <path class="wf-p wf-1" pathLength="1" d="M60 34v26" stroke-width=".7" />
    </g>
    <g class="wf-sparks" fill="#f0c9a4">
      <circle cx="22" cy="30" r="1" /><circle cx="98" cy="26" r="1.2" /><circle cx="104" cy="86" r=".9" />
      <circle cx="16" cy="88" r="1.1" /><circle cx="60" cy="8" r=".9" />
    </g>
  </svg>`;

export function showWelcome({ revisit = false, onDone } = {}) {
  const el = document.createElement('div');
  el.className = 'welcome-screen';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'welcome-title');
  el.innerHTML = `
    <div class="welcome-bg" aria-hidden="true">
      ${Array.from({ length: 14 }, (_, i) => {
        const left = (i * 37) % 100;
        const size = 6 + ((i * 5) % 9);
        const duration = 14 + ((i * 3) % 9);
        return `<span class="petal" style="left:${left}%;width:${size}px;animation-duration:${duration}s;animation-delay:${-i * 1.7}s"></span>`;
      }).join('')}
    </div>
    <div class="welcome-scroll">
      <div class="welcome-inner">
        ${FLOWER}
        <h1 id="welcome-title" class="welcome-title w-step" style="--d:1.5s">Essência</h1>
        <p class="welcome-sub w-step" style="--d:1.85s">Um espaço feito especialmente para você.</p>
        <span class="welcome-divider w-step" style="--d:2.2s" aria-hidden="true"><i></i><b></b><i></i></span>
        <div class="welcome-letter">
          <p class="w-step" style="--d:2.5s">Meu amor, criei esse cantinho para que você possa guardar seus aprendizados, suas reflexões e cada pequeno passo da sua evolução.</p>
          <p class="w-step" style="--d:3.1s">Que ele seja um espaço só seu, onde você possa aprender, crescer e florescer.</p>
        </div>
        <p class="welcome-sign w-step" style="--d:3.7s">Com amor, Guilherme.</p>
        <button type="button" class="btn primary welcome-btn w-step" style="--d:4.2s">Começar minha jornada ♡</button>
      </div>
    </div>`;

  document.body.appendChild(el);
  document.documentElement.classList.add('sheet-open');
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));

  const btn = el.querySelector('.welcome-btn');
  const close = () => {
    if (el.classList.contains('leaving')) return;
    markSeen();
    el.classList.add('leaving');
    setTimeout(() => {
      el.remove();
      if (!document.querySelector('.sheet-backdrop')) document.documentElement.classList.remove('sheet-open');
      onDone && onDone();
    }, 900);
  };
  btn.addEventListener('click', close);
  if (revisit) {
    el.addEventListener('keydown', (e) => e.key === 'Escape' && close());
  }
  if (matchMedia('(pointer: fine)').matches) setTimeout(() => btn.focus({ preventScroll: true }), revisit ? 600 : 4400);
  return { close };
}

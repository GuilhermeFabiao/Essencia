// Conteúdo inicial extraído das capturas da área de membros.
// Títulos preservados exatamente como aparecem nas imagens.

const COMUNICACAO = [
  ['Introdução', true],
  ['Comunicação é uma habilidade que se aprende', true],
  ['A estrutura da comunicação feminina e vulnerável', true],
  ['Quando a frase tá certa mas a intenção tá errada', false],
  ['Nem sempre o problema é a comunicação, às vezes é a pessoa', true],
  ['Como expressar instatisfações sem criar conflitos', true],
  ['Eu não vou falar com ele como se ele fosse um bebê', true],
  ['Como pedir algo ao namorado/marido com feminilidade', true],
  ['Divisão de tarefas', true],
  ['Pedindo presentes de forma feminina e não violenta', true],
  ['Como comunicar a importância das datas oficiais', true],
  ['Lidar com ciúmes de forma saudável e feminina', true],
  ['Dinheiro e relacionamento: Como se comunicar sobre finanças', true],
  ['Como abordar sexo de forma suave e feminina', true],
  ['Pedido de namoro ou casamento: como conduzir sem pressionar', true],
  ['Como ser feminina em brigas', false],
  ['Comunicando a solidão no relacionamento', false],
  ['Superando a impaciência sem perder a feminilidade', false],
  ['Como incentivar a ambição do parceiro de forma feminina', false],
  ['Como lidar com parentes e relacionamentos externos', false],
  ['Como falar sobre pornografia, jogos e vícios', true],
  ['Os frutos de uma mulher que aprendeu a se comunicar com o coração', true],
];

const FERIDAS = [
  'Por que esse curso importa?',
  'Como as feridas emocionais se formam... e como nos impactam até hoje',
  'Rejeição',
  'Desprezo por si mesma / Autodepreciação',
  'Solidão & Não pertencimento',
  'Dependência de Aceitação Alheia',
  'Comparação Constante',
  'Crítica e Hipersensibilidade à Crítica',
  'Medo de abandono / Medo de ser deixada',
  'Culpa Intensa e Vergonha',
  'Perfeccionismo e Exigência Interior',
  'Desconfiança e Medo de se Entregar',
  'Amargura e Ressentimento',
  'Identidade Distorcida',
  'Encerramento',
].map((t) => [t, false]);

const pad = (n) => String(n).padStart(2, '0');

function buildLessons(courseId, prefix, list, now) {
  return list.map(([title, completed], i) => ({
    id: `l-${prefix}-${pad(i + 1)}`,
    courseId,
    title,
    order: i,
    completed,
    completedAt: completed ? now : null,
    createdAt: now,
    updatedAt: now,
  }));
}

export const SCHEMA_VERSION = 1;

export function createSeed() {
  const now = new Date().toISOString();
  const courses = [
    {
      id: 'c-comunicacao',
      title: 'Comunicação Feminina',
      author: 'Nicole Freya',
      description: 'Comunicar com o coração, com leveza, vulnerabilidade e feminilidade.',
      cover: { type: 'preset', value: 'vinho' },
      order: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'c-feridas',
      title: 'Feridas Emocionais',
      author: 'Nicole Freya',
      description: 'Compreender as próprias feridas para cuidar delas com carinho.',
      cover: { type: 'preset', value: 'cobre' },
      order: 1,
      createdAt: now,
      updatedAt: now,
    },
  ];

  return {
    version: SCHEMA_VERSION,
    profile: { name: 'Victoria', intention: '', avatar: null, joinedAt: now },
    settings: { theme: 'noite', accent: 'vinho', textSize: 'padrao', motion: true },
    courses,
    lessons: [
      ...buildLessons('c-comunicacao', 'cf', COMUNICACAO, now),
      ...buildLessons('c-feridas', 'fe', FERIDAS, now),
    ],
    notes: [],
    meta: { lastLessonId: 'l-cf-04', lastOpenedAt: now, lastBackupAt: null },
  };
}

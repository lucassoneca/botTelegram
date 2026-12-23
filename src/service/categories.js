// Categorias permitidas: Hardware, Roupas, Calçados e Suplementos
const ALLOWED_CATEGORIES = {
  hardware: [
    'placa de video', 'placa de vídeo', 'gpu', 'processador', 'ryzen', 'intel core',
    'ssd', 'nvme', 'memoria ram', 'memória ram', 'placa mae', 'placa mãe', 'placa-mãe',
    'fonte atx', 'gabinete gamer', 'teclado mecanico', 'teclado mecânico', 'mouse gamer',
    'headset gamer', 'headset', 'notebook', 'pc gamer', 'computador', 'monitor gamer',
    'monitor', 'rtx', 'gtx', 'radeon', 'rx 6', 'rx 7', 'water cooler', 'air cooler',
    'cooler fan', 'switch gigabit', 'roteador', 'webcam', 'geforce', 'memória ddr',
    'memoria ddr', 'hub usb', 'placa de som'
  ],
  roupas: [
    'camiseta', 'camisa', 'calça', 'calca', 'bermuda', 'jaqueta', 'moletom', 'cueca',
    'boxer', 'meia', 'meias', 'shorts', 'vestido', 'saia', 'casaco', 'regata', 'blusa',
    'gola polo', 'polo', 'agasalho', 'calção', 'calcao', 'dry fit', 'dry-fit', 'jeans',
    'sutiã', 'lingerie', 'top fitness', 'legging', 'biquíni', 'maiô'
  ],
  calcados: [
    'tênis', 'tenis', 'sapato', 'bota', 'coturno', 'sandália', 'sandalia', 'chinelo',
    'chuteira', 'sapatilha', 'mocassim', 'sneaker', 'papete', 'crocs', 'botina', 'chinela'
  ],
  suplementos: [
    'creatina', 'whey', 'proteína', 'proteina', 'bcaa', 'hipercalórico', 'hipercalorico',
    'pré-treino', 'pre-treino', 'pre treino', 'glutamina', 'multivitamínico', 'multivitaminico',
    'ômega 3', 'omega 3', 'cafeína', 'cafeina', 'colágeno', 'colageno', 'albumina',
    'termogênico', 'termogenico', 'feno grego', 'tribulus', 'coenzima q10', 'vitamina',
    'dark lab', 'growth supplements', 'max titanium', 'soldiers nutrition', 'integralmedica',
    'nutricandies', 'pasta de amendoim', 'whey protein', 'isolado', 'concentrado'
  ]
};

function normalize(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Compara palavras inteiras (com plural opcional): por trecho, "bota" casaria com
// "botão" e "saia" com "ensaiada". Termos como "rx 6" são prefixos de modelo (RX 6600).
const CATEGORY_PATTERNS = Object.entries(ALLOWED_CATEGORIES).map(([category, keywords]) => {
  const terms = keywords.map((kw) => {
    const term = normalize(kw).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return /^rx \d$/.test(kw) ? `${term}\\d*` : `${term}s?`;
  });
  return { category, pattern: new RegExp(`(?<![a-z0-9])(?:${terms.join('|')})(?![a-z0-9])`) };
});

/**
 * Verifica se o título do produto pertence a uma das categorias permitidas
 */
function matchesAllowedCategory(title) {
  if (!title) return { match: false, category: null };
  const normalized = normalize(title);

  for (const { category, pattern } of CATEGORY_PATTERNS) {
    if (pattern.test(normalized)) return { match: true, category };
  }

  return { match: false, category: null };
}

module.exports = {
  ALLOWED_CATEGORIES,
  matchesAllowedCategory,
};

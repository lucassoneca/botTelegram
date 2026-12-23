const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../config');
const { fetchDeals, parseDeals } = require('../client/mercadoLivre');
const { isPosted, listPosted } = require('../repository/postedDeals');
const { formatDealMessage } = require('../bot/formatter');
const { matchesAllowedCategory } = require('./categories');
const { getLastRun } = require('./autoDeals');

const CACHE_MS = 5 * 60 * 1000;
const EXAMPLE_PAGE = path.join(__dirname, '../../examples/ofertas.html');

let cache = null;
let botActive = false;

/** Chamado quando o bot conecta no Telegram. */
function setBotActive(active) {
  botActive = active;
}

/** Situação do bot. Não inclui token, canal nem tag de afiliado. */
function getStatus() {
  return {
    botAtivo: botActive,
    intervaloSegundos: config.checkIntervalSeconds,
    descontoMinimo: config.minDiscountPercent,
    maximoPorCiclo: config.maxPostsPerRun,
    ultimoCiclo: getLastRun(),
    historico: listPosted(),
  };
}

/**
 * Ofertas que passam no filtro agora, com a mensagem que iria para o canal.
 * Guarda por 5 minutos para não repetir a busca a cada visita.
 * Se o Mercado Livre não devolver nada, usa a página de exemplo.
 */
async function getDeals() {
  if (!cache || cache.expiresAt < Date.now()) {
    cache = { expiresAt: Date.now() + CACHE_MS, result: loadDeals() };
  }
  const { exemplo, deals } = await cache.result;
  return {
    exemplo,
    ofertas: deals.map((deal) => ({ ...deal, publicada: isPosted(deal.id), mensagem: formatDealMessage(deal) })),
  };
}

async function loadDeals() {
  const deals = await fetchDeals(config.minDiscountPercent, 2);
  if (deals.length > 0) return { exemplo: false, deals };

  const examples = parseDeals(fs.readFileSync(EXAMPLE_PAGE, 'utf8'), config.minDiscountPercent);
  return { exemplo: true, deals: examples.map((deal) => ({ ...deal, image: '' })) };
}

function testTitle(title) {
  const { match, category } = matchesAllowedCategory(title);
  return { aceito: match, categoria: category };
}

module.exports = { setBotActive, getStatus, getDeals, testTitle };

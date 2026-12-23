const { config } = require('../config');
const { fetchDeals } = require('../client/mercadoLivre');
const { isPosted, markAsPosted } = require('../repository/postedDeals');
const { sendDeal } = require('./publisher');

// Pausa entre posts para evitar limites do Telegram
const PAUSE_BETWEEN_POSTS_MS = 2500;

let isRunning = false;
let lastRun = null;

/**
 * Rotina automática: varre ofertas filtradas e publica no canal
 */
async function runAutoDeals(telegram, pauseMs = PAUSE_BETWEEN_POSTS_MS) {
  if (!config.telegramChatId) {
    console.log('[AutoDeals] Aviso: TELEGRAM_CHAT_ID não está configurado.');
    return;
  }

  if (isRunning) return;
  isRunning = true;

  try {
    console.log(`[AutoDeals] [${new Date().toLocaleTimeString()}] Buscando ofertas...`);
    const deals = await fetchDeals(config.minDiscountPercent, config.maxPagesToScrape);
    const newDeals = deals.filter((deal) => !isPosted(deal.id));
    console.log(`[AutoDeals] ${deals.length} oferta(s) encontrada(s) | ${newDeals.length} nova(s) para postar.`);

    let postedCount = 0;
    for (const deal of newDeals.slice(0, config.maxPostsPerRun)) {
      console.log(`[AutoDeals] Postando: "${deal.title}" (-${deal.discountPercent}%) [${deal.category}]`);
      if (await sendDeal(telegram, config.telegramChatId, deal)) {
        markAsPosted(deal.id, deal.title);
        postedCount++;
        await new Promise((resolve) => setTimeout(resolve, pauseMs));
      }
    }

    lastRun = { finishedAt: new Date().toISOString(), found: deals.length, posted: postedCount };
    console.log(`[AutoDeals] ${postedCount} oferta(s) postada(s) neste ciclo.`);
  } catch (err) {
    console.error('[AutoDeals] Erro ao processar ofertas:', err.message);
  } finally {
    isRunning = false;
  }
}

/** Resumo do último ciclo, para o painel. Null se ainda não rodou. */
function getLastRun() {
  return lastRun;
}

module.exports = { runAutoDeals, getLastRun };

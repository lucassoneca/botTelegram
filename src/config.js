require('dotenv').config({ quiet: true });

const config = {
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || '',
  telegramChatId: process.env.TELEGRAM_CHAT_ID || '',
  // Quem pode publicar no canal. Descubra o seu ID mandando /id para o bot.
  adminIds: (process.env.TELEGRAM_ADMIN_IDS || '').split(',').map((id) => id.trim()).filter(Boolean),
  affiliateTag: process.env.MERCADO_LIVRE_AFFILIATE_TAG || '',
  checkIntervalSeconds: parseInt(process.env.CHECK_INTERVAL_SECONDS, 10) || 60,
  minDiscountPercent: parseInt(process.env.MIN_DISCOUNT_PERCENT, 10) || 10,
  maxPostsPerRun: parseInt(process.env.MAX_POSTS_PER_RUN, 10) || 3,
  maxPagesToScrape: parseInt(process.env.MAX_PAGES_TO_SCRAPE, 10) || 5,
  // O painel só abre neste computador, a não ser que HOST seja definido
  host: process.env.HOST || '127.0.0.1',
  port: parseInt(process.env.PORT, 10) || 8086,
};

function validateConfig() {
  const missing = [];
  if (!config.telegramBotToken) missing.push('TELEGRAM_BOT_TOKEN');

  if (missing.length > 0) {
    throw new Error(`Configurações obrigatórias ausentes no .env: ${missing.join(', ')}`);
  }
}

module.exports = {
  config,
  validateConfig,
};

const { Telegraf } = require('telegraf');
const { config, validateConfig } = require('./config');
const { registerCommands } = require('./bot/commands');
const { runAutoDeals } = require('./service/autoDeals');
const { setBotActive } = require('./service/panel');
const { startServer } = require('./server');

async function bootstrap() {
  validateConfig();
  const bot = new Telegraf(config.telegramBotToken);
  registerCommands(bot);
  startServer();

  const me = await bot.telegram.getMe();
  console.log(`🚀 Bot conectado: @${me.username}`);
  console.log(`📢 Destino: ${config.telegramChatId || '(nenhum)'} | ⏱️ A cada ${config.checkIntervalSeconds}s`);
  if (config.adminIds.length === 0) {
    console.warn('🔒 TELEGRAM_ADMIN_IDS está vazio: ninguém consegue usar /postar. Mande /id para o bot e preencha o .env.');
  }

  // Inicia escuta de mensagens do Telegram em segundo plano
  bot.launch().catch((err) => {
    setBotActive(false);
    console.error('[Bot] Erro na conexão do Telegram:', err.message);
  });
  setBotActive(true);

  runAutoDeals(bot.telegram);
  setInterval(() => runAutoDeals(bot.telegram), config.checkIntervalSeconds * 1000);

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      bot.stop(signal);
      process.exit(0);
    });
  }
}

bootstrap().catch((err) => {
  console.error('Erro fatal ao iniciar bot:', err.message);
  process.exit(1);
});

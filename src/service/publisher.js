const { Markup } = require('telegraf');
const { formatDealMessage } = require('../bot/formatter');

/**
 * Publica uma oferta formatada em um chat ou canal do Telegram
 */
async function sendDeal(telegram, chatId, deal) {
  const formatted = formatDealMessage(deal);
  const keyboard = Markup.inlineKeyboard([
    Markup.button.url(formatted.buttonText, formatted.url),
  ]);

  try {
    if (deal.image) {
      try {
        await telegram.sendPhoto(chatId, deal.image, {
          caption: formatted.caption,
          parse_mode: 'HTML',
          ...keyboard,
        });
        return true;
      } catch (photoErr) {
        console.warn(`[Telegram] Falha ao enviar foto (${photoErr.message}), tentando enviar apenas texto...`);
      }
    }

    await telegram.sendMessage(chatId, formatted.caption, {
      parse_mode: 'HTML',
      ...keyboard,
    });
    return true;
  } catch (error) {
    console.error(`[Telegram] Erro ao enviar mensagem para ${chatId}:`, error.message);
    return false;
  }
}

module.exports = { sendDeal };

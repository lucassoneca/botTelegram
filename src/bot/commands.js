const { Markup } = require('telegraf');
const { config } = require('../config');
const { fetchDeals, fetchProductDetails, isMercadoLivreUrl } = require('../client/mercadoLivre');
const { markAsPosted } = require('../repository/postedDeals');
const { sendDeal } = require('../service/publisher');
const { escapeHtml } = require('./formatter');

const HTML = { parse_mode: 'HTML' };

// Produtos esperando o clique em "Publicar no Canal". Guarda só os mais recentes.
const MAX_PENDING = 50;
const pendingProducts = new Map();

function isAdmin(ctx) {
  return config.adminIds.includes(String(ctx.from?.id));
}

/** Só deixa passar quem está em TELEGRAM_ADMIN_IDS. */
function adminOnly(ctx, next) {
  if (isAdmin(ctx)) return next();
  if (ctx.callbackQuery) return ctx.answerCbQuery('Só administradores podem publicar.');
  return ctx.reply(
    '🔒 Este comando é só para administradores do bot.\n\nSe o bot é seu, mande /id e coloque o número em <code>TELEGRAM_ADMIN_IDS</code> no arquivo .env.',
    HTML,
  );
}

function showWelcome(ctx) {
  return ctx.reply(
`👋 <b>Olá! Eu sou o Bot de Ofertas do Mercado Livre.</b>\n
🎯 <b>Categorias ativas:</b> Hardware, Roupas, Calçados e Suplementos\n
📌 <b>Comandos disponíveis:</b>
/id - Descobrir o seu ID e o deste chat
/testar - Pré-visualizar uma oferta agora
/status - Ver a configuração do bot (administradores)
/postar &lt;link&gt; - Postar um link no canal (administradores)\n
💡 <i>Você também pode me enviar qualquer link de produto do Mercado Livre aqui no privado e eu vou formatá-lo para você!</i>`, HTML);
}

function showStatus(ctx) {
  return ctx.reply(
`⚙️ <b>Configurações Atuais:</b>\n
📢 <b>Canal de Destino:</b> <code>${config.telegramChatId || 'NÃO CONFIGURADO'}</code>
🎯 <b>Categorias:</b> 💻 Hardware | 👕 Roupas | 👟 Calçados | 💊 Suplementos
⏱️ <b>Intervalo:</b> A cada ${config.checkIntervalSeconds} segundo(s)
📦 <b>Máximo por ciclo:</b> ${config.maxPostsPerRun} oferta(s)
📄 <b>Páginas por Busca:</b> ${config.maxPagesToScrape} páginas
🏷️ <b>Desconto Mínimo:</b> ${config.minDiscountPercent}%
🔗 <b>Tag Afiliado:</b> <code>${escapeHtml(config.affiliateTag) || 'Nenhuma (link direto)'}</code>`, HTML);
}

function showId(ctx) {
  const { chat, from } = ctx;
  return ctx.reply(
`🆔 <b>Seu ID:</b> <code>${from?.id}</code>
<i>Use em <code>TELEGRAM_ADMIN_IDS</code> para poder publicar.</i>\n
<b>ID deste chat:</b> <code>${chat.id}</code> (${chat.type})
<i>Use em <code>TELEGRAM_CHAT_ID</code> se for o canal ou grupo das ofertas.</i>`, HTML);
}

async function previewDeal(ctx) {
  await ctx.reply('🔎 Buscando uma oferta do Mercado Livre para teste...');
  const [sample] = await fetchDeals(config.minDiscountPercent, 1);
  if (!sample) return ctx.reply('Nenhuma oferta encontrada no momento com os filtros atuais.');
  await sendDeal(ctx.telegram, ctx.chat.id, sample);
}

async function postLink(ctx) {
  const url = ctx.message.text.trim().split(/\s+/)[1];
  if (!url) {
    return ctx.reply('⚠️ Uso correto: <code>/postar https://produto.mercadolivre.com.br/...</code>', HTML);
  }
  if (!isMercadoLivreUrl(url)) {
    return ctx.reply('❌ Por favor, envie um link válido do Mercado Livre.');
  }

  await ctx.reply('⏳ Extraindo dados do produto...');
  const product = await fetchProductDetails(url);
  if (!product) {
    return ctx.reply('❌ Não foi possível extrair as informações deste produto. Verifique o link e tente novamente.');
  }

  const targetChat = config.telegramChatId || ctx.chat.id;
  if (await sendDeal(ctx.telegram, targetChat, product)) {
    markAsPosted(product.id, product.title);
    return ctx.reply(`✅ Oferta postada com sucesso em <code>${targetChat}</code>!`, HTML);
  }
  return ctx.reply('❌ Falha ao postar a oferta. Verifique se o bot é administrador do canal com permissão de envio.');
}

/** Link enviado no privado: devolve a prévia e, para administradores, o botão de publicar. */
async function previewLink(ctx) {
  const { text } = ctx.message;
  if (text.startsWith('/') || ctx.chat.type !== 'private') return;

  const url = text.match(/https:\/\/\S+/)?.[0];
  if (!url || !isMercadoLivreUrl(url)) return;

  await ctx.reply('⏳ Analisando produto enviado...');
  const product = await fetchProductDetails(url);
  if (!product) return ctx.reply('❌ Não consegui obter os dados deste link.');

  await sendDeal(ctx.telegram, ctx.chat.id, product);
  if (!config.telegramChatId || !isAdmin(ctx)) return;

  pendingProducts.set(product.id, product);
  if (pendingProducts.size > MAX_PENDING) pendingProducts.delete(pendingProducts.keys().next().value);
  await ctx.reply('Deseja postar este produto no canal oficial?', Markup.inlineKeyboard([
    Markup.button.callback('📢 Publicar no Canal', `publish_${product.id}`),
  ]));
}

async function publishPending(ctx) {
  const product = pendingProducts.get(ctx.match[1]);
  if (!product) return ctx.answerCbQuery('Oferta expirada. Envie o link de novo.');

  if (!(await sendDeal(ctx.telegram, config.telegramChatId, product))) {
    return ctx.answerCbQuery('Falha ao enviar mensagem para o canal. Verifique permissões.');
  }
  pendingProducts.delete(product.id);
  markAsPosted(product.id, product.title);
  return ctx.editMessageText('✅ Oferta postada com sucesso no canal!');
}

/** Liga cada comando à sua função. */
function registerCommands(bot) {
  bot.start(showWelcome);
  bot.command('id', showId);
  bot.command('testar', previewDeal);
  bot.command('status', adminOnly, showStatus);
  bot.command('postar', adminOnly, postLink);
  bot.action(/^publish_(.+)$/, adminOnly, publishPending);
  bot.on('text', previewLink);

  // Mostra o ID do canal no terminal, para ajudar na configuração
  bot.on('channel_post', (ctx) => {
    console.log(`[Canal Conectado] Mensagem recebida no canal "${ctx.chat.title}". ID: ${ctx.chat.id}`);
  });

  // Um erro em um comando não derruba o bot
  bot.catch((err) => console.error('[Bot] Erro ao responder:', err.message));
}

module.exports = { registerCommands };

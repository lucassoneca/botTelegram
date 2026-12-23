const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { Telegraf, Telegram } = require('telegraf');
const { config } = require('../src/config');
const { registerCommands } = require('../src/bot/commands');

// Um bot de mentira. O Telegraf cria um cliente a cada mensagem, por isso o bloqueio
// fica na classe: nenhuma chamada sai para o Telegram.
const calls = [];
Telegram.prototype.callApi = async (method, payload) => {
  calls.push({ method, ...payload });
  return {};
};
const bot = new Telegraf('0:teste');
bot.botInfo = { id: 1, is_bot: true, username: 'bot_teste', first_name: 'Bot' };
registerCommands(bot);

const send = (userId, text) =>
  bot.handleUpdate({
    update_id: 1,
    message: {
      message_id: 1,
      date: 0,
      text,
      from: { id: userId, is_bot: false, first_name: 'Teste' },
      chat: { id: userId, type: 'private' },
      entities: text.startsWith('/') ? [{ type: 'bot_command', offset: 0, length: text.split(' ')[0].length }] : [],
    },
  });

const click = (userId, data) =>
  bot.handleUpdate({
    update_id: 2,
    callback_query: { id: '1', chat_instance: '1', data, from: { id: userId, is_bot: false, first_name: 'Teste' } },
  });

beforeEach(() => {
  calls.length = 0;
  config.adminIds = ['100'];
  config.telegramChatId = '@canal_teste';
});

test('quem não é administrador não publica nem vê a configuração', async () => {
  await send(999, '/postar https://produto.mercadolivre.com.br/MLB-1');
  await send(999, '/status');
  assert.equal(calls.length, 2);
  for (const call of calls) {
    assert.equal(call.chat_id, 999);
    assert.match(call.text, /só para administradores/);
  }
});

test('o botão de publicar também confere o administrador', async () => {
  await click(999, 'publish_MLB1');
  assert.deepEqual(calls.map((c) => c.method), ['answerCallbackQuery']);
  assert.match(calls[0].text, /Só administradores/);
});

test('sem administradores configurados, ninguém publica', async () => {
  config.adminIds = [];
  await send(100, '/postar https://produto.mercadolivre.com.br/MLB-1');
  assert.match(calls[0].text, /só para administradores/);
});

test('administrador passa, mas o link precisa ser do Mercado Livre', async () => {
  await send(100, '/postar https://outro.site/?mercadolivre.com');
  assert.match(calls[0].text, /link válido/);
  await send(100, '/status');
  assert.match(calls[1].text, /@canal_teste/);
});

test('qualquer pessoa descobre o próprio ID', async () => {
  await send(999, '/id');
  assert.match(calls[0].text, /999/);
});

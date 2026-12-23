const { test, before, after, mock } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Pasta temporária: os testes nunca tocam no histórico real do bot.
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'bot-painel-'));
const axios = require('axios');
const { config } = require('../src/config');
const { createServer } = require('../src/server');
const { markAsPosted } = require('../src/repository/postedDeals');

let server;
let api;

before(async () => {
  Object.assign(config, { telegramBotToken: 'token-secreto', telegramChatId: '@canal-secreto', minDiscountPercent: 10 });
  mock.method(axios, 'get', async () => {
    throw new Error('sem internet');
  });
  mock.method(console, 'warn', () => {});
  server = createServer().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  api = async (url) => {
    const response = await fetch(`http://localhost:${server.address().port}/api${url}`);
    return { status: response.status, body: await response.json() };
  };
});

after(() => {
  server.close();
  fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true });
});

test('status mostra o histórico sem revelar token nem canal', async () => {
  markAsPosted('MLB1', 'SSD 1TB');
  const { status, body } = await api('/status');
  assert.equal(status, 200);
  assert.equal(body.historico[0].title, 'SSD 1TB');
  assert.equal(body.botAtivo, false);
  assert.doesNotMatch(JSON.stringify(body), /secreto/);
});

test('sem o Mercado Livre, mostra as ofertas de exemplo e avisa', async () => {
  const { body } = await api('/ofertas');
  assert.equal(body.exemplo, true);
  assert.ok(body.ofertas.length > 0);
  assert.match(body.ofertas[0].mensagem.caption, /OFERTA/);
});

test('testa um título no filtro', async () => {
  assert.deepEqual((await api('/filtro?titulo=Whey%20Protein')).body, { aceito: true, categoria: 'suplementos' });
  assert.deepEqual((await api('/filtro?titulo=Panela')).body, { aceito: false, categoria: null });
  assert.equal((await api('/filtro')).status, 400);
});

test('rota inexistente devolve 404 em JSON', async () => {
  assert.equal((await api('/publicar')).status, 404);
});

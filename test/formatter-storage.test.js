const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Pasta temporária: os testes nunca tocam no histórico real do bot.
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'bot-ofertas-'));
const { isPosted, markAsPosted } = require('../src/repository/postedDeals');
const { formatDealMessage } = require('../src/bot/formatter');
after(() => fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true }));

test('escapa HTML do título, que vem de terceiros', () => {
  const { caption } = formatDealMessage({ title: 'Cabo <b>HDMI</b> & USB', discountPercent: 0 });
  assert.match(caption, /Cabo &lt;b&gt;HDMI&lt;\/b&gt; &amp; USB/);
});

test('mostra preço anterior só quando há desconto', () => {
  const deal = { title: 'SSD', currentPrice: '389,90', originalPrice: '599', discountPercent: 35 };
  assert.match(formatDealMessage(deal).caption, /De: R\$ 599[\s\S]*Por apenas: R\$ 389,90[\s\S]*35% OFF/);
  assert.doesNotMatch(formatDealMessage({ ...deal, discountPercent: 0 }).caption, /De: R\$/);
});

test('não republica uma oferta já postada', () => {
  assert.equal(isPosted('MLB1'), false);
  markAsPosted('MLB1', 'SSD');
  assert.equal(isPosted('MLB1'), true);
});

test('esquece ofertas com mais de 7 dias', () => {
  const file = path.join(process.env.DATA_DIR, 'posted_deals.json');
  const old = new Date(Date.now() - 8 * 24 * 3600 * 1000).toISOString();
  fs.writeFileSync(file, JSON.stringify({ MLB_ANTIGA: { title: 'x', postedAt: old } }));
  markAsPosted('MLB_NOVA', 'y');
  assert.equal(isPosted('MLB_ANTIGA'), false);
  assert.equal(isPosted('MLB_NOVA'), true);
});

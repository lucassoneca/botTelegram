const { test, describe, beforeEach, afterEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const axios = require('axios');
const { config } = require('../src/config');
const {
  attachAffiliateTag,
  extractProductId,
  fetchDeals,
  isMercadoLivreUrl,
} = require('../src/client/mercadoLivre');
const { matchesAllowedCategory } = require('../src/service/categories');

describe('filtro de categorias', () => {
  const accepted = [
    ['Placa de Vídeo RTX 4060 8GB', 'hardware'],
    ['PLACA DE VIDEO RX 6600 8GB', 'hardware'],
    ['Kit 10 Cuecas Boxer Masculinas', 'roupas'],
    ['Calças Jeans Slim', 'roupas'],
    ['Tênis de Corrida', 'calcados'],
    ['Whey Protein Isolado 900g', 'suplementos'],
  ];
  for (const [title, category] of accepted) {
    test(`"${title}" é ${category}`, () => {
      assert.deepEqual(matchesAllowedCategory(title), { match: true, category });
    });
  }

  const rejected = [
    'Panela de Pressão 4,5L',
    'Botão de Acionamento Elétrico',
    'Caminhão Dinossauro com Carrinhos',
    '',
    undefined,
  ];
  for (const title of rejected) {
    test(`${JSON.stringify(title)} fica de fora`, () => {
      assert.equal(matchesAllowedCategory(title).match, false);
    });
  }
});

describe('links', () => {
  const original = config.affiliateTag;
  afterEach(() => (config.affiliateTag = original));

  test('extrai o ID com ou sem hífen', () => {
    assert.equal(extractProductId('https://x.com/MLB-123-produto'), 'MLB123');
    assert.equal(extractProductId('https://x.com/p/MLB123?a=1'), 'MLB123');
  });

  test('anexa a tag nos três formatos aceitos', () => {
    config.affiliateTag = '';
    assert.equal(attachAffiliateTag('https://x.com/p'), 'https://x.com/p');
    config.affiliateTag = 'matt_tool=1&matt_word=eu';
    assert.equal(attachAffiliateTag('https://x.com/p'), 'https://x.com/p?matt_tool=1&matt_word=eu');
    config.affiliateTag = 'COD 1';
    assert.equal(attachAffiliateTag('https://x.com/p?a=1'), 'https://x.com/p?a=1&tracking_id=COD%201');
  });
});

describe('leitura da página de ofertas', () => {
  const html = fs.readFileSync(path.join(__dirname, '../examples/ofertas.html'), 'utf8');
  const original = config.affiliateTag;

  beforeEach(() => (config.affiliateTag = 'matt_tool=1'));
  afterEach(() => {
    config.affiliateTag = original;
    mock.restoreAll();
  });

  test('descarta outras categorias, desconto baixo, patrocinados e repetidos', async () => {
    mock.method(axios, 'get', async () => ({ data: html }));
    const deals = await fetchDeals(10, 1);
    assert.deepEqual(deals.map((deal) => deal.id), ['MLB1001', 'MLB1002']);
  });

  test('extrai preço, desconto e link de afiliado limpo', async () => {
    mock.method(axios, 'get', async () => ({ data: html }));
    const [ssd, tenis] = await fetchDeals(10, 1);

    assert.equal(ssd.currentPrice, '389,90');
    assert.equal(ssd.originalPrice, '599');
    assert.equal(ssd.discountPercent, 35);
    assert.equal(ssd.link, 'https://produto.mercadolivre.com.br/MLB-1001-ssd-nvme?matt_tool=1');
    assert.equal(tenis.discountPercent, 25, 'calculado a partir de R$ 1.200 → R$ 900');
  });

  test('continua nas próximas páginas quando uma falha', async () => {
    mock.method(console, 'warn', () => {});
    let calls = 0;
    mock.method(axios, 'get', async () => {
      calls += 1;
      if (calls === 1) throw new Error('timeout');
      return { data: html };
    });
    assert.equal((await fetchDeals(10, 2)).length, 2);
  });
});

test('só aceita links do domínio do Mercado Livre', () => {
  assert.ok(isMercadoLivreUrl('https://produto.mercadolivre.com.br/MLB-1'));
  for (const url of [
    'https://outro.site/?mercadolivre.com',
    'https://mercadolivre.com.br.outro.site/x',
    'https://falsomercadolivre.com/x',
    'http://localhost/mercadolivre.com',
    'texto',
  ]) {
    assert.equal(isMercadoLivreUrl(url), false, url);
  }
});

test('página de verificação, sem produtos, devolve lista vazia e avisa', async () => {
  const get = mock.method(axios, 'get', async () => ({ data: '<title>Mercado Livre</title>' }));
  const warn = mock.method(console, 'warn', () => {});
  assert.deepEqual(await fetchDeals(10, 3), []);
  assert.equal(get.mock.callCount(), 1);
  assert.match(warn.mock.calls[0].arguments[0], /sem produtos/);
  mock.restoreAll();
});

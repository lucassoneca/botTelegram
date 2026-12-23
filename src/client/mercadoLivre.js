const axios = require('axios');
const cheerio = require('cheerio');
const { config } = require('../config');
const { matchesAllowedCategory } = require('../service/categories');

const USER_AGENT = 'WhatsApp/2.21.12.21 A';
const PRODUCT_CARD = '.poly-card, .promotion-item';

/**
 * Anexa o parâmetro de afiliado ao link do produto
 */
function attachAffiliateTag(url) {
  if (!config.affiliateTag) return url;
  
  const separator = url.includes('?') ? '&' : '?';
  // Se a tag já possui chave=valor (ex: matt_tool=12345 ou tracking_id=xxx), anexa diretamente
  if (config.affiliateTag.includes('=')) {
    return `${url}${separator}${config.affiliateTag}`;
  }
  // Para códigos do programa de Criadores/Afiliados (ex: BELU20240426143437)
  return `${url}${separator}tracking_id=${encodeURIComponent(config.affiliateTag)}`;
}

/**
 * Extrai o ID do produto a partir da URL
 */
function extractProductId(url) {
  const match = url.match(/MLB-?(\d+)/i);
  if (match) return `MLB${match[1]}`;
  return url.split('?')[0];
}

/**
 * Confere se o endereço é mesmo do Mercado Livre. Olha o domínio, e não o texto todo:
 * "https://outro.site/?mercadolivre.com" não pode passar.
 */
function isMercadoLivreUrl(url) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === 'https:' && /(^|\.)mercadolivre\.com(\.br)?$/.test(hostname);
  } catch {
    return false;
  }
}

/** Falso quando o site manda uma página de verificação no lugar das promoções. */
function hasProducts(html) {
  return cheerio.load(html)(PRODUCT_CARD).length > 0;
}

/**
 * Lê o HTML da página de promoções e devolve as ofertas que passam nos filtros
 */
function parseDeals(html, minDiscount) {
  const deals = [];
  const $ = cheerio.load(html);

  $(PRODUCT_CARD).each((_, element) => {
    const card = $(element);

    const rawTitle = card.find('.poly-component__title, .promotion-item__title, a[title]').text().trim() ||
                     card.find('a').attr('title') || '';

    // Filtro estrito: apenas Hardware, Roupas, Calçados e Suplementos
    const categoryCheck = matchesAllowedCategory(rawTitle);
    if (!categoryCheck.match) {
      return; // Pula itens fora das categorias solicitadas
    }

    let link = card.find('a').attr('href') || '';
    if (!link || !link.startsWith('http') || link.includes('click1.mercadolivre')) {
      return; // Pula anúncios patrocinados e links sem destino
    }

    // Limpa parâmetros de rastreamento nativos da página
    if (link.includes('?')) {
      link = link.split('?')[0];
    }

    const id = extractProductId(link);
    if (deals.some((deal) => deal.id === id)) return; // produto repetido na página

    const currentPriceStr = card.find('.poly-price__current .andes-money-amount__fraction, .promotion-item__price span').first().text().trim();
    const currentPriceCents = card.find('.poly-price__current .andes-money-amount__cents').first().text().trim();
    const originalPriceStr = card.find('.andes-money-amount--previous .andes-money-amount__fraction, .promotion-item__old-price').first().text().trim();
    const discountText = card.find('.andes-money-amount__discount, .promotion-item__discount').text().trim();

    // Cálculo ou extração do percentual de desconto
    let discountPercent = 0;
    const discountMatch = discountText.match(/(\d+)%/);
    if (discountMatch) {
      discountPercent = parseInt(discountMatch[1], 10);
    } else if (originalPriceStr && currentPriceStr) {
      const orig = parseFloat(originalPriceStr.replace(/\./g, '').replace(',', '.'));
      const curr = parseFloat(currentPriceStr.replace(/\./g, '').replace(',', '.'));
      if (orig > curr) {
        discountPercent = Math.round(((orig - curr) / orig) * 100);
      }
    }

    // Filtra pelo desconto mínimo configurado
    if (discountPercent < minDiscount) {
      return;
    }

    const image = card.find('img').attr('data-src') || card.find('img').attr('src') || '';
    const installments = card.find('.poly-price__installments, .promotion-item__installments').text().trim();

    const finalPrice = currentPriceCents ? `${currentPriceStr},${currentPriceCents}` : currentPriceStr;

    deals.push({
      id,
      title: rawTitle,
      category: categoryCheck.category,
      link: attachAffiliateTag(link),
      originalUrl: link,
      currentPrice: finalPrice,
      originalPrice: originalPriceStr || null,
      discountPercent,
      installments: installments || null,
      image,
    });
  });

  return deals;
}

/**
 * Busca ofertas em destaque na página de promoções do Mercado Livre (suporta múltiplas páginas)
 */
async function fetchDeals(minDiscount = 15, maxPages = config.maxPagesToScrape) {
  // O Map evita repetir um produto que aparece em mais de uma página
  const deals = new Map();

  for (let page = 1; page <= maxPages; page++) {
    try {
      const pageUrl = page === 1
        ? 'https://www.mercadolivre.com.br/ofertas'
        : `https://www.mercadolivre.com.br/ofertas?page=${page}`;

      const response = await axios.get(pageUrl, {
        headers: {
          'User-Agent': USER_AGENT,
          'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        timeout: 15000,
      });

      if (page === 1 && !hasProducts(response.data)) {
        console.warn('[Scraper] O Mercado Livre respondeu sem produtos. Ele pode estar pedindo verificação de acesso.');
        return [];
      }

      const pageDeals = parseDeals(response.data, minDiscount);
      if (pageDeals.length === 0 && page > 1) break;
      for (const deal of pageDeals) {
        if (!deals.has(deal.id)) deals.set(deal.id, deal);
      }
    } catch (pageError) {
      console.warn(`[Scraper] Aviso: Erro ao ler página ${page} de ofertas (${pageError.message})`);
    }
  }

  return [...deals.values()];
}

/**
 * Busca detalhes de um produto a partir de um link individual (para envio manual)
 */
async function fetchProductDetails(url) {
  if (!isMercadoLivreUrl(url)) return null;

  try {
    const cleanUrl = url.split('?')[0];
    const response = await axios.get(cleanUrl, {
      headers: {
        'User-Agent': USER_AGENT,
        'Accept-Language': 'pt-BR,pt;q=0.9',
      },
      timeout: 15000,
    });

    const $ = cheerio.load(response.data);

    const title = $('h1.ui-pdp-title, h1').first().text().trim();
    const currentPriceStr = $('.ui-pdp-price__second-line .andes-money-amount__fraction').first().text().trim() ||
                            $('.andes-money-amount__fraction').first().text().trim();
    const currentPriceCents = $('.ui-pdp-price__second-line .andes-money-amount__cents').first().text().trim();
    const originalPriceStr = $('.andes-money-amount--previous .andes-money-amount__fraction').first().text().trim();
    const discountText = $('.ui-pdp-price__second-line .andes-money-amount__discount, .andes-money-amount__discount').first().text().trim();

    let discountPercent = 0;
    const discountMatch = discountText.match(/(\d+)%/);
    if (discountMatch) {
      discountPercent = parseInt(discountMatch[1], 10);
    } else if (originalPriceStr && currentPriceStr) {
      const orig = parseFloat(originalPriceStr.replace(/\./g, '').replace(',', '.'));
      const curr = parseFloat(currentPriceStr.replace(/\./g, '').replace(',', '.'));
      if (orig > curr) {
        discountPercent = Math.round(((orig - curr) / orig) * 100);
      }
    }

    const image = $('figure.ui-pdp-gallery__figure img, meta[property="og:image"]').first().attr('src') ||
                  $('meta[property="og:image"]').attr('content') || '';

    const installments = $('.ui-pdp-media__title, .ui-pdp-price__subtitles').first().text().trim();
    const finalPrice = currentPriceCents ? `${currentPriceStr},${currentPriceCents}` : currentPriceStr;

    return {
      id: extractProductId(cleanUrl),
      title: title || 'Produto no Mercado Livre',
      link: attachAffiliateTag(cleanUrl),
      originalUrl: cleanUrl,
      currentPrice: finalPrice,
      originalPrice: originalPriceStr || null,
      discountPercent,
      installments: installments || null,
      image,
    };
  } catch (error) {
    console.error(`[Scraper] Erro ao buscar produto individual (${url}):`, error.message);
    return null;
  }
}

module.exports = {
  parseDeals,
  extractProductId,
  fetchDeals,
  fetchProductDetails,
  attachAffiliateTag,
  isMercadoLivreUrl,
};

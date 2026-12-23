/**
 * Mostra no terminal as mensagens que o bot publicaria, sem token e sem internet.
 * Usa a página examples/ofertas.html, com produtos fictícios.
 *
 *   npm run exemplo
 */
const fs = require('node:fs');
const path = require('node:path');
const { parseDeals } = require('../src/client/mercadoLivre');
const { formatDealMessage } = require('../src/bot/formatter');

const html = fs.readFileSync(path.join(__dirname, 'ofertas.html'), 'utf8');

function getExampleMessages() {
  return parseDeals(html, 10).map(formatDealMessage);
}

if (require.main === module) {
  for (const { caption, buttonText, url } of getExampleMessages()) {
    console.log(`${caption.replace(/<[^>]+>/g, '')}\n[ ${buttonText} ] → ${url}\n${'─'.repeat(60)}`);
  }
}

module.exports = { getExampleMessages };

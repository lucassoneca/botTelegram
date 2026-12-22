/**
 * Mostra no terminal as mensagens que o bot publicaria, sem token e sem internet.
 * Usa a página de exemplo dos testes, com produtos fictícios.
 *
 *   npm run exemplo
 */
const fs = require('node:fs');
const path = require('node:path');
const axios = require('axios');
const { fetchDeals } = require('../src/scraper');
const { formatDealMessage } = require('../src/formatter');

const html = fs.readFileSync(path.join(__dirname, '../test/fixtures/ofertas.html'), 'utf8');
axios.get = async () => ({ data: html });

async function getExampleMessages() {
  return (await fetchDeals(10, 1)).map(formatDealMessage);
}

if (require.main === module) {
  getExampleMessages().then((messages) => {
    for (const { caption, buttonText, url } of messages) {
      console.log(`${caption.replace(/<[^>]+>/g, '')}\n[ ${buttonText} ] → ${url}\n${'─'.repeat(60)}`);
    }
  });
}

module.exports = { getExampleMessages };

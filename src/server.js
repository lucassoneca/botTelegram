const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const { config } = require('./config');
const panelController = require('./controller/panel');

const FRONTEND = path.join(__dirname, '../frontend/dist');

function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use('/api', panelController);
  app.use('/api', (req, res) => res.status(404).json({ mensagem: 'Endereço não encontrado.' }));
  app.use(express.static(FRONTEND));

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    console.error('[Painel]', err);
    res.status(500).json({ mensagem: 'Erro interno. Tente de novo em instantes.' });
  });
  return app;
}

function startServer() {
  if (!fs.existsSync(FRONTEND)) {
    console.log('[Painel] As telas ainda não foram compiladas. Rode: npm run build');
  }
  const server = createServer().listen(config.port, config.host, () => {
    console.log(`[Painel] Aberto em http://localhost:${config.port}`);
  });
  // Uma falha no painel (porta ocupada, por exemplo) não pode derrubar o bot
  server.on('error', (err) => console.error('[Painel] Não foi possível abrir:', err.message));
  return server;
}

// "npm run painel" abre só o painel, sem conectar no Telegram
if (require.main === module) startServer();

module.exports = { createServer, startServer };

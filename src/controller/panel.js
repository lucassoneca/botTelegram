const { Router } = require('express');
const { getStatus, getDeals, testTitle } = require('../service/panel');

/** Rotas do painel. São só de leitura: nada aqui publica no canal. */
const router = Router();

router.get('/status', (req, res) => {
  res.json(getStatus());
});

router.get('/ofertas', async (req, res) => {
  res.json(await getDeals());
});

router.get('/filtro', (req, res) => {
  const { titulo } = req.query;
  if (typeof titulo !== 'string' || !titulo.trim() || titulo.length > 200) {
    return res.status(400).json({ mensagem: 'Informe um título com até 200 caracteres.' });
  }
  res.json(testTitle(titulo));
});

module.exports = router;

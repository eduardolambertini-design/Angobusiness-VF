const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

function exigirAdmin(req, res, next) {
  if (req.user?.perfil !== 'admin')
    return res.status(403).json({ erro: 'Requer perfil admin' });
  next();
}

// GET /api/impostos
router.get('/', autenticar, async (req, res) => {
  try {
    const { pago, negocio_id } = req.query;
    let sql = `SELECT i.*, n.nome AS negocio_nome
               FROM impostos i
               LEFT JOIN negocios n ON n.id = i.negocio_id
               WHERE 1=1`;
    const params = [];
    if (pago !== undefined) { params.push(pago === 'true'); sql += ` AND i.pago = $${params.length}`; }
    if (negocio_id)         { params.push(negocio_id);      sql += ` AND i.negocio_id = $${params.length}`; }
    sql += ' ORDER BY i.data_vencimento ASC';
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// POST /api/impostos
router.post('/', autenticar, exigirAdmin, async (req, res) => {
  try {
    const { tipo, descricao, valor, data_vencimento, negocio_id } = req.body;
    if (!tipo || !valor || !data_vencimento)
      return res.status(400).json({ erro: 'tipo, valor e data_vencimento obrigatórios' });

    const { rows } = await query(
      `INSERT INTO impostos (tipo, descricao, valor, data_vencimento, negocio_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [tipo, descricao, valor, data_vencimento, negocio_id || null]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// PUT /api/impostos/:id
router.put('/:id', autenticar, exigirAdmin, async (req, res) => {
  try {
    const { tipo, descricao, valor, data_vencimento, pago, data_pagamento, negocio_id } = req.body;
    await query(
      `UPDATE impostos
       SET tipo=$1, descricao=$2, valor=$3, data_vencimento=$4,
           pago=$5, data_pagamento=$6, negocio_id=$7, actualizado_em=NOW()
       WHERE id=$8`,
      [tipo, descricao, valor, data_vencimento,
       pago || false, pago ? (data_pagamento || new Date()) : null,
       negocio_id || null, req.params.id]
    );
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// DELETE /api/impostos/:id
router.delete('/:id', autenticar, exigirAdmin, async (req, res) => {
  try {
    await query('DELETE FROM impostos WHERE id = $1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

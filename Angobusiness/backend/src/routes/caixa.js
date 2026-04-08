const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

function exigirAdmin(req, res, next) {
  if (req.user?.perfil !== 'admin')
    return res.status(403).json({ erro: 'Requer perfil admin' });
  next();
}

// GET /api/caixa — saldo + movimentos recentes
router.get('/', autenticar, async (req, res) => {
  try {
    const { limit: lim, negocio_id, data_inicio, data_fim } = req.query;

    let sql = `SELECT cm.*, n.nome AS negocio_nome
               FROM caixa_movimentos cm
               LEFT JOIN negocios n ON n.id = cm.negocio_id
               WHERE 1=1`;
    const params = [];

    if (negocio_id)  { params.push(negocio_id);  sql += ` AND cm.negocio_id = $${params.length}`; }
    if (data_inicio) { params.push(data_inicio); sql += ` AND cm.data >= $${params.length}`; }
    if (data_fim)    { params.push(data_fim);    sql += ` AND cm.data <= $${params.length}`; }

    sql += ' ORDER BY cm.data DESC, cm.criado_em DESC';
    if (lim) { params.push(parseInt(lim)); sql += ` LIMIT $${params.length}`; }

    const { rows: movimentos } = await query(sql, params);

    // Saldo total
    const { rows: saldoRows } = await query(
      `SELECT
         COALESCE(SUM(CASE WHEN tipo = 'E' THEN valor ELSE -valor END), 0) AS saldo
       FROM caixa_movimentos`
    );

    res.json({
      saldo: parseFloat(saldoRows[0]?.saldo || 0),
      movimentos,
    });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// POST /api/caixa — registar movimento manual
router.post('/', autenticar, exigirAdmin, async (req, res) => {
  try {
    const { tipo, negocio_id, valor, descricao, data } = req.body;
    if (!tipo || !valor) return res.status(400).json({ erro: 'tipo e valor obrigatórios' });

    const { rows } = await query(
      `INSERT INTO caixa_movimentos (tipo, negocio_id, valor, descricao, data, criado_por)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [tipo, negocio_id || null, valor, descricao,
       data || new Date().toISOString().split('T')[0], req.user.id]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// DELETE /api/caixa/:id
router.delete('/:id', autenticar, exigirAdmin, async (req, res) => {
  try {
    await query('DELETE FROM caixa_movimentos WHERE id = $1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

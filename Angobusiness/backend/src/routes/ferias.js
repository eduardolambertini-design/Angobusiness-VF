const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

function exigirAdmin(req, res, next) {
  if (req.user?.perfil !== 'admin')
    return res.status(403).json({ erro: 'Requer perfil admin' });
  next();
}

// GET /api/ferias
router.get('/', autenticar, async (req, res) => {
  try {
    const { funcionario_id } = req.query;
    let sql = `SELECT fer.*, f.nome AS funcionario
               FROM ferias fer
               JOIN funcionarios f ON f.id = fer.funcionario_id
               WHERE 1=1`;
    const params = [];
    if (funcionario_id) {
      params.push(funcionario_id);
      sql += ` AND fer.funcionario_id = $${params.length}`;
    }
    sql += ' ORDER BY fer.data_inicio DESC';
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// POST /api/ferias
router.post('/', autenticar, exigirAdmin, async (req, res) => {
  try {
    const { funcionario_id, data_inicio, data_fim, estado, observacoes } = req.body;
    if (!funcionario_id || !data_inicio || !data_fim)
      return res.status(400).json({ erro: 'Campos obrigatórios em falta' });

    const { rows } = await query(
      `INSERT INTO ferias (funcionario_id, data_inicio, data_fim, estado, observacoes, aprovado_por)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [funcionario_id, data_inicio, data_fim, estado || 'Pendente', observacoes, req.user.id]
    );

    if (estado === 'Aprovado') {
      await query(
        "UPDATE funcionarios SET estado = 'Férias' WHERE id = $1",
        [funcionario_id]
      );
    }

    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// PUT /api/ferias/:id/aprovar
router.put('/:id/aprovar', autenticar, exigirAdmin, async (req, res) => {
  try {
    const { aprovado } = req.body;
    const estado = aprovado ? 'Aprovado' : 'Rejeitado';

    const { rows } = await query(
      `UPDATE ferias SET estado = $1, aprovado_por = $2
       WHERE id = $3 RETURNING funcionario_id`,
      [estado, req.user.id, req.params.id]
    );

    if (aprovado && rows.length) {
      await query(
        "UPDATE funcionarios SET estado = 'Férias' WHERE id = $1",
        [rows[0].funcionario_id]
      );
    }
    res.json({ sucesso: true, estado });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

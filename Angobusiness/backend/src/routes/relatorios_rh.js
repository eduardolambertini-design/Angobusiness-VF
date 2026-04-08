const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

function exigirAdmin(req, res, next) {
  if (req.user?.perfil !== 'admin')
    return res.status(403).json({ erro: 'Requer perfil admin' });
  next();
}

// GET /api/relatorios/rh/folha?mes=3&ano=2025
router.get('/folha', autenticar, exigirAdmin, async (req, res) => {
  try {
    const mes = req.query.mes || new Date().getMonth() + 1;
    const ano = req.query.ano || new Date().getFullYear();

    const { rows } = await query(
      `SELECT
         f.nome              AS funcionario,
         f.cargo,
         f.tipo_contrato,
         n.nome              AS negocio,
         ps.mes,
         ps.ano,
         ps.salario_bruto,
         ps.irt_calculado,
         ps.total_descontos,
         ps.salario_liquido,
         ps.pago,
         ps.data_pagamento,
         ps.metodo_pagamento
       FROM pagamentos_salariais ps
       JOIN funcionarios f ON f.id = ps.funcionario_id
       JOIN negocios n     ON n.id = ps.negocio_id
       WHERE ps.mes = $1 AND ps.ano = $2
       ORDER BY f.nome`,
      [mes, ano]
    );

    const totais = rows.reduce((a, r) => ({
      bruto:    a.bruto    + parseFloat(r.salario_bruto    || 0),
      irt:      a.irt      + parseFloat(r.irt_calculado    || 0),
      descontos:a.descontos+ parseFloat(r.total_descontos  || 0),
      liquido:  a.liquido  + parseFloat(r.salario_liquido  || 0),
    }), { bruto: 0, irt: 0, descontos: 0, liquido: 0 });

    res.json({ linhas: rows, totais });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/relatorios/rh/historico/:funcionario_id
router.get('/historico/:funcionario_id', autenticar, exigirAdmin, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT ps.mes, ps.ano, ps.salario_bruto, ps.irt_calculado,
              ps.total_descontos, ps.salario_liquido, ps.pago, ps.data_pagamento
       FROM pagamentos_salariais ps
       WHERE ps.funcionario_id = $1
       ORDER BY ps.ano DESC, ps.mes DESC`,
      [req.params.funcionario_id]
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/relatorios/rh/custo-mensal
router.get('/custo-mensal', autenticar, exigirAdmin, async (req, res) => {
  try {
    const { rows } = await query(`
      SELECT mes, ano,
             SUM(salario_bruto)   AS total_bruto,
             SUM(irt_calculado)   AS total_irt,
             SUM(salario_liquido) AS total_liquido,
             COUNT(*)             AS num_funcionarios
      FROM pagamentos_salariais
      GROUP BY mes, ano
      ORDER BY ano DESC, mes DESC
      LIMIT 12
    `);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

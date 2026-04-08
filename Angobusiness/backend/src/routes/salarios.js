const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

function exigirAdmin(req, res, next) {
  if (req.user?.perfil !== 'admin')
    return res.status(403).json({ erro: 'Requer perfil admin' });
  next();
}

// GET /api/salarios/resumo  — deve vir ANTES de /
router.get('/resumo', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM v_custos_salariais_negocio ORDER BY ano DESC, mes DESC'
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/salarios?mes=3&ano=2025
router.get('/', autenticar, async (req, res) => {
  try {
    const { mes, ano, negocio_id } = req.query;
    let sql = 'SELECT * FROM v_folha_salarial_mes WHERE 1=1';
    const params = [];
    if (mes)        { params.push(mes);        sql += ` AND mes = $${params.length}`; }
    if (ano)        { params.push(ano);        sql += ` AND ano = $${params.length}`; }
    if (negocio_id) { params.push(negocio_id); sql += ` AND negocio_id = $${params.length}`; }
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// POST /api/salarios/gerar
router.post('/gerar', autenticar, exigirAdmin, async (req, res) => {
  try {
    const { mes, ano } = req.body;
    if (!mes || !ano) return res.status(400).json({ erro: 'Mês e ano obrigatórios' });
    await query('CALL gerar_folha_salarial($1, $2)', [mes, ano]);
    const { rows } = await query(
      'SELECT * FROM v_folha_salarial_mes WHERE mes = $1 AND ano = $2',
      [mes, ano]
    );
    res.json({ gerados: rows.length, folha: rows });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// PUT /api/salarios/:id
router.put('/:id', autenticar, exigirAdmin, async (req, res) => {
  try {
    const {
      desconto_faltas, desconto_adiantamentos, desconto_penalizacoes,
      metodo_pagamento, pago, data_pagamento, observacoes
    } = req.body;

    // Fetch the full employee salary details to recalculate correctly
    const { rows: curr } = await query(
      `SELECT ps.*, f.salario_base, f.subsidio_alimentacao, f.subsidio_transporte,
              f.outros_subsidios, f.bonus, ps.ano
       FROM pagamentos_salariais ps
       JOIN funcionarios f ON f.id = ps.funcionario_id
       WHERE ps.id = $1`,
      [req.params.id]
    );
    if (!curr.length) return res.status(404).json({ erro: 'Registo não encontrado' });

    const c      = curr[0];
    const faltas = parseInt(desconto_faltas)          || 0;   // number of absence days
    const adiant = parseFloat(desconto_adiantamentos) || 0;
    const penal  = parseFloat(desconto_penalizacoes)  || 0;

    // Recalculate using the DB function with the updated discounts
    const { rows: calc } = await query(
      `SELECT * FROM calcular_salario_completo($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [c.salario_base, c.subsidio_alimentacao, c.subsidio_transporte,
       c.outros_subsidios, c.bonus, faltas, adiant, penal, c.ano]
    );
    const r = calc[0];

    await query(
      `UPDATE pagamentos_salariais
       SET desconto_faltas=$1, desconto_adiantamentos=$2, desconto_penalizacoes=$3,
           inss_trabalhador=$4, materia_colectavel=$5, irt_calculado=$6,
           salario_liquido=$7, inss_empresa=$8, total_agt=$9,
           metodo_pagamento=$10, pago=$11, data_pagamento=$12,
           observacoes=$13, actualizado_em=NOW()
       WHERE id=$14`,
      [r.desconto_faltas, adiant, penal,
       r.inss_trabalhador, r.materia_colectavel, r.irt,
       r.salario_liquido, r.inss_empresa, r.total_agt,
       metodo_pagamento, pago || false,
       pago ? (data_pagamento || new Date().toISOString().split('T')[0]) : null,
       observacoes, req.params.id]
    );
    res.json({
      sucesso: true,
      salario_liquido:   parseFloat(r.salario_liquido),
      irt_calculado:     parseFloat(r.irt),
      inss_trabalhador:  parseFloat(r.inss_trabalhador),
      total_agt:         parseFloat(r.total_agt),
    });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

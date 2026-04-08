const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

function exigirAdmin(req, res, next) {
  if (req.user?.perfil !== 'admin')
    return res.status(403).json({ erro: 'Requer perfil admin' });
  next();
}

// GET /api/irt/simular  — deve vir ANTES de /:id
// Suporta ?salario=&sub_alim=&sub_transp=&outros=&bonus=&ano=
router.get('/simular', autenticar, async (req, res) => {
  try {
    const salario   = parseFloat(req.query.salario)   || 0;
    const sub_alim  = parseFloat(req.query.sub_alim)  || 0;
    const sub_transp= parseFloat(req.query.sub_transp)|| 0;
    const outros    = parseFloat(req.query.outros)    || 0;
    const bonus     = parseFloat(req.query.bonus)     || 0;
    const ano       = parseInt(req.query.ano) || new Date().getFullYear();

    const { rows } = await query(
      'SELECT * FROM calcular_salario_completo($1,$2,$3,$4,$5,0,0,0,$6)',
      [salario, sub_alim, sub_transp, outros, bonus, ano]
    );
    const r = rows[0];
    res.json({
      salario_base:            salario,
      subsidio_alimentacao:    sub_alim,
      subsidio_transporte:     sub_transp,
      outros_subsidios:        outros,
      bonus,
      salario_bruto_total:     parseFloat(r.salario_bruto_total),
      salario_bruto_tributavel:parseFloat(r.salario_bruto_tributavel),
      inss_trabalhador:        parseFloat(r.inss_trabalhador),
      materia_colectavel:      parseFloat(r.materia_colectavel),
      irt_calculado:           parseFloat(r.irt),
      total_descontos:         parseFloat(r.total_descontos),
      salario_liquido:         parseFloat(r.salario_liquido),
      inss_empresa:            parseFloat(r.inss_empresa),
      total_agt:               parseFloat(r.total_agt),
      taxa_efectiva:           r.salario_bruto_tributavel > 0
        ? ((parseFloat(r.irt) / parseFloat(r.salario_bruto_tributavel)) * 100).toFixed(2)
        : '0.00',
    });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/irt
router.get('/', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM irt_tabela WHERE activo = TRUE ORDER BY escalao_min'
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// POST /api/irt
router.post('/', autenticar, exigirAdmin, async (req, res) => {
  try {
    const { escalao_min, escalao_max, taxa_percent, parcela_deducao, ano_vigencia } = req.body;
    const { rows } = await query(
      `INSERT INTO irt_tabela (escalao_min, escalao_max, taxa_percent, parcela_deducao, ano_vigencia)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [escalao_min, escalao_max, taxa_percent, parcela_deducao, ano_vigencia || 2025]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// PUT /api/irt/:id
router.put('/:id', autenticar, exigirAdmin, async (req, res) => {
  try {
    const { escalao_min, escalao_max, taxa_percent, parcela_deducao, ano_vigencia } = req.body;
    await query(
      `UPDATE irt_tabela
       SET escalao_min=$1, escalao_max=$2, taxa_percent=$3,
           parcela_deducao=$4, ano_vigencia=$5
       WHERE id=$6`,
      [escalao_min, escalao_max, taxa_percent, parcela_deducao, ano_vigencia, req.params.id]
    );
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// DELETE /api/irt/:id  (desactivar)
router.delete('/:id', autenticar, exigirAdmin, async (req, res) => {
  try {
    await query('UPDATE irt_tabela SET activo = FALSE WHERE id = $1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

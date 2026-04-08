const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

// ── GET /api/imoveis/stats ────────────────────────────────
router.get('/stats', autenticar, async (req, res) => {
  try {
    const { rows: im } = await query(`
      SELECT
        COUNT(*) AS total,
        COUNT(*) FILTER (WHERE estado='Disponível') AS disponiveis,
        COUNT(*) FILTER (WHERE estado='Arrendado')  AS arrendados,
        COUNT(*) FILTER (WHERE estado='Vendido')    AS vendidos
      FROM imov_imoveis WHERE activo=TRUE`);
    const { rows: rd } = await query(`
      SELECT COALESCE(SUM(valor),0) AS total_mes
      FROM imov_pagamentos_renda
      WHERE pago=TRUE
        AND EXTRACT(MONTH FROM data_pagamento)=EXTRACT(MONTH FROM NOW())
        AND EXTRACT(YEAR  FROM data_pagamento)=EXTRACT(YEAR  FROM NOW())`);
    const { rows: cm } = await query(`
      SELECT COALESCE(SUM(comissao),0) AS total_mes
      FROM imov_intermediacoes
      WHERE EXTRACT(MONTH FROM data)=EXTRACT(MONTH FROM NOW())
        AND EXTRACT(YEAR  FROM data)=EXTRACT(YEAR  FROM NOW())`);
    res.json({
      total:         parseInt(im[0].total),
      disponiveis:   parseInt(im[0].disponiveis),
      arrendados:    parseInt(im[0].arrendados),
      vendidos:      parseInt(im[0].vendidos),
      rendas_mes:    parseFloat(rd[0].total_mes),
      comissoes_mes: parseFloat(cm[0].total_mes),
    });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── CLIENTES ──────────────────────────────────────────────
// Específico antes de /:id
router.get('/clientes', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM imov_clientes WHERE activo=TRUE ORDER BY nome');
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.post('/clientes', autenticar, async (req, res) => {
  try {
    const { nome, telefone, email, tipo, bi, obs } = req.body;
    const { rows } = await query(
      `INSERT INTO imov_clientes (nome,telefone,email,tipo,bi,obs)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [nome, telefone, email, tipo||'Arrendatário', bi, obs]);
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.put('/clientes/:id', autenticar, async (req, res) => {
  try {
    const { nome, telefone, email, tipo, bi, obs } = req.body;
    await query(
      `UPDATE imov_clientes SET nome=$1,telefone=$2,email=$3,tipo=$4,bi=$5,obs=$6 WHERE id=$7`,
      [nome, telefone, email, tipo, bi, obs, req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.delete('/clientes/:id', autenticar, async (req, res) => {
  try {
    await query('UPDATE imov_clientes SET activo=FALSE WHERE id=$1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── CONTRATOS ─────────────────────────────────────────────
router.get('/contratos', autenticar, async (req, res) => {
  try {
    const { rows } = await query(`
      SELECT ct.*,
             ii.referencia, ii.tipo AS tipo_imovel, ii.morada,
             ic.nome AS cliente_nome
      FROM imov_contratos ct
      JOIN imov_imoveis  ii ON ii.id = ct.imovel_id
      JOIN imov_clientes ic ON ic.id = ct.cliente_id
      ORDER BY ct.criado_em DESC`);
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.post('/contratos', autenticar, async (req, res) => {
  try {
    const { imovel_id, cliente_id, tipo, data_inicio, data_fim,
            valor_mensal, valor_total, deposito, obs } = req.body;
    const { rows } = await query(
      `INSERT INTO imov_contratos
         (imovel_id,cliente_id,tipo,data_inicio,data_fim,valor_mensal,valor_total,deposito,obs)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [imovel_id, cliente_id, tipo||'Arrendamento', data_inicio, data_fim||null,
       valor_mensal||null, valor_total||null, deposito||0, obs]);
    // Actualizar estado do imóvel
    await query(
      'UPDATE imov_imoveis SET estado=$1,actualizado_em=NOW() WHERE id=$2',
      [tipo==='Venda'?'Vendido':'Arrendado', imovel_id]);
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.put('/contratos/:id', autenticar, async (req, res) => {
  try {
    const { estado, obs } = req.body;
    await query(
      'UPDATE imov_contratos SET estado=$1,obs=$2 WHERE id=$3',
      [estado, obs, req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── PAGAMENTOS DE RENDA ───────────────────────────────────
router.get('/pagamentos', autenticar, async (req, res) => {
  try {
    const { contrato_id, mes, ano } = req.query;
    let sql = `
      SELECT pr.*, ct.tipo, ct.valor_mensal,
             ii.morada, ic.nome AS cliente_nome
      FROM imov_pagamentos_renda pr
      JOIN imov_contratos ct ON ct.id = pr.contrato_id
      JOIN imov_imoveis   ii ON ii.id = ct.imovel_id
      JOIN imov_clientes  ic ON ic.id = ct.cliente_id
      WHERE 1=1`;
    const params = [];
    if (contrato_id) { params.push(contrato_id); sql += ` AND pr.contrato_id=$${params.length}`; }
    if (mes)         { params.push(mes);         sql += ` AND pr.mes=$${params.length}`; }
    if (ano)         { params.push(ano);         sql += ` AND pr.ano=$${params.length}`; }
    sql += ' ORDER BY pr.ano DESC, pr.mes DESC';
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.post('/pagamentos', autenticar, async (req, res) => {
  try {
    const { contrato_id, mes, ano, valor, data_pagamento, pago, metodo, obs } = req.body;
    const dt = data_pagamento || new Date().toISOString().split('T')[0];
    const { rows } = await query(
      `INSERT INTO imov_pagamentos_renda
         (contrato_id,mes,ano,valor,data_pagamento,pago,metodo,obs)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [contrato_id, mes, ano, valor, dt, pago||false, metodo, obs]);
    if (pago) {
      await query(
        `INSERT INTO caixa_movimentos (tipo,negocio_id,valor,descricao,data)
         SELECT 'E',n.id,$1,$2,$3 FROM negocios n
         WHERE n.nome ILIKE '%imóv%' OR n.nome ILIKE '%imov%' LIMIT 1`,
        [valor, `Renda ${mes}/${ano}`, dt]).catch(()=>{});
    }
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.put('/pagamentos/:id', autenticar, async (req, res) => {
  try {
    const { pago, data_pagamento, metodo, obs } = req.body;
    await query(
      `UPDATE imov_pagamentos_renda SET pago=$1,data_pagamento=$2,metodo=$3,obs=$4 WHERE id=$5`,
      [pago, data_pagamento, metodo, obs, req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── INTERMEDIAÇÕES ────────────────────────────────────────
router.get('/intermediacoes', autenticar, async (req, res) => {
  try {
    const { rows } = await query(`
      SELECT im.*, ii.referencia, ii.morada, ic.nome AS cliente_nome
      FROM imov_intermediacoes im
      LEFT JOIN imov_imoveis  ii ON ii.id = im.imovel_id
      LEFT JOIN imov_clientes ic ON ic.id = im.cliente_id
      ORDER BY im.data DESC`);
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.post('/intermediacoes', autenticar, async (req, res) => {
  try {
    const { imovel_id, cliente_id, tipo, valor_negocio, descricao, data, pago } = req.body;
    // Buscar taxa de comissão configurada
    const { rows: cfg } = await query(
      `SELECT taxa_percent FROM imov_config_comissoes
       WHERE tipo_negocio=$1 AND $2 >= valor_min
         AND ($2 <= valor_max OR valor_max IS NULL) AND activo=TRUE
       ORDER BY valor_min DESC LIMIT 1`,
      [tipo, valor_negocio]);
    const taxa = cfg.length > 0 ? parseFloat(cfg[0].taxa_percent) : 5;
    const comissao = Math.round(valor_negocio * (taxa / 100) * 100) / 100;
    const dt = data || new Date().toISOString().split('T')[0];
    const { rows } = await query(
      `INSERT INTO imov_intermediacoes
         (imovel_id,cliente_id,tipo,valor_negocio,taxa_percent,comissao,data,descricao,pago)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [imovel_id||null, cliente_id||null, tipo, valor_negocio, taxa, comissao, dt, descricao, pago||false]);
    if (pago) {
      await query(
        `INSERT INTO caixa_movimentos (tipo,negocio_id,valor,descricao,data)
         SELECT 'E',n.id,$1,$2,$3 FROM negocios n
         WHERE n.nome ILIKE '%imóv%' OR n.nome ILIKE '%imov%' LIMIT 1`,
        [comissao, `Comissão ${tipo} intermediação`, dt]).catch(()=>{});
    }
    res.status(201).json({ ...rows[0], taxa_aplicada: taxa, comissao_calculada: comissao });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.put('/intermediacoes/:id', autenticar, async (req, res) => {
  try {
    const { pago, descricao } = req.body;
    await query(
      'UPDATE imov_intermediacoes SET pago=$1,descricao=$2 WHERE id=$3',
      [pago, descricao, req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.delete('/intermediacoes/:id', autenticar, async (req, res) => {
  try {
    await query('DELETE FROM imov_intermediacoes WHERE id=$1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── CONFIG COMISSÕES ──────────────────────────────────────
router.get('/comissoes', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM imov_config_comissoes WHERE activo=TRUE ORDER BY tipo_negocio,valor_min');
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── IMÓVEIS CRUD (/ e /:id ao fundo para não conflituar) ─
router.get('/', autenticar, async (req, res) => {
  try {
    const { rows } = await query(`
      SELECT ii.*, ic.nome AS proprietario_nome
      FROM imov_imoveis ii
      LEFT JOIN imov_clientes ic ON ic.id = ii.proprietario_id
      WHERE ii.activo=TRUE ORDER BY ii.criado_em DESC`);
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.post('/', autenticar, async (req, res) => {
  try {
    const { referencia, tipo, descricao, morada, zona, area_m2,
            num_quartos, num_casas_banho, valor_venda, valor_renda_mes,
            estado, proprietario_id, obs } = req.body;
    const { rows } = await query(
      `INSERT INTO imov_imoveis
         (referencia,tipo,descricao,morada,zona,area_m2,num_quartos,num_casas_banho,
          valor_venda,valor_renda_mes,estado,proprietario_id,obs)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [referencia, tipo, descricao, morada, zona, area_m2||null,
       num_quartos||0, num_casas_banho||0, valor_venda||null, valor_renda_mes||null,
       estado||'Disponível', proprietario_id||null, obs]);
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.put('/:id', autenticar, async (req, res) => {
  try {
    const { referencia, tipo, descricao, morada, zona, area_m2,
            num_quartos, num_casas_banho, valor_venda, valor_renda_mes,
            estado, proprietario_id, obs } = req.body;
    await query(
      `UPDATE imov_imoveis
       SET referencia=$1,tipo=$2,descricao=$3,morada=$4,zona=$5,area_m2=$6,
           num_quartos=$7,num_casas_banho=$8,valor_venda=$9,valor_renda_mes=$10,
           estado=$11,proprietario_id=$12,obs=$13,actualizado_em=NOW()
       WHERE id=$14`,
      [referencia, tipo, descricao, morada, zona, area_m2,
       num_quartos, num_casas_banho, valor_venda, valor_renda_mes,
       estado, proprietario_id, obs, req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.delete('/:id', autenticar, async (req, res) => {
  try {
    await query('UPDATE imov_imoveis SET activo=FALSE WHERE id=$1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

module.exports = router;

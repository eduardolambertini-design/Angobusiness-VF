const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

// ── GET /api/marmitas/stats ───────────────────────────────
router.get('/stats', autenticar, async (req, res) => {
  try {
    const now = new Date();
    const mes = now.getMonth() + 1;
    const ano = now.getFullYear();
    const { rows: kpi } = await query('SELECT * FROM fn_mar_kpis($1,$2)', [mes, ano]);
    const { rows: inv } = await query(`
      SELECT COUNT(*) AS total,
             COUNT(*) FILTER (WHERE stock<=stock_min) AS baixo_stock
      FROM mar_inventario WHERE activo=TRUE`);
    const { rows: pr } = await query(
      'SELECT COUNT(*) AS total FROM mar_pratos WHERE activo=TRUE');
    res.json({
      ...(kpi[0] || {}),
      total_inventario: parseInt(inv[0].total),
      baixo_stock:      parseInt(inv[0].baixo_stock),
      total_pratos:     parseInt(pr[0].total),
    });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── GET /api/marmitas/kpis?mes=&ano= ─────────────────────
router.get('/kpis', autenticar, async (req, res) => {
  try {
    const mes = parseInt(req.query.mes) || new Date().getMonth() + 1;
    const ano = parseInt(req.query.ano) || new Date().getFullYear();
    const { rows } = await query('SELECT * FROM fn_mar_kpis($1,$2)', [mes, ano]);
    res.json(rows[0] || {});
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── PRATOS ────────────────────────────────────────────────
router.get('/pratos', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM v_mar_custo_prato ORDER BY categoria, prato_nome');
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.post('/pratos', autenticar, async (req, res) => {
  try {
    const { nome, descricao, preco_venda, porcoes, categoria } = req.body;
    const { rows } = await query(
      `INSERT INTO mar_pratos (nome,descricao,preco_venda,porcoes,categoria)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [nome, descricao, preco_venda, porcoes||1, categoria||'Principal']);
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.put('/pratos/:id', autenticar, async (req, res) => {
  try {
    const { nome, descricao, preco_venda, porcoes, categoria } = req.body;
    await query(
      `UPDATE mar_pratos SET nome=$1,descricao=$2,preco_venda=$3,porcoes=$4,categoria=$5 WHERE id=$6`,
      [nome, descricao, preco_venda, porcoes, categoria, req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.delete('/pratos/:id', autenticar, async (req, res) => {
  try {
    await query('UPDATE mar_pratos SET activo=FALSE WHERE id=$1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── INVENTÁRIO ────────────────────────────────────────────
router.get('/inventario', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM mar_inventario WHERE activo=TRUE ORDER BY categoria, nome');
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.post('/inventario', autenticar, async (req, res) => {
  try {
    const { nome, unidade, preco_unit, stock, stock_min, categoria } = req.body;
    const { rows } = await query(
      `INSERT INTO mar_inventario (nome,unidade,preco_unit,stock,stock_min,categoria)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [nome, unidade||'kg', preco_unit, stock||0, stock_min||1, categoria||'Outros']);
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.put('/inventario/:id', autenticar, async (req, res) => {
  try {
    const { nome, unidade, preco_unit, stock, stock_min, categoria } = req.body;
    await query(
      `UPDATE mar_inventario
       SET nome=$1,unidade=$2,preco_unit=$3,stock=$4,stock_min=$5,categoria=$6,actualizado_em=NOW()
       WHERE id=$7`,
      [nome, unidade, preco_unit, stock, stock_min, categoria, req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.delete('/inventario/:id', autenticar, async (req, res) => {
  try {
    await query('UPDATE mar_inventario SET activo=FALSE WHERE id=$1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── COMPRAS ───────────────────────────────────────────────
router.get('/compras', autenticar, async (req, res) => {
  try {
    const { mes, ano } = req.query;
    let sql = `
      SELECT c.*, i.nome AS produto_nome, i.unidade
      FROM mar_compras c
      JOIN mar_inventario i ON i.id = c.inventario_id WHERE 1=1`;
    const params = [];
    if (mes && ano) {
      params.push(mes, ano);
      sql += ` AND EXTRACT(MONTH FROM c.data)=$${params.length-1}
               AND EXTRACT(YEAR  FROM c.data)=$${params.length}`;
    }
    sql += ' ORDER BY c.data DESC';
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.post('/compras', autenticar, async (req, res) => {
  try {
    const { inventario_id, quantidade, preco_unit, data, fornecedor, obs } = req.body;
    const total = quantidade * preco_unit;
    const dt = data || new Date().toISOString().split('T')[0];
    const { rows } = await query(
      `INSERT INTO mar_compras (inventario_id,quantidade,preco_unit,total,data,fornecedor,obs)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [inventario_id, quantidade, preco_unit, total, dt, fornecedor, obs]);
    // Trigger actualiza stock automaticamente
    await query(
      `INSERT INTO caixa_movimentos (tipo,negocio_id,valor,descricao,data)
       SELECT 'S',n.id,$1,$2,$3 FROM negocios n WHERE n.nome ILIKE '%marmit%' LIMIT 1`,
      [total, `Compra inventário — ${fornecedor||'Fornecedor'}`, dt]).catch(()=>{});
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.delete('/compras/:id', autenticar, async (req, res) => {
  try {
    const { rows: c } = await query('SELECT * FROM mar_compras WHERE id=$1', [req.params.id]);
    if (c.length) {
      await query(
        'UPDATE mar_inventario SET stock=stock-$1,actualizado_em=NOW() WHERE id=$2',
        [c[0].quantidade, c[0].inventario_id]);
    }
    await query('DELETE FROM mar_compras WHERE id=$1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── VENDAS ────────────────────────────────────────────────
router.get('/vendas', autenticar, async (req, res) => {
  try {
    const { mes, ano } = req.query;
    let sql = `
      SELECT v.*, p.nome AS prato_nome
      FROM mar_vendas v JOIN mar_pratos p ON p.id = v.prato_id WHERE 1=1`;
    const params = [];
    if (mes && ano) {
      params.push(mes, ano);
      sql += ` AND EXTRACT(MONTH FROM v.data)=$${params.length-1}
               AND EXTRACT(YEAR  FROM v.data)=$${params.length}`;
    }
    sql += ' ORDER BY v.data DESC';
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.post('/vendas', autenticar, async (req, res) => {
  try {
    const { prato_id, data, quantidade, preco_unit, cliente, metodo_pagamento } = req.body;
    const total = quantidade * preco_unit;
    const dt = data || new Date().toISOString().split('T')[0];
    const { rows } = await query(
      `INSERT INTO mar_vendas (prato_id,data,quantidade,preco_unit,total,cliente,metodo_pagamento)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [prato_id, dt, quantidade, preco_unit, total, cliente, metodo_pagamento||'Numerário']);
    await query(
      `INSERT INTO caixa_movimentos (tipo,negocio_id,valor,descricao,data)
       SELECT 'E',n.id,$1,$2,$3 FROM negocios n WHERE n.nome ILIKE '%marmit%' LIMIT 1`,
      [total, `Venda marmitas — ${quantidade}un`, dt]).catch(()=>{});
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.delete('/vendas/:id', autenticar, async (req, res) => {
  try {
    await query('DELETE FROM mar_vendas WHERE id=$1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── CUSTOS FIXOS ──────────────────────────────────────────
router.get('/custos-fixos', autenticar, async (req, res) => {
  try {
    const now = new Date();
    const mes = parseInt(req.query.mes) || now.getMonth() + 1;
    const ano = parseInt(req.query.ano) || now.getFullYear();
    const { rows } = await query(
      'SELECT * FROM mar_custos_fixos WHERE mes=$1 AND ano=$2 ORDER BY criado_em DESC',
      [mes, ano]);
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.post('/custos-fixos', autenticar, async (req, res) => {
  try {
    const { descricao, valor, mes, ano, categoria } = req.body;
    const { rows } = await query(
      `INSERT INTO mar_custos_fixos (descricao,valor,mes,ano,categoria)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [descricao, valor, mes, ano, categoria||'Operacional']);
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.delete('/custos-fixos/:id', autenticar, async (req, res) => {
  try {
    await query('DELETE FROM mar_custos_fixos WHERE id=$1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

module.exports = router;

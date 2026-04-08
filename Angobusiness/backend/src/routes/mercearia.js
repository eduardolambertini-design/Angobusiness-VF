const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

// ── GET /api/mercearia/stats ──────────────────────────────
router.get('/stats', autenticar, async (req, res) => {
  try {
    const now = new Date();
    const mes = now.getMonth() + 1;
    const ano = now.getFullYear();
    const { rows: v } = await query(`
      SELECT COALESCE(SUM(total),0) AS receita_mes
      FROM merc_vendas WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`, [mes, ano]);
    const { rows: c } = await query(`
      SELECT COALESCE(SUM(total),0) AS custo_mes
      FROM merc_entradas_stock WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`, [mes, ano]);
    const { rows: p } = await query(
      `SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE stock<=stock_min) AS baixo_stock FROM merc_produtos WHERE activo=TRUE`);
    res.json({
      receita_mes:    parseFloat(v[0].receita_mes),
      custo_mes:      parseFloat(c[0].custo_mes),
      lucro_mes:      parseFloat(v[0].receita_mes) - parseFloat(c[0].custo_mes),
      total_produtos: parseInt(p[0].total),
      baixo_stock:    parseInt(p[0].baixo_stock),
    });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── PRODUTOS ──────────────────────────────────────────────
router.get('/produtos', autenticar, async (req, res) => {
  try {
    const { rows } = await query('SELECT * FROM v_merc_margens ORDER BY categoria, nome');
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.post('/produtos', autenticar, async (req, res) => {
  try {
    const { nome, unidade, categoria, preco_compra, preco_venda, stock, stock_min } = req.body;
    const { rows } = await query(
      `INSERT INTO merc_produtos (nome,unidade,categoria,preco_compra,preco_venda,stock,stock_min)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [nome, unidade||'un', categoria||'Geral', preco_compra, preco_venda, stock||0, stock_min||5]);
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.put('/produtos/:id', autenticar, async (req, res) => {
  try {
    const { nome, unidade, categoria, preco_compra, preco_venda, stock, stock_min } = req.body;
    await query(
      `UPDATE merc_produtos SET nome=$1,unidade=$2,categoria=$3,preco_compra=$4,preco_venda=$5,stock=$6,stock_min=$7,actualizado_em=NOW() WHERE id=$8`,
      [nome, unidade, categoria, preco_compra, preco_venda, stock, stock_min, req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.delete('/produtos/:id', autenticar, async (req, res) => {
  try {
    await query('UPDATE merc_produtos SET activo=FALSE WHERE id=$1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── ENTRADAS DE STOCK ──────────────────────────────────────
router.get('/entradas-stock', autenticar, async (req, res) => {
  try {
    const { mes, ano } = req.query;
    let sql = `SELECT e.*, p.nome AS produto_nome, p.unidade
               FROM merc_entradas_stock e JOIN merc_produtos p ON p.id=e.produto_id WHERE 1=1`;
    const params = [];
    if (mes && ano) {
      params.push(mes, ano);
      sql += ` AND EXTRACT(MONTH FROM e.data)=$${params.length-1} AND EXTRACT(YEAR FROM e.data)=$${params.length}`;
    }
    sql += ' ORDER BY e.data DESC';
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.post('/entradas-stock', autenticar, async (req, res) => {
  try {
    const { produto_id, quantidade, preco_unit, data, fornecedor } = req.body;
    const total = quantidade * preco_unit;
    const dt = data || new Date().toISOString().split('T')[0];
    const { rows } = await query(
      `INSERT INTO merc_entradas_stock (produto_id,quantidade,preco_unit,total,data,fornecedor)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [produto_id, quantidade, preco_unit, total, dt, fornecedor]);
    await query(
      `INSERT INTO caixa_movimentos (tipo,negocio_id,valor,descricao,data)
       SELECT 'S',n.id,$1,$2,$3 FROM negocios n WHERE n.tipo_actividade='mercearia' LIMIT 1`,
      [total, `Compra stock — ${fornecedor||'Fornecedor'}`, dt]).catch(()=>{});
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.delete('/entradas-stock/:id', autenticar, async (req, res) => {
  try {
    const { rows: e } = await query('SELECT * FROM merc_entradas_stock WHERE id=$1', [req.params.id]);
    if (e.length) {
      await query('UPDATE merc_produtos SET stock=stock-$1,actualizado_em=NOW() WHERE id=$2',
        [e[0].quantidade, e[0].produto_id]);
    }
    await query('DELETE FROM merc_entradas_stock WHERE id=$1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── VENDAS ────────────────────────────────────────────────
router.get('/vendas', autenticar, async (req, res) => {
  try {
    const { mes, ano } = req.query;
    let sql = `SELECT * FROM merc_vendas WHERE 1=1`;
    const params = [];
    if (mes && ano) {
      params.push(mes, ano);
      sql += ` AND EXTRACT(MONTH FROM data)=$${params.length-1} AND EXTRACT(YEAR FROM data)=$${params.length}`;
    }
    sql += ' ORDER BY data DESC';
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.get('/vendas/:id/items', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT vi.*, p.nome AS produto_nome FROM merc_venda_items vi
       JOIN merc_produtos p ON p.id=vi.produto_id WHERE vi.venda_id=$1`, [req.params.id]);
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.post('/vendas', autenticar, async (req, res) => {
  try {
    const { data, cliente, metodo_pagamento, items } = req.body;
    const dt = data || new Date().toISOString().split('T')[0];
    const total = (items||[]).reduce((s, i) => s + i.quantidade * i.preco_unit, 0);
    const { rows } = await query(
      `INSERT INTO merc_vendas (data,cliente,total,metodo_pagamento) VALUES ($1,$2,$3,$4) RETURNING *`,
      [dt, cliente, total, metodo_pagamento||'Numerário']);
    const vendaId = rows[0].id;
    for (const item of (items||[])) {
      const subtotal = item.quantidade * item.preco_unit;
      await query(
        `INSERT INTO merc_venda_items (venda_id,produto_id,quantidade,preco_unit,subtotal) VALUES ($1,$2,$3,$4,$5)`,
        [vendaId, item.produto_id, item.quantidade, item.preco_unit, subtotal]);
    }
    await query(
      `INSERT INTO caixa_movimentos (tipo,negocio_id,valor,descricao,data)
       SELECT 'E',n.id,$1,$2,$3 FROM negocios n WHERE n.tipo_actividade='mercearia' LIMIT 1`,
      [total, `Venda mercearia — ${(items||[]).length} artigos`, dt]).catch(()=>{});
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.delete('/vendas/:id', autenticar, async (req, res) => {
  try {
    const { rows: items } = await query('SELECT * FROM merc_venda_items WHERE venda_id=$1', [req.params.id]);
    for (const item of items) {
      await query('UPDATE merc_produtos SET stock=stock+$1,actualizado_em=NOW() WHERE id=$2',
        [item.quantidade, item.produto_id]);
    }
    await query('DELETE FROM merc_vendas WHERE id=$1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── MARGENS ───────────────────────────────────────────────
router.get('/margens', autenticar, async (req, res) => {
  try {
    const { rows } = await query('SELECT * FROM v_merc_margens ORDER BY categoria, nome');
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

module.exports = router;

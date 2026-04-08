const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

// ── STATS ────────────────────────────────────────────────────
router.get('/stats', autenticar, async (req, res) => {
  try {
    const { rows } = await query('SELECT * FROM v_roupas_stats');
    const s = rows[0] || { receita: 0, custo: 0, num_produtos: 0, total_vendido: 0, stock_baixo: 0 };
    const receita = parseFloat(s.receita);
    const custo   = parseFloat(s.custo);
    res.json({
      receita,
      custo,
      lucro:   receita - custo,
      margem:  receita > 0 ? ((receita - custo) / receita * 100).toFixed(1) : 0,
      num_produtos:  parseInt(s.num_produtos),
      total_vendido: parseInt(s.total_vendido),
      stock_baixo:   parseInt(s.stock_baixo),
    });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// ── PRODUTOS ─────────────────────────────────────────────────
router.get('/', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM roupas_produtos WHERE activo = TRUE ORDER BY nome'
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.post('/', autenticar, async (req, res) => {
  try {
    const { nome, tamanhos, cores, p_compra, p_venda, stock, stock_min, meta_vendas } = req.body;
    if (!nome) return res.status(400).json({ erro: 'Nome obrigatório' });
    const { rows } = await query(
      `INSERT INTO roupas_produtos (nome, tamanhos, cores, p_compra, p_venda, stock, stock_min, meta_vendas)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [nome, tamanhos, cores, p_compra || 0, p_venda || 0,
       stock || 0, stock_min || 5, meta_vendas || 0]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.put('/:id', autenticar, async (req, res) => {
  try {
    const { nome, tamanhos, cores, p_compra, p_venda, stock, stock_min, meta_vendas } = req.body;
    await query(
      `UPDATE roupas_produtos
       SET nome=$1, tamanhos=$2, cores=$3, p_compra=$4, p_venda=$5,
           stock=$6, stock_min=$7, meta_vendas=$8
       WHERE id=$9`,
      [nome, tamanhos, cores, p_compra || 0, p_venda || 0,
       stock || 0, stock_min || 5, meta_vendas || 0, req.params.id]
    );
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.delete('/:id', autenticar, async (req, res) => {
  try {
    await query('UPDATE roupas_produtos SET activo = FALSE WHERE id = $1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// ── VENDAS ───────────────────────────────────────────────────
router.get('/vendas', autenticar, async (req, res) => {
  try {
    const { produto_id } = req.query;
    let sql = `SELECT rv.*, rp.nome AS produto_nome, rp.p_compra
               FROM roupas_vendas rv
               JOIN roupas_produtos rp ON rp.id = rv.produto_id
               WHERE rp.activo = TRUE`;
    const params = [];
    if (produto_id) { params.push(produto_id); sql += ` AND rv.produto_id = $${params.length}`; }
    sql += ' ORDER BY rv.data DESC';
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.post('/vendas', autenticar, async (req, res) => {
  try {
    const { produto_id, qtd, preco, data } = req.body;
    if (!produto_id) return res.status(400).json({ erro: 'produto_id obrigatório' });

    // Verificar stock disponível
    const { rows: pRows } = await query(
      'SELECT stock, nome FROM roupas_produtos WHERE id = $1', [produto_id]
    );
    if (!pRows.length) return res.status(404).json({ erro: 'Produto não encontrado' });
    if (pRows[0].stock < (qtd || 1))
      return res.status(400).json({ erro: `Stock insuficiente. Disponível: ${pRows[0].stock}` });

    const { rows } = await query(
      `INSERT INTO roupas_vendas (produto_id, qtd, preco, data)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [produto_id, qtd || 1, preco, data || new Date().toISOString().split('T')[0]]
    );

    // Decrementar stock
    await query(
      'UPDATE roupas_produtos SET stock = stock - $1 WHERE id = $2',
      [qtd || 1, produto_id]
    );

    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.put('/vendas/:id', autenticar, async (req, res) => {
  try {
    const { qtd, preco, data } = req.body;
    await query(
      `UPDATE roupas_vendas SET qtd=$1, preco=$2, data=$3 WHERE id=$4`,
      [qtd, preco, data, req.params.id]
    );
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.delete('/vendas/:id', autenticar, async (req, res) => {
  try {
    // Reverter stock antes de apagar
    const { rows } = await query(
      'SELECT produto_id, qtd FROM roupas_vendas WHERE id = $1', [req.params.id]
    );
    if (rows.length) {
      await query(
        'UPDATE roupas_produtos SET stock = stock + $1 WHERE id = $2',
        [rows[0].qtd, rows[0].produto_id]
      );
    }
    await query('DELETE FROM roupas_vendas WHERE id = $1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

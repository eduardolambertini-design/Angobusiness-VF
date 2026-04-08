const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

// ── STATS ────────────────────────────────────────────────────
router.get('/stats', autenticar, async (req, res) => {
  try {
    const { rows } = await query('SELECT * FROM v_doces_stats');
    const s = rows[0] || { receita: 0, custo: 0, num_receitas: 0, total_vendido: 0 };
    const receita = parseFloat(s.receita);
    const custo   = parseFloat(s.custo);
    res.json({
      receita,
      custo,
      lucro:   receita - custo,
      margem:  receita > 0 ? ((receita - custo) / receita * 100).toFixed(1) : 0,
      num_receitas:  parseInt(s.num_receitas),
      total_vendido: parseInt(s.total_vendido),
    });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// ── RECEITAS ─────────────────────────────────────────────────
router.get('/', autenticar, async (req, res) => {
  try {
    const { rows: receitas } = await query(
      'SELECT * FROM doces_receitas WHERE activo = TRUE ORDER BY nome'
    );
    for (const r of receitas) {
      const { rows: ing } = await query(
        'SELECT * FROM doces_ingredientes WHERE receita_id = $1 ORDER BY id', [r.id]
      );
      const { rows: prod } = await query(
        'SELECT * FROM doces_producoes WHERE receita_id = $1 ORDER BY data DESC', [r.id]
      );
      r.ingredientes = ing;
      r.producoes    = prod;
    }
    res.json(receitas);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.post('/', autenticar, async (req, res) => {
  try {
    const { nome, categoria, preco, rendimento, meta_vendas, ingredientes } = req.body;
    if (!nome) return res.status(400).json({ erro: 'Nome obrigatório' });

    const { rows } = await query(
      `INSERT INTO doces_receitas (nome, categoria, preco, rendimento, meta_vendas)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [nome, categoria || 'Doce', preco || 0, rendimento || 1, meta_vendas || 0]
    );
    const receita = rows[0];

    if (ingredientes?.length) {
      for (const i of ingredientes) {
        await query(
          `INSERT INTO doces_ingredientes (receita_id, nome, qtd, unidade, preco_unit)
           VALUES ($1, $2, $3, $4, $5)`,
          [receita.id, i.nome, i.qtd, i.unidade || 'kg', i.preco_unit || i.precoUnit || 0]
        );
      }
    }
    res.status(201).json(receita);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.put('/:id', autenticar, async (req, res) => {
  try {
    const { nome, categoria, preco, rendimento, meta_vendas, ingredientes } = req.body;
    await query(
      `UPDATE doces_receitas SET nome=$1, categoria=$2, preco=$3, rendimento=$4, meta_vendas=$5 WHERE id=$6`,
      [nome, categoria || 'Doce', preco, rendimento || 1, meta_vendas || 0, req.params.id]
    );

    if (ingredientes !== undefined) {
      await query('DELETE FROM doces_ingredientes WHERE receita_id = $1', [req.params.id]);
      for (const i of ingredientes) {
        await query(
          `INSERT INTO doces_ingredientes (receita_id, nome, qtd, unidade, preco_unit)
           VALUES ($1, $2, $3, $4, $5)`,
          [req.params.id, i.nome, i.qtd, i.unidade || 'kg', i.preco_unit || i.precoUnit || 0]
        );
      }
    }
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.delete('/:id', autenticar, async (req, res) => {
  try {
    await query('UPDATE doces_receitas SET activo = FALSE WHERE id = $1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// ── PRODUÇÕES ────────────────────────────────────────────────
router.get('/producoes', autenticar, async (req, res) => {
  try {
    const { receita_id } = req.query;
    let sql = `SELECT dp.*, dr.nome AS receita_nome, dr.preco AS receita_preco, dr.rendimento
               FROM doces_producoes dp
               JOIN doces_receitas dr ON dr.id = dp.receita_id
               WHERE dr.activo = TRUE`;
    const params = [];
    if (receita_id) { params.push(receita_id); sql += ` AND dp.receita_id = $${params.length}`; }
    sql += ' ORDER BY dp.data DESC';
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.post('/producoes', autenticar, async (req, res) => {
  try {
    const { receita_id, data, qtd_produzida, qtd_vendida } = req.body;
    if (!receita_id) return res.status(400).json({ erro: 'receita_id obrigatório' });
    const { rows } = await query(
      `INSERT INTO doces_producoes (receita_id, data, qtd_produzida, qtd_vendida)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [receita_id, data || new Date().toISOString().split('T')[0],
       qtd_produzida || 0, qtd_vendida || 0]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.put('/producoes/:id', autenticar, async (req, res) => {
  try {
    const { data, qtd_produzida, qtd_vendida } = req.body;
    await query(
      `UPDATE doces_producoes SET data=$1, qtd_produzida=$2, qtd_vendida=$3 WHERE id=$4`,
      [data, qtd_produzida, qtd_vendida, req.params.id]
    );
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.delete('/producoes/:id', autenticar, async (req, res) => {
  try {
    await query('DELETE FROM doces_producoes WHERE id = $1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

// ── STATS ────────────────────────────────────────────────────
router.get('/stats', autenticar, async (req, res) => {
  try {
    const { rows } = await query('SELECT * FROM v_gelados_stats');
    const s = rows[0] || { receita: 0, custo: 0, num_sabores: 0, total_vendido: 0 };
    const receita = parseFloat(s.receita);
    const custo   = parseFloat(s.custo);
    res.json({
      receita,
      custo,
      lucro:   receita - custo,
      margem:  receita > 0 ? ((receita - custo) / receita * 100).toFixed(1) : 0,
      num_sabores:   parseInt(s.num_sabores),
      total_vendido: parseInt(s.total_vendido),
    });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// ── SABORES ──────────────────────────────────────────────────
router.get('/', autenticar, async (req, res) => {
  try {
    const { rows: sabores } = await query(
      'SELECT * FROM gelados_sabores WHERE activo = TRUE ORDER BY nome'
    );
    // Buscar ingredientes e producoes para cada sabor
    for (const s of sabores) {
      const { rows: ing } = await query(
        'SELECT * FROM gelados_ingredientes WHERE sabor_id = $1 ORDER BY id', [s.id]
      );
      const { rows: prod } = await query(
        'SELECT * FROM gelados_producoes WHERE sabor_id = $1 ORDER BY data DESC', [s.id]
      );
      s.ingredientes = ing;
      s.producoes    = prod;
    }
    res.json(sabores);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.post('/', autenticar, async (req, res) => {
  try {
    const { nome, preco, meta_vendas, ingredientes } = req.body;
    if (!nome) return res.status(400).json({ erro: 'Nome obrigatório' });

    const { rows } = await query(
      `INSERT INTO gelados_sabores (nome, preco, meta_vendas)
       VALUES ($1, $2, $3) RETURNING *`,
      [nome, preco || 0, meta_vendas || 0]
    );
    const sabor = rows[0];

    if (ingredientes?.length) {
      for (const i of ingredientes) {
        await query(
          `INSERT INTO gelados_ingredientes (sabor_id, nome, qtd, unidade, preco_unit)
           VALUES ($1, $2, $3, $4, $5)`,
          [sabor.id, i.nome, i.qtd, i.unidade || 'kg', i.preco_unit || i.precoUnit || 0]
        );
      }
    }
    res.status(201).json(sabor);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.put('/:id', autenticar, async (req, res) => {
  try {
    const { nome, preco, meta_vendas, ingredientes } = req.body;
    await query(
      `UPDATE gelados_sabores SET nome=$1, preco=$2, meta_vendas=$3 WHERE id=$4`,
      [nome, preco, meta_vendas || 0, req.params.id]
    );

    if (ingredientes !== undefined) {
      await query('DELETE FROM gelados_ingredientes WHERE sabor_id = $1', [req.params.id]);
      for (const i of ingredientes) {
        await query(
          `INSERT INTO gelados_ingredientes (sabor_id, nome, qtd, unidade, preco_unit)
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
    await query('UPDATE gelados_sabores SET activo = FALSE WHERE id = $1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// ── PRODUÇÕES ────────────────────────────────────────────────
router.get('/producoes', autenticar, async (req, res) => {
  try {
    const { sabor_id } = req.query;
    let sql = `SELECT gp.*, gs.nome AS sabor_nome, gs.preco AS sabor_preco
               FROM gelados_producoes gp
               JOIN gelados_sabores gs ON gs.id = gp.sabor_id
               WHERE gs.activo = TRUE`;
    const params = [];
    if (sabor_id) { params.push(sabor_id); sql += ` AND gp.sabor_id = $${params.length}`; }
    sql += ' ORDER BY gp.data DESC';
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.post('/producoes', autenticar, async (req, res) => {
  try {
    const { sabor_id, data, qtd_produzida, qtd_vendida } = req.body;
    if (!sabor_id) return res.status(400).json({ erro: 'sabor_id obrigatório' });
    const { rows } = await query(
      `INSERT INTO gelados_producoes (sabor_id, data, qtd_produzida, qtd_vendida)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [sabor_id, data || new Date().toISOString().split('T')[0],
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
      `UPDATE gelados_producoes SET data=$1, qtd_produzida=$2, qtd_vendida=$3 WHERE id=$4`,
      [data, qtd_produzida, qtd_vendida, req.params.id]
    );
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.delete('/producoes/:id', autenticar, async (req, res) => {
  try {
    await query('DELETE FROM gelados_producoes WHERE id = $1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

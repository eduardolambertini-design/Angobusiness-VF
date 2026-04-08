const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

// ── STATS ────────────────────────────────────────────────────
router.get('/stats', autenticar, async (req, res) => {
  try {
    const { rows } = await query('SELECT * FROM v_creche_stats');
    const s = rows[0] || { receita: 0, custo_despesas: 0, num_criancas: 0, mensalidades_pendentes: 0 };
    const receita = parseFloat(s.receita);
    const custo   = parseFloat(s.custo_despesas);
    res.json({
      receita,
      custo,
      lucro:                  receita - custo,
      margem:                 receita > 0 ? ((receita - custo) / receita * 100).toFixed(1) : 0,
      num_criancas:           parseInt(s.num_criancas),
      mensalidades_pendentes: parseInt(s.mensalidades_pendentes),
    });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// ── PACOTES ──────────────────────────────────────────────────
router.get('/pacotes', autenticar, async (req, res) => {
  try {
    const { rows } = await query('SELECT * FROM creche_pacotes ORDER BY id');
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.put('/pacotes/:id', autenticar, async (req, res) => {
  try {
    const { nome, descricao, preco } = req.body;
    await query(
      'UPDATE creche_pacotes SET nome=$1, descricao=$2, preco=$3 WHERE id=$4',
      [nome, descricao, preco || 0, req.params.id]
    );
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// ── CRIANÇAS ─────────────────────────────────────────────────
router.get('/', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT cc.*, cp.nome AS pacote_nome
       FROM creche_criancas cc
       LEFT JOIN creche_pacotes cp ON cp.id = cc.pacote_id
       WHERE cc.activo = TRUE
       ORDER BY cc.nome`
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.post('/', autenticar, async (req, res) => {
  try {
    const { nome, data_nasc, responsavel, pacote_id, mensalidade, pago } = req.body;
    if (!nome) return res.status(400).json({ erro: 'Nome obrigatório' });
    const { rows } = await query(
      `INSERT INTO creche_criancas (nome, data_nasc, responsavel, pacote_id, mensalidade, pago)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [nome, data_nasc, responsavel, pacote_id || null, mensalidade || 0, pago || false]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.put('/:id', autenticar, async (req, res) => {
  try {
    const { nome, data_nasc, responsavel, pacote_id, mensalidade, pago } = req.body;
    await query(
      `UPDATE creche_criancas
       SET nome=$1, data_nasc=$2, responsavel=$3, pacote_id=$4, mensalidade=$5, pago=$6
       WHERE id=$7`,
      [nome, data_nasc, responsavel, pacote_id || null, mensalidade || 0, pago || false, req.params.id]
    );
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.delete('/:id', autenticar, async (req, res) => {
  try {
    await query('UPDATE creche_criancas SET activo = FALSE WHERE id = $1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// ── DESPESAS ─────────────────────────────────────────────────
router.get('/despesas', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM creche_despesas ORDER BY data DESC'
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.post('/despesas', autenticar, async (req, res) => {
  try {
    const { categoria, valor, data, descricao } = req.body;
    if (!categoria || !valor) return res.status(400).json({ erro: 'Categoria e valor obrigatórios' });
    const { rows } = await query(
      `INSERT INTO creche_despesas (categoria, valor, data, descricao)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [categoria, valor, data || new Date().toISOString().split('T')[0], descricao]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.put('/despesas/:id', autenticar, async (req, res) => {
  try {
    const { categoria, valor, data, descricao } = req.body;
    await query(
      `UPDATE creche_despesas SET categoria=$1, valor=$2, data=$3, descricao=$4 WHERE id=$5`,
      [categoria, valor, data, descricao, req.params.id]
    );
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.delete('/despesas/:id', autenticar, async (req, res) => {
  try {
    await query('DELETE FROM creche_despesas WHERE id = $1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

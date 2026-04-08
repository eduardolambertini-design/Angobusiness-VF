const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

// ── STATS ────────────────────────────────────────────────────
router.get('/stats', autenticar, async (req, res) => {
  try {
    const { rows } = await query('SELECT * FROM v_moto_stats');
    const s = rows[0] || { receita_viagens: 0, receita_alugueres: 0, custo: 0, num_motos: 0, num_viagens: 0 };
    const receita = parseFloat(s.receita_viagens) + parseFloat(s.receita_alugueres);
    const custo   = parseFloat(s.custo);
    res.json({
      receita,
      receita_viagens:   parseFloat(s.receita_viagens),
      receita_alugueres: parseFloat(s.receita_alugueres),
      custo,
      lucro:       receita - custo,
      margem:      receita > 0 ? ((receita - custo) / receita * 100).toFixed(1) : 0,
      num_motos:   parseInt(s.num_motos),
      num_viagens: parseInt(s.num_viagens),
    });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// ── MOTOS ────────────────────────────────────────────────────
router.get('/', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM moto_motos WHERE activo = TRUE ORDER BY modelo'
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.post('/', autenticar, async (req, res) => {
  try {
    const { modelo, matricula, ano, km, estado } = req.body;
    if (!modelo) return res.status(400).json({ erro: 'Modelo obrigatório' });
    const { rows } = await query(
      `INSERT INTO moto_motos (modelo, matricula, ano, km, estado)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [modelo, matricula, ano || null, km || 0, estado || 'Operacional']
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ erro: 'Matrícula já registada' });
    res.status(500).json({ erro: e.message });
  }
});

router.put('/:id', autenticar, async (req, res) => {
  try {
    const { modelo, matricula, ano, km, estado } = req.body;
    await query(
      `UPDATE moto_motos SET modelo=$1, matricula=$2, ano=$3, km=$4, estado=$5 WHERE id=$6`,
      [modelo, matricula, ano || null, km || 0, estado || 'Operacional', req.params.id]
    );
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.delete('/:id', autenticar, async (req, res) => {
  try {
    await query('UPDATE moto_motos SET activo = FALSE WHERE id = $1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// ── VIAGENS ──────────────────────────────────────────────────
router.get('/viagens', autenticar, async (req, res) => {
  try {
    const { moto_id } = req.query;
    let sql = `SELECT mv.*, mm.modelo AS moto_modelo
               FROM moto_viagens mv
               JOIN moto_motos mm ON mm.id = mv.moto_id
               WHERE mm.activo = TRUE`;
    const params = [];
    if (moto_id) { params.push(moto_id); sql += ` AND mv.moto_id = $${params.length}`; }
    sql += ' ORDER BY mv.data DESC, mv.hora DESC';
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.post('/viagens', autenticar, async (req, res) => {
  try {
    const { moto_id, data, hora, origem, destino, valor, pagamento } = req.body;
    if (!moto_id || !valor) return res.status(400).json({ erro: 'moto_id e valor obrigatórios' });
    const { rows } = await query(
      `INSERT INTO moto_viagens (moto_id, data, hora, origem, destino, valor, pagamento)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [moto_id, data || new Date().toISOString().split('T')[0],
       hora || null, origem, destino, valor, pagamento || 'Numerário']
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.put('/viagens/:id', autenticar, async (req, res) => {
  try {
    const { data, hora, origem, destino, valor, pagamento } = req.body;
    await query(
      `UPDATE moto_viagens SET data=$1, hora=$2, origem=$3, destino=$4, valor=$5, pagamento=$6 WHERE id=$7`,
      [data, hora || null, origem, destino, valor, pagamento, req.params.id]
    );
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.delete('/viagens/:id', autenticar, async (req, res) => {
  try {
    await query('DELETE FROM moto_viagens WHERE id = $1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// ── ALUGUERES ────────────────────────────────────────────────
router.get('/alugueres', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT ma.*, mm.modelo AS moto_modelo,
              (ma.data_fim - ma.data_inicio + 1) AS num_dias,
              (ma.valor_dia * (ma.data_fim - ma.data_inicio + 1)) AS valor_total
       FROM moto_alugueres ma
       JOIN moto_motos mm ON mm.id = ma.moto_id
       WHERE mm.activo = TRUE
       ORDER BY ma.data_inicio DESC`
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.post('/alugueres', autenticar, async (req, res) => {
  try {
    const { moto_id, cliente, contacto, data_inicio, data_fim, valor_dia, pago } = req.body;
    if (!moto_id || !cliente || !data_inicio || !data_fim)
      return res.status(400).json({ erro: 'Campos obrigatórios em falta' });
    const { rows } = await query(
      `INSERT INTO moto_alugueres (moto_id, cliente, contacto, data_inicio, data_fim, valor_dia, pago)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [moto_id, cliente, contacto, data_inicio, data_fim, valor_dia || 0, pago || false]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.put('/alugueres/:id', autenticar, async (req, res) => {
  try {
    const { cliente, contacto, data_inicio, data_fim, valor_dia, pago } = req.body;
    await query(
      `UPDATE moto_alugueres
       SET cliente=$1, contacto=$2, data_inicio=$3, data_fim=$4, valor_dia=$5, pago=$6
       WHERE id=$7`,
      [cliente, contacto, data_inicio, data_fim, valor_dia, pago || false, req.params.id]
    );
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.delete('/alugueres/:id', autenticar, async (req, res) => {
  try {
    await query('DELETE FROM moto_alugueres WHERE id = $1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// ── CUSTOS ───────────────────────────────────────────────────
router.get('/custos', autenticar, async (req, res) => {
  try {
    const { moto_id } = req.query;
    let sql = `SELECT mc.*, mm.modelo AS moto_modelo
               FROM moto_custos mc
               JOIN moto_motos mm ON mm.id = mc.moto_id
               WHERE mm.activo = TRUE`;
    const params = [];
    if (moto_id) { params.push(moto_id); sql += ` AND mc.moto_id = $${params.length}`; }
    sql += ' ORDER BY mc.data DESC';
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.post('/custos', autenticar, async (req, res) => {
  try {
    const { moto_id, categoria, valor, data, descricao } = req.body;
    if (!moto_id || !categoria || !valor)
      return res.status(400).json({ erro: 'moto_id, categoria e valor obrigatórios' });
    const { rows } = await query(
      `INSERT INTO moto_custos (moto_id, categoria, valor, data, descricao)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [moto_id, categoria, valor, data || new Date().toISOString().split('T')[0], descricao]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.put('/custos/:id', autenticar, async (req, res) => {
  try {
    const { categoria, valor, data, descricao } = req.body;
    await query(
      `UPDATE moto_custos SET categoria=$1, valor=$2, data=$3, descricao=$4 WHERE id=$5`,
      [categoria, valor, data, descricao, req.params.id]
    );
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

router.delete('/custos/:id', autenticar, async (req, res) => {
  try {
    await query('DELETE FROM moto_custos WHERE id = $1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

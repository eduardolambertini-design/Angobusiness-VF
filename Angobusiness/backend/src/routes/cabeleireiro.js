const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

// ── GET /api/cabeleireiro/stats ───────────────────────────
router.get('/stats', autenticar, async (req, res) => {
  try {
    const { rows: at } = await query(`
      SELECT
        COUNT(*)                                   AS total_atendimentos,
        COALESCE(SUM(valor_cobrado),0)             AS receita_total,
        COALESCE(SUM(custo_materiais),0)           AS custo_total,
        COALESCE(SUM(valor_cobrado-custo_materiais),0) AS lucro_total
      FROM cab_atendimentos
      WHERE EXTRACT(MONTH FROM data)=EXTRACT(MONTH FROM NOW())
        AND EXTRACT(YEAR  FROM data)=EXTRACT(YEAR  FROM NOW())`);
    const { rows: cl } = await query(
      'SELECT COUNT(*) AS total FROM cab_clientes WHERE activo=TRUE');
    const { rows: sv } = await query(
      'SELECT COUNT(*) AS total FROM cab_servicos WHERE activo=TRUE');
    res.json({
      total_atendimentos: parseInt(at[0].total_atendimentos),
      receita_total:      parseFloat(at[0].receita_total),
      custo_total:        parseFloat(at[0].custo_total),
      lucro_total:        parseFloat(at[0].lucro_total),
      total_clientes:     parseInt(cl[0].total),
      total_servicos:     parseInt(sv[0].total),
    });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── SERVIÇOS ──────────────────────────────────────────────
router.get('/servicos', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM cab_servicos WHERE activo=TRUE ORDER BY categoria, nome');
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.post('/servicos', autenticar, async (req, res) => {
  try {
    const { nome, descricao, preco, duracao_min, categoria } = req.body;
    const { rows } = await query(
      `INSERT INTO cab_servicos (nome,descricao,preco,duracao_min,categoria)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [nome, descricao, preco, duracao_min||60, categoria||'Cabelo']);
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.put('/servicos/:id', autenticar, async (req, res) => {
  try {
    const { nome, descricao, preco, duracao_min, categoria } = req.body;
    await query(
      `UPDATE cab_servicos SET nome=$1,descricao=$2,preco=$3,duracao_min=$4,categoria=$5 WHERE id=$6`,
      [nome, descricao, preco, duracao_min, categoria, req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.delete('/servicos/:id', autenticar, async (req, res) => {
  try {
    await query('UPDATE cab_servicos SET activo=FALSE WHERE id=$1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── MATERIAIS ─────────────────────────────────────────────
router.get('/materiais', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM cab_materiais WHERE activo=TRUE ORDER BY nome');
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.post('/materiais', autenticar, async (req, res) => {
  try {
    const { nome, unidade, preco_unit, stock, stock_min } = req.body;
    const { rows } = await query(
      `INSERT INTO cab_materiais (nome,unidade,preco_unit,stock,stock_min)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [nome, unidade||'un', preco_unit, stock||0, stock_min||1]);
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.put('/materiais/:id', autenticar, async (req, res) => {
  try {
    const { nome, unidade, preco_unit, stock, stock_min } = req.body;
    await query(
      `UPDATE cab_materiais SET nome=$1,unidade=$2,preco_unit=$3,stock=$4,stock_min=$5 WHERE id=$6`,
      [nome, unidade, preco_unit, stock, stock_min, req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.delete('/materiais/:id', autenticar, async (req, res) => {
  try {
    await query('UPDATE cab_materiais SET activo=FALSE WHERE id=$1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── CLIENTES ──────────────────────────────────────────────
router.get('/clientes', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM cab_clientes WHERE activo=TRUE ORDER BY nome');
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.post('/clientes', autenticar, async (req, res) => {
  try {
    const { nome, telefone, email, data_nasc, obs } = req.body;
    const { rows } = await query(
      `INSERT INTO cab_clientes (nome,telefone,email,data_nasc,obs)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [nome, telefone, email, data_nasc||null, obs]);
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.put('/clientes/:id', autenticar, async (req, res) => {
  try {
    const { nome, telefone, email, data_nasc, obs } = req.body;
    await query(
      `UPDATE cab_clientes SET nome=$1,telefone=$2,email=$3,data_nasc=$4,obs=$5 WHERE id=$6`,
      [nome, telefone, email, data_nasc||null, obs, req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.delete('/clientes/:id', autenticar, async (req, res) => {
  try {
    await query('UPDATE cab_clientes SET activo=FALSE WHERE id=$1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// ── ATENDIMENTOS ──────────────────────────────────────────
router.get('/atendimentos', autenticar, async (req, res) => {
  try {
    const f = req.query;
    let sql = 'SELECT * FROM v_cab_rentabilidade WHERE 1=1';
    const params = [];
    if (f.data_ini) { params.push(f.data_ini); sql += ` AND data>=$${params.length}`; }
    if (f.data_fim) { params.push(f.data_fim); sql += ` AND data<=$${params.length}`; }
    sql += ' ORDER BY data DESC, hora DESC';
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.post('/atendimentos', autenticar, async (req, res) => {
  try {
    const { cliente_id, servico_id, data, hora, valor_cobrado,
            custo_materiais, observacoes, pago } = req.body;
    const dt = data || new Date().toISOString().split('T')[0];
    const { rows } = await query(
      `INSERT INTO cab_atendimentos
         (cliente_id,servico_id,data,hora,valor_cobrado,custo_materiais,observacoes,pago)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [cliente_id||null, servico_id||null, dt, hora||null,
       valor_cobrado, custo_materiais||0, observacoes, pago!==false]);
    // Registo na caixa (best-effort)
    if (pago !== false) {
      await query(
        `INSERT INTO caixa_movimentos (tipo,negocio_id,valor,descricao,data)
         SELECT 'E',n.id,$1,$2,$3 FROM negocios n WHERE n.nome ILIKE '%cabeleireiro%' LIMIT 1`,
        [valor_cobrado, `Atendimento — ${observacoes||'Cabeleireiro'}`, dt])
        .catch(()=>{});
    }
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.put('/atendimentos/:id', autenticar, async (req, res) => {
  try {
    const { cliente_id, servico_id, data, hora, valor_cobrado,
            custo_materiais, observacoes, pago } = req.body;
    await query(
      `UPDATE cab_atendimentos
       SET cliente_id=$1,servico_id=$2,data=$3,hora=$4,valor_cobrado=$5,
           custo_materiais=$6,observacoes=$7,pago=$8 WHERE id=$9`,
      [cliente_id, servico_id, data, hora, valor_cobrado,
       custo_materiais, observacoes, pago, req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

router.delete('/atendimentos/:id', autenticar, async (req, res) => {
  try {
    await query('DELETE FROM cab_atendimentos WHERE id=$1', [req.params.id]);
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

module.exports = router;

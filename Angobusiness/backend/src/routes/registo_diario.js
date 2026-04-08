const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

// GET /api/registo-diario/dashboard-hoje
router.get('/dashboard-hoje', autenticar, async (req, res) => {
  try {
    const hoje = new Date().toISOString().split('T')[0];

    // Resumo de hoje — view de linha única
    const { rows: hr } = await query('SELECT * FROM v_dashboard_hoje');
    const h = hr[0] || {};
    const hoje_obj = {
      negocios_com_registo: parseInt(h.negocios_com_registo || 0),
      receita_total:  parseFloat(h.receita_hoje  || 0),
      custo_total:    parseFloat(h.custo_hoje    || 0),
      lucro_total:    parseFloat(h.lucro_hoje    || 0),
    };

    // Tendência 7 dias — normalizar colunas para o frontend
    const { rows: sr } = await query('SELECT * FROM v_dashboard_7dias ORDER BY data ASC');
    const ultimos7 = sr.map(r => ({
      data:    r.data,
      receita: parseFloat(r.receita_dia || 0),
      custo:   parseFloat(r.custo_dia   || 0),
      lucro:   parseFloat(r.lucro_dia   || 0),
    }));

    // Negócios sem registo hoje
    const { rows: sem_reg } = await query(
      `SELECT n.id, n.nome, n.tipo_actividade
       FROM negocios n
       WHERE n.activo = TRUE
         AND n.id NOT IN (
           SELECT negocio_id FROM registos_diarios WHERE data = $1
         )
       ORDER BY n.nome`,
      [hoje]
    );

    res.json({
      data: hoje,
      hoje: hoje_obj,
      ultimos7,
      sem_registo: sem_reg,
    });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/registo-diario/hoje
router.get('/hoje', autenticar, async (req, res) => {
  try {
    const hoje = new Date().toISOString().split('T')[0];
    const { rows } = await query(
      `SELECT rd.*, n.nome AS negocio_nome, n.tipo_actividade
       FROM registos_diarios rd
       JOIN negocios n ON n.id = rd.negocio_id
       WHERE rd.data = $1
       ORDER BY n.nome`,
      [hoje]
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/registo-diario/negocio/:id
router.get('/negocio/:id', autenticar, async (req, res) => {
  try {
    const { data_inicio, data_fim, limit: lim } = req.query;
    let sql = `SELECT rd.*, n.nome AS negocio_nome
               FROM registos_diarios rd
               JOIN negocios n ON n.id = rd.negocio_id
               WHERE rd.negocio_id = $1`;
    const params = [req.params.id];

    if (data_inicio) { params.push(data_inicio); sql += ` AND rd.data >= $${params.length}`; }
    if (data_fim)    { params.push(data_fim);    sql += ` AND rd.data <= $${params.length}`; }
    sql += ' ORDER BY rd.data DESC';
    if (lim)         { params.push(parseInt(lim)); sql += ` LIMIT $${params.length}`; }

    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// POST /api/registo-diario
router.post('/', autenticar, async (req, res) => {
  try {
    const {
      negocio_id, data, qtd_produzida, qtd_vendida, qtd_meta_dia,
      receita_real, receita_secundaria, custo_estimado, margem_pct, notas
    } = req.body;

    if (!negocio_id) return res.status(400).json({ erro: 'negocio_id obrigatório' });

    const dataReg = data || new Date().toISOString().split('T')[0];

    // Buscar tipo_actividade do negócio
    const { rows: negRows } = await query(
      'SELECT tipo_actividade FROM negocios WHERE id = $1', [negocio_id]
    );
    if (!negRows.length) return res.status(404).json({ erro: 'Negócio não encontrado' });
    const tipo_actividade = negRows[0].tipo_actividade;

    // Upsert
    const { rows } = await query(
      `INSERT INTO registos_diarios
         (negocio_id, tipo_actividade, data, qtd_produzida, qtd_vendida, qtd_meta_dia,
          receita_real, receita_secundaria, custo_estimado, margem_pct,
          registado_por, notas)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (negocio_id, data) DO UPDATE SET
         qtd_produzida     = EXCLUDED.qtd_produzida,
         qtd_vendida       = EXCLUDED.qtd_vendida,
         qtd_meta_dia      = EXCLUDED.qtd_meta_dia,
         receita_real      = EXCLUDED.receita_real,
         receita_secundaria= EXCLUDED.receita_secundaria,
         custo_estimado    = EXCLUDED.custo_estimado,
         margem_pct        = EXCLUDED.margem_pct,
         registado_por     = EXCLUDED.registado_por,
         notas             = EXCLUDED.notas,
         actualizado_em    = NOW()
       RETURNING *`,
      [negocio_id, tipo_actividade, dataReg,
       qtd_produzida || 0, qtd_vendida || 0, qtd_meta_dia || 0,
       receita_real || 0, receita_secundaria || 0, custo_estimado || 0,
       margem_pct || 0, req.user.id, notas]
    );

    // Integrar receita na caixa (apenas se for hoje e houver receita)
    const receita = parseFloat(receita_real || 0) + parseFloat(receita_secundaria || 0);
    if (receita > 0) {
      const negNome = (await query('SELECT nome FROM negocios WHERE id=$1', [negocio_id])).rows[0]?.nome;
      await query(
        `INSERT INTO caixa_movimentos (tipo, negocio_id, valor, descricao, data, criado_por)
         VALUES ('E', $1, $2, $3, $4, $5)
         ON CONFLICT DO NOTHING`,
        [negocio_id, receita, `Registo diário — ${negNome}`, dataReg, req.user.id]
      ).catch(() => {}); // silenciar se tabela não tiver ON CONFLICT
    }

    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// DELETE /api/registo-diario/:id
router.delete('/:id', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      'DELETE FROM registos_diarios WHERE id = $1 RETURNING *',
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ erro: 'Registo não encontrado' });
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

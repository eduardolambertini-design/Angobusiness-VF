const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

function exigirAdmin(req, res, next) {
  if (req.user?.perfil !== 'admin')
    return res.status(403).json({ erro: 'Requer perfil admin' });
  next();
}

// GET /api/funcionarios
router.get('/', autenticar, async (req, res) => {
  try {
    const { negocio_id, estado } = req.query;
    let sql = `SELECT f.*, n.nome AS negocio_nome,
                      (f.salario_base + f.subsidio_alimentacao + f.subsidio_transporte +
                       f.outros_subsidios + f.bonus) AS salario_bruto
               FROM funcionarios f
               JOIN negocios n ON n.id = f.negocio_id
               WHERE f.activo = TRUE`;
    const params = [];
    if (negocio_id) { params.push(negocio_id); sql += ` AND f.negocio_id = $${params.length}`; }
    if (estado)     { params.push(estado);     sql += ` AND f.estado = $${params.length}`; }
    sql += ' ORDER BY f.nome';
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/funcionarios/arquivo
router.get('/arquivo', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT * FROM funcionarios_arquivo
       WHERE eliminado_definitivo = FALSE
       ORDER BY arquivado_em DESC`
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/funcionarios/:id
router.get('/:id', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT f.*, n.nome AS negocio_nome,
              (f.salario_base + f.subsidio_alimentacao + f.subsidio_transporte +
               f.outros_subsidios + f.bonus) AS salario_bruto
       FROM funcionarios f
       JOIN negocios n ON n.id = f.negocio_id
       WHERE f.id = $1`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ erro: 'Funcionário não encontrado' });
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// POST /api/funcionarios
router.post('/', autenticar, exigirAdmin, async (req, res) => {
  try {
    const {
      negocio_id, nome, data_nascimento, numero_bi, telefone, morada,
      cargo, data_contrato, tipo_contrato, estado,
      salario_base, subsidio_alimentacao, subsidio_transporte, outros_subsidios, bonus
    } = req.body;

    if (!nome || !negocio_id)
      return res.status(400).json({ erro: 'Nome e negócio são obrigatórios' });

    const { rows } = await query(
      `INSERT INTO funcionarios
         (negocio_id, nome, data_nascimento, numero_bi, telefone, morada,
          cargo, data_contrato, tipo_contrato, estado,
          salario_base, subsidio_alimentacao, subsidio_transporte, outros_subsidios, bonus)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING *`,
      [negocio_id, nome, data_nascimento, numero_bi, telefone, morada,
       cargo, data_contrato, tipo_contrato, estado || 'Activo',
       salario_base || 0, subsidio_alimentacao || 0, subsidio_transporte || 0,
       outros_subsidios || 0, bonus || 0]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// PUT /api/funcionarios/:id
router.put('/:id', autenticar, exigirAdmin, async (req, res) => {
  try {
    const {
      nome, data_nascimento, numero_bi, telefone, morada,
      cargo, tipo_contrato, estado,
      salario_base, subsidio_alimentacao, subsidio_transporte, outros_subsidios, bonus
    } = req.body;

    await query(
      `UPDATE funcionarios
       SET nome=$1, data_nascimento=$2, numero_bi=$3, telefone=$4, morada=$5,
           cargo=$6, tipo_contrato=$7, estado=$8,
           salario_base=$9, subsidio_alimentacao=$10, subsidio_transporte=$11,
           outros_subsidios=$12, bonus=$13, actualizado_em=NOW()
       WHERE id=$14`,
      [nome, data_nascimento, numero_bi, telefone, morada,
       cargo, tipo_contrato, estado,
       salario_base, subsidio_alimentacao, subsidio_transporte, outros_subsidios, bonus,
       req.params.id]
    );
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// DELETE /api/funcionarios/arquivo/:id  (eliminação definitiva)
router.delete('/arquivo/:id', autenticar, exigirAdmin, async (req, res) => {
  try {
    const { confirmar } = req.body;
    if (confirmar !== 'ELIMINAR') {
      return res.status(400).json({ erro: 'Envie confirmar="ELIMINAR" para confirmar a eliminação definitiva' });
    }
    const { rows } = await query(
      `UPDATE funcionarios_arquivo
       SET eliminado_definitivo=TRUE, eliminado_por=$1, eliminado_em=NOW()
       WHERE id=$2 AND eliminado_definitivo=FALSE
       RETURNING nome`,
      [req.user.id, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ erro: 'Registo não encontrado' });
    res.json({ sucesso: true, mensagem: `${rows[0].nome} eliminado definitivamente` });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// DELETE /api/funcionarios/:id (desactivar)
router.delete('/:id', autenticar, exigirAdmin, async (req, res) => {
  try {
    await query(
      "UPDATE funcionarios SET activo = FALSE, estado = 'Inactivo' WHERE id = $1",
      [req.params.id]
    );
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// POST /api/funcionarios/:id/arquivar
router.post('/:id/arquivar', autenticar, exigirAdmin, async (req, res) => {
  try {
    const { motivo } = req.body;
    if (!motivo) return res.status(400).json({ erro: 'Motivo de arquivamento obrigatório' });

    const { rows: fRows } = await query(
      `SELECT f.*, n.nome AS negocio_nome
       FROM funcionarios f
       LEFT JOIN negocios n ON n.id = f.negocio_id
       WHERE f.id = $1 AND f.activo = TRUE`,
      [req.params.id]
    );
    if (!fRows.length) return res.status(404).json({ erro: 'Funcionário não encontrado ou já arquivado' });
    const f = fRows[0];

    await query(
      `INSERT INTO funcionarios_arquivo
         (funcionario_id_orig, nome, cargo, negocio_nome, salario_base, motivo_remocao, dados_json, arquivado_por)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [f.id, f.nome, f.cargo, f.negocio_nome, f.salario_base,
       motivo, JSON.stringify(f), req.user.id]
    );

    await query(
      "UPDATE funcionarios SET activo=FALSE, estado='Inactivo', actualizado_em=NOW() WHERE id=$1",
      [req.params.id]
    );

    res.json({ sucesso: true, mensagem: `${f.nome} arquivado com sucesso` });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

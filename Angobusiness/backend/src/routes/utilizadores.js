const express = require('express');
const bcrypt  = require('bcryptjs');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

function exigirAdmin(req, res, next) {
  if (req.user?.perfil !== 'admin')
    return res.status(403).json({ erro: 'Requer perfil admin' });
  next();
}

// GET /api/utilizadores
router.get('/', autenticar, exigirAdmin, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT u.id, u.nome, u.email, p.codigo AS perfil,
              u.activo, u.ultimo_login, u.criado_em
       FROM utilizadores u
       JOIN perfis p ON p.id = u.perfil_id
       ORDER BY u.criado_em`
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// POST /api/utilizadores
router.post('/', autenticar, exigirAdmin, async (req, res) => {
  try {
    const { nome, email, password, perfil } = req.body;
    if (!nome || !email || !password || !perfil)
      return res.status(400).json({ erro: 'Campos obrigatórios em falta' });

    const hash = await bcrypt.hash(password, 12);
    const { rows: perfRows } = await query(
      'SELECT id FROM perfis WHERE codigo = $1', [perfil]
    );
    if (!perfRows.length) return res.status(400).json({ erro: 'Perfil inválido' });

    const { rows } = await query(
      `INSERT INTO utilizadores (nome, email, password_hash, perfil_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nome, email`,
      [nome, email, hash, perfRows[0].id]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ erro: 'Email já registado' });
    res.status(500).json({ erro: e.message });
  }
});

// PUT /api/utilizadores/:id
router.put('/:id', autenticar, exigirAdmin, async (req, res) => {
  try {
    const { nome, perfil, activo, password } = req.body;
    const { rows: perfRows } = await query(
      'SELECT id FROM perfis WHERE codigo = $1', [perfil]
    );
    if (!perfRows.length) return res.status(400).json({ erro: 'Perfil inválido' });

    if (password) {
      const hash = await bcrypt.hash(password, 12);
      await query(
        `UPDATE utilizadores SET nome=$1, perfil_id=$2, activo=$3, password_hash=$5 WHERE id=$4`,
        [nome, perfRows[0].id, activo, req.params.id, hash]
      );
    } else {
      await query(
        `UPDATE utilizadores SET nome=$1, perfil_id=$2, activo=$3 WHERE id=$4`,
        [nome, perfRows[0].id, activo, req.params.id]
      );
    }
    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/permissoes
router.get('/permissoes', autenticar, exigirAdmin, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT pf.codigo AS perfil, p.recurso,
              p.pode_ler, p.pode_criar, p.pode_editar, p.pode_apagar
       FROM permissoes p
       JOIN perfis pf ON pf.id = p.perfil_id
       ORDER BY pf.codigo, p.recurso`
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

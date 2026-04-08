const express = require('express');
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { query } = require('../config/database');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ erro: 'Email e password obrigatórios' });

    const { rows } = await query(
      `SELECT u.*, p.codigo AS perfil
       FROM utilizadores u
       JOIN perfis p ON p.id = u.perfil_id
       WHERE u.email = $1 AND u.activo = TRUE`,
      [email]
    );
    if (!rows.length) return res.status(401).json({ erro: 'Credenciais inválidas' });

    const user = rows[0];
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ erro: 'Credenciais inválidas' });

    await query('UPDATE utilizadores SET ultimo_login = NOW() WHERE id = $1', [user.id]);

    const token = jwt.sign(
      { id: user.id, nome: user.nome, email: user.email, perfil: user.perfil },
      JWT_SECRET,
      { expiresIn: '12h' }
    );
    res.json({
      token,
      user: { id: user.id, nome: user.nome, email: user.email, perfil: user.perfil },
    });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

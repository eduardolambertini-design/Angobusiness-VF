const express   = require('express');
const bcrypt    = require('bcryptjs');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

// GET /api/perfil
router.get('/', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT u.id, u.nome, u.email, p.codigo AS perfil,
              u.telefone, u.cargo, u.localidade, u.website, u.bio, u.foto_url,
              u.activo, u.ultimo_login, u.criado_em, u.actualizado_em
       FROM utilizadores u
       JOIN perfis p ON p.id = u.perfil_id
       WHERE u.id = $1`,
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ erro: 'Utilizador não encontrado' });

    const { rows: logs } = await query(
      'SELECT alterado_em FROM perfil_senha_log WHERE utilizador_id = $1 ORDER BY alterado_em DESC LIMIT 5',
      [req.user.id]
    ).catch(() => ({ rows: [] }));

    res.json({ ...rows[0], historico_senha: logs });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// PUT /api/perfil
router.put('/', autenticar, async (req, res) => {
  try {
    const { nome, telefone, cargo, localidade, website, bio, foto_url } = req.body;
    if (!nome) return res.status(400).json({ erro: 'Nome obrigatório' });

    await query(
      `UPDATE utilizadores
       SET nome=$1, telefone=$2, cargo=$3, localidade=$4, website=$5,
           bio=$6, foto_url=$7, actualizado_em=NOW()
       WHERE id=$8`,
      [nome, telefone, cargo, localidade, website, bio, foto_url, req.user.id]
    );
    res.json({ sucesso: true, nome });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// PUT /api/perfil/senha
router.put('/senha', autenticar, async (req, res) => {
  try {
    const { senha_atual, nova_senha } = req.body;
    if (!senha_atual || !nova_senha)
      return res.status(400).json({ erro: 'Senhas obrigatórias' });
    if (nova_senha.length < 6)
      return res.status(400).json({ erro: 'Nova senha deve ter pelo menos 6 caracteres' });

    const { rows } = await query(
      'SELECT password_hash FROM utilizadores WHERE id = $1', [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ erro: 'Utilizador não encontrado' });

    const ok = await bcrypt.compare(senha_atual, rows[0].password_hash);
    if (!ok) return res.status(401).json({ erro: 'Senha actual incorrecta' });

    const hash = await bcrypt.hash(nova_senha, 12);
    await query(
      'UPDATE utilizadores SET password_hash=$1, actualizado_em=NOW() WHERE id=$2',
      [hash, req.user.id]
    );
    await query(
      'INSERT INTO perfil_senha_log (utilizador_id) VALUES ($1)', [req.user.id]
    ).catch(() => {});

    res.json({ sucesso: true });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

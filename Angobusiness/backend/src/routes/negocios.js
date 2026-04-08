const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

// GET /api/negocios
router.get('/', autenticar, async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT * FROM negocios ORDER BY sidebar_fixo DESC, nome ASC`
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// PATCH /api/negocios/:id/toggle-sidebar
router.patch('/:id/toggle-sidebar', autenticar, async (req, res) => {
  const { id } = req.params;
  try {
    // 1. Verificar se o negócio é fixo
    const { rows: check } = await query(
      'SELECT sidebar_fixo, sidebar_activo FROM negocios WHERE id = $1',
      [id]
    );

    if (!check.length) {
      return res.status(404).json({ erro: 'Negócio não encontrado' });
    }

    if (check[0].sidebar_fixo) {
      return res.status(403).json({ erro: 'Não é possível desactivar módulos fixos da sidebar' });
    }

    // 2. Alternar o estado
    const novoEstado = !check[0].sidebar_activo;
    await query(
      'UPDATE negocios SET sidebar_activo = $1, actualizado_em = NOW() WHERE id = $2',
      [novoEstado, id]
    );

    res.json({
      id,
      sidebar_activo: novoEstado,
      mensagem: novoEstado ? 'Módulo activado na sidebar' : 'Módulo removido da sidebar'
    });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;

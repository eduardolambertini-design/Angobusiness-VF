// ============================================================
//  AngoBusiness v3 — Novos Endpoints da API
//  Adicionar ao ficheiro backend_server.js existente
// ============================================================
//  Dependências já existentes: express, pg, bcryptjs, jsonwebtoken
//  Instalar se necessário: npm install express-validator

require('dotenv').config();
const express = require("express");
const bcrypt  = require("bcryptjs");
const jwt     = require("jsonwebtoken");
const { Pool } = require("pg");

const router = express.Router(); // montar em app.use('/api', router)
const pool   = new Pool({ connectionString: process.env.DATABASE_URL });

pool.on('error', (err) => {
  console.error('Erro inesperado no pool do PostgreSQL:', err);
});

const JWT_SECRET = process.env.JWT_SECRET || "angobusiness_secret_2025";

// ─────────────────────────────────────────────
// MIDDLEWARE DE AUTENTICAÇÃO
// ─────────────────────────────────────────────
function autenticar(req, res, next) {
  const header = req.headers["authorization"];
  if (!header) return res.status(401).json({ erro: "Token em falta" });

  const token = header.split(" ")[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ erro: "Token inválido ou expirado" });
  }
}

// ─────────────────────────────────────────────
// MIDDLEWARE DE PERMISSÕES
// ─────────────────────────────────────────────
function exigirPerfil(...perfis) {
  return (req, res, next) => {
    if (!perfis.includes(req.user?.perfil)) {
      return res.status(403).json({
        erro: "Acesso negado",
        detalhe: `Requer perfil: ${perfis.join(" ou ")}`,
      });
    }
    next();
  };
}

function verificarPermissao(recurso, accao) {
  // accao: 'ler' | 'criar' | 'editar' | 'apagar'
  return async (req, res, next) => {
    if (req.user?.perfil === "admin") return next();
    const col = `pode_${accao}`;
    const { rows } = await pool.query(
      `SELECT p.${col}
       FROM permissoes p
       JOIN perfis pf ON pf.id = p.perfil_id
       WHERE pf.codigo = $1 AND p.recurso = $2`,
      [req.user?.perfil, recurso]
    );
    if (rows.length && rows[0][col]) return next();
    res.status(403).json({ erro: `Sem permissão para ${accao} em ${recurso}` });
  };
}

// ═══════════════════════════════════════════════
//  AUTH
// ═══════════════════════════════════════════════

// POST /api/auth/login
router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const { rows } = await pool.query(
      `SELECT u.*, p.codigo AS perfil
       FROM utilizadores u
       JOIN perfis p ON p.id = u.perfil_id
       WHERE u.email = $1 AND u.activo = TRUE`,
      [email]
    );
    if (!rows.length) {
      console.log(`Tentativa de login falhou: utilizador ${email} não encontrado ou inativo.`);
      return res.status(401).json({ erro: "Credenciais inválidas" });
    }

    const user = rows[0];
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ erro: "Credenciais inválidas" });

    // Actualizar último login
    await pool.query("UPDATE utilizadores SET ultimo_login = NOW() WHERE id = $1", [user.id]);

    const token = jwt.sign(
      { id: user.id, nome: user.nome, email: user.email, perfil: user.perfil },
      JWT_SECRET,
      { expiresIn: "12h" }
    );
    res.json({ token, user: { id: user.id, nome: user.nome, email: user.email, perfil: user.perfil } });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// ═══════════════════════════════════════════════
//  UTILIZADORES  (Admin only)
// ═══════════════════════════════════════════════

// GET /api/utilizadores
router.get("/utilizadores",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    const { rows } = await pool.query(
      `SELECT u.id, u.nome, u.email, p.codigo AS perfil,
              u.activo, u.ultimo_login, u.criado_em
       FROM utilizadores u
       JOIN perfis p ON p.id = u.perfil_id
       ORDER BY u.criado_em`
    );
    res.json(rows);
  }
);

// POST /api/utilizadores
router.post("/utilizadores",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    try {
      const { nome, email, password, perfil } = req.body;
      if (!nome || !email || !password || !perfil)
        return res.status(400).json({ erro: "Campos obrigatórios em falta" });

      const hash = await bcrypt.hash(password, 12);
      const { rows: perfRows } = await pool.query(
        "SELECT id FROM perfis WHERE codigo = $1", [perfil]
      );
      if (!perfRows.length)
        return res.status(400).json({ erro: "Perfil inválido" });

      const { rows } = await pool.query(
        `INSERT INTO utilizadores (nome, email, password_hash, perfil_id)
         VALUES ($1, $2, $3, $4)
         RETURNING id, nome, email`,
        [nome, email, hash, perfRows[0].id]
      );
      res.status(201).json(rows[0]);
    } catch (e) {
      if (e.code === "23505") return res.status(409).json({ erro: "Email já registado" });
      res.status(500).json({ erro: e.message });
    }
  }
);

// PUT /api/utilizadores/:id
router.put("/utilizadores/:id",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    const { nome, perfil, activo, password } = req.body;
    let hash = undefined;
    if (password) hash = await bcrypt.hash(password, 12);

    const { rows: perfRows } = await pool.query(
      "SELECT id FROM perfis WHERE codigo = $1", [perfil]
    );
    if (!perfRows.length)
      return res.status(400).json({ erro: "Perfil inválido" });

    await pool.query(
      `UPDATE utilizadores
       SET nome = $1, perfil_id = $2, activo = $3
           ${hash ? ", password_hash = $5" : ""}
       WHERE id = $4`,
      hash
        ? [nome, perfRows[0].id, activo, req.params.id, hash]
        : [nome, perfRows[0].id, activo, req.params.id]
    );
    res.json({ sucesso: true });
  }
);

// GET /api/permissoes
router.get("/permissoes", autenticar, exigirPerfil("admin"), async (req, res) => {
  const { rows } = await pool.query(
    `SELECT pf.codigo AS perfil, p.recurso,
            p.pode_ler, p.pode_criar, p.pode_editar, p.pode_apagar
     FROM permissoes p
     JOIN perfis pf ON pf.id = p.perfil_id
     ORDER BY pf.codigo, p.recurso`
  );
  res.json(rows);
});

// ═══════════════════════════════════════════════
//  NEGÓCIOS DINÂMICOS
// ═══════════════════════════════════════════════

// GET /api/negocios
router.get("/negocios", autenticar, async (req, res) => {
  const { rows } = await pool.query(
    "SELECT * FROM negocios ORDER BY data_inicio, nome"
  );
  res.json(rows);
});

// POST /api/negocios  (Admin only)
router.post("/negocios",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    const { nome, tipo_actividade, descricao, data_inicio, responsavel } = req.body;
    if (!nome) return res.status(400).json({ erro: "Nome obrigatório" });

    const { rows } = await pool.query(
      `INSERT INTO negocios (nome, tipo_actividade, descricao, data_inicio, responsavel)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [nome, tipo_actividade, descricao, data_inicio, responsavel]
    );
    res.status(201).json(rows[0]);
  }
);

// PUT /api/negocios/:id
router.put("/negocios/:id",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    const { nome, tipo_actividade, descricao, data_inicio, responsavel, activo } = req.body;
    await pool.query(
      `UPDATE negocios
       SET nome=$1, tipo_actividade=$2, descricao=$3,
           data_inicio=$4, responsavel=$5, activo=$6,
           actualizado_em=NOW()
       WHERE id=$7`,
      [nome, tipo_actividade, descricao, data_inicio, responsavel, activo, req.params.id]
    );
    res.json({ sucesso: true });
  }
);

// ═══════════════════════════════════════════════
//  IRT — TABELA FISCAL  (Admin only)
// ═══════════════════════════════════════════════

// GET /api/irt
router.get("/irt", autenticar, async (req, res) => {
  const { rows } = await pool.query(
    "SELECT * FROM irt_tabela WHERE activo = TRUE ORDER BY escalao_min"
  );
  res.json(rows);
});

// POST /api/irt  — adicionar escalão
router.post("/irt",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    const { escalao_min, escalao_max, taxa_percent, parcela_deducao, ano_vigencia } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO irt_tabela (escalao_min, escalao_max, taxa_percent, parcela_deducao, ano_vigencia)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [escalao_min, escalao_max, taxa_percent, parcela_deducao, ano_vigencia || 2025]
    );
    res.status(201).json(rows[0]);
  }
);

// PUT /api/irt/:id
router.put("/irt/:id",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    const { escalao_min, escalao_max, taxa_percent, parcela_deducao, ano_vigencia } = req.body;
    await pool.query(
      `UPDATE irt_tabela
       SET escalao_min=$1, escalao_max=$2, taxa_percent=$3,
           parcela_deducao=$4, ano_vigencia=$5
       WHERE id=$6`,
      [escalao_min, escalao_max, taxa_percent, parcela_deducao, ano_vigencia, req.params.id]
    );
    res.json({ sucesso: true });
  }
);

// DELETE /api/irt/:id  (desactivar, não apagar)
router.delete("/irt/:id",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    await pool.query("UPDATE irt_tabela SET activo = FALSE WHERE id = $1", [req.params.id]);
    res.json({ sucesso: true });
  }
);

// GET /api/irt/simular?salario=150000  — simulação IRT
router.get("/irt/simular", autenticar, async (req, res) => {
  const salario = parseFloat(req.query.salario) || 0;
  const ano     = parseInt(req.query.ano) || 2025;
  const { rows } = await pool.query(
    "SELECT calcular_irt($1, $2) AS irt", [salario, ano]
  );
  const irt = rows[0]?.irt || 0;
  res.json({
    salario_bruto: salario,
    irt_calculado: irt,
    salario_liquido: salario - irt,
    taxa_efectiva: salario > 0 ? ((irt / salario) * 100).toFixed(2) : 0,
  });
});

// ═══════════════════════════════════════════════
//  FUNCIONÁRIOS
// ═══════════════════════════════════════════════

// GET /api/funcionarios
router.get("/funcionarios", autenticar, async (req, res) => {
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
  sql += " ORDER BY f.nome";
  const { rows } = await pool.query(sql, params);
  res.json(rows);
});

// GET /api/funcionarios/:id
router.get("/funcionarios/:id", autenticar, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT f.*, n.nome AS negocio_nome,
            (f.salario_base + f.subsidio_alimentacao + f.subsidio_transporte +
             f.outros_subsidios + f.bonus) AS salario_bruto
     FROM funcionarios f
     JOIN negocios n ON n.id = f.negocio_id
     WHERE f.id = $1`,
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ erro: "Funcionário não encontrado" });
  res.json(rows[0]);
});

// POST /api/funcionarios  (Admin only)
router.post("/funcionarios",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    const {
      negocio_id, nome, data_nascimento, numero_bi, telefone, morada,
      cargo, data_contrato, tipo_contrato, estado,
      salario_base, subsidio_alimentacao, subsidio_transporte, outros_subsidios, bonus
    } = req.body;

    if (!nome || !negocio_id) return res.status(400).json({ erro: "Nome e negócio são obrigatórios" });

    const { rows } = await pool.query(
      `INSERT INTO funcionarios
         (negocio_id, nome, data_nascimento, numero_bi, telefone, morada,
          cargo, data_contrato, tipo_contrato, estado,
          salario_base, subsidio_alimentacao, subsidio_transporte, outros_subsidios, bonus)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       RETURNING *`,
      [negocio_id, nome, data_nascimento, numero_bi, telefone, morada,
       cargo, data_contrato, tipo_contrato, estado || "Activo",
       salario_base || 0, subsidio_alimentacao || 0, subsidio_transporte || 0,
       outros_subsidios || 0, bonus || 0]
    );
    res.status(201).json(rows[0]);
  }
);

// PUT /api/funcionarios/:id
router.put("/funcionarios/:id",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    const {
      nome, data_nascimento, numero_bi, telefone, morada,
      cargo, tipo_contrato, estado,
      salario_base, subsidio_alimentacao, subsidio_transporte, outros_subsidios, bonus
    } = req.body;

    await pool.query(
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
  }
);

// DELETE /api/funcionarios/:id (desactivar)
router.delete("/funcionarios/:id",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    await pool.query(
      "UPDATE funcionarios SET activo = FALSE, estado = 'Inactivo' WHERE id = $1",
      [req.params.id]
    );
    res.json({ sucesso: true });
  }
);

// ═══════════════════════════════════════════════
//  SALÁRIOS — FOLHA SALARIAL
// ═══════════════════════════════════════════════

// GET /api/salarios?mes=3&ano=2025
router.get("/salarios", autenticar, async (req, res) => {
  const { mes, ano, negocio_id } = req.query;
  let sql = "SELECT * FROM v_folha_salarial_mes WHERE 1=1";
  const params = [];
  if (mes)       { params.push(mes);       sql += ` AND mes = $${params.length}`; }
  if (ano)       { params.push(ano);       sql += ` AND ano = $${params.length}`; }
  if (negocio_id){ params.push(negocio_id); sql += ` AND negocio_id = $${params.length}`; }
  const { rows } = await pool.query(sql, params);
  res.json(rows);
});

// POST /api/salarios/gerar — gerar folha para um mês
router.post("/salarios/gerar",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    const { mes, ano } = req.body;
    if (!mes || !ano) return res.status(400).json({ erro: "Mês e ano obrigatórios" });
    await pool.query("CALL gerar_folha_salarial($1, $2)", [mes, ano]);
    const { rows } = await pool.query(
      "SELECT * FROM v_folha_salarial_mes WHERE mes = $1 AND ano = $2",
      [mes, ano]
    );
    res.json({ gerados: rows.length, folha: rows });
  }
);

// PUT /api/salarios/:id — actualizar descontos e marcar pago
router.put("/salarios/:id",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    const {
      desconto_faltas, desconto_adiantamentos, desconto_penalizacoes,
      metodo_pagamento, pago, data_pagamento, observacoes
    } = req.body;

    // Recalcular líquido
    const { rows: curr } = await pool.query(
      "SELECT salario_bruto, irt_calculado FROM pagamentos_salariais WHERE id = $1",
      [req.params.id]
    );
    if (!curr.length) return res.status(404).json({ erro: "Registo não encontrado" });

    const faltas   = parseFloat(desconto_faltas)        || 0;
    const adiant   = parseFloat(desconto_adiantamentos) || 0;
    const penal    = parseFloat(desconto_penalizacoes)  || 0;
    const liquido  = Math.max(0, curr[0].salario_bruto - curr[0].irt_calculado - faltas - adiant - penal);

    await pool.query(
      `UPDATE pagamentos_salariais
       SET desconto_faltas=$1, desconto_adiantamentos=$2, desconto_penalizacoes=$3,
           salario_liquido=$4, metodo_pagamento=$5, pago=$6,
           data_pagamento=$7, observacoes=$8, actualizado_em=NOW()
       WHERE id=$9`,
      [faltas, adiant, penal, liquido, metodo_pagamento,
       pago || false, pago ? (data_pagamento || new Date()) : null,
       observacoes, req.params.id]
    );
    // Nota: o trigger trg_pag_sal_caixa registará automaticamente na caixa se pago=true
    res.json({ sucesso: true, salario_liquido: liquido });
  }
);

// GET /api/salarios/resumo — custo total salarial por mês/negócio
router.get("/salarios/resumo", autenticar, async (req, res) => {
  const { rows } = await pool.query("SELECT * FROM v_custos_salariais_negocio ORDER BY ano DESC, mes DESC");
  res.json(rows);
});

// ═══════════════════════════════════════════════
//  FÉRIAS
// ═══════════════════════════════════════════════

// GET /api/ferias?funcionario_id=1
router.get("/ferias", autenticar, async (req, res) => {
  const { funcionario_id } = req.query;
  let sql = `SELECT fer.*, f.nome AS funcionario
             FROM ferias fer
             JOIN funcionarios f ON f.id = fer.funcionario_id
             WHERE 1=1`;
  const params = [];
  if (funcionario_id) {
    params.push(funcionario_id);
    sql += ` AND fer.funcionario_id = $${params.length}`;
  }
  sql += " ORDER BY fer.data_inicio DESC";
  const { rows } = await pool.query(sql, params);
  res.json(rows);
});

// POST /api/ferias
router.post("/ferias",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    const { funcionario_id, data_inicio, data_fim, estado, observacoes } = req.body;
    if (!funcionario_id || !data_inicio || !data_fim)
      return res.status(400).json({ erro: "Campos obrigatórios em falta" });

    const { rows } = await pool.query(
      `INSERT INTO ferias (funcionario_id, data_inicio, data_fim, estado, observacoes, aprovado_por)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [funcionario_id, data_inicio, data_fim, estado || "Pendente", observacoes, req.user.id]
    );

    // Se aprovado, actualizar estado do funcionário
    if (estado === "Aprovado") {
      await pool.query(
        "UPDATE funcionarios SET estado = 'Férias' WHERE id = $1",
        [funcionario_id]
      );
    }

    res.status(201).json(rows[0]);
  }
);

// PUT /api/ferias/:id/aprovar
router.put("/ferias/:id/aprovar",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    const { aprovado } = req.body; // true ou false
    const estado = aprovado ? "Aprovado" : "Rejeitado";

    const { rows } = await pool.query(
      `UPDATE ferias SET estado = $1, aprovado_por = $2
       WHERE id = $3 RETURNING funcionario_id`,
      [estado, req.user.id, req.params.id]
    );

    if (aprovado && rows.length) {
      await pool.query(
        "UPDATE funcionarios SET estado = 'Férias' WHERE id = $1",
        [rows[0].funcionario_id]
      );
    }
    res.json({ sucesso: true, estado });
  }
);

// ═══════════════════════════════════════════════
//  RELATÓRIOS RH
// ═══════════════════════════════════════════════

// GET /api/relatorios/rh/folha?mes=3&ano=2025
router.get("/relatorios/rh/folha",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    const { mes, ano } = req.query;
    const { rows } = await pool.query(
      `SELECT
         f.nome              AS funcionario,
         f.cargo,
         f.tipo_contrato,
         n.nome              AS negocio,
         ps.mes,
         ps.ano,
         ps.salario_bruto,
         ps.irt_calculado,
         ps.total_descontos,
         ps.salario_liquido,
         ps.pago,
         ps.data_pagamento,
         ps.metodo_pagamento
       FROM pagamentos_salariais ps
       JOIN funcionarios f ON f.id = ps.funcionario_id
       JOIN negocios n     ON n.id = ps.negocio_id
       WHERE ps.mes = $1 AND ps.ano = $2
       ORDER BY f.nome`,
      [mes || new Date().getMonth() + 1, ano || new Date().getFullYear()]
    );

    const totais = rows.reduce((a, r) => ({
      bruto:    a.bruto   + parseFloat(r.salario_bruto),
      irt:      a.irt     + parseFloat(r.irt_calculado),
      descontos:a.descontos + parseFloat(r.total_descontos),
      liquido:  a.liquido + parseFloat(r.salario_liquido),
    }), { bruto: 0, irt: 0, descontos: 0, liquido: 0 });

    res.json({ linhas: rows, totais });
  }
);

// GET /api/relatorios/rh/historico/:funcionario_id
router.get("/relatorios/rh/historico/:funcionario_id",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    const { rows } = await pool.query(
      `SELECT ps.mes, ps.ano, ps.salario_bruto, ps.irt_calculado,
              ps.total_descontos, ps.salario_liquido, ps.pago, ps.data_pagamento
       FROM pagamentos_salariais ps
       WHERE ps.funcionario_id = $1
       ORDER BY ps.ano DESC, ps.mes DESC`,
      [req.params.funcionario_id]
    );
    res.json(rows);
  }
);

// GET /api/relatorios/rh/custo-mensal
router.get("/relatorios/rh/custo-mensal",
  autenticar,
  exigirPerfil("admin"),
  async (req, res) => {
    const { rows } = await pool.query(`
      SELECT mes, ano,
             SUM(salario_bruto)   AS total_bruto,
             SUM(irt_calculado)   AS total_irt,
             SUM(salario_liquido) AS total_liquido,
             COUNT(*)             AS num_funcionarios
      FROM pagamentos_salariais
      GROUP BY mes, ano
      ORDER BY ano DESC, mes DESC
      LIMIT 12
    `);
    res.json(rows);
  }
);

// ═══════════════════════════════════════════════
//  MONTAGEM DO ROUTER
// ═══════════════════════════════════════════════
module.exports = router;

/* ───────────────────────────────────────────────
   INTEGRAÇÃO NO backend_server.js EXISTENTE
   Adicionar as seguintes linhas:

   const routerV3 = require('./api_v3');
   app.use('/api', routerV3);

   ───────────────────────────────────────────────
   RESUMO DOS NOVOS ENDPOINTS:

   AUTH
   POST   /api/auth/login

   UTILIZADORES (Admin)
   GET    /api/utilizadores
   POST   /api/utilizadores
   PUT    /api/utilizadores/:id
   GET    /api/permissoes

   NEGÓCIOS (Admin para criar/editar)
   GET    /api/negocios
   POST   /api/negocios
   PUT    /api/negocios/:id

   IRT / CONFIG FISCAL (Admin)
   GET    /api/irt
   POST   /api/irt
   PUT    /api/irt/:id
   DELETE /api/irt/:id
   GET    /api/irt/simular?salario=150000

   FUNCIONÁRIOS (Admin)
   GET    /api/funcionarios
   GET    /api/funcionarios/:id
   POST   /api/funcionarios
   PUT    /api/funcionarios/:id
   DELETE /api/funcionarios/:id

   SALÁRIOS (Admin)
   GET    /api/salarios?mes=3&ano=2025
   POST   /api/salarios/gerar
   PUT    /api/salarios/:id
   GET    /api/salarios/resumo

   FÉRIAS (Admin)
   GET    /api/ferias
   POST   /api/ferias
   PUT    /api/ferias/:id/aprovar

   RELATÓRIOS RH (Admin)
   GET    /api/relatorios/rh/folha?mes=3&ano=2025
   GET    /api/relatorios/rh/historico/:funcionario_id
   GET    /api/relatorios/rh/custo-mensal
   ─────────────────────────────────────────────── */

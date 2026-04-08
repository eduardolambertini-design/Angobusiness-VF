-- ════════════════════════════════════════════════════════
-- AngoBusiness — Migração 003: Sistema Financeiro e Fiscal
-- ════════════════════════════════════════════════════════

-- ── IRT ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS irt_tabela (
  id              SERIAL PRIMARY KEY,
  escalao_min     NUMERIC(15,2) NOT NULL,
  escalao_max     NUMERIC(15,2) NOT NULL,
  taxa_percent    NUMERIC(5,2)  NOT NULL,
  parcela_deducao NUMERIC(12,2) DEFAULT 0,
  excesso         NUMERIC(15,2) DEFAULT 0,
  ano_vigencia    INTEGER       NOT NULL DEFAULT 2025,
  activo          BOOLEAN DEFAULT TRUE
);

-- Tabela IRT Angola 2024-2025 (fórmula com excesso)
INSERT INTO irt_tabela (escalao_min, escalao_max, taxa_percent, parcela_deducao, excesso, ano_vigencia) VALUES
  (0,          100000,      0,       0,          0,          2025),
  (100001,     150000,      13,      0,          100000,     2025),
  (150001,     200000,      16,      6500,       150000,     2025),
  (200001,     300000,      18,      14500,      200000,     2025),
  (300001,     500000,      19,      32500,      300000,     2025),
  (500001,     1000000,     20,      82500,      500000,     2025),
  (1000001,    1500000,     21,      182500,     1000000,    2025),
  (1500001,    2000000,     22,      287500,     1500000,    2025),
  (2000001,    2500000,     23,      397500,     2000000,    2025),
  (2500001,    5000000,     24,      512500,     2500000,    2025),
  (5000001,    10000000,    24.5,    1112500,    5000000,    2025),
  (10000001,   999999999,   25,      2337500,    10000000,   2025)
ON CONFLICT DO NOTHING;

-- ── INSS / SS ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ss_config (
  id                              SERIAL PRIMARY KEY,
  taxa_trabalhador                NUMERIC(5,2) DEFAULT 3.00,
  taxa_empresa                    NUMERIC(5,2) DEFAULT 8.00,
  limite_isencao_subsidio_alim    NUMERIC(10,2) DEFAULT 30000,
  limite_isencao_subsidio_transp  NUMERIC(10,2) DEFAULT 30000,
  ano_vigencia                    INTEGER DEFAULT 2025,
  activo                          BOOLEAN DEFAULT TRUE
);
INSERT INTO ss_config (taxa_trabalhador, taxa_empresa, ano_vigencia)
VALUES (3, 8, 2025) ON CONFLICT DO NOTHING;

-- ── FUNCIONÁRIOS ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS funcionarios (
  id                    SERIAL PRIMARY KEY,
  nome                  VARCHAR(200) NOT NULL,
  numero_bi             VARCHAR(50),
  data_nascimento       DATE,
  telefone              VARCHAR(30),
  morada                TEXT,
  cargo                 VARCHAR(100),
  data_contrato         DATE,
  tipo_contrato         VARCHAR(50) DEFAULT 'Efectivo',
  negocio_id            INTEGER REFERENCES negocios(id),
  salario_base          NUMERIC(12,2) DEFAULT 0,
  subsidio_alimentacao  NUMERIC(10,2) DEFAULT 0,
  subsidio_transporte   NUMERIC(10,2) DEFAULT 0,
  outros_subsidios      NUMERIC(10,2) DEFAULT 0,
  bonus                 NUMERIC(10,2) DEFAULT 0,
  estado                VARCHAR(30) DEFAULT 'Activo',
  activo                BOOLEAN DEFAULT TRUE,
  criado_em             TIMESTAMP DEFAULT NOW(),
  actualizado_em        TIMESTAMP DEFAULT NOW()
);

-- ── PAGAMENTOS SALARIAIS ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS pagamentos_salariais (
  id                       SERIAL PRIMARY KEY,
  funcionario_id           INTEGER REFERENCES funcionarios(id),
  negocio_id               INTEGER REFERENCES negocios(id),
  mes                      SMALLINT NOT NULL,
  ano                      INTEGER  NOT NULL,
  salario_bruto            NUMERIC(12,2) DEFAULT 0,
  salario_bruto_tributavel NUMERIC(12,2) DEFAULT 0,
  desconto_faltas          NUMERIC(12,2) DEFAULT 0,
  inss_trabalhador         NUMERIC(12,2) DEFAULT 0,
  materia_colectavel       NUMERIC(12,2) DEFAULT 0,
  irt_calculado            NUMERIC(12,2) DEFAULT 0,
  desconto_adiantamentos   NUMERIC(12,2) DEFAULT 0,
  desconto_penalizacoes    NUMERIC(12,2) DEFAULT 0,
  salario_liquido          NUMERIC(12,2) DEFAULT 0,
  inss_empresa             NUMERIC(12,2) DEFAULT 0,
  total_agt                NUMERIC(12,2) DEFAULT 0,
  pago                     BOOLEAN DEFAULT FALSE,
  data_pagamento           DATE,
  metodo_pagamento         VARCHAR(50),
  observacoes              TEXT,
  criado_em                TIMESTAMP DEFAULT NOW(),
  actualizado_em           TIMESTAMP DEFAULT NOW(),
  UNIQUE (funcionario_id, mes, ano)
);

-- ── IMPOSTOS ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS impostos (
  id              SERIAL PRIMARY KEY,
  tipo            VARCHAR(30) NOT NULL CHECK (tipo IN ('IVA','IRT','II','IPU','SS','Outro')),
  descricao       VARCHAR(200),
  valor           NUMERIC(12,2) NOT NULL,
  data_vencimento DATE,
  negocio_id      INTEGER REFERENCES negocios(id),
  pago            BOOLEAN DEFAULT FALSE,
  data_pagamento  DATE,
  criado_em       TIMESTAMP DEFAULT NOW(),
  actualizado_em  TIMESTAMP DEFAULT NOW()
);

-- ── FÉRIAS ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ferias (
  id              SERIAL PRIMARY KEY,
  funcionario_id  INTEGER REFERENCES funcionarios(id),
  data_inicio     DATE NOT NULL,
  data_fim        DATE NOT NULL,
  num_dias        INTEGER,
  estado          VARCHAR(30) DEFAULT 'Pendente',
  observacoes     TEXT,
  aprovado_por    INTEGER,
  criado_em       TIMESTAMP DEFAULT NOW()
);

-- ── CAIXA ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS caixa_movimentos (
  id          SERIAL PRIMARY KEY,
  tipo        CHAR(1) NOT NULL CHECK (tipo IN ('E','S')),
  negocio_id  INTEGER REFERENCES negocios(id),
  valor       NUMERIC(12,2) NOT NULL,
  descricao   TEXT,
  data        DATE NOT NULL DEFAULT CURRENT_DATE,
  criado_por  INTEGER,
  criado_em   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS caixa_config (
  id             SERIAL PRIMARY KEY,
  saldo          NUMERIC(15,2) DEFAULT 0,
  poupanca       NUMERIC(15,2) DEFAULT 0,
  meta_poupanca  NUMERIC(15,2) DEFAULT 1000000,
  actualizado_em TIMESTAMP DEFAULT NOW()
);
INSERT INTO caixa_config (saldo, poupanca, meta_poupanca)
SELECT 0, 0, 1000000 WHERE NOT EXISTS (SELECT 1 FROM caixa_config);

-- ── TRIGGER: calcular dias de férias ─────────────────────────
CREATE OR REPLACE FUNCTION trg_ferias_calcular_dias()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.data_fim < NEW.data_inicio THEN
    RAISE EXCEPTION 'Data de fim anterior à data de início';
  END IF;
  NEW.num_dias := (NEW.data_fim - NEW.data_inicio)::INTEGER + 1;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_ferias_dias ON ferias;
CREATE TRIGGER trg_ferias_dias
  BEFORE INSERT OR UPDATE ON ferias
  FOR EACH ROW EXECUTE FUNCTION trg_ferias_calcular_dias();

-- ── FUNÇÃO: calcular IRT com fórmula de excesso ──────────────
CREATE OR REPLACE FUNCTION calcular_irt(p_mc NUMERIC, p_ano INTEGER DEFAULT 2025)
RETURNS NUMERIC AS $$
DECLARE
  v_taxa    NUMERIC;
  v_parcela NUMERIC;
  v_excesso NUMERIC;
BEGIN
  IF p_mc <= 0 THEN RETURN 0; END IF;
  SELECT taxa_percent, parcela_deducao, excesso
    INTO v_taxa, v_parcela, v_excesso
    FROM irt_tabela
   WHERE p_mc >= escalao_min AND p_mc <= escalao_max
     AND ano_vigencia = p_ano AND activo = TRUE
   LIMIT 1;
  IF v_taxa IS NULL OR v_taxa = 0 THEN RETURN 0; END IF;
  RETURN GREATEST(ROUND(v_parcela + (p_mc - v_excesso) * (v_taxa / 100), 2), 0);
END;
$$ LANGUAGE plpgsql;

-- ── FUNÇÃO: cálculo salarial completo (INSS + IRT) ───────────
CREATE OR REPLACE FUNCTION calcular_salario_completo(
  p_salario_base  NUMERIC,
  p_sub_alim      NUMERIC DEFAULT 0,
  p_sub_transp    NUMERIC DEFAULT 0,
  p_outros        NUMERIC DEFAULT 0,
  p_bonus         NUMERIC DEFAULT 0,
  p_faltas        INTEGER DEFAULT 0,
  p_adiant        NUMERIC DEFAULT 0,
  p_penal         NUMERIC DEFAULT 0,
  p_ano           INTEGER DEFAULT 2025
) RETURNS TABLE (
  salario_bruto_total      NUMERIC,
  salario_bruto_tributavel NUMERIC,
  desconto_faltas          NUMERIC,
  inss_trabalhador         NUMERIC,
  materia_colectavel       NUMERIC,
  irt                      NUMERIC,
  outros_descontos         NUMERIC,
  total_descontos          NUMERIC,
  salario_liquido          NUMERIC,
  inss_empresa             NUMERIC,
  total_agt                NUMERIC
) AS $$
DECLARE
  v_cfg    RECORD;
  v_lim_a  NUMERIC;
  v_lim_t  NUMERIC;
  v_tt     NUMERIC;
  v_te     NUMERIC;
  v_bt     NUMERIC;
  v_falta  NUMERIC;
  v_btrib  NUMERIC;
  v_inss_t NUMERIC;
  v_mc     NUMERIC;
  v_irt    NUMERIC;
  v_outros NUMERIC;
  v_desc   NUMERIC;
  v_liq    NUMERIC;
  v_inss_e NUMERIC;
  v_agt    NUMERIC;
BEGIN
  SELECT taxa_trabalhador, taxa_empresa,
         COALESCE(limite_isencao_subsidio_alim,  30000),
         COALESCE(limite_isencao_subsidio_transp, 30000)
    INTO v_cfg
    FROM ss_config WHERE ano_vigencia = p_ano AND activo = TRUE LIMIT 1;

  v_lim_a  := COALESCE(v_cfg.limite_isencao_subsidio_alim,  30000);
  v_lim_t  := COALESCE(v_cfg.limite_isencao_subsidio_transp,30000);
  v_tt     := COALESCE(v_cfg.taxa_trabalhador, 3);
  v_te     := COALESCE(v_cfg.taxa_empresa,     8);

  -- Bruto total (para referência)
  v_bt     := p_salario_base + p_sub_alim + p_sub_transp + p_outros + p_bonus;

  -- Desconto por faltas (sobre salário base / 30 dias)
  v_falta  := ROUND((p_salario_base / 30.0) * p_faltas, 2);

  -- Base tributável: sub. alim e transp têm isenção parcial
  v_btrib  := GREATEST(
    p_salario_base
    + GREATEST(0, p_sub_alim   - v_lim_a)
    + GREATEST(0, p_sub_transp - v_lim_t)
    + p_outros + p_bonus - v_falta,
    0
  );

  v_inss_t := ROUND(v_btrib * (v_tt / 100), 2);
  v_mc     := GREATEST(v_btrib - v_inss_t, 0);
  v_irt    := calcular_irt(v_mc, p_ano);
  v_outros := COALESCE(p_adiant, 0) + COALESCE(p_penal, 0);
  v_desc   := v_inss_t + v_irt + v_outros;
  v_liq    := GREATEST(v_btrib - v_desc, 0);
  v_inss_e := ROUND(v_btrib * (v_te / 100), 2);
  v_agt    := v_irt + v_inss_t + v_inss_e;

  RETURN QUERY SELECT
    ROUND(v_bt,     2), ROUND(v_btrib,  2), ROUND(v_falta,  2),
    ROUND(v_inss_t, 2), ROUND(v_mc,     2), ROUND(v_irt,    2),
    ROUND(v_outros, 2), ROUND(v_desc,   2), ROUND(v_liq,    2),
    ROUND(v_inss_e, 2), ROUND(v_agt,    2);
END;
$$ LANGUAGE plpgsql;

-- ── PROCEDURE: gerar folha salarial ──────────────────────────
CREATE OR REPLACE PROCEDURE gerar_folha_salarial(p_mes INTEGER, p_ano INTEGER)
LANGUAGE plpgsql AS $$
DECLARE
  r_func RECORD;
  r_calc RECORD;
BEGIN
  FOR r_func IN
    SELECT * FROM funcionarios
     WHERE activo = TRUE AND estado IN ('Activo','Férias')
  LOOP
    -- Ignorar se já existe registo para este mês/ano
    IF EXISTS (
      SELECT 1 FROM pagamentos_salariais
       WHERE funcionario_id = r_func.id AND mes = p_mes AND ano = p_ano
    ) THEN
      CONTINUE;
    END IF;

    SELECT * INTO r_calc FROM calcular_salario_completo(
      r_func.salario_base,
      r_func.subsidio_alimentacao,
      r_func.subsidio_transporte,
      r_func.outros_subsidios,
      r_func.bonus,
      0, 0, 0,
      p_ano
    );

    INSERT INTO pagamentos_salariais (
      funcionario_id, negocio_id, mes, ano,
      salario_bruto, salario_bruto_tributavel, desconto_faltas,
      inss_trabalhador, materia_colectavel, irt_calculado,
      desconto_adiantamentos, desconto_penalizacoes,
      salario_liquido, inss_empresa, total_agt
    ) VALUES (
      r_func.id, r_func.negocio_id, p_mes, p_ano,
      r_calc.salario_bruto_total, r_calc.salario_bruto_tributavel, r_calc.desconto_faltas,
      r_calc.inss_trabalhador, r_calc.materia_colectavel, r_calc.irt,
      0, 0,
      r_calc.salario_liquido, r_calc.inss_empresa, r_calc.total_agt
    );
  END LOOP;
END;
$$;

-- ── VIEWS ─────────────────────────────────────────────────────
CREATE OR REPLACE VIEW v_folha_salarial_mes AS
SELECT ps.*,
       f.nome          AS funcionario_nome,
       f.cargo,
       f.tipo_contrato,
       n.nome          AS negocio_nome
  FROM pagamentos_salariais ps
  JOIN funcionarios f ON f.id = ps.funcionario_id
  LEFT JOIN negocios n ON n.id = ps.negocio_id;

CREATE OR REPLACE VIEW v_custos_salariais_negocio AS
SELECT ps.mes, ps.ano, ps.negocio_id,
       n.nome          AS negocio_nome,
       COUNT(*)        AS num_funcionarios,
       SUM(ps.salario_bruto)            AS total_bruto,
       SUM(ps.irt_calculado)            AS total_irt,
       SUM(ps.inss_trabalhador)         AS total_inss_trab,
       SUM(ps.inss_empresa)             AS total_inss_emp,
       SUM(ps.total_agt)                AS total_agt,
       SUM(ps.salario_liquido)          AS total_liquido,
       SUM(CASE WHEN ps.pago THEN ps.salario_liquido ELSE 0 END) AS total_pago
  FROM pagamentos_salariais ps
  LEFT JOIN negocios n ON n.id = ps.negocio_id
 GROUP BY ps.mes, ps.ano, ps.negocio_id, n.nome;

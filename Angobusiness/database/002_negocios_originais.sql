-- ════════════════════════════════════════════════════════
--  AngoBusiness v3 — Fase 2: Os 5 Negócios Originais
--  database/002_negocios_originais.sql
-- ════════════════════════════════════════════════════════

-- ── GELADOS ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS gelados_sabores (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(150) NOT NULL,
  preco       NUMERIC(10,2) NOT NULL DEFAULT 0,
  meta_vendas INTEGER DEFAULT 0,
  activo      BOOLEAN DEFAULT TRUE,
  criado_em   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gelados_ingredientes (
  id          SERIAL PRIMARY KEY,
  sabor_id    INTEGER REFERENCES gelados_sabores(id) ON DELETE CASCADE,
  nome        VARCHAR(150) NOT NULL,
  qtd         NUMERIC(10,3) NOT NULL,
  unidade     VARCHAR(20) DEFAULT 'kg',
  preco_unit  NUMERIC(12,4) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS gelados_producoes (
  id            SERIAL PRIMARY KEY,
  sabor_id      INTEGER REFERENCES gelados_sabores(id) ON DELETE CASCADE,
  data          DATE NOT NULL DEFAULT CURRENT_DATE,
  qtd_produzida INTEGER DEFAULT 0,
  qtd_vendida   INTEGER DEFAULT 0,
  criado_em     TIMESTAMP DEFAULT NOW()
);

-- View: KPIs de gelados
CREATE OR REPLACE VIEW v_gelados_stats AS
SELECT
  COALESCE(SUM(gp.qtd_vendida * gs.preco), 0)                      AS receita,
  COALESCE(SUM(gp.qtd_vendida * (
    SELECT COALESCE(SUM(gi.qtd * gi.preco_unit), 0)
    FROM gelados_ingredientes gi WHERE gi.sabor_id = gs.id
  )), 0)                                                             AS custo,
  COUNT(DISTINCT gs.id)                                              AS num_sabores,
  COALESCE(SUM(gp.qtd_vendida), 0)                                  AS total_vendido
FROM gelados_sabores gs
LEFT JOIN gelados_producoes gp ON gp.sabor_id = gs.id
WHERE gs.activo = TRUE;

-- ── DOCES ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS doces_receitas (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(150) NOT NULL,
  categoria   VARCHAR(50) DEFAULT 'Doce',
  preco       NUMERIC(10,2) NOT NULL DEFAULT 0,
  rendimento  INTEGER DEFAULT 1,
  meta_vendas INTEGER DEFAULT 0,
  activo      BOOLEAN DEFAULT TRUE,
  criado_em   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS doces_ingredientes (
  id          SERIAL PRIMARY KEY,
  receita_id  INTEGER REFERENCES doces_receitas(id) ON DELETE CASCADE,
  nome        VARCHAR(150) NOT NULL,
  qtd         NUMERIC(10,3) NOT NULL,
  unidade     VARCHAR(20) DEFAULT 'kg',
  preco_unit  NUMERIC(12,4) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS doces_producoes (
  id            SERIAL PRIMARY KEY,
  receita_id    INTEGER REFERENCES doces_receitas(id) ON DELETE CASCADE,
  data          DATE NOT NULL DEFAULT CURRENT_DATE,
  qtd_produzida INTEGER DEFAULT 0,
  qtd_vendida   INTEGER DEFAULT 0,
  criado_em     TIMESTAMP DEFAULT NOW()
);

-- View: KPIs de doces
CREATE OR REPLACE VIEW v_doces_stats AS
SELECT
  COALESCE(SUM(dp.qtd_vendida * dr.preco), 0)                                   AS receita,
  COALESCE(SUM(dp.qtd_vendida * (
    SELECT COALESCE(SUM(di.qtd * di.preco_unit), 0) / GREATEST(dr2.rendimento, 1)
    FROM doces_ingredientes di
    JOIN doces_receitas dr2 ON dr2.id = di.receita_id
    WHERE di.receita_id = dr.id
  )), 0)                                                                          AS custo,
  COUNT(DISTINCT dr.id)                                                           AS num_receitas,
  COALESCE(SUM(dp.qtd_vendida), 0)                                               AS total_vendido
FROM doces_receitas dr
LEFT JOIN doces_producoes dp ON dp.receita_id = dr.id
WHERE dr.activo = TRUE;

-- ── ROUPAS ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS roupas_produtos (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(200) NOT NULL,
  tamanhos    VARCHAR(100),
  cores       VARCHAR(100),
  p_compra    NUMERIC(10,2) DEFAULT 0,
  p_venda     NUMERIC(10,2) NOT NULL DEFAULT 0,
  stock       INTEGER DEFAULT 0,
  stock_min   INTEGER DEFAULT 5,
  meta_vendas INTEGER DEFAULT 0,
  activo      BOOLEAN DEFAULT TRUE,
  criado_em   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS roupas_vendas (
  id          SERIAL PRIMARY KEY,
  produto_id  INTEGER REFERENCES roupas_produtos(id) ON DELETE CASCADE,
  qtd         INTEGER NOT NULL DEFAULT 1,
  preco       NUMERIC(10,2) NOT NULL,
  data        DATE NOT NULL DEFAULT CURRENT_DATE,
  criado_em   TIMESTAMP DEFAULT NOW()
);

-- View: KPIs de roupas
CREATE OR REPLACE VIEW v_roupas_stats AS
SELECT
  COALESCE(SUM(rv.qtd * rv.preco), 0)                AS receita,
  COALESCE(SUM(rv.qtd * rp.p_compra), 0)             AS custo,
  COUNT(DISTINCT rp.id)                               AS num_produtos,
  COALESCE(SUM(rv.qtd), 0)                            AS total_vendido,
  COUNT(DISTINCT CASE WHEN rp.stock <= rp.stock_min THEN rp.id END) AS stock_baixo
FROM roupas_produtos rp
LEFT JOIN roupas_vendas rv ON rv.produto_id = rp.id
WHERE rp.activo = TRUE;

-- ── CRECHE ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS creche_pacotes (
  id          SERIAL PRIMARY KEY,
  negocio_id  INTEGER DEFAULT 4,
  nome        VARCHAR(100) NOT NULL,
  descricao   TEXT,
  preco       NUMERIC(10,2) DEFAULT 0
);

INSERT INTO creche_pacotes (negocio_id, nome, descricao, preco) VALUES
  (4, 'Integral',      '7h–17h período completo',              25000),
  (4, 'Meio Período',  'Manhã ou tarde 4h/dia',                18000),
  (4, 'Inglês + ATL',  'Inglês e actividades lúdicas',         32000),
  (4, 'Só Inglês',     '2×/semana, 1h por aula',               12000)
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS creche_criancas (
  id           SERIAL PRIMARY KEY,
  nome         VARCHAR(200) NOT NULL,
  data_nasc    DATE,
  responsavel  VARCHAR(200),
  pacote_id    INTEGER REFERENCES creche_pacotes(id),
  mensalidade  NUMERIC(10,2) DEFAULT 0,
  pago         BOOLEAN DEFAULT FALSE,
  activo       BOOLEAN DEFAULT TRUE,
  criado_em    TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS creche_despesas (
  id          SERIAL PRIMARY KEY,
  categoria   VARCHAR(80) NOT NULL,
  valor       NUMERIC(10,2) NOT NULL,
  data        DATE NOT NULL DEFAULT CURRENT_DATE,
  descricao   TEXT,
  criado_em   TIMESTAMP DEFAULT NOW()
);

-- View: KPIs da creche
CREATE OR REPLACE VIEW v_creche_stats AS
SELECT
  COALESCE((SELECT SUM(mensalidade) FROM creche_criancas WHERE pago = TRUE AND activo = TRUE), 0)  AS receita,
  COALESCE((SELECT SUM(valor) FROM creche_despesas), 0)                                             AS custo_despesas,
  (SELECT COUNT(*) FROM creche_criancas WHERE activo = TRUE)                                        AS num_criancas,
  (SELECT COUNT(*) FROM creche_criancas WHERE pago = FALSE AND activo = TRUE)                       AS mensalidades_pendentes;

-- ── MOTORIZADA ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS moto_motos (
  id          SERIAL PRIMARY KEY,
  modelo      VARCHAR(100) NOT NULL,
  matricula   VARCHAR(30) UNIQUE,
  ano         INTEGER,
  km          INTEGER DEFAULT 0,
  estado      VARCHAR(30) DEFAULT 'Operacional',
  activo      BOOLEAN DEFAULT TRUE,
  criado_em   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS moto_viagens (
  id          SERIAL PRIMARY KEY,
  moto_id     INTEGER REFERENCES moto_motos(id) ON DELETE CASCADE,
  data        DATE NOT NULL DEFAULT CURRENT_DATE,
  hora        TIME,
  origem      VARCHAR(200),
  destino     VARCHAR(200),
  valor       NUMERIC(10,2) NOT NULL DEFAULT 0,
  pagamento   VARCHAR(50) DEFAULT 'Numerário',
  criado_em   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS moto_alugueres (
  id          SERIAL PRIMARY KEY,
  moto_id     INTEGER REFERENCES moto_motos(id) ON DELETE CASCADE,
  cliente     VARCHAR(200) NOT NULL,
  contacto    VARCHAR(50),
  data_inicio DATE NOT NULL,
  data_fim    DATE NOT NULL,
  valor_dia   NUMERIC(10,2) NOT NULL DEFAULT 0,
  pago        BOOLEAN DEFAULT FALSE,
  criado_em   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS moto_custos (
  id          SERIAL PRIMARY KEY,
  moto_id     INTEGER REFERENCES moto_motos(id) ON DELETE CASCADE,
  categoria   VARCHAR(80) NOT NULL,
  valor       NUMERIC(10,2) NOT NULL,
  data        DATE NOT NULL DEFAULT CURRENT_DATE,
  descricao   TEXT,
  criado_em   TIMESTAMP DEFAULT NOW()
);

-- View: KPIs das motos
CREATE OR REPLACE VIEW v_moto_stats AS
SELECT
  COALESCE((SELECT SUM(valor) FROM moto_viagens), 0)                                      AS receita_viagens,
  COALESCE((SELECT SUM(valor_dia * (data_fim - data_inicio + 1)) FROM moto_alugueres WHERE pago = TRUE), 0) AS receita_alugueres,
  COALESCE((SELECT SUM(valor) FROM moto_custos), 0)                                       AS custo,
  (SELECT COUNT(*) FROM moto_motos WHERE activo = TRUE)                                   AS num_motos,
  (SELECT COUNT(*) FROM moto_viagens)                                                     AS num_viagens;

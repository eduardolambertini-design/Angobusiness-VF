-- ════════════════════════════════════════════════════════
-- AngoBusiness — Migração 004: Cabeleireiro, Imóveis e Marmitas
-- ════════════════════════════════════════════════════════

-- ══════════════════════════════════════════════════════════
-- MÓDULO: CABELEIREIRO
-- ══════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS cab_clientes (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(200) NOT NULL,
  telefone    VARCHAR(30),
  email       VARCHAR(100),
  data_nasc   DATE,
  obs         TEXT,
  activo      BOOLEAN DEFAULT TRUE,
  criado_em   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cab_servicos (
  id            SERIAL PRIMARY KEY,
  nome          VARCHAR(200) NOT NULL,
  descricao     TEXT,
  preco         NUMERIC(10,2) NOT NULL,
  duracao_min   INTEGER DEFAULT 60,
  categoria     VARCHAR(50) DEFAULT 'Cabelo',
  activo        BOOLEAN DEFAULT TRUE,
  criado_em     TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cab_materiais (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(200) NOT NULL,
  unidade     VARCHAR(20) DEFAULT 'un',
  preco_unit  NUMERIC(10,2) NOT NULL DEFAULT 0,
  stock       NUMERIC(10,3) DEFAULT 0,
  stock_min   NUMERIC(10,3) DEFAULT 1,
  activo      BOOLEAN DEFAULT TRUE,
  criado_em   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cab_servico_materiais (
  id          SERIAL PRIMARY KEY,
  servico_id  INTEGER REFERENCES cab_servicos(id) ON DELETE CASCADE,
  material_id INTEGER REFERENCES cab_materiais(id),
  qtd         NUMERIC(10,3) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS cab_atendimentos (
  id              SERIAL PRIMARY KEY,
  cliente_id      INTEGER REFERENCES cab_clientes(id),
  servico_id      INTEGER REFERENCES cab_servicos(id),
  data            DATE NOT NULL DEFAULT CURRENT_DATE,
  hora            TIME,
  valor_cobrado   NUMERIC(10,2) NOT NULL,
  custo_materiais NUMERIC(10,2) DEFAULT 0,
  observacoes     TEXT,
  pago            BOOLEAN DEFAULT TRUE,
  criado_em       TIMESTAMP DEFAULT NOW()
);

CREATE OR REPLACE VIEW v_cab_rentabilidade AS
SELECT
  ca.id,
  ca.data,
  ca.hora,
  COALESCE(cc.nome, 'Cliente Eventual') AS cliente_nome,
  COALESCE(cs.nome, 'Serviço Avulso')   AS servico_nome,
  COALESCE(cs.categoria, 'Outro')        AS categoria,
  ca.valor_cobrado,
  ca.custo_materiais,
  (ca.valor_cobrado - ca.custo_materiais) AS lucro,
  ca.pago,
  ca.observacoes
FROM cab_atendimentos ca
LEFT JOIN cab_clientes cc ON cc.id = ca.cliente_id
LEFT JOIN cab_servicos cs ON cs.id = ca.servico_id;

-- ── Seed: 14 Serviços ──────────────────────────────────────
INSERT INTO cab_servicos (nome, descricao, preco, duracao_min, categoria) VALUES
  ('Corte Feminino',         'Corte de cabelo feminino + escova',       2500,  60, 'Cabelo'),
  ('Corte Masculino',        'Corte de cabelo masculino',               1500,  30, 'Cabelo'),
  ('Escova Lisa',            'Escova lisa com chapinha',                3500,  75, 'Cabelo'),
  ('Tranças Africanas',      'Tranças tradicionais africanas',          8000, 180, 'Tranças'),
  ('Box Braids',             'Box braids completas',                   12000, 240, 'Tranças'),
  ('Coloração Simples',      'Coloração de uma cor',                    6000,  90, 'Coloração'),
  ('Madeixas / Mechas',      'Madeixas ou mechas coloridas',            9000, 150, 'Coloração'),
  ('Hidratação Profunda',    'Máscara hidratante com vapor',            4000,  60, 'Tratamento'),
  ('Tratamento Anticaída',   'Tratamento para queda de cabelo',         5500,  75, 'Tratamento'),
  ('Alisamento Definitivo',  'Alisamento químico definitivo',          15000, 180, 'Química'),
  ('Relaxamento',            'Relaxamento com creme alisante',          7000, 120, 'Química'),
  ('Manicure',               'Manicure completa',                       2000,  45, 'Unhas'),
  ('Pedicure',               'Pedicure completa',                       2500,  60, 'Unhas'),
  ('Design de Sobrancelha',  'Modelagem de sobrancelha',                1000,  20, 'Estética')
ON CONFLICT DO NOTHING;

-- ── Seed: 16 Materiais ─────────────────────────────────────
INSERT INTO cab_materiais (nome, unidade, preco_unit, stock, stock_min) VALUES
  ('Shampoo Profissional',    'un',    2500, 10, 2),
  ('Condicionador',           'un',    2000, 10, 2),
  ('Tinta Cabelo',            'caixa', 3500,  8, 2),
  ('Activador Oxidante',      'un',     800, 10, 3),
  ('Creme Alisante',          'kg',    4500,  4, 1),
  ('Neutralizante',           'un',    1200,  8, 2),
  ('Máscara Hidratante',      'kg',    1800,  6, 1),
  ('Tintura Madeixas',        'un',    4000,  6, 2),
  ('Papel Alumínio',          'rolo',   500,  5, 1),
  ('Elásticos para Tranças',  'pct',    200, 20, 5),
  ('Esmalte Colorido',        'un',     600, 15, 3),
  ('Acetona',                 'un',     400,  8, 2),
  ('Base Coat',               'un',     700,  6, 2),
  ('Top Coat',                'un',     700,  6, 2),
  ('Cera Depilatória',        'un',    1500,  4, 1),
  ('Creme Pós-Depilação',     'un',     900,  4, 1)
ON CONFLICT DO NOTHING;


-- ══════════════════════════════════════════════════════════
-- MÓDULO: IMÓVEIS
-- ══════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS imov_clientes (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(200) NOT NULL,
  telefone    VARCHAR(30),
  email       VARCHAR(100),
  tipo        VARCHAR(20) DEFAULT 'Arrendatário'
              CHECK (tipo IN ('Arrendatário','Proprietário','Comprador','Vendedor')),
  bi          VARCHAR(50),
  obs         TEXT,
  activo      BOOLEAN DEFAULT TRUE,
  criado_em   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS imov_imoveis (
  id                SERIAL PRIMARY KEY,
  referencia        VARCHAR(50) UNIQUE,
  tipo              VARCHAR(50) NOT NULL
                    CHECK (tipo IN ('Apartamento','Vivenda','Escritório','Loja','Terreno','Armazém','Outro')),
  descricao         TEXT,
  morada            TEXT NOT NULL,
  zona              VARCHAR(100),
  area_m2           NUMERIC(10,2),
  num_quartos       INTEGER DEFAULT 0,
  num_casas_banho   INTEGER DEFAULT 0,
  valor_venda       NUMERIC(15,2),
  valor_renda_mes   NUMERIC(12,2),
  estado            VARCHAR(30) DEFAULT 'Disponível'
                    CHECK (estado IN ('Disponível','Arrendado','Vendido','Em Obras','Reservado')),
  proprietario_id   INTEGER REFERENCES imov_clientes(id),
  obs               TEXT,
  activo            BOOLEAN DEFAULT TRUE,
  criado_em         TIMESTAMP DEFAULT NOW(),
  actualizado_em    TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS imov_contratos (
  id            SERIAL PRIMARY KEY,
  imovel_id     INTEGER REFERENCES imov_imoveis(id),
  cliente_id    INTEGER REFERENCES imov_clientes(id),
  tipo          VARCHAR(20) DEFAULT 'Arrendamento'
                CHECK (tipo IN ('Arrendamento','Venda')),
  data_inicio   DATE NOT NULL,
  data_fim      DATE,
  valor_mensal  NUMERIC(12,2),
  valor_total   NUMERIC(15,2),
  deposito      NUMERIC(12,2) DEFAULT 0,
  estado        VARCHAR(30) DEFAULT 'Activo'
                CHECK (estado IN ('Activo','Terminado','Cancelado')),
  obs           TEXT,
  criado_em     TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS imov_pagamentos_renda (
  id              SERIAL PRIMARY KEY,
  contrato_id     INTEGER REFERENCES imov_contratos(id),
  mes             SMALLINT NOT NULL,
  ano             INTEGER  NOT NULL,
  valor           NUMERIC(12,2) NOT NULL,
  data_pagamento  DATE,
  pago            BOOLEAN DEFAULT FALSE,
  metodo          VARCHAR(50),
  obs             TEXT,
  criado_em       TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS imov_config_comissoes (
  id              SERIAL PRIMARY KEY,
  tipo_negocio    VARCHAR(20) NOT NULL
                  CHECK (tipo_negocio IN ('Venda','Arrendamento')),
  valor_min       NUMERIC(15,2) DEFAULT 0,
  valor_max       NUMERIC(15,2),
  taxa_percent    NUMERIC(5,2) NOT NULL,
  descricao       VARCHAR(200),
  activo          BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS imov_intermediacoes (
  id              SERIAL PRIMARY KEY,
  imovel_id       INTEGER REFERENCES imov_imoveis(id),
  cliente_id      INTEGER REFERENCES imov_clientes(id),
  tipo            VARCHAR(20) NOT NULL
                  CHECK (tipo IN ('Venda','Arrendamento')),
  valor_negocio   NUMERIC(15,2) NOT NULL,
  taxa_percent    NUMERIC(5,2) NOT NULL,
  comissao        NUMERIC(12,2) NOT NULL,
  data            DATE NOT NULL DEFAULT CURRENT_DATE,
  descricao       TEXT,
  pago            BOOLEAN DEFAULT FALSE,
  criado_em       TIMESTAMP DEFAULT NOW()
);

CREATE OR REPLACE VIEW v_imov_rentabilidade AS
SELECT
  ii.id,
  ii.referencia,
  ii.tipo        AS tipo_imovel,
  ii.morada,
  ii.zona,
  ii.estado,
  ii.valor_renda_mes,
  ii.valor_venda,
  COUNT(DISTINCT ic.id)                                          AS num_contratos,
  COALESCE(SUM(pr.valor) FILTER (WHERE pr.pago = TRUE), 0)      AS total_rendas_recebidas,
  COALESCE(SUM(imed.comissao), 0)                               AS total_comissoes
FROM imov_imoveis ii
LEFT JOIN imov_contratos ic   ON ic.imovel_id   = ii.id
LEFT JOIN imov_pagamentos_renda pr ON pr.contrato_id = ic.id
LEFT JOIN imov_intermediacoes imed ON imed.imovel_id = ii.id
GROUP BY ii.id, ii.referencia, ii.tipo, ii.morada, ii.zona,
         ii.estado, ii.valor_renda_mes, ii.valor_venda;

-- ── Seed: 4 configurações de comissão ──────────────────────
-- Validação: 5.000.000 Kz venda → taxa 5% → comissão 250.000 Kz ✓
INSERT INTO imov_config_comissoes (tipo_negocio, valor_min, valor_max, taxa_percent, descricao) VALUES
  ('Venda',        0,         9999999,   5, 'Venda até 10M Kz — 5%'),
  ('Venda',        10000000,  999999999, 4, 'Venda acima de 10M Kz — 4%'),
  ('Arrendamento', 0,         199999,    8, 'Arrendamento até 200K/mês — 8% da 1ª mensalidade'),
  ('Arrendamento', 200000,    999999999, 6, 'Arrendamento ≥ 200K/mês — 6% da 1ª mensalidade')
ON CONFLICT DO NOTHING;


-- ══════════════════════════════════════════════════════════
-- MÓDULO: MARMITAS
-- ══════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS mar_inventario (
  id              SERIAL PRIMARY KEY,
  nome            VARCHAR(200) NOT NULL,
  unidade         VARCHAR(20)  DEFAULT 'kg',
  preco_unit      NUMERIC(10,2) NOT NULL DEFAULT 0,
  stock           NUMERIC(12,3) DEFAULT 0,
  stock_min       NUMERIC(12,3) DEFAULT 1,
  categoria       VARCHAR(50)  DEFAULT 'Outros',
  activo          BOOLEAN DEFAULT TRUE,
  criado_em       TIMESTAMP DEFAULT NOW(),
  actualizado_em  TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mar_compras (
  id              SERIAL PRIMARY KEY,
  inventario_id   INTEGER REFERENCES mar_inventario(id),
  quantidade      NUMERIC(12,3) NOT NULL,
  preco_unit      NUMERIC(10,2) NOT NULL,
  total           NUMERIC(12,2) NOT NULL,
  data            DATE NOT NULL DEFAULT CURRENT_DATE,
  fornecedor      VARCHAR(200),
  obs             TEXT,
  criado_em       TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mar_pratos (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(200) NOT NULL,
  descricao   TEXT,
  preco_venda NUMERIC(10,2) NOT NULL,
  porcoes     INTEGER DEFAULT 1,
  categoria   VARCHAR(50) DEFAULT 'Principal',
  activo      BOOLEAN DEFAULT TRUE,
  criado_em   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mar_prato_ingredientes (
  id            SERIAL PRIMARY KEY,
  prato_id      INTEGER REFERENCES mar_pratos(id) ON DELETE CASCADE,
  inventario_id INTEGER REFERENCES mar_inventario(id),
  quantidade    NUMERIC(10,3) NOT NULL,
  unidade       VARCHAR(20) DEFAULT 'kg'
);

CREATE TABLE IF NOT EXISTS mar_prato_custos_prod (
  id              SERIAL PRIMARY KEY,
  prato_id        INTEGER REFERENCES mar_pratos(id),
  mes             SMALLINT NOT NULL,
  ano             INTEGER  NOT NULL,
  custo_calculado NUMERIC(10,2) DEFAULT 0,
  calculado_em    TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mar_vendas (
  id               SERIAL PRIMARY KEY,
  prato_id         INTEGER REFERENCES mar_pratos(id),
  data             DATE NOT NULL DEFAULT CURRENT_DATE,
  quantidade       INTEGER NOT NULL DEFAULT 1,
  preco_unit       NUMERIC(10,2) NOT NULL,
  total            NUMERIC(12,2) NOT NULL,
  cliente          VARCHAR(200),
  metodo_pagamento VARCHAR(50) DEFAULT 'Numerário',
  criado_em        TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mar_custos_fixos (
  id          SERIAL PRIMARY KEY,
  descricao   VARCHAR(200) NOT NULL,
  valor       NUMERIC(12,2) NOT NULL,
  mes         SMALLINT NOT NULL,
  ano         INTEGER  NOT NULL,
  categoria   VARCHAR(50) DEFAULT 'Operacional',
  criado_em   TIMESTAMP DEFAULT NOW()
);

-- ── View: custo por prato ──────────────────────────────────
CREATE OR REPLACE VIEW v_mar_custo_prato AS
SELECT
  mp.id          AS prato_id,
  mp.nome        AS prato_nome,
  mp.preco_venda,
  mp.categoria,
  COALESCE(SUM(mpi.quantidade * mi.preco_unit), 0)  AS custo_ingredientes,
  mp.preco_venda - COALESCE(SUM(mpi.quantidade * mi.preco_unit), 0) AS margem_bruta,
  CASE WHEN mp.preco_venda > 0
    THEN ROUND(
      (mp.preco_venda - COALESCE(SUM(mpi.quantidade * mi.preco_unit), 0))
      / mp.preco_venda * 100, 1)
    ELSE 0
  END AS margem_percent
FROM mar_pratos mp
LEFT JOIN mar_prato_ingredientes mpi ON mpi.prato_id      = mp.id
LEFT JOIN mar_inventario         mi  ON mi.id             = mpi.inventario_id
WHERE mp.activo = TRUE
GROUP BY mp.id, mp.nome, mp.preco_venda, mp.categoria;

-- ── Função: KPIs mensais ───────────────────────────────────
CREATE OR REPLACE FUNCTION fn_mar_kpis(p_mes INTEGER, p_ano INTEGER)
RETURNS TABLE (
  receitas          NUMERIC,
  custos_variaveis  NUMERIC,
  custos_fixos_mes  NUMERIC,
  lucro             NUMERIC,
  num_vendas        BIGINT,
  ticket_medio      NUMERIC,
  break_even_vendas NUMERIC
) AS $$
DECLARE
  v_receitas  NUMERIC;
  v_num       BIGINT;
  v_ticket    NUMERIC;
  v_cv        NUMERIC;
  v_cf        NUMERIC;
  v_lucro     NUMERIC;
  v_be        NUMERIC;
BEGIN
  SELECT COALESCE(SUM(total),0), COUNT(*), COALESCE(AVG(total),0)
    INTO v_receitas, v_num, v_ticket
    FROM mar_vendas
   WHERE EXTRACT(MONTH FROM data) = p_mes
     AND EXTRACT(YEAR  FROM data) = p_ano;

  -- custos variáveis = soma(custo_ingredientes / preco_venda * total_venda)
  SELECT COALESCE(SUM(
    v.total * COALESCE(
      (SELECT SUM(i2.quantidade * inv.preco_unit)
         FROM mar_prato_ingredientes i2
         JOIN mar_inventario inv ON inv.id = i2.inventario_id
        WHERE i2.prato_id = v.prato_id),0)
    / NULLIF((SELECT mp2.preco_venda FROM mar_pratos mp2 WHERE mp2.id = v.prato_id),0)
  ), 0)
    INTO v_cv
    FROM mar_vendas v
   WHERE EXTRACT(MONTH FROM v.data) = p_mes
     AND EXTRACT(YEAR  FROM v.data) = p_ano;

  SELECT COALESCE(SUM(valor),0)
    INTO v_cf
    FROM mar_custos_fixos
   WHERE mes = p_mes AND ano = p_ano;

  v_lucro := v_receitas - v_cv - v_cf;

  -- Break-even em nº de marmitas
  v_be := CASE
    WHEN v_num > 0 AND v_ticket > 0 AND (v_ticket - v_cv / NULLIF(v_num,0)) > 0
    THEN ROUND(v_cf / (v_ticket - v_cv / NULLIF(v_num,0)), 0)
    ELSE 0
  END;

  RETURN QUERY SELECT
    ROUND(v_receitas, 2),
    ROUND(v_cv,       2),
    ROUND(v_cf,       2),
    ROUND(v_lucro,    2),
    v_num,
    ROUND(v_ticket,   2),
    COALESCE(v_be, 0);
END;
$$ LANGUAGE plpgsql;

-- ── Trigger: actualiza stock ao registar compra ────────────
CREATE OR REPLACE FUNCTION trg_mar_inv_compra_fn()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE mar_inventario
     SET stock          = stock + NEW.quantidade,
         preco_unit     = NEW.preco_unit,
         actualizado_em = NOW()
   WHERE id = NEW.inventario_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_mar_inv ON mar_compras;
CREATE TRIGGER trg_mar_inv
  AFTER INSERT ON mar_compras
  FOR EACH ROW EXECUTE FUNCTION trg_mar_inv_compra_fn();

-- ── Seed: 16 produtos de inventário ───────────────────────
INSERT INTO mar_inventario (nome, unidade, preco_unit, stock, stock_min, categoria) VALUES
  ('Arroz',              'kg',    300, 50,  10, 'Grãos'),
  ('Feijão Frade',       'kg',    450, 20,   5, 'Grãos'),
  ('Frango (Peito)',     'kg',   1200, 15,   5, 'Proteína'),
  ('Carne de Vaca',      'kg',   2500, 10,   3, 'Proteína'),
  ('Peixe Carapau',      'kg',    800, 12,   4, 'Proteína'),
  ('Óleo de Palma',      'L',     600, 10,   3, 'Condimento'),
  ('Alho',               'kg',   1800,  2,   1, 'Condimento'),
  ('Cebola',             'kg',    400,  8,   2, 'Legumes'),
  ('Tomate',             'kg',    500,  6,   2, 'Legumes'),
  ('Couve',              'kg',    300,  5,   1, 'Legumes'),
  ('Mandioca',           'kg',    250, 20,   5, 'Féculas'),
  ('Farinha de Milho',   'kg',    280, 20,   5, 'Féculas'),
  ('Sal',                'kg',    200,  5,   1, 'Tempero'),
  ('Pimenta',            'g',     800,500,  50, 'Tempero'),
  ('Vinagre',            'L',     350,  3,   1, 'Tempero'),
  ('Massa (Spaghetti)',  'kg',    500, 10,   3, 'Massa')
ON CONFLICT DO NOTHING;

-- ── Seed: 8 pratos ─────────────────────────────────────────
INSERT INTO mar_pratos (nome, descricao, preco_venda, porcoes, categoria) VALUES
  ('Frango Grelhado + Arroz', 'Peito de frango grelhado com arroz e couve',   2500, 1, 'Principal'),
  ('Muamba de Frango',        'Frango com molho muamba, arroz e funge',        3000, 1, 'Principal'),
  ('Peixe Frito + Funge',     'Carapau frito com funge e couve refogada',      2000, 1, 'Principal'),
  ('Carne Assada + Massa',    'Carne de vaca assada com massa e salada',       3500, 1, 'Principal'),
  ('Feijão + Arroz + Ovo',    'Feijão frade com arroz e ovo cozido',           1500, 1, 'Económico'),
  ('Calulu de Peixe',         'Calulu tradicional com arroz branco',           2800, 1, 'Tradicional'),
  ('Marmita Vegetariana',     'Arroz, feijão e legumes refogados',             1800, 1, 'Vegetariano'),
  ('Sopa de Galinha',         'Sopa nutritiva com frango, legumes e massa',    1200, 1, 'Sopa')
ON CONFLICT DO NOTHING;

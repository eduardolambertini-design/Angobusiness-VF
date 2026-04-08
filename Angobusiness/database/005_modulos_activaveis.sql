-- ════════════════════════════════════════════════════════
-- AngoBusiness — Migração 005: Módulos Activáveis
-- ════════════════════════════════════════════════════════

-- ── Adicionar colunas de sidebar à tabela negocios ────────
ALTER TABLE negocios ADD COLUMN IF NOT EXISTS sidebar_fixo     BOOLEAN DEFAULT FALSE;
ALTER TABLE negocios ADD COLUMN IF NOT EXISTS sidebar_activo   BOOLEAN DEFAULT FALSE;
ALTER TABLE negocios ADD COLUMN IF NOT EXISTS tipo_actividade  VARCHAR(50);

-- ── Marcar os 8 módulos fixos existentes ─────────────────
UPDATE negocios SET sidebar_fixo=TRUE, sidebar_activo=TRUE, tipo_actividade='gelados'       WHERE nome ILIKE '%gelad%';
UPDATE negocios SET sidebar_fixo=TRUE, sidebar_activo=TRUE, tipo_actividade='doces'         WHERE nome ILIKE '%doce%' OR nome ILIKE '%salgado%';
UPDATE negocios SET sidebar_fixo=TRUE, sidebar_activo=TRUE, tipo_actividade='roupas'        WHERE nome ILIKE '%roupa%';
UPDATE negocios SET sidebar_fixo=TRUE, sidebar_activo=TRUE, tipo_actividade='creche'        WHERE nome ILIKE '%creche%';
UPDATE negocios SET sidebar_fixo=TRUE, sidebar_activo=TRUE, tipo_actividade='moto'          WHERE nome ILIKE '%motorizada%' OR nome ILIKE '%moto%';
UPDATE negocios SET sidebar_fixo=TRUE, sidebar_activo=TRUE, tipo_actividade='cabeleireiro'  WHERE nome ILIKE '%cabeleireiro%';
UPDATE negocios SET sidebar_fixo=TRUE, sidebar_activo=TRUE, tipo_actividade='imoveis'       WHERE nome ILIKE '%imóv%' OR nome ILIKE '%imov%';
UPDATE negocios SET sidebar_fixo=TRUE, sidebar_activo=TRUE, tipo_actividade='marmitas'      WHERE nome ILIKE '%marmit%';

-- ── Inserir os 9 negócios activáveis ─────────────────────
INSERT INTO negocios (nome, tipo, descricao, inicio, responsavel, activo, sidebar_fixo, sidebar_activo, tipo_actividade)
VALUES
  ('Táxi / Transporte',      'transporte', 'Serviço de táxi e aluguer de viaturas', CURRENT_DATE, 'Admin', TRUE, FALSE, FALSE, 'taxi'),
  ('Ginásio & Fitness',      'desporto',   'Ginásio com planos de membros e aulas', CURRENT_DATE, 'Admin', TRUE, FALSE, FALSE, 'ginasio'),
  ('SPA & Bem-Estar',        'saude',      'Centro de SPA, massagens e estética',   CURRENT_DATE, 'Admin', TRUE, FALSE, FALSE, 'spa'),
  ('Restauração',            'alimentacao','Restaurante com menu e pedidos',         CURRENT_DATE, 'Admin', TRUE, FALSE, FALSE, 'restauracao'),
  ('Lavandaria',             'servicos',   'Serviços de lavagem e engomadoria',     CURRENT_DATE, 'Admin', TRUE, FALSE, FALSE, 'lavandaria'),
  ('Clínica / Saúde',        'saude',      'Clínica médica e serviços de saúde',    CURRENT_DATE, 'Admin', TRUE, FALSE, FALSE, 'clinica'),
  ('Escola de Condução',     'educacao',   'Escola de condução com planos e alunos',CURRENT_DATE, 'Admin', TRUE, FALSE, FALSE, 'escola_cond'),
  ('Segurança Privada',      'seguranca',  'Guarda e segurança privada',            CURRENT_DATE, 'Admin', TRUE, FALSE, FALSE, 'seguranca'),
  ('Mercearia / Mini-Mercado','comercio',  'Venda de produtos de mercearia',        CURRENT_DATE, 'Admin', TRUE, FALSE, FALSE, 'mercearia')
ON CONFLICT DO NOTHING;

-- ══════════════════════════════════════════════════════════
-- MÓDULO: TÁXI
-- ══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS taxi_viaturas (
  id          SERIAL PRIMARY KEY,
  marca       VARCHAR(100) NOT NULL,
  modelo      VARCHAR(100) NOT NULL,
  matricula   VARCHAR(30) UNIQUE NOT NULL,
  ano         INTEGER,
  cor         VARCHAR(50),
  km          INTEGER DEFAULT 0,
  estado      VARCHAR(30) DEFAULT 'Disponível' CHECK (estado IN ('Disponível','Em Serviço','Manutenção','Inactivo')),
  activo      BOOLEAN DEFAULT TRUE,
  criado_em   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS taxi_corridas (
  id              SERIAL PRIMARY KEY,
  viatura_id      INTEGER REFERENCES taxi_viaturas(id),
  data            DATE NOT NULL DEFAULT CURRENT_DATE,
  hora_inicio     TIME,
  hora_fim        TIME,
  origem          VARCHAR(200),
  destino         VARCHAR(200),
  valor           NUMERIC(10,2) NOT NULL,
  metodo_pagamento VARCHAR(50) DEFAULT 'Numerário',
  criado_em       TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS taxi_alugueres (
  id            SERIAL PRIMARY KEY,
  viatura_id    INTEGER REFERENCES taxi_viaturas(id),
  cliente       VARCHAR(200),
  contacto      VARCHAR(50),
  data_inicio   DATE NOT NULL,
  data_fim      DATE NOT NULL,
  valor_dia     NUMERIC(10,2) NOT NULL,
  total         NUMERIC(12,2),
  pago          BOOLEAN DEFAULT FALSE,
  obs           TEXT,
  criado_em     TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS taxi_custos (
  id          SERIAL PRIMARY KEY,
  viatura_id  INTEGER REFERENCES taxi_viaturas(id),
  categoria   VARCHAR(50) DEFAULT 'Combustível' CHECK (categoria IN ('Combustível','Manutenção','Seguro','Imposto','Outro')),
  valor       NUMERIC(10,2) NOT NULL,
  data        DATE NOT NULL DEFAULT CURRENT_DATE,
  descricao   TEXT,
  criado_em   TIMESTAMP DEFAULT NOW()
);

-- ══════════════════════════════════════════════════════════
-- MÓDULO: GINÁSIO
-- ══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS gin_planos (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(150) NOT NULL,
  descricao   TEXT,
  preco       NUMERIC(10,2) NOT NULL,
  duracao_dias INTEGER DEFAULT 30,
  activo      BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS gin_membros (
  id              SERIAL PRIMARY KEY,
  nome            VARCHAR(200) NOT NULL,
  telefone        VARCHAR(30),
  email           VARCHAR(100),
  data_nasc       DATE,
  plano_id        INTEGER REFERENCES gin_planos(id),
  data_inicio     DATE NOT NULL DEFAULT CURRENT_DATE,
  data_fim        DATE,
  estado          VARCHAR(20) DEFAULT 'Activo' CHECK (estado IN ('Activo','Suspenso','Expirado')),
  activo          BOOLEAN DEFAULT TRUE,
  criado_em       TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gin_aulas (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(150) NOT NULL,
  descricao   TEXT,
  instrutor   VARCHAR(150),
  horario     VARCHAR(100),
  vagas       INTEGER DEFAULT 20,
  activo      BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS gin_equipamentos (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(150) NOT NULL,
  categoria   VARCHAR(50),
  estado      VARCHAR(30) DEFAULT 'Bom' CHECK (estado IN ('Bom','Regular','Avariado')),
  data_compra DATE,
  valor       NUMERIC(10,2),
  obs         TEXT,
  activo      BOOLEAN DEFAULT TRUE,
  criado_em   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gin_custos_fixos (
  id          SERIAL PRIMARY KEY,
  descricao   VARCHAR(200) NOT NULL,
  valor       NUMERIC(12,2) NOT NULL,
  mes         SMALLINT NOT NULL,
  ano         INTEGER NOT NULL,
  categoria   VARCHAR(50) DEFAULT 'Operacional',
  criado_em   TIMESTAMP DEFAULT NOW()
);

-- Seed: 6 planos
INSERT INTO gin_planos (nome, descricao, preco, duracao_dias) VALUES
  ('Diário',              'Passe de 1 dia',                                 2000,   1),
  ('Mensal Básico',       'Acesso livre ao ginásio 30 dias',               15000,  30),
  ('Mensal Standard',     'Ginásio + 2 aulas de grupo por semana',         25000,  30),
  ('Trimestral',          'Acesso total 3 meses',                          60000,  90),
  ('Semestral',           'Acesso total 6 meses',                         100000, 180),
  ('Anual',               'Acesso total 12 meses — melhor preço',         180000, 365)
ON CONFLICT DO NOTHING;

-- Seed: 10 aulas
INSERT INTO gin_aulas (nome, descricao, instrutor, horario, vagas) VALUES
  ('Yoga',         'Yoga para todos os níveis',        'Instrutora Ana',  'Seg/Qua 07h00', 15),
  ('Spinning',     'Ciclismo indoor de alta intensidade','Instrutor João', 'Ter/Qui 06h30', 20),
  ('Pilates',      'Pilates para postura e equilíbrio', 'Instrutora Carla','Seg/Sex 08h00', 12),
  ('CrossFit',     'Treino funcional de alta intensidade','Instrutor Pedro','Ter/Qui 17h00',20),
  ('Boxe',         'Boxe e defesa pessoal',            'Instrutor Manuel','Qua/Sex 18h00', 15),
  ('Zumba',        'Dança fitness latino',              'Instrutora Rosa', 'Ter/Qui 19h00', 25),
  ('Musculação',   'Treino guiado de musculação',       'Instrutor Tiago', 'Flexível',      30),
  ('Natação',      'Aulas de natação adultos',          'Instrutor Luís',  'Seg/Qua/Sex 07h',15),
  ('GAP',          'Glúteos, abdominais e pernas',      'Instrutora Sofia', 'Ter/Qui 18h30',20),
  ('Stretching',   'Alongamento e flexibilidade',       'Instrutora Ana',  'Sex 08h00',     15)
ON CONFLICT DO NOTHING;

-- ══════════════════════════════════════════════════════════
-- MÓDULO: SPA
-- ══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS spa_clientes (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(200) NOT NULL,
  telefone    VARCHAR(30),
  email       VARCHAR(100),
  data_nasc   DATE,
  activo      BOOLEAN DEFAULT TRUE,
  criado_em   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS spa_servicos (
  id            SERIAL PRIMARY KEY,
  nome          VARCHAR(200) NOT NULL,
  descricao     TEXT,
  preco         NUMERIC(10,2) NOT NULL,
  duracao_min   INTEGER DEFAULT 60,
  categoria     VARCHAR(50) DEFAULT 'Massagem',
  activo        BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS spa_materiais (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(200) NOT NULL,
  unidade     VARCHAR(20) DEFAULT 'un',
  preco_unit  NUMERIC(10,2) DEFAULT 0,
  stock       NUMERIC(10,3) DEFAULT 0,
  stock_min   NUMERIC(10,3) DEFAULT 1,
  activo      BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS spa_sessoes (
  id              SERIAL PRIMARY KEY,
  cliente_id      INTEGER REFERENCES spa_clientes(id),
  servico_id      INTEGER REFERENCES spa_servicos(id),
  data            DATE NOT NULL DEFAULT CURRENT_DATE,
  hora            TIME,
  valor_cobrado   NUMERIC(10,2) NOT NULL,
  pago            BOOLEAN DEFAULT TRUE,
  observacoes     TEXT,
  criado_em       TIMESTAMP DEFAULT NOW()
);

-- Seed: 15 serviços de SPA
INSERT INTO spa_servicos (nome, descricao, preco, duracao_min, categoria) VALUES
  ('Massagem Relaxante',        'Massagem corporal de relaxamento',               5000,  60, 'Massagem'),
  ('Massagem Terapêutica',      'Massagem para alívio de tensões musculares',     7000,  90, 'Massagem'),
  ('Massagem com Pedras Quentes','Massagem com pedras de basalto aquecidas',      9000, 90, 'Massagem'),
  ('Massagem de Casal',         'Massagem simultânea para dois',                 15000, 60, 'Massagem'),
  ('Tratamento Facial Básico',  'Limpeza e hidratação facial',                    6000,  60, 'Facial'),
  ('Tratamento Facial Anti-Idade','Tratamento com produtos anti-envelhecimento', 9500,  75, 'Facial'),
  ('Peeling Facial',            'Esfoliação e renovação celular',                 7500,  60, 'Facial'),
  ('Manicure SPA',              'Manicure completa com hidratação',               3500,  45, 'Unhas'),
  ('Pedicure SPA',              'Pedicure completa com hidratação',               4500,  60, 'Unhas'),
  ('Depilação Cera (Pernas)',   'Depilação completa das pernas',                  6000,  60, 'Depilação'),
  ('Depilação Cera (Axilas)',   'Depilação das axilas',                           2000,  20, 'Depilação'),
  ('Banho de Imersão',          'Banho de banheira com sais e óleos essenciais',  4000,  45, 'Corpo'),
  ('Esfoliação Corporal',       'Esfoliação do corpo inteiro',                    6500,  60, 'Corpo'),
  ('Envolvimento Corporal',     'Envolvimento nutritivo com argila',              8000,  75, 'Corpo'),
  ('Aromaterapia',              'Sessão de aromaterapia e equilíbrio',            5500,  60, 'Terapia')
ON CONFLICT DO NOTHING;

-- Seed: 12 materiais de SPA
INSERT INTO spa_materiais (nome, unidade, preco_unit, stock, stock_min) VALUES
  ('Óleo de Massagem',        'L',    2500, 5, 1),
  ('Óleo Essencial Lavanda',  'ml',   4500, 3, 1),
  ('Óleo Essencial Rosa',     'ml',   6000, 2, 1),
  ('Pedras de Basalto',       'kit',  8000, 2, 1),
  ('Máscara Facial',          'un',   3000, 10, 2),
  ('Creme Hidratante',        'kg',   4000, 3, 1),
  ('Esfoliante Corporal',     'kg',   3500, 4, 1),
  ('Cera Depilatória',        'kg',   2500, 3, 1),
  ('Sais de Banho',           'kg',   1500, 5, 1),
  ('Argila Verde',            'kg',   2000, 3, 1),
  ('Toalhas',                 'un',    800, 30, 10),
  ('Velas Aromáticas',        'un',   1200, 10, 3)
ON CONFLICT DO NOTHING;

-- ══════════════════════════════════════════════════════════
-- MÓDULO: RESTAURAÇÃO
-- ══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS rest_ingredientes (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(200) NOT NULL,
  unidade     VARCHAR(20) DEFAULT 'kg',
  preco_unit  NUMERIC(10,2) DEFAULT 0,
  stock       NUMERIC(12,3) DEFAULT 0,
  activo      BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS rest_menu (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(200) NOT NULL,
  descricao   TEXT,
  categoria   VARCHAR(50) DEFAULT 'Principal',
  preco       NUMERIC(10,2) NOT NULL,
  custo       NUMERIC(10,2) DEFAULT 0,
  disponivel  BOOLEAN DEFAULT TRUE,
  activo      BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS rest_menu_ingredientes (
  id              SERIAL PRIMARY KEY,
  menu_id         INTEGER REFERENCES rest_menu(id) ON DELETE CASCADE,
  ingrediente_id  INTEGER REFERENCES rest_ingredientes(id),
  quantidade      NUMERIC(10,3) NOT NULL
);

CREATE TABLE IF NOT EXISTS rest_pedidos (
  id            SERIAL PRIMARY KEY,
  numero        SERIAL,
  mesa          VARCHAR(20),
  estado        VARCHAR(30) DEFAULT 'Aberto' CHECK (estado IN ('Aberto','Em Preparação','Servido','Pago','Cancelado')),
  total         NUMERIC(12,2) DEFAULT 0,
  metodo_pagamento VARCHAR(50),
  data          DATE NOT NULL DEFAULT CURRENT_DATE,
  hora_abertura TIME DEFAULT CURRENT_TIME,
  obs           TEXT,
  criado_em     TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rest_pedido_items (
  id          SERIAL PRIMARY KEY,
  pedido_id   INTEGER REFERENCES rest_pedidos(id) ON DELETE CASCADE,
  menu_id     INTEGER REFERENCES rest_menu(id),
  quantidade  INTEGER NOT NULL DEFAULT 1,
  preco_unit  NUMERIC(10,2) NOT NULL,
  subtotal    NUMERIC(10,2)
);

CREATE TABLE IF NOT EXISTS rest_despesas (
  id          SERIAL PRIMARY KEY,
  descricao   VARCHAR(200) NOT NULL,
  valor       NUMERIC(12,2) NOT NULL,
  categoria   VARCHAR(50) DEFAULT 'Ingredientes',
  data        DATE NOT NULL DEFAULT CURRENT_DATE,
  criado_em   TIMESTAMP DEFAULT NOW()
);

-- Seed: 15 ingredientes
INSERT INTO rest_ingredientes (nome, unidade, preco_unit, stock) VALUES
  ('Arroz',          'kg',   300, 50),
  ('Frango',         'kg',  1200, 20),
  ('Carne de Vaca',  'kg',  2500, 10),
  ('Peixe',          'kg',   800, 15),
  ('Feijão',         'kg',   450, 20),
  ('Óleo',           'L',    600, 10),
  ('Tomate',         'kg',   500, 10),
  ('Cebola',         'kg',   400, 10),
  ('Alho',           'kg',  1800,  2),
  ('Batata',         'kg',   350, 15),
  ('Massa',          'kg',   500, 10),
  ('Ovos',           'un',   150, 60),
  ('Sal',            'kg',   200,  5),
  ('Pimenta',        'g',    800, 200),
  ('Manteiga',       'kg',  1500,  3)
ON CONFLICT DO NOTHING;

-- Seed: 15 itens de menu
INSERT INTO rest_menu (nome, descricao, categoria, preco, custo) VALUES
  ('Frango Grelhado',        'Frango grelhado com arroz e salada',        'Principal',  3500, 1200),
  ('Peixe do Dia',           'Peixe fresco do dia com acompanhamento',    'Principal',  4000, 1500),
  ('Bife com Batatas',       'Bife de vaca com batatas fritas',           'Principal',  5000, 2000),
  ('Muamba de Frango',       'Muamba tradicional com arroz e funge',      'Tradicional',3800, 1400),
  ('Frango Assado',          'Meio frango assado com batatas',            'Principal',  4500, 1600),
  ('Peixe Frito',            'Carapau frito com funge e couve',           'Tradicional',3000, 1000),
  ('Salada Mista',           'Salada de vegetais frescos',                'Entrada',    1500,  400),
  ('Sopa do Dia',            'Sopa de legumes ou caldo',                  'Entrada',    1000,  300),
  ('Massa Bolonhesa',        'Spaghetti com molho de carne',              'Principal',  3500, 1200),
  ('Pizza Margarita',        'Pizza com molho tomate e queijo',           'Principal',  4500, 1500),
  ('Sanduíche Frango',       'Sanduíche com peito de frango',             'Snack',      2000,  700),
  ('Batatas Fritas',         'Porção de batatas fritas',                  'Acompanhamento',1000, 300),
  ('Sumo Natural',           'Sumo de laranja, manga ou maracujá',        'Bebida',     1200,  400),
  ('Água Mineral',           'Garrafa de água 0.5L',                      'Bebida',      500,  150),
  ('Sobremesa do Dia',       'Bolo, pudim ou fruta da época',             'Sobremesa',  1500,  500)
ON CONFLICT DO NOTHING;

-- ══════════════════════════════════════════════════════════
-- MÓDULO: LAVANDARIA
-- ══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS lav_servicos (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(200) NOT NULL,
  descricao   TEXT,
  preco_kg    NUMERIC(10,2),
  preco_peca  NUMERIC(10,2),
  tipo_preco  VARCHAR(10) DEFAULT 'kg' CHECK (tipo_preco IN ('kg','peca')),
  prazo_dias  INTEGER DEFAULT 2,
  activo      BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS lav_pedidos (
  id              SERIAL PRIMARY KEY,
  cliente         VARCHAR(200) NOT NULL,
  contacto        VARCHAR(50),
  data_entrada    DATE NOT NULL DEFAULT CURRENT_DATE,
  data_entrega    DATE,
  estado          VARCHAR(30) DEFAULT 'Recebido' CHECK (estado IN ('Recebido','Em Lavagem','Pronto','Entregue','Cancelado')),
  total           NUMERIC(12,2) DEFAULT 0,
  pago            BOOLEAN DEFAULT FALSE,
  obs             TEXT,
  criado_em       TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lav_pedido_items (
  id          SERIAL PRIMARY KEY,
  pedido_id   INTEGER REFERENCES lav_pedidos(id) ON DELETE CASCADE,
  servico_id  INTEGER REFERENCES lav_servicos(id),
  descricao   VARCHAR(200),
  quantidade  NUMERIC(10,3) NOT NULL DEFAULT 1,
  preco_unit  NUMERIC(10,2) NOT NULL,
  subtotal    NUMERIC(10,2)
);

CREATE TABLE IF NOT EXISTS lav_custos_producao (
  id          SERIAL PRIMARY KEY,
  descricao   VARCHAR(200) NOT NULL,
  valor       NUMERIC(12,2) NOT NULL,
  mes         SMALLINT NOT NULL,
  ano         INTEGER NOT NULL,
  categoria   VARCHAR(50) DEFAULT 'Operacional',
  criado_em   TIMESTAMP DEFAULT NOW()
);

-- Seed: 12 serviços de lavandaria
INSERT INTO lav_servicos (nome, descricao, preco_kg, preco_peca, tipo_preco, prazo_dias) VALUES
  ('Lavagem Normal',       'Lavagem de roupa normal',                      800,  NULL, 'kg',   2),
  ('Lavagem Fina/Delicada','Lavagem de peças delicadas',                  1200,  NULL, 'kg',   2),
  ('Roupa Branca',         'Lavagem especial para branco',                 900,  NULL, 'kg',   2),
  ('Engomadoria',          'Engomadoria de peças individuais',            NULL,   500, 'peca', 1),
  ('Lavagem + Engomadoria','Lavagem e engomadoria',                       1500,  NULL, 'kg',   3),
  ('Edredons/Cobertores',  'Lavagem de edredons e cobertores grandes',    NULL,  5000, 'peca', 3),
  ('Cortinas',             'Lavagem de cortinas',                         NULL,  3000, 'peca', 3),
  ('Tapetes',              'Lavagem de tapetes',                          NULL,  4000, 'peca', 4),
  ('Fato / Casaco',        'Lavagem a seco de fato ou casaco',            NULL,  4500, 'peca', 3),
  ('Vestido de Noiva',     'Lavagem e conservação de vestido de noiva',   NULL, 20000, 'peca', 7),
  ('Uniforme Empresarial', 'Lavagem de uniformes (mínimo 5 peças)',       NULL,   800, 'peca', 2),
  ('Tratamento Anti-Manchas','Remoção de manchas difíceis',               NULL,  2000, 'peca', 3)
ON CONFLICT DO NOTHING;

-- ══════════════════════════════════════════════════════════
-- MÓDULO: CLÍNICA
-- ══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS clin_pacientes (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(200) NOT NULL,
  telefone    VARCHAR(30),
  email       VARCHAR(100),
  data_nasc   DATE,
  bi          VARCHAR(50),
  morada      TEXT,
  sangue      VARCHAR(5),
  obs_medicas TEXT,
  activo      BOOLEAN DEFAULT TRUE,
  criado_em   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS clin_servicos (
  id            SERIAL PRIMARY KEY,
  nome          VARCHAR(200) NOT NULL,
  descricao     TEXT,
  preco         NUMERIC(10,2) NOT NULL,
  duracao_min   INTEGER DEFAULT 30,
  categoria     VARCHAR(50) DEFAULT 'Consulta',
  activo        BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS clin_consultas (
  id              SERIAL PRIMARY KEY,
  paciente_id     INTEGER REFERENCES clin_pacientes(id),
  servico_id      INTEGER REFERENCES clin_servicos(id),
  data            DATE NOT NULL DEFAULT CURRENT_DATE,
  hora            TIME,
  medico          VARCHAR(150),
  diagnostico     TEXT,
  tratamento      TEXT,
  valor_cobrado   NUMERIC(10,2) NOT NULL,
  pago            BOOLEAN DEFAULT FALSE,
  obs             TEXT,
  criado_em       TIMESTAMP DEFAULT NOW()
);

-- Seed: 14 serviços de clínica
INSERT INTO clin_servicos (nome, descricao, preco, duracao_min, categoria) VALUES
  ('Consulta Clínica Geral',        'Consulta médica geral',                      5000,  30, 'Consulta'),
  ('Consulta Pediatria',            'Consulta para crianças até 12 anos',         6000,  30, 'Consulta'),
  ('Consulta Ginecologia',          'Consulta ginecológica',                      8000,  45, 'Consulta'),
  ('Consulta Cardiologia',          'Avaliação cardiovascular',                   9000,  45, 'Consulta'),
  ('Consulta Dermatologia',         'Consulta dermatológica',                     7000,  30, 'Consulta'),
  ('Consulta Ortopedia',            'Consulta ortopédica',                        8000,  45, 'Consulta'),
  ('Análises de Sangue',            'Hemograma completo e bioquímica',            3500,  15, 'Exame'),
  ('Análise Urina',                 'Análise completa de urina',                  2000,  10, 'Exame'),
  ('Raio-X',                        'Radiografia (por incidência)',               4500,  20, 'Exame'),
  ('Ecografia Abdominal',           'Ecografia da zona abdominal',                8000,  30, 'Exame'),
  ('Electrocardiograma (ECG)',      'Registo da actividade cardíaca',             5000,  20, 'Exame'),
  ('Teste de Gravidez',             'Teste laboratorial de gravidez',             1500,  10, 'Exame'),
  ('Vacinação',                     'Administração de vacina',                    3000,  15, 'Tratamento'),
  ('Penso / Curativo',              'Limpeza e penso de ferida',                  2000,  20, 'Tratamento')
ON CONFLICT DO NOTHING;

-- ══════════════════════════════════════════════════════════
-- MÓDULO: ESCOLA DE CONDUÇÃO
-- ══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS esc_planos (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(150) NOT NULL,
  descricao   TEXT,
  categoria   VARCHAR(10),
  preco       NUMERIC(10,2) NOT NULL,
  num_aulas   INTEGER DEFAULT 30,
  activo      BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS esc_alunos (
  id              SERIAL PRIMARY KEY,
  nome            VARCHAR(200) NOT NULL,
  telefone        VARCHAR(30),
  email           VARCHAR(100),
  bi              VARCHAR(50),
  data_nasc       DATE,
  plano_id        INTEGER REFERENCES esc_planos(id),
  data_inicio     DATE NOT NULL DEFAULT CURRENT_DATE,
  estado          VARCHAR(30) DEFAULT 'Em Formação' CHECK (estado IN ('Em Formação','Aprovado','Reprovado','Desistiu')),
  aulas_feitas    INTEGER DEFAULT 0,
  pago            BOOLEAN DEFAULT FALSE,
  activo          BOOLEAN DEFAULT TRUE,
  criado_em       TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS esc_viaturas (
  id          SERIAL PRIMARY KEY,
  marca       VARCHAR(100),
  modelo      VARCHAR(100),
  matricula   VARCHAR(30) UNIQUE,
  categoria   VARCHAR(10),
  ano         INTEGER,
  km          INTEGER DEFAULT 0,
  estado      VARCHAR(30) DEFAULT 'Bom',
  activo      BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS esc_aulas_registro (
  id          SERIAL PRIMARY KEY,
  aluno_id    INTEGER REFERENCES esc_alunos(id),
  viatura_id  INTEGER REFERENCES esc_viaturas(id),
  data        DATE NOT NULL DEFAULT CURRENT_DATE,
  hora        TIME,
  instrutor   VARCHAR(150),
  num_aula    INTEGER,
  observacoes TEXT,
  criado_em   TIMESTAMP DEFAULT NOW()
);

-- Seed: 6 planos de condução
INSERT INTO esc_planos (nome, descricao, categoria, preco, num_aulas) VALUES
  ('Categoria A (Mota)',         'Carta de condução para motociclos',         'A',  45000, 20),
  ('Categoria B (Ligeiro)',      'Carta de condução para automóveis',         'B',  85000, 30),
  ('Categoria C (Pesado Merc.)',  'Carta para veículos pesados de mercadorias','C', 120000, 40),
  ('Categoria D (Autocarro)',    'Carta para transporte de passageiros',      'D', 130000, 40),
  ('Categoria E (Reboque)',      'Extensão para veículos com reboque',        'E',  50000, 15),
  ('Refresco / Recuperação',     'Aulas de refresco para condutores',         'B',  25000, 10)
ON CONFLICT DO NOTHING;

-- ══════════════════════════════════════════════════════════
-- MÓDULO: SEGURANÇA PRIVADA
-- ══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS seg_guardas (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(200) NOT NULL,
  bi          VARCHAR(50),
  telefone    VARCHAR(30),
  categoria   VARCHAR(50) DEFAULT 'Guarda' CHECK (categoria IN ('Guarda','Supervisor','Chefe de Equipa','Segurança Armada')),
  salario_base NUMERIC(12,2) DEFAULT 0,
  estado      VARCHAR(30) DEFAULT 'Activo' CHECK (estado IN ('Activo','Suspenso','Férias','Inactivo')),
  activo      BOOLEAN DEFAULT TRUE,
  criado_em   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seg_contratos (
  id              SERIAL PRIMARY KEY,
  cliente         VARCHAR(200) NOT NULL,
  contacto        VARCHAR(50),
  local_servico   TEXT NOT NULL,
  tipo_servico    VARCHAR(50) DEFAULT 'Presencial' CHECK (tipo_servico IN ('Presencial','Ronda','Armado','Electrónico')),
  num_guardas     INTEGER DEFAULT 1,
  valor_mensal    NUMERIC(12,2) NOT NULL,
  data_inicio     DATE NOT NULL,
  data_fim        DATE,
  estado          VARCHAR(30) DEFAULT 'Activo' CHECK (estado IN ('Activo','Suspenso','Terminado')),
  obs             TEXT,
  criado_em       TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seg_ocorrencias (
  id              SERIAL PRIMARY KEY,
  contrato_id     INTEGER REFERENCES seg_contratos(id),
  guarda_id       INTEGER REFERENCES seg_guardas(id),
  data            DATE NOT NULL DEFAULT CURRENT_DATE,
  hora            TIME,
  tipo            VARCHAR(50) DEFAULT 'Incidente',
  descricao       TEXT NOT NULL,
  gravidade       VARCHAR(20) DEFAULT 'Baixa' CHECK (gravidade IN ('Baixa','Média','Alta','Crítica')),
  resolvido       BOOLEAN DEFAULT FALSE,
  criado_em       TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seg_escalas (
  id          SERIAL PRIMARY KEY,
  guarda_id   INTEGER REFERENCES seg_guardas(id),
  contrato_id INTEGER REFERENCES seg_contratos(id),
  data        DATE NOT NULL,
  turno       VARCHAR(20) DEFAULT 'Diurno' CHECK (turno IN ('Diurno','Nocturno','12h','24h')),
  hora_inicio TIME,
  hora_fim    TIME,
  criado_em   TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seg_custos_operacionais (
  id          SERIAL PRIMARY KEY,
  descricao   VARCHAR(200) NOT NULL,
  valor       NUMERIC(12,2) NOT NULL,
  categoria   VARCHAR(50) DEFAULT 'Equipamento',
  mes         SMALLINT NOT NULL,
  ano         INTEGER NOT NULL,
  criado_em   TIMESTAMP DEFAULT NOW()
);

-- ══════════════════════════════════════════════════════════
-- MÓDULO: MERCEARIA
-- ══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS merc_margens_categoria (
  id          SERIAL PRIMARY KEY,
  categoria   VARCHAR(100) NOT NULL UNIQUE,
  margem_min  NUMERIC(5,2) DEFAULT 15,
  margem_max  NUMERIC(5,2) DEFAULT 30,
  margem_alvo NUMERIC(5,2) DEFAULT 25
);

CREATE TABLE IF NOT EXISTS merc_produtos (
  id              SERIAL PRIMARY KEY,
  nome            VARCHAR(200) NOT NULL,
  codigo_barras   VARCHAR(50),
  categoria       VARCHAR(100),
  unidade         VARCHAR(20) DEFAULT 'un',
  preco_compra    NUMERIC(10,2) NOT NULL DEFAULT 0,
  preco_venda     NUMERIC(10,2) NOT NULL DEFAULT 0,
  stock           NUMERIC(12,3) DEFAULT 0,
  stock_min       NUMERIC(12,3) DEFAULT 5,
  activo          BOOLEAN DEFAULT TRUE,
  criado_em       TIMESTAMP DEFAULT NOW(),
  actualizado_em  TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS merc_entradas_stock (
  id              SERIAL PRIMARY KEY,
  produto_id      INTEGER REFERENCES merc_produtos(id),
  quantidade      NUMERIC(12,3) NOT NULL,
  preco_unit      NUMERIC(10,2) NOT NULL,
  total           NUMERIC(12,2) NOT NULL,
  fornecedor      VARCHAR(200),
  data            DATE NOT NULL DEFAULT CURRENT_DATE,
  criado_em       TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS merc_vendas (
  id              SERIAL PRIMARY KEY,
  data            DATE NOT NULL DEFAULT CURRENT_DATE,
  total           NUMERIC(12,2) NOT NULL DEFAULT 0,
  metodo_pagamento VARCHAR(50) DEFAULT 'Numerário',
  criado_em       TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS merc_venda_items (
  id          SERIAL PRIMARY KEY,
  venda_id    INTEGER REFERENCES merc_vendas(id) ON DELETE CASCADE,
  produto_id  INTEGER REFERENCES merc_produtos(id),
  quantidade  NUMERIC(10,3) NOT NULL,
  preco_unit  NUMERIC(10,2) NOT NULL,
  subtotal    NUMERIC(10,2) NOT NULL
);

-- Trigger: actualiza stock ao registar entrada
CREATE OR REPLACE FUNCTION trg_merc_entrada_fn()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE merc_produtos
     SET stock = stock + NEW.quantidade,
         preco_compra = NEW.preco_unit,
         actualizado_em = NOW()
   WHERE id = NEW.produto_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_merc_entrada ON merc_entradas_stock;
CREATE TRIGGER trg_merc_entrada
  AFTER INSERT ON merc_entradas_stock
  FOR EACH ROW EXECUTE FUNCTION trg_merc_entrada_fn();

-- Trigger: reduz stock ao vender
CREATE OR REPLACE FUNCTION trg_merc_venda_fn()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE merc_produtos
     SET stock = GREATEST(stock - NEW.quantidade, 0),
         actualizado_em = NOW()
   WHERE id = NEW.produto_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_merc_venda ON merc_venda_items;
CREATE TRIGGER trg_merc_venda
  AFTER INSERT ON merc_venda_items
  FOR EACH ROW EXECUTE FUNCTION trg_merc_venda_fn();

-- View: margens de produtos
CREATE OR REPLACE VIEW v_merc_margens AS
SELECT
  p.id, p.nome, p.categoria, p.unidade,
  p.preco_compra, p.preco_venda, p.stock,
  CASE WHEN p.preco_venda > 0
    THEN ROUND(((p.preco_venda - p.preco_compra) / p.preco_venda) * 100, 1)
    ELSE 0
  END AS margem_percent,
  p.preco_venda - p.preco_compra AS lucro_unit,
  p.stock <= p.stock_min AS baixo_stock
FROM merc_produtos p
WHERE p.activo = TRUE;

-- Seed: 10 categorias de margem
INSERT INTO merc_margens_categoria (categoria, margem_min, margem_max, margem_alvo) VALUES
  ('Alimentação Básica',    10, 20, 15),
  ('Bebidas',               20, 40, 30),
  ('Higiene Pessoal',       25, 45, 35),
  ('Limpeza',               20, 40, 30),
  ('Laticínios',            15, 25, 20),
  ('Carnes e Peixe',        15, 30, 22),
  ('Frutas e Legumes',      20, 35, 28),
  ('Mercearia Seca',        20, 35, 28),
  ('Bebidas Alcoólicas',    30, 50, 40),
  ('Snacks / Confeitaria',  35, 55, 45)
ON CONFLICT DO NOTHING;

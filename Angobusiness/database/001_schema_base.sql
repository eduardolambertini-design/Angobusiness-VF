-- AngoBusiness v3 — Schema Base (Fase 1)

-- Perfis de utilizador
CREATE TABLE IF NOT EXISTS perfis (
  id    SERIAL PRIMARY KEY,
  codigo VARCHAR(20) UNIQUE NOT NULL,
  nome  VARCHAR(100) NOT NULL
);
INSERT INTO perfis (codigo, nome) VALUES
  ('admin',  'Administrador'),
  ('gestor', 'Gestor Operacional')
ON CONFLICT DO NOTHING;

-- Utilizadores
CREATE TABLE IF NOT EXISTS utilizadores (
  id              SERIAL PRIMARY KEY,
  nome            VARCHAR(200) NOT NULL,
  email           VARCHAR(150) UNIQUE NOT NULL,
  password_hash   TEXT NOT NULL,
  perfil_id       INTEGER REFERENCES perfis(id),
  telefone        VARCHAR(30),
  foto_url        TEXT,
  cargo_titulo    VARCHAR(100) DEFAULT 'Empreendedor',
  bio             TEXT,
  localidade      VARCHAR(150),
  website         VARCHAR(200),
  activo          BOOLEAN DEFAULT TRUE,
  ultimo_login    TIMESTAMP,
  criado_em       TIMESTAMP DEFAULT NOW(),
  actualizado_em  TIMESTAMP DEFAULT NOW()
);

-- Inserir utilizadores padrão
INSERT INTO utilizadores (nome, email, password_hash, perfil_id) VALUES
  ('Administrador', 'admin@angobusiness.ao',
   '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J9KJdCt.y', 1),
  ('Gestor', 'gestor@angobusiness.ao',
   '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4J9KJdCt.y', 2)
ON CONFLICT DO NOTHING;

-- Negócios (tabela central)
CREATE TABLE IF NOT EXISTS negocios (
  id              SERIAL PRIMARY KEY,
  nome            VARCHAR(200) NOT NULL,
  tipo_actividade VARCHAR(80),
  descricao       TEXT,
  data_inicio     DATE,
  responsavel     VARCHAR(200),
  activo          BOOLEAN DEFAULT TRUE,
  sidebar_activo  BOOLEAN DEFAULT TRUE,
  sidebar_fixo    BOOLEAN DEFAULT FALSE,
  criado_em       TIMESTAMP DEFAULT NOW()
);

-- Inserir os 8 negócios fixos
INSERT INTO negocios (nome, tipo_actividade, descricao, data_inicio, responsavel, activo, sidebar_activo, sidebar_fixo) VALUES
  ('Gelado Gourmet',           'gelado',       'Produção e venda de gelados artesanais',      '2024-01-01', 'Admin', TRUE, TRUE, TRUE),
  ('Doces e Salgados',         'doces',        'Produção e venda de doces e salgados',         '2024-01-01', 'Admin', TRUE, TRUE, TRUE),
  ('Venda de Roupas',          'roupas',       'Loja de roupas e acessórios',                  '2024-03-01', 'Admin', TRUE, TRUE, TRUE),
  ('Creche AngoKids',          'educacao',     'Creche, ATL e ensino',                         '2023-09-01', 'Admin', TRUE, TRUE, TRUE),
  ('Serv. Motorizada',         'transporte',   'Mototáxi e aluguer de motorizada',             '2024-06-01', 'Admin', TRUE, TRUE, TRUE),
  ('Salão de Cabeleireiro',    'cabeleireiro', 'Serviços de cabeleireiro e barbeiro',           CURRENT_DATE, 'Admin', TRUE, TRUE, TRUE),
  ('Imóveis',                  'imoveis',      'Aluguer e venda de imóveis',                   CURRENT_DATE, 'Admin', TRUE, TRUE, TRUE),
  ('Marmitas / Comida Caseira','marmitas',     'Produção e entrega de refeições caseiras',     CURRENT_DATE, 'Admin', TRUE, TRUE, TRUE)
ON CONFLICT DO NOTHING;

-- Inserir os 9 negócios activáveis (sidebar_activo=FALSE por defeito)
INSERT INTO negocios (nome, tipo_actividade, descricao, data_inicio, responsavel, activo, sidebar_activo, sidebar_fixo) VALUES
  ('Serviço de Táxi',          'taxi',         'Táxi e transporte de passageiros',             CURRENT_DATE, 'Admin', TRUE, FALSE, FALSE),
  ('Ginásio / Academia',       'ginasio',      'Ginásio, fitness e aulas de grupo',            CURRENT_DATE, 'Admin', TRUE, FALSE, FALSE),
  ('SPA / Estética',           'spa',          'SPA, massagens e tratamentos corporais',        CURRENT_DATE, 'Admin', TRUE, FALSE, FALSE),
  ('Restaurante / Cantina',    'restauracao',  'Restaurante, cantina e refeições',             CURRENT_DATE, 'Admin', TRUE, FALSE, FALSE),
  ('Lavandaria',               'lavandaria',   'Lavandaria e tratamento de roupas',            CURRENT_DATE, 'Admin', TRUE, FALSE, FALSE),
  ('Clínica / Consultório',    'clinica',      'Consultas médicas e serviços de saúde',        CURRENT_DATE, 'Admin', TRUE, FALSE, FALSE),
  ('Escola de Condução',       'escola_cond',  'Formação e carta de condução',                 CURRENT_DATE, 'Admin', TRUE, FALSE, FALSE),
  ('Segurança Privada',        'seguranca',    'Vigilância e segurança privada',               CURRENT_DATE, 'Admin', TRUE, FALSE, FALSE),
  ('Supermercado / Mercearia', 'mercearia',    'Comércio de bens alimentares e não alimentares',CURRENT_DATE,'Admin', TRUE, FALSE, FALSE)
ON CONFLICT DO NOTHING;

-- Caixa
CREATE TABLE IF NOT EXISTS caixa_config (
  id            SERIAL PRIMARY KEY,
  saldo         NUMERIC(15,2) DEFAULT 0,
  poupanca      NUMERIC(15,2) DEFAULT 0,
  meta_poupanca NUMERIC(15,2) DEFAULT 1000000
);
INSERT INTO caixa_config (saldo, poupanca, meta_poupanca)
VALUES (0, 0, 1000000)
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS caixa_movimentos (
  id              SERIAL PRIMARY KEY,
  negocio_id      INTEGER REFERENCES negocios(id),
  tipo            CHAR(1) NOT NULL CHECK (tipo IN ('E','S')),
  valor           NUMERIC(12,2) NOT NULL,
  data_movimento  DATE NOT NULL DEFAULT CURRENT_DATE,
  descricao       TEXT,
  criado_em       TIMESTAMP DEFAULT NOW()
);

-- Log de auditoria
CREATE TABLE IF NOT EXISTS audit_log (
  id              SERIAL PRIMARY KEY,
  tabela          VARCHAR(80),
  registo_id      INTEGER,
  accao           VARCHAR(30),
  dados_antes     JSONB,
  dados_depois    JSONB,
  utilizador_id   INTEGER,
  utilizador_nome VARCHAR(200),
  criado_em       TIMESTAMP DEFAULT NOW()
);

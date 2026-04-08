-- ============================================================
--  FASE 5 — GESTÃO DE NEGÓCIOS + 9 MÓDULOS ACTIVÁVEIS
-- ============================================================

-- 1. Actualizar a tabela negocios com colunas de sidebar
ALTER TABLE negocios ADD COLUMN IF NOT EXISTS sidebar_activo BOOLEAN DEFAULT FALSE;
ALTER TABLE negocios ADD COLUMN IF NOT EXISTS sidebar_fixo   BOOLEAN DEFAULT FALSE;

-- 2. Marcar os 5 negócios iniciais como fixos
UPDATE negocios SET sidebar_fixo = TRUE WHERE tipo_actividade IN ('alimentacao', 'vestuario', 'educacao', 'transporte');

-- 3. Adicionar os restantes 3 negócios fixos (caso não existam)
INSERT INTO negocios (nome, tipo_actividade, descricao, sidebar_fixo, sidebar_activo, icon, cor_hex) VALUES
  ('Salão de Cabeleireiro', 'cabeleireiro', 'Serviços de estética e cabelo', TRUE, TRUE, 'scissors', '#e91e63'),
  ('Gestão de Imóveis',     'imoveis',      'Arrendamento e intermediação', TRUE, TRUE, 'home',     '#3f51b5'),
  ('Marmitas / Comida',    'marmitas',     'Entrega de refeições diárias', TRUE, TRUE, 'utensils', '#ff5722')
ON CONFLICT DO NOTHING;

-- 4. Adicionar os 9 negócios activáveis (inicialmente desactivados na sidebar)
INSERT INTO negocios (nome, tipo_actividade, descricao, sidebar_fixo, sidebar_activo, icon, cor_hex) VALUES
  ('Serviço de Táxi',       'taxi',           'Frota de táxis e aluguer',        FALSE, FALSE, 'car',      '#fbc02d'),
  ('Ginásio e Fitness',     'ginasio',        'Planos de treino e aulas',         FALSE, FALSE, 'dumbbell', '#4caf50'),
  ('SPA e Estética',        'spa',            'Massagens e tratamentos',          FALSE, FALSE, 'sparkles', '#9c27b0'),
  ('Restauração / Bar',     'restauracao',    'Serviço de mesa e bar',            FALSE, FALSE, 'coffee',   '#795548'),
  ('Lavandaria Premium',    'lavandaria',     'Lavagem e engomagem',              FALSE, FALSE, 'shirt',    '#2196f3'),
  ('Clínica Médica',        'clinica',        'Consultas e exames',               FALSE, FALSE, 'heart',    '#f44336'),
  ('Escola de Condução',    'escola_cond',    'Aulas teóricas e práticas',        FALSE, FALSE, 'graduation-cap','#607d8b'),
  ('Segurança Privada',     'seguranca',      'Vigilância e escolta',             FALSE, FALSE, 'shield',   '#263238'),
  ('Mercearia Local',       'mercearia',      'Venda de produtos de retalho',     FALSE, FALSE, 'shopping-basket','#8bc34a')
ON CONFLICT DO NOTHING;

-- ============================================================
--  TABELAS DOS MÓDULOS
-- ============================================================

-- ─────────────────────────────────────────────
-- 1. TÁXI
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS taxi_viaturas (
    id SERIAL PRIMARY KEY,
    matricula VARCHAR(20) UNIQUE NOT NULL,
    modelo VARCHAR(100),
    estado VARCHAR(30) DEFAULT 'Disponível', -- 'Disponível', 'Em Serviço', 'Manutenção'
    criado_em TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS taxi_corridas (
    id SERIAL PRIMARY KEY,
    viatura_id INTEGER REFERENCES taxi_viaturas(id),
    motorista VARCHAR(150),
    destino VARCHAR(200),
    valor NUMERIC(15,2) DEFAULT 0,
    data TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS taxi_alugueres (
    id SERIAL PRIMARY KEY,
    viatura_id INTEGER REFERENCES taxi_viaturas(id),
    cliente VARCHAR(150),
    data_inicio DATE,
    data_fim DATE,
    valor_dia NUMERIC(15,2),
    pago BOOLEAN DEFAULT FALSE,
    criado_em TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS taxi_custos (
    id SERIAL PRIMARY KEY,
    viatura_id INTEGER REFERENCES taxi_viaturas(id),
    tipo VARCHAR(100), -- 'Combustível', 'Manutenção', 'Multa'
    valor NUMERIC(15,2),
    data DATE DEFAULT CURRENT_DATE,
    descricao TEXT
);

-- ─────────────────────────────────────────────
-- 2. GINÁSIO
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS gin_planos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    preco NUMERIC(15,2) NOT NULL,
    descricao TEXT
);

INSERT INTO gin_planos (nome, preco, descricao) VALUES
  ('Musculação', 15000, 'Acesso apenas à sala de máquinas'),
  ('Full Access', 25000, 'Máquinas + Todas as aulas'),
  ('VIP Individual', 45000, 'Acesso Total + PT Personalizado'),
  ('Casal', 40000, 'Plano Full Access para 2 pessoas'),
  ('Estudante', 12000, 'Desconto especial para estudantes'),
  ('Manhã', 10000, 'Acesso exclusivo das 06h às 12h')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS gin_membros (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    plano_id INTEGER REFERENCES gin_planos(id),
    data_inicio DATE DEFAULT CURRENT_DATE,
    estado VARCHAR(30) DEFAULT 'Activo',
    pago BOOLEAN DEFAULT FALSE,
    criado_em TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gin_aulas (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    instrutor VARCHAR(150),
    horario VARCHAR(100)
);

INSERT INTO gin_aulas (nome, instrutor, horario) VALUES
  ('Kizomba Fit', 'António', 'Segunda 18:00'),
  ('Yoga',        'Cláudia', 'Terça 07:00'),
  ('Crossfit',    'Marco',   'Quarta 19:00'),
  ('Pilates',     'Sara',    'Quinta 08:00'),
  ('Zumba',       'Joana',   'Sexta 18:30'),
  ('Muay Thai',   'Carlos',  'Segunda 20:00'),
  ('Spinning',    'Beatriz', 'Terça 17:00'),
  ('Body Pump',   'Rui',     'Quarta 08:30'),
  ('Karaté',      'Sérgio',  'Sábado 09:00'),
  ('HIIT',        'Dina',    'Quinta 19:30')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS gin_equipamentos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100),
    quantidade INTEGER DEFAULT 1,
    estado VARCHAR(50) DEFAULT 'Bom',
    ultima_manutencao DATE
);

CREATE TABLE IF NOT EXISTS gin_custos_fixos (
    id SERIAL PRIMARY KEY,
    item VARCHAR(100), -- 'Aluguer Sala', 'Eletricidade', 'Água'
    valor NUMERIC(15,2),
    data DATE DEFAULT CURRENT_DATE
);

-- ─────────────────────────────────────────────
-- 3. SPA & ESTÉTICA
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS spa_servicos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    preco NUMERIC(15,2) NOT NULL,
    duracao_min INTEGER
);

INSERT INTO spa_servicos (nome, preco, duracao_min) VALUES
  ('Massagem Relaxante', 12000, 60),
  ('Limpeza de Pele', 8000, 45),
  ('Manicure e Pedicure', 6000, 90),
  ('Drenagem Linfática', 15000, 60),
  ('Depilação Completa', 10000, 120),
  ('Tratamento Facial Antienvelhecimento', 20000, 75),
  ('Massagem de Pedras Quentes', 18000, 90),
  ('Esfoliação Corporal', 9000, 45),
  ('Sobrancelhas e Pestanas', 5000, 30),
  ('Reflexologia', 11000, 45),
  ('Hidratação Capilar', 7000, 40),
  ('Aplicação de Gel', 8500, 90),
  ('Maquilhagem Profissional', 12000, 60),
  ('Sauna e Banho Turco', 5000, 30),
  ('Massagem Shiatsu', 14000, 60)
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS spa_clientes (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(150),
    telefone VARCHAR(30),
    criado_em TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS spa_sessoes (
    id SERIAL PRIMARY KEY,
    cliente_id INTEGER REFERENCES spa_clientes(id),
    servico_id INTEGER REFERENCES spa_servicos(id),
    data_hora TIMESTAMP DEFAULT NOW(),
    valor NUMERIC(15,2),
    estado VARCHAR(30) DEFAULT 'Concluído'
);

CREATE TABLE IF NOT EXISTS spa_materiais (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    stock_actual INTEGER DEFAULT 0,
    minimo_alerta INTEGER DEFAULT 5
);

INSERT INTO spa_materiais (nome, stock_actual, minimo_alerta) VALUES
  ('Óleo de Massagem', 10, 2),
  ('Creme Hidratante', 5, 1),
  ('Toalhas Brancas', 50, 10),
  ('Verniz Vermelho', 8, 2),
  ('Acetona', 4, 1),
  ('Máscaras Faciais', 20, 5),
  ('Luvas Descartáveis', 100, 20),
  ('Cera de Depilação', 15, 3),
  ('Algodão (Rolo)', 6, 2),
  ('Essência de Lavanda', 3, 1),
  ('Espátulas de Madeira', 200, 50),
  ('Champô Profissional', 12, 3)
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────
-- 4. RESTAURAÇÃO
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS rest_menu (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    categoria VARCHAR(50), -- 'Pratos', 'Bebidas', 'Sobremesas'
    preco NUMERIC(15,2) NOT NULL
);

INSERT INTO rest_menu (nome, categoria, preco) VALUES
  ('Mufete de Cacuso', 'Pratos', 4500),
  ('Calulu de Peixe',  'Pratos', 3800),
  ('Funge de Carne',   'Pratos', 3500),
  ('Galinha de Cafufa', 'Pratos', 4200),
  ('Hambúrguer Casa',  'Pratos', 2500),
  ('Pizza Margherita', 'Pratos', 5000),
  ('Cerveja Nacional', 'Bebidas', 500),
  ('Sumo Natural',     'Bebidas', 800),
  ('Vinho Tinto (Copo)', 'Bebidas', 1500),
  ('Refrigerante',     'Bebidas', 600),
  ('Água Mineral',     'Bebidas', 400),
  ('Mousse Chocolate', 'Sobremesas', 1200),
  ('Doce de Ginguba',  'Sobremesas', 1000),
  ('Fruta da Época',   'Sobremesas', 800),
  ('Pudim de Leite',   'Sobremesas', 1100)
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS rest_pedidos (
    id SERIAL PRIMARY KEY,
    mesa INTEGER,
    data TIMESTAMP DEFAULT NOW(),
    total NUMERIC(15,2) DEFAULT 0,
    pago BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS rest_pedido_items (
    id SERIAL PRIMARY KEY,
    pedido_id INTEGER REFERENCES rest_pedidos(id),
    menu_id INTEGER REFERENCES rest_menu(id),
    quantidade INTEGER DEFAULT 1,
    preco_unit NUMERIC(15,2)
);

CREATE TABLE IF NOT EXISTS rest_ingredientes (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    unidade VARCHAR(20), -- 'Kg', 'L', 'Uni'
    stock_actual NUMERIC(15,2) DEFAULT 0
);

INSERT INTO rest_ingredientes (nome, unidade, stock_actual) VALUES
  ('Farinha de Milho', 'Kg', 50),
  ('Peixe Cacuso',     'Uni', 30),
  ('Carne de Vaca',    'Kg', 20),
  ('Galinha',          'Uni', 15),
  ('Batata Frita',     'Kg', 40),
  ('Tomate',           'Kg', 25),
  ('Cebola',           'Kg', 20),
  ('Alho',             'Kg', 5),
  ('Azeite Doce',      'L', 10),
  ('Óleo Vegetal',     'L', 20),
  ('Arroz Branco',     'Kg', 40),
  ('Feijão',           'Kg', 30),
  ('Alface',           'Kg', 10),
  ('Ovos',             'Uni', 100),
  ('Sal Refinado',     'Kg', 10)
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS rest_menu_ingredientes (
    menu_id INTEGER REFERENCES rest_menu(id),
    ingrediente_id INTEGER REFERENCES rest_ingredientes(id),
    qtd_necessaria NUMERIC(15,2),
    PRIMARY KEY (menu_id, ingrediente_id)
);

CREATE TABLE IF NOT EXISTS rest_despesas (
    id SERIAL PRIMARY KEY,
    tipo VARCHAR(100), -- 'Compra Mercado', 'Gaz', 'Reparação'
    valor NUMERIC(15,2),
    data DATE DEFAULT CURRENT_DATE
);

-- ─────────────────────────────────────────────
-- 5. LAVANDARIA
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lav_servicos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    preco NUMERIC(15,2) NOT NULL
);

INSERT INTO lav_servicos (nome, preco) VALUES
  ('Camisa (Lavar/Engomar)', 800),
  ('Calças (Lavar/Engomar)', 1000),
  ('Fato Completo', 3500),
  ('Vestido Simples', 1500),
  ('Vestido Gala', 5000),
  ('Cobertor Casal', 2500),
  ('Edredão Especial', 4000),
  ('Cortinas (m2)', 1200),
  ('Tapete Pequeno', 3000),
  ('Lençóis (Conjunto)', 1800),
  ('Toalhas (Kg)', 2000),
  ('Apenas Engomar (Peça)', 400)
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS lav_pedidos (
    id SERIAL PRIMARY KEY,
    cliente VARCHAR(150),
    data_entrada TIMESTAMP DEFAULT NOW(),
    data_entrega_prevista DATE,
    total NUMERIC(15,2) DEFAULT 0,
    pago BOOLEAN DEFAULT FALSE,
    estado VARCHAR(50) DEFAULT 'Em Processamento' -- 'Em Processamento', 'Pronto', 'Entregue'
);

CREATE TABLE IF NOT EXISTS lav_pedido_items (
    id SERIAL PRIMARY KEY,
    pedido_id INTEGER REFERENCES lav_pedidos(id),
    servico_id INTEGER REFERENCES lav_servicos(id),
    quantidade INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS lav_custos_producao (
    id SERIAL PRIMARY KEY,
    item VARCHAR(100), -- 'Detergente', 'Amaciador', 'Energia'
    valor NUMERIC(15,2),
    data DATE DEFAULT CURRENT_DATE
);

-- ─────────────────────────────────────────────
-- 6. CLÍNICA
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS clin_servicos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    preco NUMERIC(15,2) NOT NULL
);

INSERT INTO clin_servicos (nome, preco) VALUES
  ('Consulta Geral', 10000),
  ('Ginecologia', 15000),
  ('Pediatria', 12000),
  ('Estomatologia (Check-up)', 8000),
  ('Raio-X Tórax', 7000),
  ('Ecografia Abdominal', 12000),
  ('Análise Sangue (Base)', 5000),
  ('Teste Malária', 2500),
  ('Teste COVID-19', 8000),
  ('Enfermagem / Penso', 3000),
  ('Oftalmologia', 14000),
  ('Cardiologia', 18000),
  ('Fisioterapia (Sessão)', 9000),
  ('Psicologia', 15000)
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS clin_pacientes (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(150),
    data_nascimento DATE,
    telefone VARCHAR(30)
);

CREATE TABLE IF NOT EXISTS clin_consultas (
    id SERIAL PRIMARY KEY,
    paciente_id INTEGER REFERENCES clin_pacientes(id),
    servico_id INTEGER REFERENCES clin_servicos(id),
    data_hora TIMESTAMP DEFAULT NOW(),
    valor NUMERIC(15,2),
    pago BOOLEAN DEFAULT FALSE,
    observacoes TEXT
);

-- ─────────────────────────────────────────────
-- 7. ESCOLA DE CONDUÇÃO
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS esc_planos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100),
    validade_meses INTEGER DEFAULT 3,
    preco NUMERIC(15,2)
);

INSERT INTO esc_planos (nome, preco) VALUES
  ('Ligeiros (Carta B)', 150000),
  ('Pesados (Carta C)', 200000),
  ('Motociclos (Carta A)', 80000),
  ('Profissional (D1/D2)', 250000),
  ('Reciclagem (10 aulas)', 45000),
  ('Exame Especial', 30000)
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS esc_alunos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(150),
    nif VARCHAR(20),
    plano_id INTEGER REFERENCES esc_planos(id),
    total_pago NUMERIC(15,2) DEFAULT 0,
    estado VARCHAR(50) DEFAULT 'Em Formação'
);

CREATE TABLE IF NOT EXISTS esc_viaturas (
    id SERIAL PRIMARY KEY,
    matricula VARCHAR(20),
    modelo VARCHAR(100),
    tipo VARCHAR(50) -- 'Ligeiro', 'Pesado', 'Moto'
);

CREATE TABLE IF NOT EXISTS esc_aulas_registro (
    id SERIAL PRIMARY KEY,
    aluno_id INTEGER REFERENCES esc_alunos(id),
    viatura_id INTEGER REFERENCES esc_viaturas(id),
    data DATE DEFAULT CURRENT_DATE,
    tipo VARCHAR(30) -- 'Teórica', 'Prática'
);

-- ─────────────────────────────────────────────
-- 8. SEGURANÇA PRIVADA
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS seg_guardas (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(150),
    bi VARCHAR(50),
    posto VARCHAR(100),
    estado VARCHAR(30) DEFAULT 'Disponível'
);

CREATE TABLE IF NOT EXISTS seg_contratos (
    id SERIAL PRIMARY KEY,
    cliente VARCHAR(150),
    localizacao TEXT,
    valor_mensal NUMERIC(15,2),
    data_inicio DATE,
    estado VARCHAR(30) DEFAULT 'Activo'
);

CREATE TABLE IF NOT EXISTS seg_ocorrencias (
    id SERIAL PRIMARY KEY,
    contrato_id INTEGER REFERENCES seg_contratos(id),
    data TIMESTAMP DEFAULT NOW(),
    descricao TEXT,
    gravidade VARCHAR(30) -- 'Baixa', 'Média', 'Alta'
);

CREATE TABLE IF NOT EXISTS seg_escalas (
    id SERIAL PRIMARY KEY,
    guarda_id INTEGER REFERENCES seg_guardas(id),
    contrato_id INTEGER REFERENCES seg_contratos(id),
    turno VARCHAR(30), -- 'Diurno', 'Nocturno'
    data_inicio TIMESTAMP,
    data_fim TIMESTAMP
);

CREATE TABLE IF NOT EXISTS seg_custos_operacionais (
    id SERIAL PRIMARY KEY,
    tipo VARCHAR(100), -- 'Uniformes', 'Equipamento', 'Transporte'
    valor NUMERIC(15,2),
    data DATE DEFAULT CURRENT_DATE
);

-- ─────────────────────────────────────────────
-- 9. MERCEARIA
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS merc_margens_categoria (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(50) UNIQUE,
    margem_sugerida_percent NUMERIC(5,2)
);

INSERT INTO merc_margens_categoria (nome, margem_sugerida_percent) VALUES
  ('Fresco',     15.0),
  ('Enlatados',  20.0),
  ('Bebidas',    10.0),
  ('Higiene',    25.0),
  ('Limpeza',    25.0),
  ('Lacticínios',12.0),
  ('Talho',      18.0),
  ('Padaria',    30.0),
  ('Congelados', 20.0),
  ('Mercearia',  15.0)
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS merc_produtos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    categoria_id INTEGER REFERENCES merc_margens_categoria(id),
    preco_venda NUMERIC(15,2),
    stock_actual NUMERIC(15,2) DEFAULT 0
);

CREATE TABLE IF NOT EXISTS merc_vendas (
    id SERIAL PRIMARY KEY,
    data TIMESTAMP DEFAULT NOW(),
    total NUMERIC(15,2) DEFAULT 0,
    metodo_pagamento VARCHAR(50)
);

CREATE TABLE IF NOT EXISTS merc_venda_items (
    id SERIAL PRIMARY KEY,
    venda_id INTEGER REFERENCES merc_vendas(id),
    produto_id INTEGER REFERENCES merc_produtos(id),
    quantidade NUMERIC(15,2),
    preco_unit NUMERIC(15,2)
);

CREATE TABLE IF NOT EXISTS merc_entradas_stock (
    id SERIAL PRIMARY KEY,
    produto_id INTEGER REFERENCES merc_produtos(id),
    quantidade NUMERIC(15,2),
    preco_unit NUMERIC(15,2),
    data DATE DEFAULT CURRENT_DATE
);

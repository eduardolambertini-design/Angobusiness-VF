-- ============================================================
--  AngoBusiness v3 — Alterações à Base de Dados
--  Adicionar ao schema existente (database_schema.sql)
-- ============================================================

-- ─────────────────────────────────────────────
-- 1. TABELA DE PERFIS DE ACESSO
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS perfis (
    id          SERIAL PRIMARY KEY,
    codigo      VARCHAR(30) UNIQUE NOT NULL,   -- 'admin', 'gestor'
    nome        VARCHAR(100) NOT NULL,
    descricao   TEXT,
    criado_em   TIMESTAMP DEFAULT NOW()
);

INSERT INTO perfis (codigo, nome, descricao) VALUES
  ('admin',  'Administrador', 'Acesso total ao sistema'),
  ('gestor', 'Gestor',        'Registo de operações diárias, sem acesso a configurações críticas')
ON CONFLICT (codigo) DO NOTHING;

-- ─────────────────────────────────────────────
-- 2. TABELA DE PERMISSÕES POR PERFIL
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS permissoes (
    id          SERIAL PRIMARY KEY,
    perfil_id   INTEGER REFERENCES perfis(id) ON DELETE CASCADE,
    recurso     VARCHAR(100) NOT NULL,  -- ex: 'utilizadores', 'impostos', 'vendas'
    pode_ler    BOOLEAN DEFAULT TRUE,
    pode_criar  BOOLEAN DEFAULT FALSE,
    pode_editar BOOLEAN DEFAULT FALSE,
    pode_apagar BOOLEAN DEFAULT FALSE
);

-- Permissões do Administrador
INSERT INTO permissoes (perfil_id, recurso, pode_ler, pode_criar, pode_editar, pode_apagar)
SELECT p.id, r.recurso, TRUE, TRUE, TRUE, TRUE
FROM perfis p, (VALUES
  ('utilizadores'), ('negocios'), ('impostos'), ('config_fiscal'),
  ('funcionarios'), ('salarios'), ('ferias'), ('relatorios'),
  ('vendas'), ('despesas'), ('caixa'), ('poupanca')
) AS r(recurso)
WHERE p.codigo = 'admin'
ON CONFLICT DO NOTHING;

-- Permissões do Gestor
INSERT INTO permissoes (perfil_id, recurso, pode_ler, pode_criar, pode_editar, pode_apagar)
SELECT p.id, r.recurso, r.ler, r.criar, r.editar, r.apagar
FROM perfis p, (VALUES
  ('vendas',    TRUE, TRUE, TRUE, TRUE),
  ('despesas',  TRUE, TRUE, TRUE, FALSE),
  ('produtos',  TRUE, TRUE, TRUE, FALSE),
  ('relatorios',TRUE, FALSE, FALSE, FALSE),
  ('caixa',     TRUE, TRUE, FALSE, FALSE),
  ('impostos',  TRUE, FALSE, FALSE, FALSE),
  ('funcionarios', TRUE, FALSE, FALSE, FALSE)
) AS r(recurso, ler, criar, editar, apagar)
WHERE p.codigo = 'gestor'
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────
-- 3. ALTERAÇÃO NA TABELA UTILIZADORES
--    (adicionar campo perfil_id e activo)
-- ─────────────────────────────────────────────
ALTER TABLE utilizadores
  ADD COLUMN IF NOT EXISTS perfil_id  INTEGER REFERENCES perfis(id),
  ADD COLUMN IF NOT EXISTS activo     BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS ultimo_login TIMESTAMP,
  ADD COLUMN IF NOT EXISTS criado_em  TIMESTAMP DEFAULT NOW();

-- Actualizar utilizadores existentes
UPDATE utilizadores u
SET perfil_id = (SELECT id FROM perfis WHERE codigo = 'admin')
WHERE u.email = 'admin@angobusiness.ao';

-- ─────────────────────────────────────────────
-- 4. TABELA DE NEGÓCIOS DINÂMICOS
--    (substitui negócios hardcoded)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS negocios (
    id              SERIAL PRIMARY KEY,
    nome            VARCHAR(150) NOT NULL,
    tipo_actividade VARCHAR(80),           -- 'alimentacao', 'vestuario', 'educacao', etc.
    descricao       TEXT,
    data_inicio     DATE,
    responsavel     VARCHAR(150),
    activo          BOOLEAN DEFAULT TRUE,
    icon            VARCHAR(50) DEFAULT 'biz',
    cor_hex         VARCHAR(10) DEFAULT '#c48c0a',
    criado_em       TIMESTAMP DEFAULT NOW(),
    actualizado_em  TIMESTAMP DEFAULT NOW()
);

-- Migrar negócios existentes
INSERT INTO negocios (nome, tipo_actividade, descricao, data_inicio, responsavel, activo) VALUES
  ('Gelado Gourmet',    'alimentacao', 'Gelados artesanais gourmet',            '2024-01-01', 'Admin', TRUE),
  ('Doces e Salgados',  'alimentacao', 'Produção de doces e salgados',          '2024-01-01', 'Admin', TRUE),
  ('Venda de Roupas',   'vestuario',   'Loja de roupas e acessórios',           '2024-03-01', 'Admin', TRUE),
  ('Creche AngoKids',   'educacao',    'Creche, ATL e ensino de inglês',        '2023-09-01', 'Admin', TRUE),
  ('Serv. Motorizada',  'transporte',  'Mototáxi e aluguer de motorizada',      '2024-06-01', 'Admin', TRUE)
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────
-- 5. TABELA IRT — TABELA DE IMPOSTO SALARIAL
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS irt_tabela (
    id              SERIAL PRIMARY KEY,
    escalao_min     NUMERIC(15,2) NOT NULL,
    escalao_max     NUMERIC(15,2) NOT NULL,
    taxa_percent    NUMERIC(5,2) NOT NULL DEFAULT 0,
    parcela_deducao NUMERIC(15,2) NOT NULL DEFAULT 0,
    ano_vigencia    INTEGER NOT NULL DEFAULT 2025,
    activo          BOOLEAN DEFAULT TRUE,
    criado_em       TIMESTAMP DEFAULT NOW()
);

INSERT INTO irt_tabela (escalao_min, escalao_max, taxa_percent, parcela_deducao, ano_vigencia) VALUES
  (0,       100000,    0,    0,     2025),
  (100001,  150000,    10,   10000, 2025),
  (150001,  200000,    13,   14500, 2025),
  (200001,  300000,    16,   20500, 2025),
  (300001,  500000,    18,   26500, 2025),
  (500001,  1000000,   19,   31500, 2025),
  (1000001, 999999999, 20,   41500, 2025)
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────
-- 6. TABELA FUNCIONÁRIOS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS funcionarios (
    id              SERIAL PRIMARY KEY,
    negocio_id      INTEGER REFERENCES negocios(id),
    nome            VARCHAR(200) NOT NULL,
    data_nascimento DATE,
    numero_bi       VARCHAR(50),
    telefone        VARCHAR(30),
    morada          TEXT,
    cargo           VARCHAR(100),
    data_contrato   DATE,
    tipo_contrato   VARCHAR(50),     -- 'Efectivo', 'Part-time', 'Prestação de Serviços', 'Estágio', 'Temporário'
    estado          VARCHAR(30) DEFAULT 'Activo',  -- 'Activo', 'Férias', 'Licença', 'Inactivo'
    -- Composição salarial
    salario_base        NUMERIC(15,2) DEFAULT 0,
    subsidio_alimentacao NUMERIC(15,2) DEFAULT 0,
    subsidio_transporte  NUMERIC(15,2) DEFAULT 0,
    outros_subsidios    NUMERIC(15,2) DEFAULT 0,
    bonus               NUMERIC(15,2) DEFAULT 0,
    -- Metadados
    activo          BOOLEAN DEFAULT TRUE,
    criado_em       TIMESTAMP DEFAULT NOW(),
    actualizado_em  TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_func_negocio ON funcionarios(negocio_id);
CREATE INDEX IF NOT EXISTS idx_func_estado  ON funcionarios(estado);

-- Funcionários iniciais (Creche AngoKids — negocio_id = 4)
INSERT INTO funcionarios (negocio_id, nome, data_nascimento, numero_bi, telefone, morada, cargo, data_contrato, tipo_contrato, estado, salario_base, subsidio_alimentacao, subsidio_transporte, bonus) VALUES
  (4, 'Marlene Sousa',  '1990-05-12', '005432100LA041', '923 111 222', 'Rangel, Luanda',      'Educadora',          '2023-09-01', 'Efectivo',   'Activo',  85000, 8000, 5000, 0),
  (4, 'Pedro Nkosi',    '1985-11-20', '007654321LA041', '912 333 444', 'Cazenga, Luanda',     'Auxiliar Educação',  '2023-09-01', 'Efectivo',   'Activo',  60000, 6000, 4000, 0),
  (4, 'Ana Ferreira',   '1992-03-08', '009876543LA041', '934 555 666', 'Maianga, Luanda',     'Prof. Inglês',       '2024-01-15', 'Part-time',  'Activo',  50000, 4000, 3000, 5000),
  (4, 'Rosa Baptista',  '1978-07-30', '001234567LA041', '944 777 888', 'Sambizanga, Luanda',  'Cozinheira',         '2023-09-01', 'Efectivo',   'Férias',  55000, 6000, 4000, 0)
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────
-- 7. TABELA PAGAMENTOS SALARIAIS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pagamentos_salariais (
    id              SERIAL PRIMARY KEY,
    funcionario_id  INTEGER REFERENCES funcionarios(id) ON DELETE CASCADE,
    negocio_id      INTEGER REFERENCES negocios(id),
    mes             SMALLINT NOT NULL CHECK (mes BETWEEN 1 AND 12),
    ano             INTEGER NOT NULL,
    -- Valores calculados
    salario_bruto   NUMERIC(15,2) NOT NULL,
    irt_calculado   NUMERIC(15,2) NOT NULL DEFAULT 0,
    -- Descontos
    desconto_faltas       NUMERIC(15,2) DEFAULT 0,
    desconto_adiantamentos NUMERIC(15,2) DEFAULT 0,
    desconto_penalizacoes  NUMERIC(15,2) DEFAULT 0,
    total_descontos       NUMERIC(15,2) GENERATED ALWAYS AS (
        desconto_faltas + desconto_adiantamentos + desconto_penalizacoes
    ) STORED,
    salario_liquido NUMERIC(15,2) NOT NULL,
    -- Pagamento
    data_pagamento  DATE,
    metodo_pagamento VARCHAR(50),   -- 'Transferência', 'Numerário', 'Multicaixa'
    pago            BOOLEAN DEFAULT FALSE,
    referencia      VARCHAR(100),
    observacoes     TEXT,
    -- Metadados
    criado_em       TIMESTAMP DEFAULT NOW(),
    actualizado_em  TIMESTAMP DEFAULT NOW(),
    UNIQUE (funcionario_id, mes, ano)
);

CREATE INDEX IF NOT EXISTS idx_pag_func ON pagamentos_salariais(funcionario_id);
CREATE INDEX IF NOT EXISTS idx_pag_mes  ON pagamentos_salariais(mes, ano);
CREATE INDEX IF NOT EXISTS idx_pag_pago ON pagamentos_salariais(pago);

-- ─────────────────────────────────────────────
-- 8. TABELA DE FÉRIAS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ferias (
    id              SERIAL PRIMARY KEY,
    funcionario_id  INTEGER REFERENCES funcionarios(id) ON DELETE CASCADE,
    data_inicio     DATE NOT NULL,
    data_fim        DATE NOT NULL,
    num_dias        INTEGER GENERATED ALWAYS AS (
        EXTRACT(DAY FROM (data_fim - data_inicio))::INTEGER + 1
    ) STORED,
    estado          VARCHAR(30) DEFAULT 'Pendente',  -- 'Pendente', 'Aprovado', 'Rejeitado'
    aprovado_por    INTEGER REFERENCES utilizadores(id),
    observacoes     TEXT,
    criado_em       TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ferias_func   ON ferias(funcionario_id);
CREATE INDEX IF NOT EXISTS idx_ferias_estado ON ferias(estado);

-- ─────────────────────────────────────────────
-- 9. TABELA DE DESCONTOS AVULSOS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS descontos_salariais (
    id              SERIAL PRIMARY KEY,
    funcionario_id  INTEGER REFERENCES funcionarios(id) ON DELETE CASCADE,
    tipo            VARCHAR(50) NOT NULL,   -- 'Falta', 'Adiantamento', 'Penalização'
    valor           NUMERIC(15,2) NOT NULL,
    mes             SMALLINT NOT NULL,
    ano             INTEGER NOT NULL,
    descricao       TEXT,
    criado_em       TIMESTAMP DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- 10. VIEWS ÚTEIS
-- ─────────────────────────────────────────────

-- View: Folha salarial do mês actual
CREATE OR REPLACE VIEW v_folha_salarial_mes AS
SELECT
    ps.id,
    f.nome                  AS funcionario,
    f.cargo,
    f.tipo_contrato,
    n.nome                  AS negocio,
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
JOIN funcionarios f  ON f.id = ps.funcionario_id
JOIN negocios n      ON n.id = ps.negocio_id
ORDER BY ps.ano DESC, ps.mes DESC, f.nome;

-- View: Resumo de custos salariais por negócio e mês
CREATE OR REPLACE VIEW v_custos_salariais_negocio AS
SELECT
    n.nome                      AS negocio,
    ps.mes,
    ps.ano,
    COUNT(ps.id)                AS num_funcionarios,
    SUM(ps.salario_bruto)       AS total_bruto,
    SUM(ps.irt_calculado)       AS total_irt,
    SUM(ps.salario_liquido)     AS total_liquido,
    SUM(CASE WHEN ps.pago THEN ps.salario_liquido ELSE 0 END) AS total_pago
FROM pagamentos_salariais ps
JOIN negocios n ON n.id = ps.negocio_id
GROUP BY n.nome, ps.mes, ps.ano
ORDER BY ps.ano DESC, ps.mes DESC, n.nome;

-- View: Funcionários activos com salário calculado
CREATE OR REPLACE VIEW v_funcionarios_activos AS
SELECT
    f.id,
    f.nome,
    f.cargo,
    f.tipo_contrato,
    f.estado,
    n.nome                                              AS negocio,
    f.salario_base,
    f.subsidio_alimentacao,
    f.subsidio_transporte,
    f.outros_subsidios,
    f.bonus,
    (f.salario_base + f.subsidio_alimentacao + f.subsidio_transporte + f.outros_subsidios + f.bonus) AS salario_bruto
FROM funcionarios f
JOIN negocios n ON n.id = f.negocio_id
WHERE f.activo = TRUE
ORDER BY f.nome;

-- ─────────────────────────────────────────────
-- 11. FUNÇÃO: CALCULAR IRT
-- ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION calcular_irt(p_salario_bruto NUMERIC, p_ano INTEGER DEFAULT 2025)
RETURNS NUMERIC AS $$
DECLARE
    v_taxa      NUMERIC;
    v_deducao   NUMERIC;
    v_irt       NUMERIC;
BEGIN
    SELECT taxa_percent, parcela_deducao
    INTO v_taxa, v_deducao
    FROM irt_tabela
    WHERE p_salario_bruto >= escalao_min
      AND p_salario_bruto <= escalao_max
      AND ano_vigencia = p_ano
      AND activo = TRUE
    LIMIT 1;

    IF v_taxa IS NULL OR v_taxa = 0 THEN
        RETURN 0;
    END IF;

    v_irt := ROUND(p_salario_bruto * (v_taxa / 100) - v_deducao, 2);
    RETURN GREATEST(v_irt, 0);
END;
$$ LANGUAGE plpgsql;

-- Exemplo de uso:
-- SELECT calcular_irt(150000, 2025);  → retorna o IRT para salário de 150.000 Kz

-- ─────────────────────────────────────────────
-- 12. PROCEDURE: GERAR FOLHA SALARIAL DO MÊS
-- ─────────────────────────────────────────────
CREATE OR REPLACE PROCEDURE gerar_folha_salarial(p_mes INTEGER, p_ano INTEGER)
LANGUAGE plpgsql AS $$
DECLARE
    rec RECORD;
    v_bruto   NUMERIC;
    v_irt     NUMERIC;
    v_liquido NUMERIC;
    v_descontos NUMERIC;
BEGIN
    FOR rec IN
        SELECT f.id AS func_id, f.negocio_id,
               (f.salario_base + f.subsidio_alimentacao + f.subsidio_transporte + f.outros_subsidios + f.bonus) AS bruto
        FROM funcionarios f
        WHERE f.activo = TRUE AND (f.estado = 'Activo' OR f.estado = 'Férias')
    LOOP
        v_bruto   := rec.bruto;
        v_irt     := calcular_irt(v_bruto, p_ano);

        -- Somar descontos registados para este mês
        SELECT COALESCE(SUM(valor), 0) INTO v_descontos
        FROM descontos_salariais
        WHERE funcionario_id = rec.func_id AND mes = p_mes AND ano = p_ano;

        v_liquido := GREATEST(v_bruto - v_irt - v_descontos, 0);

        INSERT INTO pagamentos_salariais
            (funcionario_id, negocio_id, mes, ano, salario_bruto, irt_calculado, salario_liquido)
        VALUES
            (rec.func_id, rec.negocio_id, p_mes, p_ano, v_bruto, v_irt, v_liquido)
        ON CONFLICT (funcionario_id, mes, ano)
        DO UPDATE SET
            salario_bruto   = EXCLUDED.salario_bruto,
            irt_calculado   = EXCLUDED.irt_calculado,
            salario_liquido = EXCLUDED.salario_liquido,
            actualizado_em  = NOW();
    END LOOP;

    RAISE NOTICE 'Folha salarial % / % gerada com sucesso.', p_mes, p_ano;
END;
$$;

-- Exemplo de uso:
-- CALL gerar_folha_salarial(3, 2025);

-- ─────────────────────────────────────────────
-- 13. TRIGGER: REGISTAR PAGAMENTO NA CAIXA
--     Quando um salário é marcado como pago,
--     regista automaticamente como saída na caixa
-- ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION trg_pagamento_salarial_caixa()
RETURNS TRIGGER AS $$
DECLARE
    v_func_nome  VARCHAR;
    v_neg_nome   VARCHAR;
    v_meses      TEXT[] := ARRAY['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
BEGIN
    -- Só actua quando o campo "pago" muda para TRUE
    IF NEW.pago = TRUE AND (OLD.pago IS NULL OR OLD.pago = FALSE) THEN

        SELECT nome INTO v_func_nome FROM funcionarios WHERE id = NEW.funcionario_id;
        SELECT nome INTO v_neg_nome  FROM negocios      WHERE id = NEW.negocio_id;

        INSERT INTO caixa_movimentos
            (negocio_id, tipo, valor, data_movimento, descricao, criado_por)
        VALUES
            (NEW.negocio_id, 'S', NEW.salario_liquido, NOW(),
             FORMAT('Salário %s/%s — %s', v_meses[NEW.mes], NEW.ano, v_func_nome),
             NULL);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_pag_sal_caixa ON pagamentos_salariais;
CREATE TRIGGER trg_pag_sal_caixa
    AFTER UPDATE ON pagamentos_salariais
    FOR EACH ROW EXECUTE FUNCTION trg_pagamento_salarial_caixa();

-- ─────────────────────────────────────────────
-- 14. ÍNDICES ADICIONAIS DE PERFORMANCE
-- ─────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_negocios_activo  ON negocios(activo);
CREATE INDEX IF NOT EXISTS idx_irt_ano          ON irt_tabela(ano_vigencia, activo);
CREATE INDEX IF NOT EXISTS idx_util_perfil      ON utilizadores(perfil_id);
CREATE INDEX IF NOT EXISTS idx_util_email       ON utilizadores(email);

-- ─────────────────────────────────────────────
-- FIM DO SCRIPT
-- ─────────────────────────────────────────────

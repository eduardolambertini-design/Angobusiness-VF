-- ════════════════════════════════════════
-- 006 — RH COMPLETO + PERFIL + REG. DIÁRIO
-- ════════════════════════════════════════

-- Colunas de perfil no utilizador
ALTER TABLE utilizadores ADD COLUMN IF NOT EXISTS telefone      VARCHAR(30);
ALTER TABLE utilizadores ADD COLUMN IF NOT EXISTS cargo         VARCHAR(100);
ALTER TABLE utilizadores ADD COLUMN IF NOT EXISTS localidade    VARCHAR(100);
ALTER TABLE utilizadores ADD COLUMN IF NOT EXISTS website       VARCHAR(200);
ALTER TABLE utilizadores ADD COLUMN IF NOT EXISTS bio           TEXT;
ALTER TABLE utilizadores ADD COLUMN IF NOT EXISTS foto_url      TEXT;
ALTER TABLE utilizadores ADD COLUMN IF NOT EXISTS actualizado_em TIMESTAMP DEFAULT NOW();

-- Arquivo de funcionários
CREATE TABLE IF NOT EXISTS funcionarios_arquivo (
  id                   SERIAL PRIMARY KEY,
  funcionario_id_orig  INTEGER NOT NULL,
  nome                 VARCHAR(200) NOT NULL,
  cargo                VARCHAR(100),
  negocio_nome         VARCHAR(200),
  salario_base         NUMERIC(12,2),
  motivo_remocao       TEXT NOT NULL,
  dados_json           JSONB,
  arquivado_por        INTEGER REFERENCES utilizadores(id),
  arquivado_em         TIMESTAMP DEFAULT NOW(),
  eliminado_definitivo BOOLEAN DEFAULT FALSE,
  eliminado_por        INTEGER REFERENCES utilizadores(id),
  eliminado_em         TIMESTAMP
);

-- Saldo de férias por funcionário/ano
CREATE TABLE IF NOT EXISTS ferias_saldo (
  id              SERIAL PRIMARY KEY,
  funcionario_id  INTEGER REFERENCES funcionarios(id) ON DELETE CASCADE,
  ano             INTEGER NOT NULL,
  dias_direito    INTEGER DEFAULT 22,
  dias_gozados    INTEGER DEFAULT 0,
  UNIQUE (funcionario_id, ano)
);

-- Log de alterações de senha
CREATE TABLE IF NOT EXISTS perfil_senha_log (
  id            SERIAL PRIMARY KEY,
  utilizador_id INTEGER REFERENCES utilizadores(id) ON DELETE CASCADE,
  alterado_em   TIMESTAMP DEFAULT NOW(),
  ip            VARCHAR(45)
);

-- Configuração do sistema
CREATE TABLE IF NOT EXISTS system_config (
  chave          VARCHAR(100) PRIMARY KEY,
  valor          TEXT NOT NULL,
  actualizado_em TIMESTAMP DEFAULT NOW()
);

-- Registo diário (IF NOT EXISTS — pode já existir)
CREATE TABLE IF NOT EXISTS registos_diarios (
  id                 SERIAL PRIMARY KEY,
  negocio_id         INTEGER REFERENCES negocios(id) ON DELETE CASCADE,
  tipo_actividade    VARCHAR(50) NOT NULL,
  data               DATE NOT NULL DEFAULT CURRENT_DATE,
  qtd_produzida      NUMERIC(10,2) DEFAULT 0,
  qtd_vendida        NUMERIC(10,2) DEFAULT 0,
  qtd_meta_dia       NUMERIC(10,2) DEFAULT 0,
  receita_real       NUMERIC(12,2) DEFAULT 0,
  receita_secundaria NUMERIC(12,2) DEFAULT 0,
  custo_estimado     NUMERIC(12,2) DEFAULT 0,
  lucro_estimado     NUMERIC(12,2) GENERATED ALWAYS AS
    (receita_real + receita_secundaria - custo_estimado) STORED,
  margem_pct         NUMERIC(6,2) DEFAULT 0,
  registado_por      INTEGER REFERENCES utilizadores(id),
  notas              TEXT,
  criado_em          TIMESTAMP DEFAULT NOW(),
  actualizado_em     TIMESTAMP DEFAULT NOW(),
  UNIQUE (negocio_id, data)
);
CREATE INDEX IF NOT EXISTS idx_rd_data ON registos_diarios(data DESC);

-- View: resumo de hoje
CREATE OR REPLACE VIEW v_dashboard_hoje AS
SELECT
  COUNT(DISTINCT rd.negocio_id)                                 AS negocios_com_registo,
  COALESCE(SUM(rd.receita_real + rd.receita_secundaria), 0)     AS receita_hoje,
  COALESCE(SUM(rd.custo_estimado), 0)                           AS custo_hoje,
  COALESCE(SUM(rd.lucro_estimado), 0)                           AS lucro_hoje,
  COALESCE(SUM(rd.qtd_produzida), 0)                            AS total_produzido,
  COALESCE(SUM(rd.qtd_vendida), 0)                              AS total_vendido,
  CASE WHEN COALESCE(SUM(rd.receita_real + rd.receita_secundaria), 0) > 0
    THEN ROUND(
      COALESCE(SUM(rd.lucro_estimado), 0) /
      SUM(rd.receita_real + rd.receita_secundaria) * 100, 1)
    ELSE 0 END                                                  AS margem_hoje_pct
FROM registos_diarios rd
JOIN negocios n ON n.id = rd.negocio_id
WHERE rd.data = NOW()::DATE
  AND n.activo = TRUE
  AND (n.sidebar_fixo = TRUE OR n.sidebar_activo = TRUE);

-- View: tendência 7 dias
CREATE OR REPLACE VIEW v_dashboard_7dias AS
SELECT
  rd.data,
  COALESCE(SUM(rd.receita_real + rd.receita_secundaria), 0) AS receita_dia,
  COALESCE(SUM(rd.custo_estimado), 0)                       AS custo_dia,
  COALESCE(SUM(rd.lucro_estimado), 0)                       AS lucro_dia,
  COUNT(DISTINCT rd.negocio_id)                             AS negocios_activos
FROM registos_diarios rd
JOIN negocios n ON n.id = rd.negocio_id
WHERE rd.data >= NOW()::DATE - INTERVAL '6 days'
  AND n.activo = TRUE
  AND (n.sidebar_fixo = TRUE OR n.sidebar_activo = TRUE)
GROUP BY rd.data
ORDER BY rd.data ASC;

-- Dados iniciais system_config
INSERT INTO system_config (chave, valor) VALUES
  ('gestor_ver_financeiro', 'true'),
  ('gestor_ver_rh', 'false'),
  ('dias_ferias_anuais', '22')
ON CONFLICT (chave) DO NOTHING;

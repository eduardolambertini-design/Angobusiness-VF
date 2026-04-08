# AngoBusiness v3 — Guia de Integração

## Resumo das Novas Funcionalidades

| Módulo | Descrição |
|--------|-----------|
| 🔐 Perfis de Utilizador | Admin vs Gestor — controlo total de permissões |
| 🏢 Gestão Dinâmica de Negócios | Criar, editar e desactivar negócios pelo Admin |
| 👩‍💼 Recursos Humanos | Ficha completa dos funcionários da Creche |
| 💰 Sistema Salarial | Bruto, subsídios, IRT, descontos, líquido |
| 📅 Férias | Registo, aprovação e histórico de férias |
| ⚙️ Configuração Fiscal | Tabela IRT editável pelo Admin, simulador integrado |
| 🔗 Integração Financeira | Salários lançados automaticamente na Caixa |

---

## 1. Ficheiros Entregues

```
AngoBusiness_v3.jsx        → Interface React completa (substituir v2)
database_schema_v3.sql     → Alterações à base de dados
api_v3.js                  → Novos endpoints da API
INTEGRACAO_v3.md           → Este ficheiro
```

---

## 2. Passo a Passo — Base de Dados

### 2.1 Executar o schema SQL
```bash
psql -U postgres -d angobusiness -f database_schema_v3.sql
```

O script faz automaticamente:
- Cria tabelas: `perfis`, `permissoes`, `irt_tabela`, `funcionarios`, `pagamentos_salariais`, `ferias`, `descontos_salariais`
- Altera tabela `utilizadores` (adiciona `perfil_id`, `activo`, `ultimo_login`)
- Cria views: `v_folha_salarial_mes`, `v_custos_salariais_negocio`, `v_funcionarios_activos`
- Cria função PostgreSQL `calcular_irt(salario, ano)`
- Cria procedure `gerar_folha_salarial(mes, ano)`
- Cria trigger `trg_pag_sal_caixa` (lança saída na caixa ao pagar salário)
- Insere dados iniciais (perfis, permissões, tabela IRT 2025, 4 funcionários)

### 2.2 Verificar a instalação
```sql
-- Testar cálculo IRT
SELECT calcular_irt(150000, 2025);   -- Deve retornar 5500

-- Ver funcionários
SELECT * FROM v_funcionarios_activos;

-- Gerar folha de Março
CALL gerar_folha_salarial(3, 2025);

-- Ver folha
SELECT * FROM v_folha_salarial_mes WHERE mes = 3 AND ano = 2025;
```

---

## 3. Passo a Passo — Backend (API)

### 3.1 Adicionar o novo router ao servidor existente

No ficheiro `backend_server.js`, adicionar:

```javascript
// No início do ficheiro
const routerV3 = require('./api_v3');

// IMPORTANTE: Colocar estes middlewares ANTES das rotas
app.use(express.json());
app.use(require('cors')()); 

app.use('/api', routerV3);
```

### 3.2 Instalar dependências (se necessário)
```bash
npm install express express-validator bcryptjs jsonwebtoken pg
```

### 3.3 Variáveis de ambiente (`.env`)
```env
PORT=3001
DATABASE_URL=postgresql://user:password@localhost:5432/angobusiness
JWT_SECRET=angobusiness_2025_secret_muito_longo
FRONTEND_URL=http://localhost:3000
```

---

## 4. Passo a Passo — Frontend (React)

### 4.1 Substituir o ficheiro JSX
Copiar `AngoBusiness_v3.jsx` para `src/App.jsx` (substituir versão anterior).

### 4.2 Contas de acesso (demo)
| Email | Password | Perfil |
|-------|----------|--------|
| admin@angobusiness.ao | admin123 | Administrador |
| gestor@angobusiness.ao | gestor123 | Gestor |

### 4.3 Funcionalidades visíveis por perfil

**Administrador vê:**
- Todos os módulos de negócio
- Menu de Administração completo:
  - Utilizadores
  - Gestão de Negócios
  - Funcionários RH (com folha salarial, férias, relatórios)
  - Configuração Fiscal (tabela IRT editável + simulador)

**Gestor vê:**
- Módulos de negócio (sem acesso a configurações)
- Caixa, Impostos (só leitura), Relatórios
- Secções de Administração: bloqueadas com ecrã "Acesso Restrito"

---

## 5. Fluxo do Sistema Salarial

```
1. Administrador define funcionários
   → /api/funcionarios (POST)

2. Sistema gera folha salarial do mês
   → /api/salarios/gerar (POST com {mes, ano})
   → Função PostgreSQL calcular_irt() aplicada automaticamente

3. Admin pode ajustar descontos (faltas, adiantamentos)
   → /api/salarios/:id (PUT)

4. Admin marca salário como pago
   → pago: true → Trigger automático regista saída na Caixa

5. Relatório mensal disponível
   → /api/relatorios/rh/folha?mes=3&ano=2025
```

---

## 6. Tabela IRT 2025 — Valores Padrão

| Escalão Mín. | Escalão Máx. | Taxa | Dedução |
|-------------|-------------|------|---------|
| 0 Kz | 100.000 Kz | 0% | 0 Kz |
| 100.001 Kz | 150.000 Kz | 10% | 10.000 Kz |
| 150.001 Kz | 200.000 Kz | 13% | 14.500 Kz |
| 200.001 Kz | 300.000 Kz | 16% | 20.500 Kz |
| 300.001 Kz | 500.000 Kz | 18% | 26.500 Kz |
| 500.001 Kz | 1.000.000 Kz | 19% | 31.500 Kz |
| Acima de 1.000.000 Kz | — | 20% | 41.500 Kz |

**Fórmula:** `IRT = Salário Bruto × Taxa% − Parcela de Dedução`

**Exemplo:** Salário de 150.000 Kz → `150.000 × 10% − 10.000 = 5.000 Kz`

O Admin pode editar/adicionar escalões em **Configuração Fiscal → Tabela IRT**.

---

## 7. Integração Financeira — Fluxo Automático

```
Pagamento de Salário (pago = true)
         ↓
[Trigger PostgreSQL: trg_pag_sal_caixa]
         ↓
Registo automático em caixa_movimentos
   tipo: 'S' (Saída)
   negocio_id: negócio do funcionário
   valor: salario_liquido
   descricao: "Salário Mar/2025 — Nome Funcionário"
         ↓
Aparece em:
  ✓ Caixa Geral (saldo reduzido)
  ✓ Despesas do negócio
  ✓ Relatórios Financeiros
  ✓ Dashboard Geral
```

---

## 8. Endpoints Novos — Referência Rápida

```
POST   /api/auth/login                          → autenticação
GET    /api/utilizadores                        → listar utilizadores (admin)
POST   /api/utilizadores                        → criar utilizador (admin)
PUT    /api/utilizadores/:id                    → editar utilizador (admin)
GET    /api/negocios                            → listar negócios
POST   /api/negocios                            → criar negócio (admin)
PUT    /api/negocios/:id                        → editar negócio (admin)
GET    /api/irt                                 → tabela IRT activa
POST   /api/irt                                 → adicionar escalão (admin)
PUT    /api/irt/:id                             → editar escalão (admin)
GET    /api/irt/simular?salario=150000          → simular IRT
GET    /api/funcionarios                        → listar funcionários
POST   /api/funcionarios                        → registar funcionário (admin)
PUT    /api/funcionarios/:id                    → editar funcionário (admin)
GET    /api/salarios?mes=3&ano=2025             → folha salarial
POST   /api/salarios/gerar                      → gerar folha do mês (admin)
PUT    /api/salarios/:id                        → atualizar/pagar salário (admin)
GET    /api/salarios/resumo                     → custo salarial por negócio
GET    /api/ferias                              → listar férias
POST   /api/ferias                              → registar férias (admin)
PUT    /api/ferias/:id/aprovar                  → aprovar/rejeitar férias (admin)
GET    /api/relatorios/rh/folha?mes=3&ano=2025  → relatório folha salarial
GET    /api/relatorios/rh/historico/:id         → histórico funcionário
GET    /api/relatorios/rh/custo-mensal          → custo mensal consolidado
```

---

## 9. Estrutura de Pastas Recomendada

```
angobusiness/
├── frontend/
│   ├── src/
│   │   ├── App.jsx              ← AngoBusiness_v3.jsx
│   │   └── index.js
│   └── package.json
├── backend/
│   ├── backend_server.js        ← servidor existente
│   ├── api_v3.js                ← NOVO: endpoints v3
│   ├── .env
│   └── package.json
└── database/
    ├── database_schema.sql      ← schema base (v1/v2)
    └── database_schema_v3.sql   ← NOVO: alterações v3
```

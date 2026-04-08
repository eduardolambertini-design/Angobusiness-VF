const express = require('express');
const cors    = require('cors');
require('dotenv').config();

const app = express();

// ── Middleware ──────────────────────────────────────
app.use(cors());
app.use(express.json());

// ── Rotas ───────────────────────────────────────────
const authRoutes         = require('./routes/auth');
const utilizadoresRoutes = require('./routes/utilizadores');
const irtRoutes          = require('./routes/irt');
const funcionariosRoutes = require('./routes/funcionarios');
const salariosRoutes     = require('./routes/salarios');
const feriasRoutes       = require('./routes/ferias');
const relatoriosRhRoutes = require('./routes/relatorios_rh');
const dashboardRoutes    = require('./routes/dashboard');
const relatoriosRoutes   = require('./routes/relatorios');
const negociosRoutes     = require('./routes/negocios');
const registoDiarioRoutes= require('./routes/registo_diario');
const caixaRoutes        = require('./routes/caixa');
const impostosRoutes     = require('./routes/impostos');
const geladosRoutes      = require('./routes/gelados');
const docesRoutes        = require('./routes/doces');
const roupasRoutes       = require('./routes/roupas');
const crecheRoutes       = require('./routes/creche');
const motoRoutes         = require('./routes/moto');
const cabelereiroRoutes  = require('./routes/cabeleireiro');
const imoveisRoutes      = require('./routes/imoveis');
const marmitasRoutes     = require('./routes/marmitas');
const taxiRoutes         = require('./routes/taxi');
const ginasioRoutes      = require('./routes/ginasio');
const spaRoutes          = require('./routes/spa');
const restauracaoRoutes  = require('./routes/restauracao');
const lavandariaRoutes   = require('./routes/lavandaria');
const clinicaRoutes      = require('./routes/clinica');
const escolaConducaoRoutes = require('./routes/escola_conducao');
const segurancaRoutes    = require('./routes/seguranca');
const merceariasRoutes   = require('./routes/mercearia');
const perfilRoutes       = require('./routes/perfil');

app.use('/api/auth',          authRoutes);
app.use('/api/utilizadores',  utilizadoresRoutes);
app.use('/api/negocios',      negociosRoutes);
app.use('/api/irt',           irtRoutes);
app.use('/api/funcionarios',  funcionariosRoutes);
app.use('/api/salarios',      salariosRoutes);
app.use('/api/ferias',        feriasRoutes);
app.use('/api/relatorios/rh', relatoriosRhRoutes);
app.use('/api/dashboard',     dashboardRoutes);
app.use('/api/relatorios',    relatoriosRoutes);
app.use('/api/registo-diario',registoDiarioRoutes);
app.use('/api/caixa',         caixaRoutes);
app.use('/api/impostos',      impostosRoutes);
app.use('/api/gelados',       geladosRoutes);
app.use('/api/doces',         docesRoutes);
app.use('/api/roupas',        roupasRoutes);
app.use('/api/creche',        crecheRoutes);
app.use('/api/moto',          motoRoutes);
app.use('/api/cabeleireiro',  cabelereiroRoutes);
app.use('/api/imoveis',       imoveisRoutes);
app.use('/api/marmitas',      marmitasRoutes);
app.use('/api/taxi',          taxiRoutes);
app.use('/api/ginasio',       ginasioRoutes);
app.use('/api/spa',           spaRoutes);
app.use('/api/restauracao',   restauracaoRoutes);
app.use('/api/lavandaria',    lavandariaRoutes);
app.use('/api/clinica',       clinicaRoutes);
app.use('/api/escola-conducao', escolaConducaoRoutes);
app.use('/api/seguranca',     segurancaRoutes);
app.use('/api/mercearia',     merceariasRoutes);
app.use('/api/perfil',        perfilRoutes);

// ── Root ────────────────────────────────────────────
app.get('/', (_req, res) => {
  res.json({ mensagem: 'AngoBusiness API v3 — Online', versao: '3.0.0' });
});

module.exports = app;

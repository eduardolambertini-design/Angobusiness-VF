import { useState, useMemo, createContext, useContext } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from "recharts";

/* ════════════════════════════════════════════════════
   ESTILOS GLOBAIS
════════════════════════════════════════════════════ */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=Nunito:wght@400;500;600;700;800&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Nunito',sans-serif;background:#060d18;color:#e2e8f0}
::-webkit-scrollbar{width:5px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:#1e3250;border-radius:4px}
.sora{font-family:'Sora',sans-serif}
.app{display:flex;height:100vh;overflow:hidden}
.sidebar{width:256px;min-width:256px;background:#040a13;border-right:1px solid #0e2035;display:flex;flex-direction:column;overflow-y:auto}
.main{flex:1;overflow-y:auto;padding:24px;background:#060d18}
.card{background:#0a1a2e;border:1px solid #0e2035;border-radius:14px;padding:20px;transition:.2s}
.card:hover{border-color:rgba(196,140,10,.25)}
.card-inner{background:#060d18;border:1px solid #0c1c30;border-radius:10px;padding:14px}
.card-flat{background:#050c17;border:1px solid #0c1a2c;border-radius:10px;padding:14px}
.btn{border:none;padding:9px 18px;border-radius:8px;font-family:'Nunito',sans-serif;font-weight:700;font-size:13px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;transition:.2s}
.btn-gold{background:linear-gradient(135deg,#c48c0a,#f0bb2a);color:#060d18}
.btn-gold:hover{transform:translateY(-1px);box-shadow:0 4px 20px rgba(196,140,10,.4)}
.btn-outline{background:transparent;color:#64748b;border:1px solid #0e2035}
.btn-outline:hover{border-color:#c48c0a;color:#c48c0a}
.btn-blue{background:rgba(14,165,233,.14);color:#0ea5e9;border:1px solid rgba(14,165,233,.28)}
.btn-blue:hover{background:rgba(14,165,233,.24)}
.btn-red{background:rgba(244,63,94,.14);color:#f43f5e;border:1px solid rgba(244,63,94,.28)}
.btn-sm{padding:6px 13px;font-size:12px;border-radius:7px}
.btn-xs{padding:4px 9px;font-size:11px;border-radius:5px}
.btn-del{background:rgba(244,63,94,.1);color:#f43f5e;border:1px solid rgba(244,63,94,.22);padding:5px 10px;border-radius:6px;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;transition:.2s}
.btn-del:hover{background:rgba(244,63,94,.2)}
.btn-pay{background:rgba(34,197,94,.1);color:#22c55e;border:1px solid rgba(34,197,94,.22);padding:5px 10px;border-radius:6px;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;transition:.2s}
.btn-edit{background:rgba(196,140,10,.1);color:#c48c0a;border:1px solid rgba(196,140,10,.22);padding:5px 10px;border-radius:6px;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;transition:.2s}
.inp{background:#060d18;border:1px solid #0e2035;color:#e2e8f0;padding:9px 13px;border-radius:8px;font-family:'Nunito',sans-serif;font-size:13px;width:100%;outline:none;transition:.2s}
.inp:focus{border-color:#c48c0a;box-shadow:0 0 0 3px rgba(196,140,10,.08)}
.inp::placeholder{color:#1e3250}
select.inp option{background:#0a1a2e}
.inp-sm{padding:6px 10px;font-size:12px;border-radius:6px}
.lbl{color:#475569;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.7px;margin-bottom:5px;display:block}
.g2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px}
.g4{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.g5{display:grid;grid-template-columns:repeat(5,1fr);gap:12px}
.flex{display:flex;align-items:center}
.gap4{gap:4px}.gap6{gap:6px}.gap8{gap:8px}.gap10{gap:10px}.gap12{gap:12px}.gap16{gap:16px}
.between{justify-content:space-between}.col{flex-direction:column}.wrap{flex-wrap:wrap}
.mt4{margin-top:4px}.mt8{margin-top:8px}.mt12{margin-top:12px}.mt16{margin-top:16px}.mt20{margin-top:20px}
.mb4{margin-bottom:4px}.mb8{margin-bottom:8px}.mb12{margin-bottom:12px}.mb16{margin-bottom:16px}.mb20{margin-bottom:20px}
.tag{display:inline-flex;align-items:center;padding:2px 9px;border-radius:20px;font-size:11px;font-weight:700;letter-spacing:.3px;white-space:nowrap}
.tag-g{background:rgba(34,197,94,.1);color:#22c55e;border:1px solid rgba(34,197,94,.22)}
.tag-r{background:rgba(244,63,94,.1);color:#f43f5e;border:1px solid rgba(244,63,94,.22)}
.tag-au{background:rgba(196,140,10,.1);color:#c48c0a;border:1px solid rgba(196,140,10,.22)}
.tag-b{background:rgba(14,165,233,.1);color:#0ea5e9;border:1px solid rgba(14,165,233,.22)}
.tag-p{background:rgba(139,92,246,.1);color:#8b5cf6;border:1px solid rgba(139,92,246,.22)}
.tag-o{background:rgba(249,115,22,.1);color:#f97316;border:1px solid rgba(249,115,22,.22)}
.tag-admin{background:rgba(196,140,10,.15);color:#f0bb2a;border:1px solid rgba(196,140,10,.35)}
.tag-gestor{background:rgba(14,165,233,.15);color:#38bdf8;border:1px solid rgba(14,165,233,.35)}
.nav-sep{color:#1a2d45;font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:1.2px;padding:14px 16px 5px;display:flex;align-items:center;gap:8px}
.nav-sep::after{content:'';flex:1;height:1px;background:#0e2035}
.nav-it{display:flex;align-items:center;gap:10px;padding:8px 13px;margin:1px 7px;border-radius:8px;cursor:pointer;color:#475569;font-size:13px;font-weight:600;transition:.2s}
.nav-it:hover{background:rgba(196,140,10,.07);color:#c48c0a}
.nav-it.on{background:rgba(196,140,10,.13);color:#c48c0a;border-left:3px solid #c48c0a;margin-left:4px;padding-left:10px}
.nav-it.locked{opacity:.35;cursor:not-allowed;pointer-events:none}
.tab-wrap{display:flex;gap:4px;background:#040a13;padding:5px;border-radius:10px;border:1px solid #0e2035;margin-bottom:18px;flex-wrap:wrap}
.tab{padding:7px 14px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;border:none;font-family:'Nunito',sans-serif;transition:.2s;color:#475569;background:transparent}
.tab.on{background:#0a1a2e;color:#c48c0a;border:1px solid rgba(196,140,10,.28)}
.tab:hover:not(.on){color:#94a3b8}
.tbl{width:100%;border-collapse:collapse}
.tbl th{text-align:left;padding:9px 12px;background:#040a13;color:#475569;font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;border-bottom:1px solid #0e2035}
.tbl td{padding:10px 12px;border-bottom:1px solid #060d18;color:#94a3b8;font-size:13px;vertical-align:middle}
.tbl tr:hover td{background:rgba(196,140,10,.018);color:#cbd5e1}
.tbl-sm th{padding:6px 10px;font-size:9px}
.tbl-sm td{padding:7px 10px;font-size:12px}
.overlay{position:fixed;inset:0;background:rgba(0,0,0,.8);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;z-index:999;padding:16px}
.modal{background:#0a1a2e;border:1px solid #0e2035;border-radius:16px;padding:24px;width:100%;max-width:520px;max-height:90vh;overflow-y:auto}
.modal-lg{max-width:720px}
.modal-xl{max-width:900px}
.divider{border:none;border-top:1px solid #0e2035;margin:14px 0}
.muted{color:#475569}.small{font-size:12px}.xsmall{font-size:11px}
.progress{background:#040a13;border-radius:20px;height:6px;overflow:hidden}
.progress-fill{height:100%;border-radius:20px;transition:width .5s ease}
.alert{padding:11px 15px;border-radius:10px;font-size:13px;font-weight:600;display:flex;align-items:center;gap:10px}
.alert-r{background:rgba(244,63,94,.09);border:1px solid rgba(244,63,94,.2);color:#f43f5e}
.alert-au{background:rgba(196,140,10,.09);border:1px solid rgba(196,140,10,.2);color:#c48c0a}
.alert-g{background:rgba(34,197,94,.09);border:1px solid rgba(34,197,94,.2);color:#22c55e}
.alert-b{background:rgba(14,165,233,.09);border:1px solid rgba(14,165,233,.2);color:#0ea5e9}
.alert-p{background:rgba(139,92,246,.09);border:1px solid rgba(139,92,246,.2);color:#8b5cf6}
.perm-denied{background:#040a13;border:2px dashed #0e2035;border-radius:14px;padding:60px 24px;text-align:center}
.ingr-row{display:grid;grid-template-columns:1fr 72px 72px 88px 32px;gap:7px;align-items:center;padding:7px 0;border-bottom:1px solid #060d18}
.ingr-row:last-child{border-bottom:none}
.cost-box{background:linear-gradient(135deg,rgba(196,140,10,.1),rgba(196,140,10,.04));border:1px solid rgba(196,140,10,.25);border-radius:10px;padding:14px;text-align:center}
.salary-box{background:linear-gradient(135deg,rgba(34,197,94,.08),rgba(34,197,94,.02));border:1px solid rgba(34,197,94,.2);border-radius:10px;padding:14px}
.logo-ring{width:64px;height:64px;border-radius:16px;background:linear-gradient(135deg,#c48c0a,#f0bb2a);display:flex;align-items:center;justify-content:center;font-family:'Sora',sans-serif;font-size:22px;font-weight:800;color:#060d18;box-shadow:0 8px 30px rgba(196,140,10,.35)}
.login-bg{background:radial-gradient(ellipse at 30% 50%,rgba(196,140,10,.07),transparent 55%),radial-gradient(ellipse at 80% 20%,rgba(14,165,233,.05),transparent 50%),#060d18;display:flex;align-items:center;justify-content:center;height:100vh}
.login-card{background:#0a1a2e;border:1px solid #0e2035;border-radius:20px;padding:40px;width:420px}
@keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
.fade{animation:fadeUp .28s ease}
`;

/* ════════════════════════════════════════════════════
   UTILITÁRIOS
════════════════════════════════════════════════════ */
const fmtKz = v => `${Math.round(v || 0).toLocaleString("pt-PT")} Kz`;
const fmtN  = v => Math.round(v || 0).toLocaleString("pt-PT");
const today = () => new Date().toISOString().split("T")[0];
let _uid = 500; const nid = () => String(++_uid);
const COLORS = ["#f59e0b","#ec4899","#0ea5e9","#22c55e","#f97316","#8b5cf6"];
const CT = { style:{background:"#0a1a2e",border:"1px solid #0e2035",borderRadius:8,color:"#e2e8f0",fontSize:12} };

/* ════════════════════════════════════════════════════
   CONTEXTO DE PERMISSÕES
════════════════════════════════════════════════════ */
const AuthCtx = createContext(null);
const useAuth = () => useContext(AuthCtx);
const PERMS = {
  admin:  ["all"],
  gestor: ["vendas","despesas","produtos","operacoes"]
};
const can = (perfil, action) => {
  if (!perfil) return false;
  if (PERMS[perfil]?.includes("all")) return true;
  return PERMS[perfil]?.includes(action) ?? false;
};

/* ════════════════════════════════════════════════════
   TABELA IRT ANGOLA (PADRÃO)
════════════════════════════════════════════════════ */
const IRT_DEFAULT = [
  { id:"irt1", min:0,       max:100000,   taxa:0,    deducao:0,      ano:2025 },
  { id:"irt2", min:100001,  max:150000,   taxa:10,   deducao:10000,  ano:2025 },
  { id:"irt3", min:150001,  max:200000,   taxa:13,   deducao:14500,  ano:2025 },
  { id:"irt4", min:200001,  max:300000,   taxa:16,   deducao:20500,  ano:2025 },
  { id:"irt5", min:300001,  max:500000,   taxa:18,   deducao:26500,  ano:2025 },
  { id:"irt6", min:500001,  max:1000000,  taxa:19,   deducao:31500,  ano:2025 },
  { id:"irt7", min:1000001, max:999999999,taxa:20,   deducao:41500,  ano:2025 },
];

const calcIRT = (bruto, tabela) => {
  const esc = tabela.find(e => bruto >= e.min && bruto <= e.max);
  if (!esc || esc.taxa === 0) return 0;
  return Math.round(bruto * (esc.taxa / 100) - esc.deducao);
};

/* ════════════════════════════════════════════════════
   ESTADO INICIAL
════════════════════════════════════════════════════ */
const calcCusto = ingr => ingr.reduce((s,i)=>s+(i.qtd*i.precoUnit),0);

const INIT = {
  /* ── UTILIZADORES ── */
  utilizadores: [
    { id:"u1", nome:"Empreendedor Admin", email:"admin@angobusiness.ao", password:"admin123", perfil:"admin", activo:true, criado:"2025-01-01" },
    { id:"u2", nome:"Carlos Gestor",      email:"gestor@angobusiness.ao", password:"gestor123", perfil:"gestor", activo:true, criado:"2025-02-01" },
  ],

  /* ── NEGÓCIOS DINÂMICOS ── */
  negocios: [
    { id:"n1", nome:"Gelado Gourmet",    tipo:"alimentacao", desc:"Gelados artesanais gourmet",      inicio:"2024-01-01", responsavel:"Admin", activo:true  },
    { id:"n2", nome:"Doces e Salgados",  tipo:"alimentacao", desc:"Produção de doces e salgados",     inicio:"2024-01-01", responsavel:"Admin", activo:true  },
    { id:"n3", nome:"Venda de Roupas",   tipo:"vestuario",   desc:"Loja de roupas e acessórios",      inicio:"2024-03-01", responsavel:"Admin", activo:true  },
    { id:"n4", nome:"Creche AngoKids",   tipo:"educacao",    desc:"Creche, ATL e inglês",             inicio:"2023-09-01", responsavel:"Admin", activo:true  },
    { id:"n5", nome:"Serv. Motorizada",  tipo:"transporte",  desc:"Mototáxi e aluguer de motorizada", inicio:"2024-06-01", responsavel:"Admin", activo:true  },
  ],

  /* ── TABELA IRT ── */
  irtTabela: IRT_DEFAULT,

  /* ── FUNCIONÁRIOS (Creche AngoKids) ── */
  funcionarios: [
    { id:"f1", nome:"Marlene Sousa",   dataNasc:"1990-05-12", bi:"005432100LA041", telefone:"923 111 222", morada:"Rangel, Luanda", cargo:"Educadora",       dataContrato:"2023-09-01", tipoContrato:"Efectivo",   estado:"Activo",  salarioBase:85000, subsidioAlim:8000, subsidioTransp:5000, outrosSubsidios:0,    bonus:0 },
    { id:"f2", nome:"Pedro Nkosi",     dataNasc:"1985-11-20", bi:"007654321LA041", telefone:"912 333 444", morada:"Cazenga, Luanda",cargo:"Auxiliar Educação",dataContrato:"2023-09-01", tipoContrato:"Efectivo",   estado:"Activo",  salarioBase:60000, subsidioAlim:6000, subsidioTransp:4000, outrosSubsidios:0,    bonus:0 },
    { id:"f3", nome:"Ana Ferreira",    dataNasc:"1992-03-08", bi:"009876543LA041", telefone:"934 555 666", morada:"Maianga, Luanda", cargo:"Prof. Inglês",    dataContrato:"2024-01-15", tipoContrato:"Part-time",  estado:"Activo",  salarioBase:50000, subsidioAlim:4000, subsidioTransp:3000, outrosSubsidios:0,    bonus:5000 },
    { id:"f4", nome:"Rosa Baptista",   dataNasc:"1978-07-30", bi:"001234567LA041", telefone:"944 777 888", morada:"Sambizanga, Luanda",cargo:"Cozinheira",    dataContrato:"2023-09-01", tipoContrato:"Efectivo",   estado:"Férias",  salarioBase:55000, subsidioAlim:6000, subsidioTransp:4000, outrosSubsidios:2000, bonus:0 },
  ],

  /* ── FÉRIAS ── */
  ferias: [
    { id:"fer1", funcId:"f4", inicio:"2025-03-10", fim:"2025-03-31", dias:22, estado:"Aprovado",  obs:"Férias anuais" },
    { id:"fer2", funcId:"f1", inicio:"2025-07-01", fim:"2025-07-22", dias:22, estado:"Pendente",  obs:"Solicitação enviada" },
  ],

  /* ── PAGAMENTOS SALARIAIS ── */
  pagamentos: [
    { id:"pg1", funcId:"f1", mes:2, ano:2025, salarioBruto:98000, irt:5920, descontos:0, salarioLiquido:92080, dataPagamento:"2025-02-25", metodo:"Transferência", pago:true,  faltas:0, adiantamentos:0, penalizacoes:0 },
    { id:"pg2", funcId:"f2", mes:2, ano:2025, salarioBruto:70000, irt:2500, descontos:0, salarioLiquido:67500, dataPagamento:"2025-02-25", metodo:"Numerário",    pago:true,  faltas:0, adiantamentos:0, penalizacoes:0 },
    { id:"pg3", funcId:"f3", mes:2, ano:2025, salarioBruto:62000, irt:2060, descontos:0, salarioLiquido:59940, dataPagamento:"2025-02-25", metodo:"Transferência", pago:true,  faltas:0, adiantamentos:0, penalizacoes:0 },
    { id:"pg4", funcId:"f4", mes:2, ano:2025, salarioBruto:67000, irt:2220, descontos:0, salarioLiquido:64780, dataPagamento:"2025-02-25", metodo:"Numerário",    pago:true,  faltas:0, adiantamentos:0, penalizacoes:0 },
    { id:"pg5", funcId:"f1", mes:3, ano:2025, salarioBruto:98000, irt:5920, descontos:0, salarioLiquido:92080, dataPagamento:"",          metodo:"Transferência", pago:false, faltas:0, adiantamentos:0, penalizacoes:0 },
    { id:"pg6", funcId:"f2", mes:3, ano:2025, salarioBruto:70000, irt:2500, descontos:0, salarioLiquido:67500, dataPagamento:"",          metodo:"Numerário",    pago:false, faltas:0, adiantamentos:0, penalizacoes:0 },
  ],

  /* ── MÓDULOS DE NEGÓCIO (existentes) ── */
  gelados: {
    sabores: [
      { id:"g1", nome:"Morango",   preco:1200, metaVendas:80, ingredientes:[{id:"gi1",nome:"Polpa morango",qtd:0.3,unidade:"kg",precoUnit:800},{id:"gi2",nome:"Leite condensado",qtd:0.2,unidade:"lata",precoUnit:600},{id:"gi3",nome:"Natas",qtd:0.15,unidade:"L",precoUnit:700}], producoes:[{id:"gp1",data:"2025-03-01",qtdProduzida:40,qtdVendida:38}] },
      { id:"g2", nome:"Chocolate", preco:1500, metaVendas:60, ingredientes:[{id:"gi5",nome:"Cacau em pó",qtd:0.08,unidade:"kg",precoUnit:1200},{id:"gi6",nome:"Leite integral",qtd:0.4,unidade:"L",precoUnit:350},{id:"gi7",nome:"Creme de leite",qtd:0.2,unidade:"L",precoUnit:800}], producoes:[{id:"gp3",data:"2025-03-02",qtdProduzida:30,qtdVendida:28}] },
    ],
  },
  doces: {
    receitas: [
      { id:"d1", nome:"Bolo de Chocolate", categoria:"Doce",    preco:5500, rendimento:12, metaVendas:20, ingredientes:[{id:"di1",nome:"Farinha",qtd:0.5,unidade:"kg",precoUnit:400},{id:"di2",nome:"Cacau",qtd:0.1,unidade:"kg",precoUnit:1200},{id:"di3",nome:"Ovos",qtd:4,unidade:"un",precoUnit:150},{id:"di4",nome:"Manteiga",qtd:0.2,unidade:"kg",precoUnit:900}], producoes:[{id:"dp1",data:"2025-03-01",qtdProduzida:5,qtdVendida:4}] },
      { id:"d2", nome:"Croquete de Carne",  categoria:"Salgado", preco:200,  rendimento:30, metaVendas:200,ingredientes:[{id:"di6",nome:"Carne moída",qtd:0.5,unidade:"kg",precoUnit:1800},{id:"di7",nome:"Farinha rosca",qtd:0.3,unidade:"kg",precoUnit:500},{id:"di8",nome:"Óleo",qtd:0.5,unidade:"L",precoUnit:700}], producoes:[{id:"dp2",data:"2025-03-03",qtdProduzida:120,qtdVendida:100}] },
    ],
  },
  roupas: {
    produtos: [
      { id:"r1", nome:"Camiseta Básica", tamanhos:"P,M,G,GG",     cores:"Branco,Preto,Azul", pCompra:2000,  pVenda:4500,  stock:24, stockMin:5, metaVendas:30 },
      { id:"r2", nome:"Calça Jeans",     tamanhos:"36,38,40,42",   cores:"Azul,Preto",        pCompra:5000,  pVenda:12000, stock:15, stockMin:4, metaVendas:20 },
      { id:"r3", nome:"Vestido Floral",  tamanhos:"P,M,G",         cores:"Rosa,Verde",        pCompra:4200,  pVenda:9800,  stock:3,  stockMin:5, metaVendas:15 },
    ],
    vendas:[
      {id:"rv1",produto:"r1",qtd:6,preco:4500,data:"2025-03-02"},
      {id:"rv2",produto:"r2",qtd:3,preco:12000,data:"2025-03-04"},
    ],
  },
  creche: {
    criancas:[
      {id:"c1",nome:"Ana Ferreira",  idade:4,pacote:"Integral",   mensalidade:25000,responsavel:"Maria Ferreira",pago:true},
      {id:"c2",nome:"João Santos",   idade:3,pacote:"Meio Período",mensalidade:18000,responsavel:"Carlos Santos", pago:true},
      {id:"c3",nome:"Sofia Lima",    idade:5,pacote:"Inglês + ATL",mensalidade:32000,responsavel:"Paula Lima",    pago:false},
      {id:"c4",nome:"Miguel Costa",  idade:4,pacote:"Integral",   mensalidade:25000,responsavel:"Rosa Costa",    pago:true},
    ],
    pacotes:[
      {id:"cp1",nome:"Integral",      desc:"7h–17h período completo",         preco:25000},
      {id:"cp2",nome:"Meio Período",  desc:"Manhã ou tarde 4h/dia",           preco:18000},
      {id:"cp3",nome:"Inglês + ATL",  desc:"Inglês + actividades lúdicas",    preco:32000},
      {id:"cp4",nome:"Só Inglês",     desc:"2×/semana, 1h por aula",          preco:12000},
    ],
    despesas:[
      {id:"cd1",cat:"Renda",       valor:55000,data:"2025-03-01",desc:"Aluguer instalações"},
      {id:"cd2",cat:"Alimentação", valor:38000,data:"2025-03-05",desc:"Alimentos do mês"},
      {id:"cd3",cat:"Água",        valor:9000, data:"2025-03-08",desc:"Factura água"},
    ],
  },
  moto: {
    motos:[
      {id:"m1",modelo:"Honda CG 150",  matricula:"LDA-4521-AB",ano:2022,km:18400,estado:"Bom",      obs:""},
      {id:"m2",modelo:"Yamaha YBR 125",matricula:"LDA-7832-CD",ano:2021,km:32100,estado:"Regular",  obs:"Revisão necessária"},
    ],
    viagens:[
      {id:"v1",motoId:"m1",data:"2025-03-08",hora:"08:30",origem:"Rangel",   destino:"Maianga",    valor:800, pagamento:"Numerário"},
      {id:"v2",motoId:"m1",data:"2025-03-08",hora:"10:15",origem:"Maculusso",destino:"Talatona",   valor:2500,pagamento:"Transferência"},
      {id:"v3",motoId:"m2",data:"2025-03-07",hora:"14:00",origem:"Cazenga",  destino:"Viana",      valor:1800,pagamento:"Numerário"},
    ],
    alugueres:[
      {id:"a1",motoId:"m1",cliente:"António Lopes",contacto:"923 456 789",inicio:"2025-03-01",fim:"2025-03-03",valorDia:3500,estadoAntes:"Bom",estadoDepois:"Bom",pago:true},
    ],
    custos:[
      {id:"k1",motoId:"m1",cat:"Combustível",valor:5600,data:"2025-03-01",desc:"Abastecimento"},
      {id:"k2",motoId:"m1",cat:"Manutenção", valor:8500,data:"2025-03-05",desc:"Troca de óleo"},
    ],
  },
  caixa:{
    saldo:584000,
    movimentos:[
      {id:"cx1",tipo:"E",negocio:"Gelados",         valor:68400, data:"2025-03-01",desc:"Vendas do dia"},
      {id:"cx2",tipo:"S",negocio:"Geral",            valor:18000, data:"2025-03-02",desc:"Ingredientes"},
      {id:"cx3",tipo:"E",negocio:"Creche AngoKids",  valor:118000,data:"2025-03-03",desc:"Mensalidades Março"},
      {id:"cx4",tipo:"E",negocio:"Roupas",           valor:52400, data:"2025-03-04",desc:"Vendas semana"},
      {id:"cx5",tipo:"S",negocio:"Creche AngoKids",  valor:55000, data:"2025-03-05",desc:"Renda"},
      {id:"cx6",tipo:"E",negocio:"Serv. Motorizada", valor:42800, data:"2025-03-07",desc:"Corridas + Alugueres"},
    ],
    poupanca:280000, metaPoupanca:600000,
  },
  impostos:[
    {id:"i1",tipo:"IVA",desc:"IVA 14% — Março 2025",  valor:78400,venc:"2025-03-25",pago:false},
    {id:"i2",tipo:"IRT",desc:"IRT — Março 2025",       valor:42000,venc:"2025-03-25",pago:false},
    {id:"i3",tipo:"II", desc:"Imposto Industrial — Fev",valor:65000,venc:"2025-02-25",pago:true},
  ],
};

const MONTHLY=[
  {m:"Out",r:450000,d:280000},{m:"Nov",r:520000,d:310000},{m:"Dez",r:680000,d:378000},
  {m:"Jan",r:490000,d:298000},{m:"Fev",r:572000,d:318000},{m:"Mar",r:641000,d:352000},
];

/* ════════════════════════════════════════════════════
   ÍCONES
════════════════════════════════════════════════════ */
function Icon({n,s=16,c}){
  const P={
    dash:"M4 5a1 1 0 0 1 1-1h4v6H4V5zm6-1h4a1 1 0 0 1 1 1v4h-5V4zM4 11h5v6H5a1 1 0 0 1-1-1v-5zm6 0h5v5a1 1 0 0 1-1 1h-4v-6z",
    ice:"M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zm0 3c.8 0 1.5.3 2 .8L12 8 10 5.8c.5-.5 1.2-.8 2-.8zM7 9.5L9.5 12H7l1-2.5zM7 14h4l-2 4-2-4zm5 4l-2-4h4l-2 4zm3-4h-4l2.5-2.5L15 14z",
    cake:"M8 1a1 1 0 0 1 1 1v2a1 1 0 0 1-2 0V2a1 1 0 0 1 1-1zm4 0a1 1 0 0 1 1 1v2a1 1 0 0 1-2 0V2a1 1 0 0 1 1-1zm4 0a1 1 0 0 1 1 1v2a1 1 0 0 1-2 0V2a1 1 0 0 1 1-1zM3 7h18v3c0 1.1-.9 2-2 2H5a2 2 0 0 1-2-2V7zm0 7h18v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5z",
    shirt:"M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.57a1 1 0 0 0 .99.84H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.57a2 2 0 0 0-1.34-2.23z",
    baby:"M12 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm-1 8a4 4 0 0 0-4 4v6h2v-3h6v3h2v-6a4 4 0 0 0-4-4h-2z",
    moto:"M5 4h4l2 3H5V4zM3 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm18 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-9-5h4l2 3h-4L12 4zm1 3l3 2h-6l3-2z",
    wallet:"M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2zm-16 2h16v2H4V9zm0 10v-6h16v6H4zm13-3a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
    tax:"M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm4 18H6V4h7v5h5v11zM9 13h2v2H9zm4 0h2v2h-2zm-4 4h2v2H9zm4 0h2v2h-2z",
    report:"M9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4zm2 2H5V5h14v14zM5 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H5z",
    users:"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm7 0a4 4 0 0 1 0 8M23 21v-2a4 4 0 0 0-3-3.87",
    user:"M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
    biz:"M2 7l10-5 10 5v2H2V7zm2 4h16v10H4V11zm4 2v6h8v-6H8z",
    salary:"M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zm1 14.93V18h-2v-1.07A4 4 0 0 1 8 13h2a2 2 0 0 0 2 2 2 2 0 0 0 2-2c0-1.1-.9-2-2-2a4 4 0 0 1-4-4 4 4 0 0 1 3-3.87V6h2v1.07A4 4 0 0 1 16 11h-2a2 2 0 0 0-2-2 2 2 0 0 0-2 2c0 1.1.9 2 2 2a4 4 0 0 1 4 4 4 4 0 0 1-3 2.93z",
    fiscal:"M9 14l2 2 4-4M3 6h18v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6zm3-4h12v4H6V2z",
    plus:"M12 5v14M5 12h14",
    trash:"M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6",
    check:"M20 6L9 17l-5-5",
    save:"M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM17 21v-8H7v8M7 3v5h8",
    edit:"M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z",
    trend:"M23 6l-9.5 9.5-5-5L1 18M17 6h6v6",
    pig:"M19 10c.34-1 .5-2.03.5-3a8.5 8.5 0 0 0-17 0c0 .97.16 2 .5 3H2v4h1l1 6h16l1-6h1v-4h-3zm-8-5a1 1 0 1 1 0 2 1 1 0 0 1 0-2z",
    lock:"M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2zM7 11V7a5 5 0 0 1 10 0v4",
    logout:"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
    bell:"M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0",
    calendar:"M3 4h18v18H3V4zm5-2v2m8-2v2M3 10h18",
    download:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3",
    key:"M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4",
    map:"M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4zm7-4v16m8-12v16",
    wrench:"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z",
  };
  return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c||"currentColor"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={P[n]||P.dash}/></svg>;
}

/* ════════════════════════════════════════════════════
   COMPONENTES BASE
════════════════════════════════════════════════════ */
function KPI({title,value,icon,color,sub,change,fn}){
  const C={gold:["rgba(196,140,10,.1)","#c48c0a"],green:["rgba(34,197,94,.1)","#22c55e"],red:["rgba(244,63,94,.1)","#f43f5e"],blue:["rgba(14,165,233,.1)","#0ea5e9"],purple:["rgba(139,92,246,.1)","#8b5cf6"],orange:["rgba(249,115,22,.1)","#f97316"]};
  const [bg,ic]=C[color]||C.gold;
  const fmt=fn||fmtKz;
  return(
    <div className="card fade" style={{display:"flex",flexDirection:"column",gap:10}}>
      <div className="flex between">
        <div>
          <div className="lbl" style={{marginBottom:6}}>{title}</div>
          <div className="sora" style={{fontSize:21,fontWeight:800,color:"#f1f5f9"}}>{value===null||value===undefined?"—":(typeof value==="number"?fmt(value):value)}</div>
          {sub&&<div className="small muted" style={{marginTop:3}}>{sub}</div>}
        </div>
        <div style={{background:bg,borderRadius:10,padding:10,height:"fit-content"}}><Icon n={icon} s={20} c={ic}/></div>
      </div>
      {change!==undefined&&<span style={{color:change>=0?"#22c55e":"#f43f5e",fontSize:12,fontWeight:700}}>{change>=0?"↑":"↓"}{Math.abs(change)}% vs mês anterior</span>}
    </div>
  );
}

function Modal({title,onClose,children,lg,xl}){
  return(
    <div className="overlay" onClick={onClose}>
      <div className={`modal fade ${xl?"modal-xl":lg?"modal-lg":""}`} onClick={e=>e.stopPropagation()}>
        <div className="flex between mb16">
          <h3 className="sora" style={{color:"#f1f5f9",fontSize:16}}>{title}</h3>
          <button className="btn btn-outline btn-sm" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function FR({label,children}){
  return <div style={{marginBottom:13}}><label className="lbl">{label}</label>{children}</div>;
}

function PermDenied(){
  return(
    <div className="perm-denied">
      <Icon n="lock" s={40} c="#1e3250"/>
      <h3 className="sora mt16" style={{color:"#1e3250",fontSize:18}}>Acesso Restrito</h3>
      <p className="small muted mt8">Esta secção requer perfil de Administrador.</p>
    </div>
  );
}

/* ════════════════════════════════════════════════════
   EDITOR DE INGREDIENTES
════════════════════════════════════════════════════ */
function IngrEditor({ingredientes,onChange}){
  const custo=useMemo(()=>ingredientes.reduce((s,i)=>s+(i.qtd*i.precoUnit),0),[ingredientes]);
  const upd=(id,f,v)=>onChange(ingredientes.map(i=>i.id===id?{...i,[f]:f==="nome"||f==="unidade"?v:parseFloat(v)||0}:i));
  return(
    <div>
      <div className="flex between mb8">
        <span className="lbl" style={{marginBottom:0}}>Ingredientes / Componentes de Custo</span>
        <button className="btn btn-blue btn-xs" onClick={()=>onChange([...ingredientes,{id:nid(),nome:"",qtd:0,unidade:"un",precoUnit:0}])}><Icon n="plus" s={11}/>Adicionar</button>
      </div>
      <div style={{background:"#060d18",border:"1px solid #0c1c30",borderRadius:10,padding:"8px 12px",marginBottom:10}}>
        <div style={{display:"grid",gridTemplateColumns:"1fr 68px 68px 88px 32px",gap:6,padding:"4px 0 8px"}}>
          {["Nome","Qtd","Unid.","Preço/Un",""].map((h,i)=><span key={i} className="xsmall muted">{h}</span>)}
        </div>
        {ingredientes.length===0&&<p className="small muted" style={{textAlign:"center",padding:"8px 0"}}>Sem ingredientes. Clique em Adicionar.</p>}
        {ingredientes.map(i=>(
          <div key={i.id} className="ingr-row">
            <input className="inp inp-sm" value={i.nome} onChange={e=>upd(i.id,"nome",e.target.value)} placeholder="Nome"/>
            <input className="inp inp-sm" type="number" value={i.qtd} onChange={e=>upd(i.id,"qtd",e.target.value)} step="0.01"/>
            <input className="inp inp-sm" value={i.unidade} onChange={e=>upd(i.id,"unidade",e.target.value)} placeholder="kg"/>
            <input className="inp inp-sm" type="number" value={i.precoUnit} onChange={e=>upd(i.id,"precoUnit",e.target.value)}/>
            <button className="btn-del" style={{padding:"4px 6px"}} onClick={()=>onChange(ingredientes.filter(x=>x.id!==i.id))}><Icon n="trash" s={11}/></button>
          </div>
        ))}
      </div>
      {ingredientes.some(i=>i.nome)&&(
        <div className="cost-box">
          <div className="xsmall muted mb4">Custo Total de Produção (calculado automaticamente)</div>
          <div className="sora" style={{fontSize:22,fontWeight:800,color:"#c48c0a"}}>{fmtKz(custo)}</div>
          <div style={{marginTop:8,display:"flex",gap:8,justifyContent:"center",flexWrap:"wrap"}}>
            {ingredientes.filter(i=>i.nome).map(i=><span key={i.id} className="tag tag-au" style={{fontSize:10}}>{i.nome}: {fmtKz(i.qtd*i.precoUnit)}</span>)}
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════
   LOGIN
════════════════════════════════════════════════════ */
function Login({utilizadores,onLogin}){
  const [form,setForm]=useState({email:"",pass:""});
  const [err,setErr]=useState("");
  const handle=()=>{
    const u=utilizadores.find(u=>u.email===form.email&&u.password===form.pass&&u.activo);
    if(u) onLogin(u);
    else setErr("Credenciais inválidas ou utilizador inactivo.");
  };
  return(
    <div className="login-bg">
      <div className="login-card fade">
        <div className="flex col gap8 mb20" style={{alignItems:"center",textAlign:"center"}}>
          <div className="logo-ring">AB</div>
          <h1 className="sora" style={{color:"#f1f5f9",fontSize:22,marginTop:8}}>AngoBusiness</h1>
          <p className="small muted">Sistema de Gestão Empresarial — v3.0</p>
        </div>
        <FR label="Email"><input className="inp" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="email@angobusiness.ao" onKeyDown={e=>e.key==="Enter"&&handle()}/></FR>
        <FR label="Password"><input className="inp" type="password" value={form.pass} onChange={e=>setForm({...form,pass:e.target.value})} placeholder="••••••••" onKeyDown={e=>e.key==="Enter"&&handle()}/></FR>
        {err&&<div className="alert alert-r mb12" style={{fontSize:12}}>{err}</div>}
        <button className="btn btn-gold" style={{width:"100%",justifyContent:"center"}} onClick={handle}>Entrar no Sistema</button>
        <div className="mt16" style={{borderTop:"1px solid #0e2035",paddingTop:14}}>
          <p className="xsmall muted mb8">Contas de demonstração:</p>
          <div className="flex gap8 wrap">
            <span className="tag tag-admin">admin@angobusiness.ao / admin123</span>
            <span className="tag tag-gestor">gestor@angobusiness.ao / gestor123</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════
   SIDEBAR
════════════════════════════════════════════════════ */
function Sidebar({page,setPage,user,onLogout}){
  const isAdmin=user?.perfil==="admin";
  const NAV=[
    {id:"dashboard",label:"Dashboard",icon:"dash"},
    {sep:"Negócios"},
    {id:"gelados",   label:"Gelado Gourmet",   icon:"ice"},
    {id:"doces",     label:"Doces e Salgados", icon:"cake"},
    {id:"roupas",    label:"Venda de Roupas",  icon:"shirt"},
    {id:"creche",    label:"Creche AngoKids",  icon:"baby"},
    {id:"moto",      label:"Serv. Motorizada", icon:"moto"},
    {sep:"Financeiro"},
    {id:"caixa",     label:"Caixa",        icon:"wallet"},
    {id:"impostos",  label:"Impostos",     icon:"tax"},
    {id:"relatorios",label:"Relatórios",   icon:"report"},
    {sep:"Administração",adminOnly:true},
    {id:"utilizadores",  label:"Utilizadores",    icon:"users",   adminOnly:true},
    {id:"negocios-gestao",label:"Gest. Negócios",  icon:"biz",     adminOnly:true},
    {id:"funcionarios",  label:"Funcionários RH",  icon:"salary",  adminOnly:true},
    {id:"config-fiscal", label:"Config. Fiscal",   icon:"fiscal",  adminOnly:true},
  ];
  return(
    <div className="sidebar">
      <div style={{padding:"18px 16px 12px",borderBottom:"1px solid #0e2035"}}>
        <div className="flex gap8">
          <div className="logo-ring" style={{width:36,height:36,borderRadius:9,fontSize:13}}>AB</div>
          <div><div className="sora" style={{fontWeight:700,fontSize:13,color:"#f1f5f9"}}>AngoBusiness</div><div style={{fontSize:10,color:"#475569"}}>Gestão Empresarial</div></div>
        </div>
      </div>
      <div style={{flex:1,paddingBottom:12}}>
        {NAV.map((n,i)=>{
          if(n.sep){
            if(n.adminOnly&&!isAdmin) return null;
            return <div key={i} className="nav-sep">{n.sep}</div>;
          }
          if(n.adminOnly&&!isAdmin) return null;
          return(
            <div key={n.id} className={`nav-it${page===n.id?" on":""}`} onClick={()=>setPage(n.id)}>
              <Icon n={n.icon} s={14}/><span>{n.label}</span>
            </div>
          );
        })}
      </div>
      <div style={{padding:"10px 8px",borderTop:"1px solid #0e2035"}}>
        <div className="nav-it" style={{cursor:"default"}}>
          <Icon n="user" s={14}/>
          <div style={{flex:1}}>
            <div style={{fontSize:12,fontWeight:700,color:"#94a3b8"}}>{user?.nome?.split(" ")[0]}</div>
            <span className={`tag ${user?.perfil==="admin"?"tag-admin":"tag-gestor"}`} style={{fontSize:10,marginTop:2}}>{user?.perfil}</span>
          </div>
        </div>
        <div className="nav-it" onClick={onLogout}><Icon n="logout" s={14}/><span>Sair</span></div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════
   DASHBOARD
════════════════════════════════════════════════════ */
function Dashboard({data}){
  const gR=data.gelados.sabores.flatMap(s=>s.producoes).reduce((a,p)=>{const s=data.gelados.sabores.find(s=>s.producoes.includes(p));return a+p.qtdVendida*(s?.preco||0);},0);
  const gC=data.gelados.sabores.flatMap(s=>s.producoes).reduce((a,p)=>{const s=data.gelados.sabores.find(s=>s.producoes.includes(p));return a+p.qtdVendida*calcCusto(s?.ingredientes||[]);},0);
  const dR=data.doces.receitas.flatMap(r=>r.producoes).reduce((a,p)=>{const r=data.doces.receitas.find(r=>r.producoes.includes(p));return a+p.qtdVendida*(r?.preco||0);},0);
  const dC=data.doces.receitas.flatMap(r=>r.producoes).reduce((a,p)=>{const r=data.doces.receitas.find(r=>r.producoes.includes(p));return a+(r?(calcCusto(r.ingredientes)/r.rendimento)*p.qtdVendida:0);},0);
  const rR=data.roupas.vendas.reduce((a,v)=>a+v.qtd*v.preco,0);
  const cR=data.creche.criancas.filter(c=>c.pago).reduce((a,c)=>a+c.mensalidade,0);
  const cC=data.creche.despesas.reduce((a,d)=>a+d.valor,0);
  const mR=data.moto.viagens.reduce((a,v)=>a+v.valor,0);
  const mC=data.moto.custos.reduce((a,k)=>a+k.valor,0);
  const totalSalarios=data.pagamentos.filter(p=>p.mes===3&&p.ano===2025).reduce((a,p)=>a+p.salarioLiquido,0);
  const biz=[
    {name:"Gelados",  r:gR, c:gC,       l:gR-gC,      cor:"#f59e0b"},
    {name:"Doces",    r:dR, c:dC,       l:dR-dC,      cor:"#ec4899"},
    {name:"Roupas",   r:rR, c:0,        l:rR,         cor:"#0ea5e9"},
    {name:"Creche",   r:cR, c:cC+totalSalarios, l:cR-cC-totalSalarios, cor:"#22c55e"},
    {name:"Motoriz.", r:mR, c:mC,       l:mR-mC,      cor:"#f97316"},
  ];
  const totalR=biz.reduce((a,b)=>a+b.r,0);
  const totalC=biz.reduce((a,b)=>a+b.c,0);
  const totalL=biz.reduce((a,b)=>a+b.l,0);
  const pendImp=data.impostos.filter(i=>!i.pago);
  const negActivos=data.negocios.filter(n=>n.activo).length;
  const funcActivos=data.funcionarios.filter(f=>f.estado==="Activo").length;
  const salPend=data.pagamentos.filter(p=>!p.pago).length;
  return(
    <div className="fade">
      <div className="flex between mb20">
        <div><h2 className="sora" style={{fontSize:20,color:"#f1f5f9"}}>Dashboard Geral</h2><p className="small muted">Visão consolidada — {negActivos} negócios activos · Março 2025</p></div>
        <div className="flex gap8">
          {pendImp.length>0&&<span className="tag tag-r"><Icon n="bell" s={12}/> {pendImp.length} impostos pendentes</span>}
          {salPend>0&&<span className="tag tag-au"><Icon n="salary" s={12}/> {salPend} salários por pagar</span>}
        </div>
      </div>
      <div className="g4 mb20">
        <KPI title="Receitas Totais"  value={totalR} icon="trend"  color="gold"   change={12}/>
        <KPI title="Custos Totais"    value={totalC} icon="wallet" color="blue"/>
        <KPI title="Lucro Líquido"    value={totalL} icon="pig"    color="green"  change={18}/>
        <KPI title="Total Salários"   value={totalSalarios} icon="salary" color="purple" sub={`${data.funcionarios.length} funcionários`}/>
      </div>
      {pendImp.map(i=><div key={i.id} className="alert alert-au mb8"><Icon n="bell" s={14}/>⚠️ {i.desc} — Vence: <strong>{i.venc}</strong> — <strong>{fmtKz(i.valor)}</strong></div>)}
      <div className="g2 mb20" style={{marginTop:12}}>
        <div className="card">
          <h4 className="sora mb12" style={{fontSize:13,color:"#94a3b8"}}>Evolução Mensal</h4>
          <ResponsiveContainer width="100%" height={190}>
            <AreaChart data={MONTHLY}>
              <defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#c48c0a" stopOpacity={.3}/><stop offset="95%" stopColor="#c48c0a" stopOpacity={0}/></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#0e2035"/>
              <XAxis dataKey="m" stroke="#1e3250" tick={{fill:"#475569",fontSize:11}}/>
              <YAxis stroke="#1e3250" tick={{fill:"#475569",fontSize:10}} tickFormatter={v=>`${(v/1000).toFixed(0)}K`}/>
              <Tooltip contentStyle={CT.style} formatter={v=>fmtKz(v)}/>
              <Area type="monotone" dataKey="r" stroke="#c48c0a" fill="url(#gr)" name="Receitas"/>
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h4 className="sora mb12" style={{fontSize:13,color:"#94a3b8"}}>Lucro por Negócio</h4>
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={biz}>
              <CartesianGrid strokeDasharray="3 3" stroke="#0e2035"/>
              <XAxis dataKey="name" stroke="#1e3250" tick={{fill:"#475569",fontSize:10}}/>
              <YAxis stroke="#1e3250" tick={{fill:"#475569",fontSize:9}} tickFormatter={v=>`${(v/1000).toFixed(0)}K`}/>
              <Tooltip contentStyle={CT.style} formatter={v=>fmtKz(v)}/>
              <Bar dataKey="r" name="Receita" fill="#c48c0a" radius={[3,3,0,0]}/>
              <Bar dataKey="l" name="Lucro"   fill="#22c55e" radius={[3,3,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:12}}>
        {biz.map(b=>(
          <div key={b.name} className="card">
            <div className="flex between mb8"><span className="sora" style={{fontWeight:700,fontSize:12,color:"#f1f5f9"}}>{b.name}</span><span className="tag" style={{background:b.cor+"18",color:b.cor,border:`1px solid ${b.cor}35`,fontSize:10}}>Activo</span></div>
            <div style={{fontSize:17,fontWeight:800,color:b.cor,fontFamily:"Sora"}}>{fmtKz(b.l)}</div>
            <div className="small muted mb8">Lucro est.</div>
            <div className="progress"><div className="progress-fill" style={{width:b.r>0?`${Math.min(100,(b.l/b.r*100))}%`:"0%",background:b.cor}}/></div>
            <div className="flex between mt6"><span className="xsmall muted">{b.r>0?((b.l/b.r)*100).toFixed(0):0}% margem</span></div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════
   GESTÃO DE UTILIZADORES (Admin only)
════════════════════════════════════════════════════ */
function Utilizadores({data,setData}){
  const {user}=useAuth();
  if(user?.perfil!=="admin") return <PermDenied/>;
  const [modal,setModal]=useState(null);
  const [form,setForm]=useState({nome:"",email:"",password:"",perfil:"gestor",activo:true});
  const [edit,setEdit]=useState(null);

  const openNew=()=>{setForm({nome:"",email:"",password:"",perfil:"gestor",activo:true});setEdit(null);setModal("form");};
  const openEdit=u=>{setForm({...u});setEdit(u.id);setModal("form");};
  const save=()=>{
    if(!form.nome||!form.email) return;
    setData(d=>{
      const exists=d.utilizadores.find(u=>u.id===edit);
      return{...d,utilizadores:exists?d.utilizadores.map(u=>u.id===edit?{...u,...form}:u):[...d.utilizadores,{...form,id:nid(),criado:today()}]};
    });
    setModal(null);
  };
  const toggle=id=>setData(d=>({...d,utilizadores:d.utilizadores.map(u=>u.id===id?{...u,activo:!u.activo}:u)}));

  return(
    <div className="fade">
      <div className="flex between mb20">
        <div><h2 className="sora" style={{fontSize:20,color:"#f1f5f9"}}>👥 Gestão de Utilizadores</h2><p className="small muted">Criar, editar e controlar acessos por perfil</p></div>
        <button className="btn btn-gold btn-sm" onClick={openNew}><Icon n="plus" s={13}/>Novo Utilizador</button>
      </div>
      <div className="g3 mb20">
        <KPI title="Total Utilizadores" value={data.utilizadores.length}          icon="users" color="blue"   fn={v=>`${v} contas`} sub={`${data.utilizadores.filter(u=>u.activo).length} activos`}/>
        <KPI title="Administradores"    value={data.utilizadores.filter(u=>u.perfil==="admin").length}  icon="key"   color="gold"   fn={v=>`${v} admins`}/>
        <KPI title="Gestores"           value={data.utilizadores.filter(u=>u.perfil==="gestor").length} icon="user"  color="purple" fn={v=>`${v} gestores`}/>
      </div>

      {/* Painel de Permissões */}
      <div className="card mb20">
        <h4 className="sora mb16" style={{fontSize:14,color:"#94a3b8"}}>📋 Mapa de Permissões por Perfil</h4>
        <div className="g2">
          {[
            {perfil:"Administrador",color:"tag-admin",perms:[
              {a:"✅ Criar/editar utilizadores"},
              {a:"✅ Gerir todos os negócios"},
              {a:"✅ Criar novos negócios"},
              {a:"✅ Configurar impostos e IRT"},
              {a:"✅ Aceder a todas as configurações"},
              {a:"✅ Relatórios completos"},
              {a:"✅ Gestão de funcionários e salários"},
            ]},
            {perfil:"Gestor",color:"tag-gestor",perms:[
              {a:"✅ Registar vendas"},
              {a:"✅ Registar despesas"},
              {a:"✅ Actualizar produtos"},
              {a:"✅ Registar operações diárias"},
              {a:"❌ Criar utilizadores"},
              {a:"❌ Alterar configurações fiscais"},
              {a:"❌ Parâmetros críticos do sistema"},
            ]},
          ].map(p=>(
            <div key={p.perfil} className="card-inner">
              <span className={`tag ${p.color} mb12`} style={{fontSize:13,padding:"4px 12px"}}>{p.perfil}</span>
              <div style={{marginTop:10}}>
                {p.perms.map((x,i)=><div key={i} style={{padding:"5px 0",borderBottom:"1px solid #0c1c30",fontSize:13,color:"#94a3b8"}}>{x.a}</div>)}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <table className="tbl">
          <thead><tr><th>Nome</th><th>Email</th><th>Perfil</th><th>Estado</th><th>Criado em</th><th></th></tr></thead>
          <tbody>{data.utilizadores.map(u=>(
            <tr key={u.id}>
              <td style={{color:"#f1f5f9",fontWeight:700}}>{u.nome}</td>
              <td>{u.email}</td>
              <td><span className={`tag ${u.perfil==="admin"?"tag-admin":"tag-gestor"}`}>{u.perfil}</span></td>
              <td><span className={`tag ${u.activo?"tag-g":"tag-r"}`}>{u.activo?"Activo":"Inactivo"}</span></td>
              <td>{u.criado}</td>
              <td>
                <div className="flex gap6">
                  <button className="btn-edit" onClick={()=>openEdit(u)}><Icon n="edit" s={11}/>Editar</button>
                  {u.id!==user.id&&<button className={u.activo?"btn-del":"btn-pay"} onClick={()=>toggle(u.id)}>{u.activo?"Desactivar":"Activar"}</button>}
                </div>
              </td>
            </tr>
          ))}</tbody>
        </table>
      </div>

      {modal==="form"&&(
        <Modal title={edit?"Editar Utilizador":"Novo Utilizador"} onClose={()=>setModal(null)}>
          <FR label="Nome Completo"><input className="inp" value={form.nome} onChange={e=>setForm({...form,nome:e.target.value})} placeholder="Nome completo"/></FR>
          <FR label="Email"><input className="inp" type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="email@angobusiness.ao"/></FR>
          <FR label="Password"><input className="inp" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder={edit?"Deixar vazio para não alterar":"Definir password"}/></FR>
          <FR label="Perfil">
            <select className="inp" value={form.perfil} onChange={e=>setForm({...form,perfil:e.target.value})}>
              <option value="admin">Administrador</option>
              <option value="gestor">Gestor</option>
            </select>
          </FR>
          <div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}>
            <button className="btn btn-outline" onClick={()=>setModal(null)}>Cancelar</button>
            <button className="btn btn-gold" onClick={save}><Icon n="save" s={13}/>Guardar</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════
   GESTÃO DE NEGÓCIOS (Admin only)
════════════════════════════════════════════════════ */
function GestaoNegocios({data,setData}){
  const {user}=useAuth();
  if(user?.perfil!=="admin") return <PermDenied/>;
  const [modal,setModal]=useState(null);
  const [form,setForm]=useState({nome:"",tipo:"alimentacao",desc:"",inicio:today(),responsavel:"",activo:true});
  const [edit,setEdit]=useState(null);

  const TIPOS=["alimentacao","vestuario","educacao","transporte","servicos","comercio","tecnologia","saude","outro"];

  const openNew=()=>{setForm({nome:"",tipo:"alimentacao",desc:"",inicio:today(),responsavel:"",activo:true});setEdit(null);setModal("form");};
  const openEdit=n=>{setForm({...n});setEdit(n.id);setModal("form");};
  const save=()=>{
    if(!form.nome) return;
    setData(d=>{
      const exists=d.negocios.find(n=>n.id===edit);
      return{...d,negocios:exists?d.negocios.map(n=>n.id===edit?{...n,...form}:n):[...d.negocios,{...form,id:nid()}]};
    });
    setModal(null);
  };
  const toggle=id=>setData(d=>({...d,negocios:d.negocios.map(n=>n.id===id?{...n,activo:!n.activo}:n)}));

  const TIPO_ICON={"alimentacao":"cake","vestuario":"shirt","educacao":"baby","transporte":"moto","servicos":"wrench","comercio":"wallet","tecnologia":"fiscal","saude":"user","outro":"biz"};

  return(
    <div className="fade">
      <div className="flex between mb20">
        <div><h2 className="sora" style={{fontSize:20,color:"#f1f5f9"}}>🏢 Gestão de Negócios</h2><p className="small muted">Criar, editar e gerir todos os negócios do sistema</p></div>
        <button className="btn btn-gold btn-sm" onClick={openNew}><Icon n="plus" s={13}/>Novo Negócio</button>
      </div>
      <div className="g3 mb20">
        <KPI title="Total Negócios"  value={data.negocios.length}                  icon="biz"   color="gold"   fn={v=>`${v} registados`}/>
        <KPI title="Activos"         value={data.negocios.filter(n=>n.activo).length} icon="check" color="green"  fn={v=>`${v} activos`}/>
        <KPI title="Inactivos"       value={data.negocios.filter(n=>!n.activo).length}icon="lock"  color="red"    fn={v=>`${v} inactivos`}/>
      </div>

      <div style={{display:"flex",flexDirection:"column",gap:12}}>
        {data.negocios.map((n,i)=>(
          <div key={n.id} className="card" style={{opacity:n.activo?1:.5}}>
            <div className="flex between">
              <div className="flex gap12">
                <div style={{background:COLORS[i%COLORS.length]+"20",borderRadius:10,padding:10,border:`1px solid ${COLORS[i%COLORS.length]}35`}}>
                  <Icon n={TIPO_ICON[n.tipo]||"biz"} s={20} c={COLORS[i%COLORS.length]}/>
                </div>
                <div>
                  <div className="sora" style={{fontWeight:800,fontSize:16,color:"#f1f5f9"}}>{n.nome}</div>
                  <div className="flex gap8 mt4">
                    <span className="tag tag-b">{n.tipo}</span>
                    <span className={`tag ${n.activo?"tag-g":"tag-r"}`}>{n.activo?"Activo":"Inactivo"}</span>
                    <span className="small muted">Desde {n.inicio}</span>
                    {n.responsavel&&<span className="small muted">· Resp.: {n.responsavel}</span>}
                  </div>
                  {n.desc&&<p className="small muted mt4">{n.desc}</p>}
                </div>
              </div>
              <div className="flex gap6">
                <button className="btn-edit" onClick={()=>openEdit(n)}><Icon n="edit" s={11}/>Editar</button>
                <button className={n.activo?"btn-del":"btn-pay"} onClick={()=>toggle(n.id)}>{n.activo?"Desactivar":"Activar"}</button>
              </div>
            </div>
            <div className="alert alert-b mt12" style={{fontSize:11,padding:"6px 12px"}}>
              <Icon n="check" s={12}/>Integrado com: Caixa · Despesas · Relatórios · Dashboard
            </div>
          </div>
        ))}
      </div>

      {modal==="form"&&(
        <Modal title={edit?"Editar Negócio":"Novo Negócio"} onClose={()=>setModal(null)}>
          <FR label="Nome do Negócio"><input className="inp" value={form.nome} onChange={e=>setForm({...form,nome:e.target.value})} placeholder="Ex: Lavandaria Express"/></FR>
          <div className="g2">
            <FR label="Tipo de Actividade">
              <select className="inp" value={form.tipo} onChange={e=>setForm({...form,tipo:e.target.value})}>
                {TIPOS.map(t=><option key={t} value={t}>{t}</option>)}
              </select>
            </FR>
            <FR label="Data de Início"><input className="inp" type="date" value={form.inicio} onChange={e=>setForm({...form,inicio:e.target.value})}/></FR>
          </div>
          <FR label="Descrição"><input className="inp" value={form.desc} onChange={e=>setForm({...form,desc:e.target.value})} placeholder="Breve descrição do negócio"/></FR>
          <FR label="Responsável"><input className="inp" value={form.responsavel} onChange={e=>setForm({...form,responsavel:e.target.value})} placeholder="Nome do responsável"/></FR>
          <div className="alert alert-g mt8" style={{fontSize:12}}><Icon n="check" s={13}/>Este negócio será automaticamente integrado com Caixa, Despesas, Relatórios e Dashboard.</div>
          <div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}>
            <button className="btn btn-outline" onClick={()=>setModal(null)}>Cancelar</button>
            <button className="btn btn-gold" onClick={save}><Icon n="save" s={13}/>Guardar</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════
   CONFIGURAÇÃO FISCAL (Admin only)
════════════════════════════════════════════════════ */
function ConfigFiscal({data,setData}){
  const {user}=useAuth();
  if(user?.perfil!=="admin") return <PermDenied/>;
  const [tab,setTab]=useState("irt");
  const [modal,setModal]=useState(null);
  const [editEsc,setEditEsc]=useState(null);

  const openEdit=e=>{setEditEsc({...e});setModal("esc");};
  const openNew=()=>{setEditEsc({id:nid(),min:0,max:0,taxa:0,deducao:0,ano:2025});setModal("esc");};
  const saveEsc=()=>{
    if(!editEsc) return;
    setData(d=>{
      const exists=d.irtTabela.find(e=>e.id===editEsc.id);
      return{...d,irtTabela:exists?d.irtTabela.map(e=>e.id===editEsc.id?editEsc:e):[...d.irtTabela,editEsc]};
    });
    setModal(null);
  };
  const delEsc=id=>setData(d=>({...d,irtTabela:d.irtTabela.filter(e=>e.id!==id)}));

  const exSalario=150000;
  const irtEx=calcIRT(exSalario,data.irtTabela);

  return(
    <div className="fade">
      <div className="flex between mb20">
        <div><h2 className="sora" style={{fontSize:20,color:"#f1f5f9"}}>⚙️ Configuração Fiscal</h2><p className="small muted">Tabela IRT e parâmetros fiscais — Legislação Angolana</p></div>
        <span className="tag tag-admin"><Icon n="lock" s={12}/>Apenas Administrador</span>
      </div>

      <div className="tab-wrap">
        {["irt","simulador","info"].map(t=><button key={t} className={`tab${tab===t?" on":""}`} onClick={()=>setTab(t)}>{t==="irt"?"Tabela IRT":t==="simulador"?"Simulador IRT":"Info Fiscal"}</button>)}
      </div>

      {tab==="irt"&&(
        <div>
          <div className="alert alert-p mb16"><Icon n="fiscal" s={14}/>A tabela IRT é usada automaticamente para calcular impostos sobre salários de todos os funcionários.</div>
          <div className="flex between mb12">
            <div>
              <div className="sora" style={{color:"#f1f5f9",fontSize:15}}>Tabela IRT {data.irtTabela[0]?.ano||2025}</div>
              <div className="small muted">Imposto sobre Rendimento do Trabalho — Angola</div>
            </div>
            <button className="btn btn-gold btn-sm" onClick={openNew}><Icon n="plus" s={13}/>Novo Escalão</button>
          </div>
          <div className="card">
            <table className="tbl">
              <thead><tr><th>Escalão Mín. (Kz)</th><th>Escalão Máx. (Kz)</th><th>Taxa (%)</th><th>Parcela Dedução (Kz)</th><th>Ano Vigência</th><th></th></tr></thead>
              <tbody>{data.irtTabela.map(e=>(
                <tr key={e.id}>
                  <td style={{color:"#f1f5f9"}}>{fmtKz(e.min)}</td>
                  <td>{e.max>=999999999?"Ilimitado":fmtKz(e.max)}</td>
                  <td><span className={`tag ${e.taxa===0?"tag-g":"tag-au"}`}>{e.taxa}%</span></td>
                  <td>{fmtKz(e.deducao)}</td>
                  <td>{e.ano}</td>
                  <td><div className="flex gap6">
                    <button className="btn-edit" onClick={()=>openEdit(e)}><Icon n="edit" s={11}/>Editar</button>
                    <button className="btn-del" onClick={()=>delEsc(e.id)}><Icon n="trash" s={11}/></button>
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}

      {tab==="simulador"&&(
        <SimuladorIRT tabela={data.irtTabela}/>
      )}

      {tab==="info"&&(
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          {[
            {tipo:"IVA",taxa:"14%",base:"Facturação",freq:"Mensal",desc:"Imposto sobre Valor Acrescentado aplicado sobre vendas e serviços. Declaração até dia 15 do mês seguinte.",cor:"#f59e0b"},
            {tipo:"IRT",taxa:"Tabela",base:"Salários",freq:"Mensal",desc:"Imposto sobre Rendimento do Trabalho retido na fonte pelo empregador. Pago até ao dia 10 do mês seguinte.",cor:"#0ea5e9"},
            {tipo:"II",taxa:"35%",base:"Lucro",freq:"Anual",desc:"Imposto Industrial calculado sobre o lucro tributável da empresa. Declaração anual.",cor:"#8b5cf6"},
            {tipo:"IPU",taxa:"0.5%",base:"Valor Imóvel",freq:"Anual",desc:"Imposto Predial Urbano aplicado sobre imóveis arrendados ou próprios usados para actividade.",cor:"#22c55e"},
          ].map(t=>(
            <div key={t.tipo} className="card" style={{borderLeft:`3px solid ${t.cor}`}}>
              <div className="flex between mb8">
                <div className="flex gap10"><span className="sora" style={{fontWeight:800,color:"#f1f5f9",fontSize:16}}>{t.tipo}</span><span className="tag tag-au">{t.taxa}</span><span className="tag tag-b">{t.freq}</span></div>
                <span className="small muted">Base: {t.base}</span>
              </div>
              <p style={{color:"#94a3b8",fontSize:13}}>{t.desc}</p>
            </div>
          ))}
        </div>
      )}

      {modal==="esc"&&editEsc&&(
        <Modal title="Editar Escalão IRT" onClose={()=>setModal(null)}>
          <div className="g2">
            <FR label="Salário Mínimo (Kz)"><input className="inp" type="number" value={editEsc.min} onChange={e=>setEditEsc({...editEsc,min:+e.target.value})}/></FR>
            <FR label="Salário Máximo (Kz)"><input className="inp" type="number" value={editEsc.max} onChange={e=>setEditEsc({...editEsc,max:+e.target.value})}/></FR>
          </div>
          <div className="g2">
            <FR label="Taxa (%)"><input className="inp" type="number" step="0.01" value={editEsc.taxa} onChange={e=>setEditEsc({...editEsc,taxa:+e.target.value})}/></FR>
            <FR label="Parcela de Dedução (Kz)"><input className="inp" type="number" value={editEsc.deducao} onChange={e=>setEditEsc({...editEsc,deducao:+e.target.value})}/></FR>
          </div>
          <FR label="Ano de Vigência"><input className="inp" type="number" value={editEsc.ano} onChange={e=>setEditEsc({...editEsc,ano:+e.target.value})}/></FR>
          {editEsc.taxa>0&&(
            <div className="alert alert-au mt8" style={{fontSize:12}}>
              Fórmula: IRT = Salário × {editEsc.taxa}% − {fmtKz(editEsc.deducao)}
            </div>
          )}
          <div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}>
            <button className="btn btn-outline" onClick={()=>setModal(null)}>Cancelar</button>
            <button className="btn btn-gold" onClick={saveEsc}><Icon n="save" s={13}/>Guardar</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function SimuladorIRT({tabela}){
  const [salario,setSalario]=useState(150000);
  const [subsidios,setSubsidios]=useState({alim:8000,transp:5000,outros:0,bonus:0});
  const bruto=salario+subsidios.alim+subsidios.transp+subsidios.outros+subsidios.bonus;
  const irt=calcIRT(bruto,tabela);
  const liquido=bruto-irt;
  const esc=tabela.find(e=>bruto>=e.min&&bruto<=e.max);
  return(
    <div>
      <div className="alert alert-b mb16"><Icon n="fiscal" s={14}/>Simule o cálculo IRT com base nos valores salariais inseridos abaixo.</div>
      <div className="g2 mb16">
        <div className="card">
          <h4 className="sora mb12" style={{fontSize:13,color:"#94a3b8"}}>Valores de Entrada</h4>
          <FR label="Salário Base (Kz)"><input className="inp" type="number" value={salario} onChange={e=>setSalario(+e.target.value)}/></FR>
          <FR label="Subsídio Alimentação"><input className="inp" type="number" value={subsidios.alim} onChange={e=>setSubsidios({...subsidios,alim:+e.target.value})}/></FR>
          <FR label="Subsídio Transporte"><input className="inp" type="number" value={subsidios.transp} onChange={e=>setSubsidios({...subsidios,transp:+e.target.value})}/></FR>
          <FR label="Outros Subsídios"><input className="inp" type="number" value={subsidios.outros} onChange={e=>setSubsidios({...subsidios,outros:+e.target.value})}/></FR>
          <FR label="Bónus / Prémio"><input className="inp" type="number" value={subsidios.bonus} onChange={e=>setSubsidios({...subsidios,bonus:+e.target.value})}/></FR>
        </div>
        <div className="card">
          <h4 className="sora mb16" style={{fontSize:13,color:"#94a3b8"}}>Resultado do Cálculo</h4>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {[
              {l:"Salário Base",       v:salario,     c:"#94a3b8"},
              {l:"Subsídio Alimentação",v:subsidios.alim,c:"#94a3b8"},
              {l:"Subsídio Transporte", v:subsidios.transp,c:"#94a3b8"},
              {l:"Outros / Bónus",     v:subsidios.outros+subsidios.bonus,c:"#94a3b8"},
            ].map(r=><div key={r.l} className="flex between" style={{padding:"6px 0",borderBottom:"1px solid #0c1c30"}}><span className="small muted">{r.l}</span><span style={{color:r.c,fontWeight:600}}>{fmtKz(r.v)}</span></div>)}
            <div className="flex between" style={{padding:"8px 0",borderBottom:"2px solid #0e2035"}}>
              <span style={{fontWeight:800,color:"#f1f5f9"}}>Salário Bruto</span>
              <span style={{fontWeight:800,color:"#c48c0a",fontFamily:"Sora",fontSize:16}}>{fmtKz(bruto)}</span>
            </div>
            {esc&&<div className="alert alert-au" style={{fontSize:12}}><Icon n="fiscal" s={12}/>Escalão: {fmtKz(esc.min)}–{esc.max>=999999999?"∞":fmtKz(esc.max)} · Taxa: {esc.taxa}%</div>}
            <div className="flex between" style={{padding:"6px 0",borderBottom:"1px solid #0c1c30"}}>
              <span className="small" style={{color:"#f43f5e"}}>(-) IRT calculado</span>
              <span style={{color:"#f43f5e",fontWeight:800}}>{fmtKz(irt)}</span>
            </div>
            <div className="salary-box mt8">
              <div className="small muted mb4">Salário Líquido a Receber</div>
              <div className="sora" style={{fontSize:28,fontWeight:800,color:"#22c55e"}}>{fmtKz(liquido)}</div>
              <div className="small muted mt4">Taxa efectiva: {bruto>0?((irt/bruto)*100).toFixed(1):0}%</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════
   FUNCIONÁRIOS RH (Admin only)
════════════════════════════════════════════════════ */
function Funcionarios({data,setData}){
  const {user}=useAuth();
  if(user?.perfil!=="admin") return <PermDenied/>;
  const [tab,setTab]=useState("lista");
  const [modal,setModal]=useState(null);
  const [editFunc,setEditFunc]=useState(null);
  const [editPag,setEditPag]=useState(null);
  const [editFer,setEditFer]=useState(null);
  const [selFunc,setSelFunc]=useState(null);

  const CARGOS=["Educadora","Auxiliar Educação","Prof. Inglês","Cozinheira","Porteiro","Administrativo","Director","Outro"];
  const CONTRATOS=["Efectivo","Part-time","Prestação de Serviços","Estágio","Temporário"];
  const ESTADOS_F=["Activo","Férias","Licença","Inactivo"];
  const MESES=["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];

  const openNewFunc=()=>{setEditFunc({id:nid(),nome:"",dataNasc:"",bi:"",telefone:"",morada:"",cargo:"Educadora",dataContrato:today(),tipoContrato:"Efectivo",estado:"Activo",salarioBase:0,subsidioAlim:0,subsidioTransp:0,outrosSubsidios:0,bonus:0});setModal("func");};
  const openEditFunc=f=>{setEditFunc({...f});setModal("func");};
  const saveFunc=()=>{
    if(!editFunc?.nome) return;
    setData(d=>{
      const ex=d.funcionarios.find(f=>f.id===editFunc.id);
      return{...d,funcionarios:ex?d.funcionarios.map(f=>f.id===editFunc.id?editFunc:f):[...d.funcionarios,editFunc]};
    });
    setModal(null);
  };

  const calcBruto=f=>f.salarioBase+f.subsidioAlim+f.subsidioTransp+f.outrosSubsidios+f.bonus;
  const gerarFolha=(mes,ano)=>{
    const novos=data.funcionarios.filter(f=>f.estado==="Activo"||f.estado==="Férias").map(f=>{
      const bruto=calcBruto(f);
      const irt=calcIRT(bruto,data.irtTabela);
      return{id:nid(),funcId:f.id,mes,ano,salarioBruto:bruto,irt,descontos:0,salarioLiquido:bruto-irt,dataPagamento:"",metodo:"Transferência",pago:false,faltas:0,adiantamentos:0,penalizacoes:0};
    });
    setData(d=>({...d,pagamentos:[...d.pagamentos,...novos]}));
  };
  const pagarSalario=(pgId,metodo)=>{
    const pg=data.pagamentos.find(p=>p.id===pgId);
    if(!pg) return;
    setData(d=>({
      ...d,
      pagamentos:d.pagamentos.map(p=>p.id===pgId?{...p,pago:true,dataPagamento:today(),metodo:metodo||p.metodo}:p),
      caixa:{...d.caixa,saldo:d.caixa.saldo-pg.salarioLiquido,movimentos:[{id:nid(),tipo:"S",negocio:"Creche AngoKids",valor:pg.salarioLiquido,data:today(),desc:`Salário ${MESES[pg.mes-1]}/${pg.ano} — ${d.funcionarios.find(f=>f.id===pg.funcId)?.nome||"Func."}`},...d.caixa.movimentos]}
    }));
  };
  const updatePag=(pgId,field,val)=>{
    setData(d=>{
      const upd=d.pagamentos.map(p=>{
        if(p.id!==pgId) return p;
        const np={...p,[field]:+val};
        const desc=np.faltas*1000+np.adiantamentos+np.penalizacoes;
        return{...np,descontos:desc,salarioLiquido:Math.max(0,np.salarioBruto-np.irt-desc)};
      });
      return{...d,pagamentos:upd};
    });
  };
  const addFerias=()=>{
    if(!editFer?.funcId||!editFer?.inicio||!editFer?.fim) return;
    const dias=Math.round((new Date(editFer.fim)-new Date(editFer.inicio))/86400000)+1;
    setData(d=>({...d,ferias:[...d.ferias,{...editFer,id:nid(),dias}]}));
    setEditFer(null);setModal(null);
  };

  const pagMes3=data.pagamentos.filter(p=>p.mes===3&&p.ano===2025);
  const totalFolha=pagMes3.reduce((a,p)=>a+p.salarioLiquido,0);
  const totalIRT=pagMes3.reduce((a,p)=>a+p.irt,0);
  const funcActivos=data.funcionarios.filter(f=>f.estado==="Activo").length;

  return(
    <div className="fade">
      <div className="flex between mb20">
        <div><h2 className="sora" style={{fontSize:20,color:"#f1f5f9"}}>👩‍💼 Recursos Humanos — Creche AngoKids</h2><p className="small muted">Funcionários, salários, IRT e relatórios salariais</p></div>
        <div className="flex gap8">
          <button className="btn btn-outline btn-sm" onClick={()=>setModal("ferias")}><Icon n="calendar" s={13}/>Marcar Férias</button>
          <button className="btn btn-blue btn-sm" onClick={()=>gerarFolha(3,2025)}><Icon n="download" s={13}/>Gerar Folha Mar/25</button>
          <button className="btn btn-gold btn-sm" onClick={openNewFunc}><Icon n="plus" s={13}/>Novo Funcionário</button>
        </div>
      </div>
      <div className="g4 mb20">
        <KPI title="Funcionários Activos" value={funcActivos}   icon="users"  color="blue"   fn={v=>`${v} pessoas`}/>
        <KPI title="Custo Total Salários" value={totalFolha}    icon="salary" color="gold"   sub="Líquido a pagar — Mar/25"/>
        <KPI title="Total IRT a Reter"    value={totalIRT}      icon="tax"    color="red"    sub="Entregar ao AGT"/>
        <KPI title="Em Férias"            value={data.funcionarios.filter(f=>f.estado==="Férias").length} icon="calendar" color="purple" fn={v=>`${v} pessoas`}/>
      </div>

      <div className="tab-wrap">
        {["lista","salarios","ferias","relatorio"].map(t=><button key={t} className={`tab${tab===t?" on":""}`} onClick={()=>setTab(t)}>{t==="lista"?"Funcionários":t==="salarios"?"Folha Salarial":t==="ferias"?"Férias":"Relatório RH"}</button>)}
      </div>

      {/* ── LISTA DE FUNCIONÁRIOS ── */}
      {tab==="lista"&&(
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          {data.funcionarios.map(f=>{
            const bruto=calcBruto(f);
            const irt=calcIRT(bruto,data.irtTabela);
            const liq=bruto-irt;
            return(
              <div key={f.id} className="card">
                <div className="flex between mb12">
                  <div className="flex gap12">
                    <div style={{width:44,height:44,borderRadius:12,background:"linear-gradient(135deg,#1e3a5f,#0e2035)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,fontWeight:800,color:"#c48c0a",fontFamily:"Sora"}}>
                      {f.nome.charAt(0)}
                    </div>
                    <div>
                      <div className="sora" style={{fontWeight:800,fontSize:15,color:"#f1f5f9"}}>{f.nome}</div>
                      <div className="flex gap8 mt4">
                        <span className="tag tag-b">{f.cargo}</span>
                        <span className="tag tag-p">{f.tipoContrato}</span>
                        <span className={`tag ${f.estado==="Activo"?"tag-g":f.estado==="Férias"?"tag-au":"tag-r"}`}>{f.estado}</span>
                      </div>
                    </div>
                  </div>
                  <button className="btn-edit" onClick={()=>openEditFunc(f)}><Icon n="edit" s={11}/>Editar</button>
                </div>
                <div className="g3" style={{gap:12}}>
                  <div className="card-inner">
                    <div className="small muted mb8" style={{fontWeight:700,textTransform:"uppercase",fontSize:9}}>Informação Pessoal</div>
                    {[{l:"BI / NIF",v:f.bi||"—"},{l:"Telefone",v:f.telefone||"—"},{l:"Morada",v:f.morada||"—"},{l:"Contrato desde",v:f.dataContrato}].map(r=>(
                      <div key={r.l} className="flex between" style={{padding:"4px 0",borderBottom:"1px solid #0c1c30"}}>
                        <span className="xsmall muted">{r.l}</span><span className="xsmall" style={{color:"#94a3b8"}}>{r.v}</span>
                      </div>
                    ))}
                  </div>
                  <div className="card-inner">
                    <div className="small muted mb8" style={{fontWeight:700,textTransform:"uppercase",fontSize:9}}>Composição Salarial</div>
                    {[
                      {l:"Salário Base",    v:fmtKz(f.salarioBase),   c:"#94a3b8"},
                      {l:"Subsd. Alimentação",v:fmtKz(f.subsidioAlim),c:"#94a3b8"},
                      {l:"Subsd. Transporte", v:fmtKz(f.subsidioTransp),c:"#94a3b8"},
                      {l:"Outros / Bónus",  v:fmtKz(f.outrosSubsidios+f.bonus),c:"#94a3b8"},
                      {l:"Salário Bruto",   v:fmtKz(bruto),           c:"#c48c0a"},
                    ].map(r=>(
                      <div key={r.l} className="flex between" style={{padding:"4px 0",borderBottom:"1px solid #0c1c30"}}>
                        <span className="xsmall muted">{r.l}</span><span className="xsmall" style={{color:r.c,fontWeight:r.c==="#c48c0a"?"700":"400"}}>{r.v}</span>
                      </div>
                    ))}
                  </div>
                  <div className="salary-box">
                    <div className="small muted mb8" style={{fontWeight:700,textTransform:"uppercase",fontSize:9}}>Cálculo IRT Automático</div>
                    <div className="flex between mb6">
                      <span className="small muted">Salário Bruto</span>
                      <span style={{color:"#c48c0a",fontWeight:700}}>{fmtKz(bruto)}</span>
                    </div>
                    <div className="flex between mb6">
                      <span className="small" style={{color:"#f43f5e"}}>(-) IRT</span>
                      <span style={{color:"#f43f5e",fontWeight:700}}>{fmtKz(irt)}</span>
                    </div>
                    <div style={{borderTop:"1px solid rgba(34,197,94,.2)",paddingTop:8}}>
                      <div className="small muted mb2">Salário Líquido</div>
                      <div className="sora" style={{fontSize:20,fontWeight:800,color:"#22c55e"}}>{fmtKz(liq)}</div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── FOLHA SALARIAL ── */}
      {tab==="salarios"&&(
        <div>
          {pagMes3.length===0&&(
            <div className="alert alert-au mb16"><Icon n="bell" s={14}/>Sem folha salarial para Março 2025. Clique em "Gerar Folha Mar/25" para criar automaticamente.</div>
          )}
          <div className="card">
            <div className="flex between mb16">
              <div>
                <h4 className="sora" style={{fontSize:14,color:"#94a3b8"}}>Folha Salarial — Março 2025</h4>
                <p className="small muted">Total a pagar: <span style={{color:"#22c55e",fontWeight:700}}>{fmtKz(totalFolha)}</span> · IRT a reter: <span style={{color:"#f43f5e",fontWeight:700}}>{fmtKz(totalIRT)}</span></p>
              </div>
            </div>
            <table className="tbl">
              <thead><tr><th>Funcionário</th><th>Bruto</th><th>Faltas (Kz)</th><th>Adiant.</th><th>IRT</th><th>Descontos</th><th>Líquido</th><th>Status</th><th></th></tr></thead>
              <tbody>{pagMes3.map(pg=>{
                const f=data.funcionarios.find(f=>f.id===pg.funcId);
                return(
                  <tr key={pg.id}>
                    <td style={{color:"#f1f5f9",fontWeight:700}}>{f?.nome||"—"}</td>
                    <td style={{color:"#c48c0a"}}>{fmtKz(pg.salarioBruto)}</td>
                    <td>
                      <input className="inp inp-sm" type="number" value={pg.faltas} onChange={e=>updatePag(pg.id,"faltas",e.target.value)} style={{width:80}} disabled={pg.pago}/>
                    </td>
                    <td>
                      <input className="inp inp-sm" type="number" value={pg.adiantamentos} onChange={e=>updatePag(pg.id,"adiantamentos",e.target.value)} style={{width:80}} disabled={pg.pago}/>
                    </td>
                    <td style={{color:"#f43f5e"}}>{fmtKz(pg.irt)}</td>
                    <td style={{color:"#f43f5e"}}>{fmtKz(pg.descontos)}</td>
                    <td style={{color:"#22c55e",fontWeight:800,fontFamily:"Sora"}}>{fmtKz(pg.salarioLiquido)}</td>
                    <td><span className={`tag ${pg.pago?"tag-g":"tag-au"}`}>{pg.pago?`Pago ${pg.dataPagamento}`:"Pendente"}</span></td>
                    <td>{!pg.pago&&<button className="btn-pay" onClick={()=>pagarSalario(pg.id)}><Icon n="check" s={11}/>Pagar</button>}</td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
          <div className="alert alert-g mt12" style={{fontSize:12}}>
            <Icon n="check" s={13}/>Os pagamentos são automaticamente registados como despesas da Creche AngoKids e lançados na caixa geral.
          </div>
        </div>
      )}

      {/* ── FÉRIAS ── */}
      {tab==="ferias"&&(
        <div>
          <div className="card mb16">
            <table className="tbl">
              <thead><tr><th>Funcionário</th><th>Início</th><th>Fim</th><th>Dias</th><th>Estado</th><th>Observações</th></tr></thead>
              <tbody>
                {data.ferias.map(fer=>{
                  const f=data.funcionarios.find(f=>f.id===fer.funcId);
                  return(
                    <tr key={fer.id}>
                      <td style={{color:"#f1f5f9",fontWeight:700}}>{f?.nome||"—"}</td>
                      <td>{fer.inicio}</td><td>{fer.fim}</td>
                      <td><span className="tag tag-b">{fer.dias} dias</span></td>
                      <td><span className={`tag ${fer.estado==="Aprovado"?"tag-g":"tag-au"}`}>{fer.estado}</span></td>
                      <td>{fer.obs}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="g3">
            {data.funcionarios.map(f=>{
              const ferFunc=data.ferias.filter(fer=>fer.funcId===f.id);
              const diasGozados=ferFunc.filter(fer=>fer.estado==="Aprovado").reduce((a,fer)=>a+fer.dias,0);
              return(
                <div key={f.id} className="card">
                  <div className="flex between mb8"><span style={{color:"#f1f5f9",fontWeight:700}}>{f.nome.split(" ")[0]}</span><span className={`tag ${f.estado==="Férias"?"tag-au":"tag-b"}`}>{f.estado}</span></div>
                  <div className="progress mb6"><div className="progress-fill" style={{width:`${Math.min(100,(diasGozados/22)*100)}%`,background:"#8b5cf6"}}/></div>
                  <div className="small muted">{diasGozados}/22 dias utilizados este ano</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── RELATÓRIO RH ── */}
      {tab==="relatorio"&&(
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          <div className="card">
            <h4 className="sora mb16" style={{fontSize:14,color:"#94a3b8"}}>📋 Folha Salarial Consolidada — Março 2025</h4>
            <table className="tbl">
              <thead><tr><th>Funcionário</th><th>Cargo</th><th>Contrato</th><th>Bruto</th><th>IRT</th><th>Líquido</th></tr></thead>
              <tbody>
                {data.funcionarios.map(f=>{
                  const bruto=calcBruto(f); const irt=calcIRT(bruto,data.irtTabela);
                  return(
                    <tr key={f.id}>
                      <td style={{color:"#f1f5f9",fontWeight:700}}>{f.nome}</td>
                      <td><span className="tag tag-b">{f.cargo}</span></td>
                      <td><span className="tag tag-p">{f.tipoContrato}</span></td>
                      <td style={{color:"#c48c0a"}}>{fmtKz(bruto)}</td>
                      <td style={{color:"#f43f5e"}}>{fmtKz(irt)}</td>
                      <td style={{color:"#22c55e",fontWeight:700}}>{fmtKz(bruto-irt)}</td>
                    </tr>
                  );
                })}
                <tr style={{borderTop:"2px solid #0e2035"}}>
                  <td colSpan={3} style={{color:"#f1f5f9",fontWeight:800}}>TOTAL</td>
                  <td style={{color:"#c48c0a",fontWeight:800}}>{fmtKz(data.funcionarios.reduce((a,f)=>a+calcBruto(f),0))}</td>
                  <td style={{color:"#f43f5e",fontWeight:800}}>{fmtKz(data.funcionarios.reduce((a,f)=>a+calcIRT(calcBruto(f),data.irtTabela),0))}</td>
                  <td style={{color:"#22c55e",fontWeight:800}}>{fmtKz(data.funcionarios.reduce((a,f)=>{const b=calcBruto(f);return a+b-calcIRT(b,data.irtTabela);},0))}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="g2">
            <div className="card">
              <h4 className="sora mb12" style={{fontSize:13,color:"#94a3b8"}}>Distribuição por Cargo</h4>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={[...new Set(data.funcionarios.map(f=>f.cargo))].map(c=>({name:c,value:data.funcionarios.filter(f=>f.cargo===c).length}))} cx="50%" cy="50%" outerRadius={75} dataKey="value" label={({name,value})=>`${name}: ${value}`} fontSize={10}>
                    {[...new Set(data.funcionarios.map(f=>f.cargo))].map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                  </Pie>
                  <Tooltip contentStyle={CT.style}/>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <h4 className="sora mb12" style={{fontSize:13,color:"#94a3b8"}}>Histórico de Pagamentos</h4>
              <table className="tbl tbl-sm">
                <thead><tr><th>Mês</th><th>Funcionário</th><th>Líquido</th><th>Status</th></tr></thead>
                <tbody>{data.pagamentos.slice(0,8).map(pg=>{
                  const f=data.funcionarios.find(f=>f.id===pg.funcId);
                  return <tr key={pg.id}><td>{MESES[pg.mes-1]}/{pg.ano}</td><td style={{color:"#f1f5f9"}}>{f?.nome?.split(" ")[0]||"—"}</td><td style={{color:"#22c55e"}}>{fmtKz(pg.salarioLiquido)}</td><td><span className={`tag ${pg.pago?"tag-g":"tag-au"}`}>{pg.pago?"✓ Pago":"Pend."}</span></td></tr>;
                })}</tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAIS */}
      {modal==="func"&&editFunc&&(
        <Modal title={data.funcionarios.find(f=>f.id===editFunc.id)?"Editar Funcionário":"Novo Funcionário"} onClose={()=>setModal(null)} lg>
          <div className="g2">
            <FR label="Nome Completo"><input className="inp" value={editFunc.nome} onChange={e=>setEditFunc({...editFunc,nome:e.target.value})} placeholder="Nome completo"/></FR>
            <FR label="Data de Nascimento"><input className="inp" type="date" value={editFunc.dataNasc} onChange={e=>setEditFunc({...editFunc,dataNasc:e.target.value})}/></FR>
          </div>
          <div className="g2">
            <FR label="BI / NIF"><input className="inp" value={editFunc.bi} onChange={e=>setEditFunc({...editFunc,bi:e.target.value})} placeholder="000000000LA041"/></FR>
            <FR label="Telefone"><input className="inp" value={editFunc.telefone} onChange={e=>setEditFunc({...editFunc,telefone:e.target.value})} placeholder="9XX XXX XXX"/></FR>
          </div>
          <FR label="Morada"><input className="inp" value={editFunc.morada} onChange={e=>setEditFunc({...editFunc,morada:e.target.value})} placeholder="Bairro, Luanda"/></FR>
          <div className="g3">
            <FR label="Cargo">
              <select className="inp" value={editFunc.cargo} onChange={e=>setEditFunc({...editFunc,cargo:e.target.value})}>
                {CARGOS.map(c=><option key={c}>{c}</option>)}
              </select>
            </FR>
            <FR label="Tipo de Contrato">
              <select className="inp" value={editFunc.tipoContrato} onChange={e=>setEditFunc({...editFunc,tipoContrato:e.target.value})}>
                {CONTRATOS.map(c=><option key={c}>{c}</option>)}
              </select>
            </FR>
            <FR label="Estado">
              <select className="inp" value={editFunc.estado} onChange={e=>setEditFunc({...editFunc,estado:e.target.value})}>
                {ESTADOS_F.map(e=><option key={e}>{e}</option>)}
              </select>
            </FR>
          </div>
          <FR label="Data de Contratação"><input className="inp" type="date" value={editFunc.dataContrato} onChange={e=>setEditFunc({...editFunc,dataContrato:e.target.value})}/></FR>
          <div className="divider"/>
          <div className="lbl mb12">Composição Salarial</div>
          <div className="g2">
            <FR label="Salário Base (Kz)"><input className="inp" type="number" value={editFunc.salarioBase} onChange={e=>setEditFunc({...editFunc,salarioBase:+e.target.value})}/></FR>
            <FR label="Subsídio Alimentação (Kz)"><input className="inp" type="number" value={editFunc.subsidioAlim} onChange={e=>setEditFunc({...editFunc,subsidioAlim:+e.target.value})}/></FR>
            <FR label="Subsídio Transporte (Kz)"><input className="inp" type="number" value={editFunc.subsidioTransp} onChange={e=>setEditFunc({...editFunc,subsidioTransp:+e.target.value})}/></FR>
            <FR label="Outros Subsídios (Kz)"><input className="inp" type="number" value={editFunc.outrosSubsidios} onChange={e=>setEditFunc({...editFunc,outrosSubsidios:+e.target.value})}/></FR>
          </div>
          <FR label="Bónus / Prémio (Kz)"><input className="inp" type="number" value={editFunc.bonus} onChange={e=>setEditFunc({...editFunc,bonus:+e.target.value})}/></FR>
          {editFunc.salarioBase>0&&(()=>{
            const bruto=calcBruto(editFunc); const irt=calcIRT(bruto,data.irtTabela);
            return(
              <div className="salary-box mt12">
                <div className="g3" style={{gap:10}}>
                  <div><div className="xsmall muted">Salário Bruto</div><div style={{color:"#c48c0a",fontWeight:700}}>{fmtKz(bruto)}</div></div>
                  <div><div className="xsmall muted">IRT Estimado</div><div style={{color:"#f43f5e",fontWeight:700}}>{fmtKz(irt)}</div></div>
                  <div><div className="xsmall muted">Salário Líquido</div><div style={{color:"#22c55e",fontWeight:800}}>{fmtKz(bruto-irt)}</div></div>
                </div>
              </div>
            );
          })()}
          <div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}>
            <button className="btn btn-outline" onClick={()=>setModal(null)}>Cancelar</button>
            <button className="btn btn-gold" onClick={saveFunc}><Icon n="save" s={13}/>Guardar</button>
          </div>
        </Modal>
      )}
      {modal==="ferias"&&(
        <Modal title="Marcar Período de Férias" onClose={()=>setModal(null)}>
          <FR label="Funcionário">
            <select className="inp" value={editFer?.funcId||""} onChange={e=>setEditFer({...(editFer||{}),funcId:e.target.value})}>
              <option value="">Seleccionar funcionário</option>
              {data.funcionarios.map(f=><option key={f.id} value={f.id}>{f.nome}</option>)}
            </select>
          </FR>
          <div className="g2">
            <FR label="Data de Início"><input className="inp" type="date" value={editFer?.inicio||""} onChange={e=>setEditFer({...(editFer||{}),inicio:e.target.value})}/></FR>
            <FR label="Data de Fim"><input className="inp" type="date" value={editFer?.fim||""} onChange={e=>setEditFer({...(editFer||{}),fim:e.target.value})}/></FR>
          </div>
          <FR label="Estado">
            <select className="inp" value={editFer?.estado||"Pendente"} onChange={e=>setEditFer({...(editFer||{}),estado:e.target.value})}>
              <option>Pendente</option><option>Aprovado</option><option>Rejeitado</option>
            </select>
          </FR>
          <FR label="Observações"><input className="inp" value={editFer?.obs||""} onChange={e=>setEditFer({...(editFer||{}),obs:e.target.value})} placeholder="Notas sobre as férias"/></FR>
          {editFer?.inicio&&editFer?.fim&&(
            <div className="alert alert-b mt8" style={{fontSize:12}}>
              <Icon n="calendar" s={12}/>Duração: {Math.round((new Date(editFer.fim)-new Date(editFer.inicio))/86400000)+1} dias corridos
            </div>
          )}
          <div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}>
            <button className="btn btn-outline" onClick={()=>setModal(null)}>Cancelar</button>
            <button className="btn btn-gold" onClick={addFerias}><Icon n="save" s={13}/>Registar</button>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════
   MÓDULOS DE NEGÓCIO SIMPLIFICADOS (mantidos funcionais)
════════════════════════════════════════════════════ */
function Gelados({data,setData}){
  const [tab,setTab]=useState("sabores");
  const [modal,setModal]=useState(null);
  const [editS,setEditS]=useState(null);
  const [selS,setSelS]=useState(null);
  const [formP,setFormP]=useState({data:today(),qtdProduzida:"",qtdVendida:""});
  const sabores=data.gelados.sabores;
  const openEdit=s=>{setEditS(JSON.parse(JSON.stringify(s)));setModal("edit");};
  const openNew=()=>{setEditS({id:nid(),nome:"",preco:0,metaVendas:0,ingredientes:[],producoes:[]});setModal("edit");};
  const save=()=>{if(!editS?.nome) return;setData(d=>{const ex=d.gelados.sabores.find(s=>s.id===editS.id);return{...d,gelados:{...d.gelados,sabores:ex?d.gelados.sabores.map(s=>s.id===editS.id?editS:s):[...d.gelados.sabores,editS]}};});setModal(null);};
  const addProd=sId=>{
    if(!formP.qtdProduzida) return;
    setData(d=>({...d,gelados:{...d.gelados,sabores:d.gelados.sabores.map(s=>s.id===sId?{...s,producoes:[...s.producoes,{id:nid(),...formP,qtdProduzida:+formP.qtdProduzida,qtdVendida:+formP.qtdVendida}]}:s)}}));
    setFormP({data:today(),qtdProduzida:"",qtdVendida:""});setModal(null);
  };
  const stat=s=>{const c=calcCusto(s.ingredientes);const tv=s.producoes.reduce((a,p)=>a+p.qtdVendida,0);const rR=tv*s.preco;const cR=tv*c;return{c,tv,rR,cR,lR:rR-cR};};
  const all=sabores.reduce((a,s)=>{const st=stat(s);return{r:a.r+st.rR,c:a.c+st.cR,l:a.l+st.lR};},{r:0,c:0,l:0});
  return(
    <div className="fade">
      <div className="flex between mb20"><div><h2 className="sora" style={{fontSize:20,color:"#f1f5f9"}}>🍨 Gelado Gourmet</h2><p className="small muted">Sabores, ingredientes, produção e metas</p></div><button className="btn btn-gold btn-sm" onClick={openNew}><Icon n="plus" s={13}/>Novo Sabor</button></div>
      <div className="g3 mb20"><KPI title="Receita Real" value={all.r} icon="trend" color="gold"/><KPI title="Custo" value={all.c} icon="wallet" color="blue"/><KPI title="Lucro Real" value={all.l} icon="pig" color="green"/></div>
      <div className="tab-wrap">{["sabores","producao"].map(t=><button key={t} className={`tab${tab===t?" on":""}`} onClick={()=>setTab(t)}>{t==="sabores"?"Sabores & Custos":"Produção & Vendas"}</button>)}</div>
      {tab==="sabores"&&<div style={{display:"flex",flexDirection:"column",gap:14}}>{sabores.map(s=>{const st=stat(s);return(<div key={s.id} className="card">
        <div className="flex between mb12"><div className="flex gap10"><span className="sora" style={{fontWeight:800,fontSize:15,color:"#f1f5f9"}}>{s.nome}</span><span className="tag tag-au">Preço: {fmtKz(s.preco)}</span><span className="tag tag-b">Meta: {s.metaVendas} un.</span></div><div className="flex gap6"><button className="btn-edit" onClick={()=>openEdit(s)}><Icon n="edit" s={11}/>Editar</button><button className="btn btn-outline btn-xs" onClick={()=>{setSelS(s.id);setModal("prod");}}><Icon n="plus" s={11}/>Produção</button></div></div>
        <div className="g2" style={{gap:12}}>
          <div>
            <div className="lbl mb8">Ingredientes & Custo</div>
            {s.ingredientes.length===0?<p className="small muted">Sem ingredientes. Clique em Editar.</p>:(
              <table className="tbl tbl-sm"><thead><tr><th>Ingrediente</th><th>Qtd</th><th>Un.</th><th>Preço/Un</th><th>Subtotal</th></tr></thead>
              <tbody>{s.ingredientes.map(i=><tr key={i.id}><td style={{color:"#cbd5e1"}}>{i.nome}</td><td>{i.qtd}</td><td>{i.unidade}</td><td>{fmtKz(i.precoUnit)}</td><td style={{color:"#c48c0a",fontWeight:700}}>{fmtKz(i.qtd*i.precoUnit)}</td></tr>)}
              <tr><td colSpan={4} style={{textAlign:"right",fontWeight:800,color:"#f1f5f9"}}>Custo Total:</td><td style={{color:"#c48c0a",fontWeight:800}}>{fmtKz(st.c)}</td></tr></tbody></table>
            )}
          </div>
          <div className="card-inner">
            <div className="g2" style={{gap:8}}>{[{l:"Custo/un",v:fmtKz(st.c),c:"#f43f5e"},{l:"Margem/un",v:fmtKz(s.preco-st.c),c:"#22c55e"},{l:"Total Vendido",v:`${st.tv} un.`,c:"#0ea5e9"},{l:"Lucro Real",v:fmtKz(st.lR),c:"#22c55e"}].map(it=><div key={it.l} style={{padding:"7px 0",borderBottom:"1px solid #0c1c30"}}><div className="xsmall muted">{it.l}</div><div style={{fontWeight:800,color:it.c,fontSize:14,fontFamily:"Sora"}}>{it.v}</div></div>)}</div>
            <div className="mt10"><div className="progress"><div className="progress-fill" style={{width:`${Math.min(100,(st.tv/(s.metaVendas||1))*100)}%`,background:"#22c55e"}}/></div><div className="xsmall muted mt4">{st.tv}/{s.metaVendas} meta</div></div>
          </div>
        </div>
      </div>);})}</div>}
      {tab==="producao"&&<div className="card"><table className="tbl"><thead><tr><th>Data</th><th>Sabor</th><th>Produzido</th><th>Vendido</th><th>Receita</th><th>Lucro</th></tr></thead>
      <tbody>{sabores.flatMap(s=>s.producoes.map(p=>{const c=calcCusto(s.ingredientes);const r=p.qtdVendida*s.preco;return <tr key={p.id}><td>{p.data}</td><td style={{color:"#f1f5f9",fontWeight:700}}>{s.nome}</td><td>{p.qtdProduzida}</td><td style={{color:"#22c55e"}}>{p.qtdVendida}</td><td style={{color:"#c48c0a"}}>{fmtKz(r)}</td><td style={{color:"#22c55e",fontWeight:700}}>{fmtKz(r-p.qtdVendida*c)}</td></tr>;}))}
      </tbody></table></div>}
      {modal==="edit"&&editS&&(<Modal title={data.gelados.sabores.find(s=>s.id===editS.id)?"Editar Sabor":"Novo Sabor"} onClose={()=>setModal(null)} lg>
        <div className="g3 mb12"><FR label="Nome"><input className="inp" value={editS.nome} onChange={e=>setEditS({...editS,nome:e.target.value})}/></FR><FR label="Preço Venda (Kz)"><input className="inp" type="number" value={editS.preco} onChange={e=>setEditS({...editS,preco:+e.target.value})}/></FR><FR label="Meta Mensal (un.)"><input className="inp" type="number" value={editS.metaVendas} onChange={e=>setEditS({...editS,metaVendas:+e.target.value})}/></FR></div>
        <div className="divider"/><IngrEditor ingredientes={editS.ingredientes} onChange={ingr=>setEditS({...editS,ingredientes:ingr})}/>
        {editS.ingredientes.length>0&&editS.preco>0&&<div className="alert alert-g mt12"><Icon n="trend" s={14}/>Margem: <strong>{fmtKz(editS.preco-calcCusto(editS.ingredientes))}</strong> ({((editS.preco-calcCusto(editS.ingredientes))/editS.preco*100).toFixed(0)}%)</div>}
        <div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}><button className="btn btn-outline" onClick={()=>setModal(null)}>Cancelar</button><button className="btn btn-gold" onClick={save}><Icon n="save" s={13}/>Guardar</button></div>
      </Modal>)}
      {modal==="prod"&&selS&&(<Modal title={`Produção — ${sabores.find(s=>s.id===selS)?.nome}`} onClose={()=>setModal(null)}>
        <FR label="Data"><input className="inp" type="date" value={formP.data} onChange={e=>setFormP({...formP,data:e.target.value})}/></FR>
        <div className="g2"><FR label="Qtd Produzida"><input className="inp" type="number" value={formP.qtdProduzida} onChange={e=>setFormP({...formP,qtdProduzida:e.target.value})}/></FR><FR label="Qtd Vendida"><input className="inp" type="number" value={formP.qtdVendida} onChange={e=>setFormP({...formP,qtdVendida:e.target.value})}/></FR></div>
        <div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}><button className="btn btn-outline" onClick={()=>setModal(null)}>Cancelar</button><button className="btn btn-gold" onClick={()=>addProd(selS)}><Icon n="save" s={13}/>Registar</button></div>
      </Modal>)}
    </div>
  );
}

function Doces({data,setData}){
  const [tab,setTab]=useState("receitas");
  const [modal,setModal]=useState(null);
  const [editR,setEditR]=useState(null);
  const [selR,setSelR]=useState(null);
  const [formP,setFormP]=useState({data:today(),qtdProduzida:"",qtdVendida:""});
  const openEdit=r=>{setEditR(JSON.parse(JSON.stringify(r)));setModal("edit");};
  const openNew=()=>{setEditR({id:nid(),nome:"",categoria:"Doce",preco:0,rendimento:1,metaVendas:0,ingredientes:[],producoes:[]});setModal("edit");};
  const save=()=>{if(!editR?.nome) return;setData(d=>{const ex=d.doces.receitas.find(r=>r.id===editR.id);return{...d,doces:{...d.doces,receitas:ex?d.doces.receitas.map(r=>r.id===editR.id?editR:r):[...d.doces.receitas,editR]}};});setModal(null);};
  const addProd=rId=>{if(!formP.qtdProduzida) return;setData(d=>({...d,doces:{...d.doces,receitas:d.doces.receitas.map(r=>r.id===rId?{...r,producoes:[...r.producoes,{id:nid(),...formP,qtdProduzida:+formP.qtdProduzida,qtdVendida:+formP.qtdVendida}]}:r)}}));setFormP({data:today(),qtdProduzida:"",qtdVendida:""});setModal(null);};
  const stat=r=>{const ct=calcCusto(r.ingredientes);const cu=r.rendimento>0?ct/r.rendimento:ct;const tv=r.producoes.reduce((a,p)=>a+p.qtdVendida,0);const rR=tv*r.preco;const cR=tv*cu;return{ct,cu,tv,rR,cR,lR:rR-cR};};
  const all=data.doces.receitas.reduce((a,r)=>{const st=stat(r);return{r:a.r+st.rR,c:a.c+st.cR,l:a.l+st.lR};},{r:0,c:0,l:0});
  return(
    <div className="fade">
      <div className="flex between mb20"><div><h2 className="sora" style={{fontSize:20,color:"#f1f5f9"}}>🍰 Doces e Salgados</h2><p className="small muted">Receitas, custo por unidade, produção e vendas</p></div><button className="btn btn-gold btn-sm" onClick={openNew}><Icon n="plus" s={13}/>Nova Receita</button></div>
      <div className="g3 mb20"><KPI title="Receita Real" value={all.r} icon="trend" color="gold"/><KPI title="Custo" value={all.c} icon="wallet" color="blue"/><KPI title="Lucro Real" value={all.l} icon="pig" color="green"/></div>
      <div className="tab-wrap">{["receitas","producao"].map(t=><button key={t} className={`tab${tab===t?" on":""}`} onClick={()=>setTab(t)}>{t==="receitas"?"Receitas & Ingredientes":"Produção & Vendas"}</button>)}</div>
      {tab==="receitas"&&<div style={{display:"flex",flexDirection:"column",gap:14}}>{data.doces.receitas.map(r=>{const st=stat(r);return(<div key={r.id} className="card">
        <div className="flex between mb12"><div className="flex gap8"><span className="sora" style={{fontWeight:800,fontSize:15,color:"#f1f5f9"}}>{r.nome}</span><span className={`tag ${r.categoria==="Doce"?"tag-p":"tag-b"}`}>{r.categoria}</span><span className="tag tag-au">Preço: {fmtKz(r.preco)}</span><span className="tag tag-g">Rend.: {r.rendimento} un.</span></div><div className="flex gap6"><button className="btn-edit" onClick={()=>openEdit(r)}><Icon n="edit" s={11}/>Editar</button><button className="btn btn-outline btn-xs" onClick={()=>{setSelR(r.id);setModal("prod");}}><Icon n="plus" s={11}/>Produção</button></div></div>
        <div className="g2" style={{gap:12}}>
          <div>{r.ingredientes.length===0?<p className="small muted">Sem ingredientes.</p>:(<table className="tbl tbl-sm"><thead><tr><th>Ingrediente</th><th>Qtd</th><th>Un.</th><th>Preço/Un</th><th>Subtotal</th></tr></thead><tbody>{r.ingredientes.map(i=><tr key={i.id}><td style={{color:"#cbd5e1"}}>{i.nome}</td><td>{i.qtd}</td><td>{i.unidade}</td><td>{fmtKz(i.precoUnit)}</td><td style={{color:"#c48c0a",fontWeight:700}}>{fmtKz(i.qtd*i.precoUnit)}</td></tr>)}<tr><td colSpan={4} style={{textAlign:"right",fontWeight:800,color:"#94a3b8"}}>Custo total receita:</td><td style={{color:"#c48c0a",fontWeight:800}}>{fmtKz(st.ct)}</td></tr><tr><td colSpan={4} style={{textAlign:"right",fontWeight:800,color:"#94a3b8"}}>Custo por unidade:</td><td style={{color:"#f43f5e",fontWeight:800}}>{fmtKz(st.cu)}</td></tr></tbody></table>)}</div>
          <div className="card-inner"><div className="g2" style={{gap:8}}>{[{l:"Custo/un",v:fmtKz(st.cu),c:"#f43f5e"},{l:"Margem/un",v:fmtKz(r.preco-st.cu),c:"#22c55e"},{l:"Total Vendido",v:`${st.tv} un.`,c:"#0ea5e9"},{l:"Lucro Real",v:fmtKz(st.lR),c:"#22c55e"}].map(it=><div key={it.l} style={{padding:"7px 0",borderBottom:"1px solid #0c1c30"}}><div className="xsmall muted">{it.l}</div><div style={{fontWeight:800,color:it.c,fontSize:14,fontFamily:"Sora"}}>{it.v}</div></div>)}</div></div>
        </div>
      </div>);})}</div>}
      {tab==="producao"&&<div className="card"><table className="tbl"><thead><tr><th>Data</th><th>Produto</th><th>Produzido</th><th>Vendido</th><th>Custo/un</th><th>Receita</th><th>Lucro</th></tr></thead>
      <tbody>{data.doces.receitas.flatMap(r=>{const st=stat(r);return r.producoes.map(p=>{const r2=p.qtdVendida*r.preco;const c2=p.qtdVendida*st.cu;return <tr key={p.id}><td>{p.data}</td><td style={{color:"#f1f5f9",fontWeight:700}}>{r.nome}</td><td>{p.qtdProduzida}</td><td style={{color:"#22c55e"}}>{p.qtdVendida}</td><td style={{color:"#f43f5e"}}>{fmtKz(st.cu)}</td><td style={{color:"#c48c0a"}}>{fmtKz(r2)}</td><td style={{color:"#22c55e",fontWeight:700}}>{fmtKz(r2-c2)}</td></tr>;});})}</tbody></table></div>}
      {modal==="edit"&&editR&&(<Modal title={data.doces.receitas.find(r=>r.id===editR.id)?"Editar":"Nova Receita"} onClose={()=>setModal(null)} lg>
        <div className="g2 mb12"><FR label="Nome"><input className="inp" value={editR.nome} onChange={e=>setEditR({...editR,nome:e.target.value})}/></FR><FR label="Categoria"><select className="inp" value={editR.categoria} onChange={e=>setEditR({...editR,categoria:e.target.value})}><option>Doce</option><option>Salgado</option></select></FR></div>
        <div className="g3 mb12"><FR label="Preço (Kz)"><input className="inp" type="number" value={editR.preco} onChange={e=>setEditR({...editR,preco:+e.target.value})}/></FR><FR label="Rendimento (un.)"><input className="inp" type="number" value={editR.rendimento} onChange={e=>setEditR({...editR,rendimento:+e.target.value||1})}/></FR><FR label="Meta/Mês"><input className="inp" type="number" value={editR.metaVendas} onChange={e=>setEditR({...editR,metaVendas:+e.target.value})}/></FR></div>
        <div className="divider"/><IngrEditor ingredientes={editR.ingredientes} onChange={ingr=>setEditR({...editR,ingredientes:ingr})}/>
        {editR.ingredientes.length>0&&editR.rendimento>0&&editR.preco>0&&<div className="alert alert-g mt12"><Icon n="trend" s={14}/>Custo/un: <strong>{fmtKz(calcCusto(editR.ingredientes)/editR.rendimento)}</strong> · Margem: <strong>{fmtKz(editR.preco-calcCusto(editR.ingredientes)/editR.rendimento)}</strong></div>}
        <div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}><button className="btn btn-outline" onClick={()=>setModal(null)}>Cancelar</button><button className="btn btn-gold" onClick={save}><Icon n="save" s={13}/>Guardar</button></div>
      </Modal>)}
      {modal==="prod"&&selR&&(<Modal title="Registar Produção" onClose={()=>setModal(null)}><FR label="Data"><input className="inp" type="date" value={formP.data} onChange={e=>setFormP({...formP,data:e.target.value})}/></FR><div className="g2"><FR label="Qtd Produzida"><input className="inp" type="number" value={formP.qtdProduzida} onChange={e=>setFormP({...formP,qtdProduzida:e.target.value})}/></FR><FR label="Qtd Vendida"><input className="inp" type="number" value={formP.qtdVendida} onChange={e=>setFormP({...formP,qtdVendida:e.target.value})}/></FR></div><div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}><button className="btn btn-outline" onClick={()=>setModal(null)}>Cancelar</button><button className="btn btn-gold" onClick={()=>addProd(selR)}><Icon n="save" s={13}/>Registar</button></div></Modal>)}
    </div>
  );
}

function Roupas({data,setData}){
  const [tab,setTab]=useState("produtos");
  const [modal,setModal]=useState(null);
  const [form,setForm]=useState({nome:"",tamanhos:"",cores:"",pCompra:"",pVenda:"",stock:"",stockMin:5,metaVendas:""});
  const [formV,setFormV]=useState({produto:"",qtd:"",preco:"",data:today()});
  const{produtos,vendas}=data.roupas;
  const addProd=()=>{if(!form.nome) return;setData(d=>({...d,roupas:{...d.roupas,produtos:[...d.roupas.produtos,{id:nid(),...form,pCompra:+form.pCompra,pVenda:+form.pVenda,stock:+form.stock,stockMin:+form.stockMin,metaVendas:+form.metaVendas}]}}));setForm({nome:"",tamanhos:"",cores:"",pCompra:"",pVenda:"",stock:"",stockMin:5,metaVendas:""});setModal(null);};
  const addVenda=()=>{if(!formV.produto||!formV.qtd) return;const p=produtos.find(p=>p.id===formV.produto);const preco=formV.preco?+formV.preco:(p?.pVenda||0);setData(d=>({...d,roupas:{...d.roupas,vendas:[...d.roupas.vendas,{id:nid(),produto:formV.produto,qtd:+formV.qtd,preco,data:formV.data}],produtos:d.roupas.produtos.map(pr=>pr.id===p?.id?{...pr,stock:Math.max(0,pr.stock-+formV.qtd)}:pr)}}));setFormV({produto:"",qtd:"",preco:"",data:today()});setModal(null);};
  const totalR=vendas.reduce((a,v)=>a+v.qtd*v.preco,0);const totalC=vendas.reduce((a,v)=>{const p=produtos.find(p=>p.id===v.produto);return a+(p?p.pCompra*v.qtd:0);},0);
  const stockAlerta=produtos.filter(p=>p.stock<=p.stockMin);
  return(
    <div className="fade">
      <div className="flex between mb20"><div><h2 className="sora" style={{fontSize:20,color:"#f1f5f9"}}>👗 Venda de Roupas</h2><p className="small muted">Stock, preços e alertas</p></div><div className="flex gap8"><button className="btn btn-outline btn-sm" onClick={()=>setModal("venda")}>+ Venda</button><button className="btn btn-gold btn-sm" onClick={()=>setModal("prod")}>+ Produto</button></div></div>
      {stockAlerta.map(p=><div key={p.id} className="alert alert-r mb8"><Icon n="bell" s={14}/>Stock baixo: <strong>{p.nome}</strong> — {p.stock} un. (mín: {p.stockMin})</div>)}
      <div className="g3 mb20"><KPI title="Receita" value={totalR} icon="trend" color="gold"/><KPI title="Custo" value={totalC} icon="wallet" color="blue"/><KPI title="Margem" value={totalR-totalC} icon="pig" color="green"/></div>
      <div className="tab-wrap">{["produtos","stock","vendas"].map(t=><button key={t} className={`tab${tab===t?" on":""}`} onClick={()=>setTab(t)}>{t.charAt(0).toUpperCase()+t.slice(1)}</button>)}</div>
      {tab==="produtos"&&<div className="card"><table className="tbl"><thead><tr><th>Produto</th><th>Tamanhos</th><th>Cores</th><th>P.Compra</th><th>P.Venda</th><th>Margem</th><th>Stock</th></tr></thead><tbody>{produtos.map(p=>{const m=p.pVenda-p.pCompra;const pct=((m/p.pVenda)*100).toFixed(0);return <tr key={p.id}><td style={{color:"#f1f5f9",fontWeight:700}}>{p.nome}</td><td className="muted small">{p.tamanhos}</td><td className="muted small">{p.cores}</td><td style={{color:"#f43f5e"}}>{fmtKz(p.pCompra)}</td><td style={{color:"#c48c0a"}}>{fmtKz(p.pVenda)}</td><td><span className={`tag ${+pct>50?"tag-g":"tag-au"}`}>{pct}%</span></td><td><span className={`tag ${p.stock>p.stockMin?"tag-b":"tag-r"}`}>{p.stock}</span></td></tr>;})}</tbody></table></div>}
      {tab==="stock"&&<div className="g2">{produtos.map(p=><div key={p.id} className="card"><div className="flex between mb8"><span style={{color:"#f1f5f9",fontWeight:700}}>{p.nome}</span><span className={`tag ${p.stock>p.stockMin?"tag-g":"tag-r"}`}>{p.stock} un.</span></div><div className="progress mb8"><div className="progress-fill" style={{width:`${Math.min(100,(p.stock/Math.max(p.stock,20))*100)}%`,background:p.stock>p.stockMin?"#22c55e":"#f43f5e"}}/></div><div className="small muted">Mínimo: {p.stockMin} · Val: {fmtKz(p.pCompra*p.stock)}</div></div>)}</div>}
      {tab==="vendas"&&<div className="card"><table className="tbl"><thead><tr><th>Data</th><th>Produto</th><th>Qtd</th><th>Preço</th><th>Receita</th><th>Lucro</th></tr></thead><tbody>{vendas.map(v=>{const p=produtos.find(pr=>pr.id===v.produto);const r=v.qtd*v.preco;const c=p?p.pCompra*v.qtd:0;return <tr key={v.id}><td>{v.data}</td><td style={{color:"#f1f5f9",fontWeight:600}}>{p?.nome}</td><td>{v.qtd}</td><td>{fmtKz(v.preco)}</td><td style={{color:"#c48c0a"}}>{fmtKz(r)}</td><td style={{color:"#22c55e",fontWeight:700}}>{fmtKz(r-c)}</td></tr>;})} </tbody></table></div>}
      {modal==="prod"&&<Modal title="Novo Produto" onClose={()=>setModal(null)}><FR label="Nome"><input className="inp" value={form.nome} onChange={e=>setForm({...form,nome:e.target.value})}/></FR><div className="g2"><FR label="Tamanhos"><input className="inp" value={form.tamanhos} onChange={e=>setForm({...form,tamanhos:e.target.value})}/></FR><FR label="Cores"><input className="inp" value={form.cores} onChange={e=>setForm({...form,cores:e.target.value})}/></FR></div><div className="g3"><FR label="P.Compra"><input className="inp" type="number" value={form.pCompra} onChange={e=>setForm({...form,pCompra:e.target.value})}/></FR><FR label="P.Venda"><input className="inp" type="number" value={form.pVenda} onChange={e=>setForm({...form,pVenda:e.target.value})}/></FR><FR label="Stock"><input className="inp" type="number" value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})}/></FR></div><div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}><button className="btn btn-outline" onClick={()=>setModal(null)}>Cancelar</button><button className="btn btn-gold" onClick={addProd}><Icon n="save" s={13}/>Guardar</button></div></Modal>}
      {modal==="venda"&&<Modal title="Registar Venda" onClose={()=>setModal(null)}><FR label="Produto"><select className="inp" value={formV.produto} onChange={e=>{const p=produtos.find(p=>p.id===e.target.value);setFormV({...formV,produto:e.target.value,preco:p?p.pVenda:""}); }}><option value="">Seleccionar</option>{produtos.map(p=><option key={p.id} value={p.id}>{p.nome} (stock:{p.stock})</option>)}</select></FR><div className="g2"><FR label="Qtd"><input className="inp" type="number" value={formV.qtd} onChange={e=>setFormV({...formV,qtd:e.target.value})}/></FR><FR label="Preço (Kz)"><input className="inp" type="number" value={formV.preco} onChange={e=>setFormV({...formV,preco:e.target.value})}/></FR></div><FR label="Data"><input className="inp" type="date" value={formV.data} onChange={e=>setFormV({...formV,data:e.target.value})}/></FR><div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}><button className="btn btn-outline" onClick={()=>setModal(null)}>Cancelar</button><button className="btn btn-gold" onClick={addVenda}><Icon n="save" s={13}/>Registar</button></div></Modal>}
    </div>
  );
}

function Creche({data,setData}){
  const [tab,setTab]=useState("criancas");
  const [modal,setModal]=useState(null);
  const [form,setForm]=useState({nome:"",idade:"",pacote:"",responsavel:""});
  const [formD,setFormD]=useState({cat:"Renda",valor:"",data:today(),desc:""});
  const{criancas,pacotes,despesas}=data.creche;
  const totalM=criancas.filter(c=>c.pago).reduce((a,c)=>a+c.mensalidade,0);
  const totalD=despesas.reduce((a,d)=>a+d.valor,0);
  const totalSal=data.pagamentos.filter(p=>p.mes===3&&p.ano===2025&&p.pago).reduce((a,p)=>a+p.salarioLiquido,0);
  const lucro=totalM-totalD-totalSal;
  const toggle=id=>setData(d=>({...d,creche:{...d.creche,criancas:d.creche.criancas.map(c=>c.id===id?{...c,pago:!c.pago}:c)}}));
  const addC=()=>{if(!form.nome||!form.pacote) return;const pac=pacotes.find(p=>p.nome===form.pacote);setData(d=>({...d,creche:{...d.creche,criancas:[...d.creche.criancas,{id:nid(),...form,idade:+form.idade,mensalidade:pac?.preco||0,pago:false}]}}));setForm({nome:"",idade:"",pacote:"",responsavel:""});setModal(null);};
  const addD=()=>{if(!formD.valor) return;setData(d=>({...d,creche:{...d.creche,despesas:[...d.creche.despesas,{id:nid(),...formD,valor:+formD.valor}]}}));setFormD({cat:"Renda",valor:"",data:today(),desc:""});setModal(null);};
  return(
    <div className="fade">
      <div className="flex between mb20"><div><h2 className="sora" style={{fontSize:20,color:"#f1f5f9"}}>🏫 Creche AngoKids</h2><p className="small muted">Alunos, mensalidades, despesas e salários</p></div><div className="flex gap8"><button className="btn btn-outline btn-sm" onClick={()=>setModal("desp")}>+ Despesa</button><button className="btn btn-gold btn-sm" onClick={()=>setModal("crianca")}>+ Matricular</button></div></div>
      <div className="g4 mb20"><KPI title="Alunos" value={criancas.length} icon="user" color="blue" fn={v=>`${v} alunos`}/><KPI title="Receita Confirmada" value={totalM} icon="trend" color="gold"/><KPI title="Despesas + Salários" value={totalD+totalSal} icon="wallet" color="red"/><KPI title="Lucro" value={lucro} icon="pig" color={lucro>0?"green":"red"}/></div>
      {criancas.filter(c=>!c.pago).length>0&&<div className="alert alert-r mb12"><Icon n="bell" s={14}/>{criancas.filter(c=>!c.pago).length} mensalidades pendentes — {fmtKz(criancas.filter(c=>!c.pago).reduce((a,c)=>a+c.mensalidade,0))}</div>}
      <div className="tab-wrap">{["criancas","pacotes","despesas"].map(t=><button key={t} className={`tab${tab===t?" on":""}`} onClick={()=>setTab(t)}>{t==="criancas"?"Crianças":t==="pacotes"?"Pacotes":"Despesas"}</button>)}</div>
      {tab==="criancas"&&<div className="card"><table className="tbl"><thead><tr><th>Nome</th><th>Idade</th><th>Pacote</th><th>Responsável</th><th>Mensalidade</th><th>Status</th><th></th></tr></thead><tbody>{criancas.map(c=><tr key={c.id}><td style={{color:"#f1f5f9",fontWeight:700}}>{c.nome}</td><td>{c.idade}a</td><td><span className="tag tag-b">{c.pacote}</span></td><td>{c.responsavel}</td><td style={{color:"#c48c0a"}}>{fmtKz(c.mensalidade)}</td><td><span className={`tag ${c.pago?"tag-g":"tag-r"}`}>{c.pago?"Pago":"Pendente"}</span></td><td><button className={c.pago?"btn-del":"btn-pay"} onClick={()=>toggle(c.id)}>{c.pago?"Anular":"✓ Pago"}</button></td></tr>)}</tbody></table></div>}
      {tab==="pacotes"&&<div className="g2">{pacotes.map(p=><div key={p.id} className="card"><div className="flex between mb8"><span className="sora" style={{fontWeight:700,color:"#f1f5f9",fontSize:15}}>{p.nome}</span><span className="sora" style={{fontWeight:800,color:"#c48c0a",fontSize:18}}>{fmtKz(p.preco)}</span></div><p className="small muted">{p.desc}</p><div className="mt8 small muted">Alunos: <span style={{color:"#0ea5e9"}}>{criancas.filter(c=>c.pacote===p.nome).length}</span></div></div>)}</div>}
      {tab==="despesas"&&<div className="card"><table className="tbl"><thead><tr><th>Data</th><th>Categoria</th><th>Descrição</th><th>Valor</th></tr></thead><tbody>{despesas.map(d=><tr key={d.id}><td>{d.data}</td><td><span className="tag tag-r">{d.cat}</span></td><td>{d.desc}</td><td style={{color:"#f43f5e",fontWeight:700}}>{fmtKz(d.valor)}</td></tr>)}<tr><td colSpan={3} style={{textAlign:"right",fontWeight:800}}>Total Despesas:</td><td style={{color:"#f43f5e",fontWeight:800}}>{fmtKz(totalD)}</td></tr></tbody></table></div>}
      {modal==="crianca"&&<Modal title="Matricular Criança" onClose={()=>setModal(null)}><FR label="Nome"><input className="inp" value={form.nome} onChange={e=>setForm({...form,nome:e.target.value})}/></FR><div className="g2"><FR label="Idade"><input className="inp" type="number" value={form.idade} onChange={e=>setForm({...form,idade:e.target.value})}/></FR><FR label="Responsável"><input className="inp" value={form.responsavel} onChange={e=>setForm({...form,responsavel:e.target.value})}/></FR></div><FR label="Pacote"><select className="inp" value={form.pacote} onChange={e=>setForm({...form,pacote:e.target.value})}><option value="">Seleccionar</option>{pacotes.map(p=><option key={p.id}>{p.nome} — {fmtKz(p.preco)}</option>)}</select></FR><div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}><button className="btn btn-outline" onClick={()=>setModal(null)}>Cancelar</button><button className="btn btn-gold" onClick={addC}><Icon n="save" s={13}/>Matricular</button></div></Modal>}
      {modal==="desp"&&<Modal title="Registar Despesa" onClose={()=>setModal(null)}><FR label="Categoria"><select className="inp" value={formD.cat} onChange={e=>setFormD({...formD,cat:e.target.value})}>{["Renda","Alimentação","Água","Materiais","Salários","Electricidade","Outro"].map(c=><option key={c}>{c}</option>)}</select></FR><FR label="Descrição"><input className="inp" value={formD.desc} onChange={e=>setFormD({...formD,desc:e.target.value})}/></FR><div className="g2"><FR label="Valor (Kz)"><input className="inp" type="number" value={formD.valor} onChange={e=>setFormD({...formD,valor:e.target.value})}/></FR><FR label="Data"><input className="inp" type="date" value={formD.data} onChange={e=>setFormD({...formD,data:e.target.value})}/></FR></div><div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}><button className="btn btn-outline" onClick={()=>setModal(null)}>Cancelar</button><button className="btn btn-gold" onClick={addD}><Icon n="save" s={13}/>Guardar</button></div></Modal>}
    </div>
  );
}

function Moto({data,setData}){
  const [tab,setTab]=useState("motos");
  const [modal,setModal]=useState(null);
  const [editM,setEditM]=useState(null);
  const [formV,setFormV]=useState({motoId:"",data:today(),hora:"08:00",origem:"",destino:"",valor:"",pagamento:"Numerário"});
  const [formA,setFormA]=useState({motoId:"",cliente:"",contacto:"",inicio:today(),fim:"",valorDia:"",estadoAntes:"Bom"});
  const [formK,setFormK]=useState({motoId:"",cat:"Combustível",valor:"",data:today(),desc:""});
  const{motos,viagens,alugueres,custos}=data.moto;
  const dias=al=>Math.max(1,Math.round((new Date(al.fim)-new Date(al.inicio))/86400000));
  const totalV=viagens.reduce((a,v)=>a+v.valor,0);
  const totalA=alugueres.filter(a=>a.pago).reduce((a,al)=>a+dias(al)*al.valorDia,0);
  const totalC=custos.reduce((a,k)=>a+k.valor,0);
  const saveM=()=>{if(!editM?.modelo) return;setData(d=>{const ex=d.moto.motos.find(m=>m.id===editM.id);return{...d,moto:{...d.moto,motos:ex?d.moto.motos.map(m=>m.id===editM.id?editM:m):[...d.moto.motos,{...editM,id:nid()}]}};});setModal(null);};
  const addV=()=>{if(!formV.motoId||!formV.valor) return;setData(d=>({...d,moto:{...d.moto,viagens:[...d.moto.viagens,{id:nid(),...formV,valor:+formV.valor}]}}));setFormV({motoId:"",data:today(),hora:"08:00",origem:"",destino:"",valor:"",pagamento:"Numerário"});setModal(null);};
  const addA=()=>{if(!formA.motoId||!formA.cliente||!formA.fim) return;setData(d=>({...d,moto:{...d.moto,alugueres:[...d.moto.alugueres,{id:nid(),...formA,valorDia:+formA.valorDia,pago:false}]}}));setFormA({motoId:"",cliente:"",contacto:"",inicio:today(),fim:"",valorDia:"",estadoAntes:"Bom"});setModal(null);};
  const addK=()=>{if(!formK.motoId||!formK.valor) return;setData(d=>({...d,moto:{...d.moto,custos:[...d.moto.custos,{id:nid(),...formK,valor:+formK.valor}]}}));setFormK({motoId:"",cat:"Combustível",valor:"",data:today(),desc:""});setModal(null);};
  const pagAl=id=>setData(d=>({...d,moto:{...d.moto,alugueres:d.moto.alugueres.map(a=>a.id===id?{...a,pago:true}:a)}}));
  const mStat=mId=>({r:viagens.filter(v=>v.motoId===mId).reduce((a,v)=>a+v.valor,0)+alugueres.filter(a=>a.motoId===mId&&a.pago).reduce((a,al)=>a+dias(al)*al.valorDia,0),c:custos.filter(k=>k.motoId===mId).reduce((a,k)=>a+k.valor,0)});
  return(
    <div className="fade">
      <div className="flex between mb20"><div><h2 className="sora" style={{fontSize:20,color:"#f1f5f9"}}>🏍️ Serviço de Motorizada</h2><p className="small muted">Mototáxi, alugueres e custos operacionais</p></div><div className="flex gap8"><button className="btn btn-outline btn-sm" onClick={()=>setModal("custo")}>+ Custo</button><button className="btn btn-outline btn-sm" onClick={()=>setModal("aluguer")}>+ Aluguer</button><button className="btn btn-outline btn-sm" onClick={()=>setModal("viagem")}>+ Corrida</button><button className="btn btn-gold btn-sm" onClick={()=>{setEditM({id:nid(),modelo:"",matricula:"",ano:2024,km:0,estado:"Bom",obs:""});setModal("moto");}}>+ Motorizada</button></div></div>
      <div className="g4 mb20"><KPI title="Receita Corridas" value={totalV} icon="map" color="orange" sub={`${viagens.length} corridas`}/><KPI title="Receita Alugueres" value={totalA} icon="key" color="blue"/><KPI title="Custos Oper." value={totalC} icon="wrench" color="red"/><KPI title="Lucro" value={totalV+totalA-totalC} icon="pig" color="green"/></div>
      <div className="g2 mb20">{motos.map((m,i)=>{const st=mStat(m.id);return(<div key={m.id} className="card"><div className="flex between mb10"><div><div className="sora" style={{fontWeight:800,fontSize:15,color:"#f1f5f9"}}>{m.modelo}</div><div className="small muted">{m.matricula} · {m.ano} · {m.km.toLocaleString()} km</div></div><div className="flex gap6"><span className={`tag ${m.estado==="Bom"?"tag-g":"tag-au"}`}>{m.estado}</span><button className="btn-edit" onClick={()=>{setEditM({...m});setModal("moto");}}><Icon n="edit" s={11}/></button></div></div><div className="g3" style={{gap:8}}>{[{l:"Receita",v:fmtKz(st.r),c:"#c48c0a"},{l:"Custos",v:fmtKz(st.c),c:"#f43f5e"},{l:"Lucro",v:fmtKz(st.r-st.c),c:"#22c55e"}].map(it=><div key={it.l} className="card-inner" style={{textAlign:"center",padding:10}}><div className="xsmall muted">{it.l}</div><div style={{fontWeight:800,color:it.c,fontFamily:"Sora",fontSize:14}}>{it.v}</div></div>)}</div></div>);})}</div>
      <div className="tab-wrap">{["motos","viagens","alugueres","custos"].map(t=><button key={t} className={`tab${tab===t?" on":""}`} onClick={()=>setTab(t)}>{t==="motos"?"Motorizadas":t==="viagens"?"Corridas":t==="alugueres"?"Alugueres":"Custos"}</button>)}</div>
      {tab==="viagens"&&<div className="card"><table className="tbl"><thead><tr><th>Data</th><th>Hora</th><th>Moto</th><th>Origem</th><th>Destino</th><th>Valor</th><th>Pagamento</th></tr></thead><tbody>{viagens.map(v=>{const m=motos.find(m=>m.id===v.motoId);return <tr key={v.id}><td>{v.data}</td><td>{v.hora}</td><td><span className="tag tag-o">{m?.modelo||"—"}</span></td><td>{v.origem}</td><td>{v.destino}</td><td style={{color:"#f97316",fontWeight:700}}>{fmtKz(v.valor)}</td><td><span className={`tag ${v.pagamento==="Numerário"?"tag-g":"tag-b"}`}>{v.pagamento}</span></td></tr>;})}</tbody></table></div>}
      {tab==="alugueres"&&<div className="card"><table className="tbl"><thead><tr><th>Moto</th><th>Cliente</th><th>Início</th><th>Fim</th><th>Dias</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>{alugueres.map(al=>{const m=motos.find(m=>m.id===al.motoId);const d=dias(al);return <tr key={al.id}><td><span className="tag tag-o">{m?.modelo||"—"}</span></td><td style={{color:"#f1f5f9",fontWeight:600}}>{al.cliente}</td><td>{al.inicio}</td><td>{al.fim}</td><td>{d}d</td><td style={{color:"#c48c0a",fontWeight:700}}>{fmtKz(d*al.valorDia)}</td><td><span className={`tag ${al.pago?"tag-g":"tag-au"}`}>{al.pago?"Pago":"Pendente"}</span></td><td>{!al.pago&&<button className="btn-pay" onClick={()=>pagAl(al.id)}>✓ Pago</button>}</td></tr>;})}</tbody></table></div>}
      {tab==="custos"&&<div className="card"><table className="tbl"><thead><tr><th>Data</th><th>Moto</th><th>Cat.</th><th>Descrição</th><th>Valor</th></tr></thead><tbody>{custos.map(k=>{const m=motos.find(m=>m.id===k.motoId);return <tr key={k.id}><td>{k.data}</td><td><span className="tag tag-o">{m?.modelo||"—"}</span></td><td><span className="tag tag-r">{k.cat}</span></td><td>{k.desc}</td><td style={{color:"#f43f5e",fontWeight:700}}>{fmtKz(k.valor)}</td></tr>;})}</tbody></table></div>}
      {tab==="motos"&&<div className="card"><table className="tbl"><thead><tr><th>Modelo</th><th>Matrícula</th><th>Ano</th><th>Km</th><th>Estado</th><th>Receita</th><th>Lucro</th></tr></thead><tbody>{motos.map(m=>{const st=mStat(m.id);return <tr key={m.id}><td style={{color:"#f1f5f9",fontWeight:700}}>{m.modelo}</td><td><span className="tag tag-b">{m.matricula}</span></td><td>{m.ano}</td><td>{m.km.toLocaleString()} km</td><td><span className={`tag ${m.estado==="Bom"?"tag-g":"tag-au"}`}>{m.estado}</span></td><td style={{color:"#c48c0a"}}>{fmtKz(st.r)}</td><td style={{color:"#22c55e",fontWeight:700}}>{fmtKz(st.r-st.c)}</td></tr>;})}</tbody></table></div>}
      {modal==="moto"&&editM&&<Modal title={motos.find(m=>m.id===editM.id)?"Editar":"Registar Motorizada"} onClose={()=>setModal(null)}><div className="g2"><FR label="Modelo"><input className="inp" value={editM.modelo} onChange={e=>setEditM({...editM,modelo:e.target.value})}/></FR><FR label="Matrícula"><input className="inp" value={editM.matricula} onChange={e=>setEditM({...editM,matricula:e.target.value})}/></FR></div><div className="g3"><FR label="Ano"><input className="inp" type="number" value={editM.ano} onChange={e=>setEditM({...editM,ano:+e.target.value})}/></FR><FR label="Km"><input className="inp" type="number" value={editM.km} onChange={e=>setEditM({...editM,km:+e.target.value})}/></FR><FR label="Estado"><select className="inp" value={editM.estado} onChange={e=>setEditM({...editM,estado:e.target.value})}>{["Excelente","Bom","Regular","Mau"].map(e=><option key={e}>{e}</option>)}</select></FR></div><FR label="Observações"><input className="inp" value={editM.obs} onChange={e=>setEditM({...editM,obs:e.target.value})}/></FR><div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}><button className="btn btn-outline" onClick={()=>setModal(null)}>Cancelar</button><button className="btn btn-gold" onClick={saveM}><Icon n="save" s={13}/>Guardar</button></div></Modal>}
      {modal==="viagem"&&<Modal title="Registar Corrida" onClose={()=>setModal(null)}><FR label="Motorizada"><select className="inp" value={formV.motoId} onChange={e=>setFormV({...formV,motoId:e.target.value})}><option value="">Seleccionar</option>{motos.map(m=><option key={m.id} value={m.id}>{m.modelo}</option>)}</select></FR><div className="g2"><FR label="Data"><input className="inp" type="date" value={formV.data} onChange={e=>setFormV({...formV,data:e.target.value})}/></FR><FR label="Hora"><input className="inp" type="time" value={formV.hora} onChange={e=>setFormV({...formV,hora:e.target.value})}/></FR></div><div className="g2"><FR label="Origem"><input className="inp" value={formV.origem} onChange={e=>setFormV({...formV,origem:e.target.value})}/></FR><FR label="Destino"><input className="inp" value={formV.destino} onChange={e=>setFormV({...formV,destino:e.target.value})}/></FR></div><div className="g2"><FR label="Valor (Kz)"><input className="inp" type="number" value={formV.valor} onChange={e=>setFormV({...formV,valor:e.target.value})}/></FR><FR label="Pagamento"><select className="inp" value={formV.pagamento} onChange={e=>setFormV({...formV,pagamento:e.target.value})}>{["Numerário","Transferência","Multicaixa Express"].map(p=><option key={p}>{p}</option>)}</select></FR></div><div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}><button className="btn btn-outline" onClick={()=>setModal(null)}>Cancelar</button><button className="btn btn-gold" onClick={addV}><Icon n="save" s={13}/>Registar</button></div></Modal>}
      {modal==="aluguer"&&<Modal title="Registar Aluguer" onClose={()=>setModal(null)}><FR label="Motorizada"><select className="inp" value={formA.motoId} onChange={e=>setFormA({...formA,motoId:e.target.value})}><option value="">Seleccionar</option>{motos.map(m=><option key={m.id} value={m.id}>{m.modelo}</option>)}</select></FR><div className="g2"><FR label="Cliente"><input className="inp" value={formA.cliente} onChange={e=>setFormA({...formA,cliente:e.target.value})}/></FR><FR label="Contacto"><input className="inp" value={formA.contacto} onChange={e=>setFormA({...formA,contacto:e.target.value})}/></FR></div><div className="g3"><FR label="Data Início"><input className="inp" type="date" value={formA.inicio} onChange={e=>setFormA({...formA,inicio:e.target.value})}/></FR><FR label="Data Fim"><input className="inp" type="date" value={formA.fim} onChange={e=>setFormA({...formA,fim:e.target.value})}/></FR><FR label="Valor/Dia (Kz)"><input className="inp" type="number" value={formA.valorDia} onChange={e=>setFormA({...formA,valorDia:e.target.value})}/></FR></div>{formA.inicio&&formA.fim&&formA.valorDia&&<div className="alert alert-au mt8" style={{fontSize:12}}>Total: <strong>{fmtKz(Math.max(1,Math.round((new Date(formA.fim)-new Date(formA.inicio))/86400000))*+formA.valorDia)}</strong></div>}<div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}><button className="btn btn-outline" onClick={()=>setModal(null)}>Cancelar</button><button className="btn btn-gold" onClick={addA}><Icon n="save" s={13}/>Registar</button></div></Modal>}
      {modal==="custo"&&<Modal title="Registar Custo" onClose={()=>setModal(null)}><FR label="Motorizada"><select className="inp" value={formK.motoId} onChange={e=>setFormK({...formK,motoId:e.target.value})}><option value="">Seleccionar</option>{motos.map(m=><option key={m.id} value={m.id}>{m.modelo}</option>)}</select></FR><FR label="Categoria"><select className="inp" value={formK.cat} onChange={e=>setFormK({...formK,cat:e.target.value})}>{["Combustível","Manutenção","Peças","Lavagem","Seguro","Multas","Outro"].map(c=><option key={c}>{c}</option>)}</select></FR><FR label="Descrição"><input className="inp" value={formK.desc} onChange={e=>setFormK({...formK,desc:e.target.value})}/></FR><div className="g2"><FR label="Valor (Kz)"><input className="inp" type="number" value={formK.valor} onChange={e=>setFormK({...formK,valor:e.target.value})}/></FR><FR label="Data"><input className="inp" type="date" value={formK.data} onChange={e=>setFormK({...formK,data:e.target.value})}/></FR></div><div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}><button className="btn btn-outline" onClick={()=>setModal(null)}>Cancelar</button><button className="btn btn-gold" onClick={addK}><Icon n="save" s={13}/>Guardar</button></div></Modal>}
    </div>
  );
}

function Caixa({data,setData}){
  const [modal,setModal]=useState(false);
  const [form,setForm]=useState({tipo:"E",negocio:"Gelados",valor:"",data:today(),desc:""});
  const [pModal,setPModal]=useState(false);
  const [poupVal,setPoupVal]=useState("");
  const{saldo,movimentos,poupanca,metaPoupanca}=data.caixa;
  const addMov=()=>{if(!form.valor) return;const v=+form.valor;setData(d=>({...d,caixa:{...d.caixa,saldo:d.caixa.saldo+(form.tipo==="E"?v:-v),movimentos:[{id:nid(),...form,valor:v},...d.caixa.movimentos]}}));setForm({tipo:"E",negocio:"Gelados",valor:"",data:today(),desc:""});setModal(false);};
  const addP=()=>{const v=+poupVal;if(!v) return;setData(d=>({...d,caixa:{...d.caixa,saldo:d.caixa.saldo-v,poupanca:d.caixa.poupanca+v}}));setPoupVal("");setPModal(false);};
  const totalE=movimentos.filter(m=>m.tipo==="E").reduce((a,m)=>a+m.valor,0);
  const totalS=movimentos.filter(m=>m.tipo==="S").reduce((a,m)=>a+m.valor,0);
  const pct=Math.min(100,((poupanca/metaPoupanca)*100)).toFixed(0);
  const negAtivos=[...new Set(data.negocios.filter(n=>n.activo).map(n=>n.nome)),"Geral"];
  return(
    <div className="fade">
      <div className="flex between mb20"><div><h2 className="sora" style={{fontSize:20,color:"#f1f5f9"}}>💰 Caixa Geral</h2><p className="small muted">Entradas, saídas, saldo e poupança</p></div><div className="flex gap8"><button className="btn btn-outline btn-sm" onClick={()=>setPModal(true)}><Icon n="pig" s={13}/>Poupar</button><button className="btn btn-gold btn-sm" onClick={()=>setModal(true)}><Icon n="plus" s={13}/>Movimento</button></div></div>
      <div className="g3 mb20">
        <div className="card" style={{background:"linear-gradient(135deg,rgba(196,140,10,.14),rgba(196,140,10,.04))",borderColor:"rgba(196,140,10,.28)"}}><div className="lbl">Saldo Actual</div><div className="sora" style={{fontSize:28,fontWeight:800,color:"#c48c0a"}}>{fmtKz(saldo)}</div></div>
        <KPI title="Total Entradas" value={totalE} icon="trend" color="green"/>
        <KPI title="Total Saídas" value={totalS} icon="wallet" color="red"/>
      </div>
      <div className="card mb16"><div className="flex between mb12"><div><div className="lbl">Poupança</div><div className="sora" style={{fontSize:22,fontWeight:800,color:"#8b5cf6"}}>{fmtKz(poupanca)}</div></div><div style={{textAlign:"right"}}><div className="small muted">Meta</div><div style={{color:"#f1f5f9",fontWeight:700}}>{fmtKz(metaPoupanca)}</div></div></div><div className="progress mb8"><div className="progress-fill" style={{width:`${pct}%`,background:"linear-gradient(90deg,#8b5cf6,#a78bfa)"}}/></div><div className="flex between"><span className="small muted">{pct}% da meta</span><button className="btn btn-outline btn-sm" onClick={()=>setPModal(true)}>+ Depositar</button></div></div>
      <div className="card"><h4 className="sora mb12" style={{fontSize:13,color:"#94a3b8"}}>Histórico de Movimentos</h4><table className="tbl"><thead><tr><th>Data</th><th>Tipo</th><th>Negócio</th><th>Descrição</th><th>Valor</th></tr></thead><tbody>{movimentos.map(m=><tr key={m.id}><td>{m.data}</td><td><span className={`tag ${m.tipo==="E"?"tag-g":"tag-r"}`}>{m.tipo==="E"?"↑ Entrada":"↓ Saída"}</span></td><td>{m.negocio}</td><td>{m.desc}</td><td style={{color:m.tipo==="E"?"#22c55e":"#f43f5e",fontWeight:700}}>{m.tipo==="E"?"+":"-"}{fmtKz(m.valor)}</td></tr>)}</tbody></table></div>
      {modal&&<Modal title="Novo Movimento" onClose={()=>setModal(false)}><FR label="Tipo"><select className="inp" value={form.tipo} onChange={e=>setForm({...form,tipo:e.target.value})}><option value="E">Entrada</option><option value="S">Saída</option></select></FR><FR label="Negócio"><select className="inp" value={form.negocio} onChange={e=>setForm({...form,negocio:e.target.value})}>{negAtivos.map(n=><option key={n}>{n}</option>)}</select></FR><FR label="Descrição"><input className="inp" value={form.desc} onChange={e=>setForm({...form,desc:e.target.value})}/></FR><div className="g2"><FR label="Valor (Kz)"><input className="inp" type="number" value={form.valor} onChange={e=>setForm({...form,valor:e.target.value})}/></FR><FR label="Data"><input className="inp" type="date" value={form.data} onChange={e=>setForm({...form,data:e.target.value})}/></FR></div><div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}><button className="btn btn-outline" onClick={()=>setModal(false)}>Cancelar</button><button className="btn btn-gold" onClick={addMov}><Icon n="save" s={13}/>Registar</button></div></Modal>}
      {pModal&&<Modal title="Depositar na Poupança" onClose={()=>setPModal(false)}><div className="alert alert-au mb12">Saldo: <strong>{fmtKz(saldo)}</strong> · Poupança: <strong>{fmtKz(poupanca)}</strong></div><FR label="Valor a Poupar (Kz)"><input className="inp" type="number" value={poupVal} onChange={e=>setPoupVal(e.target.value)}/></FR><div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}><button className="btn btn-outline" onClick={()=>setPModal(false)}>Cancelar</button><button className="btn btn-gold" onClick={addP}><Icon n="pig" s={13}/>Poupar</button></div></Modal>}
    </div>
  );
}

function Impostos({data,setData}){
  const{user}=useAuth();
  const [modal,setModal]=useState(false);
  const [form,setForm]=useState({tipo:"IVA",desc:"",valor:"",venc:"",pago:false});
  const pend=data.impostos.filter(i=>!i.pago);
  const pagos=data.impostos.filter(i=>i.pago);
  const marcar=id=>setData(d=>({...d,impostos:d.impostos.map(i=>i.id===id?{...i,pago:true}:i)}));
  const add=()=>{
    if(user?.perfil!=="admin") return;
    if(!form.desc||!form.valor) return;
    setData(d=>({...d,impostos:[...d.impostos,{id:nid(),...form,valor:+form.valor}]}));
    setForm({tipo:"IVA",desc:"",valor:"",venc:"",pago:false});setModal(false);
  };
  return(
    <div className="fade">
      <div className="flex between mb20"><div><h2 className="sora" style={{fontSize:20,color:"#f1f5f9"}}>📋 Gestão de Impostos</h2><p className="small muted">Legislação angolana — IVA, IRT, II, IPU</p></div>{user?.perfil==="admin"&&<button className="btn btn-gold btn-sm" onClick={()=>setModal(true)}>+ Registar Imposto</button>}</div>
      <div className="g3 mb20"><KPI title="Pendentes" value={pend.reduce((a,i)=>a+i.valor,0)} icon="tax" color="red" sub={`${pend.length} em falta`}/><KPI title="Total Pago" value={pagos.reduce((a,i)=>a+i.valor,0)} icon="check" color="green"/><KPI title="Total Impostos" value={data.impostos.reduce((a,i)=>a+i.valor,0)} icon="report" color="gold"/></div>
      {pend.map(i=><div key={i.id} className="alert alert-r mb8"><Icon n="bell" s={14}/><span style={{flex:1}}><strong>{i.tipo}</strong> — {i.desc} — Vence: <strong>{i.venc}</strong> — <strong>{fmtKz(i.valor)}</strong></span><button className="btn-pay" onClick={()=>marcar(i.id)}><Icon n="check" s={11}/>Pagar</button></div>)}
      <div className="card mt12"><table className="tbl"><thead><tr><th>Tipo</th><th>Descrição</th><th>Vencimento</th><th>Valor</th><th>Status</th><th></th></tr></thead><tbody>{data.impostos.map(i=><tr key={i.id}><td><span className="tag tag-au">{i.tipo}</span></td><td style={{color:"#f1f5f9"}}>{i.desc}</td><td>{i.venc}</td><td style={{color:"#c48c0a",fontWeight:700}}>{fmtKz(i.valor)}</td><td><span className={`tag ${i.pago?"tag-g":"tag-r"}`}>{i.pago?"Pago":"Pendente"}</span></td><td>{!i.pago&&<button className="btn-pay" onClick={()=>marcar(i.id)}><Icon n="check" s={11}/>Pagar</button>}</td></tr>)}</tbody></table></div>
      {modal&&user?.perfil==="admin"&&<Modal title="Registar Imposto" onClose={()=>setModal(false)}><FR label="Tipo"><select className="inp" value={form.tipo} onChange={e=>setForm({...form,tipo:e.target.value})}>{["IVA","IRT","II","IPU","Outro"].map(t=><option key={t}>{t}</option>)}</select></FR><FR label="Descrição"><input className="inp" value={form.desc} onChange={e=>setForm({...form,desc:e.target.value})}/></FR><div className="g2"><FR label="Valor (Kz)"><input className="inp" type="number" value={form.valor} onChange={e=>setForm({...form,valor:e.target.value})}/></FR><FR label="Vencimento"><input className="inp" type="date" value={form.venc} onChange={e=>setForm({...form,venc:e.target.value})}/></FR></div><div className="flex gap8 mt16" style={{justifyContent:"flex-end"}}><button className="btn btn-outline" onClick={()=>setModal(false)}>Cancelar</button><button className="btn btn-gold" onClick={add}><Icon n="save" s={13}/>Guardar</button></div></Modal>}
    </div>
  );
}

function Relatorios({data}){
  const gR=data.gelados.sabores.flatMap(s=>s.producoes).reduce((a,p)=>{const s=data.gelados.sabores.find(s=>s.producoes.includes(p));return a+p.qtdVendida*(s?.preco||0);},0);
  const gC=data.gelados.sabores.flatMap(s=>s.producoes).reduce((a,p)=>{const s=data.gelados.sabores.find(s=>s.producoes.includes(p));return a+p.qtdVendida*calcCusto(s?.ingredientes||[]);},0);
  const dR=data.doces.receitas.flatMap(r=>r.producoes).reduce((a,p)=>{const r=data.doces.receitas.find(r=>r.producoes.includes(p));return a+p.qtdVendida*(r?.preco||0);},0);
  const dC=data.doces.receitas.flatMap(r=>r.producoes).reduce((a,p)=>{const r=data.doces.receitas.find(r=>r.producoes.includes(p));return a+(r?(calcCusto(r.ingredientes)/r.rendimento)*p.qtdVendida:0);},0);
  const rR=data.roupas.vendas.reduce((a,v)=>a+v.qtd*v.preco,0);
  const cR=data.creche.criancas.filter(c=>c.pago).reduce((a,c)=>a+c.mensalidade,0);
  const cC=data.creche.despesas.reduce((a,d)=>a+d.valor,0);
  const cS=data.pagamentos.filter(p=>p.mes===3&&p.ano===2025).reduce((a,p)=>a+p.salarioLiquido,0);
  const mR=data.moto.viagens.reduce((a,v)=>a+v.valor,0)+data.moto.alugueres.filter(a=>a.pago).reduce((a,al)=>a+Math.max(1,Math.round((new Date(al.fim)-new Date(al.inicio))/86400000))*al.valorDia,0);
  const mC=data.moto.custos.reduce((a,k)=>a+k.valor,0);
  const biz=[
    {name:"Gelado Gourmet",   r:gR, c:gC,      l:gR-gC},
    {name:"Doces e Salgados", r:dR, c:dC,      l:dR-dC},
    {name:"Venda de Roupas",  r:rR, c:0,       l:rR},
    {name:"Creche AngoKids",  r:cR, c:cC+cS,   l:cR-cC-cS},
    {name:"Serv. Motorizada", r:mR, c:mC,      l:mR-mC},
  ];
  const totalR=biz.reduce((a,b)=>a+b.r,0);const totalC=biz.reduce((a,b)=>a+b.c,0);const totalL=biz.reduce((a,b)=>a+b.l,0);
  return(
    <div className="fade">
      <div className="flex between mb20"><div><h2 className="sora" style={{fontSize:20,color:"#f1f5f9"}}>📊 Relatórios Financeiros</h2><p className="small muted">Consolidado de 5 negócios — Março 2025</p></div></div>
      <div className="g4 mb20"><KPI title="Receitas Totais" value={totalR} icon="trend" color="gold" change={12}/><KPI title="Custos Totais" value={totalC} icon="wallet" color="blue"/><KPI title="Lucro Líquido" value={totalL} icon="pig" color="green" change={18}/><KPI title="Salários (Mar)" value={cS} icon="salary" color="purple"/></div>
      <div className="g2 mb20">
        <div className="card"><h4 className="sora mb12" style={{fontSize:13,color:"#94a3b8"}}>Evolução 6 Meses</h4><ResponsiveContainer width="100%" height={190}><AreaChart data={MONTHLY}><defs><linearGradient id="gR" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#c48c0a" stopOpacity={.3}/><stop offset="95%" stopColor="#c48c0a" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="#0e2035"/><XAxis dataKey="m" stroke="#1e3250" tick={{fill:"#475569",fontSize:11}}/><YAxis stroke="#1e3250" tick={{fill:"#475569",fontSize:10}} tickFormatter={v=>`${(v/1000).toFixed(0)}K`}/><Tooltip contentStyle={CT.style} formatter={v=>fmtKz(v)}/><Area type="monotone" dataKey="r" stroke="#c48c0a" fill="url(#gR)" name="Receitas"/></AreaChart></ResponsiveContainer></div>
        <div className="card"><h4 className="sora mb12" style={{fontSize:13,color:"#94a3b8"}}>Lucro por Negócio</h4><ResponsiveContainer width="100%" height={190}><BarChart data={biz} layout="vertical"><CartesianGrid strokeDasharray="3 3" stroke="#0e2035"/><XAxis type="number" stroke="#1e3250" tick={{fill:"#475569",fontSize:10}} tickFormatter={v=>`${(v/1000).toFixed(0)}K`}/><YAxis type="category" dataKey="name" stroke="#1e3250" tick={{fill:"#475569",fontSize:10}} width={85}/><Tooltip contentStyle={CT.style} formatter={v=>fmtKz(v)}/><Bar dataKey="r" name="Receita" fill="#c48c0a" radius={[0,3,3,0]}/><Bar dataKey="l" name="Lucro" fill="#22c55e" radius={[0,3,3,0]}/></BarChart></ResponsiveContainer></div>
      </div>
      <div className="card"><h4 className="sora mb16" style={{fontSize:14,color:"#94a3b8"}}>Relatório Detalhado — Março 2025</h4>
        <table className="tbl"><thead><tr><th>Negócio</th><th>Receitas</th><th>Custos</th><th>Lucro</th><th>Margem</th><th>Status</th></tr></thead>
        <tbody>{biz.map(b=>{const mg=b.r>0?((b.l/b.r)*100).toFixed(1):"0";return <tr key={b.name}><td style={{color:"#f1f5f9",fontWeight:700}}>{b.name}</td><td style={{color:"#c48c0a"}}>{fmtKz(b.r)}</td><td style={{color:"#f43f5e"}}>{fmtKz(b.c)}</td><td style={{color:"#22c55e",fontWeight:700}}>{fmtKz(b.l)}</td><td><span className={`tag ${+mg>30?"tag-g":+mg>10?"tag-au":"tag-r"}`}>{mg}%</span></td><td><span className="tag tag-g">Activo</span></td></tr>;})}
        <tr style={{borderTop:"2px solid #0e2035"}}><td style={{color:"#f1f5f9",fontWeight:800}}>TOTAL GERAL</td><td style={{color:"#c48c0a",fontWeight:800}}>{fmtKz(totalR)}</td><td style={{color:"#f43f5e",fontWeight:800}}>{fmtKz(totalC)}</td><td style={{color:"#22c55e",fontWeight:800}}>{fmtKz(totalL)}</td><td><span className="tag tag-g">{totalR>0?((totalL/totalR)*100).toFixed(1):0}%</span></td><td></td></tr>
        </tbody></table>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════
   APP PRINCIPAL
════════════════════════════════════════════════════ */
export default function App(){
  const [user,setUser]=useState(null);
  const [page,setPage]=useState("dashboard");
  const [data,setData]=useState(INIT);

  const PAGES={
    dashboard:       <Dashboard data={data}/>,
    gelados:         <Gelados data={data} setData={setData}/>,
    doces:           <Doces data={data} setData={setData}/>,
    roupas:          <Roupas data={data} setData={setData}/>,
    creche:          <Creche data={data} setData={setData}/>,
    moto:            <Moto data={data} setData={setData}/>,
    caixa:           <Caixa data={data} setData={setData}/>,
    impostos:        <Impostos data={data} setData={setData}/>,
    relatorios:      <Relatorios data={data}/>,
    utilizadores:    <Utilizadores data={data} setData={setData}/>,
    "negocios-gestao":<GestaoNegocios data={data} setData={setData}/>,
    funcionarios:    <Funcionarios data={data} setData={setData}/>,
    "config-fiscal": <ConfigFiscal data={data} setData={setData}/>,
  };

  return(
    <AuthCtx.Provider value={{user}}>
      <style>{CSS}</style>
      {!user
        ?<Login utilizadores={data.utilizadores} onLogin={setUser}/>
        :<div className="app">
          <Sidebar page={page} setPage={setPage} user={user} onLogout={()=>{setUser(null);setPage("dashboard");}}/>
          <div className="main">{PAGES[page]||PAGES.dashboard}</div>
        </div>
      }
    </AuthCtx.Provider>
  );
}

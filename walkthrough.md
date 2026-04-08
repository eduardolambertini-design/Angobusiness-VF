# Update Dashboard to Read Fixed Businesses Walkthrough

## Objective
The user requested to update the dashboard so that it accurately reads all "negócios fixos" (fixed businesses).

## Changes Made

We investigated the codebase and database schema to determine which modules are considered "fixed businesses". We found that:
1. The [relatorios.js](file:///c:/Users/Eduardo%20Nota/Downloads/Programas/Angobusiness/angobusiness/backend/src/routes/relatorios.js) `/api/relatorios/mensal` endpoint listed 8 total fixed businesses: Gelados, Doces, Roupas, Creche, Motorizada, Cabeleireiro, Imóveis, and Marmitas / Comida.
2. The [dashboard.js](file:///c:/Users/Eduardo%20Nota/Downloads/Programas/Angobusiness/angobusiness/backend/src/routes/dashboard.js) `/api/dashboard` endpoint only aggregated 7 of them, entirely missing "Marmitas / Comida". In addition, "Imóveis" was only fetching contract values and missing intermediation commissions.
3. The [relatorios.js](file:///c:/Users/Eduardo%20Nota/Downloads/Programas/Angobusiness/angobusiness/backend/src/routes/relatorios.js) `/api/relatorios/dashboard` endpoint was only hardcoding the first 5 businesses, missing "Cabeleireiro", "Imóveis", and "Marmitas / Comida" completely.

To fix this, we updated both endpoint query sets to explicitly track and sum up all the missing fixed business financial KPIs:

**Backend changes:**

```diff:dashboard.js
const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard
router.get('/', autenticar, async (req, res) => {
  try {
    const mes = parseInt(req.query.mes) || new Date().getMonth() + 1;
    const ano = parseInt(req.query.ano) || new Date().getFullYear();

    // Determine which modules are active in sidebar
    const { rows: negRows } = await query(
      `SELECT tipo_actividade FROM negocios
       WHERE activo = TRUE AND (sidebar_fixo = TRUE OR sidebar_activo = TRUE)`
    ).catch(() => ({ rows: [] }));
    const tiposActivos = new Set(negRows.map(r => r.tipo_actividade));

    const has = (tipo) => tiposActivos.has(tipo);
    const zeroR = { rows: [{ r: 0 }] };

    const [salarios, impostosR, funcionariosR, feriasR, caixaR,
           gelR, gelC, docR, docC, roupR, roupC, crecR, crecC, motoR, motoC,
           cabR, taxiVR, taxiAR, taxiCR, ginR, spaR, restR, restCR,
           imovR, lavR, clinR, escR, segR, mercR, mercCR] = await Promise.all([
      query(`SELECT
               COUNT(*)                              AS num_funcionarios,
               COALESCE(SUM(salario_bruto),    0)   AS total_bruto,
               COALESCE(SUM(salario_liquido),  0)   AS total_liquido,
               COALESCE(SUM(irt_calculado),    0)   AS total_irt,
               COALESCE(SUM(inss_trabalhador), 0)   AS total_inss_trab,
               COALESCE(SUM(inss_empresa),     0)   AS total_inss_emp,
               COALESCE(SUM(total_agt),        0)   AS total_agt,
               COUNT(CASE WHEN pago     THEN 1 END) AS pagos,
               COUNT(CASE WHEN NOT pago THEN 1 END) AS pendentes
             FROM pagamentos_salariais WHERE mes=$1 AND ano=$2`, [mes, ano]),

      query(`SELECT
               COUNT(*)                                             AS total,
               COUNT(CASE WHEN pago THEN 1 END)                    AS pagos,
               COUNT(CASE WHEN NOT pago THEN 1 END)                AS pendentes,
               COALESCE(SUM(CASE WHEN NOT pago THEN valor END), 0) AS valor_pendente
             FROM impostos WHERE EXTRACT(YEAR FROM data_vencimento)=$1`, [ano]),

      query(`SELECT COUNT(*) AS total, COUNT(CASE WHEN activo THEN 1 END) AS activos
             FROM funcionarios`),

      query(`SELECT COUNT(*) AS total,
               COUNT(CASE WHEN estado='Pendente'  THEN 1 END) AS pendentes,
               COUNT(CASE WHEN estado='Aprovado'  THEN 1 END) AS aprovadas,
               COUNT(CASE WHEN estado='Rejeitado' THEN 1 END) AS rejeitadas
             FROM ferias WHERE EXTRACT(YEAR FROM data_inicio)=$1`, [ano]),

      query(`SELECT saldo, poupanca, meta_poupanca FROM caixa_config LIMIT 1`),

      // Gelados (fixo)
      query(`SELECT COALESCE(SUM(gp.qtd_vendida * gs.preco), 0) AS total
             FROM gelados_producoes gp JOIN gelados_sabores gs ON gs.id = gp.sabor_id
             WHERE EXTRACT(MONTH FROM gp.data)=$1 AND EXTRACT(YEAR FROM gp.data)=$2`, [mes, ano]),
      query(`SELECT COALESCE(SUM(gp.qtd_vendida * sub.custo_unit), 0) AS total
             FROM gelados_producoes gp
             JOIN gelados_sabores gs ON gs.id = gp.sabor_id
             JOIN (SELECT sabor_id, COALESCE(SUM(qtd * preco_unit), 0) AS custo_unit FROM gelados_ingredientes GROUP BY sabor_id) sub ON sub.sabor_id = gp.sabor_id
             WHERE EXTRACT(MONTH FROM gp.data)=$1 AND EXTRACT(YEAR FROM gp.data)=$2`, [mes, ano]),
      // Doces (fixo)
      query(`SELECT COALESCE(SUM(dp.qtd_vendida * dr.preco), 0) AS total
             FROM doces_producoes dp JOIN doces_receitas dr ON dr.id = dp.receita_id
             WHERE EXTRACT(MONTH FROM dp.data)=$1 AND EXTRACT(YEAR FROM dp.data)=$2`, [mes, ano]),
      query(`SELECT COALESCE(SUM(dp.qtd_vendida * (sub.custo_total / NULLIF(dr.rendimento,0))), 0) AS total
             FROM doces_producoes dp JOIN doces_receitas dr ON dr.id = dp.receita_id
             JOIN (SELECT receita_id, COALESCE(SUM(qtd * preco_unit), 0) AS custo_total FROM doces_ingredientes GROUP BY receita_id) sub ON sub.receita_id = dp.receita_id
             WHERE EXTRACT(MONTH FROM dp.data)=$1 AND EXTRACT(YEAR FROM dp.data)=$2`, [mes, ano]),
      // Roupas (fixo)
      query(`SELECT COALESCE(SUM(rv.qtd * rv.preco), 0) AS total
             FROM roupas_vendas rv WHERE EXTRACT(MONTH FROM rv.data)=$1 AND EXTRACT(YEAR FROM rv.data)=$2`, [mes, ano]),
      query(`SELECT COALESCE(SUM(rv.qtd * rp.p_compra), 0) AS total
             FROM roupas_vendas rv JOIN roupas_produtos rp ON rp.id = rv.produto_id
             WHERE EXTRACT(MONTH FROM rv.data)=$1 AND EXTRACT(YEAR FROM rv.data)=$2`, [mes, ano]),
      // Creche (fixo)
      query(`SELECT COALESCE(SUM(mensalidade), 0) AS total FROM creche_criancas WHERE pago = TRUE AND activo = TRUE`),
      query(`SELECT COALESCE(SUM(valor), 0) AS total FROM creche_despesas
             WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`, [mes, ano]),
      // Motorizada (fixo)
      query(`SELECT COALESCE(SUM(valor), 0) AS total FROM moto_viagens
             WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`, [mes, ano]),
      query(`SELECT COALESCE(SUM(valor), 0) AS total FROM moto_custos
             WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`, [mes, ano]),

      // Cabeleireiro (fixo — sidebar_fixo=TRUE)
      query(`SELECT COALESCE(SUM(valor),0) AS r FROM cab_atendimentos WHERE estado='Concluído'`).catch(()=>zeroR),
      // Táxi (activável)
      has('taxi')
        ? query(`SELECT COALESCE(SUM(valor),0) AS r FROM taxi_corridas`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      has('taxi')
        ? query(`SELECT COALESCE(SUM(valor_dia*(fim::date-inicio::date)),0) AS r FROM taxi_alugueres WHERE pago=TRUE`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      has('taxi')
        ? query(`SELECT COALESCE(SUM(valor),0) AS r FROM taxi_custos`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      // Ginásio (activável)
      has('ginasio')
        ? query(`SELECT COALESCE(SUM(p.preco),0) AS r FROM gin_membros m JOIN gin_planos p ON p.id=m.plano_id WHERE m.pago=TRUE`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      // SPA (activável)
      has('spa')
        ? query(`SELECT COALESCE(SUM(valor),0) AS r FROM spa_sessoes WHERE estado='Concluído'`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      // Restauração (activável)
      has('restauracao')
        ? query(`SELECT COALESCE(SUM(total),0) AS r FROM rest_pedidos WHERE pago=TRUE`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      has('restauracao')
        ? query(`SELECT COALESCE(SUM(valor),0) AS r FROM rest_despesas`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      // Imóveis (fixo — sidebar_fixo=TRUE)
      query(`SELECT COALESCE(SUM(valor),0) AS r FROM imov_contratos WHERE estado='Activo'`).catch(()=>zeroR),
      // Lavandaria (activável)
      has('lavandaria')
        ? query(`SELECT COALESCE(SUM(total),0) AS r FROM lav_pedidos WHERE pago=TRUE`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      // Clínica (activável)
      has('clinica')
        ? query(`SELECT COALESCE(SUM(valor),0) AS r FROM clin_consultas WHERE pago=TRUE`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      // Escola Condução (activável)
      has('escola_cond')
        ? query(`SELECT COALESCE(SUM(total_pago),0) AS r FROM esc_alunos`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      // Segurança (activável)
      has('seguranca')
        ? query(`SELECT COALESCE(SUM(valor_mensal),0) AS r FROM seg_contratos WHERE estado='Activo'`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      // Mercearia (activável)
      has('mercearia')
        ? query(`SELECT COALESCE(SUM(total),0) AS r FROM merc_vendas`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      has('mercearia')
        ? query(`SELECT COALESCE(SUM(quantidade*preco_unit),0) AS r FROM merc_entradas_stock`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
    ]);

    const sal = salarios.rows[0];
    const salMes = parseFloat(sal.total_liquido || 0);

    const gR = parseFloat(gelR.rows[0].total),  gC = parseFloat(gelC.rows[0].total);
    const dR = parseFloat(docR.rows[0].total),  dC = parseFloat(docC.rows[0].total);
    const rR = parseFloat(roupR.rows[0].total), rC = parseFloat(roupC.rows[0].total);
    const cR = parseFloat(crecR.rows[0].total), cC = parseFloat(crecC.rows[0].total) + salMes;
    const mR = parseFloat(motoR.rows[0].total), mC = parseFloat(motoC.rows[0].total);

    const nCabR  = parseFloat(cabR.rows[0].r);
    const nTaxiR = parseFloat(taxiVR.rows[0].r) + parseFloat(taxiAR.rows[0].r);
    const nTaxiC = parseFloat(taxiCR.rows[0].r);
    const nGinR  = parseFloat(ginR.rows[0].r);
    const nSpaR  = parseFloat(spaR.rows[0].r);
    const nRestR = parseFloat(restR.rows[0].r);
    const nRestC = parseFloat(restCR.rows[0].r);
    const nImovR = parseFloat(imovR.rows[0].r);
    const nLavR  = parseFloat(lavR.rows[0].r);
    const nClinR = parseFloat(clinR.rows[0].r);
    const nEscR  = parseFloat(escR.rows[0].r);
    const nSegR  = parseFloat(segR.rows[0].r);
    const nMercR = parseFloat(mercR.rows[0].r);
    const nMercC = parseFloat(mercCR.rows[0].r);

    // Build porNegocio — only include active sidebar modules
    const porNegocio = [
      { nome: 'Gelados',    receita: gR, custo: gC, lucro: gR - gC },
      { nome: 'Doces',      receita: dR, custo: dC, lucro: dR - dC },
      { nome: 'Roupas',     receita: rR, custo: rC, lucro: rR - rC },
      { nome: 'Creche',     receita: cR, custo: cC, lucro: cR - cC },
      { nome: 'Motorizada', receita: mR, custo: mC, lucro: mR - mC },
      { nome: 'Cabeleireiro', receita: nCabR, custo: 0, lucro: nCabR },
      { nome: 'Imóveis',    receita: nImovR, custo: 0, lucro: nImovR },
      ...(has('taxi')        ? [{ nome: 'Táxi',            receita: nTaxiR, custo: nTaxiC, lucro: nTaxiR - nTaxiC }] : []),
      ...(has('ginasio')     ? [{ nome: 'Ginásio',         receita: nGinR,  custo: 0,      lucro: nGinR }] : []),
      ...(has('spa')         ? [{ nome: 'SPA',             receita: nSpaR,  custo: 0,      lucro: nSpaR }] : []),
      ...(has('restauracao') ? [{ nome: 'Restauração',     receita: nRestR, custo: nRestC, lucro: nRestR - nRestC }] : []),
      ...(has('lavandaria')  ? [{ nome: 'Lavandaria',      receita: nLavR,  custo: 0,      lucro: nLavR }] : []),
      ...(has('clinica')     ? [{ nome: 'Clínica',         receita: nClinR, custo: 0,      lucro: nClinR }] : []),
      ...(has('escola_cond') ? [{ nome: 'Escola Condução', receita: nEscR,  custo: 0,      lucro: nEscR }] : []),
      ...(has('seguranca')   ? [{ nome: 'Segurança',       receita: nSegR,  custo: 0,      lucro: nSegR }] : []),
      ...(has('mercearia')   ? [{ nome: 'Mercearia',       receita: nMercR, custo: nMercC, lucro: nMercR - nMercC }] : []),
    ];

    const totalR = porNegocio.reduce((s, n) => s + n.receita, 0);
    const totalC = porNegocio.reduce((s, n) => s + n.custo,   0);

    res.json({
      mes, ano,
      kpis: {
        receitasTotais:       totalR,
        custosTotais:         totalC,
        lucroLiquido:         totalR - totalC,
        totalSalarios:        salMes,
        impostosPendentes:    parseFloat(impostosR.rows[0].valor_pendente || 0),
        impostosPendentesQtd: parseInt(impostosR.rows[0].pendentes || 0),
      },
      porNegocio,
      salarios:     sal,
      impostos:     impostosR.rows[0],
      funcionarios: funcionariosR.rows[0],
      ferias:       feriasR.rows[0],
      caixa:        caixaR.rows[0] || { saldo: 0, poupanca: 0, meta_poupanca: 1000000 },
    });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;
===
const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard
router.get('/', autenticar, async (req, res) => {
  try {
    const mes = parseInt(req.query.mes) || new Date().getMonth() + 1;
    const ano = parseInt(req.query.ano) || new Date().getFullYear();

    // Determine which modules are active in sidebar
    const { rows: negRows } = await query(
      `SELECT tipo_actividade FROM negocios
       WHERE activo = TRUE AND (sidebar_fixo = TRUE OR sidebar_activo = TRUE)`
    ).catch(() => ({ rows: [] }));
    const tiposActivos = new Set(negRows.map(r => r.tipo_actividade));

    const has = (tipo) => tiposActivos.has(tipo);
    const zeroR = { rows: [{ r: 0 }] };

    const [salarios, impostosR, funcionariosR, feriasR, caixaR,
           gelR, gelC, docR, docC, roupR, roupC, crecR, crecC, motoR, motoC,
           cabR, taxiVR, taxiAR, taxiCR, ginR, spaR, restR, restCR,
           imovR, imovCom, lavR, clinR, escR, segR, mercR, mercCR, marR, marC] = await Promise.all([
      query(`SELECT
               COUNT(*)                              AS num_funcionarios,
               COALESCE(SUM(salario_bruto),    0)   AS total_bruto,
               COALESCE(SUM(salario_liquido),  0)   AS total_liquido,
               COALESCE(SUM(irt_calculado),    0)   AS total_irt,
               COALESCE(SUM(inss_trabalhador), 0)   AS total_inss_trab,
               COALESCE(SUM(inss_empresa),     0)   AS total_inss_emp,
               COALESCE(SUM(total_agt),        0)   AS total_agt,
               COUNT(CASE WHEN pago     THEN 1 END) AS pagos,
               COUNT(CASE WHEN NOT pago THEN 1 END) AS pendentes
             FROM pagamentos_salariais WHERE mes=$1 AND ano=$2`, [mes, ano]),

      query(`SELECT
               COUNT(*)                                             AS total,
               COUNT(CASE WHEN pago THEN 1 END)                    AS pagos,
               COUNT(CASE WHEN NOT pago THEN 1 END)                AS pendentes,
               COALESCE(SUM(CASE WHEN NOT pago THEN valor END), 0) AS valor_pendente
             FROM impostos WHERE EXTRACT(YEAR FROM data_vencimento)=$1`, [ano]),

      query(`SELECT COUNT(*) AS total, COUNT(CASE WHEN activo THEN 1 END) AS activos
             FROM funcionarios`),

      query(`SELECT COUNT(*) AS total,
               COUNT(CASE WHEN estado='Pendente'  THEN 1 END) AS pendentes,
               COUNT(CASE WHEN estado='Aprovado'  THEN 1 END) AS aprovadas,
               COUNT(CASE WHEN estado='Rejeitado' THEN 1 END) AS rejeitadas
             FROM ferias WHERE EXTRACT(YEAR FROM data_inicio)=$1`, [ano]),

      query(`SELECT saldo, poupanca, meta_poupanca FROM caixa_config LIMIT 1`),

      // Gelados (fixo)
      query(`SELECT COALESCE(SUM(gp.qtd_vendida * gs.preco), 0) AS total
             FROM gelados_producoes gp JOIN gelados_sabores gs ON gs.id = gp.sabor_id
             WHERE EXTRACT(MONTH FROM gp.data)=$1 AND EXTRACT(YEAR FROM gp.data)=$2`, [mes, ano]),
      query(`SELECT COALESCE(SUM(gp.qtd_vendida * sub.custo_unit), 0) AS total
             FROM gelados_producoes gp
             JOIN gelados_sabores gs ON gs.id = gp.sabor_id
             JOIN (SELECT sabor_id, COALESCE(SUM(qtd * preco_unit), 0) AS custo_unit FROM gelados_ingredientes GROUP BY sabor_id) sub ON sub.sabor_id = gp.sabor_id
             WHERE EXTRACT(MONTH FROM gp.data)=$1 AND EXTRACT(YEAR FROM gp.data)=$2`, [mes, ano]),
      // Doces (fixo)
      query(`SELECT COALESCE(SUM(dp.qtd_vendida * dr.preco), 0) AS total
             FROM doces_producoes dp JOIN doces_receitas dr ON dr.id = dp.receita_id
             WHERE EXTRACT(MONTH FROM dp.data)=$1 AND EXTRACT(YEAR FROM dp.data)=$2`, [mes, ano]),
      query(`SELECT COALESCE(SUM(dp.qtd_vendida * (sub.custo_total / NULLIF(dr.rendimento,0))), 0) AS total
             FROM doces_producoes dp JOIN doces_receitas dr ON dr.id = dp.receita_id
             JOIN (SELECT receita_id, COALESCE(SUM(qtd * preco_unit), 0) AS custo_total FROM doces_ingredientes GROUP BY receita_id) sub ON sub.receita_id = dp.receita_id
             WHERE EXTRACT(MONTH FROM dp.data)=$1 AND EXTRACT(YEAR FROM dp.data)=$2`, [mes, ano]),
      // Roupas (fixo)
      query(`SELECT COALESCE(SUM(rv.qtd * rv.preco), 0) AS total
             FROM roupas_vendas rv WHERE EXTRACT(MONTH FROM rv.data)=$1 AND EXTRACT(YEAR FROM rv.data)=$2`, [mes, ano]),
      query(`SELECT COALESCE(SUM(rv.qtd * rp.p_compra), 0) AS total
             FROM roupas_vendas rv JOIN roupas_produtos rp ON rp.id = rv.produto_id
             WHERE EXTRACT(MONTH FROM rv.data)=$1 AND EXTRACT(YEAR FROM rv.data)=$2`, [mes, ano]),
      // Creche (fixo)
      query(`SELECT COALESCE(SUM(mensalidade), 0) AS total FROM creche_criancas WHERE pago = TRUE AND activo = TRUE`),
      query(`SELECT COALESCE(SUM(valor), 0) AS total FROM creche_despesas
             WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`, [mes, ano]),
      // Motorizada (fixo)
      query(`SELECT COALESCE(SUM(valor), 0) AS total FROM moto_viagens
             WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`, [mes, ano]),
      query(`SELECT COALESCE(SUM(valor), 0) AS total FROM moto_custos
             WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`, [mes, ano]),

      // Cabeleireiro (fixo — sidebar_fixo=TRUE)
      query(`SELECT COALESCE(SUM(valor),0) AS r FROM cab_atendimentos WHERE estado='Concluído'`).catch(()=>zeroR),
      // Táxi (activável)
      has('taxi')
        ? query(`SELECT COALESCE(SUM(valor),0) AS r FROM taxi_corridas`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      has('taxi')
        ? query(`SELECT COALESCE(SUM(valor_dia*(fim::date-inicio::date)),0) AS r FROM taxi_alugueres WHERE pago=TRUE`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      has('taxi')
        ? query(`SELECT COALESCE(SUM(valor),0) AS r FROM taxi_custos`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      // Ginásio (activável)
      has('ginasio')
        ? query(`SELECT COALESCE(SUM(p.preco),0) AS r FROM gin_membros m JOIN gin_planos p ON p.id=m.plano_id WHERE m.pago=TRUE`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      // SPA (activável)
      has('spa')
        ? query(`SELECT COALESCE(SUM(valor),0) AS r FROM spa_sessoes WHERE estado='Concluído'`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      // Restauração (activável)
      has('restauracao')
        ? query(`SELECT COALESCE(SUM(total),0) AS r FROM rest_pedidos WHERE pago=TRUE`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      has('restauracao')
        ? query(`SELECT COALESCE(SUM(valor),0) AS r FROM rest_despesas`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      // Imóveis (fixo — sidebar_fixo=TRUE)
      query(`SELECT COALESCE(SUM(valor),0) AS r FROM imov_contratos WHERE estado='Activo'`).catch(()=>zeroR),
      query(`SELECT COALESCE(SUM(comissao_valor),0) AS r FROM imov_intermediacoes WHERE estado='Fechado' AND EXTRACT(MONTH FROM data_fecho)=$1 AND EXTRACT(YEAR FROM data_fecho)=$2`, [mes, ano]).catch(()=>zeroR),
      // Lavandaria (activável)
      has('lavandaria')
        ? query(`SELECT COALESCE(SUM(total),0) AS r FROM lav_pedidos WHERE pago=TRUE`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      // Clínica (activável)
      has('clinica')
        ? query(`SELECT COALESCE(SUM(valor),0) AS r FROM clin_consultas WHERE pago=TRUE`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      // Escola Condução (activável)
      has('escola_cond')
        ? query(`SELECT COALESCE(SUM(total_pago),0) AS r FROM esc_alunos`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      // Segurança (activável)
      has('seguranca')
        ? query(`SELECT COALESCE(SUM(valor_mensal),0) AS r FROM seg_contratos WHERE estado='Activo'`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      // Mercearia (activável)
      has('mercearia')
        ? query(`SELECT COALESCE(SUM(total),0) AS r FROM merc_vendas`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      has('mercearia')
        ? query(`SELECT COALESCE(SUM(quantidade*preco_unit),0) AS r FROM merc_entradas_stock`).catch(()=>zeroR)
        : Promise.resolve(zeroR),
      // Marmitas (fixo)
      query(`SELECT COALESCE(SUM(mv.receita+COALESCE(mv.taxa_entrega,0)),0) AS r FROM mar_vendas mv WHERE EXTRACT(MONTH FROM mv.data)=$1 AND EXTRACT(YEAR FROM mv.data)=$2`, [mes, ano]).catch(()=>zeroR),
      query(`SELECT COALESCE(SUM(mc.preco_total),0) AS r FROM mar_compras mc WHERE EXTRACT(MONTH FROM mc.data)=$1 AND EXTRACT(YEAR FROM mc.data)=$2`, [mes, ano]).catch(()=>zeroR),
    ]);

    const sal = salarios.rows[0];
    const salMes = parseFloat(sal.total_liquido || 0);

    const gR = parseFloat(gelR.rows[0].total),  gC = parseFloat(gelC.rows[0].total);
    const dR = parseFloat(docR.rows[0].total),  dC = parseFloat(docC.rows[0].total);
    const rR = parseFloat(roupR.rows[0].total), rC = parseFloat(roupC.rows[0].total);
    const cR = parseFloat(crecR.rows[0].total), cC = parseFloat(crecC.rows[0].total) + salMes;
    const mR = parseFloat(motoR.rows[0].total), mC = parseFloat(motoC.rows[0].total);

    const nCabR  = parseFloat(cabR.rows[0].r);
    const nTaxiR = parseFloat(taxiVR.rows[0].r) + parseFloat(taxiAR.rows[0].r);
    const nTaxiC = parseFloat(taxiCR.rows[0].r);
    const nGinR  = parseFloat(ginR.rows[0].r);
    const nSpaR  = parseFloat(spaR.rows[0].r);
    const nRestR = parseFloat(restR.rows[0].r);
    const nRestC = parseFloat(restCR.rows[0].r);
    const nImovR = parseFloat(imovR.rows[0].r) + parseFloat(imovCom.rows[0].r);
    const nLavR  = parseFloat(lavR.rows[0].r);
    const nClinR = parseFloat(clinR.rows[0].r);
    const nEscR  = parseFloat(escR.rows[0].r);
    const nSegR  = parseFloat(segR.rows[0].r);
    const nMercR = parseFloat(mercR.rows[0].r);
    const nMercC = parseFloat(mercCR.rows[0].r);
    const nMarR  = parseFloat(marR.rows[0].r);
    const nMarC  = parseFloat(marC.rows[0].r);

    // Build porNegocio — only include active sidebar modules
    const porNegocio = [
      { nome: 'Gelados',    receita: gR, custo: gC, lucro: gR - gC },
      { nome: 'Doces',      receita: dR, custo: dC, lucro: dR - dC },
      { nome: 'Roupas',     receita: rR, custo: rC, lucro: rR - rC },
      { nome: 'Creche',     receita: cR, custo: cC, lucro: cR - cC },
      { nome: 'Motorizada', receita: mR, custo: mC, lucro: mR - mC },
      { nome: 'Cabeleireiro', receita: nCabR, custo: 0, lucro: nCabR },
      { nome: 'Imóveis',    receita: nImovR, custo: 0, lucro: nImovR },
      { nome: 'Marmitas / Comida', receita: nMarR, custo: nMarC, lucro: nMarR - nMarC },
      ...(has('taxi')        ? [{ nome: 'Táxi',            receita: nTaxiR, custo: nTaxiC, lucro: nTaxiR - nTaxiC }] : []),
      ...(has('ginasio')     ? [{ nome: 'Ginásio',         receita: nGinR,  custo: 0,      lucro: nGinR }] : []),
      ...(has('spa')         ? [{ nome: 'SPA',             receita: nSpaR,  custo: 0,      lucro: nSpaR }] : []),
      ...(has('restauracao') ? [{ nome: 'Restauração',     receita: nRestR, custo: nRestC, lucro: nRestR - nRestC }] : []),
      ...(has('lavandaria')  ? [{ nome: 'Lavandaria',      receita: nLavR,  custo: 0,      lucro: nLavR }] : []),
      ...(has('clinica')     ? [{ nome: 'Clínica',         receita: nClinR, custo: 0,      lucro: nClinR }] : []),
      ...(has('escola_cond') ? [{ nome: 'Escola Condução', receita: nEscR,  custo: 0,      lucro: nEscR }] : []),
      ...(has('seguranca')   ? [{ nome: 'Segurança',       receita: nSegR,  custo: 0,      lucro: nSegR }] : []),
      ...(has('mercearia')   ? [{ nome: 'Mercearia',       receita: nMercR, custo: nMercC, lucro: nMercR - nMercC }] : []),
    ];

    const totalR = porNegocio.reduce((s, n) => s + n.receita, 0);
    const totalC = porNegocio.reduce((s, n) => s + n.custo,   0);

    res.json({
      mes, ano,
      kpis: {
        receitasTotais:       totalR,
        custosTotais:         totalC,
        lucroLiquido:         totalR - totalC,
        totalSalarios:        salMes,
        impostosPendentes:    parseFloat(impostosR.rows[0].valor_pendente || 0),
        impostosPendentesQtd: parseInt(impostosR.rows[0].pendentes || 0),
      },
      porNegocio,
      salarios:     sal,
      impostos:     impostosR.rows[0],
      funcionarios: funcionariosR.rows[0],
      ferias:       feriasR.rows[0],
      caixa:        caixaR.rows[0] || { saldo: 0, poupanca: 0, meta_poupanca: 1000000 },
    });
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;
```

```diff:relatorios.js
const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

// GET /api/relatorios/dashboard
router.get('/dashboard', autenticar, async (req, res) => {
  try {
    const gelR = await query(`SELECT COALESCE(SUM(gp.qtd_vendida * gs.preco), 0) AS total FROM gelados_producoes gp JOIN gelados_sabores gs ON gs.id = gp.sabor_id WHERE gs.activo = TRUE`);
    const gelC = await query(`SELECT COALESCE(SUM(gp.qtd_vendida * sub.custo_unit), 0) AS total FROM gelados_producoes gp JOIN gelados_sabores gs ON gs.id = gp.sabor_id JOIN (SELECT sabor_id, COALESCE(SUM(qtd * preco_unit), 0) AS custo_unit FROM gelados_ingredientes GROUP BY sabor_id) sub ON sub.sabor_id = gp.sabor_id WHERE gs.activo = TRUE`);
    const docR = await query(`SELECT COALESCE(SUM(dp.qtd_vendida * dr.preco), 0) AS total FROM doces_producoes dp JOIN doces_receitas dr ON dr.id = dp.receita_id WHERE dr.activo = TRUE`);
    const docC = await query(`SELECT COALESCE(SUM(dp.qtd_vendida * (sub.custo_total / NULLIF(dr.rendimento,0))), 0) AS total FROM doces_producoes dp JOIN doces_receitas dr ON dr.id = dp.receita_id JOIN (SELECT receita_id, COALESCE(SUM(qtd * preco_unit), 0) AS custo_total FROM doces_ingredientes GROUP BY receita_id) sub ON sub.receita_id = dp.receita_id WHERE dr.activo = TRUE`);
    const roupR = await query(`SELECT COALESCE(SUM(rv.qtd * rv.preco), 0) AS total FROM roupas_vendas rv`);
    const roupC = await query(`SELECT COALESCE(SUM(rv.qtd * rp.p_compra), 0) AS total FROM roupas_vendas rv JOIN roupas_produtos rp ON rp.id = rv.produto_id`);
    const crecR = await query(`SELECT COALESCE(SUM(mensalidade), 0) AS total FROM creche_criancas WHERE pago = TRUE AND activo = TRUE`);
    const crecC = await query(`SELECT COALESCE(SUM(valor), 0) AS total FROM creche_despesas`);
    const salMes = await query(`SELECT COALESCE(SUM(salario_liquido), 0) AS total FROM pagamentos_salariais WHERE pago = TRUE AND mes = EXTRACT(MONTH FROM NOW())::INT AND ano = EXTRACT(YEAR FROM NOW())::INT`);
    const motoV = await query(`SELECT COALESCE(SUM(valor), 0) AS total FROM moto_viagens`);
    const motoA = await query(`SELECT COALESCE(SUM(valor_dia * GREATEST(1, (data_fim - data_inicio))), 0) AS total FROM moto_alugueres WHERE pago = TRUE`);
    const motoC = await query(`SELECT COALESCE(SUM(valor), 0) AS total FROM moto_custos`);
    const totalSal = await query(`SELECT COALESCE(SUM(salario_liquido), 0) AS total FROM pagamentos_salariais WHERE mes = EXTRACT(MONTH FROM NOW())::INT AND ano = EXTRACT(YEAR FROM NOW())::INT`);
    const impPend = await query(`SELECT COALESCE(SUM(valor), 0) AS total, COUNT(*) AS qtd FROM impostos WHERE pago = FALSE`);
    const caixa = await query('SELECT saldo, poupanca, meta_poupanca FROM caixa_config LIMIT 1');

    const gR = parseFloat(gelR.rows[0].total), gC = parseFloat(gelC.rows[0].total);
    const dR = parseFloat(docR.rows[0].total), dC = parseFloat(docC.rows[0].total);
    const rR = parseFloat(roupR.rows[0].total), rC = parseFloat(roupC.rows[0].total);
    const cR = parseFloat(crecR.rows[0].total), cC = parseFloat(crecC.rows[0].total) + parseFloat(salMes.rows[0].total);
    const mR = parseFloat(motoV.rows[0].total) + parseFloat(motoA.rows[0].total), mCost = parseFloat(motoC.rows[0].total);
    const totalR = gR + dR + rR + cR + mR;
    const totalC = gC + dC + rC + cC + mCost;

    res.json({
      kpis: {
        receitasTotais: totalR, custosTotais: totalC, lucroLiquido: totalR - totalC,
        totalSalarios: parseFloat(totalSal.rows[0].total),
        impostosPendentes: parseFloat(impPend.rows[0].total),
        impostosPendentesQtd: parseInt(impPend.rows[0].qtd),
      },
      porNegocio: [
        { nome: 'Gelados',    receita: gR, custo: gC, lucro: gR - gC },
        { nome: 'Doces',      receita: dR, custo: dC, lucro: dR - dC },
        { nome: 'Roupas',     receita: rR, custo: rC, lucro: rR - rC },
        { nome: 'Creche',     receita: cR, custo: cC, lucro: cR - cC },
        { nome: 'Motorizada', receita: mR, custo: mCost, lucro: mR - mCost },
      ],
      caixa: caixa.rows[0] || { saldo: 0, poupanca: 0, meta_poupanca: 1000000 },
    });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// GET /api/relatorios/mensal
router.get('/mensal', autenticar, async (req, res) => {
  try {
    const mes = parseInt(req.query.mes) || new Date().getMonth() + 1;
    const ano = parseInt(req.query.ano) || new Date().getFullYear();

    const { rows: negsActivos } = await query(`SELECT id,nome,tipo_actividade FROM negocios WHERE activo=TRUE AND (sidebar_fixo=TRUE OR sidebar_activo=TRUE) ORDER BY id`);
    const tipos = new Set(negsActivos.map(n => n.tipo_actividade));
    const ativo = t => tipos.has(t);

    // Negócios fixos — sempre presentes
    const [gel, gelC, docR, docC, roupR, roupC, crecR, crecC, crecS, motoV, motoA, motoC, cabR, imovR, imovCom, marR, marC, sal] = await Promise.all([
      query(`SELECT COALESCE(SUM(gp.qtd_vendida*gs.preco),0) AS r FROM gelados_producoes gp JOIN gelados_sabores gs ON gs.id=gp.sabor_id WHERE gs.activo=TRUE AND EXTRACT(MONTH FROM gp.data)=$1 AND EXTRACT(YEAR FROM gp.data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(gp.qtd_vendida*sub.cu),0) AS r FROM gelados_producoes gp JOIN gelados_sabores gs ON gs.id=gp.sabor_id AND gs.activo=TRUE JOIN (SELECT sabor_id,COALESCE(SUM(qtd*preco_unit),0) AS cu FROM gelados_ingredientes GROUP BY sabor_id) sub ON sub.sabor_id=gp.sabor_id WHERE EXTRACT(MONTH FROM gp.data)=$1 AND EXTRACT(YEAR FROM gp.data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(dp.qtd_vendida*dr.preco),0) AS r FROM doces_producoes dp JOIN doces_receitas dr ON dr.id=dp.receita_id WHERE dr.activo=TRUE AND EXTRACT(MONTH FROM dp.data)=$1 AND EXTRACT(YEAR FROM dp.data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(dp.qtd_vendida*(sub.ct/NULLIF(dr.rendimento,0))),0) AS r FROM doces_producoes dp JOIN doces_receitas dr ON dr.id=dp.receita_id AND dr.activo=TRUE JOIN (SELECT receita_id,COALESCE(SUM(qtd*preco_unit),0) AS ct FROM doces_ingredientes GROUP BY receita_id) sub ON sub.receita_id=dp.receita_id WHERE EXTRACT(MONTH FROM dp.data)=$1 AND EXTRACT(YEAR FROM dp.data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(rv.qtd*rv.preco),0) AS r FROM roupas_vendas rv WHERE EXTRACT(MONTH FROM rv.data)=$1 AND EXTRACT(YEAR FROM rv.data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(rv.qtd*rp.p_compra),0) AS r FROM roupas_vendas rv JOIN roupas_produtos rp ON rp.id=rv.produto_id WHERE EXTRACT(MONTH FROM rv.data)=$1 AND EXTRACT(YEAR FROM rv.data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(mensalidade),0) AS r FROM creche_criancas WHERE pago=TRUE AND activo=TRUE`),
      query(`SELECT COALESCE(SUM(valor),0) AS r FROM creche_despesas WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(salario_liquido),0) AS r FROM pagamentos_salariais WHERE mes=$1 AND ano=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(valor),0) AS r FROM moto_viagens WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(valor_dia*(data_fim-data_inicio)),0) AS r FROM moto_alugueres WHERE pago=TRUE AND EXTRACT(MONTH FROM data_inicio)=$1 AND EXTRACT(YEAR FROM data_inicio)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(valor),0) AS r FROM moto_custos WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(valor),0) AS r FROM cab_atendimentos WHERE estado='Concluído' AND EXTRACT(MONTH FROM data_hora)=$1 AND EXTRACT(YEAR FROM data_hora)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(valor),0) AS r FROM imov_contratos WHERE estado='Activo'`),
      query(`SELECT COALESCE(SUM(comissao_valor),0) AS r FROM imov_intermediacoes WHERE estado='Fechado' AND EXTRACT(MONTH FROM data_fecho)=$1 AND EXTRACT(YEAR FROM data_fecho)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(mv.receita+COALESCE(mv.taxa_entrega,0)),0) AS r FROM mar_vendas mv WHERE EXTRACT(MONTH FROM mv.data)=$1 AND EXTRACT(YEAR FROM mv.data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(mc.preco_total),0) AS r FROM mar_compras mc WHERE EXTRACT(MONTH FROM mc.data)=$1 AND EXTRACT(YEAR FROM mc.data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(salario_liquido),0) AS total_liquido,COALESCE(SUM(irt_calculado),0) AS total_irt,COALESCE(SUM(total_agt),0) AS total_agt,COALESCE(SUM(inss_empresa),0) AS total_inss_emp FROM pagamentos_salariais WHERE mes=$1 AND ano=$2`,[mes,ano]),
    ]);

    const q = r => parseFloat(r.rows[0].r || 0);
    const crecCC = q(crecC) + q(crecS);
    const motoRR = q(motoV) + q(motoA);
    const imovRR = q(imovR) + q(imovCom);

    const biz = [
      { nome:'Gelado Gourmet',        receita:q(gel),   custo:q(gelC)  },
      { nome:'Doces e Salgados',      receita:q(docR),  custo:q(docC)  },
      { nome:'Venda de Roupas',       receita:q(roupR), custo:q(roupC) },
      { nome:'Creche AngoKids',       receita:q(crecR), custo:crecCC   },
      { nome:'Serv. Motorizada',      receita:motoRR,   custo:q(motoC) },
      { nome:'Salão de Cabeleireiro', receita:q(cabR),  custo:0        },
      { nome:'Imóveis',               receita:imovRR,   custo:0        },
      { nome:'Marmitas / Comida',     receita:q(marR),  custo:q(marC)  },
    ];

    // Negócios activáveis condicionais
    const condQ = async (sql, params) => { try { const r = await query(sql, params); return parseFloat(r.rows[0].r || 0); } catch { return 0; } };
    if (ativo('taxi'))        biz.push({ nome:'Serv. Táxi',       receita: await condQ(`SELECT COALESCE(SUM(valor),0) AS r FROM taxi_corridas WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`,[mes,ano]), custo:0 });
    if (ativo('ginasio'))     biz.push({ nome:'Ginásio',           receita: await condQ(`SELECT COALESCE(SUM(p.preco),0) AS r FROM gin_membros m JOIN gin_planos p ON p.id=m.plano_id WHERE m.pago=TRUE AND EXTRACT(MONTH FROM m.data_inicio)=$1 AND EXTRACT(YEAR FROM m.data_inicio)=$2`,[mes,ano]), custo:0 });
    if (ativo('spa'))         biz.push({ nome:'SPA / Estética',    receita: await condQ(`SELECT COALESCE(SUM(valor),0) AS r FROM spa_sessoes WHERE estado='Concluído' AND EXTRACT(MONTH FROM data_hora)=$1 AND EXTRACT(YEAR FROM data_hora)=$2`,[mes,ano]), custo:0 });
    if (ativo('restauracao')) biz.push({ nome:'Restauração',       receita: await condQ(`SELECT COALESCE(SUM(total),0) AS r FROM rest_pedidos WHERE pago=TRUE AND EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`,[mes,ano]), custo:0 });
    if (ativo('lavandaria'))  biz.push({ nome:'Lavandaria',        receita: await condQ(`SELECT COALESCE(SUM(total),0) AS r FROM lav_pedidos WHERE pago=TRUE AND EXTRACT(MONTH FROM data_entrada)=$1 AND EXTRACT(YEAR FROM data_entrada)=$2`,[mes,ano]), custo:0 });
    if (ativo('clinica'))     biz.push({ nome:'Clínica',           receita: await condQ(`SELECT COALESCE(SUM(valor),0) AS r FROM clin_consultas WHERE pago=TRUE AND EXTRACT(MONTH FROM data_hora)=$1 AND EXTRACT(YEAR FROM data_hora)=$2`,[mes,ano]), custo:0 });
    if (ativo('seguranca'))   biz.push({ nome:'Segurança Privada', receita: await condQ(`SELECT COALESCE(SUM(valor_mensal),0) AS r FROM seg_contratos WHERE estado='Activo'`,[]), custo:0 });
    if (ativo('mercearia'))   biz.push({ nome:'Mercearia',         receita: await condQ(`SELECT COALESCE(SUM(total),0) AS r FROM merc_vendas WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`,[mes,ano]), custo:0 });

    const finalBiz = biz.map(b => ({ ...b, lucro: b.receita - b.custo }));
    const totalR = finalBiz.reduce((a, b) => a + b.receita, 0);
    const totalC = finalBiz.reduce((a, b) => a + b.custo, 0);
    const salMes = parseFloat(sal.rows[0].total_liquido || 0);

    res.json({
      mes, ano,
      kpis: { receitas_totais: totalR, custos_totais: totalC, lucro_liquido: totalR - totalC, salarios_mes: salMes, irt_mes: parseFloat(sal.rows[0].total_irt||0), total_agt: parseFloat(sal.rows[0].total_agt||0) },
      por_negocio: finalBiz,
      negocios_activos: negsActivos.length,
    });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// GET /api/relatorios/rh/folha?mes=&ano=
router.get('/rh/folha', autenticar, async (req, res) => {
  const { mes, ano } = req.query;
  try {
    let sql = `
      SELECT ps.*, f.nome AS funcionario_nome, f.cargo, f.tipo_contrato,
             n.nome AS negocio_nome
      FROM pagamentos_salariais ps
      JOIN funcionarios f ON f.id = ps.funcionario_id
      LEFT JOIN negocios n ON n.id = ps.negocio_id
      WHERE 1=1
    `;
    const params = [];
    if (mes) { params.push(mes); sql += ` AND ps.mes = $${params.length}`; }
    if (ano) { params.push(ano); sql += ` AND ps.ano = $${params.length}`; }
    sql += ' ORDER BY f.nome ASC';
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/relatorios/rh/custo-mensal
router.get('/rh/custo-mensal', autenticar, async (req, res) => {
  try {
    const { rows } = await query(`
      SELECT mes, ano,
             COUNT(*) AS num_funcionarios,
             SUM(salario_bruto) AS total_bruto,
             SUM(irt_calculado) AS total_irt,
             SUM(salario_liquido) AS total_liquido,
             SUM(CASE WHEN pago THEN salario_liquido ELSE 0 END) AS total_pago
      FROM pagamentos_salariais
      GROUP BY mes, ano
      ORDER BY ano DESC, mes DESC
      LIMIT 12
    `);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;
===
const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');

const router = express.Router();

// GET /api/relatorios/dashboard
router.get('/dashboard', autenticar, async (req, res) => {
  try {
    const gelR = await query(`SELECT COALESCE(SUM(gp.qtd_vendida * gs.preco), 0) AS total FROM gelados_producoes gp JOIN gelados_sabores gs ON gs.id = gp.sabor_id WHERE gs.activo = TRUE`);
    const gelC = await query(`SELECT COALESCE(SUM(gp.qtd_vendida * sub.custo_unit), 0) AS total FROM gelados_producoes gp JOIN gelados_sabores gs ON gs.id = gp.sabor_id JOIN (SELECT sabor_id, COALESCE(SUM(qtd * preco_unit), 0) AS custo_unit FROM gelados_ingredientes GROUP BY sabor_id) sub ON sub.sabor_id = gp.sabor_id WHERE gs.activo = TRUE`);
    const docR = await query(`SELECT COALESCE(SUM(dp.qtd_vendida * dr.preco), 0) AS total FROM doces_producoes dp JOIN doces_receitas dr ON dr.id = dp.receita_id WHERE dr.activo = TRUE`);
    const docC = await query(`SELECT COALESCE(SUM(dp.qtd_vendida * (sub.custo_total / NULLIF(dr.rendimento,0))), 0) AS total FROM doces_producoes dp JOIN doces_receitas dr ON dr.id = dp.receita_id JOIN (SELECT receita_id, COALESCE(SUM(qtd * preco_unit), 0) AS custo_total FROM doces_ingredientes GROUP BY receita_id) sub ON sub.receita_id = dp.receita_id WHERE dr.activo = TRUE`);
    const roupR = await query(`SELECT COALESCE(SUM(rv.qtd * rv.preco), 0) AS total FROM roupas_vendas rv`);
    const roupC = await query(`SELECT COALESCE(SUM(rv.qtd * rp.p_compra), 0) AS total FROM roupas_vendas rv JOIN roupas_produtos rp ON rp.id = rv.produto_id`);
    const crecR = await query(`SELECT COALESCE(SUM(mensalidade), 0) AS total FROM creche_criancas WHERE pago = TRUE AND activo = TRUE`);
    const crecC = await query(`SELECT COALESCE(SUM(valor), 0) AS total FROM creche_despesas`);
    const salMes = await query(`SELECT COALESCE(SUM(salario_liquido), 0) AS total FROM pagamentos_salariais WHERE pago = TRUE AND mes = EXTRACT(MONTH FROM NOW())::INT AND ano = EXTRACT(YEAR FROM NOW())::INT`);
    const motoV = await query(`SELECT COALESCE(SUM(valor), 0) AS total FROM moto_viagens`);
    const motoA = await query(`SELECT COALESCE(SUM(valor_dia * GREATEST(1, (data_fim - data_inicio))), 0) AS total FROM moto_alugueres WHERE pago = TRUE`);
    const motoC = await query(`SELECT COALESCE(SUM(valor), 0) AS total FROM moto_custos`);
    const totalSal = await query(`SELECT COALESCE(SUM(salario_liquido), 0) AS total FROM pagamentos_salariais WHERE mes = EXTRACT(MONTH FROM NOW())::INT AND ano = EXTRACT(YEAR FROM NOW())::INT`);
    const impPend = await query(`SELECT COALESCE(SUM(valor), 0) AS total, COUNT(*) AS qtd FROM impostos WHERE pago = FALSE`);
    const caixa = await query('SELECT saldo, poupanca, meta_poupanca FROM caixa_config LIMIT 1');
    const cabR = await query(`SELECT COALESCE(SUM(valor),0) AS total FROM cab_atendimentos WHERE estado='Concluído'`);
    const imovR = await query(`SELECT COALESCE(SUM(valor),0) AS total FROM imov_contratos WHERE estado='Activo'`);
    const imovCom = await query(`SELECT COALESCE(SUM(comissao_valor),0) AS total FROM imov_intermediacoes WHERE estado='Fechado'`);
    const marR = await query(`SELECT COALESCE(SUM(mv.receita+COALESCE(mv.taxa_entrega,0)),0) AS total FROM mar_vendas mv`);
    const marC = await query(`SELECT COALESCE(SUM(mc.preco_total),0) AS total FROM mar_compras mc`);

    const gR = parseFloat(gelR.rows[0].total), gC = parseFloat(gelC.rows[0].total);
    const dR = parseFloat(docR.rows[0].total), dC = parseFloat(docC.rows[0].total);
    const rR = parseFloat(roupR.rows[0].total), rC = parseFloat(roupC.rows[0].total);
    const cR = parseFloat(crecR.rows[0].total), cC = parseFloat(crecC.rows[0].total) + parseFloat(salMes.rows[0].total);
    const mR = parseFloat(motoV.rows[0].total) + parseFloat(motoA.rows[0].total), mCost = parseFloat(motoC.rows[0].total);
    const cCabR = parseFloat(cabR.rows[0].total);
    const cImovR = parseFloat(imovR.rows[0].total) + parseFloat(imovCom.rows[0].total);
    const cMarR = parseFloat(marR.rows[0].total), cMarC = parseFloat(marC.rows[0].total);
    const totalR = gR + dR + rR + cR + mR + cCabR + cImovR + cMarR;
    const totalC = gC + dC + rC + cC + mCost + cMarC;

    res.json({
      kpis: {
        receitasTotais: totalR, custosTotais: totalC, lucroLiquido: totalR - totalC,
        totalSalarios: parseFloat(totalSal.rows[0].total),
        impostosPendentes: parseFloat(impPend.rows[0].total),
        impostosPendentesQtd: parseInt(impPend.rows[0].qtd),
      },
      porNegocio: [
        { nome: 'Gelados',    receita: gR, custo: gC, lucro: gR - gC },
        { nome: 'Doces',      receita: dR, custo: dC, lucro: dR - dC },
        { nome: 'Roupas',     receita: rR, custo: rC, lucro: rR - rC },
        { nome: 'Creche',     receita: cR, custo: cC, lucro: cR - cC },
        { nome: 'Motorizada', receita: mR, custo: mCost, lucro: mR - mCost },
        { nome: 'Cabeleireiro', receita: cCabR, custo: 0, lucro: cCabR },
        { nome: 'Imóveis',    receita: cImovR, custo: 0, lucro: cImovR },
        { nome: 'Marmitas / Comida', receita: cMarR, custo: cMarC, lucro: cMarR - cMarC },
      ],
      caixa: caixa.rows[0] || { saldo: 0, poupanca: 0, meta_poupanca: 1000000 },
    });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// GET /api/relatorios/mensal
router.get('/mensal', autenticar, async (req, res) => {
  try {
    const mes = parseInt(req.query.mes) || new Date().getMonth() + 1;
    const ano = parseInt(req.query.ano) || new Date().getFullYear();

    const { rows: negsActivos } = await query(`SELECT id,nome,tipo_actividade FROM negocios WHERE activo=TRUE AND (sidebar_fixo=TRUE OR sidebar_activo=TRUE) ORDER BY id`);
    const tipos = new Set(negsActivos.map(n => n.tipo_actividade));
    const ativo = t => tipos.has(t);

    // Negócios fixos — sempre presentes
    const [gel, gelC, docR, docC, roupR, roupC, crecR, crecC, crecS, motoV, motoA, motoC, cabR, imovR, imovCom, marR, marC, sal] = await Promise.all([
      query(`SELECT COALESCE(SUM(gp.qtd_vendida*gs.preco),0) AS r FROM gelados_producoes gp JOIN gelados_sabores gs ON gs.id=gp.sabor_id WHERE gs.activo=TRUE AND EXTRACT(MONTH FROM gp.data)=$1 AND EXTRACT(YEAR FROM gp.data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(gp.qtd_vendida*sub.cu),0) AS r FROM gelados_producoes gp JOIN gelados_sabores gs ON gs.id=gp.sabor_id AND gs.activo=TRUE JOIN (SELECT sabor_id,COALESCE(SUM(qtd*preco_unit),0) AS cu FROM gelados_ingredientes GROUP BY sabor_id) sub ON sub.sabor_id=gp.sabor_id WHERE EXTRACT(MONTH FROM gp.data)=$1 AND EXTRACT(YEAR FROM gp.data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(dp.qtd_vendida*dr.preco),0) AS r FROM doces_producoes dp JOIN doces_receitas dr ON dr.id=dp.receita_id WHERE dr.activo=TRUE AND EXTRACT(MONTH FROM dp.data)=$1 AND EXTRACT(YEAR FROM dp.data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(dp.qtd_vendida*(sub.ct/NULLIF(dr.rendimento,0))),0) AS r FROM doces_producoes dp JOIN doces_receitas dr ON dr.id=dp.receita_id AND dr.activo=TRUE JOIN (SELECT receita_id,COALESCE(SUM(qtd*preco_unit),0) AS ct FROM doces_ingredientes GROUP BY receita_id) sub ON sub.receita_id=dp.receita_id WHERE EXTRACT(MONTH FROM dp.data)=$1 AND EXTRACT(YEAR FROM dp.data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(rv.qtd*rv.preco),0) AS r FROM roupas_vendas rv WHERE EXTRACT(MONTH FROM rv.data)=$1 AND EXTRACT(YEAR FROM rv.data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(rv.qtd*rp.p_compra),0) AS r FROM roupas_vendas rv JOIN roupas_produtos rp ON rp.id=rv.produto_id WHERE EXTRACT(MONTH FROM rv.data)=$1 AND EXTRACT(YEAR FROM rv.data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(mensalidade),0) AS r FROM creche_criancas WHERE pago=TRUE AND activo=TRUE`),
      query(`SELECT COALESCE(SUM(valor),0) AS r FROM creche_despesas WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(salario_liquido),0) AS r FROM pagamentos_salariais WHERE mes=$1 AND ano=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(valor),0) AS r FROM moto_viagens WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(valor_dia*(data_fim-data_inicio)),0) AS r FROM moto_alugueres WHERE pago=TRUE AND EXTRACT(MONTH FROM data_inicio)=$1 AND EXTRACT(YEAR FROM data_inicio)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(valor),0) AS r FROM moto_custos WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(valor),0) AS r FROM cab_atendimentos WHERE estado='Concluído' AND EXTRACT(MONTH FROM data_hora)=$1 AND EXTRACT(YEAR FROM data_hora)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(valor),0) AS r FROM imov_contratos WHERE estado='Activo'`),
      query(`SELECT COALESCE(SUM(comissao_valor),0) AS r FROM imov_intermediacoes WHERE estado='Fechado' AND EXTRACT(MONTH FROM data_fecho)=$1 AND EXTRACT(YEAR FROM data_fecho)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(mv.receita+COALESCE(mv.taxa_entrega,0)),0) AS r FROM mar_vendas mv WHERE EXTRACT(MONTH FROM mv.data)=$1 AND EXTRACT(YEAR FROM mv.data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(mc.preco_total),0) AS r FROM mar_compras mc WHERE EXTRACT(MONTH FROM mc.data)=$1 AND EXTRACT(YEAR FROM mc.data)=$2`,[mes,ano]),
      query(`SELECT COALESCE(SUM(salario_liquido),0) AS total_liquido,COALESCE(SUM(irt_calculado),0) AS total_irt,COALESCE(SUM(total_agt),0) AS total_agt,COALESCE(SUM(inss_empresa),0) AS total_inss_emp FROM pagamentos_salariais WHERE mes=$1 AND ano=$2`,[mes,ano]),
    ]);

    const q = r => parseFloat(r.rows[0].r || 0);
    const crecCC = q(crecC) + q(crecS);
    const motoRR = q(motoV) + q(motoA);
    const imovRR = q(imovR) + q(imovCom);

    const biz = [
      { nome:'Gelado Gourmet',        receita:q(gel),   custo:q(gelC)  },
      { nome:'Doces e Salgados',      receita:q(docR),  custo:q(docC)  },
      { nome:'Venda de Roupas',       receita:q(roupR), custo:q(roupC) },
      { nome:'Creche AngoKids',       receita:q(crecR), custo:crecCC   },
      { nome:'Serv. Motorizada',      receita:motoRR,   custo:q(motoC) },
      { nome:'Salão de Cabeleireiro', receita:q(cabR),  custo:0        },
      { nome:'Imóveis',               receita:imovRR,   custo:0        },
      { nome:'Marmitas / Comida',     receita:q(marR),  custo:q(marC)  },
    ];

    // Negócios activáveis condicionais
    const condQ = async (sql, params) => { try { const r = await query(sql, params); return parseFloat(r.rows[0].r || 0); } catch { return 0; } };
    if (ativo('taxi'))        biz.push({ nome:'Serv. Táxi',       receita: await condQ(`SELECT COALESCE(SUM(valor),0) AS r FROM taxi_corridas WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`,[mes,ano]), custo:0 });
    if (ativo('ginasio'))     biz.push({ nome:'Ginásio',           receita: await condQ(`SELECT COALESCE(SUM(p.preco),0) AS r FROM gin_membros m JOIN gin_planos p ON p.id=m.plano_id WHERE m.pago=TRUE AND EXTRACT(MONTH FROM m.data_inicio)=$1 AND EXTRACT(YEAR FROM m.data_inicio)=$2`,[mes,ano]), custo:0 });
    if (ativo('spa'))         biz.push({ nome:'SPA / Estética',    receita: await condQ(`SELECT COALESCE(SUM(valor),0) AS r FROM spa_sessoes WHERE estado='Concluído' AND EXTRACT(MONTH FROM data_hora)=$1 AND EXTRACT(YEAR FROM data_hora)=$2`,[mes,ano]), custo:0 });
    if (ativo('restauracao')) biz.push({ nome:'Restauração',       receita: await condQ(`SELECT COALESCE(SUM(total),0) AS r FROM rest_pedidos WHERE pago=TRUE AND EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`,[mes,ano]), custo:0 });
    if (ativo('lavandaria'))  biz.push({ nome:'Lavandaria',        receita: await condQ(`SELECT COALESCE(SUM(total),0) AS r FROM lav_pedidos WHERE pago=TRUE AND EXTRACT(MONTH FROM data_entrada)=$1 AND EXTRACT(YEAR FROM data_entrada)=$2`,[mes,ano]), custo:0 });
    if (ativo('clinica'))     biz.push({ nome:'Clínica',           receita: await condQ(`SELECT COALESCE(SUM(valor),0) AS r FROM clin_consultas WHERE pago=TRUE AND EXTRACT(MONTH FROM data_hora)=$1 AND EXTRACT(YEAR FROM data_hora)=$2`,[mes,ano]), custo:0 });
    if (ativo('seguranca'))   biz.push({ nome:'Segurança Privada', receita: await condQ(`SELECT COALESCE(SUM(valor_mensal),0) AS r FROM seg_contratos WHERE estado='Activo'`,[]), custo:0 });
    if (ativo('mercearia'))   biz.push({ nome:'Mercearia',         receita: await condQ(`SELECT COALESCE(SUM(total),0) AS r FROM merc_vendas WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`,[mes,ano]), custo:0 });

    const finalBiz = biz.map(b => ({ ...b, lucro: b.receita - b.custo }));
    const totalR = finalBiz.reduce((a, b) => a + b.receita, 0);
    const totalC = finalBiz.reduce((a, b) => a + b.custo, 0);
    const salMes = parseFloat(sal.rows[0].total_liquido || 0);

    res.json({
      mes, ano,
      kpis: { receitas_totais: totalR, custos_totais: totalC, lucro_liquido: totalR - totalC, salarios_mes: salMes, irt_mes: parseFloat(sal.rows[0].total_irt||0), total_agt: parseFloat(sal.rows[0].total_agt||0) },
      por_negocio: finalBiz,
      negocios_activos: negsActivos.length,
    });
  } catch (e) { res.status(500).json({ erro: e.message }); }
});

// GET /api/relatorios/rh/folha?mes=&ano=
router.get('/rh/folha', autenticar, async (req, res) => {
  const { mes, ano } = req.query;
  try {
    let sql = `
      SELECT ps.*, f.nome AS funcionario_nome, f.cargo, f.tipo_contrato,
             n.nome AS negocio_nome
      FROM pagamentos_salariais ps
      JOIN funcionarios f ON f.id = ps.funcionario_id
      LEFT JOIN negocios n ON n.id = ps.negocio_id
      WHERE 1=1
    `;
    const params = [];
    if (mes) { params.push(mes); sql += ` AND ps.mes = $${params.length}`; }
    if (ano) { params.push(ano); sql += ` AND ps.ano = $${params.length}`; }
    sql += ' ORDER BY f.nome ASC';
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

// GET /api/relatorios/rh/custo-mensal
router.get('/rh/custo-mensal', autenticar, async (req, res) => {
  try {
    const { rows } = await query(`
      SELECT mes, ano,
             COUNT(*) AS num_funcionarios,
             SUM(salario_bruto) AS total_bruto,
             SUM(irt_calculado) AS total_irt,
             SUM(salario_liquido) AS total_liquido,
             SUM(CASE WHEN pago THEN salario_liquido ELSE 0 END) AS total_pago
      FROM pagamentos_salariais
      GROUP BY mes, ano
      ORDER BY ano DESC, mes DESC
      LIMIT 12
    `);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ erro: e.message });
  }
});

module.exports = router;
```

## Validation
The core logic was matched with the functional `/api/relatorios/mensal` endpoint, ensuring values correspond linearly and aggregate properly in the dashboard overview. The fix handles null data correctly via COALESCE functions, preventing any dashboard crashes if no receipts are present for the given months.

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

const express = require('express');
const { query } = require('../config/database');
const { autenticar } = require('../middleware/auth');
const router = express.Router();

router.get('/stats', autenticar, async (req, res) => {
  try {
    const now = new Date(); const mes = now.getMonth()+1; const ano = now.getFullYear();
    const { rows: cor } = await query(`SELECT COUNT(*) AS total,COUNT(*) FILTER(WHERE estado='Disponível') AS disponiveis FROM taxi_viaturas WHERE activo=TRUE`);
    const { rows: rec } = await query(`SELECT COALESCE(SUM(valor),0) AS receitas FROM taxi_corridas WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`,[mes,ano]);
    const { rows: alq } = await query(`SELECT COALESCE(SUM(CASE WHEN pago THEN (data_fim-data_inicio+1)*valor_dia END),0) AS receitas_aluguer FROM taxi_alugueres`);
    const { rows: cst } = await query(`SELECT COALESCE(SUM(valor),0) AS custos FROM taxi_custos WHERE EXTRACT(MONTH FROM data)=$1 AND EXTRACT(YEAR FROM data)=$2`,[mes,ano]);
    res.json({ total_viaturas:parseInt(cor[0].total), disponiveis:parseInt(cor[0].disponiveis), receitas_mes:parseFloat(rec[0].receitas), receitas_aluguer:parseFloat(alq[0].receitas_aluguer), custos_mes:parseFloat(cst[0].custos) });
  } catch(e){res.status(500).json({erro:e.message});}
});

// Viaturas
router.get('/viaturas', autenticar, async(req,res)=>{try{const{rows}=await query('SELECT * FROM taxi_viaturas WHERE activo=TRUE ORDER BY matricula');res.json(rows);}catch(e){res.status(500).json({erro:e.message});}});
router.post('/viaturas', autenticar, async(req,res)=>{try{const{marca,modelo,matricula,ano,cor,km,estado}=req.body;const{rows}=await query(`INSERT INTO taxi_viaturas(marca,modelo,matricula,ano,cor,km,estado)VALUES($1,$2,$3,$4,$5,$6,$7)RETURNING *`,[marca,modelo,matricula,ano,cor,km||0,estado||'Disponível']);res.status(201).json(rows[0]);}catch(e){res.status(500).json({erro:e.message});}});
router.put('/viaturas/:id', autenticar, async(req,res)=>{try{const{marca,modelo,matricula,ano,cor,km,estado}=req.body;await query(`UPDATE taxi_viaturas SET marca=$1,modelo=$2,matricula=$3,ano=$4,cor=$5,km=$6,estado=$7 WHERE id=$8`,[marca,modelo,matricula,ano,cor,km,estado,req.params.id]);res.json({sucesso:true});}catch(e){res.status(500).json({erro:e.message});}});
router.delete('/viaturas/:id', autenticar, async(req,res)=>{try{await query('UPDATE taxi_viaturas SET activo=FALSE WHERE id=$1',[req.params.id]);res.json({sucesso:true});}catch(e){res.status(500).json({erro:e.message});}});

// Corridas
router.get('/corridas', autenticar, async(req,res)=>{try{const{mes,ano}=req.query;let sql=`SELECT c.*,v.marca,v.modelo,v.matricula FROM taxi_corridas c LEFT JOIN taxi_viaturas v ON v.id=c.viatura_id WHERE 1=1`;const p=[];if(mes&&ano){p.push(mes,ano);sql+=` AND EXTRACT(MONTH FROM c.data)=$${p.length-1} AND EXTRACT(YEAR FROM c.data)=$${p.length}`;}sql+=' ORDER BY c.data DESC,c.hora_inicio DESC';const{rows}=await query(sql,p);res.json(rows);}catch(e){res.status(500).json({erro:e.message});}});
router.post('/corridas', autenticar, async(req,res)=>{try{const{viatura_id,data,hora_inicio,hora_fim,origem,destino,valor,metodo_pagamento}=req.body;const dt=data||new Date().toISOString().split('T')[0];const{rows}=await query(`INSERT INTO taxi_corridas(viatura_id,data,hora_inicio,hora_fim,origem,destino,valor,metodo_pagamento)VALUES($1,$2,$3,$4,$5,$6,$7,$8)RETURNING *`,[viatura_id,dt,hora_inicio||null,hora_fim||null,origem,destino,valor,metodo_pagamento||'Numerário']);await query(`INSERT INTO caixa_movimentos(tipo,negocio_id,valor,descricao,data)SELECT 'E',n.id,$1,$2,$3 FROM negocios n WHERE n.tipo_actividade='taxi' LIMIT 1`,[valor,`Corrida ${origem||''}→${destino||''}`,dt]).catch(()=>{});res.status(201).json(rows[0]);}catch(e){res.status(500).json({erro:e.message});}});
router.delete('/corridas/:id', autenticar, async(req,res)=>{try{await query('DELETE FROM taxi_corridas WHERE id=$1',[req.params.id]);res.json({sucesso:true});}catch(e){res.status(500).json({erro:e.message});}});

// Alugueres
router.get('/alugueres', autenticar, async(req,res)=>{try{const{rows}=await query(`SELECT a.*,v.marca,v.modelo,v.matricula FROM taxi_alugueres a LEFT JOIN taxi_viaturas v ON v.id=a.viatura_id ORDER BY a.data_inicio DESC`);res.json(rows);}catch(e){res.status(500).json({erro:e.message});}});
router.post('/alugueres', autenticar, async(req,res)=>{try{const{viatura_id,cliente,contacto,data_inicio,data_fim,valor_dia,pago,obs}=req.body;const total=Math.max(1,Math.round((new Date(data_fim)-new Date(data_inicio))/86400000)+1)*valor_dia;const{rows}=await query(`INSERT INTO taxi_alugueres(viatura_id,cliente,contacto,data_inicio,data_fim,valor_dia,total,pago,obs)VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)RETURNING *`,[viatura_id,cliente,contacto,data_inicio,data_fim,valor_dia,total,pago||false,obs]);if(pago){await query(`INSERT INTO caixa_movimentos(tipo,negocio_id,valor,descricao,data)SELECT 'E',n.id,$1,$2,$3 FROM negocios n WHERE n.tipo_actividade='taxi' LIMIT 1`,[total,`Aluguer ${cliente}`,data_inicio]).catch(()=>{});}res.status(201).json(rows[0]);}catch(e){res.status(500).json({erro:e.message});}});
router.put('/alugueres/:id', autenticar, async(req,res)=>{try{const{pago,obs}=req.body;await query('UPDATE taxi_alugueres SET pago=$1,obs=$2 WHERE id=$3',[pago,obs,req.params.id]);res.json({sucesso:true});}catch(e){res.status(500).json({erro:e.message});}});
router.delete('/alugueres/:id', autenticar, async(req,res)=>{try{await query('DELETE FROM taxi_alugueres WHERE id=$1',[req.params.id]);res.json({sucesso:true});}catch(e){res.status(500).json({erro:e.message});}});

// Custos
router.get('/custos', autenticar, async(req,res)=>{try{const{mes,ano}=req.query;let sql=`SELECT c.*,v.matricula FROM taxi_custos c LEFT JOIN taxi_viaturas v ON v.id=c.viatura_id WHERE 1=1`;const p=[];if(mes&&ano){p.push(mes,ano);sql+=` AND EXTRACT(MONTH FROM c.data)=$${p.length-1} AND EXTRACT(YEAR FROM c.data)=$${p.length}`;}sql+=' ORDER BY c.data DESC';const{rows}=await query(sql,p);res.json(rows);}catch(e){res.status(500).json({erro:e.message});}});
router.post('/custos', autenticar, async(req,res)=>{try{const{viatura_id,categoria,valor,data,descricao}=req.body;const dt=data||new Date().toISOString().split('T')[0];const{rows}=await query(`INSERT INTO taxi_custos(viatura_id,categoria,valor,data,descricao)VALUES($1,$2,$3,$4,$5)RETURNING *`,[viatura_id||null,categoria||'Combustível',valor,dt,descricao]);await query(`INSERT INTO caixa_movimentos(tipo,negocio_id,valor,descricao,data)SELECT 'S',n.id,$1,$2,$3 FROM negocios n WHERE n.tipo_actividade='taxi' LIMIT 1`,[valor,`${categoria||'Custo'} táxi`,dt]).catch(()=>{});res.status(201).json(rows[0]);}catch(e){res.status(500).json({erro:e.message});}});
router.delete('/custos/:id', autenticar, async(req,res)=>{try{await query('DELETE FROM taxi_custos WHERE id=$1',[req.params.id]);res.json({sucesso:true});}catch(e){res.status(500).json({erro:e.message});}});

module.exports = router;

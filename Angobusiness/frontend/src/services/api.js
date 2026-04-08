// AngoBusiness Frontend — Serviço de API
const BASE = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

function getToken() {
  return localStorage.getItem('ab_token');
}

async function request(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.erro || 'Erro desconhecido');
  return data;
}

const api = {
  // ─── AUTH ───────────────────────────────────────────
  auth: {
    login: (email, password) => request('POST', '/auth/login', { email, password }),
  },

  // ─── UTILIZADORES ───────────────────────────────────
  utilizadores: {
    listar:  ()           => request('GET',  '/utilizadores'),
    criar:   (body)       => request('POST', '/utilizadores', body),
    editar:  (id, body)   => request('PUT',  `/utilizadores/${id}`, body),
    permissoes: ()        => request('GET',  '/permissoes'),
  },

  // ─── NEGÓCIOS ───────────────────────────────────────
  negocios: {
    listar:        ()         => request('GET',   '/negocios'),
    criar:         (body)     => request('POST',  '/negocios', body),
    editar:        (id, body) => request('PUT',   `/negocios/${id}`, body),
    toggleSidebar: (id)       => request('PATCH', `/negocios/${id}/toggle-sidebar`),
  },

  // ─── IRT ────────────────────────────────────────────
  irt: {
    listar:   ()          => request('GET',    '/irt'),
    simular:  (params) => {
      const p = typeof params === 'object' ? params : { salario: params };
      const qs = new URLSearchParams(Object.fromEntries(Object.entries(p).filter(([,v])=>v!=null&&v!=='')));
      return request('GET', `/irt/simular?${qs}`);
    },
    criar:    (body)      => request('POST',   '/irt', body),
    editar:   (id, body)  => request('PUT',    `/irt/${id}`, body),
    eliminar: (id)        => request('DELETE', `/irt/${id}`),
  },

  // ─── FUNCIONÁRIOS ───────────────────────────────────
  funcionarios: {
    listar:   (filtros)   => request('GET',    `/funcionarios${filtros ? `?${new URLSearchParams(filtros)}` : ''}`),
    obter:    (id)        => request('GET',    `/funcionarios/${id}`),
    criar:    (body)      => request('POST',   '/funcionarios', body),
    editar:   (id, body)  => request('PUT',    `/funcionarios/${id}`, body),
    eliminar: (id)        => request('DELETE', `/funcionarios/${id}`),
    arquivar: (id, motivo)=> request('POST',   `/funcionarios/${id}/arquivar`, { motivo }),
    arquivo: {
      listar:  ()         => request('GET',    '/funcionarios/arquivo'),
      eliminar:(id)       => request('DELETE', `/funcionarios/arquivo/${id}`, { confirmar: 'ELIMINAR' }),
    },
  },

  // ─── PERFIL ─────────────────────────────────────────
  perfil: {
    obter:        ()      => request('GET',  '/perfil'),
    actualizar:   (body)  => request('PUT',  '/perfil', body),
    alterarSenha: (body)  => request('PUT',  '/perfil/senha', body),
  },

  // ─── SALÁRIOS ───────────────────────────────────────
  salarios: {
    listar:   (filtros)   => request('GET',  `/salarios${filtros ? `?${new URLSearchParams(filtros)}` : ''}`),
    gerar:    (mes, ano)  => request('POST', '/salarios/gerar', { mes, ano }),
    editar:   (id, body)  => request('PUT',  `/salarios/${id}`, body),
    resumo:   ()          => request('GET',  '/salarios/resumo'),
  },

  // ─── FÉRIAS ─────────────────────────────────────────
  ferias: {
    listar:   (filtros)   => request('GET',  `/ferias${filtros ? `?${new URLSearchParams(filtros)}` : ''}`),
    criar:    (body)      => request('POST', '/ferias', body),
    aprovar:  (id, aprovado) => request('PUT', `/ferias/${id}/aprovar`, { aprovado }),
  },

  // ─── DASHBOARD ──────────────────────────────────────
  dashboard: {
    resumo:   ()          => request('GET', '/dashboard'),
  },

  // ─── RELATÓRIOS ─────────────────────────────────────
  relatorios: {
    dashboard: ()         => request('GET', '/relatorios/dashboard'),
    mensal:   (mes, ano)  => request('GET', `/relatorios/mensal${mes ? `?mes=${mes}&ano=${ano}` : ''}`),
    rh: {
      folha:        (mes, ano)   => request('GET', `/relatorios/rh/folha?mes=${mes}&ano=${ano}`),
      historico:    (funcId)     => request('GET', `/relatorios/rh/historico/${funcId}`),
      custoMensal:  ()           => request('GET', '/relatorios/rh/custo-mensal'),
    },
  },

  // ─── GELADOS ────────────────────────────────────────
  gelados: {
    stats:    ()           => request('GET',    '/gelados/stats'),
    listar:   ()           => request('GET',    '/gelados'),
    criar:    (body)       => request('POST',   '/gelados', body),
    editar:   (id, body)   => request('PUT',    `/gelados/${id}`, body),
    eliminar: (id)         => request('DELETE', `/gelados/${id}`),
    producoes: {
      listar:   (f)        => request('GET',    `/gelados/producoes${f ? `?${new URLSearchParams(f)}` : ''}`),
      criar:    (body)     => request('POST',   '/gelados/producoes', body),
      editar:   (id, body) => request('PUT',    `/gelados/producoes/${id}`, body),
      eliminar: (id)       => request('DELETE', `/gelados/producoes/${id}`),
    },
  },

  // ─── DOCES ──────────────────────────────────────────
  doces: {
    stats:    ()           => request('GET',    '/doces/stats'),
    listar:   ()           => request('GET',    '/doces'),
    criar:    (body)       => request('POST',   '/doces', body),
    editar:   (id, body)   => request('PUT',    `/doces/${id}`, body),
    eliminar: (id)         => request('DELETE', `/doces/${id}`),
    producoes: {
      listar:   (f)        => request('GET',    `/doces/producoes${f ? `?${new URLSearchParams(f)}` : ''}`),
      criar:    (body)     => request('POST',   '/doces/producoes', body),
      editar:   (id, body) => request('PUT',    `/doces/producoes/${id}`, body),
      eliminar: (id)       => request('DELETE', `/doces/producoes/${id}`),
    },
  },

  // ─── ROUPAS ─────────────────────────────────────────
  roupas: {
    stats:    ()           => request('GET',    '/roupas/stats'),
    listar:   ()           => request('GET',    '/roupas'),
    criar:    (body)       => request('POST',   '/roupas', body),
    editar:   (id, body)   => request('PUT',    `/roupas/${id}`, body),
    eliminar: (id)         => request('DELETE', `/roupas/${id}`),
    vendas: {
      listar:   (f)        => request('GET',    `/roupas/vendas${f ? `?${new URLSearchParams(f)}` : ''}`),
      criar:    (body)     => request('POST',   '/roupas/vendas', body),
      editar:   (id, body) => request('PUT',    `/roupas/vendas/${id}`, body),
      eliminar: (id)       => request('DELETE', `/roupas/vendas/${id}`),
    },
  },

  // ─── CRECHE ─────────────────────────────────────────
  creche: {
    stats:    ()           => request('GET',    '/creche/stats'),
    listar:   ()           => request('GET',    '/creche'),
    criar:    (body)       => request('POST',   '/creche', body),
    editar:   (id, body)   => request('PUT',    `/creche/${id}`, body),
    eliminar: (id)         => request('DELETE', `/creche/${id}`),
    pacotes: {
      listar:   ()         => request('GET',  '/creche/pacotes'),
      editar:   (id, body) => request('PUT',  `/creche/pacotes/${id}`, body),
    },
    despesas: {
      listar:   ()         => request('GET',    '/creche/despesas'),
      criar:    (body)     => request('POST',   '/creche/despesas', body),
      editar:   (id, body) => request('PUT',    `/creche/despesas/${id}`, body),
      eliminar: (id)       => request('DELETE', `/creche/despesas/${id}`),
    },
  },

  // ─── MOTORIZADA ─────────────────────────────────────
  moto: {
    stats:    ()           => request('GET',    '/moto/stats'),
    listar:   ()           => request('GET',    '/moto'),
    criar:    (body)       => request('POST',   '/moto', body),
    editar:   (id, body)   => request('PUT',    `/moto/${id}`, body),
    eliminar: (id)         => request('DELETE', `/moto/${id}`),
    viagens: {
      listar:   (f)        => request('GET',    `/moto/viagens${f ? `?${new URLSearchParams(f)}` : ''}`),
      criar:    (body)     => request('POST',   '/moto/viagens', body),
      editar:   (id, body) => request('PUT',    `/moto/viagens/${id}`, body),
      eliminar: (id)       => request('DELETE', `/moto/viagens/${id}`),
    },
    alugueres: {
      listar:   ()         => request('GET',    '/moto/alugueres'),
      criar:    (body)     => request('POST',   '/moto/alugueres', body),
      editar:   (id, body) => request('PUT',    `/moto/alugueres/${id}`, body),
      eliminar: (id)       => request('DELETE', `/moto/alugueres/${id}`),
    },
    custos: {
      listar:   (f)        => request('GET',    `/moto/custos${f ? `?${new URLSearchParams(f)}` : ''}`),
      criar:    (body)     => request('POST',   '/moto/custos', body),
      editar:   (id, body) => request('PUT',    `/moto/custos/${id}`, body),
      eliminar: (id)       => request('DELETE', `/moto/custos/${id}`),
    },
  },

  // ─── CAIXA ──────────────────────────────────────────
  caixa: {
    listar:   (f)     => request('GET',    `/caixa${f ? `?${new URLSearchParams(f)}` : ''}`),
    registar: (body)  => request('POST',   '/caixa', body),
    eliminar: (id)    => request('DELETE', `/caixa/${id}`),
  },

  // ─── IMPOSTOS ───────────────────────────────────────
  impostosAPI: {
    listar:   (f)     => request('GET',    `/impostos${f ? `?${new URLSearchParams(f)}` : ''}`),
    criar:    (body)  => request('POST',   '/impostos', body),
    editar:   (id, body) => request('PUT', `/impostos/${id}`, body),
    eliminar: (id)    => request('DELETE', `/impostos/${id}`),
  },

  // ─── CABELEIREIRO ───────────────────────────────────
  cabeleireiro: {
    stats:        ()           => request('GET',    '/cabeleireiro/stats'),
    servicos: {
      listar:     ()           => request('GET',    '/cabeleireiro/servicos'),
      criar:      (body)       => request('POST',   '/cabeleireiro/servicos', body),
      editar:     (id, body)   => request('PUT',    `/cabeleireiro/servicos/${id}`, body),
      eliminar:   (id)         => request('DELETE', `/cabeleireiro/servicos/${id}`),
    },
    materiais: {
      listar:     ()           => request('GET',    '/cabeleireiro/materiais'),
      criar:      (body)       => request('POST',   '/cabeleireiro/materiais', body),
      editar:     (id, body)   => request('PUT',    `/cabeleireiro/materiais/${id}`, body),
      eliminar:   (id)         => request('DELETE', `/cabeleireiro/materiais/${id}`),
    },
    clientes: {
      listar:     ()           => request('GET',    '/cabeleireiro/clientes'),
      criar:      (body)       => request('POST',   '/cabeleireiro/clientes', body),
      editar:     (id, body)   => request('PUT',    `/cabeleireiro/clientes/${id}`, body),
      eliminar:   (id)         => request('DELETE', `/cabeleireiro/clientes/${id}`),
    },
    atendimentos: {
      listar:     (f)          => request('GET',    `/cabeleireiro/atendimentos${f?`?${new URLSearchParams(f)}`:''}`),
      criar:      (body)       => request('POST',   '/cabeleireiro/atendimentos', body),
      editar:     (id, body)   => request('PUT',    `/cabeleireiro/atendimentos/${id}`, body),
      eliminar:   (id)         => request('DELETE', `/cabeleireiro/atendimentos/${id}`),
    },
  },

  // ─── IMÓVEIS ────────────────────────────────────────
  imoveis: {
    stats:        ()           => request('GET',    '/imoveis/stats'),
    listar:       ()           => request('GET',    '/imoveis'),
    criar:        (body)       => request('POST',   '/imoveis', body),
    editar:       (id, body)   => request('PUT',    `/imoveis/${id}`, body),
    eliminar:     (id)         => request('DELETE', `/imoveis/${id}`),
    clientes: {
      listar:     ()           => request('GET',    '/imoveis/clientes'),
      criar:      (body)       => request('POST',   '/imoveis/clientes', body),
      editar:     (id, body)   => request('PUT',    `/imoveis/clientes/${id}`, body),
      eliminar:   (id)         => request('DELETE', `/imoveis/clientes/${id}`),
    },
    contratos: {
      listar:     ()           => request('GET',    '/imoveis/contratos'),
      criar:      (body)       => request('POST',   '/imoveis/contratos', body),
      editar:     (id, body)   => request('PUT',    `/imoveis/contratos/${id}`, body),
    },
    pagamentos: {
      listar:     (f)          => request('GET',    `/imoveis/pagamentos${f?`?${new URLSearchParams(f)}`:''}`),
      criar:      (body)       => request('POST',   '/imoveis/pagamentos', body),
      editar:     (id, body)   => request('PUT',    `/imoveis/pagamentos/${id}`, body),
    },
    intermediacoes: {
      listar:     ()           => request('GET',    '/imoveis/intermediacoes'),
      criar:      (body)       => request('POST',   '/imoveis/intermediacoes', body),
      editar:     (id, body)   => request('PUT',    `/imoveis/intermediacoes/${id}`, body),
      eliminar:   (id)         => request('DELETE', `/imoveis/intermediacoes/${id}`),
    },
    comissoes:    ()           => request('GET',    '/imoveis/comissoes'),
  },

  // ─── MARMITAS ───────────────────────────────────────
  marmitas: {
    stats:        ()           => request('GET',    '/marmitas/stats'),
    kpis:         (mes, ano)   => request('GET',    `/marmitas/kpis?mes=${mes}&ano=${ano}`),
    pratos: {
      listar:     ()           => request('GET',    '/marmitas/pratos'),
      criar:      (body)       => request('POST',   '/marmitas/pratos', body),
      editar:     (id, body)   => request('PUT',    `/marmitas/pratos/${id}`, body),
      eliminar:   (id)         => request('DELETE', `/marmitas/pratos/${id}`),
    },
    inventario: {
      listar:     ()           => request('GET',    '/marmitas/inventario'),
      criar:      (body)       => request('POST',   '/marmitas/inventario', body),
      editar:     (id, body)   => request('PUT',    `/marmitas/inventario/${id}`, body),
      eliminar:   (id)         => request('DELETE', `/marmitas/inventario/${id}`),
    },
    compras: {
      listar:     (f)          => request('GET',    `/marmitas/compras${f?`?${new URLSearchParams(f)}`:''}`),
      criar:      (body)       => request('POST',   '/marmitas/compras', body),
      eliminar:   (id)         => request('DELETE', `/marmitas/compras/${id}`),
    },
    vendas: {
      listar:     (f)          => request('GET',    `/marmitas/vendas${f?`?${new URLSearchParams(f)}`:''}`),
      criar:      (body)       => request('POST',   '/marmitas/vendas', body),
      eliminar:   (id)         => request('DELETE', `/marmitas/vendas/${id}`),
    },
    custosFixos: {
      listar:     (f)          => request('GET',    `/marmitas/custos-fixos${f?`?${new URLSearchParams(f)}`:''}`),
      criar:      (body)       => request('POST',   '/marmitas/custos-fixos', body),
      eliminar:   (id)         => request('DELETE', `/marmitas/custos-fixos/${id}`),
    },
  },

  // ─── TÁXI ───────────────────────────────────────────
  taxi: {
    stats:     ()           => request('GET',    '/taxi/stats'),
    viaturas: {
      listar:  ()           => request('GET',    '/taxi/viaturas'),
      criar:   (body)       => request('POST',   '/taxi/viaturas', body),
      editar:  (id, body)   => request('PUT',    `/taxi/viaturas/${id}`, body),
      eliminar:(id)         => request('DELETE', `/taxi/viaturas/${id}`),
    },
    corridas: {
      listar:  (f)          => request('GET',    `/taxi/corridas${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/taxi/corridas', body),
      eliminar:(id)         => request('DELETE', `/taxi/corridas/${id}`),
    },
    alugueres: {
      listar:  (f)          => request('GET',    `/taxi/alugueres${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/taxi/alugueres', body),
      eliminar:(id)         => request('DELETE', `/taxi/alugueres/${id}`),
    },
    custos: {
      listar:  (f)          => request('GET',    `/taxi/custos${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/taxi/custos', body),
      eliminar:(id)         => request('DELETE', `/taxi/custos/${id}`),
    },
  },

  // ─── GINÁSIO ────────────────────────────────────────
  ginasio: {
    stats:     ()           => request('GET',    '/ginasio/stats'),
    planos: {
      listar:  ()           => request('GET',    '/ginasio/planos'),
      criar:   (body)       => request('POST',   '/ginasio/planos', body),
      editar:  (id, body)   => request('PUT',    `/ginasio/planos/${id}`, body),
      eliminar:(id)         => request('DELETE', `/ginasio/planos/${id}`),
    },
    membros: {
      listar:  (f)          => request('GET',    `/ginasio/membros${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/ginasio/membros', body),
      editar:  (id, body)   => request('PUT',    `/ginasio/membros/${id}`, body),
      eliminar:(id)         => request('DELETE', `/ginasio/membros/${id}`),
    },
    aulas: {
      listar:  (f)          => request('GET',    `/ginasio/aulas${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/ginasio/aulas', body),
      editar:  (id, body)   => request('PUT',    `/ginasio/aulas/${id}`, body),
    },
    custosFixos: {
      listar:  (f)          => request('GET',    `/ginasio/custos-fixos${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/ginasio/custos-fixos', body),
      eliminar:(id)         => request('DELETE', `/ginasio/custos-fixos/${id}`),
    },
  },

  // ─── SPA ────────────────────────────────────────────
  spa: {
    stats:     ()           => request('GET',    '/spa/stats'),
    servicos: {
      listar:  ()           => request('GET',    '/spa/servicos'),
      criar:   (body)       => request('POST',   '/spa/servicos', body),
      editar:  (id, body)   => request('PUT',    `/spa/servicos/${id}`, body),
      eliminar:(id)         => request('DELETE', `/spa/servicos/${id}`),
    },
    clientes: {
      listar:  ()           => request('GET',    '/spa/clientes'),
      criar:   (body)       => request('POST',   '/spa/clientes', body),
      editar:  (id, body)   => request('PUT',    `/spa/clientes/${id}`, body),
      eliminar:(id)         => request('DELETE', `/spa/clientes/${id}`),
    },
    sessoes: {
      listar:  (f)          => request('GET',    `/spa/sessoes${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/spa/sessoes', body),
      eliminar:(id)         => request('DELETE', `/spa/sessoes/${id}`),
    },
    materiais: {
      listar:  ()           => request('GET',    '/spa/materiais'),
      criar:   (body)       => request('POST',   '/spa/materiais', body),
      editar:  (id, body)   => request('PUT',    `/spa/materiais/${id}`, body),
      eliminar:(id)         => request('DELETE', `/spa/materiais/${id}`),
    },
  },

  // ─── RESTAURAÇÃO ────────────────────────────────────
  restauracao: {
    stats:     ()           => request('GET',    '/restauracao/stats'),
    menu: {
      listar:  ()           => request('GET',    '/restauracao/menu'),
      criar:   (body)       => request('POST',   '/restauracao/menu', body),
      editar:  (id, body)   => request('PUT',    `/restauracao/menu/${id}`, body),
      eliminar:(id)         => request('DELETE', `/restauracao/menu/${id}`),
    },
    pedidos: {
      listar:  (f)          => request('GET',    `/restauracao/pedidos${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/restauracao/pedidos', body),
      fechar:  (id)         => request('PATCH',  `/restauracao/pedidos/${id}/fechar`),
      eliminar:(id)         => request('DELETE', `/restauracao/pedidos/${id}`),
    },
    despesas: {
      listar:  (f)          => request('GET',    `/restauracao/despesas${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/restauracao/despesas', body),
      eliminar:(id)         => request('DELETE', `/restauracao/despesas/${id}`),
    },
  },

  // ─── LAVANDARIA ─────────────────────────────────────
  lavandaria: {
    stats:     ()           => request('GET',    '/lavandaria/stats'),
    servicos: {
      listar:  ()           => request('GET',    '/lavandaria/servicos'),
      criar:   (body)       => request('POST',   '/lavandaria/servicos', body),
      editar:  (id, body)   => request('PUT',    `/lavandaria/servicos/${id}`, body),
      eliminar:(id)         => request('DELETE', `/lavandaria/servicos/${id}`),
    },
    pedidos: {
      listar:  (f)          => request('GET',    `/lavandaria/pedidos${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/lavandaria/pedidos', body),
      entregar:(id)         => request('PATCH',  `/lavandaria/pedidos/${id}/entregar`),
      eliminar:(id)         => request('DELETE', `/lavandaria/pedidos/${id}`),
    },
    custos: {
      listar:  (f)          => request('GET',    `/lavandaria/custos-producao${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/lavandaria/custos-producao', body),
      eliminar:(id)         => request('DELETE', `/lavandaria/custos-producao/${id}`),
    },
  },

  // ─── CLÍNICA ────────────────────────────────────────
  clinica: {
    stats:     ()           => request('GET',    '/clinica/stats'),
    servicos: {
      listar:  ()           => request('GET',    '/clinica/servicos'),
      criar:   (body)       => request('POST',   '/clinica/servicos', body),
      editar:  (id, body)   => request('PUT',    `/clinica/servicos/${id}`, body),
      eliminar:(id)         => request('DELETE', `/clinica/servicos/${id}`),
    },
    pacientes: {
      listar:  ()           => request('GET',    '/clinica/pacientes'),
      criar:   (body)       => request('POST',   '/clinica/pacientes', body),
      editar:  (id, body)   => request('PUT',    `/clinica/pacientes/${id}`, body),
      eliminar:(id)         => request('DELETE', `/clinica/pacientes/${id}`),
    },
    consultas: {
      listar:  (f)          => request('GET',    `/clinica/consultas${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/clinica/consultas', body),
      eliminar:(id)         => request('DELETE', `/clinica/consultas/${id}`),
    },
  },

  // ─── ESCOLA DE CONDUÇÃO ──────────────────────────────
  escolaConducao: {
    stats:     ()           => request('GET',    '/escola-conducao/stats'),
    planos: {
      listar:  ()           => request('GET',    '/escola-conducao/planos'),
      criar:   (body)       => request('POST',   '/escola-conducao/planos', body),
      editar:  (id, body)   => request('PUT',    `/escola-conducao/planos/${id}`, body),
      eliminar:(id)         => request('DELETE', `/escola-conducao/planos/${id}`),
    },
    alunos: {
      listar:  (f)          => request('GET',    `/escola-conducao/alunos${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/escola-conducao/alunos', body),
      editar:  (id, body)   => request('PUT',    `/escola-conducao/alunos/${id}`, body),
      eliminar:(id)         => request('DELETE', `/escola-conducao/alunos/${id}`),
    },
    viaturas: {
      listar:  ()           => request('GET',    '/escola-conducao/viaturas'),
      criar:   (body)       => request('POST',   '/escola-conducao/viaturas', body),
      editar:  (id, body)   => request('PUT',    `/escola-conducao/viaturas/${id}`, body),
      eliminar:(id)         => request('DELETE', `/escola-conducao/viaturas/${id}`),
    },
  },

  // ─── SEGURANÇA PRIVADA ──────────────────────────────
  seguranca: {
    stats:     ()           => request('GET',    '/seguranca/stats'),
    guardas: {
      listar:  ()           => request('GET',    '/seguranca/guardas'),
      criar:   (body)       => request('POST',   '/seguranca/guardas', body),
      editar:  (id, body)   => request('PUT',    `/seguranca/guardas/${id}`, body),
      eliminar:(id)         => request('DELETE', `/seguranca/guardas/${id}`),
    },
    contratos: {
      listar:  (f)          => request('GET',    `/seguranca/contratos${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/seguranca/contratos', body),
      editar:  (id, body)   => request('PUT',    `/seguranca/contratos/${id}`, body),
      eliminar:(id)         => request('DELETE', `/seguranca/contratos/${id}`),
    },
    ocorrencias: {
      listar:  (f)          => request('GET',    `/seguranca/ocorrencias${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/seguranca/ocorrencias', body),
      eliminar:(id)         => request('DELETE', `/seguranca/ocorrencias/${id}`),
    },
    custos: {
      listar:  (f)          => request('GET',    `/seguranca/custos${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/seguranca/custos', body),
      eliminar:(id)         => request('DELETE', `/seguranca/custos/${id}`),
    },
  },

  // ─── MERCEARIA ──────────────────────────────────────
  mercearia: {
    stats:     ()           => request('GET',    '/mercearia/stats'),
    produtos: {
      listar:  ()           => request('GET',    '/mercearia/produtos'),
      criar:   (body)       => request('POST',   '/mercearia/produtos', body),
      editar:  (id, body)   => request('PUT',    `/mercearia/produtos/${id}`, body),
      eliminar:(id)         => request('DELETE', `/mercearia/produtos/${id}`),
    },
    entradasStock: {
      listar:  (f)          => request('GET',    `/mercearia/entradas-stock${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/mercearia/entradas-stock', body),
      eliminar:(id)         => request('DELETE', `/mercearia/entradas-stock/${id}`),
    },
    vendas: {
      listar:  (f)          => request('GET',    `/mercearia/vendas${f?`?${new URLSearchParams(f)}`:''}`),
      criar:   (body)       => request('POST',   '/mercearia/vendas', body),
      eliminar:(id)         => request('DELETE', `/mercearia/vendas/${id}`),
    },
    margens:   ()           => request('GET',    '/mercearia/margens'),
  },

  // ─── REGISTO DIÁRIO ─────────────────────────────────
  registoDiario: {
    hoje:         ()        => request('GET',    '/registo-diario/hoje'),
    dashboardHoje:()        => request('GET',    '/registo-diario/dashboard-hoje'),
    historico:    (id, f)   => request('GET',    `/registo-diario/negocio/${id}${f ? `?${new URLSearchParams(f)}` : ''}`),
    registar:     (body)    => request('POST',   '/registo-diario', body),
    eliminar:     (id)      => request('DELETE', `/registo-diario/${id}`),
  },
};

export default api;

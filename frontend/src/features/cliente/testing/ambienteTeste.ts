import type {
  Cliente,
  FiltrosClientes,
  PaginaClientes,
  EnderecoCep,
} from "../types";

export const CLIENTE_BASE: Cliente = {
  id: 1,
  locadoraId: 1,

  razaoSocial: "Aurora Produções LTDA",
  cnpj: "11222333000181",

  representanteNome: "Representante de Teste",
  representanteCpf: "52998224725",

  email: "contato@aurora.test",
  telefone: "79999999999",

  cep: "49000000",
  logradouro: "Rua de Teste",
  numero: "100",
  complemento: "Sala 02",
  bairro: "Centro",
  cidade: "Aracaju",
  uf: "SE",

  statusAdimplencia: "ADIMPLENTE",

  ativo: true,

  dataCadastro: "2026-11-28T12:00:00Z",
  dataAnonimizacao: null,
};

export const CLIENTES_TESTE: Cliente[] = [
  {
    ...CLIENTE_BASE,
  },

  {
    ...CLIENTE_BASE,

    id: 2,

    razaoSocial: "Atlas Transportes LTDA",
    cnpj: "12345678000195",

    email: "contato@atlas.test",

    statusAdimplencia: "INADIMPLENTE",

    ativo: true,
  },

  {
    ...CLIENTE_BASE,

    id: 3,

    razaoSocial: "Horizonte Festivais LTDA",
    cnpj: "98765432000198",

    email: "contato@horizonte.test",

    statusAdimplencia: "ADIMPLENTE",

    ativo: false,
  },

  {
    ...CLIENTE_BASE,

    id: 4,

    razaoSocial: "Prime Engenharia LTDA",
    cnpj: "11444777000161",

    representanteNome: "ANONIMIZADO",
    representanteCpf: null,

    email: null,
    telefone: null,

    statusAdimplencia: "INADIMPLENTE",

    ativo: false,

    dataAnonimizacao: "2026-11-28T14:00:00Z",
  },
];

export const ENDERECO_TESTE: EnderecoCep = {
  cep: "49000000",

  logradouro: "Rua de Teste",

  bairro: "Centro",

  cidade: "Aracaju",

  uf: "SE",
};

export function copiarClientes(): Cliente[] {
  return CLIENTES_TESTE.map((cliente) => ({
    ...cliente,
  }));
}

export function criarPaginaClientes(
  clientes: Cliente[],
  filtros: FiltrosClientes = {},
): PaginaClientes {
  const pagina = filtros.pagina ?? 0;

  const tamanho = filtros.tamanho ?? 20;

  const razaoSocial = filtros.razaoSocial?.trim().toLowerCase();

  const cnpj = filtros.cnpj?.replace(/\D/g, "");

  const filtrados = clientes.filter((cliente) => {
    if (
      razaoSocial &&
      !cliente.razaoSocial.toLowerCase().includes(razaoSocial)
    ) {
      return false;
    }

    if (cnpj && !cliente.cnpj.includes(cnpj)) {
      return false;
    }

    if (filtros.ativo !== undefined && cliente.ativo !== filtros.ativo) {
      return false;
    }

    if (
      filtros.statusAdimplencia &&
      cliente.statusAdimplencia !== filtros.statusAdimplencia
    ) {
      return false;
    }

    return true;
  });

  const total = filtrados.length;

  const totalPaginas = Math.ceil(total / tamanho);

  const conteudo = filtrados.slice(pagina * tamanho, (pagina + 1) * tamanho);

  return {
    content: conteudo,

    totalElements: total,

    totalPages: totalPaginas,

    size: tamanho,

    number: pagina,

    numberOfElements: conteudo.length,

    first: pagina === 0,

    last: totalPaginas === 0 || pagina >= totalPaginas - 1,

    empty: conteudo.length === 0,
  };
}

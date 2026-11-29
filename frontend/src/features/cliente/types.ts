// ==================================================
// STATUS DE ADIMPLÊNCIA
// ==================================================

export type StatusAdimplencia = "ADIMPLENTE" | "INADIMPLENTE";

// ==================================================
// DECISÃO DE RECONSIDERAÇÃO
// ==================================================

export type DecisaoReconsideracao = "APROVADA" | "REJEITADA";

// ==================================================
// UNIDADES FEDERATIVAS
// ==================================================

export const UFS = [
  "AC",
  "AL",
  "AP",
  "AM",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MT",
  "MS",
  "MG",
  "PA",
  "PB",
  "PR",
  "PE",
  "PI",
  "RJ",
  "RN",
  "RS",
  "RO",
  "RR",
  "SC",
  "SP",
  "SE",
  "TO",
] as const;

export type UF = (typeof UFS)[number];

// ==================================================
// CLIENTE — RESPOSTA DO BACKEND
// ==================================================

export interface Cliente {
  id: number;
  locadoraId: number;

  razaoSocial: string;
  cnpj: string;

  representanteNome: string | null;
  representanteCpf: string | null;

  email: string | null;
  telefone: string | null;

  cep: string;
  logradouro: string;
  numero: string;
  complemento: string | null;
  bairro: string;
  cidade: string;
  uf: UF;

  statusAdimplencia: StatusAdimplencia;
  ativo: boolean;

  dataCadastro: string;
  dataAnonimizacao: string | null;
}

// ==================================================
// CADASTRO DE CLIENTE
// ==================================================

export interface NovoCliente {
  razaoSocial: string;
  cnpj: string;

  representanteNome?: string | null;
  representanteCpf?: string | null;

  email?: string | null;
  telefone?: string | null;

  cep: string;
  logradouro: string;
  numero: string;
  complemento?: string | null;
  bairro: string;
  cidade: string;
  uf: UF;
}

// ==================================================
// CONSULTA DE CEP
// ==================================================

export interface EnderecoCep {
  cep: string;
  logradouro: string;
  bairro: string;
  cidade: string;
  uf: UF;
}

// ==================================================
// ORDENAÇÃO
// ==================================================

export type CampoOrdenacaoCliente =
  | "id"
  | "razaoSocial"
  | "cnpj"
  | "ativo"
  | "statusAdimplencia"
  | "dataCadastro";

export type DirecaoOrdenacao = "asc" | "desc";

// ==================================================
// FILTROS DE CONSULTA
// ==================================================

export interface FiltrosClientes {
  razaoSocial?: string;
  cnpj?: string;

  ativo?: boolean;
  statusAdimplencia?: StatusAdimplencia;

  pagina?: number;
  tamanho?: number;

  ordenarPor?: CampoOrdenacaoCliente;
  direcao?: DirecaoOrdenacao;
}

// ==================================================
// PAGINAÇÃO
// ==================================================

export interface PaginaClientes {
  content: Cliente[];

  totalElements: number;
  totalPages: number;

  size: number;
  number: number;

  numberOfElements: number;

  first: boolean;
  last: boolean;
  empty: boolean;
}

// ==================================================
// RECONSIDERAÇÃO DE INADIMPLÊNCIA
// ==================================================

export interface RegistrarReconsideracao {
  decisao: DecisaoReconsideracao;
  justificativa: string;
}

export interface Reconsideracao {
  id: number;

  clienteId: number;
  gerenteId: number;

  decisao: DecisaoReconsideracao;
  justificativa: string;

  dataDecisao: string;

  cicloAnterior: number;
  cicloAtual: number;

  statusAdimplencia: StatusAdimplencia;
}

// ==================================================
// INDICADORES
// ==================================================

export interface IndicadoresClientes {
  total: number;
  ativos: number;
  inativos: number;
  adimplentes: number;
  inadimplentes: number;
  ativosAdimplentes: number;
  ativosInadimplentes: number;
  anonimizados: number;
}

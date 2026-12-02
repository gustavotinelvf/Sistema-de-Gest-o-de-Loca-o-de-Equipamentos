import { requisitar } from "../../../shared/api/httpClient";

export type StatusSolicitacao =
  | "PENDENTE"
  | "APROVADA"
  | "REJEITADA"
  | "CANCELADA";

export interface SolicitacaoResumo {
  id: number;
  clienteId: number;
  registradoPorId: number;
  dataCriacao: string;
  dataInicioDesejada: string;
  dataFimDesejada: string;
  valorEstimado: number;
  status: StatusSolicitacao;
}

export interface ItemSolicitacao {
  modeloId: number;
  quantidade: number;
}

export interface RegistrarSolicitacaoRequest {
  clienteId: number;
  dataInicioDesejada: string;
  dataFimDesejada: string;
  itens: ItemSolicitacao[];
}

export interface SolicitacaoResponse extends SolicitacaoResumo {
  justificativa: string | null;
  itens: ItemSolicitacao[];
}

export interface ContratoListagemResponse {
  id: number;
  clienteId: number;
  solicitacaoId: number | null;
  dataInicioPrevista: string;
  dataFimPrevista: string;
  status: string;
  valorTotal: number;
}

export interface AnaliseSolicitacaoResponse {
  solicitacao: SolicitacaoResponse;
  cliente: {
    id: number;
    razaoSocial: string;
    cnpj: string;
    statusAdimplencia: string;
    ativo: boolean;
  };
  historicoContratos: ContratoListagemResponse[];
}

export interface AprovacaoRequest {
  percentualMulta: number;
  condicoesDevolucao: string;
}

export interface ReprovacaoRequest {
  justificativa: string;
}

export interface ContratoDTO {
  id: number;
  solicitacaoId: number;
  clienteId: number;
  dataCriacao: string;
  dataInicioPrevista: string;
  dataFimPrevista: string;
  status: string;
  valorTotal: number;
  percentualMulta: number;
  itens: {
    id: number;
    unidadeId: number;
    numeroSerie: string;
    valorDiariaContratada: number;
  }[];
}

export interface ReprovacaoResponse {
  id: number;
  status: StatusSolicitacao;
  justificativa: string | null;
}

const SOLICITACOES = "/api/solicitacoes";

export function listarSolicitacoes(): Promise<SolicitacaoResumo[]> {
  return requisitar<SolicitacaoResumo[]>(SOLICITACOES);
}

export function buscarSolicitacao(id: number): Promise<SolicitacaoResponse> {
  return requisitar<SolicitacaoResponse>(`${SOLICITACOES}/${id}`);
}

export function buscarAnaliseSolicitacao(
  id: number,
): Promise<AnaliseSolicitacaoResponse> {
  return requisitar<AnaliseSolicitacaoResponse>(
    `${SOLICITACOES}/${id}/analise`,
  );
}

export function registrarSolicitacao(
  dados: RegistrarSolicitacaoRequest,
): Promise<SolicitacaoResponse> {
  return requisitar<SolicitacaoResponse>(SOLICITACOES, {
    metodo: "POST",
    corpo: dados,
  });
}

export function aprovarSolicitacao(
  id: number,
  dados: AprovacaoRequest,
): Promise<ContratoDTO> {
  return requisitar<ContratoDTO>(`${SOLICITACOES}/${id}/aprovacao`, {
    metodo: "POST",
    corpo: dados,
  });
}

export function reprovarSolicitacao(
  id: number,
  dados: ReprovacaoRequest,
): Promise<ReprovacaoResponse> {
  return requisitar<ReprovacaoResponse>(`${SOLICITACOES}/${id}/reprovacao`, {
    metodo: "POST",
    corpo: dados,
  });
}

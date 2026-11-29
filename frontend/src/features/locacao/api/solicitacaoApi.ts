import { requisitar } from "../../../shared/api/httpClient";

export interface SolicitacaoResumo {
  id: number;
  dataCriacao: string;
}

const SOLICITACOES = "/api/solicitacoes";

export function listarSolicitacoes(): Promise<SolicitacaoResumo[]> {
  return requisitar<SolicitacaoResumo[]>(SOLICITACOES);
}

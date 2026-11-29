export type TipoManutencao = "PREVENTIVA" | "CORRETIVA";
export type StatusManutencao =
  | "AGENDADA"
  | "EM_ANDAMENTO"
  | "CONCLUIDA"
  | "CANCELADA";

export interface Manutencao {
  id: number;
  locadoraId: number;
  numeroSerie: string;
  tipo: TipoManutencao;
  status: StatusManutencao;
  descricao: string;
  dataInicio: string;
  dataPrevista: string;
  dataConclusao: string | null;
  custoGerado: number | null;
  justificativaAtraso: string | null;
  responsavelId: number;
}

export interface IniciarManutencaoRequest {
  numeroSerie: string;
  tipo: TipoManutencao;
  descricao: string;
  dataPrevista: string; // ISO-8601 (Instant)
}

export interface ConcluirManutencaoRequest {
  custoGerado: number;
  justificativaAtraso?: string;
}

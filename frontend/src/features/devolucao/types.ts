export type StatusContrato = "PLANEJADO" | "ATIVO" | "ENCERRADO" | "CANCELADO";

export interface ContratoListagem {
  id: number;
  clienteId: number;
  solicitacaoId: number | null;
  dataInicioPrevista: string;
  dataFimPrevista: string;
  status: StatusContrato;
  valorTotal: number;
}

export interface ItemContrato {
  id: number;
  unidadeId: number;
  dataInicioPrevista: string;
  dataFimPrevista: string;
  dataInicioReal: string | null;
  dataDevolucaoReal: string | null;
}

export interface ContratoDetalhe {
  id: number;
  clienteId: number;
  solicitacaoId: number | null;
  dataCriacao: string;
  dataInicioPrevista: string;
  dataFimPrevista: string;
  status: StatusContrato;
  valorTotal: number;
  percentualMulta: number;
  justificativaCancelamento: string | null;
  itens: ItemContrato[];
}

export interface RegistrarDevolucao {
  itemContratoId: number;
  observacoes: string;
}

export interface Devolucao {
  id: number;
  itemContratoId: number;
  dataDevolucaoReal: string;
  observacoes: string;
  multaAtraso: number;
}

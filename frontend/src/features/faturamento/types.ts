export type StatusFatura = "PENDENTE" | "PAGA" | "VENCIDA" | "CANCELADA"; // Ajuste conforme o enum StatusFatura do Java

export interface Fatura {
  id: number;
  contratoId: number;
  valorLocacao: number;
  valorMulta: number;
  valorTotal: number;
  status: StatusFatura;
  dataEmissao: string;
  dataVencimento: string;
  dataPagamento: string | null;
}

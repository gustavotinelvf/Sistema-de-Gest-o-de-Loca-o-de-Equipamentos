import type { Fatura } from "../../faturamento/types";
import type { Periodo } from "./solicitacoesPorPeriodo";

export interface RecebimentoPorPeriodo {
  periodo: string;
  rotulo: string;
  valor: number;
  quantidade: number;
}

const DIA_MS = 24 * 60 * 60 * 1000;
const formatadorDia = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "UTC",
});
const formatadorMes = new Intl.DateTimeFormat("pt-BR", {
  month: "short",
  year: "2-digit",
  timeZone: "UTC",
});

export function obterRecebimentosPorPeriodo(
  faturas: readonly Fatura[],
  periodo: Periodo,
): RecebimentoPorPeriodo[] {
  const inicio = Date.parse(`${periodo.inicio}T00:00:00Z`);
  const fim = Date.parse(`${periodo.fim}T23:59:59.999Z`);
  if (!Number.isFinite(inicio) || !Number.isFinite(fim) || inicio > fim) {
    return [];
  }

  const inicioMes = new Date(`${periodo.inicio}T00:00:00Z`);
  const fimMes = new Date(`${periodo.fim}T00:00:00Z`);
  const quantidadeDias = Math.floor((fim - inicio) / DIA_MS) + 1;
  const diario = quantidadeDias <= 31;
  const quantidadePeriodos = diario
    ? quantidadeDias
    : (fimMes.getUTCFullYear() - inicioMes.getUTCFullYear()) * 12 +
      fimMes.getUTCMonth() -
      inicioMes.getUTCMonth() +
      1;
  const recebimentos = Array.from({ length: quantidadePeriodos }, (_, indice) => {
    const data = diario
      ? new Date(inicio + indice * DIA_MS)
      : new Date(
          Date.UTC(
            inicioMes.getUTCFullYear(),
            inicioMes.getUTCMonth() + indice,
            1,
          ),
        );
    const chave = data.toISOString().slice(0, diario ? 10 : 7);
    return {
      periodo: chave,
      rotulo: diario ? formatadorDia.format(data) : formatadorMes.format(data),
      valor: 0,
      quantidade: 0,
    };
  });
  const porPeriodo = new Map(
    recebimentos.map((recebimento) => [recebimento.periodo, recebimento]),
  );

  faturas.forEach((fatura) => {
    if (fatura.status !== "PAGA" || !fatura.dataPagamento) return;
    const pagamento = new Date(fatura.dataPagamento);
    if (Number.isNaN(pagamento.getTime()) || pagamento.getTime() < inicio || pagamento.getTime() > fim) {
      return;
    }

    const chave = pagamento.toISOString().slice(0, diario ? 10 : 7);
    const recebimento = porPeriodo.get(chave);
    if (recebimento) {
      recebimento.valor += fatura.valorTotal;
      recebimento.quantidade += 1;
    }
  });

  return recebimentos;
}

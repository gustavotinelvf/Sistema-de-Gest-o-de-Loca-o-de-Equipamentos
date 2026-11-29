import { describe, expect, it } from "vitest";

import type { Fatura } from "../../faturamento/types";
import { obterRecebimentosPorPeriodo } from "./recebimentosPorPeriodo";

function fatura(
  id: number,
  status: Fatura["status"],
  dataPagamento: string | null,
  valorTotal: number,
): Fatura {
  return {
    id,
    contratoId: id,
    valorLocacao: valorTotal,
    valorMulta: 0,
    valorTotal,
    status,
    dataEmissao: "2026-01-01",
    dataVencimento: "2026-01-31",
    dataPagamento,
  };
}

describe("obterRecebimentosPorPeriodo", () => {
  const faturas = [
    fatura(1, "PAGA", "2026-10-02T12:00:00Z", 120),
    fatura(2, "PAGA", "2026-10-30T12:00:00Z", 80),
    fatura(3, "PAGA", "2026-11-23T12:00:00Z", 50),
    fatura(4, "PENDENTE", "2026-11-24T12:00:00Z", 200),
    fatura(5, "PAGA", null, 300),
  ];

  it("soma faturas pagas por mês no intervalo escolhido", () => {
    const resultado = obterRecebimentosPorPeriodo(faturas, {
      inicio: "2026-10-01",
      fim: "2026-11-30",
    });

    expect(resultado.map(({ valor }) => valor)).toEqual([200, 50]);
    expect(resultado.map(({ quantidade }) => quantidade)).toEqual([2, 1]);
  });

  it("mostra recebimentos por dia em intervalos de até 31 dias", () => {
    const resultado = obterRecebimentosPorPeriodo(faturas, {
      inicio: "2026-11-23",
      fim: "2026-11-29",
    });

    expect(resultado).toHaveLength(7);
    expect(resultado[0].valor).toBe(50);
    expect(resultado[0].quantidade).toBe(1);
    expect(resultado[1].valor).toBe(0);
  });
});

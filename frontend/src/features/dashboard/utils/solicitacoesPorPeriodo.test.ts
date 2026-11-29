import { describe, expect, it } from "vitest";

import {
  obterPeriodoPredefinido,
  obterSolicitacoesPorDia,
} from "./solicitacoesPorPeriodo";

describe("filtros de período das solicitações", () => {
  it("cria períodos inclusivos para os atalhos", () => {
    const hoje = new Date("2026-11-29T12:00:00Z");

    expect(obterPeriodoPredefinido("7d", hoje)).toEqual({
      inicio: "2026-11-23",
      fim: "2026-11-29",
    });
    expect(obterPeriodoPredefinido("30d", hoje).inicio).toBe("2026-10-31");
    expect(obterPeriodoPredefinido("6m", hoje).inicio).toBe("2026-05-29");
    expect(obterPeriodoPredefinido("1a", hoje).inicio).toBe("2025-11-29");
  });

  it("agrupa por dia e exclui solicitações fora das datas escolhidas", () => {
    const resultado = obterSolicitacoesPorDia(
      [
        { id: 1, dataCriacao: "2026-11-22T23:59:59Z" },
        { id: 2, dataCriacao: "2026-11-23T00:00:00Z" },
        { id: 3, dataCriacao: "2026-11-23T18:00:00Z" },
        { id: 4, dataCriacao: "2026-11-29T23:59:59Z" },
        { id: 5, dataCriacao: "2026-11-30T00:00:00Z" },
      ],
      { inicio: "2026-11-23", fim: "2026-11-29" },
    );

    expect(resultado).toHaveLength(7);
    expect(resultado[0].quantidade).toBe(2);
    expect(resultado[6].quantidade).toBe(1);
    expect(resultado.reduce((total, dia) => total + dia.quantidade, 0)).toBe(3);
  });
});

import { describe, expect, it } from "vitest";

import { obterSolicitacoesPorSemana } from "./solicitacoesPorSemana";

describe("obterSolicitacoesPorSemana", () => {
  it("agrupa por semanas de segunda a domingo e limita às oito semanas recentes", () => {
    const solicitacoes = [
      { id: 1, dataCriacao: "2026-10-05T00:00:00Z" },
      { id: 2, dataCriacao: "2026-10-11T23:59:59Z" },
      { id: 3, dataCriacao: "2026-10-12T00:00:00Z" },
      { id: 4, dataCriacao: "2026-11-23T09:30:00Z" },
      { id: 5, dataCriacao: "2026-10-04T23:59:59Z" },
      { id: 6, dataCriacao: "2026-11-30T00:00:00Z" },
    ];

    const resultado = obterSolicitacoesPorSemana(
      solicitacoes,
      new Date("2026-11-29T12:00:00Z"),
    );

    expect(resultado).toHaveLength(8);
    expect(resultado[0]).toMatchObject({
      semanaInicio: "2026-10-05",
      quantidade: 2,
    });
    expect(resultado[1]).toMatchObject({
      semanaInicio: "2026-10-12",
      quantidade: 1,
    });
    expect(resultado[7]).toMatchObject({
      semanaInicio: "2026-11-23",
      quantidade: 1,
    });
    expect(resultado.reduce((total, semana) => total + semana.quantidade, 0)).toBe(
      4,
    );
  });

  it("mantém as semanas vazias com contagem zero", () => {
    const resultado = obterSolicitacoesPorSemana(
      [],
      new Date("2026-11-29T12:00:00Z"),
    );

    expect(resultado).toHaveLength(8);
    expect(resultado.every((semana) => semana.quantidade === 0)).toBe(true);
  });
});

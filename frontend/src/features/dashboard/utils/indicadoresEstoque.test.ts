import { describe, expect, it } from "vitest";

import type { UnidadeEquipamento } from "../../equipamento/types";
import { obterIndicadoresUnidades } from "./indicadoresEstoque";

const esperados = [
  { status: "DISPONIVEL", rotulo: "Disponíveis", quantidade: 635 },
  { status: "LOCADA", rotulo: "Locadas", quantidade: 144 },
  { status: "EM_VISTORIA", rotulo: "Em vistoria", quantidade: 32 },
  { status: "EM_MANUTENCAO", rotulo: "Em manutenção", quantidade: 23 },
  { status: "INDISPONIVEL", rotulo: "Indisponíveis", quantidade: 3 },
] as const;

function criarUnidade(
  id: number,
  ativo: boolean,
  status: UnidadeEquipamento["status"],
  categoria = "Geral",
): UnidadeEquipamento {
  return {
    id,
    modeloId: 1,
    modeloNome: "Equipamento",
    categoria,
    numeroSerie: `SERIE-${id}`,
    status,
    ativo,
  };
}

describe("obterIndicadoresUnidades", () => {
  it("agrega cada status e exclui unidades inativas", () => {
    let id = 1;
    const unidadesAtivas = esperados.flatMap(({ status, quantidade }) =>
      Array.from({ length: quantidade }, () =>
        criarUnidade(id++, true, status),
      ),
    );
    const unidadesInativas = esperados.map(({ status }) =>
      criarUnidade(id++, false, status),
    );

    const indicadores = obterIndicadoresUnidades([
      ...unidadesAtivas,
      ...unidadesInativas,
    ]);

    expect(indicadores.totalAtivas).toBe(837);
    expect(indicadores.porStatus).toEqual(
      esperados.map(({ rotulo, quantidade }) => ({ rotulo, quantidade })),
    );
    expect(
      indicadores.porStatus.reduce(
        (total, indicador) => total + indicador.quantidade,
        0,
      ),
    ).toBe(indicadores.totalAtivas);
  });

  it("retorna zero para cada status quando não há unidades", () => {
    const indicadores = obterIndicadoresUnidades([]);

    expect(indicadores.totalAtivas).toBe(0);
    expect(indicadores.disponiveis).toBe(0);
    expect(indicadores.locadas).toBe(0);
    expect(indicadores.porStatus.map(({ quantidade }) => quantidade)).toEqual([
      0, 0, 0, 0, 0,
    ]);
  });

  it("agrupa unidades ativas por categoria e status", () => {
    const indicadores = obterIndicadoresUnidades([
      criarUnidade(1, true, "DISPONIVEL", "Projetores"),
      criarUnidade(2, true, "LOCADA", "Projetores"),
      criarUnidade(3, true, "EM_VISTORIA", "Projetores"),
      criarUnidade(4, true, "LOCADA", "Áudio"),
      criarUnidade(5, false, "EM_MANUTENCAO", "Áudio"),
      criarUnidade(6, false, "DISPONIVEL", "Inativa"),
    ]);

    expect(indicadores.porCategoria).toEqual([
      {
        categoria: "Projetores",
        total: 3,
        DISPONIVEL: 1,
        LOCADA: 1,
        EM_VISTORIA: 1,
        EM_MANUTENCAO: 0,
        INDISPONIVEL: 0,
      },
      {
        categoria: "Áudio",
        total: 1,
        DISPONIVEL: 0,
        LOCADA: 1,
        EM_VISTORIA: 0,
        EM_MANUTENCAO: 0,
        INDISPONIVEL: 0,
      },
    ]);
  });
});

import type { UnidadeEquipamento } from "../../equipamento/types";

export interface QuantidadeUnidadesPorStatus {
  rotulo: string;
  quantidade: number;
}

export interface QuantidadeUnidadesPorCategoria {
  categoria: string;
  total: number;
  DISPONIVEL: number;
  LOCADA: number;
  EM_VISTORIA: number;
  EM_MANUTENCAO: number;
  INDISPONIVEL: number;
}

export interface IndicadoresUnidades {
  totalAtivas: number;
  disponiveis: number;
  locadas: number;
  porStatus: QuantidadeUnidadesPorStatus[];
  porCategoria: QuantidadeUnidadesPorCategoria[];
}

const STATUS_UNIDADES = [
  { status: "DISPONIVEL", rotulo: "Disponíveis" },
  { status: "LOCADA", rotulo: "Locadas" },
  { status: "EM_VISTORIA", rotulo: "Em vistoria" },
  { status: "EM_MANUTENCAO", rotulo: "Em manutenção" },
  { status: "INDISPONIVEL", rotulo: "Indisponíveis" },
] as const;

export function obterIndicadoresUnidades(
  unidades: readonly UnidadeEquipamento[],
): IndicadoresUnidades {
  const unidadesAtivas = unidades.filter((unidade) => unidade.ativo);
  const porStatus = STATUS_UNIDADES.map(({ status, rotulo }) => ({
    rotulo,
    quantidade: unidadesAtivas.filter((unidade) => unidade.status === status)
      .length,
  }));
  const categorias = new Map<string, QuantidadeUnidadesPorCategoria>();

  for (const unidade of unidadesAtivas) {
    const quantidade = categorias.get(unidade.categoria) ?? {
      categoria: unidade.categoria,
      total: 0,
      DISPONIVEL: 0,
      LOCADA: 0,
      EM_VISTORIA: 0,
      EM_MANUTENCAO: 0,
      INDISPONIVEL: 0,
    };
    quantidade[unidade.status] += 1;
    categorias.set(unidade.categoria, quantidade);
  }

  const totalPorCategoria = (categoria: QuantidadeUnidadesPorCategoria) =>
    STATUS_UNIDADES.reduce(
      (total, { status }) => total + categoria[status],
      0,
    );
  const porCategoria = Array.from(categorias.values())
    .map((categoria) => ({
      ...categoria,
      total: totalPorCategoria(categoria),
    }))
    .sort(
      (a, b) =>
        b.total - a.total ||
        a.categoria.localeCompare(b.categoria, "pt-BR"),
    );

  return {
    totalAtivas: unidadesAtivas.length,
    disponiveis: porStatus[0].quantidade,
    locadas: porStatus[1].quantidade,
    porStatus,
    porCategoria,
  };
}

import type { UnidadeEquipamento } from "../../equipamento/types";

export interface QuantidadeUnidadesPorStatus {
  rotulo: string;
  quantidade: number;
}

export interface IndicadoresUnidades {
  totalAtivas: number;
  disponiveis: number;
  locadas: number;
  porStatus: QuantidadeUnidadesPorStatus[];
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

  return {
    totalAtivas: unidadesAtivas.length,
    disponiveis: porStatus[0].quantidade,
    locadas: porStatus[1].quantidade,
    porStatus,
  };
}

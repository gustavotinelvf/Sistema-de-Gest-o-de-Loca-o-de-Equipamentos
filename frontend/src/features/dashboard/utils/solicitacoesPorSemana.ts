import type { SolicitacaoResumo } from "../../locacao/api/solicitacaoApi";

export interface SolicitacoesPorSemana {
  semanaInicio: string;
  rotulo: string;
  quantidade: number;
}

const formatador = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "UTC",
});

export function obterSolicitacoesPorSemana(
  solicitacoes: readonly SolicitacaoResumo[],
  hoje = new Date(),
): SolicitacoesPorSemana[] {
  const inicioAtual = new Date(`${semanaUtc(hoje)}T00:00:00Z`);
  const semanas = Array.from({ length: 8 }, (_, indice) => {
    const inicio = new Date(inicioAtual);
    inicio.setUTCDate(inicio.getUTCDate() - (7 - indice) * 7);
    return {
      semanaInicio: inicio.toISOString().slice(0, 10),
      rotulo: formatador.format(inicio),
      quantidade: 0,
    };
  });
  const porInicio = new Map(
    semanas.map((semana) => [semana.semanaInicio, semana]),
  );

  solicitacoes.forEach(({ dataCriacao }) => {
    const data = new Date(dataCriacao);
    if (!Number.isNaN(data.getTime())) {
      const semana = porInicio.get(semanaUtc(data));
      if (semana) semana.quantidade += 1;
    }
  });

  return semanas;
}

function semanaUtc(data: Date): string {
  const inicio = new Date(
    Date.UTC(data.getUTCFullYear(), data.getUTCMonth(), data.getUTCDate()),
  );
  inicio.setUTCDate(inicio.getUTCDate() - ((inicio.getUTCDay() + 6) % 7));
  return inicio.toISOString().slice(0, 10);
}

import type { SolicitacaoResumo } from "../../locacao/api/solicitacaoApi";

export type AtalhoPeriodo = "7d" | "30d" | "6m" | "1a";

export interface Periodo {
  inicio: string;
  fim: string;
}

export interface SolicitacoesPorDia {
  data: string;
  rotulo: string;
  quantidade: number;
}

const DIA_MS = 24 * 60 * 60 * 1000;
const formatador = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "UTC",
});

export function obterPeriodoPredefinido(
  atalho: AtalhoPeriodo,
  hoje = new Date(),
): Periodo {
  const fim = new Date(
    Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), hoje.getUTCDate()),
  );
  const inicio = new Date(fim);

  if (atalho === "7d" || atalho === "30d") {
    inicio.setUTCDate(inicio.getUTCDate() - (atalho === "7d" ? 6 : 29));
  } else {
    const dia = inicio.getUTCDate();
    const meses = atalho === "6m" ? 6 : 12;
    inicio.setUTCDate(1);
    inicio.setUTCMonth(inicio.getUTCMonth() - meses);
    const ultimoDia = new Date(
      Date.UTC(inicio.getUTCFullYear(), inicio.getUTCMonth() + 1, 0),
    ).getUTCDate();
    inicio.setUTCDate(Math.min(dia, ultimoDia));
  }

  return {
    inicio: inicio.toISOString().slice(0, 10),
    fim: fim.toISOString().slice(0, 10),
  };
}

export function obterSolicitacoesPorDia(
  solicitacoes: readonly SolicitacaoResumo[],
  periodo: Periodo,
): SolicitacoesPorDia[] {
  const inicio = Date.parse(`${periodo.inicio}T00:00:00Z`);
  const fim = Date.parse(`${periodo.fim}T23:59:59.999Z`);
  if (!Number.isFinite(inicio) || !Number.isFinite(fim) || inicio > fim) {
    return [];
  }

  const dias = Math.floor((fim - inicio) / DIA_MS) + 1;
  const dados = Array.from({ length: dias }, (_, indice) => {
    const data = new Date(inicio + indice * DIA_MS);
    return {
      data: data.toISOString().slice(0, 10),
      rotulo: formatador.format(data),
      quantidade: 0,
    };
  });
  const porData = new Map(dados.map((dia) => [dia.data, dia]));

  solicitacoes.forEach(({ dataCriacao }) => {
    const data = new Date(dataCriacao);
    if (Number.isNaN(data.getTime())) return;
    const dia = porData.get(data.toISOString().slice(0, 10));
    if (dia) dia.quantidade += 1;
  });

  return dados;
}

import { requisitar } from "../../../shared/api/httpClient";
import type {
  Manutencao,
  IniciarManutencaoRequest,
  ConcluirManutencaoRequest,
} from "../types";

const BASE_MANUTENCOES = "/api/manutencoes";

export function iniciarManutencao(
  dados: IniciarManutencaoRequest,
): Promise<Manutencao> {
  return requisitar<Manutencao>(BASE_MANUTENCOES, {
    metodo: "POST",
    corpo: dados,
  });
}

export function concluirManutencao(
  id: number,
  dados: ConcluirManutencaoRequest,
): Promise<Manutencao> {
  return requisitar<Manutencao>(`${BASE_MANUTENCOES}/${id}/conclusao`, {
    metodo: "POST",
    corpo: dados,
  });
}

export function buscarHistorico(numeroSerie: string): Promise<Manutencao[]> {
  const parametros = new URLSearchParams();
  parametros.set("numeroSerie", numeroSerie.trim());

  return requisitar<Manutencao[]>(
    `${BASE_MANUTENCOES}?${parametros.toString()}`,
  );
}

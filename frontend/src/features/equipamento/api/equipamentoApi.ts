import { requisitar } from "../../../shared/api/httpClient";

import type {
  ModeloEquipamento,
  NovoModeloEquipamento,
  UnidadeEquipamento,
  NovaUnidadeEquipamento,
  AlterarNumeroSerie,
  FiltrosModeloEquipamento,
  FiltrosUnidadeEquipamento,
} from "../types";

const MODELOS = "/api/modelos-equipamento";
const UNIDADES = "/api/unidades-equipamento";

function montarConsulta(
  filtros: Record<string, string | number | boolean | undefined>,
): string {
  const parametros = new URLSearchParams();

  Object.entries(filtros).forEach(([chave, valor]) => {
    if (valor !== undefined && valor !== "") {
      parametros.set(chave, String(valor));
    }
  });

  const consulta = parametros.toString();

  return consulta ? `?${consulta}` : "";
}

// MODELOS DE EQUIPAMENTO

export function listarModelos(
  filtros: FiltrosModeloEquipamento = {},
): Promise<ModeloEquipamento[]> {
  return requisitar<ModeloEquipamento[]>(
    `${MODELOS}${montarConsulta({ ...filtros })}`,
  );
}

export function listarCategorias(): Promise<string[]> {
  return requisitar<string[]>(`${MODELOS}/categorias`);
}

export function buscarModelo(id: number): Promise<ModeloEquipamento> {
  return requisitar<ModeloEquipamento>(`${MODELOS}/${id}`);
}

export function criarModelo(
  dados: NovoModeloEquipamento,
): Promise<ModeloEquipamento> {
  return requisitar<ModeloEquipamento>(MODELOS, {
    metodo: "POST",
    corpo: dados,
  });
}

export function atualizarModelo(
  id: number,
  dados: NovoModeloEquipamento,
): Promise<ModeloEquipamento> {
  return requisitar<ModeloEquipamento>(`${MODELOS}/${id}`, {
    metodo: "PUT",
    corpo: dados,
  });
}

export function inativarModelo(id: number): Promise<ModeloEquipamento> {
  return requisitar<ModeloEquipamento>(`${MODELOS}/${id}/inativar`, {
    metodo: "POST",
  });
}

export function reativarModelo(id: number): Promise<ModeloEquipamento> {
  return requisitar<ModeloEquipamento>(`${MODELOS}/${id}/reativar`, {
    metodo: "POST",
  });
}

// UNIDADES FÍSICAS

export function listarUnidades(
  filtros: FiltrosUnidadeEquipamento = {},
): Promise<UnidadeEquipamento[]> {
  return requisitar<UnidadeEquipamento[]>(
    `${UNIDADES}${montarConsulta({ ...filtros })}`,
  );
}

export function buscarUnidade(id: number): Promise<UnidadeEquipamento> {
  return requisitar<UnidadeEquipamento>(`${UNIDADES}/${id}`);
}

export function criarUnidade(
  dados: NovaUnidadeEquipamento,
): Promise<UnidadeEquipamento> {
  return requisitar<UnidadeEquipamento>(UNIDADES, {
    metodo: "POST",
    corpo: dados,
  });
}

export function atualizarNumeroSerie(
  id: number,
  dados: AlterarNumeroSerie,
): Promise<UnidadeEquipamento> {
  return requisitar<UnidadeEquipamento>(`${UNIDADES}/${id}`, {
    metodo: "PUT",
    corpo: dados,
  });
}

export function inativarUnidade(id: number): Promise<UnidadeEquipamento> {
  return requisitar<UnidadeEquipamento>(`${UNIDADES}/${id}/inativar`, {
    metodo: "POST",
  });
}

export function reativarUnidade(id: number): Promise<UnidadeEquipamento> {
  return requisitar<UnidadeEquipamento>(`${UNIDADES}/${id}/reativar`, {
    metodo: "POST",
  });
}

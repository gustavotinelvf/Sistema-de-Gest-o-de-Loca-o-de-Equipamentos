import { requisitar } from "../../../shared/api/httpClient";
import type {
  ContratoListagem,
  ContratoDetalhe,
  RegistrarDevolucao,
  Devolucao,
} from "../types";

const BASE_CONTRATOS = "/api/contratos";
const BASE_DEVOLUCOES = "/api/devolucoes";

// ==================================================
// LISTAR CONTRATOS ATIVOS
// ==================================================
export function listarContratosAtivos(): Promise<ContratoListagem[]> {
  const parametros = new URLSearchParams();
  parametros.set("status", "ATIVO");

  return requisitar<ContratoListagem[]>(
    `${BASE_CONTRATOS}?${parametros.toString()}`,
  );
}

// ==================================================
// BUSCAR CONTRATO POR ID
// ==================================================
export function buscarContratoPorId(id: number): Promise<ContratoDetalhe> {
  return requisitar<ContratoDetalhe>(`${BASE_CONTRATOS}/${id}`);
}

// ==================================================
// REGISTRAR DEVOLUÇÃO
// ==================================================
export function registrarDevolucao(
  dados: RegistrarDevolucao,
): Promise<Devolucao> {
  return requisitar<Devolucao>(BASE_DEVOLUCOES, {
    metodo: "POST",
    corpo: dados,
  });
}

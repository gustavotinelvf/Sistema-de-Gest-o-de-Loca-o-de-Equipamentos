import { requisitar } from "../../../shared/api/httpClient";
import type { Fatura } from "../types";

const BASE_FATURAS = "/api/faturas";

export function listarFaturas(): Promise<Fatura[]> {
  return requisitar<Fatura[]>(BASE_FATURAS);
}

export function registrarPagamentoFatura(id: number): Promise<Fatura> {
  return requisitar<Fatura>(`${BASE_FATURAS}/${id}/pagamento`, {
    metodo: "POST",
  });
}

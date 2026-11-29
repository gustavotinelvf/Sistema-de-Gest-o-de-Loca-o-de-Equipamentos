import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import { useAuth } from "../../acesso/auth/useAuth";
import { listarFaturas, registrarPagamentoFatura } from "../api/faturamentoApi";
import type { Fatura } from "../types";
import { FaturamentoPage } from "./FaturamentoPage";

vi.mock("../../acesso/auth/useAuth", () => ({
  useAuth: vi.fn(),
}));

vi.mock("../api/faturamentoApi", () => ({
  listarFaturas: vi.fn(),
  registrarPagamentoFatura: vi.fn(),
}));

const faturas: Fatura[] = Array.from({ length: 11 }, (_, indice) => ({
  id: indice + 1,
  contratoId: indice + 101,
  valorLocacao: 100,
  valorMulta: 0,
  valorTotal: 100,
  status: "PENDENTE",
  dataEmissao: "2026-01-01",
  dataVencimento: "2026-02-01",
  dataPagamento: null,
}));

beforeEach(() => {
  vi.mocked(useAuth).mockReturnValue({
    sessao: {
      perfil: "GERENTE",
      token: "token-de-teste",
      expiraEm: "2099-12-31T23:59:59Z",
    },
    entrar: vi.fn(),
    sair: vi.fn(),
  });
  vi.mocked(listarFaturas).mockResolvedValue(faturas);
  vi.mocked(registrarPagamentoFatura).mockResolvedValue({
    id: 1,
    contratoId: 101,
    valorLocacao: 100,
    valorMulta: 0,
    valorTotal: 100,
    status: "PAGA",
    dataEmissao: "2026-01-01",
    dataVencimento: "2026-02-01",
    dataPagamento: "2026-02-01",
  });
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("FaturamentoPage", () => {
  it("pagina as faturas e permite avançar para a próxima página", async () => {
    render(<FaturamentoPage />);

    expect(await screen.findByText("#1")).toBeInTheDocument();
    expect(screen.getByText("#10")).toBeInTheDocument();
    expect(screen.queryByText("#11")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));

    expect(await screen.findByText("#11")).toBeInTheDocument();
    expect(screen.queryByText("#1")).not.toBeInTheDocument();
  });
});

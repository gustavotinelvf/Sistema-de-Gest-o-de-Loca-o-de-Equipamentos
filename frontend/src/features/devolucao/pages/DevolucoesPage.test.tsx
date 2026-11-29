import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import { useAuth } from "../../acesso/auth/useAuth";
import {
  buscarContratoPorId,
  listarContratosAtivos,
} from "../api/devolucaoApi";
import type { ContratoListagem } from "../types";
import { DevolucoesPage } from "./DevolucoesPage";

vi.mock("../../acesso/auth/useAuth", () => ({
  useAuth: vi.fn(),
}));

vi.mock("../api/devolucaoApi", () => ({
  buscarContratoPorId: vi.fn(),
  listarContratosAtivos: vi.fn(),
  registrarDevolucao: vi.fn(),
}));

const contratos: ContratoListagem[] = Array.from(
  { length: 11 },
  (_, indice) => ({
    id: indice + 1,
    clienteId: indice + 101,
    solicitacaoId: null,
    dataInicioPrevista: "2026-01-01",
    dataFimPrevista: "2026-02-01",
    status: "ATIVO",
    valorTotal: 100,
  }),
);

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
  vi.mocked(listarContratosAtivos).mockResolvedValue(contratos);
  vi.mocked(buscarContratoPorId).mockResolvedValue({
    id: 1,
    clienteId: 101,
    solicitacaoId: null,
    dataCriacao: "2026-01-01",
    dataInicioPrevista: "2026-01-01",
    dataFimPrevista: "2026-02-01",
    status: "ATIVO",
    valorTotal: 100,
    percentualMulta: 0,
    justificativaCancelamento: null,
    itens: [],
  });
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("DevolucoesPage", () => {
  it("pagina os contratos ativos e permite avançar para a próxima página", async () => {
    render(<DevolucoesPage />);

    expect(await screen.findByText("#1")).toBeInTheDocument();
    expect(screen.getByText("#10")).toBeInTheDocument();
    expect(screen.queryByText("#11")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));

    expect(await screen.findByText("#11")).toBeInTheDocument();
    expect(screen.queryByText("#1")).not.toBeInTheDocument();
  });
});

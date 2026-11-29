import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import { useAuth } from "../../acesso/auth/useAuth";
import { buscarHistorico } from "../api/manutencaoApi";
import type { Manutencao } from "../types";
import { ManutencaoPage } from "./ManutencaoPage";

vi.mock("../../acesso/auth/useAuth", () => ({
  useAuth: vi.fn(),
}));

vi.mock("../api/manutencaoApi", () => ({
  buscarHistorico: vi.fn(),
  iniciarManutencao: vi.fn(),
  concluirManutencao: vi.fn(),
}));

const historico: Manutencao[] = Array.from({ length: 11 }, (_, indice) => ({
  id: indice + 1,
  locadoraId: 1,
  numeroSerie: "SERIE-TESTE",
  tipo: "PREVENTIVA",
  status: "EM_ANDAMENTO",
  descricao: "Manutenção preventiva",
  dataInicio: "2026-01-01T10:00:00Z",
  dataPrevista: "2026-02-01T10:00:00Z",
  dataConclusao: null,
  custoGerado: null,
  justificativaAtraso: null,
  responsavelId: 1,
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
  vi.mocked(buscarHistorico).mockResolvedValue(historico);
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("ManutencaoPage", () => {
  it("pagina o histórico e permite avançar para a próxima página", async () => {
    render(<ManutencaoPage />);

    fireEvent.change(screen.getByLabelText("Buscar por Número de Série"), {
      target: { value: "SERIE-TESTE" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Pesquisar" }));

    expect(await screen.findByText("#1")).toBeInTheDocument();
    expect(screen.getByText("#10")).toBeInTheDocument();
    expect(screen.queryByText("#11")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));

    expect(await screen.findByText("#11")).toBeInTheDocument();
    expect(screen.queryByText("#1")).not.toBeInTheDocument();
  });
});

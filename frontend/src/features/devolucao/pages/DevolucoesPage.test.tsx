import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Perfil } from "../../../shared/api/sessao";
import {
  buscarContratoPorId,
  listarContratosAtivos,
} from "../api/devolucaoApi";
import type { ContratoDetalhe, ContratoListagem, Devolucao } from "../types";
import { DevolucoesPage } from "./DevolucoesPage";

const autenticacao = vi.hoisted(() => ({
  perfil: "FINANCEIRO" as Perfil,
}));

vi.mock("../../acesso/auth/useAuth", () => ({
  useAuth: () => ({
    sessao: { perfil: autenticacao.perfil },
  }),
}));

vi.mock("../api/devolucaoApi", () => ({
  listarContratosAtivos: vi.fn(),
  buscarContratoPorId: vi.fn(),
}));

vi.mock("../components/RegistrarDevolucaoModal", () => ({
  RegistrarDevolucaoModal: ({
    itemContratoId,
    aoSucesso,
  }: {
    itemContratoId: number;
    aoSucesso: (devolucao: Devolucao) => void;
  }) => (
    <div role="dialog">
      <p>Devolução do item #{itemContratoId}</p>
      <button
        type="button"
        onClick={() =>
          aoSucesso({
            id: 9,
            itemContratoId,
            dataDevolucaoReal: "2026-01-10T12:00:00Z",
            observacoes: "",
            multaAtraso: 0,
          })
        }
      >
        Simular devolução concluída
      </button>
    </div>
  ),
}));

const contrato: ContratoListagem = {
  id: 21,
  clienteId: 5,
  solicitacaoId: null,
  dataInicioPrevista: "2026-01-01",
  dataFimPrevista: "2026-01-10",
  status: "ATIVO",
  valorTotal: 500,
};

const detalhe: ContratoDetalhe = {
  id: 21,
  clienteId: 5,
  solicitacaoId: null,
  dataCriacao: "2026-01-01T10:00:00Z",
  dataInicioPrevista: "2026-01-01",
  dataFimPrevista: "2026-01-10",
  status: "ATIVO",
  valorTotal: 500,
  percentualMulta: 2,
  justificativaCancelamento: null,
  itens: [
    {
      id: 34,
      unidadeId: 8,
      dataInicioPrevista: "2026-01-01",
      dataFimPrevista: "2026-01-10",
      dataInicioReal: "2026-01-01T10:00:00Z",
      dataDevolucaoReal: null,
    },
  ],
};

async function abrirContrato(perfil: Perfil) {
  autenticacao.perfil = perfil;
  vi.mocked(listarContratosAtivos).mockResolvedValue([contrato]);
  vi.mocked(buscarContratoPorId).mockResolvedValue(detalhe);

  render(<DevolucoesPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Ver Itens" }));

  return screen.findByRole("button", { name: "Registrar Devolução" });
}

describe("permissões de devolução", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("permite ao Financeiro registrar uma devolução", async () => {
    const botao = await abrirContrato("FINANCEIRO");

    expect(botao).toBeEnabled();
    fireEvent.click(botao);

    expect(await screen.findByRole("dialog")).toHaveTextContent(
      "Devolução do item #34",
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Simular devolução concluída" }),
    );

    expect(await screen.findByRole("status")).toHaveTextContent(
      "A fatura do contrato #21 foi gerada e está disponível em Faturamento.",
    );
  });

  it("mantém o registro desabilitado para o Atendente", async () => {
    expect(await abrirContrato("ATENDENTE")).toBeDisabled();
  });
});

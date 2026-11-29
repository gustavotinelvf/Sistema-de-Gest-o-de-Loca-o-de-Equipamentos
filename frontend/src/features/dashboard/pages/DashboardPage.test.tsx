import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Perfil } from "../../../shared/api/sessao";
import type { UnidadeEquipamento } from "../../equipamento/types";
import { useAuth } from "../../acesso/auth/useAuth";
import { useUnidadesEquipamento } from "../../equipamento/hooks/useEquipamentos";
import { listarSolicitacoes } from "../../locacao/api/solicitacaoApi";
import { DashboardPage } from "./DashboardPage";

vi.mock("../../acesso/auth/useAuth", () => ({
  useAuth: vi.fn(),
}));
vi.mock("../../equipamento/hooks/useEquipamentos", () => ({
  useUnidadesEquipamento: vi.fn(),
}));
vi.mock("../../locacao/api/solicitacaoApi", () => ({
  listarSolicitacoes: vi.fn(),
}));

const recarregar = vi.fn();

function unidade(
  id: number,
  ativo: boolean,
  status: UnidadeEquipamento["status"],
): UnidadeEquipamento {
  return {
    id,
    modeloId: 1,
    modeloNome: "Projetor",
    categoria: "Vídeo",
    numeroSerie: `P-${id}`,
    status,
    ativo,
  };
}

function autenticarComo(perfil: Perfil) {
  vi.mocked(useAuth).mockReturnValue({
    sessao: {
      token: "token",
      perfil,
      expiraEm: "2099-01-01T00:00:00Z",
    },
    entrar: vi.fn(),
    sair: vi.fn(),
  });
}

function verificarCartao(
  regiao: HTMLElement,
  titulo: string,
  valor: number,
) {
  const cartao = within(regiao)
    .getAllByRole("article")
    .find((elemento) => within(elemento).queryByText(titulo));

  if (!cartao) {
    throw new Error(`Cartão não encontrado: ${titulo}`);
  }

  expect(within(cartao).getByText(String(valor))).toBeTruthy();
}

describe("DashboardPage — indicadores de estoque", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    autenticarComo("GERENTE");
    vi.mocked(useUnidadesEquipamento).mockReturnValue({
      dados: [
        unidade(1, true, "DISPONIVEL"),
        unidade(2, true, "LOCADA"),
        unidade(3, true, "EM_VISTORIA"),
        unidade(4, false, "DISPONIVEL"),
        unidade(5, false, "LOCADA"),
      ],
      carregando: false,
      erro: null,
      recarregar,
    });
    vi.mocked(listarSolicitacoes).mockResolvedValue([]);
  });

  it("conta somente unidades ativas nos três cartões", () => {
    render(<DashboardPage />);

    const estoque = screen.getByRole("region", {
      name: "Indicadores de estoque",
    });

    verificarCartao(estoque, "Unidades ativas", 3);
    verificarCartao(estoque, "Disponíveis agora", 1);
    verificarCartao(estoque, "Unidades locadas", 1);
    expect(useUnidadesEquipamento).toHaveBeenCalledTimes(1);
  });

  it("mostra zero após uma consulta bem-sucedida sem unidades", () => {
    vi.mocked(useUnidadesEquipamento).mockReturnValue({
      dados: [],
      carregando: false,
      erro: null,
      recarregar,
    });

    render(<DashboardPage />);

    const estoque = screen.getByRole("region", {
      name: "Indicadores de estoque",
    });

    verificarCartao(estoque, "Unidades ativas", 0);
    verificarCartao(estoque, "Disponíveis agora", 0);
    verificarCartao(estoque, "Unidades locadas", 0);
    expect(
      within(
        screen.getByRole("region", {
          name: "Unidades ativas por status",
        }),
      ).getByRole("status"),
    ).toHaveTextContent("Nenhuma unidade ativa para exibir.");
  });

  it("apresenta estado de carregamento do gráfico", () => {
    vi.mocked(useUnidadesEquipamento).mockReturnValue({
      dados: null,
      carregando: true,
      erro: null,
      recarregar,
    });

    render(<DashboardPage />);

    const grafico = screen.getByRole("region", {
      name: "Unidades ativas por status",
    });
    expect(within(grafico).getByRole("status")).toHaveTextContent(
      "Carregando gráfico…",
    );
    expect(grafico).toHaveAttribute("aria-busy", "true");
  });

  it("não consulta unidades para FINANCEIRO", () => {
    autenticarComo("FINANCEIRO");

    render(<DashboardPage />);

    expect(
      screen.queryByRole("region", { name: "Indicadores de estoque" }),
    ).toBeNull();
    expect(useUnidadesEquipamento).not.toHaveBeenCalled();
    expect(listarSolicitacoes).not.toHaveBeenCalled();
  });

  it("mostra o gráfico de solicitações para ATENDENTE", () => {
    autenticarComo("ATENDENTE");

    render(<DashboardPage />);

    expect(
      screen.getByRole("region", {
        name: "Solicitações criadas por semana",
      }),
    ).toBeInTheDocument();
    expect(listarSolicitacoes).toHaveBeenCalledTimes(1);
  });

  it("permite tentar novamente quando a lista de solicitações falha", async () => {
    vi.mocked(listarSolicitacoes)
      .mockRejectedValueOnce(new Error("Falha na consulta"))
      .mockResolvedValueOnce([]);

    render(<DashboardPage />);
    const grafico = screen.getByRole("region", {
      name: "Solicitações criadas por semana",
    });

    expect(await within(grafico).findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar as solicitações: Falha na consulta",
    );
    fireEvent.click(
      within(grafico).getByRole("button", { name: "Tentar novamente" }),
    );
    await waitFor(() =>
      expect(within(grafico).getByRole("status")).toHaveTextContent(
        "Nenhuma solicitação criada nas últimas oito semanas.",
      ),
    );
    expect(listarSolicitacoes).toHaveBeenCalledTimes(2);
  });

  it("exibe o erro e permite recarregar a consulta", () => {
    vi.mocked(useUnidadesEquipamento).mockReturnValue({
      dados: null,
      carregando: false,
      erro: "Falha na consulta",
      recarregar,
    });

    render(<DashboardPage />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Não foi possível carregar as unidades: Falha na consulta",
    );
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(recarregar).toHaveBeenCalledTimes(1);
  });
});

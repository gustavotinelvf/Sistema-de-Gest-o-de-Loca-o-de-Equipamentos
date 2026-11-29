import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Perfil } from "../../../shared/api/sessao";
import type { Fatura } from "../../faturamento/types";
import type { UnidadeEquipamento } from "../../equipamento/types";
import { listarFaturas } from "../../faturamento/api/faturamentoApi";
import { useAuth } from "../../acesso/auth/useAuth";
import { useUnidadesEquipamento } from "../../equipamento/hooks/useEquipamentos";
import { listarSolicitacoes } from "../../locacao/api/solicitacaoApi";
import { obterPeriodoPredefinido } from "../utils/solicitacoesPorPeriodo";
import { DashboardPage } from "./DashboardPage";

vi.mock("../../acesso/auth/useAuth", () => ({
  useAuth: vi.fn(),
}));
vi.mock("../../equipamento/hooks/useEquipamentos", () => ({
  useUnidadesEquipamento: vi.fn(),
}));
vi.mock("../../faturamento/api/faturamentoApi", () => ({
  listarFaturas: vi.fn(),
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

function fatura(
  id: number,
  status: Fatura["status"],
  dataPagamento: string | null,
  valorTotal: number,
): Fatura {
  return {
    id,
    contratoId: id,
    valorLocacao: valorTotal,
    valorMulta: 0,
    valorTotal,
    status,
    dataEmissao: "2026-01-01",
    dataVencimento: "2026-01-31",
    dataPagamento,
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

function obterCartao(regiao: HTMLElement, titulo: string) {
  const cartao = within(regiao)
    .getAllByRole("article")
    .find((elemento) => within(elemento).queryByText(titulo));

  if (!cartao) {
    throw new Error(`Cartão não encontrado: ${titulo}`);
  }

  return cartao;
}

function verificarCartao(regiao: HTMLElement, titulo: string, valor: number) {
  expect(
    within(obterCartao(regiao, titulo)).getByText(String(valor)),
  ).toBeTruthy();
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
    vi.mocked(listarFaturas).mockResolvedValue([]);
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
    expect(listarFaturas).toHaveBeenCalledTimes(1);
  });

  it("mostra os cartões de faturamento antes dos gráficos de estoque", async () => {
    const ontem = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const hoje = new Date().toISOString();
    vi.mocked(listarFaturas).mockResolvedValue([
      fatura(1, "PAGA", ontem, 100),
      fatura(2, "PAGA", hoje, 300),
      fatura(3, "PENDENTE", hoje, 500),
    ]);

    render(<DashboardPage />);

    const faturamento = screen.getByRole("region", { name: "Faturamento" });
    const estoque = screen.getByRole("region", {
      name: "Indicadores de estoque",
    });

    expect(
      faturamento.compareDocumentPosition(estoque) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    await waitFor(() => {
      expect(obterCartao(faturamento, "Recebido no período")).toHaveTextContent(
        "400,00",
      );
      verificarCartao(faturamento, "Faturas pagas", 2);
      expect(obterCartao(faturamento, "Média por pagamento")).toHaveTextContent(
        "200,00",
      );
    });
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
    expect(
      screen.getByRole("region", { name: "Recebimentos no período" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Período dos gráficos" }),
    ).toBeInTheDocument();
    expect(listarFaturas).toHaveBeenCalledTimes(1);
  });

  it("mostra o gráfico de solicitações para ATENDENTE", () => {
    autenticarComo("ATENDENTE");

    render(<DashboardPage />);

    expect(
      screen.getByRole("region", {
        name: "Solicitações por data",
      }),
    ).toBeInTheDocument();
    expect(listarSolicitacoes).toHaveBeenCalledTimes(1);
    expect(listarFaturas).not.toHaveBeenCalled();
  });

  it("aplica os filtros globais por datas e atalhos", () => {
    render(<DashboardPage />);
    const filtros = screen.getByRole("region", {
      name: "Período dos gráficos",
    });

    fireEvent.click(within(filtros).getByRole("button", { name: "7 dias" }));
    const periodo7Dias = obterPeriodoPredefinido("7d");

    expect(within(filtros).getByLabelText("De")).toHaveValue(periodo7Dias.inicio);
    expect(within(filtros).getByLabelText("Até")).toHaveValue(periodo7Dias.fim);
    expect(
      within(filtros).getByRole("button", { name: "7 dias" }),
    ).toHaveAttribute("aria-pressed", "true");

    fireEvent.change(within(filtros).getByLabelText("De"), {
      target: { value: "2026-11-20" },
    });
    expect(
      within(filtros).getByRole("button", { name: "7 dias" }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("permite tentar novamente quando a lista de solicitações falha", async () => {
    vi.mocked(listarSolicitacoes)
      .mockRejectedValueOnce(new Error("Falha na consulta"))
      .mockResolvedValueOnce([]);

    render(<DashboardPage />);
    const grafico = screen.getByRole("region", {
      name: "Solicitações por data",
    });

    expect(await within(grafico).findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar as solicitações: Falha na consulta",
    );
    fireEvent.click(
      within(grafico).getByRole("button", { name: "Tentar novamente" }),
    );
    await waitFor(() =>
      expect(within(grafico).getByRole("status")).toHaveTextContent(
        "Nenhuma solicitação encontrada nesse período.",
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

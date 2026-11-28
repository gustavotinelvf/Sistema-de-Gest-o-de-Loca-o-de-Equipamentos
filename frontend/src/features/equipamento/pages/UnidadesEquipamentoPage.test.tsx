import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";

import { UnidadesEquipamentoPage } from "./UnidadesEquipamentoPage";

import * as equipamentoApi from "../api/equipamentoApi";

import { useAuth } from "../../acesso/auth/useAuth";

import type { Perfil } from "../../../shared/api/sessao";

import type { UnidadeEquipamento } from "../types";

import {
  criarModelos,
  criarUnidades,
  unidadeDisponivel,
  prepararDialogos,
} from "../testing/ambienteTeste";

vi.mock("../../acesso/auth/useAuth", () => ({
  useAuth: vi.fn(),
}));

vi.mock("../api/equipamentoApi", () => ({
  listarModelos: vi.fn(),
  listarUnidades: vi.fn(),
  listarCategorias: vi.fn(),
  criarUnidade: vi.fn(),
  atualizarNumeroSerie: vi.fn(),
  inativarUnidade: vi.fn(),
  reativarUnidade: vi.fn(),
}));

const authMock = vi.mocked(useAuth);

const api = vi.mocked(equipamentoApi);

let unidades: UnidadeEquipamento[];

function autenticarComo(perfil: Perfil) {
  authMock.mockReturnValue({
    sessao: {
      token: "token-de-teste",
      perfil,

      expiraEm: new Date(Date.now() + 3600000).toISOString(),
    },

    entrar: vi.fn().mockResolvedValue(undefined),

    sair: vi.fn(),
  });
}

async function renderizar(perfil: Perfil = "GERENTE") {
  autenticarComo(perfil);

  render(<UnidadesEquipamentoPage />);

  await screen.findByRole("rowheader", {
    name: "BET-001",
  });
}

function verificarIndicador(titulo: string, valor: number | string) {
  const artigo = screen.getAllByRole("article").find((elemento) =>
    within(elemento).queryByText(titulo, {
      exact: true,
    }),
  );

  expect(artigo).toBeDefined();

  expect(
    within(artigo!).getByText(String(valor), {
      exact: true,
    }),
  ).toBeInTheDocument();
}

function linhaDaUnidade(numeroSerie: string) {
  const linha = screen
    .getByRole("rowheader", {
      name: numeroSerie,
    })
    .closest("tr");

  if (!linha) {
    throw new Error(`Linha da unidade ${numeroSerie} não encontrada.`);
  }

  return within(linha);
}

function alterarFiltro(rotulo: string, valor: string) {
  fireEvent.change(screen.getByLabelText(rotulo), {
    target: { value: valor },
  });
}

beforeEach(() => {
  vi.resetAllMocks();

  prepararDialogos();

  unidades = criarUnidades();

  autenticarComo("GERENTE");

  api.listarModelos.mockResolvedValue(criarModelos());

  api.listarUnidades.mockImplementation(async () =>
    unidades.map((unidade) => ({ ...unidade })),
  );

  api.criarUnidade.mockImplementation(async (dados) => {
    const unidade: UnidadeEquipamento = {
      ...unidadeDisponivel,
      ...dados,
      id: 100,
    };

    unidades.push(unidade);

    return unidade;
  });

  api.atualizarNumeroSerie.mockImplementation(async (id, dados) => {
    const unidade = unidades.find((item) => item.id === id);

    if (!unidade) {
      throw new Error("Unidade não encontrada.");
    }

    unidade.numeroSerie = dados.numeroSerie;

    return { ...unidade };
  });

  api.inativarUnidade.mockImplementation(async (id) => {
    const unidade = unidades.find((item) => item.id === id);

    if (!unidade) {
      throw new Error("Unidade não encontrada.");
    }

    unidade.ativo = false;

    return { ...unidade };
  });

  api.reativarUnidade.mockImplementation(async (id) => {
    const unidade = unidades.find((item) => item.id === id);

    if (!unidade) {
      throw new Error("Unidade não encontrada.");
    }

    unidade.ativo = true;

    return { ...unidade };
  });
});

afterEach(() => {
  cleanup();
});

describe("UnidadesEquipamentoPage", () => {
  it("deve listar as unidades físicas cadastradas", async () => {
    await renderizar();

    expect(
      screen.getByRole("heading", {
        name: "Unidades físicas",
      }),
    ).toBeInTheDocument();

    expect(screen.getAllByRole("rowheader")).toHaveLength(6);

    expect(api.listarUnidades).toHaveBeenCalled();

    expect(api.listarModelos).toHaveBeenCalled();
  });

  // ==================================================
  // INDICADORES GERAIS E OPERACIONAIS
  // ==================================================

  it("deve calcular corretamente os oito indicadores", async () => {
    await renderizar();

    expect(screen.getAllByRole("article")).toHaveLength(8);

    verificarIndicador("Total de unidades", 6);

    verificarIndicador("Ativas e disponíveis", 1);

    verificarIndicador("Unidades ativas", 5);

    verificarIndicador("Unidades inativas", 1);

    verificarIndicador("Locadas", 1);

    verificarIndicador("Em vistoria", 1);

    verificarIndicador("Em manutenção", 1);

    verificarIndicador("Indisponíveis", 1);
  });

  it("deve manter os oito indicadores independentes dos filtros", async () => {
    await renderizar();

    alterarFiltro("Status operacional", "LOCADA");

    expect(screen.getAllByRole("rowheader")).toHaveLength(1);

    expect(
      screen.getByRole("rowheader", {
        name: "SOM-001",
      }),
    ).toBeInTheDocument();

    verificarIndicador("Total de unidades", 6);

    verificarIndicador("Ativas e disponíveis", 1);

    verificarIndicador("Unidades ativas", 5);

    verificarIndicador("Unidades inativas", 1);

    verificarIndicador("Locadas", 1);

    verificarIndicador("Em vistoria", 1);

    verificarIndicador("Em manutenção", 1);

    verificarIndicador("Indisponíveis", 1);
  });

  it("deve apresentar zero quando não existem unidades em outros estados operacionais", async () => {
    unidades = [{ ...unidadeDisponivel }];

    await renderizar();

    verificarIndicador("Total de unidades", 1);

    verificarIndicador("Ativas e disponíveis", 1);

    verificarIndicador("Unidades ativas", 1);

    verificarIndicador("Unidades inativas", 0);

    verificarIndicador("Locadas", 0);

    verificarIndicador("Em vistoria", 0);

    verificarIndicador("Em manutenção", 0);

    verificarIndicador("Indisponíveis", 0);
  });

  it("deve apresentar todos os indicadores zerados quando não existem unidades", async () => {
    unidades = [];

    render(<UnidadesEquipamentoPage />);

    expect(
      await screen.findByText("Nenhuma unidade cadastrada."),
    ).toBeInTheDocument();

    verificarIndicador("Total de unidades", 0);

    verificarIndicador("Ativas e disponíveis", 0);

    verificarIndicador("Unidades ativas", 0);

    verificarIndicador("Unidades inativas", 0);

    verificarIndicador("Locadas", 0);

    verificarIndicador("Em vistoria", 0);

    verificarIndicador("Em manutenção", 0);

    verificarIndicador("Indisponíveis", 0);
  });

  it("deve atualizar os indicadores quando o status operacional muda na API", async () => {
    await renderizar();

    unidades = unidades.map((unidade) =>
      unidade.id === unidadeDisponivel.id
        ? {
            ...unidade,
            status: "LOCADA",
          }
        : unidade,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Atualizar",
      }),
    );

    await waitFor(() => {
      verificarIndicador("Total de unidades", 6);

      verificarIndicador("Ativas e disponíveis", 0);

      verificarIndicador("Unidades ativas", 5);

      verificarIndicador("Locadas", 2);
    });

    expect(linhaDaUnidade("BET-001").getByText("Locada")).toHaveClass(
      "ziploc-status--info",
    );
  });

  // ==================================================
  // BUSCA E FILTRAGEM
  // ==================================================

  it("deve buscar uma unidade pelo número de série", async () => {
    await renderizar();

    alterarFiltro("Buscar equipamento", "bet-002");

    expect(
      screen.getByRole("rowheader", {
        name: "BET-002",
      }),
    ).toBeInTheDocument();

    expect(screen.getAllByRole("rowheader")).toHaveLength(1);
  });

  it("deve buscar pelo nome do modelo", async () => {
    await renderizar();

    alterarFiltro("Buscar equipamento", "  LINE ARRAY  ");

    expect(
      screen.getByRole("rowheader", {
        name: "SOM-001",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("rowheader", {
        name: "SOM-002",
      }),
    ).toBeInTheDocument();

    expect(screen.getAllByRole("rowheader")).toHaveLength(2);
  });

  it("deve filtrar unidades por categoria", async () => {
    await renderizar();

    alterarFiltro("Categoria", "Sonorização");

    expect(screen.getAllByRole("rowheader")).toHaveLength(2);

    expect(
      screen.queryByRole("rowheader", {
        name: "BET-001",
      }),
    ).not.toBeInTheDocument();
  });

  it("deve filtrar unidades pelo status operacional", async () => {
    await renderizar();

    alterarFiltro("Status operacional", "EM_MANUTENCAO");

    expect(
      screen.getByRole("rowheader", {
        name: "SOM-002",
      }),
    ).toBeInTheDocument();

    expect(screen.getAllByRole("rowheader")).toHaveLength(1);
  });

  it("deve filtrar unidades locadas", async () => {
    await renderizar();

    alterarFiltro("Status operacional", "LOCADA");

    expect(
      screen.getByRole("rowheader", {
        name: "SOM-001",
      }),
    ).toBeInTheDocument();

    expect(screen.getAllByRole("rowheader")).toHaveLength(1);

    verificarIndicador("Locadas", 1);
  });

  it("deve filtrar unidades em vistoria", async () => {
    await renderizar();

    alterarFiltro("Status operacional", "EM_VISTORIA");

    expect(
      screen.getByRole("rowheader", {
        name: "BET-003",
      }),
    ).toBeInTheDocument();

    expect(screen.getAllByRole("rowheader")).toHaveLength(1);

    verificarIndicador("Em vistoria", 1);
  });

  it("deve filtrar unidades operacionalmente indisponíveis", async () => {
    await renderizar();

    alterarFiltro("Status operacional", "INDISPONIVEL");

    expect(
      screen.getByRole("rowheader", {
        name: "BET-004",
      }),
    ).toBeInTheDocument();

    expect(screen.getAllByRole("rowheader")).toHaveLength(1);

    expect(linhaDaUnidade("BET-004").getByText("Indisponível")).toHaveClass(
      "ziploc-status--perigo",
    );

    verificarIndicador("Indisponíveis", 1);

    verificarIndicador("Total de unidades", 6);
  });

  it("deve filtrar unidades inativas", async () => {
    await renderizar();

    alterarFiltro("Situação cadastral", "inativas");

    expect(
      screen.getByRole("rowheader", {
        name: "BET-002",
      }),
    ).toBeInTheDocument();

    expect(screen.getAllByRole("rowheader")).toHaveLength(1);
  });

  it("deve combinar busca, status e situação cadastral", async () => {
    await renderizar();

    alterarFiltro("Buscar equipamento", "Betoneira");

    alterarFiltro("Status operacional", "DISPONIVEL");

    alterarFiltro("Situação cadastral", "ativas");

    expect(
      screen.getByRole("rowheader", {
        name: "BET-001",
      }),
    ).toBeInTheDocument();

    expect(screen.getAllByRole("rowheader")).toHaveLength(1);

    verificarIndicador("Total de unidades", 6);
  });

  it("deve apresentar mensagem quando nenhum registro corresponde", async () => {
    await renderizar();

    alterarFiltro("Buscar equipamento", "EQUIPAMENTO-INEXISTENTE");

    expect(
      screen.getByText("Nenhuma unidade corresponde aos filtros."),
    ).toBeInTheDocument();
  });

  it("deve restaurar a listagem ao limpar filtros", async () => {
    await renderizar();

    alterarFiltro("Status operacional", "LOCADA");

    fireEvent.click(
      screen.getByRole("button", {
        name: "Limpar filtros",
      }),
    );

    expect(screen.getAllByRole("rowheader")).toHaveLength(6);

    expect(screen.getByLabelText("Status operacional")).toHaveValue("");
  });

  // ==================================================
  // STATUS OPERACIONAL E SITUAÇÃO CADASTRAL
  // ==================================================

  it("deve manter status operacional e situação cadastral independentes", async () => {
    await renderizar();

    const linha = linhaDaUnidade("BET-002");

    expect(linha.getByText("Disponível")).toBeInTheDocument();

    expect(linha.getByText("Inativa")).toBeInTheDocument();

    expect(linha.getByText("Disponível")).toHaveClass("ziploc-status--sucesso");

    expect(linha.getByText("Inativa")).toHaveClass("ziploc-status--perigo");

    verificarIndicador("Ativas e disponíveis", 1);

    verificarIndicador("Unidades ativas", 5);

    verificarIndicador("Unidades inativas", 1);

    verificarIndicador("Indisponíveis", 1);
  });

  it("deve representar visualmente os cinco status operacionais", async () => {
    await renderizar();

    expect(linhaDaUnidade("BET-001").getByText("Disponível")).toHaveClass(
      "ziploc-status--sucesso",
    );

    expect(linhaDaUnidade("SOM-001").getByText("Locada")).toHaveClass(
      "ziploc-status--info",
    );

    expect(linhaDaUnidade("BET-003").getByText("Em vistoria")).toHaveClass(
      "ziploc-status--roxo",
    );

    expect(linhaDaUnidade("SOM-002").getByText("Em manutenção")).toHaveClass(
      "ziploc-status--aviso",
    );

    expect(linhaDaUnidade("BET-004").getByText("Indisponível")).toHaveClass(
      "ziploc-status--perigo",
    );
  });

  // ==================================================
  // CADASTRO E EDIÇÃO
  // ==================================================

  it("deve cadastrar uma nova unidade física", async () => {
    await renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Nova unidade",
      }),
    );

    const dialogo = screen.getByRole("dialog", {
      name: "Nova unidade física",
    });

    const formulario = within(dialogo);

    fireEvent.change(formulario.getByLabelText(/^Modelo/), {
      target: { value: "1" },
    });

    fireEvent.change(formulario.getByLabelText(/^Número de série/), {
      target: { value: "BET-100" },
    });

    fireEvent.click(
      formulario.getByRole("button", {
        name: "Salvar unidade",
      }),
    );

    expect(
      await screen.findByText("Unidade cadastrada com sucesso."),
    ).toBeInTheDocument();

    expect(api.criarUnidade).toHaveBeenCalledWith({
      modeloId: 1,
      numeroSerie: "BET-100",
    });

    expect(
      await screen.findByRole("rowheader", {
        name: "BET-100",
      }),
    ).toBeInTheDocument();

    verificarIndicador("Total de unidades", 7);

    verificarIndicador("Ativas e disponíveis", 2);

    verificarIndicador("Unidades ativas", 6);

    verificarIndicador("Unidades inativas", 1);

    verificarIndicador("Locadas", 1);

    verificarIndicador("Em vistoria", 1);

    verificarIndicador("Em manutenção", 1);

    verificarIndicador("Indisponíveis", 1);
  });

  it("deve editar somente o número de série da unidade", async () => {
    await renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Editar unidade BET-001",
      }),
    );

    const dialogo = screen.getByRole("dialog", {
      name: "Editar unidade BET-001",
    });

    const formulario = within(dialogo);

    expect(formulario.getByLabelText(/^Modelo/)).toHaveAttribute("readonly");

    fireEvent.change(formulario.getByLabelText(/^Número de série/), {
      target: { value: "BET-999" },
    });

    fireEvent.click(
      formulario.getByRole("button", {
        name: "Salvar alterações",
      }),
    );

    expect(
      await screen.findByText("Unidade atualizada com sucesso."),
    ).toBeInTheDocument();

    expect(api.atualizarNumeroSerie).toHaveBeenCalledWith(10, {
      numeroSerie: "BET-999",
    });

    expect(
      await screen.findByRole("rowheader", {
        name: "BET-999",
      }),
    ).toBeInTheDocument();
  });

  // ==================================================
  // MODAIS DE CONFIRMAÇÃO
  // ==================================================

  it("deve cancelar a inativação de uma unidade", async () => {
    await renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Inativar unidade BET-001",
      }),
    );

    const dialogo = screen.getByRole("dialog", {
      name: "Inativar unidade",
    });

    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Cancelar",
      }),
    );

    expect(api.inativarUnidade).not.toHaveBeenCalled();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    verificarIndicador("Ativas e disponíveis", 1);
  });

  it("deve cancelar pelo evento nativo de fechamento do diálogo", async () => {
    await renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Inativar unidade BET-001",
      }),
    );

    const dialogo = screen.getByRole("dialog", {
      name: "Inativar unidade",
    });

    fireEvent(
      dialogo,
      new Event("cancel", {
        bubbles: true,
        cancelable: true,
      }),
    );

    expect(api.inativarUnidade).not.toHaveBeenCalled();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  // ==================================================
  // INATIVAÇÃO E REATIVAÇÃO
  // ==================================================

  it("deve inativar uma unidade sem alterar seu status operacional", async () => {
    await renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Inativar unidade BET-001",
      }),
    );

    const dialogo = screen.getByRole("dialog", {
      name: "Inativar unidade",
    });

    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Inativar unidade",
      }),
    );

    expect(
      await screen.findByText("Unidade inativada com sucesso."),
    ).toBeInTheDocument();

    expect(api.inativarUnidade).toHaveBeenCalledWith(10);

    expect(
      await screen.findByRole("button", {
        name: "Reativar unidade BET-001",
      }),
    ).toBeInTheDocument();

    const linha = linhaDaUnidade("BET-001");

    expect(linha.getByText("Disponível")).toBeInTheDocument();

    expect(linha.getByText("Inativa")).toBeInTheDocument();

    verificarIndicador("Total de unidades", 6);

    verificarIndicador("Ativas e disponíveis", 0);

    verificarIndicador("Unidades ativas", 4);

    verificarIndicador("Unidades inativas", 2);

    verificarIndicador("Locadas", 1);

    verificarIndicador("Em vistoria", 1);

    verificarIndicador("Em manutenção", 1);

    verificarIndicador("Indisponíveis", 1);
  });

  it("deve reativar uma unidade e atualizar os indicadores", async () => {
    await renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Reativar unidade BET-002",
      }),
    );

    const dialogo = screen.getByRole("dialog", {
      name: "Reativar unidade",
    });

    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Reativar unidade",
      }),
    );

    expect(
      await screen.findByText("Unidade reativada com sucesso."),
    ).toBeInTheDocument();

    expect(api.reativarUnidade).toHaveBeenCalledWith(11);

    expect(
      await screen.findByRole("button", {
        name: "Inativar unidade BET-002",
      }),
    ).toBeInTheDocument();

    verificarIndicador("Total de unidades", 6);

    verificarIndicador("Ativas e disponíveis", 2);

    verificarIndicador("Unidades ativas", 6);

    verificarIndicador("Unidades inativas", 0);

    verificarIndicador("Locadas", 1);

    verificarIndicador("Em vistoria", 1);

    verificarIndicador("Em manutenção", 1);

    verificarIndicador("Indisponíveis", 1);
  });

  it.each(["SOM-001", "SOM-002", "BET-003", "BET-004"])(
    "deve bloquear a inativação de unidade não disponível: %s",
    async (numeroSerie) => {
      await renderizar();

      const botao = screen.getByRole("button", {
        name: `Inativar unidade ${numeroSerie}`,
      });

      expect(botao).toBeDisabled();

      fireEvent.click(botao);

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

      expect(api.inativarUnidade).not.toHaveBeenCalled();
    },
  );

  // ==================================================
  // TRATAMENTO DE ERROS
  // ==================================================

  it("deve apresentar erros retornados pela API", async () => {
    api.inativarUnidade.mockRejectedValueOnce(
      new Error("A unidade não pode ser inativada."),
    );

    await renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Inativar unidade BET-001",
      }),
    );

    const dialogo = screen.getByRole("dialog", {
      name: "Inativar unidade",
    });

    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Inativar unidade",
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "A unidade não pode ser inativada.",
    );

    verificarIndicador("Ativas e disponíveis", 1);
  });

  it("deve recuperar a listagem após falha de carregamento", async () => {
    api.listarUnidades.mockRejectedValueOnce(
      new Error("Falha ao consultar unidades."),
    );

    render(<UnidadesEquipamentoPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Falha ao consultar unidades.",
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Tentar novamente",
      }),
    );

    expect(
      await screen.findByRole("rowheader", {
        name: "BET-001",
      }),
    ).toBeInTheDocument();

    expect(api.listarUnidades).toHaveBeenCalledTimes(2);
  });

  it("deve impedir cadastro quando os modelos não puderem ser carregados", async () => {
    api.listarModelos.mockRejectedValueOnce(
      new Error("Falha ao consultar modelos."),
    );

    await renderizar();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar os modelos",
    );

    expect(
      screen.getByRole("button", {
        name: "Nova unidade",
      }),
    ).toBeDisabled();
  });

  // ==================================================
  // NOTIFICAÇÕES E ATUALIZAÇÃO DA LISTAGEM
  // ==================================================

  it("deve permitir fechar a notificação de sucesso", async () => {
    await renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Reativar unidade BET-002",
      }),
    );

    const dialogo = screen.getByRole("dialog", {
      name: "Reativar unidade",
    });

    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Reativar unidade",
      }),
    );

    await screen.findByText("Unidade reativada com sucesso.");

    fireEvent.click(
      screen.getByRole("button", {
        name: "Fechar notificação",
      }),
    );

    expect(
      screen.queryByText("Unidade reativada com sucesso."),
    ).not.toBeInTheDocument();
  });

  it("deve atualizar manualmente os registros", async () => {
    await renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Atualizar",
      }),
    );

    await waitFor(() => {
      expect(api.listarUnidades).toHaveBeenCalledTimes(2);

      expect(api.listarModelos).toHaveBeenCalledTimes(2);
    });

    expect(
      await screen.findByRole("rowheader", {
        name: "BET-001",
      }),
    ).toBeInTheDocument();
  });

  // ==================================================
  // CONTROLE DE PERMISSÕES
  // ==================================================

  it.each<Perfil>(["GERENTE", "ESTOQUISTA"])(
    "deve permitir gerenciamento para %s",
    async (perfil) => {
      await renderizar(perfil);

      expect(
        screen.getByRole("button", {
          name: "Nova unidade",
        }),
      ).toBeEnabled();

      expect(
        screen.getByRole("button", {
          name: "Editar unidade BET-001",
        }),
      ).toBeEnabled();

      expect(
        screen.getByRole("button", {
          name: "Inativar unidade BET-001",
        }),
      ).toBeEnabled();
    },
  );

  it.each<Perfil>(["ATENDENTE", "FINANCEIRO", "TECNICO"])(
    "deve limitar o acesso à consulta para %s",
    async (perfil) => {
      await renderizar(perfil);

      expect(
        screen.queryByRole("button", {
          name: "Nova unidade",
        }),
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole("button", {
          name: "Editar unidade BET-001",
        }),
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole("button", {
          name: "Inativar unidade BET-001",
        }),
      ).not.toBeInTheDocument();

      expect(
        screen.getByRole("rowheader", {
          name: "BET-001",
        }),
      ).toBeInTheDocument();

      verificarIndicador("Total de unidades", 6);

      verificarIndicador("Locadas", 1);

      verificarIndicador("Em vistoria", 1);

      verificarIndicador("Em manutenção", 1);

      verificarIndicador("Indisponíveis", 1);
    },
  );
});

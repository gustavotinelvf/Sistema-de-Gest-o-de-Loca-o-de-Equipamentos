import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";

import { ModelosEquipamentoPage } from "./ModelosEquipamentoPage";

import * as equipamentoApi from "../api/equipamentoApi";

import { useAuth } from "../../acesso/auth/useAuth";

import type { Perfil } from "../../../shared/api/sessao";

import type { ModeloEquipamento } from "../types";

import {
  criarModelos,
  modeloAtivo,
  modeloInativo,
  unidadeDisponivel,
  prepararDialogos,
} from "../testing/ambienteTeste";

vi.mock("../../acesso/auth/useAuth", () => ({
  useAuth: vi.fn(),
}));

vi.mock("../api/equipamentoApi", () => ({
  listarModelos: vi.fn(),
  listarCategorias: vi.fn(),
  listarUnidades: vi.fn(),
  criarModelo: vi.fn(),
  atualizarModelo: vi.fn(),
  inativarModelo: vi.fn(),
  reativarModelo: vi.fn(),
  criarUnidade: vi.fn(),
}));

const authMock = vi.mocked(useAuth);

const api = vi.mocked(equipamentoApi);

let modelos: ModeloEquipamento[];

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

  render(<ModelosEquipamentoPage />);

  await screen.findByRole("rowheader", {
    name: "Betoneira",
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

function preencherModelo(dialogo: HTMLElement) {
  const formulario = within(dialogo);

  fireEvent.change(formulario.getByLabelText(/^Nome/), {
    target: { value: "Painel de LED" },
  });

  fireEvent.change(formulario.getByLabelText(/^Categoria/), {
    target: { value: "Iluminação" },
  });

  fireEvent.change(formulario.getByLabelText(/^Especificações técnicas/), {
    target: {
      value: "Painel profissional para eventos.",
    },
  });

  fireEvent.change(formulario.getByLabelText(/^Valor da diária/), {
    target: { value: "2800,00" },
  });

  fireEvent.change(formulario.getByLabelText(/^Quantidade mínima/), {
    target: { value: "1" },
  });

  fireEvent.change(formulario.getByLabelText(/^Quantidade máxima/), {
    target: { value: "5" },
  });
}

beforeEach(() => {
  vi.resetAllMocks();

  prepararDialogos();

  modelos = criarModelos();

  autenticarComo("GERENTE");

  api.listarModelos.mockImplementation(async () =>
    modelos.map((modelo) => ({ ...modelo })),
  );

  api.listarCategorias.mockImplementation(async () =>
    Array.from(new Set(modelos.map((modelo) => modelo.categoria))),
  );

  api.criarModelo.mockImplementation(async (dados) => {
    const criado = {
      ...dados,
      id: 100,
      ativo: true,
    };

    modelos.push(criado);

    return criado;
  });

  api.atualizarModelo.mockImplementation(async (id, dados) => {
    const modelo = modelos.find((item) => item.id === id);

    if (!modelo) {
      throw new Error("Modelo não encontrado.");
    }

    Object.assign(modelo, dados);

    return { ...modelo };
  });

  api.inativarModelo.mockImplementation(async (id) => {
    const modelo = modelos.find((item) => item.id === id);

    if (!modelo) {
      throw new Error("Modelo não encontrado.");
    }

    modelo.ativo = false;

    return { ...modelo };
  });

  api.reativarModelo.mockImplementation(async (id) => {
    const modelo = modelos.find((item) => item.id === id);

    if (!modelo) {
      throw new Error("Modelo não encontrado.");
    }

    modelo.ativo = true;

    return { ...modelo };
  });

  api.criarUnidade.mockImplementation(async (dados) => ({
    ...unidadeDisponivel,
    ...dados,
  }));
});

afterEach(() => {
  cleanup();
});

describe("ModelosEquipamentoPage", () => {
  it("deve apresentar os modelos retornados pela API", async () => {
    await renderizar();

    expect(
      screen.getByRole("heading", {
        name: "Catálogo de equipamentos",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("rowheader", {
        name: "Gerador",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("rowheader", {
        name: "Sistema Line Array",
      }),
    ).toBeInTheDocument();

    expect(api.listarModelos).toHaveBeenCalled();

    expect(api.listarCategorias).toHaveBeenCalled();
  });

  it("deve calcular corretamente os indicadores", async () => {
    await renderizar();

    verificarIndicador("Total de modelos", 3);
    verificarIndicador("Modelos ativos", 2);
    verificarIndicador("Modelos inativos", 1);
    verificarIndicador("Categorias", 3);
  });

  it("deve filtrar modelos por categoria", async () => {
    await renderizar();

    fireEvent.change(screen.getByLabelText("Categoria"), {
      target: {
        value: "Sonorização",
      },
    });

    expect(
      screen.getByRole("rowheader", {
        name: "Sistema Line Array",
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("rowheader", {
        name: "Betoneira",
      }),
    ).not.toBeInTheDocument();

    verificarIndicador("Total de modelos", 3);
  });

  it("deve filtrar modelos inativos", async () => {
    await renderizar();

    fireEvent.change(screen.getByLabelText("Situação cadastral"), {
      target: {
        value: "inativos",
      },
    });

    expect(
      screen.getByRole("rowheader", {
        name: "Gerador",
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("rowheader", {
        name: "Betoneira",
      }),
    ).not.toBeInTheDocument();
  });

  it("deve combinar os filtros de categoria e situação", async () => {
    await renderizar();

    fireEvent.change(screen.getByLabelText("Categoria"), {
      target: {
        value: "Construção",
      },
    });

    fireEvent.change(screen.getByLabelText("Situação cadastral"), {
      target: {
        value: "inativos",
      },
    });

    expect(
      screen.getByText("Nenhum modelo corresponde aos filtros selecionados."),
    ).toBeInTheDocument();
  });

  it("deve limpar os filtros", async () => {
    await renderizar();

    fireEvent.change(screen.getByLabelText("Categoria"), {
      target: { value: "Energia" },
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Limpar filtros",
      }),
    );

    expect(
      screen.getByRole("rowheader", {
        name: "Betoneira",
      }),
    ).toBeInTheDocument();

    expect(screen.getByLabelText("Categoria")).toHaveValue("");
  });

  it("deve cadastrar um modelo e atualizar os indicadores", async () => {
    await renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Novo modelo",
      }),
    );

    const dialogo = screen.getByRole("dialog", {
      name: "Novo modelo",
    });

    preencherModelo(dialogo);

    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Salvar modelo",
      }),
    );

    expect(
      await screen.findByText("Modelo cadastrado com sucesso."),
    ).toBeInTheDocument();

    expect(api.criarModelo).toHaveBeenCalledWith({
      nome: "Painel de LED",
      categoria: "Iluminação",
      descricao: "Painel profissional para eventos.",
      valorDiariaBase: 2800,
      quantidadeMinima: 1,
      quantidadeMaxima: 5,
    });

    expect(
      await screen.findByRole("rowheader", {
        name: "Painel de LED",
      }),
    ).toBeInTheDocument();

    await waitFor(() => {
      verificarIndicador("Total de modelos", 4);
      verificarIndicador("Modelos ativos", 3);
      verificarIndicador("Categorias", 4);
    });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("deve editar um modelo existente", async () => {
    await renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Editar Betoneira",
      }),
    );

    const dialogo = screen.getByRole("dialog", {
      name: "Editar Betoneira",
    });

    fireEvent.change(within(dialogo).getByLabelText(/^Valor da diária/), {
      target: { value: "150,00" },
    });

    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Salvar alterações",
      }),
    );

    expect(
      await screen.findByText("Modelo atualizado com sucesso."),
    ).toBeInTheDocument();

    expect(api.atualizarModelo).toHaveBeenCalledWith(
      modeloAtivo.id,

      expect.objectContaining({
        valorDiariaBase: 150,
      }),
    );

    await waitFor(() => {
      const linha = screen
        .getByRole("rowheader", {
          name: "Betoneira",
        })
        .closest("tr");

      expect(linha).toHaveTextContent(/150,00/);
    });
  });

  it("deve cadastrar uma unidade pelo catálogo", async () => {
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

    expect(
      formulario.queryByRole("option", {
        name: "Gerador",
      }),
    ).not.toBeInTheDocument();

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
  });

  it("deve cancelar a inativação sem chamar a API", async () => {
    await renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Inativar Betoneira",
      }),
    );

    const dialogo = screen.getByRole("dialog", {
      name: "Inativar modelo",
    });

    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Cancelar",
      }),
    );

    expect(api.inativarModelo).not.toHaveBeenCalled();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    verificarIndicador("Modelos ativos", 2);
  });

  it("deve confirmar a inativação e atualizar a tabela", async () => {
    await renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Inativar Betoneira",
      }),
    );

    const dialogo = screen.getByRole("dialog", {
      name: "Inativar modelo",
    });

    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Inativar modelo",
      }),
    );

    expect(
      await screen.findByText("Modelo inativado com sucesso."),
    ).toBeInTheDocument();

    expect(api.inativarModelo).toHaveBeenCalledWith(1);

    expect(
      await screen.findByRole("button", {
        name: "Reativar Betoneira",
      }),
    ).toBeInTheDocument();

    verificarIndicador("Modelos ativos", 1);
    verificarIndicador("Modelos inativos", 2);
  });

  it("deve reativar um modelo", async () => {
    await renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Reativar Gerador",
      }),
    );

    const dialogo = screen.getByRole("dialog", {
      name: "Reativar modelo",
    });

    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Reativar modelo",
      }),
    );

    expect(
      await screen.findByText("Modelo reativado com sucesso."),
    ).toBeInTheDocument();

    expect(api.reativarModelo).toHaveBeenCalledWith(modeloInativo.id);

    expect(
      await screen.findByRole("button", {
        name: "Inativar Gerador",
      }),
    ).toBeInTheDocument();

    verificarIndicador("Modelos ativos", 3);
    verificarIndicador("Modelos inativos", 0);
  });

  it("deve apresentar erros de inativação", async () => {
    api.inativarModelo.mockRejectedValueOnce(
      new Error("O modelo possui unidades ativas."),
    );

    await renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Inativar Betoneira",
      }),
    );

    const dialogo = screen.getByRole("dialog", {
      name: "Inativar modelo",
    });

    fireEvent.click(
      within(dialogo).getByRole("button", {
        name: "Inativar modelo",
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "O modelo possui unidades ativas.",
    );

    expect(
      screen.getByRole("button", {
        name: "Inativar Betoneira",
      }),
    ).toBeInTheDocument();

    verificarIndicador("Modelos ativos", 2);
  });

  it("deve permitir uma nova tentativa após falha de carregamento", async () => {
    api.listarModelos.mockRejectedValueOnce(
      new Error("Falha ao consultar modelos."),
    );

    render(<ModelosEquipamentoPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Falha ao consultar modelos.",
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Tentar novamente",
      }),
    );

    expect(
      await screen.findByRole("rowheader", {
        name: "Betoneira",
      }),
    ).toBeInTheDocument();

    expect(api.listarModelos).toHaveBeenCalledTimes(2);
  });

  it.each<Perfil>(["GERENTE", "ESTOQUISTA"])(
    "deve permitir gerenciamento para %s",
    async (perfil) => {
      await renderizar(perfil);

      expect(
        screen.getByRole("button", {
          name: "Novo modelo",
        }),
      ).toBeEnabled();

      expect(
        screen.getByRole("button", {
          name: "Editar Betoneira",
        }),
      ).toBeEnabled();

      expect(
        screen.getByRole("button", {
          name: "Inativar Betoneira",
        }),
      ).toBeEnabled();
    },
  );

  it.each<Perfil>(["ATENDENTE", "FINANCEIRO", "TECNICO"])(
    "deve apresentar somente consulta para %s",
    async (perfil) => {
      await renderizar(perfil);

      expect(
        screen.queryByRole("button", {
          name: "Novo modelo",
        }),
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole("button", {
          name: "Nova unidade",
        }),
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole("button", {
          name: "Editar Betoneira",
        }),
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole("button", {
          name: "Inativar Betoneira",
        }),
      ).not.toBeInTheDocument();

      expect(
        screen.getByRole("rowheader", {
          name: "Betoneira",
        }),
      ).toBeInTheDocument();
    },
  );
});

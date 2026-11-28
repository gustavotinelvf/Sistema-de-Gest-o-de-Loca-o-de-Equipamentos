import { afterEach, describe, expect, it, vi } from "vitest";

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";

import { NovaUnidadeForm } from "./NovaUnidadeForm";

import type { ModeloEquipamento, UnidadeEquipamento } from "../types";

afterEach(cleanup);

const modeloAtivo: ModeloEquipamento = {
  id: 1,
  nome: "Betoneira",
  categoria: "Construção",
  descricao: "Betoneira elétrica de 400 litros.",
  valorDiariaBase: 120,
  quantidadeMinima: 1,
  quantidadeMaxima: 10,
  ativo: true,
};

const modeloInativo: ModeloEquipamento = {
  ...modeloAtivo,
  id: 2,
  nome: "Gerador",
  ativo: false,
};

const unidade: UnidadeEquipamento = {
  id: 10,
  modeloId: 1,
  modeloNome: "Betoneira",
  categoria: "Construção",
  numeroSerie: "BET-001",
  status: "DISPONIVEL",
  ativo: true,
};

function preencherFormulario(modeloId = "1", numeroSerie = "BET-001") {
  fireEvent.change(screen.getByLabelText(/^Modelo/), {
    target: {
      value: modeloId,
    },
  });

  fireEvent.change(screen.getByLabelText(/^Número de série/), {
    target: {
      value: numeroSerie,
    },
  });
}

describe("NovaUnidadeForm", () => {
  it("deve cadastrar uma unidade física", async () => {
    const aoSalvar = vi.fn().mockResolvedValue(undefined);

    render(<NovaUnidadeForm modelos={[modeloAtivo]} aoSalvar={aoSalvar} />);

    preencherFormulario();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar unidade",
      }),
    );

    await waitFor(() => {
      expect(aoSalvar).toHaveBeenCalledTimes(1);

      expect(aoSalvar).toHaveBeenCalledWith({
        modeloId: 1,
        numeroSerie: "BET-001",
      });
    });
  });

  it("deve normalizar o número de série", async () => {
    const aoSalvar = vi.fn().mockResolvedValue(undefined);

    render(<NovaUnidadeForm modelos={[modeloAtivo]} aoSalvar={aoSalvar} />);

    preencherFormulario("1", "  BET-001  ");

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar unidade",
      }),
    );

    await waitFor(() => {
      expect(aoSalvar).toHaveBeenCalledWith({
        modeloId: 1,
        numeroSerie: "BET-001",
      });
    });
  });

  it("deve listar somente modelos ativos", () => {
    render(
      <NovaUnidadeForm
        modelos={[modeloAtivo, modeloInativo]}
        aoSalvar={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("option", {
        name: "Betoneira",
      }),
    ).toBeTruthy();

    expect(
      screen.queryByRole("option", {
        name: "Gerador",
      }),
    ).toBeNull();
  });

  it("deve impedir cadastro sem modelos ativos", () => {
    render(<NovaUnidadeForm modelos={[modeloInativo]} aoSalvar={vi.fn()} />);

    const botao = screen.getByRole("button", {
      name: "Salvar unidade",
    }) as HTMLButtonElement;

    expect(botao.disabled).toBe(true);

    expect(
      screen.getByText("Cadastre um modelo ativo para vincular a unidade."),
    ).toBeTruthy();
  });

  it("deve exigir um número de série válido", async () => {
    const aoSalvar = vi.fn();

    render(<NovaUnidadeForm modelos={[modeloAtivo]} aoSalvar={aoSalvar} />);

    preencherFormulario("1", "   ");

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar unidade",
      }),
    );

    expect(
      await screen.findByText("Informe um número de série válido."),
    ).toBeTruthy();

    expect(aoSalvar).not.toHaveBeenCalled();
  });

  it("deve rejeitar número de série acima de 50 caracteres", async () => {
    const aoSalvar = vi.fn();

    render(<NovaUnidadeForm modelos={[modeloAtivo]} aoSalvar={aoSalvar} />);

    preencherFormulario("1", "A".repeat(51));

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar unidade",
      }),
    );

    expect(
      await screen.findByText("Informe um número de série válido."),
    ).toBeTruthy();

    expect(aoSalvar).not.toHaveBeenCalled();
  });

  it("deve aceitar número de série com 50 caracteres", async () => {
    const aoSalvar = vi.fn().mockResolvedValue(undefined);

    render(<NovaUnidadeForm modelos={[modeloAtivo]} aoSalvar={aoSalvar} />);

    preencherFormulario("1", "A".repeat(50));

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar unidade",
      }),
    );

    await waitFor(() => {
      expect(aoSalvar).toHaveBeenCalledWith({
        modeloId: 1,
        numeroSerie: "A".repeat(50),
      });
    });
  });

  it("deve manter o modelo somente para leitura durante edição", () => {
    render(<NovaUnidadeForm unidade={unidade} aoSalvar={vi.fn()} />);

    const campoModelo = screen.getByLabelText(/^Modelo/) as HTMLInputElement;

    expect(campoModelo.value).toBe("Betoneira");
    expect(campoModelo.readOnly).toBe(true);

    expect(screen.getByDisplayValue("BET-001")).toBeTruthy();
  });

  it("deve enviar somente o número de série durante edição", async () => {
    const aoSalvar = vi.fn().mockResolvedValue(undefined);

    render(<NovaUnidadeForm unidade={unidade} aoSalvar={aoSalvar} />);

    fireEvent.change(screen.getByLabelText(/^Número de série/), {
      target: {
        value: "BET-002",
      },
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar alterações",
      }),
    );

    await waitFor(() => {
      expect(aoSalvar).toHaveBeenCalledWith({
        numeroSerie: "BET-002",
      });
    });
  });

  it("deve apresentar erro de número de série duplicado", async () => {
    const aoSalvar = vi
      .fn()
      .mockRejectedValue(new Error("Número de série já cadastrado."));

    render(<NovaUnidadeForm modelos={[modeloAtivo]} aoSalvar={aoSalvar} />);

    preencherFormulario();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar unidade",
      }),
    );

    expect(
      await screen.findByText("Número de série já cadastrado."),
    ).toBeTruthy();
  });

  it("deve desabilitar salvamento sem callback", () => {
    render(<NovaUnidadeForm modelos={[modeloAtivo]} />);

    const botao = screen.getByRole("button", {
      name: "Salvar unidade",
    }) as HTMLButtonElement;

    expect(botao.disabled).toBe(true);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";

import { NovoModeloForm } from "./NovoModeloForm";

import type { ModeloEquipamento } from "../types";

afterEach(cleanup);

const modelo: ModeloEquipamento = {
  id: 1,
  nome: "Betoneira",
  categoria: "Construção",
  descricao: "Betoneira elétrica de 400 litros.",
  valorDiariaBase: 120,
  quantidadeMinima: 1,
  quantidadeMaxima: 10,
  ativo: true,
};

function preencherFormulario(
  dados: {
    nome?: string;
    categoria?: string;
    descricao?: string;
    diaria?: string;
    minima?: string;
    maxima?: string;
  } = {},
) {
  fireEvent.change(screen.getByLabelText(/^Nome/), {
    target: {
      value: dados.nome ?? "Betoneira",
    },
  });

  fireEvent.change(screen.getByLabelText(/^Categoria/), {
    target: {
      value: dados.categoria ?? "Construção",
    },
  });

  fireEvent.change(screen.getByLabelText(/^Especificações técnicas/), {
    target: {
      value: dados.descricao ?? "Betoneira de 400 litros.",
    },
  });

  fireEvent.change(screen.getByLabelText(/^Valor da diária/), {
    target: {
      value: dados.diaria ?? "120,50",
    },
  });

  fireEvent.change(screen.getByLabelText(/^Quantidade mínima/), {
    target: {
      value: dados.minima ?? "1",
    },
  });

  fireEvent.change(screen.getByLabelText(/^Quantidade máxima/), {
    target: {
      value: dados.maxima ?? "10",
    },
  });
}

describe("NovoModeloForm", () => {
  it("deve cadastrar um modelo com dados válidos", async () => {
    const aoSalvar = vi.fn().mockResolvedValue(undefined);

    render(<NovoModeloForm aoSalvar={aoSalvar} />);

    preencherFormulario();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar modelo",
      }),
    );

    await waitFor(() => {
      expect(aoSalvar).toHaveBeenCalledTimes(1);

      expect(aoSalvar).toHaveBeenCalledWith({
        nome: "Betoneira",
        categoria: "Construção",
        descricao: "Betoneira de 400 litros.",
        valorDiariaBase: 120.5,
        quantidadeMinima: 1,
        quantidadeMaxima: 10,
      });
    });
  });

  it("deve normalizar os campos textuais", async () => {
    const aoSalvar = vi.fn().mockResolvedValue(undefined);

    render(<NovoModeloForm aoSalvar={aoSalvar} />);

    preencherFormulario({
      nome: "  Betoneira  ",
      categoria: "  Construção  ",
      descricao: "  Equipamento elétrico  ",
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar modelo",
      }),
    );

    await waitFor(() => {
      expect(aoSalvar).toHaveBeenCalledWith(
        expect.objectContaining({
          nome: "Betoneira",
          categoria: "Construção",
          descricao: "Equipamento elétrico",
        }),
      );
    });
  });

  it("deve permitir quantidade máxima não informada", async () => {
    const aoSalvar = vi.fn().mockResolvedValue(undefined);

    render(<NovoModeloForm aoSalvar={aoSalvar} />);

    preencherFormulario({
      maxima: "",
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar modelo",
      }),
    );

    await waitFor(() => {
      expect(aoSalvar).toHaveBeenCalledWith(
        expect.objectContaining({
          quantidadeMaxima: null,
        }),
      );
    });
  });

  it("deve rejeitar nome vazio", async () => {
    const aoSalvar = vi.fn();

    render(<NovoModeloForm aoSalvar={aoSalvar} />);

    preencherFormulario({
      nome: "",
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar modelo",
      }),
    );

    expect(await screen.findByText("Informe o nome.")).toBeTruthy();

    expect(aoSalvar).not.toHaveBeenCalled();
  });

  it("deve rejeitar categoria vazia", async () => {
    const aoSalvar = vi.fn();

    render(<NovoModeloForm aoSalvar={aoSalvar} />);

    preencherFormulario({
      categoria: "",
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar modelo",
      }),
    );

    expect(await screen.findByText("Informe a categoria.")).toBeTruthy();

    expect(aoSalvar).not.toHaveBeenCalled();
  });

  it("deve exigir especificações técnicas", async () => {
    const aoSalvar = vi.fn();

    render(<NovoModeloForm aoSalvar={aoSalvar} />);

    preencherFormulario({
      descricao: "",
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar modelo",
      }),
    );

    expect(
      await screen.findByText("Informe as especificações técnicas."),
    ).toBeTruthy();

    expect(aoSalvar).not.toHaveBeenCalled();
  });

  it("deve rejeitar diária igual a zero", async () => {
    const aoSalvar = vi.fn();

    render(<NovoModeloForm aoSalvar={aoSalvar} />);

    preencherFormulario({
      diaria: "0",
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar modelo",
      }),
    );

    expect(
      await screen.findByText("A diária deve ser maior que zero."),
    ).toBeTruthy();

    expect(aoSalvar).not.toHaveBeenCalled();
  });

  it("deve rejeitar valor com mais de duas casas decimais", async () => {
    const aoSalvar = vi.fn();

    render(<NovoModeloForm aoSalvar={aoSalvar} />);

    preencherFormulario({
      diaria: "120,555",
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar modelo",
      }),
    );

    expect(
      await screen.findByText("Informe um valor com até duas casas decimais."),
    ).toBeTruthy();

    expect(aoSalvar).not.toHaveBeenCalled();
  });

  it("deve rejeitar quantidade mínima negativa", async () => {
    const aoSalvar = vi.fn();

    render(<NovoModeloForm aoSalvar={aoSalvar} />);

    preencherFormulario({
      minima: "-1",
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar modelo",
      }),
    );

    expect(
      await screen.findByText("Informe um número inteiro a partir de zero."),
    ).toBeTruthy();

    expect(aoSalvar).not.toHaveBeenCalled();
  });

  it("deve rejeitar máxima inferior à mínima", async () => {
    const aoSalvar = vi.fn();

    render(<NovoModeloForm aoSalvar={aoSalvar} />);

    preencherFormulario({
      minima: "10",
      maxima: "5",
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar modelo",
      }),
    );

    expect(
      await screen.findByText(
        "A quantidade máxima deve ser maior que a mínima.",
      ),
    ).toBeTruthy();

    expect(aoSalvar).not.toHaveBeenCalled();
  });

  it("deve rejeitar máxima igual à mínima", async () => {
    const aoSalvar = vi.fn();

    render(<NovoModeloForm aoSalvar={aoSalvar} />);

    preencherFormulario({
      minima: "5",
      maxima: "5",
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar modelo",
      }),
    );

    expect(
      await screen.findByText(
        "A quantidade máxima deve ser maior que a mínima.",
      ),
    ).toBeTruthy();

    expect(aoSalvar).not.toHaveBeenCalled();
  });

  it("deve preencher os campos durante a edição", () => {
    render(<NovoModeloForm modelo={modelo} aoSalvar={vi.fn()} />);

    expect(screen.getByDisplayValue("Betoneira")).toBeTruthy();

    expect(screen.getByDisplayValue("Construção")).toBeTruthy();

    expect(
      screen.getByDisplayValue("Betoneira elétrica de 400 litros."),
    ).toBeTruthy();

    expect(
      screen.getByRole("button", {
        name: "Salvar alterações",
      }),
    ).toBeTruthy();
  });

  it("deve permitir salvar alterações de um modelo", async () => {
    const aoSalvar = vi.fn().mockResolvedValue(undefined);

    render(<NovoModeloForm modelo={modelo} aoSalvar={aoSalvar} />);

    fireEvent.change(screen.getByLabelText(/^Valor da diária/), {
      target: {
        value: "150,00",
      },
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar alterações",
      }),
    );

    await waitFor(() => {
      expect(aoSalvar).toHaveBeenCalledWith({
        nome: modelo.nome,
        categoria: modelo.categoria,
        descricao: modelo.descricao,
        valorDiariaBase: 150,
        quantidadeMinima: 1,
        quantidadeMaxima: 10,
      });
    });
  });

  it("deve apresentar erros retornados pelo salvamento", async () => {
    const aoSalvar = vi
      .fn()
      .mockRejectedValue(new Error("Modelo já cadastrado."));

    render(<NovoModeloForm aoSalvar={aoSalvar} />);

    preencherFormulario();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Salvar modelo",
      }),
    );

    expect(await screen.findByText("Modelo já cadastrado.")).toBeTruthy();
  });

  it("deve desabilitar o salvamento sem callback", () => {
    render(<NovoModeloForm />);

    const botao = screen.getByRole("button", {
      name: "Salvar modelo",
    }) as HTMLButtonElement;

    expect(botao.disabled).toBe(true);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";

import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import { Paginacao } from "./Paginacao";

afterEach(() => {
  cleanup();
});

function renderizar(
  pagina = 0,
  totalRegistros = 100,
  tamanho = 20,
  carregando = false,
) {
  const mudarPagina = vi.fn();

  const mudarTamanho = vi.fn();

  render(
    <Paginacao
      pagina={pagina}
      tamanho={tamanho}
      totalRegistros={totalRegistros}
      totalPaginas={Math.ceil(totalRegistros / tamanho)}
      carregando={carregando}
      aoMudarPagina={mudarPagina}
      aoMudarTamanho={mudarTamanho}
    />,
  );

  return {
    mudarPagina,
    mudarTamanho,
  };
}

describe("Paginacao", () => {
  it("deve apresentar o intervalo de registros", () => {
    renderizar();

    expect(
      screen.getByText("Exibindo 1–20 de 100 registros"),
    ).toBeInTheDocument();
  });

  it("deve calcular o intervalo da segunda página", () => {
    renderizar(1);

    expect(
      screen.getByText("Exibindo 21–40 de 100 registros"),
    ).toBeInTheDocument();
  });

  it("deve calcular o intervalo da última página parcial", () => {
    renderizar(2, 45);

    expect(
      screen.getByText("Exibindo 41–45 de 45 registros"),
    ).toBeInTheDocument();
  });

  it("deve bloquear navegação anterior na primeira página", () => {
    renderizar();

    expect(
      screen.getByRole("button", {
        name: "Primeira página",
      }),
    ).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: "Página anterior",
      }),
    ).toBeDisabled();
  });

  it("deve bloquear navegação seguinte na última página", () => {
    renderizar(4);

    expect(
      screen.getByRole("button", {
        name: "Próxima página",
      }),
    ).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: "Última página",
      }),
    ).toBeDisabled();
  });

  it("deve avançar para a próxima página", () => {
    const { mudarPagina } = renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Próxima página",
      }),
    );

    expect(mudarPagina).toHaveBeenCalledWith(1);
  });

  it("deve retornar à página anterior", () => {
    const { mudarPagina } = renderizar(2);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Página anterior",
      }),
    );

    expect(mudarPagina).toHaveBeenCalledWith(1);
  });

  it("deve ir diretamente para a primeira página", () => {
    const { mudarPagina } = renderizar(3);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Primeira página",
      }),
    );

    expect(mudarPagina).toHaveBeenCalledWith(0);
  });

  it("deve ir diretamente para a última página", () => {
    const { mudarPagina } = renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Última página",
      }),
    );

    expect(mudarPagina).toHaveBeenCalledWith(4);
  });

  it("deve identificar a página atual", () => {
    renderizar(2);

    expect(
      screen.getByRole("button", {
        name: "Página 3",
      }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("deve permitir selecionar uma página pelo número", () => {
    const { mudarPagina } = renderizar(2);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Página 4",
      }),
    );

    expect(mudarPagina).toHaveBeenCalledWith(3);
  });

  it.each([10, 50, 100])(
    "deve alterar o tamanho da página para %s",
    (tamanho) => {
      const { mudarTamanho } = renderizar();

      fireEvent.change(screen.getByLabelText("Registros por página"), {
        target: {
          value: String(tamanho),
        },
      });

      expect(mudarTamanho).toHaveBeenCalledWith(tamanho);
    },
  );

  it("deve tratar uma consulta sem registros", () => {
    renderizar(0, 0);

    expect(screen.getByText("Exibindo 0–0 de 0 registros")).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: "Página anterior",
      }),
    ).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: "Próxima página",
      }),
    ).toBeDisabled();
  });

  it("deve bloquear navegação durante o carregamento", () => {
    renderizar(2, 100, 20, true);

    for (const botao of screen.getAllByRole("button")) {
      expect(botao).toBeDisabled();
    }

    expect(screen.getByLabelText("Registros por página")).toBeDisabled();
  });
});

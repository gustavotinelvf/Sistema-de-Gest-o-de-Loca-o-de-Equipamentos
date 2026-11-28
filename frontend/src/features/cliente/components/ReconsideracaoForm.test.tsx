import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";

import { ReconsideracaoForm } from "./ReconsideracaoForm";

import type { RegistrarReconsideracao } from "../types";

const salvarMock = vi.fn<(dados: RegistrarReconsideracao) => Promise<void>>();

const cancelarMock = vi.fn();

function renderizar(salvando = false) {
  return render(
    <ReconsideracaoForm
      aoSalvar={salvarMock}
      aoCancelar={cancelarMock}
      salvando={salvando}
    />,
  );
}

function escolherAprovacao() {
  fireEvent.click(
    screen.getByRole("radio", {
      name: /Aprovar reconsideração/,
    }),
  );
}

function escolherRejeicao() {
  fireEvent.click(
    screen.getByRole("radio", {
      name: /Rejeitar reconsideração/,
    }),
  );
}

function preencherJustificativa(texto: string) {
  fireEvent.change(screen.getByLabelText(/^Justificativa/), {
    target: {
      value: texto,
    },
  });
}

function confirmar() {
  fireEvent.click(
    screen.getByRole("checkbox", {
      name: /Confirmo que esta decisão/,
    }),
  );
}

function enviar() {
  fireEvent.click(
    screen.getByRole("button", {
      name: "Registrar decisão",
    }),
  );
}

beforeEach(() => {
  vi.resetAllMocks();

  salvarMock.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
});

describe("ReconsideracaoForm", () => {
  it("deve iniciar sem uma decisão selecionada", () => {
    renderizar();

    expect(
      screen.getByRole("radio", {
        name: /Aprovar reconsideração/,
      }),
    ).not.toBeChecked();

    expect(
      screen.getByRole("radio", {
        name: /Rejeitar reconsideração/,
      }),
    ).not.toBeChecked();
  });

  it("deve exigir uma decisão", async () => {
    renderizar();

    enviar();

    expect(
      await screen.findByText("Selecione a decisão da reconsideração."),
    ).toBeInTheDocument();

    expect(salvarMock).not.toHaveBeenCalled();
  });

  it("deve exigir justificativa", async () => {
    renderizar();

    escolherAprovacao();

    enviar();

    expect(
      await screen.findByText("A justificativa é obrigatória."),
    ).toBeInTheDocument();

    expect(salvarMock).not.toHaveBeenCalled();
  });

  it("deve rejeitar justificativa composta apenas por espaços", async () => {
    renderizar();

    escolherAprovacao();

    preencherJustificativa("   ");

    enviar();

    expect(
      await screen.findByText("A justificativa é obrigatória."),
    ).toBeInTheDocument();

    expect(salvarMock).not.toHaveBeenCalled();
  });

  it("deve exigir a confirmação da decisão", async () => {
    renderizar();

    escolherAprovacao();

    preencherJustificativa("Decisão tomada em reunião gerencial.");

    enviar();

    expect(
      await screen.findByText("Confirme a decisão antes de registrá-la."),
    ).toBeInTheDocument();

    expect(salvarMock).not.toHaveBeenCalled();
  });

  it("deve registrar uma reconsideração aprovada", async () => {
    renderizar();

    escolherAprovacao();

    preencherJustificativa("  Aprovação em reunião gerencial.  ");

    confirmar();

    enviar();

    await waitFor(() => {
      expect(salvarMock).toHaveBeenCalledWith({
        decisao: "APROVADA",

        justificativa: "Aprovação em reunião gerencial.",
      });
    });
  });

  it("deve registrar uma reconsideração rejeitada", async () => {
    renderizar();

    escolherRejeicao();

    preencherJustificativa("Rejeição em reunião gerencial.");

    confirmar();

    enviar();

    await waitFor(() => {
      expect(salvarMock).toHaveBeenCalledWith({
        decisao: "REJEITADA",

        justificativa: "Rejeição em reunião gerencial.",
      });
    });
  });

  it("deve atualizar o contador de caracteres", () => {
    renderizar();

    preencherJustificativa("Teste");

    expect(screen.getByText("5/2000 caracteres")).toBeInTheDocument();
  });

  it("deve aceitar justificativa no limite de 2000 caracteres", async () => {
    renderizar();

    escolherAprovacao();

    preencherJustificativa("A".repeat(2000));

    confirmar();

    enviar();

    await waitFor(() => {
      expect(salvarMock).toHaveBeenCalledWith({
        decisao: "APROVADA",

        justificativa: "A".repeat(2000),
      });
    });
  });

  it("deve rejeitar justificativa acima de 2000 caracteres", async () => {
    renderizar();

    escolherAprovacao();

    preencherJustificativa("A".repeat(2001));

    confirmar();

    enviar();

    expect(
      await screen.findByText("A justificativa deve ter até 2000 caracteres."),
    ).toBeInTheDocument();

    expect(salvarMock).not.toHaveBeenCalled();
  });

  it("deve invalidar a confirmação quando a decisão mudar", () => {
    renderizar();

    escolherAprovacao();

    preencherJustificativa("Decisão gerencial.");

    confirmar();

    escolherRejeicao();

    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });

  it("deve invalidar a confirmação quando a justificativa mudar", () => {
    renderizar();

    escolherAprovacao();

    preencherJustificativa("Decisão inicial.");

    confirmar();

    preencherJustificativa("Decisão revisada.");

    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });

  it("deve preservar os campos após erro da API", async () => {
    salvarMock.mockRejectedValueOnce(new Error("Não foi possível registrar."));

    renderizar();

    escolherAprovacao();

    preencherJustificativa("Decisão gerencial.");

    confirmar();

    enviar();

    expect(
      await screen.findByText("Não foi possível registrar."),
    ).toBeInTheDocument();

    expect(screen.getByLabelText(/^Justificativa/)).toHaveValue(
      "Decisão gerencial.",
    );

    expect(
      screen.getByRole("radio", {
        name: /Aprovar reconsideração/,
      }),
    ).toBeChecked();
  });

  it("deve bloquear os campos durante o envio", () => {
    renderizar(true);

    expect(
      screen.getByRole("button", {
        name: "Registrando...",
      }),
    ).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: "Cancelar",
      }),
    ).toBeDisabled();

    expect(screen.getByLabelText(/^Justificativa/)).toBeDisabled();

    expect(screen.getByRole("checkbox")).toBeDisabled();

    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toBeDisabled();
    }
  });

  it("deve impedir envios simultâneos", async () => {
    let concluir!: () => void;

    salvarMock.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        concluir = resolve;
      }),
    );

    renderizar();

    escolherAprovacao();

    preencherJustificativa("Decisão gerencial.");

    confirmar();

    enviar();

    enviar();

    expect(salvarMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      concluir();
    });
  });

  it("deve permitir cancelar sem registrar decisão", () => {
    renderizar();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Cancelar",
      }),
    );

    expect(cancelarMock).toHaveBeenCalledTimes(1);

    expect(salvarMock).not.toHaveBeenCalled();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";

import { NovoClienteForm } from "./NovoClienteForm";

import { consultarCep } from "../api/clienteApi";

import type { EnderecoCep, NovoCliente } from "../types";

vi.mock("../api/clienteApi", () => ({
  consultarCep: vi.fn(),
}));

const cepMock = vi.mocked(consultarCep);

const salvarMock = vi.fn<(dados: NovoCliente) => Promise<void>>();

const cancelarMock = vi.fn();

const endereco: EnderecoCep = {
  cep: "49000000",

  logradouro: "Rua de Teste",

  bairro: "Centro",

  cidade: "Aracaju",

  uf: "SE",
};

function renderizar() {
  render(<NovoClienteForm aoSalvar={salvarMock} aoCancelar={cancelarMock} />);
}

function preencher(rotulo: RegExp, valor: string) {
  fireEvent.change(screen.getByLabelText(rotulo), {
    target: { value: valor },
  });
}

function preencherObrigatorios() {
  preencher(/^Razão social/, "Aurora LTDA");

  preencher(/^CNPJ/, "11222333000181");

  preencher(/^CEP/, "49000000");

  preencher(/^Logradouro/, "Rua de Teste");

  preencher(/^Número/, "100");

  preencher(/^Bairro/, "Centro");

  preencher(/^Cidade/, "Aracaju");

  preencher(/^UF/, "SE");
}

function enviarFormulario() {
  fireEvent.click(
    screen.getByRole("button", {
      name: "Cadastrar cliente",
    }),
  );
}

function buscarCep() {
  fireEvent.click(
    screen.getByRole("button", {
      name: "Consultar CEP",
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

describe("NovoClienteForm", () => {
  it("deve apresentar as três seções do cadastro", () => {
    renderizar();

    expect(
      screen.getByRole("group", {
        name: "Dados empresariais",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("group", {
        name: "Representante e contato",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("group", {
        name: "Endereço da empresa",
      }),
    ).toBeInTheDocument();
  });

  it("deve formatar o CNPJ automaticamente", () => {
    renderizar();

    preencher(/^CNPJ/, "11222333000181");

    expect(screen.getByLabelText(/^CNPJ/)).toHaveValue("11.222.333/0001-81");
  });

  it("deve formatar CPF, CEP e telefone", () => {
    renderizar();

    preencher(/^CPF do representante/, "52998224725");

    preencher(/^CEP/, "49000000");

    preencher(/^Telefone/, "79999999999");

    expect(screen.getByLabelText(/^CPF do representante/)).toHaveValue(
      "529.982.247-25",
    );

    expect(screen.getByLabelText(/^CEP/)).toHaveValue("49000-000");

    expect(screen.getByLabelText(/^Telefone/)).toHaveValue("(79) 99999-9999");
  });

  it("deve impedir cadastro sem os campos obrigatórios", async () => {
    renderizar();

    enviarFormulario();

    expect(
      await screen.findByText("Informe a razão social."),
    ).toBeInTheDocument();

    expect(salvarMock).not.toHaveBeenCalled();
  });

  it("deve rejeitar um CNPJ inválido", async () => {
    renderizar();

    preencherObrigatorios();

    preencher(/^CNPJ/, "11222333000182");

    enviarFormulario();

    expect(
      await screen.findByText("Informe um CNPJ válido."),
    ).toBeInTheDocument();

    expect(salvarMock).not.toHaveBeenCalled();
  });

  it("deve cadastrar um cliente sem campos opcionais", async () => {
    renderizar();

    preencherObrigatorios();

    enviarFormulario();

    await waitFor(() => {
      expect(salvarMock).toHaveBeenCalledWith({
        razaoSocial: "Aurora LTDA",

        cnpj: "11222333000181",

        representanteNome: null,

        representanteCpf: null,

        email: null,

        telefone: null,

        cep: "49000000",

        logradouro: "Rua de Teste",

        numero: "100",

        complemento: null,

        bairro: "Centro",

        cidade: "Aracaju",

        uf: "SE",
      });
    });
  });

  it("deve consultar o CEP e preencher o endereço", async () => {
    cepMock.mockResolvedValueOnce(endereco);

    renderizar();

    preencher(/^CEP/, "49000000");

    buscarCep();

    await waitFor(() => {
      expect(screen.getByLabelText(/^Logradouro/)).toHaveValue("Rua de Teste");
    });

    expect(screen.getByLabelText(/^Bairro/)).toHaveValue("Centro");

    expect(screen.getByLabelText(/^Cidade/)).toHaveValue("Aracaju");

    expect(screen.getByLabelText(/^UF/)).toHaveValue("SE");

    expect(cepMock).toHaveBeenCalledWith("49000-000");
  });

  it("deve preservar número e complemento após consultar CEP", async () => {
    cepMock.mockResolvedValueOnce(endereco);

    renderizar();

    preencher(/^Número/, "200");

    preencher(/^Complemento/, "Sala 03");

    preencher(/^CEP/, "49000000");

    buscarCep();

    await waitFor(() => {
      expect(screen.getByLabelText(/^Logradouro/)).toHaveValue("Rua de Teste");
    });

    expect(screen.getByLabelText(/^Número/)).toHaveValue("200");

    expect(screen.getByLabelText(/^Complemento/)).toHaveValue("Sala 03");
  });

  it("deve rejeitar CEP incompleto sem consultar a API", async () => {
    renderizar();

    preencher(/^CEP/, "123");

    buscarCep();

    expect(
      await screen.findByText("Informe um CEP válido com 8 dígitos."),
    ).toBeInTheDocument();

    expect(cepMock).not.toHaveBeenCalled();
  });

  it("deve permitir cadastro manual após falha do CEP", async () => {
    cepMock.mockRejectedValueOnce(new Error("Serviço de CEP indisponível."));

    renderizar();

    preencherObrigatorios();

    buscarCep();

    expect(
      await screen.findByText("Serviço de CEP indisponível."),
    ).toBeInTheDocument();

    expect(screen.getByLabelText(/^Logradouro/)).toBeEnabled();

    enviarFormulario();

    await waitFor(() => {
      expect(salvarMock).toHaveBeenCalledTimes(1);
    });
  });

  it("deve ignorar o resultado de um CEP alterado", async () => {
    let resolver!: (valor: EnderecoCep) => void;

    cepMock.mockReturnValueOnce(
      new Promise<EnderecoCep>((resolve) => {
        resolver = resolve;
      }),
    );

    renderizar();

    preencher(/^CEP/, "49000000");

    buscarCep();

    preencher(/^CEP/, "49010000");

    await act(async () => {
      resolver(endereco);
    });

    expect(screen.getByLabelText(/^CEP/)).toHaveValue("49010-000");

    expect(screen.getByLabelText(/^Logradouro/)).toHaveValue("");
  });

  it("deve preservar campos após erro de cadastro", async () => {
    salvarMock.mockRejectedValueOnce(
      new Error("Já existe um cliente cadastrado com o CNPJ informado."),
    );

    renderizar();

    preencherObrigatorios();

    enviarFormulario();

    expect(
      await screen.findByText(
        "Já existe um cliente cadastrado com o CNPJ informado.",
      ),
    ).toBeInTheDocument();

    expect(screen.getByLabelText(/^Razão social/)).toHaveValue("Aurora LTDA");

    expect(screen.getByLabelText(/^CNPJ/)).toHaveValue("11.222.333/0001-81");
  });

  it("deve bloquear novos envios durante o cadastro", async () => {
    let concluir!: () => void;

    salvarMock.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        concluir = resolve;
      }),
    );

    renderizar();

    preencherObrigatorios();

    enviarFormulario();

    const botao = await screen.findByRole("button", {
      name: "Cadastrando...",
    });

    expect(botao).toBeDisabled();

    expect(screen.getByLabelText(/^Razão social/)).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: "Cancelar",
      }),
    ).toBeDisabled();

    await act(async () => {
      concluir();
    });

    expect(salvarMock).toHaveBeenCalledTimes(1);
  });

  it("deve permitir cancelar o cadastro", () => {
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

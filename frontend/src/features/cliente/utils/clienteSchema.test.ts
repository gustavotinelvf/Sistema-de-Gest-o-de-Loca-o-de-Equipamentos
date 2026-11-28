import { describe, expect, it } from "vitest";

import {
  novoClienteSchema,
  valoresIniciaisCliente,
  converterParaNovoCliente,
} from "./clienteSchema";

import type { DadosFormularioCliente } from "./clienteSchema";

const dadosValidos: DadosFormularioCliente = {
  razaoSocial: "Aurora Produções LTDA",

  cnpj: "11.222.333/0001-81",

  representanteNome: "Representante de Teste",

  representanteCpf: "529.982.247-25",

  email: "contato@aurora.test",

  telefone: "(79) 99999-9999",

  cep: "49000-000",

  logradouro: "Rua de Teste",

  numero: "100",

  complemento: "Sala 02",

  bairro: "Centro",

  cidade: "Aracaju",

  uf: "SE",
};

describe("novoClienteSchema", () => {
  it("deve aceitar um cadastro válido", () => {
    expect(novoClienteSchema.safeParse(dadosValidos).success).toBe(true);
  });

  it("deve rejeitar o formulário vazio", () => {
    expect(novoClienteSchema.safeParse(valoresIniciaisCliente).success).toBe(
      false,
    );
  });

  it.each([
    "razaoSocial",
    "cnpj",
    "cep",
    "logradouro",
    "numero",
    "bairro",
    "cidade",
    "uf",
  ] as const)("deve exigir o campo obrigatório %s", (campo) => {
    const resultado = novoClienteSchema.safeParse({
      ...dadosValidos,
      [campo]: "",
    });

    expect(resultado.success).toBe(false);
  });

  it("deve aceitar os campos de contato vazios", () => {
    const resultado = novoClienteSchema.safeParse({
      ...dadosValidos,

      representanteNome: "",
      representanteCpf: "",
      email: "",
      telefone: "",
      complemento: "",
    });

    expect(resultado.success).toBe(true);
  });

  it("deve rejeitar CNPJ inválido", () => {
    expect(
      novoClienteSchema.safeParse({
        ...dadosValidos,
        cnpj: "11.222.333/0001-82",
      }).success,
    ).toBe(false);
  });

  it("deve rejeitar CPF incompleto", () => {
    expect(
      novoClienteSchema.safeParse({
        ...dadosValidos,
        representanteCpf: "123",
      }).success,
    ).toBe(false);
  });

  it("deve rejeitar e-mail inválido", () => {
    expect(
      novoClienteSchema.safeParse({
        ...dadosValidos,
        email: "email-invalido",
      }).success,
    ).toBe(false);
  });

  it("deve rejeitar telefone incompleto", () => {
    expect(
      novoClienteSchema.safeParse({
        ...dadosValidos,
        telefone: "(79) 123",
      }).success,
    ).toBe(false);
  });

  it("deve rejeitar CEP incompleto", () => {
    expect(
      novoClienteSchema.safeParse({
        ...dadosValidos,
        cep: "49000",
      }).success,
    ).toBe(false);
  });

  it("deve rejeitar UF inexistente", () => {
    expect(
      novoClienteSchema.safeParse({
        ...dadosValidos,
        uf: "XX",
      }).success,
    ).toBe(false);
  });

  it("deve aceitar endereço sem número", () => {
    expect(
      novoClienteSchema.safeParse({
        ...dadosValidos,
        numero: "S/N",
      }).success,
    ).toBe(true);
  });

  it.each([
    ["razaoSocial", 200],
    ["representanteNome", 200],
    ["logradouro", 200],
    ["numero", 20],
    ["complemento", 100],
    ["bairro", 100],
    ["cidade", 100],
  ] as const)("deve respeitar o limite do campo %s", (campo, limite) => {
    const resultado = novoClienteSchema.safeParse({
      ...dadosValidos,

      [campo]: "A".repeat(limite + 1),
    });

    expect(resultado.success).toBe(false);
  });
});

describe("converterParaNovoCliente", () => {
  it("deve remover máscaras antes de enviar à API", () => {
    const resultado = converterParaNovoCliente(dadosValidos);

    expect(resultado.cnpj).toBe("11222333000181");

    expect(resultado.representanteCpf).toBe("52998224725");

    expect(resultado.telefone).toBe("79999999999");

    expect(resultado.cep).toBe("49000000");
  });

  it("deve converter campos opcionais vazios em null", () => {
    const resultado = converterParaNovoCliente({
      ...dadosValidos,

      representanteNome: "",
      representanteCpf: "",
      email: "",
      telefone: "",
      complemento: "   ",
    });

    expect(resultado.representanteNome).toBeNull();

    expect(resultado.representanteCpf).toBeNull();

    expect(resultado.email).toBeNull();

    expect(resultado.telefone).toBeNull();

    expect(resultado.complemento).toBeNull();
  });

  it("deve preservar apenas os campos do cadastro", () => {
    const resultado = converterParaNovoCliente(dadosValidos);

    expect(resultado).not.toHaveProperty("id");

    expect(resultado).not.toHaveProperty("locadoraId");

    expect(resultado).not.toHaveProperty("ativo");

    expect(resultado).not.toHaveProperty("statusAdimplencia");

    expect(resultado).not.toHaveProperty("dataCadastro");
  });
});

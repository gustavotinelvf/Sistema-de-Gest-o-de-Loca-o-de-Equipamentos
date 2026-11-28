import { describe, expect, it } from "vitest";

import {
  somenteDigitos,
  formatarCnpj,
  validarCnpj,
  formatarCpf,
  formatarCep,
  formatarTelefone,
  normalizarOpcional,
} from "./documentos";

describe("somenteDigitos", () => {
  it("deve remover caracteres não numéricos", () => {
    expect(somenteDigitos("11.222.333/0001-81")).toBe("11222333000181");
  });
});

describe("formatarCnpj", () => {
  it("deve formatar um CNPJ completo", () => {
    expect(formatarCnpj("11222333000181")).toBe("11.222.333/0001-81");
  });

  it("deve aceitar preenchimento parcial", () => {
    expect(formatarCnpj("112")).toBe("11.2");
  });

  it("deve limitar o CNPJ a 14 dígitos", () => {
    expect(formatarCnpj("11222333000181999")).toBe("11.222.333/0001-81");
  });
});

describe("validarCnpj", () => {
  it.each(["11222333000181", "11.222.333/0001-81"])(
    "deve aceitar o CNPJ válido %s",
    (cnpj) => {
      expect(validarCnpj(cnpj)).toBe(true);
    },
  );

  it.each([
    "",
    "123",
    "11222333000182",
    "11111111111111",
    "00000000000000",
    "11222333000181A",
    "11-222-333-0001-81",
  ])("deve rejeitar o CNPJ inválido %s", (cnpj) => {
    expect(validarCnpj(cnpj)).toBe(false);
  });
});

describe("formatarCpf", () => {
  it("deve formatar um CPF completo", () => {
    expect(formatarCpf("52998224725")).toBe("529.982.247-25");
  });

  it("deve limitar o CPF a 11 dígitos", () => {
    expect(formatarCpf("529982247259999")).toBe("529.982.247-25");
  });
});

describe("formatarCep", () => {
  it("deve formatar um CEP", () => {
    expect(formatarCep("49000000")).toBe("49000-000");
  });

  it("deve limitar o CEP a oito dígitos", () => {
    expect(formatarCep("49000000999")).toBe("49000-000");
  });
});

describe("formatarTelefone", () => {
  it("deve formatar um telefone celular", () => {
    expect(formatarTelefone("79999999999")).toBe("(79) 99999-9999");
  });

  it("deve formatar um telefone fixo", () => {
    expect(formatarTelefone("7932221111")).toBe("(79) 3222-1111");
  });

  it("deve aceitar telefone vazio", () => {
    expect(formatarTelefone("")).toBe("");
  });

  it("deve aceitar preenchimento parcial", () => {
    expect(formatarTelefone("79")).toBe("(79");
  });
});

describe("normalizarOpcional", () => {
  it("deve retornar null para um valor vazio", () => {
    expect(normalizarOpcional("")).toBeNull();
  });

  it("deve retornar null para espaços em branco", () => {
    expect(normalizarOpcional("   ")).toBeNull();
  });

  it("deve remover espaços das extremidades", () => {
    expect(normalizarOpcional("  Sala 02  ")).toBe("Sala 02");
  });
});

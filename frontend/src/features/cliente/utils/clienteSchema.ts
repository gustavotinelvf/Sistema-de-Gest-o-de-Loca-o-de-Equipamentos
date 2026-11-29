import { z } from "zod";

import { UFS } from "../types";

import type { NovoCliente, UF } from "../types";

import { normalizarOpcional, somenteDigitos, validarCnpj } from "./documentos";

export const novoClienteSchema = z.object({
  // ==================================================
  // DADOS EMPRESARIAIS
  // ==================================================

  razaoSocial: z
    .string()
    .trim()
    .min(1, "Informe a razão social.")
    .max(200, "A razão social deve ter até 200 caracteres."),

  cnpj: z
    .string()
    .trim()
    .min(1, "Informe o CNPJ.")
    .refine(validarCnpj, "Informe um CNPJ válido."),

  // ==================================================
  // REPRESENTANTE E CONTATO
  // ==================================================

  representanteNome: z
    .string()
    .trim()
    .max(200, "O nome deve ter até 200 caracteres."),

  representanteCpf: z
    .string()
    .trim()
    .refine(
      (valor) =>
        valor === "" ||
        /^\d{11}$/.test(valor) ||
        /^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(valor),
      "O CPF deve conter 11 dígitos.",
    ),

  email: z
    .string()
    .trim()
    .max(200, "O e-mail deve ter até 200 caracteres.")
    .refine(
      (valor) => valor === "" || z.string().email().safeParse(valor).success,
      "Informe um e-mail válido.",
    ),

  telefone: z
    .string()
    .trim()
    .max(20, "O telefone deve ter até 20 caracteres.")
    .refine(
      (valor) =>
        valor === "" || [10, 11].includes(somenteDigitos(valor).length),
      "Informe um telefone com DDD válido.",
    ),

  // ==================================================
  // ENDEREÇO
  // ==================================================

  cep: z
    .string()
    .trim()
    .regex(/^\d{5}-?\d{3}$/, "Informe um CEP válido com 8 dígitos."),

  logradouro: z
    .string()
    .trim()
    .min(1, "Informe o logradouro.")
    .max(200, "O logradouro deve ter até 200 caracteres."),

  numero: z
    .string()
    .trim()
    .min(1, "Informe o número.")
    .max(20, "O número deve ter até 20 caracteres."),

  complemento: z
    .string()
    .trim()
    .max(100, "O complemento deve ter até 100 caracteres."),

  bairro: z
    .string()
    .trim()
    .min(1, "Informe o bairro.")
    .max(100, "O bairro deve ter até 100 caracteres."),

  cidade: z
    .string()
    .trim()
    .min(1, "Informe a cidade.")
    .max(100, "A cidade deve ter até 100 caracteres."),

  uf: z
    .string()
    .refine((valor) => UFS.includes(valor as UF), "Selecione uma UF válida."),
});

export type DadosFormularioCliente = z.infer<typeof novoClienteSchema>;

export const valoresIniciaisCliente: DadosFormularioCliente = {
  razaoSocial: "",
  cnpj: "",

  representanteNome: "",
  representanteCpf: "",

  email: "",
  telefone: "",

  cep: "",
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  uf: "",
};

export function converterParaNovoCliente(
  dados: DadosFormularioCliente,
): NovoCliente {
  return {
    razaoSocial: dados.razaoSocial.trim(),

    cnpj: somenteDigitos(dados.cnpj),

    representanteNome: normalizarOpcional(dados.representanteNome),

    representanteCpf: normalizarOpcional(
      somenteDigitos(dados.representanteCpf),
    ),

    email: normalizarOpcional(dados.email),

    telefone: normalizarOpcional(somenteDigitos(dados.telefone)),

    cep: somenteDigitos(dados.cep),

    logradouro: dados.logradouro.trim(),

    numero: dados.numero.trim(),

    complemento: normalizarOpcional(dados.complemento),

    bairro: dados.bairro.trim(),

    cidade: dados.cidade.trim(),

    uf: dados.uf as UF,
  };
}

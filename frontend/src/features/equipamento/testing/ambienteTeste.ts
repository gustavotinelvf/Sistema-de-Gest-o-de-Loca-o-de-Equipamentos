import { vi } from "vitest";

import type { ModeloEquipamento, UnidadeEquipamento } from "../types";

export const modeloAtivo: ModeloEquipamento = {
  id: 1,
  nome: "Betoneira",
  categoria: "Construção",
  descricao: "Betoneira elétrica de 400 litros.",
  valorDiariaBase: 120,
  quantidadeMinima: 1,
  quantidadeMaxima: 10,
  ativo: true,
};

export const modeloInativo: ModeloEquipamento = {
  id: 2,
  nome: "Gerador",
  categoria: "Energia",
  descricao: "Gerador profissional.",
  valorDiariaBase: 180,
  quantidadeMinima: 1,
  quantidadeMaxima: 5,
  ativo: false,
};

export const modeloSom: ModeloEquipamento = {
  id: 3,
  nome: "Sistema Line Array",
  categoria: "Sonorização",
  descricao: "Sistema profissional de som.",
  valorDiariaBase: 3500,
  quantidadeMinima: 1,
  quantidadeMaxima: 5,
  ativo: true,
};

export const unidadeDisponivel: UnidadeEquipamento = {
  id: 10,
  modeloId: 1,
  modeloNome: "Betoneira",
  categoria: "Construção",
  numeroSerie: "BET-001",
  status: "DISPONIVEL",
  ativo: true,
};

export const unidadeInativa: UnidadeEquipamento = {
  ...unidadeDisponivel,
  id: 11,
  numeroSerie: "BET-002",
  ativo: false,
};

export const unidadeLocada: UnidadeEquipamento = {
  id: 12,
  modeloId: 3,
  modeloNome: "Sistema Line Array",
  categoria: "Sonorização",
  numeroSerie: "SOM-001",
  status: "LOCADA",
  ativo: true,
};

export const unidadeManutencao: UnidadeEquipamento = {
  ...unidadeLocada,
  id: 13,
  numeroSerie: "SOM-002",
  status: "EM_MANUTENCAO",
};

export const unidadeVistoria: UnidadeEquipamento = {
  ...unidadeDisponivel,
  id: 14,
  numeroSerie: "BET-003",
  status: "EM_VISTORIA",
};

export const unidadeIndisponivel: UnidadeEquipamento = {
  ...unidadeDisponivel,
  id: 15,
  numeroSerie: "BET-004",
  status: "INDISPONIVEL",
};

export function criarModelos(): ModeloEquipamento[] {
  return [{ ...modeloAtivo }, { ...modeloInativo }, { ...modeloSom }];
}

export function criarUnidades(): UnidadeEquipamento[] {
  return [
    { ...unidadeDisponivel },
    { ...unidadeInativa },
    { ...unidadeLocada },
    { ...unidadeManutencao },
    { ...unidadeVistoria },
    { ...unidadeIndisponivel },
  ];
}

/*
 * O ambiente DOM dos testes pode não implementar
 * completamente os métodos nativos de HTMLDialogElement.
 *
 * Simulamos apenas a abertura e o fechamento do diálogo,
 * preservando os componentes React e seus eventos reais.
 */
export function prepararDialogos() {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    writable: true,
    value: vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    }),
  });

  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    writable: true,
    value: vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    }),
  });
}

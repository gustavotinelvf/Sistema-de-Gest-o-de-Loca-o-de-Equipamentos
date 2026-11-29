import { beforeEach, describe, expect, it, vi } from "vitest";

import { requisitar } from "../../../shared/api/httpClient";

import {
  listarModelos,
  listarCategorias,
  buscarModelo,
  criarModelo,
  atualizarModelo,
  inativarModelo,
  reativarModelo,
  listarUnidades,
  buscarUnidade,
  criarUnidade,
  atualizarNumeroSerie,
  inativarUnidade,
  reativarUnidade,
} from "./equipamentoApi";

import type {
  ModeloEquipamento,
  NovoModeloEquipamento,
  UnidadeEquipamento,
  NovaUnidadeEquipamento,
} from "../types";

vi.mock("../../../shared/api/httpClient", () => ({
  requisitar: vi.fn(),
}));

const requisitarMock = vi.mocked(requisitar);

const MODELOS = "/api/modelos-equipamento";
const UNIDADES = "/api/unidades-equipamento";

const novoModelo: NovoModeloEquipamento = {
  nome: "Betoneira",
  categoria: "Construção",
  descricao: "Betoneira elétrica de 400 litros.",
  valorDiariaBase: 120,
  quantidadeMinima: 1,
  quantidadeMaxima: 10,
};

const modelo: ModeloEquipamento = {
  id: 1,
  ...novoModelo,
  ativo: true,
};

const novaUnidade: NovaUnidadeEquipamento = {
  modeloId: 1,
  numeroSerie: "BET-001",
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

beforeEach(() => {
  requisitarMock.mockReset();
});

describe("API de modelos de equipamento", () => {
  it("deve listar os modelos", async () => {
    requisitarMock.mockResolvedValue([modelo]);

    const resultado = await listarModelos();

    expect(requisitarMock).toHaveBeenCalledWith(MODELOS);

    expect(resultado).toEqual([modelo]);
  });

  it("deve enviar filtros de categoria e situação", async () => {
    requisitarMock.mockResolvedValue([]);

    await listarModelos({
      categoria: "Construção",
      ativo: false,
    });

    expect(requisitarMock).toHaveBeenCalledWith(
      `${MODELOS}?categoria=Constru%C3%A7%C3%A3o&ativo=false`,
    );
  });

  it("deve ignorar filtros vazios", async () => {
    requisitarMock.mockResolvedValue([]);

    await listarModelos({
      categoria: "",
      ativo: undefined,
    });

    expect(requisitarMock).toHaveBeenCalledWith(MODELOS);
  });

  it("deve listar as categorias", async () => {
    requisitarMock.mockResolvedValue(["Construção"]);

    const resultado = await listarCategorias();

    expect(requisitarMock).toHaveBeenCalledWith(`${MODELOS}/categorias`);

    expect(resultado).toEqual(["Construção"]);
  });

  it("deve buscar um modelo pelo ID", async () => {
    requisitarMock.mockResolvedValue(modelo);

    const resultado = await buscarModelo(1);

    expect(requisitarMock).toHaveBeenCalledWith(`${MODELOS}/1`);

    expect(resultado).toEqual(modelo);
  });

  it("deve cadastrar um modelo", async () => {
    requisitarMock.mockResolvedValue(modelo);

    const resultado = await criarModelo(novoModelo);

    expect(requisitarMock).toHaveBeenCalledWith(MODELOS, {
      metodo: "POST",
      corpo: novoModelo,
    });

    expect(resultado).toEqual(modelo);
  });

  it("deve atualizar um modelo", async () => {
    const dados = {
      ...novoModelo,
      valorDiariaBase: 150,
    };

    requisitarMock.mockResolvedValue({
      ...modelo,
      ...dados,
    });

    const resultado = await atualizarModelo(1, dados);

    expect(requisitarMock).toHaveBeenCalledWith(`${MODELOS}/1`, {
      metodo: "PUT",
      corpo: dados,
    });

    expect(resultado.valorDiariaBase).toBe(150);
  });

  it("deve inativar um modelo", async () => {
    requisitarMock.mockResolvedValue({
      ...modelo,
      ativo: false,
    });

    const resultado = await inativarModelo(1);

    expect(requisitarMock).toHaveBeenCalledWith(`${MODELOS}/1/inativar`, {
      metodo: "POST",
    });

    expect(resultado.ativo).toBe(false);
  });

  it("deve reativar um modelo", async () => {
    requisitarMock.mockResolvedValue(modelo);

    const resultado = await reativarModelo(1);

    expect(requisitarMock).toHaveBeenCalledWith(`${MODELOS}/1/reativar`, {
      metodo: "POST",
    });

    expect(resultado.ativo).toBe(true);
  });

  it("deve propagar erros da API", async () => {
    requisitarMock.mockRejectedValue(new Error("Modelo já cadastrado."));

    await expect(criarModelo(novoModelo)).rejects.toThrow(
      "Modelo já cadastrado.",
    );
  });
});

describe("API de unidades de equipamento", () => {
  it("deve listar as unidades", async () => {
    requisitarMock.mockResolvedValue([unidade]);

    const resultado = await listarUnidades();

    expect(requisitarMock).toHaveBeenCalledWith(UNIDADES);

    expect(resultado).toEqual([unidade]);
  });

  it("deve enviar os filtros das unidades", async () => {
    requisitarMock.mockResolvedValue([]);

    await listarUnidades({
      modeloId: 1,
      categoria: "Construção",
      status: "DISPONIVEL",
      ativo: true,
    });

    expect(requisitarMock).toHaveBeenCalledWith(
      `${UNIDADES}?modeloId=1&categoria=Constru%C3%A7%C3%A3o&status=DISPONIVEL&ativo=true`,
    );
  });

  it("deve ignorar filtros vazios", async () => {
    requisitarMock.mockResolvedValue([]);

    await listarUnidades({
      categoria: "",
      modeloId: undefined,
      status: undefined,
      ativo: undefined,
    });

    expect(requisitarMock).toHaveBeenCalledWith(UNIDADES);
  });

  it("deve preservar o filtro ativo igual a false", async () => {
    requisitarMock.mockResolvedValue([]);

    await listarUnidades({
      ativo: false,
    });

    expect(requisitarMock).toHaveBeenCalledWith(`${UNIDADES}?ativo=false`);
  });

  it("deve buscar uma unidade pelo ID", async () => {
    requisitarMock.mockResolvedValue(unidade);

    const resultado = await buscarUnidade(10);

    expect(requisitarMock).toHaveBeenCalledWith(`${UNIDADES}/10`);

    expect(resultado).toEqual(unidade);
  });

  it("deve cadastrar uma unidade", async () => {
    requisitarMock.mockResolvedValue(unidade);

    const resultado = await criarUnidade(novaUnidade);

    expect(requisitarMock).toHaveBeenCalledWith(UNIDADES, {
      metodo: "POST",
      corpo: novaUnidade,
    });

    expect(resultado).toEqual(unidade);
  });

  it("deve atualizar apenas o número de série", async () => {
    requisitarMock.mockResolvedValue({
      ...unidade,
      numeroSerie: "BET-002",
    });

    const resultado = await atualizarNumeroSerie(10, {
      numeroSerie: "BET-002",
    });

    expect(requisitarMock).toHaveBeenCalledWith(`${UNIDADES}/10`, {
      metodo: "PUT",
      corpo: {
        numeroSerie: "BET-002",
      },
    });

    expect(resultado.numeroSerie).toBe("BET-002");
  });

  it("deve inativar uma unidade", async () => {
    requisitarMock.mockResolvedValue({
      ...unidade,
      ativo: false,
    });

    const resultado = await inativarUnidade(10);

    expect(requisitarMock).toHaveBeenCalledWith(`${UNIDADES}/10/inativar`, {
      metodo: "POST",
    });

    expect(resultado.ativo).toBe(false);
  });

  it("deve reativar uma unidade", async () => {
    requisitarMock.mockResolvedValue(unidade);

    const resultado = await reativarUnidade(10);

    expect(requisitarMock).toHaveBeenCalledWith(`${UNIDADES}/10/reativar`, {
      metodo: "POST",
    });

    expect(resultado.ativo).toBe(true);
  });

  it("deve propagar erros de número de série duplicado", async () => {
    requisitarMock.mockRejectedValue(
      new Error("Número de série já cadastrado."),
    );

    await expect(criarUnidade(novaUnidade)).rejects.toThrow(
      "Número de série já cadastrado.",
    );
  });
});

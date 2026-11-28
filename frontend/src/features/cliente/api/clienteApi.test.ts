import { beforeEach, describe, expect, it, vi } from "vitest";

import { requisitar } from "../../../shared/api/httpClient";

import {
  listarClientes,
  criarCliente,
  buscarClientePorId,
  buscarClientePorCnpj,
  consultarCep,
  registrarReconsideracao,
} from "./clienteApi";

import type {
  Cliente,
  NovoCliente,
  PaginaClientes,
  EnderecoCep,
  Reconsideracao,
} from "../types";

vi.mock("../../../shared/api/httpClient", () => ({
  requisitar: vi.fn(),
}));

const requisitarMock = vi.mocked(requisitar);

// ==================================================
// DADOS SIMULADOS
// ==================================================

const novoCliente: NovoCliente = {
  razaoSocial: "Aurora Produções e Eventos LTDA",
  cnpj: "11222333000181",

  representanteNome: "Representante de Teste",
  representanteCpf: null,

  email: "contato@aurora.test",
  telefone: "79999999999",

  cep: "49000000",
  logradouro: "Rua de Teste",
  numero: "100",
  complemento: null,
  bairro: "Centro",
  cidade: "Aracaju",
  uf: "SE",
};

const cliente: Cliente = {
  id: 1,
  locadoraId: 1,

  razaoSocial: novoCliente.razaoSocial,
  cnpj: novoCliente.cnpj,

  representanteNome: novoCliente.representanteNome ?? null,
  representanteCpf: novoCliente.representanteCpf ?? null,

  email: novoCliente.email ?? null,
  telefone: novoCliente.telefone ?? null,

  cep: novoCliente.cep,
  logradouro: novoCliente.logradouro,
  numero: novoCliente.numero,
  complemento: novoCliente.complemento ?? null,
  bairro: novoCliente.bairro,
  cidade: novoCliente.cidade,
  uf: novoCliente.uf,

  statusAdimplencia: "ADIMPLENTE",

  ativo: true,

  dataCadastro: "2026-11-28T12:00:00Z",
  dataAnonimizacao: null,
};

const paginaClientes: PaginaClientes = {
  content: [cliente],

  totalElements: 1,
  totalPages: 1,

  size: 20,
  number: 0,

  numberOfElements: 1,

  first: true,
  last: true,
  empty: false,
};

const enderecoCep: EnderecoCep = {
  cep: "49000000",
  logradouro: "Rua de Teste",
  bairro: "Centro",
  cidade: "Aracaju",
  uf: "SE",
};

const reconsideracao: Reconsideracao = {
  id: 1,

  clienteId: 1,
  gerenteId: 2,

  decisao: "APROVADA",

  justificativa: "Decisão aprovada em reunião gerencial.",

  dataDecisao: "2026-11-28T15:00:00Z",

  cicloAnterior: 1,
  cicloAtual: 2,

  statusAdimplencia: "ADIMPLENTE",
};

// ==================================================
// FUNÇÃO AUXILIAR
// ==================================================

function obterUrlRequisitada(): URL {
  expect(requisitarMock).toHaveBeenCalled();

  const caminho = requisitarMock.mock.calls[0][0];

  return new URL(caminho, "http://localhost:8080");
}

beforeEach(() => {
  vi.resetAllMocks();
});

// ==================================================
// LISTAGEM
// ==================================================

describe("listarClientes", () => {
  it("deve listar clientes utilizando a paginação padrão", async () => {
    requisitarMock.mockResolvedValueOnce(paginaClientes);

    const resposta = await listarClientes();

    const url = obterUrlRequisitada();

    expect(url.pathname).toBe("/api/clientes");

    expect(url.searchParams.get("page")).toBe("0");

    expect(url.searchParams.get("size")).toBe("20");

    expect(url.searchParams.get("sort")).toBe("razaoSocial,asc");

    expect(resposta).toEqual(paginaClientes);
  });

  it("deve enviar o filtro por razão social", async () => {
    requisitarMock.mockResolvedValueOnce(paginaClientes);

    await listarClientes({
      razaoSocial: "  Aurora Produções  ",
    });

    const url = obterUrlRequisitada();

    expect(url.searchParams.get("razaoSocial")).toBe("Aurora Produções");
  });

  it("deve enviar o filtro por CNPJ", async () => {
    requisitarMock.mockResolvedValueOnce(paginaClientes);

    await listarClientes({
      cnpj: "11222333",
    });

    const url = obterUrlRequisitada();

    expect(url.searchParams.get("cnpj")).toBe("11222333");
  });

  it("deve filtrar clientes ativos", async () => {
    requisitarMock.mockResolvedValueOnce(paginaClientes);

    await listarClientes({
      ativo: true,
    });

    const url = obterUrlRequisitada();

    expect(url.searchParams.get("ativo")).toBe("true");
  });

  it("deve preservar o filtro booleano de clientes inativos", async () => {
    requisitarMock.mockResolvedValueOnce(paginaClientes);

    await listarClientes({
      ativo: false,
    });

    const url = obterUrlRequisitada();

    expect(url.searchParams.get("ativo")).toBe("false");
  });

  it("deve filtrar clientes adimplentes", async () => {
    requisitarMock.mockResolvedValueOnce(paginaClientes);

    await listarClientes({
      statusAdimplencia: "ADIMPLENTE",
    });

    const url = obterUrlRequisitada();

    expect(url.searchParams.get("statusAdimplencia")).toBe("ADIMPLENTE");
  });

  it("deve filtrar clientes inadimplentes", async () => {
    requisitarMock.mockResolvedValueOnce(paginaClientes);

    await listarClientes({
      statusAdimplencia: "INADIMPLENTE",
    });

    const url = obterUrlRequisitada();

    expect(url.searchParams.get("statusAdimplencia")).toBe("INADIMPLENTE");
  });

  it("deve combinar os filtros de consulta", async () => {
    requisitarMock.mockResolvedValueOnce(paginaClientes);

    await listarClientes({
      razaoSocial: "Aurora",
      cnpj: "11222333",
      ativo: true,
      statusAdimplencia: "INADIMPLENTE",
    });

    const url = obterUrlRequisitada();

    expect(url.searchParams.get("razaoSocial")).toBe("Aurora");

    expect(url.searchParams.get("cnpj")).toBe("11222333");

    expect(url.searchParams.get("ativo")).toBe("true");

    expect(url.searchParams.get("statusAdimplencia")).toBe("INADIMPLENTE");
  });

  it("deve enviar página, tamanho e ordenação personalizados", async () => {
    requisitarMock.mockResolvedValueOnce(paginaClientes);

    await listarClientes({
      pagina: 2,
      tamanho: 50,
      ordenarPor: "dataCadastro",
      direcao: "desc",
    });

    const url = obterUrlRequisitada();

    expect(url.searchParams.get("page")).toBe("2");

    expect(url.searchParams.get("size")).toBe("50");

    expect(url.searchParams.get("sort")).toBe("dataCadastro,desc");
  });

  it("deve limitar o tamanho máximo da página", async () => {
    requisitarMock.mockResolvedValueOnce(paginaClientes);

    await listarClientes({
      tamanho: 500,
    });

    const url = obterUrlRequisitada();

    expect(url.searchParams.get("size")).toBe("100");
  });

  it("deve normalizar uma página negativa", async () => {
    requisitarMock.mockResolvedValueOnce(paginaClientes);

    await listarClientes({
      pagina: -5,
    });

    const url = obterUrlRequisitada();

    expect(url.searchParams.get("page")).toBe("0");
  });

  it("deve garantir tamanho mínimo de página", async () => {
    requisitarMock.mockResolvedValueOnce(paginaClientes);

    await listarClientes({
      tamanho: 0,
    });

    const url = obterUrlRequisitada();

    expect(url.searchParams.get("size")).toBe("1");
  });

  it("deve normalizar valores de paginação não finitos", async () => {
    requisitarMock.mockResolvedValueOnce(paginaClientes);

    await listarClientes({
      pagina: Number.NaN,
      tamanho: Number.POSITIVE_INFINITY,
    });

    const url = obterUrlRequisitada();

    expect(url.searchParams.get("page")).toBe("0");

    expect(url.searchParams.get("size")).toBe("20");
  });

  it("não deve enviar filtros vazios", async () => {
    requisitarMock.mockResolvedValueOnce(paginaClientes);

    await listarClientes({
      razaoSocial: "   ",
      cnpj: "",
    });

    const url = obterUrlRequisitada();

    expect(url.searchParams.has("razaoSocial")).toBe(false);

    expect(url.searchParams.has("cnpj")).toBe(false);

    expect(url.searchParams.has("ativo")).toBe(false);

    expect(url.searchParams.has("statusAdimplencia")).toBe(false);
  });
});

// ==================================================
// CADASTRO
// ==================================================

describe("criarCliente", () => {
  it("deve cadastrar um cliente utilizando POST", async () => {
    requisitarMock.mockResolvedValueOnce(cliente);

    const resposta = await criarCliente(novoCliente);

    expect(requisitarMock).toHaveBeenCalledWith("/api/clientes", {
      metodo: "POST",
      corpo: novoCliente,
    });

    expect(resposta).toEqual(cliente);
  });

  it("deve propagar erro de CNPJ duplicado", async () => {
    requisitarMock.mockRejectedValueOnce(
      new Error("Já existe um cliente cadastrado com o CNPJ informado."),
    );

    await expect(criarCliente(novoCliente)).rejects.toThrow(
      "Já existe um cliente cadastrado com o CNPJ informado.",
    );
  });
});

// ==================================================
// CONSULTA POR ID
// ==================================================

describe("buscarClientePorId", () => {
  it("deve consultar os detalhes de um cliente", async () => {
    requisitarMock.mockResolvedValueOnce(cliente);

    const resposta = await buscarClientePorId(1);

    expect(requisitarMock).toHaveBeenCalledWith("/api/clientes/1");

    expect(resposta).toEqual(cliente);
  });

  it("deve propagar erro de cliente não encontrado", async () => {
    requisitarMock.mockRejectedValueOnce(new Error("Cliente não encontrado."));

    await expect(buscarClientePorId(999)).rejects.toThrow(
      "Cliente não encontrado.",
    );
  });
});

// ==================================================
// CONSULTA POR CNPJ
// ==================================================

describe("buscarClientePorCnpj", () => {
  it("deve consultar cliente por CNPJ numérico", async () => {
    requisitarMock.mockResolvedValueOnce(cliente);

    const resposta = await buscarClientePorCnpj("11222333000181");

    const url = obterUrlRequisitada();

    expect(url.pathname).toBe("/api/clientes/cnpj");

    expect(url.searchParams.get("cnpj")).toBe("11222333000181");

    expect(resposta).toEqual(cliente);
  });

  it("deve preservar o CNPJ formatado na query string", async () => {
    requisitarMock.mockResolvedValueOnce(cliente);

    await buscarClientePorCnpj("11.222.333/0001-81");

    const url = obterUrlRequisitada();

    expect(url.pathname).toBe("/api/clientes/cnpj");

    expect(url.searchParams.get("cnpj")).toBe("11.222.333/0001-81");
  });
});

// ==================================================
// CONSULTA DE CEP
// ==================================================

describe("consultarCep", () => {
  it("deve consultar um CEP sem formatação", async () => {
    requisitarMock.mockResolvedValueOnce(enderecoCep);

    const resposta = await consultarCep("49000000");

    expect(requisitarMock).toHaveBeenCalledWith("/api/clientes/cep/49000000");

    expect(resposta).toEqual(enderecoCep);
  });

  it("deve remover o hífen do CEP", async () => {
    requisitarMock.mockResolvedValueOnce(enderecoCep);

    await consultarCep("49000-000");

    expect(requisitarMock).toHaveBeenCalledWith("/api/clientes/cep/49000000");
  });

  it("deve propagar erro de CEP não encontrado", async () => {
    requisitarMock.mockRejectedValueOnce(new Error("CEP não encontrado"));

    await expect(consultarCep("99999999")).rejects.toThrow(
      "CEP não encontrado",
    );
  });

  it("deve propagar indisponibilidade da consulta de CEP", async () => {
    requisitarMock.mockRejectedValueOnce(
      new Error("Serviço indisponível: digite o endereço manualmente"),
    );

    await expect(consultarCep("49000000")).rejects.toThrow(
      "digite o endereço manualmente",
    );
  });
});

// ==================================================
// RECONSIDERAÇÃO
// ==================================================

describe("registrarReconsideracao", () => {
  it("deve registrar uma reconsideração aprovada", async () => {
    requisitarMock.mockResolvedValueOnce(reconsideracao);

    const resposta = await registrarReconsideracao(1, {
      decisao: "APROVADA",
      justificativa: "Decisão aprovada em reunião gerencial.",
    });

    expect(requisitarMock).toHaveBeenCalledWith(
      "/api/clientes/1/reconsideracoes",
      {
        metodo: "POST",
        corpo: {
          decisao: "APROVADA",
          justificativa: "Decisão aprovada em reunião gerencial.",
        },
      },
    );

    expect(resposta.statusAdimplencia).toBe("ADIMPLENTE");

    expect(resposta.cicloAnterior).toBe(1);

    expect(resposta.cicloAtual).toBe(2);
  });

  it("deve registrar uma reconsideração rejeitada", async () => {
    const respostaRejeitada: Reconsideracao = {
      ...reconsideracao,

      decisao: "REJEITADA",

      justificativa: "Decisão rejeitada em reunião.",

      cicloAtual: 1,

      statusAdimplencia: "INADIMPLENTE",
    };

    requisitarMock.mockResolvedValueOnce(respostaRejeitada);

    const resposta = await registrarReconsideracao(1, {
      decisao: "REJEITADA",
      justificativa: "Decisão rejeitada em reunião.",
    });

    expect(requisitarMock).toHaveBeenCalledWith(
      "/api/clientes/1/reconsideracoes",
      {
        metodo: "POST",
        corpo: {
          decisao: "REJEITADA",
          justificativa: "Decisão rejeitada em reunião.",
        },
      },
    );

    expect(resposta.statusAdimplencia).toBe("INADIMPLENTE");

    expect(resposta.cicloAtual).toBe(1);
  });

  it("deve normalizar os espaços da justificativa", async () => {
    requisitarMock.mockResolvedValueOnce(reconsideracao);

    await registrarReconsideracao(1, {
      decisao: "APROVADA",
      justificativa: "  Decisão aprovada.  ",
    });

    expect(requisitarMock).toHaveBeenCalledWith(
      "/api/clientes/1/reconsideracoes",
      {
        metodo: "POST",
        corpo: {
          decisao: "APROVADA",
          justificativa: "Decisão aprovada.",
        },
      },
    );
  });

  it("deve propagar erro de reconsideração de cliente ativo e adimplente", async () => {
    requisitarMock.mockRejectedValueOnce(
      new Error(
        "Somente clientes inadimplentes podem passar por reconsideração.",
      ),
    );

    await expect(
      registrarReconsideracao(1, {
        decisao: "APROVADA",
        justificativa: "Decisão gerencial.",
      }),
    ).rejects.toThrow("Somente clientes inadimplentes");
  });

  it("deve propagar erro de reconsideração de cliente inativo", async () => {
    requisitarMock.mockRejectedValueOnce(
      new Error("Não é possível reconsiderar um cliente inativo."),
    );

    await expect(
      registrarReconsideracao(1, {
        decisao: "APROVADA",
        justificativa: "Decisão gerencial.",
      }),
    ).rejects.toThrow("Não é possível reconsiderar um cliente inativo.");
  });

  it("deve propagar erro de autorização", async () => {
    requisitarMock.mockRejectedValueOnce(new Error("Acesso negado."));

    await expect(
      registrarReconsideracao(1, {
        decisao: "APROVADA",
        justificativa: "Decisão gerencial.",
      }),
    ).rejects.toThrow("Acesso negado.");
  });
});

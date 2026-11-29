import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { act, cleanup, renderHook, waitFor } from "@testing-library/react";

import {
  listarClientes,
  consultarCep,
  obterIndicadoresClientes,
} from "../api/clienteApi";

import { useClientes } from "./useClientes";

import { useConsultaCep } from "./useConsultaCep";

import { useIndicadoresClientes } from "./useIndicadoresClientes";

import type {
  Cliente,
  EnderecoCep,
  FiltrosClientes,
  PaginaClientes,
  IndicadoresClientes,
} from "../types";

vi.mock("../api/clienteApi", () => ({
  listarClientes: vi.fn(),
  consultarCep: vi.fn(),
  obterIndicadoresClientes: vi.fn(),
}));

const listarMock = vi.mocked(listarClientes);

const cepMock = vi.mocked(consultarCep);

const indicadoresMock = vi.mocked(obterIndicadoresClientes);

// ==================================================
// DADOS SIMULADOS
// ==================================================

const cliente: Cliente = {
  id: 1,
  locadoraId: 1,

  razaoSocial: "Aurora ProduÃ§Ãµes LTDA",
  cnpj: "11222333000181",

  representanteNome: null,
  representanteCpf: null,

  email: "contato@aurora.test",
  telefone: null,

  cep: "49000000",
  logradouro: "Rua de Teste",
  numero: "100",
  complemento: null,
  bairro: "Centro",
  cidade: "Aracaju",
  uf: "SE",

  statusAdimplencia: "ADIMPLENTE",

  ativo: true,

  dataCadastro: "2026-11-28T12:00:00Z",
  dataAnonimizacao: null,
};

const endereco: EnderecoCep = {
  cep: "49000000",
  logradouro: "Rua de Teste",
  bairro: "Centro",
  cidade: "Aracaju",
  uf: "SE",
};

function criarPagina(
  total = 1,
  numero = 0,
  tamanho = 20,
  conteudo: Cliente[] = total > 0 ? [cliente] : [],
): PaginaClientes {
  const totalPaginas = Math.ceil(total / tamanho);

  return {
    content: conteudo,

    totalElements: total,

    totalPages: totalPaginas,

    size: tamanho,

    number: numero,

    numberOfElements: conteudo.length,

    first: numero === 0,

    last: numero >= totalPaginas - 1,

    empty: conteudo.length === 0,
  };
}

function promessaControlada<T>() {
  let resolver!: (valor: T) => void;

  let rejeitar!: (motivo?: unknown) => void;

  const promessa = new Promise<T>((resolve, reject) => {
    resolver = resolve;

    rejeitar = reject;
  });

  return {
    promessa,
    resolver,
    rejeitar,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
});

afterEach(() => {
  cleanup();
});

// ==================================================
// USECLIENTES
// ==================================================

describe("useClientes", () => {
  it("deve consultar clientes e apresentar os metadados", async () => {
    listarMock.mockResolvedValueOnce(criarPagina(45));

    const { result } = renderHook(() => useClientes());

    expect(result.current.carregando).toBe(true);

    await waitFor(() => {
      expect(result.current.carregando).toBe(false);
    });

    expect(result.current.clientes).toEqual([cliente]);

    expect(result.current.totalClientes).toBe(45);

    expect(result.current.totalPaginas).toBe(3);

    expect(result.current.pagina).toBe(0);

    expect(result.current.erro).toBeNull();
  });

  it("deve consultar novamente quando os filtros mudarem", async () => {
    listarMock.mockResolvedValue(criarPagina());

    const filtros: FiltrosClientes = {
      razaoSocial: "Aurora",
    };

    const { result, rerender } = renderHook(
      (parametros: FiltrosClientes) => useClientes(parametros),
      {
        initialProps: filtros,
      },
    );

    await waitFor(() => {
      expect(result.current.carregando).toBe(false);
    });

    rerender({
      statusAdimplencia: "INADIMPLENTE",
    });

    await waitFor(() => {
      expect(listarMock).toHaveBeenCalledTimes(2);

      expect(result.current.carregando).toBe(false);
    });

    expect(listarMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        statusAdimplencia: "INADIMPLENTE",
      }),
    );
  });

  it("deve consultar a pÃ¡gina solicitada", async () => {
    listarMock.mockResolvedValue(criarPagina(45, 1));

    const { result } = renderHook(() =>
      useClientes({
        pagina: 1,
        tamanho: 20,
      }),
    );

    await waitFor(() => {
      expect(result.current.carregando).toBe(false);
    });

    expect(result.current.pagina).toBe(1);

    expect(result.current.primeiraPagina).toBe(false);

    expect(result.current.ultimaPagina).toBe(false);

    expect(listarMock).toHaveBeenCalledWith(
      expect.objectContaining({
        pagina: 1,
        tamanho: 20,
      }),
    );
  });

  it("deve preservar o filtro de clientes inativos", async () => {
    listarMock.mockResolvedValue(criarPagina());

    const { result } = renderHook(() =>
      useClientes({
        ativo: false,
      }),
    );

    await waitFor(() => {
      expect(result.current.carregando).toBe(false);
    });

    expect(listarMock).toHaveBeenCalledWith(
      expect.objectContaining({
        ativo: false,
      }),
    );
  });

  it("nÃ£o deve repetir consultas quando os filtros forem equivalentes", async () => {
    listarMock.mockResolvedValue(criarPagina());

    const { result, rerender } = renderHook(
      (filtros: FiltrosClientes) => useClientes(filtros),
      {
        initialProps: {
          razaoSocial: "Aurora",
        },
      },
    );

    await waitFor(() => {
      expect(result.current.carregando).toBe(false);
    });

    rerender({
      razaoSocial: "  Aurora  ",
    });

    expect(listarMock).toHaveBeenCalledTimes(1);
  });

  it("deve apresentar erros de consulta", async () => {
    listarMock.mockRejectedValueOnce(new Error("Falha ao consultar clientes."));

    const { result } = renderHook(() => useClientes());

    await waitFor(() => {
      expect(result.current.carregando).toBe(false);
    });

    expect(result.current.erro).toBe("Falha ao consultar clientes.");

    expect(result.current.dados).toBeNull();

    expect(result.current.clientes).toEqual([]);
  });

  it("deve recuperar a consulta apÃ³s uma falha", async () => {
    listarMock
      .mockRejectedValueOnce(new Error("Falha temporÃ¡ria."))
      .mockResolvedValueOnce(criarPagina());

    const { result } = renderHook(() => useClientes());

    await waitFor(() => {
      expect(result.current.erro).toBe("Falha temporÃ¡ria.");
    });

    act(() => {
      result.current.recarregar();
    });

    await waitFor(() => {
      expect(result.current.clientes).toEqual([cliente]);

      expect(result.current.erro).toBeNull();
    });
  });

  it("deve atualizar a lista manualmente", async () => {
    listarMock
      .mockResolvedValueOnce(criarPagina(1))
      .mockResolvedValueOnce(criarPagina(2));

    const { result } = renderHook(() => useClientes());

    await waitFor(() => {
      expect(result.current.totalClientes).toBe(1);
    });

    act(() => {
      result.current.recarregar();
    });

    await waitFor(() => {
      expect(result.current.totalClientes).toBe(2);
    });

    expect(listarMock).toHaveBeenCalledTimes(2);
  });

  it("deve aceitar uma pÃ¡gina sem clientes", async () => {
    listarMock.mockResolvedValueOnce(criarPagina(0));

    const { result } = renderHook(() => useClientes());

    await waitFor(() => {
      expect(result.current.carregando).toBe(false);
    });

    expect(result.current.clientes).toEqual([]);

    expect(result.current.totalClientes).toBe(0);

    expect(result.current.totalPaginas).toBe(0);

    expect(result.current.erro).toBeNull();
  });

  it("deve ignorar respostas de consultas antigas", async () => {
    const antiga = promessaControlada<PaginaClientes>();

    const recente = promessaControlada<PaginaClientes>();

    listarMock
      .mockReturnValueOnce(antiga.promessa)
      .mockReturnValueOnce(recente.promessa);

    const { result, rerender } = renderHook(
      (filtros: FiltrosClientes) => useClientes(filtros),
      {
        initialProps: {
          razaoSocial: "Antiga",
        },
      },
    );

    rerender({
      razaoSocial: "Recente",
    });

    await act(async () => {
      recente.resolver(criarPagina(2));
    });

    expect(result.current.totalClientes).toBe(2);

    await act(async () => {
      antiga.resolver(criarPagina(100));
    });

    expect(result.current.totalClientes).toBe(2);
  });
});

// ==================================================
// USECONSULTACEP
// ==================================================

describe("useConsultaCep", () => {
  it("deve consultar um CEP vÃ¡lido", async () => {
    cepMock.mockResolvedValueOnce(endereco);

    const { result } = renderHook(() => useConsultaCep());

    await act(async () => {
      await result.current.consultar("49000-000");
    });

    expect(cepMock).toHaveBeenCalledWith("49000-000");

    expect(result.current.endereco).toEqual(endereco);

    expect(result.current.carregando).toBe(false);

    expect(result.current.erro).toBeNull();
  });

  it("deve rejeitar um CEP invÃ¡lido sem consultar a API", async () => {
    const { result } = renderHook(() => useConsultaCep());

    await act(async () => {
      await result.current.consultar("123");
    });

    expect(cepMock).not.toHaveBeenCalled();

    expect(result.current.erro).toBe("Informe um CEP válido com 8 dígitos.");

    expect(result.current.endereco).toBeNull();
  });

  it("deve apresentar erro de CEP nÃ£o encontrado", async () => {
    cepMock.mockRejectedValueOnce(new Error("CEP nÃ£o encontrado"));

    const { result } = renderHook(() => useConsultaCep());

    await act(async () => {
      await result.current.consultar("99999999");
    });

    expect(result.current.erro).toBe("CEP nÃ£o encontrado");

    expect(result.current.carregando).toBe(false);
  });

  it("deve tratar a indisponibilidade do serviÃ§o de CEP", async () => {
    cepMock.mockRejectedValueOnce(
      new Error("ServiÃ§o indisponÃ­vel: digite o endereÃ§o manualmente"),
    );

    const { result } = renderHook(() => useConsultaCep());

    await act(async () => {
      await result.current.consultar("49000000");
    });

    expect(result.current.erro).toContain("digite o endereÃ§o manualmente");

    expect(result.current.endereco).toBeNull();

    expect(result.current.carregando).toBe(false);
  });

  it("deve limpar o resultado da consulta", async () => {
    cepMock.mockResolvedValueOnce(endereco);

    const { result } = renderHook(() => useConsultaCep());

    await act(async () => {
      await result.current.consultar("49000000");
    });

    act(() => {
      result.current.limpar();
    });

    expect(result.current.endereco).toBeNull();

    expect(result.current.erro).toBeNull();

    expect(result.current.carregando).toBe(false);
  });

  it("deve ignorar respostas de CEPs consultados anteriormente", async () => {
    const antiga = promessaControlada<EnderecoCep>();

    const recente = promessaControlada<EnderecoCep>();

    const outroEndereco: EnderecoCep = {
      ...endereco,

      cep: "49010000",

      logradouro: "Outra rua",
    };

    cepMock
      .mockReturnValueOnce(antiga.promessa)
      .mockReturnValueOnce(recente.promessa);

    const { result } = renderHook(() => useConsultaCep());

    act(() => {
      void result.current.consultar("49000000");
    });

    act(() => {
      void result.current.consultar("49010000");
    });

    await act(async () => {
      recente.resolver(outroEndereco);
    });

    expect(result.current.endereco).toEqual(outroEndereco);

    await act(async () => {
      antiga.resolver(endereco);
    });

    expect(result.current.endereco).toEqual(outroEndereco);
  });

  it("deve ignorar uma resposta apÃ³s limpar a consulta", async () => {
    const pendente = promessaControlada<EnderecoCep>();

    cepMock.mockReturnValueOnce(pendente.promessa);

    const { result } = renderHook(() => useConsultaCep());

    act(() => {
      void result.current.consultar("49000000");
    });

    expect(result.current.carregando).toBe(true);

    act(() => {
      result.current.limpar();
    });

    await act(async () => {
      pendente.resolver(endereco);
    });

    expect(result.current.endereco).toBeNull();

    expect(result.current.carregando).toBe(false);
  });
});

// ==================================================
// USEINDICADORESCLIENTES
// ==================================================

describe("useIndicadoresClientes", () => {
  const indicadores: IndicadoresClientes = {
    total: 100,
    ativos: 80,
    inativos: 20,
    anonimizados: 5,
    adimplentes: 70,
    inadimplentes: 30,
    ativosAdimplentes: 60,
    ativosInadimplentes: 20,
  };

  it("deve consultar os indicadores globais pela API", async () => {
    indicadoresMock.mockResolvedValueOnce(indicadores);

    const { result } = renderHook(() => useIndicadoresClientes());

    expect(result.current.carregando).toBe(true);

    await waitFor(() => {
      expect(result.current.carregando).toBe(false);
    });

    expect(result.current.dados).toEqual(indicadores);
    expect(result.current.erro).toBeNull();

    expect(indicadoresMock).toHaveBeenCalledTimes(1);
    expect(indicadoresMock).toHaveBeenCalledWith();

    expect(listarMock).not.toHaveBeenCalled();
  });

  it("deve apresentar erro quando a consulta falhar", async () => {
    indicadoresMock.mockRejectedValueOnce(
      new Error("Falha ao consultar indicadores."),
    );

    const { result } = renderHook(() => useIndicadoresClientes());

    await waitFor(() => {
      expect(result.current.carregando).toBe(false);
    });

    expect(result.current.dados).toBeNull();
    expect(result.current.erro).toBe("Falha ao consultar indicadores.");
  });

  it("deve utilizar uma mensagem padrão para erros desconhecidos", async () => {
    indicadoresMock.mockRejectedValueOnce("Erro desconhecido");

    const { result } = renderHook(() => useIndicadoresClientes());

    await waitFor(() => {
      expect(result.current.carregando).toBe(false);
    });

    expect(result.current.dados).toBeNull();
    expect(result.current.erro).toBe(
      "Não foi possível consultar os indicadores.",
    );
  });

  it("deve atualizar os indicadores manualmente", async () => {
    const indicadoresAtualizados: IndicadoresClientes = {
      ...indicadores,
      total: 120,
      ativos: 90,
      inativos: 30,
    };

    indicadoresMock
      .mockResolvedValueOnce(indicadores)
      .mockResolvedValueOnce(indicadoresAtualizados);

    const { result } = renderHook(() => useIndicadoresClientes());

    await waitFor(() => {
      expect(result.current.dados).toEqual(indicadores);
    });

    act(() => {
      result.current.recarregar();
    });

    await waitFor(() => {
      expect(result.current.dados).toEqual(indicadoresAtualizados);
    });

    expect(indicadoresMock).toHaveBeenCalledTimes(2);
  });

  it("deve ignorar respostas de consultas anteriores", async () => {
    const antiga = promessaControlada<IndicadoresClientes>();
    const recente = promessaControlada<IndicadoresClientes>();

    indicadoresMock
      .mockReturnValueOnce(antiga.promessa)
      .mockReturnValueOnce(recente.promessa);

    const { result } = renderHook(() => useIndicadoresClientes());

    act(() => {
      result.current.recarregar();
    });

    await act(async () => {
      recente.resolver(indicadores);
    });

    expect(result.current.dados).toEqual(indicadores);

    const indicadoresAntigos: IndicadoresClientes = {
      ...indicadores,
      total: 999,
    };

    await act(async () => {
      antiga.resolver(indicadoresAntigos);
    });

    expect(result.current.dados).toEqual(indicadores);
    expect(result.current.dados?.total).toBe(100);
  });
});

import { requisitar } from "../../../shared/api/httpClient";

import type {
  Cliente,
  NovoCliente,
  EnderecoCep,
  FiltrosClientes,
  PaginaClientes,
  RegistrarReconsideracao,
  Reconsideracao,
  IndicadoresClientes,
} from "../types";

const BASE_CLIENTES = "/api/clientes";

const TAMANHO_PADRAO = 20;
const TAMANHO_MAXIMO = 100;

// ==================================================
// CONSTRUÇÃO DOS PARÂMETROS
// ==================================================

function montarParametros(filtros: FiltrosClientes = {}): URLSearchParams {
  const parametros = new URLSearchParams();

  const razaoSocial = filtros.razaoSocial?.trim();
  const cnpj = filtros.cnpj?.trim();

  if (razaoSocial) {
    parametros.set("razaoSocial", razaoSocial);
  }

  if (cnpj) {
    parametros.set("cnpj", cnpj);
  }

  if (filtros.ativo !== undefined) {
    parametros.set("ativo", String(filtros.ativo));
  }

  if (filtros.statusAdimplencia) {
    parametros.set("statusAdimplencia", filtros.statusAdimplencia);
  }

  const paginaInformada = filtros.pagina ?? 0;
  const tamanhoInformado = filtros.tamanho ?? TAMANHO_PADRAO;

  const pagina = Number.isFinite(paginaInformada)
    ? Math.max(0, Math.trunc(paginaInformada))
    : 0;

  const tamanho = Number.isFinite(tamanhoInformado)
    ? Math.min(TAMANHO_MAXIMO, Math.max(1, Math.trunc(tamanhoInformado)))
    : TAMANHO_PADRAO;

  const ordenarPor = filtros.ordenarPor ?? "razaoSocial";
  const direcao = filtros.direcao ?? "asc";

  parametros.set("page", String(pagina));
  parametros.set("size", String(tamanho));
  parametros.set("sort", `${ordenarPor},${direcao}`);

  return parametros;
}

// ==================================================
// LISTAR CLIENTES
// ==================================================

export function listarClientes(
  filtros: FiltrosClientes = {},
): Promise<PaginaClientes> {
  const parametros = montarParametros(filtros);

  return requisitar<PaginaClientes>(
    `${BASE_CLIENTES}?${parametros.toString()}`,
  );
}

// ==================================================
// INDICADORES GLOBAIS
// ==================================================

export function obterIndicadoresClientes(): Promise<IndicadoresClientes> {
  return requisitar<IndicadoresClientes>(`${BASE_CLIENTES}/indicadores`);
}

// ==================================================
// CADASTRAR CLIENTE
// ==================================================

export function criarCliente(dados: NovoCliente): Promise<Cliente> {
  return requisitar<Cliente>(BASE_CLIENTES, {
    metodo: "POST",
    corpo: dados,
  });
}

// ==================================================
// BUSCAR CLIENTE POR ID
// ==================================================

export function buscarClientePorId(id: number): Promise<Cliente> {
  return requisitar<Cliente>(`${BASE_CLIENTES}/${id}`);
}

// ==================================================
// BUSCAR CLIENTE POR CNPJ
// ==================================================

export function buscarClientePorCnpj(cnpj: string): Promise<Cliente> {
  const parametros = new URLSearchParams();

  parametros.set("cnpj", cnpj.trim());

  return requisitar<Cliente>(`${BASE_CLIENTES}/cnpj?${parametros.toString()}`);
}

// ==================================================
// CONSULTAR CEP
// ==================================================

export function consultarCep(cep: string): Promise<EnderecoCep> {
  const cepNormalizado = cep.trim().replace(/-/g, "");

  return requisitar<EnderecoCep>(
    `${BASE_CLIENTES}/cep/${encodeURIComponent(cepNormalizado)}`,
  );
}

// ==================================================
// REGISTRAR RECONSIDERAÇÃO
// ==================================================

export function registrarReconsideracao(
  clienteId: number,
  dados: RegistrarReconsideracao,
): Promise<Reconsideracao> {
  return requisitar<Reconsideracao>(
    `${BASE_CLIENTES}/${clienteId}/reconsideracoes`,
    {
      metodo: "POST",
      corpo: {
        decisao: dados.decisao,
        justificativa: dados.justificativa.trim(),
      },
    },
  );
}

// ==================================================
// ATUALIZAR CLIENTE
// ==================================================

export function atualizarCliente(
  id: number,
  dados: NovoCliente,
): Promise<Cliente> {
  return requisitar<Cliente>(`${BASE_CLIENTES}/${id}`, {
    metodo: "PUT",
    corpo: dados,
  });
}

// ==================================================
// INATIVAR E REATIVAR CLIENTE
// ==================================================

export function inativarCliente(id: number): Promise<Cliente> {
  return requisitar<Cliente>(`${BASE_CLIENTES}/${id}/inativacao`, {
    metodo: "POST",
  });
}

export function reativarCliente(id: number): Promise<Cliente> {
  return requisitar<Cliente>(`${BASE_CLIENTES}/${id}/reativacao`, {
    metodo: "POST",
  });
}

// ==================================================
// REGISTRAR INADIMPLÊNCIA MANUAL
// ==================================================

export function registrarInadimplenciaManual(
  clienteId: number,
  justificativa: string,
): Promise<unknown> {
  return requisitar<unknown>(`${BASE_CLIENTES}/${clienteId}/inadimplencia`, {
    metodo: "POST",
    corpo: { justificativa: justificativa.trim() },
  });
}

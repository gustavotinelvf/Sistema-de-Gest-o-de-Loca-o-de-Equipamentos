import { useCallback, useEffect, useState } from "react";

import { listarClientes } from "../api/clienteApi";

import type { FiltrosClientes, PaginaClientes } from "../types";

interface ResultadoConsulta {
  chave: string;
  versao: number;
  dados: PaginaClientes | null;
  erro: string | null;
}

export function useClientes(filtros: FiltrosClientes = {}) {
  const [versao, setVersao] = useState(0);

  const [resultado, setResultado] = useState<ResultadoConsulta | null>(null);

  const chave = JSON.stringify({
    razaoSocial: filtros.razaoSocial?.trim(),
    cnpj: filtros.cnpj?.trim(),

    ativo: filtros.ativo,
    statusAdimplencia: filtros.statusAdimplencia,

    pagina: filtros.pagina ?? 0,
    tamanho: filtros.tamanho ?? 20,

    ordenarPor: filtros.ordenarPor ?? "razaoSocial",
    direcao: filtros.direcao ?? "asc",
  });

  useEffect(() => {
    let consultaAtiva = true;

    const parametros = JSON.parse(chave) as FiltrosClientes;

    async function consultar() {
      try {
        const dados = await listarClientes(parametros);

        if (!consultaAtiva) {
          return;
        }

        setResultado({
          chave,
          versao,
          dados,
          erro: null,
        });
      } catch (e) {
        if (!consultaAtiva) {
          return;
        }

        setResultado({
          chave,
          versao,
          dados: null,
          erro:
            e instanceof Error
              ? e.message
              : "Não foi possível consultar os clientes.",
        });
      }
    }

    void consultar();

    return () => {
      consultaAtiva = false;
    };
  }, [chave, versao]);

  const resultadoAtual =
    resultado?.chave === chave && resultado.versao === versao
      ? resultado
      : null;

  const recarregar = useCallback(() => {
    setVersao((atual) => atual + 1);
  }, []);

  return {
    dados: resultadoAtual?.dados ?? null,

    clientes: resultadoAtual?.dados?.content ?? [],

    carregando: resultadoAtual === null,

    erro: resultadoAtual?.erro ?? null,

    pagina: resultadoAtual?.dados?.number ?? 0,

    tamanho: resultadoAtual?.dados?.size ?? filtros.tamanho ?? 20,

    totalClientes: resultadoAtual?.dados?.totalElements ?? 0,

    totalPaginas: resultadoAtual?.dados?.totalPages ?? 0,

    primeiraPagina: resultadoAtual?.dados?.first ?? true,

    ultimaPagina: resultadoAtual?.dados?.last ?? true,

    recarregar,
  };
}

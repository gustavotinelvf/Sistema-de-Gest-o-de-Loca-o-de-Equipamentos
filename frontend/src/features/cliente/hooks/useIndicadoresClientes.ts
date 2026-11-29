import { useCallback, useEffect, useState } from "react";

import { obterIndicadoresClientes } from "../api/clienteApi";

import type { IndicadoresClientes } from "../types";

interface ResultadoIndicadores {
  versao: number;

  dados: IndicadoresClientes | null;

  erro: string | null;
}

export function useIndicadoresClientes() {
  const [versao, setVersao] = useState(0);

  const [resultado, setResultado] = useState<ResultadoIndicadores | null>(null);

  useEffect(() => {
    let consultaAtiva = true;

    async function consultarIndicadores() {
      try {
        const dados = await obterIndicadoresClientes();

        if (!consultaAtiva) {
          return;
        }

        setResultado({
          versao,
          dados,
          erro: null,
        });
      } catch (e) {
        if (!consultaAtiva) {
          return;
        }

        setResultado({
          versao,

          dados: null,

          erro:
            e instanceof Error
              ? e.message
              : "Não foi possível consultar os indicadores.",
        });
      }
    }

    void consultarIndicadores();

    return () => {
      consultaAtiva = false;
    };
  }, [versao]);

  const resultadoAtual = resultado?.versao === versao ? resultado : null;

  const recarregar = useCallback(() => {
    setVersao((atual) => atual + 1);
  }, []);

  return {
    dados: resultadoAtual?.dados ?? null,

    carregando: resultadoAtual === null,

    erro: resultadoAtual?.erro ?? null,

    recarregar,
  };
}

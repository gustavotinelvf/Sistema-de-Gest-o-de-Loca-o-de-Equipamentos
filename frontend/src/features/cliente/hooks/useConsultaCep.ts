import { useCallback, useEffect, useRef, useState } from "react";

import { consultarCep } from "../api/clienteApi";

import type { EnderecoCep } from "../types";

export function useConsultaCep() {
  const [endereco, setEndereco] = useState<EnderecoCep | null>(null);

  const [carregando, setCarregando] = useState(false);

  const [erro, setErro] = useState<string | null>(null);

  const consultaAtual = useRef(0);

  useEffect(() => {
    return () => {
      consultaAtual.current += 1;
    };
  }, []);

  const limpar = useCallback(() => {
    consultaAtual.current += 1;

    setEndereco(null);
    setCarregando(false);
    setErro(null);
  }, []);

  const consultar = useCallback(
    async (cep: string): Promise<EnderecoCep | null> => {
      const identificador = ++consultaAtual.current;

      const cepInformado = cep.trim();

      setEndereco(null);
      setErro(null);

      if (!/^[0-9]{5}-?[0-9]{3}$/.test(cepInformado)) {
        setCarregando(false);

        setErro("Informe um CEP válido com 8 dígitos.");

        return null;
      }

      setCarregando(true);

      try {
        const resposta = await consultarCep(cepInformado);

        if (identificador !== consultaAtual.current) {
          return null;
        }

        setEndereco(resposta);

        return resposta;
      } catch (e) {
        if (identificador !== consultaAtual.current) {
          return null;
        }

        const mensagem =
          e instanceof Error ? e.message : "Não foi possível consultar o CEP.";

        setErro(mensagem);

        return null;
      } finally {
        if (identificador === consultaAtual.current) {
          setCarregando(false);
        }
      }
    },
    [],
  );

  return {
    endereco,
    carregando,
    erro,
    consultar,
    limpar,
  };
}

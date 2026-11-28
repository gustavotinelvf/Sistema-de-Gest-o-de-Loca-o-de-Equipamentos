import { useEffect, useState } from "react";

import {
  listarModelos,
  listarUnidades,
  listarCategorias,
} from "../api/equipamentoApi";

function useConsulta<T>(consultar: () => Promise<T>) {
  const [dados, setDados] = useState<T | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        const resposta = await consultar();

        if (ativo) {
          setDados(resposta);
          setErro(null);
        }
      } catch (e) {
        if (ativo) {
          setErro(
            e instanceof Error
              ? e.message
              : "Não foi possível carregar os equipamentos.",
          );
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    void carregar();

    return () => {
      ativo = false;
    };
  }, [consultar, versao]);

  function recarregar() {
    setCarregando(true);
    setErro(null);
    setVersao((anterior) => anterior + 1);
  }

  return {
    dados,
    carregando,
    erro,
    recarregar,
  };
}

export function useModelosEquipamento() {
  return useConsulta(listarModelos);
}

export function useUnidadesEquipamento() {
  return useConsulta(listarUnidades);
}

export function useCategoriasEquipamento() {
  return useConsulta(listarCategorias);
}

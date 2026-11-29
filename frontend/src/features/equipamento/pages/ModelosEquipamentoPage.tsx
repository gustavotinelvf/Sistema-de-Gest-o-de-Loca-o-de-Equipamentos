import { useCallback, useState } from "react";

import { useAuth } from "../../acesso/auth/useAuth";
import { Paginacao } from "../../../shared/components/Paginacao";

import { Indicador } from "../../../shared/components/Indicador";
import { Notificacao } from "../../../shared/components/Notificacao";
import { ModalConfirmacao } from "../../../shared/components/ModalConfirmacao";

import {
  criarModelo,
  atualizarModelo,
  inativarModelo,
  reativarModelo,
  criarUnidade,
} from "../api/equipamentoApi";

import {
  useModelosEquipamento,
  useCategoriasEquipamento,
} from "../hooks/useEquipamentos";

import { CadastroEquipamentoModal } from "../components/CadastroEquipamentoModal";
import { NovaUnidadeForm } from "../components/NovaUnidadeForm";
import { NovoModeloForm } from "../components/NovoModeloForm";
import { TabelaModelosEquipamento } from "../components/TabelaModelosEquipamento";

import type {
  ModeloEquipamento,
  NovoModeloEquipamento,
  NovaUnidadeEquipamento,
} from "../types";

import "./ModelosEquipamentoPage.css";
import "../../../shared/styles/componentes.css";

type Cadastro =
  | {
      tipo: "modelo";
      modelo?: ModeloEquipamento;
    }
  | {
      tipo: "unidade";
    };

type Mensagem = {
  texto: string;
  tipo: "sucesso" | "erro";
};

export function ModelosEquipamentoPage() {
  const { sessao } = useAuth();

  const podeGerenciar =
    sessao?.perfil === "GERENTE" || sessao?.perfil === "ESTOQUISTA";

  const consultaModelos = useModelosEquipamento();
  const consultaCategorias = useCategoriasEquipamento();

  const modelos = consultaModelos.dados ?? [];

  const categorias = Array.from(
    new Set([
      ...(consultaCategorias.dados ?? []),
      ...modelos.map((modelo) => modelo.categoria),
    ]),
  ).sort((a, b) => a.localeCompare(b, "pt-BR"));

  const totalModelos = modelos.length;

  const totalAtivos = modelos.filter((modelo) => modelo.ativo).length;

  const totalInativos = totalModelos - totalAtivos;

  const [categoria, setCategoria] = useState("");
  const [situacao, setSituacao] = useState("todos");
  const [pagina, setPagina] = useState(0);
  const [tamanho, setTamanho] = useState(10);

  const [cadastro, setCadastro] = useState<Cadastro | null>(null);

  const [notificacao, setNotificacao] = useState<Mensagem | null>(null);

  const [confirmacao, setConfirmacao] = useState<ModeloEquipamento | null>(
    null,
  );

  const [processandoId, setProcessandoId] = useState<number | null>(null);

  const fecharNotificacao = useCallback(() => {
    setNotificacao(null);
  }, []);

  const temFiltros = categoria !== "" || situacao !== "todos";

  const modelosFiltrados = modelos.filter((modelo) => {
    const correspondeCategoria =
      categoria === "" || modelo.categoria === categoria;

    const correspondeSituacao =
      situacao === "todos" || modelo.ativo === (situacao === "ativos");

    return correspondeCategoria && correspondeSituacao;
  });

  const totalPaginas = Math.ceil(modelosFiltrados.length / tamanho);
  const paginaAtual = Math.min(pagina, Math.max(totalPaginas - 1, 0));
  const modelosPaginados = modelosFiltrados.slice(
    paginaAtual * tamanho,
    (paginaAtual + 1) * tamanho,
  );

  function notificar(texto: string, tipo: "sucesso" | "erro" = "sucesso") {
    setNotificacao({ texto, tipo });
  }

  function abrirCadastro(novoCadastro: Cadastro) {
    setNotificacao(null);
    setCadastro(novoCadastro);
  }

  async function salvarModelo(dados: NovoModeloEquipamento) {
    if (!podeGerenciar) {
      throw new Error("Seu perfil não permite esta operação.");
    }

    if (cadastro?.tipo === "modelo" && cadastro.modelo) {
      await atualizarModelo(cadastro.modelo.id, dados);

      notificar("Modelo atualizado com sucesso.");
    } else {
      await criarModelo(dados);

      notificar("Modelo cadastrado com sucesso.");
    }

    setCadastro(null);

    consultaModelos.recarregar();
    consultaCategorias.recarregar();
  }

  async function salvarUnidade(dados: NovaUnidadeEquipamento) {
    if (!podeGerenciar) {
      throw new Error("Seu perfil não permite esta operação.");
    }

    await criarUnidade(dados);

    setCadastro(null);

    notificar("Unidade cadastrada com sucesso.");
  }

  async function alterarSituacao(modelo: ModeloEquipamento) {
    if (!podeGerenciar || processandoId !== null) {
      return;
    }

    setConfirmacao(null);
    setProcessandoId(modelo.id);
    setNotificacao(null);

    try {
      if (modelo.ativo) {
        await inativarModelo(modelo.id);

        notificar("Modelo inativado com sucesso.");
      } else {
        await reativarModelo(modelo.id);

        notificar("Modelo reativado com sucesso.");
      }

      consultaModelos.recarregar();
      consultaCategorias.recarregar();
    } catch (e) {
      notificar(
        e instanceof Error
          ? e.message
          : "Não foi possível alterar a situação do modelo.",
        "erro",
      );
    } finally {
      setProcessandoId(null);
    }
  }

  const bloqueado =
    consultaModelos.carregando ||
    processandoId !== null ||
    cadastro !== null ||
    confirmacao !== null;

  const indicadoresDisponiveis =
    consultaModelos.dados !== null &&
    !consultaModelos.carregando &&
    !consultaModelos.erro;

  return (
    <main className="catalogo">
      {notificacao && (
        <Notificacao
          mensagem={notificacao.texto}
          tipo={notificacao.tipo}
          duracao={notificacao.tipo === "erro" ? 8000 : 4500}
          aoFechar={fecharNotificacao}
        />
      )}

      {confirmacao && (
        <ModalConfirmacao
          titulo={confirmacao.ativo ? "Inativar modelo" : "Reativar modelo"}
          descricao={
            confirmacao.ativo
              ? `Deseja inativar o modelo "${confirmacao.nome}"? Ele deixará de estar ativo no catálogo.`
              : `Deseja reativar o modelo "${confirmacao.nome}"?`
          }
          textoConfirmar={
            confirmacao.ativo ? "Inativar modelo" : "Reativar modelo"
          }
          variante={confirmacao.ativo ? "perigo" : "padrao"}
          aoCancelar={() => setConfirmacao(null)}
          aoConfirmar={() => {
            void alterarSituacao(confirmacao);
          }}
        />
      )}

      <header className="catalogo__cabecalho catalogo__destaque cabecalho-marca">
        <div>
          <h1>Catálogo de equipamentos</h1>

          <p>Consulte os modelos de locação e as unidades físicas.</p>
        </div>

        {podeGerenciar && (
          <div className="catalogo__acoes">
            <button
              type="button"
              aria-haspopup="dialog"
              disabled={bloqueado || !!consultaModelos.erro}
              onClick={() => abrirCadastro({ tipo: "modelo" })}
            >
              Novo modelo
            </button>

            <button
              className="catalogo__botao-secundario"
              type="button"
              aria-haspopup="dialog"
              disabled={bloqueado || !!consultaModelos.erro}
              onClick={() => abrirCadastro({ tipo: "unidade" })}
            >
              Nova unidade
            </button>
          </div>
        )}
      </header>

      <section
        className="ziploc-indicadores"
        aria-label="Indicadores do catálogo"
      >
        <Indicador
          titulo="Total de modelos"
          valor={indicadoresDisponiveis ? totalModelos : "—"}
          descricao="Modelos cadastrados"
        />

        <Indicador
          titulo="Modelos ativos"
          valor={indicadoresDisponiveis ? totalAtivos : "—"}
          descricao="Ativos no catálogo"
          variante="sucesso"
        />

        <Indicador
          titulo="Modelos inativos"
          valor={indicadoresDisponiveis ? totalInativos : "—"}
          descricao="Cadastros inativados"
          variante="perigo"
        />

        <Indicador
          titulo="Categorias"
          valor={
            indicadoresDisponiveis &&
            !consultaCategorias.carregando &&
            !consultaCategorias.erro
              ? categorias.length
              : "—"
          }
          descricao="Categorias cadastradas"
          variante="info"
        />
      </section>

      {podeGerenciar && cadastro?.tipo === "modelo" && (
        <CadastroEquipamentoModal
          titulo={
            cadastro.modelo ? `Editar ${cadastro.modelo.nome}` : "Novo modelo"
          }
          aoFechar={() => setCadastro(null)}
        >
          <NovoModeloForm
            key={cadastro.modelo?.id ?? "novo"}
            modelo={cadastro.modelo}
            aoSalvar={salvarModelo}
          />
        </CadastroEquipamentoModal>
      )}

      {podeGerenciar && cadastro?.tipo === "unidade" && (
        <CadastroEquipamentoModal
          titulo="Nova unidade física"
          aoFechar={() => setCadastro(null)}
        >
          <NovaUnidadeForm modelos={modelos} aoSalvar={salvarUnidade} />
        </CadastroEquipamentoModal>
      )}

      <section
        className="catalogo__painel catalogo__lista"
        aria-labelledby="titulo-modelos"
      >
        <h2 id="titulo-modelos">Modelos cadastrados</h2>

        <div className="catalogo__filtros">
          <label>
            Categoria
            <select
              value={categoria}
              onChange={(event) => {
                setCategoria(event.target.value);
                setPagina(0);
              }}
            >
              <option value="">Todas</option>

              {categorias.map((opcao) => (
                <option key={opcao} value={opcao}>
                  {opcao}
                </option>
              ))}
            </select>
          </label>

          <label>
            Situação cadastral
            <select
              value={situacao}
              onChange={(event) => {
                setSituacao(event.target.value);
                setPagina(0);
              }}
            >
              <option value="todos">Todos</option>
              <option value="ativos">Ativos</option>
              <option value="inativos">Inativos</option>
            </select>
          </label>

          {temFiltros && (
            <button
              className="catalogo__limpar"
              type="button"
              onClick={() => {
                setCategoria("");
                setSituacao("todos");
                setPagina(0);
              }}
            >
              Limpar filtros
            </button>
          )}

          <button
            type="button"
            className="catalogo__botao-secundario"
            disabled={bloqueado}
            onClick={() => {
              consultaModelos.recarregar();
              consultaCategorias.recarregar();
            }}
          >
            Atualizar
          </button>
        </div>

        {consultaCategorias.erro && (
          <p role="alert">
            Não foi possível carregar todas as categorias. Utilize Atualizar
            para tentar novamente.
          </p>
        )}

        {consultaModelos.carregando ? (
          <p role="status">Carregando modelos...</p>
        ) : consultaModelos.erro ? (
          <div>
            <p role="alert">{consultaModelos.erro}</p>

            <button type="button" onClick={consultaModelos.recarregar}>
              Tentar novamente
            </button>
          </div>
        ) : (
          <>
            <TabelaModelosEquipamento
              modelos={modelosPaginados}
              mensagemVazia={
                modelos.length > 0
                  ? "Nenhum modelo corresponde aos filtros selecionados."
                  : "Nenhum modelo cadastrado."
              }
              aoEditar={
                podeGerenciar
                  ? (modelo) =>
                      abrirCadastro({
                        tipo: "modelo",
                        modelo,
                      })
                  : undefined
              }
              aoAlterarSituacao={podeGerenciar ? setConfirmacao : undefined}
              processandoId={processandoId}
              bloqueado={bloqueado}
            />
            {totalPaginas > 1 && (
              <Paginacao
                pagina={paginaAtual}
                tamanho={tamanho}
                totalRegistros={modelosFiltrados.length}
                totalPaginas={totalPaginas}
                aoMudarPagina={setPagina}
                aoMudarTamanho={(novoTamanho) => {
                  setTamanho(novoTamanho);
                  setPagina(0);
                }}
              />
            )}
          </>
        )}
      </section>
    </main>
  );
}

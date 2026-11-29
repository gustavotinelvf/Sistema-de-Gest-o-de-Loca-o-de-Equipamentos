import { useCallback, useState } from "react";

import { useAuth } from "../../acesso/auth/useAuth";
import { Paginacao } from "../../../shared/components/Paginacao";

import { Indicador } from "../../../shared/components/Indicador";
import { Notificacao } from "../../../shared/components/Notificacao";
import { ModalConfirmacao } from "../../../shared/components/ModalConfirmacao";

import {
  criarUnidade,
  atualizarNumeroSerie,
  inativarUnidade,
  reativarUnidade,
} from "../api/equipamentoApi";

import {
  useModelosEquipamento,
  useUnidadesEquipamento,
} from "../hooks/useEquipamentos";

import { CadastroEquipamentoModal } from "../components/CadastroEquipamentoModal";
import { NovaUnidadeForm } from "../components/NovaUnidadeForm";

import type {
  StatusUnidadeEquipamento,
  UnidadeEquipamento,
  NovaUnidadeEquipamento,
  AlterarNumeroSerie,
} from "../types";

import "./ModelosEquipamentoPage.css";
import "../../../shared/styles/componentes.css";

const rotulosStatus: Record<StatusUnidadeEquipamento, string> = {
  DISPONIVEL: "Disponível",
  LOCADA: "Locada",
  EM_VISTORIA: "Em vistoria",
  EM_MANUTENCAO: "Em manutenção",
  INDISPONIVEL: "Indisponível",
};

const classesStatus: Record<StatusUnidadeEquipamento, string> = {
  DISPONIVEL: "ziploc-status--sucesso",
  LOCADA: "ziploc-status--info",
  EM_VISTORIA: "ziploc-status--roxo",
  EM_MANUTENCAO: "ziploc-status--aviso",
  INDISPONIVEL: "ziploc-status--perigo",
};

type Cadastro =
  | { tipo: "nova" }
  | {
      tipo: "edicao";
      unidade: UnidadeEquipamento;
    };

type Mensagem = {
  texto: string;
  tipo: "sucesso" | "erro";
};

export function UnidadesEquipamentoPage() {
  const { sessao } = useAuth();

  const podeGerenciar =
    sessao?.perfil === "GERENTE" || sessao?.perfil === "ESTOQUISTA";

  const consultaUnidades = useUnidadesEquipamento();
  const consultaModelos = useModelosEquipamento();

  const unidades = consultaUnidades.dados ?? [];
  const modelos = consultaModelos.dados ?? [];

  const categorias = Array.from(
    new Set(unidades.map((unidade) => unidade.categoria)),
  ).sort((a, b) => a.localeCompare(b, "pt-BR"));

  // ==================================================
  // INDICADORES GERAIS E CADASTRAIS
  // ==================================================

  const totalUnidades = unidades.length;

  const totalDisponiveis = unidades.filter(
    (unidade) => unidade.ativo && unidade.status === "DISPONIVEL",
  ).length;

  const totalAtivas = unidades.filter((unidade) => unidade.ativo).length;

  const totalInativas = unidades.filter((unidade) => !unidade.ativo).length;

  // ==================================================
  // INDICADORES OPERACIONAIS
  // ==================================================

  const totalLocadas = unidades.filter(
    (unidade) => unidade.status === "LOCADA",
  ).length;

  const totalVistoria = unidades.filter(
    (unidade) => unidade.status === "EM_VISTORIA",
  ).length;

  const totalManutencao = unidades.filter(
    (unidade) => unidade.status === "EM_MANUTENCAO",
  ).length;

  const totalIndisponiveis = unidades.filter(
    (unidade) => unidade.status === "INDISPONIVEL",
  ).length;

  // ==================================================
  // ESTADOS DA INTERFACE
  // ==================================================

  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [status, setStatus] = useState("");
  const [situacao, setSituacao] = useState("todos");
  const [pagina, setPagina] = useState(0);
  const [tamanho, setTamanho] = useState(10);

  const [cadastro, setCadastro] = useState<Cadastro | null>(null);

  const [notificacao, setNotificacao] = useState<Mensagem | null>(null);

  const [confirmacao, setConfirmacao] = useState<UnidadeEquipamento | null>(
    null,
  );

  const [processandoId, setProcessandoId] = useState<number | null>(null);

  const fecharNotificacao = useCallback(() => {
    setNotificacao(null);
  }, []);

  const termo = busca.trim().toLocaleLowerCase("pt-BR");

  const unidadesFiltradas = unidades.filter((unidade) => {
    const correspondeBusca =
      unidade.numeroSerie.toLocaleLowerCase("pt-BR").includes(termo) ||
      unidade.modeloNome.toLocaleLowerCase("pt-BR").includes(termo);

    const correspondeCategoria = !categoria || unidade.categoria === categoria;

    const correspondeStatus = !status || unidade.status === status;

    const correspondeSituacao =
      situacao === "todos" || unidade.ativo === (situacao === "ativas");

    return (
      correspondeBusca &&
      correspondeCategoria &&
      correspondeStatus &&
      correspondeSituacao
    );
  });

  const totalPaginas = Math.ceil(unidadesFiltradas.length / tamanho);
  const paginaAtual = Math.min(pagina, Math.max(totalPaginas - 1, 0));
  const unidadesPaginadas = unidadesFiltradas.slice(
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

  async function salvarNovaUnidade(dados: NovaUnidadeEquipamento) {
    if (!podeGerenciar) {
      throw new Error("Seu perfil não permite esta operação.");
    }

    await criarUnidade(dados);

    setCadastro(null);

    notificar("Unidade cadastrada com sucesso.");

    consultaUnidades.recarregar();
  }

  async function salvarEdicao(id: number, dados: AlterarNumeroSerie) {
    if (!podeGerenciar) {
      throw new Error("Seu perfil não permite esta operação.");
    }

    await atualizarNumeroSerie(id, dados);

    setCadastro(null);

    notificar("Unidade atualizada com sucesso.");

    consultaUnidades.recarregar();
  }

  async function alterarSituacao(unidade: UnidadeEquipamento) {
    if (!podeGerenciar || processandoId !== null) {
      return;
    }

    setConfirmacao(null);
    setProcessandoId(unidade.id);
    setNotificacao(null);

    try {
      if (unidade.ativo) {
        await inativarUnidade(unidade.id);

        notificar("Unidade inativada com sucesso.");
      } else {
        await reativarUnidade(unidade.id);

        notificar("Unidade reativada com sucesso.");
      }

      consultaUnidades.recarregar();
    } catch (e) {
      notificar(
        e instanceof Error
          ? e.message
          : "Não foi possível alterar a situação da unidade.",
        "erro",
      );
    } finally {
      setProcessandoId(null);
    }
  }

  const unidadeEmEdicao = cadastro?.tipo === "edicao" ? cadastro.unidade : null;

  const bloqueado =
    consultaUnidades.carregando ||
    processandoId !== null ||
    cadastro !== null ||
    confirmacao !== null;

  const indicadoresDisponiveis =
    consultaUnidades.dados !== null &&
    !consultaUnidades.carregando &&
    !consultaUnidades.erro;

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
          titulo={confirmacao.ativo ? "Inativar unidade" : "Reativar unidade"}
          descricao={
            confirmacao.ativo
              ? `Deseja inativar a unidade "${confirmacao.numeroSerie}"? A situação cadastral será alterada, sem modificar seu status operacional.`
              : `Deseja reativar a unidade "${confirmacao.numeroSerie}"? A disponibilidade para locação continuará sujeita às regras do sistema.`
          }
          textoConfirmar={
            confirmacao.ativo ? "Inativar unidade" : "Reativar unidade"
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
          <h1>Unidades físicas</h1>

          <p>
            Acompanhe cada equipamento pelo número de série e pelo status
            operacional.
          </p>
        </div>

        {podeGerenciar && (
          <div className="catalogo__acoes">
            <button
              type="button"
              aria-haspopup="dialog"
              disabled={
                bloqueado ||
                consultaModelos.carregando ||
                !!consultaModelos.erro
              }
              onClick={() => abrirCadastro({ tipo: "nova" })}
            >
              Nova unidade
            </button>
          </div>
        )}
      </header>

      <section
        className="ziploc-indicadores"
        aria-label="Indicadores das unidades físicas"
      >
        {/* PRIMEIRA LINHA — VISÃO GERAL E CADASTRAL */}

        <Indicador
          titulo="Total de unidades"
          valor={indicadoresDisponiveis ? totalUnidades : "—"}
          descricao="Equipamentos físicos cadastrados"
        />

        <Indicador
          titulo="Ativas e disponíveis"
          valor={indicadoresDisponiveis ? totalDisponiveis : "—"}
          descricao="Sem considerar reservas por período"
          variante="sucesso"
        />

        <Indicador
          titulo="Unidades ativas"
          valor={indicadoresDisponiveis ? totalAtivas : "—"}
          descricao="Ativas administrativamente"
          variante="info"
        />

        <Indicador
          titulo="Unidades inativas"
          valor={indicadoresDisponiveis ? totalInativas : "—"}
          descricao="Inativadas administrativamente"
          variante="perigo"
        />

        {/* SEGUNDA LINHA — SITUAÇÃO OPERACIONAL */}

        <Indicador
          titulo="Locadas"
          valor={indicadoresDisponiveis ? totalLocadas : "—"}
          descricao="Equipamentos em locação"
          variante="info"
        />

        <Indicador
          titulo="Em vistoria"
          valor={indicadoresDisponiveis ? totalVistoria : "—"}
          descricao="Equipamentos em processo de vistoria"
          variante="padrao"
        />

        <Indicador
          titulo="Em manutenção"
          valor={indicadoresDisponiveis ? totalManutencao : "—"}
          descricao="Com manutenção em andamento"
          variante="aviso"
        />

        <Indicador
          titulo="Indisponíveis"
          valor={indicadoresDisponiveis ? totalIndisponiveis : "—"}
          descricao="Operacionalmente indisponíveis"
          variante="perigo"
        />
      </section>

      {podeGerenciar && consultaModelos.erro && (
        <section className="catalogo__painel">
          <p role="alert">
            Não foi possível carregar os modelos: {consultaModelos.erro}
          </p>

          <button type="button" onClick={consultaModelos.recarregar}>
            Tentar novamente
          </button>
        </section>
      )}

      {podeGerenciar && cadastro?.tipo === "nova" && (
        <CadastroEquipamentoModal
          titulo="Nova unidade física"
          aoFechar={() => setCadastro(null)}
        >
          <NovaUnidadeForm modelos={modelos} aoSalvar={salvarNovaUnidade} />
        </CadastroEquipamentoModal>
      )}

      {podeGerenciar && unidadeEmEdicao && (
        <CadastroEquipamentoModal
          titulo={`Editar unidade ${unidadeEmEdicao.numeroSerie}`}
          aoFechar={() => setCadastro(null)}
        >
          <NovaUnidadeForm
            key={unidadeEmEdicao.id}
            unidade={unidadeEmEdicao}
            aoSalvar={(dados) => salvarEdicao(unidadeEmEdicao.id, dados)}
          />
        </CadastroEquipamentoModal>
      )}

      <section
        className="catalogo__painel catalogo__lista"
        aria-labelledby="titulo-unidades"
      >
        <h2 id="titulo-unidades">Unidades cadastradas</h2>
        <p>
          A situação cadastral representa o vínculo administrativo da unidade. O
          status operacional representa sua condição de operação no sistema.
        </p>

        <div className="catalogo__filtros">
          <label>
            Buscar equipamento
            <input
              type="search"
              placeholder="Modelo ou número de série"
              value={busca}
              onChange={(event) => {
                setBusca(event.target.value);
                setPagina(0);
              }}
            />
          </label>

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
            Status operacional
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPagina(0);
              }}
            >
              <option value="">Todos</option>

              {Object.entries(rotulosStatus).map(([valor, rotulo]) => (
                <option key={valor} value={valor}>
                  {rotulo}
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
              <option value="todos">Todas</option>
              <option value="ativas">Ativas</option>
              <option value="inativas">Inativas</option>
            </select>
          </label>

          {(busca || categoria || status || situacao !== "todos") && (
            <button
              type="button"
              className="catalogo__limpar"
              onClick={() => {
                setBusca("");
                setCategoria("");
                setStatus("");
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
              consultaUnidades.recarregar();
              consultaModelos.recarregar();
            }}
          >
            Atualizar
          </button>
        </div>

        {consultaUnidades.carregando ? (
          <p role="status">Carregando unidades...</p>
        ) : consultaUnidades.erro ? (
          <div>
            <p role="alert">{consultaUnidades.erro}</p>

            <button type="button" onClick={consultaUnidades.recarregar}>
              Tentar novamente
            </button>
          </div>
        ) : (
          <>
            <div className="catalogo__tabela">
              <table aria-labelledby="titulo-unidades">
                <thead>
                  <tr>
                    <th scope="col">Número de série</th>
                    <th scope="col">Modelo</th>
                    <th scope="col">Categoria</th>
                    <th scope="col">Status operacional</th>
                    <th scope="col">Situação cadastral</th>

                    {podeGerenciar && <th scope="col">Ações</th>}
                  </tr>
                </thead>

                <tbody>
                  {unidadesFiltradas.length > 0 ? (
                    unidadesPaginadas.map((unidade) => (
                      <tr key={unidade.id}>
                        <th scope="row" className="catalogo__numero-serie">
                          {unidade.numeroSerie}
                        </th>

                        <td>{unidade.modeloNome}</td>

                        <td>{unidade.categoria}</td>

                        <td>
                          <span
                            className={`ziploc-status ${
                              classesStatus[unidade.status]
                            }`}
                          >
                            {rotulosStatus[unidade.status]}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`ziploc-status ${
                              unidade.ativo
                                ? "ziploc-status--sucesso"
                                : "ziploc-status--perigo"
                            }`}
                          >
                            {unidade.ativo ? "Ativa" : "Inativa"}
                          </span>
                        </td>

                        {podeGerenciar && (
                          <td>
                            <div className="catalogo__acoes">
                              <button
                                type="button"
                                disabled={bloqueado}
                                aria-label={`Editar unidade ${unidade.numeroSerie}`}
                                onClick={() =>
                                  abrirCadastro({
                                    tipo: "edicao",
                                    unidade,
                                  })
                                }
                              >
                                Editar
                              </button>

                              <button
                                type="button"
                                className="catalogo__botao-secundario"
                                disabled={
                                  bloqueado ||
                                  (unidade.ativo &&
                                    unidade.status !== "DISPONIVEL")
                                }
                                aria-label={`${unidade.ativo ? "Inativar" : "Reativar"} unidade ${unidade.numeroSerie}`}
                                onClick={() => setConfirmacao(unidade)}
                              >
                                {processandoId === unidade.id
                                  ? "Processando..."
                                  : unidade.ativo
                                    ? "Inativar"
                                    : "Reativar"}
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={podeGerenciar ? 6 : 5}
                        className="catalogo__vazio"
                      >
                        <span role="status">
                          {unidades.length > 0
                            ? "Nenhuma unidade corresponde aos filtros."
                            : "Nenhuma unidade cadastrada."}
                        </span>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {totalPaginas > 1 && (
              <Paginacao
                pagina={paginaAtual}
                tamanho={tamanho}
                totalRegistros={unidadesFiltradas.length}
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

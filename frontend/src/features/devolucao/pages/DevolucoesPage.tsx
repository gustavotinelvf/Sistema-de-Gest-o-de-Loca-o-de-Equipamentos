import { useState, useCallback } from "react";
import { useAuth } from "../../acesso/auth/useAuth";
import { Notificacao } from "../../../shared/components/Notificacao";
import { Paginacao } from "../../../shared/components/Paginacao";
import { RegistrarDevolucaoModal } from "../components/RegistrarDevolucaoModal";
import {
  listarContratosAtivos,
  buscarContratoPorId,
} from "../api/devolucaoApi";
import type { ContratoListagem, ContratoDetalhe } from "../types";
import "../../cliente/pages/ClientesPage.css";

export function DevolucoesPage() {
  const { sessao } = useAuth();
  const podeDevolver =
    sessao?.perfil === "TECNICO" || sessao?.perfil === "GERENTE";

  const [contratos, setContratos] = useState<ContratoListagem[]>([]);
  const [pagina, setPagina] = useState(0);
  const [tamanho, setTamanho] = useState(10);
  const [carregando, setCarregando] = useState(false);
  const [listaCarregada, setListaCarregada] = useState(false);

  const [contratoSelecionadoId, setContratoSelecionadoId] = useState<
    number | null
  >(null);
  const [detalhe, setDetalhe] = useState<ContratoDetalhe | null>(null);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);

  const [itemParaDevolver, setItemParaDevolver] = useState<number | null>(null);
  const [notificacao, setNotificacao] = useState<{
    texto: string;
    tipo: "sucesso" | "erro";
  } | null>(null);

  const totalPaginas = Math.ceil(contratos.length / tamanho);
  const paginaAtual = Math.min(pagina, Math.max(totalPaginas - 1, 0));
  const contratosPaginados = contratos.slice(
    paginaAtual * tamanho,
    (paginaAtual + 1) * tamanho,
  );

  const carregarContratos = useCallback(async () => {
    setCarregando(true);
    setContratoSelecionadoId(null);
    setDetalhe(null);
    try {
      const dados = await listarContratosAtivos();
      setContratos(dados);
      setPagina(0);
      setListaCarregada(true);
    } catch {
      setNotificacao({
        texto: "Erro ao carregar contratos ativos.",
        tipo: "erro",
      });
    } finally {
      setCarregando(false);
    }
  }, []);

  async function verItensContrato(id: number) {
    setContratoSelecionadoId(id);
    setCarregandoDetalhe(true);
    try {
      const dados = await buscarContratoPorId(id);
      setDetalhe(dados);
    } catch {
      setNotificacao({
        texto: "Erro ao carregar itens do contrato.",
        tipo: "erro",
      });
      setDetalhe(null);
    } finally {
      setCarregandoDetalhe(false);
    }
  }

  // Carrega automaticamente a lista de contratos se ainda não foi carregada
  if (!listaCarregada && !carregando) {
    void carregarContratos();
  }

  return (
    <main className="clientes">
      {notificacao && (
        <Notificacao
          mensagem={notificacao.texto}
          tipo={notificacao.tipo}
          duracao={4500}
          aoFechar={() => setNotificacao(null)}
        />
      )}

      <header className="clientes__cabecalho cabecalho-marca">
        <div>
          <h1>Devoluções</h1>
          <p>
            Selecione um contrato ativo para registrar a devolução dos
            equipamentos.
          </p>
        </div>
        <button
          type="button"
          className="clientes__botao-secundario"
          onClick={carregarContratos}
          disabled={carregando}
        >
          Atualizar Lista
        </button>
      </header>

      <section className="clientes__painel">
        <h2>Contratos Ativos</h2>
        {carregando ? (
          <p>Carregando...</p>
        ) : contratos.length === 0 ? (
          <p>Nenhum contrato ativo encontrado no momento.</p>
        ) : (
          <div
            style={{ display: "flex", gap: "2rem", alignItems: "flex-start" }}
          >
            {/* LISTA DE CONTRATOS (ESQUERDA) */}
            <div style={{ flex: 1, minWidth: "300px" }}>
              <div className="clientes__tabela">
                <table>
                  <thead>
                    <tr>
                      <th style={{ textAlign: "left" }}>ID</th>
                      <th style={{ textAlign: "left" }}>Previsão Fim</th>
                      <th style={{ textAlign: "right" }}>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contratosPaginados.map((c) => (
                      <tr
                        key={c.id}
                        style={{
                          background:
                            c.id === contratoSelecionadoId
                              ? "var(--fundo-tabela)"
                              : undefined,
                        }}
                      >
                        <td>#{c.id}</td>
                        <td>
                          {new Date(c.dataFimPrevista).toLocaleDateString(
                            "pt-BR",
                          )}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            onClick={() => void verItensContrato(c.id)}
                          >
                            Ver Itens
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {totalPaginas > 1 && (
                <Paginacao
                  pagina={paginaAtual}
                  tamanho={tamanho}
                  totalRegistros={contratos.length}
                  totalPaginas={totalPaginas}
                  carregando={carregando}
                  aoMudarPagina={setPagina}
                  aoMudarTamanho={(novoTamanho) => {
                    setTamanho(novoTamanho);
                    setPagina(0);
                  }}
                />
              )}
            </div>

            {/* DETALHES E ITENS (DIREITA) */}
            {contratoSelecionadoId && (
              <div
                style={{
                  flex: 2,
                  padding: "1.5rem",
                  border: "1px solid var(--cor-borda, #ccc)",
                  borderRadius: "8px",
                }}
              >
                <h3>Itens do Contrato #{contratoSelecionadoId}</h3>

                {carregandoDetalhe ? (
                  <p>Carregando itens...</p>
                ) : detalhe ? (
                  <ul
                    style={{
                      listStyle: "none",
                      padding: 0,
                      display: "flex",
                      flexDirection: "column",
                      gap: "1rem",
                      marginTop: "1rem",
                    }}
                  >
                    {detalhe.itens.map((item) => (
                      <li
                        key={item.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "1rem",
                          background: "#f9f9f9",
                          borderRadius: "6px",
                        }}
                      >
                        <div>
                          <strong>Item #{item.id}</strong> (Unidade:{" "}
                          {item.unidadeId})<br />
                          <small>
                            Início Real:{" "}
                            {item.dataInicioReal
                              ? new Date(
                                  item.dataInicioReal,
                                ).toLocaleDateString("pt-BR")
                              : "Pendente"}
                          </small>
                          <br />
                          <small>
                            Devolvido:{" "}
                            {item.dataDevolucaoReal
                              ? new Date(
                                  item.dataDevolucaoReal,
                                ).toLocaleDateString("pt-BR")
                              : "Não"}
                          </small>
                        </div>

                        {!item.dataDevolucaoReal ? (
                          <button
                            type="button"
                            disabled={!podeDevolver || !item.dataInicioReal}
                            onClick={() => setItemParaDevolver(item.id)}
                          >
                            Registrar Devolução
                          </button>
                        ) : (
                          <span className="ziploc-status ziploc-status--sucesso">
                            Devolvido
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>Não foi possível carregar os detalhes.</p>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {itemParaDevolver !== null && (
        <RegistrarDevolucaoModal
          itemContratoId={itemParaDevolver}
          aoFechar={() => setItemParaDevolver(null)}
          aoSucesso={(dev) => {
            setItemParaDevolver(null);
            setNotificacao({
              texto: `Devolução do item #${dev.itemContratoId} registrada!`,
              tipo: "sucesso",
            });
            if (contratoSelecionadoId) {
              void verItensContrato(contratoSelecionadoId);
            }
          }}
        />
      )}
    </main>
  );
}

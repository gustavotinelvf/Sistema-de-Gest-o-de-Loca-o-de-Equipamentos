import { useState, useCallback, useEffect } from "react";
import { useAuth } from "../../acesso/auth/useAuth";
import { Notificacao } from "../../../shared/components/Notificacao";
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
    sessao?.perfil === "TECNICO" ||
    sessao?.perfil === "GERENTE" ||
    sessao?.perfil === "FINANCEIRO";

  const [contratos, setContratos] = useState<ContratoListagem[]>([]);
  const [carregando, setCarregando] = useState(true);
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

  // Atualização manual da lista.
  const carregarContratos = useCallback(async () => {
    setCarregando(true);
    setContratoSelecionadoId(null);
    setDetalhe(null);

    try {
      const dados = await listarContratosAtivos();
      setContratos(dados);
    } catch {
      setNotificacao({
        texto: "Erro ao carregar contratos ativos.",
        tipo: "erro",
      });
    } finally {
      setCarregando(false);
    }
  }, []);

  // Carregamento inicial.
  useEffect(() => {
    let ativo = true;

    async function buscarContratosIniciais() {
      try {
        const dados = await listarContratosAtivos();

        if (ativo) {
          setContratos(dados);
        }
      } catch {
        if (ativo) {
          setNotificacao({
            texto: "Erro ao carregar contratos ativos.",
            tipo: "erro",
          });
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    void buscarContratosIniciais();

    return () => {
      ativo = false;
    };
  }, []);

  async function verItensContrato(id: number) {
    setContratoSelecionadoId(id);
    setDetalhe(null);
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
            equipamentos. A fatura é gerada automaticamente após a devolução do
            último item.
          </p>
        </div>

        <button
          type="button"
          className="clientes__botao-secundario"
          onClick={() => void carregarContratos()}
          disabled={carregando}
        >
          {carregando ? "Atualizando..." : "Atualizar Lista"}
        </button>
      </header>

      <section className="clientes__painel">
        <h2>Contratos Ativos</h2>

        {carregando ? (
          <p className="clientes__carregamento">Carregando contratos...</p>
        ) : contratos.length === 0 ? (
          <p>Nenhum contrato ativo encontrado no momento.</p>
        ) : (
          <div
            style={{
              display: "flex",
              gap: "2rem",
              alignItems: "flex-start",
              flexWrap: "wrap",
            }}
          >
            {/* LISTA DE CONTRATOS */}
            <div style={{ flex: 1, minWidth: "300px" }}>
              <table
                className="tabela-clientes"
                style={{ width: "100%", borderCollapse: "collapse" }}
              >
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>ID</th>
                    <th style={{ textAlign: "left" }}>Previsão Fim</th>
                    <th style={{ textAlign: "right" }}>Ação</th>
                  </tr>
                </thead>

                <tbody>
                  {contratos.map((c) => (
                    <tr
                      key={c.id}
                      style={{
                        background:
                          c.id === contratoSelecionadoId
                            ? "var(--fundo-tabela)"
                            : "transparent",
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
                          disabled={
                            carregandoDetalhe && contratoSelecionadoId === c.id
                          }
                          onClick={() => void verItensContrato(c.id)}
                        >
                          {carregandoDetalhe && contratoSelecionadoId === c.id
                            ? "Carregando..."
                            : "Ver Itens"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* DETALHES E ITENS */}
            {contratoSelecionadoId !== null && (
              <div
                style={{
                  flex: 2,
                  minWidth: "300px",
                  padding: "1.5rem",
                  border: "1px solid var(--borda)",
                  borderRadius: "8px",
                  background: "var(--superficie)",
                  color: "var(--texto)",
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
                          flexWrap: "wrap",
                          gap: "1rem",
                          padding: "1rem",
                          background: "var(--fundo)",
                          color: "var(--texto)",
                          border: "1px solid var(--borda)",
                          borderRadius: "8px",
                        }}
                      >
                        <div>
                          <strong>Item #{item.id}</strong> (Unidade:{" "}
                          {item.unidadeId})
                          <br />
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
            const devolucaoFinal =
              detalhe !== null &&
              detalhe.itens.filter((item) => !item.dataDevolucaoReal).length ===
                1 &&
              detalhe.itens.some(
                (item) =>
                  item.id === dev.itemContratoId && !item.dataDevolucaoReal,
              );

            setItemParaDevolver(null);

            setNotificacao({
              texto: devolucaoFinal
                ? `Devolução do item #${dev.itemContratoId} registrada. A fatura do contrato #${contratoSelecionadoId} foi gerada e está disponível em Faturamento.`
                : `Devolução do item #${dev.itemContratoId} registrada!`,
              tipo: "sucesso",
            });

            if (contratoSelecionadoId !== null) {
              void verItensContrato(contratoSelecionadoId);
            }
          }}
        />
      )}
    </main>
  );
}

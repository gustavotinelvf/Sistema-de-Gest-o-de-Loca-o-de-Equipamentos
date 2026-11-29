import { useState, useCallback } from "react";
import { useAuth } from "../../acesso/auth/useAuth";
import { Notificacao } from "../../../shared/components/Notificacao";
import { Paginacao } from "../../../shared/components/Paginacao";
import { listarFaturas, registrarPagamentoFatura } from "../api/faturamentoApi";
import type { Fatura } from "../types";
import "../../cliente/pages/ClientesPage.css";

export function FaturamentoPage() {
  const { sessao } = useAuth();
  const podePagar =
    sessao?.perfil === "FINANCEIRO" || sessao?.perfil === "GERENTE";

  const [faturas, setFaturas] = useState<Fatura[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [listaCarregada, setListaCarregada] = useState(false);
  const [processandoId, setProcessandoId] = useState<number | null>(null);
  const [pagina, setPagina] = useState(0);
  const [tamanho, setTamanho] = useState(10);

  const [notificacao, setNotificacao] = useState<{
    texto: string;
    tipo: "sucesso" | "erro";
  } | null>(null);

  const totalPaginas = Math.ceil(faturas.length / tamanho);
  const paginaAtual = Math.min(pagina, Math.max(totalPaginas - 1, 0));
  const faturasPaginadas = faturas.slice(
    paginaAtual * tamanho,
    (paginaAtual + 1) * tamanho,
  );

  const carregarFaturas = useCallback(async () => {
    setCarregando(true);
    try {
      const dados = await listarFaturas();
      setFaturas(dados);
      setListaCarregada(true);
    } catch {
      setNotificacao({ texto: "Erro ao carregar faturas.", tipo: "erro" });
    } finally {
      setCarregando(false);
    }
  }, []);

  async function pagarFatura(id: number) {
    if (!podePagar) return;
    setProcessandoId(id);
    try {
      await registrarPagamentoFatura(id);
      setNotificacao({
        texto: `Pagamento da fatura #${id} registrado com sucesso!`,
        tipo: "sucesso",
      });
      void carregarFaturas();
    } catch (e) {
      setNotificacao({
        texto: e instanceof Error ? e.message : "Erro ao registrar pagamento.",
        tipo: "erro",
      });
    } finally {
      setProcessandoId(null);
    }
  }

  if (!listaCarregada && !carregando) {
    void carregarFaturas();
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
          <h1>Faturamento</h1>
          <p>
            Acompanhe e registre o pagamento das faturas geradas após as
            devoluções.
          </p>
        </div>
        <button
          type="button"
          className="clientes__botao-secundario"
          onClick={carregarFaturas}
          disabled={carregando}
        >
          Atualizar Lista
        </button>
      </header>

      <section className="clientes__painel">
        <h2>Lista de Faturas</h2>
        {carregando && !listaCarregada ? (
          <p>Carregando faturas...</p>
        ) : faturas.length === 0 ? (
          <p>Nenhuma fatura encontrada no sistema.</p>
        ) : (
          <>
            <div className="clientes__tabela">
              <table>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>ID</th>
                    <th style={{ textAlign: "left" }}>Contrato</th>
                    <th style={{ textAlign: "left" }}>Emissão</th>
                    <th style={{ textAlign: "left" }}>Vencimento</th>
                    <th style={{ textAlign: "left" }}>Status</th>
                    <th style={{ textAlign: "right" }}>Valor Total</th>
                    <th style={{ textAlign: "right" }}>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {faturasPaginadas.map((f) => {
                    const pendente =
                      f.status !== "PAGA" && f.status !== "CANCELADA"; // Ajustar conforme status real
                    return (
                      <tr key={f.id}>
                        <td>#{f.id}</td>
                        <td>#{f.contratoId}</td>
                        <td>
                          {new Date(f.dataEmissao).toLocaleDateString("pt-BR")}
                        </td>
                        <td>
                          {new Date(f.dataVencimento).toLocaleDateString(
                            "pt-BR",
                          )}
                        </td>
                        <td>
                          <span
                            className={`ziploc-status ${!pendente ? "ziploc-status--sucesso" : "ziploc-status--aviso"}`}
                          >
                            {f.status}
                          </span>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          {new Intl.NumberFormat("pt-BR", {
                            style: "currency",
                            currency: "BRL",
                          }).format(f.valorTotal)}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          {pendente ? (
                            <button
                              type="button"
                              disabled={!podePagar || processandoId === f.id}
                              onClick={() => void pagarFatura(f.id)}
                            >
                              {processandoId === f.id
                                ? "Processando..."
                                : "Registrar Pagamento"}
                            </button>
                          ) : (
                            <small>
                              Pago:{" "}
                              {f.dataPagamento
                                ? new Date(f.dataPagamento).toLocaleDateString(
                                    "pt-BR",
                                  )
                                : "Sim"}
                            </small>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {totalPaginas > 1 && (
              <Paginacao
                pagina={paginaAtual}
                tamanho={tamanho}
                totalRegistros={faturas.length}
                totalPaginas={totalPaginas}
                carregando={carregando}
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

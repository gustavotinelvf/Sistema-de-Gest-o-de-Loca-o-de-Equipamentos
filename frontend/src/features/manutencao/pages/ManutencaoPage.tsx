import { useState } from "react";
import { useAuth } from "../../acesso/auth/useAuth";
import { Notificacao } from "../../../shared/components/Notificacao";
import { Modal } from "../../../shared/components/Modal";
import { Paginacao } from "../../../shared/components/Paginacao";
import {
  buscarHistorico,
  iniciarManutencao,
  concluirManutencao,
} from "../api/manutencaoApi";
import type { Manutencao, TipoManutencao } from "../types";
import "../../cliente/pages/ClientesPage.css";

// ==========================================
// MODAL: INICIAR MANUTENÇÃO
// ==========================================
function IniciarManutencaoModal({
  aoFechar,
  aoSucesso,
}: {
  aoFechar: () => void;
  aoSucesso: () => void;
}) {
  const [salvando, setSalvando] = useState(false);
  const [numeroSerie, setNumeroSerie] = useState("");
  const [tipo, setTipo] = useState<TipoManutencao>("PREVENTIVA");
  const [descricao, setDescricao] = useState("");
  const [dataPrevista, setDataPrevista] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  async function confirmar() {
    setSalvando(true);
    setErro(null);
    try {
      await iniciarManutencao({
        numeroSerie: numeroSerie.trim(),
        tipo,
        descricao: descricao.trim(),
        dataPrevista: new Date(dataPrevista).toISOString(),
      });
      aoSucesso();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao iniciar manutenção.");
      setSalvando(false);
    }
  }

  return (
    <Modal
      titulo="Iniciar Manutenção"
      aoFechar={() => !salvando && aoFechar()}
      bloqueado={salvando}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <label>
          Número de Série
          <input
            type="text"
            value={numeroSerie}
            onChange={(e) => setNumeroSerie(e.target.value)}
            disabled={salvando}
          />
        </label>
        <label>
          Tipo
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoManutencao)}
            disabled={salvando}
          >
            <option value="PREVENTIVA">Preventiva</option>
            <option value="CORRETIVA">Corretiva</option>
          </select>
        </label>
        <label>
          Descrição
          <textarea
            rows={3}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            disabled={salvando}
          />
        </label>
        <label>
          Data Prevista de Conclusão
          <input
            type="datetime-local"
            value={dataPrevista}
            onChange={(e) => setDataPrevista(e.target.value)}
            disabled={salvando}
          />
        </label>
        {erro && <p style={{ color: "var(--cor-perigo, red)" }}>{erro}</p>}
        <footer
          style={{ display: "flex", justifyContent: "flex-end", gap: "1rem" }}
        >
          <button
            type="button"
            className="clientes__botao-secundario"
            onClick={aoFechar}
            disabled={salvando}
          >
            Cancelar
          </button>
          <button type="button" onClick={confirmar} disabled={salvando}>
            {salvando ? "Iniciando..." : "Confirmar"}
          </button>
        </footer>
      </div>
    </Modal>
  );
}

// ==========================================
// MODAL: CONCLUIR MANUTENÇÃO
// ==========================================
function ConcluirManutencaoModal({
  manutencao,
  aoFechar,
  aoSucesso,
}: {
  manutencao: Manutencao;
  aoFechar: () => void;
  aoSucesso: () => void;
}) {
  const [salvando, setSalvando] = useState(false);
  const [custoGerado, setCustoGerado] = useState<number>(0);
  const [justificativaAtraso, setJustificativaAtraso] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  async function confirmar() {
    setSalvando(true);
    setErro(null);
    try {
      await concluirManutencao(manutencao.id, {
        custoGerado,
        justificativaAtraso: justificativaAtraso.trim() || undefined,
      });
      aoSucesso();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao concluir manutenção.");
      setSalvando(false);
    }
  }

  return (
    <Modal
      titulo={`Concluir Manutenção #${manutencao.id}`}
      aoFechar={() => !salvando && aoFechar()}
      bloqueado={salvando}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <label>
          Custo Gerado (R$)
          <input
            type="number"
            step="0.01"
            min="0"
            value={custoGerado}
            onChange={(e) => setCustoGerado(Number(e.target.value))}
            disabled={salvando}
          />
        </label>
        <label>
          Justificativa de Atraso (Opcional)
          <textarea
            rows={3}
            value={justificativaAtraso}
            onChange={(e) => setJustificativaAtraso(e.target.value)}
            disabled={salvando}
          />
        </label>
        {erro && <p style={{ color: "var(--cor-perigo, red)" }}>{erro}</p>}
        <footer
          style={{ display: "flex", justifyContent: "flex-end", gap: "1rem" }}
        >
          <button
            type="button"
            className="clientes__botao-secundario"
            onClick={aoFechar}
            disabled={salvando}
          >
            Cancelar
          </button>
          <button type="button" onClick={confirmar} disabled={salvando}>
            {salvando ? "Concluindo..." : "Finalizar"}
          </button>
        </footer>
      </div>
    </Modal>
  );
}

// ==========================================
// PÁGINA PRINCIPAL
// ==========================================
export function ManutencaoPage() {
  const { sessao } = useAuth();
  const podeGerenciar =
    sessao?.perfil === "TECNICO" || sessao?.perfil === "GERENTE";

  const [numeroSerieBusca, setNumeroSerieBusca] = useState("");
  const [historico, setHistorico] = useState<Manutencao[]>([]);
  const [pagina, setPagina] = useState(0);
  const [tamanho, setTamanho] = useState(10);
  const [carregando, setCarregando] = useState(false);
  const [buscou, setBuscou] = useState(false);

  const [modalIniciar, setModalIniciar] = useState(false);
  const [manutencaoConcluir, setManutencaoConcluir] =
    useState<Manutencao | null>(null);
  const [notificacao, setNotificacao] = useState<{
    texto: string;
    tipo: "sucesso" | "erro";
  } | null>(null);

  const totalPaginas = Math.ceil(historico.length / tamanho);
  const paginaAtual = Math.min(pagina, Math.max(totalPaginas - 1, 0));
  const historicoPaginado = historico.slice(
    paginaAtual * tamanho,
    (paginaAtual + 1) * tamanho,
  );

  async function pesquisar() {
    if (!numeroSerieBusca.trim()) return;
    setCarregando(true);
    setBuscou(true);
    setPagina(0);
    try {
      const dados = await buscarHistorico(numeroSerieBusca);
      setHistorico(dados);
    } catch {
      setNotificacao({ texto: "Erro ao buscar histórico.", tipo: "erro" });
    } finally {
      setCarregando(false);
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
          <h1>Manutenções</h1>
          <p>
            Gerencie o histórico, inicie e conclua reparos nos equipamentos.
          </p>
        </div>
        {podeGerenciar && (
          <button type="button" onClick={() => setModalIniciar(true)}>
            Nova Manutenção
          </button>
        )}
      </header>

      <section className="clientes__painel">
        <div
          style={{
            display: "flex",
            gap: "1rem",
            marginBottom: "2rem",
            alignItems: "flex-end",
          }}
        >
          <label style={{ flex: 1, maxWidth: "300px" }}>
            Buscar por Número de Série
            <input
              type="text"
              value={numeroSerieBusca}
              onChange={(e) => setNumeroSerieBusca(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void pesquisar()}
            />
          </label>
          <button
            type="button"
            className="clientes__botao-secundario"
            onClick={() => void pesquisar()}
            disabled={carregando}
          >
            {carregando ? "Buscando..." : "Pesquisar"}
          </button>
        </div>

        {buscou && (
          <>
            <h3>Histórico de Manutenções</h3>
            {historico.length === 0 && !carregando ? (
              <p>Nenhuma manutenção encontrada para este número de série.</p>
            ) : (
              <>
                <div className="clientes__tabela">
                  <table>
                    <thead>
                      <tr>
                        <th style={{ textAlign: "left" }}>ID</th>
                        <th style={{ textAlign: "left" }}>Tipo</th>
                        <th style={{ textAlign: "left" }}>Início</th>
                        <th style={{ textAlign: "left" }}>Status</th>
                        <th style={{ textAlign: "right" }}>Ação</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historicoPaginado.map((m) => {
                        const pendente = m.dataConclusao === null;
                        return (
                          <tr key={m.id}>
                            <td>#{m.id}</td>
                            <td>{m.tipo}</td>
                            <td>
                              {new Date(m.dataInicio).toLocaleDateString(
                                "pt-BR",
                              )}
                            </td>
                            <td>
                              <span
                                className={`ziploc-status ${pendente ? "ziploc-status--aviso" : "ziploc-status--sucesso"}`}
                              >
                                {m.status ||
                                  (pendente ? "EM ANDAMENTO" : "CONCLUÍDA")}
                              </span>
                            </td>
                            <td style={{ textAlign: "right" }}>
                              {pendente && podeGerenciar ? (
                                <button
                                  type="button"
                                  onClick={() => setManutencaoConcluir(m)}
                                >
                                  Concluir
                                </button>
                              ) : (
                                <small>
                                  Custo: R$ {m.custoGerado?.toFixed(2) || "0.00"}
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
                    totalRegistros={historico.length}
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
          </>
        )}
      </section>

      {modalIniciar && (
        <IniciarManutencaoModal
          aoFechar={() => setModalIniciar(false)}
          aoSucesso={() => {
            setModalIniciar(false);
            setNotificacao({
              texto: "Manutenção iniciada com sucesso!",
              tipo: "sucesso",
            });
            if (numeroSerieBusca) void pesquisar();
          }}
        />
      )}

      {manutencaoConcluir && (
        <ConcluirManutencaoModal
          manutencao={manutencaoConcluir}
          aoFechar={() => setManutencaoConcluir(null)}
          aoSucesso={() => {
            setManutencaoConcluir(null);
            setNotificacao({ texto: "Manutenção concluída!", tipo: "sucesso" });
            void pesquisar();
          }}
        />
      )}
    </main>
  );
}

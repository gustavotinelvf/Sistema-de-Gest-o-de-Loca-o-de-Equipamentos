import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useParams } from "react-router-dom";

import { useAuth } from "../acesso/auth/useAuth";
import {
  aprovarSolicitacao,
  buscarAnaliseSolicitacao,
  buscarSolicitacao,
  reprovarSolicitacao,
  type AnaliseSolicitacaoResponse,
  type ContratoDTO,
  type ContratoListagemResponse,
  type SolicitacaoResponse,
} from "./api/solicitacaoApi";
import {
  formatarDataSolicitacao,
  rotulosStatus,
} from "./formatacaoSolicitacao";

import "./NovaSolicitacaoPage.css";

const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function DetalheSolicitacaoPage() {
  const { id } = useParams();
  const { sessao } = useAuth();

  const idValido =
    /^[1-9]\d*$/.test(id ?? "") && Number.isSafeInteger(Number(id));

  const ehGerente = sessao?.perfil === "GERENTE";

  const [solicitacao, setSolicitacao] = useState<SolicitacaoResponse | null>(
    null,
  );

  const [analise, setAnalise] = useState<AnaliseSolicitacaoResponse | null>(
    null,
  );

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [percentualMulta, setPercentualMulta] = useState("0");
  const [condicoesDevolucao, setCondicoesDevolucao] = useState("");
  const [justificativa, setJustificativa] = useState("");

  const [processando, setProcessando] = useState(false);
  const [erroAcao, setErroAcao] = useState<string | null>(null);

  const [contratoCriado, setContratoCriado] = useState<ContratoDTO | null>(
    null,
  );

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      if (!idValido) {
        setCarregando(false);
        return;
      }

      setCarregando(true);
      setErro(null);
      setSolicitacao(null);
      setAnalise(null);

      try {
        if (ehGerente) {
          const resposta = await buscarAnaliseSolicitacao(Number(id));

          if (ativo) {
            setAnalise(resposta);
            setSolicitacao(resposta.solicitacao);
          }
        } else {
          const resposta = await buscarSolicitacao(Number(id));

          if (ativo) {
            setSolicitacao(resposta);
          }
        }
      } catch (e) {
        if (ativo) {
          setErro(
            e instanceof Error
              ? e.message
              : "Não foi possível carregar a solicitação.",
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
  }, [id, idValido, ehGerente]);

  async function handleAprovar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!solicitacao || !idValido) return;

    const percentual = Number(percentualMulta);

    if (
      !Number.isFinite(percentual) ||
      percentual < 0 ||
      percentual > 100 ||
      !/^\d{1,3}(\.\d{1,2})?$/.test(percentualMulta)
    ) {
      setErroAcao(
        "Informe um percentual entre 0 e 100, com até duas casas decimais.",
      );
      return;
    }

    if (!condicoesDevolucao.trim()) {
      setErroAcao("Informe as condições de devolução.");
      return;
    }

    setProcessando(true);
    setErroAcao(null);

    try {
      const contrato = await aprovarSolicitacao(Number(id), {
        percentualMulta: percentual,
        condicoesDevolucao: condicoesDevolucao.trim(),
      });

      setContratoCriado(contrato);

      setSolicitacao((atual) =>
        atual ? { ...atual, status: "APROVADA" } : atual,
      );
    } catch (e) {
      setErroAcao(
        e instanceof Error
          ? e.message
          : "Não foi possível aprovar a solicitação.",
      );
    } finally {
      setProcessando(false);
    }
  }

  async function handleReprovar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!solicitacao || !idValido) return;

    if (!justificativa.trim()) {
      setErroAcao("Informe a justificativa da reprovação.");
      return;
    }

    setProcessando(true);
    setErroAcao(null);

    try {
      const resposta = await reprovarSolicitacao(Number(id), {
        justificativa: justificativa.trim(),
      });

      setSolicitacao((atual) =>
        atual
          ? {
              ...atual,
              status: resposta.status,
              justificativa: resposta.justificativa ?? justificativa.trim(),
            }
          : atual,
      );
    } catch (e) {
      setErroAcao(
        e instanceof Error
          ? e.message
          : "Não foi possível reprovar a solicitação.",
      );
    } finally {
      setProcessando(false);
    }
  }

  if (!idValido) {
    return (
      <main className="solicitacao">
        <h1>Detalhe da solicitação</h1>
        <p role="alert">Identificador de solicitação inválido.</p>
        <p>
          <Link to="/solicitacoes">Voltar para a fila</Link>
        </p>
      </main>
    );
  }

  if (carregando) {
    return (
      <main className="solicitacao">
        <h1>Solicitação #{id}</h1>
        <p role="status">Carregando detalhes da solicitação...</p>
      </main>
    );
  }

  if (erro || !solicitacao) {
    return (
      <main className="solicitacao">
        <h1>Solicitação #{id}</h1>
        <p role="alert">
          {erro ?? "Não foi possível encontrar esta solicitação."}
        </p>
        <p>
          <Link to="/solicitacoes">Voltar para a fila</Link>
        </p>
      </main>
    );
  }

  const contratos: ContratoListagemResponse[] =
    analise?.historicoContratos ?? [];

  return (
    <main className="solicitacao">
      <header className="cabecalho-marca">
        <h1>Solicitação #{solicitacao.id}</h1>
        <p>Detalhes do pedido de locação.</p>
      </header>

      <section aria-labelledby="titulo-dados-solicitacao">
        <h2 id="titulo-dados-solicitacao">Dados da solicitação</h2>

        <dl>
          <dt>Cliente</dt>
          <dd>#{solicitacao.clienteId}</dd>

          {analise && (
            <>
              <dt>Razão social</dt>
              <dd>{analise.cliente.razaoSocial}</dd>

              <dt>CNPJ</dt>
              <dd>{analise.cliente.cnpj}</dd>

              <dt>Adimplência</dt>
              <dd>{analise.cliente.statusAdimplencia}</dd>

              <dt>Cliente ativo</dt>
              <dd>{analise.cliente.ativo ? "Sim" : "Não"}</dd>
            </>
          )}

          <dt>Registrado por</dt>
          <dd>#{solicitacao.registradoPorId}</dd>

          <dt>Data de criação</dt>
          <dd>
            {new Intl.DateTimeFormat("pt-BR").format(
              new Date(solicitacao.dataCriacao),
            )}
          </dd>

          <dt>Período desejado</dt>
          <dd>
            {formatarDataSolicitacao(solicitacao.dataInicioDesejada)}
            {" a "}
            {formatarDataSolicitacao(solicitacao.dataFimDesejada)}
          </dd>

          <dt>Valor estimado</dt>
          <dd>{moeda.format(solicitacao.valorEstimado)}</dd>

          <dt>Situação</dt>
          <dd>{rotulosStatus[solicitacao.status]}</dd>

          {solicitacao.justificativa && (
            <>
              <dt>Justificativa</dt>
              <dd>{solicitacao.justificativa}</dd>
            </>
          )}
        </dl>
      </section>

      <section aria-labelledby="titulo-itens-solicitacao">
        <h2 id="titulo-itens-solicitacao">Itens solicitados</h2>

        {solicitacao.itens.length === 0 ? (
          <p>Nenhum item registrado.</p>
        ) : (
          <ul>
            {solicitacao.itens.map((item) => (
              <li key={item.modeloId}>
                Modelo #{item.modeloId} · Quantidade {item.quantidade}
              </li>
            ))}
          </ul>
        )}
      </section>

      {ehGerente && (
        <section aria-labelledby="titulo-historico-contratos">
          <h2 id="titulo-historico-contratos">
            Histórico de contratos do cliente
          </h2>

          {contratos.length === 0 ? (
            <p>Este cliente não possui contratos no histórico.</p>
          ) : (
            <div className="fila-solicitacoes__tabela">
              <table aria-label="Histórico de contratos do cliente">
                <thead>
                  <tr>
                    <th scope="col">Contrato</th>
                    <th scope="col">Solicitação</th>
                    <th scope="col">Início previsto</th>
                    <th scope="col">Fim previsto</th>
                    <th scope="col">Status</th>
                    <th scope="col">Valor total</th>
                  </tr>
                </thead>

                <tbody>
                  {contratos.map((contrato) => (
                    <tr key={contrato.id}>
                      <th scope="row">#{contrato.id}</th>
                      <td>
                        {contrato.solicitacaoId
                          ? `#${contrato.solicitacaoId}`
                          : "—"}
                      </td>
                      <td>
                        {formatarDataSolicitacao(contrato.dataInicioPrevista)}
                      </td>
                      <td>
                        {formatarDataSolicitacao(contrato.dataFimPrevista)}
                      </td>
                      <td>{contrato.status}</td>
                      <td>{moeda.format(contrato.valorTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {ehGerente && solicitacao.status === "PENDENTE" && (
        <section aria-labelledby="titulo-acoes-solicitacao">
          <h2 id="titulo-acoes-solicitacao">Análise da solicitação</h2>

          <form onSubmit={handleAprovar}>
            <h3>Aprovar solicitação</h3>

            <label htmlFor="percentualMulta">Percentual de multa (%)</label>
            <input
              id="percentualMulta"
              type="number"
              min="0"
              max="100"
              step="0.01"
              required
              value={percentualMulta}
              onChange={(event) => setPercentualMulta(event.target.value)}
              disabled={processando}
            />

            <label htmlFor="condicoesDevolucao">Condições de devolução</label>
            <textarea
              id="condicoesDevolucao"
              required
              rows={4}
              value={condicoesDevolucao}
              onChange={(event) => setCondicoesDevolucao(event.target.value)}
              disabled={processando}
              placeholder="Descreva as condições para devolução dos equipamentos."
            />

            <button type="submit" disabled={processando}>
              {processando ? "Processando..." : "Aprovar solicitação"}
            </button>
          </form>

          <hr />

          <form onSubmit={handleReprovar}>
            <h3>Reprovar solicitação</h3>

            <label htmlFor="justificativa">Justificativa da reprovação</label>
            <textarea
              id="justificativa"
              required
              rows={4}
              value={justificativa}
              onChange={(event) => setJustificativa(event.target.value)}
              disabled={processando}
              placeholder="Informe o motivo da reprovação."
            />

            <button type="submit" disabled={processando}>
              {processando ? "Processando..." : "Reprovar solicitação"}
            </button>
          </form>

          {erroAcao && <p role="alert">{erroAcao}</p>}
        </section>
      )}

      {contratoCriado && (
        <section aria-labelledby="titulo-contrato-criado">
          <h2 id="titulo-contrato-criado">Contrato gerado com sucesso</h2>

          <p>A solicitação foi aprovada e o contrato foi criado.</p>

          <dl>
            <dt>Número do contrato</dt>
            <dd>#{contratoCriado.id}</dd>

            <dt>Status</dt>
            <dd>{contratoCriado.status}</dd>

            <dt>Valor total</dt>
            <dd>{moeda.format(contratoCriado.valorTotal)}</dd>

            <dt>Percentual de multa</dt>
            <dd>{contratoCriado.percentualMulta}%</dd>

            <dt>Início previsto</dt>
            <dd>
              {formatarDataSolicitacao(contratoCriado.dataInicioPrevista)}
            </dd>

            <dt>Fim previsto</dt>
            <dd>{formatarDataSolicitacao(contratoCriado.dataFimPrevista)}</dd>
          </dl>

          <h3>Unidades alocadas</h3>

          {contratoCriado.itens.length === 0 ? (
            <p>Nenhuma unidade foi retornada pelo contrato.</p>
          ) : (
            <ul>
              {contratoCriado.itens.map((item) => (
                <li key={item.id}>
                  <strong>Unidade #{item.unidadeId}</strong>
                  {" · Número de série: "}
                  {item.numeroSerie || "Não informado"}
                  {" · Diária: "}
                  {moeda.format(item.valorDiariaContratada)}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {erroAcao && !contratoCriado && solicitacao.status !== "PENDENTE" && (
        <p role="alert">{erroAcao}</p>
      )}

      <p>
        <Link to="/solicitacoes">Voltar para a fila</Link>
      </p>
    </main>
  );
}

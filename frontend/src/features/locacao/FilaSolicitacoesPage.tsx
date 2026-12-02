import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { ITENS_POR_PAGINA, Paginacao } from "../../components/Paginacao";
import {
  listarSolicitacoes,
  type SolicitacaoResumo,
} from "./api/solicitacaoApi";
import {
  formatarDataSolicitacao,
  rotulosStatus,
} from "./formatacaoSolicitacao";

import "./NovaSolicitacaoPage.css";
import "./FilaSolicitacoesPage.css";

const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function FilaSolicitacoesPage() {
  const [solicitacoes, setSolicitacoes] = useState<SolicitacaoResumo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);

  const [status, setStatus] = useState("");
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(0);

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      setCarregando(true);
      setErro(null);

      try {
        const resposta = await listarSolicitacoes();

        if (ativo) {
          setSolicitacoes(resposta);
        }
      } catch (e) {
        if (ativo) {
          setErro(
            e instanceof Error
              ? e.message
              : "Não foi possível carregar as solicitações.",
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
  }, [versao]);

  const numeroBusca = busca.trim().replace(/^#/, "");

  const visiveis = solicitacoes.filter((solicitacao) => {
    const correspondeStatus = !status || solicitacao.status === status;

    const correspondeBusca =
      !numeroBusca || String(solicitacao.id) === numeroBusca;

    return correspondeStatus && correspondeBusca;
  });

  const totalPaginas = Math.ceil(visiveis.length / ITENS_POR_PAGINA);
  const paginaAtual = Math.min(pagina, Math.max(totalPaginas - 1, 0));

  const solicitacoesVisiveis = visiveis.slice(
    paginaAtual * ITENS_POR_PAGINA,
    (paginaAtual + 1) * ITENS_POR_PAGINA,
  );

  return (
    <main className="solicitacao">
      <header className="fila-solicitacoes__cabecalho cabecalho-marca">
        <div>
          <h1>Fila de solicitações</h1>
          <p>
            Acompanhe os pedidos de locação e abra uma solicitação para
            consultar seus detalhes.
          </p>
        </div>

        <Link className="fila-solicitacoes__nova" to="/solicitacoes/nova">
          Nova solicitação
        </Link>
      </header>

      <section
        className="fila-solicitacoes"
        aria-labelledby="titulo-fila-solicitacoes"
      >
        <div className="fila-solicitacoes__filtros">
          <h2 id="titulo-fila-solicitacoes">Solicitações de locação</h2>

          <label>
            Buscar por número
            <input
              type="search"
              placeholder="Ex.: #742"
              value={busca}
              onChange={(event) => {
                setBusca(event.target.value);
                setPagina(0);
              }}
            />
          </label>

          <label>
            Situação
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPagina(0);
              }}
            >
              <option value="">Todas</option>
              {Object.entries(rotulosStatus).map(([valor, rotulo]) => (
                <option key={valor} value={valor}>
                  {rotulo}
                </option>
              ))}
            </select>
          </label>
        </div>

        {carregando ? (
          <p role="status">Carregando solicitações...</p>
        ) : erro ? (
          <div role="alert">
            <p>Não foi possível carregar as solicitações: {erro}</p>
            <button
              type="button"
              onClick={() => setVersao((atual) => atual + 1)}
            >
              Tentar novamente
            </button>
          </div>
        ) : (
          <>
            <div className="fila-solicitacoes__tabela">
              <table aria-label="Solicitações por situação">
                <thead>
                  <tr>
                    <th scope="col">Solicitação</th>
                    <th scope="col">Cliente</th>
                    <th scope="col">Início</th>
                    <th scope="col">Fim</th>
                    <th scope="col">Valor estimado</th>
                    <th scope="col">Situação</th>
                  </tr>
                </thead>

                <tbody>
                  {solicitacoesVisiveis.map((solicitacao) => (
                    <tr key={solicitacao.id}>
                      <th scope="row">
                        <Link to={`/solicitacoes/${solicitacao.id}`}>
                          #{solicitacao.id}
                        </Link>
                      </th>

                      <td>#{solicitacao.clienteId}</td>
                      <td>
                        {formatarDataSolicitacao(
                          solicitacao.dataInicioDesejada,
                        )}
                      </td>
                      <td>
                        {formatarDataSolicitacao(solicitacao.dataFimDesejada)}
                      </td>
                      <td>{moeda.format(solicitacao.valorEstimado)}</td>

                      <td>
                        <span
                          className="fila-solicitacoes__situacao"
                          data-status={solicitacao.status}
                        >
                          {rotulosStatus[solicitacao.status]}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {visiveis.length === 0 && (
                    <tr>
                      <td colSpan={6} className="fila-solicitacoes__vazio">
                        <span role="status">
                          {busca.trim()
                            ? `Nenhuma solicitação encontrada para #${numeroBusca}.`
                            : solicitacoes.length === 0
                              ? "Nenhuma solicitação para exibir."
                              : "Nenhuma solicitação nesta situação."}
                        </span>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <Paginacao
              totalItens={visiveis.length}
              paginaAtual={paginaAtual}
              aoMudarPagina={setPagina}
            />
          </>
        )}
      </section>
    </main>
  );
}

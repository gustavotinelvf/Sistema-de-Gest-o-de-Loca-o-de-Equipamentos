import "./Paginacao.css";

interface PaginacaoProps {
  pagina: number;
  tamanho: number;
  totalRegistros: number;
  totalPaginas: number;

  carregando?: boolean;

  aoMudarPagina: (pagina: number) => void;
  aoMudarTamanho: (tamanho: number) => void;
}

const TAMANHOS = [10, 20, 50, 100];

export function Paginacao({
  pagina,
  tamanho,
  totalRegistros,
  totalPaginas,
  carregando = false,
  aoMudarPagina,
  aoMudarTamanho,
}: PaginacaoProps) {
  const inicio = totalRegistros === 0 ? 0 : pagina * tamanho + 1;

  const fim = Math.min((pagina + 1) * tamanho, totalRegistros);

  const primeiraPagina = pagina === 0;

  const ultimaPagina = totalPaginas === 0 || pagina >= totalPaginas - 1;

  const paginasVisiveis = Array.from(
    { length: totalPaginas },
    (_, indice) => indice,
  ).filter(
    (indice) =>
      indice === 0 ||
      indice === totalPaginas - 1 ||
      Math.abs(indice - pagina) <= 1,
  );

  return (
    <nav className="ziploc-paginacao" aria-label="Paginação dos registros">
      <div className="ziploc-paginacao__informacoes">
        <span aria-live="polite">
          Exibindo {inicio}–{fim} de {totalRegistros} registros
        </span>

        <label>
          Registros por página
          <select
            value={tamanho}
            disabled={carregando}
            onChange={(event) => aoMudarTamanho(Number(event.target.value))}
          >
            {TAMANHOS.map((opcao) => (
              <option key={opcao} value={opcao}>
                {opcao}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="ziploc-paginacao__acoes">
        <button
          type="button"
          aria-label="Primeira página"
          title="Primeira página"
          disabled={carregando || primeiraPagina}
          onClick={() => aoMudarPagina(0)}
        >
          «
        </button>

        <button
          type="button"
          aria-label="Página anterior"
          title="Página anterior"
          disabled={carregando || primeiraPagina}
          onClick={() => aoMudarPagina(pagina - 1)}
        >
          ‹
        </button>

        {paginasVisiveis.map((numero, indice) => (
          <span key={numero} className="ziploc-paginacao__grupo">
            {indice > 0 && numero - paginasVisiveis[indice - 1] > 1 && (
              <span
                className="ziploc-paginacao__reticencias"
                aria-hidden="true"
              >
                …
              </span>
            )}

            <button
              type="button"
              aria-label={`Página ${numero + 1}`}
              aria-current={numero === pagina ? "page" : undefined}
              disabled={carregando}
              onClick={() => aoMudarPagina(numero)}
            >
              {numero + 1}
            </button>
          </span>
        ))}

        <button
          type="button"
          aria-label="Próxima página"
          title="Próxima página"
          disabled={carregando || ultimaPagina}
          onClick={() => aoMudarPagina(pagina + 1)}
        >
          ›
        </button>

        <button
          type="button"
          aria-label="Última página"
          title="Última página"
          disabled={carregando || ultimaPagina}
          onClick={() => aoMudarPagina(totalPaginas - 1)}
        >
          »
        </button>
      </div>
    </nav>
  );
}

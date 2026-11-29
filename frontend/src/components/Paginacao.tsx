import './Paginacao.css'

export const ITENS_POR_PAGINA = 10

interface PaginacaoProps {
  totalItens: number
  paginaAtual: number
  aoMudarPagina: (pagina: number) => void
}

export function Paginacao({ totalItens, paginaAtual, aoMudarPagina }: PaginacaoProps) {
  const totalPaginas = Math.ceil(totalItens / ITENS_POR_PAGINA)

  if (totalPaginas <= 1) return null

  const inicio = paginaAtual * ITENS_POR_PAGINA + 1
  const fim = Math.min(inicio + ITENS_POR_PAGINA - 1, totalItens)

  return (
    <nav className="paginacao" aria-label="Paginação da tabela">
      <span aria-live="polite">
        Exibindo {inicio} a {fim} de {totalItens} itens
      </span>
      <div className="paginacao__acoes">
        <button
          type="button"
          disabled={paginaAtual === 0}
          onClick={() => aoMudarPagina(paginaAtual - 1)}
        >
          Anterior
        </button>
        <span>Página {paginaAtual + 1} de {totalPaginas}</span>
        <button
          type="button"
          disabled={paginaAtual >= totalPaginas - 1}
          onClick={() => aoMudarPagina(paginaAtual + 1)}
        >
          Próxima
        </button>
      </div>
    </nav>
  )
}

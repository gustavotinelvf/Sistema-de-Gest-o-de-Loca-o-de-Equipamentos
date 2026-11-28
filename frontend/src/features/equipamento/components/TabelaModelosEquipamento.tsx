import type { ModeloEquipamento } from "../types";

const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

interface Props {
  modelos: readonly ModeloEquipamento[];
  mensagemVazia: string;
  aoEditar?: (modelo: ModeloEquipamento) => void;
  aoAlterarSituacao?: (modelo: ModeloEquipamento) => void;
  processandoId?: number | null;
  bloqueado?: boolean;
}

export function TabelaModelosEquipamento({
  modelos,
  mensagemVazia,
  aoEditar,
  aoAlterarSituacao,
  processandoId,
  bloqueado = false,
}: Props) {
  const possuiAcoes = !!aoEditar || !!aoAlterarSituacao;

  return (
    <div className="catalogo__tabela">
      <table aria-label="Modelos de equipamento">
        <thead>
          <tr>
            <th scope="col">Modelo</th>
            <th scope="col">Categoria</th>
            <th scope="col">Valor da diária</th>
            <th scope="col">Situação cadastral</th>

            {possuiAcoes && <th scope="col">Ações</th>}
          </tr>
        </thead>

        <tbody>
          {modelos.length === 0 ? (
            <tr>
              <td colSpan={possuiAcoes ? 5 : 4} className="catalogo__vazio">
                <span role="status">{mensagemVazia}</span>
              </td>
            </tr>
          ) : (
            modelos.map((modelo) => (
              <tr key={modelo.id}>
                <th scope="row">{modelo.nome}</th>

                <td>{modelo.categoria}</td>

                <td>{moeda.format(modelo.valorDiariaBase)}</td>

                <td>
                  <span
                    className={`ziploc-status ${
                      modelo.ativo
                        ? "ziploc-status--sucesso"
                        : "ziploc-status--perigo"
                    }`}
                  >
                    {modelo.ativo ? "Ativo" : "Inativo"}
                  </span>
                </td>

                {possuiAcoes && (
                  <td>
                    <div className="catalogo__acoes">
                      {aoEditar && (
                        <button
                          type="button"
                          disabled={bloqueado}
                          aria-label={`Editar ${modelo.nome}`}
                          onClick={() => aoEditar(modelo)}
                        >
                          Editar
                        </button>
                      )}

                      {aoAlterarSituacao && (
                        <button
                          type="button"
                          className="catalogo__botao-secundario"
                          disabled={bloqueado || processandoId != null}
                          aria-label={`${modelo.ativo ? "Inativar" : "Reativar"} ${modelo.nome}`}
                          onClick={() => aoAlterarSituacao(modelo)}
                        >
                          {processandoId === modelo.id
                            ? "Processando..."
                            : modelo.ativo
                              ? "Inativar"
                              : "Reativar"}
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

import type { Cliente } from "../types";

import { formatarCnpj, formatarTelefone } from "../utils/documentos";

interface TabelaClientesProps {
  clientes: Cliente[];

  possuiFiltros?: boolean;

  aoVisualizar: (clienteId: number) => void;
}

export function TabelaClientes({
  clientes,
  possuiFiltros = false,
  aoVisualizar,
}: TabelaClientesProps) {
  return (
    <div className="clientes__tabela">
      <table aria-label="Clientes cadastrados">
        <thead>
          <tr>
            <th scope="col">Razão social</th>

            <th scope="col">CNPJ</th>

            <th scope="col">Contato</th>

            <th scope="col">Cidade / UF</th>

            <th scope="col">Adimplência</th>

            <th scope="col">Situação cadastral</th>

            <th scope="col">Ações</th>
          </tr>
        </thead>

        <tbody>
          {clientes.length > 0 ? (
            clientes.map((cliente) => (
              <tr key={cliente.id}>
                <th scope="row">
                  <div className="clientes__identidade">
                    <strong>{cliente.razaoSocial}</strong>

                    <span>Cliente #{cliente.id}</span>
                  </div>
                </th>

                <td className="clientes__cnpj">{formatarCnpj(cliente.cnpj)}</td>

                <td>
                  <div className="clientes__contato">
                    {cliente.email && <span>{cliente.email}</span>}

                    {cliente.telefone && (
                      <span>{formatarTelefone(cliente.telefone)}</span>
                    )}

                    {!cliente.email && !cliente.telefone && <span>—</span>}
                  </div>
                </td>

                <td>
                  {cliente.cidade} / {cliente.uf}
                </td>

                <td>
                  <span
                    className={`ziploc-status ${
                      cliente.statusAdimplencia === "ADIMPLENTE"
                        ? "ziploc-status--sucesso"
                        : "ziploc-status--perigo"
                    }`}
                  >
                    {cliente.statusAdimplencia === "ADIMPLENTE"
                      ? "Adimplente"
                      : "Inadimplente"}
                  </span>
                </td>

                <td>
                  <div className="clientes__situacoes">
                    <span
                      className={`ziploc-status ${
                        cliente.ativo
                          ? "ziploc-status--sucesso"
                          : "ziploc-status--perigo"
                      }`}
                    >
                      {cliente.ativo ? "Ativo" : "Inativo"}
                    </span>

                    {cliente.dataAnonimizacao && (
                      <span className="ziploc-status ziploc-status--neutro">
                        Anonimizado
                      </span>
                    )}
                  </div>
                </td>

                <td>
                  <button
                    type="button"
                    className="clientes__acao-detalhes"
                    aria-haspopup="dialog"
                    aria-label={`Ver detalhes de ${cliente.razaoSocial}`}
                    onClick={() => aoVisualizar(cliente.id)}
                  >
                    Detalhes
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={7} className="clientes__vazio">
                <span role="status">
                  {possuiFiltros
                    ? "Nenhum cliente corresponde aos filtros."
                    : "Nenhum cliente cadastrado."}
                </span>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Modal } from "../../../shared/components/Modal";
import { ReconsideracaoForm } from "./ReconsideracaoForm";
import { buscarClientePorId, registrarReconsideracao } from "../api/clienteApi";
import {
  formatarCnpj,
  formatarCpf,
  formatarCep,
  formatarTelefone,
} from "../utils/documentos";
import type {
  Cliente,
  Reconsideracao,
  RegistrarReconsideracao,
} from "../types";
import "./DetalhesClienteModal.css";

interface DetalhesClienteModalProps {
  clienteId: number;
  podeReconsiderar: boolean;
  podeEditar: boolean;
  podeAlterarSituacao: boolean;
  aoInativar: (clienteId: number) => Promise<void>;
  aoReativar: (clienteId: number) => Promise<void>;
  aoRegistrarInadimplencia: (
    clienteId: number,
    justificativa: string,
  ) => Promise<void>;
  aoFechar: () => void;
  aoEditar: (cliente: Cliente) => void;
  aoReconsiderar: (resultado: Reconsideracao) => void;
}

interface ResultadoConsulta {
  clienteId: number;
  versao: number;
  cliente: Cliente | null;
  erro: string | null;
}

function formatarData(valor: string | null): string {
  if (!valor) return "—";
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(data);
}

function Dado({
  titulo,
  children,
  inteiro = false,
}: {
  titulo: string;
  children: ReactNode;
  inteiro?: boolean;
}) {
  return (
    <div
      className={`cliente-detalhes__dado ${
        inteiro ? "cliente-detalhes__dado--inteiro" : ""
      }`}
    >
      <dt>{titulo}</dt>
      <dd>{children ?? "—"}</dd>
    </div>
  );
}

export function DetalhesClienteModal({
  clienteId,
  podeReconsiderar,
  podeEditar,
  podeAlterarSituacao,
  aoInativar,
  aoReativar,
  aoRegistrarInadimplencia,
  aoFechar,
  aoEditar,
  aoReconsiderar,
}: DetalhesClienteModalProps) {
  const [versao, setVersao] = useState(0);
  const [resultado, setResultado] = useState<ResultadoConsulta | null>(null);
  const [reconsiderando, setReconsiderando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const envioEmAndamento = useRef(false);

  const [confirmacao, setConfirmacao] = useState<
    "inativar" | "reativar" | null
  >(null);
  const [alterandoSituacao, setAlterandoSituacao] = useState(false);
  const [erroSituacao, setErroSituacao] = useState<string | null>(null);

  const [registrandoInadimplencia, setRegistrandoInadimplencia] =
    useState(false);
  const [justificativa, setJustificativa] = useState("");
  const [enviandoInadimplencia, setEnviandoInadimplencia] = useState(false);
  const [erroInadimplencia, setErroInadimplencia] = useState<string | null>(
    null,
  );

  useEffect(() => {
    let consultaAtiva = true;

    async function consultar() {
      try {
        const cliente = await buscarClientePorId(clienteId);
        if (consultaAtiva) {
          setResultado({
            clienteId,
            versao,
            cliente,
            erro: null,
          });
        }
      } catch (e) {
        if (consultaAtiva) {
          setResultado({
            clienteId,
            versao,
            cliente: null,
            erro:
              e instanceof Error
                ? e.message
                : "Não foi possível consultar o cliente.",
          });
        }
      }
    }

    void consultar();
    return () => {
      consultaAtiva = false;
    };
  }, [clienteId, versao]);

  const resultadoAtual =
    resultado?.clienteId === clienteId && resultado.versao === versao
      ? resultado
      : null;

  const cliente = resultadoAtual?.cliente ?? null;
  const carregando = resultadoAtual === null;
  const erro = resultadoAtual?.erro ?? null;

  const reconsideracaoPermitida =
    podeReconsiderar &&
    cliente !== null &&
    cliente.ativo &&
    cliente.statusAdimplencia === "INADIMPLENTE";

  function fechar() {
    if (
      !envioEmAndamento.current &&
      !alterandoSituacao &&
      !enviandoInadimplencia
    ) {
      aoFechar();
    }
  }

  async function salvarReconsideracao(dados: RegistrarReconsideracao) {
    if (!reconsideracaoPermitida) {
      throw new Error("Este cliente não está elegível para reconsideração.");
    }
    if (envioEmAndamento.current) return;

    envioEmAndamento.current = true;
    setSalvando(true);

    try {
      const resposta = await registrarReconsideracao(clienteId, dados);
      aoReconsiderar(resposta);
    } finally {
      envioEmAndamento.current = false;
      setSalvando(false);
    }
  }

  async function confirmarSituacao(clienteAtual: Cliente) {
    if (confirmacao === null) {
      return;
    }

    setAlterandoSituacao(true);
    setErroSituacao(null);

    try {
      if (confirmacao === "inativar") {
        await aoInativar(clienteAtual.id);
      } else {
        await aoReativar(clienteAtual.id);
      }
    } catch (e) {
      setErroSituacao(
        e instanceof Error
          ? e.message
          : "Não foi possível alterar a situação do cliente.",
      );
      setAlterandoSituacao(false);
      setConfirmacao(null);
    }
  }

  async function enviarInadimplencia(clienteAtual: Cliente) {
    const texto = justificativa.trim();

    if (!texto) {
      setErroInadimplencia("Informe a justificativa.");
      return;
    }

    setEnviandoInadimplencia(true);
    setErroInadimplencia(null);

    try {
      await aoRegistrarInadimplencia(clienteAtual.id, texto);
    } catch (e) {
      setErroInadimplencia(
        e instanceof Error
          ? e.message
          : "Não foi possível registrar a inadimplência.",
      );
      setEnviandoInadimplencia(false);
    }
  }

  return (
    <Modal
      titulo={
        reconsiderando
          ? "Reconsideração de inadimplência"
          : "Detalhes do cliente"
      }
      descricao={cliente?.razaoSocial ?? "Consulta de informações cadastrais."}
      tamanho="grande"
      bloqueado={salvando || alterandoSituacao || enviandoInadimplencia}
      aoFechar={fechar}
    >
      {carregando ? (
        <div className="clientes__carregamento">
          <span className="clientes__spinner" aria-hidden="true" />
          <p role="status">Carregando detalhes do cliente...</p>
        </div>
      ) : erro ? (
        <div className="clientes__erro">
          <p role="alert">{erro}</p>
          <button type="button" onClick={() => setVersao((atual) => atual + 1)}>
            Tentar novamente
          </button>
        </div>
      ) : cliente ? (
        reconsiderando && reconsideracaoPermitida ? (
          <ReconsideracaoForm
            salvando={salvando}
            aoSalvar={salvarReconsideracao}
            aoCancelar={() => setReconsiderando(false)}
          />
        ) : (
          <div className="cliente-detalhes">
            {/* IDENTIFICAÇÃO E STATUS */}
            <section className="cliente-detalhes__resumo">
              <div>
                <span className="cliente-detalhes__rotulo">
                  Cliente #{cliente.id}
                </span>
                <h3>{cliente.razaoSocial}</h3>
                <p>{formatarCnpj(cliente.cnpj)}</p>
              </div>

              <div className="cliente-detalhes__status">
                <span
                  className={`ziploc-status ${
                    cliente.ativo
                      ? "ziploc-status--sucesso"
                      : "ziploc-status--perigo"
                  }`}
                >
                  {cliente.ativo ? "Ativo" : "Inativo"}
                </span>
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
                {cliente.dataAnonimizacao && (
                  <span className="ziploc-status ziploc-status--neutro">
                    Anonimizado
                  </span>
                )}
              </div>
            </section>

            {/* DADOS EMPRESARIAIS */}
            <section className="cliente-detalhes__secao">
              <h3>Dados empresariais</h3>
              <dl className="cliente-detalhes__grade">
                <Dado titulo="Razão social" inteiro>
                  {cliente.razaoSocial}
                </Dado>
                <Dado titulo="CNPJ">{formatarCnpj(cliente.cnpj)}</Dado>
                <Dado titulo="Data de cadastro">
                  {formatarData(cliente.dataCadastro)}
                </Dado>
              </dl>
            </section>

            {/* REPRESENTANTE E CONTATO */}
            <section className="cliente-detalhes__secao">
              <h3>Representante e contato</h3>
              <dl className="cliente-detalhes__grade">
                <Dado titulo="Nome do representante" inteiro>
                  {cliente.representanteNome || "—"}
                </Dado>
                <Dado titulo="CPF do representante">
                  {cliente.representanteCpf
                    ? formatarCpf(cliente.representanteCpf)
                    : "—"}
                </Dado>
                <Dado titulo="Telefone">
                  {cliente.telefone ? formatarTelefone(cliente.telefone) : "—"}
                </Dado>
                <Dado titulo="E-mail" inteiro>
                  {cliente.email || "—"}
                </Dado>
              </dl>
            </section>

            {/* ENDEREÇO */}
            <section className="cliente-detalhes__secao">
              <h3>Endereço da empresa</h3>
              <dl className="cliente-detalhes__grade">
                <Dado titulo="CEP">{formatarCep(cliente.cep)}</Dado>
                <Dado titulo="Número">{cliente.numero}</Dado>
                <Dado titulo="Logradouro" inteiro>
                  {cliente.logradouro}
                </Dado>
                <Dado titulo="Complemento">{cliente.complemento || "—"}</Dado>
                <Dado titulo="Bairro">{cliente.bairro}</Dado>
                <Dado titulo="Cidade">{cliente.cidade}</Dado>
                <Dado titulo="UF">{cliente.uf}</Dado>
              </dl>
            </section>

            {/* SITUAÇÃO CADASTRAL E ADIMPLÊNCIA */}
            <section className="cliente-detalhes__secao">
              <h3>Situação cadastral e adimplência</h3>
              <dl className="cliente-detalhes__grade">
                <Dado titulo="Situação cadastral">
                  {cliente.ativo ? "Ativo" : "Inativo"}
                </Dado>
                <Dado titulo="Adimplência">
                  {cliente.statusAdimplencia === "ADIMPLENTE"
                    ? "Adimplente"
                    : "Inadimplente"}
                </Dado>
                <Dado titulo="Data de anonimização">
                  {cliente.dataAnonimizacao
                    ? formatarData(cliente.dataAnonimizacao)
                    : "Não anonimizado"}
                </Dado>
              </dl>

              {cliente.statusAdimplencia === "INADIMPLENTE" && (
                <div className="cliente-detalhes__restricao">
                  <strong>Cliente inadimplente</strong>
                  <p>
                    A recuperação da adimplência depende do processo de
                    reconsideração gerencial.
                  </p>
                  {reconsideracaoPermitida ? (
                    <button
                      type="button"
                      onClick={() => setReconsiderando(true)}
                    >
                      Registrar reconsideração
                    </button>
                  ) : (
                    <small>
                      {!cliente.ativo
                        ? "Clientes inativos não podem passar por reconsideração."
                        : "Somente gerentes podem registrar reconsiderações."}
                    </small>
                  )}
                </div>
              )}

              {podeAlterarSituacao &&
                cliente.ativo &&
                cliente.statusAdimplencia === "ADIMPLENTE" && (
                  <div className="cliente-detalhes__restricao">
                    {!registrandoInadimplencia ? (
                      <button
                        type="button"
                        onClick={() => setRegistrandoInadimplencia(true)}
                      >
                        Registrar inadimplência manual
                      </button>
                    ) : (
                      <>
                        <label htmlFor="justificativa-inadimplencia">
                          Justificativa *
                        </label>
                        <textarea
                          id="justificativa-inadimplencia"
                          rows={3}
                          maxLength={2000}
                          value={justificativa}
                          disabled={enviandoInadimplencia}
                          onChange={(event) =>
                            setJustificativa(event.target.value)
                          }
                        />

                        {erroInadimplencia && (
                          <p role="alert">{erroInadimplencia}</p>
                        )}

                        <button
                          type="button"
                          disabled={enviandoInadimplencia}
                          onClick={() => void enviarInadimplencia(cliente)}
                        >
                          Confirmar inadimplência
                        </button>
                        <button
                          type="button"
                          disabled={enviandoInadimplencia}
                          onClick={() => {
                            setRegistrandoInadimplencia(false);
                            setJustificativa("");
                            setErroInadimplencia(null);
                          }}
                        >
                          Cancelar
                        </button>
                      </>
                    )}
                  </div>
                )}
            </section>

            <footer className="cliente-detalhes__acoes">
              {erroSituacao && <p role="alert">{erroSituacao}</p>}

              {confirmacao !== null && (
                <>
                  <span>
                    {confirmacao === "inativar"
                      ? "Confirmar a inativação deste cliente?"
                      : "Confirmar a reativação deste cliente?"}
                  </span>
                  <button
                    type="button"
                    disabled={alterandoSituacao}
                    onClick={() => void confirmarSituacao(cliente)}
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    disabled={alterandoSituacao}
                    onClick={() => setConfirmacao(null)}
                  >
                    Voltar
                  </button>
                </>
              )}

              {podeAlterarSituacao &&
                !cliente.dataAnonimizacao &&
                confirmacao === null && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmacao(cliente.ativo ? "inativar" : "reativar")
                    }
                  >
                    {cliente.ativo ? "Inativar cliente" : "Reativar cliente"}
                  </button>
                )}

              {podeEditar &&
                !cliente.dataAnonimizacao &&
                confirmacao === null && (
                  <button type="button" onClick={() => aoEditar(cliente)}>
                    Editar cliente
                  </button>
                )}

              {confirmacao === null && (
                <button
                  type="button"
                  className="clientes__botao-secundario"
                  onClick={fechar}
                >
                  Fechar detalhes
                </button>
              )}
            </footer>
          </div>
        )
      ) : null}
    </Modal>
  );
}

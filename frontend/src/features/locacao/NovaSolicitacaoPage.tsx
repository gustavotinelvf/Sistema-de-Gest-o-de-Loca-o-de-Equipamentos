import { useEffect, useRef, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import type { ModeloEquipamento } from "../equipamento/types";
import { useClientes } from "../cliente/hooks/useClientes";
import { registrarSolicitacao } from "./api/solicitacaoApi";
import type { SolicitacaoResponse } from "./api/solicitacaoApi";

import "./NovaSolicitacaoPage.css";

interface CamposSolicitacao {
  clienteId: string;
  dataInicioDesejada: string;
  dataFimDesejada: string;
  itens: { modeloId: string; quantidade: number }[];
}

interface Props {
  modelos: readonly ModeloEquipamento[];
}

export function NovaSolicitacaoPage({ modelos }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();

  const [fechando, setFechando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<SolicitacaoResponse | null>(null);
  const [paginaClientes, setPaginaClientes] = useState(0);

  const hoje = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());

  const modelosAtivos = modelos.filter((modelo) => modelo.ativo);

  const {
    clientes,
    carregando: carregandoClientes,
    erro: erroClientes,
    totalPaginas,
  } = useClientes({
    ativo: true,
    statusAdimplencia: "ADIMPLENTE",
    pagina: paginaClientes,
    tamanho: 100,
  });

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CamposSolicitacao>({
    mode: "onTouched",
    defaultValues: {
      clienteId: "",
      dataInicioDesejada: "",
      dataFimDesejada: "",
      itens: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "itens",
  });

  useEffect(() => {
    const elemento = dialogo.current;

    elemento?.showModal();

    return () => elemento?.close();
  }, []);

  async function enviar(dados: CamposSolicitacao) {
    if (dados.itens.length === 0) {
      setErroEnvio("Adicione pelo menos um equipamento à solicitação.");
      return;
    }

    setEnviando(true);
    setErroEnvio(null);

    try {
      const resposta = await registrarSolicitacao({
        clienteId: Number(dados.clienteId),
        dataInicioDesejada: dados.dataInicioDesejada,
        dataFimDesejada: dados.dataFimDesejada,
        itens: dados.itens.map((item) => ({
          modeloId: Number(item.modeloId),
          quantidade: item.quantidade,
        })),
      });

      setSucesso(resposta);
    } catch (erro) {
      setErroEnvio(
        erro instanceof Error
          ? erro.message
          : "Não foi possível registrar a solicitação.",
      );
    } finally {
      setEnviando(false);
    }
  }

  function fecharModal() {
    if (!enviando) {
      setFechando(true);
    }
  }

  return (
    <dialog
      ref={dialogo}
      className="solicitacao solicitacao--nova solicitacao__modal"
      aria-labelledby="titulo-nova-solicitacao"
      aria-busy={enviando}
      data-fechando={fechando}
      onCancel={(event) => {
        event.preventDefault();
        fecharModal();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget || enviando) return;

        const limites = event.currentTarget.getBoundingClientRect();

        if (
          event.clientX < limites.left ||
          event.clientX > limites.right ||
          event.clientY < limites.top ||
          event.clientY > limites.bottom
        ) {
          fecharModal();
        }
      }}
      onAnimationEnd={(event) => {
        if (
          fechando &&
          event.target === event.currentTarget &&
          event.animationName === "solicitacao-modal-sair"
        ) {
          event.currentTarget.close();
          void navigate("/solicitacoes", { replace: true });
        }
      }}
    >
      <header className="solicitacao__cabecalho cabecalho-marca">
        <div>
          <h2 id="titulo-nova-solicitacao">Nova solicitação de locação</h2>
          <p>
            Informe o cliente, o período desejado e os equipamentos necessários.
          </p>
        </div>

        <button
          type="button"
          className="solicitacao__fechar"
          aria-label="Fechar nova solicitação"
          disabled={enviando}
          onClick={fecharModal}
        >
          ×
        </button>
      </header>

      {sucesso ? (
        <div className="solicitacao__modal-conteudo" role="status">
          <fieldset>
            <legend>Solicitação registrada</legend>

            <p>
              A solicitação <strong>#{sucesso.id}</strong> foi registrada com
              sucesso.
            </p>

            <p>
              Status: <strong>{sucesso.status}</strong>
            </p>

            <p>
              Valor estimado:{" "}
              <strong>
                {new Intl.NumberFormat("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                }).format(sucesso.valorEstimado)}
              </strong>
            </p>

            <p>
              A solicitação agora poderá ser analisada pelo gerente. O contrato
              será gerado somente após a aprovação.
            </p>
          </fieldset>

          <div className="solicitacao__rodape">
            <button type="button" onClick={fecharModal}>
              Voltar para solicitações
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(enviar)}>
          <fieldset>
            <legend>Cliente</legend>

            <label>
              Selecione o cliente
              <select
                required
                disabled={carregandoClientes || enviando}
                aria-invalid={!!errors.clienteId}
                {...register("clienteId", {
                  required: "Selecione um cliente.",
                })}
              >
                <option value="">
                  {carregandoClientes
                    ? "Carregando clientes..."
                    : "Selecione um cliente"}
                </option>

                {clientes.map((cliente) => (
                  <option key={cliente.id} value={cliente.id}>
                    {cliente.razaoSocial} — CNPJ: {cliente.cnpj}
                  </option>
                ))}
              </select>
              {errors.clienteId && (
                <span role="alert">{errors.clienteId.message}</span>
              )}
            </label>

            {erroClientes && (
              <p role="alert">Erro ao consultar clientes: {erroClientes}</p>
            )}

            {!carregandoClientes && !erroClientes && clientes.length === 0 && (
              <p className="solicitacao__itens-vazio">
                Não há clientes ativos e adimplentes nesta página.
              </p>
            )}

            {totalPaginas > 1 && (
              <div className="solicitacao__rodape">
                <button
                  type="button"
                  disabled={paginaClientes === 0 || enviando}
                  onClick={() => setPaginaClientes((pagina) => pagina - 1)}
                >
                  Página anterior
                </button>

                <span>
                  Página {paginaClientes + 1} de {totalPaginas}
                </span>

                <button
                  type="button"
                  disabled={paginaClientes + 1 >= totalPaginas || enviando}
                  onClick={() => setPaginaClientes((pagina) => pagina + 1)}
                >
                  Próxima página
                </button>
              </div>
            )}
          </fieldset>

          <fieldset className="solicitacao__periodo">
            <legend>Período desejado</legend>

            <label>
              Data de início
              <input
                type="date"
                min={hoje}
                required
                disabled={enviando}
                aria-invalid={!!errors.dataInicioDesejada}
                {...register("dataInicioDesejada", {
                  required: "Informe a data de início.",
                  validate: (inicio) =>
                    inicio >= hoje ||
                    "A data de início deve ser hoje ou posterior.",
                  deps: ["dataFimDesejada"],
                })}
              />
              {errors.dataInicioDesejada && (
                <span role="alert">{errors.dataInicioDesejada.message}</span>
              )}
            </label>

            <label>
              Data de fim
              <input
                type="date"
                min={hoje}
                required
                disabled={enviando}
                aria-invalid={!!errors.dataFimDesejada}
                {...register("dataFimDesejada", {
                  required: "Informe a data de fim.",
                  validate: (fim, { dataInicioDesejada }) =>
                    !dataInicioDesejada ||
                    fim > dataInicioDesejada ||
                    "A data de fim deve ser posterior ao início.",
                })}
              />
              {errors.dataFimDesejada && (
                <span role="alert">{errors.dataFimDesejada.message}</span>
              )}
            </label>
          </fieldset>

          <fieldset>
            <legend>Itens da solicitação</legend>

            {fields.length === 0 && (
              <p className="solicitacao__itens-vazio" role="status">
                {modelosAtivos.length === 0
                  ? "Aguardando a lista de modelos cadastrados."
                  : "Nenhum item adicionado."}
              </p>
            )}

            {fields.map((item, indice) => (
              <div className="solicitacao__item" key={item.id}>
                <label>
                  Modelo
                  <select
                    required
                    disabled={enviando}
                    aria-invalid={!!errors.itens?.[indice]?.modeloId}
                    {...register(`itens.${indice}.modeloId`, {
                      required: "Selecione um modelo.",
                      validate: (modeloId, { itens }) =>
                        itens.every(
                          (outro, posicao) =>
                            posicao === indice || outro.modeloId !== modeloId,
                        ) || "Este modelo já está na solicitação.",
                    })}
                  >
                    <option value="">Selecione um modelo</option>

                    {modelosAtivos.map((modelo) => (
                      <option key={modelo.id} value={modelo.id}>
                        {modelo.nome}
                      </option>
                    ))}
                  </select>
                  {errors.itens?.[indice]?.modeloId && (
                    <span role="alert">
                      {errors.itens[indice].modeloId.message}
                    </span>
                  )}
                </label>

                <label>
                  Quantidade
                  <input
                    type="number"
                    min={1}
                    max={2147483647}
                    step={1}
                    required
                    disabled={enviando}
                    aria-invalid={!!errors.itens?.[indice]?.quantidade}
                    {...register(`itens.${indice}.quantidade`, {
                      valueAsNumber: true,
                      validate: (quantidade) =>
                        (Number.isInteger(quantidade) &&
                          quantidade >= 1 &&
                          quantidade <= 2147483647) ||
                        "Informe uma quantidade inteira maior que zero.",
                    })}
                  />
                  {errors.itens?.[indice]?.quantidade && (
                    <span role="alert">
                      {errors.itens[indice].quantidade.message}
                    </span>
                  )}
                </label>

                <button
                  type="button"
                  disabled={enviando}
                  onClick={() => remove(indice)}
                >
                  Remover item {indice + 1}
                </button>
              </div>
            ))}

            <button
              type="button"
              disabled={modelosAtivos.length === 0 || enviando}
              onClick={() => append({ modeloId: "", quantidade: 1 })}
            >
              Adicionar item
            </button>
          </fieldset>

          {erroEnvio && <p role="alert">{erroEnvio}</p>}

          <div className="solicitacao__rodape">
            <button
              type="button"
              className="solicitacao__cancelar"
              disabled={enviando}
              onClick={fecharModal}
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={enviando || carregandoClientes || !!erroClientes}
            >
              {enviando ? "Registrando..." : "Registrar solicitação"}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}

import { useId, useRef, useState } from "react";

import type { FormEvent } from "react";

import type { DecisaoReconsideracao, RegistrarReconsideracao } from "../types";

interface ReconsideracaoFormProps {
  aoSalvar: (dados: RegistrarReconsideracao) => Promise<void>;

  aoCancelar: () => void;

  salvando?: boolean;
}

export function ReconsideracaoForm({
  aoSalvar,
  aoCancelar,
  salvando = false,
}: ReconsideracaoFormProps) {
  const id = useId();

  const envioEmAndamento = useRef(false);

  const [decisao, setDecisao] = useState<DecisaoReconsideracao | "">("");

  const [justificativa, setJustificativa] = useState("");

  const [confirmado, setConfirmado] = useState(false);

  const [erro, setErro] = useState<string | null>(null);

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (salvando || envioEmAndamento.current) {
      return;
    }

    setErro(null);

    if (!decisao) {
      setErro("Selecione a decisão da reconsideração.");

      return;
    }

    const texto = justificativa.trim();

    if (!texto) {
      setErro("A justificativa é obrigatória.");

      return;
    }

    if (texto.length > 2000) {
      setErro("A justificativa deve ter até 2000 caracteres.");

      return;
    }

    if (!confirmado) {
      setErro("Confirme a decisão antes de registrá-la.");

      return;
    }

    envioEmAndamento.current = true;

    try {
      await aoSalvar({
        decisao,
        justificativa: texto,
      });
    } catch (e) {
      setErro(
        e instanceof Error
          ? e.message
          : "Não foi possível registrar a reconsideração.",
      );
    } finally {
      envioEmAndamento.current = false;
    }
  }

  return (
    <form
      className="cliente-reconsideracao"
      aria-label="Reconsideração de inadimplência"
      noValidate
      onSubmit={enviar}
    >
      <div className="cliente-reconsideracao__aviso">
        <strong>Decisão gerencial</strong>

        <p>
          Registre a decisão tomada na reunião de reconsideração. Esta operação
          será armazenada no histórico do cliente.
        </p>
      </div>

      <fieldset
        className="cliente-reconsideracao__decisoes"
        disabled={salvando}
      >
        <legend>Decisão da reconsideração *</legend>

        <label
          className={`cliente-reconsideracao__opcao ${
            decisao === "APROVADA"
              ? "cliente-reconsideracao__opcao--aprovada"
              : ""
          }`}
        >
          <input
            type="radio"
            name={`${id}-decisao`}
            value="APROVADA"
            checked={decisao === "APROVADA"}
            onChange={() => {
              setDecisao("APROVADA");

              setConfirmado(false);

              setErro(null);
            }}
          />

          <span>
            <strong>Aprovar reconsideração</strong>

            <small>Restabelece a adimplência e inicia um novo ciclo.</small>
          </span>
        </label>

        <label
          className={`cliente-reconsideracao__opcao ${
            decisao === "REJEITADA"
              ? "cliente-reconsideracao__opcao--rejeitada"
              : ""
          }`}
        >
          <input
            type="radio"
            name={`${id}-decisao`}
            value="REJEITADA"
            checked={decisao === "REJEITADA"}
            onChange={() => {
              setDecisao("REJEITADA");

              setConfirmado(false);

              setErro(null);
            }}
          />

          <span>
            <strong>Rejeitar reconsideração</strong>

            <small>Mantém a inadimplência e preserva o ciclo atual.</small>
          </span>
        </label>
      </fieldset>

      <div className="cliente-reconsideracao__campo">
        <label htmlFor={`${id}-justificativa`}>Justificativa *</label>

        <textarea
          id={`${id}-justificativa`}
          value={justificativa}
          rows={6}
          maxLength={2000}
          required
          disabled={salvando}
          aria-describedby={`${id}-contador`}
          placeholder="Descreva os motivos da decisão gerencial..."
          onChange={(event) => {
            setJustificativa(event.target.value);

            setConfirmado(false);

            setErro(null);
          }}
        />

        <small
          id={`${id}-contador`}
          className="cliente-reconsideracao__contador"
        >
          {justificativa.length}/2000 caracteres
        </small>
      </div>

      <label className="cliente-reconsideracao__confirmacao">
        <input
          type="checkbox"
          checked={confirmado}
          disabled={salvando}
          onChange={(event) => setConfirmado(event.target.checked)}
        />

        <span>
          Confirmo que esta decisão corresponde ao resultado da reunião
          gerencial.
        </span>
      </label>

      {erro && (
        <div role="alert" className="cliente-reconsideracao__erro">
          {erro}
        </div>
      )}

      <footer className="cliente-reconsideracao__acoes">
        <button
          type="button"
          className="clientes__botao-secundario"
          disabled={salvando}
          onClick={aoCancelar}
        >
          Cancelar
        </button>

        <button type="submit" disabled={salvando}>
          {salvando ? "Registrando..." : "Registrar decisão"}
        </button>
      </footer>
    </form>
  );
}

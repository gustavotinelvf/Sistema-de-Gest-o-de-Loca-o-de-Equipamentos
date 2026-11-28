import { useEffect, useId, useRef } from "react";

interface Props {
  titulo: string;
  descricao: string;
  textoConfirmar?: string;
  variante?: "perigo" | "padrao";
  aoConfirmar: () => void;
  aoCancelar: () => void;
}

export function ModalConfirmacao({
  titulo,
  descricao,
  textoConfirmar = "Confirmar",
  variante = "padrao",
  aoConfirmar,
  aoCancelar,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelarRef = useRef<HTMLButtonElement>(null);

  const tituloId = useId();
  const descricaoId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    const elementoAnterior =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    if (!dialog.open) {
      dialog.showModal();
    }

    cancelarRef.current?.focus();

    return () => {
      if (dialog.open) {
        dialog.close();
      }

      elementoAnterior?.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="ziploc-confirmacao"
      aria-labelledby={tituloId}
      aria-describedby={descricaoId}
      onCancel={(event) => {
        event.preventDefault();
        aoCancelar();
      }}
    >
      <div
        className={`ziploc-confirmacao__icone ziploc-confirmacao__icone--${variante}`}
        aria-hidden="true"
      >
        {variante === "perigo" ? "!" : "✓"}
      </div>

      <h2 id={tituloId}>{titulo}</h2>

      <p id={descricaoId}>{descricao}</p>

      <div className="ziploc-confirmacao__acoes">
        <button
          ref={cancelarRef}
          type="button"
          className="ziploc-botao-cancelar"
          onClick={aoCancelar}
        >
          Cancelar
        </button>

        <button
          type="button"
          className={
            variante === "perigo"
              ? "ziploc-botao-perigo"
              : "ziploc-botao-confirmar"
          }
          onClick={aoConfirmar}
        >
          {textoConfirmar}
        </button>
      </div>
    </dialog>
  );
}

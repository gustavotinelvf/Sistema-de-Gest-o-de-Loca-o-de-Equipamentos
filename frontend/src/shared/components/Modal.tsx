import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import type { ReactNode } from "react";

import "./Modal.css";

interface ModalProps {
  titulo: string;
  descricao?: string;
  tamanho?: "pequeno" | "medio" | "grande";
  bloqueado?: boolean;
  aoFechar: () => void;
  children: ReactNode;
}

export function Modal({
  titulo,
  descricao,
  tamanho = "medio",
  bloqueado = false,
  aoFechar,
  children,
}: ModalProps) {
  const dialogoRef = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();
  const idDescricao = useId();

  useEffect(() => {
    const dialogo = dialogoRef.current;
    const elementoAnterior = document.activeElement;

    if (!dialogo) return;

    if (!dialogo.open) {
      dialogo.showModal();
    }

    return () => {
      if (dialogo.open) {
        dialogo.close();
      }

      if (
        elementoAnterior instanceof HTMLElement &&
        elementoAnterior.isConnected
      ) {
        elementoAnterior.focus();
      }
    };
  }, []);

  return createPortal(
    <dialog
      ref={dialogoRef}
      className={`ziploc-modal ziploc-modal--${tamanho}`}
      aria-labelledby={idTitulo}
      aria-describedby={descricao ? idDescricao : undefined}
      onCancel={(event) => {
        event.preventDefault();

        if (!bloqueado) {
          aoFechar();
        }
      }}
    >
      <header className="ziploc-modal__cabecalho">
        <div>
          <h2 id={idTitulo}>{titulo}</h2>
          {descricao && <p id={idDescricao}>{descricao}</p>}
        </div>

        <button
          type="button"
          className="ziploc-modal__fechar"
          aria-label="Fechar modal"
          disabled={bloqueado}
          onClick={aoFechar}
        >
          ×
        </button>
      </header>

      <div className="ziploc-modal__conteudo">{children}</div>
    </dialog>,
    document.body,
  );
}

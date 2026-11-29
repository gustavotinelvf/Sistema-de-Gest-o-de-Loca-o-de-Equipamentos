import { useEffect } from "react";

interface Props {
  mensagem: string;
  tipo?: "sucesso" | "erro" | "aviso";
  duracao?: number;
  aoFechar: () => void;
}

export function Notificacao({
  mensagem,
  tipo = "sucesso",
  duracao = 4500,
  aoFechar,
}: Props) {
  useEffect(() => {
    if (duracao <= 0) return;

    const temporizador = window.setTimeout(aoFechar, duracao);

    return () => window.clearTimeout(temporizador);
  }, [mensagem, duracao, aoFechar]);

  const icones = {
    sucesso: "✓",
    erro: "!",
    aviso: "!",
  };

  return (
    <div
      className={`ziploc-notificacao ziploc-notificacao--${tipo}`}
      role={tipo === "sucesso" ? "status" : "alert"}
      aria-atomic="true"
    >
      <span className="ziploc-notificacao__icone" aria-hidden="true">
        {icones[tipo]}
      </span>

      <div className="ziploc-notificacao__conteudo">
        <strong>
          {tipo === "sucesso"
            ? "Sucesso"
            : tipo === "erro"
              ? "Não foi possível concluir"
              : "Atenção"}
        </strong>

        <p>{mensagem}</p>
      </div>

      <button
        type="button"
        className="ziploc-notificacao__fechar"
        aria-label="Fechar notificação"
        onClick={aoFechar}
      >
        ×
      </button>
    </div>
  );
}

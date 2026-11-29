import { useState, useRef } from "react";
import { Modal } from "../../../shared/components/Modal";
import { registrarDevolucao } from "../api/devolucaoApi";
import type { Devolucao } from "../types";

interface RegistrarDevolucaoModalProps {
  itemContratoId: number;
  aoFechar: () => void;
  aoSucesso: (devolucao: Devolucao) => void;
}

export function RegistrarDevolucaoModal({
  itemContratoId,
  aoFechar,
  aoSucesso,
}: RegistrarDevolucaoModalProps) {
  const [observacoes, setObservacoes] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const envioEmAndamento = useRef(false);

  async function confirmar() {
    if (envioEmAndamento.current) return;

    envioEmAndamento.current = true;
    setSalvando(true);
    setErro(null);

    try {
      const devolucao = await registrarDevolucao({
        itemContratoId,
        observacoes: observacoes.trim(),
      });
      aoSucesso(devolucao);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao registrar devolução.");
      envioEmAndamento.current = false;
      setSalvando(false);
    }
  }

  return (
    <Modal
      titulo="Registrar Devolução"
      descricao={`Devolução do item #${itemContratoId}`}
      bloqueado={salvando}
      aoFechar={() => {
        if (!salvando) aoFechar();
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <label
          style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}
        >
          Observações (avarias, atrasos, estado do equipamento)
          <textarea
            rows={4}
            maxLength={500}
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            disabled={salvando}
            style={{
              padding: "0.5rem",
              borderRadius: "4px",
              border: "1px solid #ccc",
              resize: "vertical",
            }}
          />
        </label>

        {erro && (
          <p
            role="alert"
            style={{ color: "var(--cor-perigo, red)", fontWeight: 500 }}
          >
            {erro}
          </p>
        )}

        <footer
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "1rem",
            marginTop: "1rem",
          }}
        >
          <button
            type="button"
            className="clientes__botao-secundario"
            disabled={salvando}
            onClick={aoFechar}
          >
            Cancelar
          </button>
          <button type="button" disabled={salvando} onClick={confirmar}>
            {salvando ? "Registrando..." : "Confirmar Devolução"}
          </button>
        </footer>
      </div>
    </Modal>
  );
}

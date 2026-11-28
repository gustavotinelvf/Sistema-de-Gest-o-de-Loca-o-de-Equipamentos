import { useId, useState, type FormEvent } from "react";

import type {
  ModeloEquipamento,
  UnidadeEquipamento,
  NovaUnidadeEquipamento,
  AlterarNumeroSerie,
} from "../types";

type Props =
  | {
      modelos: readonly ModeloEquipamento[];
      unidade?: never;
      aoSalvar?: (dados: NovaUnidadeEquipamento) => Promise<void>;
    }
  | {
      unidade: UnidadeEquipamento;
      modelos?: never;
      aoSalvar?: (dados: AlterarNumeroSerie) => Promise<void>;
    };

export function NovaUnidadeForm(props: Props) {
  const { modelos, unidade } = props;

  const erroSerieId = useId();

  const [modeloId, setModeloId] = useState("");

  const [numeroSerie, setNumeroSerie] = useState(unidade?.numeroSerie ?? "");

  const [serieTocada, setSerieTocada] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const modelosAtivos = modelos?.filter((modelo) => modelo.ativo) ?? [];

  const serieInvalida =
    numeroSerie.trim() === "" || numeroSerie.trim().length > 50;

  const erroSerie = serieTocada && serieInvalida;

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (salvando || !props.aoSalvar) return;

    setSerieTocada(true);
    setErro(null);

    if (serieInvalida) return;

    const id = Number(modeloId);

    if (!props.unidade && !modelosAtivos.some((modelo) => modelo.id === id)) {
      setErro("Selecione um modelo ativo.");
      return;
    }

    setSalvando(true);

    try {
      if (props.unidade) {
        await props.aoSalvar({
          numeroSerie: numeroSerie.trim(),
        });
      } else {
        await props.aoSalvar({
          modeloId: id,
          numeroSerie: numeroSerie.trim(),
        });
      }
    } catch (e) {
      setErro(
        e instanceof Error ? e.message : "Não foi possível salvar a unidade.",
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form className="catalogo__formulario" onSubmit={enviar}>
      {unidade ? (
        <label>
          Modelo
          <input value={unidade.modeloNome} readOnly />
        </label>
      ) : (
        <>
          <label>
            Modelo
            <select
              name="modeloId"
              value={modeloId}
              onChange={(event) => setModeloId(event.target.value)}
              required
              disabled={salvando || modelosAtivos.length === 0}
            >
              <option value="" disabled>
                Selecione um modelo
              </option>

              {modelosAtivos.map((modelo) => (
                <option key={modelo.id} value={modelo.id}>
                  {modelo.nome}
                </option>
              ))}
            </select>
          </label>

          {modelosAtivos.length === 0 && (
            <p>Cadastre um modelo ativo para vincular a unidade.</p>
          )}
        </>
      )}

      <label>
        Número de série
        <input
          name="numeroSerie"
          value={numeroSerie}
          maxLength={50}
          required
          disabled={salvando}
          aria-invalid={erroSerie}
          aria-describedby={erroSerie ? erroSerieId : undefined}
          onChange={(event) => setNumeroSerie(event.target.value)}
          onBlur={() => setSerieTocada(true)}
        />
        {erroSerie && (
          <span id={erroSerieId} role="alert">
            Informe um número de série válido.
          </span>
        )}
      </label>

      {erro && <p role="alert">{erro}</p>}

      <button
        type="submit"
        disabled={
          salvando ||
          !props.aoSalvar ||
          (!unidade && modelosAtivos.length === 0)
        }
      >
        {salvando
          ? "Salvando..."
          : unidade
            ? "Salvar alterações"
            : "Salvar unidade"}
      </button>
    </form>
  );
}

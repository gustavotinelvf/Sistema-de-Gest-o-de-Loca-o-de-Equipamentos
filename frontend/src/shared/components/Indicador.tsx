interface Props {
  titulo: string;
  valor: number | string;
  descricao?: string;
  variante?: "padrao" | "sucesso" | "perigo" | "aviso" | "info";
}

export function Indicador({
  titulo,
  valor,
  descricao,
  variante = "padrao",
}: Props) {
  return (
    <article className={`ziploc-indicador ziploc-indicador--${variante}`}>
      <span className="ziploc-indicador__titulo">{titulo}</span>

      <strong className="ziploc-indicador__valor">{valor}</strong>

      {descricao && (
        <span className="ziploc-indicador__descricao">{descricao}</span>
      )}
    </article>
  );
}

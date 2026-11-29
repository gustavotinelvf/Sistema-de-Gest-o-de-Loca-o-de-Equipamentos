import { useMemo, useState } from "react";

import {
  ResponsiveContainer,
  Treemap,
  type TreemapNode,
  Tooltip,
} from "recharts";

import {
  obterDadosTreemapEstoque,
  STATUS_TREEMAP,
  type QuantidadeUnidadesPorCategoria,
} from "../utils/indicadoresEstoque";

interface Props {
  categorias: readonly QuantidadeUnidadesPorCategoria[];
  carregando: boolean;
  erro: string | null;
}

const formatador = new Intl.NumberFormat("pt-BR");

function renderizarTileTreemap(node: TreemapNode, podeAbrir: boolean) {
  const fill =
    typeof node.fill === "string" ? node.fill : "#3d2c4a";
  const exibirNome = node.width >= 68 && node.height >= 34;
  const exibirQuantidade = node.width >= 100 && node.height >= 58;

  return (
    <g
      role={podeAbrir ? "button" : "img"}
      tabIndex={podeAbrir ? 0 : undefined}
      aria-label={`${node.name}: ${formatador.format(node.value)} unidades${
        podeAbrir ? ". Ative para ver os status." : ""
      }`}
      onKeyDown={(event) => {
        if (podeAbrir && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          event.currentTarget.dispatchEvent(
            new MouseEvent("click", { bubbles: true }),
          );
        }
      }}
    >
      <rect
        x={node.x}
        y={node.y}
        width={node.width}
        height={node.height}
        fill={fill}
        stroke="#110e15"
        strokeWidth={3}
        rx={4}
      />
      {exibirNome && (
        <text
          x={node.x + 12}
          y={node.y + 22}
          fill="#ffffff"
          fontSize={node.depth === 1 ? 14 : 12}
          fontWeight={600}
          pointerEvents="none"
        >
          {node.name}
        </text>
      )}
      {exibirQuantidade && (
        <text
          x={node.x + 12}
          y={node.y + 42}
          fill="#f3e8ff"
          fontSize={12}
          pointerEvents="none"
        >
          {formatador.format(node.value)} un.
        </text>
      )}
    </g>
  );
}

export function GraficoTreemapEstoque({
  categorias,
  carregando,
  erro,
}: Props) {
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<
    string | null
  >(null);
  const dadosTreemap = useMemo(
    () => obterDadosTreemapEstoque(categorias),
    [categorias],
  );
  const dadosCategorias = useMemo(
    () =>
      categorias.map(({ categoria, total }) => ({
        name: categoria,
        quantidade: total,
        fill: "#3d2c4a",
      })),
    [categorias],
  );
  const categoriaAtiva = categorias.find(
    ({ categoria }) => categoria === categoriaSelecionada,
  );
  const dadosTreemapVisiveis = categoriaAtiva
    ? (dadosTreemap.find(({ name }) => name === categoriaAtiva.categoria)
        ?.children ?? [])
    : dadosCategorias;

  return (
    <section
      className="dashboard__grafico-painel dashboard__grafico-categorias-painel"
      aria-labelledby="dashboard-grafico-categorias"
      aria-busy={carregando}
    >
      <h3 id="dashboard-grafico-categorias">
        {categoriaAtiva
          ? `Status em ${categoriaAtiva.categoria}`
          : "Concentração por categoria"}
      </h3>
      <p className="dashboard__grafico-descricao">
        {categoriaAtiva
          ? "O tamanho de cada bloco representa a quantidade da categoria neste status."
          : "O tamanho de cada bloco representa unidades ativas. Selecione uma categoria para ver sua divisão por status."}
      </p>
      {carregando ? (
        <p className="dashboard__grafico-mensagem" role="status">
          Carregando gráfico…
        </p>
      ) : erro ? (
        <p className="dashboard__grafico-mensagem">
          O gráfico não está disponível.
        </p>
      ) : categorias.length === 0 ? (
        <p className="dashboard__grafico-vazio" role="status">
          Nenhuma categoria com unidades ativas para exibir.
        </p>
      ) : (
        <div
          className="dashboard__treemap"
          role="group"
          aria-label="Treemap de unidades ativas por categoria e status"
        >
          {categoriaAtiva && (
            <button
              className="dashboard__treemap-voltar"
              type="button"
              onClick={() => setCategoriaSelecionada(null)}
            >
              Voltar para categorias
            </button>
          )}
          <div className="dashboard__treemap-canvas">
            <ResponsiveContainer width="100%" height="100%">
              <Treemap
                data={dadosTreemapVisiveis}
                dataKey="quantidade"
                nameKey="name"
                type="flat"
                aspectRatio={1.6}
                nodeGap={3}
                nodeInset={5}
                content={(node) =>
                  renderizarTileTreemap(node, categoriaAtiva === undefined)
                }
                onClick={(node) => {
                  if (
                    !categoriaAtiva &&
                    categorias.some(({ categoria }) => categoria === node.name)
                  ) {
                    setCategoriaSelecionada(node.name);
                  }
                }}
                isAnimationActive
                isUpdateAnimationActive
                animationDuration={500}
                animationEasing="ease-in-out"
              >
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#110e15",
                    border: "1px solid #392b43",
                    borderRadius: "8px",
                    color: "#f7f2fa",
                  }}
                  labelStyle={{ color: "#df9cff" }}
                />
              </Treemap>
            </ResponsiveContainer>
          </div>
        </div>
      )}
      {!carregando &&
        !erro &&
        categoriaAtiva &&
        dadosTreemapVisiveis.length > 0 && (
          <div className="dashboard__treemap-legenda" aria-label="Legenda">
            <span className="dashboard__treemap-legenda-titulo">
              Cores dos status:
            </span>
            <ul>
              {STATUS_TREEMAP.map(({ status, rotulo, cor }) => (
                <li key={status}>
                  <span
                    className="dashboard__treemap-cor"
                    style={{ backgroundColor: cor }}
                    aria-hidden="true"
                  />
                  {rotulo}
                </li>
              ))}
            </ul>
          </div>
        )}
    </section>
  );
}

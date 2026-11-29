import { useMemo } from "react";

import { useAuth } from "../../acesso/auth/useAuth";
import { useUnidadesEquipamento } from "../../equipamento/hooks/useEquipamentos";
import { Indicador } from "../../../shared/components/Indicador";
import type { Perfil } from "../../../shared/api/sessao";
import {
  obterDadosTreemapEstoque,
  obterIndicadoresUnidades,
  STATUS_TREEMAP,
} from "../utils/indicadoresEstoque";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Treemap,
  type TreemapNode,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import "./DashboardPage.css";
const PERFIS_COM_ACESSO_A_UNIDADES: readonly Perfil[] = [
  "GERENTE",
  "ESTOQUISTA",
  "ATENDENTE",
  "TECNICO",
];

const formatador = new Intl.NumberFormat("pt-BR");

function renderizarTileTreemap(node: TreemapNode) {
  const fill =
    typeof node.fill === "string" ? node.fill : "#3d2c4a";
  const temDetalhamento = Boolean(node.children?.length);
  const exibirNome = node.width >= 68 && node.height >= 34;
  const exibirQuantidade = node.width >= 100 && node.height >= 58;

  return (
    <g
      role={temDetalhamento ? "button" : "img"}
      tabIndex={temDetalhamento ? 0 : undefined}
      aria-label={`${node.name}: ${formatador.format(node.value)} unidades${
        temDetalhamento ? ". Ative para ver os status." : ""
      }`}
      onKeyDown={(event) => {
        if (
          temDetalhamento &&
          (event.key === "Enter" || event.key === " ")
        ) {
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

function BlocoEstoque() {
  const consulta = useUnidadesEquipamento();
  const indicadores = useMemo(
    () => obterIndicadoresUnidades(consulta.dados ?? []),
    [consulta.dados],
  );
  const dadosTreemap = useMemo(
    () => obterDadosTreemapEstoque(indicadores.porCategoria),
    [indicadores.porCategoria],
  );

  function valorIndicador(valor: number) {
    if (consulta.carregando) return "…";
    if (consulta.erro) return "—";
    return valor;
  }

  return (
    <section aria-label="Indicadores de estoque">
      <h2>Estoque</h2>
      {consulta.erro && (
        <div className="dashboard__erro" role="alert">
          <p>Não foi possível carregar as unidades: {consulta.erro}</p>
          <button type="button" onClick={consulta.recarregar}>
            Tentar novamente
          </button>
        </div>
      )}
      <div className="ziploc-indicadores" aria-busy={consulta.carregando}>
        <Indicador
          titulo="Unidades ativas"
          valor={valorIndicador(indicadores.totalAtivas)}
          descricao="Ativas administrativamente"
        />
        <Indicador
          titulo="Disponíveis agora"
          valor={valorIndicador(indicadores.disponiveis)}
          descricao="Unidades ativas com status disponível"
          variante="sucesso"
        />
        <Indicador
          titulo="Unidades locadas"
          valor={valorIndicador(indicadores.locadas)}
          descricao="Unidades ativas com status locada"
          variante="info"
        />
      </div>
      <section
        className="dashboard__grafico-painel"
        aria-labelledby="dashboard-grafico-status"
        aria-busy={consulta.carregando}
      >
        <h3 id="dashboard-grafico-status">Unidades ativas por status</h3>
        {consulta.carregando ? (
          <p className="dashboard__grafico-mensagem" role="status">
            Carregando gráfico…
          </p>
        ) : consulta.erro ? (
          <p className="dashboard__grafico-mensagem">
            O gráfico não está disponível.
          </p>
        ) : (
          <>
            {indicadores.totalAtivas === 0 && (
              <p className="dashboard__grafico-vazio" role="status">
                Nenhuma unidade ativa para exibir.
              </p>
            )}
            <div className="dashboard__grafico">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={indicadores.porStatus}
                  layout="vertical"
                  margin={{ top: 4, right: 28, bottom: 4, left: 4 }}
                  barCategoryGap="18%"
                >
                  <CartesianGrid
                    stroke="#392b43"
                    horizontal={false}
                    vertical
                  />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: "#c0b4c9", fontSize: 12 }}
                    axisLine={{ stroke: "#81718d" }}
                    tickLine={{ stroke: "#81718d" }}
                  />
                  <YAxis
                    type="category"
                    dataKey="rotulo"
                    width={122}
                    tick={{ fill: "#f7f2fa", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "#ae00ff1a" }}
                    contentStyle={{
                      backgroundColor: "#110e15",
                      border: "1px solid #392b43",
                      borderRadius: "8px",
                      color: "#f7f2fa",
                    }}
                    labelStyle={{ color: "#df9cff" }}
                  />
                  <Bar
                    dataKey="quantidade"
                    name="Unidades"
                    fill="#ae00ff"
                    radius={[0, 4, 4, 0]}
                    maxBarSize={28}
                    isAnimationActive={false}
                  >
                    <LabelList
                      dataKey="quantidade"
                      position="right"
                      fill="#f7f2fa"
                      fontSize={12}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </section>
      <section
        className="dashboard__grafico-painel dashboard__grafico-categorias-painel"
        aria-labelledby="dashboard-grafico-categorias"
        aria-busy={consulta.carregando}
      >
        <h3 id="dashboard-grafico-categorias">Concentração por categoria</h3>
        <p className="dashboard__grafico-descricao">
          O tamanho de cada bloco representa unidades ativas. Selecione uma
          categoria para ver sua divisão por status.
        </p>
        {consulta.carregando ? (
          <p className="dashboard__grafico-mensagem" role="status">
            Carregando gráfico…
          </p>
        ) : consulta.erro ? (
          <p className="dashboard__grafico-mensagem">
            O gráfico não está disponível.
          </p>
        ) : indicadores.porCategoria.length === 0 ? (
          <p className="dashboard__grafico-vazio" role="status">
            Nenhuma categoria com unidades ativas para exibir.
          </p>
        ) : (
          <div
            className="dashboard__treemap"
            role="group"
            aria-label="Treemap de unidades ativas por categoria e status"
          >
            <ResponsiveContainer width="100%" height="100%">
              <Treemap
                data={dadosTreemap}
                dataKey="quantidade"
                nameKey="name"
                type="nest"
                aspectRatio={1.6}
                nodeGap={3}
                nodeInset={5}
                content={renderizarTileTreemap}
                isAnimationActive={false}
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
        )}
        {!consulta.carregando && !consulta.erro && dadosTreemap.length > 0 && (
          <div className="dashboard__treemap-legenda" aria-label="Legenda">
            <span className="dashboard__treemap-legenda-titulo">
              Cores dos status ao abrir uma categoria:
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
    </section>
  );
}

export function DashboardPage() {
  const { sessao } = useAuth();
  const podeConsultarEstoque =
    sessao !== null &&
    PERFIS_COM_ACESSO_A_UNIDADES.includes(sessao.perfil);

  return (
    <main className="inicio">
      <header className="inicio__cabecalho cabecalho-marca">
        <div>
          <h1>Dashboard</h1>
          <p>Sistema de Gestão de Locação de Equipamentos</p>
        </div>
      </header>
      {podeConsultarEstoque && <BlocoEstoque />}
    </main>
  );
}

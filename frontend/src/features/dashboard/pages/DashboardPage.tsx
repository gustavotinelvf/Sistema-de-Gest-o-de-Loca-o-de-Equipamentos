import { useMemo } from "react";

import { useAuth } from "../../acesso/auth/useAuth";
import { useUnidadesEquipamento } from "../../equipamento/hooks/useEquipamentos";
import { Indicador } from "../../../shared/components/Indicador";
import type { Perfil } from "../../../shared/api/sessao";
import { GraficoTreemapEstoque } from "../components/GraficoTreemapEstoque";
import { obterIndicadoresUnidades } from "../utils/indicadoresEstoque";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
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

function BlocoEstoque() {
  const consulta = useUnidadesEquipamento();
  const indicadores = useMemo(
    () => obterIndicadoresUnidades(consulta.dados ?? []),
    [consulta.dados],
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
      <GraficoTreemapEstoque
        categorias={indicadores.porCategoria}
        carregando={consulta.carregando}
        erro={consulta.erro}
      />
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

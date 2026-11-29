import { useEffect, useMemo, useState } from "react";

import { useAuth } from "../../acesso/auth/useAuth";
import { useUnidadesEquipamento } from "../../equipamento/hooks/useEquipamentos";
import { listarFaturas } from "../../faturamento/api/faturamentoApi";
import type { Fatura } from "../../faturamento/types";
import {
  listarSolicitacoes,
  type SolicitacaoResumo,
} from "../../locacao/api/solicitacaoApi";
import { Indicador } from "../../../shared/components/Indicador";
import type { Perfil } from "../../../shared/api/sessao";
import { GraficoTreemapEstoque } from "../components/GraficoTreemapEstoque";
import { obterIndicadoresUnidades } from "../utils/indicadoresEstoque";
import {
  obterPeriodoPredefinido,
  obterSolicitacoesPorDia,
  type AtalhoPeriodo,
  type Periodo,
} from "../utils/solicitacoesPorPeriodo";
import { obterRecebimentosPorPeriodo } from "../utils/recebimentosPorPeriodo";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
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
const PERFIS_COM_ACESSO_A_SOLICITACOES: readonly Perfil[] = [
  "GERENTE",
  "ATENDENTE",
];
const PERFIS_COM_ACESSO_A_FATURAMENTO: readonly Perfil[] = [
  "GERENTE",
  "FINANCEIRO",
];
const ATALHOS_PERIODO: readonly { id: AtalhoPeriodo; rotulo: string }[] = [
  { id: "7d", rotulo: "7 dias" },
  { id: "30d", rotulo: "30 dias" },
  { id: "6m", rotulo: "6 meses" },
  { id: "1a", rotulo: "1 ano" },
];
const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function BlocoEstoque({
  mostrarProgressoSolicitacoes,
  periodo,
}: {
  mostrarProgressoSolicitacoes: boolean;
  periodo: Periodo;
}) {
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
      {mostrarProgressoSolicitacoes && (
        <BlocoSolicitacoes periodo={periodo} />
      )}
      <div className="dashboard__graficos-estoque">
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
      </div>
    </section>
  );
}

function BlocoSolicitacoes({ periodo }: { periodo: Periodo }) {
  const [solicitacoes, setSolicitacoes] = useState<SolicitacaoResumo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const solicitacoesPorDia = useMemo(
    () => obterSolicitacoesPorDia(solicitacoes, periodo),
    [periodo, solicitacoes],
  );
  const totalPeriodo = solicitacoesPorDia.reduce(
    (total, dia) => total + dia.quantidade,
    0,
  );
  const periodoInvalido = !periodo.inicio || periodo.inicio > periodo.fim;

  useEffect(() => {
    let ativo = true;

    listarSolicitacoes()
      .then((resposta) => {
        if (ativo) setSolicitacoes(resposta);
      })
      .catch((e: unknown) => {
        if (ativo) {
          setErro(
            e instanceof Error
              ? e.message
              : "Não foi possível carregar as solicitações.",
          );
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [tentativa]);

  return (
    <section
      className="dashboard__grafico-painel"
      aria-labelledby="dashboard-grafico-solicitacoes"
      aria-busy={carregando}
    >
      <h3 id="dashboard-grafico-solicitacoes">
        Solicitações por data
      </h3>
      <p className="dashboard__grafico-descricao">
        Veja a evolução das solicitações no período selecionado.
      </p>
      {carregando ? (
        <p className="dashboard__grafico-mensagem" role="status">
          Carregando gráfico…
        </p>
      ) : erro ? (
        <div className="dashboard__erro" role="alert">
          <p>Não foi possível carregar as solicitações: {erro}</p>
          <button
            type="button"
            onClick={() => {
              setCarregando(true);
              setErro(null);
              setTentativa((atual) => atual + 1);
            }}
          >
            Tentar novamente
          </button>
        </div>
      ) : periodoInvalido ? null : (
        <>
          {totalPeriodo === 0 && (
            <p className="dashboard__grafico-vazio" role="status">
              Nenhuma solicitação encontrada nesse período.
            </p>
          )}
          <div className="dashboard__grafico">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={solicitacoesPorDia}
                margin={{ top: 8, right: 12, bottom: 4 }}
              >
                <CartesianGrid stroke="#392b43" />
                <XAxis
                  dataKey="rotulo"
                  interval="preserveStartEnd"
                  tick={{ fill: "#c0b4c9", fontSize: 11 }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#c0b4c9", fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#110e15",
                    border: "1px solid #392b43",
                    color: "#f7f2fa",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="quantidade"
                  name="Solicitações"
                  stroke="#ae00ff"
                  strokeWidth={3}
                  dot={solicitacoesPorDia.length <= 31 ? { r: 4 } : false}
                  activeDot={{ r: 6 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </section>
  );
}

function BlocoFaturamento({ periodo }: { periodo: Periodo }) {
  const [faturas, setFaturas] = useState<Fatura[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const recebimentos = useMemo(
    () => obterRecebimentosPorPeriodo(faturas, periodo),
    [faturas, periodo],
  );
  const totalRecebido = recebimentos.reduce((total, mes) => total + mes.valor, 0);
  const quantidadePagas = recebimentos.reduce(
    (total, mes) => total + mes.quantidade,
    0,
  );
  const mediaPorPagamento =
    quantidadePagas === 0 ? 0 : totalRecebido / quantidadePagas;
  const periodoInvalido = !periodo.inicio || periodo.inicio > periodo.fim;

  function valorIndicador(valor: number, formatarMoeda = false) {
    if (carregando) return "…";
    if (erro || periodoInvalido) return "—";
    return formatarMoeda ? moeda.format(valor) : valor;
  }

  useEffect(() => {
    let ativo = true;

    listarFaturas()
      .then((resposta) => {
        if (ativo) setFaturas(resposta);
      })
      .catch((e: unknown) => {
        if (ativo) {
          setErro(
            e instanceof Error ? e.message : "Não foi possível carregar as faturas.",
          );
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [tentativa]);

  return (
    <section aria-label="Faturamento">
      <h2>Faturamento</h2>
      <div className="ziploc-indicadores" aria-busy={carregando}>
        <Indicador
          titulo="Recebido no período"
          valor={valorIndicador(totalRecebido, true)}
          descricao="Faturas pagas no período selecionado"
          variante="sucesso"
        />
        <Indicador
          titulo="Faturas pagas"
          valor={valorIndicador(quantidadePagas)}
          descricao="Pagamentos confirmados no período"
        />
        <Indicador
          titulo="Média por pagamento"
          valor={valorIndicador(mediaPorPagamento, true)}
          descricao="Valor médio das faturas pagas"
          variante="info"
        />
      </div>
      <section
        className="dashboard__grafico-painel"
        aria-labelledby="dashboard-grafico-faturamento"
        aria-busy={carregando}
      >
        <h3 id="dashboard-grafico-faturamento">Recebimentos no período</h3>
        <p className="dashboard__grafico-descricao">
          Faturas pagas, agrupadas por dia ou mês conforme o período.
        </p>
        {carregando ? (
          <p className="dashboard__grafico-mensagem" role="status">
            Carregando gráfico…
          </p>
        ) : erro ? (
          <div className="dashboard__erro" role="alert">
            <p>Não foi possível carregar as faturas: {erro}</p>
            <button
              type="button"
              onClick={() => {
                setCarregando(true);
                setErro(null);
                setTentativa((atual) => atual + 1);
              }}
            >
              Tentar novamente
            </button>
          </div>
        ) : periodoInvalido ? null : (
          <>
            {totalRecebido === 0 && (
              <p className="dashboard__grafico-vazio" role="status">
                Nenhum recebimento encontrado nesse período.
              </p>
            )}
            <div className="dashboard__grafico">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={recebimentos} margin={{ top: 8, right: 12 }}>
                  <CartesianGrid stroke="#392b43" vertical={false} />
                  <XAxis
                    dataKey="rotulo"
                    interval="preserveStartEnd"
                    tick={{ fill: "#c0b4c9", fontSize: 11 }}
                  />
                  <YAxis
                    tickFormatter={(valor) => moeda.format(Number(valor))}
                    tick={{ fill: "#c0b4c9", fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#110e15",
                      border: "1px solid #392b43",
                      color: "#f7f2fa",
                    }}
                    formatter={(valor) => [
                      moeda.format(Number(valor)),
                      "Recebido",
                    ]}
                  />
                  <Bar
                    dataKey="valor"
                    name="Recebido"
                    fill="#ae00ff"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </section>
    </section>
  );
}

export function DashboardPage() {
  const { sessao } = useAuth();
  const [atalhoSelecionado, setAtalhoSelecionado] =
    useState<AtalhoPeriodo | null>("30d");
  const [periodo, setPeriodo] = useState(() =>
    obterPeriodoPredefinido("30d"),
  );
  const hoje = new Date().toISOString().slice(0, 10);
  const podeConsultarEstoque =
    sessao !== null &&
    PERFIS_COM_ACESSO_A_UNIDADES.includes(sessao.perfil);
  const podeConsultarSolicitacoes =
    sessao !== null &&
    PERFIS_COM_ACESSO_A_SOLICITACOES.includes(sessao.perfil);
  const podeConsultarFaturamento =
    sessao !== null &&
    PERFIS_COM_ACESSO_A_FATURAMENTO.includes(sessao.perfil);
  const mostrarFiltrosPeriodo =
    podeConsultarSolicitacoes || podeConsultarFaturamento;
  const periodoInvalido =
    !periodo.inicio || !periodo.fim || periodo.inicio > periodo.fim;

  return (
    <main className="inicio">
      <header className="inicio__cabecalho cabecalho-marca">
        <div>
          <h1>Dashboard</h1>
          <p>Sistema de Gestão de Locação de Equipamentos</p>
        </div>
      </header>
      {mostrarFiltrosPeriodo && (
        <section
          className="dashboard__filtros-globais"
          aria-labelledby="dashboard-filtros-data"
        >
          <h2 id="dashboard-filtros-data">Período dos gráficos</h2>
          <div className="dashboard__filtros-data">
            <div className="dashboard__datas">
              <label>
                De
                <input
                  type="date"
                  max={hoje}
                  value={periodo.inicio}
                  onChange={(evento) => {
                    setAtalhoSelecionado(null);
                    setPeriodo((atual) => ({
                      ...atual,
                      inicio: evento.target.value,
                    }));
                  }}
                />
              </label>
              <label>
                Até
                <input
                  type="date"
                  max={hoje}
                  value={periodo.fim}
                  onChange={(evento) => {
                    setAtalhoSelecionado(null);
                    setPeriodo((atual) => ({
                      ...atual,
                      fim: evento.target.value,
                    }));
                  }}
                />
              </label>
            </div>
            <div
              className="dashboard__atalhos-periodo"
              role="group"
              aria-label="Períodos predefinidos"
            >
              {ATALHOS_PERIODO.map(({ id, rotulo }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={atalhoSelecionado === id}
                  onClick={() => {
                    setAtalhoSelecionado(id);
                    setPeriodo(obterPeriodoPredefinido(id));
                  }}
                >
                  {rotulo}
                </button>
              ))}
            </div>
          </div>
          {periodoInvalido && (
            <p className="dashboard__erro" role="alert">
              Informe um intervalo de datas válido.
            </p>
          )}
        </section>
      )}
      {podeConsultarFaturamento && <BlocoFaturamento periodo={periodo} />}
      {podeConsultarEstoque && (
        <BlocoEstoque
          mostrarProgressoSolicitacoes={podeConsultarSolicitacoes}
          periodo={periodo}
        />
      )}
    </main>
  );
}

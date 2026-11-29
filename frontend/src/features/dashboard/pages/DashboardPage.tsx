import { useAuth } from "../../acesso/auth/useAuth";
import { useUnidadesEquipamento } from "../../equipamento/hooks/useEquipamentos";
import { Indicador } from "../../../shared/components/Indicador";
import type { Perfil } from "../../../shared/api/sessao";

const PERFIS_COM_ACESSO_A_UNIDADES: readonly Perfil[] = [
  "GERENTE",
  "ESTOQUISTA",
  "ATENDENTE",
  "TECNICO",
];

function BlocoEstoque() {
  const consulta = useUnidadesEquipamento();
  const unidades = consulta.dados ?? [];
  const unidadesAtivas = unidades.filter((unidade) => unidade.ativo);
  const unidadesDisponiveis = unidadesAtivas.filter(
    (unidade) => unidade.status === "DISPONIVEL",
  );
  const unidadesLocadas = unidadesAtivas.filter(
    (unidade) => unidade.status === "LOCADA",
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
        <div role="alert">
          <p>Não foi possível carregar as unidades: {consulta.erro}</p>
          <button type="button" onClick={consulta.recarregar}>
            Tentar novamente
          </button>
        </div>
      )}
      <div className="ziploc-indicadores" aria-busy={consulta.carregando}>
        <Indicador
          titulo="Unidades ativas"
          valor={valorIndicador(unidadesAtivas.length)}
          descricao="Ativas administrativamente"
        />
        <Indicador
          titulo="Disponíveis agora"
          valor={valorIndicador(unidadesDisponiveis.length)}
          descricao="Unidades ativas com status disponível"
          variante="sucesso"
        />
        <Indicador
          titulo="Unidades locadas"
          valor={valorIndicador(unidadesLocadas.length)}
          descricao="Unidades ativas com status locada"
          variante="info"
        />
      </div>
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

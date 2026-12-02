import { useEffect, useId, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
} from "react-router-dom";

import { AuthProvider } from "./features/acesso/auth/AuthProvider";
import { RequireAuth } from "./features/acesso/auth/RequireAuth";
import { useAuth } from "./features/acesso/auth/useAuth";

import { LoginPage } from "./features/acesso/pages/LoginPage";
import { ModelosEquipamentoPage } from "./features/equipamento/pages/ModelosEquipamentoPage";
import { UnidadesEquipamentoPage } from "./features/equipamento/pages/UnidadesEquipamentoPage";
import { ClientesPage } from "./features/cliente/pages/ClientesPage";
import { DevolucoesPage } from "./features/devolucao/pages/DevolucoesPage";
import { FaturamentoPage } from "./features/faturamento/pages/FaturamentoPage";
import { ManutencaoPage } from "./features/manutencao/pages/ManutencaoPage";
import { DashboardPage } from "./features/dashboard/pages/DashboardPage";

import { FilaSolicitacoesPage } from "./features/locacao/FilaSolicitacoesPage";
import { NovaSolicitacaoPage } from "./features/locacao/NovaSolicitacaoPage";
import { DetalheSolicitacaoPage } from "./features/locacao/DetalheSolicitacaoPage";

import { useModelosEquipamento } from "./features/equipamento/hooks/useEquipamentos";

import { Icone } from "./shared/components/Icone";
import type { NomeIcone } from "./shared/components/Icone";
import type { Perfil } from "./shared/api/sessao";

import "./shared/styles/componentes.css";
import "./shared/styles/sidebar.css";

// ==================================================
// PERMISSÕES
// ==================================================

const PERFIS_EQUIPAMENTOS: Perfil[] = [
  "GERENTE",
  "ESTOQUISTA",
  "ATENDENTE",
  "TECNICO",
];

const PERFIS_CLIENTES: Perfil[] = ["GERENTE", "ATENDENTE", "FINANCEIRO"];
const PERFIS_DEVOLUCOES: Perfil[] = ["GERENTE", "ATENDENTE", "FINANCEIRO"];
const PERFIS_FATURAMENTO: Perfil[] = ["GERENTE", "FINANCEIRO"];
const PERFIS_MANUTENCAO: Perfil[] = ["GERENTE", "TECNICO"];
const PERFIS_SOLICITACOES: Perfil[] = ["GERENTE", "ATENDENTE"];

const ROTULOS_PERFIL: Record<Perfil, string> = {
  GERENTE: "Gerente",
  ESTOQUISTA: "Estoquista",
  ATENDENTE: "Atendente",
  TECNICO: "Técnico",
  FINANCEIRO: "Financeiro",
};

// ==================================================
// PREFERÊNCIA DA SIDEBAR
// ==================================================

const CHAVE_SIDEBAR = "ziploc::sidebar-recolhida";

function obterPreferenciaSidebar(): boolean {
  try {
    return localStorage.getItem(CHAVE_SIDEBAR) === "true";
  } catch {
    return false;
  }
}

// ==================================================
// ITEM DE NAVEGAÇÃO
// ==================================================

interface ItemNavegacaoProps {
  destino: string;
  rotulo: string;
  icone: NomeIcone;
  recolhida: boolean;
  end?: boolean;
}

function ItemNavegacao({
  destino,
  rotulo,
  icone,
  recolhida,
  end = false,
}: ItemNavegacaoProps) {
  return (
    <NavLink
      to={destino}
      end={end}
      aria-label={rotulo}
      title={recolhida ? rotulo : undefined}
      className="ziploc__item-navegacao"
    >
      <Icone nome={icone} />
      {!recolhida && <span className="ziploc__item-rotulo">{rotulo}</span>}
    </NavLink>
  );
}

// ==================================================
// LAYOUT PRINCIPAL
// ==================================================

function LayoutZipLoc() {
  const { sessao, sair } = useAuth();
  const idNavegacao = useId();
  const [recolhida, setRecolhida] = useState(obterPreferenciaSidebar);

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE_SIDEBAR, String(recolhida));
    } catch {
      // O funcionamento da sidebar não depende
      // da disponibilidade do localStorage.
    }
  }, [recolhida]);

  const podeConsultarEquipamentos =
    sessao !== null && PERFIS_EQUIPAMENTOS.includes(sessao.perfil);

  const podeConsultarClientes =
    sessao !== null && PERFIS_CLIENTES.includes(sessao.perfil);

  const podeConsultarDevolucoes =
    sessao !== null && PERFIS_DEVOLUCOES.includes(sessao.perfil);

  const podeConsultarFaturamento =
    sessao !== null && PERFIS_FATURAMENTO.includes(sessao.perfil);

  const podeConsultarManutencao =
    sessao !== null && PERFIS_MANUTENCAO.includes(sessao.perfil);

  const podeConsultarSolicitacoes =
    sessao !== null && PERFIS_SOLICITACOES.includes(sessao.perfil);

  const rotuloPerfil = sessao ? ROTULOS_PERFIL[sessao.perfil] : "";
  const rotuloMenu = recolhida ? "Expandir menu" : "Recolher menu";

  function alternarSidebar() {
    setRecolhida((atual) => !atual);
  }

  return (
    <div
      className={`ziploc ${
        recolhida ? "ziploc--recolhida" : "ziploc--expandida"
      }`}
    >
      {/* SIDEBAR */}
      <aside className="ziploc__lateral" aria-label="Menu lateral">
        {/* LOGO INTERATIVA */}
        <button
          type="button"
          className="ziploc__marca ziploc__alternar-menu"
          aria-label={rotuloMenu}
          aria-expanded={!recolhida}
          aria-controls={idNavegacao}
          title={rotuloMenu}
          onClick={alternarSidebar}
        >
          <img
            src={`${import.meta.env.BASE_URL}Logo.svg`}
            width="40"
            height="40"
            alt="ZipLoc"
            className="ziploc__logo"
          />

          {!recolhida && (
            <>
              <span className="ziploc__nome-marca" aria-hidden="true">
                ZipLoc
              </span>
              <Icone
                nome="recolher"
                tamanho={17}
                className="ziploc__seta-menu"
              />
            </>
          )}
        </button>

        {/* NAVEGAÇÃO */}
        <nav
          id={idNavegacao}
          className="navegacao-principal"
          aria-label="Módulos"
        >
          <ItemNavegacao
            destino="/"
            rotulo="Início"
            icone="inicio"
            recolhida={recolhida}
            end
          />

          {podeConsultarEquipamentos && (
            <>
              <ItemNavegacao
                destino="/equipamentos"
                rotulo="Catálogo"
                icone="catalogo"
                recolhida={recolhida}
                end
              />

              <ItemNavegacao
                destino="/unidades"
                rotulo="Unidades"
                icone="unidades"
                recolhida={recolhida}
              />
            </>
          )}

          {podeConsultarClientes && (
            <ItemNavegacao
              destino="/clientes"
              rotulo="Clientes"
              icone="clientes"
              recolhida={recolhida}
            />
          )}

          {podeConsultarSolicitacoes && (
            <ItemNavegacao
              destino="/solicitacoes"
              rotulo="Solicitações"
              icone="catalogo"
              recolhida={recolhida}
            />
          )}

          {podeConsultarDevolucoes && (
            <ItemNavegacao
              destino="/devolucoes"
              rotulo="Devoluções"
              icone="catalogo"
              recolhida={recolhida}
            />
          )}

          {podeConsultarFaturamento && (
            <ItemNavegacao
              destino="/faturamento"
              rotulo="Faturamento"
              icone="catalogo"
              recolhida={recolhida}
            />
          )}

          {podeConsultarManutencao && (
            <ItemNavegacao
              destino="/manutencao"
              rotulo="Manutenção"
              icone="catalogo"
              recolhida={recolhida}
            />
          )}
        </nav>

        {/* SESSÃO ATUAL */}
        <section className="ziploc__sessao" aria-label="Sessão atual">
          <div
            className="ziploc__perfil"
            title={recolhida ? `Perfil: ${rotuloPerfil}` : undefined}
          >
            <span className="ziploc__perfil-icone" aria-hidden="true">
              <Icone nome="usuario" tamanho={24} />
            </span>

            {!recolhida ? (
              <div className="ziploc__perfil-dados">
                <span className="ziploc__sessao-rotulo">Perfil de acesso</span>
                <strong>{rotuloPerfil}</strong>
              </div>
            ) : (
              <span className="ziploc__sr-only">
                Perfil de acesso: {rotuloPerfil}
              </span>
            )}
          </div>

          <button
            type="button"
            className="ziploc__botao-sair"
            aria-label="Sair"
            title={recolhida ? "Sair" : undefined}
            onClick={sair}
          >
            <Icone nome="sair" tamanho={21} />
            {!recolhida && <span>Sair</span>}
          </button>
        </section>
      </aside>

      {/* CONTEÚDO PRINCIPAL */}
      <div className="ziploc__conteudo">
        <Outlet />
      </div>
    </div>
  );
}

// ==================================================
// FORMULÁRIO DE NOVA SOLICITAÇÃO
// ==================================================

function NovaSolicitacaoRota() {
  const consulta = useModelosEquipamento();

  if (consulta.carregando) {
    return <div role="status">Carregando modelos de equipamentos...</div>;
  }

  if (consulta.erro) {
    return (
      <div role="alert">
        Não foi possível carregar os modelos: {consulta.erro}
      </div>
    );
  }

  return <NovaSolicitacaoPage modelos={consulta.dados ?? []} />;
}

function NovaSolicitacaoComFila() {
  return (
    <>
      <FilaSolicitacoesPage />
      <NovaSolicitacaoRota />
    </>
  );
}

// ==================================================
// ROTAS
// ==================================================

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            element={
              <RequireAuth>
                <LayoutZipLoc />
              </RequireAuth>
            }
          >
            <Route index element={<DashboardPage />} />

            <Route
              path="/equipamentos"
              element={
                <RequireAuth perfis={PERFIS_EQUIPAMENTOS}>
                  <ModelosEquipamentoPage />
                </RequireAuth>
              }
            />

            <Route
              path="/unidades"
              element={
                <RequireAuth perfis={PERFIS_EQUIPAMENTOS}>
                  <UnidadesEquipamentoPage />
                </RequireAuth>
              }
            />

            <Route
              path="/clientes"
              element={
                <RequireAuth perfis={PERFIS_CLIENTES}>
                  <ClientesPage />
                </RequireAuth>
              }
            />

            <Route
              path="/solicitacoes"
              element={
                <RequireAuth perfis={PERFIS_SOLICITACOES}>
                  <Outlet />
                </RequireAuth>
              }
            >
              <Route index element={<FilaSolicitacoesPage />} />

              <Route path="nova" element={<NovaSolicitacaoComFila />} />

              <Route path=":id" element={<DetalheSolicitacaoPage />} />
            </Route>

            <Route
              path="/devolucoes"
              element={
                <RequireAuth perfis={PERFIS_DEVOLUCOES}>
                  <DevolucoesPage />
                </RequireAuth>
              }
            />

            <Route
              path="/faturamento"
              element={
                <RequireAuth perfis={PERFIS_FATURAMENTO}>
                  <FaturamentoPage />
                </RequireAuth>
              }
            />

            <Route
              path="/manutencao"
              element={
                <RequireAuth perfis={PERFIS_MANUTENCAO}>
                  <ManutencaoPage />
                </RequireAuth>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

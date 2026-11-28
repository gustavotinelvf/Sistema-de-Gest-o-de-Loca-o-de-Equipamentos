import {
  BrowserRouter,
  Link,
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
import { InicioPage } from "./features/acesso/pages/InicioPage";

import { ModelosEquipamentoPage } from "./features/equipamento/pages/ModelosEquipamentoPage";
import { UnidadesEquipamentoPage } from "./features/equipamento/pages/UnidadesEquipamentoPage";

import type { Perfil } from "./shared/api/sessao";

import "./shared/styles/componentes.css";

const PERFIS_EQUIPAMENTOS: Perfil[] = [
  "GERENTE",
  "ESTOQUISTA",
  "ATENDENTE",
  "TECNICO",
];

const ROTULOS_PERFIL: Record<Perfil, string> = {
  GERENTE: "Gerente",
  ESTOQUISTA: "Estoquista",
  ATENDENTE: "Atendente",
  TECNICO: "Técnico",
  FINANCEIRO: "Financeiro",
};

function LayoutZipLoc() {
  const { sessao, sair } = useAuth();

  const podeConsultarEquipamentos =
    sessao !== null && PERFIS_EQUIPAMENTOS.includes(sessao.perfil);

  return (
    <div className="ziploc">
      <aside className="ziploc__lateral">
        <Link className="ziploc__marca" to="/">
          <img
            src={`${import.meta.env.BASE_URL}Logo.svg`}
            width="40"
            height="40"
            alt=""
          />
          ZipLoc
        </Link>

        <nav className="navegacao-principal" aria-label="Módulos">
          <NavLink to="/" end>
            Início
          </NavLink>

          {podeConsultarEquipamentos && (
            <>
              <NavLink to="/equipamentos" end>
                Catálogo
              </NavLink>

              <NavLink to="/unidades">Unidades</NavLink>
            </>
          )}
        </nav>

        <section className="ziploc__sessao" aria-label="Sessão atual">
          <span className="ziploc__sessao-rotulo">Perfil de acesso</span>

          <strong>{sessao ? ROTULOS_PERFIL[sessao.perfil] : ""}</strong>

          <button type="button" onClick={sair}>
            Sair
          </button>
        </section>
      </aside>

      <div className="ziploc__conteudo">
        <Outlet />
      </div>
    </div>
  );
}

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
            <Route index element={<InicioPage />} />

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

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

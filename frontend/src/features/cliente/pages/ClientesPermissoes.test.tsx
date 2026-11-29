import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  cleanup,
  render,
  screen,
  waitFor,
  fireEvent,
} from "@testing-library/react";

import type { ReactNode } from "react";

import type { Perfil } from "../../../shared/api/sessao";

import App from "../../../App";

// ==================================================
// AUTENTICAÇÃO SIMULADA
// ==================================================

const autenticacao = vi.hoisted(() => ({
  perfil: "GERENTE" as Perfil,

  autenticado: true,
}));

vi.mock("../../acesso/auth/useAuth", () => ({
  useAuth: () => ({
    sessao: autenticacao.autenticado
      ? {
          perfil: autenticacao.perfil,

          token: "token-de-teste",

          expiraEm: "2099-12-31T23:59:59Z",
        }
      : null,

    sair: vi.fn(),

    entrar: vi.fn(),

    carregando: false,
  }),
}));

vi.mock("../../acesso/auth/AuthProvider", () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

// ==================================================
// PÁGINAS SIMULADAS
// ==================================================

vi.mock("../../acesso/pages/LoginPage", () => ({
  LoginPage: () => <h1>Página simulada de login</h1>,
}));

vi.mock("../../dashboard/pages/DashboardPage", () => ({
  DashboardPage: () => <h1>Página simulada de dashboard</h1>,
}));

vi.mock("../../equipamento/pages/ModelosEquipamentoPage", () => ({
  ModelosEquipamentoPage: () => <h1>Página simulada de catálogo</h1>,
}));

vi.mock("../../equipamento/pages/UnidadesEquipamentoPage", () => ({
  UnidadesEquipamentoPage: () => <h1>Página simulada de unidades</h1>,
}));

vi.mock("./ClientesPage", () => ({
  ClientesPage: () => <h1>Página simulada de clientes</h1>,
}));

// ==================================================
// CONFIGURAÇÃO
// ==================================================

beforeEach(() => {
  autenticacao.perfil = "GERENTE";

  autenticacao.autenticado = true;

  window.history.replaceState({}, "", "/");
});

afterEach(() => {
  cleanup();

  window.history.replaceState({}, "", "/");
});

function renderizarApp(caminho = "/") {
  window.history.replaceState({}, "", caminho);

  render(<App />);
}

// ==================================================
// TESTES DE PERMISSÕES
// ==================================================

describe("Clientes — permissões de navegação", () => {
  it.each(["GERENTE", "ATENDENTE", "FINANCEIRO"] as Perfil[])(
    "deve apresentar Clientes na sidebar para %s",
    async (perfil) => {
      autenticacao.perfil = perfil;

      renderizarApp();

      expect(
        await screen.findByRole("link", {
          name: "Clientes",
        }),
      ).toBeInTheDocument();
    },
  );

  it.each(["ESTOQUISTA", "TECNICO"] as Perfil[])(
    "não deve apresentar Clientes na sidebar para %s",
    async (perfil) => {
      autenticacao.perfil = perfil;

      renderizarApp();

      await screen.findByRole("heading", {
        name: "Página simulada de dashboard",
      });

      expect(
        screen.queryByRole("link", {
          name: "Clientes",
        }),
      ).not.toBeInTheDocument();
    },
  );

  it.each(["GERENTE", "ATENDENTE", "FINANCEIRO"] as Perfil[])(
    "deve permitir acesso direto à rota para %s",
    async (perfil) => {
      autenticacao.perfil = perfil;

      renderizarApp("/clientes");

      expect(
        await screen.findByRole("heading", {
          name: "Página simulada de clientes",
        }),
      ).toBeInTheDocument();
    },
  );

  it.each(["ESTOQUISTA", "TECNICO"] as Perfil[])(
    "deve bloquear acesso direto à rota para %s",
    async (perfil) => {
      autenticacao.perfil = perfil;

      renderizarApp("/clientes");

      await waitFor(() => {
        expect(
          screen.queryByRole("heading", {
            name: "Página simulada de clientes",
          }),
        ).not.toBeInTheDocument();
      });

      expect(
        screen.queryByRole("link", {
          name: "Clientes",
        }),
      ).not.toBeInTheDocument();
    },
  );

  it("deve bloquear acesso de usuário não autenticado", async () => {
    autenticacao.autenticado = false;

    renderizarApp("/clientes");

    expect(
      await screen.findByRole("heading", {
        name: "Página simulada de login",
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", {
        name: "Página simulada de clientes",
      }),
    ).not.toBeInTheDocument();
  });

  it("deve navegar para Clientes ao clicar no link da sidebar", async () => {
    renderizarApp();

    fireEvent.click(
      await screen.findByRole("link", {
        name: "Clientes",
      }),
    );

    expect(
      await screen.findByRole("heading", {
        name: "Página simulada de clientes",
      }),
    ).toBeInTheDocument();

    expect(window.location.pathname).toBe("/clientes");
  });
});

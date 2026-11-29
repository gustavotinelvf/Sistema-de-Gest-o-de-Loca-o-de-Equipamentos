import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";

import type { ReactNode } from "react";

import type { Perfil } from "../../../shared/api/sessao";

import App from "../../../App";

const CHAVE_SIDEBAR = "ziploc::sidebar-recolhida";

const autenticacao = vi.hoisted(() => ({
  perfil: "GERENTE" as Perfil,

  sair: vi.fn(),
}));

// ==================================================
// AUTENTICAÇÃO SIMULADA
// ==================================================

vi.mock("./useAuth", () => ({
  useAuth: () => ({
    sessao: {
      perfil: autenticacao.perfil,

      token: "token-de-teste",

      expiraEm: "2099-12-31T23:59:59Z",
    },

    sair: autenticacao.sair,

    entrar: vi.fn(),
  }),
}));

vi.mock("./AuthProvider", () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

// ==================================================
// PÁGINAS SIMULADAS
// ==================================================

vi.mock("../pages/LoginPage", () => ({
  LoginPage: () => <h1>Login simulado</h1>,
}));

vi.mock("../pages/InicioPage", () => ({
  InicioPage: () => (
    <>
      <h1>Início simulado</h1>

      <label>
        Campo de teste
        <input type="text" />
      </label>
    </>
  ),
}));

vi.mock("../../equipamento/pages/ModelosEquipamentoPage", () => ({
  ModelosEquipamentoPage: () => <h1>Catálogo simulado</h1>,
}));

vi.mock("../../equipamento/pages/UnidadesEquipamentoPage", () => ({
  UnidadesEquipamentoPage: () => <h1>Unidades simuladas</h1>,
}));

vi.mock("../../cliente/pages/ClientesPage", () => ({
  ClientesPage: () => <h1>Clientes simulado</h1>,
}));

// ==================================================
// CONFIGURAÇÃO
// ==================================================

beforeEach(() => {
  vi.clearAllMocks();

  autenticacao.perfil = "GERENTE";

  localStorage.removeItem(CHAVE_SIDEBAR);

  window.history.replaceState({}, "", "/");
});

afterEach(() => {
  cleanup();

  localStorage.removeItem(CHAVE_SIDEBAR);

  window.history.replaceState({}, "", "/");
});

function obterSidebar() {
  return screen.getByRole("complementary", {
    name: "Menu lateral",
  });
}

function obterLayout() {
  const layout = obterSidebar().closest(".ziploc");

  if (!layout) {
    throw new Error("Layout principal não encontrado.");
  }

  return layout;
}

function recolher() {
  fireEvent.click(
    screen.getByRole("button", {
      name: "Recolher menu",
    }),
  );
}

function expandir() {
  fireEvent.click(
    screen.getByRole("button", {
      name: "Expandir menu",
    }),
  );
}

// ==================================================
// TESTES
// ==================================================

describe("Sidebar retrátil do ZipLoc", () => {
  it("deve iniciar expandida por padrão", () => {
    render(<App />);

    expect(obterLayout()).toHaveClass("ziploc--expandida");

    expect(
      screen.getByRole("button", {
        name: "Recolher menu",
      }),
    ).toHaveAttribute("aria-expanded", "true");
  });

  it("deve recolher ao clicar na logo", () => {
    render(<App />);

    recolher();

    expect(obterLayout()).toHaveClass("ziploc--recolhida");

    expect(
      screen.getByRole("button", {
        name: "Expandir menu",
      }),
    ).toHaveAttribute("aria-expanded", "false");
  });

  it("deve expandir novamente ao clicar na logo", () => {
    render(<App />);

    recolher();

    expandir();

    expect(obterLayout()).toHaveClass("ziploc--expandida");
  });

  it("deve preservar a logo nos dois estados", () => {
    render(<App />);

    const logoExpandida = within(obterSidebar()).getByRole("img", {
      name: "ZipLoc",
    });

    expect(logoExpandida).toHaveAttribute(
      "src",
      expect.stringContaining("Logo.svg"),
    );

    recolher();

    expect(
      within(obterSidebar()).getByRole("img", {
        name: "ZipLoc",
      }),
    ).toBeInTheDocument();
  });

  it("deve ocultar o texto da marca quando recolhida", () => {
    render(<App />);

    expect(
      within(obterSidebar()).getByText("ZipLoc", { exact: true }),
    ).toBeInTheDocument();

    recolher();

    expect(
      within(obterSidebar()).queryByText("ZipLoc", { exact: true }),
    ).not.toBeInTheDocument();
  });

  it("deve salvar a preferência de recolhimento", () => {
    render(<App />);

    recolher();

    expect(localStorage.getItem(CHAVE_SIDEBAR)).toBe("true");

    expandir();

    expect(localStorage.getItem(CHAVE_SIDEBAR)).toBe("false");
  });

  it("deve restaurar a preferência ao remontar o aplicativo", () => {
    const { unmount } = render(<App />);

    recolher();

    unmount();

    render(<App />);

    expect(obterLayout()).toHaveClass("ziploc--recolhida");
  });

  it("deve manter os módulos acessíveis quando recolhida", () => {
    render(<App />);

    recolher();

    const navegacao = screen.getByRole("navigation", {
      name: "Módulos",
    });

    for (const nome of ["Início", "Catálogo", "Unidades", "Clientes"]) {
      expect(
        within(navegacao).getByRole("link", { name: nome }),
      ).toBeInTheDocument();
    }
  });

  it("deve navegar normalmente quando recolhida", async () => {
    render(<App />);

    recolher();

    fireEvent.click(
      screen.getByRole("link", {
        name: "Clientes",
      }),
    );

    expect(
      await screen.findByRole("heading", {
        name: "Clientes simulado",
      }),
    ).toBeInTheDocument();

    expect(window.location.pathname).toBe("/clientes");

    expect(obterLayout()).toHaveClass("ziploc--recolhida");
  });

  it("deve preservar o conteúdo da página ao recolher e expandir", () => {
    render(<App />);

    const campo = screen.getByLabelText("Campo de teste");

    fireEvent.change(campo, {
      target: {
        value: "Informação preenchida",
      },
    });

    recolher();

    expect(screen.getByLabelText("Campo de teste")).toHaveValue(
      "Informação preenchida",
    );

    expandir();

    expect(screen.getByLabelText("Campo de teste")).toHaveValue(
      "Informação preenchida",
    );
  });

  it.each([false, true])(
    "deve manter o logout disponível com recolhida=%s",
    (recolhida) => {
      render(<App />);

      if (recolhida) {
        recolher();
      }

      fireEvent.click(
        within(obterSidebar()).getByRole("button", {
          name: "Sair",
        }),
      );

      expect(autenticacao.sair).toHaveBeenCalledTimes(1);
    },
  );

  it("deve identificar os módulos quando recolhida", () => {
    render(<App />);

    recolher();

    expect(
      screen.getByRole("link", {
        name: "Clientes",
      }),
    ).toHaveAttribute("title", "Clientes");
  });

  it("deve respeitar as permissões do Financeiro", () => {
    autenticacao.perfil = "FINANCEIRO";

    render(<App />);

    recolher();

    expect(
      screen.getByRole("link", {
        name: "Clientes",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", {
        name: "Devoluções",
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("link", {
        name: "Catálogo",
      }),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("link", {
        name: "Unidades",
      }),
    ).not.toBeInTheDocument();
  });

  it.each(["ESTOQUISTA", "TECNICO"] as Perfil[])(
    "deve preservar a restrição de Clientes para %s",
    (perfil) => {
      autenticacao.perfil = perfil;

      render(<App />);

      recolher();

      expect(
        screen.queryByRole("link", {
          name: "Clientes",
        }),
      ).not.toBeInTheDocument();

      expect(
        screen.getByRole("link", {
          name: "Catálogo",
        }),
      ).toBeInTheDocument();
    },
  );

  it("deve manter o perfil identificável quando recolhida", () => {
    render(<App />);

    recolher();

    expect(
      within(obterSidebar()).getByText("Perfil de acesso: Gerente"),
    ).toBeInTheDocument();
  });
});

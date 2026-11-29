import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";

import { ClientesPage } from "./ClientesPage";

import {
  listarClientes,
  criarCliente,
  atualizarCliente,
  inativarCliente,
  reativarCliente,
  registrarInadimplenciaManual,
  buscarClientePorId,
  consultarCep,
  registrarReconsideracao,
  obterIndicadoresClientes,
} from "../api/clienteApi";

import {
  CLIENTE_BASE,
  ENDERECO_TESTE,
  copiarClientes,
  criarPaginaClientes,
} from "../testing/ambienteTeste";

import type { Cliente, Reconsideracao } from "../types";

import type { Perfil } from "../../../shared/api/sessao";

// ==================================================
// MOCKS
// ==================================================

const estadoAuth = vi.hoisted(() => ({
  perfil: "GERENTE" as Perfil,
}));

vi.mock("../../acesso/auth/useAuth", () => ({
  useAuth: () => ({
    sessao: {
      perfil: estadoAuth.perfil,
      token: "token-de-teste",
      expiraEm: "2099-12-31T23:59:59Z",
    },
    sair: vi.fn(),
  }),
}));

vi.mock("../api/clienteApi", () => ({
  listarClientes: vi.fn(),
  criarCliente: vi.fn(),
  atualizarCliente: vi.fn(),
  inativarCliente: vi.fn(),
  reativarCliente: vi.fn(),
  registrarInadimplenciaManual: vi.fn(),
  buscarClientePorId: vi.fn(),
  consultarCep: vi.fn(),
  registrarReconsideracao: vi.fn(),
  obterIndicadoresClientes: vi.fn(),
}));

const listarMock = vi.mocked(listarClientes);
const criarMock = vi.mocked(criarCliente);
const atualizarMock = vi.mocked(atualizarCliente);
const inativarMock = vi.mocked(inativarCliente);
const reativarMock = vi.mocked(reativarCliente);
const inadimplenciaMock = vi.mocked(registrarInadimplenciaManual);
const buscarMock = vi.mocked(buscarClientePorId);
const cepMock = vi.mocked(consultarCep);
const reconsiderarMock = vi.mocked(registrarReconsideracao);
const indicadoresMock = vi.mocked(obterIndicadoresClientes);

// ==================================================
// BANCO SIMULADO
// ==================================================

let clientes: Cliente[] = [];

// ==================================================
// SUPORTE A DIALOG NO AMBIENTE DE TESTES
// ==================================================

const descritorShowModal = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  "showModal",
);

const descritorClose = Object.getOwnPropertyDescriptor(
  HTMLDialogElement.prototype,
  "close",
);

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    writable: true,
    value: function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    },
  });

  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    writable: true,
    value: function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    },
  });
});

afterAll(() => {
  if (descritorShowModal) {
    Object.defineProperty(
      HTMLDialogElement.prototype,
      "showModal",
      descritorShowModal,
    );
  } else {
    Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  }

  if (descritorClose) {
    Object.defineProperty(HTMLDialogElement.prototype, "close", descritorClose);
  } else {
    Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
  }
});

// ==================================================
// CONFIGURAÇÃO DOS TESTES
// ==================================================

beforeEach(() => {
  vi.resetAllMocks();

  estadoAuth.perfil = "GERENTE";

  clientes = copiarClientes();

  indicadoresMock.mockImplementation(async () => {
    return {
      total: clientes.length,
      ativos: clientes.filter((c) => c.ativo).length,
      inativos: clientes.filter((c) => !c.ativo).length,
      adimplentes: clientes.filter((c) => c.statusAdimplencia === "ADIMPLENTE")
        .length,
      inadimplentes: clientes.filter(
        (c) => c.statusAdimplencia === "INADIMPLENTE",
      ).length,
      ativosAdimplentes: clientes.filter(
        (c) => c.ativo && c.statusAdimplencia === "ADIMPLENTE",
      ).length,
      ativosInadimplentes: clientes.filter(
        (c) => c.ativo && c.statusAdimplencia === "INADIMPLENTE",
      ).length,
      anonimizados: clientes.filter((c) => c.dataAnonimizacao !== null).length,
    };
  });

  listarMock.mockImplementation(async (filtros) =>
    criarPaginaClientes(clientes, filtros),
  );

  buscarMock.mockImplementation(async (id) => {
    const cliente = clientes.find((item) => item.id === id);
    if (!cliente) {
      throw new Error("Cliente não encontrado.");
    }
    return {
      ...cliente,
    };
  });

  criarMock.mockImplementation(async (dados) => {
    const novo: Cliente = {
      ...CLIENTE_BASE,
      ...dados,
      id: Math.max(0, ...clientes.map((cliente) => cliente.id)) + 1,
      representanteNome: dados.representanteNome ?? null,
      representanteCpf: dados.representanteCpf ?? null,
      email: dados.email ?? null,
      telefone: dados.telefone ?? null,
      complemento: dados.complemento ?? null,
      statusAdimplencia: "ADIMPLENTE",
      ativo: true,
      dataAnonimizacao: null,
    };

    clientes = [...clientes, novo];
    return novo;
  });

  atualizarMock.mockImplementation(async (id, dados) => {
    clientes = clientes.map((c) =>
      c.id === id ? ({ ...c, ...dados } as Cliente) : c,
    );
    return clientes.find((c) => c.id === id) as Cliente;
  });

  inativarMock.mockImplementation(async (id) => {
    clientes = clientes.map((c) => (c.id === id ? { ...c, ativo: false } : c));
    return clientes.find((c) => c.id === id) as Cliente;
  });

  reativarMock.mockImplementation(async (id) => {
    clientes = clientes.map((c) => (c.id === id ? { ...c, ativo: true } : c));
    return clientes.find((c) => c.id === id) as Cliente;
  });

  inadimplenciaMock.mockImplementation(async (id) => {
    clientes = clientes.map((c) =>
      c.id === id
        ? {
            ...c,
            statusAdimplencia: "INADIMPLENTE" as Cliente["statusAdimplencia"],
          }
        : c,
    );
    return {};
  });

  cepMock.mockResolvedValue(ENDERECO_TESTE);

  reconsiderarMock.mockImplementation(async (clienteId, dados) => {
    const cliente = clientes.find((item) => item.id === clienteId);

    if (
      !cliente ||
      !cliente.ativo ||
      cliente.statusAdimplencia !== "INADIMPLENTE"
    ) {
      throw new Error("Cliente não elegível para reconsideração.");
    }

    const aprovada = dados.decisao === "APROVADA";

    if (aprovada) {
      clientes = clientes.map((item) =>
        item.id === clienteId
          ? { ...item, statusAdimplencia: "ADIMPLENTE" }
          : item,
      );
    }

    const resposta: Reconsideracao = {
      id: 1,
      clienteId,
      gerenteId: 1,
      decisao: dados.decisao,
      justificativa: dados.justificativa,
      dataDecisao: "2026-11-28T15:00:00Z",
      cicloAnterior: 1,
      cicloAtual: aprovada ? 2 : 1,
      statusAdimplencia: aprovada ? "ADIMPLENTE" : "INADIMPLENTE",
    };

    return resposta;
  });
});

afterEach(() => {
  cleanup();
});

// ==================================================
// FUNÇÕES AUXILIARES
// ==================================================

async function renderizarPagina() {
  render(<ClientesPage />);
  return screen.findByRole("table", { name: "Clientes cadastrados" });
}

function obterTabela() {
  return screen.getByRole("table", { name: "Clientes cadastrados" });
}

function obterIndicadores() {
  return screen.getByRole("region", { name: "Indicadores de clientes" });
}

function obterIndicador(titulo: string) {
  const rotulo = within(obterIndicadores()).getByText(titulo, {
    exact: true,
  });

  const indicador = rotulo.closest("article");
  if (!indicador) {
    throw new Error(`Indicador não encontrado: ${titulo}`);
  }
  return within(indicador);
}

function verificarIndicador(titulo: string, valor: number | string) {
  expect(
    obterIndicador(titulo).getByText(String(valor), {
      exact: true,
    }),
  ).toBeInTheDocument();
}

function buscar() {
  fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
}

async function abrirDetalhes(razaoSocial: string) {
  fireEvent.click(
    screen.getByRole("button", {
      name: `Ver detalhes de ${razaoSocial}`,
    }),
  );

  const modal = await screen.findByRole("dialog", {
    name: "Detalhes do cliente",
  });

  await within(modal).findByRole("heading", { name: "Dados empresariais" });

  return modal;
}

async function abrirCadastro() {
  fireEvent.click(screen.getByRole("button", { name: "Novo cliente" }));
  return screen.findByRole("dialog", { name: "Novo cliente" });
}

function preencherCampo(elemento: HTMLElement, rotulo: RegExp, valor: string) {
  fireEvent.change(within(elemento).getByLabelText(rotulo), {
    target: { value: valor },
  });
}

function preencherCadastro(modal: HTMLElement) {
  preencherCampo(modal, /^Razão social/, "Solaris Energia LTDA");
  preencherCampo(modal, /^CNPJ/, "11444777000161");
  preencherCampo(modal, /^CEP/, "49000000");
  preencherCampo(modal, /^Logradouro/, "Rua de Teste");
  preencherCampo(modal, /^Número/, "200");
  preencherCampo(modal, /^Bairro/, "Centro");
  preencherCampo(modal, /^Cidade/, "Aracaju");
  preencherCampo(modal, /^UF/, "SE");
}

async function abrirReconsideracao() {
  const modal = await abrirDetalhes("Atlas Transportes LTDA");
  fireEvent.click(
    within(modal).getByRole("button", { name: "Registrar reconsideração" }),
  );
  return screen.findByRole("dialog", {
    name: "Reconsideração de inadimplência",
  });
}

function preencherReconsideracao(
  modal: HTMLElement,
  decisao: "APROVADA" | "REJEITADA",
) {
  const nome =
    decisao === "APROVADA"
      ? /Aprovar reconsideração/
      : /Rejeitar reconsideração/;

  fireEvent.click(within(modal).getByRole("radio", { name: nome }));

  preencherCampo(
    modal,
    /^Justificativa/,
    "Decisão tomada em reunião gerencial.",
  );

  fireEvent.click(
    within(modal).getByRole("checkbox", { name: /Confirmo que esta decisão/ }),
  );
}

function enviarReconsideracao(modal: HTMLElement) {
  fireEvent.click(
    within(modal).getByRole("button", { name: "Registrar decisão" }),
  );
}

// ==================================================
// LISTAGEM E INDICADORES
// ==================================================

describe("ClientesPage — listagem e indicadores", () => {
  it("deve apresentar os clientes cadastrados", async () => {
    const tabela = await renderizarPagina();
    expect(
      within(tabela).getByText("Aurora Produções LTDA"),
    ).toBeInTheDocument();
    expect(
      within(tabela).getByText("Atlas Transportes LTDA"),
    ).toBeInTheDocument();
    expect(
      within(tabela).getByText("Horizonte Festivais LTDA"),
    ).toBeInTheDocument();
    expect(
      within(tabela).getByText("Prime Engenharia LTDA"),
    ).toBeInTheDocument();
  });

  it("deve apresentar os oito indicadores globais", async () => {
    await renderizarPagina();

    await waitFor(() => {
      verificarIndicador("Total de clientes", 4);
      verificarIndicador("Clientes ativos", 2);
      verificarIndicador("Clientes inativos", 2);
      verificarIndicador("Adimplentes", 2);
      verificarIndicador("Inadimplentes", 2);
      verificarIndicador("Ativos adimplentes", 1);
      verificarIndicador("Ativos inadimplentes", 1);
      verificarIndicador("Anonimizados", "1");
    });
  });

  it("deve apresentar situação cadastral, adimplência e anonimização", async () => {
    const tabela = await renderizarPagina();
    const linhaAtlas = within(tabela).getByRole("row", {
      name: /Atlas Transportes LTDA/,
    });
    expect(within(linhaAtlas).getByText("Ativo")).toBeInTheDocument();
    expect(within(linhaAtlas).getByText("Inadimplente")).toBeInTheDocument();

    const linhaPrime = within(tabela).getByRole("row", {
      name: /Prime Engenharia LTDA/,
    });
    expect(within(linhaPrime).getByText("Inativo")).toBeInTheDocument();
    expect(within(linhaPrime).getByText("Anonimizado")).toBeInTheDocument();
  });

  it("deve tratar uma base sem clientes", async () => {
    clientes = [];
    const tabela = await renderizarPagina();
    expect(
      within(tabela).getByText("Nenhum cliente cadastrado."),
    ).toBeInTheDocument();

    await waitFor(() => {
      verificarIndicador("Total de clientes", 0);
    });
  });

  it("deve manter os indicadores globais independentes dos filtros", async () => {
    await renderizarPagina();

    await waitFor(() => {
      verificarIndicador("Total de clientes", 4);
    });

    fireEvent.change(screen.getByLabelText("Razão social"), {
      target: { value: "Atlas" },
    });
    buscar();

    await screen.findByText("1 cliente(s) encontrado(s).");
    expect(
      within(obterTabela()).queryByText("Aurora Produções LTDA"),
    ).not.toBeInTheDocument();

    verificarIndicador("Total de clientes", 4);
    verificarIndicador("Clientes ativos", 2);
  });

  it("deve atualizar os dados manualmente", async () => {
    await renderizarPagina();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Atualizar" })).toBeEnabled();
    });

    clientes = [
      ...clientes,
      { ...CLIENTE_BASE, id: 5, razaoSocial: "Solaris Energia LTDA" },
    ];

    fireEvent.click(screen.getByRole("button", { name: "Atualizar" }));

    expect(await screen.findByText("Solaris Energia LTDA")).toBeInTheDocument();

    await waitFor(() => {
      verificarIndicador("Total de clientes", 5);
    });
  });
});

// ==================================================
// FILTROS
// ==================================================

describe("ClientesPage — filtros", () => {
  it("deve buscar por razão social", async () => {
    await renderizarPagina();
    fireEvent.change(screen.getByLabelText("Razão social"), {
      target: { value: "Atlas" },
    });
    buscar();
    await screen.findByText("1 cliente(s) encontrado(s).");
    expect(
      within(obterTabela()).getByText("Atlas Transportes LTDA"),
    ).toBeInTheDocument();
    expect(
      within(obterTabela()).queryByText("Aurora Produções LTDA"),
    ).not.toBeInTheDocument();
  });

  it("deve buscar pelo CNPJ sem máscaras", async () => {
    await renderizarPagina();
    fireEvent.change(screen.getByLabelText("CNPJ"), {
      target: { value: "11222333" },
    });
    buscar();
    await screen.findByText("1 cliente(s) encontrado(s).");
    expect(listarMock).toHaveBeenCalledWith(
      expect.objectContaining({ cnpj: "11222333" }),
    );
  });

  it("deve filtrar clientes inativos", async () => {
    await renderizarPagina();
    fireEvent.change(screen.getByLabelText("Situação cadastral"), {
      target: { value: "inativos" },
    });
    buscar();
    await screen.findByText("2 cliente(s) encontrado(s).");
    expect(listarMock).toHaveBeenCalledWith(
      expect.objectContaining({ ativo: false }),
    );
  });

  it("deve filtrar clientes inadimplentes", async () => {
    await renderizarPagina();
    fireEvent.change(screen.getByLabelText("Adimplência"), {
      target: { value: "INADIMPLENTE" },
    });
    buscar();
    await screen.findByText("2 cliente(s) encontrado(s).");
    expect(
      within(obterTabela()).queryByText("Aurora Produções LTDA"),
    ).not.toBeInTheDocument();
  });

  it("deve combinar situação cadastral e adimplência", async () => {
    await renderizarPagina();
    fireEvent.change(screen.getByLabelText("Situação cadastral"), {
      target: { value: "ativos" },
    });
    fireEvent.change(screen.getByLabelText("Adimplência"), {
      target: { value: "INADIMPLENTE" },
    });
    buscar();
    await screen.findByText("1 cliente(s) encontrado(s).");
    expect(
      within(obterTabela()).getByText("Atlas Transportes LTDA"),
    ).toBeInTheDocument();
    expect(
      within(obterTabela()).queryByText("Prime Engenharia LTDA"),
    ).not.toBeInTheDocument();
  });

  it("deve limpar os filtros aplicados", async () => {
    await renderizarPagina();
    fireEvent.change(screen.getByLabelText("Razão social"), {
      target: { value: "Atlas" },
    });
    buscar();
    await screen.findByText("1 cliente(s) encontrado(s).");
    fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(
      await screen.findByText("Aurora Produções LTDA"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Razão social")).toHaveValue("");
  });

  it("deve apresentar mensagem quando nenhum cliente corresponder aos filtros", async () => {
    await renderizarPagina();
    fireEvent.change(screen.getByLabelText("Razão social"), {
      target: { value: "Empresa inexistente" },
    });
    buscar();
    expect(
      await screen.findByText("Nenhum cliente corresponde aos filtros."),
    ).toBeInTheDocument();
  });
});

// ==================================================
// PAGINAÇÃO
// ==================================================

describe("ClientesPage — paginação", () => {
  beforeEach(() => {
    clientes = Array.from({ length: 45 }, (_, indice) => ({
      ...CLIENTE_BASE,
      id: indice + 1,
      razaoSocial: `Empresa ${String(indice + 1).padStart(3, "0")}`,
    }));
  });

  it("deve apresentar 20 registros por página inicialmente", async () => {
    const tabela = await renderizarPagina();
    expect(within(tabela).getAllByRole("row")).toHaveLength(21);
    expect(
      screen.getByText("Exibindo 1–20 de 45 registros"),
    ).toBeInTheDocument();
  });

  it("deve consultar a próxima página", async () => {
    await renderizarPagina();
    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));
    expect(await screen.findByText("Empresa 021")).toBeInTheDocument();
    expect(
      screen.getByText("Exibindo 21–40 de 45 registros"),
    ).toBeInTheDocument();
    expect(listarMock).toHaveBeenCalledWith(
      expect.objectContaining({ pagina: 1, tamanho: 20 }),
    );
  });

  it("deve alterar o tamanho e retornar à primeira página", async () => {
    await renderizarPagina();
    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));
    await screen.findByText("Empresa 021");
    fireEvent.change(screen.getByLabelText("Registros por página"), {
      target: { value: "10" },
    });
    expect(await screen.findByText("Empresa 001")).toBeInTheDocument();
    expect(
      screen.getByText("Exibindo 1–10 de 45 registros"),
    ).toBeInTheDocument();
  });

  it("deve retornar à primeira página ao aplicar um filtro", async () => {
    await renderizarPagina();
    fireEvent.click(screen.getByRole("button", { name: "Próxima página" }));
    await screen.findByText("Empresa 021");
    fireEvent.change(screen.getByLabelText("Razão social"), {
      target: { value: "Empresa 001" },
    });
    buscar();
    await screen.findByText("1 cliente(s) encontrado(s).");
    expect(listarMock).toHaveBeenCalledWith(
      expect.objectContaining({ pagina: 0, razaoSocial: "Empresa 001" }),
    );
  });
});

// ==================================================
// CADASTRO
// ==================================================

describe("ClientesPage — cadastro", () => {
  it("deve abrir o modal de cadastro", async () => {
    await renderizarPagina();
    const modal = await abrirCadastro();
    expect(
      within(modal).getByRole("group", { name: "Dados empresariais" }),
    ).toBeInTheDocument();
  });

  it("deve fechar o cadastro sem enviar dados", async () => {
    await renderizarPagina();
    const modal = await abrirCadastro();
    fireEvent.click(within(modal).getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(criarMock).not.toHaveBeenCalled();
  });

  it("deve cadastrar cliente e atualizar a listagem e os indicadores", async () => {
    clientes = clientes.filter((cliente) => cliente.id !== 4);
    await renderizarPagina();
    await waitFor(() => {
      verificarIndicador("Total de clientes", 3);
    });
    const modal = await abrirCadastro();
    preencherCadastro(modal);
    fireEvent.click(
      within(modal).getByRole("button", { name: "Cadastrar cliente" }),
    );

    await waitFor(() => {
      expect(criarMock).toHaveBeenCalledTimes(1);
    });

    expect(criarMock).toHaveBeenCalledWith(
      expect.objectContaining({
        razaoSocial: "Solaris Energia LTDA",
        cnpj: "11444777000161",
      }),
    );

    expect(
      await screen.findByText(
        'Cliente "Solaris Energia LTDA" cadastrado com sucesso.',
      ),
    ).toBeInTheDocument();

    expect(
      await screen.findByText("Solaris Energia LTDA", { exact: true }),
    ).toBeInTheDocument();

    await waitFor(() => {
      verificarIndicador("Total de clientes", 4);
      verificarIndicador("Clientes ativos", 3);
    });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("deve manter o formulário aberto após erro de cadastro", async () => {
    criarMock.mockRejectedValueOnce(
      new Error("Já existe um cliente cadastrado com o CNPJ informado."),
    );
    await renderizarPagina();
    const modal = await abrirCadastro();
    preencherCadastro(modal);
    fireEvent.click(
      within(modal).getByRole("button", { name: "Cadastrar cliente" }),
    );

    expect(
      await within(modal).findByText(
        "Já existe um cliente cadastrado com o CNPJ informado.",
      ),
    ).toBeInTheDocument();

    expect(within(modal).getByLabelText(/^Razão social/)).toHaveValue(
      "Solaris Energia LTDA",
    );
  });

  it("deve bloquear o fechamento enquanto o cadastro estiver pendente", async () => {
    let concluir!: (cliente: Cliente) => void;
    criarMock.mockReturnValueOnce(
      new Promise<Cliente>((resolve) => {
        concluir = resolve;
      }),
    );
    await renderizarPagina();
    const modal = await abrirCadastro();
    preencherCadastro(modal);
    fireEvent.click(
      within(modal).getByRole("button", { name: "Cadastrar cliente" }),
    );

    await waitFor(() => {
      expect(
        within(modal).getByRole("button", { name: "Fechar modal" }),
      ).toBeDisabled();
    });

    await act(async () => {
      concluir({
        ...CLIENTE_BASE,
        id: 99,
        razaoSocial: "Solaris Energia LTDA",
      });
    });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

// ==================================================
// DETALHES E STATUS
// ==================================================

describe("ClientesPage — detalhes", () => {
  it("deve registrar inadimplência manual com justificativa", async () => {
    await renderizarPagina();
    const detalhes = await abrirDetalhes("Aurora Produções LTDA");

    fireEvent.click(
      within(detalhes).getByRole("button", {
        name: "Registrar inadimplência manual",
      }),
    );

    preencherCampo(detalhes, /^Justificativa/, "Débito não regularizado.");
    fireEvent.click(
      within(detalhes).getByRole("button", { name: "Confirmar inadimplência" }),
    );

    expect(
      await screen.findByText("Inadimplência manual registrada."),
    ).toBeInTheDocument();

    expect(inadimplenciaMock).toHaveBeenCalledWith(
      1,
      "Débito não regularizado.",
    );

    await waitFor(() => {
      verificarIndicador("Inadimplentes", 3);
    });
  });

  it("deve exigir justificativa antes de registrar inadimplência", async () => {
    await renderizarPagina();
    const detalhes = await abrirDetalhes("Aurora Produções LTDA");

    fireEvent.click(
      within(detalhes).getByRole("button", {
        name: "Registrar inadimplência manual",
      }),
    );
    fireEvent.click(
      within(detalhes).getByRole("button", { name: "Confirmar inadimplência" }),
    );

    expect(
      await within(detalhes).findByText("Informe a justificativa."),
    ).toBeInTheDocument();

    expect(inadimplenciaMock).not.toHaveBeenCalled();
  });

  it("não deve oferecer inadimplência manual para ATENDENTE", async () => {
    estadoAuth.perfil = "ATENDENTE";
    await renderizarPagina();
    const detalhes = await abrirDetalhes("Aurora Produções LTDA");

    expect(
      within(detalhes).queryByRole("button", {
        name: "Registrar inadimplência manual",
      }),
    ).not.toBeInTheDocument();
  });

  it("deve inativar um cliente ativo após confirmação", async () => {
    await renderizarPagina();
    const detalhes = await abrirDetalhes("Aurora Produções LTDA");

    fireEvent.click(
      within(detalhes).getByRole("button", { name: "Inativar cliente" }),
    );
    fireEvent.click(
      within(detalhes).getByRole("button", { name: "Confirmar" }),
    );

    expect(
      await screen.findByText('Cliente "Aurora Produções LTDA" inativado.'),
    ).toBeInTheDocument();
    expect(inativarMock).toHaveBeenCalledWith(1);

    await waitFor(() => {
      verificarIndicador("Clientes ativos", 1);
      verificarIndicador("Clientes inativos", 3);
    });
  });

  it("deve reativar um cliente inativo após confirmação", async () => {
    await renderizarPagina();
    const detalhes = await abrirDetalhes("Horizonte Festivais LTDA");

    fireEvent.click(
      within(detalhes).getByRole("button", { name: "Reativar cliente" }),
    );
    fireEvent.click(
      within(detalhes).getByRole("button", { name: "Confirmar" }),
    );

    expect(
      await screen.findByText('Cliente "Horizonte Festivais LTDA" reativado.'),
    ).toBeInTheDocument();
    expect(reativarMock).toHaveBeenCalledWith(3);

    await waitFor(() => {
      verificarIndicador("Clientes ativos", 3);
      verificarIndicador("Clientes inativos", 1);
    });
  });

  it("não deve oferecer inativação para ATENDENTE", async () => {
    estadoAuth.perfil = "ATENDENTE";
    await renderizarPagina();
    const detalhes = await abrirDetalhes("Aurora Produções LTDA");

    expect(
      within(detalhes).queryByRole("button", { name: "Inativar cliente" }),
    ).not.toBeInTheDocument();
  });

  it("deve editar um cliente e atualizar a listagem", async () => {
    await renderizarPagina();
    const detalhes = await abrirDetalhes("Aurora Produções LTDA");
    fireEvent.click(
      within(detalhes).getByRole("button", { name: "Editar cliente" }),
    );

    const modal = await screen.findByRole("dialog", { name: "Editar cliente" });
    expect(within(modal).getByLabelText(/^CNPJ/)).toHaveAttribute("readonly");

    preencherCampo(modal, /^Razão social/, "Aurora Eventos LTDA");
    fireEvent.click(
      within(modal).getByRole("button", { name: "Salvar alterações" }),
    );

    expect(
      await screen.findByText(
        'Cliente "Aurora Eventos LTDA" atualizado com sucesso.',
      ),
    ).toBeInTheDocument();
    expect(atualizarMock).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ razaoSocial: "Aurora Eventos LTDA" }),
    );
  });

  it("deve consultar os detalhes utilizando o ID correto", async () => {
    await renderizarPagina();
    const modal = await abrirDetalhes("Atlas Transportes LTDA");
    expect(buscarMock).toHaveBeenCalledWith(2);
    expect(
      within(modal).getByRole("heading", { name: "Atlas Transportes LTDA" }),
    ).toBeInTheDocument();
    expect(within(modal).getByText("contato@atlas.test")).toBeInTheDocument();
  });

  it("deve apresentar os dados de endereço e contato", async () => {
    await renderizarPagina();
    const modal = await abrirDetalhes("Aurora Produções LTDA");
    expect(within(modal).getByText("Rua de Teste")).toBeInTheDocument();
    expect(within(modal).getByText("49000-000")).toBeInTheDocument();
    expect(
      within(modal).getByText("Representante de Teste"),
    ).toBeInTheDocument();
  });

  it("deve apresentar a situação de um cliente anonimizado", async () => {
    await renderizarPagina();
    const modal = await abrirDetalhes("Prime Engenharia LTDA");
    expect(
      within(modal).getAllByText("Anonimizado", { exact: true }).length,
    ).toBeGreaterThan(0);
    expect(within(modal).queryByText("529.982.247-25")).not.toBeInTheDocument();
  });

  it("deve fechar o modal de detalhes", async () => {
    await renderizarPagina();
    const modal = await abrirDetalhes("Aurora Produções LTDA");
    fireEvent.click(
      within(modal).getByRole("button", { name: "Fechar detalhes" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("deve permitir tentar novamente após falha na consulta individual", async () => {
    buscarMock.mockRejectedValueOnce(new Error("Falha ao consultar detalhes."));
    await renderizarPagina();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Ver detalhes de Aurora Produções LTDA",
      }),
    );
    const modal = await screen.findByRole("dialog");
    expect(
      await within(modal).findByText("Falha ao consultar detalhes."),
    ).toBeInTheDocument();
    fireEvent.click(
      within(modal).getByRole("button", { name: "Tentar novamente" }),
    );
    expect(
      await within(modal).findByRole("heading", { name: "Dados empresariais" }),
    ).toBeInTheDocument();
    expect(buscarMock).toHaveBeenCalledTimes(2);
  });
});

// ==================================================
// RECONSIDERAÇÃO
// ==================================================

describe("ClientesPage — reconsideração", () => {
  it("deve aprovar reconsideração e atualizar a adimplência", async () => {
    await renderizarPagina();
    const modal = await abrirReconsideracao();
    preencherReconsideracao(modal, "APROVADA");
    enviarReconsideracao(modal);

    expect(
      await screen.findByText(
        "Reconsideração aprovada. Cliente adimplente. Novo ciclo: 2.",
      ),
    ).toBeInTheDocument();

    expect(reconsiderarMock).toHaveBeenCalledWith(2, {
      decisao: "APROVADA",
      justificativa: "Decisão tomada em reunião gerencial.",
    });

    await waitFor(() => {
      const linha = within(obterTabela()).getByRole("row", {
        name: /Atlas Transportes LTDA/,
      });
      expect(
        within(linha).getByText("Adimplente", { exact: true }),
      ).toBeInTheDocument();
      verificarIndicador("Adimplentes", 3);
      verificarIndicador("Ativos inadimplentes", 0);
    });
  });

  it("deve rejeitar reconsideração e preservar a inadimplência", async () => {
    await renderizarPagina();
    const modal = await abrirReconsideracao();
    preencherReconsideracao(modal, "REJEITADA");
    enviarReconsideracao(modal);

    expect(
      await screen.findByText(
        "Reconsideração rejeitada e registrada. O cliente permanece inadimplente.",
      ),
    ).toBeInTheDocument();

    await waitFor(() => {
      const linha = within(obterTabela()).getByRole("row", {
        name: /Atlas Transportes LTDA/,
      });
      expect(
        within(linha).getByText("Inadimplente", { exact: true }),
      ).toBeInTheDocument();
      verificarIndicador("Inadimplentes", 2);
    });
  });

  it("deve impedir reconsideração de cliente adimplente", async () => {
    await renderizarPagina();
    const modal = await abrirDetalhes("Aurora Produções LTDA");
    expect(
      within(modal).queryByRole("button", { name: "Registrar reconsideração" }),
    ).not.toBeInTheDocument();
    expect(reconsiderarMock).not.toHaveBeenCalled();
  });

  it("deve impedir reconsideração de cliente inativo", async () => {
    await renderizarPagina();
    const modal = await abrirDetalhes("Prime Engenharia LTDA");
    expect(
      within(modal).getByText(
        "Clientes inativos não podem passar por reconsideração.",
      ),
    ).toBeInTheDocument();
    expect(
      within(modal).queryByRole("button", { name: "Registrar reconsideração" }),
    ).not.toBeInTheDocument();
  });

  it("deve cancelar reconsideração e retornar aos detalhes", async () => {
    await renderizarPagina();
    const modal = await abrirReconsideracao();
    fireEvent.click(within(modal).getByRole("button", { name: "Cancelar" }));
    expect(
      await screen.findByRole("dialog", { name: "Detalhes do cliente" }),
    ).toBeInTheDocument();
    expect(reconsiderarMock).not.toHaveBeenCalled();
  });

  it("deve manter o formulário aberto quando a API rejeitar a decisão", async () => {
    reconsiderarMock.mockRejectedValueOnce(
      new Error("Não foi possível registrar a reconsideração."),
    );
    await renderizarPagina();
    const modal = await abrirReconsideracao();
    preencherReconsideracao(modal, "APROVADA");
    enviarReconsideracao(modal);

    expect(
      await within(modal).findByText(
        "Não foi possível registrar a reconsideração.",
      ),
    ).toBeInTheDocument();
    expect(within(modal).getByLabelText(/^Justificativa/)).toHaveValue(
      "Decisão tomada em reunião gerencial.",
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("deve remover o cliente do filtro de inadimplentes após aprovação", async () => {
    await renderizarPagina();
    fireEvent.change(screen.getByLabelText("Adimplência"), {
      target: { value: "INADIMPLENTE" },
    });
    buscar();
    await screen.findByText("2 cliente(s) encontrado(s).");

    const modal = await abrirReconsideracao();
    preencherReconsideracao(modal, "APROVADA");
    enviarReconsideracao(modal);

    await screen.findByText("1 cliente(s) encontrado(s).");
    expect(
      within(obterTabela()).queryByText("Atlas Transportes LTDA"),
    ).not.toBeInTheDocument();
    expect(
      within(obterTabela()).getByText("Prime Engenharia LTDA"),
    ).toBeInTheDocument();
  });
});

// ==================================================
// PERMISSÕES DA PÁGINA
// ==================================================

describe("ClientesPage — permissões", () => {
  it.each(["GERENTE", "ATENDENTE"] as Perfil[])(
    "deve permitir cadastro para %s",
    async (perfil) => {
      estadoAuth.perfil = perfil;
      await renderizarPagina();
      expect(
        screen.getByRole("button", { name: "Novo cliente" }),
      ).toBeInTheDocument();
    },
  );

  it.each(["FINANCEIRO", "ESTOQUISTA", "TECNICO"] as Perfil[])(
    "não deve apresentar cadastro para %s",
    async (perfil) => {
      estadoAuth.perfil = perfil;
      await renderizarPagina();
      expect(
        screen.queryByRole("button", { name: "Novo cliente" }),
      ).not.toBeInTheDocument();
    },
  );

  it.each(["ATENDENTE", "FINANCEIRO", "ESTOQUISTA", "TECNICO"] as Perfil[])(
    "não deve permitir reconsideração para %s",
    async (perfil) => {
      estadoAuth.perfil = perfil;
      await renderizarPagina();
      const modal = await abrirDetalhes("Atlas Transportes LTDA");
      expect(
        within(modal).queryByRole("button", {
          name: "Registrar reconsideração",
        }),
      ).not.toBeInTheDocument();
    },
  );
});

// ==================================================
// ERROS E RECUPERAÇÃO
// ==================================================

describe("ClientesPage — resiliência", () => {
  it("deve apresentar falha de listagem e permitir nova tentativa", async () => {
    listarMock.mockImplementation(async (filtros) => {
      if (filtros?.tamanho === 20) {
        throw new Error("Falha ao carregar clientes.");
      }
      return criarPaginaClientes(clientes, filtros);
    });

    render(<ClientesPage />);

    expect(
      await screen.findByText("Falha ao carregar clientes.", { exact: true }),
    ).toBeInTheDocument();

    listarMock.mockImplementation(async (filtros) =>
      criarPaginaClientes(clientes, filtros),
    );

    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(
      await screen.findByRole("table", { name: "Clientes cadastrados" }),
    ).toBeInTheDocument();
  });

  it("deve manter a listagem disponível quando os indicadores falharem", async () => {
    indicadoresMock.mockRejectedValueOnce(new Error("Falha nos indicadores."));

    await renderizarPagina();

    expect(
      await screen.findByText(/Não foi possível carregar os indicadores/),
    ).toBeInTheDocument();

    expect(
      within(obterTabela()).getByText("Aurora Produções LTDA"),
    ).toBeInTheDocument();
    verificarIndicador("Total de clientes", "—");
  });

  it("deve recuperar os indicadores sem perder a listagem", async () => {
    indicadoresMock.mockRejectedValueOnce(new Error("Falha nos indicadores."));

    await renderizarPagina();
    await screen.findByText(/Não foi possível carregar os indicadores/);

    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

    await waitFor(() => {
      verificarIndicador("Total de clientes", 4);
    });

    expect(
      within(obterTabela()).getByText("Aurora Produções LTDA"),
    ).toBeInTheDocument();
  });
});

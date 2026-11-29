import { useCallback, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useAuth } from "../../acesso/auth/useAuth";
import { Indicador } from "../../../shared/components/Indicador";
import { Notificacao } from "../../../shared/components/Notificacao";
import { Paginacao } from "../../../shared/components/Paginacao";
import { Modal } from "../../../shared/components/Modal";
import { NovoClienteForm } from "../components/NovoClienteForm";
import { TabelaClientes } from "../components/TabelaClientes";
import { DetalhesClienteModal } from "../components/DetalhesClienteModal";
import { useClientes } from "../hooks/useClientes";
import { useIndicadoresClientes } from "../hooks/useIndicadoresClientes";
import {
  criarCliente,
  atualizarCliente,
  inativarCliente,
  reativarCliente,
  registrarInadimplenciaManual,
} from "../api/clienteApi";
import { formatarCnpj, somenteDigitos } from "../utils/documentos";
import type {
  FiltrosClientes,
  NovoCliente,
  StatusAdimplencia,
  Reconsideracao,
  Cliente,
} from "../types";
import "./ClientesPage.css";

interface FiltrosFormulario {
  razaoSocial: string;
  cnpj: string;
  situacao: "todos" | "ativos" | "inativos";
  adimplencia: "" | StatusAdimplencia;
}

interface Mensagem {
  texto: string;
  tipo: "sucesso" | "erro" | "aviso";
}

const FILTROS_INICIAIS: FiltrosFormulario = {
  razaoSocial: "",
  cnpj: "",
  situacao: "todos",
  adimplencia: "",
};

const TAMANHO_PADRAO = 20;

export function ClientesPage() {
  const { sessao } = useAuth();

  const podeCadastrar =
    sessao?.perfil === "GERENTE" || sessao?.perfil === "ATENDENTE";

  const podeReconsiderar = sessao?.perfil === "GERENTE";
  const podeAlterarSituacao = sessao?.perfil === "GERENTE";

  // ==================================================
  // ESTADOS DA INTERFACE
  // ==================================================
  const [filtrosFormulario, setFiltrosFormulario] =
    useState<FiltrosFormulario>(FILTROS_INICIAIS);

  const [filtrosAplicados, setFiltrosAplicados] =
    useState<FiltrosFormulario>(FILTROS_INICIAIS);

  const [pagina, setPagina] = useState(0);
  const [tamanho, setTamanho] = useState(TAMANHO_PADRAO);
  const [cadastroAberto, setCadastroAberto] = useState(false);
  const [clienteEmEdicao, setClienteEmEdicao] = useState<Cliente | null>(null);
  const [clienteSelecionadoId, setClienteSelecionadoId] = useState<
    number | null
  >(null);
  const [salvando, setSalvando] = useState(false);
  const cadastroEmAndamento = useRef(false);
  const [notificacao, setNotificacao] = useState<Mensagem | null>(null);

  // ==================================================
  // CONSULTAS
  // ==================================================
  const filtros: FiltrosClientes = {
    razaoSocial: filtrosAplicados.razaoSocial.trim() || undefined,
    cnpj: somenteDigitos(filtrosAplicados.cnpj) || undefined,
    ativo:
      filtrosAplicados.situacao === "todos"
        ? undefined
        : filtrosAplicados.situacao === "ativos",
    statusAdimplencia: filtrosAplicados.adimplencia || undefined,
    pagina,
    tamanho,
    ordenarPor: "razaoSocial",
    direcao: "asc",
  };

  const consultaClientes = useClientes(filtros);
  const consultaIndicadores = useIndicadoresClientes();
  const indicadores = consultaIndicadores.dados;

  const possuiFiltros = Boolean(
    filtros.razaoSocial ||
    filtros.cnpj ||
    filtros.ativo !== undefined ||
    filtros.statusAdimplencia,
  );

  const possuiFiltrosFormulario = Boolean(
    filtrosFormulario.razaoSocial ||
    filtrosFormulario.cnpj ||
    filtrosFormulario.situacao !== "todos" ||
    filtrosFormulario.adimplencia,
  );

  const indicadoresDisponiveis =
    indicadores !== null &&
    !consultaIndicadores.carregando &&
    !consultaIndicadores.erro;

  // ==================================================
  // NOTIFICAÇÕES
  // ==================================================
  const fecharNotificacao = useCallback(() => {
    setNotificacao(null);
  }, []);

  function notificar(texto: string, tipo: Mensagem["tipo"] = "sucesso") {
    setNotificacao({
      texto,
      tipo,
    });
  }

  // ==================================================
  // FILTROS E PAGINAÇÃO
  // ==================================================
  function atualizarFiltro<K extends keyof FiltrosFormulario>(
    campo: K,
    valor: FiltrosFormulario[K],
  ) {
    setFiltrosFormulario((atual) => ({
      ...atual,
      [campo]: valor,
    }));
  }

  function aplicarFiltros(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPagina(0);
    setFiltrosAplicados({
      ...filtrosFormulario,
    });
  }

  function limparFiltros() {
    setFiltrosFormulario(FILTROS_INICIAIS);
    setFiltrosAplicados(FILTROS_INICIAIS);
    setPagina(0);
  }

  function mudarPagina(novaPagina: number) {
    if (novaPagina < 0 || novaPagina >= consultaClientes.totalPaginas) {
      return;
    }
    setPagina(novaPagina);
  }

  function mudarTamanho(novoTamanho: number) {
    setTamanho(novoTamanho);
    setPagina(0);
  }

  function atualizarConsultas() {
    consultaClientes.recarregar();
    consultaIndicadores.recarregar();
  }

  // ==================================================
  // CADASTRO E EDIÇÃO
  // ==================================================
  function abrirCadastro() {
    if (!podeCadastrar) return;
    setNotificacao(null);
    setCadastroAberto(true);
  }

  function fecharCadastro() {
    if (cadastroEmAndamento.current) return;
    setCadastroAberto(false);
  }

  async function salvarCliente(dados: NovoCliente) {
    if (!podeCadastrar) {
      throw new Error("Seu perfil não permite cadastrar clientes.");
    }
    if (cadastroEmAndamento.current) return;

    cadastroEmAndamento.current = true;
    setSalvando(true);

    try {
      const cliente = await criarCliente(dados);
      setCadastroAberto(false);
      limparFiltros();
      notificar(`Cliente "${cliente.razaoSocial}" cadastrado com sucesso.`);
      atualizarConsultas();
    } finally {
      cadastroEmAndamento.current = false;
      setSalvando(false);
    }
  }

  async function salvarEdicao(dados: NovoCliente) {
    if (cadastroEmAndamento.current || clienteEmEdicao === null) return;

    cadastroEmAndamento.current = true;
    setSalvando(true);

    try {
      const atualizado = await atualizarCliente(clienteEmEdicao.id, dados);
      setClienteEmEdicao(null);
      notificar(`Cliente "${atualizado.razaoSocial}" atualizado com sucesso.`);
      atualizarConsultas();
    } finally {
      cadastroEmAndamento.current = false;
      setSalvando(false);
    }
  }

  async function executarInativacao(clienteId: number) {
    if (!podeAlterarSituacao) {
      throw new Error("Seu perfil não permite inativar clientes.");
    }

    const cliente = await inativarCliente(clienteId);
    fecharDetalhes();
    notificar(`Cliente "${cliente.razaoSocial}" inativado.`);
    atualizarConsultas();
  }

  async function executarReativacao(clienteId: number) {
    if (!podeAlterarSituacao) {
      throw new Error("Seu perfil não permite reativar clientes.");
    }

    const cliente = await reativarCliente(clienteId);
    fecharDetalhes();
    notificar(`Cliente "${cliente.razaoSocial}" reativado.`);
    atualizarConsultas();
  }

  async function executarInadimplenciaManual(
    clienteId: number,
    justificativa: string,
  ) {
    if (!podeAlterarSituacao) {
      throw new Error("Seu perfil não permite registrar inadimplência.");
    }

    await registrarInadimplenciaManual(clienteId, justificativa);
    fecharDetalhes();
    notificar("Inadimplência manual registrada.");
    atualizarConsultas();
  }

  // ==================================================
  // DETALHES E RECONSIDERAÇÃO
  // ==================================================
  function abrirDetalhes(clienteId: number) {
    setNotificacao(null);
    setClienteSelecionadoId(clienteId);
  }

  function fecharDetalhes() {
    setClienteSelecionadoId(null);
  }

  function reconsideracaoRegistrada(resultado: Reconsideracao) {
    fecharDetalhes();

    if (resultado.decisao === "APROVADA") {
      notificar(
        `Reconsideração aprovada. Cliente adimplente. Novo ciclo: ${resultado.cicloAtual}.`,
        "sucesso",
      );
    } else {
      notificar(
        "Reconsideração rejeitada e registrada. O cliente permanece inadimplente.",
        "aviso",
      );
    }

    setPagina(0);
    atualizarConsultas();
  }

  // ==================================================
  // INTERFACE
  // ==================================================
  return (
    <main className="clientes">
      {notificacao && (
        <Notificacao
          mensagem={notificacao.texto}
          tipo={notificacao.tipo}
          duracao={notificacao.tipo === "sucesso" ? 4500 : 8000}
          aoFechar={fecharNotificacao}
        />
      )}

      <header className="clientes__cabecalho cabecalho-marca">
        <div>
          <h1>Clientes</h1>
          <p>
            Gerencie os clientes e acompanhe sua situação cadastral e
            contratual.
          </p>
        </div>

        {podeCadastrar && (
          <button
            type="button"
            aria-haspopup="dialog"
            disabled={salvando}
            onClick={abrirCadastro}
          >
            Novo cliente
          </button>
        )}
      </header>

      {/* INDICADORES */}
      <section
        className="ziploc-indicadores"
        aria-label="Indicadores de clientes"
        aria-busy={consultaIndicadores.carregando}
      >
        <Indicador
          titulo="Total de clientes"
          valor={indicadoresDisponiveis ? indicadores.total : "—"}
          descricao="Pessoas jurídicas cadastradas"
        />
        <Indicador
          titulo="Clientes ativos"
          valor={indicadoresDisponiveis ? indicadores.ativos : "—"}
          descricao="Ativos administrativamente"
          variante="info"
        />
        <Indicador
          titulo="Clientes inativos"
          valor={indicadoresDisponiveis ? indicadores.inativos : "—"}
          descricao="Inativados administrativamente"
          variante="perigo"
        />
        <Indicador
          titulo="Anonimizados"
          valor={
            indicadoresDisponiveis ? (indicadores.anonimizados ?? "—") : "—"
          }
          descricao={
            indicadoresDisponiveis && indicadores.anonimizados === null
              ? "Total não disponibilizado pela API"
              : "Dados pessoais anonimizados"
          }
          variante="padrao"
        />
        <Indicador
          titulo="Adimplentes"
          valor={indicadoresDisponiveis ? indicadores.adimplentes : "—"}
          descricao="Classificados como adimplentes"
          variante="sucesso"
        />
        <Indicador
          titulo="Inadimplentes"
          valor={indicadoresDisponiveis ? indicadores.inadimplentes : "—"}
          descricao="Classificados como inadimplentes"
          variante="perigo"
        />
        <Indicador
          titulo="Ativos adimplentes"
          valor={indicadoresDisponiveis ? indicadores.ativosAdimplentes : "—"}
          descricao="Ativos e adimplentes"
          variante="sucesso"
        />
        <Indicador
          titulo="Ativos inadimplentes"
          valor={indicadoresDisponiveis ? indicadores.ativosInadimplentes : "—"}
          descricao="Ativos com restrição de adimplência"
          variante="aviso"
        />
      </section>

      {consultaIndicadores.erro && (
        <section className="clientes__erro">
          <p role="alert">
            Não foi possível carregar os indicadores: {consultaIndicadores.erro}
          </p>
          <button type="button" onClick={consultaIndicadores.recarregar}>
            Tentar novamente
          </button>
        </section>
      )}

      {/* LISTAGEM */}
      <section className="clientes__painel" aria-labelledby="titulo-clientes">
        <div className="clientes__painel-cabecalho">
          <div>
            <h2 id="titulo-clientes">Clientes cadastrados</h2>
            <p>
              Consulte os dados empresariais e acompanhe a situação dos
              clientes.
            </p>
          </div>
          <button
            type="button"
            className="clientes__botao-secundario"
            disabled={
              consultaClientes.carregando || consultaIndicadores.carregando
            }
            onClick={atualizarConsultas}
          >
            Atualizar
          </button>
        </div>

        {/* FILTROS */}
        <form
          className="clientes__filtros"
          aria-label="Filtros de clientes"
          onSubmit={aplicarFiltros}
        >
          <label>
            Razão social
            <input
              type="search"
              placeholder="Buscar empresa"
              maxLength={200}
              value={filtrosFormulario.razaoSocial}
              onChange={(event) =>
                atualizarFiltro("razaoSocial", event.target.value)
              }
            />
          </label>
          <label>
            CNPJ
            <input
              type="search"
              inputMode="numeric"
              placeholder="Buscar CNPJ"
              maxLength={18}
              value={filtrosFormulario.cnpj}
              onChange={(event) =>
                atualizarFiltro("cnpj", formatarCnpj(event.target.value))
              }
            />
          </label>
          <label>
            Situação cadastral
            <select
              value={filtrosFormulario.situacao}
              onChange={(event) =>
                atualizarFiltro(
                  "situacao",
                  event.target.value as FiltrosFormulario["situacao"],
                )
              }
            >
              <option value="todos">Todas</option>
              <option value="ativos">Ativos</option>
              <option value="inativos">Inativos</option>
            </select>
          </label>
          <label>
            Adimplência
            <select
              value={filtrosFormulario.adimplencia}
              onChange={(event) =>
                atualizarFiltro(
                  "adimplencia",
                  event.target.value as FiltrosFormulario["adimplencia"],
                )
              }
            >
              <option value="">Todas</option>
              <option value="ADIMPLENTE">Adimplentes</option>
              <option value="INADIMPLENTE">Inadimplentes</option>
            </select>
          </label>
          <div className="clientes__filtros-acoes">
            <button type="submit" disabled={consultaClientes.carregando}>
              Buscar
            </button>
            {(possuiFiltros || possuiFiltrosFormulario) && (
              <button
                type="button"
                className="clientes__botao-secundario"
                onClick={limparFiltros}
              >
                Limpar filtros
              </button>
            )}
          </div>
        </form>

        {/* RESULTADOS */}
        {consultaClientes.carregando ? (
          <div className="clientes__carregamento">
            <span className="clientes__spinner" aria-hidden="true" />
            <p role="status">Carregando clientes...</p>
          </div>
        ) : consultaClientes.erro ? (
          <div className="clientes__erro">
            <p role="alert">{consultaClientes.erro}</p>
            <button type="button" onClick={consultaClientes.recarregar}>
              Tentar novamente
            </button>
          </div>
        ) : (
          <>
            {possuiFiltros && (
              <p className="clientes__resultado" role="status">
                {consultaClientes.totalClientes} cliente(s) encontrado(s).
              </p>
            )}
            <TabelaClientes
              clientes={consultaClientes.clientes}
              possuiFiltros={possuiFiltros}
              aoVisualizar={abrirDetalhes}
            />
            <Paginacao
              pagina={consultaClientes.pagina}
              tamanho={consultaClientes.tamanho}
              totalRegistros={consultaClientes.totalClientes}
              totalPaginas={consultaClientes.totalPaginas}
              carregando={consultaClientes.carregando}
              aoMudarPagina={mudarPagina}
              aoMudarTamanho={mudarTamanho}
            />
          </>
        )}
      </section>

      {/* MODAL DE CADASTRO */}
      {podeCadastrar && cadastroAberto && (
        <Modal
          titulo="Novo cliente"
          descricao="Cadastre uma pessoa jurídica para realizar locações."
          tamanho="grande"
          bloqueado={salvando}
          aoFechar={fecharCadastro}
        >
          <NovoClienteForm
            aoSalvar={salvarCliente}
            aoCancelar={fecharCadastro}
          />
        </Modal>
      )}

      {/* MODAL DE EDIÇÃO */}
      {podeCadastrar && clienteEmEdicao !== null && (
        <Modal
          titulo="Editar cliente"
          descricao="Atualize os dados cadastrais. O CNPJ não pode ser alterado."
          tamanho="grande"
          bloqueado={salvando}
          aoFechar={() => setClienteEmEdicao(null)}
        >
          <NovoClienteForm
            key={clienteEmEdicao.id}
            clienteInicial={clienteEmEdicao}
            aoSalvar={salvarEdicao}
            aoCancelar={() => setClienteEmEdicao(null)}
          />
        </Modal>
      )}

      {/* MODAL DE DETALHES */}
      {clienteSelecionadoId !== null && (
        <DetalhesClienteModal
          key={clienteSelecionadoId}
          clienteId={clienteSelecionadoId}
          podeReconsiderar={podeReconsiderar}
          podeEditar={podeCadastrar}
          podeAlterarSituacao={podeAlterarSituacao}
          aoInativar={executarInativacao}
          aoReativar={executarReativacao}
          aoRegistrarInadimplencia={executarInadimplenciaManual}
          aoEditar={(cliente) => {
            fecharDetalhes();
            setClienteEmEdicao(cliente);
          }}
          aoFechar={fecharDetalhes}
          aoReconsiderar={reconsideracaoRegistrada}
        />
      )}
    </main>
  );
}

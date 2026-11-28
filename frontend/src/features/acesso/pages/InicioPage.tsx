import { useAuth } from "../auth/useAuth";

export function InicioPage() {
  const { sessao, sair } = useAuth();

  return (
    <main className="inicio">
      <header className="inicio__cabecalho cabecalho-marca">
        <div>
          <h1>ZipLoc</h1>

          <p>Sistema de Gestão de Locação de Equipamentos</p>
        </div>
      </header>

      <section className="inicio__painel">
        <h2>Bem-vindo ao ZipLoc</h2>

        <p>Você está logado como {sessao?.perfil}.</p>

        <p className="inicio__descricao">
          Utilize o menu lateral para acessar os módulos disponíveis para seu
          perfil.
        </p>

        <button type="button" onClick={sair}>
          Sair
        </button>
      </section>
    </main>
  );
}

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useLocation } from "react-router-dom";
import { z } from "zod";

import { ApiError } from "../../../shared/api/httpClient";
import { useAuth } from "../auth/useAuth";

import "./LoginPage.css";

const esquema = z.object({
  email: z.string().min(1, "Informe o e-mail").email("E-mail inválido"),

  senha: z.string().min(1, "Informe a senha"),
});

type Formulario = z.infer<typeof esquema>;

export function LoginPage() {
  const { sessao, entrar } = useAuth();
  const local = useLocation();

  const [erroGeral, setErroGeral] = useState<string | null>(null);

  const [mostrarSenha, setMostrarSenha] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Formulario>({
    resolver: zodResolver(esquema),
  });

  if (sessao) {
    const destino = (local.state as { de?: string } | null)?.de ?? "/";

    return <Navigate to={destino} replace />;
  }

  async function aoEnviar(dados: Formulario) {
    setErroGeral(null);

    try {
      await entrar(dados.email, dados.senha);
    } catch (e) {
      setErroGeral(
        e instanceof ApiError && e.status === 401
          ? "E-mail ou senha incorretos"
          : "Não foi possível entrar. Tente novamente.",
      );
    }
  }

  return (
    <main className="login">
      <section className="login__identidade" aria-label="ZipLoc">
        <div className="login__decoracao" aria-hidden="true" />

        <div className="login__marca">
          <span className="login__sobretitulo">
            Gestão inteligente de equipamentos
          </span>

          <img className="login__logo" src="/Logo.svg" alt="ZipLoc" />

          <p className="login__subtitulo">
            Sistema de Gestão de Locação de Equipamentos
          </p>

          <div className="login__divisor" aria-hidden="true" />

          <p className="login__slogan">Controle. Organização. Eficiência.</p>
        </div>
      </section>

      <section className="login__acesso">
        <div className="login__card">
          <span className="login__rotulo">Portal de acesso</span>

          <h1>Entrar no ZipLoc</h1>

          <p className="login__descricao">
            Informe suas credenciais para acessar o sistema.
          </p>

          <form
            onSubmit={handleSubmit(aoEnviar, () => setErroGeral(null))}
            noValidate
          >
            <label>
              E-mail
              <input
                type="email"
                autoComplete="username"
                placeholder="usuario@empresa.com"
                disabled={isSubmitting}
                aria-invalid={!!errors.email}
                {...register("email")}
              />
              {errors.email && (
                <span className="erro">{errors.email.message}</span>
              )}
            </label>

            <label>
              Senha
              <input
                type={mostrarSenha ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Digite sua senha"
                disabled={isSubmitting}
                aria-invalid={!!errors.senha}
                {...register("senha")}
              />
              {errors.senha && (
                <span className="erro">{errors.senha.message}</span>
              )}
            </label>

            <button
              type="button"
              className="login__mostrar-senha"
              aria-pressed={mostrarSenha}
              onClick={() => setMostrarSenha((anterior) => !anterior)}
            >
              {mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
            </button>

            {erroGeral && (
              <p className="erro login__erro-geral" role="alert">
                {erroGeral}
              </p>
            )}

            <button
              className="login__entrar"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Entrando..." : "Entrar"}
            </button>
          </form>

          <div className="login__rodape-card">
            Acesso restrito a usuários autorizados.
          </div>
        </div>
      </section>

      <footer className="login__rodape">
        ZipLoc — Sistema de Gestão de Locação de Equipamentos
      </footer>
    </main>
  );
}

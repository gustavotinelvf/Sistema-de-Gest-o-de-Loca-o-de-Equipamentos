import { useId, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useConsultaCep } from "../hooks/useConsultaCep";

import {
  novoClienteSchema,
  valoresIniciaisCliente,
  converterParaNovoCliente,
} from "../utils/clienteSchema";
import type { DadosFormularioCliente } from "../utils/clienteSchema";

import {
  formatarCnpj,
  formatarCpf,
  formatarCep,
  formatarTelefone,
} from "../utils/documentos";

import { UFS } from "../types";
import type { Cliente, NovoCliente } from "../types";

import "./NovoClienteForm.css";

interface NovoClienteFormProps {
  aoSalvar: (dados: NovoCliente) => Promise<void>;
  aoCancelar?: () => void;
  /** Quando informado, o formulário funciona em modo de edição. */
  clienteInicial?: Cliente;
}

const NOMES_UFS: Record<string, string> = {
  AC: "Acre",
  AL: "Alagoas",
  AP: "Amapá",
  AM: "Amazonas",
  BA: "Bahia",
  CE: "Ceará",
  DF: "Distrito Federal",
  ES: "Espírito Santo",
  GO: "Goiás",
  MA: "Maranhão",
  MT: "Mato Grosso",
  MS: "Mato Grosso do Sul",
  MG: "Minas Gerais",
  PA: "Pará",
  PB: "Paraíba",
  PR: "Paraná",
  PE: "Pernambuco",
  PI: "Piauí",
  RJ: "Rio de Janeiro",
  RN: "Rio Grande do Norte",
  RS: "Rio Grande do Sul",
  RO: "Rondônia",
  RR: "Roraima",
  SC: "Santa Catarina",
  SP: "São Paulo",
  SE: "Sergipe",
  TO: "Tocantins",
};

function ErroCampo({ mensagem, id }: { mensagem?: string; id: string }) {
  if (!mensagem) {
    return null;
  }

  return (
    <span id={id} className="cliente-form__erro-campo" role="alert">
      {mensagem}
    </span>
  );
}

function valoresDoCliente(cliente: Cliente): DadosFormularioCliente {
  return {
    razaoSocial: cliente.razaoSocial,
    cnpj: formatarCnpj(cliente.cnpj),
    representanteNome: cliente.representanteNome ?? "",
    representanteCpf: cliente.representanteCpf
      ? formatarCpf(cliente.representanteCpf)
      : "",
    email: cliente.email ?? "",
    telefone: cliente.telefone ? formatarTelefone(cliente.telefone) : "",
    cep: formatarCep(cliente.cep),
    logradouro: cliente.logradouro,
    numero: cliente.numero,
    complemento: cliente.complemento ?? "",
    bairro: cliente.bairro,
    cidade: cliente.cidade,
    uf: cliente.uf,
  };
}

export function NovoClienteForm({
  aoSalvar,
  aoCancelar,
  clienteInicial,
}: NovoClienteFormProps) {
  const prefixo = useId();
  const consultaCep = useConsultaCep();
  const [erroCadastro, setErroCadastro] = useState<string | null>(null);

  const modoEdicao = clienteInicial !== undefined;

  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<DadosFormularioCliente>({
    resolver: zodResolver(novoClienteSchema),
    defaultValues: clienteInicial
      ? valoresDoCliente(clienteInicial)
      : valoresIniciaisCliente,
    mode: "onBlur",
  });

  function idCampo(campo: keyof DadosFormularioCliente) {
    return `${prefixo}-${campo}`;
  }

  function idErro(campo: keyof DadosFormularioCliente) {
    return `${idCampo(campo)}-erro`;
  }

  function atributosCampo(campo: keyof DadosFormularioCliente) {
    return {
      id: idCampo(campo),
      "aria-invalid": Boolean(errors[campo]),
      "aria-describedby": errors[campo] ? idErro(campo) : undefined,
    };
  }

  async function buscarEndereco() {
    const cepInformado = getValues("cep");
    const endereco = await consultaCep.consultar(cepInformado);

    if (!endereco || getValues("cep") !== cepInformado) {
      return;
    }

    const opcoes = {
      shouldValidate: true,
      shouldDirty: true,
    };

    setValue("cep", formatarCep(endereco.cep), opcoes);

    if (endereco.logradouro?.trim()) {
      setValue("logradouro", endereco.logradouro, opcoes);
    }
    if (endereco.bairro?.trim()) {
      setValue("bairro", endereco.bairro, opcoes);
    }
    if (endereco.cidade?.trim()) {
      setValue("cidade", endereco.cidade, opcoes);
    }
    if (UFS.includes(endereco.uf)) {
      setValue("uf", endereco.uf, opcoes);
    }

    clearErrors("cep");
  }

  const textoErro = modoEdicao
    ? "Não foi possível salvar as alterações."
    : "Não foi possível cadastrar o cliente.";

  async function salvar(dados: DadosFormularioCliente) {
    setErroCadastro(null);

    try {
      await aoSalvar(converterParaNovoCliente(dados));
    } catch (e) {
      setErroCadastro(e instanceof Error ? e.message : textoErro);
    }
  }

  const bloqueado = isSubmitting || consultaCep.carregando;

  return (
    <form
      className="cliente-form"
      aria-label={modoEdicao ? "Edição de cliente" : "Cadastro de cliente"}
      noValidate
      onSubmit={handleSubmit(salvar)}
    >
      {/* DADOS EMPRESARIAIS */}
      <fieldset className="cliente-form__secao" disabled={isSubmitting}>
        <legend>Dados empresariais</legend>

        <div className="cliente-form__grade">
          <div className="cliente-form__campo cliente-form__campo--inteiro">
            <label htmlFor={idCampo("razaoSocial")}>Razão social *</label>

            <input
              {...register("razaoSocial")}
              {...atributosCampo("razaoSocial")}
              type="text"
              maxLength={200}
              autoComplete="organization"
              placeholder="Razão social da empresa"
              required
            />

            <ErroCampo
              mensagem={errors.razaoSocial?.message}
              id={idErro("razaoSocial")}
            />
          </div>

          <div className="cliente-form__campo cliente-form__campo--inteiro">
            <label htmlFor={idCampo("cnpj")}>CNPJ *</label>

            <Controller
              control={control}
              name="cnpj"
              render={({ field }) => (
                <input
                  {...field}
                  {...atributosCampo("cnpj")}
                  type="text"
                  inputMode="numeric"
                  placeholder="00.000.000/0000-00"
                  maxLength={18}
                  required
                  readOnly={modoEdicao}
                  onChange={(event) =>
                    field.onChange(formatarCnpj(event.target.value))
                  }
                />
              )}
            />

            <ErroCampo mensagem={errors.cnpj?.message} id={idErro("cnpj")} />
          </div>
        </div>
      </fieldset>

      {/* REPRESENTANTE E CONTATO */}
      <fieldset className="cliente-form__secao" disabled={isSubmitting}>
        <legend>Representante e contato</legend>

        <div className="cliente-form__grade">
          <div className="cliente-form__campo cliente-form__campo--inteiro">
            <label htmlFor={idCampo("representanteNome")}>
              Nome do representante
            </label>

            <input
              {...register("representanteNome")}
              {...atributosCampo("representanteNome")}
              type="text"
              maxLength={200}
              autoComplete="name"
              placeholder="Nome completo"
            />

            <ErroCampo
              mensagem={errors.representanteNome?.message}
              id={idErro("representanteNome")}
            />
          </div>

          <div className="cliente-form__campo">
            <label htmlFor={idCampo("representanteCpf")}>
              CPF do representante
            </label>

            <Controller
              control={control}
              name="representanteCpf"
              render={({ field }) => (
                <input
                  {...field}
                  {...atributosCampo("representanteCpf")}
                  type="text"
                  inputMode="numeric"
                  maxLength={14}
                  placeholder="000.000.000-00"
                  onChange={(event) =>
                    field.onChange(formatarCpf(event.target.value))
                  }
                />
              )}
            />

            <ErroCampo
              mensagem={errors.representanteCpf?.message}
              id={idErro("representanteCpf")}
            />
          </div>

          <div className="cliente-form__campo">
            <label htmlFor={idCampo("telefone")}>Telefone</label>

            <Controller
              control={control}
              name="telefone"
              render={({ field }) => (
                <input
                  {...field}
                  {...atributosCampo("telefone")}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  maxLength={15}
                  placeholder="(00) 00000-0000"
                  onChange={(event) =>
                    field.onChange(formatarTelefone(event.target.value))
                  }
                />
              )}
            />

            <ErroCampo
              mensagem={errors.telefone?.message}
              id={idErro("telefone")}
            />
          </div>

          <div className="cliente-form__campo cliente-form__campo--inteiro">
            <label htmlFor={idCampo("email")}>E-mail</label>

            <input
              {...register("email")}
              {...atributosCampo("email")}
              type="email"
              maxLength={200}
              autoComplete="email"
              placeholder="contato@empresa.com.br"
            />

            <ErroCampo mensagem={errors.email?.message} id={idErro("email")} />
          </div>
        </div>
      </fieldset>

      {/* ENDEREÇO DA EMPRESA */}
      <fieldset className="cliente-form__secao" disabled={isSubmitting}>
        <legend>Endereço da empresa</legend>

        <div className="cliente-form__grade">
          <div className="cliente-form__campo cliente-form__campo--inteiro">
            <label htmlFor={idCampo("cep")}>CEP *</label>

            <div className="cliente-form__consulta-cep">
              <Controller
                control={control}
                name="cep"
                render={({ field }) => (
                  <input
                    {...field}
                    {...atributosCampo("cep")}
                    type="text"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={9}
                    placeholder="00000-000"
                    required
                    onChange={(event) => {
                      consultaCep.limpar();
                      field.onChange(formatarCep(event.target.value));
                    }}
                  />
                )}
              />

              <button
                type="button"
                disabled={bloqueado}
                onClick={() => {
                  void buscarEndereco();
                }}
              >
                {consultaCep.carregando ? "Consultando..." : "Consultar CEP"}
              </button>
            </div>

            <ErroCampo mensagem={errors.cep?.message} id={idErro("cep")} />

            {consultaCep.erro && (
              <div className="cliente-form__aviso" role="alert">
                <strong>Não foi possível consultar o CEP.</strong>
                <span>{consultaCep.erro}</span>
                <span>Você pode preencher o endereço manualmente.</span>
              </div>
            )}

            {consultaCep.endereco && !consultaCep.erro && (
              <p className="cliente-form__sucesso" role="status">
                CEP localizado. Confira e complete os dados do endereço.
              </p>
            )}
          </div>

          <div className="cliente-form__campo cliente-form__campo--inteiro">
            <label htmlFor={idCampo("logradouro")}>Logradouro *</label>

            <input
              {...register("logradouro")}
              {...atributosCampo("logradouro")}
              type="text"
              autoComplete="address-line1"
              maxLength={200}
              placeholder="Rua, avenida ou logradouro"
              required
            />

            <ErroCampo
              mensagem={errors.logradouro?.message}
              id={idErro("logradouro")}
            />
          </div>

          <div className="cliente-form__campo">
            <label htmlFor={idCampo("numero")}>Número *</label>

            <input
              {...register("numero")}
              {...atributosCampo("numero")}
              type="text"
              maxLength={20}
              placeholder="100 ou S/N"
              required
            />

            <ErroCampo
              mensagem={errors.numero?.message}
              id={idErro("numero")}
            />
          </div>

          <div className="cliente-form__campo">
            <label htmlFor={idCampo("complemento")}>Complemento</label>

            <input
              {...register("complemento")}
              {...atributosCampo("complemento")}
              type="text"
              maxLength={100}
              autoComplete="address-line2"
              placeholder="Sala, bloco ou andar"
            />

            <ErroCampo
              mensagem={errors.complemento?.message}
              id={idErro("complemento")}
            />
          </div>

          <div className="cliente-form__campo">
            <label htmlFor={idCampo("bairro")}>Bairro *</label>

            <input
              {...register("bairro")}
              {...atributosCampo("bairro")}
              type="text"
              maxLength={100}
              placeholder="Bairro"
              required
            />

            <ErroCampo
              mensagem={errors.bairro?.message}
              id={idErro("bairro")}
            />
          </div>

          <div className="cliente-form__campo">
            <label htmlFor={idCampo("cidade")}>Cidade *</label>

            <input
              {...register("cidade")}
              {...atributosCampo("cidade")}
              type="text"
              autoComplete="address-level2"
              maxLength={100}
              placeholder="Município"
              required
            />

            <ErroCampo
              mensagem={errors.cidade?.message}
              id={idErro("cidade")}
            />
          </div>

          <div className="cliente-form__campo">
            <label htmlFor={idCampo("uf")}>UF *</label>

            <select
              {...register("uf")}
              {...atributosCampo("uf")}
              autoComplete="address-level1"
              required
            >
              <option value="">Selecione o estado</option>
              {UFS.map((uf) => (
                <option key={uf} value={uf}>
                  {uf} — {NOMES_UFS[uf]}
                </option>
              ))}
            </select>

            <ErroCampo mensagem={errors.uf?.message} id={idErro("uf")} />
          </div>
        </div>
      </fieldset>

      {/* TRATAMENTO DE ERRO */}
      {erroCadastro && (
        <div className="cliente-form__erro-geral" role="alert">
          <strong>{textoErro}</strong>
          <span>{erroCadastro}</span>
        </div>
      )}

      {/* AÇÕES */}
      <footer className="cliente-form__rodape">
        <span className="cliente-form__obrigatorios">
          - Campos obrigatórios
        </span>

        <div className="cliente-form__acoes">
          {aoCancelar && (
            <button
              type="button"
              className="cliente-form__cancelar"
              disabled={isSubmitting}
              onClick={aoCancelar}
            >
              Cancelar
            </button>
          )}

          <button type="submit" disabled={bloqueado}>
            {isSubmitting
              ? modoEdicao
                ? "Salvando..."
                : "Cadastrando..."
              : modoEdicao
                ? "Salvar alterações"
                : "Cadastrar cliente"}
          </button>
        </div>
      </footer>
    </form>
  );
}

package br.ufs.ziploc.cliente.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Objects;

import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

// Cliente pessoa juridica vinculado a uma locadora.

@Entity
@Table(name = "cliente")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Cliente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(
            name = "locadora_id",
            nullable = false
    )
    private Long locadoraId;

    @Column(
            name = "razao_social",
            nullable = false,
            length = 200
    )
    private String razaoSocial;

    @Column(
            name = "cnpj",
            nullable = false,
            length = 14,
            unique = true
    )
    private String cnpj;

    @Embedded
    private Contato contato;

    @Embedded
    private Endereco endereco;

    // RD010 e RF018.
    // O Hibernate nao pode sobrescrever a classificacao
    // mantida pelos mecanismos automatico e gerencial.

    @Enumerated(EnumType.STRING)
    @Column(
            name = "status_adimplencia",
            nullable = false,
            length = 15,
            updatable = false
    )
    private StatusAdimplencia statusAdimplencia =
            StatusAdimplencia.ADIMPLENTE;

    @Column(
            name = "ativo",
            nullable = false
    )
    private boolean ativo = true;

    @Column(
            name = "data_cadastro",
            nullable = false,
            updatable = false
    )
    private Instant dataCadastro;

    @Column(name = "data_inativacao")
    private Instant dataInativacao;

    @Column(name = "data_anonimizacao")
    private Instant dataAnonimizacao;

    // ==================================================
    // CONSTRUTOR
    // ==================================================

    public Cliente(

            Long locadoraId,

            String razaoSocial,

            String cnpj,

            Contato contato,

            Endereco endereco

    ) {

        this.locadoraId = Objects.requireNonNull(
                locadoraId,
                "Locadora é obrigatória"
        );

        this.razaoSocial =
                validarRazaoSocial(razaoSocial);

        this.cnpj = Objects.requireNonNull(
                cnpj,
                "CNPJ é obrigatório"
        );

        this.contato = contato;

        this.endereco = Objects.requireNonNull(
                endereco,
                "Endereço é obrigatório"
        );

        this.statusAdimplencia =
                StatusAdimplencia.ADIMPLENTE;

        this.ativo = true;

        this.dataInativacao = null;
    }

    // ==================================================
    // PERSISTENCIA
    // ==================================================

    @PrePersist
    void aoPersistir() {

        if (dataCadastro == null) {

            dataCadastro = Instant.now();
        }

        if (statusAdimplencia == null) {

            statusAdimplencia =
                    StatusAdimplencia.ADIMPLENTE;
        }
    }

    // ==================================================
    // ATUALIZACAO CADASTRAL
    // ==================================================

    public void atualizarDados(

            String razaoSocial,

            Contato contato,

            Endereco endereco

    ) {

        if (dataAnonimizacao != null) {

            throw new IllegalStateException(
                    "Clientes anonimizados não podem "
                            + "ter seus dados alterados."
            );
        }

        this.razaoSocial =
                validarRazaoSocial(razaoSocial);

        this.contato = contato;

        this.endereco = Objects.requireNonNull(
                endereco,
                "Endereço é obrigatório"
        );
    }

    // ==================================================
    // INATIVACAO
    // ==================================================

    public void inativar() {

        inativar(Instant.now());
    }

    public void inativar(Instant agora) {

        Objects.requireNonNull(
                agora,
                "A data de inativação é obrigatória"
        );

        // Preserva a data original em chamadas repetidas.

        if (!this.ativo) {

            return;
        }

        this.ativo = false;

        this.dataInativacao = agora;
    }

    // ==================================================
    // REATIVACAO
    // ==================================================

    public void reativar() {

        if (dataAnonimizacao != null) {

            throw new IllegalStateException(
                    "Clientes anonimizados não podem "
                            + "ser reativados."
            );
        }

        this.ativo = true;

        this.dataInativacao = null;
    }

    // ==================================================
    // ADIMPLENCIA
    // ==================================================

    public void alterarStatusAdimplencia(
            StatusAdimplencia novoStatus
    ) {

        this.statusAdimplencia =
                Objects.requireNonNull(

                        novoStatus,

                        "Status de adimplência é obrigatório"
                );
    }

    // ==================================================
    // ANONIMIZACAO
    // ==================================================

    public void anonimizarDados() {

        anonimizarDados(Instant.now());
    }

    public void anonimizarDados(Instant agora) {

        Objects.requireNonNull(
                agora,
                "A data de anonimização é obrigatória"
        );

        // Nao sobrescreve uma anonimização anterior.

        if (this.dataAnonimizacao != null) {

            return;
        }

        this.contato = new Contato(

                "ANONIMIZADO",

                null,

                null,

                null
        );

        this.dataAnonimizacao = agora;
    }

    // ==================================================
    // VALIDACOES INTERNAS
    // ==================================================

    private static String validarRazaoSocial(
            String razaoSocial
    ) {

        if (
                razaoSocial == null
                        || razaoSocial.isBlank()
        ) {

            throw new IllegalArgumentException(
                    "Razão social não pode estar em branco"
            );
        }

        return razaoSocial.trim();
    }
}
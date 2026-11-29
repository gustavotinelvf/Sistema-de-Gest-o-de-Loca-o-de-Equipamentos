-- Inadimplencia manual por decisao administrativa.
-- Preserva o mecanismo automatico de ocorrencias de atraso.

CREATE TABLE inadimplencia_manual_cliente (

    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    locadora_id bigint NOT NULL,

    cliente_id bigint NOT NULL,

    gerente_id bigint NOT NULL,

    ciclo integer NOT NULL
        CHECK (ciclo >= 1),

    justificativa text NOT NULL
        CHECK (
            btrim(justificativa) <> ''
            AND char_length(justificativa) <= 2000
        ),

    data_registro timestamptz NOT NULL
        DEFAULT current_timestamp,

    FOREIGN KEY (cliente_id, locadora_id)
        REFERENCES cliente(id, locadora_id),

    FOREIGN KEY (gerente_id, locadora_id)
        REFERENCES usuario(id, locadora_id),

    CONSTRAINT inadimplencia_manual_cliente_ciclo_unique
        UNIQUE (locadora_id, cliente_id, ciclo)

);


-- Facilita consultas futuras ao historico administrativo.

CREATE INDEX inadimplencia_manual_cliente_historico_idx
    ON inadimplencia_manual_cliente(
        locadora_id,
        cliente_id,
        data_registro
    );


-- Permissoes de consulta e inclusao de registros.
-- Nao concede alteracao ou exclusao do historico.

GRANT SELECT, INSERT
ON inadimplencia_manual_cliente
TO ziploc_equipe;


GRANT USAGE, SELECT
ON SEQUENCE inadimplencia_manual_cliente_id_seq
TO ziploc_equipe;
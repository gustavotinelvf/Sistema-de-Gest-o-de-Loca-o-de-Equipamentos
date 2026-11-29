-- RF026 / RD005
-- Controle do prazo de retencao de clientes inativos.

ALTER TABLE cliente
    ADD COLUMN data_inativacao timestamptz;


-- Para clientes anteriormente inativados cuja data real
-- de inativacao seja desconhecida, inicia a contagem
-- conservadoramente na data de aplicacao da migration.

UPDATE cliente
SET data_inativacao = current_timestamp
WHERE ativo = false
  AND data_inativacao IS NULL;


-- Garante a coerencia entre a situacao cadastral
-- e a data de inativacao.

ALTER TABLE cliente
    ADD CONSTRAINT cliente_data_inativacao_check
    CHECK (
        (ativo = true AND data_inativacao IS NULL)
        OR
        (ativo = false AND data_inativacao IS NOT NULL)
    );


-- Otimiza a selecao de candidatos a anonimização.

CREATE INDEX cliente_retencao_lgpd_idx
    ON cliente(data_inativacao)
    WHERE ativo = false
      AND data_anonimizacao IS NULL;
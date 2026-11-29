package br.ufs.ziploc.cliente.repository;

import lombok.RequiredArgsConstructor;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;

@Repository
@RequiredArgsConstructor
public class InadimplenciaManualRepository {

    private final JdbcTemplate jdbcTemplate;

    // ==================================================
    // REGISTRO DO HISTORICO ADMINISTRATIVO
    // ==================================================

    public Long registrar(

            Long locadoraId,

            Long clienteId,

            Long gerenteId,

            Integer ciclo,

            String justificativa,

            Instant dataRegistro

    ) {

        String sql = """
                INSERT INTO inadimplencia_manual_cliente (
                    locadora_id,
                    cliente_id,
                    gerente_id,
                    ciclo,
                    justificativa,
                    data_registro
                )
                VALUES (?, ?, ?, ?, ?, ?)
                RETURNING id
                """;

        return jdbcTemplate.queryForObject(
                sql,

                Long.class,

                locadoraId,

                clienteId,

                gerenteId,

                ciclo,

                justificativa,

                Timestamp.from(dataRegistro)
        );
    }

    // ==================================================
    // CLASSIFICACAO MANUAL DO CLIENTE
    // ==================================================

    public int classificarComoInadimplente(

            Long clienteId,

            Long locadoraId,

            Integer ciclo

    ) {

        String sql = """
                UPDATE cliente
                SET status_adimplencia = 'INADIMPLENTE'
                WHERE id = ?
                  AND locadora_id = ?
                  AND ciclo_adimplencia = ?
                  AND ativo = true
                  AND data_anonimizacao IS NULL
                  AND status_adimplencia = 'ADIMPLENTE'
                """;

        return jdbcTemplate.update(
                sql,

                clienteId,

                locadoraId,

                ciclo
        );
    }
}
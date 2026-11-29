package br.ufs.ziploc.cliente.repository;

import br.ufs.ziploc.cliente.dto.IndicadoresClientesDTO;

import lombok.RequiredArgsConstructor;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
@RequiredArgsConstructor
public class IndicadoresClientesRepository {

    private final JdbcTemplate jdbcTemplate;

    private static final String SQL_INDICADORES = """
            SELECT

                COUNT(*) AS total,

                COUNT(*) FILTER (
                    WHERE ativo = true
                ) AS ativos,

                COUNT(*) FILTER (
                    WHERE ativo = false
                ) AS inativos,

                COUNT(*) FILTER (
                    WHERE data_anonimizacao IS NOT NULL
                ) AS anonimizados,

                COUNT(*) FILTER (
                    WHERE status_adimplencia = 'ADIMPLENTE'
                ) AS adimplentes,

                COUNT(*) FILTER (
                    WHERE status_adimplencia = 'INADIMPLENTE'
                ) AS inadimplentes,

                COUNT(*) FILTER (
                    WHERE ativo = true
                      AND status_adimplencia = 'ADIMPLENTE'
                ) AS ativos_adimplentes,

                COUNT(*) FILTER (
                    WHERE ativo = true
                      AND status_adimplencia = 'INADIMPLENTE'
                ) AS ativos_inadimplentes

            FROM cliente

            WHERE locadora_id = ?
            """;

    public IndicadoresClientesDTO consultar(
            Long locadoraId
    ) {

        return jdbcTemplate.queryForObject(

                SQL_INDICADORES,

                (rs, rowNum) ->
                        new IndicadoresClientesDTO(

                                rs.getLong("total"),

                                rs.getLong("ativos"),

                                rs.getLong("inativos"),

                                rs.getLong("anonimizados"),

                                rs.getLong("adimplentes"),

                                rs.getLong("inadimplentes"),

                                rs.getLong(
                                        "ativos_adimplentes"
                                ),

                                rs.getLong(
                                        "ativos_inadimplentes"
                                )
                        ),

                locadoraId
        );
    }
}
package br.ufs.ziploc.cliente.repository;

import br.ufs.ziploc.cliente.dto.IndicadoresClientesDTO;

import java.sql.ResultSet;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;

import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

import static org.junit.jupiter.api.Assertions.*;

import static org.mockito.ArgumentMatchers.*;

import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class IndicadoresClientesRepositoryTest {

    @Mock
    private JdbcTemplate jdbcTemplate;

    @Mock
    private ResultSet resultSet;

    @InjectMocks
    private IndicadoresClientesRepository repository;

    private void configurarConsulta() {

        when(
                jdbcTemplate.queryForObject(

                        anyString(),

                        org.mockito.ArgumentMatchers
                                .<RowMapper<IndicadoresClientesDTO>>any(),

                        eq(1L)
                )
        ).thenAnswer(invocation -> {

            RowMapper<IndicadoresClientesDTO> mapper =
                    invocation.getArgument(1);

            return mapper.mapRow(
                    resultSet,
                    0
            );
        });
    }

    @Test
    void deveMapearTodosOsIndicadores()
            throws Exception {

        configurarConsulta();

        when(resultSet.getLong("total"))
                .thenReturn(20L);

        when(resultSet.getLong("ativos"))
                .thenReturn(15L);

        when(resultSet.getLong("inativos"))
                .thenReturn(5L);

        when(resultSet.getLong("anonimizados"))
                .thenReturn(2L);

        when(resultSet.getLong("adimplentes"))
                .thenReturn(16L);

        when(resultSet.getLong("inadimplentes"))
                .thenReturn(4L);

        when(resultSet.getLong("ativos_adimplentes"))
                .thenReturn(12L);

        when(resultSet.getLong("ativos_inadimplentes"))
                .thenReturn(3L);

        IndicadoresClientesDTO resposta =
                repository.consultar(1L);

        assertEquals(20L, resposta.total());

        assertEquals(15L, resposta.ativos());

        assertEquals(5L, resposta.inativos());

        assertEquals(2L, resposta.anonimizados());

        assertEquals(16L, resposta.adimplentes());

        assertEquals(4L, resposta.inadimplentes());

        assertEquals(12L, resposta.ativosAdimplentes());

        assertEquals(3L, resposta.ativosInadimplentes());
    }

    @Test
    void deveRetornarIndicadoresZerados() {

        configurarConsulta();

        IndicadoresClientesDTO resposta =
                repository.consultar(1L);

        assertEquals(

                new IndicadoresClientesDTO(
                        0L,
                        0L,
                        0L,
                        0L,
                        0L,
                        0L,
                        0L,
                        0L
                ),

                resposta
        );
    }

    @Test
    void deveConsultarBancoUmaUnicaVez() {

        configurarConsulta();

        repository.consultar(1L);

        verify(jdbcTemplate, times(1))
                .queryForObject(

                        anyString(),

                        org.mockito.ArgumentMatchers
                                .<RowMapper<IndicadoresClientesDTO>>any(),

                        eq(1L)
                );

        verifyNoMoreInteractions(jdbcTemplate);
    }

    @Test
    void deveRestringirConsultaALocadoraInformada() {

        configurarConsulta();

        repository.consultar(1L);

        verify(jdbcTemplate)
                .queryForObject(

                        contains("WHERE locadora_id = ?"),

                        org.mockito.ArgumentMatchers
                                .<RowMapper<IndicadoresClientesDTO>>any(),

                        eq(1L)
                );
    }
}
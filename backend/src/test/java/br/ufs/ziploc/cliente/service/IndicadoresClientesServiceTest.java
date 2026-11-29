package br.ufs.ziploc.cliente.service;

import br.ufs.ziploc.acesso.api.LocadoraApi;
import br.ufs.ziploc.acesso.api.ParametrosLocadoraDTO;

import br.ufs.ziploc.cliente.dto.IndicadoresClientesDTO;

import br.ufs.ziploc.cliente.repository.IndicadoresClientesRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;

import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.*;

import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class IndicadoresClientesServiceTest {

    @Mock
    private IndicadoresClientesRepository repository;

    @Mock
    private LocadoraApi locadoraApi;

    @InjectMocks
    private IndicadoresClientesService service;

    private void configurarLocadora(Long id) {

        ParametrosLocadoraDTO parametros =
                mock(ParametrosLocadoraDTO.class);

        when(parametros.id())
                .thenReturn(id);

        when(locadoraApi.obterParametros())
                .thenReturn(parametros);
    }

    private IndicadoresClientesDTO criarIndicadores() {

        return new IndicadoresClientesDTO(

                20L,

                15L,

                5L,

                2L,

                16L,

                4L,

                12L,

                3L
        );
    }

    @Test
    void deveConsultarIndicadoresDaLocadora() {

        configurarLocadora(1L);

        IndicadoresClientesDTO esperado =
                criarIndicadores();

        when(repository.consultar(1L))
                .thenReturn(esperado);

        IndicadoresClientesDTO resposta =
                service.consultar();

        assertEquals(
                esperado,
                resposta
        );

        verify(repository)
                .consultar(1L);
    }

    @Test
    void deveObterLocadoraDinamicamente() {

        configurarLocadora(99L);

        IndicadoresClientesDTO esperado =
                criarIndicadores();

        when(repository.consultar(99L))
                .thenReturn(esperado);

        assertEquals(

                esperado,

                service.consultar()
        );

        verify(repository)
                .consultar(99L);

        verify(
                repository,
                never()
        ).consultar(1L);
    }

    @Test
    void deveRetornarZerosQuandoNaoExistiremClientes() {

        configurarLocadora(1L);

        IndicadoresClientesDTO vazio =
                new IndicadoresClientesDTO(

                        0L,

                        0L,

                        0L,

                        0L,

                        0L,

                        0L,

                        0L,

                        0L
                );

        when(repository.consultar(1L))
                .thenReturn(vazio);

        assertEquals(

                vazio,

                service.consultar()
        );
    }

    @Test
    void devePreservarTodosOsIndicadores() {

        configurarLocadora(1L);

        IndicadoresClientesDTO esperado =
                criarIndicadores();

        when(repository.consultar(1L))
                .thenReturn(esperado);

        IndicadoresClientesDTO resposta =
                service.consultar();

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
    void devePropagarFalhaDeConsulta() {

        configurarLocadora(1L);

        when(repository.consultar(1L))
                .thenThrow(
                        new IllegalStateException(
                                "Falha de consulta."
                        )
                );

        assertThrows(

                IllegalStateException.class,

                service::consultar
        );
    }
}
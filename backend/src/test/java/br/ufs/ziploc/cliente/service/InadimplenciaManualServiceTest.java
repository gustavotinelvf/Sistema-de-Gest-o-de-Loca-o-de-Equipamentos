package br.ufs.ziploc.cliente.service;

import br.ufs.ziploc.cliente.domain.StatusAdimplencia;

import br.ufs.ziploc.cliente.dto.RegistrarInadimplenciaManualDTO;
import br.ufs.ziploc.cliente.dto.InadimplenciaManualResponseDTO;

import br.ufs.ziploc.cliente.repository.ReconsideracaoRepository;
import br.ufs.ziploc.cliente.repository.InadimplenciaManualRepository;

import br.ufs.ziploc.shared.exception.ConflitoException;
import br.ufs.ziploc.shared.exception.RecursoNaoEncontradoException;

import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.Test;

import org.junit.jupiter.api.extension.ExtendWith;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import org.mockito.InjectMocks;
import org.mockito.Mock;

import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.security.access.AccessDeniedException;

import static org.junit.jupiter.api.Assertions.*;

import static org.mockito.ArgumentMatchers.*;

import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InadimplenciaManualServiceTest {

    private static final Long CLIENTE_ID = 10L;

    private static final Long LOCADORA_ID = 1L;

    private static final Long GERENTE_ID = 2L;

    private static final Long REGISTRO_ID = 100L;

    private static final Integer CICLO = 3;

    private static final String JUSTIFICATIVA =
            "Descumprimento de obrigação contratual.";

    @Mock
    private ReconsideracaoRepository reconsideracoes;

    @Mock
    private InadimplenciaManualRepository inadimplencias;

    @InjectMocks
    private InadimplenciaManualService service;

    private RegistrarInadimplenciaManualDTO requestValido() {

        return new RegistrarInadimplenciaManualDTO(
                JUSTIFICATIVA
        );
    }

    private void configurarGerenteAutorizado() {

        when(
                reconsideracoes.gerenteAutorizado(
                        GERENTE_ID,
                        LOCADORA_ID
                )
        ).thenReturn(true);
    }

    private void configurarCliente(
            boolean ativo,
            StatusAdimplencia status
    ) {

        configurarGerenteAutorizado();

        when(
                reconsideracoes.buscarClienteParaAtualizacao(
                        CLIENTE_ID,
                        LOCADORA_ID
                )
        ).thenReturn(
                Optional.of(
                        new ReconsideracaoRepository.ClienteCiclo(
                                CLIENTE_ID,
                                CICLO,
                                status,
                                ativo
                        )
                )
        );
    }

    private void configurarRegistro() {

        when(
                inadimplencias.registrar(

                        eq(LOCADORA_ID),

                        eq(CLIENTE_ID),

                        eq(GERENTE_ID),

                        eq(CICLO),

                        anyString(),

                        any(Instant.class)
                )
        ).thenReturn(REGISTRO_ID);
    }

    private void configurarAtualizacao() {

        when(
                inadimplencias.classificarComoInadimplente(
                        CLIENTE_ID,
                        LOCADORA_ID,
                        CICLO
                )
        ).thenReturn(1);
    }

    private InadimplenciaManualResponseDTO registrar(
            RegistrarInadimplenciaManualDTO request
    ) {

        return service.registrar(

                CLIENTE_ID,

                LOCADORA_ID,

                GERENTE_ID,

                request
        );
    }

    @Test
    void deveRegistrarInadimplenciaManual() {

        configurarCliente(
                true,
                StatusAdimplencia.ADIMPLENTE
        );

        configurarRegistro();

        configurarAtualizacao();

        InadimplenciaManualResponseDTO resposta =
                registrar(requestValido());

        assertEquals(
                REGISTRO_ID,
                resposta.id()
        );

        assertEquals(
                CLIENTE_ID,
                resposta.clienteId()
        );

        assertEquals(
                GERENTE_ID,
                resposta.gerenteId()
        );

        assertEquals(
                CICLO,
                resposta.ciclo()
        );

        assertEquals(
                StatusAdimplencia.INADIMPLENTE,
                resposta.statusAdimplencia()
        );

        assertEquals(
                JUSTIFICATIVA,
                resposta.justificativa()
        );

        assertNotNull(
                resposta.dataRegistro()
        );

        verify(inadimplencias)
                .classificarComoInadimplente(
                        CLIENTE_ID,
                        LOCADORA_ID,
                        CICLO
                );
    }

    @Test
    void devePreservarCicloAtual() {

        configurarCliente(
                true,
                StatusAdimplencia.ADIMPLENTE
        );

        configurarRegistro();

        configurarAtualizacao();

        InadimplenciaManualResponseDTO resposta =
                registrar(requestValido());

        assertEquals(
                CICLO,
                resposta.ciclo()
        );

        verify(
                reconsideracoes,
                never()
        ).iniciarNovoCiclo(
                anyLong(),
                anyLong(),
                anyInt()
        );
    }

    @Test
    void deveNormalizarJustificativa() {

        configurarCliente(
                true,
                StatusAdimplencia.ADIMPLENTE
        );

        configurarRegistro();

        configurarAtualizacao();

        InadimplenciaManualResponseDTO resposta =
                registrar(
                        new RegistrarInadimplenciaManualDTO(
                                "  " + JUSTIFICATIVA + "  "
                        )
                );

        assertEquals(
                JUSTIFICATIVA,
                resposta.justificativa()
        );

        verify(inadimplencias)
                .registrar(

                        eq(LOCADORA_ID),

                        eq(CLIENTE_ID),

                        eq(GERENTE_ID),

                        eq(CICLO),

                        eq(JUSTIFICATIVA),

                        any(Instant.class)
                );
    }

    @Test
    void deveRegistrarDataDaOperacao() {

        configurarCliente(
                true,
                StatusAdimplencia.ADIMPLENTE
        );

        configurarRegistro();

        configurarAtualizacao();

        Instant antes = Instant.now();

        InadimplenciaManualResponseDTO resposta =
                registrar(requestValido());

        Instant depois = Instant.now();

        assertFalse(
                resposta.dataRegistro().isBefore(antes)
        );

        assertFalse(
                resposta.dataRegistro().isAfter(depois)
        );

        verify(inadimplencias)
                .registrar(

                        LOCADORA_ID,

                        CLIENTE_ID,

                        GERENTE_ID,

                        CICLO,

                        JUSTIFICATIVA,

                        resposta.dataRegistro()
                );
    }

    @Test
    void deveRejeitarGerenteNaoAutorizado() {

        when(
                reconsideracoes.gerenteAutorizado(
                        GERENTE_ID,
                        LOCADORA_ID
                )
        ).thenReturn(false);

        assertThrows(
                AccessDeniedException.class,

                () -> registrar(requestValido())
        );

        verify(
                reconsideracoes,
                never()
        ).buscarClienteParaAtualizacao(
                anyLong(),
                anyLong()
        );

        verifyNoInteractions(inadimplencias);
    }

    @Test
    void deveRejeitarClienteInexistenteOuDeOutraLocadora() {

        configurarGerenteAutorizado();

        when(
                reconsideracoes.buscarClienteParaAtualizacao(
                        CLIENTE_ID,
                        LOCADORA_ID
                )
        ).thenReturn(Optional.empty());

        assertThrows(
                RecursoNaoEncontradoException.class,

                () -> registrar(requestValido())
        );

        verifyNoInteractions(inadimplencias);
    }

    @Test
    void deveRejeitarClienteInativo() {

        configurarCliente(
                false,
                StatusAdimplencia.ADIMPLENTE
        );

        assertThrows(
                ConflitoException.class,

                () -> registrar(requestValido())
        );

        verifyNoInteractions(inadimplencias);
    }

    @Test
    void deveRejeitarClienteJaInadimplente() {

        configurarCliente(
                true,
                StatusAdimplencia.INADIMPLENTE
        );

        assertThrows(
                ConflitoException.class,

                () -> registrar(requestValido())
        );

        verifyNoInteractions(inadimplencias);
    }

    @Test
    void deveRejeitarRequestNulo() {

        assertThrows(
                IllegalArgumentException.class,

                () -> registrar(null)
        );

        verifyNoInteractions(
                reconsideracoes,
                inadimplencias
        );
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   ", "\t", "\n"})
    void deveRejeitarJustificativaAusenteOuVazia(
            String justificativa
    ) {

        assertThrows(
                IllegalArgumentException.class,

                () -> registrar(
                        new RegistrarInadimplenciaManualDTO(
                                justificativa
                        )
                )
        );

        verifyNoInteractions(
                reconsideracoes,
                inadimplencias
        );
    }

    @Test
    void deveRejeitarJustificativaAcimaDoLimite() {

        assertThrows(
                IllegalArgumentException.class,

                () -> registrar(
                        new RegistrarInadimplenciaManualDTO(
                                "A".repeat(2001)
                        )
                )
        );

        verifyNoInteractions(
                reconsideracoes,
                inadimplencias
        );
    }

    @Test
    void deveAceitarJustificativaNoLimite() {

        configurarCliente(
                true,
                StatusAdimplencia.ADIMPLENTE
        );

        configurarRegistro();

        configurarAtualizacao();

        InadimplenciaManualResponseDTO resposta =
                registrar(
                        new RegistrarInadimplenciaManualDTO(
                                "A".repeat(2000)
                        )
                );

        assertEquals(
                2000,
                resposta.justificativa().length()
        );
    }

    @Test
    void deveRejeitarClienteIdNulo() {

        assertThrows(
                IllegalArgumentException.class,

                () -> service.registrar(

                        null,

                        LOCADORA_ID,

                        GERENTE_ID,

                        requestValido()
                )
        );

        verifyNoInteractions(
                reconsideracoes,
                inadimplencias
        );
    }

    @Test
    void deveRejeitarClienteIdNegativo() {

        assertThrows(
                IllegalArgumentException.class,

                () -> service.registrar(

                        -1L,

                        LOCADORA_ID,

                        GERENTE_ID,

                        requestValido()
                )
        );

        verifyNoInteractions(
                reconsideracoes,
                inadimplencias
        );
    }

    @Test
    void deveRejeitarLocadoraIdInvalido() {

        assertThrows(
                IllegalArgumentException.class,

                () -> service.registrar(

                        CLIENTE_ID,

                        0L,

                        GERENTE_ID,

                        requestValido()
                )
        );

        verifyNoInteractions(
                reconsideracoes,
                inadimplencias
        );
    }

    @Test
    void deveRejeitarGerenteIdInvalido() {

        assertThrows(
                IllegalArgumentException.class,

                () -> service.registrar(

                        CLIENTE_ID,

                        LOCADORA_ID,

                        null,

                        requestValido()
                )
        );

        verifyNoInteractions(
                reconsideracoes,
                inadimplencias
        );
    }

    @Test
    void deveLancarConflitoSeAtualizacaoNaoOcorrer() {

        configurarCliente(
                true,
                StatusAdimplencia.ADIMPLENTE
        );

        configurarRegistro();

        when(
                inadimplencias.classificarComoInadimplente(
                        CLIENTE_ID,
                        LOCADORA_ID,
                        CICLO
                )
        ).thenReturn(0);

        assertThrows(
                ConflitoException.class,

                () -> registrar(requestValido())
        );
    }

    @Test
    void naoDeveAtualizarClienteSeRegistroFalhar() {

        configurarCliente(
                true,
                StatusAdimplencia.ADIMPLENTE
        );

        when(
                inadimplencias.registrar(

                        eq(LOCADORA_ID),

                        eq(CLIENTE_ID),

                        eq(GERENTE_ID),

                        eq(CICLO),

                        anyString(),

                        any(Instant.class)
                )
        ).thenThrow(
                new IllegalStateException(
                        "Falha ao registrar histórico."
                )
        );

        assertThrows(
                IllegalStateException.class,

                () -> registrar(requestValido())
        );

        verify(
                inadimplencias,
                never()
        ).classificarComoInadimplente(
                anyLong(),
                anyLong(),
                anyInt()
        );
    }

    @Test
    void deveRespeitarOrdemDasOperacoes() {

        configurarCliente(
                true,
                StatusAdimplencia.ADIMPLENTE
        );

        configurarRegistro();

        configurarAtualizacao();

        registrar(requestValido());

        var ordem = inOrder(
                reconsideracoes,
                inadimplencias
        );

        ordem.verify(reconsideracoes)
                .gerenteAutorizado(
                        GERENTE_ID,
                        LOCADORA_ID
                );

        ordem.verify(reconsideracoes)
                .buscarClienteParaAtualizacao(
                        CLIENTE_ID,
                        LOCADORA_ID
                );

        ordem.verify(inadimplencias)
                .registrar(

                        eq(LOCADORA_ID),

                        eq(CLIENTE_ID),

                        eq(GERENTE_ID),

                        eq(CICLO),

                        eq(JUSTIFICATIVA),

                        any(Instant.class)
                );

        ordem.verify(inadimplencias)
                .classificarComoInadimplente(
                        CLIENTE_ID,
                        LOCADORA_ID,
                        CICLO
                );
    }
}
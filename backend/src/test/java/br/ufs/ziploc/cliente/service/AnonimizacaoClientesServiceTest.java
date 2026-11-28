package br.ufs.ziploc.cliente.service;

import br.ufs.ziploc.cliente.domain.Cliente;
import br.ufs.ziploc.cliente.domain.Contato;
import br.ufs.ziploc.cliente.domain.Endereco;
import br.ufs.ziploc.cliente.domain.StatusAdimplencia;

import br.ufs.ziploc.cliente.repository.ClienteRepository;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;

import static org.mockito.ArgumentMatchers.*;

import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AnonimizacaoClientesServiceTest {

    private static final Instant AGORA =
            Instant.parse(
                    "2026-11-28T12:00:00Z"
            );

    private static final long RETENCAO = 365;

    private static final Instant LIMITE =
            AGORA.minus(
                    RETENCAO,
                    ChronoUnit.DAYS
            );

    @Mock
    private ClienteRepository repository;

    private AnonimizacaoClientesService service;

    @BeforeEach
    void configurar() {

        service =
                new AnonimizacaoClientesService(
                        repository,
                        RETENCAO
                );
    }

    private Cliente criarCliente(Long id) {

        Cliente cliente = new Cliente(

                1L,

                "Empresa Teste " + id,

                "11222333000181",

                new Contato(
                        "Representante Teste",
                        "52998224725",
                        "contato@empresa.test",
                        "79999990000"
                ),

                new Endereco(
                        "49000000",
                        "Rua de Teste",
                        "100",
                        "Sala 01",
                        "Centro",
                        "Aracaju",
                        "SE"
                )
        );

        ReflectionTestUtils.setField(
                cliente,
                "id",
                id
        );

        return cliente;
    }

    private Cliente criarElegivel(Long id) {

        Cliente cliente =
                criarCliente(id);

        cliente.inativar(
                LIMITE.minusSeconds(1)
        );

        return cliente;
    }

    @Test
    void deveAnonimizarClienteElegivel() {

        Cliente cliente =
                criarElegivel(10L);

        when(
                repository.findInativosParaAnonimizacao(
                        LIMITE
                )
        ).thenReturn(
                List.of(cliente)
        );

        int total =
                service.anonimizarInativos(AGORA);

        assertEquals(1, total);

        assertEquals(
                AGORA,
                cliente.getDataAnonimizacao()
        );

        assertEquals(
                "ANONIMIZADO",
                cliente.getContato().getNome()
        );

        assertNull(
                cliente.getContato().getCpf()
        );

        assertNull(
                cliente.getContato().getEmail()
        );

        assertNull(
                cliente.getContato().getTelefone()
        );

        verify(repository)
                .saveAllAndFlush(
                        List.of(cliente)
                );
    }

    @Test
    void devePreservarDadosEmpresariais() {

        Cliente cliente =
                criarElegivel(10L);

        when(
                repository.findInativosParaAnonimizacao(
                        LIMITE
                )
        ).thenReturn(
                List.of(cliente)
        );

        service.anonimizarInativos(AGORA);

        assertEquals(
                10L,
                cliente.getId()
        );

        assertEquals(
                1L,
                cliente.getLocadoraId()
        );

        assertEquals(
                "Empresa Teste 10",
                cliente.getRazaoSocial()
        );

        assertEquals(
                "11222333000181",
                cliente.getCnpj()
        );

        assertEquals(
                "Rua de Teste",
                cliente.getEndereco().getLogradouro()
        );

        assertEquals(
                "Aracaju",
                cliente.getEndereco().getCidade()
        );

        assertFalse(
                cliente.isAtivo()
        );
    }

    @Test
    void devePreservarAdimplencia() {

        Cliente cliente =
                criarElegivel(10L);

        cliente.alterarStatusAdimplencia(
                StatusAdimplencia.INADIMPLENTE
        );

        when(
                repository.findInativosParaAnonimizacao(
                        LIMITE
                )
        ).thenReturn(
                List.of(cliente)
        );

        service.anonimizarInativos(AGORA);

        assertEquals(
                StatusAdimplencia.INADIMPLENTE,
                cliente.getStatusAdimplencia()
        );
    }

    @Test
    void deveRetornarZeroSemCandidatos() {

        when(
                repository.findInativosParaAnonimizacao(
                        LIMITE
                )
        ).thenReturn(
                List.of()
        );

        assertEquals(
                0,
                service.anonimizarInativos(AGORA)
        );

        verify(
                repository,
                never()
        ).saveAllAndFlush(anyList());
    }

    @Test
    void naoDeveAnonimizarClienteAtivo() {

        Cliente cliente =
                criarCliente(10L);

        when(
                repository.findInativosParaAnonimizacao(
                        LIMITE
                )
        ).thenReturn(
                List.of(cliente)
        );

        assertEquals(
                0,
                service.anonimizarInativos(AGORA)
        );

        assertNull(
                cliente.getDataAnonimizacao()
        );

        verify(
                repository,
                never()
        ).saveAllAndFlush(anyList());
    }

    @Test
    void naoDeveAnonimizarAntesDoPrazo() {

        Cliente cliente =
                criarCliente(10L);

        cliente.inativar(
                LIMITE.plusSeconds(1)
        );

        when(
                repository.findInativosParaAnonimizacao(
                        LIMITE
                )
        ).thenReturn(
                List.of(cliente)
        );

        assertEquals(
                0,
                service.anonimizarInativos(AGORA)
        );

        assertNull(
                cliente.getDataAnonimizacao()
        );
    }

    @Test
    void deveAnonimizarExatamenteNoLimite() {

        Cliente cliente =
                criarCliente(10L);

        cliente.inativar(LIMITE);

        when(
                repository.findInativosParaAnonimizacao(
                        LIMITE
                )
        ).thenReturn(
                List.of(cliente)
        );

        assertEquals(
                1,
                service.anonimizarInativos(AGORA)
        );

        assertEquals(
                AGORA,
                cliente.getDataAnonimizacao()
        );
    }

    @Test
    void naoDeveAnonimizarSemDataDeInativacao() {

        Cliente cliente =
                criarCliente(10L);

        cliente.inativar();

        ReflectionTestUtils.setField(
                cliente,
                "dataInativacao",
                null
        );

        when(
                repository.findInativosParaAnonimizacao(
                        LIMITE
                )
        ).thenReturn(
                List.of(cliente)
        );

        assertEquals(
                0,
                service.anonimizarInativos(AGORA)
        );

        assertNull(
                cliente.getDataAnonimizacao()
        );
    }

    @Test
    void naoDeveRepetirAnonimizacao() {

        Cliente cliente =
                criarElegivel(10L);

        Instant dataOriginal =
                AGORA.minus(
                        10,
                        ChronoUnit.DAYS
                );

        cliente.anonimizarDados(
                dataOriginal
        );

        when(
                repository.findInativosParaAnonimizacao(
                        LIMITE
                )
        ).thenReturn(
                List.of(cliente)
        );

        assertEquals(
                0,
                service.anonimizarInativos(AGORA)
        );

        assertEquals(
                dataOriginal,
                cliente.getDataAnonimizacao()
        );
    }

    @Test
    void naoDeveAnonimizarComObrigacoesPendentes() {

        Cliente cliente =
                criarElegivel(10L);

        when(
                repository.findInativosParaAnonimizacao(
                        LIMITE
                )
        ).thenReturn(
                List.of(cliente)
        );

        when(
                repository.possuiObrigacoesPendentes(
                        10L,
                        1L
                )
        ).thenReturn(true);

        assertEquals(
                0,
                service.anonimizarInativos(AGORA)
        );

        assertNull(
                cliente.getDataAnonimizacao()
        );

        assertEquals(
                "Representante Teste",
                cliente.getContato().getNome()
        );

        verify(
                repository,
                never()
        ).saveAllAndFlush(anyList());
    }

    // ==================================================
    // TESTE CORRIGIDO — STUBBING EXPLICITO
    // ==================================================

    @Test
    void deveAnonimizarSomenteClientesElegiveis() {

        Cliente elegivel =
                criarElegivel(10L);

        Cliente pendente =
                criarElegivel(11L);

        Cliente ativo =
                criarCliente(12L);

        when(
                repository.findInativosParaAnonimizacao(
                        LIMITE
                )
        ).thenReturn(
                List.of(
                        elegivel,
                        pendente,
                        ativo
                )
        );

        // Cliente elegivel: sem obrigacoes pendentes.

        doReturn(false)
                .when(repository)
                .possuiObrigacoesPendentes(
                        10L,
                        1L
                );

        // Cliente inelegivel: com obrigacoes pendentes.

        doReturn(true)
                .when(repository)
                .possuiObrigacoesPendentes(
                        11L,
                        1L
                );

        assertEquals(
                1,
                service.anonimizarInativos(AGORA)
        );

        assertNotNull(
                elegivel.getDataAnonimizacao()
        );

        assertNull(
                pendente.getDataAnonimizacao()
        );

        assertNull(
                ativo.getDataAnonimizacao()
        );

        verify(repository)
                .possuiObrigacoesPendentes(
                        10L,
                        1L
                );

        verify(repository)
                .possuiObrigacoesPendentes(
                        11L,
                        1L
                );

        // Clientes ativos devem ser descartados antes
        // da consulta de obrigacoes pendentes.

        verify(
                repository,
                never()
        ).possuiObrigacoesPendentes(
                12L,
                1L
        );

        verify(repository)
                .saveAllAndFlush(
                        List.of(elegivel)
                );
    }

    @Test
    void deveRespeitarPrazoConfigurado() {

        AnonimizacaoClientesService prazoMenor =
                new AnonimizacaoClientesService(
                        repository,
                        30
                );

        Instant limiteEsperado =
                AGORA.minus(
                        30,
                        ChronoUnit.DAYS
                );

        when(
                repository.findInativosParaAnonimizacao(
                        limiteEsperado
                )
        ).thenReturn(
                List.of()
        );

        prazoMenor.anonimizarInativos(AGORA);

        verify(repository)
                .findInativosParaAnonimizacao(
                        limiteEsperado
                );
    }

    @Test
    void deveRejeitarPrazoInvalido() {

        assertThrows(
                IllegalArgumentException.class,

                () -> new AnonimizacaoClientesService(
                        repository,
                        0
                )
        );

        assertThrows(
                IllegalArgumentException.class,

                () -> new AnonimizacaoClientesService(
                        repository,
                        -1
                )
        );
    }

    @Test
    void deveRejeitarDataDeReferenciaNula() {

        assertThrows(
                NullPointerException.class,

                () -> service.anonimizarInativos(null)
        );

        verifyNoInteractions(repository);
    }

    @Test
    void deveRegistrarDataAoInativar() {

        Cliente cliente =
                criarCliente(10L);

        cliente.inativar(AGORA);

        assertFalse(
                cliente.isAtivo()
        );

        assertEquals(
                AGORA,
                cliente.getDataInativacao()
        );
    }

    @Test
    void devePreservarDataEmInativacaoRepetida() {

        Cliente cliente =
                criarCliente(10L);

        cliente.inativar(LIMITE);

        cliente.inativar(AGORA);

        assertEquals(
                LIMITE,
                cliente.getDataInativacao()
        );
    }

    @Test
    void deveLimparDataAoReativar() {

        Cliente cliente =
                criarElegivel(10L);

        cliente.reativar();

        assertTrue(
                cliente.isAtivo()
        );

        assertNull(
                cliente.getDataInativacao()
        );
    }

    @Test
    void deveReiniciarPrazoEmNovaInativacao() {

        Cliente cliente =
                criarElegivel(10L);

        cliente.reativar();

        cliente.inativar(AGORA);

        assertEquals(
                AGORA,
                cliente.getDataInativacao()
        );
    }

    @Test
    void deveBloquearReativacaoDeAnonimizado() {

        Cliente cliente =
                criarElegivel(10L);

        cliente.anonimizarDados(AGORA);

        assertThrows(
                IllegalStateException.class,
                cliente::reativar
        );

        assertFalse(
                cliente.isAtivo()
        );
    }

    @Test
    void deveBloquearEdicaoDeAnonimizado() {

        Cliente cliente =
                criarElegivel(10L);

        cliente.anonimizarDados(AGORA);

        assertThrows(

                IllegalStateException.class,

                () -> cliente.atualizarDados(
                        "Nova Empresa",
                        null,
                        cliente.getEndereco()
                )
        );

        assertEquals(
                "Empresa Teste 10",
                cliente.getRazaoSocial()
        );
    }

    @Test
    void agendadorDeveExecutarServico() {

        AnonimizacaoClientesService servicoMock =
                mock(
                        AnonimizacaoClientesService.class
                );

        AnonimizacaoClientesAgendador agendador =
                new AnonimizacaoClientesAgendador(
                        servicoMock
                );

        agendador.executar();

        verify(servicoMock)
                .anonimizarInativos(
                        any(Instant.class)
                );
    }
}
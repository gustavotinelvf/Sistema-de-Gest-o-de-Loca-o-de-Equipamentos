package br.ufs.ziploc.cliente.service;

import br.ufs.ziploc.acesso.api.LocadoraApi;
import br.ufs.ziploc.acesso.api.ParametrosLocadoraDTO;

import br.ufs.ziploc.cliente.domain.Cliente;
import br.ufs.ziploc.cliente.domain.Contato;
import br.ufs.ziploc.cliente.domain.Endereco;
import br.ufs.ziploc.cliente.domain.StatusAdimplencia;

import br.ufs.ziploc.cliente.dto.ClienteResponseDTO;

import br.ufs.ziploc.cliente.repository.ClienteRepository;

import br.ufs.ziploc.shared.exception.ConflitoException;
import br.ufs.ziploc.shared.exception.RecursoNaoEncontradoException;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ClienteSituacaoServiceTest {

    private static final Long CLIENTE_ID = 10L;

    private static final Long LOCADORA_ID = 1L;

    @Mock
    private ClienteRepository clienteRepository;

    @Mock
    private LocadoraApi locadoraApi;

    @InjectMocks
    private ClienteService clienteService;

    private Cliente criarCliente() {

        return new Cliente(
                LOCADORA_ID,

                "Empresa Teste LTDA",

                "11222333000181",

                new Contato(
                        "Representante de Teste",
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
    }

    private void configurarLocadora() {

        ParametrosLocadoraDTO parametros =
                mock(ParametrosLocadoraDTO.class);

        when(parametros.id())
                .thenReturn(LOCADORA_ID);

        when(locadoraApi.obterParametros())
                .thenReturn(parametros);
    }

    private void configurarCliente(Cliente cliente) {

        configurarLocadora();

        when(
                clienteRepository.buscarParaAtualizacao(
                        CLIENTE_ID,
                        LOCADORA_ID
                )
        ).thenReturn(Optional.of(cliente));
    }

    private void configurarPersistencia() {

        when(
                clienteRepository.saveAndFlush(
                        any(Cliente.class)
                )
        ).thenAnswer(
                invocation -> invocation.getArgument(0)
        );
    }

    @Test
    void deveInativarClienteAtivo_RF003() {

        Cliente cliente = criarCliente();

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteResponseDTO resposta =
                clienteService.inativar(CLIENTE_ID);

        assertFalse(resposta.ativo());

        assertFalse(cliente.isAtivo());

        verify(clienteRepository)
                .saveAndFlush(cliente);
    }

    @Test
    void deveReativarClienteInativo_RF044() {

        Cliente cliente = criarCliente();

        cliente.inativar();

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteResponseDTO resposta =
                clienteService.reativar(CLIENTE_ID);

        assertTrue(resposta.ativo());

        assertTrue(cliente.isAtivo());

        verify(clienteRepository)
                .saveAndFlush(cliente);
    }

    @Test
    void devePreservarAdimplenciaAoInativar() {

        Cliente cliente = criarCliente();

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteResponseDTO resposta =
                clienteService.inativar(CLIENTE_ID);

        assertFalse(resposta.ativo());

        assertEquals(
                StatusAdimplencia.ADIMPLENTE,
                resposta.statusAdimplencia()
        );
    }

    @Test
    void devePreservarInadimplenciaAoInativar() {

        Cliente cliente = criarCliente();

        cliente.alterarStatusAdimplencia(
                StatusAdimplencia.INADIMPLENTE
        );

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteResponseDTO resposta =
                clienteService.inativar(CLIENTE_ID);

        assertFalse(resposta.ativo());

        assertEquals(
                StatusAdimplencia.INADIMPLENTE,
                resposta.statusAdimplencia()
        );
    }

    @Test
    void devePreservarAdimplenciaAoReativar() {

        Cliente cliente = criarCliente();

        cliente.inativar();

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteResponseDTO resposta =
                clienteService.reativar(CLIENTE_ID);

        assertTrue(resposta.ativo());

        assertEquals(
                StatusAdimplencia.ADIMPLENTE,
                resposta.statusAdimplencia()
        );
    }

    @Test
    void devePreservarInadimplenciaAoReativar() {

        Cliente cliente = criarCliente();

        cliente.inativar();

        cliente.alterarStatusAdimplencia(
                StatusAdimplencia.INADIMPLENTE
        );

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteResponseDTO resposta =
                clienteService.reativar(CLIENTE_ID);

        assertTrue(resposta.ativo());

        assertEquals(
                StatusAdimplencia.INADIMPLENTE,
                resposta.statusAdimplencia()
        );
    }

    @Test
    void deveRejeitarInativacaoDeClienteJaInativo() {

        Cliente cliente = criarCliente();

        cliente.inativar();

        configurarCliente(cliente);

        ConflitoException erro = assertThrows(
                ConflitoException.class,

                () -> clienteService.inativar(CLIENTE_ID)
        );

        assertEquals(
                "O cliente já está inativo.",
                erro.getMessage()
        );

        verify(
                clienteRepository,
                never()
        ).saveAndFlush(any());
    }

    @Test
    void deveRejeitarReativacaoDeClienteJaAtivo() {

        Cliente cliente = criarCliente();

        configurarCliente(cliente);

        ConflitoException erro = assertThrows(
                ConflitoException.class,

                () -> clienteService.reativar(CLIENTE_ID)
        );

        assertEquals(
                "O cliente já está ativo.",
                erro.getMessage()
        );

        verify(
                clienteRepository,
                never()
        ).saveAndFlush(any());
    }

    @Test
    void deveBloquearReativacaoDeClienteAnonimizado() {

        Cliente cliente = criarCliente();

        cliente.inativar();

        cliente.anonimizarDados();

        configurarCliente(cliente);

        ConflitoException erro = assertThrows(
                ConflitoException.class,

                () -> clienteService.reativar(CLIENTE_ID)
        );

        assertEquals(
                "Clientes anonimizados não podem ser reativados.",
                erro.getMessage()
        );

        assertFalse(cliente.isAtivo());

        assertNotNull(cliente.getDataAnonimizacao());

        verify(
                clienteRepository,
                never()
        ).saveAndFlush(any());
    }

    @Test
    void deveRejeitarInativacaoDeClienteInexistente() {

        configurarLocadora();

        when(
                clienteRepository.buscarParaAtualizacao(
                        CLIENTE_ID,
                        LOCADORA_ID
                )
        ).thenReturn(Optional.empty());

        assertThrows(
                RecursoNaoEncontradoException.class,

                () -> clienteService.inativar(CLIENTE_ID)
        );

        verify(
                clienteRepository,
                never()
        ).saveAndFlush(any());
    }

    @Test
    void deveRejeitarReativacaoDeClienteInexistente() {

        configurarLocadora();

        when(
                clienteRepository.buscarParaAtualizacao(
                        CLIENTE_ID,
                        LOCADORA_ID
                )
        ).thenReturn(Optional.empty());

        assertThrows(
                RecursoNaoEncontradoException.class,

                () -> clienteService.reativar(CLIENTE_ID)
        );

        verify(
                clienteRepository,
                never()
        ).saveAndFlush(any());
    }

    @Test
    void devePreservarDadosCadastraisAoInativar() {

        Cliente cliente = criarCliente();

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteResponseDTO resposta =
                clienteService.inativar(CLIENTE_ID);

        assertEquals(
                "Empresa Teste LTDA",
                resposta.razaoSocial()
        );

        assertEquals(
                "11222333000181",
                resposta.cnpj()
        );

        assertEquals(
                LOCADORA_ID,
                resposta.locadoraId()
        );

        assertEquals(
                "Representante de Teste",
                resposta.representanteNome()
        );

        assertEquals(
                "contato@empresa.test",
                resposta.email()
        );

        assertEquals(
                "Rua de Teste",
                resposta.logradouro()
        );

        assertNull(resposta.dataAnonimizacao());
    }

    @Test
    void devePreservarDadosCadastraisAoReativar() {

        Cliente cliente = criarCliente();

        cliente.inativar();

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteResponseDTO resposta =
                clienteService.reativar(CLIENTE_ID);

        assertEquals(
                "Empresa Teste LTDA",
                resposta.razaoSocial()
        );

        assertEquals(
                "11222333000181",
                resposta.cnpj()
        );

        assertEquals(
                LOCADORA_ID,
                resposta.locadoraId()
        );

        assertEquals(
                "contato@empresa.test",
                resposta.email()
        );

        assertEquals(
                "Rua de Teste",
                resposta.logradouro()
        );

        assertNull(resposta.dataAnonimizacao());
    }

    @Test
    void naoDeveExcluirClienteAoInativar() {

        Cliente cliente = criarCliente();

        configurarCliente(cliente);

        configurarPersistencia();

        clienteService.inativar(CLIENTE_ID);

        verify(
                clienteRepository,
                never()
        ).delete(any(Cliente.class));

        verify(
                clienteRepository,
                never()
        ).deleteById(anyLong());
    }

    @Test
    void devePermitirInativacaoSeguidaDeReativacao() {

        Cliente cliente = criarCliente();

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteResponseDTO inativado =
                clienteService.inativar(CLIENTE_ID);

        assertFalse(inativado.ativo());

        ClienteResponseDTO reativado =
                clienteService.reativar(CLIENTE_ID);

        assertTrue(reativado.ativo());

        verify(
                clienteRepository,
                times(2)
        ).saveAndFlush(cliente);
    }
}
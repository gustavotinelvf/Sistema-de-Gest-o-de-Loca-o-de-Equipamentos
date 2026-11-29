package br.ufs.ziploc.cliente.service;

import br.ufs.ziploc.acesso.api.LocadoraApi;
import br.ufs.ziploc.acesso.api.ParametrosLocadoraDTO;

import br.ufs.ziploc.cliente.domain.Cliente;
import br.ufs.ziploc.cliente.domain.Contato;
import br.ufs.ziploc.cliente.domain.Endereco;
import br.ufs.ziploc.cliente.domain.StatusAdimplencia;

import br.ufs.ziploc.cliente.dto.ClienteRequestDTO;
import br.ufs.ziploc.cliente.dto.ClienteResponseDTO;

import br.ufs.ziploc.cliente.repository.ClienteRepository;

import br.ufs.ziploc.shared.exception.ConflitoException;
import br.ufs.ziploc.shared.exception.RecursoNaoEncontradoException;

import java.time.Instant;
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
class ClienteAtualizacaoServiceTest {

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

                "Empresa Original LTDA",

                "11222333000181",

                new Contato(
                        "Representante Original",
                        "52998224725",
                        "original@empresa.test",
                        "79999990000"
                ),

                new Endereco(
                        "49000000",
                        "Rua Original",
                        "100",
                        "Sala 01",
                        "Centro",
                        "Aracaju",
                        "SE"
                )
        );
    }

    private ClienteRequestDTO criarRequest(
            String cnpj
    ) {

        return new ClienteRequestDTO(
                "Empresa Atualizada LTDA",

                cnpj,

                "Novo Representante",

                "52998224725",

                "novo@empresa.test",

                "79988887777",

                "49010-000",

                "Rua Atualizada",

                "200",

                "Sala 02",

                "Centro",

                "Aracaju",

                "se"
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

    private void configurarCliente(
            Cliente cliente
    ) {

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
                invocation ->
                        invocation.getArgument(0)
        );
    }

    @Test
    void deveAtualizarDadosCadastrais_RF002() {

        Cliente cliente = criarCliente();

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteResponseDTO resposta =
                clienteService.atualizar(
                        CLIENTE_ID,
                        criarRequest("11222333000181")
                );

        assertEquals(
                "Empresa Atualizada LTDA",
                resposta.razaoSocial()
        );

        assertEquals(
                "Novo Representante",
                resposta.representanteNome()
        );

        assertEquals(
                "novo@empresa.test",
                resposta.email()
        );

        assertEquals(
                "79988887777",
                resposta.telefone()
        );

        assertEquals(
                "Rua Atualizada",
                resposta.logradouro()
        );

        assertEquals(
                "200",
                resposta.numero()
        );

        assertEquals(
                "Sala 02",
                resposta.complemento()
        );

        verify(clienteRepository)
                .saveAndFlush(cliente);
    }

    @Test
    void devePreservarCnpjELocadora() {

        Cliente cliente = criarCliente();

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteResponseDTO resposta =
                clienteService.atualizar(
                        CLIENTE_ID,
                        criarRequest("11222333000181")
                );

        assertEquals(
                "11222333000181",
                resposta.cnpj()
        );

        assertEquals(
                LOCADORA_ID,
                resposta.locadoraId()
        );

        verify(
                clienteRepository,
                never()
        ).existsByCnpj(any());
    }

    @Test
    void deveAceitarCnpjOriginalComMascara() {

        Cliente cliente = criarCliente();

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteResponseDTO resposta =
                clienteService.atualizar(
                        CLIENTE_ID,
                        criarRequest("11.222.333/0001-81")
                );

        assertEquals(
                "11222333000181",
                resposta.cnpj()
        );
    }

    @Test
    void deveImpedirAlteracaoDoCnpj() {

        Cliente cliente = criarCliente();

        configurarCliente(cliente);

        assertThrows(
                ConflitoException.class,

                () -> clienteService.atualizar(
                        CLIENTE_ID,
                        criarRequest("04252011000110")
                )
        );

        assertEquals(
                "11222333000181",
                cliente.getCnpj()
        );

        assertEquals(
                "Empresa Original LTDA",
                cliente.getRazaoSocial()
        );

        verify(
                clienteRepository,
                never()
        ).saveAndFlush(any());
    }

    @Test
    void deveRejeitarCnpjInvalido() {

        assertThrows(
                IllegalArgumentException.class,

                () -> clienteService.atualizar(
                        CLIENTE_ID,
                        criarRequest("11222333000199")
                )
        );

        verifyNoInteractions(
                clienteRepository,
                locadoraApi
        );
    }

    @Test
    void deveRejeitarClienteInexistenteOuDeOutraLocadora() {

        configurarLocadora();

        when(
                clienteRepository.buscarParaAtualizacao(
                        CLIENTE_ID,
                        LOCADORA_ID
                )
        ).thenReturn(Optional.empty());

        assertThrows(
                RecursoNaoEncontradoException.class,

                () -> clienteService.atualizar(
                        CLIENTE_ID,
                        criarRequest("11222333000181")
                )
        );

        verify(
                clienteRepository,
                never()
        ).saveAndFlush(any());
    }

    @Test
    void deveNormalizarCepEUf() {

        Cliente cliente = criarCliente();

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteResponseDTO resposta =
                clienteService.atualizar(
                        CLIENTE_ID,
                        criarRequest("11222333000181")
                );

        assertEquals(
                "49010000",
                resposta.cep()
        );

        assertEquals(
                "SE",
                resposta.uf()
        );
    }

    @Test
    void devePreservarClienteAdimplente() {

        Cliente cliente = criarCliente();

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteResponseDTO resposta =
                clienteService.atualizar(
                        CLIENTE_ID,
                        criarRequest("11222333000181")
                );

        assertEquals(
                StatusAdimplencia.ADIMPLENTE,
                resposta.statusAdimplencia()
        );
    }

    @Test
    void devePreservarClienteInadimplente() {

        Cliente cliente = criarCliente();

        cliente.alterarStatusAdimplencia(
                StatusAdimplencia.INADIMPLENTE
        );

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteResponseDTO resposta =
                clienteService.atualizar(
                        CLIENTE_ID,
                        criarRequest("11222333000181")
                );

        assertEquals(
                StatusAdimplencia.INADIMPLENTE,
                resposta.statusAdimplencia()
        );
    }

    @Test
    void devePreservarClienteAtivo() {

        Cliente cliente = criarCliente();

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteResponseDTO resposta =
                clienteService.atualizar(
                        CLIENTE_ID,
                        criarRequest("11222333000181")
                );

        assertTrue(resposta.ativo());
    }

    @Test
    void devePreservarClienteInativo() {

        Cliente cliente = criarCliente();

        cliente.inativar();

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteResponseDTO resposta =
                clienteService.atualizar(
                        CLIENTE_ID,
                        criarRequest("11222333000181")
                );

        assertFalse(resposta.ativo());
    }

    @Test
    void deveBloquearEdicaoDeClienteAnonimizado() {

        Cliente cliente = criarCliente();

        cliente.inativar();

        cliente.anonimizarDados();

        Instant dataAnonimizacao =
                cliente.getDataAnonimizacao();

        configurarCliente(cliente);

        assertThrows(
                ConflitoException.class,

                () -> clienteService.atualizar(
                        CLIENTE_ID,
                        criarRequest("11222333000181")
                )
        );

        assertEquals(
                dataAnonimizacao,
                cliente.getDataAnonimizacao()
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

        verify(
                clienteRepository,
                never()
        ).saveAndFlush(any());
    }

    @Test
    void devePermitirRemoverDadosOpcionais() {

        Cliente cliente = criarCliente();

        configurarCliente(cliente);

        configurarPersistencia();

        ClienteRequestDTO request =
                new ClienteRequestDTO(
                        "Empresa Atualizada LTDA",

                        "11222333000181",

                        null,

                        null,

                        null,

                        null,

                        "49000000",

                        "Rua Atualizada",

                        "200",

                        null,

                        "Centro",

                        "Aracaju",

                        "SE"
                );

        ClienteResponseDTO resposta =
                clienteService.atualizar(
                        CLIENTE_ID,
                        request
                );

        assertNull(resposta.representanteNome());

        assertNull(resposta.representanteCpf());

        assertNull(resposta.email());

        assertNull(resposta.telefone());

        assertNull(resposta.complemento());

        assertNull(cliente.getContato());
    }
}
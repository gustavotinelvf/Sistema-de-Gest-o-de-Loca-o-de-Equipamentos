package br.ufs.ziploc.cliente.controller;

import br.ufs.ziploc.acesso.api.UsuarioApi;

import br.ufs.ziploc.cliente.domain.StatusAdimplencia;

import br.ufs.ziploc.cliente.dto.ClienteResponseDTO;

import br.ufs.ziploc.cliente.service.ClienteService;

import br.ufs.ziploc.shared.exception.ConflitoException;
import br.ufs.ziploc.shared.exception.RecursoNaoEncontradoException;

import br.ufs.ziploc.shared.seguranca.JwtService;
import br.ufs.ziploc.shared.seguranca.SecurityConfig;

import java.time.Instant;

import org.junit.jupiter.api.Test;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import org.springframework.beans.factory.annotation.Autowired;

import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;

import org.springframework.context.annotation.Import;

import org.springframework.test.context.bean.override.mockito.MockitoBean;

import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.*;

import static org.springframework.security.test.web.servlet.request
        .SecurityMockMvcRequestPostProcessors.user;

import static org.springframework.test.web.servlet.request
        .MockMvcRequestBuilders.post;

import static org.springframework.test.web.servlet.result
        .MockMvcResultMatchers.*;

@WebMvcTest(ClienteController.class)
@Import(SecurityConfig.class)
class ClienteSituacaoControllerTest {

    private static final String ROTA_INATIVACAO =
            "/api/clientes/10/inativacao";

    private static final String ROTA_REATIVACAO =
            "/api/clientes/10/reativacao";

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private ClienteService clienteService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UsuarioApi usuarioApi;

    private ClienteResponseDTO criarResposta(
            boolean ativo,
            StatusAdimplencia status
    ) {

        return new ClienteResponseDTO(
                10L,

                1L,

                "Empresa Teste LTDA",

                "11222333000181",

                "Representante de Teste",

                "52998224725",

                "contato@empresa.test",

                "79999990000",

                "49000000",

                "Rua de Teste",

                "100",

                "Sala 01",

                "Centro",

                "Aracaju",

                "SE",

                status,

                ativo,

                Instant.now(),

                null
        );
    }

    @Test
    void devePermitirInativacaoPeloGerente()
            throws Exception {

        when(clienteService.inativar(10L))
                .thenReturn(
                        criarResposta(
                                false,
                                StatusAdimplencia.ADIMPLENTE
                        )
                );

        mvc.perform(
                post(ROTA_INATIVACAO)
                        .with(user("1").roles("GERENTE"))
        )
                .andExpect(status().isOk())

                .andExpect(jsonPath("$.id").value(10))

                .andExpect(jsonPath("$.ativo").value(false))

                .andExpect(
                        jsonPath("$.statusAdimplencia")
                                .value("ADIMPLENTE")
                );

        verify(clienteService).inativar(10L);
    }

    @Test
    void devePermitirReativacaoPeloGerente()
            throws Exception {

        when(clienteService.reativar(10L))
                .thenReturn(
                        criarResposta(
                                true,
                                StatusAdimplencia.ADIMPLENTE
                        )
                );

        mvc.perform(
                post(ROTA_REATIVACAO)
                        .with(user("1").roles("GERENTE"))
        )
                .andExpect(status().isOk())

                .andExpect(jsonPath("$.id").value(10))

                .andExpect(jsonPath("$.ativo").value(true));

        verify(clienteService).reativar(10L);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "ATENDENTE",
            "FINANCEIRO",
            "ESTOQUISTA",
            "TECNICO"
    })
    void deveBloquearInativacaoParaOutrosPerfis(
            String perfil
    ) throws Exception {

        mvc.perform(
                post(ROTA_INATIVACAO)
                        .with(user("2").roles(perfil))
        )
                .andExpect(status().isForbidden());

        verifyNoInteractions(clienteService);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "ATENDENTE",
            "FINANCEIRO",
            "ESTOQUISTA",
            "TECNICO"
    })
    void deveBloquearReativacaoParaOutrosPerfis(
            String perfil
    ) throws Exception {

        mvc.perform(
                post(ROTA_REATIVACAO)
                        .with(user("2").roles(perfil))
        )
                .andExpect(status().isForbidden());

        verifyNoInteractions(clienteService);
    }

    @Test
    void deveBloquearInativacaoSemAutenticacao()
            throws Exception {

        mvc.perform(post(ROTA_INATIVACAO))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(clienteService);
    }

    @Test
    void deveBloquearReativacaoSemAutenticacao()
            throws Exception {

        mvc.perform(post(ROTA_REATIVACAO))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(clienteService);
    }

    @Test
    void deveRetornar404AoInativarClienteInexistente()
            throws Exception {

        when(clienteService.inativar(10L))
                .thenThrow(
                        new RecursoNaoEncontradoException(
                                "Cliente não encontrado."
                        )
                );

        mvc.perform(
                post(ROTA_INATIVACAO)
                        .with(user("1").roles("GERENTE"))
        )
                .andExpect(status().isNotFound());
    }

    @Test
    void deveRetornar404AoReativarClienteInexistente()
            throws Exception {

        when(clienteService.reativar(10L))
                .thenThrow(
                        new RecursoNaoEncontradoException(
                                "Cliente não encontrado."
                        )
                );

        mvc.perform(
                post(ROTA_REATIVACAO)
                        .with(user("1").roles("GERENTE"))
        )
                .andExpect(status().isNotFound());
    }

    @Test
    void deveRetornar409ParaClienteJaInativo()
            throws Exception {

        when(clienteService.inativar(10L))
                .thenThrow(
                        new ConflitoException(
                                "O cliente já está inativo."
                        )
                );

        mvc.perform(
                post(ROTA_INATIVACAO)
                        .with(user("1").roles("GERENTE"))
        )
                .andExpect(status().isConflict())

                .andExpect(
                        jsonPath("$.detail")
                                .value("O cliente já está inativo.")
                );
    }

    @Test
    void deveRetornar409ParaClienteJaAtivo()
            throws Exception {

        when(clienteService.reativar(10L))
                .thenThrow(
                        new ConflitoException(
                                "O cliente já está ativo."
                        )
                );

        mvc.perform(
                post(ROTA_REATIVACAO)
                        .with(user("1").roles("GERENTE"))
        )
                .andExpect(status().isConflict())

                .andExpect(
                        jsonPath("$.detail")
                                .value("O cliente já está ativo.")
                );
    }

    @Test
    void deveRetornar409ParaClienteAnonimizado()
            throws Exception {

        when(clienteService.reativar(10L))
                .thenThrow(
                        new ConflitoException(
                                "Clientes anonimizados não podem ser reativados."
                        )
                );

        mvc.perform(
                post(ROTA_REATIVACAO)
                        .with(user("1").roles("GERENTE"))
        )
                .andExpect(status().isConflict());
    }

    @Test
    void devePreservarInadimplenciaNaRespostaDeReativacao()
            throws Exception {

        when(clienteService.reativar(10L))
                .thenReturn(
                        criarResposta(
                                true,
                                StatusAdimplencia.INADIMPLENTE
                        )
                );

        mvc.perform(
                post(ROTA_REATIVACAO)
                        .with(user("1").roles("GERENTE"))
        )
                .andExpect(status().isOk())

                .andExpect(
                        jsonPath("$.ativo").value(true)
                )

                .andExpect(
                        jsonPath("$.statusAdimplencia")
                                .value("INADIMPLENTE")
                );
    }
}
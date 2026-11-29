package br.ufs.ziploc.cliente.controller;

import br.ufs.ziploc.acesso.api.UsuarioApi;

import br.ufs.ziploc.cliente.domain.StatusAdimplencia;

import br.ufs.ziploc.cliente.dto.ClienteRequestDTO;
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

import org.springframework.http.MediaType;

import org.springframework.test.context.bean.override.mockito.MockitoBean;

import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;

import static org.mockito.Mockito.*;

import static org.springframework.security.test.web.servlet.request
        .SecurityMockMvcRequestPostProcessors.user;

import static org.springframework.test.web.servlet.request
        .MockMvcRequestBuilders.put;

import static org.springframework.test.web.servlet.result
        .MockMvcResultMatchers.*;

@WebMvcTest(ClienteController.class)
@Import(SecurityConfig.class)
class ClienteAtualizacaoControllerTest {

    private static final String ROTA =
            "/api/clientes/10";

    private static final String PAYLOAD_VALIDO = """
            {
                "razaoSocial": "Empresa Atualizada LTDA",
                "cnpj": "11222333000181",
                "representanteNome": "Novo Representante",
                "representanteCpf": "52998224725",
                "email": "novo@empresa.test",
                "telefone": "79988887777",
                "cep": "49000-000",
                "logradouro": "Rua Atualizada",
                "numero": "200",
                "complemento": "Sala 02",
                "bairro": "Centro",
                "cidade": "Aracaju",
                "uf": "SE"
            }
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private ClienteService clienteService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UsuarioApi usuarioApi;

    private ClienteResponseDTO criarResposta() {

        return new ClienteResponseDTO(
                10L,

                1L,

                "Empresa Atualizada LTDA",

                "11222333000181",

                "Novo Representante",

                "52998224725",

                "novo@empresa.test",

                "79988887777",

                "49000000",

                "Rua Atualizada",

                "200",

                "Sala 02",

                "Centro",

                "Aracaju",

                "SE",

                StatusAdimplencia.ADIMPLENTE,

                true,

                Instant.now(),

                null
        );
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "GERENTE",
            "ATENDENTE"
    })
    void devePermitirAtualizacaoParaPerfilAutorizado(
            String perfil
    ) throws Exception {

        when(
                clienteService.atualizar(
                        eq(10L),
                        any(ClienteRequestDTO.class)
                )
        ).thenReturn(criarResposta());

        mvc.perform(
                put(ROTA)

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(PAYLOAD_VALIDO)

                        .with(
                                user("1").roles(perfil)
                        )
        )
                .andExpect(status().isOk())

                .andExpect(
                        jsonPath("$.id").value(10)
                )

                .andExpect(
                        jsonPath("$.razaoSocial")
                                .value("Empresa Atualizada LTDA")
                )

                .andExpect(
                        jsonPath("$.cnpj")
                                .value("11222333000181")
                )

                .andExpect(
                        jsonPath("$.ativo").value(true)
                )

                .andExpect(
                        jsonPath("$.statusAdimplencia")
                                .value("ADIMPLENTE")
                );

        verify(clienteService).atualizar(
                eq(10L),
                any(ClienteRequestDTO.class)
        );
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "FINANCEIRO",
            "ESTOQUISTA",
            "TECNICO"
    })
    void deveBloquearAtualizacaoParaPerfilNaoAutorizado(
            String perfil
    ) throws Exception {

        mvc.perform(
                put(ROTA)

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(PAYLOAD_VALIDO)

                        .with(
                                user("2").roles(perfil)
                        )
        )
                .andExpect(
                        status().isForbidden()
                );

        verifyNoInteractions(clienteService);
    }

    @Test
    void deveBloquearUsuarioNaoAutenticado()
            throws Exception {

        mvc.perform(
                put(ROTA)

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(PAYLOAD_VALIDO)
        )
                .andExpect(
                        status().isUnauthorized()
                );

        verifyNoInteractions(clienteService);
    }

    @Test
    void deveRejeitarRazaoSocialVazia()
            throws Exception {

        String payload = PAYLOAD_VALIDO.replace(
                "Empresa Atualizada LTDA",
                ""
        );

        mvc.perform(
                put(ROTA)

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(payload)

                        .with(
                                user("1").roles("GERENTE")
                        )
        )
                .andExpect(
                        status().isBadRequest()
                )

                .andExpect(
                        jsonPath("$.campos.razaoSocial")
                                .exists()
                );

        verifyNoInteractions(clienteService);
    }

    @Test
    void deveRejeitarEmailInvalido()
            throws Exception {

        String payload = PAYLOAD_VALIDO.replace(
                "novo@empresa.test",
                "email-invalido"
        );

        mvc.perform(
                put(ROTA)

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(payload)

                        .with(
                                user("1").roles("ATENDENTE")
                        )
        )
                .andExpect(
                        status().isBadRequest()
                )

                .andExpect(
                        jsonPath("$.campos.email")
                                .exists()
                );

        verifyNoInteractions(clienteService);
    }

    @Test
    void deveRetornar404ParaClienteInexistente()
            throws Exception {

        when(
                clienteService.atualizar(
                        eq(10L),
                        any(ClienteRequestDTO.class)
                )
        ).thenThrow(
                new RecursoNaoEncontradoException(
                        "Cliente não encontrado com id: 10"
                )
        );

        mvc.perform(
                put(ROTA)

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(PAYLOAD_VALIDO)

                        .with(
                                user("1").roles("GERENTE")
                        )
        )
                .andExpect(
                        status().isNotFound()
                );
    }

    @Test
    void deveRetornar409QuandoTentarAlterarCnpj()
            throws Exception {

        when(
                clienteService.atualizar(
                        eq(10L),
                        any(ClienteRequestDTO.class)
                )
        ).thenThrow(
                new ConflitoException(
                        "O CNPJ do cliente não pode ser alterado."
                )
        );

        mvc.perform(
                put(ROTA)

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(PAYLOAD_VALIDO)

                        .with(
                                user("1").roles("GERENTE")
                        )
        )
                .andExpect(
                        status().isConflict()
                )

                .andExpect(
                        jsonPath("$.detail").value(
                                "O CNPJ do cliente não pode ser alterado."
                        )
                );
    }

    @Test
    void deveRetornar409ParaClienteAnonimizado()
            throws Exception {

        when(
                clienteService.atualizar(
                        eq(10L),
                        any(ClienteRequestDTO.class)
                )
        ).thenThrow(
                new ConflitoException(
                        "Clientes anonimizados não podem ter seus dados cadastrais alterados."
                )
        );

        mvc.perform(
                put(ROTA)

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(PAYLOAD_VALIDO)

                        .with(
                                user("1").roles("GERENTE")
                        )
        )
                .andExpect(
                        status().isConflict()
                );
    }

    @Test
    void deveRetornar422ParaCnpjInvalido()
            throws Exception {

        when(
                clienteService.atualizar(
                        eq(10L),
                        any(ClienteRequestDTO.class)
                )
        ).thenThrow(
                new IllegalArgumentException(
                        "CNPJ inválido."
                )
        );

        mvc.perform(
                put(ROTA)

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(PAYLOAD_VALIDO)

                        .with(
                                user("1").roles("ATENDENTE")
                        )
        )
                .andExpect(
                        status().is(422)
                );
    }
}
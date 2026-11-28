package br.ufs.ziploc.cliente.controller;

import br.ufs.ziploc.acesso.api.LocadoraApi;
import br.ufs.ziploc.acesso.api.ParametrosLocadoraDTO;
import br.ufs.ziploc.acesso.api.UsuarioApi;

import br.ufs.ziploc.cliente.domain.StatusAdimplencia;

import br.ufs.ziploc.cliente.dto.RegistrarInadimplenciaManualDTO;
import br.ufs.ziploc.cliente.dto.InadimplenciaManualResponseDTO;

import br.ufs.ziploc.cliente.service.InadimplenciaManualService;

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

import org.springframework.security.access.AccessDeniedException;

import org.springframework.test.context.bean.override.mockito.MockitoBean;

import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.*;

import static org.mockito.Mockito.*;

import static org.springframework.security.test.web.servlet.request
        .SecurityMockMvcRequestPostProcessors.user;

import static org.springframework.test.web.servlet.request
        .MockMvcRequestBuilders.post;

import static org.springframework.test.web.servlet.result
        .MockMvcResultMatchers.*;

@WebMvcTest(InadimplenciaManualController.class)
@Import(SecurityConfig.class)
class InadimplenciaManualControllerTest {

    private static final String ROTA =
            "/api/clientes/10/inadimplencia";

    private static final String JUSTIFICATIVA =
            "Descumprimento de obrigação contratual.";

    private static final String PAYLOAD_VALIDO = """
            {
                "justificativa": "Descumprimento de obrigação contratual."
            }
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private InadimplenciaManualService service;

    @MockitoBean
    private LocadoraApi locadoraApi;

    @MockitoBean
    private UsuarioApi usuarioApi;

    @MockitoBean
    private JwtService jwtService;

    private void configurarLocadora() {

        ParametrosLocadoraDTO parametros =
                mock(ParametrosLocadoraDTO.class);

        when(parametros.id())
                .thenReturn(1L);

        when(locadoraApi.obterParametros())
                .thenReturn(parametros);
    }

    private InadimplenciaManualResponseDTO respostaValida() {

        return new InadimplenciaManualResponseDTO(

                100L,

                10L,

                2L,

                3,

                JUSTIFICATIVA,

                Instant.parse(
                        "2026-11-28T19:30:00Z"
                ),

                StatusAdimplencia.INADIMPLENTE
        );
    }

    @Test
    void deveRegistrarInadimplenciaPeloGerente()
            throws Exception {

        configurarLocadora();

        when(
                service.registrar(

                        eq(10L),

                        eq(1L),

                        eq(2L),

                        any(RegistrarInadimplenciaManualDTO.class)
                )
        ).thenReturn(respostaValida());

        mvc.perform(

                post(ROTA)

                        .with(
                                user("2").roles("GERENTE")
                        )

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(PAYLOAD_VALIDO)
        )

                .andExpect(status().isCreated())

                .andExpect(
                        jsonPath("$.id").value(100)
                )

                .andExpect(
                        jsonPath("$.clienteId").value(10)
                )

                .andExpect(
                        jsonPath("$.gerenteId").value(2)
                )

                .andExpect(
                        jsonPath("$.ciclo").value(3)
                )

                .andExpect(
                        jsonPath("$.justificativa")
                                .value(JUSTIFICATIVA)
                )

                .andExpect(
                        jsonPath("$.dataRegistro").exists()
                )

                .andExpect(
                        jsonPath("$.statusAdimplencia")
                                .value("INADIMPLENTE")
                );

        verify(service)
                .registrar(

                        eq(10L),

                        eq(1L),

                        eq(2L),

                        eq(
                                new RegistrarInadimplenciaManualDTO(
                                        JUSTIFICATIVA
                                )
                        )
                );
    }

    @ParameterizedTest
    @ValueSource(strings = {

            "ATENDENTE",

            "FINANCEIRO",

            "ESTOQUISTA",

            "TECNICO"

    })
    void deveBloquearPerfisNaoAutorizados(
            String perfil
    ) throws Exception {

        mvc.perform(

                post(ROTA)

                        .with(user("2").roles(perfil))

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(PAYLOAD_VALIDO)
        )

                .andExpect(
                        status().isForbidden()
                );

        verifyNoInteractions(service);
    }

    @Test
    void deveBloquearUsuarioNaoAutenticado()
            throws Exception {

        mvc.perform(

                post(ROTA)

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(PAYLOAD_VALIDO)
        )

                .andExpect(
                        status().isUnauthorized()
                );

        verifyNoInteractions(service);
    }

    @ParameterizedTest
    @ValueSource(strings = {

            "{}",

            "{\"justificativa\":null}",

            "{\"justificativa\":\"\"}",

            "{\"justificativa\":\"   \"}"

    })
    void deveRejeitarJustificativaAusenteOuVazia(
            String payload
    ) throws Exception {

        mvc.perform(

                post(ROTA)

                        .with(
                                user("2").roles("GERENTE")
                        )

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(payload)
        )

                .andExpect(
                        status().isBadRequest()
                );

        verifyNoInteractions(service);
    }

    @Test
    void deveRejeitarJustificativaAcimaDoLimite()
            throws Exception {

        String payload =
                "{\"justificativa\":\""
                        + "A".repeat(2001)
                        + "\"}";

        mvc.perform(

                post(ROTA)

                        .with(
                                user("2").roles("GERENTE")
                        )

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(payload)
        )

                .andExpect(
                        status().isBadRequest()
                );

        verifyNoInteractions(service);
    }

    @Test
    void deveAceitarJustificativaNoLimite()
            throws Exception {

        configurarLocadora();

        when(
                service.registrar(

                        eq(10L),

                        eq(1L),

                        eq(2L),

                        any(RegistrarInadimplenciaManualDTO.class)
                )
        ).thenReturn(respostaValida());

        String justificativa =
                "A".repeat(2000);

        String payload =
                "{\"justificativa\":\""
                        + justificativa
                        + "\"}";

        mvc.perform(

                post(ROTA)

                        .with(
                                user("2").roles("GERENTE")
                        )

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(payload)
        )

                .andExpect(
                        status().isCreated()
                );

        verify(service)
                .registrar(

                        10L,

                        1L,

                        2L,

                        new RegistrarInadimplenciaManualDTO(
                                justificativa
                        )
                );
    }

    @Test
    void deveRetornar404ParaClienteInexistente()
            throws Exception {

        configurarLocadora();

        when(
                service.registrar(

                        eq(10L),

                        eq(1L),

                        eq(2L),

                        any(RegistrarInadimplenciaManualDTO.class)
                )
        ).thenThrow(
                new RecursoNaoEncontradoException(
                        "Cliente não encontrado."
                )
        );

        mvc.perform(

                post(ROTA)

                        .with(
                                user("2").roles("GERENTE")
                        )

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(PAYLOAD_VALIDO)
        )

                .andExpect(
                        status().isNotFound()
                );
    }

    @Test
    void deveRetornar409ParaClienteInativo()
            throws Exception {

        configurarLocadora();

        when(
                service.registrar(

                        eq(10L),

                        eq(1L),

                        eq(2L),

                        any(RegistrarInadimplenciaManualDTO.class)
                )
        ).thenThrow(
                new ConflitoException(
                        "Não é possível registrar inadimplência "
                                + "manual para um cliente inativo."
                )
        );

        mvc.perform(

                post(ROTA)

                        .with(
                                user("2").roles("GERENTE")
                        )

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(PAYLOAD_VALIDO)
        )

                .andExpect(
                        status().isConflict()
                );
    }

    @Test
    void deveRetornar409ParaClienteJaInadimplente()
            throws Exception {

        configurarLocadora();

        when(
                service.registrar(

                        eq(10L),

                        eq(1L),

                        eq(2L),

                        any(RegistrarInadimplenciaManualDTO.class)
                )
        ).thenThrow(
                new ConflitoException(
                        "O cliente já está inadimplente."
                )
        );

        mvc.perform(

                post(ROTA)

                        .with(
                                user("2").roles("GERENTE")
                        )

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(PAYLOAD_VALIDO)
        )

                .andExpect(
                        status().isConflict()
                );
    }

    @Test
    void deveBloquearGerenteSemVinculoAtivo()
            throws Exception {

        configurarLocadora();

        when(
                service.registrar(

                        eq(10L),

                        eq(1L),

                        eq(2L),

                        any(RegistrarInadimplenciaManualDTO.class)
                )
        ).thenThrow(
                new AccessDeniedException(
                        "Gerente não autorizado."
                )
        );

        mvc.perform(

                post(ROTA)

                        .with(
                                user("2").roles("GERENTE")
                        )

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(PAYLOAD_VALIDO)
        )

                .andExpect(
                        status().isForbidden()
                );
    }

    @Test
    void deveObterGerenteDaSessaoAutenticada()
            throws Exception {

        configurarLocadora();

        when(
                service.registrar(

                        eq(10L),

                        eq(1L),

                        eq(99L),

                        any(RegistrarInadimplenciaManualDTO.class)
                )
        ).thenReturn(
                new InadimplenciaManualResponseDTO(

                        100L,

                        10L,

                        99L,

                        3,

                        JUSTIFICATIVA,

                        Instant.now(),

                        StatusAdimplencia.INADIMPLENTE
                )
        );

        mvc.perform(

                post(ROTA)

                        .with(
                                user("99").roles("GERENTE")
                        )

                        .contentType(
                                MediaType.APPLICATION_JSON
                        )

                        .content(PAYLOAD_VALIDO)
        )

                .andExpect(
                        status().isCreated()
                )

                .andExpect(
                        jsonPath("$.gerenteId").value(99)
                );

        verify(service)
                .registrar(

                        eq(10L),

                        eq(1L),

                        eq(99L),

                        any(RegistrarInadimplenciaManualDTO.class)
                );
    }
}
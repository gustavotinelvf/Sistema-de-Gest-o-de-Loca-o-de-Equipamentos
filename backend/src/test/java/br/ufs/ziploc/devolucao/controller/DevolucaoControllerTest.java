package br.ufs.ziploc.devolucao.controller;

import br.ufs.ziploc.acesso.api.LocadoraApi;
import br.ufs.ziploc.acesso.api.UsuarioApi;
import br.ufs.ziploc.devolucao.dto.DevolucaoDto;
import br.ufs.ziploc.devolucao.dto.RegistrarDevolucaoDto;
import br.ufs.ziploc.devolucao.service.DevolucaoService;
import br.ufs.ziploc.shared.seguranca.JwtService;
import br.ufs.ziploc.shared.seguranca.SecurityConfig;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.Answers;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Instant;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(DevolucaoController.class)
@Import(SecurityConfig.class)
class DevolucaoControllerTest {

    private static final String URL = "/api/devolucoes";
    private static final String CORPO =
            """
            {"itemContratoId":34,"observacoes":"Equipamento conferido"}
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private DevolucaoService devolucaoService;

    @MockitoBean(answers = Answers.RETURNS_DEEP_STUBS)
    private LocadoraApi locadoraApi;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UsuarioApi usuarioApi;

    @Test
    void financeiroPodeRegistrarDevolucao() throws Exception {
        when(locadoraApi.obterParametros().id()).thenReturn(1L);
        when(devolucaoService.registrar(
                new RegistrarDevolucaoDto(34L, "Equipamento conferido"),
                1L,
                7L))
                .thenReturn(new DevolucaoDto(
                        12L,
                        34L,
                        Instant.parse("2026-11-28T10:00:00Z"),
                        "Equipamento conferido",
                        new BigDecimal("0.00")));

        mvc.perform(post(URL)
                        .with(user("7").roles("FINANCEIRO"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(CORPO))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(12))
                .andExpect(jsonPath("$.itemContratoId").value(34))
                .andExpect(jsonPath("$.observacoes")
                        .value("Equipamento conferido"));

        verify(devolucaoService).registrar(
                new RegistrarDevolucaoDto(34L, "Equipamento conferido"),
                1L,
                7L);
    }

    @ParameterizedTest
    @ValueSource(strings = {"ATENDENTE", "ESTOQUISTA"})
    void perfisSemPermissaoNaoPodemRegistrarDevolucao(String perfil)
            throws Exception {
        mvc.perform(post(URL)
                        .with(user("7").roles(perfil))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(CORPO))
                .andExpect(status().isForbidden());

        verifyNoInteractions(devolucaoService, locadoraApi);
    }
}

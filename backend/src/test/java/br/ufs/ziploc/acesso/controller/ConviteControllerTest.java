package br.ufs.ziploc.acesso.controller;

import br.ufs.ziploc.acesso.api.UsuarioApi;
import br.ufs.ziploc.acesso.domain.Perfil;
import br.ufs.ziploc.acesso.domain.StatusConvite;
import br.ufs.ziploc.acesso.domain.StatusUsuario;
import br.ufs.ziploc.acesso.dto.AceitarConviteRequestDTO;
import br.ufs.ziploc.acesso.dto.AceiteConviteResponseDTO;
import br.ufs.ziploc.acesso.dto.ConviteResponseDTO;
import br.ufs.ziploc.acesso.dto.EnviarConviteRequestDTO;
import br.ufs.ziploc.acesso.service.ConviteService;
import br.ufs.ziploc.shared.exception.ConflitoException;
import br.ufs.ziploc.shared.exception.RecursoNaoEncontradoException;
import br.ufs.ziploc.shared.seguranca.JwtService;
import br.ufs.ziploc.shared.seguranca.SecurityConfig;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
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
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(ConviteController.class)
@Import(SecurityConfig.class)
class ConviteControllerTest {

    private static final String PAYLOAD_ENVIAR = """
            {
              "nome": "Ana Souza",
              "email": "ana@ziploc.com",
              "perfil": "ATENDENTE",
              "cargo": "Atendente Comercial"
            }
            """;

    private static final String PAYLOAD_ACEITE = """
            {
              "senha": "SenhaForte123",
              "cpf": "12345678901"
            }
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private ConviteService conviteService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UsuarioApi usuarioApi;

    private ConviteResponseDTO criarConviteResponse() {
        Instant agora = Instant.now();
        return new ConviteResponseDTO(
                20L, 10L, "Ana Souza", "ana@ziploc.com",
                Perfil.ATENDENTE, "Atendente Comercial",
                StatusUsuario.PENDENTE, StatusConvite.PENDENTE,
                agora, agora.plus(48, ChronoUnit.HOURS), null
        );
    }

    @Test
    void deveEnviarConviteComoGerenteRetornando201_RF029_RF032() throws Exception {
        when(conviteService.enviar(any(EnviarConviteRequestDTO.class))).thenReturn(criarConviteResponse());

        mvc.perform(post("/api/convites")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PAYLOAD_ENVIAR)
                        .with(user("1").roles("GERENTE")))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "http://localhost/api/convites/20"))
                .andExpect(jsonPath("$.id").value(20))
                .andExpect(jsonPath("$.email").value("ana@ziploc.com"))
                .andExpect(jsonPath("$.status").value("PENDENTE"));
    }

    @Test
    void deveRetornar401AoEnviarConviteSemAutenticacao() throws Exception {
        mvc.perform(post("/api/convites")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PAYLOAD_ENVIAR))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(conviteService);
    }

    @ParameterizedTest
    @ValueSource(strings = {"ATENDENTE", "ESTOQUISTA", "TECNICO", "FINANCEIRO"})
    void deveRetornar403AoEnviarConviteParaPerfisSemPermissao(String perfil) throws Exception {
        mvc.perform(post("/api/convites")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PAYLOAD_ENVIAR)
                        .with(user("2").roles(perfil)))
                .andExpect(status().isForbidden());

        verifyNoInteractions(conviteService);
    }

    @Test
    void deveRetornar400AoEnviarConviteComCamposInvalidos() throws Exception {
        String payloadInvalido = """
                {
                  "nome": "",
                  "email": "email-invalido",
                  "perfil": null
                }
                """;

        mvc.perform(post("/api/convites")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payloadInvalido)
                        .with(user("1").roles("GERENTE")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.nome").exists())
                .andExpect(jsonPath("$.campos.email").exists())
                .andExpect(jsonPath("$.campos.perfil").exists());

        verifyNoInteractions(conviteService);
    }

    @Test
    void deveRetornar409AoEnviarConviteParaEmailDuplicado() throws Exception {
        when(conviteService.enviar(any(EnviarConviteRequestDTO.class)))
                .thenThrow(new ConflitoException("Já existe um usuário cadastrado com o e-mail informado."));

        mvc.perform(post("/api/convites")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PAYLOAD_ENVIAR)
                        .with(user("1").roles("GERENTE")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Já existe um usuário cadastrado com o e-mail informado."));
    }

    @Test
    void deveListarConvitesComoGerenteRetornando200() throws Exception {
        when(conviteService.listar()).thenReturn(List.of(criarConviteResponse()));

        mvc.perform(get("/api/convites")
                        .with(user("1").roles("GERENTE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(20))
                .andExpect(jsonPath("$[0].email").value("ana@ziploc.com"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"ATENDENTE", "ESTOQUISTA", "TECNICO", "FINANCEIRO"})
    void deveRetornar403AoListarConvitesParaPerfisSemPermissao(String perfil) throws Exception {
        mvc.perform(get("/api/convites")
                        .with(user("2").roles(perfil)))
                .andExpect(status().isForbidden());

        verifyNoInteractions(conviteService);
    }

    @Test
    void devePermitirAceitePublicoSemAutenticacaoRetornando200_RF033_RF051() throws Exception {
        AceiteConviteResponseDTO resposta = new AceiteConviteResponseDTO(
                10L, "Ana Souza", "ana@ziploc.com",
                Perfil.ATENDENTE, StatusUsuario.ATIVO, Instant.now()
        );
        when(conviteService.aceitar(eq("token-publico"), any(AceitarConviteRequestDTO.class)))
                .thenReturn(resposta);

        mvc.perform(post("/api/convites/token-publico/aceite")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PAYLOAD_ACEITE))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.usuarioId").value(10))
                .andExpect(jsonPath("$.status").value("ATIVO"));
    }

    @Test
    void deveRetornar400NoAceiteQuandoSenhaForCurta() throws Exception {
        mvc.perform(post("/api/convites/token-publico/aceite")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senha\": \"123\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.senha").exists());

        verifyNoInteractions(conviteService);
    }

    @Test
    void deveRetornar404NoAceiteQuandoTokenNaoExistir_RF033() throws Exception {
        when(conviteService.aceitar(eq("inexistente"), any(AceitarConviteRequestDTO.class)))
                .thenThrow(new RecursoNaoEncontradoException("Convite não encontrado."));

        mvc.perform(post("/api/convites/inexistente/aceite")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PAYLOAD_ACEITE))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Convite não encontrado."));
    }

    @Test
    void deveRetornar409NoAceiteQuandoConviteEstiverVencidoOuJaUtilizado_RD017() throws Exception {
        when(conviteService.aceitar(eq("vencido"), any(AceitarConviteRequestDTO.class)))
                .thenThrow(new IllegalStateException("Não é possível aceitar um convite vencido (RD017)"));

        mvc.perform(post("/api/convites/vencido/aceite")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(PAYLOAD_ACEITE))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Não é possível aceitar um convite vencido (RD017)"));
    }

    @Test
    void deveRetornar422NoAceiteQuandoGerenteNaoInformarCpf_RD016() throws Exception {
        when(conviteService.aceitar(eq("token-gerente"), any(AceitarConviteRequestDTO.class)))
                .thenThrow(new IllegalArgumentException("CPF é obrigatório para o perfil GERENTE (RD016)"));

        mvc.perform(post("/api/convites/token-gerente/aceite")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senha\": \"SenhaForte123\"}"))
                .andExpect(status().is(422))
                .andExpect(jsonPath("$.detail").value("CPF é obrigatório para o perfil GERENTE (RD016)"));
    }
}
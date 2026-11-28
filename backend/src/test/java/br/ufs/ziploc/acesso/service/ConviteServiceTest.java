package br.ufs.ziploc.acesso.service;

import br.ufs.ziploc.acesso.api.LocadoraApi;
import br.ufs.ziploc.acesso.api.ParametrosLocadoraDTO;
import br.ufs.ziploc.acesso.domain.Convite;
import br.ufs.ziploc.acesso.domain.Perfil;
import br.ufs.ziploc.acesso.domain.StatusConvite;
import br.ufs.ziploc.acesso.domain.StatusUsuario;
import br.ufs.ziploc.acesso.domain.Usuario;
import br.ufs.ziploc.acesso.dto.AceitarConviteRequestDTO;
import br.ufs.ziploc.acesso.dto.AceiteConviteResponseDTO;
import br.ufs.ziploc.acesso.dto.ConviteResponseDTO;
import br.ufs.ziploc.acesso.dto.EnviarConviteRequestDTO;
import br.ufs.ziploc.acesso.repository.ConviteRepository;
import br.ufs.ziploc.acesso.repository.UsuarioRepository;
import br.ufs.ziploc.integracao.email.EmailParaEnvioEvent;
import br.ufs.ziploc.shared.exception.ConflitoException;
import br.ufs.ziploc.shared.exception.RecursoNaoEncontradoException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ConviteServiceTest {

    @Mock
    private ConviteRepository conviteRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private LocadoraApi locadoraApi;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    private ConviteService conviteService;

    @BeforeEach
    void configurar() {
        conviteService = new ConviteService(
                conviteRepository,
                usuarioRepository,
                locadoraApi,
                passwordEncoder,
                eventPublisher,
                "http://localhost:5173/",
                48L
        );
    }

    private void simularLocadora(Long id, String razaoSocial) {
        ParametrosLocadoraDTO parametros = mock(ParametrosLocadoraDTO.class);
        when(parametros.id()).thenReturn(id);
        lenient().when(parametros.razaoSocial()).thenReturn(razaoSocial);
        when(locadoraApi.obterParametros()).thenReturn(parametros);
    }

    @Test
    void deveEnviarConviteCriandoUsuarioPendenteSalvandoHashEPublicandoEvento_RF029_RF032() {
        EnviarConviteRequestDTO request = new EnviarConviteRequestDTO(
                "Ana Souza",
                "Ana.Souza@ZipLoc.com",
                Perfil.ATENDENTE,
                "Atendente Comercial"
        );
        when(usuarioRepository.existsByEmail("ana.souza@ziploc.com")).thenReturn(false);
        simularLocadora(1L, "ZipLoc Equipamentos");
        when(usuarioRepository.saveAndFlush(any(Usuario.class))).thenAnswer(inv -> {
            Usuario u = inv.getArgument(0);
            ReflectionTestUtils.setField(u, "id", 10L);
            return u;
        });
        when(conviteRepository.saveAndFlush(any(Convite.class))).thenAnswer(inv -> {
            Convite c = inv.getArgument(0);
            ReflectionTestUtils.setField(c, "id", 20L);
            return c;
        });

        ConviteResponseDTO resposta = conviteService.enviar(request);

        assertEquals(20L, resposta.id());
        assertEquals(10L, resposta.usuarioId());
        assertEquals("Ana Souza", resposta.nome());
        assertEquals("ana.souza@ziploc.com", resposta.email());
        assertEquals(Perfil.ATENDENTE, resposta.perfil());
        assertEquals(StatusUsuario.PENDENTE, resposta.statusUsuario());
        assertEquals(StatusConvite.PENDENTE, resposta.status());

        ArgumentCaptor<Convite> conviteCaptor = ArgumentCaptor.forClass(Convite.class);
        verify(conviteRepository).saveAndFlush(conviteCaptor.capture());

        ArgumentCaptor<EmailParaEnvioEvent> eventoCaptor = ArgumentCaptor.forClass(EmailParaEnvioEvent.class);
        verify(eventPublisher).publishEvent(eventoCaptor.capture());

        String corpo = eventoCaptor.getValue().mensagem().corpo();
        assertEquals("ana.souza@ziploc.com", eventoCaptor.getValue().mensagem().destinatario());
        assertTrue(corpo.contains("http://localhost:5173/convites/"));

        String prefixo = "http://localhost:5173/convites/";
        int inicio = corpo.indexOf(prefixo) + prefixo.length();
        int fim = corpo.indexOf('\n', inicio);
        String tokenEnviado = corpo.substring(inicio, fim).trim();

        assertEquals(Convite.hashDoToken(tokenEnviado), conviteCaptor.getValue().getTokenHash());
    }

    @Test
    void deveRejeitarEnvioQuandoEmailJaExistir_RF029() {
        EnviarConviteRequestDTO request = new EnviarConviteRequestDTO(
                "Ana Souza", "ana@ziploc.com", Perfil.ATENDENTE, null
        );
        when(usuarioRepository.existsByEmail("ana@ziploc.com")).thenReturn(true);

        assertThrows(ConflitoException.class, () -> conviteService.enviar(request));
        verifyNoInteractions(conviteRepository, eventPublisher, locadoraApi);
    }

    @Test
    void deveListarConvitesDaLocadora() {
        simularLocadora(1L, "ZipLoc Equipamentos");
        Usuario usuario = Usuario.criarPendente(1L, "Carlos", "carlos@ziploc.com", Perfil.TECNICO, "Técnico");
        ReflectionTestUtils.setField(usuario, "id", 15L);
        Convite convite = Convite.criar(usuario, Convite.hashDoToken("token-lista"), Instant.now().plus(24, ChronoUnit.HOURS));
        ReflectionTestUtils.setField(convite, "id", 30L);

        when(conviteRepository.findAllByLocadoraId(1L)).thenReturn(List.of(convite));

        List<ConviteResponseDTO> lista = conviteService.listar();

        assertEquals(1, lista.size());
        assertEquals(30L, lista.get(0).id());
        assertEquals("carlos@ziploc.com", lista.get(0).email());
        assertEquals(StatusConvite.PENDENTE, lista.get(0).status());
    }

    @Test
    void deveAceitarConviteAtivandoUsuarioComSenhaHashECpfLimpo_RF033_RF051() {
        String token = "token-secreto-valido";
        String tokenHash = Convite.hashDoToken(token);

        Usuario usuario = Usuario.criarPendente(1L, "Marina", "marina@ziploc.com", Perfil.GERENTE, "Gerente");
        ReflectionTestUtils.setField(usuario, "id", 12L);
        Convite convite = Convite.criar(usuario, tokenHash, Instant.now().plus(24, ChronoUnit.HOURS));

        when(conviteRepository.findByTokenHash(tokenHash)).thenReturn(Optional.of(convite));
        when(usuarioRepository.findByCpf("12345678901")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("SenhaForte123")).thenReturn("$2a$10$hashsimulado");

        AceiteConviteResponseDTO resposta = conviteService.aceitar(
                token, new AceitarConviteRequestDTO("SenhaForte123", "123.456.789-01")
        );

        assertEquals(12L, resposta.usuarioId());
        assertEquals(StatusUsuario.ATIVO, resposta.status());
        assertNotNull(resposta.dataAtivacao());
        assertEquals(StatusConvite.ACEITO, convite.getStatus());
        assertEquals("12345678901", usuario.getCpf());
        assertEquals("$2a$10$hashsimulado", usuario.getSenhaHash());
        verify(usuarioRepository).saveAndFlush(usuario);
        verify(conviteRepository).saveAndFlush(convite);
    }

    @Test
    void deveLancarNotFoundQuandoTokenNaoExistir_RF033() {
        String token = "token-inexistente";
        when(conviteRepository.findByTokenHash(Convite.hashDoToken(token))).thenReturn(Optional.empty());

        assertThrows(
                RecursoNaoEncontradoException.class,
                () -> conviteService.aceitar(token, new AceitarConviteRequestDTO("SenhaForte123", null))
        );
    }

    @Test
    void deveRejeitarAceiteDeConviteVencido_RD017() {
        String token = "token-vencido";
        String tokenHash = Convite.hashDoToken(token);
        Usuario usuario = Usuario.criarPendente(1L, "João", "joao@ziploc.com", Perfil.ESTOQUISTA, null);
        Convite convite = Convite.criar(usuario, tokenHash, Instant.now().plus(1, ChronoUnit.HOURS));
        ReflectionTestUtils.setField(convite, "dataExpiracao", Instant.now().minus(1, ChronoUnit.MINUTES));

        when(conviteRepository.findByTokenHash(tokenHash)).thenReturn(Optional.of(convite));

        assertThrows(
                IllegalStateException.class,
                () -> conviteService.aceitar(token, new AceitarConviteRequestDTO("SenhaForte123", null))
        );
        verify(usuarioRepository, never()).saveAndFlush(any());
    }

    @Test
    void deveRejeitarAceiteDeGerenteSemCpf_RD016() {
        String token = "token-gerente";
        String tokenHash = Convite.hashDoToken(token);
        Usuario usuario = Usuario.criarPendente(1L, "Pedro", "pedro@ziploc.com", Perfil.GERENTE, "Gerente");
        Convite convite = Convite.criar(usuario, tokenHash, Instant.now().plus(24, ChronoUnit.HOURS));

        when(conviteRepository.findByTokenHash(tokenHash)).thenReturn(Optional.of(convite));
        when(passwordEncoder.encode("SenhaForte123")).thenReturn("$2a$10$hash");

        assertThrows(
                IllegalArgumentException.class,
                () -> conviteService.aceitar(token, new AceitarConviteRequestDTO("SenhaForte123", null))
        );
        verify(usuarioRepository, never()).saveAndFlush(any());
    }

    @Test
    void deveRejeitarAceiteQuandoCpfJaEstiverEmUsoPorOutroUsuario_RD016() {
        String token = "token-cpf-duplicado";
        String tokenHash = Convite.hashDoToken(token);
        Usuario convidado = Usuario.criarPendente(1L, "Pedro", "pedro@ziploc.com", Perfil.GERENTE, null);
        ReflectionTestUtils.setField(convidado, "id", 10L);
        Usuario outro = Usuario.criarAtivo(1L, "Outro", "outro@ziploc.com", "$2a$hash", Perfil.GERENTE, "12345678901");
        ReflectionTestUtils.setField(outro, "id", 99L);

        Convite convite = Convite.criar(convidado, tokenHash, Instant.now().plus(24, ChronoUnit.HOURS));

        when(conviteRepository.findByTokenHash(tokenHash)).thenReturn(Optional.of(convite));
        when(usuarioRepository.findByCpf("12345678901")).thenReturn(Optional.of(outro));

        assertThrows(
                ConflitoException.class,
                () -> conviteService.aceitar(token, new AceitarConviteRequestDTO("SenhaForte123", "12345678901"))
        );
        verify(usuarioRepository, never()).saveAndFlush(any());
    }

    @Test
    void deveExpirarConvitesPendentesVencidosEmLote_RF035_RD017() {
        Usuario u1 = Usuario.criarPendente(1L, "U1", "u1@ziploc.com", Perfil.ATENDENTE, null);
        Usuario u2 = Usuario.criarPendente(1L, "U2", "u2@ziploc.com", Perfil.FINANCEIRO, null);
        Convite c1 = Convite.criar(u1, Convite.hashDoToken("t1"), Instant.now().plus(1, ChronoUnit.HOURS));
        Convite c2 = Convite.criar(u2, Convite.hashDoToken("t2"), Instant.now().plus(1, ChronoUnit.HOURS));

        Instant agora = Instant.now().plus(2, ChronoUnit.HOURS);
        when(conviteRepository.findPendentesVencidos(agora)).thenReturn(List.of(c1, c2));

        int expirados = conviteService.expirarVencidos(agora);

        assertEquals(2, expirados);
        assertEquals(StatusConvite.EXPIRADO, c1.getStatus());
        assertEquals(StatusConvite.EXPIRADO, c2.getStatus());
        verify(conviteRepository).saveAll(List.of(c1, c2));
    }
}
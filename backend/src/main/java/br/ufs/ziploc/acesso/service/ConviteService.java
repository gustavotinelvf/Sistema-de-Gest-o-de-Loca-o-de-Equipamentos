package br.ufs.ziploc.acesso.service;

import br.ufs.ziploc.acesso.api.LocadoraApi;
import br.ufs.ziploc.acesso.api.ParametrosLocadoraDTO;
import br.ufs.ziploc.acesso.domain.Convite;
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
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ConviteService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int BYTES_TOKEN = 32;

    private final ConviteRepository conviteRepository;
    private final UsuarioRepository usuarioRepository;
    private final LocadoraApi locadoraApi;
    private final PasswordEncoder passwordEncoder;
    private final ApplicationEventPublisher eventPublisher;
    private final String urlBaseFrontend;
    private final long validadeHoras;

    public ConviteService(
            ConviteRepository conviteRepository,
            UsuarioRepository usuarioRepository,
            LocadoraApi locadoraApi,
            PasswordEncoder passwordEncoder,
            ApplicationEventPublisher eventPublisher,
            @Value("${CORS_ORIGIN:http://localhost:5173}") String urlBaseFrontend,
            @Value("${ziploc.convite.validade-horas:48}") long validadeHoras
    ) {
        this.conviteRepository = conviteRepository;
        this.usuarioRepository = usuarioRepository;
        this.locadoraApi = locadoraApi;
        this.passwordEncoder = passwordEncoder;
        this.eventPublisher = eventPublisher;
        this.urlBaseFrontend = normalizarUrlBase(urlBaseFrontend);
        this.validadeHoras = validadeHoras;
    }

    @Transactional
    public ConviteResponseDTO enviar(EnviarConviteRequestDTO request) {
        String nome = request.nome().trim();
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        String cargo = normalizarOpcional(request.cargo());

        if (usuarioRepository.existsByEmail(email)) {
            throw new ConflitoException("Já existe um usuário cadastrado com o e-mail informado.");
        }

        ParametrosLocadoraDTO locadora = locadoraApi.obterParametros();
        Usuario usuario = Usuario.criarPendente(locadora.id(), nome, email, request.perfil(), cargo);
        usuario = usuarioRepository.saveAndFlush(usuario);

        String tokenEmTexto = gerarTokenSeguro();
        String tokenHash = Convite.hashDoToken(tokenEmTexto);
        Instant dataExpiracao = Instant.now().plus(validadeHoras, ChronoUnit.HOURS);

        Convite convite = Convite.criar(usuario, tokenHash, dataExpiracao);
        convite = conviteRepository.saveAndFlush(convite);

        String linkAceite = urlBaseFrontend + "/convites/" + tokenEmTexto;
        String assunto = "Convite de acesso - " + locadora.razaoSocial();
        String corpo = """
                Olá, %s!

                Você foi convidado(a) para acessar o sistema ZipLoc (%s) com o perfil %s.
                Para definir sua senha e ativar sua conta, acesse o link abaixo:

                %s

                Este convite é válido por %d horas.
                """.formatted(nome, locadora.razaoSocial(), request.perfil(), linkAceite, validadeHoras);

        eventPublisher.publishEvent(EmailParaEnvioEvent.de(email, assunto, corpo));

        return ConviteResponseDTO.de(convite);
    }

    @Transactional(readOnly = true)
    public List<ConviteResponseDTO> listar() {
        Long locadoraId = locadoraApi.obterParametros().id();
        return conviteRepository.findAllByLocadoraId(locadoraId)
                .stream()
                .map(ConviteResponseDTO::de)
                .toList();
    }

    @Transactional
    public AceiteConviteResponseDTO aceitar(String tokenEmTexto, AceitarConviteRequestDTO request) {
        if (tokenEmTexto == null || tokenEmTexto.isBlank()) {
            throw new IllegalArgumentException("Token do convite é obrigatório.");
        }

        String tokenHash = Convite.hashDoToken(tokenEmTexto.trim());
        Convite convite = conviteRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Convite não encontrado."));

        Instant agora = Instant.now();
        convite.aceitar(agora);

        String cpfLimpo = limparCpf(request.cpf());
        Usuario usuario = convite.getUsuario();

        if (cpfLimpo != null) {
            usuarioRepository.findByCpf(cpfLimpo)
                    .filter(existente -> !existente.getId().equals(usuario.getId()))
                    .ifPresent(existente -> {
                        throw new ConflitoException("Já existe um usuário cadastrado com o CPF informado.");
                    });
        }

        String senhaHash = passwordEncoder.encode(request.senha());
        usuario.concluirCadastro(senhaHash, cpfLimpo, agora);

        usuarioRepository.saveAndFlush(usuario);
        conviteRepository.saveAndFlush(convite);

        return AceiteConviteResponseDTO.de(usuario);
    }

    @Transactional
    public int expirarVencidos(Instant agora) {
        List<Convite> vencidos = conviteRepository.findPendentesVencidos(agora);
        for (Convite convite : vencidos) {
            convite.expirar();
        }
        if (!vencidos.isEmpty()) {
            conviteRepository.saveAll(vencidos);
        }
        return vencidos.size();
    }

    private String gerarTokenSeguro() {
        byte[] bytes = new byte[BYTES_TOKEN];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String normalizarOpcional(String valor) {
        return (valor == null || valor.isBlank()) ? null : valor.trim();
    }

    private String limparCpf(String cpf) {
        if (cpf == null || cpf.isBlank()) {
            return null;
        }
        String digitos = cpf.replaceAll("\\D", "");
        return digitos.isEmpty() ? null : digitos;
    }

    private String normalizarUrlBase(String url) {
        if (url == null || url.isBlank()) {
            return "http://localhost:5173";
        }
        String limpa = url.trim();
        return limpa.endsWith("/") ? limpa.substring(0, limpa.length() - 1) : limpa;
    }
}
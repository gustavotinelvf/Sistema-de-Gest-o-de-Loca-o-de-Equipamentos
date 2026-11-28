package br.ufs.ziploc.locacao.controller;

import br.ufs.ziploc.acesso.api.UsuarioApi;
import br.ufs.ziploc.disponibilidade.api.IndisponibilidadeException;
import br.ufs.ziploc.cliente.domain.StatusAdimplencia;
import br.ufs.ziploc.locacao.domain.StatusContrato;
import br.ufs.ziploc.locacao.dto.AnaliseSolicitacaoResponse;
import br.ufs.ziploc.locacao.dto.ContratoDTO;
import br.ufs.ziploc.locacao.dto.ContratoListagemResponse;
import br.ufs.ziploc.locacao.dto.SolicitacaoDTO;
import br.ufs.ziploc.locacao.domain.StatusSolicitacao;
import br.ufs.ziploc.locacao.dto.SolicitacaoResponse;
import br.ufs.ziploc.locacao.dto.SolicitacaoResumo;
import br.ufs.ziploc.locacao.service.SolicitacaoNaoEncontradaException;
import br.ufs.ziploc.locacao.service.SolicitacaoService;
import br.ufs.ziploc.shared.seguranca.JwtService;
import br.ufs.ziploc.shared.seguranca.SecurityConfig;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.math.BigDecimal;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(SolicitacaoController.class)
@Import(SecurityConfig.class)
class SolicitacaoControllerTest {

    private static final String CONDICOES = "Devolver os equipamentos no prazo contratado.";

    @Autowired
    private MockMvc mvc;
    @MockitoBean
    private SolicitacaoService solicitacaoService;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UsuarioApi usuarioApi;

    private MockHttpServletRequestBuilder reprovar(Long id, String corpo) {
        return post("/api/solicitacoes/{id}/reprovacao", id).with(csrf()).with(user("5").roles("GERENTE")).contentType(MediaType.APPLICATION_JSON).content(corpo);
    }

    private MockHttpServletRequestBuilder aprovar(String corpo) {
        return post("/api/solicitacoes/7/aprovacao").with(csrf()).with(user("5").roles("GERENTE")).contentType(MediaType.APPLICATION_JSON).content(corpo);
    }

    @Test
    void registraComUsuarioAutenticado() throws Exception {
        SolicitacaoResponse dto = new SolicitacaoResponse(
                7L,
                1L,
                5L,
                Instant.parse("2026-11-27T12:00:00Z"),
                LocalDate.of(2027, 12, 1),
                LocalDate.of(2027, 12, 10),
                new BigDecimal("1000.00"),
                StatusSolicitacao.PENDENTE,
                null,
                List.of(new SolicitacaoResponse.Item(1L, 2))
        );

        when(solicitacaoService.registrar(any(), eq(5L))).thenReturn(dto);

        mvc.perform(post("/api/solicitacoes")
                .with(csrf())
                .with(user("5").roles("ATENDENTE"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"clienteId\":1,\"dataInicioDesejada\":\"2027-12-01\",\"dataFimDesejada\":\"2027-12-10\",\"itens\":[{\"modeloId\":1,\"quantidade\":2}]}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(7))
                .andExpect(jsonPath("$.clienteId").value(1))
                .andExpect(jsonPath("$.registradoPorId").value(5))
                .andExpect(jsonPath("$.status").value("PENDENTE"))
                .andExpect(jsonPath("$.valorEstimado").value(1000.00))
                .andExpect(jsonPath("$.itens[0].modeloId").value(1))
                .andExpect(jsonPath("$.itens[0].quantidade").value(2));

        verify(solicitacaoService).registrar(any(), eq(5L));
    }

    @Test
    void consultaSolicitacaoComValorEstimado_RF046() throws Exception {
        SolicitacaoResponse dto = new SolicitacaoResponse(
                7L,
                1L,
                5L,
                Instant.parse("2026-11-27T12:00:00Z"),
                LocalDate.of(2027, 12, 1),
                LocalDate.of(2027, 12, 10),
                new BigDecimal("1000.00"),
                StatusSolicitacao.PENDENTE,
                null,
                List.of(new SolicitacaoResponse.Item(1L, 2))
        );

        when(solicitacaoService.buscar(7L)).thenReturn(dto);

        mvc.perform(get("/api/solicitacoes/{id}", 7L)
                .with(user("5").roles("GERENTE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(7))
                .andExpect(jsonPath("$.clienteId").value(1))
                .andExpect(jsonPath("$.registradoPorId").value(5))
                .andExpect(jsonPath("$.dataCriacao").value("2026-11-27T12:00:00Z"))
                .andExpect(jsonPath("$.dataInicioDesejada").value("2027-12-01"))
                .andExpect(jsonPath("$.dataFimDesejada").value("2027-12-10"))
                .andExpect(jsonPath("$.valorEstimado").value(1000.00))
                .andExpect(jsonPath("$.status").value("PENDENTE"))
                .andExpect(jsonPath("$.itens[0].modeloId").value(1))
                .andExpect(jsonPath("$.itens[0].quantidade").value(2));

        verify(solicitacaoService).buscar(7L);
    }

    @Test
    void aprovaERespondeCriado() throws Exception {
        ContratoDTO dto = new ContratoDTO(70L, 7L, 1L, null, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 10), "PLANEJADO", new BigDecimal("1000.00"), new BigDecimal("12.50"), List.of());

        when(solicitacaoService.aprovar(7L, 5L, new BigDecimal("12.50"), CONDICOES)).thenReturn(dto);

        mvc.perform(aprovar("{\"percentualMulta\":12.50,\"condicoesDevolucao\":\"" + CONDICOES + "\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(70))
                .andExpect(jsonPath("$.solicitacaoId").value(7))
                .andExpect(jsonPath("$.status").value("PLANEJADO"))
                .andExpect(jsonPath("$.valorTotal").value(1000.00))
                .andExpect(jsonPath("$.percentualMulta").value(12.50));

        verify(solicitacaoService).aprovar(7L, 5L, new BigDecimal("12.50"), CONDICOES);
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{\"condicoesDevolucao\":\"Motivo\"}", "{\"percentualMulta\":-1,\"condicoesDevolucao\":\"Motivo\"}", "{\"percentualMulta\":100.01,\"condicoesDevolucao\":\"Motivo\"}", "{\"percentualMulta\":1.234,\"condicoesDevolucao\":\"Motivo\"}", ""})
    void recusaPercentualInvalido(String corpo) throws Exception {
        mvc.perform(aprovar(corpo)).andExpect(status().isBadRequest());
        verifyNoInteractions(solicitacaoService);
    }

    @ParameterizedTest
    @ValueSource(strings = {"{\"percentualMulta\":10}", "{\"percentualMulta\":10,\"condicoesDevolucao\":null}", "{\"percentualMulta\":10,\"condicoesDevolucao\":\"\"}", "{\"percentualMulta\":10,\"condicoesDevolucao\":\" \"}"})
    void recusaCondicoesDeDevolucaoInvalidas(String corpo) throws Exception {
        mvc.perform(aprovar(corpo)).andExpect(status().isBadRequest());
        verifyNoInteractions(solicitacaoService);
    }

    @Test
    void respondeConflitoComFaltas() throws Exception {
        when(solicitacaoService.aprovar(any(), any(), any(), anyString())).thenThrow(new IndisponibilidadeException(List.of(new IndisponibilidadeException.Falta(30L, 2, 1))));
        mvc.perform(aprovar("{\"percentualMulta\":10,\"condicoesDevolucao\":\"" + CONDICOES + "\"}")).andExpect(status().isConflict()).andExpect(jsonPath("$.faltas[0].modeloId").value(30));
    }

    @Test
    void respondeConflitoQuandoBancoRecusaReserva() throws Exception {
        when(solicitacaoService.aprovar(any(), any(), any(), anyString())).thenThrow(new DataIntegrityViolationException("falha", new SQLException("viola reserva_sem_sobreposicao", "23P01")));
        mvc.perform(aprovar("{\"percentualMulta\":10,\"condicoesDevolucao\":\"" + CONDICOES + "\"}")).andExpect(status().isConflict()).andExpect(jsonPath("$.detail").value("Uma das unidades já está reservada no período."));
    }

    @Test
    void reprovaComJustificativa() throws Exception {
        SolicitacaoDTO dto = new SolicitacaoDTO(7L, 1L, 2L, 5L, null, null, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 10), "REJEITADA", "Motivo", List.of());
        when(solicitacaoService.reprovar(7L, 5L, "Motivo")).thenReturn(dto);
        mvc.perform(reprovar(7L, "{\"justificativa\":\"Motivo\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("REJEITADA")).andExpect(jsonPath("$.analisadoPorId").value(5));
    }

    @Test
    void recusaJustificativaEmBranco() throws Exception {
        mvc.perform(reprovar(7L, "{\"justificativa\":\" \"}")).andExpect(status().isBadRequest());
        verifyNoInteractions(solicitacaoService);
    }

    @Test
    void respondeNaoEncontrado() throws Exception {
        when(solicitacaoService.reprovar(eq(99L), any(), anyString())).thenThrow(new SolicitacaoNaoEncontradaException(99L));
        mvc.perform(reprovar(99L, "{\"justificativa\":\"Motivo\"}")).andExpect(status().isNotFound());
    }

    @Test
    void respondeConflitoQuandoJaAnalisada() throws Exception {
        when(solicitacaoService.reprovar(eq(7L), any(), anyString())).thenThrow(new IllegalStateException("Já analisada."));
        mvc.perform(reprovar(7L, "{\"justificativa\":\"Motivo\"}")).andExpect(status().isConflict());
    }

    @Test
    void exigeAutenticacao() throws Exception {
        mvc.perform(post("/api/solicitacoes/7/reprovacao").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{\"justificativa\":\"Motivo\"}")).andExpect(status().isUnauthorized());
    }

    @Test
    void respondeRegraVioladaCom422() throws Exception {
        when(solicitacaoService.reprovar(eq(7L), any(), anyString())).thenThrow(new IllegalArgumentException("Regra de negócio violada."));
        mvc.perform(reprovar(7L, "{\"justificativa\":\"Motivo\"}")).andExpect(status().is(422));
    }

    @Test
    void impedeAtendenteDeAprovarSolicitacao() throws Exception {
        mvc.perform(post("/api/solicitacoes/7/aprovacao").with(csrf()).with(user("5").roles("ATENDENTE")).contentType(MediaType.APPLICATION_JSON).content("{\"percentualMulta\":10,\"condicoesDevolucao\":\"" + CONDICOES + "\"}")).andExpect(status().isForbidden());
        verifyNoInteractions(solicitacaoService);
    }

    @Test
    void impedeAtendenteDeReprovarSolicitacao() throws Exception {
        mvc.perform(post("/api/solicitacoes/7/reprovacao").with(csrf()).with(user("5").roles("ATENDENTE")).contentType(MediaType.APPLICATION_JSON).content("{\"justificativa\":\"Motivo\"}")).andExpect(status().isForbidden());
        verifyNoInteractions(solicitacaoService);
    }

    @Test
    void impedeFinanceiroDeRegistrarSolicitacao() throws Exception {
        mvc.perform(post("/api/solicitacoes").with(csrf()).with(user("5").roles("FINANCEIRO")).contentType(MediaType.APPLICATION_JSON).content("{\"clienteId\":1,\"dataInicioDesejada\":\"2027-12-01\",\"dataFimDesejada\":\"2027-12-10\",\"itens\":[{\"modeloId\":1,\"quantidade\":2}]}")).andExpect(status().isForbidden());
        verifyNoInteractions(solicitacaoService);
    }

    @Test
    void listaFilaDeSolicitacoesPendentes_RF010() throws Exception {
        SolicitacaoResumo resumo = new SolicitacaoResumo(7L, 1L, 5L, null, LocalDate.of(2027, 12, 1), LocalDate.of(2027, 12, 10), new BigDecimal("200.00"), StatusSolicitacao.PENDENTE);
        when(solicitacaoService.listar(StatusSolicitacao.PENDENTE)).thenReturn(List.of(resumo));
        mvc.perform(get("/api/solicitacoes").param("status", "PENDENTE").with(user("5").roles("GERENTE"))).andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(7)).andExpect(jsonPath("$[0].status").value("PENDENTE")).andExpect(jsonPath("$[0].valorEstimado").value(200.00));
        verify(solicitacaoService).listar(StatusSolicitacao.PENDENTE);
    }

    @Test
    void listaSemFiltroParaAtendente() throws Exception {
        when(solicitacaoService.listar(null)).thenReturn(List.of());
        mvc.perform(get("/api/solicitacoes").with(user("5").roles("ATENDENTE"))).andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
        verify(solicitacaoService).listar(null);
    }

    @Test
    void recusaStatusInexistenteNaFila() throws Exception {
        mvc.perform(get("/api/solicitacoes").param("status", "QUALQUER").with(user("5").roles("GERENTE"))).andExpect(status().isBadRequest());
        verifyNoInteractions(solicitacaoService);
    }

    @Test
    void impedeFinanceiroDeVerAFila() throws Exception {
        mvc.perform(get("/api/solicitacoes").with(user("5").roles("FINANCEIRO"))).andExpect(status().isForbidden());
        verifyNoInteractions(solicitacaoService);
    }

    @ParameterizedTest
    @ValueSource(strings = {"PENDENTE", "APROVADA", "REJEITADA", "CANCELADA"})
    void aceitaTodosOsStatusDaFila(String filtro) throws Exception {
        StatusSolicitacao statusSolicitacao = StatusSolicitacao.valueOf(filtro);
        when(solicitacaoService.listar(statusSolicitacao)).thenReturn(List.of());

        mvc.perform(get("/api/solicitacoes")
                .param("status", filtro)
                .with(user("5").roles("GERENTE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$").isEmpty());

        verify(solicitacaoService).listar(statusSolicitacao);
    }

    @ParameterizedTest
    @ValueSource(strings = {"pendente", "INVALIDO", "123", "PENDENTE,APROVADA"})
    void rejeitaFiltrosDeStatusInvalidos(String filtro) throws Exception {
        mvc.perform(get("/api/solicitacoes")
                .param("status", filtro)
                .with(user("5").roles("GERENTE")))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(solicitacaoService);
    }

    @ParameterizedTest
    @ValueSource(strings = {"ESTOQUISTA", "TECNICO"})
    void impedeDemaisPerfisDeConsultarFila(String perfil) throws Exception {
        mvc.perform(get("/api/solicitacoes")
                .with(user("5").roles(perfil)))
                .andExpect(status().isForbidden());

        verifyNoInteractions(solicitacaoService);
    }

    @Test
    void exigeAutenticacaoParaConsultarFila() throws Exception {
        mvc.perform(get("/api/solicitacoes"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(solicitacaoService);
    }

    @Test
    void retornaTodosOsCamposDoResumoSemItens() throws Exception {
        SolicitacaoResumo resumo = new SolicitacaoResumo(
                7L,
                10L,
                20L,
                Instant.parse("2026-11-27T12:00:00Z"),
                LocalDate.of(2027, 12, 1),
                LocalDate.of(2027, 12, 10),
                new BigDecimal("200.00"),
                StatusSolicitacao.PENDENTE
        );

        when(solicitacaoService.listar(null)).thenReturn(List.of(resumo));

        mvc.perform(get("/api/solicitacoes")
                .with(user("5").roles("GERENTE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(7))
                .andExpect(jsonPath("$[0].clienteId").value(10))
                .andExpect(jsonPath("$[0].registradoPorId").value(20))
                .andExpect(jsonPath("$[0].dataCriacao").value("2026-11-27T12:00:00Z"))
                .andExpect(jsonPath("$[0].dataInicioDesejada").value("2027-12-01"))
                .andExpect(jsonPath("$[0].dataFimDesejada").value("2027-12-10"))
                .andExpect(jsonPath("$[0].valorEstimado").value(200.00))
                .andExpect(jsonPath("$[0].status").value("PENDENTE"))
                .andExpect(jsonPath("$[0].itens").doesNotExist());

        verify(solicitacaoService).listar(null);
    }

    @Test
    void exibeAnaliseParaGerente_RF007() throws Exception {
        SolicitacaoResponse pedido = new SolicitacaoResponse(7L, 10L, 5L, null, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 10), new BigDecimal("1000.00"), StatusSolicitacao.PENDENTE, null, List.of(new SolicitacaoResponse.Item(1L, 2)));
        AnaliseSolicitacaoResponse dto = new AnaliseSolicitacaoResponse(pedido, new AnaliseSolicitacaoResponse.Cliente(10L, "Construtora", "12345678000199", StatusAdimplencia.INADIMPLENTE, true), List.of(new ContratoListagemResponse(40L, 10L, 3L, LocalDate.of(2026, 10, 1), LocalDate.of(2026, 10, 5), StatusContrato.FINALIZADO, new BigDecimal("500.00"))));
        when(solicitacaoService.analisar(7L)).thenReturn(dto);
        mvc.perform(get("/api/solicitacoes/7/analise").with(user("5").roles("GERENTE"))).andExpect(status().isOk()).andExpect(jsonPath("$.solicitacao.id").value(7)).andExpect(jsonPath("$.cliente.statusAdimplencia").value("INADIMPLENTE")).andExpect(jsonPath("$.historicoContratos[0].id").value(40));
    }

    @Test
    void impedeAtendenteDeConsultarAnalise() throws Exception {
        mvc.perform(get("/api/solicitacoes/7/analise").with(user("5").roles("ATENDENTE"))).andExpect(status().isForbidden());
        verifyNoInteractions(solicitacaoService);
    }
}

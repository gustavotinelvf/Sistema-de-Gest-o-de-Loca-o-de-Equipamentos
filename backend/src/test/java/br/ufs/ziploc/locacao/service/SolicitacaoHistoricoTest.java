package br.ufs.ziploc.locacao.service;

import br.ufs.ziploc.acesso.api.LocadoraApi;
import br.ufs.ziploc.acesso.api.ParametrosLocadoraDTO;
import br.ufs.ziploc.cliente.api.ClienteApi;
import br.ufs.ziploc.cliente.api.ClienteResumoDTO;
import br.ufs.ziploc.cliente.domain.StatusAdimplencia;
import br.ufs.ziploc.locacao.domain.Contrato;
import br.ufs.ziploc.locacao.domain.Solicitacao;
import br.ufs.ziploc.locacao.domain.StatusContrato;
import br.ufs.ziploc.locacao.dto.AnaliseSolicitacaoResponse;
import br.ufs.ziploc.locacao.dto.ContratoListagemResponse;
import br.ufs.ziploc.locacao.repository.ContratoRepository;
import br.ufs.ziploc.locacao.repository.SolicitacaoRepository;
import br.ufs.ziploc.shared.exception.RecursoNaoEncontradoException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SolicitacaoHistoricoTest {

    @Mock SolicitacaoRepository solicitacoes;
    @Mock ContratoRepository contratos;
    @Mock LocadoraApi locadoraApi;
    @Mock ClienteApi clienteApi;
    @InjectMocks SolicitacaoService service;
    private Solicitacao solicitacao;

    @BeforeEach
    void preparar() {
        solicitacao = new Solicitacao(1L, 10L, 2L, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 10));
        solicitacao.adicionarItem(30L, 2, new BigDecimal("50.00"));
        ReflectionTestUtils.setField(solicitacao, "id", 7L);
        when(solicitacoes.findById(7L)).thenReturn(Optional.of(solicitacao));
    }

    private void prepararLocadora(Long id) {
        ParametrosLocadoraDTO parametros = mock(ParametrosLocadoraDTO.class);
        when(parametros.id()).thenReturn(id);
        when(locadoraApi.obterParametros()).thenReturn(parametros);
    }

    private ClienteResumoDTO cliente(StatusAdimplencia status) {
        return new ClienteResumoDTO(10L, 1L, "Construtora", "12345678000199", "Ana", "11122233344", "ana@teste.com", "79999999999", status, true, "49100000", "Rua B", "20", null, "Centro", "São Cristóvão", "SE");
    }

    @Test
    void exibePedidoAdimplenciaEHistoricoDoCliente_RF007() {
        prepararLocadora(1L);
        when(clienteApi.consultarResumo(10L)).thenReturn(cliente(StatusAdimplencia.INADIMPLENTE));
        Solicitacao anterior = new Solicitacao(1L, 10L, 2L, LocalDate.of(2026, 10, 1), LocalDate.of(2026, 10, 5));
        ReflectionTestUtils.setField(anterior, "id", 3L);
        anterior.aprovar(5L);
        Contrato contrato = new Contrato(anterior, new BigDecimal("500.00"), BigDecimal.TEN, "Devolver no prazo.");
        ReflectionTestUtils.setField(contrato, "id", 40L);
        when(contratos.findByLocadoraIdAndClienteIdOrderByDataInicioPrevistaDescIdDesc(1L, 10L)).thenReturn(List.of(contrato));

        AnaliseSolicitacaoResponse r = service.analisar(7L);

        assertThat(r.solicitacao().id()).isEqualTo(7L);
        assertThat(r.solicitacao().itens()).hasSize(1);
        assertThat(r.cliente().razaoSocial()).isEqualTo("Construtora");
        assertThat(r.cliente().statusAdimplencia()).isEqualTo(StatusAdimplencia.INADIMPLENTE);
        assertThat(r.historicoContratos()).extracting(ContratoListagemResponse::id).containsExactly(40L);
        assertThat(r.historicoContratos().get(0).status()).isEqualTo(StatusContrato.PLANEJADO);
        assertThat(r.historicoContratos().get(0).solicitacaoId()).isEqualTo(3L);
    }

    @Test
    void exibeHistoricoVazioParaClienteSemContratos() {
        prepararLocadora(1L);
        when(clienteApi.consultarResumo(10L)).thenReturn(cliente(StatusAdimplencia.ADIMPLENTE));
        when(contratos.findByLocadoraIdAndClienteIdOrderByDataInicioPrevistaDescIdDesc(1L, 10L)).thenReturn(List.of());

        assertThat(service.analisar(7L).historicoContratos()).isEmpty();
    }

    @Test
    void naoExibeSolicitacaoDeOutraLocadora() {
        prepararLocadora(2L);

        assertThatThrownBy(() -> service.analisar(7L)).isInstanceOf(RecursoNaoEncontradoException.class);
        verifyNoInteractions(clienteApi, contratos);
    }
}

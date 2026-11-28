package br.ufs.ziploc.integracao.email;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.support.TransactionTemplate;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.Mockito.*;

@SpringBootTest
class EmailEnvioPosCommitIntegracaoTest {

    @Autowired
    private ApplicationEventPublisher eventPublisher;

    @Autowired
    private TransactionTemplate transactionTemplate;

    @MockitoSpyBean
    private EmailGateway emailGateway;

    @BeforeEach
    void limparInvocacoes() {
        reset(emailGateway);
    }

    @Test
    void deveEnviarEmailSomenteAposCommitDaTransacao() {
        EmailParaEnvioEvent evento = EmailParaEnvioEvent.de(
                "convidado@ziploc.com",
                "Convite de acesso",
                "Link: http://localhost:5173/convites/token-xyz"
        );

        transactionTemplate.executeWithoutResult(status -> {
            eventPublisher.publishEvent(evento);
            verifyNoInteractions(emailGateway);
        });

        verify(emailGateway, times(1)).enviar(evento.mensagem());
    }

    @Test
    void naoDeveEnviarEmailQuandoTransacaoSofrerRollback() {
        EmailParaEnvioEvent evento = EmailParaEnvioEvent.de(
                "rollback@ziploc.com",
                "Convite de acesso",
                "Link: http://localhost:5173/convites/token-rollback"
        );

        transactionTemplate.executeWithoutResult(status -> {
            eventPublisher.publishEvent(evento);
            status.setRollbackOnly();
        });

        verifyNoInteractions(emailGateway);
    }

    @Test
    void naoDevePropagarFalhaDeEnvioAposCommitConfirmado() {
        EmailParaEnvioEvent evento = EmailParaEnvioEvent.de(
                "falha@ziploc.com",
                "Convite de acesso",
                "Corpo"
        );
        doThrow(new EmailEnvioException("SMTP fora do ar", new RuntimeException()))
                .when(emailGateway).enviar(evento.mensagem());

        assertDoesNotThrow(() -> transactionTemplate.executeWithoutResult(status ->
                eventPublisher.publishEvent(evento)
        ));

        verify(emailGateway, times(1)).enviar(evento.mensagem());
    }
}
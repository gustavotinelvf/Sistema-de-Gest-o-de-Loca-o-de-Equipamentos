package br.ufs.ziploc.integracao.email;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

//Ouve eventos de envio de e-mail e delega ao EmailGateway apenas após o commit bem-sucedido da transação de banco de dados

@Component
@RequiredArgsConstructor
public class EmailEnvioPosCommitListener {

    private static final Logger log = LoggerFactory.getLogger(EmailEnvioPosCommitListener.class);

    private final EmailGateway emailGateway;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void aoComitar(EmailParaEnvioEvent evento) {
        try {
            emailGateway.enviar(evento.mensagem());
        } catch (EmailEnvioException e) {
            log.error(
                    "Transação confirmada, mas houve falha ao enviar e-mail para {}: {}",
                    evento.mensagem().destinatario(),
                    e.getMessage(),
                    e
            );
        }
    }
}
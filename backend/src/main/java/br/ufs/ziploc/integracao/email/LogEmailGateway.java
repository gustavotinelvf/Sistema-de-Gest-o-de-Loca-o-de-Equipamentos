package br.ufs.ziploc.integracao.email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.stereotype.Component;

//Adaptador de desenvolvimento: apenas registra o conteúdo do e-mail (incluindo links)
//no log da aplicação, sem conexão SMTP. Ativo por padrão; para envio real, configure ZIPLOC_INTEGRACAO_EMAIL=smtp

@Component
@ConditionalOnExpression("!'smtp'.equalsIgnoreCase('${ziploc.integracao.email.modo:log}')")
public class LogEmailGateway implements EmailGateway {

    private static final Logger log = LoggerFactory.getLogger(LogEmailGateway.class);

    @Override
    public void enviar(EmailMensagem mensagem) {
        log.info(
                "[EMAIL-DEV] Para: {} | Assunto: {} | Corpo:\n{}",
                mensagem.destinatario(),
                mensagem.assunto(),
                mensagem.corpo()
        );
    }
}
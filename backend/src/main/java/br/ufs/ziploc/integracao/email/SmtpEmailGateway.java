package br.ufs.ziploc.integracao.email;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

//Adaptador real via SMTP (spring-boot-starter-mail), configurado por variáveis ambiente e ativado com ZIPLOC_INTEGRACAO_EMAIL=smtp

@Component
@ConditionalOnProperty(name = "ziploc.integracao.email.modo", havingValue = "smtp")
public class SmtpEmailGateway implements EmailGateway {

    private final JavaMailSender mailSender;
    private final String remetente;

    public SmtpEmailGateway(
            JavaMailSender mailSender,
            @Value("${ziploc.integracao.email.remetente:no-reply@ziploc.local}") String remetente
    ) {
        this.mailSender = mailSender;
        this.remetente = remetente;
    }

    @Override
    public void enviar(EmailMensagem mensagem) {
        SimpleMailMessage email = new SimpleMailMessage();
        email.setFrom(remetente);
        email.setTo(mensagem.destinatario());
        email.setSubject(mensagem.assunto());
        email.setText(mensagem.corpo());

        try {
            mailSender.send(email);
        } catch (MailException e) {
            throw new EmailEnvioException(
                    "Falha ao enviar e-mail via SMTP para " + mensagem.destinatario(), e
            );
        }
    }
}
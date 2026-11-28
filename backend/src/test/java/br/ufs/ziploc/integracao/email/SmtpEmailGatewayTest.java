package br.ufs.ziploc.integracao.email;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SmtpEmailGatewayTest {

    @Mock
    private JavaMailSender mailSender;

    @Test
    void deveEnviarEmailViaJavaMailSenderComCamposPreenchidos() {
        SmtpEmailGateway gateway = new SmtpEmailGateway(mailSender, "no-reply@ziploc.com");
        EmailMensagem mensagem = new EmailMensagem(
                "colaborador@ziploc.com",
                "Convite ZipLoc",
                "Link: http://localhost:5173/convites/abc"
        );

        gateway.enviar(mensagem);

        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(captor.capture());

        SimpleMailMessage enviado = captor.getValue();
        assertEquals("no-reply@ziploc.com", enviado.getFrom());
        assertArrayEquals(new String[]{"colaborador@ziploc.com"}, enviado.getTo());
        assertEquals("Convite ZipLoc", enviado.getSubject());
        assertEquals("Link: http://localhost:5173/convites/abc", enviado.getText());
    }

    @Test
    void deveEncapsularFalhaDoServidorSmtpEmEmailEnvioException() {
        SmtpEmailGateway gateway = new SmtpEmailGateway(mailSender, "no-reply@ziploc.com");
        EmailMensagem mensagem = new EmailMensagem(
                "colaborador@ziploc.com",
                "Convite ZipLoc",
                "Corpo"
        );
        doThrow(new MailSendException("SMTP indisponível"))
                .when(mailSender).send(any(SimpleMailMessage.class));

        EmailEnvioException erro = assertThrows(
                EmailEnvioException.class,
                () -> gateway.enviar(mensagem)
        );

        assertTrue(erro.getMessage().contains("colaborador@ziploc.com"));
        assertInstanceOf(MailSendException.class, erro.getCause());
    }
}
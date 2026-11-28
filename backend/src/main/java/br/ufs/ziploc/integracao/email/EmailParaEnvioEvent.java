package br.ufs.ziploc.integracao.email;

import java.util.Objects;

//Evento de aplicação publicado dentro de uma transação para disparar o envio somente após o commit no banco de dados (AFTER_COMMIT)

public record EmailParaEnvioEvent(EmailMensagem mensagem) {

    public EmailParaEnvioEvent {
        Objects.requireNonNull(mensagem, "Mensagem de e-mail é obrigatória.");
    }

    public static EmailParaEnvioEvent de(String destinatario, String assunto, String corpo) {
        return new EmailParaEnvioEvent(new EmailMensagem(destinatario, assunto, corpo));
    }
}
package br.ufs.ziploc.integracao.email;

//Dados de um e-mail a ser entregue pelo EmailGateway

public record EmailMensagem(
        String destinatario,
        String assunto,
        String corpo
) {
    public EmailMensagem {
        if (destinatario == null || destinatario.isBlank()) {
            throw new IllegalArgumentException("Destinatário do e-mail é obrigatório.");
        }
        if (assunto == null || assunto.isBlank()) {
            throw new IllegalArgumentException("Assunto do e-mail é obrigatório.");
        }
        if (corpo == null || corpo.isBlank()) {
            throw new IllegalArgumentException("Corpo do e-mail é obrigatório.");
        }
        destinatario = destinatario.trim();
        assunto = assunto.trim();
        corpo = corpo.trim();
    }
}
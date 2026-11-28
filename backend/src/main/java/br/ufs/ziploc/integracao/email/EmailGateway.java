package br.ufs.ziploc.integracao.email;

//Contrato de envio de e-mails desacoplado de provedor (Tarefa #10)

public interface EmailGateway {

    void enviar(EmailMensagem mensagem);
}
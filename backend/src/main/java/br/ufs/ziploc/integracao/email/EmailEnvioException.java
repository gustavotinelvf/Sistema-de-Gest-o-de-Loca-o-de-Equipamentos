package br.ufs.ziploc.integracao.email;

//Exceção lançada quando o adaptador real de e-mail falha ao entregar a mensagem

public class EmailEnvioException extends RuntimeException {

    public EmailEnvioException(String mensagem, Throwable causa) {
        super(mensagem, causa);
    }
}
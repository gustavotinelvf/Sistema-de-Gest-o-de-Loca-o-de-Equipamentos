package br.ufs.ziploc.integracao.email;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

class LogEmailGatewayTest {

    @Test
    void deveRegistrarEmailNoLogSemLancarExcecao() {
        LogEmailGateway gateway = new LogEmailGateway();
        EmailMensagem mensagem = new EmailMensagem(
                "novo@ziploc.com",
                "Convite ZipLoc",
                "Aceite seu convite em http://localhost:5173/convites/token-123"
        );

        assertDoesNotThrow(() -> gateway.enviar(mensagem));
    }
}
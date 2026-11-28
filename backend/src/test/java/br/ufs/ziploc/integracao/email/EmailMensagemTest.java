package br.ufs.ziploc.integracao.email;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.*;

class EmailMensagemTest {

    @Test
    void deveCriarMensagemNormalizandoEspacos() {
        EmailMensagem mensagem = new EmailMensagem(
                "  colaborador@ziploc.com  ",
                "  Convite de acesso  ",
                "  Acesse o link para ativar sua conta.  "
        );

        assertEquals("colaborador@ziploc.com", mensagem.destinatario());
        assertEquals("Convite de acesso", mensagem.assunto());
        assertEquals("Acesse o link para ativar sua conta.", mensagem.corpo());
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   "})
    void deveRejeitarDestinatarioEmBranco(String destinatario) {
        assertThrows(
                IllegalArgumentException.class,
                () -> new EmailMensagem(destinatario, "Assunto", "Corpo")
        );
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   "})
    void deveRejeitarAssuntoEmBranco(String assunto) {
        assertThrows(
                IllegalArgumentException.class,
                () -> new EmailMensagem("user@ziploc.com", assunto, "Corpo")
        );
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   "})
    void deveRejeitarCorpoEmBranco(String corpo) {
        assertThrows(
                IllegalArgumentException.class,
                () -> new EmailMensagem("user@ziploc.com", "Assunto", corpo)
        );
    }
}
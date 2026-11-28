package br.ufs.ziploc.acesso.service;

import java.time.Instant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

//Expira periodicamente os convites PENDENTES cujo prazo foi atingido (RF035 / RD017)

@Slf4j
@Component
@RequiredArgsConstructor
public class ConviteExpiracaoAgendador {

    private final ConviteService conviteService;

    @Scheduled(
            cron = "${ziploc.convite.expiracao-cron:0 0 * * * *}",
            zone = "${ziploc.convite.zone:America/Sao_Paulo}"
    )
    public void executar() {
        int total = conviteService.expirarVencidos(Instant.now());
        if (total > 0) {
            log.info("Expiração automática de convites: {} expirado(s)", total);
        }
    }
}
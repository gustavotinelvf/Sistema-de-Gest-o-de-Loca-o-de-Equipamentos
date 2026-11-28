package br.ufs.ziploc.cliente.service;

import java.time.Instant;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.scheduling.annotation.Scheduled;

import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class AnonimizacaoClientesAgendador {

    private final AnonimizacaoClientesService service;

    @Scheduled(

            cron = "${ziploc.lgpd.clientes-cron:0 15 3 * * *}",

            zone = "${ziploc.lgpd.zone:America/Sao_Paulo}"

    )
    public void executar() {

        int total =
                service.anonimizarInativos(
                        Instant.now()
                );

        log.info(

                "Limpeza LGPD de clientes: {} anonimizado(s)",

                total
        );
    }
}
package br.ufs.ziploc.cliente.service;

import br.ufs.ziploc.cliente.domain.Cliente;

import br.ufs.ziploc.cliente.repository.ClienteRepository;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Value;

import org.springframework.stereotype.Service;

import org.springframework.transaction.annotation.Transactional;

@Service
public class AnonimizacaoClientesService {

    private final ClienteRepository clienteRepository;

    private final long diasRetencao;

    // ==================================================
    // CONFIGURACAO
    // ==================================================

    public AnonimizacaoClientesService(

            ClienteRepository clienteRepository,

            @Value(
                    "${ziploc.lgpd.clientes-inativos-dias:365}"
            )
            long diasRetencao

    ) {

        if (diasRetencao <= 0) {

            throw new IllegalArgumentException(
                    "O prazo de retenção deve ser maior que zero."
            );
        }

        this.clienteRepository =
                Objects.requireNonNull(

                        clienteRepository,

                        "O repositório de clientes é obrigatório."
                );

        this.diasRetencao = diasRetencao;
    }

    // ==================================================
    // ROTINA DE ANONIMIZACAO
    // ==================================================

    @Transactional
    public int anonimizarInativos(
            Instant agora
    ) {

        Objects.requireNonNull(

                agora,

                "A data de referência é obrigatória."
        );

        Instant limite =
                agora.minus(
                        diasRetencao,
                        ChronoUnit.DAYS
                );

        List<Cliente> candidatos =
                clienteRepository
                        .findInativosParaAnonimizacao(
                                limite
                        );

        if (candidatos.isEmpty()) {

            return 0;
        }

        List<Cliente> anonimizados =
                new ArrayList<>();

        for (Cliente cliente : candidatos) {

            // Validacao defensiva da elegibilidade.

            if (
                    cliente.isAtivo()

                    || cliente.getDataAnonimizacao() != null

                    || cliente.getDataInativacao() == null

                    || cliente.getDataInativacao()
                            .isAfter(limite)
            ) {

                continue;
            }

            // Preserva dados necessarios ao cumprimento
            // das obrigacoes contratuais e financeiras.

            boolean possuiPendencias =
                    clienteRepository
                            .possuiObrigacoesPendentes(

                                    cliente.getId(),

                                    cliente.getLocadoraId()
                            );

            if (possuiPendencias) {

                continue;
            }

            cliente.anonimizarDados(agora);

            anonimizados.add(cliente);
        }

        if (!anonimizados.isEmpty()) {

            clienteRepository.saveAllAndFlush(
                    anonimizados
            );
        }

        return anonimizados.size();
    }
}
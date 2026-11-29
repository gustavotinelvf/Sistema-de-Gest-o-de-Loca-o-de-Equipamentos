package br.ufs.ziploc.cliente.service;

import br.ufs.ziploc.cliente.domain.StatusAdimplencia;

import br.ufs.ziploc.cliente.dto.RegistrarInadimplenciaManualDTO;
import br.ufs.ziploc.cliente.dto.InadimplenciaManualResponseDTO;

import br.ufs.ziploc.cliente.repository.ReconsideracaoRepository;
import br.ufs.ziploc.cliente.repository.InadimplenciaManualRepository;

import br.ufs.ziploc.shared.exception.ConflitoException;
import br.ufs.ziploc.shared.exception.RecursoNaoEncontradoException;

import lombok.RequiredArgsConstructor;

import org.springframework.security.access.AccessDeniedException;

import org.springframework.stereotype.Service;

import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class InadimplenciaManualService {

    private final ReconsideracaoRepository reconsideracoes;

    private final InadimplenciaManualRepository inadimplencias;

    // ==================================================
    // REGISTRO DA INADIMPLENCIA MANUAL
    // ==================================================

    @Transactional
    public InadimplenciaManualResponseDTO registrar(

            Long clienteId,

            Long locadoraId,

            Long gerenteId,

            RegistrarInadimplenciaManualDTO request

    ) {

        validarIdentificador(clienteId, "Cliente");

        validarIdentificador(locadoraId, "Locadora");

        validarIdentificador(gerenteId, "Gerente");

        String justificativa =
                validarJustificativa(request);

        // Confirma o perfil, status e vinculo do gerente.

        if (
                !reconsideracoes.gerenteAutorizado(
                        gerenteId,
                        locadoraId
                )
        ) {

            throw new AccessDeniedException(
                    "Somente gerentes ativos da locadora "
                            + "podem registrar inadimplência manual."
            );
        }

        // Serializa operacoes concorrentes sobre o cliente.

        ReconsideracaoRepository.ClienteCiclo cliente =
                reconsideracoes.buscarClienteParaAtualizacao(
                                clienteId,
                                locadoraId
                        )
                        .orElseThrow(() ->
                                new RecursoNaoEncontradoException(
                                        "Cliente não encontrado."
                                )
                        );

        // A classificacao manual exige cadastro ativo.

        if (!cliente.ativo()) {

            throw new ConflitoException(
                    "Não é possível registrar inadimplência "
                            + "manual para um cliente inativo."
            );
        }

        // Impede classificacoes repetidas.

        if (
                cliente.status()
                        != StatusAdimplencia.ADIMPLENTE
        ) {

            throw new ConflitoException(
                    "O cliente já está inadimplente."
            );
        }

        Integer cicloAtual =
                cliente.ciclo();

        Instant dataRegistro =
                Instant.now();

        // Preserva a decisao administrativa no historico.

        Long registroId =
                inadimplencias.registrar(

                        locadoraId,

                        clienteId,

                        gerenteId,

                        cicloAtual,

                        justificativa,

                        dataRegistro
                );

        // Atualiza somente a classificacao de adimplencia.

        int atualizados =
                inadimplencias.classificarComoInadimplente(

                        clienteId,

                        locadoraId,

                        cicloAtual
                );

        // Uma falha reverte tambem o registro de auditoria.

        if (atualizados != 1) {

            throw new ConflitoException(
                    "Não foi possível alterar a adimplência "
                            + "do cliente. Consulte os dados novamente."
            );
        }

        return new InadimplenciaManualResponseDTO(

                registroId,

                clienteId,

                gerenteId,

                cicloAtual,

                justificativa,

                dataRegistro,

                StatusAdimplencia.INADIMPLENTE
        );
    }

    // ==================================================
    // VALIDACOES INTERNAS
    // ==================================================

    private void validarIdentificador(

            Long identificador,

            String entidade

    ) {

        if (
                identificador == null
                        || identificador <= 0
        ) {

            throw new IllegalArgumentException(
                    entidade + " inválido(a)."
            );
        }
    }

    private String validarJustificativa(
            RegistrarInadimplenciaManualDTO request
    ) {

        if (
                request == null
                        || request.justificativa() == null
                        || request.justificativa().isBlank()
        ) {

            throw new IllegalArgumentException(
                    "A justificativa é obrigatória."
            );
        }

        if (request.justificativa().length() > 2000) {

            throw new IllegalArgumentException(
                    "A justificativa deve ter até 2000 caracteres."
            );
        }

        return request.justificativa().trim();
    }
}
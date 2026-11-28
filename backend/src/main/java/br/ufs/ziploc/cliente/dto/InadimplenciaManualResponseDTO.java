package br.ufs.ziploc.cliente.dto;

import br.ufs.ziploc.cliente.domain.StatusAdimplencia;

import java.time.Instant;

public record InadimplenciaManualResponseDTO(

        Long id,

        Long clienteId,

        Long gerenteId,

        Integer ciclo,

        String justificativa,

        Instant dataRegistro,

        StatusAdimplencia statusAdimplencia

) {
}
package br.ufs.ziploc.cliente.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegistrarInadimplenciaManualDTO(

        @NotBlank(
                message = "A justificativa é obrigatória."
        )
        @Size(
                max = 2000,
                message = "A justificativa deve ter até 2000 caracteres."
        )
        String justificativa

) {
}
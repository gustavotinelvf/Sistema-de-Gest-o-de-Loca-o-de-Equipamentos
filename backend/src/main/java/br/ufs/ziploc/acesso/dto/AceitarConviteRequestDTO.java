package br.ufs.ziploc.acesso.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

//Payload público para aceite do convite e definição da senha de acesso (RF033, RF051)
//O CPF é obrigatório quando o perfil convidado for GERENTE (RD016)

public record AceitarConviteRequestDTO(
        @NotBlank(message = "Senha é obrigatória")
        @Size(min = 8, max = 100, message = "Senha deve ter entre 8 e 100 caracteres")
        String senha,

        @Pattern(
                regexp = "^$|^[0-9]{11}$|^[0-9]{3}\\.[0-9]{3}\\.[0-9]{3}-[0-9]{2}$",
                message = "CPF deve conter 11 dígitos numéricos"
        )
        String cpf
) {
}
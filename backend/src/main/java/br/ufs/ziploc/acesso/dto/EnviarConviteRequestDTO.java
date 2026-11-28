package br.ufs.ziploc.acesso.dto;

import br.ufs.ziploc.acesso.domain.Perfil;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

//Payload de entrada para criação e envio de convite a um colaborador ou gerente (RF027, RF029, RF032)

public record EnviarConviteRequestDTO(
        @NotBlank(message = "Nome é obrigatório")
        @Size(max = 200, message = "Nome deve ter no máximo 200 caracteres")
        String nome,

        @NotBlank(message = "E-mail é obrigatório")
        @Email(message = "E-mail inválido")
        @Size(max = 200, message = "E-mail deve ter no máximo 200 caracteres")
        String email,

        @NotNull(message = "Perfil é obrigatório")
        Perfil perfil,

        @Size(max = 100, message = "Cargo deve ter no máximo 100 caracteres")
        String cargo
) {
}
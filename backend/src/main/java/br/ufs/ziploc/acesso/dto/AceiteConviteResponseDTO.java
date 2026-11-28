package br.ufs.ziploc.acesso.dto;

import br.ufs.ziploc.acesso.domain.Perfil;
import br.ufs.ziploc.acesso.domain.StatusUsuario;
import br.ufs.ziploc.acesso.domain.Usuario;
import java.time.Instant;

//Resposta do aceite de convite após ativação do usuário (RF033, RF051)

public record AceiteConviteResponseDTO(
        Long usuarioId,
        String nome,
        String email,
        Perfil perfil,
        StatusUsuario status,
        Instant dataAtivacao
) {
    public static AceiteConviteResponseDTO de(Usuario usuario) {
        return new AceiteConviteResponseDTO(
                usuario.getId(),
                usuario.getNome(),
                usuario.getEmail(),
                usuario.getPerfil(),
                usuario.getStatus(),
                usuario.getDataAtivacao()
        );
    }
}
package br.ufs.ziploc.acesso.dto;

import br.ufs.ziploc.acesso.domain.Convite;
import br.ufs.ziploc.acesso.domain.Perfil;
import br.ufs.ziploc.acesso.domain.StatusConvite;
import br.ufs.ziploc.acesso.domain.StatusUsuario;
import br.ufs.ziploc.acesso.domain.Usuario;
import java.time.Instant;

//Representação de saída de um convite (sem expor token em texto ou hash)

public record ConviteResponseDTO(
        Long id,
        Long usuarioId,
        String nome,
        String email,
        Perfil perfil,
        String cargo,
        StatusUsuario statusUsuario,
        StatusConvite status,
        Instant dataEnvio,
        Instant dataExpiracao,
        Instant dataAceite
) {
    public static ConviteResponseDTO de(Convite convite) {
        Usuario usuario = convite.getUsuario();
        return new ConviteResponseDTO(
                convite.getId(),
                usuario.getId(),
                usuario.getNome(),
                usuario.getEmail(),
                usuario.getPerfil(),
                usuario.getCargo(),
                usuario.getStatus(),
                convite.getStatus(),
                convite.getDataEnvio(),
                convite.getDataExpiracao(),
                convite.getDataAceite()
        );
    }
}
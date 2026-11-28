package br.ufs.ziploc.locacao.dto;

import br.ufs.ziploc.cliente.api.ClienteResumoDTO;
import br.ufs.ziploc.cliente.domain.StatusAdimplencia;

import java.util.List;

public record AnaliseSolicitacaoResponse(SolicitacaoResponse solicitacao, Cliente cliente, List<ContratoListagemResponse> historicoContratos) {

    public record Cliente(Long id, String razaoSocial, String cnpj, StatusAdimplencia statusAdimplencia, boolean ativo) {

        public static Cliente de(ClienteResumoDTO c) {
            return new Cliente(c.id(), c.razaoSocial(), c.cnpj(), c.statusAdimplencia(), c.ativo());
        }
    }
}

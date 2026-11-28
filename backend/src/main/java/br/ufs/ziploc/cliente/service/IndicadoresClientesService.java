package br.ufs.ziploc.cliente.service;

import br.ufs.ziploc.acesso.api.LocadoraApi;

import br.ufs.ziploc.cliente.dto.IndicadoresClientesDTO;

import br.ufs.ziploc.cliente.repository.IndicadoresClientesRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class IndicadoresClientesService {

    private final IndicadoresClientesRepository repository;

    private final LocadoraApi locadoraApi;

    @Transactional(readOnly = true)
    public IndicadoresClientesDTO consultar() {

        Long locadoraId =
                locadoraApi.obterParametros().id();

        return repository.consultar(
                locadoraId
        );
    }
}
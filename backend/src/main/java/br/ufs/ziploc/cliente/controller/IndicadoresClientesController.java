package br.ufs.ziploc.cliente.controller;

import br.ufs.ziploc.cliente.dto.IndicadoresClientesDTO;

import br.ufs.ziploc.cliente.service.IndicadoresClientesService;

import lombok.RequiredArgsConstructor;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/clientes/indicadores")
@RequiredArgsConstructor
public class IndicadoresClientesController {

    private final IndicadoresClientesService service;

    @GetMapping
    @PreAuthorize(
            "hasAnyRole('GERENTE', 'ATENDENTE', 'FINANCEIRO')"
    )
    public IndicadoresClientesDTO consultar() {

        return service.consultar();
    }
}
package br.ufs.ziploc.cliente.controller;

import br.ufs.ziploc.acesso.api.LocadoraApi;

import br.ufs.ziploc.cliente.dto.RegistrarInadimplenciaManualDTO;
import br.ufs.ziploc.cliente.dto.InadimplenciaManualResponseDTO;

import br.ufs.ziploc.cliente.service.InadimplenciaManualService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/clientes/{clienteId}/inadimplencia")
@RequiredArgsConstructor
public class InadimplenciaManualController {

    private final InadimplenciaManualService inadimplenciaManualService;

    private final LocadoraApi locadoraApi;

    @PostMapping
    @PreAuthorize("hasRole('GERENTE')")
    public ResponseEntity<InadimplenciaManualResponseDTO> registrar(

            @PathVariable Long clienteId,

            @Valid
            @RequestBody
            RegistrarInadimplenciaManualDTO request,

            Authentication autenticacao

    ) {

        Long locadoraId =
                locadoraApi.obterParametros().id();

        Long gerenteId =
                Long.valueOf(
                        autenticacao.getName()
                );

        InadimplenciaManualResponseDTO resposta =
                inadimplenciaManualService.registrar(

                        clienteId,

                        locadoraId,

                        gerenteId,

                        request
                );

        return ResponseEntity

                .status(HttpStatus.CREATED)

                .body(resposta);
    }
}
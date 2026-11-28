package br.ufs.ziploc.acesso.controller;

import br.ufs.ziploc.acesso.dto.AceitarConviteRequestDTO;
import br.ufs.ziploc.acesso.dto.AceiteConviteResponseDTO;
import br.ufs.ziploc.acesso.dto.ConviteResponseDTO;
import br.ufs.ziploc.acesso.dto.EnviarConviteRequestDTO;
import br.ufs.ziploc.acesso.service.ConviteService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/convites")
@RequiredArgsConstructor
public class ConviteController {

    private final ConviteService conviteService;

    @PostMapping
    @PreAuthorize("hasRole('GERENTE')")
    public ResponseEntity<ConviteResponseDTO> enviar(@Valid @RequestBody EnviarConviteRequestDTO request) {
        ConviteResponseDTO criado = conviteService.enviar(request);
        return ResponseEntity
                .created(ServletUriComponentsBuilder.fromCurrentRequest().path("/{id}").build(criado.id()))
                .body(criado);
    }

    @GetMapping
    @PreAuthorize("hasRole('GERENTE')")
    public List<ConviteResponseDTO> listar() {
        return conviteService.listar();
    }

    @PostMapping("/{token}/aceite")
    public AceiteConviteResponseDTO aceitar(
            @PathVariable String token,
            @Valid @RequestBody AceitarConviteRequestDTO request
    ) {
        return conviteService.aceitar(token, request);
    }
}
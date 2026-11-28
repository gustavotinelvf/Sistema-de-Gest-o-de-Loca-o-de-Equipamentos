package br.ufs.ziploc.cliente.controller;

import br.ufs.ziploc.acesso.api.UsuarioApi;

import br.ufs.ziploc.cliente.dto.IndicadoresClientesDTO;

import br.ufs.ziploc.cliente.service.IndicadoresClientesService;

import br.ufs.ziploc.shared.seguranca.JwtService;
import br.ufs.ziploc.shared.seguranca.SecurityConfig;

import org.junit.jupiter.api.Test;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import org.springframework.beans.factory.annotation.Autowired;

import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;

import org.springframework.context.annotation.Import;

import org.springframework.test.context.bean.override.mockito.MockitoBean;

import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.*;

import static org.springframework.security.test.web.servlet.request
        .SecurityMockMvcRequestPostProcessors.user;

import static org.springframework.test.web.servlet.request
        .MockMvcRequestBuilders.get;

import static org.springframework.test.web.servlet.result
        .MockMvcResultMatchers.*;

@WebMvcTest(IndicadoresClientesController.class)
@Import(SecurityConfig.class)
class IndicadoresClientesControllerTest {

    private static final String ROTA =
            "/api/clientes/indicadores";

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private IndicadoresClientesService service;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private UsuarioApi usuarioApi;

    private IndicadoresClientesDTO criarIndicadores() {

        return new IndicadoresClientesDTO(

                20L,

                15L,

                5L,

                2L,

                16L,

                4L,

                12L,

                3L
        );
    }

    @ParameterizedTest
    @ValueSource(strings = {

            "GERENTE",

            "ATENDENTE",

            "FINANCEIRO"

    })
    void devePermitirPerfisAutorizados(
            String perfil
    ) throws Exception {

        when(service.consultar())
                .thenReturn(
                        criarIndicadores()
                );

        mvc.perform(

                get(ROTA)

                        .with(
                                user("1").roles(perfil)
                        )
        )

                .andExpect(status().isOk())

                .andExpect(
                        jsonPath("$.total").value(20)
                )

                .andExpect(
                        jsonPath("$.ativos").value(15)
                )

                .andExpect(
                        jsonPath("$.inativos").value(5)
                )

                .andExpect(
                        jsonPath("$.anonimizados").value(2)
                )

                .andExpect(
                        jsonPath("$.adimplentes").value(16)
                )

                .andExpect(
                        jsonPath("$.inadimplentes").value(4)
                )

                .andExpect(
                        jsonPath("$.ativosAdimplentes").value(12)
                )

                .andExpect(
                        jsonPath("$.ativosInadimplentes").value(3)
                );

        verify(service)
                .consultar();
    }

    @ParameterizedTest
    @ValueSource(strings = {

            "ESTOQUISTA",

            "TECNICO"

    })
    void deveBloquearPerfisNaoAutorizados(
            String perfil
    ) throws Exception {

        mvc.perform(

                get(ROTA)

                        .with(
                                user("1").roles(perfil)
                        )
        )
                .andExpect(
                        status().isForbidden()
                );

        verifyNoInteractions(service);
    }

    @Test
    void deveBloquearUsuarioNaoAutenticado()
            throws Exception {

        mvc.perform(
                get(ROTA)
        )
                .andExpect(
                        status().isUnauthorized()
                );

        verifyNoInteractions(service);
    }

    @Test
    void deveRetornarIndicadoresZerados()
            throws Exception {

        when(service.consultar())
                .thenReturn(
                        new IndicadoresClientesDTO(

                                0L,

                                0L,

                                0L,

                                0L,

                                0L,

                                0L,

                                0L,

                                0L
                        )
                );

        mvc.perform(

                get(ROTA)

                        .with(
                                user("1").roles("GERENTE")
                        )
        )

                .andExpect(status().isOk())

                .andExpect(
                        jsonPath("$.total").value(0)
                )

                .andExpect(
                        jsonPath("$.ativos").value(0)
                )

                .andExpect(
                        jsonPath("$.inativos").value(0)
                )

                .andExpect(
                        jsonPath("$.anonimizados").value(0)
                )

                .andExpect(
                        jsonPath("$.adimplentes").value(0)
                )

                .andExpect(
                        jsonPath("$.inadimplentes").value(0)
                )

                .andExpect(
                        jsonPath("$.ativosAdimplentes").value(0)
                )

                .andExpect(
                        jsonPath("$.ativosInadimplentes").value(0)
                );
    }

    @Test
    void naoDeveRetornarDadosPessoais()
            throws Exception {

        when(service.consultar())
                .thenReturn(
                        criarIndicadores()
                );

        mvc.perform(

                get(ROTA)

                        .with(
                                user("1").roles("GERENTE")
                        )
        )

                .andExpect(status().isOk())

                .andExpect(
                        jsonPath("$.cnpj").doesNotExist()
                )

                .andExpect(
                        jsonPath("$.representanteCpf")
                                .doesNotExist()
                )

                .andExpect(
                        jsonPath("$.representanteNome")
                                .doesNotExist()
                )

                .andExpect(
                        jsonPath("$.email").doesNotExist()
                )

                .andExpect(
                        jsonPath("$.telefone").doesNotExist()
                );
    }

    @Test
    void naoDeveDependerDeFiltrosOuPaginacao()
            throws Exception {

        when(service.consultar())
                .thenReturn(
                        criarIndicadores()
                );

        mvc.perform(

                get(ROTA)

                        .param("page", "5")

                        .param("size", "1")

                        .param("ativo", "false")

                        .param("razaoSocial", "Empresa")

                        .with(
                                user("1").roles("GERENTE")
                        )
        )

                .andExpect(status().isOk())

                .andExpect(
                        jsonPath("$.total").value(20)
                )

                .andExpect(
                        jsonPath("$.ativos").value(15)
                )

                .andExpect(
                        jsonPath("$.inativos").value(5)
                );

        verify(service)
                .consultar();
    }
}
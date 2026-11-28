package br.ufs.ziploc.cliente.dto;

public record IndicadoresClientesDTO(

        long total,

        long ativos,

        long inativos,

        long anonimizados,

        long adimplentes,

        long inadimplentes,

        long ativosAdimplentes,

        long ativosInadimplentes

) {
}
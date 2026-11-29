package br.ufs.ziploc.cliente.repository;

import br.ufs.ziploc.cliente.domain.Cliente;

import jakarta.persistence.LockModeType;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import org.springframework.data.repository.query.Param;

public interface ClienteRepository
        extends JpaRepository<Cliente, Long>,
        JpaSpecificationExecutor<Cliente> {

    Optional<Cliente> findByCnpj(
            String cnpj
    );

    Optional<Cliente> findByCnpjAndLocadoraId(

            String cnpj,

            Long locadoraId
    );

    boolean existsByCnpj(
            String cnpj
    );

    Optional<Cliente> findByIdAndLocadoraId(

            Long id,

            Long locadoraId
    );

    Page<Cliente> findAllByLocadoraId(

            Long locadoraId,

            Pageable pageable
    );

    // ==================================================
    // BLOQUEIO PARA OPERACOES ADMINISTRATIVAS
    // ==================================================

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT c
            FROM Cliente c
            WHERE c.id = :id
              AND c.locadoraId = :locadoraId
            """)
    Optional<Cliente> buscarParaAtualizacao(

            @Param("id")
            Long id,

            @Param("locadoraId")
            Long locadoraId
    );

    // ==================================================
    // CANDIDATOS A ANONIMIZACAO
    // ==================================================

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT c
            FROM Cliente c
            WHERE c.ativo = false
              AND c.dataAnonimizacao IS NULL
              AND c.dataInativacao IS NOT NULL
              AND c.dataInativacao <= :limite
            ORDER BY c.id
            """)
    List<Cliente> findInativosParaAnonimizacao(

            @Param("limite")
            Instant limite
    );

    // ==================================================
    // VERIFICACAO DE OBRIGACOES PENDENTES
    // ==================================================

    @Query(
            value = """
                    SELECT (
                        EXISTS (
                            SELECT 1
                            FROM solicitacao s
                            WHERE s.cliente_id = :clienteId
                              AND s.locadora_id = :locadoraId
                              AND s.status = 'PENDENTE'
                        )

                        OR EXISTS (
                            SELECT 1
                            FROM contrato c
                            WHERE c.cliente_id = :clienteId
                              AND c.locadora_id = :locadoraId
                              AND c.status IN (
                                  'PLANEJADO',
                                  'ATIVO'
                              )
                        )

                        OR EXISTS (
                            SELECT 1
                            FROM fatura f
                            JOIN contrato c
                              ON c.id = f.contrato_id
                             AND c.locadora_id = f.locadora_id
                            WHERE c.cliente_id = :clienteId
                              AND c.locadora_id = :locadoraId
                              AND f.status IN (
                                  'PENDENTE',
                                  'VENCIDA'
                              )
                        )
                    )
                    """,
            nativeQuery = true
    )
    boolean possuiObrigacoesPendentes(

            @Param("clienteId")
            Long clienteId,

            @Param("locadoraId")
            Long locadoraId
    );
}
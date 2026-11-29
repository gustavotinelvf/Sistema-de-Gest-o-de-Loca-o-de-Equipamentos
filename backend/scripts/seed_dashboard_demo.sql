\set ON_ERROR_STOP on
-- Dados sintéticos para demonstração e métricas. Não faz parte das migrations Flyway.
-- Permitido somente em bancos com sufixo _dev ou _equipe; requer migrations aplicadas e gerente@ziploc.test ativo.
BEGIN;
SET LOCAL TIME ZONE 'America/Sao_Paulo';
DO $seed$
DECLARE
  loc bigint;
  gerente bigint;
  atendente bigint;
  tecnico bigint;
  financeiro bigint;
  cliente_atual bigint;
  pedido bigint;
  contrato_atual bigint;
  devolucao_atual bigint;
  fatura_atual bigint;
  modelo record;
  item record;
  unidade record;
  selecionadas bigint[];
  modelos_usados bigint[];
  categorias text[] := ARRAY['Construção','Compactação','Energia','Acesso','Jardinagem','Limpeza','Soldagem','Movimentação'];
  nomes text[] := ARRAY['Betoneira','Placa vibratória','Gerador','Andaime modular','Roçadeira','Lavadora de pressão','Inversora de solda','Paleteira'];
  clientes text[] := ARRAY['Horizonte','Atlas','Aurora','Vértice','Ponte Nova','Rio Claro','Boa Vista','Campo Alto','Costa Azul','Vale Verde','Solar','Via Norte'];
  inicio date;
  fim date;
  criado date;
  devolvido date;
  emitido date;
  vence date;
  estado text;
  total numeric;
  multa numeric;
  dias_atraso int;
  qtd int;
  ord int;
  ciclo int;
  tipo_fatura int;
BEGIN
  IF current_database() !~ '(_dev|_equipe)$' THEN
    RAISE EXCEPTION 'Carga permitida apenas em banco local de desenvolvimento ou de equipe';
  END IF;
  PERFORM pg_advisory_xact_lock(54804122);
  SELECT u.locadora_id, u.id INTO STRICT loc, gerente
  FROM usuario u WHERE u.email = 'gerente@ziploc.test' AND u.perfil = 'GERENTE' AND u.status = 'ATIVO';
  IF EXISTS (SELECT 1 FROM cliente WHERE locadora_id = loc AND email LIKE '%@seed.ziploc.test')
     OR EXISTS (SELECT 1 FROM unidade_equipamento WHERE locadora_id = loc AND numero_serie LIKE 'DEMO-ZL-%') THEN
    RAISE EXCEPTION 'A carga de demonstração já existe neste banco';
  END IF;

  -- Operadores fictícios. Os hashes aleatórios não correspondem a senhas distribuídas.
  FOR ord IN 1..3 LOOP
    INSERT INTO usuario(locadora_id, nome, email, perfil, senha_hash, status, data_cadastro, data_ativacao)
    VALUES (loc, (ARRAY['Atendimento Demo','Técnico Demo','Financeiro Demo'])[ord],
            'operador' || ord || '@seed.ziploc.test',
            (ARRAY['ATENDENTE','TECNICO','FINANCEIRO'])[ord],
            '$2b$12$' || substr(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 1, 53),
            'ATIVO', now() - interval '18 months', now() - interval '18 months')
    RETURNING id INTO cliente_atual;
    IF ord = 1 THEN atendente := cliente_atual;
    ELSIF ord = 2 THEN tecnico := cliente_atual;
    ELSE financeiro := cliente_atual; END IF;
  END LOOP;

  INSERT INTO cliente(locadora_id, razao_social, cnpj, representante_nome, email, telefone, cep,
                      logradouro, numero, bairro, cidade, uf, data_cadastro, ativo, data_inativacao)
  SELECT loc, clientes[1 + (i - 1) % 12] || ' Projetos Demo ' || lpad(i::text, 3, '0'),
         lpad((88000000000000 + i)::text, 14, '0'), 'Contato de Demonstração ' || i,
         'cliente' || i || '@seed.ziploc.test', '79000000000', '49010000', 'Rua de Demonstração', i::text,
         'Centro', (ARRAY['Aracaju','São Cristóvão','Nossa Senhora do Socorro','Barra dos Coqueiros'])[1+(i-1)%4],
         'SE', current_date - 455 + (i % 95), i <= 224, CASE WHEN i > 224 THEN current_date - (i % 25) END
    FROM generate_series(1, 240) AS i;

  FOR ord IN 1..64 LOOP
    INSERT INTO modelo_equipamento(locadora_id,nome,categoria,especificacoes,valor_diaria,quantidade_minima,quantidade_maxima,ativo)
    VALUES (loc, nomes[1+(ord-1)%8] || ' Série ' || (1+(ord-1)/8),
            categorias[1+(ord-1)%8], 'Especificação fictícia para demonstração do dashboard.',
            35 + (ord % 8)*28 + ((ord-1)/8)*17.50,
            1, CASE WHEN ord%5 <> 0 THEN 5 + ord%4 END, ord <= 60)
    RETURNING id INTO pedido;
    INSERT INTO unidade_equipamento(locadora_id,modelo_id,numero_serie,status,ativo)
    SELECT loc,pedido,'DEMO-ZL-' || lpad(ord::text,3,'0') || '-' || lpad(n::text,2,'0'),
           CASE WHEN ord <= 60 AND n = 16 AND ord%4=0 THEN 'INDISPONIVEL' ELSE 'DISPONIVEL' END,
           ord <= 60 AND NOT(n=16 AND ord%4=1)
      FROM generate_series(1, 12 + (ord % 5)) AS n;
  END LOOP;

  -- Histórico primeiro. Depois, devoluções recentes, locações em curso e reservas futuras.
  FOR ciclo IN 1..1250 LOOP
    IF ciclo <= 1000 THEN
      inicio := current_date - 400 + (ciclo-1)*370/1000;
      fim := inicio + 2 + ciclo%9;
      estado := CASE WHEN ciclo%13=0 THEN 'REJEITADA' WHEN ciclo%11=0 THEN 'CANCELADA' ELSE 'HISTORICO' END;
    ELSIF ciclo <= 1040 THEN
      inicio := current_date - 15 - ciclo%6;
      fim := current_date - 6 + ciclo%3;
      estado := 'RECENTE';
    ELSIF ciclo <= 1100 THEN
      inicio := current_date - 1 - ciclo%12;
      fim := greatest(inicio + 2, current_date + ciclo%15 - 3);
      estado := 'ATIVO';
    ELSE
      inicio := current_date + 1 + ciclo%42;
      fim := inicio + 2 + ciclo%8;
      estado := CASE WHEN ciclo%4=0 THEN 'PLANEJADO'
                     WHEN ciclo%7=0 THEN 'CONTRATO_CANCELADO'
                     WHEN ciclo%9=0 THEN 'REJEITADA' ELSE 'PENDENTE' END;
    END IF;
    criado := least(inicio - 1 - ciclo%6, current_date - 1);
    dias_atraso := CASE WHEN estado='HISTORICO' AND ciclo%17=0 THEN 8+ciclo%4
                        WHEN estado='HISTORICO' AND ciclo%5=0 THEN 1+ciclo%3 ELSE 0 END;

    SELECT c.id INTO STRICT cliente_atual FROM cliente c
    WHERE c.locadora_id=loc AND c.email LIKE '%@seed.ziploc.test' AND c.ativo
      AND c.status_adimplencia='ADIMPLENTE' AND c.data_cadastro <= criado::timestamptz
    ORDER BY md5(c.id::text || ':' || ciclo) LIMIT 1;

    INSERT INTO solicitacao(locadora_id,cliente_id,solicitante_id,data_inicio_prevista,data_fim_prevista,
                            valor_estimado,distancia_entrega_km,data_solicitacao)
    VALUES (loc,cliente_atual,atendente,inicio,fim,0,
            CASE WHEN ciclo%6<>0 THEN 1+ciclo%17 END, criado + time '09:15')
    RETURNING id INTO pedido;
    total := 0;
    modelos_usados := ARRAY[]::bigint[];

    FOR ord IN 1..CASE WHEN ciclo%5=0 THEN 2 ELSE 1 END LOOP
      qtd := 1 + (ciclo + ord)%3;
      SELECT m.id,m.valor_diaria,array_agg(u.id ORDER BY md5(u.id::text || ':' || ciclo)) AS unidades
      INTO STRICT modelo
      FROM modelo_equipamento m JOIN unidade_equipamento u ON u.modelo_id=m.id AND u.locadora_id=loc
      WHERE m.locadora_id=loc AND m.ativo AND u.ativo AND u.status='DISPONIVEL'
        AND u.numero_serie LIKE 'DEMO-ZL-%' AND NOT(m.id=ANY(modelos_usados))
        AND NOT EXISTS (
          SELECT 1 FROM item_contrato ic LEFT JOIN devolucao d ON d.item_contrato_id=ic.id
          WHERE ic.unidade_id=u.id AND ic.status_contrato<>'CANCELADO'
            AND daterange(ic.data_inicio_prevista,
                          greatest(ic.data_fim_prevista,d.data_devolucao_real::date),'[]')
                && daterange(inicio,fim+dias_atraso,'[]'))
      GROUP BY m.id,m.valor_diaria HAVING count(*)>=qtd
      ORDER BY CASE WHEN ciclo%3=0 AND m.categoria IN ('Construção','Energia') THEN 0 ELSE 1 END,
               md5(m.id::text || ':' || ciclo || ':' || ord) LIMIT 1;
      modelos_usados := array_append(modelos_usados,modelo.id);
      INSERT INTO item_solicitacao(locadora_id,solicitacao_id,modelo_id,quantidade,valor_unitario)
      VALUES (loc,pedido,modelo.id,qtd,modelo.valor_diaria);
      total := total + qtd*modelo.valor_diaria*(fim-inicio+1);
    END LOOP;

    UPDATE solicitacao SET valor_estimado=total WHERE id=pedido;
    IF estado='PENDENTE' THEN CONTINUE; END IF;
    IF estado IN ('REJEITADA','CANCELADA') THEN
      UPDATE solicitacao SET status=estado, aprovador_id=CASE WHEN estado='REJEITADA' THEN gerente END,
             data_analise=criado + time '15:20', justificativa='Cenário fictício de demonstração.'
      WHERE id=pedido;
      CONTINUE;
    END IF;
    UPDATE solicitacao SET status='APROVADA',aprovador_id=gerente,data_analise=criado + time '15:20' WHERE id=pedido;
    INSERT INTO contrato(locadora_id,solicitacao_id,cliente_id,responsavel_id,data_inicio_prevista,data_fim_prevista,
                         valor_locacao,percentual_multa_atraso,condicoes_devolucao,data_formalizacao)
    VALUES (loc,pedido,cliente_atual,gerente,inicio,fim,total,2,
            'Devolver as unidades conferidas e higienizadas.',criado + time '16:00')
    RETURNING id INTO contrato_atual;

    FOR item IN SELECT * FROM item_solicitacao WHERE solicitacao_id=pedido ORDER BY id LOOP
      SELECT array_agg(id) INTO selecionadas FROM (
        SELECT u.id FROM unidade_equipamento u
        WHERE u.locadora_id=loc AND u.modelo_id=item.modelo_id AND u.ativo AND u.status='DISPONIVEL'
          AND u.numero_serie LIKE 'DEMO-ZL-%'
          AND NOT EXISTS (
            SELECT 1 FROM item_contrato ic LEFT JOIN devolucao d ON d.item_contrato_id=ic.id
            WHERE ic.unidade_id=u.id AND ic.status_contrato<>'CANCELADO'
              AND daterange(ic.data_inicio_prevista,
                            greatest(ic.data_fim_prevista,d.data_devolucao_real::date),'[]')
                  && daterange(inicio,fim+dias_atraso,'[]'))
        ORDER BY md5(u.id::text || ':' || ciclo) LIMIT item.quantidade
      ) s;
      IF coalesce(cardinality(selecionadas),0) <> item.quantidade THEN
        RAISE EXCEPTION 'Sem unidades suficientes no ciclo %', ciclo;
      END IF;
      INSERT INTO item_contrato(locadora_id,contrato_id,solicitacao_id,item_solicitacao_id,modelo_id,unidade_id,
                                valor_diaria,data_inicio_prevista,data_fim_prevista)
      SELECT loc,contrato_atual,pedido,item.id,item.modelo_id,id,item.valor_unitario,inicio,fim
      FROM unnest(selecionadas) id;
    END LOOP;

    IF estado='CONTRATO_CANCELADO' THEN
      UPDATE contrato SET status='CANCELADO',justificativa_cancelamento='Cancelamento de demonstração.' WHERE id=contrato_atual;
      CONTINUE;
    END IF;
    IF estado='PLANEJADO' THEN CONTINUE; END IF;
    UPDATE contrato SET status='ATIVO',data_retirada=inicio + time '08:00',responsavel_retirada_id=atendente
    WHERE id=contrato_atual;
    IF estado='ATIVO' THEN CONTINUE; END IF;

    devolvido := fim+dias_atraso;
    FOR item IN SELECT * FROM item_contrato WHERE contrato_id=contrato_atual ORDER BY id LOOP
      INSERT INTO devolucao(locadora_id,item_contrato_id,usuario_id,data_devolucao_real,multa_atraso,observacoes)
      VALUES(loc,item.id,tecnico,devolvido + time '10:00',
             round(greatest(dias_atraso-7,0)*item.valor_diaria*0.02,2),'Devolução fictícia.')
      RETURNING id INTO devolucao_atual;
      IF estado='RECENTE' AND ciclo%4=0 THEN CONTINUE; END IF;
      IF estado='RECENTE' AND ciclo%6=0 THEN
        INSERT INTO vistoria(locadora_id,devolucao_id,tecnico_id,data_inicio)
        VALUES(loc,devolucao_atual,tecnico,devolvido + time '11:00');
      ELSE
        INSERT INTO vistoria(locadora_id,devolucao_id,tecnico_id,data_inicio,data_conclusao,resultado,descricao_avarias)
        VALUES(loc,devolucao_atual,tecnico,devolvido + time '11:00',devolvido + time '12:00',
               CASE WHEN ciclo%21=0 THEN 'REPROVADA' ELSE 'APROVADA' END,
               CASE WHEN ciclo%21=0 THEN 'Avaria fictícia detectada na inspeção.' END);
        IF ciclo%21=0 THEN
          INSERT INTO manutencao(locadora_id,unidade_id,tecnico_id,tipo,descricao,custo_gerado,
                                 data_inicio,data_prevista,data_conclusao)
          VALUES(loc,item.unidade_id,tecnico,'CORRETIVA','Correção após vistoria de demonstração.',
                 60+(ciclo%17)*18,devolvido + time '13:00',devolvido + time '17:00',devolvido + time '16:00');
        END IF;
      END IF;
    END LOOP;
    SELECT coalesce(sum(d.multa_atraso),0) INTO multa
    FROM devolucao d JOIN item_contrato ic ON ic.id=d.item_contrato_id WHERE ic.contrato_id=contrato_atual;
    emitido := devolvido;
    vence := emitido + CASE WHEN estado='RECENTE' THEN 15 ELSE 10 END;
    INSERT INTO fatura(locadora_id,contrato_id,valor_locacao,valor_multa,data_emissao,data_vencimento,responsavel_emissao_id)
    VALUES(loc,contrato_atual,total,multa,emitido,vence,financeiro) RETURNING id INTO fatura_atual;
    tipo_fatura := ciclo%20;
    IF tipo_fatura = 0 THEN
      UPDATE fatura SET status='CANCELADA' WHERE id=fatura_atual;
    ELSIF estado='HISTORICO' AND tipo_fatura <= 3 THEN
      UPDATE fatura SET status='VENCIDA' WHERE id=fatura_atual;
    ELSIF estado='HISTORICO' OR tipo_fatura%3=0 THEN
      UPDATE fatura SET status='PAGA',data_pagamento=least(emitido+1+ciclo%13,current_date),
                        responsavel_pagamento_id=financeiro WHERE id=fatura_atual;
      UPDATE contrato SET status='FINALIZADO' WHERE id=contrato_atual;
    END IF;
  END LOOP;

  FOR unidade IN
    SELECT u.id,row_number() OVER (ORDER BY u.id) AS pos
    FROM unidade_equipamento u
    WHERE u.locadora_id=loc AND u.numero_serie LIKE 'DEMO-ZL-%' AND u.status='DISPONIVEL' AND u.ativo
      AND NOT EXISTS(SELECT 1 FROM item_contrato ic WHERE ic.unidade_id=u.id)
    ORDER BY u.id LIMIT 68
  LOOP
    INSERT INTO manutencao(locadora_id,unidade_id,tecnico_id,tipo,descricao,custo_gerado,
                           data_inicio,data_prevista,data_conclusao,justificativa_atraso)
    VALUES(loc,unidade.id,tecnico,CASE WHEN unidade.pos%3=0 THEN 'CORRETIVA' ELSE 'PREVENTIVA' END,
           'Manutenção fictícia de demonstração.',35 + unidade.pos*9,
           current_date-(unidade.pos::int%12+4) + time '09:00',
           current_date-(unidade.pos::int%12+1) + time '09:00',
           CASE WHEN unidade.pos>23 THEN current_date-(unidade.pos::int%12) + time '10:00' END,
           CASE WHEN unidade.pos>23 THEN 'Conclusão simulada após o prazo.' END);
  END LOOP;
END $seed$;
COMMIT;

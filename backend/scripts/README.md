# Carga de dados sintéticos para demonstração

`seed_dashboard_demo.sql` cria dados relacionados para exercitar as telas e os indicadores do dashboard: clientes, modelos e unidades, solicitações, contratos, devoluções, vistorias, manutenções e faturas.

Os dados são fictícios. O script não faz parte das migrations do Flyway e não é executado automaticamente ao iniciar o backend.

## Pré-requisitos

- Aplicar as migrations do projeto no banco antes de executar a carga.
- Ter um gerente ativo com o e-mail `gerente@ziploc.test`.
- Usar um banco cujo nome termine em `_dev` ou `_equipe`. O próprio script recusa outros nomes e também recusa uma segunda carga no mesmo banco.
- Usar um banco descartável de desenvolvimento ou demonstração. A carga não tem um script de remoção dos dados.

## Execução

Na raiz do repositório, execute `psql` com os dados de conexão do seu banco:

```powershell
psql -X -v ON_ERROR_STOP=1 -h <host> -p <porta> -U <usuario> -d <banco_dev_ou_equipe> -W -f backend/scripts/seed_dashboard_demo.sql
```

O `-W` solicita a senha sem gravá-la no comando. A transação é revertida integralmente se alguma inserção falhar.

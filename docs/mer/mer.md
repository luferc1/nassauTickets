# Modelo Entidade-Relacionamento (MER)

```mermaid
erDiagram
    USUARIO ||--o{ CHAMADA : realiza
    USUARIO ||--o{ SENHA : atende
    GUICHE ||--o{ CHAMADA : recebe
    SENHA ||--|{ CHAMADA : "é chamada em"
    SENHA ||--|{ HISTORICO_ESTADO : registra
    TIPO_SENHA ||--o{ SENHA : classifica

    USUARIO {
        varchar login PK
        varchar nome
        varchar senha_hash
        boolean gestor
    }
    GUICHE {
        int numero PK
    }
    TIPO_SENHA {
        char sigla PK "SP, SG, SE"
        varchar nome
        int prioridade
        int tm_referencia_min
    }
    SENHA {
        bigint id PK
        varchar numero UK "YYMMDD-PPSQ"
        char tipo FK
        date data
        int sequencia
        varchar estado
        datetime emitida_em
        varchar atendente FK
        int guiche FK
        datetime inicio_em
        datetime fim_em
    }
    CHAMADA {
        bigint id PK
        bigint senha_id FK
        varchar atendente FK
        int guiche FK
        int ordem
        datetime chamada_em
    }
    HISTORICO_ESTADO {
        bigint id PK
        bigint senha_id FK
        varchar estado
        datetime em
    }
```

## Entidades

| Entidade | Descrição |
|----------|-----------|
| USUARIO | Atendentes. O campo `gestor` marca o único usuário com perfil de gestão. O cliente não é uma entidade: é anônimo (LGPD). |
| GUICHE | Pontos de atendimento. Qualquer guichê atende qualquer tipo. |
| TIPO_SENHA | SP, SG e SE, com prioridade e TM de referência. |
| SENHA | Cada senha emitida, com seu estado atual. `numero` segue `YYMMDD-PPSQ`; `(data, tipo, sequencia)` é único. |
| CHAMADA | Cada chamada feita (uma senha tem 1 ou 2). Base do relatório de auditoria. |
| HISTORICO_ESTADO | Cada mudança de estado com data e hora (máquina de estados). |

O script de criação para MySQL 8.0 está em [`schema.sql`](schema.sql).

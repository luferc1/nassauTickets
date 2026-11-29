# Diagramas UML

## 1. Casos de uso

```mermaid
flowchart LR
    AC([Cliente - AC])
    AA([Atendente - AA])
    GE([Gestor])
    AS([Sistema - AS])

    subgraph nassauTickets
        UC1(Retirar senha)
        UC2(Acompanhar painel)
        UC3(Ouvir chamada)
        UC4(Fazer login)
        UC5(Chamar próxima senha)
        UC6(Chamar novamente)
        UC7(Iniciar atendimento)
        UC8(Finalizar atendimento)
        UC9(Registrar não comparecimento)
        UC10(Cadastrar atendentes)
        UC11(Consultar relatórios)
        UC12(Acompanhar desempenho)
        UC13(Descartar senhas no fim do expediente)
    end

    AC --- UC1
    AC --- UC2
    AC --- UC3
    AA --- UC4
    AA --- UC5
    AA --- UC6
    AA --- UC7
    AA --- UC8
    AA --- UC9
    GE --- UC4
    GE --- UC10
    GE --- UC11
    GE --- UC12
    AS --- UC13
```

O gestor é também um atendente (herda os casos de uso do AA).

## 2. Máquina de estados da senha

```mermaid
stateDiagram-v2
    [*] --> EMITIDA
    EMITIDA --> AGUARDANDO
    AGUARDANDO --> CHAMADA : atendente chama
    AGUARDANDO --> DESCARTADA : fim do expediente / novo dia
    CHAMADA --> CHAMADA_NOVAMENTE : chamar novamente
    CHAMADA --> EM_ATENDIMENTO : cliente comparece
    CHAMADA_NOVAMENTE --> EM_ATENDIMENTO : cliente comparece
    CHAMADA_NOVAMENTE --> NAO_COMPARECEU : segunda chamada sem resposta
    EM_ATENDIMENTO --> ATENDIDA : finalizar
    ATENDIDA --> [*]
    NAO_COMPARECEU --> [*]
    DESCARTADA --> [*]
```

## 3. Sequência: chamada de senha

```mermaid
sequenceDiagram
    actor AA as Atendente
    participant FE as Frontend (React)
    participant API as API (Express)
    participant SV as AtendimentoService
    participant PN as Painel (React)
    actor AC as Cliente

    AA->>FE: clica em "Chamar próxima"
    FE->>API: POST /api/atendimento/chamar (token)
    API->>SV: chamarProxima(login, guichê)
    SV->>SV: escolherProximoTipo(ultimoTipo, filas)
    SV->>SV: estado AGUARDANDO -> CHAMADA
    SV-->>API: senha chamada
    API-->>FE: 200 { senha, fila }
    loop a cada 2 s
        PN->>API: GET /api/painel
        API-->>PN: 5 últimas senhas
    end
    PN-->>AC: exibe número e guichê + fala a chamada
    AA->>FE: "Iniciar atendimento"
    FE->>API: POST /api/atendimento/iniciar
    AA->>FE: "Finalizar atendimento"
    FE->>API: POST /api/atendimento/finalizar
```

## 4. Classes (domínio do backend)

```mermaid
classDiagram
    class Senha {
        +String numero
        +String tipo
        +String estado
        +Date emitidaEm
        +Chamada[] chamadas
        +Historico[] historico
    }
    class Chamada {
        +Date em
        +String atendente
        +int guiche
        +int ordem
    }
    class AtendimentoService {
        +emitir(tipo) Senha
        +chamarProxima(ctx) Senha
        +chamarNovamente(ctx) Senha
        +iniciarAtendimento(ctx) Senha
        +finalizarAtendimento(ctx) Senha
        +abandonar(ctx) Senha
        +painel() Senha[]
        +aplicarExpediente()
    }
    class AuthService {
        +login(dados) Sessao
        +logout(sessao)
        +autenticar(token) Sessao
        +criarUsuario(dados) Usuario
    }
    class Usuario {
        +String login
        +String nome
        +String[] perfis
    }
    class MemoryStore {
        +state
        +salvar()
    }
    AtendimentoService --> MemoryStore
    AuthService --> MemoryStore
    AtendimentoService "1" o-- "*" Senha
    Senha "1" *-- "1..2" Chamada
    AuthService "1" o-- "*" Usuario
```

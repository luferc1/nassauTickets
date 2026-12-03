# nassauTickets

Sistema de controle de atendimento por senhas para um **Laboratório de Análises Clínicas**: o cliente retira a senha no totem, acompanha as chamadas no painel e é atendido em um guichê; o gestor acompanha relatórios e desempenho.

Projeto da disciplina de desenvolvimento Web (UNINASSAU), baseado no documento *Sistema para controle de atendimento*.

## Membros

| Nome | Matrícula |
|------|-----------|
| Lucas Macedo | 01904436 |
| Heitor Macedo | 01904437 |
| Kauã Melo | 01875354 |
| Matheus Ferreira Sá | 01929205 |
| Tamires Costa | 01914660 |
| Amauri Montalvão | 01900640 |

## Objetivo

Organizar e documentar um projeto Web completo, aplicando React, Git/GitHub e boas práticas de desenvolvimento, e implementar as regras de negócio do atendimento: tipos de senha e prioridades, ciclo de chamadas, máquina de estados, painel, expediente, relatórios e auditoria.

## Funcionalidades

- **Totem** (cliente anônimo): retirada de senha SP (prioritária), SG (geral) ou SE (retirada de exames), numeradas como `YYMMDD-PPSQ`.
- **Painel de chamadas:** as 5 últimas senhas chamadas, áudio da chamada (prioridade, senha e guichê) e "Última chamada" ao chamar novamente.
- **Atendimento** (atendente autenticado): chamar próxima, chamar novamente, iniciar, finalizar e registrar não comparecimento.
- **Gestão** (perfil gestor): relatórios diário e mensal (quantitativos, detalhado, TM e auditoria), acompanhamento de desempenho e cadastro de atendentes.
- **Regras:** ciclo `SP → SE|SG → SP`, abandono após duas chamadas, expediente das 7h às 17h, tratamento de concorrência entre guichês e comportamento definido para falhas do backend.

Os requisitos completos estão em [`docs/requirements`](docs/requirements).

## Tecnologias

| Camada | Tecnologia |
|--------|-----------|
| Frontend | React 19 + Vite (JavaScript, JSX) |
| Backend | Node.js 22 (LTS) + Express 5 |
| Testes | `node:test` (nativo do Node) |
| Versionamento | Git e GitHub (`main` e `dev`) |

### Por que Node.js + Express no backend

Das opções previstas no documento do projeto (Node.js, Java/Spring Boot ou Python), escolhemos Node.js porque o frontend já é JavaScript: o grupo usa uma única linguagem, divide conhecimento entre as camadas e sobe o ambiente com poucas ferramentas. O Express é simples e adequado ao volume do laboratório (centenas de senhas por dia). As regras de negócio ficam em módulos de domínio independentes do Express, o que permitiu cobri-las com testes automatizados.

### Sobre o armazenamento de dados

A infraestrutura indicada no projeto prevê MySQL 8.0. **Nesta entrega o backend guarda os dados em memória**, com gravação opcional em arquivo JSON (`DATA_FILE`) para sobreviver a reinícios. O modelo relacional para MySQL está pronto em [`docs/mer/schema.sql`](docs/mer/schema.sql), incluindo a consulta de concorrência com `SELECT … FOR UPDATE SKIP LOCKED`, e é o caminho de evolução. Como o acesso aos dados passa por uma classe de armazenamento (`MemoryStore`), a troca por um repositório MySQL fica restrita a essa camada.

## Arquitetura

```
 Cliente (totem)   Sala de espera (painel)   Atendente / Gestor
        │                   │                         │
        └──────────┬────────┴─────────────────────────┘
                   ▼
        Frontend React (Vite, porta 5173)
                   │  /api (proxy)
                   ▼
        API Express (porta 3001)
          ├─ AtendimentoService  → fila, prioridades, estados, painel, expediente
          ├─ AuthService         → login, sessão por token, guichês, cadastros
          ├─ relatorios          → diário, mensal, auditoria, desempenho
          └─ MemoryStore         → dados em memória (+ arquivo JSON opcional)
```

Estrutura do repositório:

```
nassauTickets/
├── backend/      API Node.js + Express (src/, test/, scripts/)
├── docs/         documentação
│   ├── branding/     identidade visual
│   ├── mer/          modelo entidade-relacionamento e schema.sql
│   ├── mockups/      protótipos das telas
│   ├── models/uml/   diagramas UML
│   └── requirements/ requisitos, regras de negócio e plano de testes
├── frontend/     aplicação React (src/pages, components, services, hooks)
├── .gitignore
├── LICENSE
└── README.md
```

## Pré-requisitos

- [Node.js 22 ou superior](https://nodejs.org/) (inclui o npm)
- Git

## Instalação

```bash
git clone https://github.com/luferc1/nassauTickets.git
cd nassauTickets

# backend
cd backend
npm install
cp .env.example .env      # ajuste se necessário (veja "Configuração")
cd ..

# frontend
cd frontend
npm install
cd ..
```

## Execução

Em dois terminais:

```bash
# terminal 1: API em http://localhost:3001
cd backend
npm run dev

# terminal 2: interface em http://localhost:5173
cd frontend
npm run dev
```

Telas (rotas por hash):

| Tela | Endereço |
|------|----------|
| Início | http://localhost:5173/#/ |
| Totem | http://localhost:5173/#/totem |
| Painel | http://localhost:5173/#/painel (clique em "Ativar áudio") |
| Atendimento | http://localhost:5173/#/atendente |
| Gestão | http://localhost:5173/#/gestor |

### Usuários de desenvolvimento

Criados na primeira execução com as senhas do `.env`:

| Usuário | Senha padrão | Perfil |
|---------|--------------|--------|
| `gestor` | `gestor123` | Atendente + Gestor |
| `atendente1` | `atendente123` | Atendente |

> Troque as senhas e o `AUTH_SECRET` fora do ambiente de desenvolvimento.

## Configuração

Variáveis do `backend/.env` (modelo em `backend/.env.example`):

| Variável | Padrão | Descrição |
|----------|--------|-----------|
| `PORT` | `3001` | Porta da API |
| `TZ` | `America/Sao_Paulo` | Fuso usado na numeração das senhas e no expediente |
| `ENFORCE_OFFICE_HOURS` | `false` | `true` bloqueia emissão e chamadas fora das 07h–17h e descarta as senhas que sobraram. Deixe `false` para demonstrar fora do horário |
| `GUICHES` | `4` | Quantidade de guichês |
| `AUTH_SECRET` | aleatório a cada início | Segredo de assinatura dos tokens |
| `SEED_GESTOR_SENHA`, `SEED_ATENDENTE_SENHA` | veja `.env.example` | Senhas iniciais dos usuários de desenvolvimento |
| `DATA_FILE` | (vazio) | Caminho de um arquivo JSON para persistir o estado |

## Testes

```bash
cd backend
npm test            # 40 testes automatizados das regras de negócio
npm run simular     # simula um expediente completo e imprime TM, esperas e abandono
```

O roteiro de testes manuais está em [`docs/requirements/plano-de-testes.md`](docs/requirements/plano-de-testes.md).

## API (resumo)

| Método e rota | Acesso | Descrição |
|---------------|--------|-----------|
| `POST /api/senhas` | público | Emite senha `{ "tipo": "SP" \| "SG" \| "SE" }` |
| `GET /api/painel` | público | 5 últimas senhas chamadas |
| `GET /api/saude` | público | Verificação de disponibilidade |
| `POST /api/auth/login` | público | Login `{ usuario, senha, guiche }` |
| `POST /api/auth/logout` | atendente | Libera o guichê |
| `GET /api/atendimento/atual` | atendente | Senha atual do guichê e resumo da fila |
| `POST /api/atendimento/chamar` | atendente | Chama a próxima senha |
| `POST /api/atendimento/chamar-novamente` | atendente | Segunda (última) chamada |
| `POST /api/atendimento/iniciar` | atendente | Inicia o atendimento |
| `POST /api/atendimento/finalizar` | atendente | Finaliza o atendimento |
| `POST /api/atendimento/abandonar` | atendente | Registra não comparecimento |
| `GET /api/relatorios/diario?data=AAAA-MM-DD` | gestor | Relatório diário |
| `GET /api/relatorios/mensal?mes=AAAA-MM` | gestor | Relatório mensal |
| `GET /api/relatorios/desempenho?referencia=…` | gestor | Indicadores de desempenho |
| `GET`/`POST /api/usuarios` | gestor | Lista e cadastra atendentes |

## Branches e fluxo de trabalho

| Branch | Uso |
|--------|-----|
| `main` | Versão estável. Recebe apenas merges vindos da `dev`. |
| `dev` | Desenvolvimento. Todo código é enviado primeiro aqui. |

Commits pequenos, seguindo o padrão `tipo: descrição` (`feat`, `fix`, `docs`, `chore`, `test`).

## Documentação

| Pasta | Conteúdo |
|-------|----------|
| [`docs/requirements`](docs/requirements) | Requisitos funcionais e não funcionais (segurança, disponibilidade, auditoria, desempenho, concorrência, LGPD e acessibilidade), regras de negócio, premissas e plano de testes |
| [`docs/mer`](docs/mer) | Modelo entidade-relacionamento e `schema.sql` (MySQL 8.0) |
| [`docs/models/uml`](docs/models/uml) | Casos de uso, estados, sequência e classes |
| [`docs/mockups`](docs/mockups) | Protótipos das telas |
| [`docs/branding`](docs/branding) | Logotipo e identidade visual |

## Uso de inteligência artificial

Este projeto foi desenvolvido com apoio do Claude (Anthropic), que gerou parte do código e da documentação. Os commits indicam a coautoria (`Co-Authored-By`). O grupo revisa e testa o resultado, conforme o roteiro em [`docs/requirements/plano-de-testes.md`](docs/requirements/plano-de-testes.md), e é responsável pelo que entrega.

## Licença

Distribuído sob a licença MIT. Veja [`LICENSE`](LICENSE).

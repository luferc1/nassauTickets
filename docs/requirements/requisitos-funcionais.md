# Requisitos funcionais

Base: documento *Sistema para controle de atendimento* (Laboratório de Análises Clínicas) e a atividade do projeto nassauTickets.

## Agentes

| Sigla | Agente | Papel |
|-------|--------|-------|
| AS | Agente Sistema | Emite senhas, aplica as regras de prioridade, atualiza o painel e registra a auditoria. |
| AA | Agente Atendente | Autenticado; chama, inicia e finaliza atendimentos no seu guichê. Um dos AA tem o perfil adicional de **gestor**. |
| AC | Agente Cliente | Anônimo; retira a senha no totem e acompanha as chamadas no painel. |

## Requisitos

| ID | Requisito | Agente | Tela / endpoint |
|----|-----------|--------|-----------------|
| RF01 | Emitir senha dos tipos SP (prioritária), SG (geral) e SE (retirada de exames) no totem, sem identificação do cliente. | AC | Totem · `POST /api/senhas` |
| RF02 | Numerar a senha no formato `YYMMDD-PPSQ` (ano, mês, dia, tipo e sequência de 3 dígitos por tipo, reiniciada todo dia). | AS | Regra de domínio |
| RF03 | Manter uma fila por tipo e escolher a próxima senha conforme o ciclo `SP → (SE\|SG) → SP …`, com SP > SE > SG quando a fila preferida estiver vazia. | AS | `POST /api/atendimento/chamar` |
| RF04 | Permitir que o atendente chame a próxima senha pelo seu guichê. Qualquer guichê atende qualquer tipo de senha. | AA | Atendimento |
| RF05 | Permitir "Chamar novamente" (segunda e última chamada), repetindo o áudio com a indicação "Última chamada". | AA | Atendimento · `POST /api/atendimento/chamar-novamente` |
| RF06 | Após duas chamadas sem comparecimento, considerar a senha abandonada (`NAO_COMPARECEU`) e passar para a próxima. | AS/AA | `…/abandonar` ou `…/chamar` |
| RF07 | Permitir iniciar e finalizar o atendimento no guichê. | AA | `…/iniciar`, `…/finalizar` |
| RF08 | Controlar o ciclo de vida da senha: `EMITIDA → AGUARDANDO → CHAMADA → CHAMADA_NOVAMENTE → EM_ATENDIMENTO → ATENDIDA`, com o desvio `NAO_COMPARECEU`. | AS | Máquina de estados |
| RF09 | Exibir no painel as **5 últimas senhas chamadas**, com o guichê. Nunca exibir a próxima senha da fila. | AC | Painel · `GET /api/painel` |
| RF10 | Reproduzir áudio na chamada informando prioridade, senha e guichê. | AS | Painel (Web Speech API) |
| RF11 | Operar das 07h às 17h: não emitir nem chamar fora do horário (quando o expediente é imposto); concluir atendimentos em curso; descartar as senhas que sobraram. | AS | Regra de domínio |
| RF12 | Descartar, sem atendimento, senhas de dias anteriores (reinício diário). | AS | Regra de domínio |
| RF13 | Autenticar atendentes (login, senha e escolha do guichê). O cliente nunca se autentica. | AA | Login · `POST /api/auth/login` |
| RF14 | Perfil **gestor**: cadastrar atendentes e consultar relatórios. Há um único gestor. | Gestor | Gestão · `/api/usuarios`, `/api/relatorios/*` |
| RF15 | Relatório **diário** e **mensal**: quantitativo geral de emitidas e atendidas, quantitativo por prioridade, detalhado por senha, TM e auditoria. | Gestor | Gestão · Relatórios |
| RF16 | Relatório detalhado com número, tipo, emissão, atendimento e guichê; campos de atendimento em branco quando não atendida. | Gestor | Gestão |
| RF17 | Relatório de auditoria: atendente, guichê, senha, 1ª chamada, 2ª chamada (se houver), início e fim do atendimento. | Gestor | Gestão |
| RF18 | Acompanhar o desempenho: TM real × referência por tipo, tempo de espera (médio e máximo), taxa de não comparecimento e produtividade por guichê. | Gestor | Gestão · Desempenho |
| RF19 | Tratar a chamada simultânea de dois ou mais atendentes sem entregar a mesma senha a ambos (ver `requisitos-nao-funcionais.md`, RNF04). | AS | Regra de domínio |
| RF20 | Frontend e painel devem continuar utilizáveis diante de falhas do backend (ver RNF06). | — | Frontend |

## Fora do escopo desta entrega

- Envio de SMS/e-mail ao cliente.
- Integração com o sistema de laudos do laboratório.
- Múltiplas unidades do laboratório.

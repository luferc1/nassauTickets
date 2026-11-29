# Regras de negócio e premissas

## Tipos de senha

| Tipo | Nome | Prioridade | TM de referência | Variação |
|------|------|-----------|------------------|----------|
| SP | Prioritária | Maior | 15 min | ± 5 min, distribuição uniforme |
| SE | Retirada de exames | Operacional especial: logo após uma SP | 1 min | 1 min em 95% dos casos; 5 min em 5% |
| SG | Geral | Menor | 5 min | ± 3 min, distribuição uniforme |

## Regras

| ID | Regra |
|----|-------|
| RN01 | Ciclo de chamadas: `[SP] → [SE\|SG] → [SP] → [SE\|SG]`. Se a última senha chamada não foi SP, chama-se SP (se houver). Se foi SP, chama-se SE (se houver) e, na falta dela, SG. |
| RN02 | Quando a fila preferida está vazia, o sistema segue a ordem SP > SE > SG sobre as filas que tiverem senhas. |
| RN03 | Dentro de um mesmo tipo, vale a ordem de emissão (FIFO). |
| RN04 | Qualquer guichê atende qualquer tipo de senha. |
| RN05 | Numeração `YYMMDD-PPSQ`; `SQ` com 3 dígitos, por tipo, reiniciado todo dia. |
| RN06 | Estados: `EMITIDA → AGUARDANDO → CHAMADA → CHAMADA_NOVAMENTE → EM_ATENDIMENTO → ATENDIDA`; ou `NAO_COMPARECEU` após a segunda chamada. |
| RN07 | Uma senha é chamada no máximo duas vezes. Sem comparecimento após a 2ª chamada, vira `NAO_COMPARECEU` e o sistema passa para a próxima. |
| RN08 | Cerca de 5% das senhas emitidas não são atendidas por responsabilidade do cliente (dado histórico). Na simulação, 5% dos clientes chamados não comparecem; na operação real, o não comparecimento é registrado pelo atendente. |
| RN09 | Expediente das 07h às 17h (fuso America/Sao_Paulo). Fora dele não há emissão nem chamada (quando `ENFORCE_OFFICE_HOURS=true`). |
| RN10 | Atendimentos em curso às 17h são concluídos pelo atendente. As senhas que sobraram são descartadas (`DESCARTADA`). |
| RN11 | O painel mostra as 5 últimas senhas chamadas e nunca a próxima, porque entre o fim de um atendimento e a próxima chamada pode entrar uma senha mais prioritária. |
| RN12 | Cada guichê tem no máximo uma senha ativa. Para chamar outra, é preciso finalizar o atendimento ou esgotar as chamadas. |
| RN13 | Há um único usuário com perfil de gestor, responsável por cadastros e relatórios. Os demais são atendentes. |

## Premissas e decisões de interpretação

1. **Ciclo SP → SE|SG.** O texto diz que SE é chamada "sempre após uma SP" e SG vem "em seguida". Interpretamos `SE|SG` como **um único passo do ciclo**, com SE à frente de SG. Consequência: em dias de muita demanda de SE, a SG espera mais. O painel de desempenho mostra o efeito (espera média e máxima).
2. **Estado extra `DESCARTADA`.** A especificação manda descartar as senhas que sobraram no fim do expediente, mas não nomeia o estado. Criamos `DESCARTADA` para esse caso, separado de `NAO_COMPARECEU`.
3. **Expediente configurável.** Por padrão (`ENFORCE_OFFICE_HOURS=false`) o sistema aceita operar a qualquer hora, para permitir demonstração e testes. Em produção, defina `true`.
4. **Armazenamento.** A versão entregue guarda os dados em memória, com gravação opcional em arquivo JSON. O modelo relacional para MySQL 8.0 está em `docs/mer/schema.sql` e é o caminho de evolução.
5. **Tempo de atendimento real.** O TM dos relatórios é medido entre "iniciar" e "finalizar" atendimento; os valores aleatórios da especificação são usados apenas na simulação.

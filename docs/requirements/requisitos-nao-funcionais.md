# Requisitos não funcionais

## RNF01 · Segurança

- Senhas dos atendentes armazenadas apenas como hash **scrypt** com salt individual.
- Sessão por token assinado (HMAC-SHA256) com expiração de 8 horas; o segredo vem de variável de ambiente (`AUTH_SECRET`).
- Rotas de atendimento exigem login; rotas de relatório e cadastro exigem o perfil de gestor (HTTP 401 e 403).
- Bloqueio temporário após 5 tentativas de login falhas por usuário em 15 minutos; a mensagem de erro não revela se o usuário existe.
- Um guichê só pode ser ocupado por um atendente por vez.
- Validação de entrada (tipo de senha, formatos de data, tamanho e conteúdo do cadastro) e limite de 10 KB no corpo das requisições.
- Respostas sem cache (`Cache-Control: no-store`) e sem o cabeçalho `X-Powered-By`.
- O `.env` não é versionado (`.gitignore`); o repositório traz apenas `.env.example`.

## RNF02 · Disponibilidade

- O totem e o painel são públicos e não dependem de login.
- O backend pode persistir o estado em arquivo (`DATA_FILE`), recarregado ao reiniciar.
- Endpoint de saúde `GET /api/saude`, usado pelo totem para detectar indisponibilidade.
- Como o expediente é fixo (07h–17h), reinícios e manutenções devem ocorrer fora dele.

## RNF03 · Auditoria

- Cada senha guarda o histórico de estados com data e hora (`historico`) e todas as chamadas (`chamadas`), com atendente e guichê.
- O relatório de auditoria (RF17) é derivado desses registros; nada é apagado ao longo do dia.

## RNF04 · Concorrência

Problema: dois atendentes pedem a próxima senha "ao mesmo tempo" e não podem receber a mesma.

- **Implementação atual (memória):** `chamarProxima` é síncrona, do início ao fim, e o Node executa um fluxo por vez; a segunda chamada já enxerga a senha como `CHAMADA`. Há testes automatizados para esse cenário.
- **Em banco relacional (MySQL 8):** a seleção da senha deve ocorrer em transação com `SELECT … FOR UPDATE SKIP LOCKED`, de modo que cada atendente trave uma linha diferente sem esperar o outro (ver `docs/mer/schema.sql`).
- Cada guichê só pode ter uma senha ativa por vez.

## RNF05 · Desempenho

- Painel atualizado por *polling* a cada 2 s; atendimento a cada 3 s; custo por requisição baixo (volume diário na casa de centenas de senhas).
- A simulação de um expediente completo (`npm run simular` no backend) reproduz os tempos da especificação: SP 15 ± 5 min, SG 5 ± 3 min, SE 1 min (95%) ou 5 min (5%), e ~5% de não comparecimento.
- Indicadores de acompanhamento (RF18): TM real × referência, espera média e máxima, taxa de abandono e produtividade por guichê.

## RNF06 · Comportamento diante de falhas

- **Painel:** mantém na tela as últimas informações recebidas, mostra aviso "Sem comunicação com o sistema" com o horário da última atualização e tenta reconectar com intervalo crescente (até 15 s).
- **Totem:** ao detectar o servidor indisponível, desabilita os botões e orienta o cliente a procurar a recepção. Os botões ficam bloqueados durante a emissão, evitando senha duplicada por toques repetidos.
- **Atendimento:** mostra o aviso de falha e preserva a tela; sessão expirada (401) volta ao login.

## RNF07 · LGPD

- O cliente é **anônimo**: o totem não coleta nome, CPF, telefone ou qualquer dado pessoal.
- Dados pessoais tratados: apenas login e nome dos atendentes, para controle de acesso e auditoria (base legal: execução do contrato de trabalho e legítimo interesse de segurança). Senhas só em hash.
- Os relatórios contêm dados de operação, não de clientes.
- Princípio da minimização: nenhum dado além do necessário para a operação da fila.

## RNF08 · Acessibilidade

- Interface em pt-BR (`lang="pt-BR"`), contraste alto e fontes grandes (base 18 px; totem e painel em escala maior).
- Navegação por teclado, foco visível, link "Pular para o conteúdo" e áreas de toque de pelo menos 44 px.
- Rótulos associados aos campos, tabelas com legenda e cabeçalhos, abas com `role="tablist"`.
- Regiões `aria-live` no painel e no atendimento anunciam novas chamadas para leitores de tela; as chamadas também são faladas.
- Informações não dependem apenas de cor (tipo da senha também aparece por extenso).
- Animação desativada para quem prefere movimento reduzido.

## RNF09 · Portabilidade e execução

- Backend: Node.js 22 + Express. Frontend: React 19 + Vite. Execução local com `npm install` e `npm run dev` em cada pasta (ver `README.md`).

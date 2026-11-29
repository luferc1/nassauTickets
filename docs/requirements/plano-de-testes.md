# Plano de testes

## Testes automatizados (backend)

```bash
cd backend
npm test
```

Cobrem: numeração, ordem de chamada, máquina de estados, abandono após duas chamadas, concorrência entre guichês, painel (5 últimas, sem próxima, "última chamada"), expediente, login, bloqueio por tentativas, token, relatórios e desempenho.

Simulação de um dia de expediente (valida TM e taxa de não comparecimento):

```bash
npm run simular
```

## Testes manuais

Pré-requisito: backend (`npm run dev`) e frontend (`npm run dev`) em execução; frontend em http://localhost:5173. Logins de desenvolvimento no `backend/.env.example`.

| ID | Cenário | Passos | Resultado esperado | Resultado obtido |
|----|---------|--------|--------------------|------------------|
| T01 | Emitir senha | Abrir `#/totem` e tocar em "Geral". | Aparece uma senha no formato `AAMMDD-SG001`. | |
| T02 | Numeração por tipo | Emitir uma SP e uma SE. | `…-SP001` e `…-SE001`. | |
| T03 | Prioridade | Emitir 2 SG e 1 SP; no atendimento, chamar a próxima. | A SP é chamada primeiro. | |
| T04 | Ciclo SP → SE → SG | Emitir 1 SP, 1 SE, 1 SG e 1 SP; chamar, iniciar e finalizar quatro vezes. | Ordem: SP, SE, SP, SG. | |
| T05 | Painel | Abrir `#/painel` em outra aba e chamar uma senha. | O número aparece no painel com o guichê, em até 2 s. | |
| T06 | Áudio | No painel, clicar em "Ativar áudio" e chamar uma senha. | Voz diz prioridade, senha e guichê. | |
| T07 | Chamar novamente | Clicar em "Chamar novamente". | Painel mostra "Última chamada" e o áudio se repete. | |
| T08 | Não comparecimento | Após a 2ª chamada, clicar em "Registrar não comparecimento". | A senha vira "Não compareceu" e o guichê fica livre. | |
| T09 | Painel limitado | Chamar 6 senhas. | O painel mostra apenas as 5 últimas. | |
| T10 | Login inválido | Tentar entrar com senha errada. | Mensagem "Usuário ou senha inválidos". | |
| T11 | Guichê ocupado | Entrar com dois usuários no mesmo guichê. | O segundo recebe "guichê em uso". | |
| T12 | Perfis | Entrar como atendente e abrir `#/gestor`. | "Acesso restrito ao gestor". | |
| T13 | Relatório diário | Como gestor, gerar o relatório do dia. | Totais, detalhado, TM e auditoria coerentes com o que foi feito. | |
| T14 | Relatório mensal | Gerar o relatório do mês. | Inclui as senhas de todos os dias do mês. | |
| T15 | Falha do backend | Parar o backend com o painel e o totem abertos. | Painel mantém as últimas informações e avisa; totem desabilita os botões. | |
| T16 | Recuperação | Subir o backend novamente. | Painel e totem voltam ao normal sozinhos. | |
| T17 | Cadastro | Como gestor, cadastrar um atendente e entrar com ele. | Login funciona; o perfil é só "ATENDENTE". | |

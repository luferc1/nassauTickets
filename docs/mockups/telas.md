# Mockups das telas

Protótipos de baixa fidelidade das telas do sistema. As cores e a tipografia seguem [`../branding/identidade-visual.md`](../branding/identidade-visual.md).

## 1. Totem (cliente, anônimo)

```
+----------------------------------------------------------------+
|                       Retire sua senha                          |
|          Toque no tipo de atendimento desejado.                 |
|                                                                |
|  +------------------+ +------------------+ +------------------+ |
|  |     Geral        | |   Prioritária    | |   Retirada de    | |
|  |                  | |                  | |     exames       | |
|  | Atendimento geral| | Idosos, gestantes| | Retirada de      | |
|  |     (azul)       | | PcD, lactantes   | | resultados       | |
|  |                  | |   (vermelho)     | |   (verde)        | |
|  +------------------+ +------------------+ +------------------+ |
+----------------------------------------------------------------+
```

Após o toque, aparece a senha emitida por 12 s:

```
+----------------------------------------------------------------+
|                           Sua senha                             |
|                    +----------------------+                    |
|                    |    261129-SG014      |                    |
|                    |        Geral         |                    |
|                    +----------------------+                    |
|   Aguarde ser chamado no painel. Pessoas à sua frente: 6        |
|                 [ Retirar outra senha ]                         |
+----------------------------------------------------------------+
```

Falha do servidor: faixa vermelha "Sistema temporariamente indisponível. Procure a recepção." e botões desabilitados.

## 2. Painel de chamadas

```
+----------------------------------------------------------------+
| Painel de chamadas                          [ Ativar áudio ]    |
|                                                                |
|  +----------------------------------------------------------+  |
|  |                  (Última chamada)                         |  |
|  |                   261129-SP003                            |  |
|  |                    Guichê 2                               |  |
|  |                   Prioritária                             |  |
|  +----------------------------------------------------------+  |
|                                                                |
|  Últimas chamadas                                              |
|  | 261129-SG012    Guichê 1                                  |  |
|  | 261129-SE004    Guichê 3                                  |  |
|  | 261129-SP002    Guichê 4                                  |  |
|  | 261129-SG011    Guichê 2                                  |  |
+----------------------------------------------------------------+
```

Mostra no máximo 5 senhas e nunca a próxima. Sem comunicação: faixa de aviso com o horário da última atualização.

## 3. Login

```
+--------------------------------+
| Entrar                         |
| Usuário  [__________________]  |
| Senha    [__________________]  |
| Guichê   [ Guichê 1       v ]  |
|          [     Entrar      ]   |
+--------------------------------+
```

## 4. Atendimento (atendente)

```
+----------------------------------------------------------------+
| nassauTickets   Totem  Painel  Atendimento  Gestão   Maria · Guichê 2 [Sair] |
+----------------------------------------------------------------+
| Atendimento                                                    |
| Na fila: 9 · Prioritárias: 1 · Exames: 2 · Gerais: 6           |
|                                                                |
|            +----------------------+                            |
|            |    261129-SP003      |                            |
|            |     Prioritária      |                            |
|            |       Chamada        |                            |
|            +----------------------+                            |
|                                                                |
| [Chamar próxima] [Chamar novamente] [Iniciar atendimento]      |
| [Finalizar atendimento]   [Registrar não comparecimento]       |
+----------------------------------------------------------------+
```

Os botões habilitam conforme o estado da senha (máquina de estados).

## 5. Gestão (gestor)

```
+----------------------------------------------------------------+
| Gestão                                                         |
| [Relatórios] [Desempenho] [Atendentes]                         |
|----------------------------------------------------------------|
| Período [Diário v]  Data [2026-11-29]  [ Gerar ]               |
| Emitidas: 166 · Atendidas: 159 · TM geral: 5,93 min            |
|                                                                |
| Quantitativo e tempo médio por prioridade                      |
| | Tipo | Emitidas | Atendidas | TM real | TM referência |      |
| | SP   |    26    |    25     | 14,4    | 15            |      |
| | SG   |   102    |    97     | 5,46    | 5             |      |
| | SE   |    38    |    37     | 1,43    | 1             |      |
|                                                                |
| Relatório detalhado das senhas  (tabela)                       |
| Relatório de auditoria          (tabela)                       |
+----------------------------------------------------------------+
```

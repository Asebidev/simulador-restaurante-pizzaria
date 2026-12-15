# Decisões de Projeto (SimulaRest)

Este arquivo registra as decisões combinadas pelo grupo e como cada uma ficou no código. Todas as decisões abaixo estão **confirmadas** e implementadas. Se algo mudar depois, atualize aqui e avise o grupo.

**Status:** `[ ] pendente` / `[x] confirmado`

---

## 1. Unidade de tempo
**Decisão:** minutos, com números decimais (o `configuracao.json` usa `1.5`, `0.5` etc.).
- Todo `timestamp` de evento é em minutos desde o início da simulação.
- Conversões (segundos para minutos) acontecem só na leitura da configuração.

`[x]` Confirmado

## 2. Como o evento acessa o gerador aleatório e a configuração
O construtor de `Evento` recebe um 4º parâmetro: `Evento(timestamp, maquina, restaurante, contexto)`.

- **Escolhida: Opção A.** O `ContextoSimulacao` (em `src/motor/`) reúne a `configuracao`, o `aleatorio` (`GeradorAleatorio`) e o `cardapio`. O domínio continua sem conhecer nenhum dos três.
- **Descartado:** guardar o gerador dentro do `Restaurante`, porque mistura sorteio (tempo) com o domínio passivo.

**Regra:** todo sorteio passa pelo `GeradorAleatorio` (com semente). Nunca usar `Math.random()`.

`[x]` Confirmado. Escolhida: **Opção A**

## 3. Estados de Cliente e Mesa
- **Escolhida: `enum` com validação de transições.** O enunciado aceita "padrão State **ou** máquina de estados", e o enum é mais simples de explicar na defesa.
- Mesa (`EstadoMesa`): `livre` e `ocupada`. `ocupar()` e `liberar()` lançam erro se a mesa já está no estado pedido.
- Cliente (`EstadoCliente`): os 8 estados do enunciado. O método `mudarEstado()` consulta `podeMudarPara()` e lança erro em transição inválida.
- Os enums ficam em `src/dominio/estados/`.

`[x]` Confirmado. Escolhida: **enum com validação**

## 4. Como as métricas chegam ao `ColetorMetricas`
- O **domínio acumula** os números que só ele sabe (tempo em fila e tamanho máximo da fila na `Estacao`, tempo ocupado no `Garcom`, espera na bancada na `Cozinha`) e expõe por getters.
- O **`ColetorMetricas`** conta o que acontece pelo Observer (`IObservadorSimulacao`) e, no fim, lê os getters para montar o `Relatorio`.
- Os eventos não conhecem o coletor. Quem notifica os observadores é o `Simulador`, depois de cada evento processado e ao finalizar a simulação.

`[x]` Confirmado

## 5. Fim da simulação
Ao chegar em `tempoSimulacaoMinutos`, a `ChegadaCliente` deixa de agendar novas chegadas, mas a simulação continua até todos os clientes saírem (a fila de eventos esvazia).
- Assim "atendidos" e "tempo médio de permanência" não ficam distorcidos por clientes cortados no meio.
- A regra aparece no README e no relatório. Por causa dela, o tempo total simulado passa de 360 min (469,52 min no Cenário A e 409,15 min no B).

`[x]` Confirmado. A dúvida para o professor continua na lista abaixo.

## 6. Perdas e desistências
O `Restaurante` guarda os contadores (cliente perdido por falta de mesa, desistente por falta de garçom) e expõe por getters. O coletor lê no fim.

`[x]` Confirmado

## 7. Padrão de nomes e organização
- Português, `camelCase` para métodos e atributos, `PascalCase` para classes.
- Um arquivo por classe, com o mesmo nome da classe (`Estacao.ts`).
- **Pastas sempre em minúsculo** (evita erro de maiúsculas e minúsculas entre Windows, Mac e Linux no Git).
- Atributos `private` por padrão, com getters. Coleções nunca são devolvidas diretamente (devolver `readonly` ou cópia).
- Sem `any`.
- **Interfaces ficam em `src/contratos/`** (um arquivo por interface). Quem usa depende da interface, e as implementações ficam nas suas pastas (`motor/`, `metricas/`, `ui/`). `dominio/` só pode importar de `contratos/`, nunca de `motor/` ou `eventos/`.

Verificado na versão final: nenhum arquivo de `src/dominio/` importa de `motor/` ou `eventos/`, não há `any` nem `Math.random()` em `src/`, e `npm run lint` passa sem avisos.

`[x]` Confirmado

## 8. Tema de pizzaria
O restaurante é uma pizzaria. Os **ids** das estações continuam os do enunciado (`corte`, `churrasqueira`, `panelas`, `montagem`) para não quebrar a configuração, e os **nomes de exibição** seguem o tema:

| Id | Nome na tela e no relatório |
|---|---|
| `corte` | Bancada de massa |
| `churrasqueira` | Forno a lenha |
| `panelas` | Fogão de molho |
| `montagem` | Montagem |

O cardápio também tem nomes de pizza (ex.: Pizza de Picanha, Pizza de Filé Mignon), mas os ids dos pratos e as etapas não mudaram.

`[x]` Confirmado

## 9. Critério do gargalo
O gargalo é a estação onde os pratos esperam mais tempo, em média, para começar a ser preparados. Se duas empatarem, vale a que ficou mais tempo ocupada. Se nenhum prato precisou esperar, não há gargalo.
- O critério é relativo: o diagnóstico sempre aponta a estação com a maior fila média, mesmo quando essa fila é pequena (ver Cenário B no relatório).
- A `semente` é opcional no JSON.

`[x]` Confirmado

## 10. Interface e sprites
- A tela (`ui/`) só recebe dados pelo Observer e nunca altera o Core.
- As imagens ficam em `ui/sprites/` e são escolhidas em `ui/sprites.js`, sem recompilar. Animações são "faixas" (PNG com os quadros lado a lado), porque o canvas só desenha o 1º quadro de um GIF.
- Todos os clientes se comportam igual: só o sprite muda, e cada um tem um **peso** (chance de ser sorteado, soma 100): comum 60%, Miku 20%, Link 6%, Oguri 6%, Rebecca 6% e Felps 2% (o mais raro). O sorteio é só visual e não mexe no gerador da simulação.
- O garçom, o forno a lenha e a Miku usam as versões atualizadas dos sprites.

`[x]` Confirmado

---

## Regras de arquitetura (já definidas pelo enunciado)
1. **Nada dentro de `src/dominio/` importa de `src/motor/` ou `src/eventos/`.** O domínio é 100% passivo: sem timers, sem agendar eventos, sem relógio.
2. **O Core não usa DOM** (`document`, `window`). Ele roda pelo terminal.
3. **A interface (`ui/`)** só recebe dados pelo Observer e nunca altera o Core.

## Regras de trabalho em grupo
- Cada pessoa trabalha em uma branch própria (`feature/nome-da-parte`).
- Pull request com pelo menos uma pessoa revisando antes de entrar na `main`.
- Commits pequenos, com mensagem curta e clara (ex.: `feat: adiciona fila FIFO na Estacao`).
- Na integração, cada pessoa explica a sua parte para o grupo. Todos precisam saber explicar qualquer trecho (defesa oral individual).

## Comparação justa entre cenários
- Prato, tempo de decisão e uma semente de consumo são sorteados para toda chegada, mesmo sem mesa. Com a mesma semente, A e B recebem os mesmos clientes (118 chegadas nos dois).
- O tempo de consumo continua sorteado na entrega do prato (seção 4.5), com um gerador iniciado pela semente do cliente.
- A tem 1 vaga no forno a lenha (`churrasqueira` no enunciado) e 2 garçons; B tem 3 vagas e 4 garçons. A vaga única explica a espera longa; a falta de garçons explica as desistências (4 no A, zeradas no B). Os resultados completos estão em `relatorio-cenarios.md`.

## Dúvidas para o professor
- [ ] O cliente que sai irritado conta como "atendido com sucesso"?
- [ ] Parar as chegadas no fim do tempo e deixar os clientes terminarem (decisão 5) é aceito?

## Responsáveis
| Parte | Pessoa |
|---|---|
| Salão, clientes e garçons | ____ |
| Cozinha e pratos | ____ |
| Motor, configuração e integração | Victor Ravel |
| Métricas, interface e documentação | ____ |
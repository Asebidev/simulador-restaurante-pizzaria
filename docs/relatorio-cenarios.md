# Relatório Comparativo de Cenários — SimulaRest

**Disciplina:** Programação Orientada a Objetos (Prof. Iallen Gábio)  
**Semente utilizada:** `12345`  
**Horário de funcionamento (chegadas):** `360 minutos` (6 horas)  
**Como reproduzir:** `npm run cenarioA` e `npm run cenarioB`

---

## 1. Regra de Encerramento da Simulação

Ao atingir `tempoSimulacaoMinutos` (`360 min`), o evento `ChegadaCliente` deixa de agendar novas chegadas na porta da pizzaria. No entanto, a `MaquinaEventos` continua processando a fila até esvaziar completamente, permitindo que todos os clientes já sentados finalizem pedido, preparo, consumo e pagamento.

Essa escolha evita distorções nas métricas de atendimento e de permanência média na mesa (que seriam subestimadas se clientes fossem interrompidos no meio da refeição). Como consequência, o tempo total simulado inclui o período de escoamento após o fechamento da porta (`469,52 min` no Cenário A e `409,15 min` no Cenário B).

---

## 2. Configuração Comparada dos Cenários

| Parâmetro | Cenário A (`cenarioA.json`) | Cenário B (`cenarioB.json`) |
|---|---|---|
| Semente | `12345` | `12345` |
| Mesas | `20` | `20` |
| Garçons | `2` | `4` |
| Vagas — Bancada de massa (`corte`) | `2` | `2` |
| **Vagas — Forno a lenha (`churrasqueira`)** | **`1`** | **`3`** |
| Vagas — Fogão de molho (`panelas`) | `3` | `3` |
| Vagas — Montagem (`montagem`) | `2` | `2` |

Demais parâmetros iguais nos dois cenários: chegada de `20` clientes/hora, decisão entre `2` e `5 min`, consumo entre `15` e `30 min`, e o mesmo cardápio. Como prato, tempo de decisão e semente de consumo são sorteados para toda chegada (mesmo sem mesa), A e B recebem exatamente os mesmos `118` clientes. Assim, a diferença nos resultados vem só da capacidade (forno e garçons).

---

## 3. Resultados Gerais da Simulação

| Métrica | Cenário A (Gargalo) | Cenário B (Otimizado) | Variação |
|---|---|---|---|
| Tempo total simulado | `469,52 min` | `409,15 min` | `-12,86%` |
| Total de chegadas | `118` | `118` | `0` |
| Clientes atendidos | `67 (56,78%)` | `103 (87,29%)` | `+30,51 p.p.` |
| Perdidos por falta de mesa | `47 (39,83%)` | `15 (12,71%)` | `-27,12 p.p.` |
| Desistentes por falta de garçom | `4 (3,39%)` | `0 (0,00%)` | `-3,39 p.p.` |
| Clientes satisfeitos (entre atendidos) | `66 (98,51%)` | `102 (99,03%)` | `+0,52 p.p.` |
| Clientes irritados (entre atendidos) | `1 (1,49%)` | `1 (0,97%)` | `-0,52 p.p.` |
| Tempo médio de espera pelo prato | `75,14 min` | `22,93 min` | `-69,48%` |
| Tempo médio de permanência na mesa | `105,24 min` | `52,35 min` | `-50,26%` |
| Espera média na bancada de saída | `0,09 min` | `0,01 min` | `-0,08 min` |
| Ocupação média dos garçons | `32,11%` | `28,32%` | `-3,79 p.p.` |

---

## 4. Desempenho das Estações da Cozinha

### Cenário A (Gargalo)

| Estação | Vagas | Ocupação | Tempo Médio em Fila | Fila Máxima | Diagnóstico |
|---|---|---|---|---|---|
| Bancada de massa (`corte`) | 2 | `23,64%` | `0,45 min` | 4 | Normal |
| **Forno a lenha (`churrasqueira`)** | **1** | **`89,45%`** | **`74,29 min`** | **15** | **GARGALO** |
| Fogão de molho (`panelas`) | 3 | `29,18%` | `0,16 min` | 1 | Normal |
| Montagem (`montagem`) | 2 | `16,51%` | `0,01 min` | 1 | Normal |

### Cenário B (Otimizado)

| Estação | Vagas | Ocupação | Tempo Médio em Fila | Fila Máxima | Diagnóstico |
|---|---|---|---|---|---|
| Bancada de massa (`corte`) | 2 | `40,94%` | `0,95 min` | 6 | Normal |
| Forno a lenha (`churrasqueira`) | 3 | `53,36%` | `1,18 min` | 4 | Normal |
| Fogão de molho (`panelas`) | 3 | `54,59%` | `2,08 min` | 4 | Gargalo (leve) |
| Montagem (`montagem`) | 2 | `28,60%` | `0,18 min` | 3 | Normal |

---

## 5. Análise do Gargalo e Conclusão

No **Cenário A**, o diagnóstico automático identificou o **Forno a lenha** como o gargalo da operação (`89,45%` de ocupação, fila média de `74,29 min` e pico de `15` pedidos aguardando). Quatro dos seis pratos do cardápio passam pelo forno (Picanha, Cheeseburger, Filé Mignon e Caesar, juntos `70%` dos pedidos), com destaque para a Pizza de Picanha, que fica `12 min` nessa etapa e tem `25%` de probabilidade. Em média, cada pedido usa o forno por `5,6 min`; com `20` chegadas por hora, a demanda é de cerca de `112 min` de forno por hora, e uma vaga só oferece `60 min`.

Esse represamento na cozinha gera um efeito em cascata no salão: os clientes permanecem ocupando as mesas por muito mais tempo (`105,24 min` em média) esperando o prato, o que impede a rotatividade e causa a perda de **47 clientes (39,83%)** na porta por falta de mesa. Com apenas `2` garçons, `4` clientes (`3,39%`) também desistem de esperar para fazer o pedido.

No **Cenário B**, ao ampliar o **Forno a lenha** para `3` vagas (e aumentar os garçons de `2` para `4`), o gargalo da cozinha deixa de ser crítico:
- A fila média no forno despenca de `74,29 min` para `1,18 min`;
- A espera média pelo prato cai de `75,14 min` para `22,93 min`;
- A permanência média na mesa cai de `105,24 min` para `52,35 min`, o que libera mesas mais rápido;
- As desistências por falta de garçom vão a zero, e o aproveitamento de atendidos sobe de `56,78%` para `87,29%`.

Dois pontos importantes sobre o Cenário B:
- **O gargalo mudou de lugar.** O diagnóstico automático aponta agora o **Fogão de molho** (fila média de `2,08 min`), porque o critério é relativo: sempre escolhe a estação com a maior fila média. Aqui a fila é curta e a ocupação é de `54,59%`, então não é um problema grave. Ainda assim, é a próxima estação a ampliar se a demanda crescer, já que `70%` dos pedidos (Picanha, Alfredo, Filé Mignon e Moqueca) passam por ela e a demanda teórica é de cerca de `132 min` de fogão por hora, para `180 min` disponíveis em `3` vagas.
- **Ainda há perda de clientes (`15`, ou `12,71%`).** Com `20` chegadas por hora e permanência média de `52,35 min`, o salão de `20` mesas fica perto da lotação nos picos, e nesses momentos os clientes encontram a porta cheia. Reduzir mais essa perda exigiria mais mesas ou uma permanência menor, e não mais capacidade na cozinha.
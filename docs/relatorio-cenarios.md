# Relatório Comparativo de Cenários — SimulaRest

**Disciplina:** Programação Orientada a Objetos (Prof. Iallen Gábio)  
**Semente utilizada:** `12345`  
**Horário de funcionamento (chegadas):** `360 minutos` (6 horas)

---

## 1. Regra de Encerramento da Simulação

Ao atingir `tempoSimulacaoMinutos` (`360 min`), o evento `ChegadaCliente` deixa de agendar novas chegadas na porta do restaurante. No entanto, a `MaquinaEventos` continua processando a fila até esvaziar completamente, permitindo que todos os clientes já sentados finalizem pedido, preparo, consumo e pagamento.

Essa escolha evita distorções nas métricas de atendimento e de permanência média na mesa (que seriam subestimadas se clientes fossem interrompidos no meio da refeição). Como consequência, o tempo total simulado inclui o período de escoamento após o fechamento da porta (`467,52 min` no Cenário A e `412,23 min` no Cenário B).

---

## 2. Configuração Comparada dos Cenários

| Parâmetro | Cenário A (`cenarioA.json`) | Cenário B (`cenarioB.json`) |
|---|---|---|
| Semente | `12345` | `12345` |
| Mesas | `20` | `20` |
| Garçons | `4` | `5` |
| Vagas — Corte | `2` | `2` |
| **Vagas — Churrasqueira / Grelha** | **`1`** | **`3`** |
| Vagas — Panelas / Fogão | `3` | `3` |
| Vagas — Montagem | `2` | `2` |

---

## 3. Resultados Gerais da Simulação

| Métrica | Cenário A (Gargalo) | Cenário B (Otimizado) | Variação |
|---|---|---|---|
| Tempo total simulado | `467,52 min` | `412,23 min` | `-11,83%` |
| Total de chegadas | `124` | `113` | `-8,87%` |
| Clientes atendidos | `87 (70,16%)` | `110 (97,35%)` | `+27,19 p.p.` |
| Perdidos por falta de mesa | `37 (29,84%)` | `3 (2,65%)` | `-27,19 p.p.` |
| Desistentes por falta de garçom | `0 (0,00%)` | `0 (0,00%)` | `0` |
| Clientes satisfeitos (entre atendidos) | `87 (100,00%)` | `110 (100,00%)` | `0` |
| Clientes irritados (entre atendidos) | `0 (0,00%)` | `0 (0,00%)` | `0` |
| Tempo médio de espera pelo prato | `47,90 min` | `20,03 min` | `-58,18%` |
| Tempo médio de permanência na mesa | `77,81 min` | `49,52 min` | `-36,36%` |
| Espera média na bancada de saída | `0,00 min` | `0,00 min` | `0` |
| Ocupação média dos garçons | `20,93%` | `24,02%` | `+3,09 p.p.` |

---

## 4. Desempenho das Estações da Cozinha

### Cenário A (Gargalo)

| Estação | Vagas | Ocupação | Tempo Médio em Fila | Fila Máxima | Diagnóstico |
|---|---|---|---|---|---|
| Balcão de Corte (`corte`) | 2 | `27,70%` | `0,10 min` | 2 | Normal |
| **Churrasqueira / Grelha (`churrasqueira`)** | **1** | **`88,12%`** | **`47,51 min`** | **10** | **GARGALO** |
| Panelas / Fogão (`panelas`) | 3 | `43,06%` | `0,48 min` | 3 | Normal |
| Balcão de Montagem (`montagem`) | 2 | `21,60%` | `0,01 min` | 1 | Normal |

### Cenário B (Otimizado)

| Estação | Vagas | Ocupação | Tempo Médio em Fila | Fila Máxima | Diagnóstico |
|---|---|---|---|---|---|
| Balcão de Corte (`corte`) | 2 | `41,72%` | `0,43 min` | 3 | Normal |
| Churrasqueira / Grelha (`churrasqueira`) | 3 | `47,06%` | `0,80 min` | 3 | Normal |
| Panelas / Fogão (`panelas`) | 3 | `59,19%` | `0,80 min` | 2 | Normal |
| Balcão de Montagem (`montagem`) | 2 | `31,17%` | `0,11 min` | 1 | Normal |

---

## 5. Análise do Gargalo e Conclusão

No **Cenário A**, o diagnóstico automático identificou explicitamente a **Churrasqueira / Grelha** como o gargalo da operação (`88,12%` de ocupação considerando inclusive o tempo extra de escoamento pós-fechamento, com fila média de `47,51 min` e pico de `10` pedidos aguardando). Como quase todos os pratos populares do cardápio passam pela grelha (com destaque para a picanha, de `12 min` nessa etapa e `25%` de probabilidade), apenas `1` vaga não dá vazão à demanda.

Esse represamento na cozinha gera um efeito em cascata no salão: os clientes permanecem ocupando as mesas por muito mais tempo (`77,81 min` em média) esperando o prato, impedindo a rotatividade do salão e causando a perda de **37 clientes (29,84%)** na porta por falta de mesa.

No **Cenário B**, ao ampliar a **Churrasqueira / Grelha** para `3` vagas (e aumentar os garçons de `4` para `5`), o gargalo é eliminado:
- A fila média na churrasqueira despenca de `47,51 min` para `0,80 min`;
- A espera média pelo prato cai de `47,90 min` para `20,03 min`;
- A rotatividade das mesas aumenta, reduzindo a perda de clientes de `29,84%` para apenas `2,65%` e elevando o aproveitamento de atendidos para `97,35%`.

# Simulador-Restaurante

Simulador de Eventos Discretos (DES) de um restaurante em **TypeScript**, desenvolvido para a disciplina de Programação Orientada a Objetos (ADS > Prof. Iallen Gábio).

O sistema simula o fluxo de clientes, garçons e estações da cozinha para medir tempos de espera, satisfação e identificar gargalos na operação.

## Como Executar

```bash
# Instalar dependências
npm install

# Rodar a simulação no terminal
npm start
```

Os parâmetros da simulação (semente, mesas, garçons, cozinha e cardápio) podem ser ajustados no arquivo `configuracao.json`. No fim, o terminal imprime o relatório de métricas.

## Interface Gráfica

```bash
npm run ui
```

Depois, abra `ui/index.html` no navegador do computador. Rode `npm run ui` novamente sempre que alterar algo em `src/`.

A tela usa o mesmo Core e os mesmos arquivos de configuração do terminal. As imagens dos personagens podem ser trocadas em `ui/sprites.js` (basta recarregar a página).

## Organização

| Pasta | O que tem |
|---|---|
| `src/dominio` | classes do restaurante (mesa, cliente, garçom, cozinha, prato) |
| `src/eventos` | os eventos da simulação |
| `src/motor` | fila de eventos, simulador e sorteios |
| `src/config` | leitura e validação do JSON |
| `src/metricas` | cálculo das métricas e relatório |
| `src/contratos` | interfaces |
| `ui` | tela do simulador |

A tela e as métricas acompanham a simulação pelo padrão **Observer**.

## Regras importantes

**Fim da simulação:** ao chegar em `tempoSimulacaoMinutos`, param as chegadas, mas a simulação continua até todos os clientes saírem.

**Gargalo**: é a parte da cozinha que mais atrasa os pedidos, ou seja, a estação onde os pratos esperam mais tempo, em média, para começar a ser preparados. Se duas empatarem, vale a que ficou mais tempo ocupada. Se nenhum prato precisou esperar, não há gargalo.

## Equipe

* [Ruan Portela - @aruansix](https://github.com/aruansix)
* [Victor Ravel - @vit0rr05](https://github.com/vit0rr05)
* [Kauan Araújo - @Asebidev](https://github.com/Asebidev)
* [Igor Rodrigues - @IgorSousa-A2](https://github.com/IgorSousa-A2)

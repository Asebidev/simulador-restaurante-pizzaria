# Simulador-Restaurante

Simulador de Eventos Discretos (DES) de um restaurante em **TypeScript**, desenvolvido para a disciplina de Programação Orientada a Objetos (ADS > Prof. Iallen Gábio).

O sistema simula o fluxo de clientes, garçons e estações da cozinha para medir tempos de espera, satisfação e identificar gargalos na operação.

## Como Executar

```bash
# Instalar dependências
npm install

# Rodar a simulação
npm start
```

Os parâmetros da simulação (semente, mesas, garçons, cozinha e cardápio) podem ser ajustados diretamente no arquivo `configuracao.json`. No fim, o terminal imprime o relatório de métricas.

## Interface gráfica (visão de cima)

```bash
npm install       # só na primeira vez
npm run ui        # gera ui/simularest.js a partir do Core (rode de novo se mudar algo em src/)
```

Depois é só abrir **`ui/index.html`** no navegador (computador/notebook; clique duas vezes no arquivo).
O `ui/simularest.js` não fica no Git (é um arquivo gerado), então rode `npm run ui` antes de abrir a tela.

A tela usa o **mesmo Core** do terminal e os mesmos JSONs (`configuracao.json`, `cenarios/cenarioA.json`, `cenarios/cenarioB.json`):

- `ui/src/nucleo.ts`: ponte entre o Core e a tela (vira `ui/simularest.js`).
- `ui/index.html` (`criarObservadorTela`): Observer em JavaScript que lê a simulação e entrega ao `tela.js` "fotos" só com dados simples. Ele usa apenas os `get`, então não altera o Core.
- `src/metricas/ColetorMetricas.ts` + `Relatorio.ts`: Observer das métricas. Alimenta o Placar, a Cozinha e a janela final da tela e também o relatório impresso no terminal.
- `ui/tela.js`: só desenha (canvas) e controla Play/Pausa/velocidade.
- `npm run ui:tipos` confere os tipos do código da ponte.

### Trocar as imagens (sprites) de clientes, garçons e cozinheiros

Edite **`ui/sprites.js`** (não precisa recompilar nada, só recarregar a página):

1. Baixe a imagem (PNG, SVG, WEBP, GIF ou JPG, de preferência com fundo transparente) e coloque em `ui/sprites/`.
2. Escreva o caminho (`"sprites/meu-garcom.png"`) ou um link direto (`"https://site.com/imagem.png"`).

```js
window.SPRITES = {
  cliente:    { arquivo: [ ...lista com pesos... ], tamanho: 34 }, // vários visuais (ver pesos abaixo)
  garcom:     { arquivo: "sprites/garcom.svg", tamanho: 38 },
  cozinheiro: { arquivo: "sprites/cozinheiro.png", quadros: 3, tamanho: 48 }              // dx/dy ajustam o centro
};
```

Apagar a linha (ou `null`) volta às bolinhas desenhadas. Se uma imagem não carregar, a bolinha aparece no lugar e o motivo vai para o console (F12). Em Configuração há a opção "Usar sprites" para ligar/desligar.

## Aparência dos clientes

Todos os clientes têm o mesmo comportamento e a mesma contabilização; só o sprite muda. A chance de cada sprite é definida pelo `peso` em `ui/sprites.js` (somando 100, peso = porcentagem). Hoje: cliente comum 66%, Miku 20%, Link 6%, Oguri 6% e Felps 2% (o mais raro):

```js
cliente: { tamanho: 34, arquivo: [
  { arquivo: "sprites/cliente-normal.png", quadros: 3, tamanho: 34, peso: 66 },
  { arquivo: "sprites/cliente-miku.png",   quadros: 3, tamanho: 60, peso: 20 },
  { arquivo: "sprites/cliente-link.png",   quadros: 3, tamanho: 44, peso: 6 },
  { arquivo: "sprites/cliente-oguri.png",  quadros: 3, tamanho: 48, peso: 6 },
  { arquivo: "sprites/cliente-felps.png",  quadros: 1, tamanho: 42, peso: 2 }
] },
```

O sorteio é só da tela (usa o número do cliente) e não altera a simulação.

### Imagens animadas

O canvas só desenha o primeiro quadro de um GIF. Por isso os GIFs foram convertidos em "faixas": um PNG com os quadros lado a lado. Ao usar uma faixa, informe `quadros` (quantos quadros ela tem). Sem `quadros`, a imagem é estática.

## Cozinha e salão

A cozinha é uma sala só, com cada estação num lugar, com o nome e a ocupação ao lado: bancada de massa em cima, forno a lenha na parede da direita, fogão de molho na esquerda (abaixo da passagem) e montagem embaixo. O meio fica livre. Cada cozinheiro fica no posto da sua estação, do lado de dentro da sala: quando pega um pedido vai para junto do equipamento, e quando está livre se mexe um pouco ao redor do posto. O círculo ao redor da pizza continua mostrando o andamento do preparo, e a fila de cada estação aparece como pizzas pequenas ao lado do texto. As posições seguem a ordem das estações da configuração (1ª em cima, 2ª à direita, 3ª à esquerda, 4ª embaixo). As mesas, as pizzas e os balões dos clientes (interrogação, exclamação, três pontinhos, dinheiro; o símbolo de bravo fica em cima do próprio cliente irritado ou desistente, que se despede com uma frase como "tchau!") também usam sprites, configurados em `ui/sprites.js`. Isso é só visual e não muda os resultados da simulação.

## Fim da simulação

Ao chegar em `tempoSimulacaoMinutos` param as **chegadas**, mas a simulação continua até todos os clientes saírem (fila de eventos vazia). Assim atendidos e permanência média não ficam distorcidos. As taxas de ocupação são calculadas até o instante em que o último cliente sai.

## Gargalo crítico

O gargalo é a estação com o maior tempo médio em fila (empate: maior ocupação). Se nenhum prato esperou em fila, o relatório diz que não há gargalo.

## Equipe

* [Ruan Portela - @aruansix](https://github.com/aruansix)
* [Victor Ravel - @vit0rr05](https://github.com/vit0rr05)
* [Kauan Araújo - @Asebidev](https://github.com/Asebidev)
* [Igor Rodrigues - @IgorSousa-A2](https://github.com/IgorSousa-A2)

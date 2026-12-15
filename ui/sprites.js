// =====================================================================
//  SPRITES do SimulaRest
//  Aqui você escolhe as imagens dos clientes, garçons e cozinheiros.
//  Não precisa mexer em mais nenhum arquivo e não precisa recompilar:
//  salve este arquivo e recarregue a página (F5).
//
//  Como trocar uma imagem:
//   1) Baixe a imagem (PNG, SVG, WEBP, GIF ou JPG; de preferência com fundo transparente)
//      e coloque na pasta  ui/sprites/
//   2) Escreva o caminho dela abaixo, por exemplo:  "sprites/meu-garcom.png"
//      (o caminho é a partir da pasta ui/, onde está o index.html)
//   OU use um link direto da internet:  "https://site.com/imagem.png"
//
//  Clientes: todos se comportam igual; só a aparência muda. Cada sprite tem um
//  "peso" = chance de ser sorteado. Com os pesos somando 100, peso = porcentagem.
//  Para adicionar um: { arquivo: "sprites/meu.png", peso: 10 }  (peso 0 desliga).
//
//  Imagens animadas: o navegador só desenha o 1º quadro de um GIF no canvas. Por isso os GIFs
//  daqui foram convertidos em uma "faixa": um PNG com os quadros lado a lado. Para usar uma faixa,
//  diga quantos quadros ela tem:  { arquivo: "sprites/forno.png", quadros: 3 }
//  (sem "quadros" a imagem é estática, como o felps).
//
//  Opções (todas opcionais):
//    arquivo : caminho, link ou lista de caminhos/links
//    tamanho : tamanho da imagem na tela, em pixels (a imagem é encaixada num quadrado).
//              Pode ficar dentro de cada item da lista de clientes, para ajustar cada um.
//    quadros : quantos quadros a faixa tem (animação)
//    dx, dy  : deslocamento para ajustar o "centro" da imagem (pixels)
//
//  Para voltar às bolinhas desenhadas de um personagem, apague a linha dele
//  (ou escreva  null ).  Se uma imagem não carregar, a bolinha aparece no lugar
//  e o motivo vai para o console do navegador (F12).
// =====================================================================
window.SPRITES = {
  // Chances (soma = 100, peso = porcentagem): comum 66%, miku 20%, link 6%, oguri 6%, felps 2% (o mais raro).
  cliente: { tamanho: 34, arquivo: [
    { arquivo: "sprites/cliente-normal.png", quadros: 3, tamanho: 34, peso: 66 },
    { arquivo: "sprites/cliente-miku.png",   quadros: 3, tamanho: 60, peso: 20 },
    { arquivo: "sprites/cliente-link.png",   quadros: 3, tamanho: 44, peso: 6 },
    { arquivo: "sprites/cliente-oguri.png",  quadros: 3, tamanho: 48, peso: 6 },
    { arquivo: "sprites/cliente-felps.png",  quadros: 1, tamanho: 42, peso: 2 },
    { arquivo: "sprites/pixpix.png",  quadros: 1, tamanho: 42, peso: 1 }
  ] },
  garcom:     { arquivo: "sprites/garcom.svg",     tamanho: 38 },   // sem imagem: usa o garçom desenhado
  cozinheiro: { arquivo: "sprites/cozinheiro.png", quadros: 3, tamanho: 48 },
  // Cozinha e salão
  forno: { arquivo: "sprites/forno.png", quadros: 3, tamanho: 50 },
  mesa:  { arquivo: "sprites/mesa.png",  quadros: 3, tamanho: 48 },
  pizza: { arquivo: "sprites/pizza.png", quadros: 3 },
  // Balões dos clientes
  bravo:        { arquivo: "sprites/bravo.png",        quadros: 3 },
  exclamacao:   { arquivo: "sprites/exclamacao.png",   quadros: 3 },
  interrogacao: { arquivo: "sprites/interrogacao.png", quadros: 3 },
  olhos:        { arquivo: "sprites/olhos.png",        quadros: 3 },
  dinheiro:     { arquivo: "sprites/dinheiro.png",     quadros: 3 }
};

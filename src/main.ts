// Ponto de entrada do simulador (roda pelo terminal, sem tela).
//
// Como usar:
//   npm start                             -> usa configuracao.json
//   npm start -- cenarios/cenarioA.json   -> usa outro arquivo
import { Simulador } from './motor/Simulador';
import { CarregadorConfiguracao } from './config/CarregadorConfiguracao';
import { Configuracao } from './config/Configuracao';
import { ColetorMetricas } from './metricas/ColetorMetricas';

let caminho = process.argv[2] ?? 'configuracao.json';

console.log("Iniciando SimulaRest...");
console.log(`Configuração: ${caminho}`);

// Se a configuração estiver errada, o programa para logo aqui.
let configuracao: Configuracao;

try {
    configuracao = CarregadorConfiguracao.carregar(caminho);
} catch (erro) {
    let mensagem = erro instanceof Error ? erro.message : String(erro);
    console.error(`Erro na configuração: ${mensagem}`);
    process.exit(1);
}

let simulador = new Simulador(configuracao);
console.log(`Semente: ${simulador.semente}`);

let coletor = new ColetorMetricas(simulador.getRestaurante(), simulador.semente);
simulador.adicionarObservador(coletor);
simulador.executar();

coletor.getRelatorio().imprimir();
console.log("Simulação concluída.");

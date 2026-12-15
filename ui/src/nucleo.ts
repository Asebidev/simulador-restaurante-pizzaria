// Ponte entre o Core (TypeScript) e a tela (ui/tela.js).
// Este arquivo vira o ui/simularest.js (npm run ui) e expõe a variável global SimulaRestNucleo.
// A tela só enxerga dados simples (fotos e relatório); nunca recebe o Restaurante nem o Simulador.
import { Simulador } from '../../src/motor/Simulador';
import { Configuracao } from '../../src/config/Configuracao';
import { CarregadorConfiguracao } from '../../src/config/CarregadorConfiguracao';
import { IObservadorSimulacao } from '../../src/contratos/IObservadorSimulacao';
import { EstadoCliente } from '../../src/dominio/estados/EstadoCliente';
import { ColetorMetricas } from '../../src/metricas/ColetorMetricas';
import { DadosRelatorio } from '../../src/metricas/Relatorio';
import padrao from '../../configuracao.json';
import cenarioA from '../../cenarios/cenarioA.json';
import cenarioB from '../../cenarios/cenarioB.json';

// Os mesmos arquivos JSON que o terminal usa (npm start, npm run cenarioA, npm run cenarioB).
let CENARIOS: { [chave: string]: Configuracao } = {
    pad: padrao as Configuracao,
    A: cenarioA as Configuracao,
    B: cenarioB as Configuracao
};

for (let chave of Object.keys(CENARIOS)) {
    try {
        CarregadorConfiguracao.validar(CENARIOS[chave]);
    } catch (erro) {
        throw new Error(`Cenário "${chave}" inválido: ${erro instanceof Error ? erro.message : String(erro)}`);
    }
}

// A tela usa os nomes dos estados do cliente.
export { EstadoCliente };

// O Observer da tela é escrito em JavaScript, dentro do ui/index.html.
declare function criarObservadorTela(simulador: Simulador): IObservadorSimulacao & { capturar(instante: number): object };

// Formato que o ui/tela.js espera: porcentagens de 0 a 100 e o gargalo pelo nome.
function paraTela(d: DadosRelatorio) {
    return {
        instante: d.tempoTotalSimulacao,
        totalChegadas: d.totalChegadas,
        atendidos: d.totalAtendidos,
        perdidosPorFaltaDeMesa: d.perdidosPorFaltaDeMesa,
        desistentesPorFaltaDeGarcom: d.desistentesPorFaltaDeGarcom,
        satisfeitos: d.clientesSatisfeitos,
        irritadosNaConta: d.clientesIrritados,
        esperaMediaPeloPratoMinutos: d.tempoMedioEsperaPrato,
        permanenciaMediaMinutos: d.tempoMedioPermanenciaMesa,
        esperaMediaNaBancadaMinutos: d.tempoMedioEsperaBancada,
        ocupacaoMediaGarconsPercentual: d.taxaMediaOcupacaoGarcons * 100,
        gargalo: d.estacaoGargalo?.nome ?? null,
        estacoes: d.estacoes.map(e => ({
            id: e.id,
            nome: e.nome,
            taxaOcupacaoPercentual: e.taxaOcupacao * 100,
            tempoMedioEmFilaMinutos: e.tempoMedioEmFila,
            tamanhoMaximoFila: e.tamanhoMaximoFila
        }))
    };
}

export interface SimulacaoParaTela {
    semente: number;
    config: Configuracao;
    avancarAte(instante: number): void;
    terminou(): boolean;
    foto(instante: number): object;
    relatorio(instante: number): ReturnType<typeof paraTela>;
}

export function criar(chave: string, semente?: number): SimulacaoParaTela {
    let config = CENARIOS[chave];
    if (!config) {
        throw new Error(`Cenário desconhecido: ${chave}`);
    }

    let simulador = new Simulador(config, semente);
    let tela = criarObservadorTela(simulador);
    let coletor = new ColetorMetricas(simulador.getRestaurante(), simulador.semente);
    simulador.adicionarObservador(tela);
    simulador.adicionarObservador(coletor);
    simulador.iniciar();

    return {
        semente: simulador.semente,
        config,
        avancarAte: (instante) => simulador.avancarAte(instante),
        terminou: () => simulador.terminou(),
        foto: (instante) => tela.capturar(instante),
        relatorio: (instante) => paraTela(coletor.gerarRelatorio(instante).getDados())
    };
}

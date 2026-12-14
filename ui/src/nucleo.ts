// Ponte entre o Core (TypeScript) e a tela (ui/tela.js).
// Este arquivo vira o ui/simularest.js (npm run ui) e expõe a variável global SimulaRestNucleo.
// A tela só enxerga dados simples (fotos e relatório); nunca recebe o Restaurante nem o Simulador.
import { Simulador } from '../../src/motor/Simulador';
import { Configuracao } from '../../src/config/Configuracao';
import { CarregadorConfiguracao } from '../../src/config/CarregadorConfiguracao';
import { ObservadorTela } from '../../src/observadores/ObservadorTela';
import { SnapshotRestaurante } from '../../src/observadores/SnapshotRestaurante';
import { ColetorMetricas } from '../../src/metricas/ColetorMetricas';
import { Relatorio } from '../../src/metricas/Relatorio';
import padrao from '../../configuracao.json';
import cenarioA from '../../cenarios/cenarioA.json';
import cenarioB from '../../cenarios/cenarioB.json';

// Os mesmos arquivos JSON que o terminal usa (npm start, npm run cenarioA, npm run cenarioB).
const CENARIOS: { [chave: string]: Configuracao } = {
    pad: padrao as Configuracao,
    A: cenarioA as Configuracao,
    B: cenarioB as Configuracao
};

for (const chave of Object.keys(CENARIOS)) {
    try {
        CarregadorConfiguracao.validar(CENARIOS[chave]);
    } catch (erro) {
        throw new Error(`Cenário "${chave}" inválido: ${erro instanceof Error ? erro.message : String(erro)}`);
    }
}

export interface SimulacaoParaTela {
    semente: number;
    config: Configuracao;
    avancarAte(instante: number): void;
    terminou(): boolean;
    foto(instante: number): SnapshotRestaurante;
    relatorio(instante: number): Relatorio;
}

export function criar(chave: string, semente?: number): SimulacaoParaTela {
    const config = CENARIOS[chave];
    if (!config) {
        throw new Error(`Cenário desconhecido: ${chave}`);
    }

    const simulador = new Simulador(config, semente);
    const tela = new ObservadorTela(simulador);
    const coletor = new ColetorMetricas(simulador.getRestaurante());
    simulador.adicionarObservador(tela);
    simulador.adicionarObservador(coletor);
    simulador.iniciar();

    return {
        semente: simulador.semente,
        config,
        avancarAte: (instante) => simulador.avancarAte(instante),
        terminou: () => simulador.terminou(),
        foto: (instante) => tela.capturar(instante),
        relatorio: (instante) => coletor.gerarRelatorio(instante)
    };
}

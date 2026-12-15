export interface MetricasEstacao {
    readonly id: string;
    readonly nome: string;
    readonly capacidade: number;
    readonly taxaOcupacao: number;
    readonly tempoMedioEmFila: number;
    readonly tamanhoMaximoFila: number;
}

export interface DadosRelatorio {
    readonly tempoTotalSimulacao: number;
    readonly semente: number;
    readonly totalChegadas: number;
    readonly totalAtendidos: number;
    readonly percentualAtendidos: number;
    readonly perdidosPorFaltaDeMesa: number;
    readonly percentualPerdidos: number;
    readonly desistentesPorFaltaDeGarcom: number;
    readonly percentualDesistentes: number;
    readonly clientesSatisfeitos: number;
    readonly percentualSatisfeitos: number;
    readonly clientesIrritados: number;
    readonly percentualIrritados: number;
    readonly tempoMedioEsperaPrato: number;
    readonly tempoMedioPermanenciaMesa: number;
    readonly tempoMedioEsperaBancada: number;
    readonly taxaMediaOcupacaoGarcons: number;
    readonly estacoes: readonly MetricasEstacao[];
    readonly estacaoGargalo: MetricasEstacao | null;
}

export class Relatorio {
    private readonly dados: DadosRelatorio;

    constructor(dados: DadosRelatorio) {
        this.dados = {
            ...dados,
            estacoes: dados.estacoes.slice()
        };
    }

    public getDados(): DadosRelatorio {
        return {
            ...this.dados,
            estacoes: this.dados.estacoes.slice()
        };
    }

    public formatarTexto(): string {
        const d = this.dados;
        const linhas: string[] = [];

        linhas.push('============================================================');
        linhas.push('              RELATÓRIO DA SIMULAÇÃO (SimulaRest)           ');
        linhas.push('============================================================');
        linhas.push(`Tempo total simulado: ${d.tempoTotalSimulacao.toFixed(2)} min`);
        linhas.push(`Semente utilizada: ${d.semente}`);
        linhas.push('');

        linhas.push('--- FLUXO DE CLIENTES ---');
        linhas.push(`Total de chegadas:              ${d.totalChegadas}`);
        linhas.push(`Atendidos até o pagamento:      ${d.totalAtendidos} (${this.formatarPorcentagem(d.percentualAtendidos)})`);
        linhas.push(`Perdidos por falta de mesa:     ${d.perdidosPorFaltaDeMesa} (${this.formatarPorcentagem(d.percentualPerdidos)})`);
        linhas.push(`Desistentes por falta garçom:   ${d.desistentesPorFaltaDeGarcom} (${this.formatarPorcentagem(d.percentualDesistentes)})`);
        linhas.push(`Clientes satisfeitos:           ${d.clientesSatisfeitos} (${this.formatarPorcentagem(d.percentualSatisfeitos)} dos atendidos)`);
        linhas.push(`Clientes irritados:             ${d.clientesIrritados} (${this.formatarPorcentagem(d.percentualIrritados)} dos atendidos)`);
        linhas.push('');

        linhas.push('--- TEMPOS E ATENDIMENTO ---');
        linhas.push(`Espera média pelo prato:        ${d.tempoMedioEsperaPrato.toFixed(2)} min`);
        linhas.push(`Permanência média na mesa:      ${d.tempoMedioPermanenciaMesa.toFixed(2)} min`);
        linhas.push(`Espera média na bancada:        ${d.tempoMedioEsperaBancada.toFixed(2)} min`);
        linhas.push(`Ocupação média dos garçons:     ${this.formatarPorcentagem(d.taxaMediaOcupacaoGarcons)}`);
        linhas.push('');

        linhas.push('--- ESTAÇÕES DA COZINHA ---');
        for (let i = 0; i < d.estacoes.length; i++) {
            const e = d.estacoes[i];
            const ehGargalo = d.estacaoGargalo !== null && d.estacaoGargalo.id === e.id;
            const marcador = ehGargalo ? ' [GARGALO]' : '';

            linhas.push(`• ${e.nome} (${e.id}, ${e.capacidade} vagas)${marcador}`);
            linhas.push(`  Ocupação: ${this.formatarPorcentagem(e.taxaOcupacao)} | Fila média: ${e.tempoMedioEmFila.toFixed(2)} min | Fila máx: ${e.tamanhoMaximoFila}`);
        }

        linhas.push('');
        linhas.push('--- DIAGNÓSTICO DO GARGALO ---');
        if (d.estacaoGargalo !== null) {
            linhas.push(
                `GARGALO IDENTIFICADO: ${d.estacaoGargalo.nome} ` +
                `(ocupação de ${this.formatarPorcentagem(d.estacaoGargalo.taxaOcupacao)} e ` +
                `tempo médio em fila de ${d.estacaoGargalo.tempoMedioEmFila.toFixed(2)} min).`
            );
        } else {
            linhas.push('Nenhum gargalo: nenhum prato precisou esperar em fila.');
        }
        linhas.push('============================================================');

        return linhas.join('\n');
    }

    public imprimir(): void {
        console.log(this.formatarTexto());
    }

    private formatarPorcentagem(taxa: number): string {
        return `${(taxa * 100).toFixed(2)}%`;
    }
}

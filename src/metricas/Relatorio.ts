// Resultado final (ou parcial) da simulação. Só guarda números: quem calcula é o ColetorMetricas.

export interface MetricasEstacao {
    id: string;
    nome: string;
    taxaOcupacaoPercentual: number;
    tempoMedioEmFilaMinutos: number;
    tamanhoMaximoFila: number;
}

export class Relatorio {
    constructor(
        public readonly instante: number,
        public readonly totalChegadas: number,
        public readonly atendidos: number,
        public readonly perdidosPorFaltaDeMesa: number,
        public readonly desistentesPorFaltaDeGarcom: number,
        public readonly satisfeitos: number,
        public readonly irritadosNaConta: number,
        public readonly esperaMediaPeloPratoMinutos: number,
        public readonly permanenciaMediaMinutos: number,
        public readonly estacoes: MetricasEstacao[],
        // Nome da estação que é o gargalo (null se nenhuma estação atende ao critério).
        public readonly gargalo: string | null,
        public readonly ocupacaoMediaGarconsPercentual: number,
        public readonly esperaMediaNaBancadaMinutos: number
    ) {}

    // Porcentagem sobre o total de chegadas (0 se ninguém chegou ainda).
    public percentualDasChegadas(quantidade: number): number {
        return Relatorio.percentual(quantidade, this.totalChegadas);
    }

    // Porcentagem sobre os clientes atendidos (satisfeitos e irritados).
    public percentualDosAtendidos(quantidade: number): number {
        return Relatorio.percentual(quantidade, this.atendidos);
    }

    private static percentual(parte: number, total: number): number {
        return total == 0 ? 0 : (parte / total) * 100;
    }

    // Texto para o terminal.
    public formatar(): string {
        const f = (n: number) => n.toFixed(1);
        const linhas: string[] = [];

        linhas.push(`===== Relatório da simulação (${f(this.instante)} min) =====`);
        linhas.push(`Chegadas: ${this.totalChegadas}`);
        linhas.push(`Atendidos: ${this.atendidos}`);
        linhas.push(`Perdidos por falta de mesa: ${this.perdidosPorFaltaDeMesa} (${f(this.percentualDasChegadas(this.perdidosPorFaltaDeMesa))}%)`);
        linhas.push(`Desistiram por falta de garçom: ${this.desistentesPorFaltaDeGarcom} (${f(this.percentualDasChegadas(this.desistentesPorFaltaDeGarcom))}%)`);
        linhas.push(`Satisfeitos: ${this.satisfeitos} (${f(this.percentualDosAtendidos(this.satisfeitos))}%)`);
        linhas.push(`Irritados na conta: ${this.irritadosNaConta} (${f(this.percentualDosAtendidos(this.irritadosNaConta))}%)`);
        linhas.push(`Espera média pelo prato: ${f(this.esperaMediaPeloPratoMinutos)} min`);
        linhas.push(`Permanência média na mesa: ${f(this.permanenciaMediaMinutos)} min`);
        linhas.push('');
        linhas.push('Estação                  Ocupação   Fila média   Fila máx.');
        for (const e of this.estacoes) {
            linhas.push(
                `${e.nome.padEnd(24)} ${(f(e.taxaOcupacaoPercentual) + '%').padStart(8)}` +
                `   ${(f(e.tempoMedioEmFilaMinutos) + ' min').padStart(10)}   ${String(e.tamanhoMaximoFila).padStart(9)}`
            );
        }
        linhas.push('');
        linhas.push(this.gargalo !== null ? `Gargalo crítico: ${this.gargalo}` : 'Gargalo crítico: nenhum (nenhuma estação com fila e ocupação próxima de 100%)');
        linhas.push(`Ocupação média dos garçons: ${f(this.ocupacaoMediaGarconsPercentual)}%`);
        linhas.push(`Espera média do prato na bancada: ${f(this.esperaMediaNaBancadaMinutos)} min`);

        return linhas.join('\n');
    }
}

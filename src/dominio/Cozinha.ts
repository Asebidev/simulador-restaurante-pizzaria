import { Estacao } from './Estacao';
import { Pedido } from './Pedido';

export class Cozinha {
    private static readonly QUANTIDADE_DE_ESTACOES = 4;
    private estacoes: Estacao[];
    private pratosProntos: Pedido[] = [];
    private tempoTotalDeEsperaNaBancada: number = 0;
    private quantidadeDePratosRetiradosDaBancada: number = 0;

    constructor(estacoes: Estacao[]) {
        if (estacoes.length != Cozinha.QUANTIDADE_DE_ESTACOES) {
            throw new Error(`A cozinha precisa ter exatamente ${Cozinha.QUANTIDADE_DE_ESTACOES} estações.`);
        }
        this.estacoes = estacoes.slice();
    }

    public getEstacao(id: string): Estacao {
        for (let i = 0; i < this.estacoes.length; i++) {
            if (this.estacoes[i].id == id) {
                return this.estacoes[i];
            }
        }
        throw new Error(`A cozinha não tem a estação ${id}.`);
    }

    public getEstacoes(): Estacao[] {
        return this.estacoes.slice();
    }

    public colocarPratoNaBancada(pedido: Pedido, instanteAtual: number): void {
        pedido.registrarPratoPronto(instanteAtual);
        this.pratosProntos.push(pedido);
    }

    // Pratos prontos esperando garçom, do mais antigo para o mais novo (cópia da lista).
    public getPratosNaBancada(): Pedido[] {
        return this.pratosProntos.slice();
    }

    public temPratoNaBancada(): boolean {
        return this.pratosProntos.length > 0;
    }

    public retirarPratoDaBancada(instanteAtual: number): Pedido {
        const pedido = this.pratosProntos.shift();
        if (pedido == undefined) {
            throw new Error('Não há prato pronto na bancada.');
        }
        this.tempoTotalDeEsperaNaBancada += instanteAtual - pedido.getInstantePratoPronto();
        this.quantidadeDePratosRetiradosDaBancada++;
        return pedido;
    }

    public getTempoMedioEsperaNaBancada(): number {
        if (this.quantidadeDePratosRetiradosDaBancada == 0) {
            return 0;
        }
        return this.tempoTotalDeEsperaNaBancada / this.quantidadeDePratosRetiradosDaBancada;
    }
}
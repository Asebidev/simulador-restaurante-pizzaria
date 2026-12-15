import { IObservadorSimulacao } from '../contratos/IObservadorSimulacao';
import { Restaurante } from '../dominio/Restaurante';
import { Estacao } from '../dominio/Estacao';
import { Garcom } from '../dominio/Garcom';
import { Evento } from '../eventos/Evento';
import { ChegadaCliente } from '../eventos/ChegadaCliente';
import { GarcomLevaPratoParaMesa } from '../eventos/GarcomLevaPratoParaMesa';
import { GarcomFinalizaCobranca } from '../eventos/GarcomFinalizaCobranca';
import { DadosRelatorio, MetricasEstacao, Relatorio } from './Relatorio';

export class ColetorMetricas implements IObservadorSimulacao {
    private static readonly LIMIAR_OCUPACAO_GARGALO = 0.85;

    private totalChegadas: number = 0;
    private totalAtendidos: number = 0;
    private clientesSatisfeitos: number = 0;
    private clientesIrritados: number = 0;
    private pratosEntregues: number = 0;
    private somaEsperaPrato: number = 0;
    private somaPermanenciaMesa: number = 0;
    private relatorio: Relatorio | null = null;

    constructor(private readonly restaurante: Restaurante) {}

    public aoOcorrerEvento(evento: Evento, _instante: number): void {
        if (evento instanceof ChegadaCliente) {
            this.totalChegadas++;
            return;
        }

        if (evento instanceof GarcomLevaPratoParaMesa) {
            this.pratosEntregues++;
            this.somaEsperaPrato += evento.getEsperaPeloPrato();
            return;
        }

        if (evento instanceof GarcomFinalizaCobranca) {
            this.totalAtendidos++;
            this.somaPermanenciaMesa += evento.getTempoDePermanencia();

            if (evento.pedido.cliente.ficouIrritado) {
                this.clientesIrritados++;
            } else {
                this.clientesSatisfeitos++;
            }
        }
    }

    public aoFinalizarSimulacao(instante: number): void {
        this.relatorio = this.gerarRelatorio(instante);
    }

    // Monta o relatório com os números até o instante informado (a tela usa durante a simulação).
    public gerarRelatorio(instante: number): Relatorio {
        const perdidos = this.restaurante.getClientesPerdidosPorFaltaDeMesa();
        const desistentes = this.restaurante.getClientesDesistentesPorFaltaDeGarcom();
        const cozinha = this.restaurante.getCozinha();
        const estacoes = this.coletarMetricasEstacoes(cozinha.getEstacoes(), instante);

        const dados: DadosRelatorio = {
            tempoTotalSimulacao: instante,
            totalChegadas: this.totalChegadas,
            totalAtendidos: this.totalAtendidos,
            percentualAtendidos: this.dividirSeguro(this.totalAtendidos, this.totalChegadas),
            perdidosPorFaltaDeMesa: perdidos,
            percentualPerdidos: this.dividirSeguro(perdidos, this.totalChegadas),
            desistentesPorFaltaDeGarcom: desistentes,
            percentualDesistentes: this.dividirSeguro(desistentes, this.totalChegadas),
            clientesSatisfeitos: this.clientesSatisfeitos,
            percentualSatisfeitos: this.dividirSeguro(this.clientesSatisfeitos, this.totalAtendidos),
            clientesIrritados: this.clientesIrritados,
            percentualIrritados: this.dividirSeguro(this.clientesIrritados, this.totalAtendidos),
            tempoMedioEsperaPrato: this.dividirSeguro(this.somaEsperaPrato, this.pratosEntregues),
            tempoMedioPermanenciaMesa: this.dividirSeguro(this.somaPermanenciaMesa, this.totalAtendidos),
            tempoMedioEsperaBancada: cozinha.getTempoMedioEsperaNaBancada(),
            taxaMediaOcupacaoGarcons: this.calcularOcupacaoGarcons(this.restaurante.getGarcons(), instante),
            estacoes,
            estacaoGargalo: this.identificarGargalo(estacoes)
        };

        return new Relatorio(dados);
    }

    public getRelatorio(): Relatorio {
        if (this.relatorio === null) {
            throw new Error('O relatório só fica disponível após o fim da simulação.');
        }
        return this.relatorio;
    }

    private coletarMetricasEstacoes(estacoes: Estacao[], instanteFinal: number): MetricasEstacao[] {
        const resultado: MetricasEstacao[] = [];

        for (let i = 0; i < estacoes.length; i++) {
            const estacao = estacoes[i];
            resultado.push({
                id: estacao.id,
                nome: estacao.nome,
                capacidade: estacao.capacidade,
                taxaOcupacao: estacao.getTaxaOcupacao(instanteFinal),
                tempoMedioEmFila: estacao.getTempoMedioEmFila(),
                tamanhoMaximoFila: estacao.getTamanhoMaximoFila()
            });
        }

        return resultado;
    }

    private calcularOcupacaoGarcons(garcons: Garcom[], instanteFinal: number): number {
        if (garcons.length === 0 || instanteFinal <= 0) {
            return 0;
        }

        let tempoTotalOcupado = 0;
        for (let i = 0; i < garcons.length; i++) {
            tempoTotalOcupado += garcons[i].getTempoOcupadoAte(instanteFinal);
        }

        return tempoTotalOcupado / (garcons.length * instanteFinal);
    }

    // Critério do projeto: estação com maior tempo médio em fila e ocupação próxima de 100%.
    private identificarGargalo(estacoes: MetricasEstacao[]): MetricasEstacao | null {
        let gargalo: MetricasEstacao | null = null;

        for (let i = 0; i < estacoes.length; i++) {
            const atual = estacoes[i];
            if (atual.taxaOcupacao < ColetorMetricas.LIMIAR_OCUPACAO_GARGALO) {
                continue;
            }

            if (
                gargalo === null ||
                atual.tempoMedioEmFila > gargalo.tempoMedioEmFila ||
                (atual.tempoMedioEmFila === gargalo.tempoMedioEmFila && atual.taxaOcupacao > gargalo.taxaOcupacao)
            ) {
                gargalo = atual;
            }
        }

        return gargalo;
    }

    private dividirSeguro(numerador: number, denominador: number): number {
        if (denominador <= 0) {
            return 0;
        }
        return numerador / denominador;
    }
}

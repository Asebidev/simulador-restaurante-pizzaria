import { IObservadorSimulacao } from '../contratos/IObservadorSimulacao';
import { Evento } from '../eventos/Evento';
import { ChegadaCliente } from '../eventos/ChegadaCliente';
import { GarcomLevaPratoParaMesa } from '../eventos/GarcomLevaPratoParaMesa';
import { GarcomFinalizaCobranca } from '../eventos/GarcomFinalizaCobranca';
import { Restaurante } from '../dominio/Restaurante';
import { Relatorio, MetricasEstacao } from './Relatorio';

// Observer que conta o que acontece na simulação e monta o Relatório.
// O que só o domínio sabe (fila das estações, tempo ocupado dos garçons, bancada, perdas)
// é lido pelos getters do Restaurante na hora de gerar o relatório.
export class ColetorMetricas implements IObservadorSimulacao {
    // Ocupação (em %) a partir da qual uma estação com fila conta como gargalo ("próxima de 100%").
    private static readonly LIMIAR_OCUPACAO_GARGALO = 80;

    private totalChegadas: number = 0;
    private atendidos: number = 0;
    private irritados: number = 0;
    private somaEsperaPeloPrato: number = 0;
    private quantidadeDePratosEntregues: number = 0;
    private somaPermanencia: number = 0;
    private instanteFinal: number = 0;

    constructor(private restaurante: Restaurante) {}

    public aoOcorrerEvento(evento: Evento, instante: number): void {
        this.instanteFinal = instante;

        if (evento instanceof ChegadaCliente) {
            this.totalChegadas++;
        } else if (evento instanceof GarcomLevaPratoParaMesa) {
            this.somaEsperaPeloPrato += evento.getEsperaPeloPrato();
            this.quantidadeDePratosEntregues++;
        } else if (evento instanceof GarcomFinalizaCobranca) {
            this.atendidos++;
            this.somaPermanencia += evento.getTempoDePermanencia();
            if (evento.pedido.cliente.ficouIrritado) {
                this.irritados++;
            }
        }
    }

    public aoFinalizarSimulacao(instante: number): void {
        this.instanteFinal = instante;
    }

    // Pode ser chamado a qualquer momento (a tela chama com o relógio atual; o terminal chama no fim).
    public gerarRelatorio(instante: number = this.instanteFinal): Relatorio {
        const cozinha = this.restaurante.getCozinha();
        const garcons = this.restaurante.getGarcons();

        const estacoes: MetricasEstacao[] = cozinha.getEstacoes().map(e => ({
            id: e.id,
            nome: e.nome,
            taxaOcupacaoPercentual: e.getTaxaOcupacao(instante) * 100,
            tempoMedioEmFilaMinutos: e.getTempoMedioEmFila(),
            tamanhoMaximoFila: e.getTamanhoMaximoFila()
        }));

        let tempoOcupadoDosGarcons = 0;
        for (const g of garcons) {
            tempoOcupadoDosGarcons += g.getTempoOcupadoAte(instante);
        }
        const ocupacaoGarcons = instante > 0 ? tempoOcupadoDosGarcons / (garcons.length * instante) * 100 : 0;

        return new Relatorio(
            instante,
            this.totalChegadas,
            this.atendidos,
            this.restaurante.getClientesPerdidosPorFaltaDeMesa(),
            this.restaurante.getClientesDesistentesPorFaltaDeGarcom(),
            this.atendidos - this.irritados,
            this.irritados,
            this.quantidadeDePratosEntregues == 0 ? 0 : this.somaEsperaPeloPrato / this.quantidadeDePratosEntregues,
            this.atendidos == 0 ? 0 : this.somaPermanencia / this.atendidos,
            estacoes,
            ColetorMetricas.acharGargalo(estacoes),
            ocupacaoGarcons,
            cozinha.getTempoMedioEsperaNaBancada()
        );
    }

    // Gargalo = estação com o maior tempo médio de fila entre as que estão com ocupação próxima de 100%
    // (a partir de LIMIAR_OCUPACAO_GARGALO). Empate: vence a de maior ocupação.
    // Se nenhuma estação atende a esse critério, não existe gargalo.
    private static acharGargalo(estacoes: MetricasEstacao[]): string | null {
        let escolhida: MetricasEstacao | null = null;

        for (const e of estacoes) {
            if (e.tempoMedioEmFilaMinutos <= 0 || e.taxaOcupacaoPercentual < ColetorMetricas.LIMIAR_OCUPACAO_GARGALO) {
                continue;
            }
            if (escolhida === null
                || e.tempoMedioEmFilaMinutos > escolhida.tempoMedioEmFilaMinutos
                || (e.tempoMedioEmFilaMinutos == escolhida.tempoMedioEmFilaMinutos
                    && e.taxaOcupacaoPercentual > escolhida.taxaOcupacaoPercentual)) {
                escolhida = e;
            }
        }
        return escolhida === null ? null : escolhida.nome;
    }
}

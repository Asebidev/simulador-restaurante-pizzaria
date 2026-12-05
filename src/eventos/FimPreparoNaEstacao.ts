import { Evento } from './Evento';
import { GarcomLevaPratoParaMesa } from './GarcomLevaPratoParaMesa';
import { MaquinaEventos } from '../motor/MaquinaEventos';
import { ContextoSimulacao } from '../motor/ContextoSimulacao';
import { Restaurante } from '../dominio/Restaurante';
import { Pedido } from '../dominio/Pedido';

// Evento 4: terminou uma etapa de preparo em uma estação.
export class FimPreparoNaEstacao extends Evento {

    constructor(
        tempoEvento: number,
        maquina: MaquinaEventos,
        restaurante: Restaurante,
        contexto: ContextoSimulacao,
        public readonly pedido: Pedido
    ) {
        super(tempoEvento, maquina, restaurante, contexto);
    }

    public processarEvento(): void {
        const agora = this.tempoEvento;
        const cozinha = this.restaurante.getCozinha();
        const estacao = cozinha.getEstacao(this.pedido.getEtapaAtual().estacaoId);

        // 1. O prato libera a vaga.
        estacao.liberarVaga(agora);

        // 2. O primeiro da fila (FIFO) assume a vaga na hora.
        if (estacao.temPedidoNaFila()) {
            const proximo = estacao.retirarProximoDaFila(agora);
            estacao.ocuparVaga(agora);
            this.maquina.adicionarEvento(new FimPreparoNaEstacao(
                agora + proximo.getEtapaAtual().duracaoMinutos,
                this.maquina, this.restaurante, this.contexto, proximo
            ));
        }

        // 3. Só então o prato que saiu segue: próxima estação ou bancada.
        if (this.pedido.temProximaEtapa()) {
            this.pedido.avancarEtapa();
            FimPreparoNaEstacao.entrarNaEstacao(
                this.pedido, agora, this.maquina, this.restaurante, this.contexto
            );
        } else {
            cozinha.colocarPratoNaBancada(this.pedido, agora);
            GarcomLevaPratoParaMesa.pratoChegouNaBancada(
                agora, this.maquina, this.restaurante, this.contexto
            );
        }
    }

    // Coloca o pedido na estação da etapa atual dele: ocupa vaga e agenda o fim do preparo,
    // ou entra na fila se a estação estiver lotada. Serve para qualquer prato e qualquer etapa.
    public static entrarNaEstacao(
        pedido: Pedido,
        agora: number,
        maquina: MaquinaEventos,
        restaurante: Restaurante,
        contexto: ContextoSimulacao
    ): void {
        const etapa = pedido.getEtapaAtual();
        const estacao = restaurante.getCozinha().getEstacao(etapa.estacaoId);

        if (estacao.temVagaLivre()) {
            estacao.ocuparVaga(agora);
            maquina.adicionarEvento(new FimPreparoNaEstacao(
                agora + etapa.duracaoMinutos, maquina, restaurante, contexto, pedido
            ));
        } else {
            estacao.entrarNaFila(pedido, agora);
        }
    }
}

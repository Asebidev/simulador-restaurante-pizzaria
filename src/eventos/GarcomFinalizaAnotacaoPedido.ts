import { Evento } from './Evento';
import { FimPreparoNaEstacao } from './FimPreparoNaEstacao';
import { GarcomLevaPratoParaMesa } from './GarcomLevaPratoParaMesa';
import { MaquinaEventos } from '../motor/MaquinaEventos';
import { ContextoSimulacao } from '../motor/ContextoSimulacao';
import { Restaurante } from '../dominio/Restaurante';
import { Garcom } from '../dominio/Garcom';
import { Cliente } from '../dominio/Cliente';
import { Mesa } from '../dominio/Mesa';
import { Prato } from '../dominio/Prato';
import { Pedido } from '../dominio/Pedido';
import { EstadoCliente } from '../dominio/estados/EstadoCliente';

// Evento 3: o garçom terminou de anotar o pedido. O pedido nasce aqui e vai para a cozinha.
export class GarcomFinalizaAnotacaoPedido extends Evento {

    constructor(
        tempoEvento: number,
        maquina: MaquinaEventos,
        restaurante: Restaurante,
        contexto: ContextoSimulacao,
        public readonly garcom: Garcom,
        public readonly cliente: Cliente,
        public readonly mesa: Mesa,
        public readonly prato: Prato
    ) {
        super(tempoEvento, maquina, restaurante, contexto);
    }

    public processarEvento(): void {
        const agora = this.tempoEvento;

        // O pedido é criado com o instante em que foi anotado (base do tempo de espera pelo prato).
        const pedido = new Pedido(this.contexto.gerarIdPedido(), this.cliente, this.mesa, this.prato, agora);
        this.cliente.mudarEstado(EstadoCliente.aguardandoComida);

        // Regra da comida quente: o garçom olha a bancada antes de ficar livre.
        GarcomLevaPratoParaMesa.garcomTerminouTarefa(
            this.garcom, agora, this.maquina, this.restaurante, this.contexto
        );

        // O pedido entra na primeira estação da receita.
        FimPreparoNaEstacao.entrarNaEstacao(pedido, agora, this.maquina, this.restaurante, this.contexto);
    }
}

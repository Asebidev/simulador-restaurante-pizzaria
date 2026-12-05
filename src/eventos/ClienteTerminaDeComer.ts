import { Evento } from './Evento';
import { ClienteTentaChamarGarcomParaConta } from './ClienteTentaChamarGarcomParaConta';
import { MaquinaEventos } from '../motor/MaquinaEventos';
import { ContextoSimulacao } from '../motor/ContextoSimulacao';
import { Restaurante } from '../dominio/Restaurante';
import { Pedido } from '../dominio/Pedido';
import { EstadoCliente } from '../dominio/estados/EstadoCliente';

// Evento 6: o cliente terminou de comer e quer a conta.
export class ClienteTerminaDeComer extends Evento {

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

        this.pedido.cliente.mudarEstado(EstadoCliente.tentandoPedirConta);
        this.pedido.cliente.zerarTentativas();

        // A primeira tentativa de pedir a conta acontece imediatamente.
        this.maquina.adicionarEvento(new ClienteTentaChamarGarcomParaConta(
            agora, this.maquina, this.restaurante, this.contexto, this.pedido
        ));
    }
}

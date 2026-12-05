import { Evento } from './Evento';
import { GarcomLevaPratoParaMesa } from './GarcomLevaPratoParaMesa';
import { MaquinaEventos } from '../motor/MaquinaEventos';
import { ContextoSimulacao } from '../motor/ContextoSimulacao';
import { Restaurante } from '../dominio/Restaurante';
import { Garcom } from '../dominio/Garcom';
import { Pedido } from '../dominio/Pedido';
import { EstadoCliente } from '../dominio/estados/EstadoCliente';

// Evento 8: o pagamento terminou. O cliente vai embora e a mesa fica livre.
export class GarcomFinalizaCobranca extends Evento {

    constructor(
        tempoEvento: number,
        maquina: MaquinaEventos,
        restaurante: Restaurante,
        contexto: ContextoSimulacao,
        public readonly garcom: Garcom,
        public readonly pedido: Pedido
    ) {
        super(tempoEvento, maquina, restaurante, contexto);
    }

    public processarEvento(): void {
        const agora = this.tempoEvento;

        this.pedido.cliente.mudarEstado(EstadoCliente.finalizado);
        this.pedido.mesa.liberar();

        // Regra da comida quente: se há prato esperando na bancada, o garçom já leva.
        GarcomLevaPratoParaMesa.garcomTerminouTarefa(
            this.garcom, agora, this.maquina, this.restaurante, this.contexto
        );
    }

    // Tempo que o cliente ficou no restaurante (da chegada até a mesa ser liberada).
    public getTempoDePermanencia(): number {
        return this.tempoEvento - this.pedido.cliente.instanteChegada;
    }
}

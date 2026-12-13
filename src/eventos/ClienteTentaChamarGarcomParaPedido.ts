import { Evento } from './Evento';
import { GarcomFinalizaAnotacaoPedido } from './GarcomFinalizaAnotacaoPedido';
import { MaquinaEventos } from '../motor/MaquinaEventos';
import { ContextoSimulacao } from '../motor/ContextoSimulacao';
import { Restaurante } from '../dominio/Restaurante';
import { Cliente } from '../dominio/Cliente';
import { Mesa } from '../dominio/Mesa';
import { Prato } from '../dominio/Prato';
import { EstadoCliente } from '../dominio/estados/EstadoCliente';

// Evento 2: o cliente decidiu o prato e tenta chamar um garçom para fazer o pedido.
// Também é usado nas retentativas.
export class ClienteTentaChamarGarcomParaPedido extends Evento {

    constructor(
        tempoEvento: number,
        maquina: MaquinaEventos,
        restaurante: Restaurante,
        contexto: ContextoSimulacao,
        public readonly cliente: Cliente,
        public readonly mesa: Mesa,
        public readonly prato: Prato
    ) {
        super(tempoEvento, maquina, restaurante, contexto);
    }

    public processarEvento(): void {
        const agora = this.tempoEvento;
        const config = this.contexto.configuracao;

        // Só muda de estado na primeira tentativa (nas retentativas ele já está tentando).
        if (this.cliente.getEstado() == EstadoCliente.decidindo) {
            this.cliente.mudarEstado(EstadoCliente.tentandoChamarGarcom);
        }

        const garcom = this.restaurante.alocarGarcom(agora);

        if (garcom != null) {
            this.cliente.mudarEstado(EstadoCliente.pedindo);
            this.maquina.adicionarEvento(new GarcomFinalizaAnotacaoPedido(
                agora + config.equipe.tempoAnotarPedidoMinutos, this.maquina, this.restaurante, this.contexto,
                garcom, this.cliente, this.mesa, this.prato
            ));
            return;
        }

        // Não tinha garçom livre: conta a tentativa e decide se desiste.
        const tentativas = this.cliente.incrementarTentativa();

        const paciencia = config.clientes.maxTentativasPedidoAntesDesistir;

        if (tentativas >= paciencia) {
            this.cliente.desistiu = true;
            this.cliente.mudarEstado(EstadoCliente.finalizado);
            this.mesa.liberar();
            this.restaurante.registrarDesistenciaPorFaltaDeGarcom();
            return;
        }

        this.maquina.adicionarEvento(new ClienteTentaChamarGarcomParaPedido(
            agora + config.clientes.intervaloTentativaGarcomMinutos, this.maquina, this.restaurante, this.contexto,
            this.cliente, this.mesa, this.prato
        ));
    }
}

import { Evento } from './Evento';
import { GarcomFinalizaCobranca } from './GarcomFinalizaCobranca';
import { MaquinaEventos } from '../motor/MaquinaEventos';
import { ContextoSimulacao } from '../motor/ContextoSimulacao';
import { Restaurante } from '../dominio/Restaurante';
import { Pedido } from '../dominio/Pedido';
import { EstadoCliente } from '../dominio/estados/EstadoCliente';

// Evento 7: o cliente tenta chamar um garçom para pagar a conta. Também é usado nas retentativas.
// Diferente do pedido, aqui o cliente NUNCA desiste: só fica irritado se demorar demais.
export class ClienteTentaChamarGarcomParaConta extends Evento {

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
        const config = this.contexto.configuracao;
        const cliente = this.pedido.cliente;

        // Cada tentativa conta, inclusive a que dá certo.
        const tentativas = cliente.incrementarTentativa();
        if (tentativas >= config.clientes.maxTentativasContaAntesIrritar) {
            cliente.ficouIrritado = true;
        }

        const garcom = this.restaurante.alocarGarcom(agora);

        if (garcom !== null) {
            cliente.mudarEstado(EstadoCliente.pagando);
            this.maquina.adicionarEvento(new GarcomFinalizaCobranca(
                agora + config.equipe.tempoCobrarContaMinutos, this.maquina, this.restaurante, this.contexto,
                garcom, this.pedido
            ));
        } else {
            // Continua tentando até conseguir.
            this.maquina.adicionarEvento(new ClienteTentaChamarGarcomParaConta(
                agora + config.clientes.intervaloTentativaGarcomMinutos, this.maquina, this.restaurante, this.contexto,
                this.pedido
            ));
        }
    }
}

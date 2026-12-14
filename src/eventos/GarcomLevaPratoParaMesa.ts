import { Evento } from './Evento';
import { ClienteTerminaDeComer } from './ClienteTerminaDeComer';
import { MaquinaEventos } from '../motor/MaquinaEventos';
import { ContextoSimulacao } from '../motor/ContextoSimulacao';
import { Restaurante } from '../dominio/Restaurante';
import { Garcom } from '../dominio/Garcom';
import { Pedido } from '../dominio/Pedido';
import { EstadoCliente } from '../dominio/estados/EstadoCliente';

// Evento 5: o garçom chega na mesa com o prato pronto.
export class GarcomLevaPratoParaMesa extends Evento {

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
        const cliente = this.pedido.cliente;

        cliente.mudarEstado(EstadoCliente.comendo);

        const tempoComer = this.contexto.sortearTempoConsumo(cliente.sementeConsumo);
        this.maquina.adicionarEvento(new ClienteTerminaDeComer(
            agora + tempoComer, this.maquina, this.restaurante, this.contexto, this.pedido
        ));

        // Regra da comida quente: outro prato na bancada tem prioridade sobre ficar livre.
        GarcomLevaPratoParaMesa.garcomTerminouTarefa(
            this.garcom, agora, this.maquina, this.restaurante, this.contexto
        );
    }

    // Tempo que o cliente esperou pelo prato (do pedido anotado até a entrega na mesa).
    public getEsperaPeloPrato(): number {
        return this.tempoEvento - this.pedido.instantePedido;
    }

    // Regra da comida quente. É chamada por todo evento em que o garçom termina uma tarefa
    // (anotar, entregar, cobrar): se há prato na bancada ele já assume a entrega,
    // senão fica livre. O garçom continua ocupado de uma tarefa para a outra.
    public static garcomTerminouTarefa(
        garcom: Garcom,
        agora: number,
        maquina: MaquinaEventos,
        restaurante: Restaurante,
        contexto: ContextoSimulacao
    ): void {
        const cozinha = restaurante.getCozinha();

        if (cozinha.temPratoNaBancada()) {
            const pedido = cozinha.retirarPratoDaBancada(agora);
            GarcomLevaPratoParaMesa.agendarEntrega(garcom, pedido, agora, maquina, restaurante, contexto);
        } else {
            restaurante.liberarGarcom(garcom, agora);
        }
    }

    // Chamada quando um prato acabou de chegar na bancada: se há garçom livre, ele leva na hora.
    // Se não há, o prato fica esperando (algum garçom vai pegar ao terminar a tarefa dele).
    public static pratoChegouNaBancada(
        agora: number,
        maquina: MaquinaEventos,
        restaurante: Restaurante,
        contexto: ContextoSimulacao
    ): void {
        const garcom = restaurante.alocarGarcom(agora);
        if (garcom == null) {
            return;
        }

        const pedido = restaurante.getCozinha().retirarPratoDaBancada(agora);
        GarcomLevaPratoParaMesa.agendarEntrega(garcom, pedido, agora, maquina, restaurante, contexto);
    }

    private static agendarEntrega(
        garcom: Garcom,
        pedido: Pedido,
        agora: number,
        maquina: MaquinaEventos,
        restaurante: Restaurante,
        contexto: ContextoSimulacao
    ): void {
        const tempoLevar = contexto.configuracao.equipe.tempoLevarPratoMinutos;
        maquina.adicionarEvento(new GarcomLevaPratoParaMesa(
            agora + tempoLevar, maquina, restaurante, contexto, garcom, pedido
        ));
    }
}

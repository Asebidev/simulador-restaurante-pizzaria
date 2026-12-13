import { Evento } from './Evento';
import { ClienteTentaChamarGarcomParaPedido } from './ClienteTentaChamarGarcomParaPedido';
import { Cliente } from '../dominio/Cliente';

// Evento 1: um cliente chega na porta do restaurante.
export class ChegadaCliente extends Evento {

    public processarEvento(): void {
        const agora = this.tempoEvento;

        const mesa = this.restaurante.buscarMesaLivre();

        // Sorteados para TODA chegada, mesmo sem mesa, sempre na mesma ordem. Assim, com a
        // mesma semente, cenários diferentes recebem os mesmos clientes nos mesmos horários.
        const prato = this.contexto.cardapio.sortearPrato(this.contexto.aleatorio);
        const tempoDecisao = this.contexto.sortearTempoDecisao();
        const sementeConsumo = this.contexto.sortearSementeConsumo();

        if (mesa == null) {
            // Sem fila na porta: o cliente vai embora.
            this.restaurante.registrarClientePerdidoPorFaltaDeMesa();
        } else {
            const cliente = new Cliente(this.contexto.gerarIdCliente(), agora, sementeConsumo);
            mesa.ocupar(cliente);

            this.maquina.adicionarEvento(new ClienteTentaChamarGarcomParaPedido(
                agora + tempoDecisao, this.maquina, this.restaurante, this.contexto,
                cliente, mesa, prato
            ));
        }

        // A próxima chegada só é agendada se cair dentro do horário de funcionamento.
        const proximaChegada = agora + this.contexto.sortearIntervaloEntreChegadas();
        if (proximaChegada < this.contexto.configuracao.tempoSimulacaoMinutos) {
            this.maquina.adicionarEvento(new ChegadaCliente(
                proximaChegada, this.maquina, this.restaurante, this.contexto
            ));
        }
    }
}

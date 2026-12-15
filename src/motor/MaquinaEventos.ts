import { Evento } from '../eventos/Evento';

export class MaquinaEventos {

    // Lista de eventos que ainda precisam ser executados.
    private filaEventos: Evento[] = [];

    // Guarda o tempo atual da simulação.
    private tempoAtual: number = 0;

    // Indica que a simulação foi encerrada e não aceita novos eventos.
    private encerrada: boolean = false;

    // Adiciona um evento na fila, respeitando a ordem dos horários.
    public adicionarEvento(evento: Evento): void {

        // Impede agendamento após o encerramento da simulação.
        if (this.encerrada) {
            throw new Error(
                `Máquina encerrada: não é possível agendar evento em ${evento.getTempoEvento()}.`
            );
        }

        // Impede que um evento seja agendado no passado.
        if (evento.getTempoEvento() < this.tempoAtual) {
            throw new Error(
                `Não é possível agendar no passado: evento em ${evento.getTempoEvento()}, relógio em ${this.tempoAtual}.`
            );
        }

        // Entra antes do primeiro evento mais tarde. Empates ficam na ordem de criação.
        let posicao = 0;
        while (posicao < this.filaEventos.length
            && this.filaEventos[posicao].getTempoEvento() <= evento.getTempoEvento()) {
            posicao++;
        }

        this.filaEventos.splice(posicao, 0, evento);
    }

    public processarProximoEvento(): Evento | null {

        let evento = this.filaEventos.shift();

        if (!evento) {
            return null;
        }

        // Atualiza o tempo da simulação para o momento do evento.
        this.tempoAtual = evento.getTempoEvento();

        // Executa a ação correspondente ao evento.
        evento.processarEvento();

        return evento;
    }

    public encerrar(): void {
        this.encerrada = true;
    }

    // Horário do próximo evento da fila (null se não há mais nenhum). Não executa nada.
    public getTempoProximoEvento(): number | null {
        if (this.filaEventos.length == 0) {
            return null;
        }
        return this.filaEventos[0].getTempoEvento();
    }

    // Eventos que ainda vão acontecer, em ordem (cópia da lista, só para leitura).
    public getEventosPendentes(): Evento[] {
        return this.filaEventos.slice();
    }

    // Retorna o tempo atual da simulação.
    public getTempoAtual(): number {
        return this.tempoAtual;
    }
}
import { MaquinaEventos } from './MaquinaEventos';
import { ContextoSimulacao } from './ContextoSimulacao';
import { GeradorCongruencial } from './GeradorCongruencial';
import { Configuracao } from '../config/Configuracao';
import { IObservadorSimulacao } from '../contratos/IObservadorSimulacao';
import { Evento } from '../eventos/Evento';
import { ChegadaCliente } from '../eventos/ChegadaCliente';
import { Restaurante } from '../dominio/Restaurante';
import { Salao } from '../dominio/Salao';
import { Cozinha } from '../dominio/Cozinha';
import { Estacao } from '../dominio/Estacao';
import { Garcom } from '../dominio/Garcom';
import { Cardapio } from '../dominio/Cardapio';
import { Prato } from '../dominio/Prato';
import { EtapaPreparo } from '../dominio/EtapaPreparo';

// Monta o restaurante a partir da configuração, roda a simulação e avisa os observadores.
export class Simulador {
    private maquina: MaquinaEventos;
    private restaurante: Restaurante;
    private contexto: ContextoSimulacao;
    private observadores: IObservadorSimulacao[] = [];

    constructor(configuracao: Configuracao) {
        this.maquina = new MaquinaEventos();
        this.restaurante = this.montarRestaurante(configuracao);

        let aleatorio = new GeradorCongruencial(configuracao.semente);
        let cardapio = this.montarCardapio(configuracao);
        this.contexto = new ContextoSimulacao(configuracao, aleatorio, cardapio);
    }

    // Quem quiser acompanhar a simulação (métricas, tela, log) entra por aqui.
    public adicionarObservador(observador: IObservadorSimulacao): void {
        this.observadores.push(observador);
    }

    public executar(): void {
        // Agenda a primeira chegada. As próximas são agendadas pela própria ChegadaCliente.
        let primeiraChegada = new ChegadaCliente(
            this.contexto.sortearIntervaloEntreChegadas(),
            this.maquina,
            this.restaurante,
            this.contexto
        );
        this.maquina.adicionarEvento(primeiraChegada);

        // Roda até a fila de eventos esvaziar.
        let evento = this.maquina.processarProximoEvento();

        while (evento !== null) {
            this.avisarEventoOcorrido(evento);
            evento = this.maquina.processarProximoEvento();
        }

        this.maquina.encerrar();
        this.avisarFimDaSimulacao();
    }

    public getRestaurante(): Restaurante {
        return this.restaurante;
    }

    public getConfiguracao(): Configuracao {
        return this.contexto.configuracao;
    }

    private avisarEventoOcorrido(evento: Evento): void {
        for (let i = 0; i < this.observadores.length; i++) {
            this.observadores[i].aoOcorrerEvento(evento, this.maquina.getTempoAtual());
        }
    }

    private avisarFimDaSimulacao(): void {
        for (let i = 0; i < this.observadores.length; i++) {
            this.observadores[i].aoFinalizarSimulacao(this.maquina.getTempoAtual());
        }
    }

    private montarRestaurante(configuracao: Configuracao): Restaurante {
        let salao = new Salao(configuracao.salao.quantidadeMesas);

        let estacoes: Estacao[] = [];
        for (let i = 0; i < configuracao.cozinha.estacoes.length; i++) {
            let e = configuracao.cozinha.estacoes[i];
            estacoes.push(new Estacao(e.id, e.nome, e.vagas));
        }
        let cozinha = new Cozinha(estacoes);

        let garcons: Garcom[] = [];
        for (let i = 1; i <= configuracao.equipe.quantidadeGarcons; i++) {
            garcons.push(new Garcom(i));
        }

        return new Restaurante(salao, cozinha, garcons);
    }

    private montarCardapio(configuracao: Configuracao): Cardapio {
        let pratos: Prato[] = [];

        for (let i = 0; i < configuracao.cardapio.length; i++) {
            let p = configuracao.cardapio[i];

            let etapas: EtapaPreparo[] = [];
            for (let j = 0; j < p.etapas.length; j++) {
                etapas.push(new EtapaPreparo(p.etapas[j].estacaoId, p.etapas[j].duracaoMinutos));
            }

            pratos.push(new Prato(p.id, p.nome, p.probabilidade, etapas));
        }

        return new Cardapio(pratos);
    }
}
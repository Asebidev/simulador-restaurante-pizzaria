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
    private static readonly SEMENTE_PADRAO = 12345;

    private maquina: MaquinaEventos;
    private restaurante: Restaurante;
    private contexto: ContextoSimulacao;
    private observadores: IObservadorSimulacao[] = [];
    private iniciada: boolean = false;
    private finalizada: boolean = false;
    public readonly semente: number;

    // A semente vem, nesta ordem: do parâmetro, do JSON ou do valor padrão.
    constructor(configuracao: Configuracao, semente?: number) {
        this.semente = semente ?? configuracao.semente ?? Simulador.SEMENTE_PADRAO;
        this.maquina = new MaquinaEventos();
        this.restaurante = this.montarRestaurante(configuracao);

        let aleatorio = new GeradorCongruencial(this.semente);
        let cardapio = this.montarCardapio(configuracao);
        this.contexto = new ContextoSimulacao(configuracao, aleatorio, cardapio);
    }

    // Quem quiser acompanhar a simulação (métricas, tela, log) entra por aqui.
    public adicionarObservador(observador: IObservadorSimulacao): void {
        this.observadores.push(observador);
    }

    // Agenda a primeira chegada. As próximas são agendadas pela própria ChegadaCliente.
    // Pode ser chamado mais de uma vez: só a primeira tem efeito.
    public iniciar(): void {
        if (this.iniciada) {
            return;
        }
        this.iniciada = true;

        let primeiraChegada = new ChegadaCliente(
            this.contexto.sortearIntervaloEntreChegadas(),
            this.maquina,
            this.restaurante,
            this.contexto
        );
        this.maquina.adicionarEvento(primeiraChegada);
    }

    // Processa todos os eventos que acontecem até o instante informado (inclusive).
    // A tela usa isto para andar com o relógio aos poucos; o terminal usa o executar().
    public avancarAte(instante: number): void {
        this.iniciar();

        let proximo = this.maquina.getTempoProximoEvento();

        while (proximo !== null && proximo <= instante) {
            let evento = this.maquina.processarProximoEvento();
            if (evento !== null) {
                this.avisarEventoOcorrido(evento);
            }
            proximo = this.maquina.getTempoProximoEvento();
        }

        // Fila vazia: ninguém mais chega e todos os clientes já saíram.
        if (proximo === null) {
            this.finalizar();
        }
    }

    // Roda até a fila de eventos esvaziar.
    public executar(): void {
        this.avancarAte(Infinity);
    }

    public terminou(): boolean {
        return this.finalizada;
    }

    // Eventos agendados (cópia, só para leitura). A tela usa para saber o que cada garçom está fazendo.
    public getEventosPendentes(): Evento[] {
        return this.maquina.getEventosPendentes();
    }

    public getRestaurante(): Restaurante {
        return this.restaurante;
    }

    public getConfiguracao(): Configuracao {
        return this.contexto.configuracao;
    }

    private finalizar(): void {
        if (this.finalizada) {
            return;
        }
        this.finalizada = true;
        this.maquina.encerrar();

        for (let observador of this.observadores) {
            observador.aoFinalizarSimulacao(this.maquina.getTempoAtual());
        }
    }

    private avisarEventoOcorrido(evento: Evento): void {
        for (let observador of this.observadores) {
            observador.aoOcorrerEvento(evento, this.maquina.getTempoAtual());
        }
    }

    private montarRestaurante(configuracao: Configuracao): Restaurante {
        let salao = new Salao(configuracao.salao.quantidadeMesas);

        let estacoes: Estacao[] = [];
        for (let e of configuracao.cozinha.estacoes) {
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

        for (let p of configuracao.cardapio) {
            let etapas: EtapaPreparo[] = [];
            for (let e of p.etapas) {
                etapas.push(new EtapaPreparo(e.estacaoId, e.duracaoMinutos));
            }
            pratos.push(new Prato(p.id, p.nome, p.probabilidade, etapas));
        }

        return new Cardapio(pratos);
    }
}

import { GeradorCongruencial } from './GeradorCongruencial';
import { Configuracao } from '../config/Configuracao';
import { GeradorAleatorio } from '../contratos/GeradorAleatorio';
import { Cardapio } from '../dominio/Cardapio';

// Reúne o que os eventos precisam além do restaurante:
// os parâmetros do JSON, o gerador aleatório com semente e o cardápio.
// O domínio não conhece esta classe.
export class ContextoSimulacao {

    private proximoIdCliente: number = 1;
    private proximoIdPedido: number = 1;

    public readonly configuracao: Configuracao;
    public readonly aleatorio: GeradorAleatorio;
    public readonly cardapio: Cardapio;

    constructor(
        configuracao: Configuracao,
        aleatorio: GeradorAleatorio,
        cardapio: Cardapio
    ) {
        this.configuracao = configuracao;
        this.aleatorio = aleatorio;
        this.cardapio = cardapio;
    }

    // Ids únicos para clientes e pedidos.
    public gerarIdCliente(): number {
        let id = this.proximoIdCliente;
        this.proximoIdCliente++;
        return id;
    }

    public gerarIdPedido(): number {
        let id = this.proximoIdPedido;
        this.proximoIdPedido++;
        return id;
    }

    // Tempo até a próxima chegada (distribuição exponencial, média = 60 / taxa por hora).
    public sortearIntervaloEntreChegadas(): number {
        let mediaEmMinutos = 60 / this.configuracao.clientes.taxaChegadaPorHora;
        let sorteio = this.aleatorio.proximoDecimal();
        return -Math.log(sorteio) * mediaEmMinutos;
    }

    // Tempo que o cliente leva lendo o cardápio.
    public sortearTempoDecisao(): number {
        let c = this.configuracao.clientes;
        return this.aleatorio.proximoDecimalEntre(c.tempoDecisaoMinimoMinutos, c.tempoDecisaoMaximoMinutos);
    }

    // Semente própria de cada chegada, usada depois no sorteio do consumo.
    public sortearSementeConsumo(): number {
        // A multiplicação embaralha o número, para o consumo não repetir o sorteio seguinte (a próxima chegada).
        const sorteio = this.aleatorio.proximoInteiro(2147483646) + 1;
        return (sorteio * 48271) % 2147483647;
    }

    // Tempo que o cliente leva comendo (sorteado na entrega, com o gerador do próprio cliente).
    public sortearTempoConsumo(sementeConsumo: number): number {
        let c = this.configuracao.clientes;
        return new GeradorCongruencial(sementeConsumo).proximoDecimalEntre(c.tempoConsumoMinimoMinutos, c.tempoConsumoMaximoMinutos);
    }
}
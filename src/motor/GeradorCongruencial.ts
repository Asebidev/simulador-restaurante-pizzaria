import type { GeradorAleatorio } from '../contratos/GeradorAleatorio';

// Gera números pseudoaleatórios para a simulação.
// Mesma semente = mesmos números, sempre.
export class GeradorCongruencial implements GeradorAleatorio {
    private estado: number;

    // Define a semente inicial do gerador.
    constructor(semente: number) {
        if (!Number.isInteger(semente) || semente < 1 || semente > 2147483646) {
            throw new Error("Semente inválida: use um inteiro de 1 a 2147483646.");
        }

        this.estado = semente;
    }

    // Avança o gerador e devolve o novo estado.
    private avancar(): number {
        this.estado = (this.estado * 16807) % 2147483647;
        return this.estado;
    }

    // Gera um número inteiro dentro do limite informado.
    proximoInteiro(limite: number): number {
        if (!Number.isInteger(limite) || limite <= 0) {
            throw new Error("Limite inválido: use um inteiro maior que zero.");
        }

        return this.avancar() % limite;
    }

    proximoInteiroEntre(min: number, max: number): number {
        if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
            throw new Error(`Faixa inválida: [${min}, ${max}]`);
        }

        return min + this.proximoInteiro(max - min + 1);
    }

    // O estado vai de 1 até 2147483646, então o resultado fica sempre entre 0 e 1 (sem tocar nos extremos).
    proximoDecimal(): number {
        return this.avancar() / 2147483647;
    }

    proximoDecimalEntre(min: number, max: number): number {
        if (max < min) {
            throw new Error(`Faixa inválida: [${min}, ${max}]`);
        }

        return min + this.proximoDecimal() * (max - min);
    }
}
// contratos/GeradorAleatorio.ts
export interface GeradorAleatorio {
    // Retorna inteiro em [0, limite)
    proximoInteiro(limite: number): number;

    // Retorna inteiro em [min, max] (inclusivo)
    proximoInteiroEntre(min: number, max: number): number;

    // Retorna decimal entre 0 e 1 (nunca é exatamente 0 nem 1)
    proximoDecimal(): number;

    // Retorna decimal entre min e max
    proximoDecimalEntre(min: number, max: number): number;
}
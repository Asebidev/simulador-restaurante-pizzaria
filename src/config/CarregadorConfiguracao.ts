import * as fs from 'fs';
import { Configuracao } from './Configuracao';

// Lê o configuracao.json e confere se está tudo certo.
// Se algo estiver errado, lança um erro com mensagem clara (o main para o programa).
export class CarregadorConfiguracao {

    public static carregar(caminho: string): Configuracao {
        let texto: string = '';

        try {
            texto = fs.readFileSync(caminho, 'utf-8');
        } catch {
            throw new Error(`Não consegui abrir o arquivo "${caminho}".`);
        }

        // Alguns editores do Windows colocam um caractere invisível no começo do arquivo.
        texto = texto.replace(/^\uFEFF/, '');

        let configuracao: Configuracao;

        try {
            configuracao = JSON.parse(texto) as Configuracao;
        } catch {
            throw new Error(`O arquivo "${caminho}" não é um JSON válido.`);
        }

        CarregadorConfiguracao.validar(configuracao);

        return configuracao;
    }

    public static validar(c: Configuracao): void {

        // Seções obrigatórias
        if (!c.salao || !c.equipe || !c.clientes || !c.cozinha || !c.cardapio) {
            throw new Error('Faltam seções no JSON: salao, equipe, clientes, cozinha e cardapio são obrigatórias.');
        }

        // Valores simples
        // A semente alimenta o gerador aleatório (mesma semente = mesmos resultados).
        if (c.semente !== undefined) {
            CarregadorConfiguracao.exigirInteiro(c.semente, 'semente', 1, 2147483646);
        }
        CarregadorConfiguracao.exigirPositivo(c.tempoSimulacaoMinutos, 'tempoSimulacaoMinutos');

        CarregadorConfiguracao.exigirInteiro(c.salao.quantidadeMesas, 'salao.quantidadeMesas', 1);

        CarregadorConfiguracao.exigirInteiro(c.equipe.quantidadeGarcons, 'equipe.quantidadeGarcons', 1);
        CarregadorConfiguracao.exigirPositivo(c.equipe.tempoAnotarPedidoMinutos, 'equipe.tempoAnotarPedidoMinutos');
        CarregadorConfiguracao.exigirPositivo(c.equipe.tempoLevarPratoMinutos, 'equipe.tempoLevarPratoMinutos');
        CarregadorConfiguracao.exigirPositivo(c.equipe.tempoCobrarContaMinutos, 'equipe.tempoCobrarContaMinutos');

        CarregadorConfiguracao.exigirPositivo(c.clientes.taxaChegadaPorHora, 'clientes.taxaChegadaPorHora');
        CarregadorConfiguracao.exigirPositivo(c.clientes.tempoDecisaoMinimoMinutos, 'clientes.tempoDecisaoMinimoMinutos');
        CarregadorConfiguracao.exigirPositivo(c.clientes.tempoDecisaoMaximoMinutos, 'clientes.tempoDecisaoMaximoMinutos');
        CarregadorConfiguracao.exigirPositivo(c.clientes.intervaloTentativaGarcomMinutos, 'clientes.intervaloTentativaGarcomMinutos');
        CarregadorConfiguracao.exigirInteiro(c.clientes.maxTentativasPedidoAntesDesistir, 'clientes.maxTentativasPedidoAntesDesistir', 1);
        CarregadorConfiguracao.exigirInteiro(c.clientes.maxTentativasContaAntesIrritar, 'clientes.maxTentativasContaAntesIrritar', 1);
        CarregadorConfiguracao.exigirPositivo(c.clientes.tempoConsumoMinimoMinutos, 'clientes.tempoConsumoMinimoMinutos');
        CarregadorConfiguracao.exigirPositivo(c.clientes.tempoConsumoMaximoMinutos, 'clientes.tempoConsumoMaximoMinutos');

        if (c.clientes.tempoDecisaoMinimoMinutos > c.clientes.tempoDecisaoMaximoMinutos) {
            throw new Error('O tempo mínimo de decisão não pode ser maior que o máximo.');
        }
        if (c.clientes.tempoConsumoMinimoMinutos > c.clientes.tempoConsumoMaximoMinutos) {
            throw new Error('O tempo mínimo de consumo não pode ser maior que o máximo.');
        }

        // Estações
        if (!Array.isArray(c.cozinha.estacoes) || c.cozinha.estacoes.length != 4) {
            throw new Error('A cozinha precisa ter exatamente 4 estações.');
        }

        let idsDasEstacoes: string[] = [];

        for (let i = 0; i < c.cozinha.estacoes.length; i++) {
            let estacao = c.cozinha.estacoes[i];

            if (!estacao.id || !estacao.nome) {
                throw new Error(`A estação número ${i + 1} precisa de id e nome.`);
            }
            if (idsDasEstacoes.includes(estacao.id)) {
                throw new Error(`O id de estação "${estacao.id}" está repetido.`);
            }
            CarregadorConfiguracao.exigirInteiro(estacao.vagas, `vagas da estação ${estacao.id}`, 1);

            idsDasEstacoes.push(estacao.id);
        }


        // Cardápio
        if (!Array.isArray(c.cardapio) || c.cardapio.length == 0) {
            throw new Error('O cardápio precisa ter pelo menos 1 prato.');
        }

        let somaDasProbabilidades = 0;

        for (let i = 0; i < c.cardapio.length; i++) {
            let prato = c.cardapio[i];

            if (!prato.id) {
                throw new Error(`O prato número ${i + 1} precisa de um id.`);
            }
            if (typeof prato.probabilidade !== 'number' || prato.probabilidade < 0 || prato.probabilidade > 1) {
                throw new Error(`A probabilidade do prato "${prato.id}" deve estar entre 0 e 1.`);
            }
            if (!Array.isArray(prato.etapas) || prato.etapas.length == 0) {
                throw new Error(`O prato "${prato.id}" precisa de pelo menos uma etapa.`);
            }

            for (let j = 0; j < prato.etapas.length; j++) {
                let etapa = prato.etapas[j];

                if (!idsDasEstacoes.includes(etapa.estacaoId)) {
                    throw new Error(`O prato "${prato.id}" usa a estação "${etapa.estacaoId}", que não existe na cozinha.`);
                }
                CarregadorConfiguracao.exigirPositivo(etapa.duracaoMinutos, `duração de uma etapa do prato ${prato.id}`);
            }

            somaDasProbabilidades += prato.probabilidade;
        }

        if (Math.abs(somaDasProbabilidades - 1) > 0.0001) {
            throw new Error(`As probabilidades do cardápio precisam somar 1 (soma atual: ${somaDasProbabilidades}).`);
        }
    }

    private static exigirPositivo(valor: number, nome: string): void {
        if (typeof valor !== 'number' || isNaN(valor) || valor <= 0) {
            throw new Error(`"${nome}" precisa ser um número maior que zero.`);
        }
    }

    private static exigirInteiro(valor: number, nome: string, minimo: number, maximo: number = Infinity): void {
        if (!Number.isInteger(valor) || valor < minimo || valor > maximo) {
            const faixa = maximo === Infinity
                ? `maior ou igual a ${minimo}`
                : `entre ${minimo} e ${maximo}`;
            throw new Error(`"${nome}" precisa ser um número inteiro ${faixa}.`);
        }
    }
}
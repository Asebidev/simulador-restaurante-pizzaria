// Formato do arquivo configuracao.json (tudo em minutos).

export interface EstacaoConfig {
    id: string;
    nome: string;
    vagas: number;
}

export interface EtapaConfig {
    estacaoId: string;
    duracaoMinutos: number;
}

export interface PratoConfig {
    id: string;
    nome: string;
    probabilidade: number;
    etapas: EtapaConfig[];
}

export interface Configuracao {
    // Semente do gerador aleatório (opcional; sem ela o Simulador usa 12345).
    semente?: number;
    tempoSimulacaoMinutos: number;
    salao: {
        quantidadeMesas: number;
    };
    equipe: {
        quantidadeGarcons: number;
        tempoAnotarPedidoMinutos: number;
        tempoLevarPratoMinutos: number;
        tempoCobrarContaMinutos: number;
    };
    clientes: {
        taxaChegadaPorHora: number;
        tempoDecisaoMinimoMinutos: number;
        tempoDecisaoMaximoMinutos: number;
        intervaloTentativaGarcomMinutos: number;
        maxTentativasPedidoAntesDesistir: number;
        maxTentativasContaAntesIrritar: number;
        tempoConsumoMinimoMinutos: number;
        tempoConsumoMaximoMinutos: number;
    };
    cozinha: {
        estacoes: EstacaoConfig[];
    };
    cardapio: PratoConfig[];
}
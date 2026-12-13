// Foto do restaurante em um instante: só dados simples (sem referência ao domínio).
// A tela desenha a partir disto e nunca consegue alterar o Core.

export interface PratoSnapshot {
    id: string;
    nome: string;
}

export interface ClienteSnapshot {
    id: number;
    estado: string;          // nome do EstadoCliente, ex.: "comendo"
    tentativas: number;
    irritado: boolean;
    desistiu: boolean;
    prato: PratoSnapshot | null;
}

export interface MesaSnapshot {
    numero: number;
    livre: boolean;
    cliente: ClienteSnapshot | null;
}

export type TarefaGarcom = 'anotando' | 'levando' | 'cobrando';

export interface GarcomSnapshot {
    id: number;
    livre: boolean;
    tarefa: TarefaGarcom | null;
    mesa: number | null;     // número da mesa de destino
    inicio: number;          // quando a tarefa começou (minutos simulados)
    duracao: number;         // quanto ela dura
    prato: PratoSnapshot | null;
}

export interface VagaSnapshot {
    prato: PratoSnapshot;
    inicio: number;
    duracao: number;
}

export interface EstacaoSnapshot {
    id: string;
    nome: string;
    capacidade: number;
    ocupadas: VagaSnapshot[];
    fila: PratoSnapshot[];
}

// Algo que aconteceu desde a última foto e que a tela quer animar.
export interface Ocorrencia {
    tipo: 'perdido' | 'desistiu' | 'saiu';
    clienteId: number | null;
    irritado: boolean;
}

export interface SnapshotRestaurante {
    instante: number;
    tempoSimulacao: number;
    terminou: boolean;
    mesas: MesaSnapshot[];
    garcons: GarcomSnapshot[];
    estacoes: EstacaoSnapshot[];
    bancada: PratoSnapshot[];
    ocorrencias: Ocorrencia[];
    ultimosEventos: string[];
}

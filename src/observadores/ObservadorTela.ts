import { IObservadorSimulacao } from '../contratos/IObservadorSimulacao';
import { Simulador } from '../motor/Simulador';
import { Evento } from '../eventos/Evento';
import { ChegadaCliente } from '../eventos/ChegadaCliente';
import { ClienteTentaChamarGarcomParaPedido } from '../eventos/ClienteTentaChamarGarcomParaPedido';
import { ClienteTentaChamarGarcomParaConta } from '../eventos/ClienteTentaChamarGarcomParaConta';
import { ClienteTerminaDeComer } from '../eventos/ClienteTerminaDeComer';
import { GarcomFinalizaAnotacaoPedido } from '../eventos/GarcomFinalizaAnotacaoPedido';
import { GarcomFinalizaCobranca } from '../eventos/GarcomFinalizaCobranca';
import { GarcomLevaPratoParaMesa } from '../eventos/GarcomLevaPratoParaMesa';
import { FimPreparoNaEstacao } from '../eventos/FimPreparoNaEstacao';
import { Prato } from '../dominio/Prato';
import { Pedido } from '../dominio/Pedido';
import { EstadoCliente } from '../dominio/estados/EstadoCliente';
import {
    SnapshotRestaurante, PratoSnapshot, MesaSnapshot, GarcomSnapshot, EstacaoSnapshot,
    Ocorrencia, ClienteSnapshot
} from './SnapshotRestaurante';

// Observer da interface gráfica. Ele só LÊ o Core (getters e eventos agendados) e entrega
// fotos (SnapshotRestaurante) com dados simples. Não usa document nem window.
export class ObservadorTela implements IObservadorSimulacao {
    private static readonly MAXIMO_LOG = 40;

    private ocorrencias: Ocorrencia[] = [];
    private log: string[] = [];
    private perdidosVistos: number = 0;

    constructor(private simulador: Simulador) {}

    public aoOcorrerEvento(evento: Evento, instante: number): void {
        this.registrarNoLog(evento, instante);

        const restaurante = this.simulador.getRestaurante();

        if (evento instanceof ChegadaCliente) {
            const perdidos = restaurante.getClientesPerdidosPorFaltaDeMesa();
            if (perdidos > this.perdidosVistos) {
                this.perdidosVistos = perdidos;
                this.ocorrencias.push({ tipo: 'perdido', clienteId: null, irritado: false });
            }
        } else if (evento instanceof ClienteTentaChamarGarcomParaPedido) {
            if (evento.cliente.desistiu) {
                this.ocorrencias.push({ tipo: 'desistiu', clienteId: evento.cliente.id, irritado: false });
            }
        } else if (evento instanceof GarcomFinalizaCobranca) {
            this.ocorrencias.push({
                tipo: 'saiu', clienteId: evento.pedido.cliente.id, irritado: evento.pedido.cliente.ficouIrritado
            });
        }
    }

    public aoFinalizarSimulacao(instante: number): void {
        this.log.push(`${ObservadorTela.formatarHora(instante)} FimDaSimulacao`);
    }

    // Monta a foto do restaurante agora. As ocorrências (saídas, perdas) só aparecem uma vez.
    public capturar(instante: number): SnapshotRestaurante {
        const restaurante = this.simulador.getRestaurante();
        const config = this.simulador.getConfiguracao();
        const pendentes = this.simulador.getEventosPendentes();

        const pratoDoCliente = this.descobrirPratosDosClientes(pendentes);

        const mesas: MesaSnapshot[] = restaurante.getMesas().map(m => {
            const c = m.getCliente();
            let cliente: ClienteSnapshot | null = null;
            if (c !== null) {
                const p = pratoDoCliente.get(c.id);
                cliente = {
                    id: c.id,
                    estado: EstadoCliente[c.getEstado()],
                    tentativas: c.getTentativas(),
                    irritado: c.ficouIrritado,
                    desistiu: c.desistiu,
                    prato: p ? ObservadorTela.fotoDoPrato(p) : null
                };
            }
            return { numero: m.numero, livre: m.estaLivre(), cliente };
        });

        const garcons: GarcomSnapshot[] = restaurante.getGarcons().map(g => {
            const foto: GarcomSnapshot = {
                id: g.id, livre: g.estaLivre(), tarefa: null, mesa: null, inicio: 0, duracao: 0, prato: null
            };
            // Cada garçom ocupado tem um evento agendado que diz o que ele está fazendo.
            for (const ev of pendentes) {
                if (ev instanceof GarcomFinalizaAnotacaoPedido && ev.garcom === g) {
                    foto.tarefa = 'anotando';
                    foto.mesa = ev.mesa.numero;
                    foto.duracao = config.equipe.tempoAnotarPedidoMinutos;
                    foto.inicio = ev.getTempoEvento() - foto.duracao;
                } else if (ev instanceof GarcomFinalizaCobranca && ev.garcom === g) {
                    foto.tarefa = 'cobrando';
                    foto.mesa = ev.pedido.mesa.numero;
                    foto.duracao = config.equipe.tempoCobrarContaMinutos;
                    foto.inicio = ev.getTempoEvento() - foto.duracao;
                } else if (ev instanceof GarcomLevaPratoParaMesa && ev.garcom === g) {
                    foto.tarefa = 'levando';
                    foto.mesa = ev.pedido.mesa.numero;
                    foto.duracao = config.equipe.tempoLevarPratoMinutos;
                    foto.inicio = ev.getTempoEvento() - foto.duracao;
                    foto.prato = ObservadorTela.fotoDoPrato(ev.pedido.prato);
                }
            }
            return foto;
        });

        const estacoes: EstacaoSnapshot[] = restaurante.getCozinha().getEstacoes().map(e => {
            const ocupadas = [];
            for (const ev of pendentes) {
                if (ev instanceof FimPreparoNaEstacao && ev.pedido.getEtapaAtual().estacaoId === e.id) {
                    const duracao = ev.pedido.getEtapaAtual().duracaoMinutos;
                    ocupadas.push({
                        prato: ObservadorTela.fotoDoPrato(ev.pedido.prato),
                        inicio: ev.getTempoEvento() - duracao,
                        duracao
                    });
                }
            }
            return {
                id: e.id,
                nome: e.nome,
                capacidade: e.capacidade,
                ocupadas,
                fila: e.getPedidosNaFila().map(p => ObservadorTela.fotoDoPrato(p.prato))
            };
        });

        const bancada = restaurante.getCozinha().getPratosNaBancada().map(p => ObservadorTela.fotoDoPrato(p.prato));

        const foto: SnapshotRestaurante = {
            instante,
            tempoSimulacao: config.tempoSimulacaoMinutos,
            terminou: this.simulador.terminou(),
            mesas, garcons, estacoes, bancada,
            ocorrencias: this.ocorrencias,
            ultimosEventos: this.log.slice(-10).reverse()
        };
        this.ocorrencias = [];
        return foto;
    }

    // O Cliente não guarda o prato; ele está no evento agendado ou no pedido (fila, bancada).
    private descobrirPratosDosClientes(pendentes: Evento[]): Map<number, Prato> {
        const mapa = new Map<number, Prato>();
        const guardarPedido = (p: Pedido) => mapa.set(p.cliente.id, p.prato);

        for (const ev of pendentes) {
            if (ev instanceof ClienteTentaChamarGarcomParaPedido || ev instanceof GarcomFinalizaAnotacaoPedido) {
                mapa.set(ev.cliente.id, ev.prato);
            } else if (ev instanceof ClienteTentaChamarGarcomParaConta || ev instanceof ClienteTerminaDeComer
                || ev instanceof GarcomFinalizaCobranca || ev instanceof GarcomLevaPratoParaMesa
                || ev instanceof FimPreparoNaEstacao) {
                guardarPedido(ev.pedido);
            }
        }

        const cozinha = this.simulador.getRestaurante().getCozinha();
        for (const estacao of cozinha.getEstacoes()) {
            estacao.getPedidosNaFila().forEach(guardarPedido);
        }
        cozinha.getPratosNaBancada().forEach(guardarPedido);

        return mapa;
    }

    private registrarNoLog(evento: Evento, instante: number): void {
        let texto = `${ObservadorTela.formatarHora(instante)} ${evento.constructor.name}`;
        if (evento instanceof ClienteTentaChamarGarcomParaPedido) {
            texto += ` #${evento.cliente.id}`;
        } else if (evento instanceof GarcomFinalizaAnotacaoPedido) {
            texto += ` #${evento.cliente.id}`;
        } else if ('pedido' in evento) {
            texto += ` #${(evento as { pedido: Pedido }).pedido.cliente.id}`;
        }
        this.log.push(texto);
        if (this.log.length > ObservadorTela.MAXIMO_LOG) {
            this.log.shift();
        }
    }

    private static fotoDoPrato(p: Prato): PratoSnapshot {
        return { id: p.id, nome: p.nome };
    }

    private static formatarHora(minutos: number): string {
        const m = Math.floor(minutos);
        return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    }
}

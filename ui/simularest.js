"use strict";
var SimulaRestNucleo = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // ui/src/nucleo.ts
  var nucleo_exports = {};
  __export(nucleo_exports, {
    criar: () => criar
  });

  // src/motor/MaquinaEventos.ts
  var MaquinaEventos = class {
    static {
      __name(this, "MaquinaEventos");
    }
    // Lista de eventos que ainda precisam ser executados.
    filaEventos = [];
    // Guarda o tempo atual da simulação.
    tempoAtual = 0;
    // Indica que a simulação foi encerrada e não aceita novos eventos.
    encerrada = false;
    // Adiciona um evento na fila, respeitando a ordem dos horários.
    adicionarEvento(evento) {
      if (this.encerrada) {
        throw new Error(
          `M\xE1quina encerrada: n\xE3o \xE9 poss\xEDvel agendar evento em ${evento.getTempoEvento()}.`
        );
      }
      if (evento.getTempoEvento() < this.tempoAtual) {
        throw new Error(
          `N\xE3o \xE9 poss\xEDvel agendar no passado: evento em ${evento.getTempoEvento()}, rel\xF3gio em ${this.tempoAtual}.`
        );
      }
      let posicao = this.filaEventos.length;
      for (let i = 0; i < this.filaEventos.length; i++) {
        if (this.filaEventos[i].getTempoEvento() > evento.getTempoEvento()) {
          posicao = i;
          break;
        }
      }
      this.filaEventos.splice(posicao, 0, evento);
    }
    processarProximoEvento() {
      const evento = this.filaEventos.shift();
      if (!evento) {
        return null;
      }
      this.tempoAtual = evento.getTempoEvento();
      evento.processarEvento();
      return evento;
    }
    processarEventos(aoProcessar) {
      let evento;
      while ((evento = this.processarProximoEvento()) !== null) {
        aoProcessar?.(evento, this.tempoAtual);
      }
    }
    encerrar() {
      this.encerrada = true;
    }
    isEncerrada() {
      return this.encerrada;
    }
    // Horário do próximo evento da fila (null se não há mais nenhum). Não executa nada.
    getTempoProximoEvento() {
      if (this.filaEventos.length == 0) {
        return null;
      }
      return this.filaEventos[0].getTempoEvento();
    }
    // Eventos que ainda vão acontecer, em ordem (cópia da lista, só para leitura).
    getEventosPendentes() {
      return this.filaEventos.slice();
    }
    // Retorna o tempo atual da simulação.
    getTempoAtual() {
      return this.tempoAtual;
    }
    // Informa quantos eventos ainda aguardam execução.
    getQuantidadePendentes() {
      return this.filaEventos.length;
    }
  };

  // src/motor/GeradorCongruencial.ts
  var GeradorCongruencial = class {
    static {
      __name(this, "GeradorCongruencial");
    }
    estado;
    // Define a semente inicial do gerador.
    constructor(semente) {
      if (!Number.isInteger(semente) || semente < 1 || semente > 2147483646) {
        throw new Error("Semente inv\xE1lida: use um inteiro de 1 a 2147483646.");
      }
      this.estado = semente;
    }
    // Avança o gerador e devolve o novo estado.
    avancar() {
      this.estado = this.estado * 16807 % 2147483647;
      return this.estado;
    }
    // Gera um número inteiro dentro do limite informado.
    proximoInteiro(limite) {
      if (!Number.isInteger(limite) || limite <= 0) {
        throw new Error("Limite inv\xE1lido: use um inteiro maior que zero.");
      }
      return this.avancar() % limite;
    }
    proximoInteiroEntre(min, max) {
      if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
        throw new Error(`Faixa inv\xE1lida: [${min}, ${max}]`);
      }
      return min + this.proximoInteiro(max - min + 1);
    }
    // O estado vai de 1 até 2147483646, então o resultado fica sempre entre 0 e 1 (sem tocar nos extremos).
    proximoDecimal() {
      return this.avancar() / 2147483647;
    }
    proximoDecimalEntre(min, max) {
      if (max < min) {
        throw new Error(`Faixa inv\xE1lida: [${min}, ${max}]`);
      }
      return min + this.proximoDecimal() * (max - min);
    }
  };

  // src/motor/ContextoSimulacao.ts
  var ContextoSimulacao = class {
    static {
      __name(this, "ContextoSimulacao");
    }
    proximoIdCliente = 1;
    proximoIdPedido = 1;
    configuracao;
    aleatorio;
    cardapio;
    constructor(configuracao, aleatorio, cardapio) {
      this.configuracao = configuracao;
      this.aleatorio = aleatorio;
      this.cardapio = cardapio;
    }
    // Ids únicos para clientes e pedidos.
    gerarIdCliente() {
      let id = this.proximoIdCliente;
      this.proximoIdCliente++;
      return id;
    }
    gerarIdPedido() {
      let id = this.proximoIdPedido;
      this.proximoIdPedido++;
      return id;
    }
    // Tempo até a próxima chegada (distribuição exponencial, média = 60 / taxa por hora).
    sortearIntervaloEntreChegadas() {
      let mediaEmMinutos = 60 / this.configuracao.clientes.taxaChegadaPorHora;
      let sorteio = this.aleatorio.proximoDecimal();
      return -Math.log(sorteio) * mediaEmMinutos;
    }
    // Tempo que o cliente leva lendo o cardápio.
    sortearTempoDecisao() {
      let c = this.configuracao.clientes;
      return this.aleatorio.proximoDecimalEntre(c.tempoDecisaoMinimoMinutos, c.tempoDecisaoMaximoMinutos);
    }
    // Semente própria de cada chegada, usada depois no sorteio do consumo.
    sortearSementeConsumo() {
      const sorteio = this.aleatorio.proximoInteiro(2147483646) + 1;
      return sorteio * 48271 % 2147483647;
    }
    // Tempo que o cliente leva comendo (sorteado na entrega, com o gerador do próprio cliente).
    sortearTempoConsumo(sementeConsumo) {
      let c = this.configuracao.clientes;
      return new GeradorCongruencial(sementeConsumo).proximoDecimalEntre(c.tempoConsumoMinimoMinutos, c.tempoConsumoMaximoMinutos);
    }
  };

  // src/eventos/Evento.ts
  var Evento = class {
    static {
      __name(this, "Evento");
    }
    // Guarda o momento em que o evento deve acontecer.
    tempoEvento;
    // Controla a execução e organização dos eventos.
    maquina;
    // Representa o restaurante onde o evento acontece.
    restaurante;
    // Configuração, gerador aleatório e cardápio.
    contexto;
    constructor(tempoEvento, maquina, restaurante, contexto) {
      this.tempoEvento = tempoEvento;
      this.maquina = maquina;
      this.restaurante = restaurante;
      this.contexto = contexto;
    }
    // Retorna o momento programado para o evento.
    getTempoEvento() {
      return this.tempoEvento;
    }
  };

  // src/dominio/estados/EstadoCliente.ts
  var EstadoCliente = /* @__PURE__ */ ((EstadoCliente2) => {
    EstadoCliente2[EstadoCliente2["decidindo"] = 0] = "decidindo";
    EstadoCliente2[EstadoCliente2["tentandoChamarGarcom"] = 1] = "tentandoChamarGarcom";
    EstadoCliente2[EstadoCliente2["pedindo"] = 2] = "pedindo";
    EstadoCliente2[EstadoCliente2["aguardandoComida"] = 3] = "aguardandoComida";
    EstadoCliente2[EstadoCliente2["comendo"] = 4] = "comendo";
    EstadoCliente2[EstadoCliente2["tentandoPedirConta"] = 5] = "tentandoPedirConta";
    EstadoCliente2[EstadoCliente2["pagando"] = 6] = "pagando";
    EstadoCliente2[EstadoCliente2["finalizado"] = 7] = "finalizado";
    return EstadoCliente2;
  })(EstadoCliente || {});

  // src/eventos/GarcomFinalizaCobranca.ts
  var GarcomFinalizaCobranca = class extends Evento {
    constructor(tempoEvento, maquina, restaurante, contexto, garcom, pedido) {
      super(tempoEvento, maquina, restaurante, contexto);
      this.garcom = garcom;
      this.pedido = pedido;
    }
    garcom;
    pedido;
    static {
      __name(this, "GarcomFinalizaCobranca");
    }
    processarEvento() {
      const agora = this.tempoEvento;
      this.pedido.cliente.mudarEstado(7 /* finalizado */);
      this.pedido.mesa.liberar();
      GarcomLevaPratoParaMesa.garcomTerminouTarefa(
        this.garcom,
        agora,
        this.maquina,
        this.restaurante,
        this.contexto
      );
    }
    // Tempo que o cliente ficou no restaurante (da chegada até a mesa ser liberada).
    getTempoDePermanencia() {
      return this.tempoEvento - this.pedido.cliente.instanteChegada;
    }
  };

  // src/eventos/ClienteTentaChamarGarcomParaConta.ts
  var ClienteTentaChamarGarcomParaConta = class _ClienteTentaChamarGarcomParaConta extends Evento {
    constructor(tempoEvento, maquina, restaurante, contexto, pedido) {
      super(tempoEvento, maquina, restaurante, contexto);
      this.pedido = pedido;
    }
    pedido;
    static {
      __name(this, "ClienteTentaChamarGarcomParaConta");
    }
    processarEvento() {
      const agora = this.tempoEvento;
      const config = this.contexto.configuracao;
      const cliente = this.pedido.cliente;
      const tentativas = cliente.incrementarTentativa();
      if (tentativas >= config.clientes.maxTentativasContaAntesIrritar) {
        cliente.ficouIrritado = true;
      }
      const garcom = this.restaurante.alocarGarcom(agora);
      if (garcom !== null) {
        cliente.mudarEstado(6 /* pagando */);
        this.maquina.adicionarEvento(new GarcomFinalizaCobranca(
          agora + config.equipe.tempoCobrarContaMinutos,
          this.maquina,
          this.restaurante,
          this.contexto,
          garcom,
          this.pedido
        ));
      } else {
        this.maquina.adicionarEvento(new _ClienteTentaChamarGarcomParaConta(
          agora + config.clientes.intervaloTentativaGarcomMinutos,
          this.maquina,
          this.restaurante,
          this.contexto,
          this.pedido
        ));
      }
    }
  };

  // src/eventos/ClienteTerminaDeComer.ts
  var ClienteTerminaDeComer = class extends Evento {
    constructor(tempoEvento, maquina, restaurante, contexto, pedido) {
      super(tempoEvento, maquina, restaurante, contexto);
      this.pedido = pedido;
    }
    pedido;
    static {
      __name(this, "ClienteTerminaDeComer");
    }
    processarEvento() {
      const agora = this.tempoEvento;
      this.pedido.cliente.mudarEstado(5 /* tentandoPedirConta */);
      this.pedido.cliente.zerarTentativas();
      this.maquina.adicionarEvento(new ClienteTentaChamarGarcomParaConta(
        agora,
        this.maquina,
        this.restaurante,
        this.contexto,
        this.pedido
      ));
    }
  };

  // src/eventos/GarcomLevaPratoParaMesa.ts
  var GarcomLevaPratoParaMesa = class _GarcomLevaPratoParaMesa extends Evento {
    constructor(tempoEvento, maquina, restaurante, contexto, garcom, pedido) {
      super(tempoEvento, maquina, restaurante, contexto);
      this.garcom = garcom;
      this.pedido = pedido;
    }
    garcom;
    pedido;
    static {
      __name(this, "GarcomLevaPratoParaMesa");
    }
    processarEvento() {
      const agora = this.tempoEvento;
      const cliente = this.pedido.cliente;
      cliente.mudarEstado(4 /* comendo */);
      const tempoComer = this.contexto.sortearTempoConsumo(cliente.sementeConsumo);
      this.maquina.adicionarEvento(new ClienteTerminaDeComer(
        agora + tempoComer,
        this.maquina,
        this.restaurante,
        this.contexto,
        this.pedido
      ));
      _GarcomLevaPratoParaMesa.garcomTerminouTarefa(
        this.garcom,
        agora,
        this.maquina,
        this.restaurante,
        this.contexto
      );
    }
    // Tempo que o cliente esperou pelo prato (do pedido anotado até a entrega na mesa).
    getEsperaPeloPrato() {
      return this.tempoEvento - this.pedido.instantePedido;
    }
    // Regra da comida quente. É chamada por todo evento em que o garçom termina uma tarefa
    // (anotar, entregar, cobrar): se há prato na bancada ele já assume a entrega,
    // senão fica livre. O garçom continua ocupado de uma tarefa para a outra.
    static garcomTerminouTarefa(garcom, agora, maquina, restaurante, contexto) {
      const cozinha = restaurante.getCozinha();
      if (cozinha.temPratoNaBancada()) {
        const pedido = cozinha.retirarPratoDaBancada(agora);
        _GarcomLevaPratoParaMesa.agendarEntrega(garcom, pedido, agora, maquina, restaurante, contexto);
      } else {
        restaurante.liberarGarcom(garcom, agora);
      }
    }
    // Chamada quando um prato acabou de chegar na bancada: se há garçom livre, ele leva na hora.
    // Se não há, o prato fica esperando (algum garçom vai pegar ao terminar a tarefa dele).
    static pratoChegouNaBancada(agora, maquina, restaurante, contexto) {
      const garcom = restaurante.alocarGarcom(agora);
      if (garcom == null) {
        return;
      }
      const pedido = restaurante.getCozinha().retirarPratoDaBancada(agora);
      _GarcomLevaPratoParaMesa.agendarEntrega(garcom, pedido, agora, maquina, restaurante, contexto);
    }
    static agendarEntrega(garcom, pedido, agora, maquina, restaurante, contexto) {
      const tempoLevar = contexto.configuracao.equipe.tempoLevarPratoMinutos;
      maquina.adicionarEvento(new _GarcomLevaPratoParaMesa(
        agora + tempoLevar,
        maquina,
        restaurante,
        contexto,
        garcom,
        pedido
      ));
    }
  };

  // src/eventos/FimPreparoNaEstacao.ts
  var FimPreparoNaEstacao = class _FimPreparoNaEstacao extends Evento {
    constructor(tempoEvento, maquina, restaurante, contexto, pedido) {
      super(tempoEvento, maquina, restaurante, contexto);
      this.pedido = pedido;
    }
    pedido;
    static {
      __name(this, "FimPreparoNaEstacao");
    }
    processarEvento() {
      const agora = this.tempoEvento;
      const cozinha = this.restaurante.getCozinha();
      const estacao = cozinha.getEstacao(this.pedido.getEtapaAtual().estacaoId);
      estacao.liberarVaga(agora);
      if (estacao.temPedidoNaFila()) {
        const proximo = estacao.retirarProximoDaFila(agora);
        estacao.ocuparVaga(agora);
        this.maquina.adicionarEvento(new _FimPreparoNaEstacao(
          agora + proximo.getEtapaAtual().duracaoMinutos,
          this.maquina,
          this.restaurante,
          this.contexto,
          proximo
        ));
      }
      if (this.pedido.temProximaEtapa()) {
        this.pedido.avancarEtapa();
        _FimPreparoNaEstacao.entrarNaEstacao(
          this.pedido,
          agora,
          this.maquina,
          this.restaurante,
          this.contexto
        );
      } else {
        cozinha.colocarPratoNaBancada(this.pedido, agora);
        GarcomLevaPratoParaMesa.pratoChegouNaBancada(
          agora,
          this.maquina,
          this.restaurante,
          this.contexto
        );
      }
    }
    // Coloca o pedido na estação da etapa atual dele: ocupa vaga e agenda o fim do preparo,
    // ou entra na fila se a estação estiver lotada. Serve para qualquer prato e qualquer etapa.
    static entrarNaEstacao(pedido, agora, maquina, restaurante, contexto) {
      const etapa = pedido.getEtapaAtual();
      const estacao = restaurante.getCozinha().getEstacao(etapa.estacaoId);
      if (estacao.temVagaLivre()) {
        estacao.ocuparVaga(agora);
        maquina.adicionarEvento(new _FimPreparoNaEstacao(
          agora + etapa.duracaoMinutos,
          maquina,
          restaurante,
          contexto,
          pedido
        ));
      } else {
        estacao.entrarNaFila(pedido, agora);
      }
    }
  };

  // src/dominio/Pedido.ts
  var Pedido = class {
    constructor(id, cliente, mesa, prato, instantePedido) {
      this.id = id;
      this.cliente = cliente;
      this.mesa = mesa;
      this.prato = prato;
      this.instantePedido = instantePedido;
    }
    id;
    cliente;
    mesa;
    prato;
    instantePedido;
    static {
      __name(this, "Pedido");
    }
    etapaAtualIndex = 0;
    instanteEntradaFila = 0;
    instantePratoPronto = 0;
    getEtapaAtual() {
      return this.prato.getEtapa(this.etapaAtualIndex);
    }
    temProximaEtapa() {
      return this.etapaAtualIndex + 1 < this.prato.getQuantidadeEtapas();
    }
    avancarEtapa() {
      if (!this.temProximaEtapa()) {
        throw new Error(`O pedido ${this.id} j\xE1 est\xE1 na \xFAltima etapa.`);
      }
      this.etapaAtualIndex++;
    }
    registrarEntradaNaFila(instanteAtual) {
      this.instanteEntradaFila = instanteAtual;
    }
    getInstanteEntradaFila() {
      return this.instanteEntradaFila;
    }
    registrarPratoPronto(instanteAtual) {
      this.instantePratoPronto = instanteAtual;
    }
    getInstantePratoPronto() {
      return this.instantePratoPronto;
    }
  };

  // src/eventos/GarcomFinalizaAnotacaoPedido.ts
  var GarcomFinalizaAnotacaoPedido = class extends Evento {
    constructor(tempoEvento, maquina, restaurante, contexto, garcom, cliente, mesa, prato) {
      super(tempoEvento, maquina, restaurante, contexto);
      this.garcom = garcom;
      this.cliente = cliente;
      this.mesa = mesa;
      this.prato = prato;
    }
    garcom;
    cliente;
    mesa;
    prato;
    static {
      __name(this, "GarcomFinalizaAnotacaoPedido");
    }
    processarEvento() {
      const agora = this.tempoEvento;
      const pedido = new Pedido(this.contexto.gerarIdPedido(), this.cliente, this.mesa, this.prato, agora);
      this.cliente.mudarEstado(3 /* aguardandoComida */);
      GarcomLevaPratoParaMesa.garcomTerminouTarefa(
        this.garcom,
        agora,
        this.maquina,
        this.restaurante,
        this.contexto
      );
      FimPreparoNaEstacao.entrarNaEstacao(pedido, agora, this.maquina, this.restaurante, this.contexto);
    }
  };

  // src/eventos/ClienteTentaChamarGarcomParaPedido.ts
  var ClienteTentaChamarGarcomParaPedido = class _ClienteTentaChamarGarcomParaPedido extends Evento {
    constructor(tempoEvento, maquina, restaurante, contexto, cliente, mesa, prato) {
      super(tempoEvento, maquina, restaurante, contexto);
      this.cliente = cliente;
      this.mesa = mesa;
      this.prato = prato;
    }
    cliente;
    mesa;
    prato;
    static {
      __name(this, "ClienteTentaChamarGarcomParaPedido");
    }
    processarEvento() {
      const agora = this.tempoEvento;
      const config = this.contexto.configuracao;
      if (this.cliente.getEstado() == 0 /* decidindo */) {
        this.cliente.mudarEstado(1 /* tentandoChamarGarcom */);
      }
      const garcom = this.restaurante.alocarGarcom(agora);
      if (garcom != null) {
        this.cliente.mudarEstado(2 /* pedindo */);
        this.maquina.adicionarEvento(new GarcomFinalizaAnotacaoPedido(
          agora + config.equipe.tempoAnotarPedidoMinutos,
          this.maquina,
          this.restaurante,
          this.contexto,
          garcom,
          this.cliente,
          this.mesa,
          this.prato
        ));
        return;
      }
      const tentativas = this.cliente.incrementarTentativa();
      const paciencia = config.clientes.maxTentativasPedidoAntesDesistir;
      if (tentativas >= paciencia) {
        this.cliente.desistiu = true;
        this.cliente.mudarEstado(7 /* finalizado */);
        this.mesa.liberar();
        this.restaurante.registrarDesistenciaPorFaltaDeGarcom();
        return;
      }
      this.maquina.adicionarEvento(new _ClienteTentaChamarGarcomParaPedido(
        agora + config.clientes.intervaloTentativaGarcomMinutos,
        this.maquina,
        this.restaurante,
        this.contexto,
        this.cliente,
        this.mesa,
        this.prato
      ));
    }
  };

  // src/dominio/Cliente.ts
  var Cliente = class {
    static {
      __name(this, "Cliente");
    }
    estado = 0 /* decidindo */;
    tentativas = 0;
    ficouIrritado = false;
    desistiu = false;
    id;
    instanteChegada;
    // Número que define o sorteio do tempo de consumo deste cliente.
    sementeConsumo;
    constructor(id, instanteChegada, sementeConsumo) {
      this.id = id;
      this.instanteChegada = instanteChegada;
      this.sementeConsumo = sementeConsumo;
    }
    getEstado() {
      return this.estado;
    }
    getTentativas() {
      return this.tentativas;
    }
    incrementarTentativa() {
      this.tentativas++;
      return this.tentativas;
    }
    zerarTentativas() {
      this.tentativas = 0;
    }
    // verificar se o cliente pode mudar de estado
    mudarEstado(novoEstado) {
      if (!this.podeMudarPara(novoEstado)) {
        throw new Error(`Transi\xE7\xE3o de estado inv\xE1lida: de ${this.estado} para ${novoEstado}`);
      }
      this.estado = novoEstado;
    }
    podeMudarPara(novoEstado) {
      if (this.estado == 0 /* decidindo */) {
        return novoEstado == 1 /* tentandoChamarGarcom */;
      }
      if (this.estado == 1 /* tentandoChamarGarcom */) {
        return novoEstado == 2 /* pedindo */ || novoEstado == 7 /* finalizado */;
      }
      if (this.estado == 2 /* pedindo */) {
        return novoEstado == 3 /* aguardandoComida */;
      }
      if (this.estado == 3 /* aguardandoComida */) {
        return novoEstado == 4 /* comendo */;
      }
      if (this.estado == 4 /* comendo */) {
        return novoEstado == 5 /* tentandoPedirConta */;
      }
      if (this.estado == 5 /* tentandoPedirConta */) {
        return novoEstado == 6 /* pagando */;
      }
      if (this.estado == 6 /* pagando */) {
        return novoEstado == 7 /* finalizado */;
      }
      return false;
    }
  };

  // src/eventos/ChegadaCliente.ts
  var ChegadaCliente = class _ChegadaCliente extends Evento {
    static {
      __name(this, "ChegadaCliente");
    }
    processarEvento() {
      const agora = this.tempoEvento;
      const mesa = this.restaurante.buscarMesaLivre();
      const prato = this.contexto.cardapio.sortearPrato(this.contexto.aleatorio);
      const tempoDecisao = this.contexto.sortearTempoDecisao();
      const sementeConsumo = this.contexto.sortearSementeConsumo();
      if (mesa == null) {
        this.restaurante.registrarClientePerdidoPorFaltaDeMesa();
      } else {
        const cliente = new Cliente(this.contexto.gerarIdCliente(), agora, sementeConsumo);
        mesa.ocupar(cliente);
        this.maquina.adicionarEvento(new ClienteTentaChamarGarcomParaPedido(
          agora + tempoDecisao,
          this.maquina,
          this.restaurante,
          this.contexto,
          cliente,
          mesa,
          prato
        ));
      }
      const proximaChegada = agora + this.contexto.sortearIntervaloEntreChegadas();
      if (proximaChegada < this.contexto.configuracao.tempoSimulacaoMinutos) {
        this.maquina.adicionarEvento(new _ChegadaCliente(
          proximaChegada,
          this.maquina,
          this.restaurante,
          this.contexto
        ));
      }
    }
  };

  // src/dominio/Restaurante.ts
  var Restaurante = class {
    constructor(salao, cozinha, garcons) {
      this.salao = salao;
      this.cozinha = cozinha;
      if (garcons.length == 0) {
        throw new Error("O restaurante precisa ter pelo menos 1 gar\xE7om.");
      }
      this.garcons = garcons.slice();
    }
    salao;
    cozinha;
    static {
      __name(this, "Restaurante");
    }
    garcons;
    clientesPerdidosPorFaltaDeMesa = 0;
    clientesDesistentesPorFaltaDeGarcom = 0;
    buscarMesaLivre() {
      return this.salao.buscarMesaLivre();
    }
    // Ocupa e devolve o primeiro garçom livre, ou null se não tiver nenhum livre ae né xD.
    alocarGarcom(instanteAtual) {
      for (let i = 0; i < this.garcons.length; i++) {
        if (this.garcons[i].estaLivre()) {
          this.garcons[i].ocupar(instanteAtual);
          return this.garcons[i];
        }
      }
      return null;
    }
    liberarGarcom(garcom, instanteAtual) {
      garcom.liberar(instanteAtual);
    }
    registrarClientePerdidoPorFaltaDeMesa() {
      this.clientesPerdidosPorFaltaDeMesa++;
    }
    registrarDesistenciaPorFaltaDeGarcom() {
      this.clientesDesistentesPorFaltaDeGarcom++;
    }
    getClientesPerdidosPorFaltaDeMesa() {
      return this.clientesPerdidosPorFaltaDeMesa;
    }
    getClientesDesistentesPorFaltaDeGarcom() {
      return this.clientesDesistentesPorFaltaDeGarcom;
    }
    getMesas() {
      return this.salao.getMesas();
    }
    getCozinha() {
      return this.cozinha;
    }
    getGarcons() {
      return this.garcons.slice();
    }
  };

  // src/dominio/Mesa.ts
  var Mesa = class {
    constructor(numero) {
      this.numero = numero;
    }
    numero;
    static {
      __name(this, "Mesa");
    }
    estado = 0 /* livre */;
    cliente = null;
    estaLivre() {
      return this.estado == 0 /* livre */;
    }
    getCliente() {
      return this.cliente;
    }
    ocupar(cliente) {
      if (!this.estaLivre()) {
        throw new Error(`A mesa ${this.numero} j\xE1 est\xE1 ocupada.`);
      }
      this.estado = 1 /* ocupada */;
      this.cliente = cliente;
    }
    liberar() {
      if (this.estaLivre()) {
        throw new Error(`A mesa ${this.numero} j\xE1 est\xE1 livre.`);
      }
      this.estado = 0 /* livre */;
      this.cliente = null;
    }
  };

  // src/dominio/Salao.ts
  var Salao = class {
    static {
      __name(this, "Salao");
    }
    mesas = [];
    constructor(quantidadeMesas) {
      if (quantidadeMesas <= 0) {
        throw new Error("O sal\xE3o precisa ter pelo menos 1 mesa.");
      }
      for (let i = 1; i <= quantidadeMesas; i++) {
        this.mesas.push(new Mesa(i));
      }
    }
    buscarMesaLivre() {
      for (let i = 0; i < this.mesas.length; i++) {
        if (this.mesas[i].estaLivre()) {
          return this.mesas[i];
        }
      }
      return null;
    }
    // Cópia da lista: quem está fora não consegue mexer nas mesas do salão.
    getMesas() {
      return this.mesas.slice();
    }
    getQuantidadeMesas() {
      return this.mesas.length;
    }
  };

  // src/dominio/Cozinha.ts
  var Cozinha = class _Cozinha {
    static {
      __name(this, "Cozinha");
    }
    static QUANTIDADE_DE_ESTACOES = 4;
    estacoes;
    pratosProntos = [];
    tempoTotalDeEsperaNaBancada = 0;
    quantidadeDePratosRetiradosDaBancada = 0;
    constructor(estacoes) {
      if (estacoes.length != _Cozinha.QUANTIDADE_DE_ESTACOES) {
        throw new Error(`A cozinha precisa ter exatamente ${_Cozinha.QUANTIDADE_DE_ESTACOES} esta\xE7\xF5es.`);
      }
      this.estacoes = estacoes.slice();
    }
    getEstacao(id) {
      for (let i = 0; i < this.estacoes.length; i++) {
        if (this.estacoes[i].id == id) {
          return this.estacoes[i];
        }
      }
      throw new Error(`A cozinha n\xE3o tem a esta\xE7\xE3o ${id}.`);
    }
    getEstacoes() {
      return this.estacoes.slice();
    }
    colocarPratoNaBancada(pedido, instanteAtual) {
      pedido.registrarPratoPronto(instanteAtual);
      this.pratosProntos.push(pedido);
    }
    // Pratos prontos esperando garçom, do mais antigo para o mais novo (cópia da lista).
    getPratosNaBancada() {
      return this.pratosProntos.slice();
    }
    temPratoNaBancada() {
      return this.pratosProntos.length > 0;
    }
    retirarPratoDaBancada(instanteAtual) {
      const pedido = this.pratosProntos.shift();
      if (pedido == void 0) {
        throw new Error("N\xE3o h\xE1 prato pronto na bancada.");
      }
      this.tempoTotalDeEsperaNaBancada += instanteAtual - pedido.getInstantePratoPronto();
      this.quantidadeDePratosRetiradosDaBancada++;
      return pedido;
    }
    getTempoMedioEsperaNaBancada() {
      if (this.quantidadeDePratosRetiradosDaBancada == 0) {
        return 0;
      }
      return this.tempoTotalDeEsperaNaBancada / this.quantidadeDePratosRetiradosDaBancada;
    }
  };

  // src/dominio/Estacao.ts
  var Estacao = class {
    constructor(id, nome, capacidade) {
      this.id = id;
      this.nome = nome;
      this.capacidade = capacidade;
      if (capacidade <= 0) {
        throw new Error(`A esta\xE7\xE3o ${id} precisa ter pelo menos 1 vaga.`);
      }
    }
    id;
    nome;
    capacidade;
    static {
      __name(this, "Estacao");
    }
    vagasOcupadas = 0;
    fila = [];
    tamanhoMaximoFila = 0;
    tempoTotalEmFila = 0;
    quantidadeDePratosAtendidos = 0;
    tempoTotalDeVagasOcupadas = 0;
    instanteUltimaMudanca = 0;
    temVagaLivre() {
      return this.vagasOcupadas < this.capacidade;
    }
    ocuparVaga(instanteAtual) {
      if (!this.temVagaLivre()) {
        throw new Error(`A esta\xE7\xE3o ${this.id} est\xE1 lotada.`);
      }
      this.acumularOcupacao(instanteAtual);
      this.vagasOcupadas++;
      this.quantidadeDePratosAtendidos++;
    }
    liberarVaga(instanteAtual) {
      if (this.vagasOcupadas == 0) {
        throw new Error(`A esta\xE7\xE3o ${this.id} n\xE3o tem vaga ocupada para liberar.`);
      }
      this.acumularOcupacao(instanteAtual);
      this.vagasOcupadas--;
    }
    entrarNaFila(pedido, instanteAtual) {
      pedido.registrarEntradaNaFila(instanteAtual);
      this.fila.push(pedido);
      if (this.fila.length > this.tamanhoMaximoFila) {
        this.tamanhoMaximoFila = this.fila.length;
      }
    }
    temPedidoNaFila() {
      return this.fila.length > 0;
    }
    retirarProximoDaFila(instanteAtual) {
      const pedido = this.fila.shift();
      if (pedido == void 0) {
        throw new Error(`A fila da esta\xE7\xE3o ${this.id} est\xE1 vazia.`);
      }
      this.tempoTotalEmFila += instanteAtual - pedido.getInstanteEntradaFila();
      return pedido;
    }
    // Pedidos esperando vaga, na ordem FIFO (cópia da lista).
    getPedidosNaFila() {
      return this.fila.slice();
    }
    getTamanhoFila() {
      return this.fila.length;
    }
    getVagasOcupadas() {
      return this.vagasOcupadas;
    }
    getTamanhoMaximoFila() {
      return this.tamanhoMaximoFila;
    }
    getTempoMedioEmFila() {
      if (this.quantidadeDePratosAtendidos == 0) {
        return 0;
      }
      return this.tempoTotalEmFila / this.quantidadeDePratosAtendidos;
    }
    getTaxaOcupacao(instanteFinal) {
      if (instanteFinal <= 0) {
        return 0;
      }
      const tempoOcupado = this.tempoTotalDeVagasOcupadas + this.vagasOcupadas * (instanteFinal - this.instanteUltimaMudanca);
      return tempoOcupado / (this.capacidade * instanteFinal);
    }
    acumularOcupacao(instanteAtual) {
      this.tempoTotalDeVagasOcupadas += this.vagasOcupadas * (instanteAtual - this.instanteUltimaMudanca);
      this.instanteUltimaMudanca = instanteAtual;
    }
  };

  // src/dominio/Garcom.ts
  var Garcom = class {
    constructor(id) {
      this.id = id;
    }
    id;
    static {
      __name(this, "Garcom");
    }
    livre = true;
    inicioTarefa = 0;
    tempoTotalOcupado = 0;
    estaLivre() {
      return this.livre;
    }
    ocupar(instanteAtual) {
      if (!this.livre) {
        throw new Error(`Gar\xE7om ${this.id} j\xE1 est\xE1 ocupado.`);
      }
      this.livre = false;
      this.inicioTarefa = instanteAtual;
    }
    liberar(instanteAtual) {
      if (this.livre) {
        throw new Error(`Gar\xE7om ${this.id} j\xE1 est\xE1 livre.`);
      }
      this.tempoTotalOcupado += instanteAtual - this.inicioTarefa;
      this.livre = true;
    }
    getTempoTotalOcupado() {
      return this.tempoTotalOcupado;
    }
    // Tempo ocupado até um instante, contando a tarefa que ainda está em andamento.
    getTempoOcupadoAte(instanteAtual) {
      if (this.livre) {
        return this.tempoTotalOcupado;
      }
      return this.tempoTotalOcupado + (instanteAtual - this.inicioTarefa);
    }
  };

  // src/dominio/Cardapio.ts
  var Cardapio = class _Cardapio {
    static {
      __name(this, "Cardapio");
    }
    static RESOLUCAO_SORTEIO = 1e4;
    pratos;
    constructor(pratos) {
      if (pratos.length == 0) {
        throw new Error("O card\xE1pio precisa ter pelo menos um prato.");
      }
      this.pratos = pratos.slice();
    }
    sortearPrato(gerador) {
      const valor = gerador.proximoInteiro(_Cardapio.RESOLUCAO_SORTEIO) / _Cardapio.RESOLUCAO_SORTEIO;
      let acumulado = 0;
      for (const prato of this.pratos) {
        acumulado += prato.probabilidade;
        if (valor < acumulado) {
          return prato;
        }
      }
      return this.pratos[this.pratos.length - 1];
    }
    getPratos() {
      return this.pratos.slice();
    }
  };

  // src/dominio/Prato.ts
  var Prato = class {
    constructor(id, nome, probabilidade, etapas) {
      this.id = id;
      this.nome = nome;
      this.probabilidade = probabilidade;
      if (probabilidade < 0 || probabilidade > 1) {
        throw new Error(`A probabilidade do prato ${id} deve estar entre 0 e 1.`);
      }
      if (etapas.length == 0) {
        throw new Error(`O prato ${id} precisa de pelo menos uma etapa de preparo.`);
      }
      this.etapas = etapas.slice();
    }
    id;
    nome;
    probabilidade;
    static {
      __name(this, "Prato");
    }
    etapas;
    getQuantidadeEtapas() {
      return this.etapas.length;
    }
    getEtapa(indice) {
      if (indice < 0 || indice >= this.etapas.length) {
        throw new Error(`O prato ${this.id} n\xE3o tem etapa no \xEDndice ${indice}.`);
      }
      return this.etapas[indice];
    }
  };

  // src/dominio/EtapaPreparo.ts
  var EtapaPreparo = class {
    constructor(estacaoId, duracaoMinutos) {
      this.estacaoId = estacaoId;
      this.duracaoMinutos = duracaoMinutos;
      if (estacaoId == "") {
        throw new Error("A etapa precisa de uma esta\xE7\xE3o.");
      }
      if (duracaoMinutos <= 0) {
        throw new Error("A dura\xE7\xE3o da etapa deve ser maior que zero.");
      }
    }
    estacaoId;
    duracaoMinutos;
    static {
      __name(this, "EtapaPreparo");
    }
  };

  // src/motor/Simulador.ts
  var Simulador = class _Simulador {
    static {
      __name(this, "Simulador");
    }
    static SEMENTE_PADRAO = 12345;
    maquina;
    restaurante;
    contexto;
    observadores = [];
    iniciada = false;
    finalizada = false;
    semente;
    // A semente vem, nesta ordem: do parâmetro, do JSON ou do valor padrão.
    constructor(configuracao, semente) {
      this.semente = semente ?? configuracao.semente ?? _Simulador.SEMENTE_PADRAO;
      this.maquina = new MaquinaEventos();
      this.restaurante = this.montarRestaurante(configuracao);
      let aleatorio = new GeradorCongruencial(this.semente);
      let cardapio = this.montarCardapio(configuracao);
      this.contexto = new ContextoSimulacao(configuracao, aleatorio, cardapio);
    }
    // Quem quiser acompanhar a simulação (métricas, tela, log) entra por aqui.
    adicionarObservador(observador) {
      this.observadores.push(observador);
    }
    // Agenda a primeira chegada. As próximas são agendadas pela própria ChegadaCliente.
    // Pode ser chamado mais de uma vez: só a primeira tem efeito.
    iniciar() {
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
    avancarAte(instante) {
      this.iniciar();
      let proximo = this.maquina.getTempoProximoEvento();
      while (proximo !== null && proximo <= instante) {
        let evento = this.maquina.processarProximoEvento();
        if (evento !== null) {
          this.avisarEventoOcorrido(evento);
        }
        proximo = this.maquina.getTempoProximoEvento();
      }
      if (proximo === null) {
        this.finalizar();
      }
    }
    // Roda até a fila de eventos esvaziar.
    executar() {
      this.avancarAte(Infinity);
    }
    terminou() {
      return this.finalizada;
    }
    getTempoAtual() {
      return this.maquina.getTempoAtual();
    }
    // Eventos agendados (cópia, só para leitura). A tela usa para saber o que cada garçom está fazendo.
    getEventosPendentes() {
      return this.maquina.getEventosPendentes();
    }
    getRestaurante() {
      return this.restaurante;
    }
    getConfiguracao() {
      return this.contexto.configuracao;
    }
    finalizar() {
      if (this.finalizada) {
        return;
      }
      this.finalizada = true;
      this.maquina.encerrar();
      this.avisarFimDaSimulacao();
    }
    avisarEventoOcorrido(evento) {
      for (let i = 0; i < this.observadores.length; i++) {
        this.observadores[i].aoOcorrerEvento(evento, this.maquina.getTempoAtual());
      }
    }
    avisarFimDaSimulacao() {
      for (let i = 0; i < this.observadores.length; i++) {
        this.observadores[i].aoFinalizarSimulacao(this.maquina.getTempoAtual());
      }
    }
    montarRestaurante(configuracao) {
      let salao = new Salao(configuracao.salao.quantidadeMesas);
      let estacoes = [];
      for (let i = 0; i < configuracao.cozinha.estacoes.length; i++) {
        let e = configuracao.cozinha.estacoes[i];
        estacoes.push(new Estacao(e.id, e.nome, e.vagas));
      }
      let cozinha = new Cozinha(estacoes);
      let garcons = [];
      for (let i = 1; i <= configuracao.equipe.quantidadeGarcons; i++) {
        garcons.push(new Garcom(i));
      }
      return new Restaurante(salao, cozinha, garcons);
    }
    montarCardapio(configuracao) {
      let pratos = [];
      for (let i = 0; i < configuracao.cardapio.length; i++) {
        let p = configuracao.cardapio[i];
        let etapas = [];
        for (let j = 0; j < p.etapas.length; j++) {
          etapas.push(new EtapaPreparo(p.etapas[j].estacaoId, p.etapas[j].duracaoMinutos));
        }
        pratos.push(new Prato(p.id, p.nome, p.probabilidade, etapas));
      }
      return new Cardapio(pratos);
    }
  };

  // ui/src/fs-vazio.ts
  function readFileSync() {
    throw new Error("Ler arquivos do disco n\xE3o \xE9 poss\xEDvel no navegador.");
  }
  __name(readFileSync, "readFileSync");

  // src/config/CarregadorConfiguracao.ts
  var CarregadorConfiguracao = class _CarregadorConfiguracao {
    static {
      __name(this, "CarregadorConfiguracao");
    }
    static carregar(caminho) {
      let texto = "";
      try {
        texto = readFileSync(caminho, "utf-8");
      } catch {
        throw new Error(`N\xE3o consegui abrir o arquivo "${caminho}".`);
      }
      texto = texto.replace(/^\uFEFF/, "");
      let configuracao;
      try {
        configuracao = JSON.parse(texto);
      } catch {
        throw new Error(`O arquivo "${caminho}" n\xE3o \xE9 um JSON v\xE1lido.`);
      }
      _CarregadorConfiguracao.validar(configuracao);
      return configuracao;
    }
    static validar(c) {
      if (!c.salao || !c.equipe || !c.clientes || !c.cozinha || !c.cardapio) {
        throw new Error("Faltam se\xE7\xF5es no JSON: salao, equipe, clientes, cozinha e cardapio s\xE3o obrigat\xF3rias.");
      }
      _CarregadorConfiguracao.exigirInteiro(c.semente, "semente", 1, 2147483646);
      _CarregadorConfiguracao.exigirPositivo(c.tempoSimulacaoMinutos, "tempoSimulacaoMinutos");
      _CarregadorConfiguracao.exigirInteiro(c.salao.quantidadeMesas, "salao.quantidadeMesas", 1);
      _CarregadorConfiguracao.exigirInteiro(c.equipe.quantidadeGarcons, "equipe.quantidadeGarcons", 1);
      _CarregadorConfiguracao.exigirPositivo(c.equipe.tempoAnotarPedidoMinutos, "equipe.tempoAnotarPedidoMinutos");
      _CarregadorConfiguracao.exigirPositivo(c.equipe.tempoLevarPratoMinutos, "equipe.tempoLevarPratoMinutos");
      _CarregadorConfiguracao.exigirPositivo(c.equipe.tempoCobrarContaMinutos, "equipe.tempoCobrarContaMinutos");
      _CarregadorConfiguracao.exigirPositivo(c.clientes.taxaChegadaPorHora, "clientes.taxaChegadaPorHora");
      _CarregadorConfiguracao.exigirPositivo(c.clientes.tempoDecisaoMinimoMinutos, "clientes.tempoDecisaoMinimoMinutos");
      _CarregadorConfiguracao.exigirPositivo(c.clientes.tempoDecisaoMaximoMinutos, "clientes.tempoDecisaoMaximoMinutos");
      _CarregadorConfiguracao.exigirPositivo(c.clientes.intervaloTentativaGarcomMinutos, "clientes.intervaloTentativaGarcomMinutos");
      _CarregadorConfiguracao.exigirInteiro(c.clientes.maxTentativasPedidoAntesDesistir, "clientes.maxTentativasPedidoAntesDesistir", 1);
      _CarregadorConfiguracao.exigirInteiro(c.clientes.maxTentativasContaAntesIrritar, "clientes.maxTentativasContaAntesIrritar", 1);
      _CarregadorConfiguracao.exigirPositivo(c.clientes.tempoConsumoMinimoMinutos, "clientes.tempoConsumoMinimoMinutos");
      _CarregadorConfiguracao.exigirPositivo(c.clientes.tempoConsumoMaximoMinutos, "clientes.tempoConsumoMaximoMinutos");
      if (c.clientes.tempoDecisaoMinimoMinutos > c.clientes.tempoDecisaoMaximoMinutos) {
        throw new Error("O tempo m\xEDnimo de decis\xE3o n\xE3o pode ser maior que o m\xE1ximo.");
      }
      if (c.clientes.tempoConsumoMinimoMinutos > c.clientes.tempoConsumoMaximoMinutos) {
        throw new Error("O tempo m\xEDnimo de consumo n\xE3o pode ser maior que o m\xE1ximo.");
      }
      if (!Array.isArray(c.cozinha.estacoes) || c.cozinha.estacoes.length != 4) {
        throw new Error("A cozinha precisa ter exatamente 4 esta\xE7\xF5es.");
      }
      let idsDasEstacoes = [];
      for (let i = 0; i < c.cozinha.estacoes.length; i++) {
        let estacao = c.cozinha.estacoes[i];
        if (!estacao.id || !estacao.nome) {
          throw new Error(`A esta\xE7\xE3o n\xFAmero ${i + 1} precisa de id e nome.`);
        }
        if (idsDasEstacoes.includes(estacao.id)) {
          throw new Error(`O id de esta\xE7\xE3o "${estacao.id}" est\xE1 repetido.`);
        }
        _CarregadorConfiguracao.exigirInteiro(estacao.vagas, `vagas da esta\xE7\xE3o ${estacao.id}`, 1);
        idsDasEstacoes.push(estacao.id);
      }
      if (!Array.isArray(c.cardapio) || c.cardapio.length == 0) {
        throw new Error("O card\xE1pio precisa ter pelo menos 1 prato.");
      }
      let somaDasProbabilidades = 0;
      for (let i = 0; i < c.cardapio.length; i++) {
        let prato = c.cardapio[i];
        if (!prato.id) {
          throw new Error(`O prato n\xFAmero ${i + 1} precisa de um id.`);
        }
        if (typeof prato.probabilidade !== "number" || prato.probabilidade < 0 || prato.probabilidade > 1) {
          throw new Error(`A probabilidade do prato "${prato.id}" deve estar entre 0 e 1.`);
        }
        if (!Array.isArray(prato.etapas) || prato.etapas.length == 0) {
          throw new Error(`O prato "${prato.id}" precisa de pelo menos uma etapa.`);
        }
        for (let j = 0; j < prato.etapas.length; j++) {
          let etapa = prato.etapas[j];
          if (!idsDasEstacoes.includes(etapa.estacaoId)) {
            throw new Error(`O prato "${prato.id}" usa a esta\xE7\xE3o "${etapa.estacaoId}", que n\xE3o existe na cozinha.`);
          }
          _CarregadorConfiguracao.exigirPositivo(etapa.duracaoMinutos, `dura\xE7\xE3o de uma etapa do prato ${prato.id}`);
        }
        somaDasProbabilidades += prato.probabilidade;
      }
      if (Math.abs(somaDasProbabilidades - 1) > 1e-4) {
        throw new Error(`As probabilidades do card\xE1pio precisam somar 1 (soma atual: ${somaDasProbabilidades}).`);
      }
    }
    static exigirPositivo(valor, nome) {
      if (typeof valor !== "number" || isNaN(valor) || valor <= 0) {
        throw new Error(`"${nome}" precisa ser um n\xFAmero maior que zero.`);
      }
    }
    static exigirInteiro(valor, nome, minimo, maximo = Infinity) {
      if (!Number.isInteger(valor) || valor < minimo || valor > maximo) {
        const faixa = maximo === Infinity ? `maior ou igual a ${minimo}` : `entre ${minimo} e ${maximo}`;
        throw new Error(`"${nome}" precisa ser um n\xFAmero inteiro ${faixa}.`);
      }
    }
  };

  // src/observadores/ObservadorTela.ts
  var ObservadorTela = class _ObservadorTela {
    constructor(simulador) {
      this.simulador = simulador;
    }
    simulador;
    static {
      __name(this, "ObservadorTela");
    }
    static MAXIMO_LOG = 40;
    ocorrencias = [];
    log = [];
    perdidosVistos = 0;
    aoOcorrerEvento(evento, instante) {
      this.registrarNoLog(evento, instante);
      const restaurante = this.simulador.getRestaurante();
      if (evento instanceof ChegadaCliente) {
        const perdidos = restaurante.getClientesPerdidosPorFaltaDeMesa();
        if (perdidos > this.perdidosVistos) {
          this.perdidosVistos = perdidos;
          this.ocorrencias.push({ tipo: "perdido", clienteId: null, irritado: false });
        }
      } else if (evento instanceof ClienteTentaChamarGarcomParaPedido) {
        if (evento.cliente.desistiu) {
          this.ocorrencias.push({ tipo: "desistiu", clienteId: evento.cliente.id, irritado: false });
        }
      } else if (evento instanceof GarcomFinalizaCobranca) {
        this.ocorrencias.push({
          tipo: "saiu",
          clienteId: evento.pedido.cliente.id,
          irritado: evento.pedido.cliente.ficouIrritado
        });
      }
    }
    aoFinalizarSimulacao(instante) {
      this.log.push(`${_ObservadorTela.formatarHora(instante)} FimDaSimulacao`);
    }
    // Monta a foto do restaurante agora. As ocorrências (saídas, perdas) só aparecem uma vez.
    capturar(instante) {
      const restaurante = this.simulador.getRestaurante();
      const config = this.simulador.getConfiguracao();
      const pendentes = this.simulador.getEventosPendentes();
      const pratoDoCliente = this.descobrirPratosDosClientes(pendentes);
      const mesas = restaurante.getMesas().map((m) => {
        const c = m.getCliente();
        let cliente = null;
        if (c !== null) {
          const p = pratoDoCliente.get(c.id);
          cliente = {
            id: c.id,
            estado: EstadoCliente[c.getEstado()],
            tentativas: c.getTentativas(),
            irritado: c.ficouIrritado,
            desistiu: c.desistiu,
            prato: p ? _ObservadorTela.fotoDoPrato(p) : null
          };
        }
        return { numero: m.numero, livre: m.estaLivre(), cliente };
      });
      const garcons = restaurante.getGarcons().map((g) => {
        const foto2 = {
          id: g.id,
          livre: g.estaLivre(),
          tarefa: null,
          mesa: null,
          inicio: 0,
          duracao: 0,
          prato: null
        };
        for (const ev of pendentes) {
          if (ev instanceof GarcomFinalizaAnotacaoPedido && ev.garcom === g) {
            foto2.tarefa = "anotando";
            foto2.mesa = ev.mesa.numero;
            foto2.duracao = config.equipe.tempoAnotarPedidoMinutos;
            foto2.inicio = ev.getTempoEvento() - foto2.duracao;
          } else if (ev instanceof GarcomFinalizaCobranca && ev.garcom === g) {
            foto2.tarefa = "cobrando";
            foto2.mesa = ev.pedido.mesa.numero;
            foto2.duracao = config.equipe.tempoCobrarContaMinutos;
            foto2.inicio = ev.getTempoEvento() - foto2.duracao;
          } else if (ev instanceof GarcomLevaPratoParaMesa && ev.garcom === g) {
            foto2.tarefa = "levando";
            foto2.mesa = ev.pedido.mesa.numero;
            foto2.duracao = config.equipe.tempoLevarPratoMinutos;
            foto2.inicio = ev.getTempoEvento() - foto2.duracao;
            foto2.prato = _ObservadorTela.fotoDoPrato(ev.pedido.prato);
          }
        }
        return foto2;
      });
      const estacoes = restaurante.getCozinha().getEstacoes().map((e) => {
        const ocupadas = [];
        for (const ev of pendentes) {
          if (ev instanceof FimPreparoNaEstacao && ev.pedido.getEtapaAtual().estacaoId === e.id) {
            const duracao = ev.pedido.getEtapaAtual().duracaoMinutos;
            ocupadas.push({
              prato: _ObservadorTela.fotoDoPrato(ev.pedido.prato),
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
          fila: e.getPedidosNaFila().map((p) => _ObservadorTela.fotoDoPrato(p.prato))
        };
      });
      const bancada = restaurante.getCozinha().getPratosNaBancada().map((p) => _ObservadorTela.fotoDoPrato(p.prato));
      const foto = {
        instante,
        tempoSimulacao: config.tempoSimulacaoMinutos,
        terminou: this.simulador.terminou(),
        mesas,
        garcons,
        estacoes,
        bancada,
        ocorrencias: this.ocorrencias,
        ultimosEventos: this.log.slice(-10).reverse()
      };
      this.ocorrencias = [];
      return foto;
    }
    // O Cliente não guarda o prato; ele está no evento agendado ou no pedido (fila, bancada).
    descobrirPratosDosClientes(pendentes) {
      const mapa = /* @__PURE__ */ new Map();
      const guardarPedido = /* @__PURE__ */ __name((p) => mapa.set(p.cliente.id, p.prato), "guardarPedido");
      for (const ev of pendentes) {
        if (ev instanceof ClienteTentaChamarGarcomParaPedido || ev instanceof GarcomFinalizaAnotacaoPedido) {
          mapa.set(ev.cliente.id, ev.prato);
        } else if (ev instanceof ClienteTentaChamarGarcomParaConta || ev instanceof ClienteTerminaDeComer || ev instanceof GarcomFinalizaCobranca || ev instanceof GarcomLevaPratoParaMesa || ev instanceof FimPreparoNaEstacao) {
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
    registrarNoLog(evento, instante) {
      let texto = `${_ObservadorTela.formatarHora(instante)} ${evento.constructor.name}`;
      if (evento instanceof ClienteTentaChamarGarcomParaPedido) {
        texto += ` #${evento.cliente.id}`;
      } else if (evento instanceof GarcomFinalizaAnotacaoPedido) {
        texto += ` #${evento.cliente.id}`;
      } else if ("pedido" in evento) {
        texto += ` #${evento.pedido.cliente.id}`;
      }
      this.log.push(texto);
      if (this.log.length > _ObservadorTela.MAXIMO_LOG) {
        this.log.shift();
      }
    }
    static fotoDoPrato(p) {
      return { id: p.id, nome: p.nome };
    }
    static formatarHora(minutos) {
      const m = Math.floor(minutos);
      return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
    }
  };

  // src/metricas/Relatorio.ts
  var Relatorio = class {
    static {
      __name(this, "Relatorio");
    }
    dados;
    constructor(dados) {
      this.dados = {
        ...dados,
        estacoes: dados.estacoes.slice()
      };
    }
    getDados() {
      return {
        ...this.dados,
        estacoes: this.dados.estacoes.slice()
      };
    }
    formatarTexto() {
      const d = this.dados;
      const linhas = [];
      linhas.push("============================================================");
      linhas.push("              RELAT\xD3RIO DA SIMULA\xC7\xC3O (SimulaRest)           ");
      linhas.push("============================================================");
      linhas.push(`Tempo total simulado: ${d.tempoTotalSimulacao.toFixed(2)} min`);
      linhas.push("");
      linhas.push("--- FLUXO DE CLIENTES ---");
      linhas.push(`Total de chegadas:              ${d.totalChegadas}`);
      linhas.push(`Atendidos at\xE9 o pagamento:      ${d.totalAtendidos} (${this.formatarPorcentagem(d.percentualAtendidos)})`);
      linhas.push(`Perdidos por falta de mesa:     ${d.perdidosPorFaltaDeMesa} (${this.formatarPorcentagem(d.percentualPerdidos)})`);
      linhas.push(`Desistentes por falta gar\xE7om:   ${d.desistentesPorFaltaDeGarcom} (${this.formatarPorcentagem(d.percentualDesistentes)})`);
      linhas.push(`Clientes satisfeitos:           ${d.clientesSatisfeitos} (${this.formatarPorcentagem(d.percentualSatisfeitos)} dos atendidos)`);
      linhas.push(`Clientes irritados:             ${d.clientesIrritados} (${this.formatarPorcentagem(d.percentualIrritados)} dos atendidos)`);
      linhas.push("");
      linhas.push("--- TEMPOS E ATENDIMENTO ---");
      linhas.push(`Espera m\xE9dia pelo prato:        ${d.tempoMedioEsperaPrato.toFixed(2)} min`);
      linhas.push(`Perman\xEAncia m\xE9dia na mesa:      ${d.tempoMedioPermanenciaMesa.toFixed(2)} min`);
      linhas.push(`Espera m\xE9dia na bancada:        ${d.tempoMedioEsperaBancada.toFixed(2)} min`);
      linhas.push(`Ocupa\xE7\xE3o m\xE9dia dos gar\xE7ons:     ${this.formatarPorcentagem(d.taxaMediaOcupacaoGarcons)}`);
      linhas.push("");
      linhas.push("--- ESTA\xC7\xD5ES DA COZINHA ---");
      for (let i = 0; i < d.estacoes.length; i++) {
        const e = d.estacoes[i];
        const ehGargalo = d.estacaoGargalo !== null && d.estacaoGargalo.id === e.id;
        const marcador = ehGargalo ? " [GARGALO]" : "";
        linhas.push(`\u2022 ${e.nome} (${e.id}, ${e.capacidade} vagas)${marcador}`);
        linhas.push(`  Ocupa\xE7\xE3o: ${this.formatarPorcentagem(e.taxaOcupacao)} | Fila m\xE9dia: ${e.tempoMedioEmFila.toFixed(2)} min | Fila m\xE1x: ${e.tamanhoMaximoFila}`);
      }
      linhas.push("");
      linhas.push("--- DIAGN\xD3STICO DO GARGALO ---");
      if (d.estacaoGargalo !== null) {
        linhas.push(
          `GARGALO IDENTIFICADO: ${d.estacaoGargalo.nome} (ocupa\xE7\xE3o de ${this.formatarPorcentagem(d.estacaoGargalo.taxaOcupacao)} e tempo m\xE9dio em fila de ${d.estacaoGargalo.tempoMedioEmFila.toFixed(2)} min).`
        );
      } else {
        linhas.push("Nenhum gargalo cr\xEDtico: nenhuma esta\xE7\xE3o operou com ocupa\xE7\xE3o pr\xF3xima de 100%.");
      }
      linhas.push("============================================================");
      return linhas.join("\n");
    }
    imprimir() {
      console.log(this.formatarTexto());
    }
    formatarPorcentagem(taxa) {
      return `${(taxa * 100).toFixed(2)}%`;
    }
  };

  // src/metricas/ColetorMetricas.ts
  var ColetorMetricas = class _ColetorMetricas {
    constructor(restaurante) {
      this.restaurante = restaurante;
    }
    restaurante;
    static {
      __name(this, "ColetorMetricas");
    }
    static LIMIAR_OCUPACAO_GARGALO = 0.85;
    totalChegadas = 0;
    totalAtendidos = 0;
    clientesSatisfeitos = 0;
    clientesIrritados = 0;
    pratosEntregues = 0;
    somaEsperaPrato = 0;
    somaPermanenciaMesa = 0;
    relatorio = null;
    aoOcorrerEvento(evento, _instante) {
      if (evento instanceof ChegadaCliente) {
        this.totalChegadas++;
        return;
      }
      if (evento instanceof GarcomLevaPratoParaMesa) {
        this.pratosEntregues++;
        this.somaEsperaPrato += evento.getEsperaPeloPrato();
        return;
      }
      if (evento instanceof GarcomFinalizaCobranca) {
        this.totalAtendidos++;
        this.somaPermanenciaMesa += evento.getTempoDePermanencia();
        if (evento.pedido.cliente.ficouIrritado) {
          this.clientesIrritados++;
        } else {
          this.clientesSatisfeitos++;
        }
      }
    }
    aoFinalizarSimulacao(instante) {
      this.relatorio = this.gerarRelatorio(instante);
    }
    // Monta o relatório com os números até o instante informado (a tela usa durante a simulação).
    gerarRelatorio(instante) {
      const perdidos = this.restaurante.getClientesPerdidosPorFaltaDeMesa();
      const desistentes = this.restaurante.getClientesDesistentesPorFaltaDeGarcom();
      const cozinha = this.restaurante.getCozinha();
      const estacoes = this.coletarMetricasEstacoes(cozinha.getEstacoes(), instante);
      const dados = {
        tempoTotalSimulacao: instante,
        totalChegadas: this.totalChegadas,
        totalAtendidos: this.totalAtendidos,
        percentualAtendidos: this.dividirSeguro(this.totalAtendidos, this.totalChegadas),
        perdidosPorFaltaDeMesa: perdidos,
        percentualPerdidos: this.dividirSeguro(perdidos, this.totalChegadas),
        desistentesPorFaltaDeGarcom: desistentes,
        percentualDesistentes: this.dividirSeguro(desistentes, this.totalChegadas),
        clientesSatisfeitos: this.clientesSatisfeitos,
        percentualSatisfeitos: this.dividirSeguro(this.clientesSatisfeitos, this.totalAtendidos),
        clientesIrritados: this.clientesIrritados,
        percentualIrritados: this.dividirSeguro(this.clientesIrritados, this.totalAtendidos),
        tempoMedioEsperaPrato: this.dividirSeguro(this.somaEsperaPrato, this.pratosEntregues),
        tempoMedioPermanenciaMesa: this.dividirSeguro(this.somaPermanenciaMesa, this.totalAtendidos),
        tempoMedioEsperaBancada: cozinha.getTempoMedioEsperaNaBancada(),
        taxaMediaOcupacaoGarcons: this.calcularOcupacaoGarcons(this.restaurante.getGarcons(), instante),
        estacoes,
        estacaoGargalo: this.identificarGargalo(estacoes)
      };
      return new Relatorio(dados);
    }
    getRelatorio() {
      if (this.relatorio === null) {
        throw new Error("O relat\xF3rio s\xF3 fica dispon\xEDvel ap\xF3s o fim da simula\xE7\xE3o.");
      }
      return this.relatorio;
    }
    coletarMetricasEstacoes(estacoes, instanteFinal) {
      const resultado = [];
      for (let i = 0; i < estacoes.length; i++) {
        const estacao = estacoes[i];
        resultado.push({
          id: estacao.id,
          nome: estacao.nome,
          capacidade: estacao.capacidade,
          taxaOcupacao: estacao.getTaxaOcupacao(instanteFinal),
          tempoMedioEmFila: estacao.getTempoMedioEmFila(),
          tamanhoMaximoFila: estacao.getTamanhoMaximoFila()
        });
      }
      return resultado;
    }
    calcularOcupacaoGarcons(garcons, instanteFinal) {
      if (garcons.length === 0 || instanteFinal <= 0) {
        return 0;
      }
      let tempoTotalOcupado = 0;
      for (let i = 0; i < garcons.length; i++) {
        tempoTotalOcupado += garcons[i].getTempoOcupadoAte(instanteFinal);
      }
      return tempoTotalOcupado / (garcons.length * instanteFinal);
    }
    // Critério do projeto: estação com maior tempo médio em fila e ocupação próxima de 100%.
    identificarGargalo(estacoes) {
      let gargalo = null;
      for (let i = 0; i < estacoes.length; i++) {
        const atual = estacoes[i];
        if (atual.taxaOcupacao < _ColetorMetricas.LIMIAR_OCUPACAO_GARGALO) {
          continue;
        }
        if (gargalo === null || atual.tempoMedioEmFila > gargalo.tempoMedioEmFila || atual.tempoMedioEmFila === gargalo.tempoMedioEmFila && atual.taxaOcupacao > gargalo.taxaOcupacao) {
          gargalo = atual;
        }
      }
      return gargalo;
    }
    dividirSeguro(numerador, denominador) {
      if (denominador <= 0) {
        return 0;
      }
      return numerador / denominador;
    }
  };

  // configuracao.json
  var configuracao_default = {
    semente: 12345678,
    tempoSimulacaoMinutos: 360,
    salao: {
      quantidadeMesas: 12
    },
    equipe: {
      quantidadeGarcons: 3,
      tempoAnotarPedidoMinutos: 1.5,
      tempoLevarPratoMinutos: 1,
      tempoCobrarContaMinutos: 2
    },
    clientes: {
      taxaChegadaPorHora: 25,
      tempoDecisaoMinimoMinutos: 2,
      tempoDecisaoMaximoMinutos: 5,
      intervaloTentativaGarcomMinutos: 0.5,
      maxTentativasPedidoAntesDesistir: 4,
      maxTentativasContaAntesIrritar: 5,
      tempoConsumoMinimoMinutos: 15,
      tempoConsumoMaximoMinutos: 30
    },
    cozinha: {
      estacoes: [
        {
          id: "corte",
          nome: "Bancada de massa",
          vagas: 2
        },
        {
          id: "churrasqueira",
          nome: "Forno a lenha",
          vagas: 4
        },
        {
          id: "panelas",
          nome: "Fog\xE3o de molho",
          vagas: 3
        },
        {
          id: "montagem",
          nome: "Montagem",
          vagas: 2
        }
      ]
    },
    cardapio: [
      {
        id: "picanha",
        nome: "Pizza de Picanha",
        probabilidade: 0.25,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 3
          },
          {
            estacaoId: "churrasqueira",
            duracaoMinutos: 12
          },
          {
            estacaoId: "panelas",
            duracaoMinutos: 4
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 2
          }
        ]
      },
      {
        id: "massa",
        nome: "Pizza Alfredo ao Molho Artesanal",
        probabilidade: 0.2,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 2
          },
          {
            estacaoId: "panelas",
            duracaoMinutos: 10
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 2
          }
        ]
      },
      {
        id: "hamburguer",
        nome: "Pizza Cheeseburger com Fritas",
        probabilidade: 0.2,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 2
          },
          {
            estacaoId: "churrasqueira",
            duracaoMinutos: 7
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 3
          }
        ]
      },
      {
        id: "risoto",
        nome: "Pizza de Fil\xE9 Mignon",
        probabilidade: 0.15,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 4
          },
          {
            estacaoId: "panelas",
            duracaoMinutos: 14
          },
          {
            estacaoId: "churrasqueira",
            duracaoMinutos: 4
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 2
          }
        ]
      },
      {
        id: "salada",
        nome: "Pizza Caesar com Frango Grelhado",
        probabilidade: 0.1,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 5
          },
          {
            estacaoId: "churrasqueira",
            duracaoMinutos: 6
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 3
          }
        ]
      },
      {
        id: "peixe",
        nome: "Pizza de Moqueca de Peixe",
        probabilidade: 0.1,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 4
          },
          {
            estacaoId: "panelas",
            duracaoMinutos: 15
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 2
          }
        ]
      }
    ]
  };

  // cenarios/cenarioA.json
  var cenarioA_default = {
    semente: 12345,
    tempoSimulacaoMinutos: 360,
    salao: {
      quantidadeMesas: 20
    },
    equipe: {
      quantidadeGarcons: 2,
      tempoAnotarPedidoMinutos: 1.5,
      tempoLevarPratoMinutos: 1,
      tempoCobrarContaMinutos: 2
    },
    clientes: {
      taxaChegadaPorHora: 20,
      tempoDecisaoMinimoMinutos: 2,
      tempoDecisaoMaximoMinutos: 5,
      intervaloTentativaGarcomMinutos: 0.5,
      maxTentativasPedidoAntesDesistir: 4,
      maxTentativasContaAntesIrritar: 5,
      tempoConsumoMinimoMinutos: 15,
      tempoConsumoMaximoMinutos: 30
    },
    cozinha: {
      estacoes: [
        {
          id: "corte",
          nome: "Bancada de massa",
          vagas: 2
        },
        {
          id: "churrasqueira",
          nome: "Forno a lenha",
          vagas: 1
        },
        {
          id: "panelas",
          nome: "Fog\xE3o de molho",
          vagas: 3
        },
        {
          id: "montagem",
          nome: "Montagem",
          vagas: 2
        }
      ]
    },
    cardapio: [
      {
        id: "picanha",
        nome: "Pizza de Picanha",
        probabilidade: 0.25,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 3
          },
          {
            estacaoId: "churrasqueira",
            duracaoMinutos: 12
          },
          {
            estacaoId: "panelas",
            duracaoMinutos: 4
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 2
          }
        ]
      },
      {
        id: "massa",
        nome: "Pizza Alfredo ao Molho Artesanal",
        probabilidade: 0.2,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 2
          },
          {
            estacaoId: "panelas",
            duracaoMinutos: 10
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 2
          }
        ]
      },
      {
        id: "hamburguer",
        nome: "Pizza Cheeseburger com Fritas",
        probabilidade: 0.2,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 2
          },
          {
            estacaoId: "churrasqueira",
            duracaoMinutos: 7
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 3
          }
        ]
      },
      {
        id: "risoto",
        nome: "Pizza de Fil\xE9 Mignon",
        probabilidade: 0.15,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 4
          },
          {
            estacaoId: "panelas",
            duracaoMinutos: 14
          },
          {
            estacaoId: "churrasqueira",
            duracaoMinutos: 4
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 2
          }
        ]
      },
      {
        id: "salada",
        nome: "Pizza Caesar com Frango Grelhado",
        probabilidade: 0.1,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 5
          },
          {
            estacaoId: "churrasqueira",
            duracaoMinutos: 6
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 3
          }
        ]
      },
      {
        id: "peixe",
        nome: "Pizza de Moqueca de Peixe",
        probabilidade: 0.1,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 4
          },
          {
            estacaoId: "panelas",
            duracaoMinutos: 15
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 2
          }
        ]
      }
    ]
  };

  // cenarios/cenarioB.json
  var cenarioB_default = {
    semente: 12345,
    tempoSimulacaoMinutos: 360,
    salao: {
      quantidadeMesas: 20
    },
    equipe: {
      quantidadeGarcons: 4,
      tempoAnotarPedidoMinutos: 1.5,
      tempoLevarPratoMinutos: 1,
      tempoCobrarContaMinutos: 2
    },
    clientes: {
      taxaChegadaPorHora: 20,
      tempoDecisaoMinimoMinutos: 2,
      tempoDecisaoMaximoMinutos: 5,
      intervaloTentativaGarcomMinutos: 0.5,
      maxTentativasPedidoAntesDesistir: 4,
      maxTentativasContaAntesIrritar: 5,
      tempoConsumoMinimoMinutos: 15,
      tempoConsumoMaximoMinutos: 30
    },
    cozinha: {
      estacoes: [
        {
          id: "corte",
          nome: "Bancada de massa",
          vagas: 2
        },
        {
          id: "churrasqueira",
          nome: "Forno a lenha",
          vagas: 3
        },
        {
          id: "panelas",
          nome: "Fog\xE3o de molho",
          vagas: 3
        },
        {
          id: "montagem",
          nome: "Montagem",
          vagas: 2
        }
      ]
    },
    cardapio: [
      {
        id: "picanha",
        nome: "Pizza de Picanha",
        probabilidade: 0.25,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 3
          },
          {
            estacaoId: "churrasqueira",
            duracaoMinutos: 12
          },
          {
            estacaoId: "panelas",
            duracaoMinutos: 4
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 2
          }
        ]
      },
      {
        id: "massa",
        nome: "Pizza Alfredo ao Molho Artesanal",
        probabilidade: 0.2,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 2
          },
          {
            estacaoId: "panelas",
            duracaoMinutos: 10
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 2
          }
        ]
      },
      {
        id: "hamburguer",
        nome: "Pizza Cheeseburger com Fritas",
        probabilidade: 0.2,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 2
          },
          {
            estacaoId: "churrasqueira",
            duracaoMinutos: 7
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 3
          }
        ]
      },
      {
        id: "risoto",
        nome: "Pizza de Fil\xE9 Mignon",
        probabilidade: 0.15,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 4
          },
          {
            estacaoId: "panelas",
            duracaoMinutos: 14
          },
          {
            estacaoId: "churrasqueira",
            duracaoMinutos: 4
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 2
          }
        ]
      },
      {
        id: "salada",
        nome: "Pizza Caesar com Frango Grelhado",
        probabilidade: 0.1,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 5
          },
          {
            estacaoId: "churrasqueira",
            duracaoMinutos: 6
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 3
          }
        ]
      },
      {
        id: "peixe",
        nome: "Pizza de Moqueca de Peixe",
        probabilidade: 0.1,
        etapas: [
          {
            estacaoId: "corte",
            duracaoMinutos: 4
          },
          {
            estacaoId: "panelas",
            duracaoMinutos: 15
          },
          {
            estacaoId: "montagem",
            duracaoMinutos: 2
          }
        ]
      }
    ]
  };

  // ui/src/nucleo.ts
  var CENARIOS = {
    pad: configuracao_default,
    A: cenarioA_default,
    B: cenarioB_default
  };
  for (const chave of Object.keys(CENARIOS)) {
    try {
      CarregadorConfiguracao.validar(CENARIOS[chave]);
    } catch (erro) {
      throw new Error(`Cen\xE1rio "${chave}" inv\xE1lido: ${erro instanceof Error ? erro.message : String(erro)}`);
    }
  }
  function paraTela(d) {
    return {
      instante: d.tempoTotalSimulacao,
      totalChegadas: d.totalChegadas,
      atendidos: d.totalAtendidos,
      perdidosPorFaltaDeMesa: d.perdidosPorFaltaDeMesa,
      desistentesPorFaltaDeGarcom: d.desistentesPorFaltaDeGarcom,
      satisfeitos: d.clientesSatisfeitos,
      irritadosNaConta: d.clientesIrritados,
      esperaMediaPeloPratoMinutos: d.tempoMedioEsperaPrato,
      permanenciaMediaMinutos: d.tempoMedioPermanenciaMesa,
      esperaMediaNaBancadaMinutos: d.tempoMedioEsperaBancada,
      ocupacaoMediaGarconsPercentual: d.taxaMediaOcupacaoGarcons * 100,
      gargalo: d.estacaoGargalo?.nome ?? null,
      estacoes: d.estacoes.map((e) => ({
        id: e.id,
        nome: e.nome,
        taxaOcupacaoPercentual: e.taxaOcupacao * 100,
        tempoMedioEmFilaMinutos: e.tempoMedioEmFila,
        tamanhoMaximoFila: e.tamanhoMaximoFila
      }))
    };
  }
  __name(paraTela, "paraTela");
  function criar(chave, semente) {
    const config = CENARIOS[chave];
    if (!config) {
      throw new Error(`Cen\xE1rio desconhecido: ${chave}`);
    }
    const simulador = new Simulador(config, semente);
    const tela = new ObservadorTela(simulador);
    const coletor = new ColetorMetricas(simulador.getRestaurante());
    simulador.adicionarObservador(tela);
    simulador.adicionarObservador(coletor);
    simulador.iniciar();
    return {
      semente: simulador.semente,
      config,
      avancarAte: /* @__PURE__ */ __name((instante) => simulador.avancarAte(instante), "avancarAte"),
      terminou: /* @__PURE__ */ __name(() => simulador.terminou(), "terminou"),
      foto: /* @__PURE__ */ __name((instante) => tela.capturar(instante), "foto"),
      relatorio: /* @__PURE__ */ __name((instante) => paraTela(coletor.gerarRelatorio(instante).getDados()), "relatorio")
    };
  }
  __name(criar, "criar");
  return __toCommonJS(nucleo_exports);
})();

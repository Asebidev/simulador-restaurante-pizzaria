// =====================================================================
//  Tela do SimulaRest (visão de cima). Só DESENHA: toda a lógica do restaurante
//  vem do Core, pelo SimulaRestNucleo (ui/simularest.js, gerado por "npm run ui").
//  A cada quadro: avança o relógio do Core, pede uma "foto" (dados simples) e desenha.
// =====================================================================
const NOMES={corte:"Bancada de massa",churrasqueira:"Forno a lenha",panelas:"Fogão de molho",montagem:"Montagem"}; // só o texto exibido
const EST={decidindo:["hmm...","#8ea6d8"],tentandoChamarGarcom:["!","#f2b134"],pedindo:["anota","#6cc3a0"],aguardandoComida:["...","#b79ae0"],comendo:["nham!","#7cc16a"],tentandoPedirConta:["$","#f08a4b"],pagando:["$ ok","#4fb3d9"],finalizado:["tchau","#aaa"]};
const ROTULO_ESTADO={decidindo:"Decidindo",tentandoChamarGarcom:"TentandoChamarOGarcon",pedindo:"Pedindo",aguardandoComida:"AguardandoComida",comendo:"Comendo",tentandoPedirConta:"TentandoPedirAConta",pagando:"Pagando",finalizado:"Finalizado"};
const TEMPO_POR_SEGUNDO=2; // 1× = 2 minutos simulados por segundo real

// ===== Sprites (imagens). Configuração em ui/sprites.js =====
// Imagens animadas são "faixas" (quadros lado a lado, ver sprites.js): o canvas troca de quadro com o relógio da tela.
const Sprites=(()=>{
 const cache=new Map(),FPS=10; let ligado=true;
 function img(url){
  let e=cache.get(url);
  if(!e){e={im:new Image(),ok:false};
   e.im.onload=()=>{e.ok=e.im.naturalWidth>0};
   e.im.onerror=()=>{e.ok=false;console.warn("[sprites] não consegui carregar a imagem: "+url+" (confira o caminho/link em ui/sprites.js)")};
   e.im.src=url;cache.set(url,e)}
  return e}
 function def(chave){let d=(window.SPRITES||{})[chave];if(!d)return null;if(typeof d==="string"||Array.isArray(d))d={arquivo:d};return d}
 // Cada item de "arquivo" pode ser "caminho" (peso 1) ou {arquivo:"caminho",peso:n,quadros:q,tamanho:t}.
 function itens(d){const q=Math.max(1,Math.floor(Number(d.quadros)||1));
  return (Array.isArray(d.arquivo)?d.arquivo:[d.arquivo]).map(i=>typeof i==="string"?{arquivo:i,peso:1,quadros:q}:{arquivo:i.arquivo,peso:Math.max(0,Number(i.peso??1)||0),quadros:Math.max(1,Math.floor(Number(i.quadros??q)||1)),tamanho:i.tamanho})}
 // Sorteio por peso só visual: usa o número do personagem, sem mexer no gerador da simulação.
 function escolher(d,n){const l=itens(d).filter(i=>i.arquivo&&i.peso>0),total=l.reduce((s,i)=>s+i.peso,0);
  let h=Math.imul((n|0)+1,2654435761)>>>0;h=(h^(h>>>16))>>>0;let r=h/4294967296*total;
  for(const i of l){r-=i.peso;if(r<0)return i}return null}
 // Desenha o sprite centrado em (x,y). Devolve false se não há sprite (aí quem chamou desenha a bolinha).
 // "variante" escolhe o sprite da lista e também defasa a animação, para os personagens não se mexerem todos juntos.
 function desenhar(chave,variante,x,y,tamPadrao){
  if(!ligado)return false;const d=def(chave);if(!d||!d.arquivo)return false;
  const it=escolher(d,variante);if(!it)return false;const e=img(it.arquivo);if(!e.ok)return false;
  const q=it.quadros,fw=e.im.naturalWidth/q,fh=e.im.naturalHeight,f=q>1?Math.floor(tt*FPS+(variante|0)*1.7)%q:0;
  const tam=it.tamanho||d.tamanho||tamPadrao,k=tam/Math.max(fw,fh),w=fw*k,h=fh*k;
  cx.drawImage(e.im,f*fw,0,fw,fh,x-w/2+(d.dx||0),y-h/2+(d.dy||0),w,h);return true}
 function tem(chave,n){if(!ligado)return false;const d=def(chave);if(!d||!d.arquivo)return false;const it=escolher(d,n);return !!(it&&img(it.arquivo).ok)}
 return{desenhar,tem,ligar(v){ligado=v},pre(){for(const c of Object.keys(window.SPRITES||{})){const d=def(c);if(d&&d.arquivo)itens(d).forEach(i=>i.arquivo&&img(i.arquivo))}}}})();

// ===== Visual =====
const cv=document.getElementById("cv"),cx=cv.getContext("2d");
const T="#d62f25",I="#1e1b18",P="#fff";
const F=(w,s)=>`${w} ${s}px Gaegu,"Patrick Hand",sans-serif`;
const f1=x=>x.toFixed(1).replace(".",",");
const hm=t=>{const m=Math.floor(t);return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")};
let nucleo,snap,rel,tempo=0,playing=true,speed=1,last=performance.now(),tt=0,W=1000,H=600,SC=1;
let clientesVis=new Map(),garconsVis=new Map(),cozVis=new Map(),visuais=[];
let L={top:80,rh:480,sx:20,sw:480,bx:516,bw:110,kx:642,kw:340,mid:320};
const DOORY=()=>L.top+L.rh*.62;
const nomeEst=e=>NOMES[e.id]||e.nome;
const inicial=p=>(p.nome||"?")[0];
// mesas espalhadas: cada nova mesa vai para o ponto mais distante das outras (sorteio fixo, sempre igual)
function espalhar(n){let s=20260;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
 const x0=L.sx+70,x1=L.sx+L.sw-60,y0=L.top+70,y1=L.top+L.rh-60,pts=[];
 for(let i=0;i<n;i++){let best=null,bd=-1;
  for(let k=0;k<300;k++){const c={x:x0+rnd()*(x1-x0),y:y0+rnd()*(y1-y0)};
   let d=pts.length?1e9:0;for(const p of pts)d=Math.min(d,Math.hypot(p.x-c.x,(p.y-c.y)*1.25));
   if(d>bd){bd=d;best=c}}
  pts.push(best)}
 const faixas=Math.max(2,Math.round(Math.sqrt(n*L.rh/L.sw))),alt=(y1-y0)/faixas+1e-9;
 pts.sort((a,b)=>Math.floor((a.y-y0)/alt)-Math.floor((b.y-y0)/alt)||a.x-b.x);
 return pts}
// ===== Layout: o simulador ocupa a tela inteira =====
function layout(){
 const dpr=Math.min(2,window.devicePixelRatio||1),iw=window.innerWidth,ih=window.innerHeight;
 SC=Math.max(.45,Math.min(iw/1000,ih/640,1.6));W=iw/SC;H=ih/SC;
 cv.width=Math.round(iw*dpr);cv.height=Math.round(ih*dpr);cv.style.width=iw+"px";cv.style.height=ih+"px";
 cx.setTransform(dpr*SC,0,0,dpr*SC,0,0);
 const tb=document.getElementById("topo").getBoundingClientRect();
 document.documentElement.style.setProperty("--topo",(tb.bottom+10)+"px");
 const nb=document.getElementById("nav").getBoundingClientRect(),top=(tb.bottom+34)/SC,rh=H-(ih-nb.top+14)/SC-top,bw=110,gap=16,kw=Math.max(380,(W-40-2*gap-bw)*.36),sw=W-40-2*gap-bw-kw;
 L={top,rh,sx:20,sw,bx:20+sw+gap,bw,kx:20+sw+gap+bw+gap,kw,mid:top+rh/2};
 L.pos=nucleo?espalhar(nucleo.config.salao.quantidadeMesas):[];
}
const mesaPos=i=>(L.pos&&L.pos[i])||{x:L.sx+80,y:L.top+80};
function rr(x,y,w,h,r){cx.beginPath();cx.roundRect(x,y,w,h,r)}
function tx(s,x,y,cor,size){cx.font=F(700,size);cx.textAlign="center";cx.lineWidth=5;cx.lineJoin="round";cx.strokeStyle=P;cx.strokeText(s,x,y);cx.fillStyle=cor;cx.fillText(s,x,y)}
function prato(x,y,p,r){
 if(Sprites.tem("pizza",0)){ // pizza do sprite (ui/sprites.js); sem sprite, o prato mostra a inicial do nome
  cx.fillStyle="rgba(255,255,255,.9)";cx.strokeStyle=I;cx.lineWidth=2;cx.beginPath();cx.arc(x,y,r,0,7);cx.fill();cx.stroke();
  Sprites.desenhar("pizza",Math.round(x+y),x,y,r*2.1);return}
 cx.fillStyle=P;cx.strokeStyle=I;cx.lineWidth=2.5;cx.beginPath();cx.arc(x,y,r,0,7);cx.fill();cx.stroke();
 cx.lineWidth=1.2;cx.beginPath();cx.arc(x,y,r*.72,0,7);cx.stroke();
 cx.fillStyle=I;cx.font=F(700,Math.round(r*1.15));cx.textAlign="center";cx.fillText(inicial(p),x,y+r*.45)}
function grade(x,y,w,h,passo,a){cx.save();rr(x,y,w,h,12);cx.clip();cx.strokeStyle="rgba(30,27,24,"+a+")";cx.lineWidth=1;
 for(let i=x;i<=x+w;i+=passo){cx.beginPath();cx.moveTo(i,y);cx.lineTo(i,y+h);cx.stroke()}
 for(let j=y;j<=y+h;j+=passo){cx.beginPath();cx.moveTo(x,j);cx.lineTo(x+w,j);cx.stroke()}cx.restore()}
function sala(x,y,w,h){cx.fillStyle=P;rr(x,y,w,h,12);cx.fill()}
function paredes(x,y,w,h){cx.strokeStyle=I;cx.lineWidth=4;rr(x,y,w,h,12);cx.stroke()}
function passagem(x,y0,y1,w){cx.fillStyle=P;cx.fillRect(x-3,y0+2,w+6,y1-y0-4);cx.strokeStyle=I;cx.lineWidth=4;
 cx.beginPath();cx.moveTo(x,y0);cx.lineTo(x+w,y0);cx.moveTo(x,y1);cx.lineTo(x+w,y1);cx.stroke()}
// cozinheiro: sprite (ui/sprites.js) ou, sem imagem, bolinha com chapéu de cozinheiro
function cozinheiro(x,y,mexe,ph){y+=mexe?Math.sin(tt*14+ph)*2.5:0;
 if(Sprites.desenhar("cozinheiro",ph,x,y-2,48))return;
 cx.fillStyle=P;cx.strokeStyle=I;cx.lineWidth=2.5;
 for(const [dx,dy,r] of [[-6,-22,6],[0,-26,7],[6,-22,6]]){cx.beginPath();cx.arc(x+dx,y+dy,r,0,7);cx.fill();cx.stroke()}
 rr(x-9,y-18,18,9,2);cx.fill();cx.stroke();
 cx.lineWidth=3;cx.beginPath();cx.arc(x,y,11,0,7);cx.fill();cx.stroke();
 cx.fillStyle=I;cx.beginPath();cx.arc(x-4,y+1,1.6,0,7);cx.fill();cx.beginPath();cx.arc(x+4,y+1,1.6,0,7);cx.fill()}
// equipamento de cada estação (um por vaga): forno, tábua, fogão e bancada. Sem sprite, vira um desenho simples.
function equipamento(id,x,y,n){
 if(id==="churrasqueira"&&Sprites.desenhar("forno",n,x,y-2,50))return;
 if(id==="corte"&&Sprites.desenhar("mesa",n,x,y,44))return;
 cx.fillStyle=P;cx.strokeStyle=I;cx.lineWidth=2.5;
 if(id==="panelas"){rr(x-21,y-17,42,34,6);cx.fill();cx.stroke();cx.lineWidth=2;
  for(const [dx,dy] of [[-9,-7],[9,-7],[-9,8],[9,8]]){cx.beginPath();cx.arc(x+dx,y+dy,5.5,0,7);cx.stroke()}return}
 if(id==="churrasqueira"){rr(x-20,y-14,40,30,[16,16,4,4]);cx.fill();cx.stroke();cx.beginPath();cx.arc(x,y+6,8,Math.PI,0);cx.stroke();return}
 rr(x-22,y-14,44,28,5);cx.fill();cx.stroke();cx.lineWidth=1.5;cx.beginPath();cx.moveTo(x-22,y-6);cx.lineTo(x+22,y-6);cx.stroke()}
// cozinheiro que anda: vai para a vaga quando tem prato e, livre, passeia pela própria estação (só visual)
function cozinheiroAnda(i,v,wx,wy,zona,ocupado,dt){
 const key=i+"-"+v;let c=cozVis.get(key);
 if(!c){c={x:wx,y:wy,fx:.2+.6*(((v*37+i*11)%10)/10),fy:.5,prox:0,seed:(i*131+v*17+7)%2147483646+1};cozVis.set(key,c)}
 if(!ocupado&&tt>=c.prox){const r=()=>(c.seed=(c.seed*16807)%2147483647)/2147483647;c.fx=r();c.fy=r();c.prox=tt+2+r()*4}
 const ax=ocupado?wx:zona.x0+c.fx*(zona.x1-zona.x0),ay=ocupado?wy:zona.y0+c.fy*(zona.y1-zona.y0);
 const k=1-Math.exp(-dt*(ocupado?4:1.5)*Math.max(1,speed/1.5));c.x+=(ax-c.x)*k;c.y+=(ay-c.y)*k;
 c.andando=Math.hypot(ax-c.x,ay-c.y)>3;return c}
function fundo(dt){
 const {top,rh,sx,sw,bx,bw,kx,kw,mid}=L;
 cx.fillStyle=P;cx.fillRect(0,0,W,H);cx.lineJoin="round";
 sala(sx,top,sw,rh);grade(sx,top,sw,rh,40,.14);paredes(sx,top,sw,rh);
 sala(bx,top,bw,rh);paredes(bx,top,bw,rh);
 sala(kx,top,kw,rh);grade(kx,top,kw,rh,20,.07);paredes(kx,top,kw,rh);
 passagem(sx+sw,mid-30,mid+30,16);passagem(bx+bw,mid-30,mid+30,16);
 cx.fillStyle=I;cx.font=F(700,24);cx.textAlign="left";cx.fillText("SALÃO",sx+2,top-10);cx.fillText("COZINHA",kx+2,top-10);
 cx.textAlign="center";cx.fillText("BANCADA",bx+bw/2,top-10);
 const dy=DOORY();cx.fillStyle=P;cx.fillRect(sx-4,dy-18,8,36);cx.strokeStyle=I;cx.lineWidth=3;cx.strokeRect(sx-4,dy-18,8,36);tx("porta",sx+28,dy+5,I,17);
 // bancada: garçons e pratos no meio da sala
 const ng=snap.garcons.length,cH=Math.min(rh-40,Math.max(ng*42+40,170)),cy0=mid-cH/2;
 cx.fillStyle=P;cx.strokeStyle=I;cx.lineWidth=3;rr(bx+54,cy0,50,cH,8);cx.fill();cx.stroke();
 snap.garcons.forEach((g,i)=>{cx.fillStyle="#eee";cx.strokeStyle=I;cx.lineWidth=2;cx.beginPath();cx.arc(bx+66,mid+(i-(ng-1)/2)*42,10,0,7);cx.fill();cx.stroke()});
 const cap=Math.max(1,Math.floor((cH-20)/24)),fila=snap.bancada;
 fila.slice(0,cap).forEach((p,k)=>prato(bx+92,mid+(k?(k%2?-1:1)*Math.ceil(k/2)*24:0),p,9));
 if(fila.length>cap)tx("+"+(fila.length-cap),bx+92,cy0+cH+18,I,18);
 // cozinha: uma sala só. Cada estação fica num lugar (massa em cima, forno na parede direita, fogão na esquerda,
 // montagem embaixo) e o meio fica livre. Os cozinheiros ficam no posto da própria estação; o círculo marca o preparo.
 const kx1=kx+kw;
 snap.estacoes.forEach((e,i)=>{const n=e.capacidade,re=rel.estacoes[i],slots=[];let dir,rot;
  if(i===0){const sp=Math.min(90,Math.max(52,(kw-300)/n));for(let v=0;v<n;v++)slots.push({x:kx+84+v*sp,y:top+108});dir={x:0,y:1};
   rot={ax:kx+16,ay:top+30,al:"left"}}
  else if(i===1){const sp=Math.min(78,(rh-190)/n),y0=mid-(n-1)*sp/2;for(let v=0;v<n;v++)slots.push({x:kx1-34,y:y0+v*sp});dir={x:-1,y:0};
   rot={ax:kx1-14,ay:y0-70,al:"right"}}
  else if(i===2){const y0=mid+84,sp=Math.max(48,Math.min(66,(top+rh-20-y0)/n));for(let v=0;v<n;v++)slots.push({x:kx+36,y:y0+sp*(v+.5)});dir={x:1,y:0};
   rot={ax:kx+14,ay:y0-50,al:"left"}}
  else{const sp=Math.min(90,Math.max(48,(kw-290)/n));for(let v=0;v<n;v++)slots.push({x:kx+kw/2+(v-(n-1)/2)*sp,y:top+rh-32});dir={x:0,y:-1};
   rot={ax:kx+kw/2,ay:top+rh-146,al:"center"}}
  // nome e ocupação; a fila vira pizzinhas ao lado do texto
  cx.fillStyle=I;cx.textAlign=rot.al;cx.font=F(700,20);cx.fillText(nomeEst(e),rot.ax,rot.ay);
  const st="ocup. "+Math.round(re.taxaOcupacaoPercentual)+"% · fila "+e.fila.length;cx.font=F(400,16);cx.fillText(st,rot.ax,rot.ay+18);
  const sw=cx.measureText(st).width,mostra=Math.min(e.fila.length,8),pas=rot.al==="right"?-16:16,
   x00=rot.al==="left"?rot.ax+sw+16:rot.al==="right"?rot.ax-sw-16:rot.ax+sw/2+16;
  e.fila.slice(0,mostra).forEach((p,j)=>prato(x00+j*pas,rot.ay+13,p,7));
  if(e.fila.length>mostra){cx.fillStyle=I;cx.textAlign="left";cx.font=F(700,15);cx.fillText("+"+(e.fila.length-mostra),x00+mostra*pas-(rot.al==="right"?24:0),rot.ay+19)}
  slots.forEach((q,v)=>equipamento(e.id,q.x,q.y,i*7+v));
  slots.forEach((q,v)=>{const p=e.ocupadas[v];if(!p)return;
   prato(q.x,q.y,p.prato,12);const f=Math.min(1,(tempo-p.inicio)/p.duracao);cx.strokeStyle=I;cx.lineWidth=4;cx.beginPath();cx.arc(q.x,q.y,19,-Math.PI/2,-Math.PI/2+f*6.283);cx.stroke()});
  // cozinheiro: no posto, do lado de dentro da sala; livre, mexe-se um pouco ao redor do posto
  const folga=dir.x?{x:24,y:14}:{x:Math.min(24,(slots.length>1?Math.abs(slots[1].x-slots[0].x):60)/2-14),y:14};
  slots.forEach((q,v)=>{const wx=q.x+dir.x*46,wy=q.y+dir.y*46,
   c=cozinheiroAnda(i,v,wx,wy,{x0:wx-folga.x,x1:wx+folga.x,y0:wy-folga.y,y1:wy+folga.y},!!e.ocupadas[v],dt);
   cozinheiro(c.x,c.y,c.andando||!!e.ocupadas[v],i*7+v)})});
 // mesas espalhadas com 4 cadeiras
 snap.mesas.forEach((m,i)=>{const p=mesaPos(i);cx.lineWidth=3;cx.strokeStyle=I;cx.fillStyle=I;
  for(const [dx,dy2] of [[-31,0],[31,0],[0,-31],[0,31]]){cx.beginPath();cx.arc(p.x+dx,p.y+dy2,6,0,7);cx.fill()}
  if(Sprites.desenhar("mesa",i,p.x,p.y,48)){if(m.cliente){cx.fillStyle="rgba(30,27,24,.16)";cx.beginPath();cx.arc(p.x,p.y,19,0,7);cx.fill()}}
  else{cx.fillStyle=m.cliente?"#ddd":P;cx.beginPath();cx.arc(p.x,p.y,22,0,7);cx.fill();cx.stroke()}
  if(m.cliente&&m.cliente.estado==="comendo"&&m.cliente.prato)prato(p.x,p.y,m.cliente.prato,12);
  else{cx.fillStyle=I;cx.font=F(700,18);cx.textAlign="center";cx.fillText(m.numero,p.x,p.y+6)}});
}
const ICONE_TAM={pontos:30,dinheiro:24,exclamacao:24,interrogacao:24};
const FRASES_DESISTE=["tchau!","cansei!","vou embora!","que demora!"];
// balão de fala; "icone" é um sprite (ui/sprites.js) que vai antes do texto. Sem o sprite, usa o texto "alt".
function balao(x,y,txt,cor,b,icone,alt){cx.font=F(700,20);
 const ic=!!icone&&(icone==="pontos"||Sprites.tem(icone,0));if(icone&&!ic&&alt!=null)txt=alt;
 const iw=ic?ICONE_TAM[icone]||24:0,tw=txt?cx.measureText(txt).width:0,w=Math.max(32,tw+iw+(ic&&txt?4:0)+18),yy=y-14+b;
 cx.fillStyle=P;cx.strokeStyle=I;cx.lineWidth=3;rr(x-w/2,yy-30,w,30,11);cx.fill();cx.stroke();
 cx.beginPath();cx.moveTo(x-6,yy);cx.lineTo(x,yy+8);cx.lineTo(x+6,yy);cx.fillStyle=P;cx.fill();cx.stroke();
 cx.fillStyle=P;cx.fillRect(x-5,yy-3,10,4);
 if(!ic){cx.fillStyle=cor;cx.textAlign="center";cx.fillText(txt,x,yy-8);return}
 const x0=x-(iw+(txt?4+tw:0))/2;
 if(icone==="pontos"){cx.fillStyle=I;for(let k=0;k<3;k++){cx.beginPath();cx.arc(x0+iw/2+(k-1)*9,yy-15+Math.sin(tt*6+k*1.3)*1.6,2.9,0,7);cx.fill()}}
 else Sprites.desenhar(icone,0,x0+iw/2,yy-15,Math.min(iw,23));
 if(txt){cx.fillStyle=cor;cx.textAlign="left";cx.fillText(txt,x0+iw+4,yy-8)}}
const CAD=[[-31,0],[31,0],[0,-31],[0,31]];
function bola(c,dt){let t;if(c.saindo)t={x:8,y:DOORY()};else{const p=mesaPos(c.mesa),d=CAD[c.id%4];t={x:p.x+d[0],y:p.y+d[1]}}
 const k=1-Math.exp(-dt*3*Math.max(1,speed/1.5));c.x+=(t.x-c.x)*k;c.y+=(t.y-c.y)*k}
// cliente: sprite ou, sem imagem, a bolinha colorida
function desenharCliente(c,cor){
 if(Sprites.tem("cliente",c.id)){
  Sprites.desenhar("cliente",c.id,c.x,c.y,34);return}
 cx.fillStyle=cor;cx.strokeStyle=I;cx.lineWidth=3;cx.beginPath();cx.arc(c.x,c.y,12,0,7);cx.fill();cx.stroke()}
// traz as mesas ocupadas do Core para as "bolinhas" que andam pela tela
function sincronizarClientes(){
 const presentes=new Set();
 for(const m of snap.mesas){const c=m.cliente;if(!c)continue;presentes.add(c.id);
  let v=clientesVis.get(c.id);if(!v){v={id:c.id,x:8,y:DOORY()};clientesVis.set(c.id,v)}
  v.mesa=m.numero-1;v.estado=c.estado;v.irrit=c.irritado;v.tent=c.tentativas;v.saindo=false}
 for(const o of snap.ocorrencias){
  if(o.tipo==="perdido")visuais.push({x:8,y:DOORY(),tx:60,ty:DOORY(),ttl:1.6});
  else{const v=clientesVis.get(o.clienteId);if(v){if(o.tipo==="desistiu")v.desiste=true;if(o.irritado)v.irrit=true}}}
 for(const [id,v] of clientesVis)if(!presentes.has(id))v.saindo=true}
function draw(dt){
 fundo(dt);sincronizarClientes();
 for(const [id,c] of clientesVis){bola(c,dt);if(c.saindo&&Math.hypot(c.x-8,c.y-DOORY())<10)clientesVis.delete(id)}
 const maxPed=nucleo.config.clientes.maxTentativasPedidoAntesDesistir;
 for(const c of clientesVis.values()){const e=EST[c.estado]||EST.finalizado;
  desenharCliente(c,c.irrit?T:e[1]);
  const brava=c.desiste||(c.irrit&&c.estado!=="comendo");
  const frase=FRASES_DESISTE[c.id%FRASES_DESISTE.length];
  let txt=c.desiste?frase:(brava?"$$$ !!":e[0]);
  if(c.estado==="tentandoChamarGarcom")txt+=" "+c.tent+"/"+maxPed;
  if(c.estado==="tentandoPedirConta")txt+=" "+c.tent;
  // ícone (sprite) e o texto que fica ao lado dele; ao desistir o cliente só fala a frase
  let icone=null,resto="";
  if(c.desiste){}
  else if(c.estado==="decidindo")icone="interrogacao";
  else if(c.estado==="tentandoChamarGarcom"){icone="exclamacao";resto=c.tent+"/"+maxPed}
  else if(c.estado==="aguardandoComida")icone="pontos";
  else if(c.estado==="tentandoPedirConta"){icone="dinheiro";resto=String(c.tent)}
  else if(c.estado==="pagando"){icone="dinheiro";resto="ok"}
  const pede=c.estado==="tentandoChamarGarcom"||c.estado==="tentandoPedirConta";
  if(!c.saindo||c.desiste)balao(c.x,c.y-10,icone?resto:txt,I,pede?Math.sin(tt*8+c.id)*4:0,icone,txt);
  if(brava)Sprites.desenhar("bravo",c.id,c.x+17,c.y-14,24)} // o símbolo de bravo fica no próprio cliente, por cima do balão
 for(let i=visuais.length-1;i>=0;i--){const v=visuais[i];v.ttl-=dt;if(v.ttl<=0){visuais.splice(i,1);continue}
  v.x+=(v.tx-v.x)*(1-Math.exp(-dt*3));
  if(!Sprites.desenhar("cliente",i,v.x,v.y,34)){cx.fillStyle=T;cx.strokeStyle=I;cx.lineWidth=3;cx.beginPath();cx.arc(v.x,v.y,12,0,7);cx.fill();cx.stroke()}
  balao(v.x+20,v.y-10,"sem mesa!",I,0);Sprites.desenhar("bravo",i,v.x+17,v.y-14,24)}
 const ng=snap.garcons.length,comSprite=Sprites.tem("garcom");
 for(const s of snap.garcons){let g=garconsVis.get(s.id);const py=L.mid+(s.id-1-(ng-1)/2)*42,pick={x:L.bx+40,y:py},home={x:L.bx+30,y:py};
  if(!g){g={x:home.x,y:home.y};garconsVis.set(s.id,g)}
  let pegando=false;const key=s.tarefa+"|"+s.inicio+"|"+s.mesa;if(g.kk!==key){g.kk=key;g.sx=g.x;g.sy=g.y}
  if(s.tarefa&&s.mesa!=null){ // o movimento segue o relógio da simulação: dura exatamente o tempo da tarefa
   const mp=mesaPos(s.mesa-1),mesa={x:mp.x+30,y:mp.y-30},
    f=Math.max(0,Math.min(1,(tempo-s.inicio)/s.duracao)),ez=u=>u*u*(3-2*u),mix=(a,b,u)=>({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u}),ini={x:g.sx,y:g.sy};
   let t;
   if(s.tarefa==="levando"){if(f<.3){pegando=true;t=mix(ini,pick,ez(f/.3))}else t=mix(pick,mesa,ez((f-.3)/.7))}
   else t=mix(ini,mesa,ez(Math.min(1,f/.5)));
   g.x=t.x;g.y=t.y}
  else{const k=1-Math.exp(-dt*4*Math.max(1,speed/1.5));g.x+=(home.x-g.x)*k;g.y+=(home.y-g.y)*k}
  const ocupado=!!s.tarefa;
  if(comSprite){ // garçom com sprite: sombra no chão (cinza = ocupado) + imagem + número
   cx.fillStyle=ocupado?"#bbb":P;cx.strokeStyle=I;cx.lineWidth=2.5;cx.beginPath();cx.ellipse(g.x,g.y+14,14,5,0,0,7);cx.fill();cx.stroke();
   Sprites.desenhar("garcom",s.id,g.x,g.y,38)}
  else{ // garçom: rosto com gravata
   cx.fillStyle=ocupado?"#ddd":P;cx.strokeStyle=I;cx.lineWidth=3;cx.beginPath();cx.arc(g.x,g.y,13,0,7);cx.fill();cx.stroke();
   cx.fillStyle=I;cx.beginPath();cx.arc(g.x-4.5,g.y-2,1.9,0,7);cx.fill();cx.beginPath();cx.arc(g.x+4.5,g.y-2,1.9,0,7);cx.fill();
   cx.lineWidth=2;cx.beginPath();cx.arc(g.x,g.y+1,5,.25,Math.PI-.25);cx.stroke();
   cx.fillStyle=I;cx.beginPath();cx.moveTo(g.x,g.y+16);cx.lineTo(g.x-10,g.y+10);cx.lineTo(g.x-10,g.y+22);cx.closePath();cx.fill();
   cx.beginPath();cx.moveTo(g.x,g.y+16);cx.lineTo(g.x+10,g.y+10);cx.lineTo(g.x+10,g.y+22);cx.closePath();cx.fill();
   rr(g.x-3,g.y+13,6,6,2);cx.fill()}
  tx(String(s.id),g.x-20,g.y+5,I,15);
  if(s.prato&&pegando)prato(L.bx+66,py,s.prato,10);
  if(s.prato&&!pegando){
   if(!comSprite){cx.strokeStyle=I;cx.lineWidth=3;cx.beginPath();cx.moveTo(g.x+12,g.y+6);cx.lineTo(g.x+19,g.y+12);cx.stroke()}
   cx.fillStyle="#ddd";cx.strokeStyle=I;cx.lineWidth=2.5;cx.beginPath();cx.ellipse(g.x+26,g.y+14,15,4.5,0,0,7);cx.fill();cx.stroke();
   prato(g.x+26,g.y+8,s.prato,11)}
  if(s.tarefa)tx({anotando:"anota",levando:"leva",cobrando:"cobra"}[s.tarefa],g.x,g.y-24,I,17)}
}
// ===== Painéis =====
const aberto=id=>document.getElementById(id).classList.contains("aberto");
const pct=(a,b)=>b?Math.round(a/b*100)+"%":"0%";
function kpis(r,final){
 return [["Chegadas",r.totalChegadas],["Atendidos",r.atendidos],["Perdidos ("+pct(r.perdidosPorFaltaDeMesa,r.totalChegadas)+")",r.perdidosPorFaltaDeMesa],["Desistiram ("+pct(r.desistentesPorFaltaDeGarcom,r.totalChegadas)+")",r.desistentesPorFaltaDeGarcom],
  [final?"Irritados na conta ("+pct(r.irritadosNaConta,r.atendidos)+")":"Irritados na conta",r.irritadosNaConta],["Espera pelo prato",r.esperaMediaPeloPratoMinutos>0?f1(r.esperaMediaPeloPratoMinutos)+" min":"—"],[final?"Permanência média":"Permanência",r.atendidos?f1(r.permanenciaMediaMinutos)+" min":"—"]]
  .map(k=>`<div>${k[0]}<strong>${k[1]}</strong></div>`).join("")}
function estacoesHtml(r){
 let h="";
 r.estacoes.forEach(e=>{const o=Math.round(e.taxaOcupacaoPercentual),g=e.nome===r.gargalo;
  h+=`<div class="estacao"><span class="${g?"gargalo":""}">${NOMES[e.id]||e.nome}<small>fila média ${f1(e.tempoMedioEmFilaMinutos)} min · máx ${e.tamanhoMaximoFila}</small></span><div class="barra"><i style="width:${Math.min(100,o)}%"></i></div><span>${o}%</span></div>`});
 const oc=Math.round(r.ocupacaoMediaGarconsPercentual);
 h+=`<div class="estacao"><span>Garçons (${snap.garcons.length})<small>prato na bancada: ${f1(r.esperaMediaNaBancadaMinutos)} min</small></span><div class="barra"><i style="width:${Math.min(100,oc)}%"></i></div><span>${oc}%</span></div>`;
 return h}
function nomeGargalo(r){const e=r.estacoes.find(x=>x.nome===r.gargalo);return e?(NOMES[e.id]||e.nome):null}
function painel(){
 if(!snap)return;
 const T_=nucleo.config.tempoSimulacaoMinutos;
 document.getElementById("clock").textContent=(snap.terminou?"Fim · ":"")+hm(tempo)+" / "+hm(T_)+(!snap.terminou&&tempo>T_?" (fechou)":"");
 if(aberto("mPlacar"))document.getElementById("kpi").innerHTML=kpis(rel,false);
 if(aberto("mCozinha")){document.getElementById("est").innerHTML=estacoesHtml(rel);
  const g=nomeGargalo(rel);document.getElementById("garg").textContent=g?"Gargalo crítico: "+g:"Sem gargalo crítico por enquanto"}
 if(aberto("mEventos"))document.getElementById("log").innerHTML=snap.ultimosEventos.join("<br>");
}
// ===== Controle =====
let cenarioAtual="pad",semAtual;
function atualizarFoto(){snap=nucleo.foto(tempo);rel=nucleo.relatorio(tempo)}
function iniciar(s){
 if(s!==undefined)semAtual=s;
 nucleo=SimulaRestNucleo.criar(document.getElementById("cen").value,semAtual);semAtual=nucleo.semente;
 tempo=0;clientesVis=new Map();garconsVis=new Map();cozVis=new Map();visuais=[];
 bloquear(false);dlgF.classList.remove("aberto");dlgF.setAttribute("aria-hidden","true");document.getElementById("verRes").classList.remove("on");
 document.getElementById("semTxt").textContent="Semente: "+semAtual;
 layout();atualizarFoto();
 snap.garcons.forEach(s=>{const ng=snap.garcons.length;garconsVis.set(s.id,{x:L.bx+30,y:L.mid+(s.id-1-(ng-1)/2)*42})});
 const cardapio=nucleo.config.cardapio;
 document.getElementById("leg").innerHTML=Object.entries(EST).filter(e=>e[0]!=="finalizado").map(([k,v])=>`<span><i style="background:${v[1]}"></i>${v[0]} ${ROTULO_ESTADO[k]}</span>`).join("")+
  cardapio.map(p=>`<span><i style="background:#fff;width:22px;height:22px;text-align:center;font-style:normal;font-weight:700;font-size:16px;line-height:16px">${inicial(p)}</i>${p.nome}</span>`).join("")+"<span><i style='background:#fff'></i>garçom livre</span><span><i style='background:#ddd'></i>garçom ocupado</span>";
 painel()}
function normSemente(v){v=String(v).trim();if(!v)return Math.floor(Math.random()*2147483646)+1;
 let n;if(/^\d+$/.test(v))n=Number(v);else{n=5381;for(const ch of v)n=(n*33+ch.charCodeAt(0))>>>0}
 return((n-1)%2147483646+2147483646)%2147483646+1}
// só para notebook/computador: no celular mostra o aviso
const celular=()=>window.innerWidth<900||window.matchMedia("(hover: none) and (pointer: coarse)").matches;
let bloqueado=false;
function checar(){bloqueado=celular();document.getElementById("aviso").classList.toggle("on",bloqueado)}
function frame(now){const dt=Math.min(.1,(now-last)/1000);last=now;
 if(!bloqueado){tt+=dt;
  if(playing&&!nucleo.terminou()){tempo+=dt*speed*TEMPO_POR_SEGUNDO;nucleo.avancarAte(tempo)}
  atualizarFoto();draw(dt);
  if(snap.terminou&&!nucleo.fimMostrado){nucleo.fimMostrado=true;bloquear(true);abrirFinal()}}
 requestAnimationFrame(frame)}
document.getElementById("play").onclick=e=>{playing=!playing;e.target.textContent=playing?"Pausar":"Continuar";e.target.classList.toggle("on",playing)};
document.querySelectorAll("[data-v]").forEach(b=>b.onclick=()=>{speed=+b.dataset.v;document.querySelectorAll("[data-v]").forEach(x=>x.classList.toggle("on",x===b))});
document.querySelector('[data-v="1"]').classList.add("on");
document.getElementById("rst").onclick=()=>iniciar(nucleo.semente);document.getElementById("cen").onchange=()=>{semAtual=undefined;iniciar()};
const dlg=document.getElementById("confirma"),campoSem=document.getElementById("semente");
function abrirConfirma(){campoSem.value="";dlg.classList.add("aberto");dlg.setAttribute("aria-hidden","false");setTimeout(()=>campoSem.focus(),50)}
function fecharConfirma(){dlg.classList.remove("aberto");dlg.setAttribute("aria-hidden","true")}
function gerarNova(){if(Number(campoSem.value)>2147483646){campoSem.value="";campoSem.placeholder="máximo: 2147483646";return}const sm=normSemente(campoSem.value);fecharConfirma();iniciar(sm)}
document.getElementById("nova").onclick=abrirConfirma;
document.getElementById("cOk").onclick=gerarNova;document.getElementById("cCancela").onclick=fecharConfirma;
dlg.addEventListener("click",e=>{if(e.target===dlg)fecharConfirma()});
campoSem.addEventListener("keydown",e=>{if(e.key==="Enter")gerarNova()});
window.addEventListener("keydown",e=>{if(e.key==="Escape")fecharConfirma()});
// ===== Fim da simulação: janela com as estatísticas finais =====
const dlgF=document.getElementById("final"),btnRes=document.getElementById("verRes");
function bloquear(b){document.getElementById("play").disabled=b;document.querySelectorAll("[data-v]").forEach(x=>x.disabled=b)}
function abrirFinal(){const r=nucleo.relatorio(tempo),k=document.getElementById("cen").value;
 document.getElementById("fKpi").innerHTML=kpis(r,true);document.getElementById("fEst").innerHTML=estacoesHtml(r);
 const g=nomeGargalo(r);document.getElementById("fGarg").textContent=g?"Gargalo crítico: "+g:"Sem gargalo crítico";
 document.getElementById("fSub").textContent="Semente "+nucleo.semente+" · "+{pad:"Padrão",A:"Cenário A",B:"Cenário B"}[k]+" · "+hm(r.instante)+" simulados";
 dlgF.classList.add("aberto");dlgF.setAttribute("aria-hidden","false");btnRes.classList.remove("on")}
function fecharFinal(){const estava=dlgF.classList.contains("aberto");dlgF.classList.remove("aberto");dlgF.setAttribute("aria-hidden","true");if(estava&&nucleo.terminou())btnRes.classList.add("on")}
document.getElementById("fFechar").onclick=fecharFinal;
document.getElementById("fNova").onclick=()=>{fecharFinal();abrirConfirma()};
btnRes.onclick=abrirFinal;
window.addEventListener("keydown",e=>{if(e.key==="Escape")fecharFinal()});
// modais: placar e cozinha sobem de baixo; eventos e configuração descem de cima
const GRUPO_BAIXO=["mPlacar","mCozinha"],GRUPO_CIMA=["mEventos","mConfig"];
function mostrar(id,abrir){document.getElementById(id).classList.toggle("aberto",abrir);
 const b=document.querySelector(`[data-abre="${id}"]`);if(b)b.classList.toggle("on",abrir);if(abrir)painel()}
document.querySelectorAll("[data-abre]").forEach(b=>b.onclick=()=>{const id=b.dataset.abre,abrir=!aberto(id);
 for(const g of [GRUPO_BAIXO,GRUPO_CIMA])if(abrir&&g.includes(id))g.filter(o=>o!==id).forEach(o=>mostrar(o,false));mostrar(id,abrir)});
document.querySelectorAll("[data-fecha]").forEach(b=>b.onclick=()=>mostrar(b.dataset.fecha,false));
window.addEventListener("keydown",e=>{if(e.key==="Escape")["mPlacar","mCozinha","mEventos","mConfig"].forEach(id=>mostrar(id,false))});
window.addEventListener("resize",()=>{layout();checar()});
// ===== Tremido (configuração) =====
const ruidos=[document.getElementById("ruido"),document.getElementById("ruido2")],desls=[document.getElementById("deslocamento"),document.getElementById("deslocamento2")];
const forca=document.getElementById("forca"),fps=document.getElementById("fps"),pausa=document.getElementById("pausa");
let semente=0,timer=null,rodando=!window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function passo(){semente=(semente+1)%3;ruidos.forEach(n=>n.setAttribute("seed",semente))}
function tremer(){clearInterval(timer);if(rodando)timer=setInterval(passo,1000/Number(fps.value));pausa.textContent=rodando?"Pausar tremido":"Retomar tremido"}
forca.addEventListener("input",()=>{desls.forEach(d=>d.setAttribute("scale",forca.value));document.getElementById("forcaValor").textContent=forca.value});
fps.addEventListener("input",()=>{document.getElementById("fpsValor").textContent=fps.value;tremer()});
pausa.addEventListener("click",()=>{rodando=!rodando;tremer()});
const ui=document.getElementById("ui");
function aplicarUI(v){document.documentElement.style.setProperty("--ui",v);document.getElementById("uiValor").textContent=Math.round(v*100)+"%";layout()}
ui.addEventListener("input",()=>{aplicarUI(ui.value);try{localStorage.setItem("simularest-ui",ui.value)}catch(e){}});
try{const v=localStorage.getItem("simularest-ui");if(v){ui.value=v;aplicarUI(v)}}catch(e){}
document.getElementById("tremerCanvas").addEventListener("change",e=>cv.classList.toggle("wc",e.target.checked));
document.getElementById("usarSprites").addEventListener("change",e=>Sprites.ligar(e.target.checked));
Sprites.pre();tremer();iniciar();checar();setInterval(painel,250);requestAnimationFrame(frame);
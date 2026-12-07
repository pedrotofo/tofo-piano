/* Tofo Piano Learning: código comum a todas as telas.
   Viúvas, guardado, som (piano de cauda gravado), MIDI com o filtro da nota fantasma,
   teclado na tela e tempo de estudo. Cada tela diz o que fazer com a nota em piano.aoNota. */
"use strict";
const $ = s => document.querySelector(s);
const NOMES = ["Dó","Dó♯","Ré","Mi♭","Mi","Fá","Fá♯","Sol","Lá♭","Lá","Si♭","Si"];
const nomeNota = m => NOMES[m % 12] + (Math.floor(m / 12) - 1);
const piano = { aoNota: null, aoSoltar: null };

/* ---------- viúvas: prende as três últimas palavras de cada bloco ---------- */
function amarra(txt){
  const p = txt.replace(/\s+/g," ").trim().split(" ");
  if (p.length < 2) return txt;
  const n = Math.min(3, p.length);
  const fim = p.splice(p.length - n, n).map(w => w.replace(/-/g, "-⁠")).join(" ");
  return (p.length ? p.join(" ") + " " : "") + fim;
}
function amarraTudo(raiz = document.body){
  raiz.querySelectorAll("p, h1, h2, h3, li, small, .num span, .carregando, .resposta, footer span, .amarra").forEach(el => {
    if (el.querySelector("p, li, h2, h3, ol, ul, div")) return;
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let ultimo = null; while (tw.nextNode()) if (tw.currentNode.data.trim()) ultimo = tw.currentNode;
    if (!ultimo) return;
    if (ultimo.parentElement === el && !el.querySelector("label, b, a, em")) ultimo.data = amarra(ultimo.data);
    else ultimo.data = ultimo.data.replace(/ (\S+)\s*$/, " $1");
  });
}
const escreve = (el, txt) => { if (el) el.textContent = amarra(txt); };

/* ---------- guardado entre visitas ---------- */
const guarda = {
  ler(k, d){ try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  pôr(k, v){ localStorage.setItem(k, JSON.stringify(v)); }
};
const hojeChave = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/* ---------- piano de cauda gravado (Salamander Grand Piano) ---------- */
let cauda = null, caudaPronto = false;
function carregaCauda(){
  if (cauda || !window.Tone) return;
  const urls = {};
  ["A0","C1","D#1","F#1","A1","C2","D#2","F#2","A2","C3","D#3","F#3","A3","C4","D#4","F#4","A4","C5","D#5","F#5","A5","C6","D#6","F#6","A6","C7","D#7","F#7","A7","C8"]
    .forEach(n => urls[n] = n.replace("#", "s") + ".mp3");
  const reverb = new Tone.Reverb({ decay: 2.8, wet: .18 }).toDestination();
  cauda = new Tone.Sampler({ urls, release: 1.2, baseUrl: "https://tonejs.github.io/audio/salamander/",
    onload: () => { caudaPronto = true; atualizaSom(); } }).connect(reverb);
}
function somLocal(m, vel = 70, dur = 1){
  if (!caudaPronto) return;
  if (Tone.context.state !== "running") Tone.start();
  cauda.triggerAttackRelease(Tone.Frequency(m, "midi").toNote(), Math.max(.15, dur), undefined, Math.min(1, .25 + vel / 127 * .75));
}
function calaLocal(){ if (caudaPronto) cauda.releaseAll(); }
/* ---------- metrônomo: liga e desliga num botão, vem desligado e o app lembra a escolha ----------
   iniciaMetronomo(botão, () => segundos entre batidas). Toca um clique curto no alto-falante do computador,
   à parte do som do piano, e segue o andamento da tela a cada batida. */
const metronomo = {
  ligado: false, ctx: null, proxima: 0, timer: 0, intervalo: () => 1, botao: null,
  inicia(botao, intervalo){
    this.botao = botao; this.intervalo = intervalo;
    botao.addEventListener("click", () => this.liga(!this.ligado));
    this.liga(guarda.ler("metronomo", false), true);
  },
  liga(v, inicio){
    this.ligado = !!v;
    if (!inicio) guarda.pôr("metronomo", this.ligado);
    this.botao?.setAttribute("aria-pressed", this.ligado);
    if (this.botao) this.botao.title = this.botao.ariaLabel = this.ligado ? "Desligar o metrônomo" : "Ligar o metrônomo";
    clearTimeout(this.timer);
    if (!this.ligado) return;
    this.ctx ??= new AudioContext();
    if (this.ctx.state !== "running") this.ctx.resume();
    this.proxima = this.ctx.currentTime + .08;
    this.agenda();
  },
  /* agenda as batidas com um pouco de folga, no relógio do áudio, para não atrasar quando a página pesa */
  agenda(){
    if (!this.ligado) return;
    if (this.ctx.state === "running"){
      while (this.proxima < this.ctx.currentTime + .15){ this.clique(this.proxima); this.proxima += Math.max(.2, this.intervalo()); }
    } else this.proxima = this.ctx.currentTime + .08;
    this.timer = setTimeout(() => this.agenda(), 40);
  },
  clique(t){
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.value = 1500; o.type = "sine";
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .002); g.gain.exponentialRampToValueAtTime(.0001, t + .05);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + .06);
  }
};
addEventListener("pointerdown", () => { if (metronomo.ctx && metronomo.ctx.state !== "running") metronomo.ctx.resume(); }, { capture: true });

/* o navegador só libera o som depois de um clique */
addEventListener("pointerdown", () => { if (window.Tone && Tone.context.state !== "running") Tone.start(); }, { capture: true });

/* ---------- MIDI ---------- */
let entrada = null, saida = null, fantasmas = 0;
const presas = new Map();          // nota -> momento em que foi apertada
let ultimoLiga = -1e9;
function tocaNoPiano(m, vel, segundos){
  if (saida){
    saida.send([0x90, m, vel]);
    saida.send([0x80, m, 0], performance.now() + segundos * 1000);
  } else somLocal(m, vel, segundos);
}
function calaPiano(){ if (saida) for (let n = 21; n <= 108; n++) saida.send([0x80, n, 0]); calaLocal(); }

/* de onde sai o som: piano de cauda gravado ou alguma saída MIDI */
let saidas = [], somEscolhido = guarda.ler("som", null);
function atualizaSom(){
  const sel = $("#som");
  let v = "cauda";
  const doPiano = saidas.find(s => /piano|yamaha|digital/i.test(s.name));
  if (somEscolhido === "cauda" || saidas.some(s => s.id === somEscolhido)) v = somEscolhido;
  else if (doPiano) v = doPiano.id;
  if (sel){
    sel.innerHTML = "";
    const op = (val, t) => { const o = document.createElement("option"); o.value = val; o.textContent = t; sel.append(o); };
    op("cauda", caudaPronto ? "Piano de cauda gravado" : "Piano de cauda gravado (carregando)");
    saidas.forEach(s => op(s.id, /wavetable/i.test(s.name) ? "Sintetizador do Windows" : "Alto-falantes do " + s.name));
    sel.value = v;
    if (!sel._ligado){
      sel._ligado = true;
      sel.addEventListener("change", e => { calaPiano(); somEscolhido = e.target.value; guarda.pôr("som", somEscolhido); atualizaSom(); tocaNoPiano(60, 60, .8); });
    }
  }
  saida = v === "cauda" ? null : saidas.find(s => s.id === v) || null;
}

function aoLigar(m, vel, t){
  /* filtro da nota fantasma: Si que chega junto com Fá e Lá apertados (defeito do teclado) */
  if (m % 12 === 11 && presas.has(m - 6) && presas.has(m - 2) && t - ultimoLiga < 6){
    fantasmas++; atualizaStatus(); return;
  }
  ultimoLiga = t; presas.set(m, t); estudo.toque();
  teclas[m]?.classList.add("press");
  piano.aoNota?.(m, vel);
}
function aoSoltar(m){ presas.delete(m); teclas[m]?.classList.remove("press"); piano.aoSoltar?.(m); }

/* tempo de estudo: conta o tempo entre notas tocadas, ignorando pausas de mais de 20 s */
const estudo = {
  dias: guarda.ler("dias", {}), ultimo: 0,
  hoje: () => hojeChave(),
  toque(){
    const agora = Date.now(), dif = agora - this.ultimo; this.ultimo = agora;
    if (dif > 20000) return this.mostra();
    const h = this.hoje(); this.dias[h] = (this.dias[h] || 0) + dif / 1000;
    if (!this._salva) this._salva = setTimeout(() => { guarda.pôr("dias", this.dias); this._salva = null; }, 3000);
    this.mostra();
  },
  minutosHoje(){ return Math.floor((this.dias[this.hoje()] || 0) / 60); },
  seguidos(){
    let n = 0; const d = new Date();
    if (!(this.dias[this.hoje()] >= 60)) d.setDate(d.getDate() - 1);   /* hoje ainda conta se tocar */
    for (;;){
      if (this.dias[hojeChave(d)] >= 60){ n++; d.setDate(d.getDate() - 1); } else return n;
    }
  },
  mostra(){
    const a = $("#n-minutos"), b = $("#n-dias");
    if (a) a.textContent = this.minutosHoje();
    if (b) b.textContent = this.seguidos();
  }
};

function atualizaStatus(){
  const el = $("#status"); if (!el) return;
  el.classList.toggle("on", !!entrada);
  let t = entrada ? "Piano conectado" : "Piano não encontrado. Ligue pelo USB";
  if (entrada && fantasmas) t += `, ${fantasmas} notas fantasmas filtradas`;
  el.querySelector("span").textContent = t;
}
async function iniciaMIDI(){
  if (!navigator.requestMIDIAccess){ const s = $("#status span"); if (s) s.textContent = "Este navegador não lê MIDI. Use Chrome ou Edge"; return; }
  try {
    const acc = await navigator.requestMIDIAccess();
    const escolhe = () => {
      const ins = [...acc.inputs.values()], outs = [...acc.outputs.values()];
      const pref = l => l.find(d => /piano|yamaha|digital/i.test(d.name)) || l[0] || null;
      if (entrada) entrada.onmidimessage = null;
      entrada = pref(ins); saidas = outs; atualizaSom();
      if (entrada) entrada.onmidimessage = e => {
        const [st, n, v] = e.data, tipo = st & 0xf0;
        if (tipo === 0x90 && v > 0) aoLigar(n, v, e.timeStamp);
        else if (tipo === 0x80 || tipo === 0x90) aoSoltar(n);
      };
      atualizaStatus();
    };
    acc.onstatechange = escolhe; escolhe();
  } catch { const s = $("#status span"); if (s) s.textContent = "O navegador não deu acesso ao MIDI"; }
}

/* ---------- teclado na tela ---------- */
const teclas = {};
function montaTeclado(){
  const el = $("#teclado"); if (!el) return;
  const brancas = [];
  for (let m = 21; m <= 108; m++) if (![1,3,6,8,10].includes(m % 12)) brancas.push(m);
  const w = 100 / brancas.length;
  brancas.forEach((m, i) => {
    const k = document.createElement("div");
    k.className = "tecla b"; k.style.left = (i * w) + "%"; k.style.width = w + "%";
    if (m % 12 === 0){ const s = document.createElement("small"); s.textContent = nomeNota(m); k.append(s); }
    el.append(k); teclas[m] = k;
  });
  for (let m = 21; m <= 108; m++) if ([1,3,6,8,10].includes(m % 12)){
    const i = brancas.indexOf(m - 1), k = document.createElement("div");
    k.className = "tecla p"; k.style.left = ((i + 1) * w - w * .3) + "%"; k.style.width = (w * .6) + "%";
    el.append(k); teclas[m] = k;
  }
  Object.entries(teclas).forEach(([m, k]) => {
    m = +m;
    k.addEventListener("pointerdown", e => { e.preventDefault(); tocaNoPiano(m, 70, .6); aoLigar(m, 70, performance.now() + 100); });
    k.addEventListener("pointerup", () => aoSoltar(m));
    k.addEventListener("pointerleave", () => aoSoltar(m));
  });
}
function limpaTeclas(...cls){ Object.values(teclas).forEach(k => k.classList.remove(...cls)); }
function mostraTecla(m){
  const k = teclas[m], w = k?.closest(".teclado-wrap"); if (!k || !w) return;
  const r = k.getBoundingClientRect(), rw = w.getBoundingClientRect();
  if (r.left < rw.left || r.right > rw.right) w.scrollLeft += r.left - rw.left - rw.width / 2;
}

/* progresso de uma peça (mapa de compassos): 3 vezes sem erro com as duas mãos = compasso pleno */
function progressoPeca(chave, total){
  const st = guarda.ler("stats-" + chave, {});
  let soma = 0;
  for (let c = 1; c <= total; c++) soma += Math.min(3, st[c]?.duas || 0);
  return total ? soma / (total * 3) : 0;
}

/* começo comum: só liga o que a tela tem */
function iniciaPiano({ teclado = true } = {}){
  carregaCauda(); atualizaSom();
  if (teclado) montaTeclado();
  estudo.mostra(); iniciaMIDI();
  amarraTudo();
  document.fonts?.ready.then(() => amarraTudo());
}

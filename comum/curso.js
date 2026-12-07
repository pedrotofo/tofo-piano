/* O curso: níveis de técnica ("Nível 1 — Cinco dedos"), exercícios gerados como MusicXML,
   progresso guardado e a escolha da aula do dia. */
"use strict";

/* ---------- MusicXML ---------- */
/* nota: { p: ["C", 0, 4] ou null para pausa, d: duração em semicolcheias (16 = semibreve), dedo } */
const TIPO = { 16: "whole", 12: "half", 8: "half", 6: "quarter", 4: "quarter", 3: "eighth", 2: "eighth", 1: "16th" };
function notaXML(n, pauta, voz){
  const ponto = [12, 6, 3].includes(n.d) ? "<dot/>" : "";
  if (!n.p) return `<note><rest${n.d === 16 ? ' measure="yes"' : ""}/><duration>${n.d}</duration><voice>${voz}</voice>${n.d === 16 ? "" : `<type>${TIPO[n.d]}</type>${ponto}`}<staff>${pauta}</staff></note>`;
  const [s, a, o] = n.p;
  const dedo = n.dedo ? `<notations><technical><fingering placement="${pauta === 1 ? "above" : "below"}">${n.dedo}</fingering></technical></notations>` : "";
  return `<note>${n.acorde ? "<chord/>" : ""}<pitch><step>${s}</step>${a ? `<alter>${a}</alter>` : ""}<octave>${o}</octave></pitch><duration>${n.d}</duration><voice>${voz}</voice><type>${TIPO[n.d]}</type>${ponto}<staff>${pauta}</staff>${dedo}</note>`;
}
/* divide uma linha de notas em compassos de 4/4 */
function emCompassos(notas){
  const out = []; let atual = [], soma = 0;
  for (const n of notas){
    /* o compasso só fecha na próxima nota que não é do mesmo acorde */
    if (!n.acorde && soma >= 16){ out.push(atual); atual = []; soma = 0; }
    atual.push(n); if (!n.acorde) soma += n.d;
  }
  if (atual.length) out.push(atual);
  return out;
}
function geraXML({ fifths = 0, dir = null, esq = null }){
  const cd = dir ? emCompassos(dir) : null, ce = esq ? emCompassos(esq) : null;
  const total = Math.max(cd?.length || 0, ce?.length || 0);
  const pausa = [{ p: null, d: 16 }];
  let medidas = "";
  for (let i = 0; i < total; i++){
    const attrs = i ? "" : `<attributes><divisions>4</divisions><key><fifths>${fifths}</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef></attributes>`;
    const fim = i === total - 1 ? `<barline location="right"><bar-style>light-heavy</bar-style></barline>` : "";
    medidas += `<measure number="${i + 1}">${attrs}${(cd?.[i] || pausa).map(n => notaXML(n, 1, 1)).join("")}<backup><duration>16</duration></backup>${(ce?.[i] || pausa).map(n => notaXML(n, 2, 2)).join("")}${fim}</measure>`;
  }
  return `<?xml version="1.0" encoding="UTF-8"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name print-object="no">Piano</part-name></score-part></part-list><part id="P1">${medidas}</part></score-partwise>`;
}

/* ---------- escalas escritas com a grafia certa ---------- */
const LETRAS = ["C","D","E","F","G","A","B"];
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const MODOS = { maior: [0,2,4,5,7,9,11], menor: [0,2,3,5,7,8,10], harmonica: [0,2,3,5,7,8,11] };
/* graus 1 a n a partir da tônica [letra, alteração, oitava] */
function graus(tonica, modo, n = 8){
  const [L, A, O] = tonica, i0 = LETRAS.indexOf(L), base = SEMI[L] + A + 12 * O;
  const out = [];
  for (let g = 0; g < n; g++){
    const li = (i0 + g) % 7, oit = O + Math.floor((i0 + g) / 7);
    const alvo = base + MODOS[modo][g % 7] + 12 * Math.floor(g / 7);
    out.push([LETRAS[li], alvo - (SEMI[LETRAS[li]] + 12 * oit), oit]);
  }
  return out;
}

/* ---------- nível 1: posição de cinco dedos ---------- */
/* sobe e desce duas vezes, depois o acorde quebrado 1-3-5-3 e a tônica longa */
function cincoDedos(tonica, modo, maos){
  const gd = graus(tonica, modo, 5);
  const ge = graus([tonica[0], tonica[1], tonica[2] - 1], modo, 5);
  const ordem = [0,1,2,3, 4,3,2,1, 0,1,2,3, 4,3,2,1, 0,2,4,2];
  const linha = (g, dedos) => [...ordem.map(k => ({ p: g[k], d: 4, dedo: dedos[k] })), { p: g[0], d: 16, dedo: dedos[0] }];
  return {
    dir: maos === "esquerda" ? null : linha(gd, [1,2,3,4,5]),
    esq: maos === "direita" ? null : linha(ge, [5,4,3,2,1])
  };
}

/* ---------- níveis 2 a 5: escalas, acordes, arpejos e Hanon ---------- */
/* oitava da tônica: tom[2] na mão direita; oe (ou tom[2] - 1) na esquerda, para caber na pauta de Fá */
const oitE = ex => ex.oe ?? ex.tom[2] - 1;
const alturas = (ex, oit, n) => graus([ex.tom[0], ex.tom[1], oit], ex.modo, n);
/* posições 0 → n-1 → 0, "vezes" idas e voltas */
function sobeDesce(n, vezes = 1){
  const idx = [0];
  for (let v = 0; v < vezes; v++){ for (let k = 1; k < n; k++) idx.push(k); for (let k = n - 2; k >= 0; k--) idx.push(k); }
  return idx;
}
/* uma nota por posição, o dedo segue a posição; a última nota fecha o compasso */
function linhaDe(alt, idx, dedos, d){
  const total = (idx.length - 1) * d, ultima = 16 - total % 16;
  return idx.map((k, i) => ({ p: alt[k], d: i === idx.length - 1 ? ultima : d, dedo: dedos[k] }));
}
const pausas = k => Array.from({ length: k }, () => ({ p: null, d: 16 }));
const nCompassos = notas => notas.reduce((s, n) => s + (n.acorde ? 0 : n.d), 0) / 16;
/* mão direita, mão esquerda, as duas juntas ou uma depois da outra (seq) */
function maosDe(ex, dir, esq){
  if (ex.maos === "direita") return { dir, esq: null };
  if (ex.maos === "esquerda") return { dir: null, esq };
  if (ex.seq) return { dir: [...dir, ...pausas(nCompassos(esq))], esq: [...pausas(nCompassos(dir)), ...esq] };
  return { dir, esq };
}
/* dedilhado de subida; na descida cada nota mantém o dedo da subida */
const DEDOS = {
  escala1: { dir: L => L === "F" ? [1,2,3,4,1,2,3,4] : [1,2,3,1,2,3,4,5], esq: () => [5,4,3,2,1,3,2,1] },
  escala2: { dir: L => L === "F" ? [1,2,3,4,1,2,3,1,2,3,4,1,2,3,4] : [1,2,3,1,2,3,4,1,2,3,1,2,3,4,5],
             esq: () => [5,4,3,2,1,3,2,1,4,3,2,1,3,2,1] },
  arpejo1: { dir: () => [1,2,3,5], esq: () => [5,4,2,1] },
  arpejo2: { dir: () => [1,2,3,1,2,3,5], esq: () => [5,4,2,1,4,2,1] }
};
/* escala de uma ou duas oitavas, sobe e desce; semínimas (d 4) ou colcheias (d 2) */
function escala(ex){
  const oit = ex.oitavas || 1, n = 7 * oit + 1, dd = DEDOS["escala" + oit], idx = sobeDesce(n), d = ex.d || 4;
  return maosDe(ex, linhaDe(alturas(ex, ex.tom[2], n), idx, dd.dir(ex.tom[0]), d),
                    linhaDe(alturas(ex, oitE(ex), n), idx, dd.esq(ex.tom[0]), d));
}
/* arpejo: tônica, terça e quinta, sobe e desce duas vezes */
function arpejo(ex){
  const oit = ex.oitavas || 1, pos = oit === 1 ? [0,2,4,7] : [0,2,4,7,9,11,14], dd = DEDOS["arpejo" + oit];
  const idx = sobeDesce(pos.length, 2), d = ex.d || 4;
  const alt = o => { const g = alturas(ex, o, 15); return pos.map(k => g[k]); };
  return maosDe(ex, linhaDe(alt(ex.tom[2]), idx, dd.dir(), d), linhaDe(alt(oitE(ex)), idx, dd.esq(), d));
}
/* tríade em bloco: fundamental, 1ª inversão, 2ª inversão, fundamental uma oitava acima, e volta */
function acordes(ex){
  const pos = [[0,2,4], [2,4,7], [4,7,9], [7,9,11]];
  const dir = [[1,3,5], [1,2,5], [1,3,5], [1,3,5]], esq = [[5,3,1], [5,3,1], [5,2,1], [5,3,1]];
  const ordem = [0,1,2,3,2,1,0], dur = [8,8,8,8,8,8,16];
  const mk = (o, dedos) => { const g = alturas(ex, o, 12);
    return ordem.flatMap((p, i) => pos[p].map((k, j) => ({ p: g[k], d: dur[i], dedo: dedos[p][j], acorde: j > 0 }))); };
  return maosDe(ex, mk(ex.tom[2], dir), mk(oitE(ex), esq));
}
/* Hanon 1 a 5, versão de uma oitava: sobe 7 grupos, desce 7 em espelho, tônica longa.
   O dedilhado aparece no primeiro grupo de cada sentido, como no livro. */
const HANON = {
  1: { sobe: [0,2,3,4,5,4,3,2], dir: [1,2,3,4,5,4,3,2], esq: [5,4,3,2,1,2,3,4] },
  2: { sobe: [0,2,5,4,3,4,3,2], dir: [1,2,5,4,3,4,3,2], esq: [5,3,1,2,3,2,3,4] },
  3: { sobe: [0,2,5,4,3,2,3,4], dir: [1,2,5,4,3,2,3,4], esq: [5,3,1,2,3,4,3,2] },
  4: { sobe: [0,1,0,2,5,4,3,2], dir: [1,2,1,3,5,4,3,2], esq: [5,4,5,3,1,2,3,4] },
  5: { sobe: [0,5,4,5,3,4,2,3], dir: [1,5,4,5,3,4,2,3], esq: [5,1,2,1,3,2,4,3] }
};
function hanon(ex){
  const h = HANON[ex.n];
  const mk = (o, dSobe, dDesce) => {
    const g = alturas(ex, o, 12), out = [];
    for (let s = 0; s <= 6; s++) h.sobe.forEach((x, i) => out.push({ p: g[s + x], d: 1, dedo: s === 0 ? dSobe[i] : 0 }));
    for (let s = 11; s >= 5; s--) h.sobe.forEach((x, i) => out.push({ p: g[s - x], d: 1, dedo: s === 11 ? dDesce[i] : 0 }));
    out.push({ p: g[0], d: 16, dedo: dSobe[0] });
    return out;
  };
  /* na descida, cada mão usa o dedilhado que a outra usou na subida */
  return maosDe(ex, mk(ex.tom[2], h.dir, h.esq), mk(oitE(ex), h.esq, h.dir));
}

const NIVEIS_TECNICA = [
  { nome: "Cinco dedos",
    sub: "A mão parada sobre cinco teclas vizinhas, um dedo para cada nota.",
    porque: "Antes de escalas, a mão aprende a ficar redonda e solta, e cada dedo aprende a tocar sozinho com o mesmo peso. É a base de tudo, inclusive do canto calmo de Satie.",
    exercicios: [
      { id: "cd-do-md", nome: "Dó maior, mão direita", tom: ["C",0,4], modo: "maior", fifths: 0, maos: "direita" },
      { id: "cd-do-me", nome: "Dó maior, mão esquerda", tom: ["C",0,4], modo: "maior", fifths: 0, maos: "esquerda" },
      { id: "cd-do", nome: "Dó maior, mãos juntas", tom: ["C",0,4], modo: "maior", fifths: 0, maos: "duas" },
      { id: "cd-sol", nome: "Sol maior, mãos juntas", tom: ["G",0,4], modo: "maior", fifths: 1, maos: "duas" },
      { id: "cd-fa", nome: "Fá maior, mãos juntas", tom: ["F",0,4], modo: "maior", fifths: -1, maos: "duas" },
      { id: "cd-re", nome: "Ré maior, mãos juntas", tom: ["D",0,4], modo: "maior", fifths: 2, maos: "duas" },
      { id: "cd-la-m", nome: "Lá menor, mãos juntas", tom: ["A",0,4], modo: "menor", fifths: 0, maos: "duas" }
    ] },
  { nome: "Escalas maiores",
    sub: "Uma oitava, mãos separadas, pelo ciclo das quintas: Dó, Sol, Ré, Lá, Mi e Fá.",
    porque: "A passagem do polegar por baixo da mão é o primeiro movimento que tira o pianista da posição fixa. Na subida, o polegar passa por baixo do dedo 3; na descida, o 3 passa por cima do polegar.",
    exercicios: [
      { id: "es-do", nome: "Dó maior", tipo: "escala", tom: ["C",0,4], oe: 3, modo: "maior", fifths: 0, maos: "duas", seq: true },
      { id: "es-sol", nome: "Sol maior", tipo: "escala", tom: ["G",0,4], oe: 2, modo: "maior", fifths: 1, maos: "duas", seq: true },
      { id: "es-re", nome: "Ré maior", tipo: "escala", tom: ["D",0,4], oe: 3, modo: "maior", fifths: 2, maos: "duas", seq: true },
      { id: "es-la", nome: "Lá maior", tipo: "escala", tom: ["A",0,4], oe: 2, modo: "maior", fifths: 3, maos: "duas", seq: true },
      { id: "es-mi", nome: "Mi maior", tipo: "escala", tom: ["E",0,4], oe: 2, modo: "maior", fifths: 4, maos: "duas", seq: true },
      { id: "es-fa", nome: "Fá maior", tipo: "escala", tom: ["F",0,4], oe: 3, modo: "maior", fifths: -1, maos: "duas", seq: true }
    ] },
  { nome: "Acordes e inversões",
    sub: "Tríades maiores e menores no estado fundamental, primeira e segunda inversão.",
    porque: "Satie e o prelúdio nº 20 de Chopin são feitos de acordes. Encontrar a inversão sem olhar é metade da leitura. A mão toca as três notas juntas e desliza para a próxima posição sem levantar demais.",
    exercicios: [
      { id: "ac-do", nome: "Dó maior", tipo: "acordes", tom: ["C",0,4], oe: 2, modo: "maior", fifths: 0, maos: "duas", seq: true },
      { id: "ac-do-m", nome: "Dó menor", tipo: "acordes", tom: ["C",0,4], oe: 2, modo: "menor", fifths: -3, maos: "duas", seq: true },
      { id: "ac-sol", nome: "Sol maior, mãos juntas", tipo: "acordes", tom: ["G",0,3], oe: 2, modo: "maior", fifths: 1, maos: "duas" },
      { id: "ac-fa", nome: "Fá maior, mãos juntas", tipo: "acordes", tom: ["F",0,4], oe: 2, modo: "maior", fifths: -1, maos: "duas" },
      { id: "ac-re", nome: "Ré maior, mãos juntas", tipo: "acordes", tom: ["D",0,4], oe: 2, modo: "maior", fifths: 2, maos: "duas" },
      { id: "ac-la-m", nome: "Lá menor, mãos juntas", tipo: "acordes", tom: ["A",0,3], oe: 2, modo: "menor", fifths: 0, maos: "duas" },
      { id: "ac-mi-m", nome: "Mi menor, mãos juntas", tipo: "acordes", tom: ["E",0,4], oe: 2, modo: "menor", fifths: 1, maos: "duas" },
      { id: "ac-re-m", nome: "Ré menor, mãos juntas", tipo: "acordes", tom: ["D",0,4], oe: 2, modo: "menor", fifths: -1, maos: "duas" }
    ] },
  { nome: "Arpejos, escalas menores e Hanon",
    sub: "Arpejos de uma oitava, escalas menores harmônicas e os cinco primeiros Hanon.",
    porque: "Os arpejos largos da mão esquerda de Clair de lune e da Gymnopédie começam aqui. No Hanon, cada dedo levanta e cai com o mesmo peso; comece devagar e só suba o andamento com as voltas limpas.",
    exercicios: [
      { id: "ar-do", nome: "Arpejo de Dó maior", tipo: "arpejo", tom: ["C",0,4], oe: 3, modo: "maior", fifths: 0, maos: "duas", seq: true },
      { id: "ar-sol", nome: "Arpejo de Sol maior", tipo: "arpejo", tom: ["G",0,4], oe: 2, modo: "maior", fifths: 1, maos: "duas", seq: true },
      { id: "ar-la-m", nome: "Arpejo de Lá menor", tipo: "arpejo", tom: ["A",0,4], oe: 2, modo: "menor", fifths: 0, maos: "duas", seq: true },
      { id: "ar-mi-m", nome: "Arpejo de Mi menor", tipo: "arpejo", tom: ["E",0,4], oe: 2, modo: "menor", fifths: 1, maos: "duas", seq: true },
      { id: "em-la", nome: "Lá menor harmônica", tipo: "escala", tom: ["A",0,4], oe: 2, modo: "harmonica", fifths: 0, maos: "duas", seq: true },
      { id: "em-mi", nome: "Mi menor harmônica", tipo: "escala", tom: ["E",0,4], oe: 2, modo: "harmonica", fifths: 1, maos: "duas", seq: true },
      { id: "em-re", nome: "Ré menor harmônica", tipo: "escala", tom: ["D",0,4], oe: 3, modo: "harmonica", fifths: -1, maos: "duas", seq: true },
      { id: "em-do", nome: "Dó menor harmônica", tipo: "escala", tom: ["C",0,4], oe: 3, modo: "harmonica", fifths: -3, maos: "duas", seq: true },
      { id: "ha-1", nome: "Hanon nº 1", tipo: "hanon", n: 1, tom: ["C",0,4], oe: 2, modo: "maior", fifths: 0, maos: "duas" },
      { id: "ha-2", nome: "Hanon nº 2", tipo: "hanon", n: 2, tom: ["C",0,4], oe: 2, modo: "maior", fifths: 0, maos: "duas" },
      { id: "ha-3", nome: "Hanon nº 3", tipo: "hanon", n: 3, tom: ["C",0,4], oe: 2, modo: "maior", fifths: 0, maos: "duas" },
      { id: "ha-4", nome: "Hanon nº 4", tipo: "hanon", n: 4, tom: ["C",0,4], oe: 2, modo: "maior", fifths: 0, maos: "duas" },
      { id: "ha-5", nome: "Hanon nº 5", tipo: "hanon", n: 5, tom: ["C",0,4], oe: 2, modo: "maior", fifths: 0, maos: "duas" }
    ] },
  { nome: "Duas oitavas e Czerny", estudos: true,   /* os estudos (ESTUDOS) abrem em musica.html */
    sub: "Escalas e arpejos em duas oitavas, mãos juntas, em colcheias, e quatro estudos de Czerny.",
    porque: "Com isso a técnica deixa de ser o assunto e a música passa a ser. As duas mãos passam o polegar em lugares diferentes: devagar até a passagem ficar igual nas duas.",
    exercicios: [
      { id: "do-es-do", nome: "Escala de Dó maior", tipo: "escala", oitavas: 2, d: 2, tom: ["C",0,4], oe: 2, modo: "maior", fifths: 0, maos: "duas" },
      { id: "do-es-sol", nome: "Escala de Sol maior", tipo: "escala", oitavas: 2, d: 2, tom: ["G",0,3], oe: 2, modo: "maior", fifths: 1, maos: "duas" },
      { id: "do-es-fa", nome: "Escala de Fá maior", tipo: "escala", oitavas: 2, d: 2, tom: ["F",0,4], oe: 2, modo: "maior", fifths: -1, maos: "duas" },
      { id: "do-es-la-m", nome: "Escala de Lá menor harmônica", tipo: "escala", oitavas: 2, d: 2, tom: ["A",0,3], oe: 2, modo: "harmonica", fifths: 0, maos: "duas" },
      { id: "do-ar-do", nome: "Arpejo de Dó maior", tipo: "arpejo", oitavas: 2, d: 2, tom: ["C",0,4], oe: 2, modo: "maior", fifths: 0, maos: "duas" },
      { id: "do-ar-sol", nome: "Arpejo de Sol maior", tipo: "arpejo", oitavas: 2, d: 2, tom: ["G",0,3], oe: 2, modo: "maior", fifths: 1, maos: "duas" },
      { id: "do-ar-la-m", nome: "Arpejo de Lá menor", tipo: "arpejo", oitavas: 2, d: 2, tom: ["A",0,3], oe: 2, modo: "menor", fifths: 0, maos: "duas" },
      { id: "do-ar-mi-m", nome: "Arpejo de Mi menor", tipo: "arpejo", oitavas: 2, d: 2, tom: ["E",0,4], oe: 2, modo: "menor", fifths: 1, maos: "duas" }
    ] }
];
const nomeNivel = i => `Nível ${i + 1} — ${NIVEIS_TECNICA[i].nome}`;
const todosExercicios = () => NIVEIS_TECNICA.flatMap((n, ni) => (n.exercicios || []).map(e => ({ ...e, nivel: ni })));
/* como as mãos tocam, numa frase */
const textoMaos = ex => ex.maos !== "duas" ? "Uma mão de cada vez." : ex.seq ? "Mão direita, depois a esquerda." : !ex.tipo ? "Mãos juntas, em oitavas." : "Mãos juntas.";
/* ---------- aquecimento: opcional, fora dos níveis e fora da aula do dia ---------- */
/* escala de uma oitava, sobe e desce, em semínimas; a tônica final é mínima para fechar os 4 compassos */
const AQUECIMENTO = { nome: "Aquecimento",
  sub: "Opcional. Mãos soltas e uma escala lenta, antes de começar.",
  porque: "Antes de tocar, sacuda as mãos, gire os pulsos devagar e solte os ombros. Depois, a escala bem lenta: o polegar passa por baixo sem a mão pular.",
  exercicios: [
    { id: "aq-do-md", nome: "Escala lenta de Dó maior, mão direita", tom: ["C",0,4], modo: "maior", fifths: 0, maos: "direita", tipo: "escala", nivel: -1 },
    { id: "aq-do-me", nome: "Escala lenta de Dó maior, mão esquerda", tom: ["C",0,4], modo: "maior", fifths: 0, maos: "esquerda", tipo: "escala", nivel: -1 }
  ] };
const GERADORES = { escala, arpejo, acordes, hanon };
function xmlDoExercicio(ex){
  const notas = ex.tipo ? GERADORES[ex.tipo](ex) : cincoDedos(ex.tom, ex.modo, ex.maos);
  return geraXML({ fifths: ex.fifths, ...notas });
}

/* ---------- progresso ---------- */
const PLENO = 3;   // três voltas sem erro, com as mãos que o exercício pede
const tecnica = {
  dados: guarda.ler("tecnica", {}),
  de(id){ return this.dados[id] ??= { limpas: 0, voltas: 0, erros: 0 }; },
  registra(ex, r){
    const s = this.de(ex.id);
    s.voltas++; s.erros += r.erros;
    const valeu = r.limpa && ex.maos === r.mao;
    if (valeu) s.limpas++;
    s.ultima = hojeChave();
    guarda.pôr("tecnica", this.dados);
    return valeu;
  },
  fração(id){ return Math.min(PLENO, this.dados[id]?.limpas || 0) / PLENO; },
  pleno(id){ return this.fração(id) >= 1; },
  progressoNivel(ni){
    const ex = NIVEIS_TECNICA[ni]?.exercicios; if (!ex) return 0;
    return ex.reduce((s, e) => s + this.fração(e.id), 0) / ex.length;
  },
  /* o nível atual é o primeiro que ainda não está pleno; os seguintes ficam fechados */
  nivelAtual(){
    for (let i = 0; i < NIVEIS_TECNICA.length; i++){
      if (!NIVEIS_TECNICA[i].exercicios || this.progressoNivel(i) < 1) return i;
    }
    return NIVEIS_TECNICA.length - 1;
  },
  proximo(){
    let ni = this.nivelAtual(); if (!NIVEIS_TECNICA[ni].exercicios) ni = 0;
    const ex = NIVEIS_TECNICA[ni].exercicios;
    return { ...(ex.find(e => !this.pleno(e.id)) || ex[ex.length - 1]), nivel: ni };
  }
};

/* ---------- repertório ---------- */
/* nível: 1 é o mais fácil, 5 o mais difícil; a lista aparece nessa ordem e nenhuma peça fica travada */
/* pedal: de quanto em quanto tempo (em frações da semibreve) o Ouvir troca o pedal; sem ele, som seco */
/* peças prontas: chave (progresso em stats-<chave>), arquivo em partituras/, total de compassos,
   bpm de base na semínima, metro (a batida do metrônomo, em frações da semibreve), título em duas partes,
   linha de baixo do título e o crédito do rodapé (HTML) */
const MUTOPIA = '<a href="https://www.mutopiaproject.org/">Mutopia Project</a>';
const REPERTORIO = [
  { chave: "chopin-28-4", nome: "Prelúdio op. 28 nº 4, em Mi menor", autor: "Chopin", nivel: 1,
    arquivo: "chopin-28-4.musicxml", total: 26, bpm: 56, metro: 1/4, pedal: 1/4, titulo: ["Prelúdio", "em Mi menor."],
    sub: "Frédéric Chopin, Prelúdios op. 28, nº 4. Largo",
    credito: `Partitura de domínio público (${MUTOPIA}, edição Peters de 1879, digitada por Magnus Lewis-Smith). O compasso 1 é a anacruse.` },
  { chave: "gymnopedie-1", nome: "Gymnopédie nº 1", autor: "Satie", nivel: 1,
    arquivo: "gymnopedie-1.musicxml", total: 78, bpm: 66, metro: 1/4, pedal: 3/4, titulo: ["Gymnopédie", "nº 1."],
    sub: "Erik Satie, 1888. Lent et douloureux",
    credito: `Partitura de domínio público (${MUTOPIA}, edição Dover, digitada por Evin Robertson), escrita por inteiro, sem ritornelo.` },
  { chave: "chopin-28-7", nome: "Prelúdio op. 28 nº 7, em Lá maior", autor: "Chopin", nivel: 1,
    arquivo: "chopin-28-7.musicxml", total: 17, bpm: 80, metro: 1/4, pedal: 3/4, titulo: ["Prelúdio", "em Lá maior."],
    sub: "Frédéric Chopin, Prelúdios op. 28, nº 7. Andantino",
    credito: `Partitura de domínio público (${MUTOPIA}, edição Peters, digitada por Magnus Lewis-Smith). O compasso 1 é a anacruse.` },
  { chave: "minueto-sol", nome: "Minueto em Sol", autor: "Petzold", nivel: 1, de: "do",
    arquivo: "minueto-sol.musicxml", total: 64, bpm: 96, metro: 1/4, titulo: ["Minueto", "em Sol."],
    sub: "Christian Petzold, do Caderno de Anna Magdalena Bach (BWV Anh. 114)",
    credito: `Partitura de domínio público (${MUTOPIA}, edição Bach-Gesellschaft, digitada por Allen Garvin), escrita por inteiro, sem ritornelo e sem os ornamentos.` },
  { chave: "schumann-68-1", nome: "Melodia, do Álbum para a Juventude", autor: "Schumann", nivel: 1, de: "da",
    arquivo: "schumann-68-1.musicxml", total: 24, bpm: 80, metro: 1/4, titulo: ["Melodia", "de Schumann."],
    sub: "Robert Schumann, Álbum para a Juventude op. 68, nº 1. Sem pressa",
    credito: `Partitura do ${MUTOPIA} (edição Peters, digitada por Philippe Hézaine), licença <a href="https://creativecommons.org/licenses/by-sa/2.5/">CC BY-SA 2.5</a>. Escrita por inteiro, sem ritornelo. Esta versão segue a mesma licença.` },
  { chave: "schumann-68-2", nome: "Marcha do soldado", autor: "Schumann", nivel: 1, de: "da",
    arquivo: "schumann-68-2.musicxml", total: 48, bpm: 100, metro: 1/4, titulo: ["Marcha", "do soldado."],
    sub: "Robert Schumann, Álbum para a Juventude op. 68, nº 2. Alegre e bem ritmado",
    credito: `Partitura do ${MUTOPIA} (edição Peters, digitada por Philippe Hézaine), licença <a href="https://creativecommons.org/licenses/by-sa/2.5/">CC BY-SA 2.5</a>. Escrita por inteiro, sem ritornelo. Esta versão segue a mesma licença.` },
  { chave: "gnossienne-1", nome: "Gnossienne nº 1", autor: "Satie", nivel: 2,
    arquivo: "gnossienne-1.musicxml", total: 82, bpm: 66, metro: 1/4, pedal: 1/2, titulo: ["Gnossienne", "nº 1."],
    sub: "Erik Satie, 1890. Lent",
    credito: `Partitura do ${MUTOPIA} (edição Salabert de 1913, digitada por Knute Snortum), licença <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Satie não escreveu barras de compasso; as daqui são de 4 tempos, para estudar por trecho. Esta versão segue a mesma licença.` },
  { chave: "chopin-28-20", nome: "Prelúdio op. 28 nº 20, em Dó menor", autor: "Chopin", nivel: 2,
    arquivo: "chopin-28-20.musicxml", total: 13, bpm: 42, metro: 1/4, pedal: 1/4, titulo: ["Prelúdio", "em Dó menor."],
    sub: "Frédéric Chopin, Prelúdios op. 28, nº 20. Largo",
    credito: `Partitura de domínio público (${MUTOPIA}, edição Peters, digitada por Magnus Lewis-Smith).` },
  { chave: "tchaikovsky-39-16", nome: "Canção francesa antiga", autor: "Tchaikovsky", nivel: 2, de: "da",
    arquivo: "tchaikovsky-39-16.musicxml", total: 33, bpm: 66, metro: 1/4, titulo: ["Canção", "francesa antiga."],
    sub: "Piotr Tchaikovsky, Álbum para a Juventude op. 39, nº 16. Moderato assai",
    credito: `Partitura de domínio público (${MUTOPIA}, edição Schirmer de 1904, digitada por David McNamara). O compasso 1 é a anacruse.` },
  { chave: "burgmuller-100-1", nome: "La Candeur", autor: "Burgmüller", nivel: 2,
    arquivo: "burgmuller-100-1.musicxml", total: 38, bpm: 100, metro: 1/4, titulo: ["La", "Candeur."],
    sub: "Friedrich Burgmüller, 25 Estudos fáceis op. 100, nº 1. Allegro moderato",
    credito: `Partitura de domínio público (${MUTOPIA}, edição Litolff, digitada por Bas Wassink), escrita por inteiro, sem ritornelo e sem o dedilhado da edição.` },
  { chave: "burgmuller-100-2", nome: "Arabesque", autor: "Burgmüller", nivel: 2,
    arquivo: "burgmuller-100-2.musicxml", total: 55, bpm: 100, metro: 1/4, titulo: ["Arabesque", "nº 2."],
    sub: "Friedrich Burgmüller, 25 Estudos fáceis op. 100, nº 2. Allegro scherzando",
    credito: `Partitura de domínio público (${MUTOPIA}, edição Litolff, digitada por Bas Wassink), escrita por inteiro, sem ritornelo e sem o dedilhado da edição.` },
  { nome: "Valsa em Lá menor, B. 150", autor: "Chopin", nivel: 2, falta: "Domínio público, mas não está no Mutopia. A partitura ainda não está no site." },
  { chave: "air-bach", nome: "Air, da Suíte nº 3 (arranjo)", autor: "Bach", nivel: 3,
    arquivo: "air-bach.musicxml", total: 36, bpm: 54, metro: 1/4, titulo: ["Air,", "da Suíte nº 3."],
    sub: "Johann Sebastian Bach, BWV 1068. Arranjo em duas vozes",
    credito: `Arranjo para piano feito para este site a partir da partitura de orquestra do ${MUTOPIA} (Bach-Gesellschaft, digitada por Jeff Covey), licença <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>: a mão direita toca o primeiro violino e a esquerda, o baixo contínuo, com os ritornelos escritos por inteiro. Esta versão segue a mesma licença.` },
  { chave: "fur-elise", nome: "Für Elise", autor: "Beethoven", nivel: 3,
    arquivo: "fur-elise.musicxml", total: 126, bpm: 50, metro: 3/8, titulo: ["Für", "Elise."],
    sub: "Ludwig van Beethoven, WoO 59. Poco moto",
    credito: `Partitura de domínio público (${MUTOPIA}, edição Breitkopf & Härtel de 1888, digitada por Stelios Samelis), escrita por inteiro, sem ritornelo e sem as apojaturas. O compasso 1 é a anacruse.` },
  { chave: "bach-846", nome: "Prelúdio em Dó, BWV 846", autor: "Bach", nivel: 3,
    arquivo: "bach-846.musicxml", total: 35, bpm: 66, metro: 1/4, titulo: ["Prelúdio", "em Dó."],
    sub: "Johann Sebastian Bach, O Cravo Bem Temperado, livro I, nº 1",
    credito: `Partitura de domínio público (${MUTOPIA}, digitada por Tobias Erbsland; o Mutopia não diz de que edição).` },
  { nome: "Comptine d'un autre été", autor: "Yann Tiersen", direitos: true, nivel: 3 },
  { nome: "La Femme d'Argent", autor: "Air", direitos: true, nivel: 3 },
  { nome: "Rêverie", autor: "Debussy", nivel: 4, falta: "Domínio público, mas não está no Mutopia. A partitura ainda não está no site." },
  { chave: "clair", nome: "Clair de lune", autor: "Debussy", nivel: 5,
    arquivo: "clair-de-lune.musicxml", total: 72, bpm: 66, metro: 3/8, pedal: 9/8, titulo: ["Clair", "de lune."],
    sub: "Claude Debussy, Suite bergamasque",
    credito: "Partitura de domínio público (Mutopia Project, edição Fromont de 1905)." }
];
/* estudos de Czerny (op. 840, Schott 1855, digitados por Manuela Gößnitzer no Mutopia, domínio público):
   só a primeira parte de cada um, a que fica num tom só; abrem em musica.html e aparecem no nível 5 da técnica */
const czerny = (n, total, bpm, metro, tom, andamento) => ({ chave: "czerny-840-" + n, nome: `Estudo op. 840 nº ${n}, em ${tom}`, autor: "Czerny",
  arquivo: `czerny-840-${n}.musicxml`, total, bpm, metro, titulo: ["Estudo", `nº ${n}.`],
  sub: `Carl Czerny, 50 Melodische Übungsstücke op. 840, nº ${n}. ${andamento}. A primeira parte, em ${tom}`,
  credito: `Partitura de domínio público (${MUTOPIA}, edição Schott de 1855, digitada por Manuela Gößnitzer). Aqui só a primeira parte do estudo, sem os ornamentos curtos e sem o dedilhado da edição.` });
const ESTUDOS = [
  czerny(1, 17, 140, 1/4, "Dó maior", "Allegro giocoso"),
  czerny(2, 17, 118, 3/8, "Fá maior", "Allegretto animato"),
  czerny(3, 32, 78, 3/8, "Dó menor", "Andantino con moto"),
  czerny(5, 24, 85, 1/4, "Dó maior", "Allegretto animato")
];
for (const p of ESTUDOS) p.pagina = "musica.html?peca=" + p.chave;
for (const p of REPERTORIO) if (p.arquivo) p.pagina = p.chave === "clair" ? "musica.html" : "musica.html?peca=" + p.chave;

/* os compassos em que você mais erra, entre os que ainda não estão plenos */
function compassosDificeis(chave, total, n = 3){
  const st = guarda.ler("stats-" + chave, {});
  const lista = Object.entries(st).map(([c, s]) => ({ c: +c, erros: s.erros || 0, duas: s.duas || 0 }))
    .filter(x => x.erros > 0 && x.duas < PLENO).sort((a, b) => b.erros - a.erros);
  if (lista.length) return lista.slice(0, n);
  /* sem erros gravados: o primeiro compasso que ainda não está pleno */
  for (let c = 1; c <= total; c++) if ((st[c]?.duas || 0) < PLENO) return [{ c, erros: 0, duas: st[c]?.duas || 0 }];
  return [{ c: 1, erros: 0, duas: PLENO }];
}

/* "compassos 23 e 24", "compassos 5 a 8" */
const trechoTexto = ([de, ate]) => ate === de ? `compasso ${de}` : ate === de + 1 ? `compassos ${de} e ${ate}` : `compassos ${de} a ${ate}`;

/* ---------- a aula do dia ---------- */
function aulaDeHoje(){
  let a = guarda.ler("aula", null);
  if (!a || a.data !== hojeChave()){
    const ex = tecnica.proximo();
    const dif = compassosDificeis("clair", 72);
    const c = dif[0].c;
    a = { data: hojeChave(), feitos: [false, false, false], exercicio: ex.id,
          leitura: guarda.ler("leitura", { liberado: 0 }).liberado, trecho: [c, Math.min(72, c + (dif[0].erros ? 1 : 3))],
          dificeis: dif.map(x => x.c), voltasRep: 0 };
    guarda.pôr("aula", a);
  }
  return a;
}
function marcaAula(k){
  const a = aulaDeHoje(); a.feitos[k] = true; guarda.pôr("aula", a); return a;
}

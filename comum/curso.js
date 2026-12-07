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
  const dedo = n.dedo ? `<notations><technical><fingering>${n.dedo}</fingering></technical></notations>` : "";
  return `<note>${n.acorde ? "<chord/>" : ""}<pitch><step>${s}</step>${a ? `<alter>${a}</alter>` : ""}<octave>${o}</octave></pitch><duration>${n.d}</duration><voice>${voz}</voice><type>${TIPO[n.d]}</type>${ponto}<staff>${pauta}</staff>${dedo}</note>`;
}
/* divide uma linha de notas em compassos de 4/4 */
function emCompassos(notas){
  const out = []; let atual = [], soma = 0;
  for (const n of notas){
    atual.push(n); if (!n.acorde) soma += n.d;
    if (soma >= 16){ out.push(atual); atual = []; soma = 0; }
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
const MODOS = { maior: [0,2,4,5,7,9,11], menor: [0,2,3,5,7,8,10] };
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
    porque: "A passagem do polegar por baixo da mão é o primeiro movimento que tira o pianista da posição fixa." },
  { nome: "Acordes e inversões",
    sub: "Tríades maiores e menores no estado fundamental, primeira e segunda inversão.",
    porque: "Satie e o prelúdio nº 20 de Chopin são feitos de acordes. Encontrar a inversão sem olhar é metade da leitura." },
  { nome: "Arpejos, escalas menores e Hanon",
    sub: "Arpejos de uma oitava, escalas menores harmônicas e os cinco primeiros Hanon.",
    porque: "Os arpejos largos da mão esquerda de Clair de lune e da Gymnopédie começam aqui." },
  { nome: "Duas oitavas e Czerny",
    sub: "Escalas e arpejos em duas oitavas, mãos juntas, e estudos simples de Czerny.",
    porque: "Com isso a técnica deixa de ser o assunto e a música passa a ser." }
];
const nomeNivel = i => `Nível ${i + 1} — ${NIVEIS_TECNICA[i].nome}`;
const todosExercicios = () => NIVEIS_TECNICA.flatMap((n, ni) => (n.exercicios || []).map(e => ({ ...e, nivel: ni })));
/* ---------- aquecimento: opcional, fora dos níveis e fora da aula do dia ---------- */
/* escala de uma oitava, sobe e desce, em semínimas; a tônica final é mínima para fechar os 4 compassos */
function escalaLenta(tonica, modo, maos){
  const gd = graus(tonica, modo, 8), ge = graus([tonica[0], tonica[1], tonica[2] - 1], modo, 8);
  const idx = [0,1,2,3,4,5,6,7, 6,5,4,3,2,1,0];
  const linha = (g, dedos) => idx.map((k, i) => ({ p: g[k], d: i === idx.length - 1 ? 8 : 4, dedo: dedos[i] }));
  return {
    dir: maos === "esquerda" ? null : linha(gd, [1,2,3,1,2,3,4,5, 4,3,2,1,3,2,1]),
    esq: maos === "direita" ? null : linha(ge, [5,4,3,2,1,3,2,1, 2,3,1,2,3,4,5])
  };
}
const AQUECIMENTO = { nome: "Aquecimento",
  sub: "Opcional. Mãos soltas e uma escala lenta, antes de começar.",
  porque: "Antes de tocar, sacuda as mãos, gire os pulsos devagar e solte os ombros. Depois, a escala bem lenta: o polegar passa por baixo sem a mão pular.",
  exercicios: [
    { id: "aq-do-md", nome: "Escala lenta de Dó maior, mão direita", tom: ["C",0,4], modo: "maior", fifths: 0, maos: "direita", tipo: "escala", nivel: -1 },
    { id: "aq-do-me", nome: "Escala lenta de Dó maior, mão esquerda", tom: ["C",0,4], modo: "maior", fifths: 0, maos: "esquerda", tipo: "escala", nivel: -1 }
  ] };
function xmlDoExercicio(ex){ return geraXML({ fifths: ex.fifths, ...(ex.tipo === "escala" ? escalaLenta : cincoDedos)(ex.tom, ex.modo, ex.maos) }); }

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
/* peças prontas: chave (progresso em stats-<chave>), arquivo em partituras/, total de compassos,
   bpm de base na semínima, metro (a batida do metrônomo, em frações da semibreve), título em duas partes,
   linha de baixo do título e o crédito do rodapé (HTML) */
const MUTOPIA = '<a href="https://www.mutopiaproject.org/">Mutopia Project</a>';
const REPERTORIO = [
  { chave: "chopin-28-4", nome: "Prelúdio op. 28 nº 4, em Mi menor", autor: "Chopin", nivel: 1,
    arquivo: "chopin-28-4.musicxml", total: 26, bpm: 56, metro: 1/4, titulo: ["Prelúdio", "em Mi menor."],
    sub: "Frédéric Chopin, Prelúdios op. 28, nº 4. Largo",
    credito: `Partitura de domínio público (${MUTOPIA}, edição Peters de 1879, digitada por Magnus Lewis-Smith). O compasso 1 é a anacruse.` },
  { chave: "gymnopedie-1", nome: "Gymnopédie nº 1", autor: "Satie", nivel: 1,
    arquivo: "gymnopedie-1.musicxml", total: 78, bpm: 66, metro: 1/4, titulo: ["Gymnopédie", "nº 1."],
    sub: "Erik Satie, 1888. Lent et douloureux",
    credito: `Partitura de domínio público (${MUTOPIA}, edição Dover, digitada por Evin Robertson), escrita por inteiro, sem ritornelo.` },
  { chave: "chopin-28-7", nome: "Prelúdio op. 28 nº 7, em Lá maior", autor: "Chopin", nivel: 1,
    arquivo: "chopin-28-7.musicxml", total: 17, bpm: 80, metro: 1/4, titulo: ["Prelúdio", "em Lá maior."],
    sub: "Frédéric Chopin, Prelúdios op. 28, nº 7. Andantino",
    credito: `Partitura de domínio público (${MUTOPIA}, edição Peters, digitada por Magnus Lewis-Smith). O compasso 1 é a anacruse.` },
  { chave: "gnossienne-1", nome: "Gnossienne nº 1", autor: "Satie", nivel: 2,
    arquivo: "gnossienne-1.musicxml", total: 82, bpm: 66, metro: 1/4, titulo: ["Gnossienne", "nº 1."],
    sub: "Erik Satie, 1890. Lent",
    credito: `Partitura do ${MUTOPIA} (edição Salabert de 1913, digitada por Knute Snortum), licença <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Satie não escreveu barras de compasso; as daqui são de 4 tempos, para estudar por trecho. Esta versão segue a mesma licença.` },
  { chave: "chopin-28-20", nome: "Prelúdio op. 28 nº 20, em Dó menor", autor: "Chopin", nivel: 2,
    arquivo: "chopin-28-20.musicxml", total: 13, bpm: 42, metro: 1/4, titulo: ["Prelúdio", "em Dó menor."],
    sub: "Frédéric Chopin, Prelúdios op. 28, nº 20. Largo",
    credito: `Partitura de domínio público (${MUTOPIA}, edição Peters, digitada por Magnus Lewis-Smith).` },
  { nome: "Valsa em Lá menor, B. 150", autor: "Chopin", nivel: 2, falta: "Domínio público, mas não está no Mutopia. A partitura ainda não está no site." },
  { chave: "air-bach", nome: "Air, da Suíte nº 3 (arranjo)", autor: "Bach", nivel: 3,
    arquivo: "air-bach.musicxml", total: 36, bpm: 54, metro: 1/4, titulo: ["Air,", "da Suíte nº 3."],
    sub: "Johann Sebastian Bach, BWV 1068. Arranjo em duas vozes",
    credito: `Arranjo para piano feito para este site a partir da partitura de orquestra do ${MUTOPIA} (Bach-Gesellschaft, digitada por Jeff Covey), licença <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>: a mão direita toca o primeiro violino e a esquerda, o baixo contínuo, com os ritornelos escritos por inteiro. Esta versão segue a mesma licença.` },
  { nome: "Comptine d'un autre été", autor: "Yann Tiersen", direitos: true, nivel: 3 },
  { nome: "La Femme d'Argent", autor: "Air", direitos: true, nivel: 3 },
  { nome: "Rêverie", autor: "Debussy", nivel: 4, falta: "Domínio público, mas não está no Mutopia. A partitura ainda não está no site." },
  { chave: "clair", nome: "Clair de lune", autor: "Debussy", nivel: 5,
    arquivo: "clair-de-lune.musicxml", total: 72, bpm: 66, metro: 3/8, titulo: ["Clair", "de lune."],
    sub: "Claude Debussy, Suite bergamasque",
    credito: "Partitura de domínio público (Mutopia Project, edição Fromont de 1905)." }
];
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

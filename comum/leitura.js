/* Treino de leitura: uma nota de cada vez, em 8 níveis. Usado em "Treinar partitura" e na aula do dia.
   A tela precisa ter #nota-unica, #resposta e, se quiser, #dica-leitura, #l-seguidos, #l-tempo, #niveis. */
"use strict";
const NIVEIS_LEITURA = [
  { nome: "Clave de sol, primeiras notas", sub: "Dó4 a Sol4", clave: "G", notas: [60,62,64,65,67] },
  { nome: "Clave de sol, uma oitava", sub: "Dó4 a Dó5", clave: "G", notas: [60,62,64,65,67,69,71,72] },
  { nome: "Clave de fá, primeiras notas", sub: "Fá3 a Dó4", clave: "F", notas: [53,55,57,59,60] },
  { nome: "Clave de fá, uma oitava", sub: "Dó3 a Dó4", clave: "F", notas: [48,50,52,53,55,57,59,60] },
  { nome: "Clave de sol inteira", sub: "Dó4 a Lá5, com linhas extras", clave: "G", notas: [60,62,64,65,67,69,71,72,74,76,77,79,81] },
  { nome: "Clave de fá inteira", sub: "Mi2 a Dó4, com linhas extras", clave: "F", notas: [40,41,43,45,47,48,50,52,53,55,57,59,60] },
  { nome: "As duas claves", sub: "Mistura tudo o que você já leu", clave: "*", notas: [] },
  { nome: "Bemóis de Clair de lune", sub: "Ré♭, Mi♭, Sol♭, Lá♭ e Si♭", clave: "*", notas: [], bemois: true }
];
const leitura = {
  nivel: 0, alvo: null, clave: "G", seguidos: 0, tempos: [], t0: 0, osmd: null, travado: false,
  dados: guarda.ler("leitura", { liberado: 0 }),
  aoAcerto: null,
  montaNiveis(){
    const ol = $("#niveis"); if (!ol) return;
    ol.innerHTML = "";
    NIVEIS_LEITURA.forEach((n, i) => {
      const li = document.createElement("li"), b = document.createElement("button");
      b.innerHTML = `<em>${i + 1}</em><span>${n.nome}<small>${amarra(n.sub)}</small></span>`;
      b.disabled = i > this.dados.liberado;
      b.setAttribute("aria-pressed", i === this.nivel);
      b.onclick = () => { this.nivel = i; this.seguidos = 0; this.tempos = []; this.montaNiveis(); this.proxima(); };
      li.append(b); ol.append(li);
    });
  },
  sorteio(){
    const n = NIVEIS_LEITURA[this.nivel];
    if (n.bemois){
      const G = [61,63,66,68,70,73,75,78,80], F = [42,44,46,49,51,54,56,58];
      return Math.random() < .55 ? ["G", G[Math.random() * G.length | 0]] : ["F", F[Math.random() * F.length | 0]];
    }
    if (n.clave === "*"){
      const lado = Math.random() < .5 ? NIVEIS_LEITURA[4] : NIVEIS_LEITURA[5];
      return [lado.clave, lado.notas[Math.random() * lado.notas.length | 0]];
    }
    let m; do { m = n.notas[Math.random() * n.notas.length | 0]; } while (m === this.alvo && n.notas.length > 1);
    return [n.clave, m];
  },
  async proxima(){
    const [clave, m] = this.sorteio(); this.alvo = m; this.clave = clave; this.travado = false;
    limpaTeclas("dica-tecla", "ok", "erro");
    const pc = m % 12, oit = Math.floor(m / 12) - 1;
    const bemol = [1,3,6,8,10].includes(pc);
    const letra = { 0:"C",1:"D",2:"D",3:"E",4:"E",5:"F",6:"G",7:"G",8:"A",9:"A",10:"B",11:"B" }[pc];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1"><part-list><score-part id="P1"><part-name print-object="no">x</part-name></score-part></part-list>
<part id="P1"><measure number="1"><attributes><divisions>1</divisions><key><fifths>0</fifths></key>
<time print-object="no"><beats>4</beats><beat-type>4</beat-type></time>
<clef><sign>${clave}</sign><line>${clave === "G" ? 2 : 4}</line></clef></attributes>
<note><pitch><step>${letra}</step>${bemol ? "<alter>-1</alter>" : ""}<octave>${oit}</octave></pitch><duration>4</duration><type>whole</type>${bemol ? "<accidental>flat</accidental>" : ""}</note>
</measure></part></score-partwise>`;
    if (!this.osmd) this.osmd = new opensheetmusicdisplay.OpenSheetMusicDisplay("nota-unica", {
      backend: "svg", autoResize: false, drawTitle: false, drawPartNames: false, drawMeasureNumbers: false });
    await this.osmd.load(xml); this.osmd.zoom = innerWidth < 900 ? 1.8 : 2.5; this.osmd.render();
    escreve($("#resposta"), "Toque esta nota no piano.");
    $("#resposta").className = "resposta";
    this.t0 = performance.now();
  },
  nota(m){
    if (this.travado || this.alvo == null) return;
    const r = $("#resposta");
    if (m === this.alvo){
      this.travado = true;
      const s = (performance.now() - this.t0) / 1000;
      this.tempos.push(s); if (this.tempos.length > 10) this.tempos.shift();
      this.seguidos++;
      teclas[m]?.classList.add("ok");
      r.className = "resposta certo";
      escreve(r, `${nomeNota(m)}, em ${s.toFixed(1).replace(".", ",")} segundos.`);
      this.atualiza();
      if (this.seguidos >= 10 && this.nivel === this.dados.liberado && this.nivel < NIVEIS_LEITURA.length - 1){
        this.dados.liberado++; guarda.pôr("leitura", this.dados);
        escreve($("#dica-leitura"), `Dez seguidas. O nível ${this.nivel + 2} está aberto, ${NIVEIS_LEITURA[this.nivel + 1].nome.toLowerCase()}.`);
        this.montaNiveis();
      }
      this.aoAcerto?.(s);
      setTimeout(() => this.proxima(), 750);
    } else {
      this.seguidos = 0; this.atualiza();
      const k = teclas[m]; k?.classList.add("erro"); setTimeout(() => k?.classList.remove("erro"), 380);
      r.className = "resposta errado";
      const mesma = m % 12 === this.alvo % 12;
      escreve(r, mesma ? `Nome certo, oitava errada. Procure a tecla marcada.` : `Essa foi ${nomeNota(m)}. A certa está marcada no teclado.`);
      teclas[this.alvo]?.classList.add("dica-tecla"); mostraTecla(this.alvo);
    }
  },
  atualiza(){
    const a = $("#l-seguidos"), b = $("#l-tempo");
    if (a) a.textContent = Math.min(this.seguidos, 10);
    if (b) b.textContent = this.tempos.length ? (this.tempos.reduce((x, y) => x + y) / this.tempos.length).toFixed(1).replace(".", ",") : "–";
  },
  abre(nivel = this.dados.liberado){ this.nivel = Math.min(nivel, this.dados.liberado); this.montaNiveis(); this.atualiza(); this.proxima(); }
};

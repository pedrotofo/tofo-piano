/* Modo espera para exercícios gerados em código (técnica e aula do dia).
   Mesma ideia da página de Clair de lune: a partitura espera você acertar as notas marcadas,
   as próximas notas descem como luz até as teclas, e cada volta inteira é contada. */
"use strict";
function criaEspera({ alvo = "partitura", carregando = null, dica = null, aoVolta = null, aoMudar = null } = {}){
  const HT = 12;   // note.halfTone + HT = número MIDI
  const E = {
    osmd: null, passos: [], i: 0, acertadas: new Set(), mao: "duas", bpm: 60,
    errosVolta: 0, seguidos: 0, ouvindo: null, ativo: true, voltas: 0,
    mostrado: 0, anim: 0,

    async abre(xml){
      if (carregando) carregando.hidden = false;
      if (!this.osmd){
        this.osmd = new opensheetmusicdisplay.OpenSheetMusicDisplay(alvo, {
          autoResize: true, backend: "svg", drawTitle: false, drawComposer: false, drawSubtitle: false,
          drawPartNames: false, drawMetronomeMarks: false, followCursor: true, drawFingerings: true,
          fingeringPosition: "auto",
          cursorsOptions: [{ type: 0, color: "#86acd6", alpha: .32, follow: true }]
        });
      }
      this.paraOuvir();
      await this.osmd.load(xml);
      this.osmd.zoom = innerWidth < 900 ? .8 : 1.05;
      this.osmd.render();
      this.osmd.cursor.show(); this.osmd.cursor.reset();
      this.passos = [];
      while (!this.osmd.cursor.Iterator.EndReached){
        const it = this.osmd.cursor.Iterator;
        this.passos.push({ compasso: it.CurrentMeasureIndex + 1, t: it.currentTimeStamp.RealValue, ...this.notasDoCursor() });
        this.osmd.cursor.next();
      }
      if (carregando) carregando.hidden = true;
      this.voltas = 0; this.seguidos = 0;
      this.irPara(0);
    },
    notasDoCursor(){
      const out = { dir: [], esq: [], toca: [] };
      for (const n of this.osmd.cursor.NotesUnderCursor()){
        if (n.isRest()) continue;
        if (n.NoteTie && n.NoteTie.StartNote !== n) continue;
        const m = n.halfTone + HT, pauta = n.ParentStaffEntry.ParentStaff.idInMusicSheet;
        let dur = n.Length.RealValue;
        if (n.NoteTie?.Notes) dur = n.NoteTie.Notes.reduce((s, x) => s + x.Length.RealValue, 0);
        (pauta === 0 ? out.dir : out.esq).push(m);
        out.toca.push({ m, dur, mao: pauta === 0 ? "dir" : "esq" });
      }
      return out;
    },
    irPara(i){
      this.i = Math.max(0, Math.min(i, this.passos.length - 1));
      this.osmd.cursor.reset();
      for (let k = 0; k < this.i; k++) this.osmd.cursor.next();
      this.errosVolta = 0;
      this.prepara(true);
    },
    pedidas(){
      const p = this.passos[this.i]; if (!p) return [];
      return this.mao === "duas" ? [...p.dir, ...p.esq] : this.mao === "direita" ? p.dir : p.esq;
    },
    prepara(rapido){
      const p = this.passos[this.i];
      limpaTeclas("dir", "esq", "ok", "erro");
      this.acertadas = new Set();
      if (!p || !this.ativo) return;
      this.alvoCascata(p.t, rapido);
      if (this.mao !== "esquerda") p.dir.forEach(m => teclas[m]?.classList.add("dir"));
      if (this.mao !== "direita") p.esq.forEach(m => teclas[m]?.classList.add("esq"));
      const ped = this.pedidas();
      if (ped.length) mostraTecla(ped[0]);
      else { clearTimeout(this.pula); this.pula = setTimeout(() => this.avanca(), 60); }
      aoMudar?.(this);
    },
    segundos(durInteira){ return durInteira * 4 * 60 / this.bpm; },
    nota(m){
      if (this.ouvindo || !this.ativo) return;
      const ped = this.pedidas();
      if (ped.includes(m)){
        this.acertadas.add(m);
        teclas[m]?.classList.add("ok"); this.desenha();
        this.seguidos++;
        if (ped.every(x => this.acertadas.has(x))) setTimeout(() => this.avanca(), 40);
      } else {
        this.seguidos = 0; this.errosVolta++;
        const k = teclas[m]; k?.classList.add("erro");
        setTimeout(() => k?.classList.remove("erro"), 380);
        const falta = ped.filter(x => !this.acertadas.has(x));
        if (falta.length) escreve(dica, `Essa foi ${nomeNota(m)}. A próxima é ${falta.map(nomeNota).join(" e ")}.`);
      }
      aoMudar?.(this);
    },
    avanca(){
      if (!this.passos[this.i]) return;
      this.i++; this.osmd.cursor.next();
      if (this.i >= this.passos.length){
        this.voltas++;
        const r = { limpa: this.errosVolta === 0, erros: this.errosVolta, mao: this.mao };
        aoVolta?.(r, this);
        setTimeout(() => this.irPara(0), 500);
        return;
      }
      this.prepara();
    },
    async ouvir(){
      if (this.ouvindo){ this.paraOuvir(); return; }
      this.irPara(0);
      const vez = this.ouvindo = {};
      aoMudar?.(this);
      let alvo = performance.now();   /* relógio fixo: um atraso de tela não empurra as notas seguintes */
      while (this.ouvindo === vez){
        const p = this.passos[this.i]; if (!p) break;
        limpaTeclas("dir", "esq", "ok");
        p.toca.forEach(x => { tocaNoPiano(x.m, x.mao === "dir" ? 64 : 52, this.segundos(x.dur)); teclas[x.m]?.classList.add(x.mao); });
        this.alvoCascata(p.t);
        const prox = this.passos[this.i + 1];
        alvo += this.segundos(prox ? prox.t - p.t : .25) * 1000;
        await new Promise(r => setTimeout(r, Math.max(0, alvo - performance.now())));
        if (this.ouvindo !== vez) return;
        this.i++; this.osmd.cursor.next();
      }
      if (this.ouvindo === vez){ this.ouvindo = null; this.irPara(0); aoMudar?.(this); }
    },
    paraOuvir(){
      if (!this.ouvindo) return;
      this.ouvindo = null; calaPiano(); this.irPara(0); aoMudar?.(this);
    },

    /* luar caindo */
    alvoCascata(t, rapido){
      if (rapido || matchMedia("(prefers-reduced-motion: reduce)").matches){ this.mostrado = t; this.desenha(); return; }
      cancelAnimationFrame(this.anim);
      const de = this.mostrado, t0 = performance.now(), dur = 180;
      const passo = agora => {
        const k = Math.min(1, (agora - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        this.mostrado = de + (t - de) * e; this.desenha();
        if (k < 1) this.anim = requestAnimationFrame(passo);
      };
      this.anim = requestAnimationFrame(passo);
    },
    desenha(){
      const cv = $("#cascata"); if (!cv) return;
      const dpr = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
      if (cv.width !== W * dpr || cv.height !== H * dpr){ cv.width = W * dpr; cv.height = H * dpr; }
      const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      const base = $("#teclado").getBoundingClientRect().left;
      c.fillStyle = "rgba(255,255,255,.05)";
      for (let m = 24; m <= 108; m += 12){ const k = teclas[m]; if (k) c.fillRect(k.getBoundingClientRect().left - base, 0, 1, H); }
      if (!this.ativo || !this.passos.length) return;
      const S = 120, agoraT = this.mostrado;
      for (let i = Math.max(0, this.i - 6); i < this.passos.length; i++){
        const p = this.passos[i], fundo = H - (p.t - agoraT) * S;
        if (fundo < -4) break;
        for (const x of p.toca){
          const k = teclas[x.m]; if (!k) continue;
          const r = k.getBoundingClientRect(), preta = k.classList.contains("p");
          const larg = preta ? r.width - 2 : r.width - 5, esq = r.left - base + (r.width - larg) / 2;
          const alt = Math.max(5, x.dur * S - 3), topo = fundo - alt;
          if (topo > H) continue;
          const minha = this.mao === "duas" || (this.mao === "direita") === (x.mao === "dir");
          const atual = i === this.i, feita = atual && this.acertadas.has(x.m);
          const cor = x.mao === "dir" ? [217,181,106] : [134,172,214];
          const a = !minha ? .22 : atual ? 1 : .78;
          const g = c.createLinearGradient(0, topo, 0, fundo);
          g.addColorStop(0, `rgba(${cor},${a * .35})`); g.addColorStop(1, `rgba(${cor},${a})`);
          c.fillStyle = feita ? "rgba(134,201,166,.9)" : g;
          c.shadowColor = `rgba(${cor},${atual && minha ? .9 : 0})`; c.shadowBlur = atual && minha ? 14 : 0;
          c.beginPath(); c.roundRect(esq, topo, larg, alt, 3); c.fill();
        }
      }
      c.shadowBlur = 0;
    }
  };
  addEventListener("resize", () => E.desenha());
  return E;
}

/* Verbgarten – Quiz: Kategorien frei kombinierbar, Multiple Choice */
(function () {
  'use strict';
  const { $, $$, esc, speak, IC } = window.VGU;
  const VG = window.VG, VD = window.VGDATA;
  const SAVE = 'vg-quiz-v1';
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const P = (fr, de, hint) => ({ fr, de, hint: hint || '' });

  /* ---------- Inhalte ---------- */
  const art = n => n.g === 'f' ? (VG.vowelStart(n.fr) ? "l'" : 'la ') : (VG.vowelStart(n.fr) ? "l'" : 'le ');
  const deArt = n => ({ m: 'der ', f: 'die ', n: 'das ' })[n.dg] || '';
  const nouns = cat => Object.values(VG.NOUNS).filter(n => n.cat === cat).map(n => P(art(n) + n.fr, deArt(n) + n.de));
  const verbs = cats => Object.values(VG.VERBS).filter(v => cats.includes(v.cat)).map(v => P(v.id, v.de));

  function numbers(a, b) {
    const L = [];
    for (let n = a; n <= b; n++) L.push(P(window.frNum(n), String(n)));
    // Ablenker: ähnliche Zahlen (Nachbarn, ±10, ±20) – die verwechselt man wirklich
    L.forEach((it, i) => {
      const n = a + i;
      it.alts = [n + 1, n - 1, n + 10, n - 10, n + 20, n - 20, n + 2, n - 2, n + 11, n - 9].filter(x => x >= a && x <= b).map(x => L[x - a]);
    });
    return L;
  }

  const CONJ_VERBS = ['être', 'avoir', 'aller', 'faire', 'venir', 'pouvoir', 'vouloir', 'devoir', 'savoir', 'prendre', 'manger', 'boire', 'parler', 'aimer', 'habiter', 'travailler', 'voir', 'dire', 'finir', 'partir', 'lire', 'écrire', 'se lever', 'comprendre'];
  const PERS_IDX = [0, 1, 2, 3, 4, 5, 6, 7];
  function conj(tenses) {
    const L = [];
    const tn = id => (VG.TENSES.find(t => t.id === id) || {}).fr || id;
    CONJ_VERBS.filter(v => VG.VERBS[v]).forEach(v => {
      // alle Formen dieses Verbs bilden einen Pool → Ablenker sind andere Personen/Zeiten desselben Verbs
      const pool = [];
      ['pres', 'pc', 'imp', 'fp', 'fut'].forEach(t => PERS_IDX.forEach(p => {
        const c = VG.cell({ verb: v }, p, t);
        pool.push(Object.assign(P(c.fr, c.de, `${v} · ${tn(t)}`), { t }));
      }));
      pool.forEach(it => { it.alts = pool; });
      L.push(...pool.filter(it => tenses.includes(it.t)));
    });
    return L;
  }

  const GREET = [P('Bonjour !', 'Guten Tag / Hallo'), P('Bonsoir !', 'Guten Abend'), P('Salut !', 'Hi / Tschüss'), P('Au revoir !', 'Auf Wiedersehen'),
    P('À bientôt !', 'Bis bald!'), P('Merci beaucoup !', 'Vielen Dank!'), P('De rien.', 'Gern geschehen.'), P("S'il vous plaît.", 'Bitte (Sie-Form)'),
    P("S'il te plaît.", 'Bitte (du-Form)'), P('Excusez-moi !', 'Entschuldigung!'), P("Je m'appelle Léa.", 'Ich heiße Léa.'),
    P("Comment tu t'appelles ?", 'Wie heißt du?'), P('Comment ça va ?', 'Wie geht’s?'), P('Ça va bien, et toi ?', 'Gut, und dir?'),
    P('Enchanté.', 'Freut mich.'), P('Je ne comprends pas.', 'Ich verstehe nicht.'), P('Je parle un peu français.', 'Ich spreche ein bisschen Französisch.'),
    P('Oui.', 'Ja.'), P('Non.', 'Nein.'), P('Bonne nuit !', 'Gute Nacht!')];
  const PRON = [P('je suis', 'ich bin'), P('tu es', 'du bist'), P('il est', 'er ist'), P('elle est', 'sie ist'), P('nous sommes', 'wir sind'),
    P('vous êtes', 'ihr seid / Sie sind'), P('ils sont', 'sie sind (m.)'), P("j'ai", 'ich habe'), P('tu as', 'du hast'), P('il a', 'er hat'),
    P('nous avons', 'wir haben'), P('vous avez', 'ihr habt / Sie haben'), P('elles ont', 'sie haben (w.)'), P('on est', 'man ist / wir sind'),
    P("J'ai faim.", 'Ich habe Hunger.'), P("J'ai vingt ans.", 'Ich bin zwanzig.')];
  const DAYS = [P('lundi', 'Montag'), P('mardi', 'Dienstag'), P('mercredi', 'Mittwoch'), P('jeudi', 'Donnerstag'), P('vendredi', 'Freitag'), P('samedi', 'Samstag'), P('dimanche', 'Sonntag'),
    P('janvier', 'Januar'), P('février', 'Februar'), P('mars', 'März'), P('avril', 'April'), P('mai', 'Mai'), P('juin', 'Juni'), P('juillet', 'Juli'),
    P('août', 'August'), P('septembre', 'September'), P('octobre', 'Oktober'), P('novembre', 'November'), P('décembre', 'Dezember'),
    P("aujourd'hui", 'heute'), P('demain', 'morgen'), P('hier', 'gestern'), P('le week-end', 'das Wochenende')];
  const COLORS = [P('rouge', 'rot'), P('bleu', 'blau'), P('vert', 'grün'), P('jaune', 'gelb'), P('noir', 'schwarz'), P('blanc', 'weiß'), P('gris', 'grau'),
    P('orange', 'orange'), P('rose', 'rosa'), P('violet', 'lila'), P('marron', 'braun')];
  const QWORDS = [P('qui ?', 'wer?'), P("qu'est-ce que ?", 'was?'), P('où ?', 'wo? / wohin?'), P('quand ?', 'wann?'), P('comment ?', 'wie?'),
    P('pourquoi ?', 'warum?'), P('combien ?', 'wie viel?'), P('quel / quelle ?', 'welcher / welche?'), P("d'où ?", 'woher?'), P('avec qui ?', 'mit wem?')];

  const GROUPS = [
    { t: 'Grundlagen', cats: [
      { id: 'z20', t: 'Zahlen 0 – 20', get: () => numbers(0, 20) },
      { id: 'z100', t: 'Zahlen 21 – 100', get: () => numbers(21, 100) },
      { id: 'hallo', t: 'Begrüßen & Höflichkeit', get: () => GREET },
      { id: 'pron', t: 'Ich, du … + sein & haben', get: () => PRON },
      { id: 'zeit', t: 'Tage & Monate', get: () => DAYS },
      { id: 'farben', t: 'Farben', get: () => COLORS },
      { id: 'fragen', t: 'Fragewörter', get: () => QWORDS }
    ] },
    { t: 'Wörter (mit Artikel)', cats: [
      { id: 'n-ort', t: 'Orte', get: () => nouns('ort') },
      { id: 'n-essen', t: 'Essen & Trinken', get: () => nouns('essen') },
      { id: 'n-person', t: 'Menschen & Tiere', get: () => nouns('person') },
      { id: 'n-ding', t: 'Dinge', get: () => nouns('ding') }
    ] },
    { t: 'Verben (Grundform)', cats: [
      { id: 'v-basis', t: 'Grundverben & Modalverben', get: () => verbs(['Basis', 'Modal']) },
      { id: 'v-alltag', t: 'Alltag', get: () => verbs(['Alltag']) },
      { id: 'v-kopf', t: 'Denken, Fühlen, Sinne', get: () => verbs(['Denken', 'Gefühl', 'Sinne']) },
      { id: 'v-weg', t: 'Bewegung & Freizeit', get: () => verbs(['Bewegung', 'Freizeit']) }
    ] },
    { t: 'Konjugieren', cats: [
      { id: 'k-pres', t: 'Präsens · ich gehe', get: () => conj(['pres']) },
      { id: 'k-pc', t: 'Passé composé · ich bin gegangen', get: () => conj(['pc']) },
      { id: 'k-imp', t: 'Imparfait · ich ging', get: () => conj(['imp']) },
      { id: 'k-fut', t: 'Zukunft · ich werde gehen', get: () => conj(['fp', 'fut']) }
    ] },
    { t: 'Sätze', cats: [
      { id: 's-start', t: 'Alltagssätze', get: () => VD.STARTER.map(s => P(s[1], s[2], s[0])) },
      { id: 's-own', t: 'Meine gespeicherten Sätze', get: () => (window.VGU.phrases ? window.VGU.phrases() : []).filter(p => p.fr && p.de).map(p => P(p.fr, p.de)) }
    ] }
  ];
  const CATS = GROUPS.flatMap(g => g.cats);

  /* ---------- Zustand ---------- */
  const st = { sel: ['z20', 'farben', 'v-basis'], dir: 'mix', len: 10, sound: true, run: null };
  try { Object.assign(st, JSON.parse(localStorage.getItem(SAVE) || '{}'), { run: null }); } catch (e) { }
  const save = () => { try { localStorage.setItem(SAVE, JSON.stringify({ sel: st.sel, dir: st.dir, len: st.len, sound: st.sound })); } catch (e) { } };

  function makeQ(it, pool) {
    const dir = st.dir === 'mix' ? (Math.random() < .5 ? 'fr' : 'de') : st.dir; // dir = Sprache der Frage
    const ans = dir === 'fr' ? 'de' : 'fr';
    const src = (it.alts && it.alts.length >= 3 ? it.alts : pool);
    const seen = new Set([it[ans].toLowerCase()]), opts = [it];
    for (const o of shuffle(src)) {
      if (opts.length >= 4) break;
      const k = o[ans].toLowerCase();
      if (seen.has(k) || o[dir] === it[dir]) continue; // keine doppelten / gleichbedeutenden Antworten
      seen.add(k); opts.push(o);
    }
    for (const o of shuffle(pool)) { if (opts.length >= 4) break; const k = o[ans].toLowerCase(); if (!seen.has(k) && o[dir] !== it[dir]) { seen.add(k); opts.push(o); } }
    return { it, dir, ans, opts: shuffle(opts).map(o => o[ans]), right: it[ans], picked: null };
  }

  function start(retry) {
    let qs;
    if (retry) qs = shuffle(retry).map(q => Object.assign(makeQ(q.it, q.pool), { pool: q.pool, cat: q.cat }));
    else {
      const sel = CATS.filter(c => st.sel.includes(c.id));
      const pools = sel.map(c => ({ c, items: c.get() })).filter(p => p.items.length >= 2);
      if (!pools.length) { st.run = null; render(); toast('Dafür gibt es noch keine Inhalte – „Meine gespeicherten Sätze“ füllt sich, wenn du im Übersetzer Sätze speicherst.'); return; }
      const total = st.len === 0 ? 9999 : st.len;
      // gleichmäßig über die gewählten Kategorien verteilen
      const bags = pools.map(p => ({ p, bag: shuffle(p.items) }));
      qs = [];
      for (let i = 0; qs.length < total && i < total * 3; i++) {
        const b = bags[i % bags.length];
        if (!b.bag.length) { b.bag = shuffle(b.p.items); if (st.len === 0) continue; }
        const it = b.bag.pop();
        const q = makeQ(it, b.p.items); q.pool = b.p.items; q.cat = b.p.c.t;
        qs.push(q);
        if (st.len === 0 && qs.length >= 200) break;
      }
      qs = shuffle(qs);
    }
    st.run = { qs, i: 0, ok: 0, wrong: [] };
    render(); askSound();
  }
  function cur() { return st.run && st.run.qs[st.run.i]; }
  function askSound() { const q = cur(); if (q && st.sound && q.dir === 'fr') speak(q.it.fr, 'fr'); }
  function toast(m) { (window.VGU.toast || alert)(m); }

  /* ---------- Darstellung ---------- */
  function setupHTML() {
    const n = CATS.filter(c => st.sel.includes(c.id)).length;
    return `<div class="card qz-setup">
      <h2>Was willst du üben?</h2>
      <p class="small muted">Tippe alles an, was abgefragt werden soll – beliebig viele Kategorien. Die Fragen werden gemischt.</p>
      ${GROUPS.map((g, gi) => `<div class="qz-grp"><div class="qz-gh"><b>${esc(g.t)}</b><button class="linkish small" type="button" data-qall="${gi}">${g.cats.every(c => st.sel.includes(c.id)) ? 'keine' : 'alle'}</button></div>
        <div class="row qz-cats">${g.cats.map(c => `<button class="chip" type="button" data-qc="${c.id}" aria-pressed="${st.sel.includes(c.id)}">${esc(c.t)}${c.id === 's-own' ? ` (${c.get().length})` : ''}</button>`).join('')}</div></div>`).join('')}
      <div class="qz-opts">
        <div><span class="small muted">Richtung</span><div class="row">${[['fr', 'Französisch → Deutsch'], ['de', 'Deutsch → Französisch'], ['mix', 'Gemischt']].map(([v, t]) => `<button class="chip" type="button" data-qd="${v}" aria-pressed="${st.dir === v}">${t}</button>`).join('')}</div></div>
        <div><span class="small muted">Anzahl Fragen</span><div class="row">${[[10, '10'], [20, '20'], [40, '40'], [0, 'Endlos']].map(([v, t]) => `<button class="chip" type="button" data-ql="${v}" aria-pressed="${st.len === v}">${t}</button>`).join('')}</div></div>
        <label class="row small" style="gap:8px"><input type="checkbox" id="qz-sound" ${st.sound ? 'checked' : ''}> Französisch automatisch vorlesen</label>
      </div>
      <button class="btn pri qz-go" type="button" data-qa="start" ${n ? '' : 'disabled'}>${n ? `Quiz starten · ${n} ${n === 1 ? 'Kategorie' : 'Kategorien'}` : 'Erst eine Kategorie wählen'}</button>
    </div>`;
  }

  function questionHTML() {
    const r = st.run, q = cur(), N = r.qs.length, endless = st.len === 0;
    const done = q.picked != null, good = q.picked === q.right;
    const prompt = q.it[q.dir];
    return `<div class="card qz-card">
      <div class="qz-top"><span class="small muted">${endless ? `Frage ${r.i + 1}` : `Frage ${r.i + 1} von ${N}`} · ${esc(q.cat || '')}</span><span class="small"><b>${r.ok}</b> richtig</span></div>
      ${endless ? '' : `<div class="qz-bar"><i style="width:${(r.i / N * 100).toFixed(1)}%"></i></div>`}
      <div class="qz-ask small muted">${q.dir === 'fr' ? 'Was heißt das auf Deutsch?' : 'Wie sagt man das auf Französisch?'}</div>
      <div class="qz-prompt ${q.dir}">${q.dir === 'fr' ? `<button class="qz-spk" type="button" data-qa="say" aria-label="Anhören">${IC.spk || '🔊'}</button>` : ''}<span>${esc(prompt)}</span></div>
      ${q.it.hint && done ? `<div class="small muted qz-hint">${esc(q.it.hint)}</div>` : ''}
      <div class="qz-choices">${q.opts.map((o, i) => {
        const cls = done ? (o === q.right ? ' ok' : o === q.picked ? ' bad' : ' dim') : '';
        return `<button class="qz-opt${cls}" type="button" data-qo="${i}" ${done ? 'disabled' : ''}><span class="qz-k">${i + 1}</span>${esc(o)}</button>`;
      }).join('')}</div>
      <div class="qz-foot">
        <div class="qz-fb ${done ? (good ? 'good' : 'bad') : ''}" aria-live="polite">${done ? (good ? 'Richtig!' : `Richtig wäre: <b>${esc(q.right)}</b>`) : ''}</div>
        <div class="row" style="gap:8px">${done ? `<button class="btn pri" type="button" data-qa="next">${!endless && r.i + 1 >= N ? 'Ergebnis' : 'Weiter'} →</button>` : '<button class="btn" type="button" data-qa="skip">Weiß ich nicht</button>'}
        ${endless ? '<button class="btn" type="button" data-qa="end">Beenden</button>' : ''}</div>
      </div>
    </div>
    <button class="linkish small" type="button" data-qa="stop">← Andere Kategorien wählen</button>`;
  }

  function resultHTML() {
    const r = st.run, N = r.answered || r.qs.length, pct = N ? Math.round(r.ok / N * 100) : 0;
    const msg = pct === 100 ? 'Perfekt! 🎉' : pct >= 80 ? 'Sehr gut!' : pct >= 50 ? 'Gut – weiter so!' : 'Dranbleiben – Übung macht’s.';
    return `<div class="card qz-res">
      <div class="qz-score"><b>${r.ok}</b> / ${N}</div><div class="qz-msg">${msg}</div>
      ${r.wrong.length ? `<h3>Das solltest du nochmal ansehen</h3><ul class="qz-wrong">${r.wrong.map(q => `<li><button class="say-fr" type="button" data-fr="${esc(q.it.fr)}">${IC.spk || '🔊'}</button><b>${esc(q.it.fr)}</b> = ${esc(q.it.de)}${q.it.hint ? ` <span class="small muted">(${esc(q.it.hint)})</span>` : ''}</li>`).join('')}</ul>` : ''}
      <div class="row" style="gap:8px;margin-top:14px">
        ${r.wrong.length ? '<button class="btn pri" type="button" data-qa="retry">Nur die Fehler wiederholen</button>' : ''}
        <button class="btn${r.wrong.length ? '' : ' pri'}" type="button" data-qa="start">Neues Quiz, gleiche Auswahl</button>
        <button class="btn" type="button" data-qa="stop">Auswahl ändern</button>
      </div>
    </div>`;
  }

  function render() {
    const v = $('#v-quiz'); if (!v) return;
    const r = st.run;
    v.innerHTML = `<h1>Quiz</h1>
      ${r ? (r.finished ? resultHTML() : questionHTML()) : `<p class="lede">Stell dir dein eigenes Quiz zusammen: aus den Grundlagen, Vokabeln, Verben, Konjugationen und Sätzen der App.</p>${setupHTML()}`}`;
  }

  function answer(i) {
    const q = cur(); if (!q || q.picked != null) return;
    q.picked = i == null ? '' : q.opts[i];
    if (q.picked === q.right) st.run.ok++; else st.run.wrong.push(q);
    st.run.answered = st.run.i + 1;
    render();
    if (q.dir === 'de' || !st.sound) speak(q.it.fr, 'fr');
    const nx = $('#v-quiz [data-qa="next"]'); if (nx) nx.focus({ preventScroll: true });
  }
  function next() {
    const r = st.run; r.i++;
    if (r.i >= r.qs.length) { r.finished = true; render(); return; }
    render(); askSound();
  }

  /* ---------- Ereignisse ---------- */
  document.addEventListener('click', e => {
    const v = $('#v-quiz'); if (!v || !v.contains(e.target)) return;
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.qc) { const id = b.dataset.qc; st.sel = st.sel.includes(id) ? st.sel.filter(x => x !== id) : st.sel.concat(id); save(); keep(render); return; }
    if (b.dataset.qall != null) { const g = GROUPS[+b.dataset.qall], all = g.cats.every(c => st.sel.includes(c.id)); st.sel = st.sel.filter(x => !g.cats.some(c => c.id === x)); if (!all) st.sel = st.sel.concat(g.cats.map(c => c.id)); save(); keep(render); return; }
    if (b.dataset.qd) { st.dir = b.dataset.qd; save(); keep(render); return; }
    if (b.dataset.ql != null) { st.len = +b.dataset.ql; save(); keep(render); return; }
    if (b.dataset.qo != null) { answer(+b.dataset.qo); return; }
    if (b.dataset.fr) { speak(b.dataset.fr, 'fr'); return; }
    const a = b.dataset.qa;
    if (a === 'start') { start(); top(); }
    else if (a === 'retry') { start(st.run.wrong); top(); }
    else if (a === 'next') next();
    else if (a === 'skip') answer(null);
    else if (a === 'say') speak(cur().it.fr, 'fr');
    else if (a === 'end') { st.run.finished = true; render(); }
    else if (a === 'stop') { st.run = null; render(); top(); }
  });
  document.addEventListener('change', e => { if (e.target.id === 'qz-sound') { st.sound = e.target.checked; save(); } });
  document.addEventListener('keydown', e => {
    const v = $('#v-quiz'); if (!v || !v.classList.contains('on') || !cur() || st.run.finished) return;
    if (e.target.matches('input,textarea,select') || e.metaKey || e.ctrlKey || e.altKey) return;
    const q = cur();
    if (q.picked == null && /^[1-4]$/.test(e.key)) { e.preventDefault(); answer(+e.key - 1); }
    else if (q.picked != null && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight')) { e.preventDefault(); next(); }
  });
  function keep(fn) { const y = scrollY; fn(); scrollTo(0, y); }
  function top() { const v = $('#v-quiz'); if (v && v.getBoundingClientRect().top < 0) v.scrollIntoView({ block: 'start' }); }

  window.renderQuiz = () => { const v = $('#v-quiz'); if (v && !v.innerHTML.trim()) render(); };
  if (location.hash === '#quiz') window.renderQuiz();
})();

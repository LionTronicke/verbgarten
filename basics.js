/* =========================================================
   Verbgarten · Grundlagen (für den Einstieg)
   Zahlen 0–100 mit Baukasten und Quiz, Begrüßen, Pronomen,
   être/avoir, Artikel, Tage, Monate, Farben, Fragewörter, Aussprache.
   ========================================================= */
(function () {
  const { $, $$, esc, speak } = window.VGU;
  const IC = { speak: window.VGU.IC.spk };
  const UNITS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
  const TENS = { 2: 'vingt', 3: 'trente', 4: 'quarante', 5: 'cinquante', 6: 'soixante' };

  /* Zahl → Wort, plus Erklärung als Bausteine */
  function frNum(n) {
    if (n <= 16) return UNITS[n];
    if (n < 20) return 'dix-' + UNITS[n - 10];
    if (n < 70) {
      const t = Math.floor(n / 10), u = n % 10;
      return u === 0 ? TENS[t] : u === 1 ? TENS[t] + ' et un' : TENS[t] + '-' + UNITS[u];
    }
    if (n < 80) return n === 71 ? 'soixante et onze' : 'soixante-' + frNum(n - 60);
    if (n === 80) return 'quatre-vingts';
    if (n < 100) return 'quatre-vingt-' + frNum(n - 80);
    return 'cent';
  }
  function explain(n) {
    if (n <= 16) return 'Eigenes Wort – auswendig lernen.';
    if (n < 20) return `10 + ${n - 10} → dix-${UNITS[n - 10]}`;
    if (n < 70) {
      const t = Math.floor(n / 10), u = n % 10;
      if (u === 0) return `Zehner: ${TENS[t]}`;
      if (u === 1) return `${t * 10} + 1 → bei der 1 steht „et“: ${TENS[t]} et un`;
      return `${t * 10} + ${u} → Zehner, Bindestrich, Einer: ${TENS[t]}-${UNITS[u]}`;
    }
    if (n < 80) return `60 + ${n - 60} → soixante + ${frNum(n - 60)}${n === 71 ? ' (mit „et“, wie bei 21, 31 …)' : ''}`;
    if (n === 80) return '4 × 20 → quatre-vingts (mit -s, weil nichts mehr folgt)';
    if (n < 90) return `4 × 20 + ${n - 80} → quatre-vingt-${frNum(n - 80)} (kein „et“, kein -s)`;
    if (n < 100) return `4 × 20 + ${n - 80} → quatre-vingt + ${frNum(n - 80)}`;
    return 'cent';
  }

  const SAY = (fr, extra) => `<button class="say" type="button" data-fr="${esc(fr)}" title="Anhören">${esc(fr)}${extra ? `<small>${esc(extra)}</small>` : ''}</button>`;
  const ROW = (fr, de, hint) => `<tr><td>${SAY(fr)}</td><td>${esc(de)}</td>${hint !== undefined ? `<td class="muted small">${esc(hint)}</td>` : ''}</tr>`;

  const HINT = ['seˈʁo · „seroh“', 'öñ', 'dö', 'troa', 'katr', 'ßänk', 'ßiss', 'ßätt', 'üit', 'nöff', 'diss', 'ongs', 'dus', 'träs', 'katorß', 'känß', 'ßäs'];

  const SECTIONS = [
    { id: 'zahlen', t: 'Zahlen 0 – 100' },
    { id: 'hallo', t: 'Begrüßen & Höflichkeit' },
    { id: 'ich', t: 'Ich, du, er … + sein & haben' },
    { id: 'artikel', t: 'Der, die, das' },
    { id: 'zeit', t: 'Tage & Monate' },
    { id: 'farben', t: 'Farben' },
    { id: 'fragen', t: 'Fragewörter' },
    { id: 'aussprache', t: 'Aussprache-Regeln' }
  ];

  function numbersHTML() {
    return `
    <p>Die gute Nachricht: Wer <b>0 bis 20</b> und die <b>Zehner bis 60</b> kann, kann fast alles. Ab 70 rechnen die Franzosen ein bisschen – das ist der einzige Trick.</p>
    <h3>1 · 0 bis 16: auswendig lernen</h3>
    <p class="small muted">Klick auf ein Wort zum Anhören. Die Lautschrift ist nur ungefähr – am besten nachsprechen.</p>
    <div class="nb-grid">${UNITS.map((w, i) => `<button class="say nb" type="button" data-fr="${esc(w)}"><b>${i}</b>${esc(w)}<small>${esc(HINT[i])}</small></button>`).join('')}</div>
    <h3>2 · 17 bis 19: zehn + …</h3>
    <div class="nb-grid">${[17, 18, 19].map(n => `<button class="say nb" type="button" data-fr="${frNum(n)}"><b>${n}</b>${frNum(n)}<small>10 + ${n - 10}</small></button>`).join('')}</div>
    <h3>3 · Die Zehner</h3>
    <div class="nb-grid">${[20, 30, 40, 50, 60].map(n => `<button class="say nb" type="button" data-fr="${frNum(n)}"><b>${n}</b>${frNum(n)}</button>`).join('')}</div>
    <h3>4 · 21 bis 69: Zehner + Einer</h3>
    <ul class="rules">
      <li>Zehner, Bindestrich, Einer: <b>22</b> = ${SAY('vingt-deux')}, <b>35</b> = ${SAY('trente-cinq')}, <b>48</b> = ${SAY('quarante-huit')}</li>
      <li>Nur bei der <b>1</b> sagt man „und“: <b>21</b> = ${SAY('vingt et un')}, <b>31</b> = ${SAY('trente et un')}, <b>61</b> = ${SAY('soixante et un')}</li>
      <li>Anders als im Deutschen: erst der Zehner, dann der Einer – wie „zwanzig-zwei“.</li>
    </ul>
    <h3>5 · 70 bis 99: die Rechen-Zahlen</h3>
    <div class="nb-rules">
      <div class="card nb-r"><b>70 = 60 + 10</b>${SAY('soixante-dix')}<span class="small muted">71 soixante et onze · 72 soixante-douze … 79 soixante-dix-neuf</span></div>
      <div class="card nb-r"><b>80 = 4 × 20</b>${SAY('quatre-vingts')}<span class="small muted">81 quatre-vingt-un (ohne „et“!) · 82 quatre-vingt-deux …</span></div>
      <div class="card nb-r"><b>90 = 4 × 20 + 10</b>${SAY('quatre-vingt-dix')}<span class="small muted">91 quatre-vingt-onze … 99 quatre-vingt-dix-neuf</span></div>
      <div class="card nb-r"><b>100</b>${SAY('cent')}<span class="small muted">In Belgien und der Schweiz einfacher: 70 septante, 90 nonante (Schweiz auch 80 huitante).</span></div>
    </div>
    <h3>6 · Probier's aus: Zahlen-Baukasten</h3>
    <div class="card nb-lab">
      <label class="small muted" for="nb-range">Zahl wählen</label>
      <div class="row" style="flex-wrap:nowrap;gap:12px"><input type="range" id="nb-range" min="0" max="100" value="97" style="flex:1"><input type="number" id="nb-in" min="0" max="100" value="97" style="width:84px" aria-label="Zahl"></div>
      <div class="nb-out"><span class="nb-big" id="nb-n">97</span><button class="say nb-word" type="button" id="nb-w" data-fr=""></button></div>
      <div class="small" id="nb-x"></div>
    </div>
    <h3>7 · Quiz</h3>
    <div class="card nb-quiz" id="nb-quiz">
      <div class="row"><button class="chip" data-qm="read" aria-pressed="true" type="button">Lesen: Wort → Zahl</button><button class="chip" data-qm="hear" aria-pressed="false" type="button">Hören: Ton → Zahl</button>
      <select id="nb-range-q" aria-label="Zahlenbereich" style="width:auto"><option value="20">0 – 20</option><option value="69">0 – 69</option><option value="100" selected>0 – 100</option><option value="70-99">nur 70 – 99</option></select></div>
      <div id="nb-q"></div>
    </div>`;
  }

  const T = (head, rows) => `<table class="bt"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;

  function sectionHTML(id) {
    if (id === 'zahlen') return numbersHTML();
    if (id === 'hallo') return T(['Französisch', 'Deutsch', 'Wann?'], [
      ROW('Bonjour !', 'Guten Tag / Hallo', 'den ganzen Tag, immer passend'),
      ROW('Bonsoir !', 'Guten Abend', 'ab etwa 18 Uhr'),
      ROW('Salut !', 'Hi / Tschüss', 'locker, unter Freunden'),
      ROW('Au revoir !', 'Auf Wiedersehen', ''),
      ROW('À bientôt !', 'Bis bald!', ''),
      ROW('Merci (beaucoup) !', 'Danke (sehr)!', ''),
      ROW('De rien.', 'Gern geschehen.', ''),
      ROW("S'il vous plaît.", 'Bitte (Sie-Form)', 'beim Bestellen, Bitten'),
      ROW("S'il te plaît.", 'Bitte (du-Form)', ''),
      ROW('Pardon ! / Excusez-moi !', 'Entschuldigung!', ''),
      ROW('Oui. / Non.', 'Ja. / Nein.', ''),
      ROW("Je m'appelle Léa.", 'Ich heiße Léa.', ''),
      ROW('Comment tu t’appelles ?', 'Wie heißt du?', ''),
      ROW('Comment ça va ?', 'Wie geht’s?', ''),
      ROW('Ça va bien, et toi ?', 'Gut, und dir?', ''),
      ROW('Enchanté. / Enchantée.', 'Freut mich.', '-e, wenn eine Frau spricht'),
      ROW('Je ne comprends pas.', 'Ich verstehe nicht.', ''),
      ROW('Vous pouvez répéter, s’il vous plaît ?', 'Können Sie das wiederholen?', ''),
      ROW('Je parle un peu français.', 'Ich spreche ein bisschen Französisch.', '')
    ]);
    if (id === 'ich') return `
      <p>Personalpronomen sind die Wörter für „ich, du, er …“. Dazu die zwei wichtigsten Verben: <b>être</b> (sein) und <b>avoir</b> (haben). Fast jeder Anfängersatz braucht eins davon.</p>
      ${T(['Pronomen', 'être · sein', 'avoir · haben'], [
        ['je · ich', 'je suis', "j'ai"], ['tu · du', 'tu es', 'tu as'], ['il · er', 'il est', 'il a'], ['elle · sie', 'elle est', 'elle a'],
        ['on · man / wir', 'on est', 'on a'], ['nous · wir', 'nous sommes', 'nous avons'], ['vous · ihr / Sie', 'vous êtes', 'vous avez'],
        ['ils · sie (männl./gemischt)', 'ils sont', 'ils ont'], ['elles · sie (nur weibl.)', 'elles sont', 'elles ont']
      ].map(r => `<tr><td>${esc(r[0])}</td><td>${SAY(r[1])}</td><td>${SAY(r[2])}</td></tr>`))}
      <ul class="rules">
        <li><b>tu</b> = du (Freunde, Familie), <b>vous</b> = Sie (höflich) <i>oder</i> ihr (mehrere Leute).</li>
        <li><b>on</b> heißt eigentlich „man“, wird im Alltag aber ständig für „wir“ benutzt: ${SAY('On va au cinéma ?')} = Gehen wir ins Kino?</li>
        <li><b>je</b> wird vor Vokal zu <b>j'</b>: ${SAY("j'ai")}, ${SAY("j'aime")}.</li>
        <li>Beispiele: ${SAY('Je suis fatiguée.')} (Ich bin müde.) · ${SAY("J'ai faim.")} (Ich habe Hunger – auf Französisch „hat“ man Hunger!) · ${SAY("J'ai vingt-cinq ans.")} (Ich bin 25 – man „hat“ Jahre.)</li>
      </ul>`;
    if (id === 'artikel') return `
      <p>Französisch hat nur <b>zwei Geschlechter</b>: männlich und weiblich. Es gibt kein „das“. Leider passt das Geschlecht oft nicht zum Deutschen – darum jedes Nomen <b>mit Artikel</b> lernen.</p>
      ${T(['', 'männlich', 'weiblich', 'Mehrzahl'], [
        `<tr><td><b>der/die/das</b></td><td>${SAY('le livre')}<br><span class="small muted">das Buch</span></td><td>${SAY('la maison')}<br><span class="small muted">das Haus</span></td><td>${SAY('les livres')}<br><span class="small muted">die Bücher</span></td></tr>`,
        `<tr><td><b>vor Vokal</b></td><td>${SAY("l'ami")}<br><span class="small muted">der Freund</span></td><td>${SAY("l'école")}<br><span class="small muted">die Schule</span></td><td>${SAY('les amis')}<br><span class="small muted">Liaison: „lesami“</span></td></tr>`,
        `<tr><td><b>ein/eine</b></td><td>${SAY('un chat')}<br><span class="small muted">eine Katze</span></td><td>${SAY('une voiture')}<br><span class="small muted">ein Auto</span></td><td>${SAY('des enfants')}<br><span class="small muted">(einige) Kinder</span></td></tr>`
      ])}
      <ul class="rules">
        <li>Mehrzahl: meist <b>-s</b> anhängen – das hört man aber nicht. Man erkennt die Mehrzahl am <b>les/des</b>.</li>
        <li>Faustregel: Wörter auf <b>-tion, -té, -ure, -ette</b> sind meist weiblich (${SAY('la nation')}, ${SAY('la liberté')}); auf <b>-ment, -age, -eau</b> meist männlich (${SAY('le moment')}, ${SAY('le fromage')}, ${SAY('le bateau')}).</li>
      </ul>`;
    if (id === 'zeit') {
      const D = [['lundi', 'Montag'], ['mardi', 'Dienstag'], ['mercredi', 'Mittwoch'], ['jeudi', 'Donnerstag'], ['vendredi', 'Freitag'], ['samedi', 'Samstag'], ['dimanche', 'Sonntag']];
      const M = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
      return `<p>Wochentage und Monate werden auf Französisch <b>klein</b> geschrieben und sind alle <b>männlich</b>.</p>
        <h3>Wochentage</h3><div class="nb-grid">${D.map(d => `<button class="say nb" type="button" data-fr="${d[0]}">${d[0]}<small>${d[1]}</small></button>`).join('')}</div>
        <h3>Monate</h3><div class="nb-grid">${M.map((m, i) => `<button class="say nb" type="button" data-fr="${m}"><b>${i + 1}</b>${m}</button>`).join('')}</div>
        <ul class="rules"><li>Datum: ${SAY('le quinze mars')} = der 15. März – aber der Erste heißt ${SAY('le premier mai')}.</li>
        <li>${SAY("Aujourd'hui")} heute · ${SAY('demain')} morgen · ${SAY('hier')} gestern · ${SAY('le week-end')} das Wochenende</li>
        <li>${SAY('lundi')} = am Montag (einmal), ${SAY('le lundi')} = montags (jede Woche).</li></ul>`;
    }
    if (id === 'farben') return `<p>Farben stehen <b>hinter</b> dem Nomen und passen sich an: ${SAY('un sac noir')}, ${SAY('une robe noire')}.</p>
      <div class="nb-grid">${[['rouge', 'rot', '#d33'], ['bleu', 'blau', '#3a6fd8'], ['vert', 'grün', '#2f9e5a'], ['jaune', 'gelb', '#e7c21a'], ['noir', 'schwarz', '#111'], ['blanc', 'weiß', '#fff'], ['gris', 'grau', '#888'], ['orange', 'orange', '#f08a24'], ['rose', 'rosa', '#f2a0c0'], ['violet', 'lila', '#8a4fd0'], ['marron', 'braun', '#7a4a26']].map(c => `<button class="say nb" type="button" data-fr="${c[0]}"><i class="sw" style="background:${c[2]}"></i>${c[0]}<small>${c[1]}</small></button>`).join('')}</div>`;
    if (id === 'fragen') return T(['Französisch', 'Deutsch', 'Beispiel'], [
      ['qui ?', 'wer?', 'Qui est-ce ?'], ['quoi ? / que ?', 'was?', "Qu'est-ce que c'est ?"], ['où ?', 'wo? / wohin?', 'Où est la gare ?'],
      ['quand ?', 'wann?', 'Quand est-ce que tu viens ?'], ['comment ?', 'wie?', 'Comment ça va ?'], ['pourquoi ?', 'warum?', 'Pourquoi tu ris ?'],
      ['combien ?', 'wie viel?', "Combien ça coûte ?"], ['quel / quelle ?', 'welcher / welche?', 'Quelle heure est-il ?']
    ].map(r => `<tr><td>${SAY(r[0])}</td><td>${esc(r[1])}</td><td>${SAY(r[2])}</td></tr>`)) +
      `<ul class="rules"><li>Einfachster Trick für Ja/Nein-Fragen: einen normalen Satz sagen und die Stimme am Ende <b>heben</b>: ${SAY('Tu viens ?')} (Kommst du?)</li>
      <li>Oder <b>Est-ce que</b> davorsetzen: ${SAY('Est-ce que tu viens ?')}</li></ul>`;
    if (id === 'aussprache') return T(['Schrift', 'klingt wie', 'Beispiel'], [
      ['Endbuchstaben', 'meist stumm (außer oft c, r, f, l)', 'petit, grand, Paris'], ['h', 'immer stumm', 'hôtel, homme'], ['ou', 'u', 'nous, rouge'], ['u', 'ü', 'tu, une'],
      ['oi', 'oa', 'moi, trois'], ['au / eau', 'o', 'beau, chaud'], ['ai / è / ê', 'ä', "j'ai, mère, fête"], ['é / -er / -ez', 'e (geschlossen)', 'café, parler, chez'],
      ['ch', 'sch', 'chat, chocolat'], ['qu', 'k', 'qui, quatre'], ['gn', 'nj', 'champagne'], ['an / en', 'nasales „ang“', 'enfant, France'],
      ['on', 'nasales „ong“', 'bonjour, maison'], ['in / ain / un', 'nasales „äng“', 'vin, pain, un']
    ].map(r => `<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td>${SAY(r[2])}</td></tr>`)) +
      `<ul class="rules"><li><b>Liaison:</b> Ein stummer Endbuchstabe wird gesprochen, wenn das nächste Wort mit Vokal beginnt: ${SAY('les amis')} („le-sami“), ${SAY('vous avez')} („vu-sawe“).</li>
      <li>Betont wird immer die <b>letzte Silbe</b>: ca-<b>fé</b>, res-tau-<b>rant</b>.</li></ul>`;
    return '';
  }

  /* ---------- Quiz ---------- */
  const QZ = { mode: 'read', range: '100', n: null, opts: [], done: false, score: 0, total: 0 };
  function qRange() { if (QZ.range === '70-99') return [70, 99]; return [0, +QZ.range]; }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function newQ() {
    const [a, b] = qRange(); QZ.n = rnd(a, b); QZ.done = false;
    const s = new Set([QZ.n]);
    // Ablenker: ähnliche Zahlen (gleicher Zehner, ±10, ±20) sind lehrreicher als zufällige
    const near = [QZ.n + 1, QZ.n - 1, QZ.n + 10, QZ.n - 10, QZ.n + 20, QZ.n - 20, QZ.n + 2].filter(x => x >= a && x <= b);
    while (s.size < 4) s.add(near.length ? near.splice(rnd(0, near.length - 1), 1)[0] : rnd(a, b));
    QZ.opts = [...s].sort(() => Math.random() - .5);
    renderQ();
    if (QZ.mode === 'hear') speak(frNum(QZ.n), 'fr');
  }
  function renderQ() {
    const q = $('#nb-q'); if (!q) return;
    q.innerHTML = `<div class="nb-qtext">${QZ.mode === 'read' ? `<span class="nb-word">${esc(frNum(QZ.n))}</span>` : `<button class="btn" type="button" data-qa="again">${IC.speak || ''} Nochmal hören</button>`}</div>
      <div class="nb-opts">${QZ.opts.map(o => `<button class="btn${QZ.done ? (o === QZ.n ? ' ok' : '') : ''}" type="button" data-qo="${o}" ${QZ.done ? 'disabled' : ''}>${o}</button>`).join('')}</div>
      <div class="row" style="justify-content:space-between"><span class="small muted">${QZ.total ? `${QZ.score} von ${QZ.total} richtig` : 'Wähle die richtige Zahl.'}</span>${QZ.done ? '<button class="btn sm pri" type="button" data-qa="next">Nächste</button>' : ''}</div>
      <div class="small" id="nb-fb">${QZ.fb || ''}</div>`;
  }

  function renderBasics() {
    const v = $('#v-grundlagen'); if (!v) return;
    if (!v.dataset.built) {
      v.dataset.built = '1';
      v.innerHTML = `<h1>Grundlagen</h1>
        <p class="lede">Alles für den Anfang: Zahlen, die ersten Sätze, die wichtigsten Wörter und wie man sie ausspricht. Jedes <span class="say-demo">grün unterlegte</span> Wort kann man anklicken und anhören.</p>
        <div class="row bs-toc">${SECTIONS.map(s => `<a class="chip" href="#grundlagen" data-go="${s.id}">${esc(s.t)}</a>`).join('')}</div>
        ${SECTIONS.map(s => `<section class="card bs" id="bs-${s.id}"><h2>${esc(s.t)}</h2>${sectionHTML(s.id)}</section>`).join('')}`;
      setNum(97);
      newQ();
    }
  }
  function setNum(n) {
    n = Math.max(0, Math.min(100, Math.round(+n || 0)));
    const w = frNum(n);
    $('#nb-range').value = n; $('#nb-in').value = n; $('#nb-n').textContent = n;
    const b = $('#nb-w'); b.textContent = w; b.dataset.fr = w;
    $('#nb-x').textContent = explain(n);
  }

  document.addEventListener('click', e => {
    const v = $('#v-grundlagen'); if (!v || !v.contains(e.target)) return;
    const say = e.target.closest('.say');
    if (say && say.dataset.fr) { speak(say.dataset.fr, 'fr'); return; }
    const go = e.target.closest('[data-go]');
    if (go) { e.preventDefault(); const t = $('#bs-' + go.dataset.go); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const qm = e.target.closest('[data-qm]');
    if (qm) { QZ.mode = qm.dataset.qm; $$('[data-qm]', v).forEach(x => x.setAttribute('aria-pressed', String(x === qm))); QZ.fb = ''; newQ(); return; }
    const qo = e.target.closest('[data-qo]');
    if (qo && !QZ.done) {
      const pick = +qo.dataset.qo; QZ.done = true; QZ.total++;
      if (pick === QZ.n) { QZ.score++; QZ.fb = `Richtig! ${QZ.n} = ${frNum(QZ.n)}`; }
      else QZ.fb = `Nicht ganz: ${frNum(QZ.n)} ist ${QZ.n}. ${explain(QZ.n)}`;
      renderQ(); if (QZ.mode === 'read') speak(frNum(QZ.n), 'fr'); return;
    }
    const qa = e.target.closest('[data-qa]');
    if (qa) { if (qa.dataset.qa === 'again') speak(frNum(QZ.n), 'fr'); else { QZ.fb = ''; newQ(); } }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'nb-range' || e.target.id === 'nb-in') setNum(e.target.value);
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'nb-range-q') { QZ.range = e.target.value; QZ.score = 0; QZ.total = 0; QZ.fb = ''; newQ(); }
    if (e.target.id === 'nb-range') speak(frNum(+e.target.value), 'fr');
  });

  window.renderBasics = renderBasics;
  window.frNum = frNum;
  if (location.hash === '#grundlagen') renderBasics();
})();

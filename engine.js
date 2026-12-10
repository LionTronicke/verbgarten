/* Verbgarten – Grammatik-Engine Französisch ↔ Deutsch
   Baut aus einem Satz-"Frame" (Subjekt, Verb, Ergänzungen, Zeit, Modus)
   beide Sprachen als Token-Listen mit grammatischen Rollen. */
(function (G) {
'use strict';

/* ---------- Personen ---------- */
const PERS = [
  { fr: 'je', de: 'ich', n: 0, g: 'x', pl: false },
  { fr: 'tu', de: 'du', n: 1, g: 'x', pl: false },
  { fr: 'il', de: 'er', n: 2, g: 'm', pl: false },
  { fr: 'elle', de: 'sie', n: 2, g: 'f', pl: false },
  { fr: 'nous', de: 'wir', n: 3, g: 'x', pl: true },
  { fr: 'vous', de: 'ihr', n: 4, g: 'x', pl: true },
  { fr: 'ils', de: 'sie', n: 5, g: 'm', pl: true },
  { fr: 'elles', de: 'sie', n: 5, g: 'f', pl: true }
];
const FR_REFL = ['me', 'te', 'se', 'nous', 'vous', 'se'];
const DE_REFL = ['mich', 'dich', 'sich', 'uns', 'euch', 'sich'];

/* ---------- Zeiten (horizontale Achse) ---------- */
const TENSES = [
  { id: 'pqp', fr: 'Plus-que-parfait', de: 'Plusquamperfekt', hint: 'war gegangen' },
  { id: 'pc', fr: 'Passé composé', de: 'Perfekt', hint: 'bin gegangen' },
  { id: 'imp', fr: 'Imparfait', de: 'Präteritum', hint: 'ging' },
  { id: 'pres', fr: 'Présent', de: 'Präsens', hint: 'gehe' },
  { id: 'fp', fr: 'Futur proche', de: 'gleich-Zukunft', hint: 'gehe gleich' },
  { id: 'fut', fr: 'Futur simple', de: 'Futur I', hint: 'werde gehen' },
  { id: 'fa', fr: 'Futur antérieur', de: 'Futur II', hint: 'werde gegangen sein' }
];
const MOODS = [
  { id: 'cond', fr: 'Conditionnel', de: 'Konjunktiv II', hint: 'würde gehen' },
  { id: 'condp', fr: 'Conditionnel passé', de: 'Konj. II Vergangenheit', hint: 'wäre gegangen' }
];

/* ---------- Hilfen ---------- */
const H_ASP = /^(haricot|héros|hibou|hache|honte|hamster|huit|haut|hall|hasard|hockey|hollande|homard|hors|hurler)/i;
function vowelStart(w) {
  if (!w) return false;
  if (/^[aeiouyàâäéèêëîïôöùûüœæ]/i.test(w)) return true;
  return /^h/i.test(w) && !H_ASP.test(w);
}
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

/* ---------- Französische Verben ---------- */
// Format: inf|präsens(6, Komma)|participe|aux(a/e)|futur-stamm|imparfait-stamm
const FR_IRR = [
  'être|suis,es,est,sommes,êtes,sont|été|a|ser|ét',
  'avoir|ai,as,a,avons,avez,ont|eu|a|aur',
  'aller|vais,vas,va,allons,allez,vont|allé|e|ir',
  'faire|fais,fais,fait,faisons,faites,font|fait|a|fer',
  'pouvoir|peux,peux,peut,pouvons,pouvez,peuvent|pu|a|pourr',
  'vouloir|veux,veux,veut,voulons,voulez,veulent|voulu|a|voudr',
  'devoir|dois,dois,doit,devons,devez,doivent|dû|a|devr',
  'savoir|sais,sais,sait,savons,savez,savent|su|a|saur',
  'venir|viens,viens,vient,venons,venez,viennent|venu|e|viendr',
  'revenir|reviens,reviens,revient,revenons,revenez,reviennent|revenu|e|reviendr',
  'devenir|deviens,deviens,devient,devenons,devenez,deviennent|devenu|e|deviendr',
  'tenir|tiens,tiens,tient,tenons,tenez,tiennent|tenu|a|tiendr',
  'prendre|prends,prends,prend,prenons,prenez,prennent|pris|a|prendr',
  'apprendre|apprends,apprends,apprend,apprenons,apprenez,apprennent|appris|a|apprendr',
  'comprendre|comprends,comprends,comprend,comprenons,comprenez,comprennent|compris|a|comprendr',
  'mettre|mets,mets,met,mettons,mettez,mettent|mis|a|mettr',
  'dire|dis,dis,dit,disons,dites,disent|dit|a|dir',
  'voir|vois,vois,voit,voyons,voyez,voient|vu|a|verr',
  'boire|bois,bois,boit,buvons,buvez,boivent|bu|a|boir',
  'lire|lis,lis,lit,lisons,lisez,lisent|lu|a|lir',
  'écrire|écris,écris,écrit,écrivons,écrivez,écrivent|écrit|a|écrir',
  'partir|pars,pars,part,partons,partez,partent|parti|e|partir',
  'sortir|sors,sors,sort,sortons,sortez,sortent|sorti|e|sortir',
  'dormir|dors,dors,dort,dormons,dormez,dorment|dormi|a|dormir',
  'sentir|sens,sens,sent,sentons,sentez,sentent|senti|a|sentir',
  'connaître|connais,connais,connaît,connaissons,connaissez,connaissent|connu|a|connaîtr',
  'croire|crois,crois,croit,croyons,croyez,croient|cru|a|croir',
  'vivre|vis,vis,vit,vivons,vivez,vivent|vécu|a|vivr',
  'ouvrir|ouvre,ouvres,ouvre,ouvrons,ouvrez,ouvrent|ouvert|a|ouvrir',
  'courir|cours,cours,court,courons,courez,courent|couru|a|courr',
  'recevoir|reçois,reçois,reçoit,recevons,recevez,reçoivent|reçu|a|recevr',
  'suivre|suis,suis,suit,suivons,suivez,suivent|suivi|a|suivr',
  'acheter|achète,achètes,achète,achetons,achetez,achètent|acheté|a|achèter',
  'préférer|préfère,préfères,préfère,préférons,préférez,préfèrent|préféré|a|préférer',
  'appeler|appelle,appelles,appelle,appelons,appelez,appellent|appelé|a|appeller',
  'lever|lève,lèves,lève,levons,levez,lèvent|levé|a|lèver',
  'promener|promène,promènes,promène,promenons,promenez,promènent|promené|a|promèner',
  'payer|paie,paies,paie,payons,payez,paient|payé|a|paier',
  'essayer|essaie,essaies,essaie,essayons,essayez,essaient|essayé|a|essaier',
  'envoyer|envoie,envoies,envoie,envoyons,envoyez,envoient|envoyé|a|enverr',
  'attendre||attendu', 'entendre||entendu', 'vendre||vendu', 'répondre||répondu',
  'descendre|||e', 'perdre||perdu',
  'finir|iss', 'choisir|iss', 'réussir|iss', 'grandir|iss',
  'arriver|||e', 'rester|||e', 'entrer|||e', 'tomber|||e', 'rentrer|||e', 'monter|||e', 'passer|||e'
];
const FR = {};
FR_IRR.forEach(s => {
  const [inf, pres, ppt, aux, fut, imp] = s.split('|');
  FR[inf] = { inf, pres: pres && pres !== 'iss' ? pres.split(',') : null, iss: pres === 'iss', ppt: ppt || null, aux: aux || 'a', fut: fut || null, imp: imp || null };
});

function frVerb(v) {
  // v: Infinitiv-String oder Inline-Objekt (aus Claude-Analyse)
  if (typeof v === 'string') return frBuild(FR[v] || { inf: v });
  if (v && FR[v.inf] && !v.force) return frBuild(FR[v.inf]);
  const d = { inf: v.inf, pres: v.pres, ppt: v.ppt, aux: v.aux === 'être' || v.aux === 'e' ? 'e' : 'a', fut: v.fut, imp: v.imp };
  return frBuild(d);
}
function frBuild(d) {
  const inf = d.inf;
  const grp = d.iss ? 2 : /er$/.test(inf) ? 1 : /ir$/.test(inf) ? 2 : 3;
  let pres = d.pres;
  if (!pres) {
    if (grp === 1) {
      const st = inf.slice(0, -2);
      const nst = /g$/.test(st) ? st + 'e' : /c$/.test(st) ? st.slice(0, -1) + 'ç' : st;
      pres = [st + 'e', st + 'es', st + 'e', nst + 'ons', st + 'ez', st + 'ent'];
    } else if (grp === 2) {
      const st = inf.slice(0, -2);
      pres = [st + 'is', st + 'is', st + 'it', st + 'issons', st + 'issez', st + 'issent'];
    } else {
      const st = inf.replace(/re$/, '');
      pres = [st + 's', st + 's', st, st + 'ons', st + 'ez', st + 'ent'];
    }
  }
  const ppt = d.ppt || (grp === 1 ? inf.slice(0, -2) + 'é' : grp === 2 ? inf.slice(0, -2) + 'i' : inf.replace(/re$/, 'u'));
  const fut = d.fut || (grp === 3 ? inf.replace(/e$/, '') : inf);
  const imp = d.imp || pres[3].replace(/ons$/, '');
  return { inf, pres, ppt, aux: d.aux || 'a', fut, imp };
}
const IMP_END = ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'];
const FUT_END = ['ai', 'as', 'a', 'ons', 'ez', 'ont'];
function frImp(v, n) {
  let st = v.imp, e = IMP_END[n];
  if (e[0] === 'i') { if (/ge$/.test(st)) st = st.slice(0, -1); if (/ç$/.test(st)) st = st.slice(0, -1) + 'c'; }
  return st + e;
}
const frFut = (v, n) => v.fut + FUT_END[n];
const frCond = (v, n) => v.fut + IMP_END[n];

/* ---------- Deutsche Verben ---------- */
const DE_FULL = {
  sein: { pres: 'bin,bist,ist,sind,seid,sind', prat: 'war,warst,war,waren,wart,waren', pp: 'gewesen', a: 's', k2: 'wäre,wärst,wäre,wären,wärt,wären' },
  haben: { pres: 'habe,hast,hat,haben,habt,haben', p: 'hatte', pp: 'gehabt', a: 'h', k2: 'hätte,hättest,hätte,hätten,hättet,hätten' },
  werden: { pres: 'werde,wirst,wird,werden,werdet,werden', p: 'wurde', pp: 'geworden', a: 's' },
  können: { pres: 'kann,kannst,kann,können,könnt,können', p: 'konnte', pp: 'gekonnt', a: 'h', modal: 1, k2: 'könnte,könntest,könnte,könnten,könntet,könnten' },
  müssen: { pres: 'muss,musst,muss,müssen,müsst,müssen', p: 'musste', pp: 'gemusst', a: 'h', modal: 1, k2: 'müsste,müsstest,müsste,müssten,müsstet,müssten' },
  wollen: { pres: 'will,willst,will,wollen,wollt,wollen', p: 'wollte', pp: 'gewollt', a: 'h', modal: 1, k2: 'wollte,wolltest,wollte,wollten,wolltet,wollten' },
  dürfen: { pres: 'darf,darfst,darf,dürfen,dürft,dürfen', p: 'durfte', pp: 'gedurft', a: 'h', modal: 1, k2: 'dürfte,dürftest,dürfte,dürften,dürftet,dürften' },
  sollen: { pres: 'soll,sollst,soll,sollen,sollt,sollen', p: 'sollte', pp: 'gesollt', a: 'h', modal: 1, k2: 'sollte,solltest,sollte,sollten,solltet,sollten' },
  mögen: { pres: 'mag,magst,mag,mögen,mögt,mögen', p: 'mochte', pp: 'gemocht', a: 'h', modal: 1, k2: 'möchte,möchtest,möchte,möchten,möchtet,möchten' },
  wissen: { pres: 'weiß,weißt,weiß,wissen,wisst,wissen', p: 'wusste', pp: 'gewusst', a: 'h' },
  halten: { pres: 'halte,hältst,hält,halten,haltet,halten', p: 'hielt', pp: 'gehalten', a: 'h' },
  treffen: { pres: 'treffe,triffst,trifft,treffen,trefft,treffen', p: 'traf', pp: 'getroffen', a: 'h' },
  tun: { pres: 'tue,tust,tut,tun,tut,tun', p: 'tat', pp: 'getan', a: 'h' }
};
// inf:präteritum:partizip:aux:du/er-Stamm   (leer = regelmäßig/schwach)
const DE_LIST = [
  'gehen:ging:gegangen:s', 'kommen:kam:gekommen:s', 'nehmen:nahm:genommen:h:nimm', 'sehen:sah:gesehen:h:sieh',
  'trinken:trank:getrunken', 'lesen:las:gelesen:h:lies', 'schreiben:schrieb:geschrieben', 'fahren:fuhr:gefahren:s:fähr',
  'schlafen:schlief:geschlafen:h:schläf', 'kennen:kannte:gekannt', 'essen:aß:gegessen:h:iss', 'rufen:rief:gerufen',
  'heißen:hieß:geheißen', 'waschen:wusch:gewaschen:h:wäsch', 'wachsen:wuchs:gewachsen:s:wächs', 'stehen:stand:gestanden',
  'laufen:lief:gelaufen:s:läuf', 'bleiben:blieb:geblieben:s', 'fallen:fiel:gefallen:s:fäll', 'steigen:stieg:gestiegen:s',
  'sprechen:sprach:gesprochen:h:sprich', 'finden:fand:gefunden', 'denken:dachte:gedacht', 'geben:gab:gegeben:h:gib',
  'helfen:half:geholfen:h:hilf', 'singen:sang:gesungen', 'vergessen:vergaß:vergessen:h:vergiss', 'tragen:trug:getragen:h:träg',
  'fangen:fing:gefangen:h:fäng', 'schwimmen:schwamm:geschwommen:s', 'schließen:schloss:geschlossen', 'gewinnen:gewann:gewonnen',
  'verstehen:verstand:verstanden', 'bekommen:bekam:bekommen', 'bringen:brachte:gebracht', 'sitzen:saß:gesessen',
  'liegen:lag:gelegen', 'beginnen:begann:begonnen', 'verlieren:verlor:verloren', 'ziehen:zog:gezogen',
  'machen', 'lernen', 'sagen', 'legen', 'fühlen', 'glauben', 'leben', 'öffnen', 'warten', 'hören', 'antworten', 'kaufen',
  'verkaufen', 'bezahlen', 'schicken', 'versuchen', 'wählen', 'beenden', 'schaffen', 'folgen::gefolgt:s', 'wohnen',
  'arbeiten', 'suchen', 'schauen', 'spielen', 'lieben', 'hassen', 'kochen', 'tanzen', 'besichtigen', 'studieren', 'fragen',
  'benutzen', 'kosten', 'reisen:::s', 'bereiten', 'zeigen', 'erzählen', 'träumen', 'brauchen', 'wachen', 'bevorzugen',
  'feiern', 'putzen', 'besuchen', 'regnen', 'üben', 'warten', 'malen', 'rauchen', 'bauen',
  'auf+stehen:::s', 'an+rufen', 'ab+fahren', 'aus+gehen', 'hin+legen', 'auf+wachen:::s', 'spazieren +gehen',
  'an+kommen', 'hinein+gehen', 'zurück+kommen', 'ein+steigen', 'aus+steigen', 'vorbei+gehen', 'an+schauen', 'zu+hören',
  'an+fangen', 'vor+bereiten', 'mit+kommen', 'ein+kaufen', 'fern+sehen', 'auf+räumen'
];
const DE = {};
DE_LIST.forEach(s => {
  const [inf, p, pp, a, s2] = s.split(':');
  if (inf.includes('+')) {
    const [sep, base] = inf.split('+');
    const b = DE[base] || DE_FULL[base] || {};
    DE[sep + base] = { inf: sep + base, base, sep, p: b.p, pp: b.pp, s2: b.s2, pres: b.pres, a: a || b.a || 'h', baseInf: base };
  } else DE[inf] = { inf, p: p || null, pp: pp || null, a: a || 'h', s2: s2 || null };
});
Object.keys(DE_FULL).forEach(k => { DE[k] = Object.assign({ inf: k }, DE_FULL[k]); });

const SIB = /(s|ß|z|x)$/;
const EINS = s => /([dt]|[^aeiouäöülrh][mn])$/.test(s);
function deVerb(v) {
  if (typeof v === 'string') return deBuild(DE[v] || { inf: v });
  if (v && DE[v.inf] && !v.force) return deBuild(DE[v.inf]);
  // Inline aus Claude
  return {
    inf: v.inf, sep: v.sep || '', baseInf: v.sep ? v.inf.slice(v.sep.length) : v.inf,
    pres: v.pres, prat: v.prat, pp: v.part || v.pp, a: v.aux === 'sein' || v.aux === 's' ? 's' : 'h',
    modal: !!v.modal, k2: v.k2 || null
  };
}
function deBuild(d) {
  const sep = d.sep || '';
  const base = sep ? d.baseInf : d.inf;
  const stem = base.replace(/e?n$/, '');
  let pres = d.pres ? (Array.isArray(d.pres) ? d.pres : d.pres.split(',')) : null;
  if (!pres) {
    const s2 = d.s2 || stem, ch = !!d.s2, ei = EINS(stem);
    pres = [
      stem + 'e',
      s2 + (SIB.test(s2) ? 't' : (ei && !ch) ? 'est' : 'st'),
      s2 + ((ei && !ch) ? 'et' : (ch && /t$/.test(s2)) ? '' : 't'),
      base,
      stem + (ei ? 'et' : 't'),
      base
    ];
  }
  let prat;
  if (d.prat) prat = Array.isArray(d.prat) ? d.prat : d.prat.split(',');
  else {
    const P = d.p || stem + (EINS(stem) ? 'ete' : 'te');
    prat = /e$/.test(P) ? [P, P + 'st', P, P + 'n', P + 't', P + 'n']
      : [P, P + (SIB.test(P) ? 'est' : 'st'), P, P + 'en', P + 't', P + 'en'];
  }
  let pp = d.pp;
  if (!pp) {
    const insep = /^(be|ver|er|ent|zer|ge|emp|miss)/.test(base) || /ieren$/.test(base);
    pp = (insep ? '' : 'ge') + stem + (EINS(stem) ? 'et' : 't');
    if (/ieren$/.test(base)) pp = stem + 't';
  }
  if (sep && !pp.startsWith(sep)) pp = sep + pp;
  return { inf: d.inf, sep, baseInf: base, pres, prat, pp, a: d.a || 'h', modal: !!d.modal, k2: d.k2 ? d.k2.split(',') : null };
}
const WERDEN = ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'];
const WUERDE = ['würde', 'würdest', 'würde', 'würden', 'würdet', 'würden'];

/* ---------- Verb-Paare (Lexikon) ---------- */
// fr | de | Optionen: r=fr reflexiv, R=de reflexiv, m=Modal (Infinitiv-Kette), z=zu-Kette, x=Zusatzwort, cp=fr Kettenpräp.
const VERBS = [
  ['être', 'sein', { cat: 'Basis' }], ['avoir', 'haben', { cat: 'Basis' }], ['aller', 'gehen', { cat: 'Basis' }],
  ['faire', 'machen', { cat: 'Basis' }], ['venir', 'kommen', { cat: 'Basis' }], ['dire', 'sagen', { cat: 'Basis' }],
  ['pouvoir', 'können', { cat: 'Modal', m: 1 }], ['vouloir', 'wollen', { cat: 'Modal', m: 1 }], ['devoir', 'müssen', { cat: 'Modal', m: 1 }],
  ['aimer', 'mögen', { cat: 'Gefühl', m: 1 }], ['adorer', 'lieben', { cat: 'Gefühl' }], ['détester', 'hassen', { cat: 'Gefühl' }],
  ['préférer', 'bevorzugen', { cat: 'Gefühl' }], ['essayer', 'versuchen', { cat: 'Modal', z: 1, cp: 'de' }],
  ['avoir besoin', 'brauchen', { cat: 'Modal', fv: 'avoir', x: 'besoin', z: 1, cp: 'de' }],
  ['savoir', 'wissen', { cat: 'Denken' }], ['penser', 'denken', { cat: 'Denken' }], ['croire', 'glauben', { cat: 'Denken' }],
  ['comprendre', 'verstehen', { cat: 'Denken' }], ['apprendre', 'lernen', { cat: 'Denken' }], ['connaître', 'kennen', { cat: 'Denken' }],
  ['voir', 'sehen', { cat: 'Sinne' }], ['regarder', 'anschauen', { cat: 'Sinne' }], ['entendre', 'hören', { cat: 'Sinne' }],
  ['écouter', 'zuhören', { cat: 'Sinne' }], ['se sentir', 'fühlen', { cat: 'Sinne', r: 1, R: 1 }],
  ['manger', 'essen', { cat: 'Alltag' }], ['boire', 'trinken', { cat: 'Alltag' }], ['prendre', 'nehmen', { cat: 'Alltag' }],
  ['dormir', 'schlafen', { cat: 'Alltag' }], ['habiter', 'wohnen', { cat: 'Alltag' }], ['travailler', 'arbeiten', { cat: 'Alltag' }],
  ['parler', 'sprechen', { cat: 'Alltag' }], ['lire', 'lesen', { cat: 'Alltag' }], ['écrire', 'schreiben', { cat: 'Alltag' }],
  ['acheter', 'kaufen', { cat: 'Alltag' }], ['payer', 'bezahlen', { cat: 'Alltag' }], ['cuisiner', 'kochen', { cat: 'Alltag' }],
  ['chercher', 'suchen', { cat: 'Alltag' }], ['trouver', 'finden', { cat: 'Alltag' }], ['donner', 'geben', { cat: 'Alltag' }],
  ['aider', 'helfen', { cat: 'Alltag' }], ['attendre', 'warten', { cat: 'Alltag' }], ['ouvrir', 'öffnen', { cat: 'Alltag' }],
  ['fermer', 'schließen', { cat: 'Alltag' }], ['jouer', 'spielen', { cat: 'Freizeit' }], ['danser', 'tanzen', { cat: 'Freizeit' }],
  ['chanter', 'singen', { cat: 'Freizeit' }], ['visiter', 'besichtigen', { cat: 'Freizeit' }], ['voyager', 'reisen', { cat: 'Freizeit' }],
  ['nager', 'schwimmen', { cat: 'Freizeit' }], ['étudier', 'studieren', { cat: 'Alltag' }], ['oublier', 'vergessen', { cat: 'Denken' }],
  ['demander', 'fragen', { cat: 'Alltag' }], ['rencontrer', 'treffen', { cat: 'Alltag' }], ['partir', 'abfahren', { cat: 'Bewegung' }],
  ['sortir', 'ausgehen', { cat: 'Bewegung' }], ['arriver', 'ankommen', { cat: 'Bewegung' }], ['rester', 'bleiben', { cat: 'Bewegung' }],
  ['rentrer', 'zurückkommen', { cat: 'Bewegung' }], ['courir', 'laufen', { cat: 'Bewegung' }], ['tomber', 'fallen', { cat: 'Bewegung' }],
  ['se lever', 'aufstehen', { cat: 'Alltag', r: 1 }], ['se promener', 'spazieren gehen', { cat: 'Freizeit', r: 1 }],
  ['s\'appeler', 'heißen', { cat: 'Basis', r: 1, fv: 'appeler' }], ['vivre', 'leben', { cat: 'Alltag' }],
  ['commencer', 'anfangen', { cat: 'Alltag' }], ['finir', 'beenden', { cat: 'Alltag' }], ['choisir', 'wählen', { cat: 'Alltag' }],
  ['envoyer', 'schicken', { cat: 'Alltag' }], ['préparer', 'vorbereiten', { cat: 'Alltag' }], ['montrer', 'zeigen', { cat: 'Alltag' }],
  ['raconter', 'erzählen', { cat: 'Alltag' }], ['rêver', 'träumen', { cat: 'Gefühl' }], ['recevoir', 'bekommen', { cat: 'Alltag' }]
];
const VERB = {};
VERBS.forEach(([fr, de, o]) => {
  const fv = o.fv || fr.replace(/^(se |s')/, '');
  VERB[fr] = { id: fr, fr: fv, de, frRefl: !!o.r, deRefl: !!o.R, modal: !!o.m, zu: !!o.z, x: o.x || '', cp: o.cp || '', cat: o.cat };
});
function verbOf(v) {
  if (typeof v === 'string') return VERB[v] || { id: v, fr: v, de: v };
  return v; // inline {id?, fr:{...}, de:{...}, frRefl, deRefl, modal, zu, x, cp}
}

/* ---------- Nomen ---------- */
// fr|genus|plural ; de|genus|plural ; kat ; dirP/locP (de)
const NOUN_SRC = [
  'université|f||Universität|f|Universitäten|ort', 'école|f||Schule|f|Schulen|ort', 'gare|f||Bahnhof|m|Bahnhöfe|ort|zu/an',
  'bureau|m|bureaux|Büro|n|Büros|ort', 'cinéma|m||Kino|n|Kinos|ort', 'restaurant|m||Restaurant|n|Restaurants|ort',
  'boulangerie|f||Bäckerei|f|Bäckereien|ort|zu/in', 'supermarché|m||Supermarkt|m|Supermärkte|ort', 'parc|m||Park|m|Parks|ort',
  'plage|f||Strand|m|Strände|ort|an/an', 'musée|m||Museum|n|Museen|ort', 'bibliothèque|f||Bibliothek|f|Bibliotheken|ort',
  'hôpital|m|hôpitaux|Krankenhaus|n|Krankenhäuser|ort', 'église|f||Kirche|f|Kirchen|ort', 'café|m||Café|n|Cafés|ort',
  'ville|f||Stadt|f|Städte|ort', 'pharmacie|f||Apotheke|f|Apotheken|ort|zu/in', 'banque|f||Bank|f|Banken|ort|zu/in',
  'pomme|f||Apfel|m|Äpfel|essen', 'pain|m||Brot|n|Brote|essen', 'fromage|m||Käse|m|Käse|essen',
  'croissant|m||Croissant|n|Croissants|essen', 'café|m||Kaffee|m|Kaffees|essen', 'thé|m||Tee|m|Tees|essen',
  'eau|f|eaux|Wasser|n|Wasser|essen', 'vin|m||Wein|m|Weine|essen', 'bière|f||Bier|n|Biere|essen',
  'gâteau|m|gâteaux|Kuchen|m|Kuchen|essen', 'soupe|f||Suppe|f|Suppen|essen', 'salade|f||Salat|m|Salate|essen',
  'ami|m||Freund|m|Freunde|person', 'amie|f||Freundin|f|Freundinnen|person', 'frère|m||Bruder|m|Brüder|person',
  'sœur|f||Schwester|f|Schwestern|person', 'mère|f||Mutter|f|Mütter|person', 'père|m||Vater|m|Väter|person',
  'professeur|m||Lehrer|m|Lehrer|person', 'enfant|m||Kind|n|Kinder|person', 'homme|m||Mann|m|Männer|person',
  'femme|f||Frau|f|Frauen|person', 'chien|m||Hund|m|Hunde|person', 'chat|m||Katze|f|Katzen|person',
  'livre|m||Buch|n|Bücher|ding', 'voiture|f||Auto|n|Autos|ding', 'téléphone|m||Handy|n|Handys|ding',
  'ordinateur|m||Computer|m|Computer|ding', 'lettre|f||Brief|m|Briefe|ding', 'film|m||Film|m|Filme|ding',
  'chanson|f||Lied|n|Lieder|ding', 'journal|m|journaux|Zeitung|f|Zeitungen|ding', 'billet|m||Ticket|n|Tickets|ding',
  'clé|f||Schlüssel|m|Schlüssel|ding', 'vélo|m||Fahrrad|n|Fahrräder|ding', 'train|m||Zug|m|Züge|ding',
  'maison|f||Haus|n|Häuser|ding', 'chambre|f||Zimmer|n|Zimmer|ding', 'table|f||Tisch|m|Tische|ding',
  'question|f||Frage|f|Fragen|ding', 'histoire|f||Geschichte|f|Geschichten|ding', 'musique|f||Musik|f|Musik|ding',
  'cadeau|m|cadeaux|Geschenk|n|Geschenke|ding', 'fleur|f||Blume|f|Blumen|ding', 'photo|f||Foto|n|Fotos|ding'
];
const NOUNS = {};
NOUN_SRC.forEach(s => {
  const [fr, g, frPl, de, dg, dePl, cat, pp] = s.split('|');
  let key = fr; if (NOUNS[key]) key = fr + '·' + cat;
  const [dirP, locP] = (pp || '').split('/');
  NOUNS[key] = { key, fr, g, frPl: frPl || (/[sxz]$/.test(fr) ? fr : fr + 's'), de, dg, dePl, cat, dirP: dirP || '', locP: locP || '' };
});
const nounOf = n => typeof n === 'string' ? (NOUNS[n] || { key: n, fr: n, g: 'm', frPl: n + 's', de: cap(n), dg: 'm', dePl: cap(n), cat: 'ding' }) : n;

/* ---------- Artikel ---------- */
const FR_POSS = { m: ['mon', 'ton', 'son', 'notre', 'votre', 'leur'], f: ['ma', 'ta', 'sa', 'notre', 'votre', 'leur'], p: ['mes', 'tes', 'ses', 'nos', 'vos', 'leurs'] };
const DE_POSS = ['mein', 'dein', 'sein', 'unser', 'euer', 'ihr'];
// Besitzer als Personen-Index (0 je … 7 elles): eigener Besitzer am Nomen (np.own) oder sonst das Subjekt
const possOwner = (np, ctx) => (np.own != null && PERS[np.own]) ? +np.own : (ctx.owner || 0);
const frPossIdx = o => PERS[o].n;
const dePossWord = o => o === 3 ? 'ihr' : DE_POSS[PERS[o].n];
const CASES = { nom: 0, acc: 1, dat: 2 };
const DEF = { m: ['der', 'den', 'dem'], f: ['die', 'die', 'der'], n: ['das', 'das', 'dem'], p: ['die', 'die', 'den'] };
const DEM = { m: ['dieser', 'diesen', 'diesem'], f: ['diese', 'diese', 'dieser'], n: ['dieses', 'dieses', 'diesem'], p: ['diese', 'diese', 'diesen'] };
const EIN_END = { m: ['', 'en', 'em'], f: ['e', 'e', 'er'], n: ['', '', 'em'], p: ['e', 'e', 'en'] };
function einWord(base, gk, c) {
  const e = EIN_END[gk][c];
  if (base === 'euer' && e) return 'eur' + e;
  return base + e;
}

/* Französische Nominalgruppe -> Tokens */
function frNP(np, ctx, prep) {
  const n = nounOf(np.n), pl = !!np.pl, w = pl ? n.frPl : n.fr;
  const det = np.det || 'def', g = n.g, v = vowelStart(w);
  const T = [];
  let d = '';
  if (det === 'def') d = pl ? 'les' : v ? "l'" : g === 'f' ? 'la' : 'le';
  else if (det === 'indef') d = pl ? 'des' : g === 'f' ? 'une' : 'un';
  else if (det === 'part') d = pl ? 'des' : v ? "de l'" : g === 'f' ? 'de la' : 'du';
  else if (det === 'dem') d = pl ? 'ces' : g === 'f' ? 'cette' : v ? 'cet' : 'ce';
  else if (det === 'poss') { const o = frPossIdx(possOwner(np, ctx)); d = pl ? FR_POSS.p[o] : (g === 'f' && !v) ? FR_POSS.f[o] : FR_POSS.m[o]; }
  if (ctx.negDe && (det === 'indef' || det === 'part')) d = v ? "d'" : 'de';
  // Präposition + Artikel verschmelzen
  if (prep === 'à') {
    if (d === 'le') { T.push({ w: 'au', r: 'det', c: ctx.ci, x: 'à + le' }); prep = null; d = ''; }
    else if (d === 'les') { T.push({ w: 'aux', r: 'det', c: ctx.ci, x: 'à + les' }); prep = null; d = ''; }
  } else if (prep === 'de') {
    if (d === 'le') { T.push({ w: 'du', r: 'det', c: ctx.ci, x: 'de + le' }); prep = null; d = ''; }
    else if (d === 'les') { T.push({ w: 'des', r: 'det', c: ctx.ci, x: 'de + les' }); prep = null; d = ''; }
  }
  if (prep) T.unshift({ w: prep, r: 'prep', c: ctx.ci, el: prep === 'de' });
  if (d) T.push({ w: d, r: 'det', c: ctx.ci });
  T.push({ w, r: 'noun', c: ctx.ci });
  return T;
}
/* Deutsche Nominalgruppe -> Tokens */
function deNP(np, ctx, prep, cas) {
  const n = nounOf(np.n), pl = !!np.pl;
  let w = pl ? n.dePl : n.de;
  const gk = pl ? 'p' : n.dg, c = CASES[cas || 'nom'];
  if (pl && c === 2 && !/[ns]$/.test(w)) w += 'n';
  const det = np.det || 'def';
  let d = '';
  if (det === 'def') d = DEF[gk][c];
  else if (det === 'dem') d = DEM[gk][c];
  else if (det === 'indef' || det === 'part') d = pl || det === 'part' ? '' : einWord('ein', gk, c);
  else if (det === 'poss') d = einWord(dePossWord(possOwner(np, ctx)), gk, c);
  if (ctx.kein && (det === 'indef' || det === 'part')) d = einWord('kein', gk, c);
  const T = [];
  const CONTR = { 'in dem': 'im', 'in das': 'ins', 'zu dem': 'zum', 'zu der': 'zur', 'an dem': 'am', 'an das': 'ans', 'von dem': 'vom', 'bei dem': 'beim' };
  if (prep && d && CONTR[prep + ' ' + d]) T.push({ w: CONTR[prep + ' ' + d], r: 'det', c: ctx.ci, x: prep + ' + ' + d });
  else { if (prep) T.push({ w: prep, r: 'prep', c: ctx.ci }); if (d) T.push({ w: d, r: 'det', c: ctx.ci }); }
  T.push({ w, r: 'noun', c: ctx.ci });
  return T;
}

/* Ergänzung (Komplement) -> fr/de Tokens */
function comp(cp, ctx, ci) {
  const c = Object.assign({}, ctx, { ci });
  if (cp.k === 'adv' || cp.k === 'raw') {
    return { fr: cp.fr ? [{ w: cp.fr, r: cp.k === 'adv' ? 'adv' : 'obj', c: ci }] : [], de: cp.de ? [{ w: cp.de, r: cp.k === 'adv' ? 'adv' : 'obj', c: ci }] : [] };
  }
  const n = nounOf(cp.np.n);
  if (cp.k !== 'obj') c.negDe = false;
  if (cp.k === 'obj') return { fr: frNP(cp.np, c, null), de: deNP(cp.np, c, null, 'acc') };
  if (cp.k === 'dir' || cp.k === 'loc') {
    const person = n.cat === 'person';
    const frP = person ? 'chez' : 'à';
    let deP, cas;
    if (cp.k === 'dir') { deP = person ? 'zu' : (n.dirP || 'in'); cas = (deP === 'zu') ? 'dat' : 'acc'; }
    else { deP = person ? 'bei' : (n.locP || 'in'); cas = 'dat'; if (deP === 'zu') deP = 'in'; }
    return { fr: frNP(cp.np, c, frP), de: deNP(cp.np, Object.assign({}, c, { kein: false }), deP, cas) };
  }
  if (cp.k === 'with') return { fr: frNP(cp.np, c, 'avec'), de: deNP(cp.np, c, 'mit', 'dat') };
  if (cp.k === 'pp') return { fr: frNP(cp.np, c, cp.fr || null), de: deNP(cp.np, c, cp.de || null, cp.c || 'acc') };
  return { fr: [], de: [] };
}

/* ---------- Fragewörter (Modus 3) ---------- */
const QW = [
  { id: 'pourquoi', fr: 'pourquoi', de: 'warum' },
  { id: 'quand', fr: 'quand', de: 'wann' },
  { id: 'comment', fr: 'comment', de: 'wie' },
  { id: 'ou-loc', fr: 'où', de: 'wo', drop: 'loc' },
  { id: 'ou-dir', fr: 'où', de: 'wohin', drop: 'dir' },
  { id: 'que', fr: 'que', de: 'was', drop: 'obj' },
  { id: 'avec', fr: 'avec qui', de: 'mit wem', drop: 'with' }
];
function qwOptions(f) {
  const kinds = (f.comps || []).map(c => c.k);
  return QW.filter(q => !q.drop || kinds.includes(q.drop) || (q.drop === 'obj' && !kinds.length && !f.chain));
}

/* ---------- Agreement ---------- */
function agree(ppt, p, fem) {
  const P = PERS[p];
  const f = P.g === 'f' || (P.g === 'x' && fem);
  let suf = (f ? 'e' : '') + (P.pl && !/s$/.test(ppt + (f ? 'e' : '')) ? 's' : '');
  if (P.pl && f) suf = 'es';
  if (P.pl && !f && /s$/.test(ppt)) suf = '';
  return { w: ppt + suf, suf };
}

/* ---------- Französischer Satzbau ---------- */
function buildFR(f, opts) {
  opts = opts || {};
  const V = verbOf(f.verb), fv = frVerb(V.fr), p = f.subj.p, n = PERS[p].n;
  const t = f.tense || 'pres', neg = !!f.neg;
  const refl = V.frRefl;
  const T = [];
  // Subjekt
  if (f.subj.np) T.push(...frNP(f.subj.np, { owner: 0, ci: 'S' }, null).map(x => Object.assign(x, { r: x.r === 'noun' ? 'subj' : x.r, s: 1, c: 'S' })));
  else T.push({ w: PERS[p].fr, r: 'subj', el: p === 0, c: 'S' });
  const avoirAux = frVerb('avoir'), etreAux = frVerb('être'), allerV = frVerb('aller');
  const compound = ['pc', 'pqp', 'fa', 'condp'].includes(t);
  const useEtre = refl || fv.aux === 'e';
  const auxV = useEtre ? etreAux : avoirAux;
  let fin, nonfin = [];
  const reflTok = refl ? { w: FR_REFL[n], r: 'refl', el: n === 0 || n === 1 || n === 2 || n === 5 } : null;
  if (compound) {
    const ax = t === 'pc' ? auxV.pres[n] : t === 'pqp' ? frImp(auxV, n) : t === 'fa' ? frFut(auxV, n) : frCond(auxV, n);
    fin = { w: ax, r: 'aux' };
    const a = useEtre ? agree(fv.ppt, p, f.fem) : { w: fv.ppt, suf: '' };
    nonfin.push({ w: a.w, r: 'vf', suf: a.suf, base: fv.ppt });
  } else if (t === 'fp') {
    fin = { w: allerV.pres[n], r: 'aux' };
    nonfin.push({ w: fv.inf, r: 'vf' });
  } else {
    const w = t === 'pres' ? fv.pres[n] : t === 'imp' ? frImp(fv, n) : t === 'fut' ? frFut(fv, n) : frCond(fv, n);
    fin = { w, r: 'fin' };
  }
  const pre = [];
  if (neg) pre.push({ w: 'ne', r: 'neg', el: true });
  if (reflTok && t !== 'fp') pre.push(reflTok);
  T.push(...pre, fin);
  if (neg) T.push({ w: 'pas', r: 'neg' });
  if (reflTok && t === 'fp') T.push(reflTok);
  T.push(...nonfin);
  if (V.x) T.push({ w: V.x, r: 'vf' });
  // Infinitiv-Kette
  if (f.chain) {
    const cp = V.cp;
    if (cp) T.push({ w: cp, r: 'prep', el: cp === 'de' });
    T.push({ w: f.chain.fr, r: 'vf2' });
  }
  return T;
}

/* ---------- Deutscher Satzbau ---------- */
function deFinite(dv, t, n) {
  if (t === 'pres' || t === 'fp') return dv.pres[n];
  if (t === 'imp') return dv.prat[n];
  return null;
}
function buildDE(f, opts) {
  opts = opts || {};
  const V = verbOf(f.verb), dv = deVerb(V.de), p = f.subj.p, n = PERS[p].n;
  const t = f.tense || 'pres', neg = !!f.neg;
  const subj = f.subj.np ? deNP(f.subj.np, { owner: 0, ci: 'S' }, null, 'nom').map(x => Object.assign(x, { r: x.r === 'noun' ? 'subj' : x.r, c: 'S' }))
    : [{ w: PERS[p].de, r: 'subj', c: 'S' }];
  const haben = deVerb('haben'), sein = deVerb('sein');
  const auxV = dv.a === 's' ? sein : haben;
  const isModalChain = !!(f.chain && dv.modal);
  let fin, tail = []; // tail = Verbklammer-Ende (rechte Satzklammer)
  const sepTok = dv.sep ? { w: dv.sep.trim(), r: 'vf' } : null;
  const inf = dv.inf;
  const chainInf = f.chain && isModalChain ? [{ w: f.chain.de, r: 'vf2' }] : [];
  switch (t) {
    case 'pres': case 'imp': case 'fp':
      fin = { w: deFinite(dv, t, n), r: 'fin' };
      tail = [...chainInf]; if (sepTok) tail.push(sepTok); break;
    case 'pc': case 'pqp':
      fin = { w: t === 'pc' ? auxV.pres[n] : auxV.prat[n], r: 'aux' };
      tail = isModalChain ? [...chainInf, { w: inf, r: 'vf' }] : [{ w: dv.pp, r: 'vf' }]; break;
    case 'fut':
      fin = { w: WERDEN[n], r: 'aux' }; tail = [...chainInf, { w: inf, r: 'vf' }]; break;
    case 'fa':
      fin = { w: WERDEN[n], r: 'aux' };
      tail = isModalChain ? [{ w: 'haben', r: 'vf' }, ...chainInf, { w: inf, r: 'vf' }] : [{ w: dv.pp, r: 'vf' }, { w: auxV.inf, r: 'vf' }]; break;
    case 'cond':
      if (dv.k2 && !dv.sep) { fin = { w: dv.k2[n], r: 'fin' }; tail = [...chainInf]; }
      else { fin = { w: WUERDE[n], r: 'aux' }; tail = [...chainInf, { w: inf, r: 'vf' }]; }
      break;
    case 'condp': {
      const k = dv.a === 's' ? sein.k2 : haben.k2;
      fin = { w: k[n], r: 'aux' };
      tail = isModalChain ? [...chainInf, { w: inf, r: 'vf' }] : [{ w: dv.pp, r: 'vf' }]; break;
    }
  }
  // Mittelfeld
  const mid = [];
  if (V.deRefl) mid.push({ w: DE_REFL[n], r: 'refl' });
  if (t === 'fp') mid.push({ w: 'gleich', r: 'adv', x: 'nahe Zukunft' });
  return { subj, fin, mid, tail, dv, V, n };
}

/* ---------- Kompletter Satz ---------- */
function sentence(f) {
  if (f.mode === 3 && f.qcustom && f.qcustom.dropAll && !f.qcustom.chain && f.chain) f = Object.assign({}, f, { chain: null });
  const V = verbOf(f.verb);
  const p = f.subj.p, n = PERS[p].n;
  const mode = f.mode || 1;
  const qopts = qwOptions(f);
  const q = mode === 3 ? (f.qcustom || QW.find(x => x.id === f.qw && qopts.includes(x)) || qopts[0]) : null;
  if (q && q.chain) f = Object.assign({}, f, { chain: q.chain });
  const owner = f.subj.np ? (nounOf(f.subj.np.n).g === 'f' && !f.subj.np.pl ? 3 : f.subj.np.pl ? 6 : 2) : p;
  // Komplemente (ohne vom Fragewort ersetztes)
  let dropped = false;
  const comps = (f.comps || []).map((cp, i) => ({ cp, i })).filter(({ cp }) => {
    if (q && q.dropAll) return false;
    if (q && q.drop && !dropped && cp.k === q.drop) { dropped = true; return false; }
    return true;
  });
  // Verneinung DE: "kein" bei unbestimmtem direkten Objekt
  let keinUsed = false;
  const ctx = { owner, negDe: !!f.neg && V.fr !== 'être' };
  const built = comps.map(({ cp, i }) => {
    if (cp.k === 'raw') {
      let fr = cp.fr, de = cp.de, def = /^(der|die|das|den|dem)\s/.test(de || '');
      if (f.neg) {
        if (V.fr !== 'être' && fr) fr = fr.replace(/^(un|une|du|de la|des) (?=\S)/, (m) => 'de ').replace(/^de l'/, "d'").replace(/^de ([aeiouyéèêàâîôûh])/i, "d'$1");
        if (!keinUsed && cp.deNeg) { de = cp.deNeg; keinUsed = true; }
        else if (!keinUsed && /^ein(e|en|em|er|es)?\s/.test(de || '')) { de = 'k' + de; keinUsed = true; }
      }
      return { fr: fr ? [{ w: fr, r: 'obj', c: i }] : [], de: de ? [{ w: de, r: 'obj', c: i }] : [], k: 'raw', def, time: !!cp.time };
    }
    const useKein = f.neg && !keinUsed && cp.k === 'obj' && cp.np && ['indef', 'part'].includes(cp.np.det || 'def');
    if (useKein) keinUsed = true;
    const r = comp(cp, Object.assign({}, ctx, { kein: useKein }), i);
    r.k = cp.k; r.time = !!cp.time; r.def = cp.k === 'obj' && !useKein && ['def', 'dem', 'poss'].includes((cp.np && cp.np.det) || 'def'); return r;
  });

  /* --- Französisch --- */
  let FRt = buildFR(f);
  built.forEach(b => FRt.push(...b.fr));
  if (mode === 2) FRt.unshift({ w: 'est-ce que', r: 'q', el: true });
  if (mode === 3) {
    if (q.fr === 'que') FRt.unshift({ w: 'que', r: 'qw', el: true }, { w: 'est-ce que', r: 'q', el: true });
    else FRt.unshift({ w: q.fr, r: 'qw' }, { w: 'est-ce que', r: 'q', el: true });
  }
  FRt = elide(FRt);
  FRt.push({ w: mode === 1 ? '.' : '?', r: 'p', fr: true });

  /* --- Deutsch --- */
  const d = buildDE(f);
  const isObj = b => b.k === 'obj' || (b.k === 'raw' && b.def);
  const RANK = { with: 0, pp: 1, loc: 2, adv: 3, raw: 4, dir: 5 };
  const times = built.filter(b => b.time), objs = built.filter(b => !b.time && isObj(b)), rest = built.filter(b => !b.time && !isObj(b)).sort((a, b) => (RANK[a.k] ?? 4) - (RANK[b.k] ?? 4));
  const mid = [...d.mid];
  times.forEach(b => mid.push(...b.de));
  const objHasDef = !keinUsed && objs.some(b => b.def);
  if (f.neg && !keinUsed && !objHasDef) mid.push({ w: 'nicht', r: 'neg' });
  objs.forEach(b => mid.push(...b.de));
  if (f.neg && objHasDef) mid.push({ w: 'nicht', r: 'neg' });
  const restDe = []; rest.forEach(b => restDe.push(...b.de));
  let DEt;
  const zuChain = f.chain && !d.dv.modal;
  const tail = [...d.tail];
  if (zuChain) {
    // Hauptsatz ohne Ergänzungen, dann ", ... zu + Inf"
    const zu = zuInf(f.chain.de);
    const midMain = d.mid.slice();
    if (f.neg) midMain.push({ w: 'nicht', r: 'neg' });
    const after = [{ w: ',', r: 'p' }];
    times.forEach(b => after.push(...b.de)); objs.forEach(b => after.push(...b.de)); after.push(...restDe);
    after.push(...zu);
    DEt = core(d, mode, q, midMain, tail).concat(after);
  } else {
    DEt = core(d, mode, q, mid.concat(restDe), tail);
  }
  DEt.push({ w: mode === 1 ? '.' : '?', r: 'p' });
  return { fr: FRt, de: DEt, q, qopts };
}
function zuInf(de) {
  const parts = de.trim().split(/\s+/);
  const last = parts.pop();
  const sepM = /^(auf|an|ab|aus|ein|mit|vor|zu|zurück|fern|hin|vorbei|hinein)(.+)$/.exec(last);
  const T = parts.length ? [{ w: parts.join(' '), r: 'obj' }] : [];
  if (sepM && DE[last] && DE[last].sep) T.push({ w: sepM[1] + 'zu' + sepM[2], r: 'vf2' });
  else T.push({ w: 'zu', r: 'prep' }, { w: last, r: 'vf2' });
  return T;
}
function core(d, mode, q, mid, tail) {
  const out = [];
  if (mode === 1) out.push(...d.subj, d.fin);
  else if (mode === 2) out.push(d.fin, ...d.subj);
  else out.push({ w: q.de, r: 'qw' }, d.fin, ...d.subj);
  out.push(...mid, ...tail);
  return out;
}
function elide(T) {
  for (let i = 0; i < T.length - 1; i++) {
    const a = T[i];
    if (!a.el) continue;
    // nächstes Wort mit Text finden
    const nx = T[i + 1];
    if (!nx || !vowelStart(nx.w)) continue;
    if (a.w === 'je' || a.w === 'me' || a.w === 'te' || a.w === 'se' || a.w === 'ne' || a.w === 'de' || a.w === 'que' || a.w === 'le' || a.w === 'la') a.w = a.w.slice(0, -1) + "'";
    else if (a.w === 'est-ce que') a.w = "est-ce qu'";
  }
  return T;
}

/* Text aus Tokens */
function toText(T, lang) {
  let s = '';
  T.forEach((t, i) => {
    if (i === 0) { s = t.w; return; }
    const prev = T[i - 1];
    if (t.r === 'p' && t.w === ',') { s += ','; return; }
    if (t.r === 'p') { s += (lang === 'fr' && t.w !== '.') ? ' ' + t.w : t.w; return; }
    if (/'$/.test(prev.w)) s += t.w; else s += ' ' + t.w;
  });
  return cap(s);
}

/* Verbphrase für Matrix-Zelle (ohne Ergänzungen) */
function cell(f, p, t) {
  const g = Object.assign({}, f, { subj: { p }, tense: t, mode: 1, comps: [], qw: null });
  const r = sentence(g);
  return { fr: toText(r.fr.filter(x => x.r !== 'p'), 'fr'), de: toText(r.de.filter(x => x.r !== 'p'), 'de'), frT: r.fr, deT: r.de };
}

/* Unterordnung (für Brücken): deutsches Verb ans Ende */
function subordinateDE(f) {
  const r = sentence(Object.assign({}, f, { mode: 1 }));
  const T = r.de.filter(x => x.r !== 'p');
  const fi = T.findIndex(x => x.r === 'fin' || x.r === 'aux');
  if (fi < 0) return T;
  const fin = T.splice(fi, 1)[0];
  // trennbares Präfix wieder anhängen
  const last = T[T.length - 1];
  const V = verbOf(f.verb), dv = deVerb(V.de);
  if (dv.sep && last && last.w === dv.sep.trim() && fin.r === 'fin') { T.pop(); fin.w = dv.sep.trim() + (dv.sep.endsWith(' ') ? ' ' : '') + fin.w; }
  T.push(fin);
  return T;
}

G.VG = { PERS, TENSES, MOODS, QW, VERBS: VERB, NOUNS, frVerb, deVerb, verbOf, nounOf, sentence, toText, cell, qwOptions, subordinateDE, vowelStart, cap, elide };
})(typeof window !== 'undefined' ? window : globalThis);

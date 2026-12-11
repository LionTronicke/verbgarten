/* Verbgarten – App */
{
const VG = window.VG, D = window.VGDATA;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IC = {
  spk: '<svg class="i" viewBox="0 0 24 24"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>',
  star: '<svg class="i" viewBox="0 0 24 24"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/></svg>',
  del: '<svg class="i" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  go: '<svg class="i" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  plus: '<svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  copy: '<svg class="i" viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h9"/></svg>',
  spark: '<svg class="i" viewBox="0 0 24 24"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/></svg>'
};
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2600); }
function modal(html, bind) { const m = $('#modal'), c = $('#modal-c'); c.innerHTML = html; m.classList.add('on'); bind && bind(c); const f = c.querySelector('input,textarea,select,button'); f && f.focus(); }
function closeModal() { $('#modal').classList.remove('on'); }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
const hash = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return (h >>> 0).toString(36); };
const norm = s => s.toLowerCase().replace(/[\s ]+/g, ' ').replace(/[.!?;:,«»"“”„]/g, '').trim();

/* ---------- Claude-Fähigkeiten ---------- */
const CAP = { sample: null, tts: null, db: null, user: null, desktop: null, ready: false };
function setStatus() {
  const s = $('#status');
  if (!CAP.ready) { s.textContent = 'Verbinde …'; s.className = 'pill'; return; }
  s.textContent = useOwn() ? (aiSettings().provider === 'gemini' ? 'Gemini aktiv' : 'Claude-Key aktiv') : CAP.sample ? 'Claude verbunden' : 'Offline-Modus';
  s.className = 'pill' + (AI() ? ' on' : '');
  s.title = AI() ? 'Freie Übersetzung, Texte generieren und Wort-Erklärungen sind aktiv.' : 'Baukasten, Bäume, Sätze und Texte funktionieren. Für freie Übersetzung: API-Key in den Einstellungen eintragen.';
}
async function initCaps() {
  const C = window.claude;
  if (!C || !C.use) { CAP.ready = true; setStatus(); return; }
  const get = n => C.use(n).catch(() => null);
  const [sample, tts, db, user, desktop] = await Promise.all([get('sample'), get('tts'), get('db'), get('user'), get('desktop')]);
  Object.assign(CAP, { sample, tts, db, user, desktop, ready: true });
  loadAIFile();
  setStatus();
  if (db && user) Store.connect(db, user);
  try {
    if (desktop && desktop.install && !desktop.fs) {
      const st = await desktop.install.state();
      const b = $('#install');
      if (st === 'available') { b.hidden = false; b.onclick = () => desktop.install.request().catch(() => toast('Installation abgebrochen')); }
      else if (st === 'installed' && desktop.install.open) { b.hidden = false; b.textContent = 'App öffnen'; b.onclick = () => desktop.install.open(); }
    }
  } catch (e) { /* kein Desktop */ }
  rerender();
}
setTimeout(() => { if (!CAP.ready) { CAP.ready = true; setStatus(); } }, 8000);

/* ---------- Eigener API-Key (wie Pattern Studio): bleibt nur in diesem Browser ---------- */
const AI_KEY = 'vg-ai-v1';
const AI_DEF = { provider: 'claude', key: '', model: 'claude-opus-5-5', gkey: '', gmodel: 'gemini-2.5-flash', useOwn: true };
let AI_MEM = null; // Kopie im Speicher, falls localStorage im App-Fenster nicht verfügbar ist
const AI_FILE = '~/Library/Application Support/Verbgarten/einstellungen.json';
function saveAI(v) {
  AI_MEM = v;
  try { localStorage.setItem(AI_KEY, JSON.stringify(v)); } catch (e) { }
  const d = CAP.desktop;
  if (d && d.fs && d.permissions) d.permissions.state('full-access').then(s => {
    if (s !== 'granted') return;
    return d.fs.mkdir('~/Library/Application Support/Verbgarten', { recursive: true }).then(() => d.fs.writeFile(AI_FILE, JSON.stringify(v), 'utf8'));
  }).catch(e => console.warn('Einstellungen-Datei', e));
}
async function loadAIFile() {
  const d = CAP.desktop;
  if (!d || !d.fs || !d.permissions) return;
  try {
    if (await d.permissions.state('full-access') !== 'granted') return;
    if (!(await d.fs.exists(AI_FILE))) return;
    AI_MEM = JSON.parse(await d.fs.readFile(AI_FILE, 'utf8'));
    try { localStorage.setItem(AI_KEY, JSON.stringify(AI_MEM)); } catch (e) { }
    setStatus();
  } catch (e) { console.warn('Einstellungen laden', e); }
}
function aiSettings() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(AI_KEY) || 'null'); } catch (e) { }
  const st = Object.assign({}, AI_DEF, raw || AI_MEM || {});
  let dirty = false;
  if (!st.gspeed && st.gmodel === 'gemini-3.1-pro-preview') { st.gmodel = AI_DEF.gmodel; st.gspeed = 1; dirty = true; }
  // Gemini-Key (beginnt mit "AIza") im Claude-Feld? Automatisch richtig einsortieren.
  if (/^AIza/.test(st.key.trim())) { st.gkey = st.gkey || st.key.trim(); st.key = ''; st.provider = 'gemini'; dirty = true; }
  if (dirty) saveAI(st);
  return st;
}
function apiKey() { const st = aiSettings(); return (st.provider === 'gemini' ? st.gkey : st.key).trim(); }
// In der Claude-Ansicht/App: Gemini nur über die installierte Desktop-App (curl), Claude-Key gar nicht (Netz gesperrt)
function inClaude() { return !!(CAP.sample || CAP.db || CAP.desktop); }
function ownUsable() { const st = aiSettings(); if (!apiKey()) return false; if (!inClaude() && !/^claude\.ai$/.test(location.hostname)) return true; return st.provider === 'gemini' && !!(CAP.desktop && CAP.desktop.childProcess); }
function useOwn() { return ownUsable() && (aiSettings().useOwn || !CAP.sample); }
function AI() { return !!(CAP.sample || ownUsable()); }
function parseLoose(text) {
  const t = String(text || '').replace(/^```(?:json)?\s*|\s*```$/g, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) throw { message: 'Antwort war kein JSON' };
  return JSON.parse(t.slice(a, b + 1));
}
const GEMINI_FREE = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'];
// In der installierten Claude-App ist fetch zu Google gesperrt → Anfrage über curl auf dem Mac.
// Key per Umgebungsvariable, Text per stdin: nichts davon landet in der Befehlszeile.
async function curlPost(url, key, body) {
  if (!/^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\/[\w.%\-]+:generateContent$/.test(url)) throw { message: 'ungültige Adresse' };
  const r = await CAP.desktop.childProcess.exec(`/usr/bin/curl -sS -X POST -H "content-type: application/json" -H "x-goog-api-key: $VG_GKEY" --data-binary @- -w "\\n%{http_code}" '${url}'`,
    { env: { VG_GKEY: key, PATH: '/usr/bin:/bin' }, input: body, timeout: 90000 });
  if (r.code !== 0 && !r.stdout) throw { message: (r.stderr || 'curl-Fehler').trim().slice(0, 140) };
  const out = r.stdout, i = out.lastIndexOf('\n'), status = parseInt(out.slice(i + 1), 10) || 0, txt = out.slice(0, i);
  return { ok: status >= 200 && status < 300, status, text: async () => txt };
}
// Denkphase so kurz wie möglich halten – für Übersetzungen nicht nötig, kostet nur Zeit
function geminiThinking(model) {
  if (/^gemini-2\.5-flash/.test(model)) return { thinkingConfig: { thinkingBudget: 0 } };
  if (/^gemini-2\.5-pro/.test(model)) return { thinkingConfig: { thinkingBudget: 128 } };
  if (/^gemini-3/.test(model)) return { thinkingConfig: { thinkingLevel: 'low' } };
  return {};
}
async function geminiAsk(prompt, st, tried) {
  tried = tried || [];
  const model = st.gmodel || AI_DEF.gmodel;
  let res, body;
  const gBody = JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: Object.assign({ responseMimeType: 'application/json' }, geminiThinking(model)) });
  const gUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  try {
    res = (CAP.desktop && CAP.desktop.childProcess) ? await curlPost(gUrl, st.gkey.trim(), gBody)
      : await fetch(gUrl, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': st.gkey.trim() }, body: gBody });
  } catch (e) {
    if (e && e.message && /^EPERM/.test(e.message)) throw { message: 'Die App braucht „Vollzugriff“, um Gemini zu erreichen. Beim nächsten Übersetzen „Erlauben“ klicken (oder im App-Menü unter Berechtigungen).' };
    throw { message: 'Gemini: keine Verbindung (' + ((e && e.message) || 'Internet?') + ').' };
  }
  const txt = await res.text();
  try { body = txt ? JSON.parse(txt) : null; } catch (e) { body = null; }
  if (!res.ok) {
    const msg = (body && body.error && body.error.message) || txt.slice(0, 200);
    console.warn('Gemini', res.status, msg);
    if ((res.status === 400 && /api key/i.test(msg)) || res.status === 401 || res.status === 403) throw { message: 'Gemini: Key ungültig oder ohne Berechtigung. (' + msg.slice(0, 120) + ')' };
    // Modell im Gratis-Kontingent nicht verfügbar / ausgelaufen / unbekannt → automatisch auf Flash wechseln
    const hint = res.status === 404 ? /use\s+models\/([\w.\-]+)/i.exec(msg) : null;
    const next = hint ? hint[1] : (res.status === 429 || res.status === 404) ? GEMINI_FREE.find(m => m !== model && !tried.includes(m)) : null;
    if (next) {
      const s2 = Object.assign({}, st, { gmodel: next });
      saveAI(s2);
      toast(`Gemini: ${model} nicht verfügbar – nutze ${next}`);
      return geminiAsk(prompt, s2, tried.concat(model));
    }
    if (res.status === 429) throw { message: 'Gemini: Kontingent erschöpft. (' + msg.slice(0, 140) + ')' };
    throw { message: `Gemini: Fehler ${res.status}. ${msg.slice(0, 160)}` };
  }
  const cand = body && body.candidates && body.candidates[0];
  const text = ((cand && cand.content && cand.content.parts) || []).filter(x => !x.thought).map(x => x.text || '').join('');
  if (!text) throw { message: 'Gemini: leere Antwort' + (cand && cand.finishReason ? ' (' + cand.finishReason + ')' : (body && body.promptFeedback ? ' (blockiert)' : '')) + '.' };
  try { return parseLoose(text); } catch (e) { console.warn('Gemini-Text', text); throw { message: 'Gemini: Antwort war kein gültiges JSON.' }; }
}
let sdkP = null;
async function claudeAsk(prompt, st) {
  if (!sdkP) sdkP = import('https://esm.sh/@anthropic-ai/sdk@1.14.0').catch(e => { sdkP = null; throw { message: 'Anthropic-SDK konnte nicht geladen werden (Internet?)' }; });
  const { default: Anthropic } = await sdkP;
  const client = new Anthropic({ apiKey: st.key.trim(), dangerouslyAllowBrowser: true });
  let r;
  try {
    r = await client.beta.messages.create({
      model: st.model || AI_DEF.model, max_tokens: 16000,
      output_config: { effort: 'low' },
      betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      messages: [{ role: 'user', content: prompt }]
    });
  } catch (e) {
    const code = e && e.status;
    if (code === 401 || code === 403) throw { message: 'Claude: API-Key ungültig oder ohne Berechtigung.' };
    if (code === 429) throw { code: 'rate_limited' };
    if (code === 404) throw { message: 'Claude: Modell nicht gefunden – in den Einstellungen prüfen.' };
    throw { message: (e && e.message) || 'keine Verbindung' };
  }
  if (r.stop_reason === 'refusal') throw { message: 'Claude hat diese Anfrage abgelehnt.' };
  return parseLoose(r.content.filter(b => b.type === 'text').map(b => b.text).join(''));
}
function apiAsk(prompt) { const st = aiSettings(); return st.provider === 'gemini' ? geminiAsk(prompt, st) : claudeAsk(prompt, st); }
async function ask(prompt, tier) {
  if (useOwn()) return apiAsk(prompt);
  if (CAP.sample) return CAP.sample.json(prompt, { modelTier: tier || 'default' });
  throw { code: 'offline', message: 'Claude ist hier nicht verfügbar.' };
}
function settingsDialog() {
  const st = aiSettings();
  modal(`<h2>Einstellungen</h2>
    <p class="small muted" style="margin:0">${inClaude() ? (CAP.desktop && CAP.desktop.childProcess ? 'In der installierten App kann Gemini mit deinem Key übersetzen. Beim ersten Mal fragt die App nach „Vollzugriff“ – das braucht sie, um Google über deinen Mac zu erreichen. Der Key bleibt auf deinem Mac.' : 'In der Claude-Ansicht übersetzt Claude direkt. Ein eigener Gemini-Key funktioniert hier nicht (Claude sperrt fremde Server) – nur in der installierten App oder im normalen Browser.') : 'Eigenen API-Key eintragen. Er bleibt nur in diesem Browser gespeichert, die App spricht direkt mit dem Anbieter, ohne eigenen Server.'}</p>
    ${CAP.sample ? `<label class="small" style="display:flex;gap:.5rem;align-items:center"><input type="checkbox" id="st-own" ${st.useOwn ? 'checked' : ''}> Meinen eigenen Key statt Claude nutzen</label>` : ''}
    <label class="small muted">Anbieter für Übersetzungen<select id="st-prov"><option value="gemini" ${st.provider === 'gemini' ? 'selected' : ''}>Google Gemini</option><option value="claude" ${st.provider === 'claude' ? 'selected' : ''}>Claude (Anthropic)</option></select></label>
    <label class="small muted">Google-Gemini-Key <em>· aistudio.google.com → Get API key</em><input type="password" id="st-gkey" autocomplete="off" spellcheck="false" value="${esc(st.gkey)}" placeholder="nicht eingetragen"></label>
    <label class="small muted">Gemini-Modell <em>· gemini-2.5-flash = schnell, gemini-3.1-pro-preview = gründlicher, aber langsam</em><input type="text" id="st-gmodel" value="${esc(st.gmodel)}"></label>
    <label class="small muted">Anthropic-Key <em>· console.anthropic.com → API Keys</em><input type="password" id="st-key" autocomplete="off" spellcheck="false" value="${esc(st.key)}" placeholder="nicht eingetragen"></label>
    <label class="small muted">Claude-Modell<input type="text" id="st-model" value="${esc(st.model)}"></label>
    <h3 style="margin:.6rem 0 0">Sprachausgabe</h3>
    <div class="row" id="st-gender"><button class="btn sm${voicePref().gender === 'f' ? ' pri' : ''}" data-g="f" type="button">Weiblich</button><button class="btn sm${voicePref().gender === 'm' ? ' pri' : ''}" data-g="m" type="button">Männlich</button></div>
    <label class="small muted">Französische Stimme<select id="st-voice"><option value="">wird geladen …</option></select></label>
    <label class="row sb-rate" style="flex-wrap:nowrap"><span class="small muted">Tempo</span><input type="range" id="st-rate" min="0.5" max="1.5" step="0.1" value="${speechRate()}" aria-label="Sprechtempo"><b id="st-rv">${fmtRate(speechRate())}</b></label>
    <div class="row"><button class="btn sm" id="st-hear" type="button">Probehören</button></div>
    <div id="st-vinfo" class="small muted"></div>
    <div id="st-msg" class="small"></div>
    <div class="row"><button class="btn pri" id="st-ok">Speichern</button><button class="btn" id="st-test">Testen</button><button class="btn" id="st-del">Keys entfernen</button><button class="btn" data-close>Schließen</button></div>`, c => {
    const save = () => {
      let v = { gspeed: 1, useOwn: $('#st-own', c) ? $('#st-own', c).checked : st.useOwn, provider: $('#st-prov', c).value, gkey: $('#st-gkey', c).value.trim(), gmodel: $('#st-gmodel', c).value.trim() || AI_DEF.gmodel, key: $('#st-key', c).value.trim(), model: $('#st-model', c).value.trim() || AI_DEF.model };
      if (/^AIza/.test(v.key)) { v.gkey = v.gkey || v.key; v.key = ''; v.provider = 'gemini'; $('#st-key', c).value = ''; $('#st-gkey', c).value = v.gkey; $('#st-prov', c).value = 'gemini'; }
      saveAI(v);
      setStatus(); rerender();
    };
    $('#st-ok', c).onclick = () => { save(); closeModal(); toast('Einstellungen gespeichert'); };
    const vp = voicePref();
    const fillVoices = async () => {
      const list = voicesFor(await loadVoices(), 'fr'), sel = $('#st-voice', c), cur = pickVoice(await loadVoices(), 'fr');
      const all = await loadVoices(), ua = navigator.userAgent, br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
      $('#st-vinfo', c).textContent = `Technik-Info: ${br} · ${all.length} Stimmen, davon ${all.filter(v => (v.lang || '').toLowerCase().startsWith('fr')).length} französisch · gewählt: ${cur ? cur.name + ' (' + cur.lang + ')' : 'keine'} · Liste: ${list.map(v => v.name).join(', ') || '–'}`;
      if (!list.length) { sel.innerHTML = '<option value="">Keine französische Stimme installiert</option>'; return; }
      const gl = { f: 'weiblich', m: 'männlich', '?': '' };
      sel.innerHTML = list.map(v => `<option value="${esc(v.name)}" ${cur && cur.name === v.name ? 'selected' : ''}>${esc(v.name)} · ${esc(v.lang)}${gl[voiceGender(v)] ? ' · ' + gl[voiceGender(v)] : ''}</option>`).join('');
    };
    const saveVoice = p => { try { localStorage.setItem(Profiles.key(VOICE_KEY), JSON.stringify(p)); } catch (e) { } };
    fillVoices();
    $('#st-gender', c).onclick = async e => {
      const b = e.target.closest('[data-g]'); if (!b) return;
      vp.gender = b.dataset.g; vp.name = ''; saveVoice(vp);
      $$('#st-gender [data-g]', c).forEach(x => x.classList.toggle('pri', x === b));
      await fillVoices(); const v = pickVoice(await loadVoices(), 'fr');
      if (v && voiceGender(v) !== vp.gender) $('#st-msg', c).textContent = 'Keine ' + (vp.gender === 'm' ? 'männliche' : 'weibliche') + ' französische Stimme installiert – unten eine wählen oder in den Systemeinstellungen nachladen.';
      speak('Bonjour, je parle français.', 'fr');
    };
    $('#st-voice', c).onchange = e => { vp.name = e.target.value; const v = voicesFor(speechSynthesis.getVoices(), 'fr').find(x => x.name === vp.name); if (v && voiceGender(v) !== '?') vp.gender = voiceGender(v); saveVoice(vp); $$('#st-gender [data-g]', c).forEach(x => x.classList.toggle('pri', x.dataset.g === vp.gender)); speak('Bonjour, je parle français.', 'fr'); };
    $('#st-rate', c).oninput = e => { setRate(+e.target.value); $('#st-rv', c).textContent = fmtRate(+e.target.value); };
    $('#st-hear', c).onclick = () => speak('Bonjour ! Aujourd\'hui, je vais au marché avec mes amis.', 'fr');
    $('#st-del', c).onclick = () => { $('#st-key', c).value = ''; $('#st-gkey', c).value = ''; save(); $('#st-msg', c).textContent = 'Keys entfernt.'; };
    $('#st-test', c).onclick = async () => {
      save(); const m = $('#st-msg', c); m.innerHTML = '<span class="spin"></span> Teste …';
      try { const r = await apiAsk('Antworte NUR mit JSON {"fr":"…"}: Übersetze "Guten Morgen" ins Französische.'); m.textContent = 'Funktioniert: ' + (r.fr || 'OK'); }
      catch (e) { m.textContent = askErr(e); }
    };
  });
}
function askErr(e) {
  if (e && e.code === 'not_granted') { CAP.sample = null; setStatus(); return 'Claude-Zugriff wurde abgelehnt.'; }
  if (e && e.code === 'rate_limited') return 'Kurz zu viele Anfragen – bitte gleich nochmal.';
  if (e && e.code === 'offline') return 'Für freie Übersetzung oben rechts unter „Einstellungen“ deinen API-Key eintragen (oder die App in Claude öffnen). Der Baukasten funktioniert trotzdem.';
  return 'Das hat nicht geklappt: ' + ((e && e.message) || 'unbekannter Fehler');
}

/* ---------- Vorlesen: immer dieselbe französische Stimme ---------- */
const VOICE_KEY = 'vg-voice-v1';
const FEMALE = /am[ée]lie|audrey|aur[ée]lie|marie|virginie|julie|hortense|denise|c[ée]line|l[ée]a\b|chantal|sylvie|eloise|[ée]lise|vivienne|brigitte|coralie|charline|flo\b|sandy|shelley|grandma|female|femme/i;
const MALE = /thomas|daniel|jacques|nicolas|paul\b|henri|claude\b|eddy|reed|rocko|grandpa|mathieu|antoine|remy|r[ée]my|jean|gerard|alain|male|homme/i;
function voicePref() { try { return Object.assign({ gender: 'f', name: '' }, JSON.parse(localStorage.getItem(Profiles.key(VOICE_KEY)) || localStorage.getItem(VOICE_KEY) || '{}')); } catch (e) { return { gender: 'f', name: '' }; } }
function voiceGender(v) { return FEMALE.test(v.name) ? 'f' : MALE.test(v.name) ? 'm' : '?'; }
let voicesP = null;
function loadVoices() {
  if (!('speechSynthesis' in window)) return Promise.resolve([]);
  const now = speechSynthesis.getVoices();
  if (now.length) return Promise.resolve(now);
  if (!voicesP) voicesP = new Promise(res => {
    const done = () => { const v = speechSynthesis.getVoices(); if (v.length) { res(v); } };
    speechSynthesis.addEventListener('voiceschanged', done);
    setTimeout(() => res(speechSynthesis.getVoices()), 1500);
  });
  return voicesP;
}
const vBase = v => v.name.replace(/\s*\(.*\)\s*$/, '').trim();
function voicesFor(all, lang) {
  let list = all.filter(v => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(lang));
  // Mehrsprachige Stimmen (Flo, Eddy, Sandy … gibt es in jeder Sprache) sprechen auf dem Mac oft in der
  // Systemsprache, also Deutsch. Nur nutzen, wenn es keine rein französische Stimme gibt.
  const other = new Set(all.filter(v => !(v.lang || '').toLowerCase().startsWith(lang)).map(vBase));
  const pure = list.filter(v => !other.has(vBase(v)));
  if (pure.length) list = pure;
  // fr-FR zuerst, dann lokale Stimmen, dann der Rest (fr-CA, fr-CH …)
  const rank = v => (v.lang.replace('_', '-').toLowerCase() === (lang === 'fr' ? 'fr-fr' : 'de-de') ? 0 : 4) + (v.localService ? 0 : 1)
    + (/thomas|audrey|aur[ée]lie|am[ée]lie|marie|anna|google/i.test(v.name) ? -2 : 0) + (/grandma|grandpa|rocko|shelley|sandy|reed|bad news|bells|bubbles|jester|whisper|zarvox|organ|cellos|trinoids|albert|superstar|wobble|boing|bahh/i.test(v.name) ? 2 : 0);
  return list.sort((a, b) => rank(a) - rank(b));
}
function pickVoice(all, lang) {
  const list = voicesFor(all, lang);
  if (!list.length) return null;
  if (lang !== 'fr') return list[0];
  const pref = voicePref();
  return list.find(v => v.name === pref.name) || list.find(v => voiceGender(v) === pref.gender) || list[0];
}
function chunks(text) {
  const parts = String(text).match(/[^.!?…;:]+[.!?…;:]*\s*/g) || [String(text)];
  const out = []; let cur = '';
  parts.forEach(p => { if ((cur + p).length > 180 && cur) { out.push(cur); cur = p; } else cur += p; });
  if (cur.trim()) out.push(cur);
  return out;
}
let warnedNoFr = false, silentUnlock = false;
// iOS gibt die Sprachausgabe erst frei, wenn einmal direkt bei einer Berührung gesprochen wurde.
if ('speechSynthesis' in window) {
  const unlock = () => {
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; silentUnlock = true; u.onend = u.onerror = () => { silentUnlock = false; }; speechSynthesis.speak(u); } catch (e) { }
    loadVoices();
    ['touchend', 'pointerup', 'keydown'].forEach(t => document.removeEventListener(t, unlock, true));
  };
  ['touchend', 'pointerup', 'keydown'].forEach(t => document.addEventListener(t, unlock, true));
  loadVoices();
}
/* Sprechtempo: gilt für alle Profile auf diesem Gerät */
const RATE_KEY = 'vg-rate-v1';
function speechRate() { const r = parseFloat(localStorage.getItem(RATE_KEY)); return r >= .4 && r <= 1.6 ? r : .9; }
function setRate(r) { try { localStorage.setItem(RATE_KEY, String(r)); } catch (e) { } }
const fmtRate = r => r.toFixed(1).replace('.', ',') + '×';

async function speak(text, lang, opts) {
  lang = lang || 'fr'; opts = opts || {};
  text = String(text || '').trim(); if (!text) return;
  if (lang === 'fr' && !opts.word) SayBar.show(text);
  if ('speechSynthesis' in window) {
    // WICHTIG fürs iPhone (Safari, DuckDuckGo … alle nutzen WebKit): speak() muss direkt im Tipp passieren,
    // ohne vorher zu warten – sonst bleibt es stumm. Darum Stimmen nur synchron abfragen.
    const all = speechSynthesis.getVoices();
    if (!all.length) loadVoices(); // für das nächste Mal
    const v = pickVoice(all, lang);
    // Keine Stimmenliste (passiert auf iOS) → trotzdem sprechen, das System wählt per Sprachcode
    const blind = !v && !all.length && !CAP.tts;
    if (v || blind) {
      const ss = speechSynthesis;
      if ((ss.speaking || ss.pending) && !silentUnlock) ss.cancel(); // das stumme Entsperren nicht abbrechen (WebKit verschluckt sonst den Satz)
      if (ss.paused) ss.resume();
      const rate = speechRate();
      // Wort für Wort: jedes Wort einzeln, mit kleiner Pause dazwischen
      const parts = opts.words || chunks(text);
      let off = 0;
      parts.forEach((t, i) => {
        const u = new SpeechSynthesisUtterance(t);
        if (v) u.voice = v;
        u.lang = v ? v.lang : (lang === 'fr' ? 'fr-FR' : 'de-DE'); u.rate = rate;
        const base = off; off += t.length;
        if (opts.words) { u.onstart = () => SayBar.mark(i); if (i === parts.length - 1) u.onend = () => SayBar.mark(-1); }
        else if (!opts.word) {
          u.onboundary = e => { if (e.name === 'word' || e.name === undefined) SayBar.markChar(base + e.charIndex); };
          if (i === parts.length - 1) u.onend = () => SayBar.mark(-1);
        }
        u.onerror = e => { if (e.error && e.error !== 'interrupted' && e.error !== 'canceled') console.warn('Vorlesen:', e.error); };
        ss.speak(u);
      });
      return;
    }
  }
  // Keine passende Stimme im Browser → Claude-Vorlesen (nur in der Claude-Ansicht)
  if (CAP.tts) {
    try { await CAP.tts.speak(opts.words ? opts.words.join(', ') : text, { language: lang }); return; }
    catch (e) { if (e && e.code === 'not_granted') CAP.tts = null; else if (e && e.code === 'viewer_stopped') return; }
  }
  if (!warnedNoFr) { warnedNoFr = true; toast(lang === 'fr' ? 'Keine französische Stimme gefunden – in den Systemeinstellungen unter „Gesprochene Inhalte“ eine französische Stimme laden.' : 'Keine passende Stimme gefunden'); }
}

/* Sprechleiste: erscheint unten, sobald etwas Französisches vorgelesen wird.
   Tempo-Regler + jedes Wort einzeln antippbar. */
const SayBar = {
  text: '', words: [], starts: [],
  el() {
    let b = $('#saybar');
    if (!b) {
      b = document.createElement('div'); b.id = 'saybar'; b.className = 'saybar'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Vorlesen');
      b.innerHTML = `<div class="sb-in">
        <div class="sb-words" id="sb-words"></div>
        <div class="sb-ctl">
          <button class="btn sm" type="button" data-sb="all">${IC.spk} Satz</button>
          <button class="btn sm" type="button" data-sb="each">Wort für Wort</button>
          <label class="sb-rate"><span class="small muted">Tempo</span><input type="range" id="sb-rate" min="0.5" max="1.5" step="0.1" aria-label="Sprechtempo"><b id="sb-rv"></b></label>
          <button class="sb-x" type="button" data-sb="close" aria-label="Leiste schließen">×</button>
        </div></div>`;
      document.body.appendChild(b);
      b.addEventListener('click', e => {
        const w = e.target.closest('[data-wi]');
        if (w) { const i = +w.dataset.wi; this.mark(i); speak(this.words[i], 'fr', { word: true }); return; }
        const a = e.target.closest('[data-sb]'); if (!a) return;
        if (a.dataset.sb === 'all') speak(this.text, 'fr');
        else if (a.dataset.sb === 'each') speak(this.text, 'fr', { words: this.words });
        else if (a.dataset.sb === 'close') { this.hide(); }
      });
      const r = $('#sb-rate', b);
      r.addEventListener('input', () => { setRate(+r.value); $('#sb-rv').textContent = fmtRate(+r.value); });
      r.addEventListener('change', () => speak(this.words.length === 1 ? this.words[0] : this.text, 'fr', this.words.length === 1 ? { word: true } : {}));
    }
    return b;
  },
  show(text) {
    const b = this.el();
    if (text !== this.text) {
      this.text = text; this.words = []; this.starts = [];
      // Wörter inkl. Apostroph-Verbindungen (l'université) und Bindestrich (quatre-vingts); Satzzeichen weg
      const re = /[\p{L}\p{N}'’-]+/gu; let m;
      while ((m = re.exec(text))) { const w = m[0].replace(/^[-'’]+|[-'’]+$/g, ''); if (w) { this.words.push(w); this.starts.push(m.index); } }
      $('#sb-words', b).innerHTML = this.words.map((w, i) => `<button class="sb-w" type="button" data-wi="${i}">${esc(w)}</button>`).join('');
      $('[data-sb="each"]', b).hidden = this.words.length < 2;
    }
    const r = $('#sb-rate', b); r.value = speechRate(); $('#sb-rv').textContent = fmtRate(speechRate());
    b.classList.add('on'); document.body.classList.add('has-saybar');
  },
  hide() { const b = $('#saybar'); if (b) b.classList.remove('on'); document.body.classList.remove('has-saybar'); if ('speechSynthesis' in window) speechSynthesis.cancel(); },
  mark(i) {
    $$('#sb-words .sb-w').forEach((w, j) => w.classList.toggle('now', j === i));
    const w = $$('#sb-words .sb-w')[i], box = $('#sb-words');
    if (w && box) { const wt = w.offsetTop - box.offsetTop; if (wt < box.scrollTop || wt + w.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = wt - 6; }
  },
  markChar(c) { let i = -1; this.starts.forEach((s, j) => { if (s <= c) i = j; }); this.mark(i); }
};
async function copy(text) { try { await navigator.clipboard.writeText(text); toast('Kopiert'); } catch (e) { toast('Kopieren nicht möglich'); } }

/* ---------- Profile: getrennte Sätze, Verlauf, Bäume und Stimme pro Person (nur im Browser) ---------- */
const Profiles = {
  list() { try { const l = JSON.parse(localStorage.getItem('vg-profiles') || 'null'); if (Array.isArray(l) && l.length) return l; } catch (e) { } return [{ id: 'p1', name: 'Profil 1' }, { id: 'p2', name: 'Profil 2' }]; },
  save(l) { try { localStorage.setItem('vg-profiles', JSON.stringify(l)); } catch (e) { } },
  cur() { let id; try { id = localStorage.getItem('vg-profile'); } catch (e) { } const l = this.list(); return l.find(p => p.id === id) || l[0]; },
  key(base) { const id = this.cur().id; return id === 'p1' ? base : base + ':' + id; }, // p1 behält die bisherigen Daten
  set(id) { try { localStorage.setItem('vg-profile', id); } catch (e) { } Store.reload(); renderProfileBtn(); rerender(); toast('Profil: ' + this.cur().name); }
};
function renderProfileBtn() {
  const b = $('#profile'); if (!b) return;
  b.hidden = Store.mode === 'db';
  b.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg> ${esc(Profiles.cur().name)}`;
}
function profileDialog() {
  const l = Profiles.list(), cur = Profiles.cur();
  modal(`<h2>Profile</h2>
    <p class="small muted" style="margin:0">Jedes Profil hat eigene Sätze, eigenen Verlauf, eigene Äste und eigene Stimme. Der API-Key gilt für alle Profile auf diesem Gerät.</p>
    <div id="pf-list" style="display:grid;gap:8px">${l.map(p => `<div class="row" style="flex-wrap:nowrap">
      <input type="text" value="${esc(p.name)}" data-n="${esc(p.id)}" aria-label="Name von ${esc(p.name)}" style="flex:1">
      <button class="btn sm${p.id === cur.id ? ' pri' : ''}" data-use="${esc(p.id)}" type="button">${p.id === cur.id ? 'Aktiv' : 'Wechseln'}</button></div>`).join('')}</div>
    <div class="row">${l.length < 4 ? '<button class="btn sm" id="pf-add" type="button">Profil hinzufügen</button>' : ''}<button class="btn pri" id="pf-ok" type="button">Fertig</button></div>`, c => {
    const names = () => { const nl = Profiles.list().map(p => { const i = $(`[data-n="${p.id}"]`, c); return { id: p.id, name: (i && i.value.trim()) || p.name }; }); Profiles.save(nl); };
    c.onclick = e => {
      const u = e.target.closest('[data-use]');
      if (u) { names(); closeModal(); Profiles.set(u.dataset.use); }
    };
    $('#pf-ok', c).onclick = () => { names(); closeModal(); renderProfileBtn(); };
    const add = $('#pf-add', c);
    if (add) add.onclick = () => { names(); const nl = Profiles.list(); nl.push({ id: 'p' + Date.now().toString(36), name: 'Profil ' + (nl.length + 1) }); Profiles.save(nl); profileDialog(); };
  });
}

/* ---------- Speicher (Claude-db oder lokal) ---------- */
const Store = {
  items: new Map(), mode: 'local', col: null,
  init() {
    this.items = new Map();
    try { const raw = localStorage.getItem(Profiles.key('vg-store-v1')); if (raw) Object.entries(JSON.parse(raw)).forEach(([k, v]) => this.items.set(k, v)); } catch (e) { }
  },
  reload() { if (this.mode === 'local') this.init(); },
  saveLocal() { if (this.mode !== 'local') return; try { localStorage.setItem(Profiles.key('vg-store-v1'), JSON.stringify(Object.fromEntries(this.items))); } catch (e) { } },
  async connect(db, user) {
    try {
      const id = await user.id(); if (!id) return;
      this.col = db.collection('data/users/' + id);
      this.mode = 'db'; renderProfileBtn();
      this.col.onSnapshot(snap => {
        const m = new Map(); snap.docs.forEach(d => m.set(d.id, Object.assign({}, d.data())));
        this.items = m; rerender();
      }, err => { console.warn('db', err); });
    } catch (e) { console.warn(e); this.mode = 'local'; }
  },
  put(id, obj) {
    this.items.set(id, obj); this.saveLocal();
    if (this.mode === 'db') this.col.doc(id).set(obj).catch(e => toast('Speichern fehlgeschlagen'));
    rerender();
  },
  del(id) {
    this.items.delete(id); this.saveLocal();
    if (this.mode === 'db') this.col.doc(id).delete().catch(() => toast('Löschen fehlgeschlagen'));
    rerender();
  },
  list(kind) { return [...this.items].filter(([, v]) => v && v.kind === kind).map(([id, v]) => Object.assign({ id }, v)); }
};
Store.init();

function savePhraseDialog(fr, de, cat) {
  modal(`<h2>Satz speichern</h2>
    <label class="small muted">Französisch<input type="text" id="sp-fr" value="${esc(fr)}"></label>
    <label class="small muted">Deutsch<input type="text" id="sp-de" value="${esc(de)}"></label>
    <label class="small muted">Thema<select id="sp-cat">${D.CATS.map(c => `<option ${c === (cat || 'Eigene') ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
    <div class="row"><button class="btn pri" id="sp-ok">${IC.star} Speichern</button><button class="btn" data-close>Abbrechen</button></div>`, c => {
    $('#sp-ok', c).onclick = () => {
      const f = $('#sp-fr', c).value.trim(), d = $('#sp-de', c).value.trim();
      if (!f) return;
      const dup = Store.list('phrase').find(p => norm(p.fr) === norm(f));
      Store.put(dup ? dup.id : 'p_' + Date.now().toString(36), { kind: 'phrase', fr: f, de: d, cat: $('#sp-cat', c).value, ts: Date.now(), known: dup ? dup.known || 0 : 0 });
      closeModal(); toast('In „Meine Sätze“ gespeichert');
    };
  });
}

/* ---------- Token-Darstellung ---------- */
function tokHTML(T, lang, clickable, selFn) {
  return T.map((t, i) => {
    let w = i === 0 ? VG.cap(t.w) : t.w;
    if (t.r === 'p') return `<span class="tk r-p"${lang === 'fr' && t.w !== '.' && t.w !== ',' ? ' style="margin-left:0"' : ''}>${esc(t.w)}</span>`;
    const cls = 'tk r-' + t.r + (/'$/.test(t.w) ? ' ap' : '') + (selFn && selFn(t) ? ' sel' : '');
    const inner = t.suf ? esc(w.slice(0, w.length - t.suf.length)) + '<b class="agr">' + esc(t.suf) + '</b>' : esc(w);
    const x = t.x ? ` data-x="${esc(t.x)}"` : t.suf ? ` data-x="Angleichung an das Subjekt: +${esc(t.suf)}"` : '';
    const tag = clickable ? 'button' : 'span';
    return `<${tag} class="${cls}" data-r="${t.r}" data-c="${t.c ?? ''}"${x}${clickable ? ' type="button"' : ''}>${inner}</${tag}>`;
  }).join('');
}
const LEGEND = `<div class="legend"><span class="r-subj">Subjekt</span><span class="r-fin">Verb</span><span class="r-det">Artikel</span><span class="r-noun">Nomen / Objekt</span><span class="r-prep">Präposition</span><span class="r-adv">Adverb</span><span class="r-qw">Frage</span><span class="r-neg">Verneinung</span><span><b class="agr" style="color:var(--acc)">e/s</b> Angleichung</span></div>`;

/* =========================================================
   1 · ÜBERSETZER
   ========================================================= */
const EXAMPLES = [
  { de: 'Ich gehe in die Universität.', f: { subj: { p: 0 }, verb: 'aller', comps: [{ k: 'dir', np: { n: 'université', det: 'def' } }], tense: 'pres', mode: 1 } },
  { de: 'Wir trinken einen Kaffee.', f: { subj: { p: 4 }, verb: 'boire', comps: [{ k: 'obj', np: { n: 'café·essen', det: 'indef' } }], tense: 'pres', mode: 1 } },
  { de: 'Ich will einen Apfel essen.', f: { subj: { p: 0 }, verb: 'vouloir', chain: { fr: 'manger', de: 'essen' }, comps: [{ k: 'obj', np: { n: 'pomme', det: 'indef' } }], tense: 'pres', mode: 1 } },
  { de: 'Meine Schwester wohnt in Paris.', f: { subj: { p: 3, np: { n: 'sœur', det: 'poss' } }, verb: 'habiter', comps: [{ k: 'raw', fr: 'à Paris', de: 'in Paris' }], tense: 'pres', mode: 1 } },
  { de: 'Sie ist früh aufgestanden.', f: { subj: { p: 3 }, verb: 'se lever', comps: [{ k: 'adv', fr: 'tôt', de: 'früh', time: true }], tense: 'pc', mode: 1 } },
  { de: 'Gehst du mit deinem Freund ins Kino?', f: { subj: { p: 1 }, verb: 'aller', comps: [{ k: 'dir', np: { n: 'cinéma', det: 'def' } }, { k: 'with', np: { n: 'ami', det: 'poss' } }], tense: 'pres', mode: 2 } }
];
let F = JSON.parse(JSON.stringify(EXAMPLES[0].f));
let NOSTAGE = false; // true, wenn die letzte Übersetzung keinen umbaubaren Satz hatte
let SEL = null;
let lastRes = null;
const clone = o => JSON.parse(JSON.stringify(o));
const frText = f => VG.toText(VG.sentence(f).fr, 'fr');
const deText = f => VG.toText(VG.sentence(f).de, 'de');

// Beispielsätze werden nicht mehr als Knöpfe gezeigt; ohne Key funktionieren sie aber weiterhin beim Eintippen
function useExample(ex) {
  F = clone(ex.f); SEL = null; NOSTAGE = false; $('#tr-in').value = ex.de;
  showResult({ src: ex.de, fr: frText(F), de: ex.de, from: 'de', local: true });
  renderTranslator();
}
$('#tr-form').addEventListener('submit', e => { e.preventDefault(); translate($('#tr-in').value.trim()); });
$('#tr-in').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); translate($('#tr-in').value.trim()); } });

function showResult(r) {
  lastRes = r;
  const el = $('#tr-res'); el.hidden = false;
  const target = r.from === 'fr' ? r.de : r.fr;
  el.innerHTML = `<div class="muted small">${r.from === 'fr' ? 'Französisch → Deutsch' : 'Deutsch → Französisch'}${r.cat ? ` · <span class="tag">${esc(r.cat)}</span>` : ''}</div>
    <div class="big">${esc(target)}</div>
    ${r.note ? `<div class="small muted">${esc(r.note)}</div>` : ''}
    <div class="row" style="margin-top:6px">
      <button class="btn sm" data-a="spk">${IC.spk} Anhören</button>
      <button class="btn sm" data-a="save">${IC.star} Speichern</button>
      <button class="btn sm" data-a="copy">${IC.copy} Kopieren</button>
    </div>`;
  el.onclick = e => {
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'spk') speak(r.fr, 'fr');
    if (a.dataset.a === 'save') savePhraseDialog(r.fr, r.de, r.cat);
    if (a.dataset.a === 'copy') copy(target);
  };
}

const TR_PROMPT = `Du bist die Grammatik-Engine einer Französisch-Lern-App für Deutschsprachige. Übersetze den Eingabesatz natürlich (Deutsch→Französisch oder Französisch→Deutsch) und zerlege den Hauptsatz in einen Frame. Antworte NUR mit JSON:
{"from":"de"|"fr","fr":"französischer Satz","de":"deutscher Satz","category":"Smalltalk"|"Café & Essen"|"Unterwegs"|"Uni & Arbeit"|"Gefühle"|"Hilfe"|"Eigene","note":"optional: kurzer Hinweis auf Deutsch zu einer Besonderheit, sonst leer","frame":FRAME|null}
FRAME = {"subj":{"p":P} oder {"p":2|3|6|7,"np":NP}, "fem":bool, "verb":VERB, "chain":null|{"fr":"Infinitivphrase fr","de":"Infinitivphrase de"}, "comps":[COMP,...], "tense":"pres"|"imp"|"pc"|"pqp"|"fp"|"fut"|"fa"|"cond"|"condp", "mode":1|2|3, "neg":bool, "qw":"pourquoi"|"quand"|"comment"|"ou-loc"|"ou-dir"|"que"|"avec"}
P: 0 je/ich,1 tu/du,2 il/er,3 elle/sie,4 nous/wir,5 vous/ihr,6 ils/sie,7 elles/sie. mode 1 Aussage, 2 Ja/Nein-Frage, 3 W-Frage (dann qw).
VERB = {"fr":{"inf":"aller","pres":["vais","vas","va","allons","allez","vont"],"ppt":"allé","aux":"être"|"avoir","fut":"ir","imp":"all"},"de":{"inf":"gehen","pres":["gehe","gehst","geht","gehen","geht","gehen"],"prat":["ging","gingst","ging","gingen","gingt","gingen"],"part":"gegangen","aux":"sein"|"haben","sep":"" (trennbares Präfix, z.B. "auf"),"modal":bool},"frRefl":bool,"deRefl":bool,"modal":bool (Verb steuert Infinitiv ohne zu, z.B. vouloir/pouvoir/devoir),"zu":bool (Infinitiv mit zu/de, z.B. essayer),"cp":"" oder "de"/"à" (frz. Präposition vor Infinitiv)}
COMP (Reihenfolge wie im frz. Satz):
{"k":"obj","np":NP} direktes Objekt | {"k":"dir","np":NP} Richtung (à/chez – in/zu/an + Akk) | {"k":"loc","np":NP} Ort (à/chez – in/bei/an + Dat) | {"k":"with","np":NP} avec/mit | {"k":"pp","fr":"pour","de":"für","c":"acc"|"dat","np":NP} andere Präposition | {"k":"adv","fr":"demain","de":"morgen","time":bool} | {"k":"raw","fr":"…","de":"…","deNeg":"verneinte dt. Form falls kein/keine nötig"} für alles andere (Adjektive, Pronomen, Städte, feste Wendungen).
NP = {"n":{"fr":"université","g":"m"|"f","frPl":"universités","de":"Universität","dg":"m"|"f"|"n","dePl":"Universitäten","cat":"ort"|"person"|"essen"|"ding","dirP":"in"|"zu"|"an","locP":"in"|"bei"|"an"},"det":"def"|"indef"|"part"|"dem"|"poss"|"none","pl":bool,"own":P (NUR bei det "poss": wem gehört es? 0 mein/mon,1 dein/ton,2 sein/son,3 ihr(sie Sg.)/son,4 unser/notre,5 euer/votre,6 ihr(Pl.)/leur – immer angeben, z.B. "deine Stimme" → own 1, auch wenn das Subjekt "ich" ist)}
Regeln: Der Frame soll genau den Hauptsatz deiner Übersetzung erzeugen. Nebensätze, Pronomen-Objekte und Adjektive als "raw". Wenn der Satz kein Verb hat (z.B. "Danke!"), frame = null. Eingabe: `;

async function translate(text) {
  if (!text) return;
  const ex = EXAMPLES.find(e => norm(e.de) === norm(text));
  if (!AI()) {
    if (ex) { useExample(ex); return; }
    const el = $('#tr-res'); el.hidden = false;
    el.innerHTML = `<div class="small muted">${esc(askErr({ code: 'offline' }))} Du kannst den Satz unten per Klick umbauen.</div>`;
    return;
  }
  const btn = $('#tr-go'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Übersetze';
  const t0 = Date.now(), tick = setInterval(() => { btn.innerHTML = `<span class="spin"></span> Übersetze … ${Math.round((Date.now() - t0) / 1000)} s`; }, 1000);
  try {
    const r = await ask(TR_PROMPT + JSON.stringify(text));
    if (!r || !r.fr) throw { message: 'leere Antwort' };
    const res = { src: text, fr: String(r.fr), de: String(r.de || text), from: r.from === 'fr' ? 'fr' : 'de', cat: D.CATS.includes(r.category) ? r.category : 'Eigene', note: r.note ? String(r.note) : '' };
    if (r.frame) {
      try {
        const nf = normFrame(r.frame);
        fixOwners(nf, res);
        VG.sentence(nf); VG.cell(nf, 0, 'pc');
        F = nf; SEL = null; NOSTAGE = false;
        if (norm(frText(F)) !== norm(res.fr)) res.note = (res.note ? res.note + ' ' : '') + 'Der Baukasten unten zeigt den Kernsatz.';
      } catch (e) { console.warn('frame', e); NOSTAGE = true; res.note = (res.note ? res.note + ' ' : '') + 'Diesen Satz konnte der Baukasten nicht zerlegen.'; }
    } else NOSTAGE = true, res.note = (res.note ? res.note + ' ' : '') + 'Feste Wendung ohne Verb – nichts zum Umbauen.';
    showResult(res);
    // Verlauf
    const id = 'h_' + hash(norm(text)), old = Store.items.get(id);
    Store.put(id, { kind: 'hist', src: text, fr: res.fr, de: res.de, cat: res.cat, count: ((old && old.count) || 0) + 1, ts: Date.now() });
    renderTranslator();
  } catch (e) { console.warn('translate', e); const el = $('#tr-res'); el.hidden = false; el.innerHTML = `<div class="small" style="color:#e8a0a0">${esc(askErr(e))}</div>`; }
  finally { clearInterval(tick); btn.disabled = false; btn.textContent = 'Übersetzen'; }
}
// Besitzer (mein/dein/…) aus der fertigen Übersetzung ablesen – Gemini lässt "own" oft weg.
const FR_POSS = { mon: 0, ma: 0, mes: 0, ton: 1, ta: 1, tes: 1, son: 2, sa: 2, ses: 2, notre: 4, nos: 4, votre: 5, vos: 5, leur: 6, leurs: 6 };
function fixOwners(f, res) {
  const lc = x => String(x || '').toLowerCase().replace(/’/g, "'");
  const frT = lc(res.fr), deT = lc(res.de) + ' ' + lc(res.src);
  const esc2 = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const nps = [f.subj.np, ...f.comps.map(c => c.np)].filter(np => np && np.n && np.det === 'poss');
  nps.forEach(np => {
    const n = VG.nounOf(np.n);
    const forms = [n.fr, n.frPl].filter(Boolean).map(w => esc2(lc(w)));
    const m = forms.length && frT.match(new RegExp("(?<![\\p{L}])(mon|ma|mes|ton|ta|tes|son|sa|ses|notre|nos|votre|vos|leurs?)\\s+(?:[\\p{L}'-]+\\s+)?(?:" + forms.join('|') + ")(?![\\p{L}])", 'u'));
    if (!m) return;
    let o = FR_POSS[m[1]];
    if (o === 2) {
      const dn = [n.de, n.dePl].filter(Boolean).map(w => esc2(lc(w)));
      const ihr = dn.length && new RegExp('(?<![\\p{L}])ihr(e|en|em|er|es)?\\s+(?:\\S+\\s+)?(?:' + dn.join('|') + ')(?![\\p{L}])', 'u').test(deT);
      o = ihr || +np.own === 3 ? 3 : 2;
    }
    np.own = o;
  });
}
function normFrame(r) {
  const f = {};
  const p = Math.max(0, Math.min(7, parseInt(r.subj && r.subj.p, 10) || 0));
  f.subj = r.subj && r.subj.np && r.subj.np.n ? { p, np: r.subj.np } : { p };
  f.fem = !!r.fem;
  const v = r.verb || {};
  const finf = v.fr && v.fr.inf, refl = !!v.frRefl;
  const key = finf && (refl ? (VG.vowelStart(finf) ? "s'" : 'se ') + finf : finf);
  const lex = key && VG.VERBS[key];
  if (lex && v.de && (lex.de === v.de.inf)) f.verb = key;
  else {
    if (!v.fr || !v.fr.inf || !v.de || !v.de.inf) throw new Error('verb');
    f.verb = { id: key || v.fr.inf, fr: v.fr, de: v.de, frRefl: refl, deRefl: !!v.deRefl, modal: !!v.modal, zu: !!v.zu, cp: v.cp || '', x: '' };
    if (v.fr.pres && v.fr.pres.length !== 6) delete f.verb.fr.pres;
  }
  f.chain = r.chain && r.chain.fr ? { fr: String(r.chain.fr), de: String(r.chain.de || '') } : null;
  f.comps = Array.isArray(r.comps) ? r.comps.filter(c => c && c.k && (c.np ? c.np.n : (c.fr || c.de))) : [];
  f.tense = [...VG.TENSES, ...VG.MOODS].some(t => t.id === r.tense) ? r.tense : 'pres';
  f.mode = [1, 2, 3].includes(r.mode) ? r.mode : 1;
  f.neg = !!r.neg; f.qw = r.qw || null;
  return f;
}

/* --- Bühne (Satz + Editor) --- */
const PERS_LBL = VG.PERS.map(p => p.fr + ' · ' + p.de);
function verbLabel(v) { const V = VG.verbOf(v); return typeof v === 'string' ? V.id + ' · ' + V.de : (v.id || v.fr.inf) + ' · ' + v.de.inf; }
function renderStage() {
  const st = $('#stage');
  st.hidden = NOSTAGE; if (NOSTAGE) return;
  let r;
  try { r = VG.sentence(F); } catch (e) { console.error(e); F = clone(EXAMPLES[0].f); r = VG.sentence(F); }
  const isSel = c => t => (WH.open && (t.c === 'S' || /^(fin|aux|vf|refl)$/.test(t.r))) || SEL && ((SEL.t === 'subj' && t.c === 'S') || (SEL.t === 'verb' && /^(fin|aux|vf|vf2|refl)$/.test(t.r)) || (SEL.t === 'comp' && t.c === SEL.c));
  const genderable = !F.subj.np && [0, 1, 4, 5].includes(F.subj.p);
  st.innerHTML = `
    <div class="ctrl">
      <div class="seg" role="group" aria-label="Satzart">${['Aussage', 'Ja/Nein-Frage', 'Offene Frage'].map((l, i) => `<button type="button" data-mode="${i + 1}" aria-pressed="${F.mode === i + 1}">${i + 1} · ${l}</button>`).join('')}</div>
      ${F.mode === 3 ? `<select id="qw" aria-label="Fragewort" style="width:auto">${r.qopts.map(q => `<option value="${q.id}" ${r.q && r.q.id === q.id ? 'selected' : ''}>${esc(q.fr)} – ${esc(q.de)}</option>`).join('')}</select>` : ''}
      <label class="tg"><input type="checkbox" id="neg" ${F.neg ? 'checked' : ''}> Verneinung</label>
      ${genderable ? `<label class="tg"><input type="checkbox" id="fem" ${F.fem ? 'checked' : ''}> weiblich (für Angleichung)</label>` : ''}
    </div>
    <div class="sent fr" aria-label="Französisch">${tokHTML(r.fr, 'fr', true, isSel())}</div>
    <div class="sent de" aria-label="Deutsch">${tokHTML(r.de, 'de', true, isSel())}</div>
    ${LEGEND}
    <div class="row">
      <button class="btn sm" data-a="spk" type="button">${IC.spk} Anhören</button>
      <button class="btn sm" data-a="save" type="button">${IC.star} Speichern</button>
      <button class="btn sm" data-a="add" type="button">${IC.plus} Ergänzung hinzufügen</button>
    </div>
    <div class="editor">${editorHTML()}</div>`;
}
function editorHTML() {
  if (!SEL) return `<div class="muted small">Klick auf <b style="color:var(--c-subj)">Subjekt</b> oder <b style="color:var(--c-verb)">Verb</b> öffnet das Zeit-Rad (↕ Person, ↔ Zeit). Klick auf ein <b style="color:var(--c-obj)">Nomen</b> tauscht Nomen und Artikel.</div>`;
  if (SEL.t === 'subj') {
    const persons = Object.values(VG.NOUNS).filter(n => n.cat === 'person');
    return `<h3 style="--c:var(--c-subj)"><i></i>Subjekt austauschen</h3>
      <div class="chips">${VG.PERS.map((p, i) => `<button class="chip" type="button" data-subj="${i}" aria-pressed="${!F.subj.np && F.subj.p === i}">${esc(p.fr)} <span class="muted">· ${esc(p.de)}</span></button>`).join('')}</div>
      <div class="muted small">… oder ein Nomen als Subjekt (Verb steht dann in der 3. Person):</div>
      <div class="chips">${persons.map(n => `<button class="chip" type="button" data-subjn="${esc(n.key)}" aria-pressed="${!!(F.subj.np && F.subj.np.n === n.key)}">${esc(n.fr)} · ${esc(n.de)}</button>`).join('')}</div>`;
  }
  if (SEL.t === 'verb') {
    const cats = {};
    Object.values(VG.VERBS).forEach(v => (cats[v.cat] = cats[v.cat] || []).push(v));
    const cur = typeof F.verb === 'string' ? F.verb : null;
    const V = VG.verbOf(F.verb);
    return `<h3 style="--c:var(--c-verb)"><i></i>Verb: ${esc(verbLabel(F.verb))}</h3>
      <div class="muted small">Zeitform und Person stellst du im Zeit-Rad ein (Klick auf Subjekt oder Verb im Satz). Hier tauschst du das Verb selbst.</div>
      ${Object.entries(cats).map(([c, vs]) => `<div><div class="small muted" style="font-weight:700;margin-bottom:4px">${esc(c)}</div><div class="chips">${vs.map(v => `<button class="chip" type="button" data-verb="${esc(v.id)}" aria-pressed="${cur === v.id}">${esc(v.id)} <span class="muted">· ${esc(v.de)}</span></button>`).join('')}</div></div>`).join('')}
      ${(V.modal || V.zu) ? `<div class="row"><span class="small muted" style="font-weight:700">Infinitiv dahinter:</span>
        <input type="text" id="ch-fr" placeholder="frz., z. B. manger" value="${esc(F.chain ? F.chain.fr : '')}" style="max-width:200px">
        <input type="text" id="ch-de" placeholder="dt., z. B. essen" value="${esc(F.chain ? F.chain.de : '')}" style="max-width:200px">
        <button class="btn sm" type="button" data-a="chain">Übernehmen</button></div>` : ''}`;
  }
  if (SEL.t === 'comp') {
    const cp = F.comps[SEL.c]; if (!cp) { SEL = null; return editorHTML(); }
    if (!cp.np) return `<h3 style="--c:var(--c-adv)"><i></i>Ergänzung</h3>
      <div class="row"><input type="text" id="cp-fr" value="${esc(cp.fr)}" aria-label="Französisch" style="max-width:260px"><input type="text" id="cp-de" value="${esc(cp.de)}" aria-label="Deutsch" style="max-width:260px">
      <button class="btn sm" type="button" data-a="cpsave">Übernehmen</button><button class="btn sm" type="button" data-a="cpdel">${IC.del} Entfernen</button></div>`;
    const n = VG.nounOf(cp.np.n);
    const kinds = [['obj', 'Objekt (was?)'], ['dir', 'Richtung (wohin?)'], ['loc', 'Ort (wo?)'], ['with', 'mit (wem?)']];
    const pref = cp.k === 'obj' ? ['essen', 'ding', 'person'] : cp.k === 'with' ? ['person'] : ['ort', 'person'];
    const nouns = Object.values(VG.NOUNS).filter(x => pref.includes(x.cat)).sort((a, b) => pref.indexOf(a.cat) - pref.indexOf(b.cat));
    const dets = [['def', 'le / la'], ['indef', 'un / une'], ['part', 'du / de la'], ['dem', 'ce / cette'], ['poss', 'mon / ma …']];
    return `<h3 style="--c:var(--c-obj)"><i></i>Nomen: ${esc(n.fr)} · ${esc(n.de)} <span class="muted small" style="font-weight:500">(${n.g === 'f' ? 'féminin' : 'masculin'} · im Deutschen ${{ m: 'der', f: 'die', n: 'das' }[n.dg] || ''})</span></h3>
      <div class="row"><div class="seg" role="group" aria-label="Art der Ergänzung">${kinds.map(([k, l]) => `<button type="button" data-kind="${k}" aria-pressed="${cp.k === k}">${l}</button>`).join('')}</div></div>
      <div class="row"><div class="seg" role="group" aria-label="Artikel">${dets.map(([k, l]) => `<button type="button" data-det="${k}" aria-pressed="${(cp.np.det || 'def') === k}">${l}</button>`).join('')}</div>
        ${(cp.np.det || 'def') === 'poss' ? `<div class="seg" role="group" aria-label="Wem gehört es?">${[[0, 'mein'], [1, 'dein'], [2, 'sein'], [3, 'ihr (sie)'], [4, 'unser'], [5, 'euer'], [6, 'ihr (Plural)']].map(([o, l]) => `<button type="button" data-own="${o}" aria-pressed="${(cp.np.own != null ? +cp.np.own : (F.subj.np ? -1 : F.subj.p === 7 ? 6 : F.subj.p)) === o}">${l}</button>`).join('')}</div>` : ''}
        <label class="tg"><input type="checkbox" id="cp-pl" ${cp.np.pl ? 'checked' : ''}> Plural</label>
        <button class="btn sm" type="button" data-a="cpdel">${IC.del} Entfernen</button></div>
      <div class="chips">${nouns.map(x => `<button class="chip" type="button" data-noun="${esc(x.key)}" aria-pressed="${cp.np.n === x.key}">${esc(x.fr)} <span class="muted">· ${esc(x.de)}</span></button>`).join('')}</div>`;
  }
  return '';
}
$('#stage').addEventListener('click', e => {
  const t = e.target;
  const tk = t.closest('.tk');
  if (tk && tk.tagName === 'BUTTON') {
    const r = tk.dataset.r, c = tk.dataset.c;
    if (c === 'S' || /^(fin|aux|vf|refl)$/.test(r)) { SEL = null; if (WH.open && WH.anchor === (c === 'S' ? 'subj' : 'verb')) closeWheel(); else openWheel(c === 'S' ? 'subj' : 'verb'); return; }
    else if (/^(vf2|neg)$/.test(r)) SEL = { t: 'verb' };
    else if (c !== '' && !isNaN(+c)) SEL = { t: 'comp', c: +c };
    else if (r === 'qw' || r === 'q') { const q = $('#qw'); q ? q.focus() : null; return; }
    renderStage(); return;
  }
  const b = t.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.mode) { F.mode = +d.mode; }
  else if (d.subj !== undefined) { F.subj = { p: +d.subj }; }
  else if (d.subjn) { const n = VG.NOUNS[d.subjn]; F.subj = { p: n.g === 'f' ? 3 : 2, np: { n: d.subjn, det: 'poss' } }; }
  else if (d.verb) {
    F.verb = d.verb; const V = VG.verbOf(d.verb);
    if (!V.modal && !V.zu) F.chain = null;
    else if (!F.chain) F.chain = { fr: 'manger', de: 'essen' };
  }
  else if (d.kind) { F.comps[SEL.c].k = d.kind; }
  else if (d.det) { F.comps[SEL.c].np.det = d.det; }
  else if (d.own !== undefined) { F.comps[SEL.c].np.own = +d.own; }
  else if (d.noun) { F.comps[SEL.c].np.n = d.noun; }
  else if (d.a === 'spk') { speak(frText(F), 'fr'); return; }
  else if (d.a === 'save') { savePhraseDialog(frText(F), deText(F)); return; }
  else if (d.a === 'add') {
    F.comps.push({ k: 'loc', np: { n: 'parc', det: 'def' } });
    SEL = { t: 'comp', c: F.comps.length - 1 };
  }
  else if (d.a === 'cpdel') { F.comps.splice(SEL.c, 1); SEL = null; }
  else if (d.a === 'cpsave') { const cp = F.comps[SEL.c]; cp.fr = $('#cp-fr').value; cp.de = $('#cp-de').value; }
  else if (d.a === 'chain') { const fr = $('#ch-fr').value.trim(), de = $('#ch-de').value.trim(); F.chain = fr ? { fr, de: de || fr } : null; }
  else return;
  renderTranslator();
});
$('#stage').addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'neg') F.neg = t.checked;
  else if (t.id === 'fem') F.fem = t.checked;
  else if (t.id === 'qw') F.qw = t.value;
  else if (t.id === 'cp-pl') F.comps[SEL.c].np.pl = t.checked;
  else return;
  renderTranslator();
});

/* --- Zeit-Rad: ↕ Person, ↔ Zeit --- */
const COLS = VG.TENSES.map(t => t.id);
const ALLT = [...VG.TENSES, ...VG.MOODS];
const WH = { open: false, anchor: 'subj' };
const wheelEl = document.createElement('div');
wheelEl.className = 'wheel'; wheelEl.tabIndex = 0; wheelEl.hidden = true;
wheelEl.setAttribute('role', 'dialog'); wheelEl.setAttribute('aria-label', 'Zeit-Rad: Pfeiltasten hoch/runter für Person, links/rechts für Zeit');
$('#stage').after(wheelEl);
function frameAt(p, t) { return Object.assign({}, F, { subj: (F.subj.np && p === F.subj.p) ? F.subj : { p }, tense: t }); }
function phraseHTML(p, t) {
  const c = VG.cell(frameAt(p, t), p, t);
  return c.frT.filter(x => x.r !== 'p').map((x, k) => { const w = k === 0 ? VG.cap(x.w) : x.w; return x.suf ? esc(w.slice(0, w.length - x.suf.length)) + '<b class="agr">' + esc(x.suf) + '</b>' : esc(w); }).join(' ').replace(/&#39; /g, '&#39;');
}
function tIndex() { const i = COLS.indexOf(F.tense); return i < 0 ? 3 : i; }

/* Auswahlrad wie der iPhone-Wecker: Inhalt folgt dem Finger, läuft mit Schwung aus und rastet weich ein.
   y = Person (0–7), x = Zeit (Spalte). Positionen sind Kommazahlen, eingerastet wird auf ganze Zahlen. */
const PK = { y: 0, x: 0, anim: { y: null, x: null }, raf: 0, cells: [], rowH: 44, colW: 220, cols: COLS, i: -1, j: -1 };
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const pkMax = ax => ax === 'y' ? 7 : PK.cols.length - 1;
const rubber = (v, hi) => v < 0 ? v * .3 : v > hi ? hi + (v - hi) * .3 : v;
function renderWheel() {
  if (!WH.open) return;
  const inMood = !COLS.includes(F.tense);
  PK.cols = inMood ? [F.tense] : COLS;
  PK.y = F.subj.p; PK.x = inMood ? 0 : tIndex(); PK.anim = { y: null, x: null }; PK.i = PK.y; PK.j = PK.x;
  let cells = '';
  for (let i = 0; i < 8; i++) for (let j = 0; j < PK.cols.length; j++) cells += `<span class="wh-c" data-i="${i}" data-j="${j}">${phraseHTML(i, PK.cols[j])}</span>`;
  const dots = COLS.map((t, i) => (i === 3 ? '<span class="now" title="Jetzt"></span>' : '') + `<i data-dot="${t}" title="${esc(VG.TENSES[i].fr)}"></i>`).join('');
  wheelEl.innerHTML = `
    <div class="wh-top"><button type="button" data-step="-1"></button><div class="nm"></div><button type="button" class="r" data-step="1"></button></div>
    <div class="wh-dots">${dots}</div>
    <div class="wh-body"><div class="wh-band"></div><div class="wh-grid">${cells}</div></div>
    <div class="wh-de"></div>
    <div class="wh-hint">↕ ziehen oder scrollen: Person · ↔ wischen: Vergangenheit / Zukunft · Pfeiltasten</div>
    <div class="wh-foot">
      ${VG.MOODS.map(m => `<button class="chip" type="button" data-mood="${m.id}" aria-pressed="${F.tense === m.id}">${esc(m.de)}</button>`).join('')}
      <button class="chip" type="button" data-wa="verb">Verb tauschen</button>
      <button class="chip" type="button" data-wa="subj">Anderes Subjekt</button>
      <button class="chip" type="button" data-wa="close">Fertig</button>
    </div>`;
  PK.cells = $$('.wh-c', wheelEl).map(el => ({ el, i: +el.dataset.i, j: +el.dataset.j }));
  const body = $('.wh-body', wheelEl);
  PK.colW = Math.max(150, Math.round(body.clientWidth * .5));
  body.style.setProperty('--cw', PK.colW + 'px');
  layoutWheel(); wheelInfo();
  if (!WH.placed) { placeWheel(); WH.placed = true; } // Position bleibt beim Scrollen fest
}
function layoutWheel() {
  const STEP = 19, R = PK.rowH / Math.sin(STEP * Math.PI / 180);
  const ci = Math.round(PK.y), cj = Math.round(PK.x);
  for (const c of PK.cells) {
    const dy = c.i - PK.y, dx = c.j - PK.x, a = dy * STEP;
    if (Math.abs(a) > 88 || Math.abs(dx) > 1.9) { c.el.style.visibility = 'hidden'; continue; }
    const r = a * Math.PI / 180, near = Math.max(0, 1 - Math.hypot(dx, dy * .9));
    // Walze ohne echtes 3D (Safari-sicher): Höhe auf dem Zylinder + Stauchung statt rotateX/translateZ
    const sc = .86 + .22 * near, sy = Math.max(.08, Math.cos(r)), sx = 1 - Math.min(.35, Math.abs(dx) * .18);
    c.el.style.visibility = '';
    c.el.style.transform = `translate(${(dx * PK.colW).toFixed(1)}px,${(R * Math.sin(r)).toFixed(1)}px) scale(${(sc * sx).toFixed(3)},${(sc * sy).toFixed(3)})`;
    c.el.style.opacity = (Math.max(0, 1 - Math.abs(dy) * .2) * Math.max(0, 1 - Math.abs(dx) * .5) * (.35 + .65 * sy)).toFixed(3);
    c.el.classList.toggle('cur', c.i === ci && c.j === cj);
  }
}
function wheelInfo() {
  const p = PK.i, t = PK.cols[PK.j], inMood = PK.cols.length === 1 && !COLS.includes(t), ti = COLS.indexOf(t);
  const T = ALLT.find(x => x.id === t) || {};
  $('.wh-top .nm', wheelEl).innerHTML = `${esc(T.fr)}<small>${esc(T.de)}</small>`;
  const prev = inMood ? null : COLS[ti - 1], next = inMood ? null : COLS[ti + 1], nm = id => esc((ALLT.find(x => x.id === id) || {}).fr || '');
  const [bl, br] = $$('.wh-top button', wheelEl);
  bl.innerHTML = prev ? '← ' + nm(prev) : inMood ? '← Zeiten' : ''; bl.style.visibility = prev || inMood ? '' : 'hidden';
  br.innerHTML = next ? nm(next) + ' →' : ''; br.style.visibility = next ? '' : 'hidden';
  $$('.wh-dots i', wheelEl).forEach(d => d.classList.toggle('on', d.dataset.dot === t));
  $('.wh-de', wheelEl).textContent = VG.cell(frameAt(p, t), p, t).de;
}
// Neue Mitte erreicht → Satz oben sofort mitziehen
function pkCommit() {
  const i = Math.max(0, Math.min(7, Math.round(PK.y))), j = Math.max(0, Math.min(PK.cols.length - 1, Math.round(PK.x)));
  if (i === PK.i && j === PK.j) return;
  PK.i = i; PK.j = j;
  if (!(F.subj.np && i === F.subj.p)) F.subj = { p: i };
  F.tense = PK.cols[j];
  renderStage(); wheelInfo();
}
function pkTarget(ax) { return PK.anim[ax] ? PK.anim[ax].to : Math.round(PK[ax]); }
function animTo(ax, to, dur) {
  to = Math.max(0, Math.min(pkMax(ax), to));
  const from = PK[ax];
  if (dur == null) dur = 240 + Math.min(560, Math.abs(to - from) * 120);
  PK.anim[ax] = { from, to, t0: performance.now(), dur: REDUCED ? 0 : dur };
  pkLoop();
}
function pkLoop() { if (!PK.raf) PK.raf = requestAnimationFrame(pkTick); }
function pkTick(now) {
  PK.raf = 0; let busy = false;
  for (const ax of ['y', 'x']) {
    const a = PK.anim[ax]; if (!a) continue;
    const t = a.dur ? Math.min(1, (now - a.t0) / a.dur) : 1;
    PK[ax] = a.from + (a.to - a.from) * easeOut(t);
    if (t >= 1) { PK[ax] = a.to; PK.anim[ax] = null; } else busy = true;
  }
  layoutWheel(); pkCommit();
  if (busy) pkLoop();
}
// Aus Konditional/Subjonctif zurück auf die Zeitachse, sobald seitlich gewischt wird
function leaveMood() { if (PK.cols.length !== 1) return false; F.tense = 'pres'; renderStage(); renderWheel(); return true; }
// Mausrad / Trackpad: Trackpad gleitet stufenlos (inkl. Nachlauf), Mausrad springt weich eine Zeile pro Raste
let wg = null, wgSnap = 0;
wheelEl.addEventListener('wheel', e => {
  e.preventDefault();
  const now = performance.now();
  let dx = e.shiftKey ? e.deltaY : e.deltaX, dy = e.shiftKey ? 0 : e.deltaY;
  if (e.deltaMode === 1) { dx *= 40; dy *= 40; }
  if (!wg || now - wg.t > 200) wg = { ax: null };
  wg.t = now;
  if (!wg.ax) { if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return; wg.ax = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x'; }
  const ax = wg.ax, d = ax === 'y' ? dy : dx;
  if (ax === 'x' && leaveMood()) { wg = null; return; }
  // klassisches Mausrad (Rasten von 100/120 bzw. Zeilen-Modus) → genau eine Zeile weich weiter
  const ad = Math.abs(d), notch = e.deltaMode === 1 || (ad >= 100 && (ad % 100 === 0 || ad % 120 === 0));
  if (notch) { animTo(ax, pkTarget(ax) + Math.sign(d)); return; }
  PK.anim[ax] = null;
  PK[ax] = rubber(PK[ax] + d / (ax === 'y' ? 34 : 60), pkMax(ax));
  pkLoop();
  clearTimeout(wgSnap);
  wgSnap = setTimeout(() => animTo(ax, Math.round(PK[ax]), 320), 110);
}, { passive: false });
// Ziehen / Wischen mit Schwung
let drag = null;
wheelEl.addEventListener('pointerdown', e => {
  if (!e.target.closest('.wh-body')) return;
  PK.anim = { y: null, x: null };
  drag = { x0: e.clientX, y0: e.clientY, px: PK.x, py: PK.y, ax: null, s: [{ t: performance.now(), x: PK.x, y: PK.y }] };
  try { wheelEl.setPointerCapture(e.pointerId); } catch (err) { }
});
wheelEl.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
  if (!drag.ax && Math.hypot(dx, dy) > 6) {
    drag.ax = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x';
    if (drag.ax === 'x' && leaveMood()) { drag = null; return; }
  }
  if (!drag.ax) return;
  if (drag.ax === 'y') PK.y = rubber(drag.py - dy / PK.rowH, 7);
  else PK.x = rubber(drag.px - dx / PK.colW, pkMax('x'));
  const now = performance.now();
  drag.s.push({ t: now, x: PK.x, y: PK.y });
  while (drag.s.length > 2 && now - drag.s[0].t > 90) drag.s.shift();
  pkLoop();
});
wheelEl.addEventListener('pointerup', e => {
  if (!drag) return;
  const d = drag; drag = null;
  if (!d.ax) { // Tippen: angetippte Form in die Mitte holen
    const el = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.classList && x.classList.contains('wh-c'));
    if (el) { animTo('y', +el.dataset.i); animTo('x', +el.dataset.j); }
    else { animTo('y', Math.round(PK.y)); animTo('x', Math.round(PK.x)); }
    return;
  }
  const ax = d.ax, a = d.s[0], b = d.s[d.s.length - 1], dt = Math.max(16, b.t - a.t);
  const still = performance.now() - b.t > 70; // Finger lag still → kein Schwung, nur einrasten
  const v = still ? 0 : Math.max(-.012, Math.min(.012, (b[ax] - a[ax]) / dt)); // Zeilen pro ms, gedeckelt (max. ~3 Zeilen Nachlauf)
  const proj = PK[ax] + v * (ax === 'y' ? 260 : 160);   // Schwung wie bei iOS
  const to = Math.round(proj);
  animTo(ax, to, 260 + Math.min(700, Math.abs(to - PK[ax]) * 110 + Math.abs(v) * 400));
});
wheelEl.addEventListener('pointercancel', () => { if (drag) { drag = null; animTo('y', Math.round(PK.y)); animTo('x', Math.round(PK.x)); } });
wheelEl.addEventListener('keydown', e => {
  const k = { ArrowDown: ['y', 1], ArrowUp: ['y', -1], ArrowRight: ['x', 1], ArrowLeft: ['x', -1] }[e.key];
  if (k) { e.preventDefault(); if (k[0] === 'x' && leaveMood()) return; animTo(k[0], pkTarget(k[0]) + k[1]); }
  if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeWheel(); }
});
wheelEl.addEventListener('click', e => {
  const b = e.target.closest('button, i[data-dot]'); if (!b) return;
  if (b.dataset.step) { if (!leaveMood()) animTo('x', pkTarget('x') + +b.dataset.step); }
  else if (b.dataset.dot) { leaveMood(); animTo('x', COLS.indexOf(b.dataset.dot)); }
  else if (b.dataset.mood) { F.tense = F.tense === b.dataset.mood ? 'pres' : b.dataset.mood; renderStage(); renderWheel(); }
  else if (b.dataset.wa === 'close') closeWheel();
  else if (b.dataset.wa === 'verb' || b.dataset.wa === 'subj') { SEL = { t: b.dataset.wa }; WH.open = false; wheelEl.hidden = true; renderStage(); $('#stage .editor').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
});
function placeWheel() {
  const st = $('#stage'), de = $('#stage .sent.de');
  const tok = WH.anchor === 'verb' ? $('#stage .sent.fr .tk.r-fin, #stage .sent.fr .tk.r-aux') : $('#stage .sent.fr .tk[data-c="S"]');
  if (!de || !tok) return;
  const sr = st.getBoundingClientRect(), dr = de.getBoundingClientRect(), tr = tok.getBoundingClientRect();
  const W = wheelEl.offsetWidth || 540;
  const left = Math.max(8 - sr.left, Math.min(tr.left - sr.left - 30, document.documentElement.clientWidth - sr.left - W - 8));
  wheelEl.style.top = (st.offsetTop + dr.bottom - sr.top + 12) + 'px';
  wheelEl.style.left = (st.offsetLeft + left) + 'px';
  wheelEl.style.setProperty('--ax', Math.max(16, Math.min(W - 30, tr.left - sr.left - left + tr.width / 2 - 7)) + 'px');
}
function openWheel(anchor) { WH.open = true; WH.placed = false; WH.anchor = anchor; wheelEl.hidden = false; renderStage(); renderWheel(); wheelEl.focus({ preventScroll: true }); }
function closeWheel() { if (!WH.open) return; WH.open = false; wheelEl.hidden = true; renderStage(); }
document.addEventListener('pointerdown', e => {
  if (!WH.open) return;
  if (wheelEl.contains(e.target) || e.target.closest('#stage .sent .tk[data-c="S"], #stage .sent .tk.r-fin, #stage .sent .tk.r-aux, #stage .sent .tk.r-vf, #stage .sent .tk.r-refl')) return;
  closeWheel();
});
window.addEventListener('resize', () => { if (WH.open) placeWheel(); });
function renderTranslator() { if (NOSTAGE && WH.open) closeWheel(); renderStage(); if (WH.open) renderWheel(); }

/* =========================================================
   2 · SPRACHBÄUME
   ========================================================= */
const TS = { seed: 0, p: 0, row: 'pres', past: null, mode: 1, neg: false, view: 'bird', leaf: 0, bridge: { conj: 2, seed: 4, leaf: 3 } };
const ROWS = [['past', 'Vergangenheit'], ['pres', 'Gegenwart'], ['fut', 'Zukunft']];
const ROW_COL = { past: '#d39b3a', pres: '#3fae74', fut: '#9fdcb4' };
const swapP = p => ({ 0: 1, 1: 0, 4: 5, 5: 4 })[p] ?? p;
function seedBranches(s) {
  const own = Store.list('branch').filter(b => b.v === s.v).sort((a, b) => a.ts - b.ts).map(b => ({ fr: b.fr, de: b.de, t: b.t || '', deNeg: b.deNeg || '', own: b.id }));
  return s.b.map(b => ({ fr: b[0], de: b[1], t: b[2] || '', deNeg: b[3] || '' })).concat(own);
}
function rowTense(s, row) { return row === 'past' ? (TS.past || s.past) : row === 'fut' ? 'fut' : 'pres'; }
function leafFrame(s, b, p, tense, mode, neg) {
  const f = { subj: { p }, verb: s.v, tense, mode, neg: !!neg, comps: [], chain: null, qcustom: mode === 3 ? s.q : null, fem: false };
  if (b) { if (b.t === 'c') f.chain = { fr: b.fr, de: b.de }; else f.comps = [{ k: b.t === 't' ? 'adv' : 'raw', fr: b.fr, de: b.de, deNeg: b.deNeg, time: b.t === 't' }]; }
  return f;
}
function seedPhrase(s, p, tense) { const c = VG.cell({ subj: { p }, verb: s.v, comps: [], chain: null }, p, tense); return c; }

function renderGarden() {
  const n = D.SEEDS.length;
  let h = `<div class="garden-grid" style="--n:${n}"><div class="rl">Verb-Seeds</div>` + D.SEEDS.map(s => `<div class="sd">${esc(s.v)}<br><span style="opacity:.75;font-weight:500">${esc(VG.verbOf(s.v).de)}</span></div>`).join('');
  ROWS.forEach(([row, lbl]) => {
    h += `<div class="rl">${lbl}</div>`;
    D.SEEDS.forEach((s, i) => {
      const c = seedPhrase(s, TS.p, rowTense(s, row));
      const on = i === TS.seed && row === TS.row;
      h += `<button type="button" class="sapling ${on ? 'on' : ''}" data-seed="${i}" data-row="${row}" aria-label="${esc(c.fr)}"><svg viewBox="0 0 40 40" aria-hidden="true"><rect x="18.5" y="22" width="3" height="14" rx="1.5" fill="#b08a55"/><circle cx="20" cy="17" r="${row === 'fut' ? 8 : 12}" fill="${ROW_COL[row]}"/><circle cx="15" cy="14" r="${row === 'fut' ? 4 : 6}" fill="#fff" opacity=".18"/></svg><span>${esc(c.fr)}</span></button>`;
    });
  });
  $('#garden').innerHTML = h + '</div>';
}
$('#garden').addEventListener('click', e => {
  const b = e.target.closest('.sapling'); if (!b) return;
  TS.seed = +b.dataset.seed; TS.row = b.dataset.row; TS.leaf = 0; TS.past = null;
  renderTrees(true);
  $('#tree-fig').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

function renderTreeCtrl() {
  const s = D.SEEDS[TS.seed];
  $('#tree-ctrl').innerHTML = `
    <div class="seg" role="group" aria-label="Person">${VG.PERS.map((p, i) => `<button type="button" data-tp="${i}" aria-pressed="${TS.p === i}">${esc(p.fr)}</button>`).join('')}</div>
    <div class="seg" role="group" aria-label="Zeit">${ROWS.map(([r, l]) => `<button type="button" data-trow="${r}" aria-pressed="${TS.row === r}">${l}</button>`).join('')}</div>
    ${TS.row === 'past' ? `<div class="seg" role="group" aria-label="Vergangenheitsform">${[['pc', 'Passé composé'], ['imp', 'Imparfait']].map(([t, l]) => `<button type="button" data-tpast="${t}" aria-pressed="${rowTense(s, 'past') === t}">${l}</button>`).join('')}</div>` : ''}
    <div class="seg" role="group" aria-label="Modus">${['1 Aussage', '2 Ja/Nein', '3 Offen'].map((l, i) => `<button type="button" data-tmode="${i + 1}" aria-pressed="${TS.mode === i + 1}">${l}</button>`).join('')}</div>
    <label class="tg"><input type="checkbox" id="t-neg" ${TS.neg ? 'checked' : ''}> Verneinung</label>
    <div class="seg" role="group" aria-label="Ansicht">${[['bird', 'Vogelperspektive'], ['farm', 'Vor dem Baum']].map(([v, l]) => `<button type="button" data-tview="${v}" aria-pressed="${TS.view === v}">${l}</button>`).join('')}</div>`;
}
$('#tree-ctrl').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.tp) TS.p = +d.tp; else if (d.trow) TS.row = d.trow; else if (d.tpast) TS.past = d.tpast;
  else if (d.tmode) TS.mode = +d.tmode; else if (d.tview) TS.view = d.tview; else return;
  renderTrees(!!(d.tview || d.trow));
});
$('#tree-ctrl').addEventListener('change', e => { if (e.target.id === 't-neg') { TS.neg = e.target.checked; renderTrees(); } });

function textW(s, px) { return Math.max(40, s.length * px); }
function drawTree(grow) {
  const svg = $('#tree-svg'), fig = $('#tree-fig');
  const W = fig.clientWidth, H = fig.clientHeight;
  if (!W || !H) return;
  const s = D.SEEDS[TS.seed], tense = rowTense(s, TS.row);
  const br = seedBranches(s);
  const small = W < 520;
  const qp = TS.mode === 1 ? TS.p : TS.p;
  // Seed-Beschriftung
  let seedFr, seedDe;
  if (TS.mode === 3) { const f = leafFrame(s, null, qp, tense, 3, TS.neg); seedFr = frText(f); seedDe = deText(f); }
  else { const c = VG.cell({ subj: { p: qp }, verb: s.v, neg: TS.neg, comps: [], chain: null }, qp, tense); seedFr = (TS.mode === 2 ? 'est-ce que ' + c.fr.charAt(0).toLowerCase() + c.fr.slice(1) : c.fr) + ' …'; seedDe = c.de + ' …'; }
  const fpx = small ? 7.2 : 8.4;
  let out = '';
  const pathLen = (x1, y1, x2, y2) => Math.round(Math.hypot(x2 - x1, y2 - y1) * 1.25);
  const leafBox = (b, x, y, i) => {
    const w = Math.min(small ? 150 : 210, textW(b.fr, fpx) + 22), h = 40;
    x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x)); y = Math.max(h / 2 + 6, Math.min(H - h / 2 - 6, y));
    const on = i === TS.leaf;
    return `<g class="leaf ${on ? 'on' : ''}" data-leaf="${i}" tabindex="0" role="button" aria-label="${esc(b.fr)}"><rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="20"/><text class="f" x="${x}" y="${y - 2}" text-anchor="middle">${esc(trunc(b.fr, Math.floor((w - 16) / fpx)))}</text><text class="d" x="${x}" y="${y + 13}" text-anchor="middle">${esc(trunc(b.de, Math.floor((w - 16) / 6.2)))}</text></g>`;
  };
  const sw = Math.min(W - 30, textW(seedFr, 9.6) + 34);
  if (TS.view === 'bird') {
    const cx = W / 2, cy = H / 2, R = Math.min(W / 2 - (small ? 70 : 110), H / 2 - 40);
    // Kronen-Ringe aus der Vogelperspektive
    out += `<circle cx="${cx}" cy="${cy}" r="${R + 34}" fill="var(--leaf)" opacity=".08"/><circle cx="${cx}" cy="${cy}" r="${R * .68}" fill="var(--leaf)" opacity=".09"/><circle cx="${cx}" cy="${cy}" r="${R * .36}" fill="var(--leaf)" opacity=".1"/>`;
    const n = br.length;
    br.forEach((b, i) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / n;
      const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * .92;
      const mx = cx + Math.cos(a + .35) * R * .5, my = cy + Math.sin(a + .35) * R * .5;
      out += `<path class="branch" style="--len:${pathLen(cx, cy, x, y)}" stroke-width="${i === TS.leaf ? 7 : 5}" d="M${cx},${cy} Q${mx},${my} ${x},${y}"/>`;
    });
    br.forEach((b, i) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / n;
      out += leafBox(b, cx + Math.cos(a) * R, cy + Math.sin(a) * R * .92, i);
    });
    out += `<rect x="${cx - sw / 2}" y="${cy - 30}" width="${sw}" height="60" rx="30" fill="var(--field)"/><text class="seedlbl" x="${cx}" y="${cy + 1}" text-anchor="middle">${esc(trunc(seedFr, Math.floor(sw / 9.6)))}</text><text class="seedlbl2" x="${cx}" y="${cy + 19}" text-anchor="middle">${esc(trunc(seedDe, 40))}</text>`;
  } else {
    const gy = H - 26, tx = W / 2, ty = H * .56;
    out += `<rect x="0" y="${gy}" width="${W}" height="26" fill="var(--bg3)"/>`;
    out += `<path d="M${tx - 14},${gy} C${tx - 8},${gy - 60} ${tx - 6},${ty + 30} ${tx},${ty} C${tx + 6},${ty + 30} ${tx + 8},${gy - 60} ${tx + 14},${gy}Z" fill="#8a6a3f"/>`;
    const n = br.length;
    const pos = br.map((b, i) => {
      const fx = n === 1 ? .5 : i / (n - 1);
      const x = W * .1 + fx * W * .8;
      const y = 36 + (i % 2 ? 1 : 0) * (H * .17) + Math.abs(fx - .5) * H * .22;
      return [x, y];
    });
    pos.forEach(([x, y], i) => {
      const fork = [tx + (x - tx) * .35, ty - (ty - y) * .45];
      out += `<path class="branch" style="--len:${pathLen(tx, ty, x, y) + 40}" stroke-width="${i === TS.leaf ? 8 : 6}" d="M${tx},${ty} C${tx},${ty - 40} ${fork[0]},${fork[1] + 30} ${fork[0]},${fork[1]} S${x},${y + 50} ${x},${y}"/>`;
    });
    br.forEach((b, i) => { out += leafBox(b, pos[i][0], pos[i][1], i); });
    out += `<rect x="${tx - sw / 2}" y="${gy - 70}" width="${sw}" height="54" rx="12" fill="var(--field)"/><text class="seedlbl" x="${tx}" y="${gy - 46}" text-anchor="middle">${esc(trunc(seedFr, Math.floor(sw / 9.6)))}</text><text class="seedlbl2" x="${tx}" y="${gy - 27}" text-anchor="middle">${esc(trunc(seedDe, 40))}</text>`;
  }
  svg.innerHTML = out;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  fig.classList.toggle('grow', !!grow);
  if (grow) { fig.classList.remove('grow'); void fig.offsetWidth; fig.classList.add('grow'); }
}
const trunc = (s, n) => s.length > n ? s.slice(0, Math.max(1, n - 1)) + '…' : s;
const treeRO = new ResizeObserver(() => drawTree(false));
treeRO.observe($('#tree-fig'));
$('#tree-svg').addEventListener('click', e => { const g = e.target.closest('.leaf'); if (g) { TS.leaf = +g.dataset.leaf; renderTrees(); } });
$('#tree-svg').addEventListener('keydown', e => { const g = e.target.closest('.leaf'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); TS.leaf = +g.dataset.leaf; renderTrees(); } });

function lcFirst(s) { return s.replace(/^(Je|Tu|Il|Elle|Nous|Vous|Ils|Elles|J')/, m => m.toLowerCase()); }
function renderTreeDetail() {
  const s = D.SEEDS[TS.seed], br = seedBranches(s);
  if (TS.leaf >= br.length) TS.leaf = 0;
  const b = br[TS.leaf], tense = rowTense(s, TS.row);
  let main, ans = [];
  const sent = f => { const r = VG.sentence(f); return { f, frT: r.fr, deT: r.de, fr: VG.toText(r.fr, 'fr'), de: VG.toText(r.de, 'de') }; };
  if (TS.mode === 1) main = sent(leafFrame(s, b, TS.p, tense, 1, TS.neg));
  else if (TS.mode === 2) {
    main = sent(leafFrame(s, b, TS.p, tense, 2, TS.neg));
    const yes = sent(leafFrame(s, b, swapP(TS.p), tense, 1, false)), no = sent(leafFrame(s, b, swapP(TS.p), tense, 1, true));
    ans = [['Oui, ' + lcFirst(yes.fr), 'Ja, ' + yes.de.charAt(0).toLowerCase() + yes.de.slice(1), yes.f], ['Non, ' + lcFirst(no.fr), 'Nein, ' + no.de.charAt(0).toLowerCase() + no.de.slice(1), no.f]];
  } else {
    main = sent(leafFrame(s, null, TS.p, tense, 3, TS.neg));
    const a = sent(leafFrame(s, b, swapP(TS.p), tense, 1, false));
    ans = [[a.fr, a.de, a.f]];
  }
  const fixDe = t => t.replace(/^(Ja|Nein), (ich|du|er|sie|wir|ihr) /, (m, a, p) => a + ', ' + p + ' ');
  $('#tree-detail').innerHTML = `
    <div class="card" style="display:grid;gap:10px">
      <div class="muted small">${TS.mode === 1 ? '1 · Aussage' : TS.mode === 2 ? '2 · Ja/Nein-Frage' : '3 · Offene Frage'} · ${esc((VG.TENSES.find(t => t.id === tense) || {}).fr || '')}</div>
      <div class="sent" style="font-size:clamp(20px,2.2vw,26px)">${tokHTML(main.frT, 'fr', false)}</div>
      <div class="sent de">${tokHTML(main.deT, 'de', false)}</div>
      <div class="row">
        <button class="btn sm" data-a="spk" type="button">${IC.spk} Anhören</button>
        <button class="btn sm" data-a="save" type="button">${IC.star} Speichern</button>
        <button class="btn sm" data-a="open" type="button">${IC.go} Im Übersetzer umbauen</button>
      </div>
      ${ans.map((a, i) => `<div class="answer"><div class="small muted">Antwort${ans.length > 1 ? (i ? ' (verneint)' : '') : ''} – zurück zu 1:</div><div style="font-family:Literata,serif;font-size:18px">${esc(a[0])}</div><div class="muted">${esc(fixDe(a[1]))}</div><button class="btn sm ghost" data-ans="${i}" type="button">${IC.spk} Anhören</button></div>`).join('')}
    </div>
    <div class="card" style="display:grid;gap:8px">
      <h3>Neuer Ast für „${esc(s.v)}“</h3>
      <div class="small muted">Eigene Vokabel, die den Satz vervollständigt. ${AI() ? 'Nur Deutsch eingeben und „Übersetzen“ – oder beides selbst.' : 'Französisch und Deutsch eingeben.'}</div>
      <input type="text" id="nb-fr" placeholder="Französisch, z. B. au marché">
      <input type="text" id="nb-de" placeholder="Deutsch, z. B. auf den Markt">
      <div class="row"><button class="btn sm pri" data-a="addb" type="button">${IC.plus} Ast pflanzen</button>${AI() ? `<button class="btn sm" data-a="trb" type="button">${IC.spark} Übersetzen</button>` : ''}
      ${b.own ? `<button class="btn sm" data-a="delb" type="button">${IC.del} Diesen Ast entfernen</button>` : ''}</div>
    </div>`;
  $('#tree-detail').onclick = async e => {
    const x = e.target.closest('button'); if (!x) return;
    const d = x.dataset;
    if (d.a === 'spk') speak(main.fr);
    else if (d.ans !== undefined) speak(ans[+d.ans][0]);
    else if (d.a === 'save') savePhraseDialog(main.fr, main.de);
    else if (d.a === 'open') {
      const f = clone(main.f); if (f.mode === 3) { f.mode = 1; f.comps = leafFrame(s, b, TS.p, tense, 1).comps; f.chain = leafFrame(s, b, TS.p, tense, 1).chain; } f.qcustom = null;
      F = f; SEL = null; NOSTAGE = false; $('#tr-in').value = main.de; showResult({ src: main.de, fr: frText(F), de: deText(F), from: 'de', local: true }); renderTranslator(); location.hash = 'uebersetzer';
    }
    else if (d.a === 'addb') {
      const fr = $('#nb-fr').value.trim(), de = $('#nb-de').value.trim();
      if (!fr || !de) { toast('Bitte beide Felder ausfüllen'); return; }
      Store.put('b_' + Date.now().toString(36), { kind: 'branch', v: s.v, fr, de, t: (VG.verbOf(s.v).modal || VG.verbOf(s.v).zu) && !/\s/.test(fr) && /er$|ir$|re$/.test(fr) ? 'c' : '', ts: Date.now() });
      TS.leaf = seedBranches(s).length - 1; toast('Neuer Ast gepflanzt'); renderTrees(true);
    }
    else if (d.a === 'trb') {
      const de = $('#nb-de').value.trim(); if (!de) { toast('Erst Deutsch eingeben'); return; }
      x.disabled = true; x.innerHTML = '<span class="spin"></span>';
      try {
        const r = await ask(`Ergänze den Satzanfang mit dem französischen Verb "${s.v}" (deutsch "${VG.verbOf(s.v).de}"). Übersetze nur die Ergänzung "${de}" so, dass "${VG.cell({ subj: { p: 0 }, verb: s.v, comps: [] }, 0, 'pres').fr} + Ergänzung" korrektes Französisch ist. Antworte NUR mit JSON: {"fr":"Ergänzung auf Französisch","de":"Ergänzung auf Deutsch, wie sie nach dem deutschen Verb steht"}`, 'quick');
        if (r && r.fr) { $('#nb-fr').value = r.fr; if (r.de) $('#nb-de').value = r.de; }
      } catch (err) { toast(askErr(err)); }
      x.disabled = false; x.innerHTML = IC.spark + ' Übersetzen';
    }
    else if (d.a === 'delb' && b.own) { Store.del(b.own); TS.leaf = 0; renderTrees(true); }
  };
}

function renderBridge() {
  const s = D.SEEDS[TS.seed], br = seedBranches(s), b = br[TS.leaf] || br[0];
  const B = TS.bridge;
  const s2 = D.SEEDS[B.seed] || D.SEEDS[0], br2 = seedBranches(s2); if (B.leaf >= br2.length) B.leaf = 0;
  const conj = D.BRIDGES[B.conj];
  const tA = rowTense(s, TS.row);
  const fa = leafFrame(s, b, TS.p, tA, 1, TS.neg), fb = leafFrame(s2, br2[B.leaf], TS.p, 'pres', 1, false);
  const A = VG.sentence(fa), Bs = VG.sentence(fb);
  // Französisch
  const aFr = A.fr.filter(t => t.r !== 'p');
  const bFr = Bs.fr.filter(t => t.r !== 'p').map((t, i) => i === 0 ? Object.assign({}, t) : t);
  let cfr = conj.fr;
  if (/que$/.test(cfr) && VG.vowelStart(bFr[0].w)) cfr = cfr.slice(0, -1) + "'";
  const frT = [...aFr, ...(conj.fr === 'et' ? [] : [{ w: ',', r: 'p' }]), { w: cfr, r: 'conj' }, ...bFr, { w: '.', r: 'p' }];
  // Deutsch
  const aDe = A.de.filter(t => t.r !== 'p');
  let bDe;
  if (conj.sub) bDe = VG.subordinateDE(fb);
  else if (conj.inv) { bDe = VG.sentence(Object.assign({}, fb, { mode: 2 })).de.filter(t => t.r !== 'p'); }
  else bDe = Bs.de.filter(t => t.r !== 'p');
  bDe = bDe.map((t, i) => i === 0 && t.r === 'subj' ? Object.assign({}, t, { w: t.w.toLowerCase() === 'sie' || t.w === 'ich' || /^(du|er|wir|ihr)$/i.test(t.w) ? t.w.toLowerCase() : t.w }) : t);
  const deT = [...aDe, ...(conj.de === 'und' ? [] : [{ w: ',', r: 'p' }]), { w: conj.de, r: 'conj' }, ...bDe, { w: '.', r: 'p' }];
  const frS = VG.toText(frT, 'fr'), deS = VG.toText(deT, 'de');
  $('#bridge').innerHTML = `<h2>Brücke bauen</h2>
    <p class="muted small" style="margin:0 0 12px">Komplexere Gedanken verbinden einfach zwei Bäume. Achtung im Deutschen: nach <b>weil</b> und <b>wenn</b> rutscht das Verb ans Ende, nach <b>deshalb</b> steht es direkt dahinter.</p>
    <div class="row" style="margin-bottom:12px">
      <span class="small muted" style="font-weight:700">„${esc(b.fr)}“</span>
      <div class="seg" role="group" aria-label="Verbindungswort">${D.BRIDGES.map((c, i) => `<button type="button" data-bc="${i}" aria-pressed="${B.conj === i}">${esc(c.fr)} · ${esc(c.de)}</button>`).join('')}</div>
      <select id="br-seed" aria-label="Zweiter Baum" style="width:auto">${D.SEEDS.map((x, i) => `<option value="${i}" ${i === B.seed ? 'selected' : ''}>${esc(x.v)}</option>`).join('')}</select>
      <select id="br-leaf" aria-label="Ast" style="width:auto">${br2.map((x, i) => `<option value="${i}" ${i === B.leaf ? 'selected' : ''}>${esc(x.fr)}</option>`).join('')}</select>
    </div>
    <div class="sent" style="font-size:clamp(19px,2vw,24px)">${tokHTML(frT, 'fr', false)}</div>
    <div class="sent de">${tokHTML(deT, 'de', false)}</div>
    <div class="row" style="margin-top:8px"><button class="btn sm" data-a="bspk" type="button">${IC.spk} Anhören</button><button class="btn sm" data-a="bsave" type="button">${IC.star} Speichern</button></div>`;
  $('#bridge').onclick = e => {
    const x = e.target.closest('button'); if (!x) return;
    if (x.dataset.bc) { B.conj = +x.dataset.bc; renderBridge(); }
    if (x.dataset.a === 'bspk') speak(frS);
    if (x.dataset.a === 'bsave') savePhraseDialog(frS, deS);
  };
  $('#bridge').onchange = e => {
    if (e.target.id === 'br-seed') { B.seed = +e.target.value; B.leaf = 0; }
    if (e.target.id === 'br-leaf') B.leaf = +e.target.value;
    renderBridge();
  };
}
function renderTrees(grow) { renderGarden(); renderTreeCtrl(); drawTree(grow); renderTreeDetail(); renderBridge(); }

/* =========================================================
   3 · MEINE SÄTZE
   ========================================================= */
const PH = { q: '', cat: 'Alle', flash: false, idx: 0, show: false, order: [] };
$('#ph-q').addEventListener('input', e => { PH.q = e.target.value; renderPhrases(); });
$('#ph-flash').addEventListener('click', () => { PH.flash = !PH.flash; PH.idx = 0; PH.show = false; PH.order = []; renderPhrases(); });
$('#ph-add').addEventListener('click', () => {
  modal(`<h2>Satz hinzufügen</h2>
    <label class="small muted">Deutsch<input type="text" id="na-de" placeholder="z. B. Wo ist die nächste Apotheke?"></label>
    <label class="small muted">Französisch ${AI() ? '(leer lassen = Claude übersetzt)' : ''}<input type="text" id="na-fr"></label>
    <label class="small muted">Thema<select id="na-cat">${D.CATS.map(c => `<option ${c === 'Eigene' ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
    <div class="row"><button class="btn pri" id="na-ok">${IC.star} Speichern</button><button class="btn" data-close>Abbrechen</button></div>`, c => {
    $('#na-ok', c).onclick = async () => {
      let de = $('#na-de', c).value.trim(), fr = $('#na-fr', c).value.trim(), cat = $('#na-cat', c).value;
      if (!de && !fr) return;
      if (!fr || !de) {
        const btn = $('#na-ok', c); btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Übersetze';
        try {
          const r = await ask(`Übersetze für eine Französisch-Lern-App natürlich und alltagstauglich. Antworte NUR mit JSON {"fr":"…","de":"…","category":"${D.CATS.join('"|"')}"}. Satz: ${JSON.stringify(de || fr)}`, 'quick');
          fr = fr || r.fr; de = de || r.de; if (cat === 'Eigene' && D.CATS.includes(r.category)) cat = r.category;
        } catch (e) { toast(askErr(e)); btn.disabled = false; btn.innerHTML = IC.star + ' Speichern'; return; }
      }
      Store.put('p_' + Date.now().toString(36), { kind: 'phrase', fr, de, cat, ts: Date.now(), known: 0 });
      closeModal(); toast('Gespeichert');
    };
  });
});
function phraseRow(p, kind) {
  return `<div class="pitem" data-id="${esc(p.id || '')}" data-kind="${kind}">
    <div><div class="f">${esc(p.fr)}</div><div class="d">${esc(p.de)}${kind === 'own' ? `<span class="tag">${esc(p.cat)}</span>` : ''}${kind === 'hist' ? ` <span class="cnt">${p.count}× übersetzt</span>` : ''}</div></div>
    <div class="acts">
      <button class="btn sm ghost" data-a="spk" title="Anhören" aria-label="Anhören" type="button">${IC.spk}</button>
      <button class="btn sm ghost" data-a="open" title="Im Übersetzer öffnen" aria-label="Im Übersetzer öffnen" type="button">${IC.go}</button>
      ${kind === 'own' ? `<select data-a="cat" aria-label="Thema" style="width:auto;padding:5px 8px;font-size:14px">${D.CATS.map(c => `<option ${c === p.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>` : `<button class="btn sm" data-a="keep" type="button">${IC.star} Speichern</button>`}
      ${kind !== 'starter' ? `<button class="btn sm ghost" data-a="del" title="Löschen" aria-label="Löschen" type="button">${IC.del}</button>` : ''}
    </div></div>`;
}
function renderPhrases() {
  const own = Store.list('phrase').sort((a, b) => b.ts - a.ts);
  const hist = Store.list('hist').sort((a, b) => b.count - a.count || b.ts - a.ts);
  const starter = D.STARTER.map(([cat, fr, de], i) => ({ id: 's' + i, cat, fr, de }));
  const q = norm(PH.q);
  const match = p => (!q || norm(p.fr + ' ' + p.de).includes(q)) && (PH.cat === 'Alle' || p.cat === PH.cat);
  const counts = {}; own.forEach(p => counts[p.cat] = (counts[p.cat] || 0) + 1);
  $('#ph-cats').innerHTML = ['Alle', ...D.CATS].map(c => `<button class="chip" type="button" data-cat="${esc(c)}" aria-pressed="${PH.cat === c}">${esc(c)}${c !== 'Alle' && counts[c] ? ` · ${counts[c]}` : ''}</button>`).join('');
  $('#ph-flash').textContent = PH.flash ? 'Liste zeigen' : 'Lernkarten';
  const body = $('#ph-body');
  if (PH.flash) {
    const deck = (own.length ? own : starter).filter(match);
    if (!deck.length) { body.innerHTML = '<div class="empty">Keine Karten für diesen Filter.</div>'; return; }
    if (PH.order.length !== deck.length) { PH.order = deck.map((_, i) => i).sort(() => Math.random() - .5); PH.idx = 0; }
    const card = deck[PH.order[PH.idx % deck.length]];
    body.innerHTML = `<div class="card flash" id="fl" tabindex="0" role="button" aria-label="Karte umdrehen">
      <div class="muted small">Karte ${PH.idx % deck.length + 1} von ${deck.length}${own.length ? '' : ' · aus dem Startpaket'} · ${esc(card.cat)}</div>
      <div class="q">${esc(card.de)}</div>
      ${PH.show ? `<div class="a">${esc(card.fr)}</div>` : '<div class="muted">Wie heißt das auf Französisch? Klick zum Aufdecken.</div>'}
      </div>
      <div class="row" style="justify-content:center;margin-top:12px">
        <button class="btn" data-f="spk" type="button">${IC.spk} Anhören</button>
        <button class="btn" data-f="again" type="button">Nochmal</button>
        <button class="btn pri" data-f="ok" type="button">Wusste ich ${IC.go}</button>
      </div>`;
    body.onclick = e => {
      if (e.target.closest('#fl')) { PH.show = !PH.show; renderPhrases(); return; }
      const b = e.target.closest('[data-f]'); if (!b) return;
      if (b.dataset.f === 'spk') { speak(card.fr); return; }
      if (b.dataset.f === 'ok' && card.id && Store.items.get(card.id)) Store.put(card.id, Object.assign({}, Store.items.get(card.id), { known: (card.known || 0) + 1 }));
      PH.idx++; PH.show = false; renderPhrases();
    };
    return;
  }
  const ownF = own.filter(match), histF = hist.filter(match).slice(0, 12), starF = starter.filter(match);
  let h = '';
  h += `<details class="sec" open><summary>Oft übersetzt</summary>${histF.length ? `<div class="plist">${histF.map(p => phraseRow(p, 'hist')).join('')}</div>` : '<div class="empty">Noch leer. Alles, was du im Übersetzer eingibst, landet hier – sortiert danach, wie oft du es brauchst.</div>'}</details>`;
  h += `<details class="sec" open><summary>Meine Sätze (${ownF.length})</summary>`;
  if (!ownF.length) h += `<div class="empty">Noch keine eigenen Sätze${PH.cat !== 'Alle' ? ' in „' + esc(PH.cat) + '“' : ''}. Speichere sie im Übersetzer, in den Bäumen oder aus dem Startpaket.</div>`;
  else {
    const groups = {}; ownF.forEach(p => (groups[p.cat] = groups[p.cat] || []).push(p));
    h += D.CATS.filter(c => groups[c]).map(c => `<h3 style="margin-top:14px">${esc(c)}</h3><div class="plist">${groups[c].map(p => phraseRow(p, 'own')).join('')}</div>`).join('');
  }
  h += `</details><details class="sec" ${own.length ? '' : 'open'}><summary>Startpaket (${starF.length})</summary><div class="plist">${starF.map(p => phraseRow(p, 'starter')).join('')}</div></details>`;
  body.innerHTML = h;
  body.onclick = e => {
    const b = e.target.closest('[data-a]'); if (!b || b.tagName === 'SELECT') return;
    const row = b.closest('.pitem'), kind = row.dataset.kind, id = row.dataset.id;
    const p = kind === 'starter' ? starter.find(x => x.id === id) : Object.assign({ id }, Store.items.get(id));
    if (!p) return;
    const a = b.dataset.a;
    if (a === 'spk') speak(p.fr);
    else if (a === 'open') { $('#tr-in').value = p.de || p.src; location.hash = 'uebersetzer'; if (AI()) translate(p.de || p.src); }
    else if (a === 'keep') savePhraseDialog(p.fr, p.de, p.cat);
    else if (a === 'del') Store.del(id);
  };
  body.onchange = e => {
    const s = e.target; if (s.dataset.a !== 'cat') return;
    const id = s.closest('.pitem').dataset.id; const p = Store.items.get(id);
    if (p) Store.put(id, Object.assign({}, p, { cat: s.value }));
  };
}
$('#ph-cats').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (b) { PH.cat = b.dataset.cat; PH.order = []; renderPhrases(); } });

/* =========================================================
   4 · LESEN
   ========================================================= */
const RD = { id: 'journee', sel: null, grp: null, hide: false };
const LVL = ['leicht', 'mittel', 'fortgeschritten'];
function allTexts() { return D.TEXTS.concat(Store.list('text').sort((a, b) => a.ts - b.ts).map(t => Object.assign({ own: true }, t))); }
function parseS(str, si, lang) {
  return String(str).split(/(\s+)/).map(tok => {
    if (/^\s+$/.test(tok) || !tok) return tok;
    const m = /^(.*?)\{(\d+)\}(.*)$/.exec(tok);
    if (m) return `<span class="w" data-s="${si}" data-g="${m[2]}" data-l="${lang}">${esc(m[1])}</span>${esc(m[3])}`;
    const m2 = /^([«„“"(]*)(.*?)([.,;:!?»“”")]*)$/.exec(tok);
    if (m2 && m2[2] && /[\p{L}]/u.test(m2[2])) return `${esc(m2[1])}<span class="w" data-s="${si}" data-l="${lang}">${esc(m2[2])}</span>${esc(m2[3])}`;
    return esc(tok);
  }).join('');
}
const plain = s => String(s).replace(/\{\d+\}/g, '');
function renderLib() {
  const T = allTexts();
  let h = `<div class="row"><button class="btn sm pri" id="rd-gen" type="button" ${AI() ? '' : 'disabled title="Braucht Claude"'}>${IC.spark} Text generieren</button><button class="btn sm" id="rd-paste" type="button" ${AI() ? '' : 'disabled title="Braucht Claude"'}>${IC.plus} Text einfügen</button></div>`;
  LVL.forEach(l => {
    const ts = T.filter(t => t.lvl === l); if (!ts.length) return;
    h += `<div><h3><span class="lvl ${l}">${l}</span></h3>${ts.map(t => `<button class="t" type="button" data-t="${esc(t.id)}" aria-current="${RD.id === t.id}"><b>${esc(t.title)}</b><span>${esc(t.sub || '')}${t.own ? ' · eigener Text' : ''}</span></button>`).join('')}</div>`;
  });
  if (!AI()) h += '<div class="small muted">Neue Texte generieren und einfügen: API-Key in den Einstellungen eintragen oder in der Claude-Ansicht öffnen.</div>';
  $('#lib').innerHTML = h;
}
$('#lib').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.t) { RD.id = b.dataset.t; RD.sel = null; RD.grp = null; renderReader(); renderLib(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  if (b.id === 'rd-gen') genDialog();
  if (b.id === 'rd-paste') pasteDialog();
});
function renderReader() {
  const t = allTexts().find(x => x.id === RD.id) || D.TEXTS[0];
  RD.id = t.id;
  const rows = t.s.map((p, i) => `<div class="s fr ${RD.sel === i ? 'on' : ''}" data-s="${i}">${parseS(p[0], i, 'fr')}</div><div class="s de ${RD.sel === i ? 'on' : ''} ${RD.hide ? 'hid' : ''}" data-s="${i}">${parseS(p[1], i, 'de')}</div>`).join('');
  $('#reader').innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:12px">
      <div><h2 style="margin:0"><span class="lvl ${esc(t.lvl)}">${esc(t.lvl)}</span>${esc(t.title)}</h2><div class="small muted">${esc(t.sub || '')}</div></div>
      <div class="row"><label class="tg"><input type="checkbox" id="rd-hide" ${RD.hide ? 'checked' : ''}> Deutsch verdecken</label>
      <button class="btn sm" id="rd-all" type="button">${IC.spk} Alles vorlesen</button>
      ${t.own ? `<button class="btn sm" id="rd-del" type="button">${IC.del} Text löschen</button>` : ''}</div></div>
    <div class="par"><div class="h">Français</div><div class="h de">Deutsch</div>${rows}</div>`;
  applyHL();
  renderPop(t);
}
function applyHL() {
  $$('#reader .w.hl').forEach(w => w.classList.remove('hl'));
  if (RD.grp) $$(`#reader .w[data-s="${RD.grp.s}"]`).forEach(w => { if (RD.grp.g ? w.dataset.g === RD.grp.g : w === RD.grp.el) w.classList.add('hl'); });
}
$('#reader').addEventListener('click', e => {
  const t = allTexts().find(x => x.id === RD.id);
  if (e.target.id === 'rd-all') { speakText(t); return; }
  if (e.target.id === 'rd-del') { Store.del(RD.id); RD.id = 'journee'; return; }
  const w = e.target.closest('.w'), s = e.target.closest('.s');
  if (!s) return;
  const si = +s.dataset.s;
  if (RD.sel !== si) { RD.sel = si; $$('#reader .s').forEach(x => x.classList.toggle('on', +x.dataset.s === si)); }
  RD.grp = w ? { s: si, g: w.dataset.g || null, el: w, word: w.textContent, lang: w.dataset.l } : null;
  applyHL(); renderPop(t);
});
$('#reader').addEventListener('change', e => { if (e.target.id === 'rd-hide') { RD.hide = e.target.checked; $$('#reader .s.de').forEach(x => x.classList.toggle('hid', RD.hide)); } });
async function speakText(t) {
  const lines = t.s.map(p => plain(p[0]));
  speak(lines.join(' '), 'fr');
}
function grpText(si, g, lang) { return $$(`#reader .w[data-s="${si}"][data-l="${lang}"][data-g="${g}"]`).map(w => w.textContent).join(' '); }
function renderPop(t) {
  const pop = $('#pop');
  if (RD.sel === null || !t) { pop.classList.remove('on'); return; }
  const pair = t.s[RD.sel];
  const frS = plain(pair[0]), deS = plain(pair[1]);
  let top = '';
  if (RD.grp) {
    const G = RD.grp;
    if (G.g) { top = `<div class="pair"><b>${esc(grpText(G.s, G.g, 'fr'))}</b> <span class="muted">↔</span> ${esc(grpText(G.s, G.g, 'de'))}</div>`; }
    else top = `<div class="pair"><b>${esc(G.word)}</b></div>`;
  }
  pop.innerHTML = `<div class="card">${top}
    <div class="small"><span style="font-family:Literata,serif">${esc(frS)}</span><br><span class="muted">${esc(deS)}</span></div>
    <div id="wexp" class="small"></div>
    <div class="row">
      ${RD.grp ? `<button class="btn sm" data-p="w" type="button">${IC.spk} Wort</button>` : ''}
      <button class="btn sm" data-p="s" type="button">${IC.spk} Satz</button>
      ${RD.grp && AI() ? `<button class="btn sm" data-p="x" type="button">${IC.spark} Wort erklären</button>` : ''}
      <button class="btn sm" data-p="save" type="button">${IC.star} Satz speichern</button>
      <button class="btn sm ghost" data-p="close" type="button">Schließen</button>
    </div></div>`;
  pop.classList.add('on');
  pop.onclick = async e => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    const a = b.dataset.p;
    const wordFr = RD.grp ? (RD.grp.g ? grpText(RD.grp.s, RD.grp.g, 'fr') : RD.grp.word) : '';
    if (a === 'w') speak(RD.grp.lang === 'de' && !RD.grp.g ? RD.grp.word : wordFr, RD.grp.lang === 'de' && !RD.grp.g ? 'de' : 'fr');
    if (a === 's') speak(frS);
    if (a === 'save') savePhraseDialog(frS, deS);
    if (a === 'close') { RD.sel = null; RD.grp = null; $$('#reader .s.on').forEach(x => x.classList.remove('on')); applyHL(); pop.classList.remove('on'); }
    if (a === 'x') {
      b.disabled = true; b.innerHTML = '<span class="spin"></span>';
      const word = RD.grp.lang === 'fr' ? RD.grp.word : wordFr || RD.grp.word;
      try {
        const r = await ask(`Erkläre für Deutschsprachige, die Französisch lernen, das Wort "${word}" im Satz: "${frS}". Antworte NUR mit JSON {"lemma":"Grundform","art":"Wortart (+ Genus bei Nomen, Infinitiv+Zeit bei Verben)","de":"Bedeutung hier","tipp":"ein kurzer Merktipp oder Grammatikhinweis","bsp_fr":"kurzer Beispielsatz","bsp_de":"Übersetzung"}`, 'quick');
        $('#wexp').innerHTML = `<div class="answer" style="display:grid;gap:2px"><div><b style="font-family:Literata,serif;font-size:17px">${esc(r.lemma)}</b> <span class="muted">· ${esc(r.art)}</span> – ${esc(r.de)}</div><div class="muted">${esc(r.tipp)}</div><div><span style="font-family:Literata,serif">${esc(r.bsp_fr)}</span> <span class="muted">– ${esc(r.bsp_de)}</span></div></div>`;
      } catch (err) { toast(askErr(err)); }
      b.disabled = false; b.innerHTML = IC.spark + ' Wort erklären';
    }
  };
}
const GEN_FMT = `Format: JSON {"title":"französischer Titel","sub":"kurze deutsche Unterzeile","s":[["französischer Satz","deutscher Satz"], ...]}. Markiere in JEDEM Satzpaar zusammengehörige Wörter mit derselben Zahl in geschweiften Klammern direkt am Wortende, z. B. ["Le{1} chat{1} dort{2}.","Die{1} Katze{1} schläft{2}."] – Zahlen pro Satz ab 1, jedes Wort mit Bedeutung bekommt eine Marke, Satzzeichen stehen nach der Klammer. Antworte NUR mit dem JSON.`;
function genDialog() {
  const topics = ['Le Petit Prince – kurze Nacherzählung in eigenen Worten', 'Kindergeschichte mit Tieren', 'Ein Tag in Paris', 'Ein Brief an eine Freundin', 'Einfache Nachrichtenmeldung', 'Ein Märchen'];
  modal(`<h2>Text generieren</h2>
    <label class="small muted">Niveau<select id="g-lvl">${LVL.map(l => `<option>${l}</option>`).join('')}</select></label>
    <label class="small muted">Thema<input type="text" id="g-top" placeholder="z. B. Ein Abend am Meer"></label>
    <div class="row">${topics.map(t => `<button class="chip" type="button" data-top="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <label class="small muted">Länge<select id="g-len"><option value="6">kurz (6 Sätze)</option><option value="10" selected>mittel (10 Sätze)</option><option value="16">lang (16 Sätze)</option></select></label>
    <div class="row"><button class="btn pri" id="g-ok">${IC.spark} Generieren</button><button class="btn" data-close>Abbrechen</button></div>`, c => {
    c.onclick = e => { const b = e.target.closest('[data-top]'); if (b) $('#g-top', c).value = b.dataset.top; };
    $('#g-ok', c).onclick = async () => {
      const lvl = $('#g-lvl', c).value, top = $('#g-top', c).value.trim() || 'Alltag', n = $('#g-len', c).value;
      const btn = $('#g-ok', c); btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Schreibe';
      const lv = { leicht: 'A1–A2: sehr kurze Sätze, Präsens, häufige Wörter', mittel: 'B1: Passé composé und Imparfait, normale Sätze', fortgeschritten: 'B2–C1: literarischer Stil, reicher Wortschatz' }[lvl];
      try {
        const r = await ask(`Schreibe einen eigenen, originellen französischen Lesetext für Deutschsprachige. Niveau ${lvl} (${lv}). Thema: ${top}. Genau ${n} Sätze, mit treuer deutscher Übersetzung Satz für Satz. Bei bekannten Werken nur in eigenen Worten nacherzählen, nicht zitieren. ${GEN_FMT}`, 'default');
        saveText(r, lvl); closeModal();
      } catch (e) { toast(askErr(e)); btn.disabled = false; btn.innerHTML = IC.spark + ' Generieren'; }
    };
  });
}
function pasteDialog() {
  modal(`<h2>Eigenen Text einfügen</h2>
    <p class="small muted" style="margin:0">Füge einen französischen Text ein (z. B. aus einem Buch oder Artikel). Claude teilt ihn in Sätze, übersetzt und verknüpft die Wörter.</p>
    <label class="small muted">Titel<input type="text" id="pa-t" placeholder="z. B. Kapitel 1"></label>
    <label class="small muted">Niveau<select id="pa-lvl">${LVL.map(l => `<option>${l}</option>`).join('')}</select></label>
    <label class="small muted">Französischer Text<textarea id="pa-x" rows="7"></textarea></label>
    <div class="row"><button class="btn pri" id="pa-ok">${IC.spark} Aufbereiten</button><button class="btn" data-close>Abbrechen</button></div>`, c => {
    $('#pa-ok', c).onclick = async () => {
      const x = $('#pa-x', c).value.trim(); if (!x) return;
      const btn = $('#pa-ok', c); btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Bereite auf';
      try {
        const r = await ask(`Teile diesen französischen Text in Sätze (Text unverändert lassen), übersetze jeden Satz treu ins Deutsche. Titel: ${JSON.stringify($('#pa-t', c).value.trim() || 'Eigener Text')}. ${GEN_FMT}\n\nText:\n${x.slice(0, 6000)}`, 'default');
        saveText(r, $('#pa-lvl', c).value); closeModal();
      } catch (e) { toast(askErr(e)); btn.disabled = false; btn.innerHTML = IC.spark + ' Aufbereiten'; }
    };
  });
}
function saveText(r, lvl) {
  if (!r || !Array.isArray(r.s) || !r.s.length) throw { message: 'Kein Text erhalten' };
  const s = r.s.filter(p => Array.isArray(p) && p[0]).map(p => [String(p[0]), String(p[1] || '')]);
  const id = 't_' + Date.now().toString(36);
  Store.put(id, { kind: 'text', lvl, title: String(r.title || 'Neuer Text'), sub: String(r.sub || ''), s, ts: Date.now() });
  RD.id = id; RD.sel = null; toast('Text ist in deiner Bibliothek');
}

/* =========================================================
   Router & Rendering
   ========================================================= */
window.VGU = { $, $$, esc, speak, IC, toast, speechRate, setRate, phrases: () => Store.list('phrase') };
const VIEWS = ['uebersetzer', 'grundlagen', 'quiz', 'baeume', 'saetze', 'lesen'];
function route() {
  let v = location.hash.replace('#', '');
  if (!VIEWS.includes(v)) v = 'uebersetzer';
  VIEWS.forEach(x => $('#v-' + x).classList.toggle('on', x === v));
  $$('nav a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + v ? 'page' : 'false'));
  try { localStorage.setItem('vg-view', v); } catch (e) { }
  rerender(v);
}
function rerender(v) {
  v = v || (VIEWS.find(x => $('#v-' + x).classList.contains('on')) || 'uebersetzer');
  if (v === 'uebersetzer') renderTranslator();
  if (v === 'baeume') renderTrees(false);
  if (v === 'saetze') renderPhrases();
  if (v === 'lesen') { renderLib(); renderReader(); }
  if (v === 'grundlagen' && window.renderBasics) window.renderBasics();
  if (v === 'quiz' && window.renderQuiz) window.renderQuiz();
}
window.addEventListener('hashchange', route);
if (!location.hash) { try { const v = localStorage.getItem('vg-view'); if (v && VIEWS.includes(v)) history.replaceState(null, '', '#' + v); } catch (e) { } }
showResult({ src: EXAMPLES[0].de, fr: frText(F), de: EXAMPLES[0].de, from: 'de', local: true });
$('#tr-in').value = EXAMPLES[0].de;
$('#settings').addEventListener('click', settingsDialog);
// Neu laden: wichtig für die Home-Bildschirm-App, die keinen Reload-Knopf hat. Holt immer die neueste Version.
$('#reload').addEventListener('click', async () => {
  const b = $('#reload'); b.disabled = true; b.style.opacity = .5;
  try {
    if ('caches' in window) { const ks = await caches.keys(); await Promise.all(ks.filter(k => k.startsWith('verbgarten')).map(k => caches.delete(k))); }
    if (navigator.serviceWorker) { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map(r => r.update().catch(() => { }))); }
  } catch (e) { }
  const u = new URL(location.href); u.searchParams.set('v', Date.now().toString(36));
  location.replace(u.toString());
});
$('#profile').addEventListener('click', profileDialog);
renderProfileBtn();
setStatus();
route();
initCaps();
}

/* ---------- Handy-App: Offline-Speicher (nur außerhalb von Claude) ---------- */
if ('serviceWorker' in navigator && !/claude\.ai$|claudeusercontent|anthropic/.test(location.hostname) && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(e => console.warn('Service Worker', e));
}

/* AutoCare 2.7 — synchronisation téléphone <-> ordinateur via Google Drive.
   Un seul fichier, dans l'espace privé de l'application (appDataFolder) : aucun accès aux autres fichiers du Drive.
   Principe : télécharger, fusionner avec les données de l'appareil, renvoyer le résultat. */
'use strict';

/* Identifiant client Google (se termine par .apps.googleusercontent.com). Ce n'est pas un mot de passe. */
const GOOGLE_CLIENT_ID = '171678242049-brd0v1lsuttjm143i497hnjpni8scbj8.apps.googleusercontent.com';

const SYNC_KEY = 'autocare_sync', TOKEN_KEY = 'autocare_gtoken', OAUTH_KEY = 'autocare_oauth';
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const DRIVE = 'https://www.googleapis.com', FILE_NAME = 'autocare-data.json';
const CLIENT_RE = /^[\w-]+\.apps\.googleusercontent\.com$/;

Object.assign(T.ar, {
  sy_title: 'المزامنة عبر Google Drive',
  sy_intro: 'عند فتح التطبيق وبعد كل تعديل، تُدمج بيانات الهاتف والحاسوب معًا. استعمل حساب Google نفسه على الجهازين. لا يرى التطبيق أي ملف آخر في Drive.',
  sy_https: 'المزامنة تعمل فقط من عنوان التطبيق على الإنترنت (https)، وليس من ملف index.html مفتوح من القرص.',
  sy_id: 'معرّف العميل (Client ID)', sy_id_save: 'حفظ المعرّف', sy_id_bad: 'المعرّف غير صحيح. يجب أن ينتهي بـ ‎.apps.googleusercontent.com',
  sy_setup: 'معلومات تُنسخ في إعداد Google', sy_origin: 'Origine JavaScript autorisée', sy_redirect: 'URI de redirection autorisé', sy_copy: 'نسخ', sy_copied: 'تم النسخ ✓',
  sy_connect: 'ربط Google Drive', sy_now: 'زامن الآن', sy_off: 'فصل هذا الجهاز', sy_c_off: 'إيقاف المزامنة على هذا الجهاز؟ بياناتك تبقى هنا وفي Google Drive.',
  sy_s_off: 'غير مربوط بعد.', sy_s_run: 'جارٍ المزامنة…', sy_s_ok: 'تمت المزامنة: {d}', sy_s_wait: 'توجد تعديلات لم تُرفع بعد.',
  sy_s_offline: 'لا يوجد اتصال بالإنترنت. ستتم المزامنة لاحقًا.', sy_s_tap: 'المزامنة تحتاج نقرة واحدة لتجديد الدخول إلى Google.', sy_acc: 'الحساب: {e}',
  sy_e_denied: 'لم تُعطَ الموافقة لـ Google Drive. أعد الربط واقبل الإذن المطلوب.', sy_e_api: 'واجهة Google Drive API غير مفعّلة في مشروع Google.',
  sy_e_remote: 'الملف الموجود في Google Drive غير صالح، فلم أغيّر شيئًا.', sy_e_net: 'تعذّرت المزامنة ({m}). بياناتك محفوظة على هذا الجهاز.',
  sy_e_stop: 'توقفت المزامنة ولم يتغيّر شيء.', sy_done: 'تمت المزامنة: {a} جديد، {u} محدَّث.',
  sy_orphan: '{n} سجلًا مرتبطًا بسيارة «{from}» التي حُذفت من أحد الجهازين. هل أنقلها إلى «{to}»؟ (إلغاء = إيقاف المزامنة دون أي تغيير)'
});
Object.assign(T.fr, {
  sy_title: 'Synchronisation Google Drive',
  sy_intro: "À l'ouverture et après chaque modification, les données du téléphone et de l'ordinateur sont fusionnées. Utilisez le même compte Google sur les deux appareils. L'application ne voit aucun autre fichier de votre Drive.",
  sy_https: "La synchronisation fonctionne seulement depuis l'adresse en ligne (https), pas depuis index.html ouvert du disque.",
  sy_id: 'ID client (Client ID)', sy_id_save: "Enregistrer l'ID", sy_id_bad: "ID incorrect : il doit finir par .apps.googleusercontent.com",
  sy_setup: 'À copier dans la configuration Google', sy_origin: 'Origine JavaScript autorisée', sy_redirect: 'URI de redirection autorisé', sy_copy: 'Copier', sy_copied: 'Copié ✓',
  sy_connect: 'Connecter Google Drive', sy_now: 'Synchroniser', sy_off: 'Déconnecter cet appareil', sy_c_off: 'Arrêter la synchronisation sur cet appareil ? Vos données restent ici et dans Google Drive.',
  sy_s_off: 'Pas encore connecté.', sy_s_run: 'Synchronisation…', sy_s_ok: 'Synchronisé : {d}', sy_s_wait: 'Des modifications ne sont pas encore envoyées.',
  sy_s_offline: "Pas d'Internet. La synchronisation se fera plus tard.", sy_s_tap: 'Un clic est nécessaire pour renouveler la connexion Google.', sy_acc: 'Compte : {e}',
  sy_e_denied: "L'accès à Google Drive n'a pas été accepté. Reconnectez-vous et acceptez l'autorisation.", sy_e_api: "Google Drive API n'est pas activée dans le projet Google.",
  sy_e_remote: 'Le fichier dans Google Drive est invalide : rien n\'a été modifié.', sy_e_net: 'Synchronisation impossible ({m}). Vos données restent sur cet appareil.',
  sy_e_stop: 'Synchronisation arrêtée, rien n\'a changé.', sy_done: 'Synchronisé : {a} nouveaux, {u} mis à jour.',
  sy_orphan: "{n} enregistrement(s) liés au véhicule « {from} », supprimé sur un des appareils. Les déplacer vers « {to} » ? (Annuler = arrêter sans rien changer)"
});

/* ---------- état ---------- */
const readJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
let sy = readJSON(SYNC_KEY, {});           // { on, clientId, email, last, sent, tap }
let syBusy = false, syErr = '', syTimer = null, syTouched = false;
const saveSy = () => { localStorage.setItem(SYNC_KEY, JSON.stringify(sy)); window.lastSyncAt = sy.on ? sy.last || 0 : 0; };
const clientId = () => GOOGLE_CLIENT_ID || sy.clientId || '';
const online = location.protocol === 'https:' || location.hostname === 'localhost';
const redirectUri = () => location.origin + location.pathname.replace(/index\.html$/, '');
const token = () => { const k = readJSON(TOKEN_KEY, null); return k && k.exp > now() + 60000 ? k.v : null; };
const pending = () => sy.on && (data.lastChange || 0) > (sy.sent || 0);

/* ---------- connexion Google (redirection, sans fenêtre surgissante) ---------- */
function authorize(silent) {
  const state = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  localStorage.setItem(OAUTH_KEY, JSON.stringify({ state, silent, at: now(), page: location.hash.slice(1) }));
  const p = new URLSearchParams({ client_id: clientId(), redirect_uri: redirectUri(), response_type: 'token', scope: SCOPE, state });
  if (silent) p.set('prompt', 'none'); else if (!sy.email) p.set('prompt', 'select_account');
  if (sy.email) p.set('login_hint', sy.email);
  const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + p;
  if (silent) location.replace(url); else location.assign(url);
}
/* Retour de Google : jeton ou erreur dans le fragment de l'adresse. */
function readReturn() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (!h.has('access_token') && !h.has('error')) return null;
  const o = readJSON(OAUTH_KEY, null); localStorage.removeItem(OAUTH_KEY);
  history.replaceState(null, '', location.pathname);
  if (!o || o.state !== h.get('state')) return null;                  // réponse non demandée par cet appareil
  if (o.page && $(o.page) && $(o.page).classList.contains('page')) showPage(o.page);
  if (h.has('error')) { if (o.silent) sy.tap = true; else syErr = t('sy_e_denied'); saveSy(); return 'error'; }
  if (!(h.get('scope') || '').split(' ').includes(SCOPE)) { syErr = t('sy_e_denied'); return 'error'; }
  localStorage.setItem(TOKEN_KEY, JSON.stringify({ v: h.get('access_token'), exp: now() + (Number(h.get('expires_in')) || 3600) * 1000 }));
  sy.on = true; sy.tap = false; saveSy();
  return 'ok';
}
async function reachable() {
  if (!navigator.onLine) return false;
  try { await fetch('https://accounts.google.com/generate_204', { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(4000) }); return true; } catch (e) { return false; }
}

/* ---------- Google Drive ---------- */
class SyncError extends Error { constructor(code) { super(code); this.code = code; } }
async function api(path, opt = {}) {
  const tk = token(); if (!tk) throw new SyncError('auth');
  let r;
  try { r = await fetch(DRIVE + path, { ...opt, cache: 'no-store', headers: { ...opt.headers, Authorization: 'Bearer ' + tk }, signal: AbortSignal.timeout(30000) }); }
  catch (e) { throw new SyncError('offline'); }
  if (r.status === 401) { localStorage.removeItem(TOKEN_KEY); throw new SyncError('auth'); }
  if (!r.ok) {
    const body = await r.text().catch(() => '');
    if (r.status === 403 && /accessNotConfigured|SERVICE_DISABLED/.test(body)) throw new SyncError('api');
    if (r.status === 403 && /insufficient/i.test(body)) throw new SyncError('denied');
    throw new SyncError('HTTP ' + r.status);
  }
  return r;
}
const listFiles = async () => (await (await api('/drive/v3/files?' + new URLSearchParams({ spaces: 'appDataFolder', q: `name='${FILE_NAME}'`, orderBy: 'createdTime', fields: 'files(id)' }))).json()).files || [];
function upload(id, text) {
  if (id) return api(`/upload/drive/v3/files/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: text });
  const b = 'autocare' + uid();
  const body = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: FILE_NAME, parents: ['appDataFolder'] })}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${text}\r\n--${b}--`;
  return api('/upload/drive/v3/files?uploadType=multipart', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body });
}

/* ---------- fusion ---------- */
const COLLS = ['cars', ...RECS];
/* Contenu partagé, dans un ordre stable pour comparer deux versions. */
function shared(d) {
  const o = { app: 'AutoCare', version: d.version };
  for (const k of COLLS) o[k] = d[k].slice().sort((a, b) => a.id < b.id ? -1 : 1);
  o.parts = d.parts.slice().sort(); o.deleted = Object.fromEntries(Object.entries(d.deleted).sort((a, b) => a[0] < b[0] ? -1 : 1));
  return JSON.stringify(o);
}
const regOf = c => normText(c.reg).replace(/[\s.\-_/]/g, '');
const sameCar = (a, b) => regOf(a) && regOf(b) ? regOf(a) === regOf(b) : normText(a.name) === normText(b.name) && normText(a.engine) === normText(b.engine);
/* Véhicule d'exemple jamais utilisé : inutile de l'envoyer. */
function dropSample(d, other) {
  if (d.cars.length === 1 && d.cars[0].updatedAt === 1 && !RECS.some(k => d[k].length) && other.cars.length) {
    d.cars = other.cars.map(c => ({ ...c })); d.activeCar = other.cars.some(c => c.id === other.activeCar) ? other.activeCar : d.cars[0].id;
  }
}
/* `from` contient des enregistrements d'un véhicule supprimé dans `by` : les rattacher au lieu de les perdre. */
function rescue(by, from) {
  const have = new Set(by.cars.map(c => c.id)), mine = new Map(RECS.flatMap(k => by[k]).map(r => [r.id, r]));
  for (const c of from.cars) {
    if (have.has(c.id) || !(by.deleted[c.id] >= c.updatedAt)) continue;
    const fresh = [];
    for (const k of RECS) for (const r of from[k]) {
      if (r.carId !== c.id) continue;
      const m = mine.get(r.id);
      if (m) r.carId = m.carId; else if (!(by.deleted[r.id] >= r.updatedAt)) fresh.push(r);
    }
    if (!fresh.length) continue;
    const twin = by.cars.find(x => sameCar(x, c)), to = twin || by.cars.find(x => x.id === by.activeCar) || by.cars[0];
    if (!twin && !confirm(t('sy_orphan', { n: fresh.length, from: c.name, to: to.name }))) throw new SyncError('stop');
    for (const r of fresh) { r.carId = to.id; r.updatedAt = now(); }
    if (!from.cars.some(x => x.id === to.id)) from.cars.push({ ...to });
  }
}
/* Même voiture créée séparément sur les deux appareils : n'en garder qu'une. */
function uniteCars(d) {
  const count = c => RECS.reduce((n, k) => n + d[k].filter(r => r.carId === c.id).length, 0);
  const order = d.cars.slice().sort((a, b) => count(b) - count(a) || (a.id < b.id ? -1 : 1)), kept = [];
  for (const c of order) {
    const k = kept.find(x => sameCar(x, c));
    if (!k) { kept.push(c); continue; }
    for (const coll of RECS) for (const r of d[coll]) if (r.carId === c.id) { r.carId = k.id; r.updatedAt = now(); }
    if (c.km > k.km) { k.km = c.km; k.kmDate = c.kmDate; k.updatedAt = now(); }
    if (!k.reg && c.reg) { k.reg = c.reg; k.updatedAt = now(); }
    d.deleted[c.id] = now(); if (d.activeCar === c.id) d.activeCar = k.id;
  }
  if (kept.length !== d.cars.length) d.cars = d.cars.filter(c => kept.includes(c));
}

/* ---------- synchronisation ---------- */
async function syncNow(manual) {
  if (syBusy || !sy.on) return;
  if (!token()) { if (manual) return authorize(false); renderSync(); return; }
  syBusy = true; syErr = ''; clearTimeout(syTimer); renderSync();
  try {
    if (!sy.email) { try { sy.email = (await (await api('/drive/v3/about?fields=user(emailAddress)')).json()).user.emailAddress || ''; } catch (e) { if (e.code === 'auth') throw e; } }
    const files = await listFiles(), remotes = [];
    for (const f of files) {
      const text = await (await api(`/drive/v3/files/${f.id}?alt=media`)).text();
      try { remotes.push(normalize(JSON.parse(text))); } catch (e) { throw new SyncError('remote'); }
    }
    // Travail sur une copie : si quelque chose échoue, les données de l'appareil ne bougent pas.
    const work = structuredClone(data); let added = 0, updated = 0;
    const before = shared(data), remoteText = remotes.length === 1 ? shared(remotes[0]) : null;
    for (const inc of remotes) {
      dropSample(work, inc); dropSample(inc, work); rescue(work, inc); rescue(inc, work);
      const r = mergeInto(work, inc); added += r.added; updated += r.updated;
    }
    uniteCars(work);
    const after = shared(work), changed = after !== before;
    if (changed) { data = work; persist(false); render(); }
    const stamp = data.lastChange || 0;
    if (after !== remoteText) await upload(files[0] && files[0].id, after);
    for (const f of files.slice(1)) await api('/drive/v3/files/' + f.id, { method: 'DELETE' });
    sy.last = now(); sy.sent = stamp; sy.tap = false;
    if (manual || added || updated) toast(t('sy_done', { a: added, u: updated }));
  } catch (e) {
    if (e.code === 'auth') sy.tap = true;
    else syErr = e.code === 'offline' ? t('sy_s_offline') : ['api', 'denied', 'remote', 'stop'].includes(e.code) ? t('sy_e_' + e.code) : t('sy_e_net', { m: e.code || e.message });
    if (e.code === 'stop') syTouched = true;
  }
  syBusy = false; saveSy(); renderBackup(); renderSync();
  if (pending() && !syErr && token()) schedule();
}
function schedule() { clearTimeout(syTimer); syTimer = setTimeout(() => syncNow(false), 4000); }
/* Appelé par app.js après chaque modification. */
window.onDataChanged = () => { if (!sy.on) return; if (token()) schedule(); renderSync(); };
window.onDataReset = () => { sy = { clientId: sy.clientId }; localStorage.removeItem(TOKEN_KEY); clearTimeout(syTimer); saveSy(); renderSync(); };

/* ---------- affichage ---------- */
function renderSync() {
  const wait = pending(), expired = sy.on && !token(), tap = sy.on && !syBusy && (sy.tap || (expired && wait));
  const lines = [];
  if (!sy.on) lines.push(syErr || t('sy_s_off'));
  else {
    if (syBusy) lines.push(t('sy_s_run')); else if (syErr) lines.push(syErr); else if (tap) lines.push(t('sy_s_tap'));
    if (wait && !syBusy) lines.push(t('sy_s_wait'));
    if (sy.last) lines.push(t('sy_s_ok', { d: new Date(sy.last).toLocaleString(locale()) }));
    if (sy.email) lines.push(t('sy_acc', { e: '\u2068' + sy.email + '\u2069' }));
  }
  $('syncStatus').innerHTML = lines.map(l => `<div>${esc(l)}</div>`).join('');
  $('syncHttps').classList.toggle('hidden', online);
  $('syncSetup').classList.toggle('hidden', !online || !!GOOGLE_CLIENT_ID || !!sy.on);
  $('syncOrigin').textContent = location.origin; $('syncRedirect').textContent = redirectUri();
  $('syncConnect').classList.toggle('hidden', !online || !!sy.on || !CLIENT_RE.test(clientId()));
  $('syncNow').classList.toggle('hidden', !sy.on); $('syncNow').disabled = syBusy;
  $('syncOff').classList.toggle('hidden', !sy.on);
  $('syncBanner').classList.toggle('hidden', !tap);
  const pill = $('syncPill'); pill.classList.toggle('hidden', !sy.on);
  pill.textContent = syBusy ? '🔄' : (syErr || tap || wait) ? '☁️❗' : '☁️✓'; pill.title = lines.join(' ');
}
$('syncIdSave').onclick = () => { const v = $('syncId').value.trim(); if (!CLIENT_RE.test(v)) return alert(t('sy_id_bad')); sy.clientId = v; saveSy(); renderSync(); toast(t('saved')); };
$('syncConnect').onclick = () => authorize(false);
$('syncNow').onclick = $('syncPill').onclick = $('syncBannerBtn').onclick = () => syncNow(true);
$('syncOff').onclick = () => { if (confirm(t('sy_c_off'))) window.onDataReset(); };
document.querySelectorAll('[data-copy]').forEach(b => { b.onclick = async () => { try { await navigator.clipboard.writeText($(b.dataset.copy).textContent); toast(t('sy_copied')); } catch (e) { } }; });
$('language').addEventListener('change', renderSync);

/* ---------- démarrage ---------- */
['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { syTouched = true; }, { once: true, capture: true }));
document.addEventListener('visibilitychange', () => { if (!document.hidden && sy.on && token() && !syErr && now() - (sy.last || 0) > 60000) syncNow(false); });
addEventListener('online', () => { if (sy.on && token()) syncNow(false); });
(async () => {
  $('syncId').value = clientId(); saveSy();
  const back = readReturn(); applyLang(); renderSync();
  if (!online || !sy.on || back === 'error') return;
  if (token()) return syncNow(false);
  if (sy.tap || !CLIENT_RE.test(clientId())) return;
  // Session Google expirée : renouvellement sans clic, seulement si Internet répond et si rien n'est en cours de saisie.
  if (await reachable() && !syTouched) authorize(true);
})();

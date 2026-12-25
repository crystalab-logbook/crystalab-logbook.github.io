/* Il motore del logbook. Prende il posto del programma elogd: riceve gli indirizzi del sito e risponde con le stesse pagine.
   Gira nel browser di chi apre il sito (service worker): non serve nessun server. */
'use strict';
importScripts('/elog/config.js', '/elog/collegamento.js', '/elog/pulisci.js', '/elog/archivio.js', '/elog/nuvola.js', '/elog/pagine.js', '/elog/pagine2.js', '/elog/importa.js', '/elog/anteprime.js');
if (!IN_RETE) importScripts('/elog/prova.js');   /* voci finte, finche' il sito non e' collegato ai dati */

self.addEventListener('install', e => e.waitUntil(self.skipWaiting()));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'riprendi') e.waitUntil(self.clients.claim()); });

/* la grafica si prende dalla rete; se manca, vale l'ultima copia: il logbook si legge anche senza rete */
async function statico(via, o) {
  const c = await caches.open('grafica').catch(() => null);
  try { const r = await fetch(via, o); if (r.ok && c) await c.put(via, r.clone()).catch(() => {}); return r; } catch (e) { const r = c && await c.match(via); if (r) return r; throw e; }
}

let _pronto;
const pronto = () => _pronto || (_pronto = (async () => {
  const nomi = ['testa', 'coda', 'modulo', 'cerca', 'accesso', 'aiuto'], m = {};
  await Promise.all(nomi.map(async n => { const r = await statico('/elog/modelli/' + n + '.html', { cache: 'no-cache' }); if (!r.ok) throw new Error('modello ' + n); m[n] = await r.text(); }));
  Pagine.imposta(m);
  if (!IN_RETE) { if (!(await Archivio.cfg())) await Prova.base(); if (!(await Archivio.leggi('riempito'))) { await Archivio.scrivi('riempito', 1); await Prova.riempi(); } }
})().catch(e => { _pronto = null; throw e; }));

const html = (t, st) => new Response(t, { status: st || 200, headers: { 'Content-Type': 'text/html;charset=UTF-8', 'Cache-Control': 'no-cache' } });
const piano = (t, tipo) => new Response(t, { headers: { 'Content-Type': (tipo || 'text/plain') + ';charset=UTF-8', 'Cache-Control': 'no-store' } });
const vai = (lb, u) => Response.redirect(self.location.origin + '/' + lbEnc(lb.nome) + '/' + u, 302);
const TIPI = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', svg: 'image/svg+xml', webp: 'image/webp', bmp: 'image/bmp', pdf: 'application/pdf', txt: 'text/plain;charset=UTF-8', csv: 'text/plain;charset=UTF-8', zip: 'application/zip' };

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin) return;
  if (u.pathname === '/' || u.pathname === '/index.html') { e.respondWith(sicuro(() => home(e.request))); return; }
  const pezzi = u.pathname.split('/').slice(1);
  /* file del sito; tutto il resto e' un logbook (quali esistono si sa solo dopo l'accesso) */
  /* il foglio dell'editor: una pagina vera, cosi' anche le immagini del testo passano di qui */
  if (u.pathname.endsWith('/ckeditor/foglio.html')) return e.respondWith(new Response('<!DOCTYPE html><html><head><meta charset="utf-8"><title></title></head><body></body></html>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
  if (/^(elog|ckeditor|icons|mathjax|progress)$/.test(pezzi[0]) || pezzi.length === 1 && /\.\w{2,5}$/.test(pezzi[0])) { if (e.request.method === 'GET' && !/^elog/.test(pezzi[0])) e.respondWith(statico(u.pathname + u.search)); return; }
  let nome; try { nome = decodeURIComponent(pezzi[0].replace(/\+/g, ' ')); } catch (x) { return; }
  /* accesso scaduto: a queste due richieste il tema si aspetta la pagina di accesso con esito 200, come da ELOG */
  const q200 = /[?&]acmd=ClPing/.test(u.search) || pezzi[1] === 'upload.html';
  e.respondWith(sicuro(() => servi(e.request, u, nome, pezzi.slice(1).join('/'), pezzi.length)).then(r => q200 && r.status === 401 ? new Response(r.body, { status: 200, headers: r.headers }) : r));
});
/* la struttura dei logbook in uso e' sempre l'ultima ricevuta */
async function struttura() { const c = await Archivio.cfg(); if (c) Config.usa(c.testo, await Archivio.io()); }
/* chi arriva da un altro sito non puo' far partire una modifica con un collegamento o un modulo nascosto */
function daQui(req) { if (!String(req.referrer).startsWith(self.location.origin + '/') || !/^(document|iframe|)$/.test(req.destination)) throw new Guaio('da_fuori'); }
/* i comandi che cambiano qualcosa arrivano solo dai moduli: un collegamento messo in una voce non li puo' dare */
function soloModulo(req) { if (req.method !== 'POST') throw new Guaio('da_fuori'); daQui(req); }
const pagina = (t, st) => { const e = new Guaio('pagina', t); e.st = st || 404; return e; };
async function sicuro(f) {
  try { await pronto(); await struttura(); return await f(); } catch (e) {
    if (e instanceof ErroreFile) return html(Pagine.errore(e.message), 404);
    if (e.codice === 'scaduta') return html(Pagine.accesso(''), 401);
    if (e.codice === 'cambiata_elimina' && IN_RETE) await novita(true).catch(() => {});
    if (e.codice === 'pagina') return html(Pagine.errore(e.message), e.st);
    if (e.codice === 'admin_mancante' || e.codice === 'accesso_mancante') return html(Pagine.errore('Nella riga &laquo;' + (e.codice[1] === 'd' ? 'Admin' : 'Login') + ' user&raquo; ci sono nomi che non sono utenti attivi: <b>' + String(e.message).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</b>. Niente &egrave; stato salvato.'), 409);
    if (e.codice === 'cambiate') return html(Pagine.errore(`Queste voci sono state cambiate da qualcuno dopo che hai aperto la modifica: ${String(e.message).replace(/[^\d, ]/g, '')}. Nessuna voce &egrave; stata cambiata, per non cancellare il loro lavoro: torna all'elenco e riapri la modifica, che mostrer&agrave; i valori attuali.`), 409);
    if (e.codice) return html((e.codice === 'rete' ? '<!-- ' + String(e.message).replace(/[<>]|--/g, '') + ' -->' : '') + Pagine.errore(GUAI[e.codice] || 'Il database ha rifiutato l\'operazione: niente &egrave; stato salvato. ' + String(e.message).replace(/[<&]/g, '')), e.codice === 'rete' ? 503 : 409);
    console.error(e); return html(Pagine.errore('Errore del logbook: ' + String(e.message || e).replace(/</g, '&lt;')), 500); }
}

const GUAI = {
  rete: 'Il logbook non risponde (rete assente o servizio fermo): l\'operazione <b>non</b> &egrave; riuscita. Torna indietro e riprova tra poco.',
  conflitto: 'Questa voce &egrave; stata cambiata nel frattempo da un\'altra finestra: le tue modifiche <b>non</b> sono state salvate. Copia il testo, riapri la voce e riprova.',
  altro_utente: 'Hai aperto questo modulo con un altro nome utente: <b>niente</b> &egrave; stato salvato, per non firmare la voce con il nome sbagliato. Copia il testo, poi apri una voce nuova.',
  disco: 'Lo spazio del browser su questo computer &egrave; pieno: libera spazio sul disco e riprova.',
  eliminata: 'Questa voce &egrave; stata eliminata nel frattempo: le tue modifiche <b>non</b> sono state salvate. Torna indietro e copia il testo in una voce nuova.',
  campi_cambiati: 'Mentre scrivevi un amministratore ha cambiato i campi di questo logbook, e uno di quelli che hai compilato non c\'&egrave; pi&ugrave;: <b>niente</b> &egrave; stato salvato. Torna indietro, copia quello che hai scritto e riapri la voce.',
  padre_eliminato: 'La voce a cui rispondi &egrave; stata eliminata nel frattempo: la risposta <b>non</b> &egrave; stata salvata. Torna indietro e copia il testo in una voce nuova.',
  non_membro: 'Il tuo utente non &egrave; ancora attivo: chiedi all\'amministratore del logbook di attivarlo.',
  troppi: 'Troppi tentativi di accesso: aspetta qualche minuto e riprova.',
  troppi_nome: 'Troppi tentativi con questo nome utente: aspetta un quarto d\'ora, oppure entra scrivendo l\'indirizzo email.',
  grande: 'Il file &egrave; troppo grande.',
  da_fuori: 'Questo comando non arriva da una pagina del logbook: non &egrave; stato eseguito. Riapri il logbook e ripeti da l&igrave;.',
  solo_autore: 'Questa voce l\'ha scritta un\'altra persona: pu&ograve; modificarla o eliminarla solo chi l\'ha scritta, o un amministratore. Puoi per&ograve; <b>rispondere</b>.',
  risposte_altrui: 'Questa voce ha risposte scritte da altri, che si cancellerebbero insieme: pu&ograve; eliminarla solo un amministratore. Niente &egrave; stato eliminato.',
  solo_admin: 'Questa operazione &egrave; riservata agli amministratori del logbook.',
  utente_esiste: 'Questo nome utente esiste gi&agrave;: scegline un altro.',
  email_esiste: 'Questo indirizzo email &egrave; gi&agrave; usato da un altro utente.',
  email_non_valida: 'Indica un indirizzo email valido',
  utente_non_valido: 'Nome utente, nome completo o indirizzo email non validi: niente &egrave; stato salvato.',
  nome_admin: 'Questo nome utente &egrave; scritto nella configurazione (&laquo;Admin user&raquo; o &laquo;Login user&raquo;): prima va tolto da l&igrave;.',
  accesso_negato: 'Non hai accesso a questo logbook.',
  lento: 'L\'operazione era troppo lunga per il database ed &egrave; stata annullata: niente &egrave; stato salvato. Se era un\'importazione, dividi il file in parti pi&ugrave; piccole.',
  esito_ignoto: 'Il logbook non ha risposto: <b>non si sa</b> se l\'operazione &egrave; riuscita. Torna all\'elenco e controlla prima di ripeterla.',
  cambiata_elimina: 'Dopo che hai aperto la conferma qualcuno ha cambiato una di queste voci o ha aggiunto una risposta: <b>niente</b> &egrave; stato eliminato. Torna all\'elenco, controlla e ripeti.',
  file_non_valido: 'Il nome di un allegato non &egrave; valido: niente &egrave; stato salvato.',
  voce_non_valida: 'I dati della voce non sono validi: niente &egrave; stato salvato.',
  posta_spenta: 'Le email non sono attive su questo logbook.',
  posta_troppa: 'La voce &egrave; salvata, ma nell\'ultima ora sono partite troppe email: gli iscritti non sono stati avvisati.',
  gettone_scaduto: 'Questo collegamento &egrave; scaduto o &egrave; gi&agrave; stato usato: chiedine uno nuovo da &laquo;Dimenticata la password?&raquo;.',
  nome_esiste: 'Questo nome completo &egrave; gi&agrave; usato da un altro utente.',
  utente_mancante: 'Questo utente non esiste pi&ugrave;.',
  privato_altrui: 'Hai cambiato, o usato di nuovo, il nome o la sezione di un logbook riservato ad altri (&laquo;Login user&raquo;): solo loro possono farlo. Niente &egrave; stato salvato.',
  accesso_te_stesso: 'Nella riga &laquo;Login user&raquo; manca il tuo nome utente: non potresti pi&ugrave; aprire quel logbook. Niente &egrave; stato salvato.',
  admin_proprietario: 'Nella riga &laquo;Admin user&raquo; manca il proprietario del logbook: va lasciato. Niente &egrave; stato salvato.',
  utente_protetto: 'Questo utente lo pu&ograve; cambiare solo lui: &egrave; il proprietario del logbook, o entra in un logbook riservato che tu non puoi aprire.',
  ultimo_admin: 'Non si pu&ograve;: il logbook resterebbe senza un amministratore attivo.',
  admin_te_stesso: 'Nella riga &laquo;Admin user&raquo; manca il tuo nome utente: resteresti senza accesso alla configurazione. Niente &egrave; stato salvato.',
  password_corta: 'La password deve avere almeno 6 caratteri',
  registrazione_spenta: 'La registrazione dal sito &egrave; spenta: chiedi all\'amministratore del logbook.',
  conferma_accesa: 'L\'indirizzo email di questo utente non &egrave; confermato: apri il collegamento nell\'email di conferma (guarda anche nello spam), poi entra.',
  conferma_rimandata: 'Il tuo indirizzo email non &egrave; ancora confermato: ti &egrave; appena stata mandata un\'altra email di conferma. Apri il collegamento che contiene (guarda anche nello spam), poi entra.',
  conferma_ferma: 'Non &egrave; stato possibile mandare l\'email di conferma: la registrazione <b>non</b> &egrave; riuscita. Riprova pi&ugrave; tardi o scrivi a un amministratore del logbook.',
  configurazione_cambiata: 'La configurazione &egrave; stata cambiata nel frattempo da un altro amministratore: niente &egrave; stato salvato. Copia le tue modifiche e riapri la pagina.',
  logbook_occupato: 'Nel database ci sono gi&agrave; voci di un logbook con questo nome (tolto in passato): scegli un altro nome.',
  base_cambiata: 'Mentre importavi, altri hanno scritto nel logbook. Nessuna voce &egrave; stata importata: riprova.',
  testo_troppo_lungo: 'Il testo &egrave; troppo lungo (massimo 5 MB): metti le immagini come allegati. Niente &egrave; stato salvato.'
};

/* voci di un logbook, con i collegamenti tra domande e risposte */
async function carica(lb) {
  const voci = await Archivio.voci(lb.nome), mappa = new Map(voci.map(v => [v.id, v]));
  /* due voci che si rispondono a vicenda bloccherebbero le pagine */
  const bene = new Set(); for (const v of voci) { const via = new Set(); for (let x = v; x && x.padre && !bene.has(x.id); x = mappa.get(x.padre)) { if (via.has(x.id)) { x.padre = 0; break; } via.add(x.id); } via.forEach(i => bene.add(i)); }
  voci.forEach(v => { v.figli = []; });
  voci.forEach(v => { const p = v.padre && mappa.get(v.padre); if (p) p.figli.push(v.id); else v.padre = 0; });
  return { voci, mappa };
}
const quante = (v, mappa) => v.figli.reduce((n, f) => n + 1 + quante(mappa.get(f), mappa), 0);
const perData = (a, b) => a.data - b.data || a.id - b.id;

/* quello che serve sapere sugli allegati: peso, anteprime, testo, misure */
async function allegati(voci, misure, crea) {
  const pesi = {}, testi = {}, mis = {}, ant = {};
  for (const v of voci) for (const a of v.att || []) {
    const k = v.lb + '/' + a, b = await Archivio.info(v.lb, a), g = a.slice(0, 13) + '/';
    ant[k] = []; if (!b) continue;
    pesi[k] = b.peso;
    const enc = s => encodeURIComponent(s).replace(/%20/g, '+');
    if (Anteprime.DOC.test(a)) {
      if (crea) await Anteprime.crea(v.lb, a);
      let n = Anteprime.nomi(a); if (!/\.pdf$/i.test(a)) n = await Archivio.info(v.lb, n[0]) ? [n[0]] : n.slice(1);
      for (const x of n) { if (!await Archivio.info(v.lb, x)) break; ant[k].push(g + enc(x.slice(14))); }
    } else if (Pagine.IMG.test(a)) {
      ant[k] = [g + enc(a.slice(14) + '.png')];
      if (misure && b.larg) mis[k] = b.larg + 'x' + b.alt;
    } else if (/^text\//.test(b.tipo)) {
      const f = await Archivio.file(v.lb, a).catch(e => { if (e.codice === 'rete') return null; throw e; });
      if (f) testi[k] = (await f.text()).replace(/\r\n/g, '\n');
    }
  }
  return { pesi, testi, misure: mis, anteprime: (lb, a) => ant[lb + '/' + a] || [] };
}

/* le novita' dagli altri; senza rete si legge la copia in questo browser */
async function novita(subito) {
  if (!IN_RETE || !(await Archivio.leggi('sessione'))) return;
  try { await Archivio.aggiorna(subito); } catch (e) { if (!/^(rete|disco|lento)$/.test(e.codice) || !(await Archivio.leggi('rev'))) throw e; }
}
/* modulo di accesso inviato: null = entrato, altrimenti la pagina da mostrare */
async function accedi(p, tutti) {
  try { await Archivio.entra(tutti.uname, tutti.upassword || '', p.remember); return null; } catch (e) { if (e.codice !== 'negato') throw e; }
  return html(Pagine.accesso(p.redir || '', true, tutti.uname));
}
async function home(req) {
  const p = {}, t = {}; for (const [k, v] of new URL(req.url).searchParams) if (v) p[k] = v;
  if (req.method === 'POST') { daQui(req); for (const [k, v] of await req.formData()) { t[k] = String(v); if (v || k === 'new_user_name') p[k] = String(v); } if (t.uname !== undefined) { const no = await accedi(t, t); return no || Response.redirect(self.location.origin + '/', 302); } }
  await novita(); const io = await utente(), q = await pubbliche(req, p, io, null); if (q) return q;
  if (p.cmd === 'Aiuto') return html(Pagine.aiuto());
  /* sul web aperto anche la pagina iniziale chiede l'accesso: nomi e numeri non sono pubblici */
  if (IN_RETE && !io) return html(Pagine.accesso(''));
  const conti = {};
  for (const v of (await Archivio.voci()).sort(perData)) { if (v.bozza && v.nuova) continue; const c = conti[v.lb] || (conti[v.lb] = { n: 0 }); c.n++; c.ultima = v; }
  return html(Pagine.home(conti, io));
}

const utente = () => Archivio.io();

/* pagine che si aprono anche senza accesso: password dimenticata e registrazione */
async function pubbliche(req, p, io, lb) {
  const casa = u => Response.redirect(self.location.origin + '/' + (lb ? lbEnc(lb.nome) + '/' : '') + (u || ''), 302);
  if (p.cmd === 'Dimenticata') {
    if (p.gettone) {
      if (!/^\w+$/.test(p.gettone)) throw new Guaio('gettone_scaduto'); if (req.method !== 'POST') return html(Pagine.passwordNuova(p.gettone));
      daQui(req); const no = parola(p); if (no) return html(Pagine.passwordNuova(p.gettone, no));
      await Archivio.passwordNuova(p.gettone, p.newpwd); return html(Pagine.avviso('ELOG ripristino password', 'La password &egrave; stata cambiata.<br><br><a href="/">Entra nel logbook</a>'));
    }
    if (!p.login_name) return html(Pagine.dimenticata());
    soloModulo(req);
    try { await Archivio.dimenticata(p.login_name); } catch (e) { if (e.codice === 'posta_spenta') throw pagina('Per avere una password nuova scrivi a un amministratore del logbook: te la d&agrave; lui da <b>Configurazione</b>.'); throw e; }
    return html(Pagine.avviso('ELOG ripristino password', 'Se l\'utente esiste, &egrave; stata inviata una email di recupero password'));
  }
  if (/^(Crea nuovo utente|New user)$/.test(p.cmd || '') || p.newuser) return html(Pagine.nuovoUtente(io && lb));
  if (p.cmd === 'Richiesto') return html(Pagine.richiesto(IN_RETE));
  /* qui porta il collegamento dell'email di conferma */
  if (p.cmd === 'Confermato') return html(Pagine.avviso('ELOG Registrazione', p.no ? 'Questo collegamento &egrave; scaduto o &egrave; gi&agrave; stato usato.<br>\nProva a entrare: se l\'indirizzo non &egrave; ancora confermato riceverai un\'altra email.<br><br><a href="/">Entra nel logbook</a>' : 'Il tuo indirizzo email &egrave; confermato.<br>\nPotrai entrare appena l\'amministratore avr&agrave; attivato il tuo account.<br><br><a href="/">Entra nel logbook</a>'));
  if (p.new_user_name !== undefined || req.method === 'POST' && p.cmd === 'Annulla' && !io) {
    if (p.cmd === 'Annulla') return casa();
    if (p.cmd !== 'Salva' || p.cfgpage) return null;
  } else if (!(req.method === 'POST' && p.cmd === 'Salva' && !io && !p.edit_id && p.Text === undefined)) return null;
  soloModulo(req); const no = persona(p, true); if (no) return html(Pagine.errore(no), 404);
  await Archivio.registra({ login: p.new_user_name.trim(), nome: p.new_full_name.trim(), email: p.new_user_email.trim(), parola: p.newpwd }, !!io && io.admin);
  return casa(io && io.admin ? '?cmd=Configurazione&cfg_user=' + encodeURIComponent(p.new_user_name.trim().toLowerCase()) : '?cmd=Richiesto');
}
/* gli stessi controlli e messaggi di elogd su nome, email e password */
function persona(p, conPassword) {
  const n = (p.new_user_name || '').trim(), f = (p.new_full_name || '').trim(), e = (p.new_user_email || '').trim();
  if (!n) return 'Inserisci "Nome utente"'; if (!f) return 'Inserisci "Nome completo"';
  if (!/^[^@\s<>"'&\\;,()`]+@[^@\s<>"'&\\;,()`]+\.[^@\s<>"'&\\;,()`]+$/.test(e)) return 'Indica un indirizzo email valido';
  if (/\s/.test(n)) return 'Il nome utente non pu&ograve; contenere spazi'; if (/[<>"'&@\\]/.test(n)) return 'Il nome utente pu&ograve; contenere solo lettere, numeri, punti e trattini';
  if (n.length > 40) return 'Nome utente &egrave; troppo lungo'; if (f.length > 80) return 'Nome completo &egrave; troppo lungo'; if (e.length > 80) return 'Indirizzo email &egrave; troppo lungo';
  return conPassword ? parola(p) : '';
}
function parola(p) { if (!p.newpwd) return 'La password non pu&ograve; essere vuota'; if (/ /.test(p.newpwd)) return 'La password non pu&ograve; contenere spazi'; if (p.newpwd.length < 6) return GUAI.password_corta; return p.newpwd !== p.newpwd2 ? 'La nuova password non coincide, per favore riscrivila' : ''; }

async function servi(req, u, nome, via, nPezzi) {
  let lb = trovaLb(nome) || { nome, campi: [], filtri: [] };
  if (nPezzi === 1) return Response.redirect(u.origin + '/' + lbEnc(lb.nome) + '/' + u.search, 302);
  const file = via.split('/').pop();
  /* file della grafica: elogd li cerca nella cartella del tema */
  if (!/^\d{6}_\d{6}[\/_]/.test(via) && /\.(css|js|png|gif|ico|svg)$/i.test(file)) { const f = new URL(u.origin + '/' + via.replace(/^[\/\\]+/, '') + u.search); return f.origin === u.origin ? statico(f.pathname + f.search) : new Response('', { status: 404 }); }

  const p = {}, tutti = {};
  for (const [k, v] of u.searchParams) if (v !== '') { p[k] = v; }
  let fd = null;
  if (req.method === 'POST') {
    daQui(req); fd = await req.formData();
    for (const [k, v] of fd) if (typeof v === 'string') { tutti[k] = v; if (v !== '' || k === 'Text' || k === 'new_user_name') p[k] = v; }
    if (p.uname && p.upassword !== undefined || tutti.uname !== undefined) {
      const no = await accedi(p, tutti); if (no) return no;
      return vai(lb, /^(\?|\d|page|past|last)/.test(p.redir || '') && !/[?&](j|a|sm)?cmd=(Esci|im|Logout)\b/i.test(p.redir) ? p.redir : '');
    }
  }
  if (!/^\d{6}_\d{6}[\/_]/.test(via) && p.cmd !== 'loc' && p.cmd !== 'gettimedate' && p.jcmd !== 'Unlock' && p.acmd !== 'ClPing') await novita();
  await struttura(); const io = await utente();
  if (p.cmd === 'loc') return piano(TRAD[p.value] || p.value || '');
  if (p.cmd === 'gettimedate') return piano(Pagine.quando(Date.now()) + ' ');
  { const q = await pubbliche(req, p, io, lb); if (q) return q; }
  if (!io) return p.acmd || p.jcmd === 'Save' ? html(Pagine.accesso(''), 401) : html(Pagine.accesso(via + u.search));
  if (Config.negato(nome)) return html(Pagine.errore('L\'utente "' + Pagine.esc(io.login) + '" non ha accesso a questo logbook'), 403);
  lb = trovaLb(nome); if (!lb) return html(Pagine.errore('Il logbook <b>' + nome.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</b> non esiste'), 404);
  /* il tema lo chiede prima di salvare: risponde bene solo se l'archivio condiviso e' raggiungibile */
  if (p.acmd === 'ClPing') { if (IN_RETE) await Archivio.aggiorna(true).catch(e => { if (e.codice !== 'disco') throw e; }); await struttura(); if (!trovaLb(nome)) return html(Pagine.errore('Il logbook <b>' + nome.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</b> non esiste'), 404); const r = piano('CLOK\n'); r.headers.set('X-Chi', String(io.id)); return r; }
  if (p.jcmd === 'Unlock') return piano('');
  if (via === 'cal.html') return html(Pagine.calendario(p));
  if (via === 'elog.rdf') return piano(Pagine.rss(lb, (await carica(lb)).voci.filter(v => !(v.bozza && v.nuova)).sort(perData).reverse().slice(0, 15), u.origin), 'text/xml');
  /* voce appena scritta da un altro (per esempio aperta dall'email): si chiedono le novita' prima di dire che non esiste */
  { const q = /^(\d+)(\/\d+)?$/.exec(via); if (q && IN_RETE && !await Archivio.voce(lb.nome, +q[1])) await novita(true); }
  /* "12/1": il primo allegato della voce 12 */
  { const q = /^(\d+)\/(\d+)$/.exec(via), v = q && await Archivio.voce(lb.nome, +q[1]), a = v && (v.att || [])[+q[2] - 1]; if (a) return vai(lb, a.slice(0, 13) + '/' + encodeURIComponent(a.slice(14))); if (v) return html(Pagine.errore(`Attachment #${q[2]} of entry #${v.id} not found`), 404); }
  if (/^\d{6}_\d{6}[\/_]/.test(via)) return allegato(lb, via);

  { const q = await comandi(req, lb, io, p, fd, u); if (q) return q; }
  if (req.method === 'POST' && p.cmd === 'Elimina' && p.confirm) return elimina(lb, /^\d+$/.test(via) ? +via : 0, p);
  if (req.method === 'POST') return invia(lb, io, p, fd, u);

  const id = /^\d+$/.test(via) ? +via : 0, cmd = p.cmd || '';
  if (cmd === 'Esci') { if (req.destination !== 'document') daQui({ referrer: '' }); daQui(req); if (IN_RETE) await Archivio.esci(); else await Archivio.scrivi('sessione'); return Response.redirect(u.origin + '/', 302); }
  if (cmd === 'im') { if (req.destination) throw new Guaio('da_fuori'); daQui(req); } if (cmd === 'im') return immagine(lb, p).catch(e => piano(e.codice === 'scaduta' ? 'Accesso scaduto: l\'immagine non è stata cambiata. Entra di nuovo da un\'altra scheda.' : !e.codice ? 'Questa immagine non si può modificare.' : 'L\'immagine non è stata cambiata: il logbook non risponde. Riprova tra poco.'));
  if (cmd === 'Nuovo') return id ? vai(lb, '?cmd=Nuovo') : modulo(lb, io, { cmd, p });
  if (cmd === 'Modifica' && !id && p.nsel) return scelti(p).length ? moduloMolte(lb, io, p) : html(Pagine.errore('Nessun elemento selezionato'), 404);
  if (id && /^(Modifica|Rispondi|Duplica)$/.test(cmd)) return modulo(lb, io, { cmd, id, p });
  if (cmd === 'Elimina') { if (p.confirm) throw new Guaio('da_fuori'); return elimina(lb, id, p); }
  if (cmd === 'Cerca' && !via && p.mode === undefined) return html(Pagine.cerca(lb, io));
  if (cmd === 'Cerca' && id) return vai(lb, '?cmd=Cerca');
  if (cmd === 'Indietro') return vai(lb, '');

  if (id) return voce(lb, io, id, p);
  const m = /^(?:(?:page|last)\d*|past-?\d*)$/.test(via) && /^(page|past|last)(-?\d*)$/.exec(via);
  if (via && !m) return html(Pagine.errore('URL non valido: <b>' + via.replace(/[<&]/g, '') + '</b>'), 404);
  return elenco(lb, io, p, u, via, m);
}
const TRAD = { 'Please select a file!': 'Seleziona un file!', 'Upload': 'Carica', 'Insert Timestamp': 'Inserisci data e ora' };

async function allegato(lb, via, gia) {
  let n = via.slice(14); try { n = decodeURIComponent(n.replace(/\+/g, ' ')); } catch (e) {}
  const k = via.slice(0, 13) + '_' + n;
  let b = await Archivio.file(lb.nome, k), nome = n;
  /* "foto.png.png" e' la copia che ELOG mostra sotto la voce: qui e' l'immagine stessa */
  if (!b && /\.png$/i.test(n)) { b = await Archivio.file(lb.nome, k + '.mod') || (/\.tiff?\.png$/i.test(n) ? undefined : await Archivio.file(lb.nome, k.slice(0, -4))); nome = n.slice(0, -4); if (b && b.type === 'image/png') nome += '.png'; }
  /* appena aggiunto da un altro: si chiedono le novita' e si riprova */
  if (!b && !gia && IN_RETE) { await novita(true); return allegato(lb, via, true); }
  if (!b) return new Response('', { status: 404 });
  const est = nome.split('.').pop().toLowerCase();
  /* un file SVG aperto da solo non deve poter eseguire script nel sito */
  return new Response(b, { headers: Object.assign({ 'Content-Type': TIPI[est] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' }, est === 'svg' ? { 'Content-Security-Policy': "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:" } : {}) });
}

/* pulsanti rimpicciolisci / ingrandisci / ruota: come su ELOG cambiano solo la copia mostrata */
async function immagine(lb, p) {
  const a = p.img || '', orig = await Archivio.file(lb.nome, a);
  if (!orig) return piano('');
  /* come elogd: si riparte sempre dall'originale, con la rotazione e la larghezza nuove */
  const nuova = async b => {
    const m = await createImageBitmap(b), giro = b === orig ? 0 : await Anteprime.giroDi(b), w = m.width, h = m.height; m.close();
    return { giro: (giro + (p.req === 'rotleft' ? 270 : p.req === 'rotright' ? 90 : 0)) % 360, largo: Math.min(5000, Math.max(1, Math.floor(p.req === 'smaller' ? w / 1.5 : p.req === 'larger' ? w * 1.5 : /^rot/.test(p.req) ? h : w))) };
  };
  if (Anteprime.DOC.test(a)) {
    await Anteprime.pagine(orig, a, async (k, disegna) => { const b = await Archivio.file(lb.nome, k), n = b && p.req !== 'original' ? await nuova(b) : {}; await Archivio.salvaFile(lb.nome, k, await disegna(n.giro, n.largo), true); });
    return piano('');
  }
  const km = a + '.png.mod'; if (p.req === 'original') { await Archivio.eliminaFile(lb.nome, km); return piano(''); }
  const n = await nuova(await Archivio.file(lb.nome, km) || orig), b = await createImageBitmap(orig);
  await Archivio.salvaFile(lb.nome, km, await Anteprime.gira(b, n.giro, n.largo), true);
  return piano('');
}

/* ---- elenco ---- */
const espr = (t, cs) => { try { return new RegExp(t, cs ? 'g' : 'gi'); } catch (e) { throw pagina('Espressione di ricerca non valida: <b>' + Pagine.esc(t) + '</b>. Per cercare un simbolo come ( [ * + ? scrivi prima \\'); } };
const nudo = h => String(h || '').replace(/<\/?(?:a|abbr|b|big|code|em|font|i|ins|mark|s|small|span|strike|strong|sub|sup|tt|u|var)(?:\s[^>]*)?>/gi, '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&agrave;/g, 'à').replace(/&egrave;/g, 'è').replace(/&igrave;/g, 'ì').replace(/&ograve;/g, 'ò').replace(/&ugrave;/g, 'ù').replace(/&eacute;/g, 'é').replace(/&deg;/g, '°').replace(/&amp;/g, '&');
async function elenco(lb, io, p, u, via, m, avviso) {
  /* un filtro rapido si aggiunge alla ricerca in corso */
  if (p.lastcmd !== undefined && !p.cmd) {
    const [v, ...r] = p.lastcmd.split('?'), q = new URLSearchParams(r.join('?')); for (const k of [...q.keys()]) if (/^((j|a|sm)?cmd|confirm|config|cfgpage|lastcmd)$/i.test(k)) q.delete(k);
    for (const n of ['last', 'subtext'].concat(lb.campi.map(c => c.n))) if (p[n] === '_all_') q.delete(n); else if (p[n] !== undefined) q.set(n, p[n]);
    return vai(lb, (/^(past-?|last)\d+$/.test(v) ? v : '') + (String(q) ? '?' + q : ''));
  }
  if (IN_RETE && !(await Archivio.leggi('intera'))) avviso = (avviso ? avviso + '<br>' : '') + 'Le voci non sono ancora state scaricate tutte: questo elenco &egrave; <b>incompleto</b>. Ricarica la pagina quando torna la rete.';
  const tutti = p.all === '1', esporta = /^(CSV[123]|XML|Raw)$/.test(p.mode || '');
  let modo = /^(full|summary|threaded)$/.test(p.mode || '') ? p.mode : esporta ? 'summary' : (await Archivio.leggi('elmode')) || 'threaded';
  if (tutti && esporta) throw pagina("L'esportazione si fa da un logbook alla volta: i logbook hanno campi diversi e numerazioni proprie. Ripeti la ricerca dentro il logbook che ti interessa ed esporta da l&igrave;.");
  if (p.mode && !esporta && !tutti && !p.cmd && !(p.npp && p.reverse)) await Archivio.scrivi('elmode', modo).catch(() => {});
  let voci = [], mappe = {};
  for (const l of tutti ? LOGBOOK : [lb]) { const c = await carica(l); voci = voci.concat(c.voci); mappe[l.nome] = c.mappa; }
  const attivo = k => p[k] !== undefined && p[k] !== '_all_' && !/^--/.test(p[k]), mostra = [], re = {};
  /* periodo */
  const data = (s, fine) => {
    const v = k => p[k + s] === undefined ? null : parseInt(p[k + s], 10) || 0, y0 = v('y'), m0 = v('m'), d0 = v('d'), h0 = v('h'), og = new Date();
    if (y0 === null && m0 === null && d0 === null) { if (h0 !== null || v('n') !== null || v('c') !== null) throw pagina("Hai indicato un orario senza la data: scegli anche giorno, mese e anno, oppure togli l'orario."); return null; }
    const y = y0 === null ? og.getFullYear() : y0; if (y < 1970 || y > 9999) throw pagina('Error: Year ' + Pagine.esc(p['y' + s]) + ' out of range');
    /* solo l'anno = tutto l'anno; senza mese o anno valgono quelli di oggi */
    const mm = m0 !== null ? m0 : y0 !== null && d0 === null ? (fine ? 12 : 1) : og.getMonth() + 1, d = d0 !== null ? d0 : fine ? new Date(y, mm, 0).getDate() : 1;
    if (h0 === null && (v('n') !== null || v('c') !== null)) throw pagina("Hai indicato minuti o secondi senza l'ora: scegli anche l'ora, oppure togli minuti e secondi.");
    const x = new Date(y, mm - 1, d); if (x.getDate() !== d || x.getMonth() !== mm - 1) throw pagina(`La data ${String(d).padStart(2, '0')}/${String(mm).padStart(2, '0')}/${y} non esiste: correggi il giorno e ripeti la ricerca.`);
    return h0 !== null ? new Date(y, mm - 1, d, h0, v('n') || 0, v('c') || 0, fine ? 999 : 0) : fine ? new Date(+new Date(y, mm - 1, d + 1) - 1) : x;
  };
  const passato = m && m[1] !== 'page', da = passato ? null : data('a'), a = passato ? null : data('b', true);
  if (da && a && a < da) throw pagina('Errore: la data iniziale &egrave; posteriore a quella finale');
  let filtrato = false; voci.sort(perData);
  if (m && m[1] === 'last') { const n = +m[2] || 10; if (n < voci.length) { voci = voci.slice(-n); filtrato = true; } }
  const tieni = f => { voci = voci.filter(f); filtrato = true; };
  if (attivo('last')) { const n = +p.last; mostra.push(['Limita la ricerca agli ultimi', n + ' giorni']); tieni(v => v.data >= Date.now() - n * 864e5); }
  if (da) { mostra.push(['Data inizio', Pagine.quando(da)]); tieni(v => v.data >= +da); }
  if (a) { mostra.push(['Data fine', Pagine.quando(a)]); tieni(v => v.data <= +a); }
  if (m && m[1] === 'past') { const n = +m[2] || 1; tieni(v => v.data >= Date.now() - (n < 0 ? -n * 36e5 : n * 864e5)); }
  if (p.new_entries === '1') { const t = (await Archivio.leggi('visita')) || Date.now() - 864e5; mostra.push(['Voci nuove da', Pagine.quando(t)]); tieni(v => v.data >= t); }
  for (const c of lb.campi) if (attivo(c.n)) {
    const x = espr(p[c.n], p.casesensitive); re[c.n] = x;
    mostra.push([c.n, p[c.n].replace(/^\^(.*)\$$/, (y, z) => z.replace(/\\([.*+?^${}()|[\]\\])/g, '$1')), 1]); tieni(v => { x.lastIndex = 0; return x.test(v.attr[c.n] || ''); });
  }
  if (attivo('subtext')) {
    const x = espr(p.subtext, p.casesensitive); if (p.sall) re['*'] = x; mostra.push(['Testo', p.subtext, 1]);
    tieni(v => { x.lastIndex = 0; if (x.test(nudo(v.testo))) return true; return !!p.sall && Object.values(v.attr).some(s => { x.lastIndex = 0; return x.test(s || ''); }); });
  }
  if (esporta) voci = voci.filter(v => !(v.bozza && v.nuova));
  const albero = modo === 'threaded';
  let righe = voci;
  if (albero && !filtrato) {
    /* la conversazione con l'ultima risposta piu' recente sta in fondo, come su ELOG */
    const ult = new Map(), cima = v => { let x = v, y; while (x.padre && (y = mappe[x.lb].get(x.padre))) x = y; return x; };
    for (const v of voci) if (!v.bozza || !v.padre) { const t = cima(v); ult.set(t, Math.max(ult.get(t) || 0, v.data)); }
    righe = voci.filter(v => !v.padre).sort((x, y) => ult.get(x) - ult.get(y) || perData(x, y));
  } else if (albero && tutti) righe = voci;
  const ord = p.sort || p.rsort;
  if (ord && !albero) {
    const numerico = lb.campi.some(c => c.n === ord && c.num);
    const val = v => ord === 'ID' ? v.id : ord === 'Data' ? v.data : ord === 'Registro' ? v.lb : numerico ? (isNaN(parseFloat((v.attr[ord] || '').replace(',', '.'))) ? -Infinity : parseFloat(v.attr[ord].replace(',', '.'))) : (v.attr[ord] || '');
    righe.sort((x, y) => { const q = val(x), w = val(y); return (typeof q === 'number' ? (q === w ? 0 : q - w) : q.localeCompare(w, 'it', { numeric: true, sensitivity: 'base' })) || perData(x, y); });
    if (p.rsort) righe.reverse();
  }
  if (p.reverse === '1' && !ord) righe.reverse();
  if (esporta) return esportazione(lb, righe, p.mode, tutti);
  const tot = righe.length, per = Math.max(1, +p.npp || 20), npag = Math.max(1, Math.floor((tot - 1) / per) + 1), senza = m && m[1] !== 'page';
  let pag = m && m[1] === 'page' ? (m[2] ? (+m[2] >= 1 ? Math.min(+m[2], npag) : 1) : -1) : p.printable === '1' ? -1 : p.reverse === '1' ? 1 : npag, mid = 0;
  if (p.id && !senza) { const cerca = +p.id; let t = mappe[lb.nome].get(cerca); if (albero && !filtrato) while (t && t.padre) t = mappe[lb.nome].get(t.padre); const i = t ? righe.indexOf(t) : -1; if (i >= 0) { pag = Math.floor(i / per) + 1; mid = cerca; } }
  const inizio = senza || pag === -1 ? 0 : (pag - 1) * per;
  if (!senza && pag !== -1) righe = righe.slice(inizio, inizio + per);
  if (p.attach !== undefined && !p.cl_attform && !tutti) await Archivio.scrivi('elattach', p.attach !== '0').catch(() => {});
  const ricordo = await Archivio.leggi('elattach'), all = p.attach !== undefined ? p.attach !== '0' : p.cl_attform ? false : ricordo !== false, pieno = modo === 'full';
  const info = pieno && all ? await allegati(righe) : { pesi: {}, testi: {}, anteprime: () => [] };
  if (!p.new_entries && !tutti) await segnaVisita().catch(() => {});
  return html(Pagine.elenco(lb, io, Object.assign({ info: avviso,
    q: u.search.replace(/([?&])cmd=Cerca&?/, '$1').replace(/[?&]$/, ''), coda: via && !/^page/.test(via) ? via : '', qui: via, p, modo, espandi: p.expand === undefined ? 0 : Math.min(3, Math.max(0, +p.expand || 0)),
    righe, tot, pag, npag, perPagina: per, inizio, sel: p.select === '1' && !tutti, tutti, passati: senza && m[1] === 'past' ? +m[2] || 1 : 0, ultimi: senza && m[1] === 'last' ? +m[2] || 10 : 0,
    mostraFiltri: mostra, filtrato: filtrato || tutti, mappa: mappe[lb.nome], re, mid, allegati: all
  }, info)));
}
/* "voci nuove": dalla visita precedente, non da un minuto fa */
async function segnaVisita() {
  const u = (await Archivio.leggi('ultima')) || 0, ora = Date.now();
  if (ora - u > 36e5) await Archivio.scrivi('visita', u || ora - 864e5);
  await Archivio.scrivi('ultima', ora);
}
function esportazione(lb, righe, modo, tutti) {
  const nomi = lb.campi.map(c => c.n), scarica = (t, n, tipo) => new Response(t, { headers: { 'Content-Type': tipo + ';charset=UTF-8', 'Content-Disposition': `attachment; filename="${n}"` } });
  if (/^CSV/.test(modo)) {
    const s = modo === 'CSV1' ? ',' : ';', c = x => { x = String(x == null ? '' : x); if (/^[=+@]|^-(?!\d)/.test(x)) x = "'" + x; return '"' + x.replace(/"/g, '""') + '"'; }, con = modo === 'CSV3';
    return scarica([['Message ID', 'Date'].concat(nomi, con ? ['Text'] : []).map(c).join(s)].concat(righe.map(v => [v.id, Pagine.quando(v.data)].concat(nomi.map(n => v.attr[n]), con ? [v.testo] : []).map(c).join(s))).join('\r\n') + '\r\n', 'export.csv', 'text/csv');
  }
  if (modo === 'Raw') return scarica(righe.map(v => `$@MID@$: ${v.id}\r\nDate: ${Pagine.rfc(v.data)}\r\n${v.figli.length ? `Reply to: ${v.figli.join(', ')}\r\n` : ''}${v.padre ? `In reply to: ${v.padre}\r\n` : ''}${nomi.map(n => `${n}: ${v.attr[n] || ''}\r\n`).join('')}Attachment: ${(v.att || []).join(',')}\r\nEncoding: HTML\r\n========================================\r\n${v.testo}\r\n`).join(''), 'export.txt', 'text/plain');
  const x = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return scarica('<?xml version="1.0" encoding="UTF-8"?>\n<ELOG_LIST>\n' + righe.map(v => `\t<ENTRY>\n\t\t<MID>${v.id}</MID>\n\t\t<DATE>${Pagine.rfc(v.data)}</DATE>\n${v.padre ? `\t\t<IN_REPLY_TO>${v.padre}</IN_REPLY_TO>\n` : ''}${v.figli.length ? `\t\t<REPLY_TO>${v.figli.join(', ')}</REPLY_TO>\n` : ''}${(v.att || []).length ? `\t\t<ATTACHMENT>${x(v.att.join(','))}</ATTACHMENT>\n` : ''}\t\t<ENCODING>HTML</ENCODING>\n${nomi.map(n => `\t\t<${Importa.sotto(n)}>${x(v.attr[n])}</${Importa.sotto(n)}>\n`).join('')}\t\t<TEXT>${x(v.testo)}</TEXT>\n\t</ENTRY>\n`).join('') + '</ELOG_LIST>\n', 'export.xml', 'application/xml');
}

/* ---- voce ---- */
async function voce(lb, io, id, p) {
  const { voci, mappa } = await carica(lb), v = mappa.get(id);
  const verso = ['first', 'previous', 'next', 'last'].find(k => p['cmd_' + k + '.x'] !== undefined || p['cmd_' + k] !== undefined);
  if (verso) {
    const o = voci.sort(v ? perData : (a, b) => a.id - b.id), i = v ? o.indexOf(v) : o.findIndex(x => x.id >= id), n = o.length;
    if (verso === 'first' || verso === 'last') o.sort(perData);
    if (!n) return vai(lb, '');
    if (verso === 'first') return vai(lb, o[0].id); if (verso === 'last') return vai(lb, o[n - 1].id);
    const j = verso === 'next' ? (v ? i + 1 : i) : (i < 0 ? n : i) - 1;
    return j < 0 ? vai(lb, o[0].id + '?first=1') : j >= n || (verso === 'next' && i < 0) ? vai(lb, o[n - 1].id + '?last=1') : vai(lb, o[j].id);
  }
  return html(Pagine.voce(lb, io, v, Object.assign({ id, p, mappa, mia: mia(v, io) }, v ? await allegati([v], false, true) : {})));
}

/* ---- scrivere ---- */
const gettone = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');
async function modulo(lb, io, { cmd, id, p }) {
  const { voci, mappa } = await carica(lb), v = id && mappa.get(id);
  if (id && !v) return html(Pagine.voce(lb, io, null, { id, p }));
  if (cmd === 'Modifica' && !mia(v, io)) throw new Guaio('solo_autore');
  if (cmd === 'Nuovo' && !p.ignore) { const b = voci.filter(x => x.bozza && x.bozza === io.nome && x.data > Date.now() - 7 * 864e5); if (b.length) return html(Pagine.bozze(lb, b)); }
  const d = { lb: lb.nome, origine: id || 0, data: Date.now(), attr: {}, att: [], testo: lb.testo, ver: '0', tok: gettone(), nuova: true };
  if (cmd === 'Modifica') Object.assign(d, { modifica: id, data: v.data, attr: v.attr, att: v.att, testo: v.testo, nuova: !!v.nuova, ver: String(v.versione || 1) });
  if (cmd === 'Rispondi') Object.assign(d, { padre: id, pd: v.data, attr: Object.assign({}, v.attr, { Subject: /^Re: /.test(v.attr.Subject || '') ? v.attr.Subject : 'Re: ' + (v.attr.Subject || '') }), cita: { autore: v.attr.Author, testo: v.testo } });
  /* nella copia i collegamenti "12/1" (primo allegato della voce 12) puntano al file: valgono anche se la 12 sparisce */
  if (cmd === 'Duplica') Object.assign(d, { attr: Object.assign({}, v.attr), testo: String(v.testo || '').replace(/(<a\b[^>]*?\bhref=["'])(\d+)\/(\d+)(?=["'])/gi, (t, a, n, k) => { const f = +n === id && (v.att || [])[k - 1]; return f ? `${a}${f.slice(0, 13)}/${encodeURIComponent(f.slice(14)).replace(/'/g, '%27')}` : t; }) });
  if (cmd === 'Nuovo') lb.campi.forEach(c => { if (c.pre) d.attr[c.n] = c.pre; });
  if (cmd !== 'Modifica') lb.campi.forEach(c => { if (c.nome) d.attr[c.n] = io.nome; });
  lb.campi.forEach(c => { if (!c.bloccato && p['p' + c.n]) d.attr = Object.assign({}, d.attr, { [c.n]: p['p' + c.n] }); });
  return html(Pagine.modulo(lb, io, Object.assign(d, await allegati([{ lb: lb.nome, att: d.att }], true, true))));
}

async function invia(lb, io, p, fd, u) {
  let cmd = p.cmd || '';
  if (p.jcmd === 'Save') cmd = 'Salva'; else if (p.jcmd === 'Submit') cmd = 'Invia'; else if (p.jcmd === 'XDelete') cmd = 'XDelete';
  if (p.acmd === 'Upload' || cmd === 'Upload') cmd = 'Carica';
  let att = Object.keys(p).filter(k => /^attachment\d+$/.test(k)).sort((a, b) => a.slice(10) - b.slice(10)).map(k => p[k]).filter(a => NOMEFILE.test(a));
  const via = /^delatt(\d+)$/.exec(p.smcmd || '') || Object.keys(p).map(k => /^delatt(\d+)$/.exec(k)).find(Boolean);
  /* allegati tolti: il file si butta solo a Invia, anche se nel frattempo e' passato un salvataggio automatico */
  const levati = new Set((p.crystalab_tolti || '').split('|').filter(a => NOMEFILE.test(a)));
  if (via) { const a = att.splice(+via[1], 1)[0]; if (a) levati.add(a); cmd = 'Aggiorna'; }
  if (p.crystalab_chi && p.crystalab_chi !== String(io.id)) throw new Guaio('altro_utente');
  if (p.nsel && !+p.edit_id) return inviaMolte(lb, io, p, Object.fromEntries([...fd].filter(x => typeof x[1] === 'string')), cmd);
  const id = +p.edit_id || 0;
  if (cmd === 'XDelete') { const v = id && await Archivio.voce(lb.nome, id); if (v) {
    if (p.crystalab_ver !== undefined && p.crystalab_ver !== String(v.versione || 1) && v.gettone !== p.crystalab_tok) return html(Pagine.errore('Questa voce &egrave; stata cambiata nel frattempo da un\'altra finestra: <b>non</b> &egrave; stata eliminata. Riaprila e controlla.'), 409);
    const { mappa } = await carica(lb), x = mappa.get(id); if (x.figli.length) return elimina(lb, id, {}); await cancella(lb, [id], false, { [id]: x.versione || 1 }, mappa); } return vai(lb, ''); }

  /* file arrivati col modulo */
  const nuovi = [];
  if (fd) for (const [k, f] of fd) if (k === 'attfile' && typeof f !== 'string' && f.name) {
    if (/[,;+=<>"\x00-\x1f]/.test(f.name) || f.name.length > 250) return html(Pagine.errore(`Error: Filename &quot;${f.name.replace(/[<&]/g, '')}&quot; contains invalid character`), 404);
    if (!f.size) return html(Pagine.errore('Il file &laquo;' + f.name.replace(/[<&]/g, '') + '&raquo; &egrave; vuoto, o il browser non riesce pi&ugrave; a leggerlo: torna indietro e sceglilo di nuovo. Non &egrave; stato caricato.'), 404);
    if (f.size > 25 * 1048576) return html(Pagine.errore('Il file &egrave; troppo grande (massimo 25 MB)'), 404);
    const base = f.name.replace(/^.*[\\/]/, ''); let n, t = Date.now();
    do { n = timbro(t) + '_' + base; t += 1000; } while (await Archivio.info(lb.nome, n) || await occupati(lb, n) || await Archivio.salvaFile(lb.nome, n, new Blob([await f.arrayBuffer()], { type: f.type })) === false);
    nuovi.push(n); if (Anteprime.DOC.test(n)) await Anteprime.crea(lb.nome, n);
  }
  att = att.concat(nuovi);
  const mini = {}; for (const n of nuovi) if (/\.tiff?$/i.test(n)) { for (const x of Anteprime.nomi(n)) if (await Archivio.info(lb.nome, x)) { mini[n] = x; break; } } else if (Pagine.IMG.test(n)) mini[n] = n + '.png';
  if (p.acmd === 'Upload') return piano(JSON.stringify({ attachments: nuovi.map(n => Object.assign({ fullName: n }, mini[n] ? { thumbName: mini[n] } : {}, { contentType: (TIPI[n.split('.').pop().toLowerCase()] || 'application/octet-stream').split(';')[0] })) }), 'application/json');

  const testo = Pulisci(p.Text), attr = {};
  for (const c of lb.campi) attr[c.n] = p[c.n] || '';
  const vecchia = id ? await Archivio.voce(lb.nome, id) : null;
  /* un campo compilato che nel frattempo ha cambiato nome o e' stato tolto: non deve sparire in silenzio */
  if (cmd !== 'Salva') { const via = (p.crystalab_campi || '').split('|').filter(n => n && p[n] && !lb.campi.some(c => c.n === n) && !(vecchia && vecchia.attr[n] === p[n])); if (via.length) throw new Guaio('campi_cambiati'); }
  /* i campi che la configurazione non ha piu' restano nella voce */
  if (vecchia) for (const k in vecchia.attr) if (attr[k] === undefined) attr[k] = vecchia.attr[k];
  if (vecchia ? vecchia.attr.Author !== undefined : lb.campi.some(c => c.n === 'Author')) attr.Author = vecchia ? vecchia.attr.Author : io.nome;

  if (cmd === 'Salva' || cmd === 'Invia') {
    if (cmd === 'Invia') for (const c of lb.campi) if (c.obb && !attr[c.n]) return html(Pagine.errore(`Errore: l'attributo <b>${c.n}</b> non &egrave; stato compilato`), 404); else if (c.num && !numero(attr[c.n])) return html(Pagine.errore(`Errore: <b>${c.n}</b> l'attributo deve essere numerico`), 404);
    if (!IN_RETE && vecchia && p.crystalab_ver !== undefined && p.crystalab_ver !== String(vecchia.versione || 1) && vecchia.gettone !== p.crystalab_tok)
      return html(Pagine.errore('Questa voce &egrave; stata cambiata nel frattempo da un\'altra finestra: le tue modifiche <b>non</b> sono state salvate. Copia il testo, riapri la voce e riprova.'), 404);
    const modificata = !!vecchia && !vecchia.nuova && !p.resubmit;
    const v = vecchia || { lb: lb.nome, data: Date.now(), padre: +p.reply_to || 0, nuova: true }; if (!vecchia && v.padre) v.padre_data = +p.crystalab_pd || null;
    Object.assign(v, { attr, testo: cmd === 'Invia' ? collega(testo, id && !p.resubmit ? id : '{{id-voce}}') : testo, versione: (v.versione || 0) + 1, gettone: p.crystalab_tok || '' });
    const tolti = [...new Set((v.att || []).concat([...levati]))].filter(a => !att.includes(a)); v.att = att;
    if (cmd === 'Salva') v.bozza = io.nome; else { delete v.bozza; delete v.nuova; }
    let n = v.id;
    /* "Reinvia" ripetuto dopo una risposta persa: il vecchio numero non c'e' piu', il database riconosce l'invio */
    if (id && !vecchia) { if (IN_RETE && p.resubmit && cmd === 'Invia') n = v.id = id; else { if (IN_RETE) { await Archivio.aggiorna(true); if (await Archivio.voce(lb.nome, id)) throw new Guaio('rete'); } throw new Guaio('eliminata'); } }
    if (IN_RETE) n = !n ? await Archivio.nuova(v) : cmd === 'Invia' && p.resubmit ? await Archivio.reinvia(v, p.crystalab_ver) : (await Archivio.salva(v, p.crystalab_ver), n);
    else if (cmd === 'Invia' && p.resubmit && vecchia) { await Archivio.elimina(lb.nome, v.id); delete v.id; v.data = Date.now(); n = await Archivio.nuova(v); const { voci } = await carica(lb); for (const f of await Archivio.voci(lb.nome)) if (f.padre === vecchia.id && f.id !== n) { f.padre = n; await Archivio.salva(f); } }
    else if (n) await Archivio.salva(v); else n = await Archivio.nuova(v);
    if (cmd === 'Invia' && tolti.length) await buttaLiberi(lb, tolti, n).catch(() => {});
    if (cmd === 'Salva') return piano(`OK ${n}\n`); if (p.suppress) return vai(lb, n + '?suppress=1');
    /* la voce e' salvata: se le email non partono si dice, ma non e' un errore di salvataggio */
    try { const l = await Archivio.avvisa(lb.nome, n, modificata) || []; return vai(lb, n + (l.length >= 10 ? '?mail0=' + l.length + '+destinatari' : l.length ? '?' + l.map((x, i) => 'mail' + i + '=' + encodeURIComponent(x)).join('&') : '')); } catch (e) { if (!e.codice) throw e; console.warn('logbook, email:', e.codice, String(e)); return vai(lb, n + '?error=' + (e.codice === 'posta_troppa' ? e.codice : e.codice === 'esito_ignoto' ? 'posta_ignota' : 'posta_ferma')); }
  }
  /* Carica, Anteprima, Aggiorna: si ripresenta il modulo */
  const d = { lb: lb.nome, origine: id, modifica: id, data: vecchia ? vecchia.data : Date.now(), padre: +p.reply_to || 0, attr, att, testo, ver: p.crystalab_ver || '0', tolti: [...levati].join('|'), tok: p.crystalab_tok || gettone(), pd: p.crystalab_pd,
    nuova: p.new_entry === '1', anteprima: cmd === 'Anteprima', modificata: p.entry_modified === '1', zitto: !!p.suppress };
  return html(Pagine.modulo(lb, io, Object.assign(d, await allegati([{ lb: lb.nome, att }], true, true))));
}
/* "elog:12" nel testo diventa un collegamento (fuori dai tag e dai collegamenti gia' fatti) */
const numero = v => !String(v || '').trim() || /^\s*[-+]?([0-9]+([.,][0-9]*)?|[.,][0-9]+)\s*$/.test(v);
function collega(t, mia) {
  let inA = 0;
  return t.split(/(<[^>]*>)/).map(x => {
    if (x[0] === '<') { if (/^<a\s/i.test(x)) inA++; else if (/^<\/a/i.test(x)) inA--; return x; }
    return inA > 0 ? x : x.replace(/(^|[^\w])elog:(\d+(?:\/\d+)?|[\w+%]*\/\d+(?:\/\d+)?)/g, (m, a, l) => l[0] === '/' ? /^\/\d+$/.test(l) && mia ? `${a}<a href="${mia}${l}">elog:${l}</a>` : m : `${a}<a href="${/^\d/.test(l) ? '' : '../'}${l}">elog:${l}</a>`);
  }).join('');
}

/* ---- piu' voci insieme ---- */
const sotto = (ids, mappa) => { const r = new Set(); (function giu(l) { for (const i of l) if (mappa.has(i) && !r.has(i)) { r.add(i); giu(mappa.get(i).figli); } })(ids); return [...r]; };
const TESTO_UGUALE = '--- mantieni il testo originale ---';
async function moduloMolte(lb, io, p, d) {
  const { mappa } = await carica(lb), ids = scelti(p).filter(i => mappa.has(i)), albero = p.crystalab_mode === 'threaded', tutte = albero ? sotto(ids, mappa) : ids;
  if (!ids.length) return html(Pagine.errore('Questo elemento &egrave; stato cancellato'), 404);
  if (tutte.some(i => !mia(mappa.get(i), io))) throw new Guaio('solo_autore');
  const attr = {}; for (const c of lb.campi) { const v = tutte.map(i => mappa.get(i).attr[c.n] || ''); attr[c.n] = v.every(x => x === v[0]) ? v[0] : Pagine.MANTIENI; }
  const ver = i => mappa.get(i).versione || 1, scelte = []; for (let k = 0; k < +p.nsel; k++) if (mappa.has(+p['s' + k])) scelte.push({ k, id: +p['s' + k], ver: p['crystalab_mv' + k] || ver(+p['s' + k]) });
  return html(Pagine.modulo(lb, io, Object.assign({ lb: lb.nome, data: Date.now(), attr, att: [], testo: TESTO_UGUALE, molte: { nsel: +p.nsel, scelte, albero, lastcmd: p.lastcmd, rv: albero ? p.crystalab_rv || tutte.map(i => i + ':' + ver(i)).join(',') : '', rimostra: !!d } }, await allegati([]), d)));
}
async function inviaMolte(lb, io, p, tutti, cmd) {
  const tenuto = v => v === undefined || v === '<keep>' || v === Pagine.MANTIENI, testo = tutti.Text === undefined || tutti.Text.includes('mantieni il testo originale') ? null : Pulisci(tutti.Text);
  if (cmd !== 'Invia') { const attr = {}; for (const c of lb.campi) attr[c.n] = tenuto(tutti[c.n]) ? Pagine.MANTIENI : tutti[c.n]; return moduloMolte(lb, io, p, { attr, testo: Pulisci(tutti.Text), anteprima: cmd === 'Anteprima', modificata: true, zitto: !!p.suppress }); }
  const { mappa } = await carica(lb), attr = {}, attese = new Map(), prima = new Map((p.crystalab_rv || '').split(',').filter(Boolean).map(x => x.split(':').map(Number)));
  for (const c of lb.campi) if (!c.bloccato && c.n !== 'Author' && !tenuto(tutti[c.n])) { if (c.obb && !tutti[c.n]) return html(Pagine.errore(`Errore: l'attributo <b>${c.n}</b> non &egrave; stato compilato`), 404); if (c.num && !numero(tutti[c.n])) return html(Pagine.errore(`Errore: <b>${c.n}</b> l'attributo deve essere numerico`), 404); attr[c.n] = tutti[c.n]; }
  for (let k = 0; k < +p.nsel; k++) if (p['s' + k]) attese.set(+p['s' + k], +p['crystalab_mv' + k] || 0);
  const cambiate = [...attese].filter(([i, v]) => !mappa.has(i) || (mappa.get(i).versione || 1) !== v).map(x => x[0]); if (cambiate.length) throw new Guaio('cambiate', cambiate.join(', '));
  if (p.crystalab_mode === 'threaded') {
    const ora = sotto([...attese.keys()], mappa); if (ora.length !== prima.size || ora.some(i => prima.get(i) !== (mappa.get(i).versione || 1))) return html(Pagine.errore('Una risposta delle conversazioni selezionate &egrave; stata cambiata, aggiunta o tolta da qualcuno dopo che hai aperto la modifica. Nessuna voce &egrave; stata cambiata, per non cancellare il suo lavoro: torna all\'elenco e riapri la modifica.'), 409);
    ora.forEach(i => attese.set(i, prima.get(i)));
  }
  if (Object.keys(attr).length || testo !== null) await Archivio.salvaMolte(lb.nome, [...attese].map(([id, attesa]) => ({ id, attesa, attr, testo: testo === null ? null : collega(testo) })));
  return vai(lb, '');
}

/* ---- eliminare ---- */
/* un file con le sue anteprime; mai un'anteprima che e' anche l'allegato di qualcuno */
async function buttaFile(lb, a, voci) { const usati = new Set((voci || await Archivio.voci(lb.nome)).flatMap(v => v.att || [])); for (const k of [a, a + '.png.mod', ...Anteprime.nomi(a)]) if (k === a || !usati.has(k)) await Archivio.eliminaFile(lb.nome, k); }
const occupati = async (lb, a) => { for (const k of Anteprime.nomi(a)) if (await Archivio.info(lb.nome, k)) return true; return false; };
/* butta i file che nessuna voce usa piu': un'immagine citata in una risposta resta. "mia": voce il cui testo non conta */
async function buttaLiberi(lb, file, mia) {
  if (!file.length) return; const qui = await Archivio.voci(lb.nome);
  for (const a of await Archivio.liberi(lb.nome, [...new Set(file)], mia)) await buttaFile(lb, a, qui).catch(() => {});
}
async function cancella(lb, ids, conRisposte, attese, mappa) {
  const file = (conRisposte ? sotto(ids, mappa) : ids.filter(i => mappa.has(i))).flatMap(i => mappa.get(i).att || []);
  /* prima le voci (tutte o nessuna, nel database), poi i loro file */
  if (IN_RETE) await Archivio.cancella(lb.nome, ids, conRisposte, attese);
  else for (const i of conRisposte ? sotto(ids, mappa) : ids) { const v = await Archivio.voce(lb.nome, i); if (!v) continue; if (!conRisposte) for (const x of await Archivio.voci(lb.nome)) if (x.padre === i) { x.padre = v.padre; await Archivio.salva(x); } await Archivio.elimina(lb.nome, i); }
  await buttaLiberi(lb, file).catch(() => {});
}
/* chi puo' cambiare una voce: lo decide il database, qui si evita di aprire pagine inutili */
const mia = (v, io) => !IN_RETE || !v || !!io.admin || (v.autore ? v.autore === io.id : (v.attr || {}).Author === io.nome);
const scelti = p => { const r = []; for (let i = 0; i < +p.nsel; i++) if (p['s' + i]) r.push(+p['s' + i]); return r; };
async function elimina(lb, id, p) {
  const { voci, mappa } = await carica(lb), ids = (id ? [id] : scelti(p)).filter(i => mappa.has(i)), albero = p.crystalab_mode === 'threaded', io = await Archivio.io();
  if (p.confirm === 'No') return vai(lb, id || (p.lastcmd || ''));
  if (!ids.length) return html(Pagine.errore(id ? 'Questo elemento &egrave; stato cancellato' : 'Nessun elemento selezionato per la cancellazione'), 404);
  if (ids.some(i => !mia(mappa.get(i), io))) throw new Guaio('solo_autore');
  if ((id || albero) && sotto(ids, mappa).some(i => !mia(mappa.get(i), io))) throw new Guaio('risposte_altrui');
  if (/^S[iì]/.test(p.confirm || '')) {
    /* si elimina solo quello che la pagina di conferma ha mostrato */
    const giu = !!id || albero, tutte = giu ? sotto(ids, mappa) : ids, attese = Object.fromEntries((p.crystalab_dv || '').split(',').filter(Boolean).map(x => x.split(':').map(Number)));
    if (tutte.some(i => attese[i] !== (mappa.get(i).versione || 1))) throw new Guaio('cambiata_elimina');
    await cancella(lb, ids, giu, attese, mappa);
    if (!id) return vai(lb, p.lastcmd || '');
    const resto = (await Archivio.voci(lb.nome)).filter(v => !(v.bozza && v.nuova)).sort(perData), n = +p.nextmsg, cime = resto.filter(v => !v.padre);
    return vai(lb, resto.some(v => v.id === n) ? n : cime.length ? cime[cime.length - 1].id : '');
  }
  const dopo = voci.map(v => v.id).filter(i => i > (id || 0)).find(i => !mappa.get(i).padre) || 0;
  return html(Pagine.elimina(lb, { una: !!id, voci: ids.map(i => ({ v: mappa.get(i), n: quante(mappa.get(i), mappa) })), prossima: dopo, albero, ultimo: p.lastcmd, dv: (id || albero ? sotto(ids, mappa) : ids).map(i => i + ':' + (mappa.get(i).versione || 1)).join(',') }));
}

/* le iscrizioni vanno per nome: mentre la pagina era aperta l'elenco puo' essere cambiato, e chi salva puo' non vedere tutti i logbook */
function iscritto(chi, p) {
  let visti = []; try { visti = JSON.parse(p.crystalab_lb || '[]'); } catch (e) {}
  const scelti = Object.keys(p).filter(k => /^sub_lb\d+$/.test(k)).map(k => p[k]);
  return [...new Set((chi.iscrizioni || []).filter(n => !visti.includes(n)).concat(scelti.filter(n => LOGBOOK.some(l => l.nome === n))))];
}
/* ---- importazione, password, utenti, configurazione ---- */
async function comandi(req, lb, io, p, fd, u) {
  const cmd = p.cmd || '', admin = () => { if (!io.admin) throw new Guaio('solo_admin'); }, cfg = () => Archivio.cfg();
  if (cmd === 'Aiuto') return html(Pagine.aiuto());
  if (cmd === 'Annulla' || p.tmp === 'Annulla') return vai(lb, p.cfgpage || /logbook$/.test(cmd) || p.lbname !== undefined || p.config ? '?cmd=Configurazione' : '');
  if (/^(Importa|Importa CSV|Importazione XML)$/.test(cmd)) {
    if (req.method === 'POST') return importaFile(lb, io, p, fd, u, cmd);
    return html(cmd === 'Importa' ? Pagine.importa() : Pagine[cmd === 'Importa CSV' ? 'importaCsv' : 'importaXml'](lb, io, p));
  }
  if (cmd === 'Configurazione') {
    if (/^\d+$/.test(u.pathname.split('/')[2])) return vai(lb, '?cmd=Configurazione');
    const tt = await Archivio.utenti(), chi = io.admin && tt.find(x => x.login === (p.cfg_user || '').toLowerCase()) || io;
    return html(Pagine.configurazione(lb, io, chi, tt, { perEmail: p.sort_email }));
  }
  if (cmd === 'Modifica password') {
    const chi = io.admin && (await Archivio.utenti()).find(x => x.login === (p.config || '').toLowerCase()) || io, mio = chi.id === io.id, pagina = e => html(Pagine.password(chi, mio, e));
    if (req.method !== 'POST') return pagina();
    const no = parola(p); if (no) return pagina(no);
    try { await Archivio.cambiaPassword(chi.id, p.oldpwd || '', p.newpwd); } catch (e) { if (e.codice === 'negato') return pagina('Password errata'); if (e.codice === 'password_corta') return pagina(GUAI.password_corta); throw e; }
    return vai(lb, mio ? '' : '?cmd=Configurazione&cfg_user=' + encodeURIComponent(chi.login));
  }
  if (cmd === "Cancella l'utente") {
    soloModulo(req); const chi = (await Archivio.utenti()).find(x => x.login === p.config); if (!chi) throw new Guaio('utente_mancante');
    await Archivio.cancellaUtente(chi.id); return chi.id === io.id ? Response.redirect(u.origin + '/', 302) : vai(lb, '?cmd=Configurazione');
  }
  if (cmd === 'Salva' && p.cfgpage && p.config) {
    soloModulo(req); const chi = (await Archivio.utenti()).find(x => x.login === p.config); if (!chi) throw new Guaio('utente_mancante');
    const no = persona(p); if (no) return html(Pagine.errore(no), 404);
    await Archivio.salvaUtente({ id: chi.id, login: p.new_user_name.trim(), nome: p.new_full_name.trim(), email: p.new_user_email.trim(), attivo: io.admin ? p.active === '1' : chi.attivo, iscrizioni: iscritto(chi, p) });
    return vai(lb, '');
  }
  /* ---- da qui solo amministratori ---- */
  const salva = async (testo, attesa, poi, rinomina) => { const c = Config.costruisci(testo); if (c.errori.length) return html(Pagine.errore('La configurazione ha errori, niente &egrave; stato salvato:<br><br>' + c.errori.join('<br>')), 404); if (rinomina) await Archivio.rinomina(...rinomina, testo, attesa, c.admin); else await Archivio.salvaCfg(testo, attesa, c.admin); return poi(); };
  if (cmd === 'Modifica il file di configurazione' || cmd === 'Cambia [global]') { admin(); const c = await cfg(), g = cmd === 'Cambia [global]'; return html(Pagine.fileCfg(lb, io, { globale: g, testo: Config.sezione(c.testo, g ? 'global' : lb.nome), versione: c.versione })); }
  if (cmd === 'Salva' && p.cfgpage && p.Text !== undefined) {
    soloModulo(req); admin(); const c = await cfg(), scritto = Config.cambia(c.testo, p.global ? 'global' : lb.nome, p.Text);
    if (c.versione === +p.crystalab_ver + 1 && Config.completa(scritto, c.testo).testo === c.testo) return vai(lb, '?cmd=Configurazione'); /* stesso salvataggio ripetuto */ if (c.versione !== +p.crystalab_ver) throw new Guaio('configurazione_cambiata');
    /* i logbook scritti a mano nascono qui; se uno con quel nome ha ancora le sue voci, riaprirlo va chiesto: lo fa il pulsante */
    const { testo, nuovi } = Config.completa(scritto, c.testo), vecchi = nuovi.length ? new Set((await Archivio.voci()).map(v => v.lb.toLowerCase())) : new Set(), gia = nuovi.filter(n => vecchi.has(n.toLowerCase()));
    if (gia.length) return html(Pagine.errore('Un logbook "' + gia[0].replace(/&/g, '&amp;').replace(/</g, '&lt;') + '" c\'era gi&agrave; e le sue voci sono ancora nel database: per riaprirlo usa il pulsante &laquo;Crea un nuovo logbook&raquo;. Niente &egrave; stato salvato.'), 404);
    return salva(testo, c.versione, () => nuovi.length === 1 ? Response.redirect(u.origin + '/' + lbEnc(nuovi[0]) + '/?cmd=Configurazione', 302) : nuovi.length ? Response.redirect(u.origin + '/', 302) : vai(lb, '?cmd=Configurazione'));
  }
  if (cmd === 'Cancella questo logbook') {
    admin(); if (p.confirm === 'No') return vai(lb, '?cmd=Configurazione'); if (!p.confirm) return html(Pagine.togliLb(lb));
    soloModulo(req); const c = await cfg(); return salva(Config.togli(c.testo, lb.nome), c.versione, () => Response.redirect(u.origin + '/', 302));
  }
  if (cmd === 'Rinomina questo logbook' || cmd === 'Crea un nuovo logbook') {
    admin(); const cambia = cmd[0] === 'R'; let n = (p.lbname || '').trim(), resti = cambia || !n ? null : (await Archivio.voci()).find(v => v.lb.toLowerCase() === n.toLowerCase()); if (resti && !trovaLb(n)) n = resti.lb; if (!n) return html(cambia ? Pagine.rinominaLb() : Pagine.nuovoLb(lb));
    soloModulo(req); if (!Config.nomeOk(n)) return html(Pagine.errore('Questo nome non si pu&ograve; usare: niente punteggiatura, salvo punto, trattino e &amp;, e al massimo 60 caratteri.'), 404);
    if (trovaLb(n) && !(cambia && trovaLb(n) === lb && n !== lb.nome)) return html(Pagine.errore('Il logbook "' + n.replace(/&/g, '&amp;') + '" &egrave; gi&agrave; presente, scegli un altro nome'), 404);
    if (!cambia && p.confirm === 'No') return vai(lb, '?cmd=Configurazione');
    /* le voci di un logbook tolto restano nel database: rifarlo le mostra di nuovo, e va detto */
    const vecchie = cambia || p.confirm || !resti ? 0 : (await Archivio.voci(n)).length; if (vecchie) return html(Pagine.riapriLb(n, p.template, vecchie, p.dove || ''));
    const c = await cfg(), dove = p.dove || '', su = dove.slice(2).toLowerCase();
    if (!cambia && dove && !(dove[0] === 'l' && trovaLb(su)) && !Config.gruppi(c.testo).some(g => g.nome.toLowerCase() === su)) throw new Guaio('configurazione_cambiata');   /* il posto scelto non c'e' piu' */
    return salva(cambia ? Config.rinomina(c.testo, lb.nome, n) : Config.aggiungi(c.testo, n, p.template, dove), c.versione, () => Response.redirect(u.origin + '/' + lbEnc(n) + '/?cmd=Configurazione', 302), cambia && [lb.nome, n]);
  }
  return null;
}

async function importaFile(lb, io, p, fd, u, cmd) {
  const xml = cmd === 'Importazione XML' || fd.has('xmlfile'), f = fd.get(xml ? 'xmlfile' : 'csvfile');
  if (!f || typeof f === 'string' || !f.name) return html(Pagine[xml ? 'importaXml' : 'importaCsv'](lb, io, p));
  const r = Importa[xml ? 'xml' : 'csv'](await Importa.leggi(f), lb.campi, { sep: p.sep, deduci: !!p.head, prima: !!p.notignore && !p.head, testo: !!p.filltext, tieni: xml && !!p.keep });
  if (p.preview) return html(Pagine.anteprimaImporta({ tipo: xml ? 'XML' : 'CSV', file: f.name, nascosti: xml ? { head: p.head, keep: p.keep } : { sep: p.sep, head: p.head, notignore: p.notignore, filltext: p.filltext }, campi: r.campi, voci: r.voci, testo: r.testo }));
  /* "Deduci": i campi nuovi del logbook e le voci si salvano insieme, o niente */
  let nuova = null; const nomi = r.campi.map(c => c.n);
  if (p.head && nomi.join('\n') !== lb.campi.map(c => c.n).join('\n')) {
    if (!io.admin) throw new Guaio('solo_admin'); const c = await Archivio.cfg(), t = Config.campi(c.testo, lb.nome, nomi), k = Config.costruisci(t);
    if (k.errori.length) return html(Pagine.errore('I nomi dei campi del file non si possono usare:<br>' + k.errori.join('<br>') + '<br>Nessuna voce &egrave; stata importata.'), 404);
    nuova = { testo: t, attesa: c.versione, admin: k.admin };
  }
  const fatti = [];
  try {
    const n = { voci: 0, mancanti: 0, orfane: 0, saltate: 0 }, via = []; let voci;
    const { mappa } = await carica(lb), tieni = xml && p.keep;
    if (xml && !tieni) {
      let t = Date.now();
      for (const v of r.voci) {
        v.nomi = new Map(); v.pos = []; const nuovi = [];
        for (const a of v.att) {
          const b = await Archivio.file(lb.nome, a); if (!b) { n.mancanti++; v.pos.push(0); continue; }
          let x; do { x = timbro(t) + '_' + a.slice(14); t += 1000; } while (await Archivio.info(lb.nome, x) || await occupati(lb, x) || await Archivio.salvaFile(lb.nome, x, b) === false);
          fatti.push(x); nuovi.push(x); v.nomi.set(a, x); v.pos.push(nuovi.length);
          /* le pagine di anteprima dei PDF e le copie girate o rimpicciolite seguono il file */
          const nx = Anteprime.nomi(x), segue = Anteprime.nomi(a).map((y, i) => [y, nx[i]]).concat([[a + '.png.mod', x + '.png.mod']]);
          for (const [da, va] of segue) { const c = await Archivio.file(lb.nome, da); if (c) await Archivio.salvaFile(lb.nome, va, c); }
        }
        v.att = nuovi;
      }
    } else if (tieni) for (const v of r.voci) { const c = []; for (const a of v.att) if (await Archivio.info(lb.nome, a)) c.push(a); else n.mancanti++; v.att = c; }
    const senzaGiri = l => { const m = new Map(l.map(v => [v.id, v])), su = v => { const q = m.get(v.padre) || (tieni && mappa.get(v.padre)); return q || null; }; for (const v of l) { let q = su(v), k = 0; while (q && q.id !== v.id && k++ < 1000) q = su(q); if (q) v.padre = 0; } };
    for (let giro = 0; ; giro++) {
      const base = await Archivio.prossimo(lb.nome), ora = Date.now(); n.orfane = n.saltate = 0; via.length = 0;
      if (!xml) voci = r.voci.map((v, i) => ({ id: base + i, data: v.data || ora, padre: 0, attr: v.attr, testo: Importa.html(v.testo), att: [] }));
      else if (tieni) {
        voci = []; const numeri = new Set([...mappa.keys(), ...r.voci.map(v => v.mid)]);
        for (const v of r.voci) { const c = mappa.get(v.mid); if (c && c.bozza) { n.saltate++; continue; } const padre = numeri.has(v.padre) ? v.padre : 0; if (v.padre && !padre) n.orfane++; if (c) via.push(...(c.att || []).filter(a => !v.att.includes(a))); voci.push(Object.assign({ id: v.mid, data: v.data, padre, attr: v.attr, testo: v.testo, att: v.att }, c ? { attesa: c.versione || 1 } : {})); }
      } else {
        const numeri = new Map(r.voci.map((v, i) => [v.mid, { id: base + i, pos: v.pos }]));
        voci = r.voci.map((v, i) => { const q = numeri.get(v.padre); if (v.padre && !q) n.orfane++; return { id: base + i, data: v.data, padre: q ? q.id : 0, attr: v.attr, testo: Importa.rimanda(v.testo, v.nomi, numeri), att: v.att }; });
      }
      senzaGiri(voci); voci.forEach(v => { v.testo = Pulisci(v.testo); });
      try { if (voci.length) await Archivio.importa(lb.nome, base, voci, nuova); fatti.length = 0; break; } catch (e) { if (e.codice !== 'base_cambiata' || giro > 2) throw e; }
    }
    await buttaLiberi(lb, via).catch(() => {});
    await struttura(); n.voci = voci.length; const C = Importa.conta;
    return elenco(trovaLb(lb.nome), io, {}, new URL(u.origin + '/' + lbEnc(lb.nome) + '/'), '', null, C(n.voci, '1 elemento importato con successo', '%d elementi importati con successo') + (n.mancanti ? C(n.mancanti, ' 1 file allegato citato nel file XML non esiste in questo logbook ed &egrave; stato tralasciato.', ' %d file allegati citati nel file XML non esistono in questo logbook e sono stati tralasciati.') : '') +
      (n.orfane ? C(n.orfane, ' 1 risposta &egrave; rimasta senza voce principale (non presente nel file).', ' %d risposte sono rimaste senza voce principale (non presente nel file).') : '') + (n.saltate ? C(n.saltate, ' 1 voce non &egrave; stata sovrascritta perch&eacute; ora &egrave; in lavorazione (bozza).', ' %d voci non sono state sovrascritte perch&eacute; ora sono in lavorazione (bozze).') : ''));
  } catch (e) {
    /* con la rete caduta non si sa se il database ha scritto: i file copiati restano, non si rischia di toglierli a voci buone */
    if (e.codice !== 'rete' && e.codice !== 'esito_ignoto') for (const a of fatti) await buttaFile(lb, a).catch(() => {});
    throw e;
  }
}

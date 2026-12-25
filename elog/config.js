/* Struttura dei logbook. I nomi non sono scritti qui: arrivano dalla configurazione (stesso formato di elogd.cfg),
   che sta nel database e si cambia da Configurazione > Modifica il file di configurazione. */
'use strict';
const VERSIONE = 'ELOG V3.1.6-38db190b';
/* testi iniziali: nella configurazione si richiamano con "Preset text = esperimento.html" */
const TESTI = {
  'esperimento.html': '<h3>Obiettivo</h3>\n<p>&nbsp;</p>\n<h3>Setup e condizioni</h3>\n<p>&nbsp;</p>\n<h3>Attivit&agrave; e misure</h3>\n<ol><li>&nbsp;</li></ol>\n<h3>Risultati</h3>\n<p>&nbsp;</p>\n<h3>Note</h3>\n<p>&nbsp;</p>\n',
  'bond.html': '<h3>Obiettivo</h3>\n<p>&nbsp;</p>\n<h3>Campioni e materiali</h3>\n<p>&nbsp;</p>\n<h3>Procedura</h3>\n<ol><li>&nbsp;</li></ol>\n<h3>Risultato</h3>\n<p>&nbsp;</p>\n<h3>Note</h3>\n<p>&nbsp;</p>\n'
};
let LOGBOOK = [], ALBERO = [], NEGATI = [];   /* NEGATI: i logbook che chi e' collegato non puo' aprire ("Login user") */
const lbEnc = n => encodeURIComponent(n).replace(/%20/g, '+');
const trovaLb = n => LOGBOOK.find(l => l.nome.toLowerCase() === String(n).toLowerCase());

const Config = (() => {
  let testo_ = null;
  const uguali = (a, b) => a.toLowerCase() === b.toLowerCase(), lista = s => String(s || '').split(',').map(x => x.trim().replace(/^"(.*)"$/, '$1')).filter(Boolean);
  /* sezioni nell'ordine del file; di ogni sezione si tiene anche il testo com'e' scritto */
  function sezioni(t) {
    const r = []; let s = null;
    for (const riga of String(t).replace(/\r\n?/g, '\n').replace(/[^\S\n]/g, ' ').split('\n')) {
      const m = /^\[([^\]]+)\]\s*$/.exec(riga);
      if (m) { s = { nome: m[1].trim(), righe: [], v: [] }; r.push(s); continue; }
      if (!s) continue;
      s.righe.push(riga);
      const o = /^\s*([^#;=\s][^=]*?)\s*=\s*(.*?)\s*$/.exec(riga); if (o) s.v.push([o[1], o[2]]);
    }
    r.forEach(x => { x.testo = x.righe.join('\n').replace(/^\n+|\s+$/g, ''); x.leggi = k => { const q = x.v.find(y => uguali(y[0], k)); return q ? q[1] : ''; }; });
    return r;
  }
  const scrivi = s => s.map(x => `[${x.nome}]\n${x.testo}`).join('\n\n') + '\n';

  /* impostazioni del vecchio server: qui non servono e non danno errore */
  const SERVER = /^(port|SSL|Resource dir|SMTP .*|Login expiration|Self register|Logbook dir|Password file|charset|URL|Language|Date format|Time format|Summary lines|Display mode|Subst on reply Subject|Welcome title|Top text|Bottom text.*|Theme|CSS|Logfile|Logging level|Admin user)$/i;
  const VIETATI = /^(text|date|data|attachment|encoding|mid|in_reply_to|reply_to|message id|id|cmd|jcmd|smcmd|acmd|mode|sort|rsort|npp|page|all|last|reverse|attach|select|nsel|s\d+|[ymdhnc][ab]|unm|upwd|uname|upassword|redir|config|subtext|sall|casesensitive|expand|printable|new_entries|browsing|suppress|resubmit|edit_id|entry_date|entry_modified|new_entry|crystalab_.*|cl_.*)$/i;
  const nomeOk = n => n.length <= 60 && !/[<>"'\\\/\[\],?#%+=:;|*]/.test(n) && !/^\.|\.\w{2,5}$/.test(n) && !/^(global|elog|ckeditor|icons|mathjax|progress)$/i.test(n) && !/^global /i.test(n);

  function uno(s, errori) {
    const e = t => errori.push(`[${s.nome}] ${t}`), nomi = lista(s.leggi('Attributes')), campi = nomi.map(n => ({ n }));
    const c = n => campi.find(x => uguali(x.n, n)), testo = s.leggi('Preset text'), file = testo.split('/').pop();
    if (!nomi.length) e('manca la riga &laquo;Attributes&raquo;');
    if (nomi.length > 50) e('troppi campi (massimo 50)');
    nomi.forEach((n, i) => { if (nomi.findIndex(x => uguali(x, n)) !== i) e(`il campo &laquo;${n}&raquo; &egrave; ripetuto`); if (VIETATI.test(n) || /[<>"'&=[\]\\]/.test(n) || n.length > 60) e(`il nome di campo &laquo;${n.replace(/[<&]/g, '')}&raquo; non si pu&ograve; usare`); });
    for (const [k, v] of s.v) {
      let m;
      if (/^(Attributes|Comment|Preset text|Quick filter)$/i.test(k)) continue;
      if (/^Login user$/i.test(k)) continue;
      if (/^(Required|Locked) Attributes$/i.test(k)) { for (const n of lista(v)) if (c(n)) c(n)[/^R/i.test(k) ? 'obb' : 'bloccato'] = 1; else e(`&laquo;${k}&raquo;: il campo &laquo;${n}&raquo; non esiste`); continue; }
      if ((m = /^(Options|Comment|Type|Preset) (.+)$/i.exec(k))) {
        const x = c(m[2]), q = m[1].toLowerCase(); if (!x) { e(`&laquo;${k}&raquo;: il campo &laquo;${m[2]}&raquo; non esiste`); continue; }
        if (q === 'options') { x.opz = lista(v); if (x.opz.some(o => /[<>"]/.test(o))) e(`&laquo;${k}&raquo;: i valori non possono contenere &lt; &gt; o virgolette`); }
        if (q === 'comment') x.com = v;
        if (q === 'type') { if (uguali(v, 'numeric')) x.num = 1; else e(`&laquo;${k} = ${v}&raquo; non &egrave; disponibile: si pu&ograve; usare solo &laquo;numeric&raquo;`); }
        if (q === 'preset') { if (/^\$long_name$/i.test(v)) x.nome = 1; else if (/\$/.test(v)) e(`&laquo;${k}&raquo;: si pu&ograve; usare solo $long_name o un testo fisso`); else x.pre = v; }
        continue;
      }
      /* un'opzione ignorata in silenzio darebbe una sicurezza che non c'e' */
      e(`l'opzione &laquo;${k.replace(/[<&]/g, '')}&raquo; non &egrave; disponibile in questa versione`);
    }
    if (c('Author')) c('Author').bloccato = 1;   /* chi ha scritto la voce non si cambia mai */
    if (testo && /[\/]|\.html?$/i.test(testo) && !/</.test(testo) && !TESTI[file]) e(`il testo iniziale &laquo;${file}&raquo; non esiste: ci sono ${Object.keys(TESTI).join(', ')}, oppure si scrive il testo direttamente`);
    const filtri = lista(s.leggi('Quick filter')).filter(n => { const x = c(n); if (!x || !x.opz) e(`&laquo;Quick filter&raquo;: &laquo;${n}&raquo; non &egrave; un campo a scelta`); return x && x.opz; }).map(n => c(n).n);
    const chi = s.v.find(y => uguali(y[0], 'Login user')), accesso = chi ? lista(chi[1]).map(x => x.toLowerCase()) : null;
    if (chi && !accesso.length) e('&laquo;Login user&raquo; &egrave; vuota: scrivi i nomi utente separati da virgole, oppure togli la riga');
    campi.forEach(x => { if (x.com) x.com = x.com.replace(/</g, '&lt;'); });
    return { nome: s.nome, titolo: (s.leggi('Comment') || s.nome).replace(/</g, '&lt;'), accesso, campi, testo: TESTI[file] || testo, filtri };
  }
  function costruisci(t) {
    const errori = [], ss = sezioni(t), g = ss.find(s => uguali(s.nome, 'global')) || { v: [], leggi: () => '' }, lb = [];
    for (const s of ss) {
      if (uguali(s.nome, 'global')) continue;
      if (!nomeOk(s.nome)) errori.push(`il nome di logbook &laquo;${s.nome.replace(/[<&]/g, '')}&raquo; non si pu&ograve; usare`);
      else if (lb.some(l => uguali(l.nome, s.nome))) errori.push(`il logbook &laquo;${s.nome}&raquo; compare due volte`);
      else lb.push(uno(s, errori));
    }
    if (ss.filter(s => uguali(s.nome, 'global')).length > 1) errori.push('la sezione [global] compare due volte');
    const gruppi = [];
    for (const [k, v] of g.v) {
      const m = /^Group (.+)$/i.exec(k);
      if (m) { if (/[<>"]|&[^;]*;/.test(m[1])) errori.push('[global] il nome di un gruppo non pu&ograve; contenere &lt; &gt; o virgolette'); gruppi.push({ nome: m[1], di: lista(v) }); } else if (/^Login user$/i.test(k)) { const a = lista(v).map(x => x.toLowerCase()); if (!a.length) errori.push('[global] &laquo;Login user&raquo; &egrave; vuota'); lb.forEach(l => { if (!l.accesso) l.accesso = a; }); } else if (!SERVER.test(k)) errori.push(`[global] l'opzione &laquo;${k.replace(/[<&]/g, '')}&raquo; non &egrave; disponibile in questa versione`);
    }
    /* un logbook puo' contenerne altri: il gruppo ha il suo stesso nome e per primo contiene lui (Group XRD = XRD, Prove) */
    for (const l of lb) if (gruppi.some(x => uguali(x.nome, l.nome) && !x.di.some(n => uguali(n, l.nome)))) errori.push(`&laquo;${l.nome}&raquo; &egrave; gi&agrave; il nome di un gruppo: scegli un altro nome`);
    const suo = n => lb.find(l => uguali(l.nome, n)) || null, solo = r => r && r.figli.length === 1 && !r.figli[0].gruppo && uguali(r.figli[0].nome, r.gruppo) ? r.figli[0] : r;
    const albero = (x, su) => ({ gruppo: x.nome, figli: x.di.map(n => { if (uguali(n, x.nome) && suo(n)) return suo(n); const s = gruppi.find(y => uguali(y.nome, n)); if (s) { if (su.includes(s)) { errori.push(`[global] il gruppo &laquo;${n}&raquo; contiene se stesso`); return null; } const r = albero(s, su.concat(s)); return r.figli.length ? solo(r) : null; } return suo(n); }).filter(Boolean) });
    const tutti = gruppi.filter(x => !gruppi.some(y => y !== x && y.di.some(n => uguali(n, x.nome)))).map(x => albero(x, [x])).filter(x => x.figli.length).map(solo);
    /* un logbook che non sta in nessun gruppo si vede al primo livello, prima dei gruppi */
    if (gruppi.length) tutti.unshift(...lb.filter(l => !gruppi.some(x => x.di.some(n => uguali(n, l.nome)))));
    if (!lb.length) errori.push('serve almeno un logbook');
    return { errori, logbook: lb, albero: gruppi.length ? tutti : lb, accessi: [...new Set(lb.flatMap(l => l.accesso || []))], admin: lista(g.leggi('Admin user').replace(/\s+/g, ',')).map(x => x.toLowerCase()) };
  }
  /* solo il proprietario vede anche i logbook riservati ad altri: gli altri amministratori no (lo decide comunque il database) */
  const tutto = io => io.admin && io.proprietario !== false;
  /* mette in uso una configurazione gia' controllata al salvataggio */
  function usa(t, io) {
    const k = (io ? tutto(io) ? '*' : io.login : '') + '\n' + t; if (k === testo_) return;
    const c = costruisci(t), si = l => !io || tutto(io) || !l.accesso || l.accesso.includes(io.login), nega = n => c.logbook.some(l => uguali(l.nome, n) && !si(l)),
      /* il nome di un logbook riservato non si legge nemmeno come contenitore: restano i suoi logbook aperti a tutti */
      pota = l => l.flatMap(n => { if (!n.gruppo) return si(n) ? [n] : []; const f = pota(n.figli); return !f.length ? [] : nega(n.gruppo) ? f : [Object.assign({}, n, { figli: f })]; });
    LOGBOOK = c.logbook.filter(si); NEGATI = c.logbook.filter(l => !si(l)).map(l => l.nome.toLowerCase()); ALBERO = pota(c.albero); testo_ = k;
  }

  /* ---- modifiche: ricevono e restituiscono il testo intero ---- */
  const cambia = (t, nome, corpo) => { const s = sezioni(t), x = s.find(q => uguali(q.nome, nome)); if (x) x.testo = String(corpo).replace(/\r\n?/g, '\n').replace(/^\n+|\s+$/g, ''); else s.unshift({ nome, testo: corpo }); return scrivi(s); };
  const gruppiRiga = (t, f) => { const g = sezioni(t).find(q => uguali(q.nome, 'global')); return g ? cambia(t, 'global', g.testo.split('\n').map(r => { const m = /^(\s*Group ([^=]+?)\s*=)(.*)$/i.exec(r); if (!m) return r; const v = f(lista(m[3]), m[2]); return v.length ? `${m[1]} ${v.join(', ')}` : ''; }).filter((r, i, a) => r || !/^\s*Group /i.test(g.testo.split('\n')[i])).join('\n')) : t; };
  /* un gruppo rimasto vuoto sparisce anche dai gruppi che lo contenevano: il suo nome, da solo, diventerebbe un logbook */
  function senzaVuoti(t, prima) {
    const c = n => sezioni(t).some(q => uguali(q.nome, n)); let via = leggiGruppi(prima).map(g => g.nome);
    for (;;) { const ora = leggiGruppi(t), v = via.filter(n => !c(n) && !ora.some(g => uguali(g.nome, n)) && ora.some(g => g.di.some(x => uguali(x, n)))); if (!v.length) return t; t = gruppiRiga(t, d => d.filter(x => !v.some(n => uguali(n, x)))); via = via.concat(v); }
  }
  const leggiGruppi = t => { const g = sezioni(t).find(q => uguali(q.nome, 'global')), r = []; if (g) for (const [k, v] of g.v) { const m = /^Group (.+)$/i.exec(k); if (m) r.push({ nome: m[1], di: lista(v) }); } return r; };
  const BASE = 'Attributes = Author, Subject\nPreset Author = $long_name\nLocked Attributes = Author\nRequired Attributes = Author, Subject';
  /* le impostazioni di un logbook nuovo: quelle del modello, con il titolo giusto */
  const comeModello = (m, nome) => !m ? BASE : m.testo.replace(/^(\s*Comment\s*=\s*)(.*)$/im, (r, a, v) => { const k = [m.nome, m.nome.replace(/&/g, '&amp;')].find(x => v.includes(x)); return a + (k ? v.replace(k, () => nome) : nome); });
  /* mette un logbook in un gruppo ("g:nome") o dentro un altro logbook ("l:nome"); vuoto = primo livello */
  function metti(t, nome, dove) {
    const su = dove.slice(2); if (!su) return t;
    if (leggiGruppi(t).some(g => uguali(g.nome, su))) return gruppiRiga(t, (v, g) => uguali(g, su) ? v.concat(nome) : v);
    const righe = (sezioni(t).find(q => uguali(q.nome, 'global')) || { testo: '' }).testo.split('\n'); let i = righe.length; while (i && !/^\s*Group /i.test(righe[i - 1])) i--;
    righe.splice(i || righe.length, 0, `Group ${su} = ${su}, ${nome}`); return cambia(t, 'global', righe.join('\n'));
  }
  /* chi scrive a mano un nome nuovo in una riga "Group", o una sezione vuota, crea il logbook come con il pulsante:
     il modello e' il primo logbook dello stesso gruppo. Un nome che prima era un gruppo non diventa un logbook. */
  function completa(t, prima) {
    const s = sezioni(t), g = leggiGruppi(t), eraGruppo = leggiGruppi(prima), era = sezioni(prima), nuovi = [], c = n => s.find(q => uguali(q.nome, n));
    const modello = n => { for (const x of g) if (x.di.some(y => uguali(y, n))) for (const y of x.di) { const q = c(y); if (q && q.v.length && !nuovi.includes(q.nome)) return q; } return null; };
    for (const q of s) if (!q.v.length && !uguali(q.nome, 'global') && !era.some(x => uguali(x.nome, q.nome))) { nuovi.push(q.nome); q.testo = comeModello(modello(q.nome), q.nome); }
    for (const x of g) for (const n of x.di) if (!c(n) && !g.some(y => uguali(y.nome, n)) && !eraGruppo.some(y => uguali(y.nome, n) || y.di.some(z => uguali(z, n)))) { const m = modello(n); nuovi.push(n); s.push({ nome: n, v: [], testo: comeModello(m, n) }); }
    for (const q of s) if (!uguali(q.nome, 'global') && !nuovi.includes(q.nome) && !era.some(x => uguali(x.nome, q.nome))) nuovi.push(q.nome);
    return { testo: scrivi(s), nuovi };
  }
  return {
    completa, gruppi: leggiGruppi,
    usa, negato: n => NEGATI.includes(String(n).toLowerCase()), costruisci, nomeOk, cambia,
    sezione: (t, nome) => { const s = sezioni(t).find(q => uguali(q.nome, nome)); return s ? s.testo : ''; },
    /* i logbook che stavano dentro quello tolto salgono al suo posto */
    togli: (t, nome) => { const q = leggiGruppi(t).find(g => uguali(g.nome, nome)), resto = q ? q.di.filter(x => !uguali(x, nome)) : []; return senzaVuoti(gruppiRiga(scrivi(sezioni(t).filter(s => !uguali(s.nome, nome))), (v, g) => uguali(g, nome) ? [] : v.flatMap(x => uguali(x, nome) ? resto : x)), t); },
    rinomina(t, da, a) { const s = sezioni(t); s.find(q => uguali(q.nome, da)).nome = a; const r = gruppiRiga(scrivi(s), v => v.map(x => uguali(x, da) ? a : x)), g = sezioni(r).find(q => uguali(q.nome, 'global')); return g ? cambia(r, 'global', g.testo.split('\n').map(x => { const m = /^(\s*Group )([^=]+?)(\s*=.*)$/i.exec(x); return m && uguali(m[2], da) ? m[1] + a + m[3] : x; }).join('\n')) : r; },
    /* come elogd: in fondo al file, copiando il modello */
    aggiungi(t, nome, modello, dove) { const s = sezioni(t), m = modello && s.find(q => uguali(q.nome, modello)); s.push({ nome, testo: comeModello(m, nome) }); return metti(scrivi(s), nome, dove || ''); },
    /* "Deduci gli attributi": cambia solo l'elenco dei campi; le righe dei campi spariti se ne vanno */
    campi(t, nome, nomi) {
      const c = n => nomi.some(x => uguali(x, n)), corpo = this.sezione(t, nome).split('\n').map(r => {
        let m; if (/^\s*Attributes\s*=/i.test(r)) return 'Attributes = ' + nomi.join(', ');
        if ((m = /^(\s*(?:Required Attributes|Locked Attributes|Quick filter)\s*=)(.*)$/i.exec(r))) { const v = lista(m[2]).filter(c); return v.length ? `${m[1]} ${v.join(', ')}` : null; }
        if ((m = /^\s*(?:Options|Comment|Type|Preset) (.+?)\s*=/i.exec(r)) && !/^\s*Preset text\s*=/i.test(r) && !c(m[1])) return null;
        return r;
      }).filter(r => r !== null); return cambia(t, nome, corpo.join('\n'));
    }
  };
})();

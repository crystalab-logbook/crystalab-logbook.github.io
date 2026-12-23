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
      if (m) { if (/[<>"&]/.test(m[1])) errori.push('[global] il nome di un gruppo non pu&ograve; contenere &lt; &gt; &amp; o virgolette'); gruppi.push({ nome: m[1], di: lista(v) }); } else if (/^Login user$/i.test(k)) { const a = lista(v).map(x => x.toLowerCase()); if (!a.length) errori.push('[global] &laquo;Login user&raquo; &egrave; vuota'); lb.forEach(l => { if (!l.accesso) l.accesso = a; }); } else if (!SERVER.test(k)) errori.push(`[global] l'opzione &laquo;${k.replace(/[<&]/g, '')}&raquo; non &egrave; disponibile in questa versione`);
    }
    for (const l of lb) if (gruppi.some(x => uguali(x.nome, l.nome))) errori.push(`&laquo;${l.nome}&raquo; &egrave; gi&agrave; il nome di un gruppo: scegli un altro nome`);
    const albero = (x, su) => ({ gruppo: x.nome, figli: x.di.map(n => { const s = gruppi.find(y => uguali(y.nome, n)); if (s) { if (su.includes(s)) { errori.push(`[global] il gruppo &laquo;${n}&raquo; contiene se stesso`); return null; } const r = albero(s, su.concat(s)); return r.figli.length ? r : null; } return lb.find(l => uguali(l.nome, n)) || null; }).filter(Boolean) });
    const tutti = gruppi.filter(x => !gruppi.some(y => y !== x && y.di.some(n => uguali(n, x.nome)))).map(x => albero(x, [x])).filter(x => x.figli.length);
    if (!lb.length) errori.push('serve almeno un logbook');
    if (gruppi.length && !tutti.length && lb.length) errori.push('[global] nessun gruppo contiene un logbook');
    return { errori, logbook: lb, albero: gruppi.length ? tutti : lb, accessi: [...new Set(lb.flatMap(l => l.accesso || []))], admin: lista(g.leggi('Admin user').replace(/\s+/g, ',')).map(x => x.toLowerCase()) };
  }
  /* solo il proprietario vede anche i logbook riservati ad altri: gli altri amministratori no (lo decide comunque il database) */
  const tutto = io => io.admin && io.proprietario !== false;
  /* mette in uso una configurazione gia' controllata al salvataggio */
  function usa(t, io) {
    const k = (io ? tutto(io) ? '*' : io.login : '') + '\n' + t; if (k === testo_) return;
    const c = costruisci(t), si = l => !io || tutto(io) || !l.accesso || l.accesso.includes(io.login), pota = l => l.map(n => n.gruppo ? Object.assign({}, n, { figli: pota(n.figli) }) : n).filter(n => n.gruppo ? n.figli.length : si(n));
    LOGBOOK = c.logbook.filter(si); NEGATI = c.logbook.filter(l => !si(l)).map(l => l.nome.toLowerCase()); ALBERO = pota(c.albero); testo_ = k;
  }

  /* ---- modifiche: ricevono e restituiscono il testo intero ---- */
  const cambia = (t, nome, corpo) => { const s = sezioni(t), x = s.find(q => uguali(q.nome, nome)); if (x) x.testo = String(corpo).replace(/\r\n?/g, '\n').replace(/^\n+|\s+$/g, ''); else s.unshift({ nome, testo: corpo }); return scrivi(s); };
  const gruppiRiga = (t, f) => { const g = sezioni(t).find(q => uguali(q.nome, 'global')); return g ? cambia(t, 'global', g.testo.split('\n').map(r => { const m = /^(\s*Group [^=]+=)(.*)$/i.exec(r); if (!m) return r; const v = f(lista(m[2])); return v.length ? `${m[1]} ${v.join(', ')}` : ''; }).filter((r, i, a) => r || !/^\s*Group /i.test(g.testo.split('\n')[i])).join('\n')) : t; };
  return {
    usa, negato: n => NEGATI.includes(String(n).toLowerCase()), costruisci, nomeOk, cambia,
    sezione: (t, nome) => { const s = sezioni(t).find(q => uguali(q.nome, nome)); return s ? s.testo : ''; },
    togli: (t, nome) => gruppiRiga(scrivi(sezioni(t).filter(s => !uguali(s.nome, nome))), v => v.filter(x => !uguali(x, nome))),
    rinomina(t, da, a) { const s = sezioni(t); s.find(q => uguali(q.nome, da)).nome = a; return gruppiRiga(scrivi(s), v => v.map(x => uguali(x, da) ? a : x)); },
    /* come elogd: in fondo al file, copiando il modello, nello stesso gruppo del logbook da cui si parte */
    aggiungi(t, nome, modello, vicino) { const s = sezioni(t), m = modello && s.find(q => uguali(q.nome, modello)); s.push({ nome, testo: m ? m.testo : 'Attributes = Author, Subject\nPreset Author = $long_name\nLocked Attributes = Author\nRequired Attributes = Author, Subject' }); return gruppiRiga(scrivi(s), v => v.some(x => uguali(x, vicino)) ? v.concat(nome) : v); },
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

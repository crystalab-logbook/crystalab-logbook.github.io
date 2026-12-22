/* Importazione da file CSV e XML, con le stesse regole e gli stessi messaggi di elogd: prima si controlla tutto
   il file, poi si scrive; se c'e' un errore non si scrive niente. */
'use strict';
class ErroreFile extends Error {}
const Importa = (() => {
  const uguali = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase(), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const NIENTE = ' Nessuna voce &egrave; stata importata.', no = t => { throw new ErroreFile(t); };
  const MAXTESTO = 5e6, MAXCAMPO = 1499, peso = s => new TextEncoder().encode(s).length;
  const conta = (n, uno, piu) => n === 1 ? uno : piu.replace('%d', n);
  const vuoto = s => !String(s || '').trim();
  const numero = s => /^\s*[-+]?(\d+([.,]\d*)?|[.,]\d+)\s*$/.test(s);
  /* il file puo' essere UTF-8 o, da vecchi Excel, Windows-1252 */
  async function leggi(f) {
    const b = new Uint8Array(await f.arrayBuffer());
    if (b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder('utf-16le').decode(b);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return new TextDecoder('windows-1252').decode(b); }
  }

  /* ---- date: prima il giorno; solo date vere ---- */
  const MESI = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function data(s) {
    s = s.trim(); let m, t;
    const vera = (a, me, g, h, mi, se) => { a = +a; me = +me; g = +g; h = +(h || 0); mi = +(mi || 0); se = +(se || 0); const d = new Date(a, me - 1, g, h, mi, se); return d.getFullYear() === a && d.getMonth() === me - 1 && d.getDate() === g && h < 24 && mi < 60 && se < 60 && a >= 1970 && a < 2100 ? +d : 0; };
    if ((m = /^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4}|\d{2})(?:[ ,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s))) return vera(m[3].length === 2 ? 2000 + +m[3] : m[3], m[2], m[1], m[4], m[5], m[6]);
    if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s))) return vera(m[1], m[2], m[3], m[4], m[5], m[6]);
    if ((m = /^(?:[a-z]{3}, )?(\d{1,2}) ([a-z]{3}) (\d{4}) (\d{2}):(\d{2}):(\d{2})(?: ([-+])(\d{2})(\d{2})| GMT| UTC)?$/i.exec(s)) && (t = MESI.indexOf(m[2].toLowerCase())) >= 0)
      return vera(m[3], t + 1, m[1], m[4], m[5], m[6]) && (/[-+]\d{4}$|GMT$|UTC$/i.test(s) ? Date.UTC(+m[3], t, +m[1], +m[4], +m[5], +m[6]) - (m[7] ? (m[7] + '1') * (+m[8] * 60 + +m[9]) * 60000 : 0) : vera(m[3], t + 1, m[1], m[4], m[5], m[6]));
    if ((m = /^[a-z]{3} ([a-z]{3}) +(\d{1,2}) (\d{2}):(\d{2}):(\d{2}) (\d{4})$/i.exec(s)) && (t = MESI.indexOf(m[1].toLowerCase())) >= 0) return vera(m[6], t + 1, m[2], m[3], m[4], m[5]);
    return 0;
  }
  /* come nel modulo: obbligatori, numeri, scelte */
  function controlla(c, v, dove) {
    if (c.obb && vuoto(v)) no(`${dove}: il campo "${esc(c.n)}" &egrave; obbligatorio ed &egrave; vuoto.` + NIENTE);
    if (c.num && !vuoto(v) && !numero(v)) no(`${dove}: il campo "${esc(c.n)}" deve essere un numero ("${esc(v.slice(0, 60))}").` + NIENTE);
    if (c.opz && c.opz.length && !vuoto(v)) { const o = c.opz.find(x => uguali(x, v)); if (!o) no(`${dove}: "${esc(v.slice(0, 60))}" non &egrave; tra i valori ammessi per il campo "${esc(c.n)}".` + NIENTE); return o; }
    if (peso(v) > MAXCAMPO) no(`${dove}: un campo supera ${MAXCAMPO} caratteri e verrebbe tagliato.` + NIENTE);
    return v;
  }
  const html = t => /<\/|<p>|<br|<img|<P>|<BR/.test(t) ? t : vuoto(t) ? '' : '<p>' + esc(t.replace(/\r\n?/g, '\n').replace(/\s+$/, '')).replace(/\n/g, '<br />\n') + '</p>';

  /* ---- CSV ---- */
  function righe(t, sep) {
    const out = []; let i = t.charCodeAt(0) === 0xFEFF ? 1 : 0, riga = 1;
    while (i < t.length) {
      const r = [], inizio = riga; let fine = false;
      while (!fine) {
        let c = ''; while (t[i] === ' ') i++;
        if (t[i] === '"') {
          i++;
          for (;;) {
            if (i >= t.length) no(`Riga ${inizio} del file CSV: un campo tra virgolette non &egrave; chiuso.` + NIENTE);
            if (t[i] === '"') { if (t[i + 1] === '"') { c += '"'; i += 2; continue; } i++; break; }
            if (t[i] === '\n') riga++; c += t[i++];
          }
          while (i < t.length && t[i] !== sep && t[i] !== '\n' && t[i] !== '\r') { if (t[i] !== ' ') c += t[i]; i++; }
        } else { while (i < t.length && t[i] !== sep && t[i] !== '\n' && t[i] !== '\r') c += t[i++]; c = c.trimEnd(); }
        r.push(c);
        if (t[i] === sep) { i++; continue; }
        fine = true; if (t[i] === '\r') i++; if (t[i] === '\n') i++; riga++;
      }
      if (r.length > 1 || !vuoto(r[0])) out.push({ n: inizio, v: r });
    }
    return out;
  }
  /* o: { sep, deduci, prima (la prima riga contiene dati), testo } → { campi, voci: [{ data, attr, testo }] } */
  function csv(t, campi, o) {
    const riga1 = (t.replace(/^\uFEFF/, '').split(/\r?\n/).find(x => !vuoto(x)) || '').replace(/"[^"]*"/g, '');
    const sep = o.sep === ',' || o.sep === ';' ? o.sep : (riga1.split(';').length > riga1.split(',').length ? ';' : ','), rr = righe(t, sep), testa = !o.prima;
    if (!rr.length) no('Il file CSV &egrave; vuoto.' + NIENTE);
    let iT = -1, iD = -1, nomi = [], col = campi.map((c, i) => i);
    if (testa) {
      const h = rr.shift().v;
      h.forEach((x, i) => { if (iT < 0 && /^te(xt|sto)$/i.test(x)) iT = i; else if (iD < 0 && /^(date|data)$/i.test(x)) iD = i; else if (/^(message id|id messaggio)$/i.test(x) && !h.slice(0, i).some(y => /^(message id|id messaggio)$/i.test(y))) h[i] = null; });
      const att = h.map((x, i) => [x, i]).filter(([x, i]) => x !== null && i !== iT && i !== iD);
      if (o.deduci) {
        if (!att.length || att.some(([x]) => vuoto(x))) no('La prima riga del file CSV non contiene nomi di campi.' + NIENTE);
        campi = att.map(([x]) => campi.find(c => uguali(c.n, x)) || { n: x.trim(), nuovo: 1 }); col = att.map(([, i]) => i);
      } else if (att.length !== campi.length) no(`La prima riga del file CSV ha ${att.length} campi, questo logbook ne ha ${campi.length}: i valori finirebbero nei campi sbagliati.` + NIENTE);
      else {
        const per = campi.map(c => att.find(([x]) => uguali(x, c.n))), trovati = per.filter(Boolean).length;
        if (trovati === campi.length) col = per.map(x => x[1]);
        else if (trovati) no(`La prima riga del file CSV ha colonne che non sono campi di questo logbook (${esc(att.filter(([x]) => !campi.some(c => uguali(c.n, x))).map(x => x[0]).join(', '))}): rinominale come i campi del logbook, cos&igrave; ogni valore finisce al posto giusto.` + NIENTE);
        else col = att.map(([, i]) => i);
      }
      nomi = h;
    }
    const voci = rr.map(({ n, v }) => {
      const dove = `Riga ${n} del file CSV`;
      if (testa ? v.length !== nomi.length && !(iT === nomi.length - 1 && v.length === nomi.length - 1) : v.length !== campi.length) no(`${dove}: contiene ${v.length} valori, ${testa ? `l'intestazione ${nomi.length}` : `il logbook ha ${campi.length} campi`}.` + NIENTE);
      const x = { attr: {}, testo: o.testo && iT >= 0 ? v[iT] || '' : '', data: 0 };
      campi.forEach((c, i) => { x.attr[c.n] = controlla(c, (v[col[i]] || '').replace(/[\r\n]+/g, ' ').replace(/^'(?=[=+@]|-(?!\d))/, ''), dove); });
      if (peso(x.testo) > MAXTESTO) no(`${dove}: il testo supera la dimensione massima di una voce (${MAXTESTO} byte).` + NIENTE);
      if (iD >= 0 && !vuoto(v[iD])) { x.data = data(v[iD]); if (!x.data) no(`${dove}: Formato della data non valido "${esc(v[iD])}".` + NIENTE); }
      return x;
    });
    if (!voci.length) no(o.deduci ? 'Il file CSV contiene solo l\'intestazione: nessuna voce da importare. I campi del logbook non sono stati cambiati.' : 'Il file CSV contiene solo l\'intestazione: nessuna voce da importare.');
    return { campi, voci, testo: o.testo && (!o.deduci || iT >= 0) };
  }

  /* ---- XML: basta la forma scritta da ELOG (elementi annidati, senza spazi dei nomi) ---- */
  function albero(t) {
    const testo = s => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => { if (e[0] === '#') { const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''; } return { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }[e] || m; });
    const radice = { n: '', f: [], t: '' }, pila = [radice]; let i = 0;
    const rotto = x => no(`Il file XML non &egrave; scritto bene${x ? ` (vicino a &lt;${esc(x)}&gt;)` : ''}.` + NIENTE);
    while (i < t.length) {
      const k = t.indexOf('<', i), qui = pila[pila.length - 1]; if (k < 0) { qui.t += testo(t.slice(i)); break; }
      qui.t += testo(t.slice(i, k));
      if (t.startsWith('<!--', k)) { i = t.indexOf('-->', k) + 3; if (i < 3) rotto(); continue; }
      if (t.startsWith('<![CDATA[', k)) { const f = t.indexOf(']]>', k); if (f < 0) rotto(); qui.t += t.slice(k + 9, f); i = f + 3; continue; }
      const f = t.indexOf('>', k); if (f < 0) rotto();
      const g = t.slice(k + 1, f); i = f + 1;
      if (g[0] === '?' || g[0] === '!') continue;
      if (g[0] === '/') { if (pila.length < 2 || qui.n !== g.slice(1).trim()) rotto(g.slice(1, 40)); pila.pop(); continue; }
      const n = { n: g.replace(/\/$/, '').split(/\s/)[0], f: [], t: '' }; qui.f.push(n); if (!g.endsWith('/')) pila.push(n);
    }
    if (pila.length > 1) rotto(pila[pila.length - 1].n);
    return radice;
  }
  const FISSI = ['MID', 'DATE', 'ENCODING', 'TEXT', 'IN_REPLY_TO', 'REPLY_TO', 'ATTACHMENT'], sotto = n => n.replace(/[\x00-\x7f]/g, c => /[A-Za-z0-9]/.test(c) ? c : '_');
  /* → { campi, voci: [{ mid, padre, data, attr, testo, att }] } */
  function xml(t, campi, o) {
    const r = albero(t.replace(/^\uFEFF/, '')).f.find(x => x.n === 'ELOG_LIST'); if (!r) no('Il file XML non contiene l\'elemento &lt;ELOG_LIST&gt;.' + NIENTE);
    const ee = r.f.filter(x => x.n === 'ENTRY'); if (!ee.length) no('Il file XML non contiene l\'elemento &lt;ENTRY&gt;.' + NIENTE);
    const di = (e, n) => { const x = e.f.find(y => y.n === n) || e.f.find(y => y.n.toLowerCase() === n.toLowerCase()); return x ? x.t : null; };
    if (o.deduci) { campi = ee[0].f.filter(x => !FISSI.includes(x.n)).map(x => campi.find(c => sotto(c.n).toLowerCase() === x.n.toLowerCase()) || { n: x.n, nuovo: 1 }); if (!campi.length) no('Il file XML non contiene nomi di campi.' + NIENTE); }
    else { const altri = [...new Set(ee.flatMap(e => e.f.map(x => x.n)))].filter(n => !FISSI.includes(n.toUpperCase()) && !campi.some(c => [sotto(c.n), c.n.replace(/ /g, '_')].some(y => y.toLowerCase() === n.toLowerCase()))); if (altri.length) no(`Il file XML ha elementi che non sono campi di questo logbook (${esc(altri.join(', '))}): i loro valori andrebbero persi.` + NIENTE); }
    const visti = new Set(), voci = ee.map((e, i) => {
      for (const k of ['MID', 'DATE', 'ENCODING']) if (di(e, k) === null) no(`Il file XML non contiene l'elemento &lt;${k}&gt; (voce ${i + 1}).` + NIENTE);
      const mid = +di(e, 'MID'), dove = `Voce ${esc(di(e, 'MID'))} del file XML`; if (!(mid > 0 && mid < 1e9 && mid % 1 === 0)) no(`${dove}: numero non valido.` + NIENTE);
      if (visti.has(mid)) no(`${dove}: il numero compare due volte.` + NIENTE); visti.add(mid);
      const q = data(di(e, 'DATE')); if (!q) no(`${dove}: Formato della data non valido "${esc(di(e, 'DATE').slice(0, 100))}".` + NIENTE);
      const x = { mid, data: q, padre: parseInt(di(e, 'IN_REPLY_TO') || 0, 10) || 0, attr: {}, att: (di(e, 'ATTACHMENT') || '').split(',').map(a => a.trim()).filter(a => NOMEFILE.test(a)).slice(0, 50) };
      campi.forEach(c => { const w = di(e, sotto(c.n)) ?? di(e, c.n.replace(/ /g, '_')); if (w === null && o.tieni) return;   /* chi manca nel file tiene il valore che ha */
        const v = (w ?? '').replace(/[\r\n]+/g, ' '); x.attr[c.n] = o.deduci ? v.slice(0, MAXCAMPO) : controlla(c, v, dove); });
      const te = di(e, 'TEXT') || ''; x.testo = /^html$/i.test(di(e, 'ENCODING').trim()) ? te : vuoto(te) ? '' : '<p>' + esc(te.replace(/\r\n?/g, '\n').replace(/\s+$/, '')).replace(/\n/g, '<br />\n') + '</p>';
      if (peso(x.testo) > MAXTESTO) no(`${dove}: il testo supera la dimensione massima di una voce (${MAXTESTO} byte).` + NIENTE);
      return x;
    });
    return { campi, voci };
  }
  /* nei testi: i collegamenti ai file e alle voci del file importato seguono i nomi e i numeri nuovi */
  function rimanda(testo, nomi, numeri) {
    const forme = a => { const o = a.slice(0, 13), n = a.slice(14), e = encodeURIComponent(n); return [...new Set([n, n.replace(/&/g, '&amp;'), e, e.replace(/%20/g, '+'), n.replace(/ /g, '+'), n.replace(/ /g, '%20')])].flatMap(x => [o + '/' + x, o + '_' + x]); };
    for (const [da, a] of nomi) { const f = forme(da), g = forme(a); for (const x of f.map((y, i) => [y, g[Math.min(i, g.length - 1)]]).sort((p, q) => q[0].length - p[0].length)) testo = testo.split(x[0]).join(x[1]); }
    if (!numeri) return testo;
    /* numeri: numero vecchio → { id, pos: [posizione nuova di ogni allegato, 0 = file mancante] } */
    const nuovo = (n, k) => { const x = numeri.get(+n); if (!x) return n + (k || ''); const q = k && x.pos[+k.slice(1) - 1]; return x.id + (q ? '/' + q : ''); };
    return testo.replace(/(<a\b[^>]*?\bhref=["'])(\d+)(\/\d+)?(?=["'#?])/gi, (m, p, n, k) => p + nuovo(n, k)).replace(/(^|[^\w])elog:(\d+)(\/\d+)?(?![\w\/])/g, (m, p, n, k) => p + 'elog:' + nuovo(n, k));
  }
  return { sotto, leggi, csv, xml, html, rimanda, data, conta };
})();

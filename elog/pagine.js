/* Le pagine: lo stesso HTML che scrive elogd (il programma del server), riga per riga.
   La grafica sta tutta nei file originali: elog.css, modern-v51.css, crystalab-polish-v109.js e l'editor. */
'use strict';
const Pagine = (() => {
  const due = n => String(n).padStart(2, '0');
  const GG = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MM = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MESI = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const quando = t => { const d = new Date(t); return `${due(d.getDate())}/${due(d.getMonth() + 1)}/${d.getFullYear()} ${due(d.getHours())}:${due(d.getMinutes())}`; };
  const ctime = t => { const d = new Date(t); return `${GG[d.getDay()]} ${MM[d.getMonth()]} ${String(d.getDate()).padStart(2, ' ')} ${due(d.getHours())}:${due(d.getMinutes())}:${due(d.getSeconds())} ${d.getFullYear()}`; };
  /* data come nei file di ELOG: "Tue, 22 Dec 2026 10:20:00 +0100" */
  const rfc = t => { const d = new Date(t), o = -d.getTimezoneOffset(), a = Math.abs(o); return `${GG[d.getDay()]}, ${due(d.getDate())} ${MM[d.getMonth()]} ${d.getFullYear()} ${due(d.getHours())}:${due(d.getMinutes())}:${due(d.getSeconds())} ${o < 0 ? '-' : '+'}${due(Math.floor(a / 60))}${due(a % 60)}`; };
  const MANTIENI = '- mantieni i valori originali -';
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  /* codifica degli indirizzi come elogd: spazio = "+" */
  const urlEnc = s => encodeURIComponent(s).replace(/%20/g, '+').replace(/%2F/g, '/');
  /* testo di un campo: i collegamenti diventano cliccabili */
  const testo = s => {
    let out = '', i = 0; const re = /(https?:\/\/|ftp:\/\/|mailto:|elog:)([^\s<>"']+)/gi; let m;
    s = String(s || '');
    while ((m = re.exec(s))) {
      if (/elog:/i.test(m[1]) && (/[\w]/.test(s[m.index - 1] || '') || !/^\/?[\w]/.test(m[2]))) continue;
      const l = m[2].replace(/[.,;:)\]}!?]+$/, '');
      out += esc(s.slice(i, m.index));
      if (/elog:/i.test(m[1])) out += `<a href="${/^\d+/.test(l) ? '' : '../'}${esc(l)}">elog:${esc(l)}</a>`;
      else if (/mailto:/i.test(m[1])) out += `<a href="mailto:${esc(l)}">${esc(l)}</a>`;
      else out += `<a href="${esc(m[1] + l)}">${esc(m[1] + l)}</a>`;
      i = re.lastIndex = m.index + m[1].length + l.length;
    }
    return out + esc(s.slice(i));
  };

  let M = {};                       // modelli originali (testa, coda, script del modulo, Cerca, accesso)
  const imposta = m => { M = m; };

  const testa = (titolo, o = {}) => `<!DOCTYPE html>
<html><head>
<meta name="ROBOTS" content="NOINDEX, NOFOLLOW">
<title>${titolo}</title>
<link rel="stylesheet" type="text/css" href="elog.css">
<link rel="stylesheet" type="text/css" href="modern-v51.css">
<link rel="shortcut icon" href="favicon.ico" />
<link rel="icon" href="favicon.png" type="image/png" />
${o.rss ? `<link rel="alternate" type="application/rss+xml" title="${titolo}" href="elog.rdf" />\n` : ''}${o.aperta ? '' : '</head>\n'}`;
  /* pagina normale: testata, testo di testa, form */
  const pagina = (titolo, azione, rss) => testa(titolo, { rss }) + '<body>\n' + M.testa + `<form name="form1" method="GET" action="${azione || '.'}">\n\n`;
  const fine = () => M.coda;

  /* schede dei logbook e riga del titolo */
  const primo = n => n.gruppo ? primo(n.figli[0]) : n;
  const dentro = (n, lb) => n.gruppo ? n.figli.some(f => dentro(f, lb)) : n === lb;
  const nb = s => s.replace(/ /g, '&nbsp;');
  /* albero dei logbook: sulla pagina iniziale e, da 1200 px, a sinistra dentro i logbook (fermo mentre si scorre) */
  const RAMI = `.cl-albero ul { list-style: none; margin: 0; padding: 0; }
.cl-albero > ul > li + li { margin-top: 12px; }
.cl-albero ul ul { margin-left: 8px; padding-left: 8px; border-left: 1px solid var(--line-2); }
.cl-albero span, .cl-albero a { display: block; padding: 3px 8px; overflow-wrap: anywhere; }
.cl-albero span { font-weight: 700; color: var(--ink); }
.cl-albero a, .cl-albero a:visited { color: var(--ink-2); border-radius: 6px; }
.cl-albero a:hover { background: var(--brand-soft); color: var(--brand-ink); text-decoration: none; }
.cl-albero a:focus-visible { outline: 2px solid var(--brand); outline-offset: -2px; }
.cl-albero a[aria-current], .cl-albero a[aria-current]:visited { color: var(--brand-ink); font-weight: 700; }`;
  const DENTRO = `<style>
${RAMI}
.cl-albero { display: none; }
@media screen and (min-width: 1200px) {
  body { padding-left: 272px; }
  .cl-albero { display: block; position: fixed; left: 24px; top: 20px; bottom: 20px; width: 224px; overflow-y: auto; font-size: 14px; line-height: 1.35; scrollbar-width: thin; scrollbar-color: var(--line-2) transparent; }
  img[name^="att"] { max-width: calc(100vw - 548px) !important; }
}
</style>`;
  const alberello = (nodi, su, qui) => '<ul>' + nodi.map(n => '<li>' + (n.gruppo ? `<span>${n.gruppo}</span>` + alberello(n.figli, su, qui) : `<a href="${su}${lbEnc(n.nome)}${su && '/'}"${n === qui ? ' aria-current="page"' : ''}>${n.nome.replace(/&/g, '&amp;')}</a>`) + '</li>').join('\n') + '</ul>';
  function titolo(lb, utente, extra) {
    let h = DENTRO + `<nav class="cl-albero" aria-label="Logbook">${alberello(ALBERO, '../', lb)}</nav>\n` + '<table class="frame" cellpadding="0" cellspacing="0"><!-- show_standard_title -->\n\n', liv = ALBERO;
    while (liv) {
      let prossimo = null;
      h += '<tr><td class="tabs">\n';
      for (const n of liv) {
        const on = dentro(n, lb), u = lbEnc(primo(n).nome);
        if (n.gruppo) { h += `<span class="${on ? 'sgtab' : 'gtab'}"><a href="../${u}/">${nb(n.gruppo)}</a></span>\n`; if (on) prossimo = n.figli; }
        else h += `<span class="${on ? 'sltab' : 'ltab'}"><a href="../${u}/" title="${n.titolo.replace(/"/g, '&quot;')}">${nb(n.nome)}</a></span>\n`;
      }
      h += '</td></tr>\n\n';
      liv = prossimo;
    }
    return h + `<tr><td><table width="100%" border="0" cellpadding="0" cellspacing="0">
<tr><td class="title1">&nbsp;&nbsp;${lb.titolo}${extra || ''}&nbsp;</td>
<td class="title2">Utente: "${esc(utente.nome)}"</td>
<td class="title3"><img border=0 src="elog.png" alt="ELOG logo" title="ELOG logo"></td>
</tr></table></td></tr>

`;
  }

  /* ---- pagina iniziale: la pagina nasce con l'intestazione nel riquadro (telefono); da 861 px ALLARGA la porta nella barra in alto e mostra l'albero ---- */
  const CASA = `<style>
${RAMI}
body:not(.cl-largo) .cl-barra, body:not(.cl-largo) .cl-albero, .cl-largo .cl-testata, .cl-barra .crystalab-welcome p { display: none; }
body.cl-largo { padding: 0; }
.cl-largo .cl-barra { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; justify-content: space-between; gap: 12px 24px; padding: 8px 24px; background: linear-gradient(to right, var(--surface) 30%, transparent 75%), var(--crystalab-lattice-header) right center / 120px 69px repeat-x, var(--surface); border-bottom: 2px solid var(--brand); }
.cl-largo .cl-barra .crystalab-brand { display: inline-flex; align-items: center; gap: 12px; font-size: 19px; line-height: 1.25; font-weight: 700; color: var(--brand-ink); text-decoration: none; }
.cl-largo .cl-barra .crystalab-brand img { display: block; width: 40px; height: 40px; border-radius: 8px; }
.cl-largo .cl-barra .crystalab-brand small { display: block; margin-top: 2px; font-size: 12px; font-weight: 400; color: var(--ink-2); }
.cl-largo .cl-barra .crystalab-brand:focus-visible { outline: 2px solid var(--brand); outline-offset: 4px; }
.cl-largo .cl-barra .cl-search-home { margin: 0; flex: 0 1 320px; }
.cl-largo .cl-corpo { display: grid; grid-template-columns: 232px minmax(0, 900px); justify-content: center; align-items: start; gap: 32px; padding: 24px 24px 32px; }
.cl-largo .cl-corpo .selframe { width: 100%; margin: 0; }
.cl-largo .cl-corpo .cl-latest { width: auto; max-width: none; margin-left: 0; margin-right: 0; }
.cl-largo .cl-albero { position: sticky; top: 84px; max-height: calc(100vh - 104px); overflow-y: auto; font-size: 14px; line-height: 1.35; scrollbar-width: thin; scrollbar-color: var(--line-2) transparent; }
@media print { .cl-largo .cl-albero { display: none; } .cl-largo .cl-barra { position: static; } .cl-largo .cl-corpo { display: block; } }
</style>`;
  const ALLARGA = `<script>(function () {
  var m = window.matchMedia('(min-width: 861px)'), barra = document.querySelector('.cl-barra'), testata = document.querySelector('.cl-testata .dlgtitle');
  function forma() { var da = m.matches ? testata : barra, a = m.matches ? barra : testata; while (da.firstChild) a.appendChild(da.firstChild); document.body.classList.toggle('cl-largo', m.matches); }
  forma(); if (m.addEventListener) m.addEventListener('change', forma); else m.addListener(forma);
})();</script>`;
  function home(conti) {
    let h = testa('ELOG Logbook Selection') + `<body>
${CASA}
<header class="cl-barra"></header>
<div class="cl-corpo">
<nav class="cl-albero" aria-label="Logbook">${alberello(ALBERO, '')}</nav>
<main>
<table class="selframe" cellspacing=0 align=center>
<tr class="cl-testata"><td colspan=13 class="dlgtitle">
<div class="crystalab-welcome"><a class="crystalab-brand" href="https://crystalab.unife.it/" title="Sito Crystal Lab"><img src="crystalab-logo.png" width="48" height="48" alt="Logo Crystalab"><span>Crystalab Logbook<small>Ferrara &middot; UniFe &amp; INFN</small></span></a><p>Seleziona il logbook a cui accedere.</p></div></td></tr>
<tr>
<th colspan=10 class="seltitle">Registro</th>
<th class="seltitle">Elementi</th>
<th class="seltitle">Ultima immissione</th>
</tr>
`;
    const righe = (nodi, l) => {
      for (const n of nodi) {
        h += '<tr>' + '<td class="selspace">&nbsp;</td>\n'.repeat(l);
        if (n.gruppo) { h += `<td colspan=${13 - l} class="selgroup">${'&nbsp;&nbsp;'.repeat(l)}${n.gruppo}</td></tr>\n`; righe(n.figli, l + 1); continue; }
        const c = conti[n.nome] || { n: 0 }, u = 'Questo logbook richiede una autenticazione';
        h += `<td colspan=${10 - l} class="sellogbook"><a href="${lbEnc(n.nome)}">${n.nome}</a>&nbsp;&nbsp;<img src="lock.png" alt="${u}" title="${u}"><br>
<span class="selcomment">${n.titolo}</span></td>
<td nowrap class="selentries">${c.n}</td>
<td nowrap class="selentries">${c.ultima ? quando(c.ultima.data) + ' da ' + esc(c.ultima.attr.Author) : '-'}</td></tr>
`;
      }
    };
    righe(ALBERO, 0);
    return h + '</table>\n</main></div>' + ALLARGA + '<script defer src="/crystalab-polish-v109.js"></script>' + RECUPERO + '</body>\n</html>\n\n';
  }

  /* collegamento dell'email "password dimenticata": il codice sta dopo il #, cosi' non viaggia in rete */
  const RECUPERO = `<script>(function () { var r = function () { if (/^#recupero=\\w+$/.test(location.hash)) location.replace('/?cmd=Dimenticata&gettone=' + location.hash.slice(10)); }; r(); window.addEventListener('hashchange', r); })();</script>`;
  function accesso(redir, errore, nome) {
    let c = M.accesso.replace('name=redir value=""', () => `name=redir value="${esc(redir)}"`);
    if (nome) c = c.replace('name="uname" value=""', () => `name="uname" value="${esc(nome)}"`);
    if (errore) c = c.replace('</td></tr>', () => '</td></tr>\n<tr><td class="dlgerror">Nome utente o password non validi!</td></tr>');
    return testa('ELOG Entra') + c.replace('</body>', () => RECUPERO + '</body>');
  }

  const errore = t => `<!DOCTYPE html>
<html><head>
<META NAME="ROBOTS" CONTENT="NOINDEX, NOFOLLOW">
<title>Errore ELOG</title>
<link rel="stylesheet" type="text/css" href="elog.css">
</head>
<body><center>
<table class="dlgframe" width="50%" cellpadding="1" cellspacing="0"<tr><td class="errormsg">${t}</td></tr>
<tr><td class="errormsg"><script language="javascript" type="text/javascript">
document.write("<button type=button onClick=history.back()>Indietro</button>");
</script>
</td></tr>
</table>
</center></body></html>
`;

  /* ---- righe degli elenchi ---- */
  const IMG = /\.(png|jpe?g|gif|svg|ico|tiff?)$/i;
  const attUrl = (lb, a) => `../${lbEnc(lb.nome)}/${a.slice(0, 13)}/${urlEnc(a.slice(14))}`;
  function graffette(lb, v, ref) {
    const a = v.att || [];
    if (a.length > 5) return (ref ? `<a href="${ref}">` : '') + `<b>${a.length}x<img border="0" align="absmiddle" src="attachment.png"></b></a>`;
    return a.map(x => `<a href="${attUrl(lb, x)}" target="_blank"><img border="0" align="absmiddle" src="attachment.png" alt="${esc(x.slice(14))}" title="${esc(x.slice(14))}"></a>`).join('');
  }
  /* una riga "ad albero"; evid = voce aperta (nella conversazione) */
  function rigaAlbero(lb, v, liv, o) {
    const ref = `../${lbEnc(lb.nome)}/${v.id}`, io = o.evid === v.id, ic = liv === 0 ? ['entry.png', 'Elemento'] : ['reply.png', 'Rispondi'];
    const cl = v.bozza ? 'threaddraft' : o.evid ? (io ? 'thread' : 'threadreply') : liv === 0 ? (o.mid === v.id ? 'threadh' : 'thread') : 'threadreply';
    let h = `<tr><td align=left class="${cl}">`;
    if (o.sel && liv === 0) h += `<input type=checkbox name="s${o.sel.n++}" value=${v.id}>\n`;
    h += '&nbsp;&nbsp;&nbsp;'.repeat(liv);
    if (o.espandi === 0 && (v.figli.length || v.padre)) h += '+&nbsp;';
    if (!io) h += `\n<a href="${ref}">`;
    h += `\n<img border=0 src="${ic[0]}" alt="${ic[1]}" title="${ic[1]}">\n&nbsp;`;
    if (!io) h += '</a>\n';
    h += io ? '\n<b>' : `\n<a href="${ref}">\n`;
    h += testo(`${quando(v.data)} | ${v.attr.Subject || ''} | ${v.attr.Author || ''}`) + '&nbsp;' + graffette(lb, v, io ? '' : ref);
    h += io ? '</b>\n' : '</a>\n';
    if (o.espandi > 1) h += `</td></tr>\n<tr><td class="summary cl-tbody" data-lb="${lbEnc(lb.nome)}" data-id="${v.id}">${v.testo || '&nbsp;'}</td></tr>\n`;
    return h;
  }
  function ramo(lb, v, liv, o, mappa) {
    let h = v.bozza && v.nuova && liv > 0 ? '' : rigaAlbero(lb, v, liv, o);
    if (o.espandi !== 0) for (const f of v.figli) h += ramo(lb, mappa.get(f), liv + 1, o, mappa);
    return h;
  }
  const evidenzia = (s, re) => {
    if (!re || !s) return testo(s);
    re.lastIndex = 0;
    let out = '', i = 0;
    for (const m of String(s).matchAll(re)) { if (!m[0]) continue; out += esc(s.slice(i, m.index)) + '<B style="color:black;background-color:#ffff66">' + esc(m[0]) + '</B>'; i = m.index + m[0].length; }
    return out + esc(String(s).slice(i));
  };
  function riga(lb, v, i, o) {
    const ref = `../${lbEnc(v.lb)}/${v.id}`, pieno = o.modo === 'full', l = trovaLb(v.lb);
    const cl = v.bozza && !pieno ? 'listdraft' : ((pieno || i % 2 === 1) ? 'list1' : 'list2') + (o.mid === v.id ? 'h' : '');
    let h = '<tr>';
    if (o.sel) h += `<td class="${cl}"><input type=checkbox name="s${o.sel.n++}" value=${v.id}>\n</td>\n`;
    if (o.tutti) h += `\n<td class="${cl}" nowrap><a href="${ref}">${v.lb}</a></td>\n`;
    h += `<td class="${cl}">\n<a href="${ref}">&nbsp;&nbsp;${v.bozza ? 'Bozza' : v.id}&nbsp;&nbsp;</a>\n</td>\n`;
    h += `\n<td class="${cl}" nowrap><a href="${ref}">${quando(v.data)}</a></td>\n`;
    for (const c of lb.campi) { const x = v.attr[c.n] || ''; h += `<td class="${cl}"><a href="${ref}">${evidenzia(x, o.re[c.n] || o.re['*'])}</a>${x ? '' : '&nbsp;'}</td>`; }
    if (!pieno) return h + `<td class="listatt">&nbsp;${graffette(l, v, ref)}&nbsp;</td>`;
    const cs = lb.campi.length + 2 + (o.sel ? 1 : 0) + (o.tutti ? 1 : 0);
    h += `<tr><td class="messagelist" colspan=${cs}>${v.testo}</td></tr>\n`;
    if (o.allegati) (v.att || []).forEach((a, k) => {
      if (nelTesto(v, a)) return;
      const n = esc(a.slice(14)), u = attUrl(l, a), ant = o.anteprime(v.lb, a);
      h += `<tr><td colspan=${cs} class="attachment">Allegato ${k + 1}: <a href="${u}" target="_blank">${n}</a>\n`;
      if (ant.length) h += `<tr><td colspan=${cs} class="attachmentframe">\n` + ant.map(p => `<a name="att${k + 1}" href="${u}">\n<img src="../${lbEnc(l.nome)}/${p}" alt="${n}" title="${n}"></a>\n`).join('') + '</td></tr>\n\n';
      else if (o.testi[v.lb + '/' + a] != null) h += `</td></tr>\n<tr><td colspan=${cs} class="messageframe">\n<a name="att${k + 1}"></a>\n${pre(o.testi[v.lb + '/' + a])}</td></tr>\n`;
      else h += '</td></tr>\n';
    });
    return h;
  }
  function pre(t) {
    const r = t.split('\n'); if (r[r.length - 1] === '') r.pop();
    return `<pre class="messagepre">${testo(r.slice(0, 300).join('\n') + '\n')}</pre>\n` + (r.length > 300 ? `<i class="cl-att-lines"><b>... ${r.length - 300} more lines ...</b></i>\n` : '');
  }
  function nelTesto(v, a) {
    const cerca = a.slice(0, 13) + '/' + a.slice(14);
    for (const m of String(v.testo || '').matchAll(/<img[^>]*?src=["']?([^"'>\s]+)/gi)) {
      let s = m[1].replace(/&amp;/g, '&').replace(/\+/g, ' '); try { s = decodeURIComponent(s); } catch (e) {}
      if (s.replace(/[?#].*$/, '').endsWith(cerca)) return true;
    }
    return false;
  }

  /* sostituisce o aggiunge un parametro nell'indirizzo della pagina (build_ref di elogd) */
  function rif(q, nome, val) {
    q = q.replace(/([?&])id=\d*&?/, '$1').replace(/[?&]$/, '');
    const re = new RegExp('([?&])' + nome + '=[^&]*');
    if (val === '') { q = q.replace(re, '$1').replace(/([?&])&/, '$1').replace(/[?&]$/, ''); return q; }
    val = encodeURIComponent(val); return re.test(q) ? q.replace(re, (m, a) => a + nome + '=' + val) : q + (q.includes('?') ? '&' : '?') + nome + '=' + val;
  }
  const esatto = x => '^' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$';
  const selettore = (nome, opz, val) => `<select title="Seleziona ${nome}" name="${nome}" onChange="document.form1.submit()">
<option value="_all_">-- ${nome} --
` + opz.map(x => `<option ${val === x || val === esatto(x) ? 'selected ' : ''}value="${esatto(x)}">${x}\n`).join('') + '</select> \n';

  /* ---- elenco ---- */
  function elenco(lb, utente, d) {
    const { q, coda, qui, p, modo, espandi, righe, tot, pag, npag, sel, tutti } = d, albero = modo === 'threaded';
    const periodo = n => n === 1 ? 'Ultimo giorno' : n < 0 ? `Ultime ${-n} ore` : `Ultimi ${n} giorni`, nomePag = d.passati ? ', ' + periodo(d.passati) : d.ultimi ? `, Ultimi ${d.ultimi} elementi` : pag === -1 ? ', tutti gli elementi' : `, Pagina ${pag} di ${npag}`;
    let h = pagina('ELOG ' + lb.nome, '.', true) + titolo(lb, utente, nomePag);
    if (!p.printable) {
      h += '<tr><td class="menuframe"><span class="menu1">\n';
      const senzaSel = (qui + q).replace(/([?&])select=\d*&?/, '$1').replace(/[?&]$/, '');
      if (senzaSel && senzaSel !== '?') h += `<input type=hidden name=lastcmd value="${esc(senzaSel)}">\n`;
      if (sel) h += `<input type=hidden name=crystalab_mode value=${albero ? 'threaded' : 'summary'}>\n`;
      const voce = (u, t, ult) => `&nbsp;<a href="${u}">${t}</a>&nbsp;${ult ? '' : '|'}\n`;
      h += voce('?cmd=Nuovo', 'Nuovo') + voce('?cmd=Cerca', 'Cerca');
      if (!tutti) h += voce(esc(sel ? (senzaSel || '?') : qui + q + (q ? '&' : '?') + 'select=1'), 'Seleziona');
      h += voce('?cmd=Importa', 'Importa') + voce('?cmd=Configurazione', 'Configurazione') + voce('?cmd=Esci', 'Esci');
      h += d.passati ? voce(`past${d.passati * 2}?mode=${modo}`, periodo(d.passati * 2)) : voce(`past1?mode=${modo}`, 'Ultimo giorno');
      if (d.ultimi) h += voce(`last${d.ultimi * 2}?mode=${modo}`, `Ultimi ${d.ultimi * 2} elementi`);
      h += voce('?cmd=Aiuto', 'Aiuto', 1) + '</span></td></tr>\n\n';
    }
    const filtri = d.mostraFiltri;
    if (filtri.length) h += '<tr><td class="listframe">\n<table width="100%" border="0" cellpadding="0" cellspacing="0">\n' +
      filtri.map(([k, v, giallo]) => `<tr><td nowrap width="10%" class="attribname">${k}:</td><td class="attribvalue">${giallo ? `<span style="color:black;background-color:#ffff66">${esc(v)}</span>` : esc(v)}</td></tr>`).join('') + '</table></td></tr>\n\n';

    /* riga "Completo | Sommario | Ad albero" e filtri rapidi */
    const base = d.passati || d.ultimi ? coda : pag === 1 ? '' : pag === -1 ? 'page' : 'page' + pag;
    const m = (nome, t) => modo === nome ? `&nbsp;${t}&nbsp;` : `&nbsp;<a href="${esc(base + (nome === 'threaded' ? rif(rif(rif(q, 'mode', nome), 'sort', ''), 'rsort', '') : rif(q, 'mode', nome)))}">${t}</a>&nbsp;`;
    if (!p.printable) {
      h += `<tr><td class="menuframe">
<table width="100%" border=0 cellpadding="0" cellspacing="0">
<tr>
<td class="menu2a">
${m('full', 'Completo')}|${m('summary', 'Sommario')}|${m('threaded', 'Ad albero')}`;
      if (modo === 'full') h += `|&nbsp;<a href="${esc(base + rif(q, 'attach', d.allegati ? 0 : 1))}">${d.allegati ? 'Nascondi allegati' : 'Mostra gli allegati'}</a>&nbsp;`;
      if (albero) {
        h += espandi > 0 ? `|&nbsp;<a href="${esc(base + rif(q, 'expand', espandi === 3 ? 1 : espandi - 1))}">Restringi</a>&nbsp;` : '|&nbsp;Restringi&nbsp;';
        h += espandi < 3 ? `|&nbsp;<a href="${esc(base + rif(q, 'expand', espandi === 0 ? 1 : 3))}">Espandi</a>&nbsp;` : '|&nbsp;Espandi&nbsp;';
      }
      const nuove = p.new_entries === '1', nt = nuove ? 'Mostra tutte le voci' : 'Mostra solo le voci nuove';
      h += `</td>\n<td class="menu2b">\n<a href="${esc(rif(q, 'new_entries', nuove ? 0 : 1))}"><img align="middle" border="0" src="${nuove ? 'all_entry.png' : 'new_entry.png'}" alt="${nt}" title="${nt}"></a>&nbsp;&nbsp;`;
      h += lb.filtri.map(f => selettore(f, lb.campi.find(c => c.n === f).opz, p[f])).join('');
      h += `<noscript>\n<input type=submit value="Cerca">\n</noscript>\n&nbsp;<b>${tot} Elementi</b>&nbsp;</td></tr></table></td></tr>\n\n`;
    }
    if (d.info) h += `<tr><td class="notifyleft">${d.info}</td></tr>\n`;
    const nav = p.printable ? '' : navigazione(q, tot, pag, npag, d.perPagina);
    h += nav;
    if (sel) h += `<tr><td class="menuframe"><span class="menu4">
<script language="JavaScript" type="text/javascript">
<!--
function ToggleAll()
  {
  for (var i = 0; i < document.form1.elements.length; i++)
    {
    if (document.form1.elements[i].type == 'checkbox' && document.form1.elements[i].disabled == false)
      document.form1.elements[i].checked = !(document.form1.elements[i].checked);
    }
  }
//-->
</script>
Elementi selezionati:&nbsp;
<input type=button value="Inverti" onClick="ToggleAll();">
<input type=submit name=cmd value="Elimina">
<input type=submit name=cmd value="Modifica">
</span></td></tr>

`;
    h += '<tr><td><table class="listframe" width="100%" cellspacing=0>\n';
    const cs = sel ? { n: 0 } : null;
    if (albero) {
      for (const v of righe) h += d.filtrato ? rigaAlbero(trovaLb(v.lb), v, v.padre && !cs ? 1 : 0, { espandi, sel: cs, mid: d.mid }) : ramo(lb, v, 0, { espandi, sel: cs, mid: d.mid }, d.mappa);
    } else {
      h += '<tr>\n' + (sel ? '<th class="listtitle">&nbsp;</th>\n' : '');
      for (const c of (tutti ? ['Registro'] : []).concat(['ID', 'Data'], lb.campi.map(c => c.n))) {
        const u = p.sort === c ? rif(rif(coda + q, 'sort', ''), 'rsort', c) : rif(rif(coda + q, 'rsort', ''), 'sort', c);
        const fr = p.sort === c ? '<img align=top src="up.png" alt="su" title="su">' : p.rsort === c ? '<img align=top src="down.png" alt="giù" title="giù">' : '';
        h += `<th  class="listtitle"><a href="${esc(u)}">${c}</a>${fr}</th>\n`;
      }
      if (modo === 'summary') h += '<th class="listtitle3"><img src="attachment.png" alt="Allegati" title="Allegati"</th>';
      h += '</tr>\n\n';
      righe.forEach((v, i) => { h += riga(lb, v, d.inizio + i, { modo, sel: cs, tutti, re: d.re, mid: d.mid, allegati: d.allegati, anteprime: d.anteprime, testi: d.testi }); });
    }
    h += '</table>\n' + (cs && cs.n ? `<input type=hidden name=nsel value=${cs.n}>\n` : '') + '</td></tr>\n';
    if (!tot) h += '<tr><td class="errormsg">Nessun elemento trovato</td></tr>';
    return h + nav + '</table>\n' + fine() + '</form></body></html>\r\n';
  }
  function navigazione(q, tot, pag, npag, per) {
    if (!pag || tot <= per) return '';
    const u = (k, t) => `<a href="${esc('page' + k + rif(q, 'x', ''))}">${t}</a>`;
    let h = '<tr><td class="menuframe"><span class="menu3">\nVai alla pagina \n', salto = false;
    if (pag > 1) h += u(pag - 1, 'Precedente') + '&nbsp;&nbsp;';
    for (let i = 1; i <= npag; i++) {
      if (i <= 3 || (i >= pag - 1 && i <= pag + 1) || i >= npag - 2) { if (i > 1 && !salto) h += ', \n'; salto = false; }
      else { if (!salto) h += '&nbsp;...&nbsp;'; salto = true; continue; }
      h += pag === i ? i : u(i, i);
    }
    h += '&nbsp;&nbsp;\n';
    if (pag !== -1 && pag < npag) h += u(pag + 1, 'Successiva') + '&nbsp;&nbsp;';
    if (pag !== -1 && tot < 500) h += u('', 'Tutti gli elementi') + '\n';
    return h + '</span></td></tr>\n';
  }

  /* ---- voce ---- */
  const peso = n => n < 1024 ? n + ' Bytes' : n < 1048576 ? Math.floor(n / 1024) + ' kB' : (n / 1048576).toFixed(3) + ' MB';
  function voce(lb, utente, v, d) {
    const id = d.id, p = d.p;
    if (!v) return pagina('', '.') + titolo(lb, utente) + menuVoce(id) + `<tr><td class="errormsg" colspan=2>${id ? 'Questo elemento è stato cancellato' : 'Il logbook è vuoto'}</td></tr>\n\r\n</table><!-- show_standard_title -->\r\n` + fine() + '</form>\n</body></html>\r\n';
    let h = testa(`${lb.nome} - ${esc(v.attr.Subject)}`, { aperta: 1 }) + `<script type="text/javascript">
<!--
var browser = "Safari";
logbook = "${lbEnc(lb.nome)}";
//-->
</script>
<script type="text/javascript" src="../elcode.js"></script>

</head>
<body OnLoad="document.onkeypress=browse;">
${M.testa}<form name="form1" method="GET" action="${id}">

` + titolo(lb, utente) + menuVoce(id);
    if (v.padre || v.figli.length) {
      let testaId = v.id; while (d.mappa.get(testaId).padre && d.mappa.get(d.mappa.get(testaId).padre)) testaId = d.mappa.get(testaId).padre;
      h += '<tr><td><table width="100%" border="0" cellpadding="0" cellspacing="0">\n' + ramo(lb, d.mappa.get(testaId), 0, { evid: v.id, espandi: 1 }, d.mappa) + '</table>\n</td></tr>\n';
    }
    h += '<tr><td><table class="listframe" width="100%" cellspacing="0" cellpadding="0">\n';
    if (p.last === '1') h += '<tr><td class="notifymsg" colspan=2>Questo è l\'ultimo elemento </td></tr>\n';
    if (p.first === '1') h += '<tr><td class="notifymsg" colspan=2>Questo è il primo elemento </td></tr>\n';
    if (p.error && !p.suppress) h += `<tr><td class="errormsg" colspan=2>${p.error === 'posta_troppa' ? 'La voce è salvata, ma nell\'ultima ora sono partite troppe email: gli iscritti non sono stati avvisati' : p.error === 'posta_ignota' ? 'La voce è salvata, ma la rete è caduta: non si sa se gli iscritti sono stati avvisati via email' : 'La voce è salvata, ma non è stato possibile avvisare gli iscritti via email'}</td></tr>\n`;
    else if (p.mail0 && !p.suppress) { h += '<tr><td class="notifymsg" colspan=2>'; for (let i = 0; p['mail' + i]; i++) h += `Email inviata a <b>${esc(p['mail' + i])}</b><br>\n`; h += '</tr>\n'; }
    if (p.suppress) h += '<tr><td class="notifymsg" colspan=2>Disattivato l\'invio di e-mail</td></tr>\n';
    if (v.bozza) h += `<tr><td nowrap colspan=2 class="errormsg">Questa è una bozza: modificala e inviala per renderla definitiva\n&nbsp;<input type=button value="Modifica" onClick="window.location.href='${id}?cmd=Modifica';"></td></tr>\n`;
    h += '<tr><td class="attribhead">\n' + lb.campi.map(c => `<input type=hidden name="${c.n}" value="${esc(v.attr[c.n])}">\n`).join('');
    h += `<input type=hidden name=browsing value=1>\nID messaggio:&nbsp;<b>${id}</b>\n&nbsp;&nbsp;&nbsp;&nbsp;Ora inserimento:&nbsp;<b>${quando(v.data)}</b>\n`;
    if (v.padre) h += `&nbsp;&nbsp;&nbsp;&nbsp;In risposta a:&nbsp;<b><a href="${v.padre}">${v.padre}</a></b>\n`;
    if (v.figli.length) h += '&nbsp;&nbsp;&nbsp;&nbsp;Risposte:&nbsp;<b>' + v.figli.map((f, i) => `<a href="${i ? ' ' : ''}${f}">${i ? ' ' : ''}${f}</a>\n`).join('&nbsp; \n') + '</b>\n';
    h += '</td></tr>\n<tr><td><table width="100%" cellpadding="0" cellspacing="0">';
    h += lb.campi.map(c => `<tr><td nowrap class="attribname">${c.n}:</td><td class="attribvalue">\n${testo(v.attr[c.n])}&nbsp;</td>\n</tr>`).join('');
    h += `</table></td></tr>\n</table><!-- listframe -->\n</td></tr>\n<tr><td class="messageframe">${v.testo}</td></tr>\n`;
    /* allegati sotto il testo */
    const via = new Set(String(p.hide || '').split(',').filter(Boolean).map(Number));
    String(p.show || '').split(',').filter(Boolean).forEach(k => via.delete(+k));
    const A = (v.att || []).map((a, i) => ({ a, i, nome: esc(a.slice(14)), dentro: nelTesto(v, a), ant: d.anteprime(v.lb, a), txt: d.testi[v.lb + '/' + a] }));
    const mostra = x => x.ant.length || x.txt != null, vis = A.filter(x => !x.dentro && mostra(x) && !via.has(x.i)).length, nas = A.filter(x => !x.dentro && mostra(x) && via.has(x.i)).length;
    for (const x of A) {
      if (x.dentro) continue;
      const u = x.a.slice(0, 13) + '/' + urlEnc(x.a.slice(14)), m = /^(\d\d)(\d\d)(\d\d)_(\d\d)(\d\d)(\d\d)/.exec(x.a), t = +new Date(2000 + +m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
      h += `<tr><td><table class="listframe" width="100%" cellspacing=0>\n<tr><td nowrap width="10%" class="attribname">Allegato ${x.i + 1}:</td>\n<td class="attribvalue"><a href="${u}" target="_blank">${x.nome}</a>\n&nbsp;<span class="bytes">${peso(d.pesi[v.lb + '/' + x.a] || 0)}</span>\n`;
      if (Math.abs(t - v.data) > 3600e3) h += `&nbsp;<span class="uploaded">Uploaded ${quando(t)}</span>\n`;
      if (mostra(x)) {
        const altri = f => A.filter(f).map(y => y.i + ',').join('');
        h += '<span class="bytes">&nbsp;|&nbsp;' + (via.has(x.i) ? `<a href="${id}?hide=${altri(y => via.has(y.i) && y !== x)}&amp;show=${x.i}">Mostra</a>` : `<a href="${id}?hide=${altri(y => via.has(y.i) || y === x)}">Nascondi</a>`);
        if (vis) h += `&nbsp;|&nbsp;<a href="${id}?hide=${altri(() => 1)}">Nascondi tutti</a>`;
        if (nas) h += `&nbsp;|&nbsp;<a href="${id}?show=${altri(y => via.has(y.i))}">Mostra tutti</a>`;
        h += '</span>\n';
      }
      h += '</td></tr></table></td></tr>\n';
      if (via.has(x.i) || !mostra(x)) continue;
      h += '<tr><td class="attachmentframe">\n' + (x.ant.length ? x.ant.map(s => `<a name="att${x.i + 1}" href="${u}">\n<img src="${s}" alt="${x.nome}" title="${x.nome}"></a>\n`).join('') + '</td></tr>\n\n' : `<a name="att${x.i + 1}"></a>\n${pre(x.txt)}</td></tr>\n`);
    }
    return h + '\r\n</table><!-- show_standard_title -->\r\n' + fine() + '</form>\n</body></html>\r\n';
  }
  function menuVoce(id) {
    const f = (n, a, img, s) => `<input type=image name=cmd_${n} alt="${a}"${s}title="${a}" src="${img}.png">\n`;
    const c = ['Nuovo', 'Modifica', 'Elimina', 'Rispondi', 'Duplica', 'Cerca', 'Configurazione', 'Esci', 'Aiuto'];
    return '<tr><td class="menuframe">\n<table width="100%" border="0" cellpadding="0" cellspacing="0">\n<tr>\n<td class="menu1a">\n' +
      f('first', 'Prima voce, Ctrl-Home', 'first', '  ') + f('previous', 'Voce precedente, Ctrl-PagSu', 'previous', '  ') + f('next', 'Voce successiva, Ctrl-PagGiù', 'next', ' ') + f('last', 'Ultima voce, Ctrl-Fine', 'last', ' ') +
      `</td>\n<td class="menu1">\n&nbsp;<a href=".?id=${id}">Elenca</a>&nbsp;\n|\n` + c.map(x => `&nbsp;<a href="${id}?cmd=${x}">${x}</a>&nbsp;\n`).join('|\n') + '\n</td>\n\n</table></td></tr>\n\n';
  }

  /* ---- modulo: Nuovo, Modifica, Rispondi, Duplica, Anteprima, dopo un caricamento ---- */
  function icona(nome, t, js) {
    return `<img align="middle" name="${nome}" src="icons/elc_${nome}.png" alt="${t}" title="${t}" border="0"\n onclick="${js}" onmousedown="document.images.${nome}.src='icons/eld_${nome}.png'"\n onmouseup="document.images.${nome}.src='icons/elc_${nome}.png'"\n onmouseover="this.style.cursor='pointer';" />\n`;
  }
  /* testo dentro '...' in un onclick */
  const js = x => esc(x.replace(/[\\']/g, '\\$&'));
  function allegatoModulo(a, i, d) {
    const n = esc(a.slice(14)), val = esc(a), ant = d.anteprime(d.lb, a), pdf = /\.pdf$/i.test(a), multi = pdf || ant.length > 1, txt = d.testi[d.lb + '/' + a];
    let h = `<tr class="attachment"><td nowrap class="attribname">Allegato ${i + 1}:</td>\n<td class="attribvalue">\n`, alt = '';
    if (ant.length) {
      const min = js(pdf ? a.replace(/\.pdf$/i, '') : multi ? a : a + '.png'), im = c => `im('att'+'${i}','${min}','${js(a)}','${c}');`;
      h += '<table><tr><td class="toolframe">\n' + icona('smaller', 'Rimpicciolisci', im('smaller')) + icona('original', 'Dimensione originale', im('original')) + icona('larger', 'Ingrandisci', im('larger')) + '&nbsp;\n' +
        icona('rotleft', 'Ruota a sinistra', im('rotleft')) + icona('rotright', 'Ruota a destra', im('rotright')) + '&nbsp;\n' + icona('delatt', 'Elimina allegato', `deleteAtt('${i}','Eliminare davvero questo allegato?')`) + '&nbsp;&nbsp;\n' +
        `<b>${n}</b>&nbsp;\n` + (d.misure[d.lb + '/' + a] ? `<span class="bytes">Dimensione originale: ${d.misure[d.lb + '/' + a]}</span>\n` : '') + '</td></tr>\n<tr><td align=center>';
      ant.forEach((s, k) => { alt = s + '?thumb=1'; h += `<img src="${alt}" alt="${n}" title="${n}" name="att${i}${multi ? '_' + k : ''}">\n`; });
      h += '</td></tr></table>\n';
    } else {
      h += `${n}\n&nbsp;&nbsp;<input type="submit" name="delatt${i}" value="Elimina" onClick="return mark_submitted();"><br>\n`;
      if (txt != null) h += pre(txt);
    }
    return h + `<input type=hidden name="attachment${i}"${alt ? ` alt="${alt}"` : ''} value="${val}">\n</td></tr>\n`;
  }
  function pulsanti(k, id, molte) {
    return '<tr><td class="menuframe"><span class="menu1">\n' + (k === 1 ? '<input type=hidden name=cmd value="Aggiorna">\n' : '') +
      '<input type="submit" name="cmd" value="Invia" onClick="return chkform(this);">\n' + (molte ? '' : '<input type="submit" name="cmd" value="Salva" onClick="return save_draft();">\n') + '<input type="submit" name="cmd" value="Anteprima" onClick="return mark_submitted();">\n' +
      (k === 1 && id ? '<input type="submit" name="cmd" id="restore" value="Ripristina" disabled onClick="restoreText();return false;">\n' : '') +
      `<input type="submit" name="cmd" value="Elimina" onClick="return check_delete();">\n&nbsp;&nbsp;<span id="saved${k}" style="font-size:10px;font-style:italic;display:none">Bozza salvata alle 00:00:00</span></span></td></tr>\n\n`;
  }
  /* d: { origine: id della voce modificata o a cui si risponde, modifica: id, attr, testo, att, data, padre, nuova, anteprima, ver, tok, ... } */
  function modulo(lb, utente, d) {
    const t = 'ELOG ' + lb.nome, x = d.molte, num = lb.campi.filter(c => c.num).map(c => `  try {
    if (document.form1.elements[${JSON.stringify(c.n).replace(/</g, '\\x3c')}].value != "- mantieni i valori originali -") {
      var v = document.form1.elements[${JSON.stringify(c.n).replace(/</g, '\\x3c')}].value;
      if (!/^\\s*$/.test(v) && !/^\\s*[-+]?([0-9]+([.,][0-9]*)?|[.,][0-9]+)\\s*$/.test(v)) {
        alert("Per favore inserisci un valore numerico per '${c.n}'");
        document.form1.elements[${JSON.stringify(c.n).replace(/</g, '\\x3c')}].focus();
        return false;
      }
    }
  }
  catch(err) {
  }

`).join('');
    const pr = d.att.length + 1, mette = { NUMERICI: num, TITOLO: t, LB: lbEnc(lb.nome), PROSSIMO: pr,
      SBLOCCO: d.modifica && !d.nuova ? `  if (!submitted) {\n    r = XMLHttpRequestGeneric();\n    r.open('GET', '?jcmd=Unlock&edit_id=${d.modifica}', true);\n    r.send();\n  }\n` : '' };
    const script = x ? M.modulo.replace('  if (!draft_modified)\n    autoSaveTimer = setTimeout(save_draft, 10000);\n', '') : M.modulo;
    let h = testa(t, { aperta: 1 }) + script.replace(/%%(\w+)%%/g, (x, k) => mette[k]) + `<script type="text/javascript" src="../im.js"></script>

<script type="text/javascript" src="../ckeditor/ckeditor.js"></script>
<script type="text/javascript" src="../jquery-1.11.1.min.js"></script>
<script type="text/javascript" src="../progress/progress.min.js"></script>
<link rel="stylesheet" type="text/css" href="../progress/progressjs.min.css">
<script type="text/javascript" src="../dnd.js"></script>
<script type="text/javascript" src="../load-ckeditor.js"></script>
</head>

<body OnLoad="${d.anteprima ? 'document.form1.Text.focus();' : "i=document.getElementById('fid');if(i)i.focus();"}checkText();dndInit();">
${M.testa}<form name="form1" id="form1" method="POST" action="./" enctype="multipart/form-data">
<input type=hidden name="unm" value="${esc(utente.login)}">
<input type=hidden name="upwd" value="">
<input type=hidden name="jcmd">
<input type=hidden name="smcmd">
<input type=hidden name="inlineatt">
${d.nuova ? '<input type=hidden name="new_entry" value="1">\n' : ''}<input type=hidden name="entry_modified" value="${d.modificata ? 1 : 0}">
` + titolo(lb, utente) + pulsanti(1, d.origine, x);
    h += '<tr><td><table class="listframe" width="100%" cellspacing="0" cellpadding="0"><tr><td colspan=2 class="attribvalue">I campi segnati con <font color=red>*</font> sono obbligatori</td></tr>\n';
    if (!x) h += `<tr><td nowrap width="10%" class="attribname">Ora inserimento:</td><td class="attribvalue">${quando(d.data)}\n<input type=hidden name=entry_date value="${ctime(d.data)}"></td></tr>\n`;
    let fid = ' id="fid"';
    for (const c of lb.campi) {
      const v = d.attr[c.n] || '', s = c.obb ? '<font color=red>*</font>' : '';
      h += `<tr><td nowrap class="attribname">${c.n}${s}:${c.com ? `<br><span class="selcomment"><b>${c.com}</b></span>\n` : ''}</td>\n`;
      if (c.bloccato) h += `<td class="attribvalue">\n${esc(v)}&nbsp;<input type="hidden" name="${c.n}" value="${esc(v)}"></td>\n`;
      else if (c.opz) h += `<td class="attribvalue">\n<select name="${c.n}" onChange="mod();">\n${x && v === MANTIENI ? `<option value="<keep>">${MANTIENI}` : '<option value="">- seleziona -'}\n` + (v && v !== MANTIENI && !c.opz.includes(v) ? `<option selected value="${esc(v)}">${esc(v)}\n` : '') + c.opz.map(o => `<option ${o === v ? 'selected ' : ''}value="${o}">${o}\n`).join('') + '</select>\n</td>\n';
      else { h += `<td class="attribvalue"><input type="text"${fid} size=80 maxlength=1500 name="${c.n}" value="${esc(v)}" onKeyPress="kp(event)" onChange="mod()">\n</td>\n`; fid = ''; }
      h += '</tr>';
    }
    if (d.anteprima) h += `<tr><td colspan=2 class="messageframe">\n${d.testo}</td></tr>\n`;
    h += '<tr><td colspan=2 width="100%" class="attribvalue" id="TextParent" style="padding:0">\n';
    h += `<input type="hidden" name="crystalab_chi" value="${esc(String(utente.id))}">\n`;
    if (d.padre) h += `<input type="hidden" name="reply_to" value="${d.padre}">\n`;
    if (d.modifica) h += `<input type="hidden" id="edit_id" name="edit_id" value="${d.modifica}">\n`;
    if (x) h += `<input type="hidden" name="nsel" value="${x.nsel}">\n${x.rimostra ? '<input type="hidden" name="crystalab_redisplay" value="1">\n' : ''}<input type="hidden" name="crystalab_keepsel" value="1">\n${x.lastcmd ? `<input type="hidden" name="lastcmd" value="${esc(x.lastcmd)}">\n` : ''}` +
      x.scelte.map(s => `<input type="hidden" name="s${s.k}" value="${s.id}">\n<input type="hidden" name="crystalab_mv${s.k}" value="${s.ver}">\n`).join('') + `<input type="hidden" name="crystalab_mode" value="${x.albero ? 'threaded' : 'summary'}">\n${x.rv ? `<input type="hidden" name="crystalab_rv" value="${esc(x.rv)}">\n` : ''}<textarea rows=20 cols=112 name="Text" style="width:100%;">\n`;
    else h += `<input type="hidden" name="crystalab_ver" value="${esc(d.ver)}">\n<input type="hidden" name="crystalab_tok" value="${esc(d.tok)}">\n${d.tolti ? `<input type="hidden" name="crystalab_tolti" value="${esc(d.tolti)}">\n` : ''}<textarea rows=20 cols=112 name="Text" style="width:100%;">\n`;
    h += d.cita ? citazione(d.cita) : esc(d.testo);
    h += '</textarea><br>\n<input type="hidden" name="encoding" value="HTML">\n<br>\n';
    h += `<input type="checkbox"${d.zitto ? ' checked' : ''} name="suppress" id="suppress" value="1"><label for="suppress">Disattiva l'invio di e-mail</label>\n`;
    if (d.modifica) h += '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;\n<input type="checkbox" name="resubmit" id="resubmit" value=1><label for="resubmit">Reinvia come nuovo elemento</label>\n';
    if (x) return h + '</tr>\n</table><!-- listframe -->\n' + pulsanti(2, 0, x) + '</table><!-- show_standard_title -->\n' + fine() + '</form></body></html>\r\n';
    h += '</tr>\n' + (d.att.length < 50 ? `<tr><td><input type=hidden name="next_attachment" value="${pr}"></td></tr>\n` : '') + d.att.map((a, i) => allegatoModulo(a, i, d)).join('');
    h += d.att.length >= 50 ? '<tr><td colspan=2 class="attribname">È stato raggiunto il numero massimo di allegati</td>\n</td></tr>\n' : `<tr id="attachment_upload"><td nowrap class="attribname">Allegato ${pr}:</td>
<td class="attribvalue"><input type="file" size="60" maxlength="200" name="attfile">
&nbsp;&nbsp;<input type="submit" name="cmd" value="Carica" onClick="return chkupload();">
</td></tr>
<tr>
<td style="background: white;" colspan=2>
<div id="holder" class="holder">Trascina qui gli allegati...</div></td></tr>`;
    return h + '</table><!-- listframe -->\n' + pulsanti(2) + '</table><!-- show_standard_title -->\n' + fine() + '</form></body></html>\r\n';
  }
  const citazione = c => `<p>
<table width="98%" align="center" cellspacing="1" style="border:1px solid #486090;">
<tbody>
<tr>
<td cellpadding="3px" style="background-color:#486090; font-weidht:bold; color:white;">${esc(c.autore)} ha scritto:</td></tr>
<tr>
<td cellpadding="10px" style="background-color:#FFFFB0;">${esc(c.testo)}</td>
</tr>
</tbody>
</table>
</p><p>&nbsp;</p>
`;

  /* ---- dialoghi ---- */
  const rigaElimina = (v, n) => `<div style="text-align:left">#${v.id} &nbsp;${quando(v.data)} &nbsp;<b>${esc(v.attr.Subject)}</b>${n === 1 ? ' (e 1 risposta)' : n > 1 ? ` (e ${n} risposte)` : ''}</div>\n`;
  function elimina(lb, d) {
    let h = pagina('Delete ELog entry', d.una ? d.voci[0].v.id : '.') + '<table class="dlgframe" cellspacing=0 align=center><tr><td class="dlgtitle">\n<input type=hidden name=cmd value="Elimina">\n' + `<input type=hidden name=crystalab_dv value="${esc(d.dv)}">\n`;
    if (d.una) {
      const { v, n } = d.voci[0];
      h += `Sei sicuro di voler cancellare questo elemento?</td></tr>\n<tr><td align=center class="dlgform">${rigaElimina(v, n)}${n ? 'e tutte le sue risposte' : ''}</td></tr>\n<input type=hidden name=nextmsg value=${d.prossima}>\n`;
    } else {
      h += `Sei sicuro di voler cancellare questi messaggi?</td></tr>\n<tr><td align=center class="dlgform">\n<input type=hidden name=nsel value=${d.voci.length}>\n` + (d.ultimo ? `<input type=hidden name=lastcmd value="${esc(d.ultimo)}">\n` : '');
      h += d.voci.map(({ v, n }, i) => rigaElimina(v, d.albero ? n : 0) + `<input type=hidden name=s${i} value=${v.id}>\n`).join('') + '</td></tr>\n';
      if (d.albero && d.voci.some(x => x.n)) h += '<tr><td align=center class="dlgform">e tutte le loro risposte</td></tr>\n';
      h += `<input type=hidden name=crystalab_mode value=${d.albero ? 'threaded' : 'summary'}>\n`;
    }
    return h + '<tr><td align=center class="dlgform"><input type=submit formmethod=post name=confirm value="Si">\n<input type=submit formmethod=post name=confirm value="No">\n</td></tr>\n\n</table>\n' + fine() + '</body></html>\r\n';
  }
  function bozze(lb, b) {
    let h = pagina('Draft query') + `<table class="dlgframe" cellspacing=0 align=center>\n<tr><td colspan="2" class="dlgtitle">${b.length === 1 ? "C'è una bozza non ancora inviata" : `Ci sono ${b.length} bozze non ancora inviate`}</td></tr>\n`;
    for (const v of b) h += `<tr><td class="draftsel" align="center">Bozza creata il ${ctime(v.data)} da ${esc(v.bozza)}<br><span class="cl-draft-subj">${v.attr.Subject ? esc(v.attr.Subject) + ' &mdash; ' : ''}#${v.id}</span></td>\n<td class="draftsel"><input type=button value="Modifica" onClick="window.location.href='${v.id}?cmd=Modifica';"></td></tr>\n`;
    return h + `<tr><td colspan="2" align=center class="dlgform"><input type=button value="Crea una nuova voce" onClick="window.location.href='?cmd=Nuovo&ignore=1';">\n</td></tr>\n\n</table>\n` + fine() + '</body></html>\r\n';
  }

  function cerca(lb, utente) {
    let h = pagina('ELOG Cerca', '.') + titolo(lb, utente) + `<tr><td class="menuframe"><span class="menu1">
<input type=submit value="Cerca">
<input type=reset value="Azzera tutto">
<input type=submit name=cmd value="Indietro">
<input type=hidden name=jcmd value="">
</span></td></tr>

` + M.cerca;
    for (const c of lb.campi) h += `<tr><td class="attribname" nowrap>${c.n}:</td><td class="attribvalue">` + (c.opz ? `<select name="${c.n}">\n<option value="">\n` + c.opz.map(o => `<option value="${esatto(o)}">${o}\n`).join('') + '</select>\n' : `<input type="text" size="30" maxlength="80" name="${c.n}" value="">\n`) + '</td></tr>\n';
    return h + `<tr><td class="attribname">Testo:</td><td class="attribvalue">
<input type="text" size="30" maxlength="80" name="subtext" value="">
<input type=checkbox id="sall" name="sall" value=1>
<label for="sall">Ricerca il testo anche negli attributi</label>
<tr><td><td class="attribvalue">
<input type=checkbox id="casesensitive" name="casesensitive" value=1>
<label for="casesensitive">Sensibile alle maiuscole</label>
</td></tr></table></td></tr></table>
` + fine() + '</form></body></html>\r\n';
  }

  function calendario(p) {
    const og = new Date(), a = +p.y || og.getFullYear(), m = +p.m || og.getMonth() + 1, i = /^\w+$/.test(p.i || '') ? p.i : '1';
    let h = testa('Calendario') + `<body class="calwindow"><form name="form1" method="GET" action="cal.html">
<input type=hidden name="i" value="${i}">
<input type=hidden name="y" value="${a}">
<script type="text/javascript">

function submit_day(day)
{
  opener.document.form1.d${i}.value = day;
  opener.document.form1.m${i}.value = "${m}";
  opener.document.form1.y${i}.value = "${a}";
  window.close();
}
</script>

<table border=1 width=300><tr><td colspan=7 class="caltitle">
<select name="m" onChange="document.form1.submit()">
` + MESI.map((n, k) => `<option ${k + 1 === m ? 'selected ' : ''}value="${k + 1}">${n}\n`).join('') + `</select>
&nbsp;&nbsp;<a href="?i=${i}&amp;m=${m}&amp;y=${a - 1}"><img border=0 align="absmiddle" src="cal_prev.png" alt="Anno prima" title="Anno prima"></a>&nbsp;${a}&nbsp;<a href="?i=${i}&amp;m=${m}&amp;y=${a + 1}"><img border=0 align="absmiddle" src="cal_next.png" alt="Anno dopo" title="Anno dopo"></a><tr>
` + GG.map(g => `<td class="calhead">${g}</td>\n`).join('') + '</tr>\n';
    const d = new Date(a, m - 1, 1, 12); d.setDate(1 - d.getDay());
    for (let r = 0; r < 6; r++) {
      h += '<tr>\n';
      for (let g = 0; g < 7; g++) {
        const mio = d.getMonth() + 1 === m, cl = d.toDateString() === og.toDateString() ? 'calcurday' : g === 0 ? 'calsun' : g === 6 ? 'calsat' : 'calday', n = mio ? d.getDate() : '';
        h += n ? `<td class="${cl}" onClick='submit_day("${n}")' onMouseOver="this.className='calsel';" onMouseOut="this.className='${cl}';" >${n}</td>\n` : `<td class="${cl}">&nbsp;</td>\n`; d.setDate(d.getDate() + 1);
      }
      h += '</tr>\n'; if (d.getMonth() + 1 !== m) break;
    }
    return h + '</table>\n</form></body></html>\n';
  }

  return { imposta, home, accesso, errore, elenco, voce, modulo, elimina, bozze, cerca, calendario, aiuto: () => M.aiuto, quando, IMG, testa, pagina, titolo, fine, esc, rfc, MANTIENI, testo_alto: () => M.testa };
})();

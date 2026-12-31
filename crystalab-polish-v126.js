(function(){ if(!document.querySelector('meta[name="viewport"]')){ var m=document.createElement('meta'); m.name='viewport'; m.content='width=device-width, initial-scale=1'; document.head.appendChild(m); } })();
/* v110: pagina iniziale con barra in alto e albero dei logbook a sinistra, che resta in vista mentre si scorre.
   L'albero si ricava dalla tabella: segue da solo i logbook aggiunti in configurazione; quelli nascosti (Hidden) non ci sono. */
(function () {
  /* telefono e finestre strette: pagina com'era prima, senza barra ne' albero */
  var larga = window.matchMedia('(min-width: 1260px)');
  function nome(g) {
    var c = g.cloneNode(true);
    [].forEach.call(c.querySelectorAll('button, .crystalab-tree-count'), function (x) { x.remove(); });
    return c.textContent.replace(/\s+/g, ' ').trim();
  }
  /* albero (elenco ul) ricavato dalla tabella della pagina iniziale */
  function albero(table) {
    var root = { figli: [] }, pila = [root];
    [].forEach.call(table.rows, function (r) {
      var g = r.querySelector('td.selgroup'), a = r.querySelector('td.sellogbook a[href]');
      if (!g && !a) return;
      var d = r.querySelectorAll('td.selspace').length;
      var n = g ? { nome: nome(g), figli: [] } : { nome: a.textContent.trim(), href: '/' + a.getAttribute('href').replace(/^[.\/]+/, '').replace(/\/$/, '') + '/' };
      pila.length = Math.min(pila.length, d + 1);
      pila[pila.length - 1].figli.push(n);
      if (g) pila.push(n);
    });
    function piena(n) { return n.href || n.figli.some(piena); }
    function lista(figli) {
      var ul = document.createElement('ul');
      figli.filter(piena).forEach(function (n) {
        var li = document.createElement('li'), e = document.createElement(n.href ? 'a' : 'span');
        if (n.href) e.setAttribute('href', n.href);
        e.textContent = n.nome;
        li.appendChild(e);
        if (n.figli) li.appendChild(lista(n.figli));
        ul.appendChild(li);
      });
      return ul;
    }
    return root.figli.some(piena) ? lista(root.figli) : null;
  }
  var disfa = null;
  function casa() {
    if (!larga.matches) { if (disfa) disfa(); return; }
    var table = document.querySelector('table.selframe'), welcome = table && table.querySelector('.crystalab-welcome');
    if (!welcome || document.querySelector('.cl-barra')) return;
    var ul = albero(table);
    if (!ul) return;
    var riga = welcome.closest('tr'), barra = document.createElement('header'), corpo = document.createElement('div'),
        nav = document.createElement('nav'), main = document.createElement('main');
    barra.className = 'cl-barra'; corpo.className = 'cl-corpo'; nav.className = 'cl-albero';
    nav.setAttribute('aria-label', 'Logbook');
    nav.appendChild(ul);
    table.parentNode.insertBefore(barra, table);
    table.parentNode.insertBefore(corpo, table);
    barra.appendChild(welcome);
    var cerca = table.querySelector('.cl-search-home');
    if (cerca) barra.appendChild(cerca);
    var ultime = document.querySelector('.cl-latest');
    corpo.appendChild(nav); corpo.appendChild(main); main.appendChild(table);
    if (ultime) main.appendChild(ultime);
    riga.hidden = true;
    disfa = function () {   /* finestra ristretta o tablet girato: torna la pagina con l'intestazione nel riquadro */
      var cella = riga.cells[0], c = barra.querySelector('.cl-search-home'), u = main.querySelector('.cl-latest');
      cella.insertBefore(welcome, cella.firstChild);
      if (c) cella.appendChild(c);
      corpo.parentNode.insertBefore(table, corpo);
      if (u) corpo.parentNode.insertBefore(u, corpo);
      barra.remove(); corpo.remove();
      riga.hidden = false;
      document.body.classList.remove('cl-casa');
      disfa = null;
    };
    document.body.classList.add('cl-casa');
    posto(nav);
  }
  /* v111: lo stesso albero dentro i logbook, nel margine sinistro lasciato dal CSS (v53) quando ci sono le schede in alto.
     L'elenco viene dalla pagina iniziale; si tiene una copia, cosi' appare subito, e si rinnova a ogni pagina.
     v112: la copia vale solo per lo stesso utente (sul PC condiviso non mostra i logbook riservati di chi c'era prima). */
  var CHIAVE = 'crystalab-albero';
  function utente() { var t = document.querySelector('td.title2'); return t ? t.textContent.trim() : ''; }
  function ricorda(ul) { try { sessionStorage.setItem(CHIAVE, JSON.stringify({ u: utente(), h: ul.outerHTML })); } catch (e) {} }
  function mostra(ul) {
    var nav = document.querySelector('.cl-fianco');
    if (!nav) {
      nav = document.createElement('nav');
      nav.className = 'cl-albero cl-fianco';
      nav.setAttribute('aria-label', 'Logbook');
      /* all'inizio della pagina, cosi' anche con la tastiera viene per primo */
      var su = document.querySelector('.cl-barra-lb');
      document.body.insertBefore(nav, su ? su.nextSibling : document.body.firstChild);
    }
    nav.replaceChildren(ul);
    var qui = decodifica(location.pathname.split('/')[1] || '');
    [].forEach.call(ul.querySelectorAll('a[href]'), function (a) {
      if (decodifica(a.getAttribute('href').split('/')[1]) !== qui) return;
      a.setAttribute('aria-current', 'page');
    });
    posto(nav);
  }
  /* se l'albero e' piu' alto dello schermo, resta scorso com'era nella pagina prima */
  function posto(nav) {
    try { nav.scrollTop = +sessionStorage.getItem(CHIAVE + '-y') || 0; } catch (e) {}
    var a = nav.querySelector('[aria-current]');
    if (a) {
      var q = a.getBoundingClientRect(), n = nav.getBoundingClientRect();
      if (q.top < n.top) nav.scrollTop -= n.top - q.top; else if (q.bottom > n.bottom) nav.scrollTop += q.bottom - n.bottom;
    }
    nav.onscroll = function () { try { sessionStorage.setItem(CHIAVE + '-y', nav.scrollTop); } catch (e) {} };
  }
  function decodifica(s) { try { return decodeURIComponent(s.replace(/\+/g, ' ')).toLowerCase(); } catch (e) { return s.toLowerCase(); } }
  /* v122: la stessa barra della pagina iniziale anche dentro i logbook: marchio, ricerca in tutti, Configurazione, Esci.
     Nel riquadro del logbook gli ultimi due sarebbero doppi (CSS v62). Sotto i 1260 px la barra non si vede e restano li' */
  function barraLogbook() {
    if (document.querySelector('.cl-barra-lb')) return;
    var b = document.createElement('header'), m = document.createElement('a'), lb = location.pathname.split('/')[1], esci = document.querySelector('td.title2 a.cl-esci');
    b.className = 'cl-barra cl-barra-lb';
    m.className = 'cl-marchio'; m.href = '/'; m.title = 'Pagina iniziale';
    m.innerHTML = '<img src="/crystalab-logo.png" width="40" height="40" alt=""><span>Crystalab Logbook<small>Ferrara · UniFe &amp; INFN</small></span>';
    b.appendChild(m);
    if (esci && lb) {
      var z = document.createElement('span'), k = document.createElement('a'), e = esci.cloneNode(true);
      z.className = 'cl-azioni'; k.className = 'cl-conf'; k.href = '/' + lb + '/?cmd=Configurazione'; k.textContent = 'Configurazione'; k.title = 'Il tuo utente, la password, le notifiche';
      z.appendChild(k); z.appendChild(e); b.appendChild(z);
    }
    document.body.insertBefore(b, document.body.firstChild);
    if (window.crystalabCercaTutti) window.crystalabCercaTutti();
    if (esci) document.documentElement.classList.add('cl-barra-si');
  }
  function fianco() {
    if (!larga.matches || !document.querySelector('td.tabs') || document.querySelector('.cl-fianco')) return;
    try { barraLogbook(); } catch (e) { if (window.console) console.error(e); }
    var m = null;
    try { m = JSON.parse(sessionStorage.getItem(CHIAVE)); } catch (e) {}
    if (m && m.h && m.u === utente()) {
      var ul = new DOMParser().parseFromString(m.h, 'text/html').querySelector('ul');
      if (ul) mostra(ul);
    } else m = null;
    fetch('/', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      var table = new DOMParser().parseFromString(t, 'text/html').querySelector('table.selframe'), ul = table && albero(table);
      if (!ul || (m && m.h === ul.outerHTML)) return;
      ricorda(ul);
      mostra(document.importNode(ul, true));
    }).catch(function () {});
  }
  /* pagina di accesso: chi entra dopo puo' vedere logbook diversi */
  function pulisci() { if (document.querySelector('.login_form')) sessionStorage.removeItem(CHIAVE); }
  /* v114: pulsante "Esci" sempre in vista: accanto al nome dell'utente nei logbook, nell'intestazione della pagina iniziale.
     La pagina iniziale non dice chi e' collegato: lo si capisce dal cookie dell'accesso (o da data-utente nella versione senza server) */
  function uscita() {
    if (document.querySelector('.cl-esci')) return;
    var w = document.querySelector('.crystalab-welcome'), t = document.querySelector('td.title2'), lb = '', dove = null;
    if (w) {
      var primo = document.querySelector('table.selframe td.sellogbook a[href]');
      if (!primo || !(/(^|;\s*)sid=[^;]*[1-9A-Fa-f]/.test(document.cookie) || w.hasAttribute('data-utente'))) return;
      lb = primo.getAttribute('href').replace(/^[.\/]+/, '').replace(/\/$/, ''); dove = w;
    } else if (t && /"[^"]+"/.test(t.textContent)) { lb = location.pathname.split('/')[1]; dove = t; }
    if (!dove || !lb) return;
    var a = document.createElement('a');
    a.className = 'cl-esci'; a.href = '/' + lb + '/?cmd=Esci'; a.textContent = 'Esci'; a.title = 'Esci dal logbook' + (t && dove === t ? ' (' + (/"([^"]+)"/.exec(t.textContent) || [])[1] + ')' : '');
    if (w) {   /* v115: nella pagina iniziale manca il menu dei comandi: accanto a "Esci" c'e' anche "Configurazione" */
      var k = document.createElement('a');
      k.className = 'cl-conf'; k.href = '/' + lb + '/?cmd=Configurazione'; k.textContent = 'Configurazione'; k.title = 'Il tuo utente, la password, le notifiche';
      dove = dove.appendChild(document.createElement('span')); dove.className = 'cl-azioni';
      dove.appendChild(k);
    }
    dove.appendChild(a);
    document.documentElement.classList.add('cl-uscita');
  }
  function avvia() { try { pulisci(); } catch (e) {} try { uscita(); } catch (e) {} try { casa(); } catch (e) {} try { fianco(); } catch (e) {} }
  if (document.readyState !== 'loading') avvia(); else document.addEventListener('DOMContentLoaded', avvia);
  try { larga.addEventListener('change', avvia); } catch (e) {}
})();
(function () {
  'use strict';
  const icons = {
    ET: '<path d="M12 3 22 20H2Z"/><path d="m5 15 3-3 3 5 3-7 3 5h3"/>',
    OREO: '<path d="M5 3c8 4 8 14 0 18M10 3c8 4 8 14 0 18M15 3c8 4 8 14 0 18"/>',
    BULLKID: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    OTELLO: '<path d="M12 3c-5 5-5 13 0 18 5-5 5-13 0-18ZM2 6l8 4m-8 8 8-4m4-4 8 2-8 2"/>',
    BOND: '<path d="m3 8 9-5 9 5-9 5ZM3 12l9 5 9-5M3 16l9 5 9-5"/>',
    empty: '<path d="M5 3h10l4 4v14H5ZM14 3v5h5M9 12h6m-6 4h4"/>'
  };
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.classList.add('crystalab-icon');
    svg.innerHTML = icons[name] || icons.empty;
    return svg;
  }
  function enhance() {
    const table = document.querySelector('.selframe');
    if (table && !table.dataset.crystalabReady) {
      table.dataset.crystalabReady = 'true';
      table.querySelectorAll('.sellogbook > a').forEach(link => {
        const name = link.textContent.trim();
        if (!icons[name]) return;
        link.classList.add('crystalab-experiment');
        link.prepend(icon(name));
      });
      table.querySelectorAll('.selspace + .selgroup').forEach(cell => {
        const name = cell.textContent.trim();
        if (!icons[name]) return;
        cell.textContent = '';
        cell.classList.add('crystalab-parent');
        const label = document.createElement('span');
        label.className = 'crystalab-experiment';
        label.append(icon(name), document.createTextNode(name));
        cell.append(label);
      });
      table.querySelectorAll('tr').forEach(row => {
        const cells = row.querySelectorAll(':scope > .selentries');
        if (cells.length !== 2 || !/^\d+$/.test(cells[0].textContent.trim())) return;
        const count = cells[0].textContent.trim();
        const value = document.createElement('strong');
        value.className = 'crystalab-count';
        value.textContent = count;
        cells[0].replaceChildren(value);
        if (count === '0' && cells[1].textContent.trim() === '-') {
          cells[1].textContent = 'Nessun post';
          cells[1].classList.add('crystalab-no-posts');
        }
      });
    }
    const query = new URLSearchParams(location.search);
    /* v77 (Codex 66 #2): "Ultimo giorno" (/past1, /last10) vuoto non \u00e8 un logbook vuoto */
    const plainList = !/\/(past|last)\d+\/?$/i.test(location.pathname) &&
      [...query].every(([key, value]) => key === 'cmd' && (value === 'List' || value === 'Elenca'));
    document.querySelectorAll('td.errormsg').forEach(cell => {
      const text = cell.textContent.trim();
      const emptyLb = text === 'Logbook is empty' || text === 'Il registro è vuoto';
      const noneFound = text === 'No entries found' || text === 'Nessun elemento trovato';
      if (!emptyLb && !(noneFound && plainList)) return;
      const createLink = [...document.querySelectorAll('.menuframe a[href]')].find(a =>
        ['New', 'Nuovo'].includes(new URL(a.href, location.href).searchParams.get('cmd')));
      cell.classList.add('crystalab-empty-cell');
      const panel = document.createElement('section');
      panel.className = 'crystalab-empty';
      const title = document.createElement('h2');
      title.textContent = 'Nessuna registrazione';
      const help = document.createElement('p');
      help.textContent = createLink ? 'Questo logbook \u00e8 pronto per il primo post.' : 'Non sono ancora presenti post in questo logbook.';
      panel.append(icon('empty'), title, help);
      if (createLink) {
        const button = document.createElement('a');
        button.href = createLink.href;
        button.className = 'crystalab-create';
        button.textContent = 'Crea il primo post';
        panel.append(button);
      }
      cell.replaceChildren(panel);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enhance, {once: true});
  else enhance();
}());

/* I tab dei gruppi (Esperimenti, BOND) portano alla pagina iniziale con l'elenco dei logbook */
(function () {
  function fix() {
    var links = document.querySelectorAll('.gtab a, .sgtab a');
    for (var i = 0; i < links.length; i++) links[i].setAttribute('href', '/');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fix); else fix();
})();

/* ---- Crystalab v8: albero richiudibile nella pagina iniziale + allegati scaricabili ---- */
(function () {
  function ready(fn) { if (document.readyState !== 'loading') setTimeout(fn, 0); else document.addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }

  function depthOf(row) {
    var d = 0;
    for (var i = 0; i < row.cells.length; i++) { if (row.cells[i].classList.contains('selspace')) d++; else break; }
    return d;
  }

  function buildTree() {
    var table = document.querySelector('table.selframe');
    if (!table || table.dataset.crystalabTree) return;
    var rows = [].slice.call(table.rows).filter(function (r) { return r.querySelector('td.selgroup, td.sellogbook'); });
    if (!rows.length) return;
    table.dataset.crystalabTree = '1';

    var saved = {};
    try { saved = JSON.parse(localStorage.getItem('crystalab-tree') || '{}') || {}; } catch (e) {}

    var groups = [];
    rows.forEach(function (row, idx) {
      var cell = row.querySelector('td.selgroup');
      if (!cell) return;
      var d = depthOf(row), kids = [];
      for (var j = idx + 1; j < rows.length; j++) {
        var dj = depthOf(rows[j]), isGroup = !!rows[j].querySelector('td.selgroup');
        if (dj < d || (dj === d && isGroup) || (dj <= d && !isGroup && d > 0)) break;
        if (d === 0 && dj === 0 && isGroup) break;
        kids.push(rows[j]);
      }
      var name = cell.textContent.replace(/\s+/g, ' ').trim();
      var g = { row: row, cell: cell, depth: d, kids: kids, name: name,
                open: (name in saved) ? !!saved[name] : d === 0 };
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'crystalab-tree-toggle';
      btn.setAttribute('aria-label', 'Apri o chiudi ' + name);
      cell.insertBefore(btn, cell.firstChild);
      cell.classList.add('crystalab-tree-group');
      var n = kids.filter(function (k) { return k.querySelector('td.sellogbook'); }).length;
      var badge = document.createElement('span');
      badge.className = 'crystalab-tree-count';
      badge.textContent = n + (n === 1 ? ' logbook' : ' logbook');
      cell.appendChild(badge);
      cell.addEventListener('click', function (ev) {
        if (ev.target.closest('a')) return;
        g.open = !g.open; saved[g.name] = g.open;
        try { localStorage.setItem('crystalab-tree', JSON.stringify(saved)); } catch (e) {}
        render();
      });
      g.btn = btn;
      groups.push(g);
    });

    function render() {
      rows.forEach(function (r) { r.hidden = false; });
      groups.forEach(function (g) {
        g.btn.textContent = g.open ? '▾' : '▸';
        g.btn.setAttribute('aria-expanded', g.open ? 'true' : 'false');
        g.cell.classList.toggle('crystalab-tree-closed', !g.open);
      });
      groups.forEach(function (g) { if (!g.open) g.kids.forEach(function (k) { k.hidden = true; }); });
    }
    render();
  }

  /* allegati non-immagine: clic = scarica (invece di aprirli nel browser) */
  function downloadLinks() {
    [].forEach.call(document.querySelectorAll('a[href]'), function (a) {
      var href = a.getAttribute('href') || '';
      /* v94 (Codex 84 #1): anche un collegamento a una pagina di un PDF ("scheda.pdf#page=3") si apre, non si scarica */
      if (/[?#]/.test(href)) return;
      var last = href.split('/').pop();
      /* v68 (Codex 56 #1): prima la forma AAMMGG_HHMMSS/nome, che conserva il nome intero (anche se comincia con una data, come i file degli strumenti) */
      var m = /(?:^|\/)\d{6}_\d{6}\/([^\/]+)$/.exec(href) || /^\d{6}_\d{6}_(.+)$/.exec(last);
      if (!m) return;
      if (/\.(png|jpe?g|gif|bmp|webp|svg)$/i.test(last)) return;
      try { a.setAttribute('download', decodeURIComponent(m[1].replace(/\+/g, ' '))); } catch (e) { a.setAttribute('download', m[1]); }
      if (!a.title) a.title = 'Scarica il file';
    });
  }

  window.crystalabScarica = downloadLinks;   /* v101: serve anche alle voci aggiunte dopo (conversazione) */
  ready(function () { buildTree(); downloadLinks(); });
})();

/* ---- Crystalab v10: ricerca rapida, colori per tipo/esito, elenco a schede, ultime voci in home ---- */
(function () {
  function ready(fn) { if (document.readyState !== 'loading') setTimeout(fn, 0); else document.addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }
  function slug(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function txt(el) { return (el.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim(); }
  var BADGE = { 'problema': 'bad', 'fallito': 'bad', 'parziale': 'warn', 'da-verificare': 'warn', 'ok': 'good', 'routine': 'plain', 'info': 'plain', 'altro': 'plain',
    /* v105 (giro 93 #5): i tipi dei logbook delle Macchine */
    'guasto': 'bad', 'uso': 'plain', 'manutenzione': 'plain', 'calibrazione': 'plain' };

  function badge(target) {
    var t = txt(target), k = slug(t);
    if (!t || !(k in BADGE) || target.querySelector('.cl-badge')) return;
    var holder = target.querySelector('a') || target;
    var s = document.createElement('span');
    s.className = 'cl-badge cl-b-' + BADGE[k];
    /* v93 (Codex 83 #4): l'evidenziazione della parola cercata (elementi gi\u00e0 nella cella) resta dentro l'etichetta */
    if (holder.children.length) { while (holder.firstChild) s.appendChild(holder.firstChild); }
    else { s.textContent = t; holder.textContent = ''; }
    holder.appendChild(s);
  }

  /* elenco voci: etichette per le schede su telefono + colori */
  function decorateList(root) {
    var tables = (root || document).querySelectorAll('table.listframe');
    [].forEach.call(tables, function (table) {
      var head = table.querySelector('tr > th.listtitle');
      if (!head || table.classList.contains('cl-list')) return;
      var hrow = head.parentElement;
      var names = [].map.call(hrow.cells, function (c) { return txt(c); });
      table.classList.add('cl-list');
      hrow.classList.add('cl-head');
      /* v60 (Codex 46 #4): sul telefono la riga dei titoli (con i collegamenti per ordinare) è nascosta: un menu
         "Ordina per" con gli stessi collegamenti di ELOG, visibile solo sugli schermi stretti (CSS) */
      var ord = [].map.call(hrow.cells, function (c) { var l = c.querySelector('a[href]'); return l && txt(c) ? { t: txt(c), h: l.getAttribute('href') } : null; }).filter(Boolean);
      if (ord.length && !(table.previousElementSibling && table.previousElementSibling.classList.contains('cl-sort'))) {
        var sel = document.createElement('select');
        sel.className = 'cl-sort';
        sel.setAttribute('aria-label', 'Ordina per');
        sel.add(new Option('Ordina per\u2026', ''));
        ord.forEach(function (o) { sel.add(new Option(o.t, o.h)); });
        sel.addEventListener('change', function () { var u = sel.value; sel.selectedIndex = 0; if (u) location.href = u; });   /* v61 (Codex 47 #6) */
        window.addEventListener('pageshow', function () { sel.selectedIndex = 0; });
        table.parentNode.insertBefore(sel, table);
      }
      [].forEach.call(table.rows, function (row) {
        if (row === hrow || row.cells.length !== names.length) return;
        if (!row.querySelector('td[class^="list"]')) return;
        row.classList.add('cl-row');
        [].forEach.call(row.cells, function (cell, i) {
          var n = names[i] || '';
          cell.setAttribute('data-label', n);
          cell.classList.add('cl-c-' + (slug(n) || 'att'));
          if (!txt(cell) && !cell.querySelector('img,input,select,button')) cell.classList.add('cl-empty');
          if (/^(type|esito)$/i.test(n)) badge(cell);
        });
        /* v38: una bozza ha "Bozza" nella colonna ID, che su telefono non si vede: l'etichetta va anche sull'oggetto */
        var idc = row.querySelector('td.cl-c-id'), sc = row.querySelector('td.cl-c-subject');
        if (idc && sc && /^(bozza|draft)$/i.test(txt(idc)) && !sc.querySelector('.cl-bozza-tag')) {
          var tag = document.createElement('span');
          tag.className = 'cl-bozza-tag';
          tag.textContent = 'Bozza';
          tag.style.cssText = 'display:inline-block;background:#efe7da;color:#6b5a44;border:1px solid #d8cbb6;border-radius:3px;padding:0 6px;margin-right:6px;font-size:.85em;font-weight:600;';
          sc.insertBefore(tag, sc.firstChild);
          sc.classList.remove('cl-empty');            /* v55 (Codex 41 #3): bozza senza oggetto, etichetta visibile sul telefono */
          row.classList.add('cl-bozza');
        }
        /* v61 (Codex 47 #3): il simbolo "in modifica" di ELOG sta nella colonna ID, nascosta sul telefono */
        var stop = idc && idc.querySelector('img[src*="stop.png"]');
        if (stop && sc && !sc.querySelector('.cl-lock-tag')) {
          var lt = document.createElement('span');
          lt.className = 'cl-lock-tag';
          lt.textContent = 'In modifica';
          lt.title = stop.getAttribute('title') || stop.getAttribute('alt') || '';
          lt.style.cssText = 'display:inline-block;background:#fdecec;color:#8a2a2a;border:1px solid #f19a9a;border-radius:3px;padding:0 6px;margin-right:6px;font-size:.85em;font-weight:600;';
          sc.insertBefore(lt, sc.firstChild);
          sc.classList.remove('cl-empty');
        }
      });
    });
  }

  window.crystalabColori = function () { decorateEntry(); };   /* v101: anche per le voci aggiunte dopo */
  /* pagina della voce: colori su Type ed Esito */
  function decorateEntry() {
    [].forEach.call(document.querySelectorAll('td.attribname'), function (n) {
      if (!/^(type|esito)\s*:?$/i.test(txt(n))) return;
      var v = n.nextElementSibling;
      if (v && v.classList.contains('attribvalue') && !v.querySelector('input,select,textarea')) badge(v);
    });
  }

  function logbookBase() {
    var seg = location.pathname.split('/').filter(Boolean)[0];
    return seg ? '/' + seg + '/' : null;
  }

  /* ELOG tratta il testo cercato come espressione regolare: i simboli vanno resi letterali */
  /* ELOG ignora maiuscole/minuscole solo per le lettere senza accento: ogni lettera accentata
     diventa "(à|À)", così "CITTÀ" trova anche "città". cs = ricerca che distingue le maiuscole. */
  function reEsc(q, cs) {
    var s = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (cs) return s;
    return s.replace(/[^\x00-\x7f]/g, function (c) {
      var l = c.toLowerCase(), u = c.toUpperCase();
      /* solo coppie che tornano identiche (esclude µ, ß...); la lettera scritta resta per prima */
      if (l === u || l.length !== 1 || u.length !== 1 || l.toUpperCase() !== u || u.toLowerCase() !== l) return c;
      return '(' + c + '|' + (c === l ? u : l) + ')';
    });
  }
  function reUnesc(q) {
    return q.replace(/\\([.*+?^${}()|[\]\\])|\(([^\x00-\x7f])\|[^\x00-\x7f]\)/g, function (m, a, b) { return b || a; });
  }

  /* modulo "Cerca" di ELOG: stesso trattamento della ricerca rapida (testo letterale, almeno 2 caratteri) */
  function guardFind() {
    var f = document.forms.form1;
    if (!f || !f.elements.subtext || String(f.method).toLowerCase() !== 'get' || f._clGuard) return;
    f._clGuard = true;
    var fields = function () { return [].filter.call(f.querySelectorAll('input[type="text"]'), function (i) { return !/^(npp|ya|yb)$/.test(i.name); }); };
    fields().forEach(function (i) { if (i.value) i.value = reUnesc(i.value); });
    /* v62 (Codex 48 #5): anche quando il browser riprende la pagina dalla cronologia */
    /* v80 (Codex 69 #6): solo se i campi contengono ancora la forma preparata per il server (dopo l'invio), non dopo
       un'esportazione CSV che li ha gi\u00e0 riportati leggibili: reUnesc due volte toglieva le barre inverse scritte */
    window.addEventListener('pageshow', function (e) { if (e.persisted && f._clEsc) { f._clEsc = false; fields().forEach(function (i) { if (i.value) i.value = reUnesc(i.value); }); } });
    f.addEventListener('submit', function (ev) {
      if (ev.submitter && ev.submitter.name === 'cmd') return;      // "Indietro"
      var list = fields(), short = false;
      list.forEach(function (i) { i.value = i.value.trim(); if (i.value && i.value.length < 2) short = true; });
      if (short) { ev.preventDefault(); alert('Nei campi di ricerca scrivi almeno 2 caratteri.'); return; }
      var cs = !!(f.elements.casesensitive && f.elements.casesensitive.checked);
      /* v79 (Codex 68 #4): quello che \u00e8 nel campo \u00e8 gi\u00e0 testo leggibile (i valori del server sono tradotti all'apertura):
         si prepara cos\u00ec com'\u00e8, senza togliere le barre inverse scritte dall'utente (\\(T\\) restava (T)) */
      list.forEach(function (i) { if (i.value) i.value = reEsc(i.value, cs); });
      f._clEsc = true;
      /* v81 (Codex 70 #1): XML e Raw si scaricano e la pagina resta aperta: subito dopo l'invio i campi tornano leggibili
         (al secondo invio venivano protetti due volte, e Na+ diventava Na\\\+) */
      var md = (f.elements.mode && f.elements.mode.value) || '';
      if (/^(XML|Raw)$/i.test(md))
        setTimeout(function () { if (f._clEsc) { f._clEsc = false; fields().forEach(function (i) { if (i.value) i.value = reUnesc(i.value); }); } }, 0);
    });
  }

  /* campi di testo della voce: lunghezza massima 120 (oggetti lunghissimi mandano in crisi la ricerca di ELOG) */
  function limitFields() {
    var f = document.forms.form1;
    if (!f || String(f.method).toLowerCase() !== 'post' || !f.elements.Subject) return;
    [].forEach.call(f.querySelectorAll('td.attribvalue input[type="text"]'), function (i) {
      if (!(i.maxLength > 0 && i.maxLength <= 120)) i.maxLength = 120;
    });
  }

  /* risposta a una risposta: ELOG propone "Re: Re: ..." (Preset on reply Subject), qui resta un solo "Re:" */
  function oneRe() {
    var f = document.forms.form1;
    if (!f || String(f.method).toLowerCase() !== 'post' || !f.elements.Subject || !f.elements.reply_to) return;
    var s = f.elements.Subject;
    var v = s.value.replace(/^\s*(re:\s*){2,}/i, 'Re: ');
    if (v !== s.value) s.value = v;
  }

  /* modifica multipla (Seleziona -> Modifica): ELOG 3.1.6 presenta tutti i campi vuoti (Author tagliato a 4 lettere)
     e all'invio svuota quei campi in tutte le voci scelte. Qui i campi vuoti diventano "mantieni i valori originali",
     che il server rispetta: cambia solo quello che si scrive davvero. Il testo deve coincidere con la traduzione
     di "keep original values" in eloglang.italian. */
  var KEEP = '- mantieni i valori originali -';
  function keepMulti() {
    var f = document.forms.form1;
    if (!f || String(f.method).toLowerCase() !== 'post' || !f.elements.nsel || !f.elements.Subject) return;
    /* v74 (Codex 64 #3): dopo Anteprima (o un caricamento) il modulo torna con i valori inviati: un campo vuoto \u00e8
       stato svuotato apposta e non va riempito di nuovo (fix46 lo segnala; prima di fix46 lo dice la presenza di KEEP) */
    var testi = f.querySelectorAll('td.attribvalue input[type="text"]');
    var ritorno = !!f.elements.crystalab_redisplay || [].some.call(testi, function (i) { return i.value === KEEP; });
    if (!ritorno) [].forEach.call(testi, function (i) { if (!i.value) i.value = KEEP; });
    [].forEach.call(f.querySelectorAll('td.attribvalue input[type="hidden"]'), function (i) {
      /* solo i campi bloccati (es. Author): la cella accanto è l'etichetta del campo; nsel e s0 non si toccano */
      var lab = i.parentNode.previousElementSibling;
      if (!lab || !lab.classList.contains('attribname') || i.parentNode.querySelector('textarea')) return;
      if (/^(extend_|nsel$|s\d+$)/.test(i.name) || i.value === KEEP || i.value === '<keep>') return;
      i.value = '<keep>';
      var t = i.parentNode.firstChild;
      if (t && t.nodeType === 3) t.nodeValue = 'invariato ';
    });
    [].forEach.call(f.querySelectorAll('td.attribvalue select'), function (s) {
      /* v75 (Codex 65 #1): dopo Anteprima il server rimostra un menu lasciato su 'mantieni' come vuoto: va rimesso su
         'mantieni' (la v74 lo lasciava vuoto, e Invia cancellava Type/Esito). Solo con fix47 (crystalab_keepsel) il server lo fa da sé */
      /* v77 (Codex 66 #1): l'opzione "mantieni" c'\u00e8 sempre, anche dopo aver scelto un valore e premuto Anteprima, cos\u00ec
         si pu\u00f2 tornare a lasciare invariato il campo; viene scelta solo se il menu \u00e8 vuoto */
      var c = [].filter.call(s.options, function (o) { return o.value === '<keep>'; })[0];
      if (!c) {
        c = document.createElement('option');
        c.value = '<keep>'; c.text = KEEP;
        s.insertBefore(c, s.firstChild);
      }
      if (!s.value && !f.elements.crystalab_keepsel) s.value = '<keep>';
    });
  }

  /* pagina Configurazione: "Sort by email" è scritto in inglese dentro il programma, non nel file di lingua */
  function sortLabel() {
    var c = document.querySelector('input[name="sort_email"]');
    var t = c && c.nextSibling;
    if (t && t.nodeType === 3 && /Sort by email/.test(t.nodeValue)) t.nodeValue = ' Ordina per email';
    /* v69 (Codex 58 #1): la casella ricarica la pagina e perdeva le modifiche non salvate: prima si chiede */
    if (!c || !c.form) return;
    var f = c.form;
    function stato() {
      return [].map.call(f.elements, function (el) {
        if (el === c || el.name === 'cfg_user' || !el.name || /^(hidden|password|submit|button)$/i.test(el.type)) return '';
        return el.name + '=' + ((el.type === 'checkbox' || el.type === 'radio') ? el.checked : el.value);
      }).join('\u0001');
    }
    var iniziale = stato();
    c.removeAttribute('onchange'); c.onchange = null;
    c.addEventListener('change', function () {
      if (stato() !== iniziale &&
          !confirm('Hai modifiche non salvate in questa pagina: riordinando l\'elenco andranno perse.\n\nOK per riordinare comunque, Annulla per tornare e premere Salva.')) {
        c.checked = !c.checked;
        return;
      }
      f.submit();
    });
    /* v70 (Codex 59 #1): lo stesso per il cambio di utente nel menu "Scegli l'utente" */
    var su = f.elements.cfg_user;
    if (su && su.tagName === 'SELECT') {
      var prima = su.value;
      su.removeAttribute('onchange'); su.onchange = null;
      su.addEventListener('change', function () {
        if (stato() !== iniziale &&
            !confirm('Hai modifiche non salvate per l\'utente attuale: cambiando utente andranno perse.\n\nOK per cambiare comunque, Annulla per tornare e premere Salva.')) {
          su.value = prima;
          return;
        }
        f.submit();
      });
    }
  }

  /* esportazione CSV dalla pagina Cerca: ELOG manda il file in UTF-8 senza indicarlo, ed Excel al doppio clic
     mostra male le lettere accentate. Qui il file viene scaricato dalla pagina con il segno iniziale (BOM) che
     Excel riconosce. Se qualcosa non va, l esportazione parte nel modo solito. */
  function csvExcel() {
    document.addEventListener("submit", function (ev) {
      /* v26: questo gestore gira DOPO il controllo della ricerca (guardFind): se quello ha fermato l invio non parte nulla */
      if (ev.defaultPrevented) return;
      var f = ev.target;
      if (!f || !f.elements || !f.elements.mode || String(f.method).toLowerCase() === "post") return;
      var m = f.elements.mode.value || "";
      if (!/^CSV/i.test(m) || f.__csvDirect) return;
      var sub = ev.submitter;
      if (sub && sub.name === "cmd" && !/^(Cerca|Search)$/i.test(sub.value)) return;
      ev.preventDefault();
      var qs = new URLSearchParams(new FormData(f));
      if (sub && sub.name) qs.set(sub.name, sub.value);
      /* v59 (Codex 45 #5): la pagina resta aperta (il file si scarica con fetch): i campi della ricerca tornano leggibili,
         senza i caratteri di protezione dell'espressione regolare aggiunti da guardFind */
      if (f._clGuard && f._clEsc) { f._clEsc = false; [].forEach.call(f.querySelectorAll('input[type="text"]'), function (i) { if (i.value && !/^(npp|ya|yb)$/.test(i.name)) i.value = reUnesc(i.value); }); }
      var url = (f.getAttribute("action") || "./");
      url += (url.indexOf("?") < 0 ? "?" : "&") + qs.toString();
      /* v83 (Codex 73 #3): il ripiego vale per un solo invio, e dopo i campi tornano leggibili (restavano con Na\\+) */
      /* v84 (Codex 74 #3): il ripiego scarica lo stesso indirizzo gi\u00e0 preparato, cio\u00e8 con i criteri del primo clic (rileggere
         il modulo usava quelli cambiati nel frattempo); la pagina resta aperta perch\u00e9 ELOG risponde con un file da scaricare */
      var direct = function () { location.href = url; };
      fetch(url, { credentials: "same-origin" }).then(function (r) {
        var ct = r.headers.get("content-type") || "";
        if (!r.ok || ct.toLowerCase().indexOf("text/html") >= 0) throw new Error("non csv");
        return r.text();
      }).then(function (t) {
        var lb = decodeURIComponent((location.pathname.split("/")[1] || "elog").split("+").join(" ")).split(" ").join("-");
        var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
        var a = document.createElement("a");
        var BOM = String.fromCharCode(0xFEFF);
        a.href = URL.createObjectURL(new Blob([BOM, t.charCodeAt(0) === 0xFEFF ? t.slice(1) : t], { type: "text/csv;charset=utf-8" }));
        a.download = lb + "-" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + ".csv";
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      }).catch(direct);
    }, false);
  }

  function getCookie(n) { var m = new RegExp('(?:^|; )' + n + '=([^;]*)').exec(document.cookie); return m ? m[1] : null; }

  function searchBox(placeholder, go) {
    var w = document.createElement('span');
    w.className = 'cl-search';
    var i = document.createElement('input');
    i.type = 'search'; i.placeholder = placeholder; i.setAttribute('aria-label', placeholder);
    i.autocomplete = 'off'; i.name = '';
    i.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter') return;
      ev.preventDefault(); ev.stopPropagation();
      var q = i.value.trim();
      if (!q) return;
      /* una sola lettera trova troppe corrispondenze: ELOG 3.1.6 può bloccarsi mentre le evidenzia */
      if (q.length < 2) { alert('Scrivi almeno 2 caratteri per cercare.'); return; }
      go(q);
    });
    w.appendChild(i);
    return w;
  }

  window.crystalabCercaTutti = function () {
    var b = document.querySelector('.cl-barra-lb'), lb = location.pathname.split('/')[1], w;
    if (!b || b.querySelector('.cl-search-home')) return;
    w = document.createElement('div'); w.className = 'cl-search-home';
    w.appendChild(searchBox('Cerca in tutti i logbook\u2026', function (q) { location.href = '/' + lb + '/?all=1&sall=1&subtext=' + encodeURIComponent(reEsc(q)); }));
    b.insertBefore(w, b.querySelector('.cl-azioni'));
  };
  function quickSearch() {
    window.crystalabCercaTutti();
    if ([].some.call(document.querySelectorAll('.cl-search'), function (x) { return !x.closest('.cl-barra-lb'); })) return;
    var base = logbookBase();
    var home = document.querySelector('table.selframe');
    if (home) {
      var first = home.querySelector('td.sellogbook a[href]');
      if (!first) return;
      var lb = first.getAttribute('href').replace(/^\.\.\//, '').replace(/\/$/, '');
      var box = searchBox('Cerca in tutti i logbook\u2026', function (q) {
        location.href = '/' + lb + '/?all=1&sall=1&subtext=' + encodeURIComponent(reEsc(q));
      });
      var wrap = document.createElement('div');
      wrap.className = 'cl-search-home';
      wrap.appendChild(box);
      var welcome = document.querySelector('.crystalab-welcome');
      if (welcome) welcome.parentElement.appendChild(wrap);
      return;
    }
    if (!base) return;
    var menu = document.querySelector('td.menuframe .menu1, td.menuframe td.menu1');
    if (!menu || !menu.querySelector('a')) return;      // solo dove c'è il menu dei comandi (non nei moduli)
    /* dopo una ricerca in tutti i logbook la casella continua a cercare ovunque, e mostra cosa si è cercato */
    var all = /[?&]all=1(&|$)/.test(location.search) && /[?&]subtext=/.test(location.search);
    var sb = searchBox(all ? 'Cerca in tutti i logbook\u2026' : 'Cerca in questo logbook\u2026', function (q) {
      location.href = base + '?' + (all ? 'all=1&' : '') + 'sall=1&subtext=' + encodeURIComponent(reEsc(q));
    });
    try {
      var cur = new URLSearchParams(location.search).get('subtext');
      if (cur) sb.querySelector('input').value = reUnesc(cur);
    } catch (e) {}
    menu.appendChild(sb);
    if (all) {
      var t1 = document.querySelector('td.title1');
      if (t1 && !t1.querySelector('.cl-all')) { var n = document.createElement('span'); n.className = 'cl-all'; n.textContent = 'Risultati da tutti i logbook'; t1.appendChild(n); }
    }
  }

  /* home: ultime voci di tutti i logbook */
  function parseDate(s) {
    var m = /(\d{2})\/(\d{2})\/(\d{2,4})(?:\s+(\d{2}):(\d{2}))?/.exec(s);
    if (!m) return 0;
    var y = +m[3]; if (y < 100) y += 2000;
    return new Date(y, +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)).getTime();
  }
  function latest() {
    var home = document.querySelector('table.selframe');
    if (!home || document.querySelector('.cl-latest')) return;
    var first = home.querySelector('td.sellogbook a[href]');
    if (!first || !window.fetch) return;
    var lb = first.getAttribute('href').replace(/\/$/, '');
    /* la richiesta usa mode=summary: ELOG lo ricorda in un cookie, che va rimesso com'era */
    var oldMode = getCookie('elmode');
    var restore = function () {
      if (getCookie('elmode') === oldMode) return;
      document.cookie = oldMode === null ? 'elmode=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT' : 'elmode=' + oldMode + '; path=/';
    };
    fetch('/' + lb + '/?mode=summary&all=1&npp=60&reverse=1', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { restore(); return r.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var head = doc.querySelector('table.listframe tr > th.listtitle');
        if (!head) return;                                  // non collegato o nessuna voce
        var names = [].map.call(head.parentElement.cells, function (c) { return slug(txt(c)); });
        var col = function (n) { return names.indexOf(n); };
        var iReg = col('registro'), iDate = col('data'), iAuth = col('author'), iSub = col('subject'), iType = col('type');
        var items = [];
        [].forEach.call(doc.querySelectorAll('table.listframe tr'), function (row) {
          if (row.cells.length !== names.length || !row.querySelector('td[class^="list"]')) return;
          var a = row.querySelector('a[href]');
          var cell = function (i) { return i >= 0 ? txt(row.cells[i]) : ''; };
          if (/^(draft|bozza)$/i.test(cell(col('id')))) return;
          items.push({ href: a ? a.getAttribute('href').replace(/^\.\.\//, '/') : '#', reg: cell(iReg), date: cell(iDate), t: parseDate(cell(iDate)), author: cell(iAuth), subject: cell(iSub) || '(senza oggetto)', type: cell(iType) });
        });
        if (!items.length) return;
        items.sort(function (x, y) { return y.t - x.t; });
        var box = document.createElement('div');
        box.className = 'cl-latest';
        var h = document.createElement('h2'); h.textContent = 'Ultime voci'; box.appendChild(h);
        var ul = document.createElement('ul');
        items.slice(0, 8).forEach(function (it) {
          var li = document.createElement('li');
          var a = document.createElement('a'); a.href = it.href;
          var s = document.createElement('span'); s.className = 'cl-l-subject'; s.textContent = it.subject; a.appendChild(s);
          var m = document.createElement('span'); m.className = 'cl-l-meta';
          m.textContent = [it.reg, it.author, it.date].filter(Boolean).join(' \u00b7 ');
          a.appendChild(m);
          if (it.type && BADGE[slug(it.type)] && BADGE[slug(it.type)] !== 'plain') {
            var b = document.createElement('span'); b.className = 'cl-badge cl-b-' + BADGE[slug(it.type)]; b.textContent = it.type; a.appendChild(b);
          }
          li.appendChild(a); ul.appendChild(li);
        });
        box.appendChild(ul);
        home.parentElement.insertBefore(box, home.nextSibling);
      })
      .catch(function () { restore(); });
  }

  ready(function () {
    try { decorateList(); } catch (e) {}
    try { decorateEntry(); } catch (e) {}
    try { quickSearch(); } catch (e) {}
    try { latest(); } catch (e) {}
    try { guardFind(); } catch (e) {}
    try { limitFields(); } catch (e) {}
    try { oneRe(); } catch (e) {}
    try { keepMulti(); } catch (e) {}
    try { sortLabel(); } catch (e) {}
    try { csvExcel(); } catch (e) {}
    try { noticeWidth(); } catch (e) {}
  });

  /* v19: ELOG scrive gli avvisi (es. "notifica di attivazione inviata") con colspan=2 in tabelle
     a una sola colonna: la colonna fantasma allarga il riquadro oltre la pagina. */
  function noticeWidth() {
    var cells = document.querySelectorAll('td.notifymsg[colspan], td.notifyleft[colspan], td.errormsg[colspan]');
    for (var i = 0; i < cells.length; i++) {
      var td = cells[i], tb = td.parentNode && td.parentNode.parentNode, max = 1;
      if (!tb) continue;
      for (var j = 0; j < tb.rows.length; j++) {
        var n = 0, c = tb.rows[j].cells;
        for (var k = 0; k < c.length; k++) n += c[k] === td ? 1 : c[k].colSpan;
        if (n > max) max = n;
      }
      if (td.colSpan > max) td.colSpan = max;
    }
  }
})();

/* ---- Crystalab v20: spunta "Disattiva l'invio di e-mail" che resta, piccole traduzioni ---- */
(function () {
  function ready(fn) { if (document.readyState !== 'loading') setTimeout(fn, 0); else document.addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }

  /* ELOG 3.1.6 ridisegna il modulo dopo "Carica", dopo l'eliminazione di un allegato e dopo il cambio di codifica,
     e ogni volta rimette la spunta "Disattiva l'invio di e-mail" com'è in configurazione (vuota): chi l'aveva messa
     manda la mail senza volerlo. Qui lo stato viene ricordato quando la pagina si chiude e rimesso solo se la pagina
     dopo è lo stesso modulo ridisegnato (stesso logbook, stesso oggetto, risposta a un invio e non un modulo nuovo). */
  var KEY = 'crystalab-suppress';
  function keepSuppress() {
    var saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); sessionStorage.removeItem(KEY); } catch (e) {}
    var f = document.forms.form1, c = f && f.elements.suppress;
    if (!f || !c || c.type !== 'checkbox' || String(f.method).toLowerCase() !== 'post' || !f.elements.Subject) return;
    var lb = location.pathname.split('/')[1] || '';
    var subj = function () { return String(f.elements.Subject.value || ''); };
    var redrawn = !/[?&]cmd=/.test(location.search);        // un modulo nuovo si apre con ?cmd=..., quello ridisegnato no
    if (saved && saved.on && redrawn && saved.lb === lb && saved.subj === subj() &&
        Date.now() - saved.t < 30 * 60 * 1000 && !c.checked) c.checked = true;
    window.addEventListener('pagehide', function () {
      try { sessionStorage.setItem(KEY, JSON.stringify({ lb: lb, on: !!c.checked, subj: subj(), t: Date.now() })); } catch (e) {}
    });
  }

  /* pagina Cerca: i nomi dei mesi sono scritti in inglese dentro il programma */
  var MESI = { January: 'Gennaio', February: 'Febbraio', March: 'Marzo', April: 'Aprile', May: 'Maggio', June: 'Giugno',
               July: 'Luglio', August: 'Agosto', September: 'Settembre', October: 'Ottobre', November: 'Novembre', December: 'Dicembre' };
  function mesi() {
    [].forEach.call(document.querySelectorAll('select[name="ma"] option, select[name="mb"] option, select[name="m0"] option'), function (o) {
      var t = (o.textContent || '').trim();
      if (MESI[t]) o.textContent = MESI[t];
    });
  }

  /* "1 Elementi" -> "1 elemento" nel contatore dell'elenco */
  function unElemento() {
    if (!document.querySelector('table.listframe') || !document.createTreeWalker) return;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      if (/^\s*1\s+Elementi\s*$/.test(n.nodeValue)) { n.nodeValue = n.nodeValue.replace('Elementi', 'elemento'); break; }
    }
  }

  /* titoli di scheda rimasti in inglese */
  var TITOLI = { 'ELOG Logbook Selection': 'Crystalab Logbook', 'ELog query': 'ELOG Importa', 'Delete ELog entry': 'ELOG Elimina' };
  function titoli() { if (TITOLI[document.title]) document.title = TITOLI[document.title]; }

  ready(function () {
    try { keepSuppress(); } catch (e) {}
    try { mesi(); } catch (e) {}
    try { unElemento(); } catch (e) {}
    try { titoli(); } catch (e) {}
  });
})();

/* ---- Crystalab v21-v22: bozze che ricordano la spunta e-mail, date e pulsanti in italiano, unità di misura ---- */
(function () {
  function ready(fn) { if (document.readyState !== 'loading') setTimeout(fn, 0); else document.addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }
  function txt(el) { return (el.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim(); }

  /* una voce lasciata a metà (bozza) e riaperta con "Modifica" tornava con la spunta "Disattiva l'invio di e-mail"
     vuota. Qui la spunta viene ricordata per quella voce (logbook + numero + oggetto) finché la voce non viene
     inviata o eliminata. ELOG riusa i numeri delle voci cancellate: per questo conta anche l'oggetto. */
  var DKEY = 'crystalab-suppress-bozze';
  function readMap() { try { return JSON.parse(localStorage.getItem(DKEY) || '{}') || {}; } catch (e) { return {}; } }
  function draftSuppress() {
    var f = document.forms.form1, c = f && f.elements.suppress;
    if (!f || !c || c.type !== 'checkbox' || String(f.method).toLowerCase() !== 'post' || !f.elements.Subject) return;
    if (f.elements.nsel) return;                              // modifica multipla: non c'entra
    var lb = location.pathname.split('/')[1] || '';
    var subj = function () { return String(f.elements.Subject.value || ''); };
    var m = /\/(\d+)$/.exec(location.pathname);
    if (m && !/[?&]cmd=(Modifica|Edit)(&|$)/.test(location.search)) m = null;   // v26: in Rispondi e Duplica quel numero è della voce ORIGINALE
    var id = function () { var e = f.elements.edit_id; return (e && e.value && e.value !== '0') ? String(e.value) : (m ? m[1] : ''); };
    var map = readMap();
    /* v30: si ricordano due oggetti, quello che il server aveva all'apertura (s0) e quello scritto (s): se il
       salvataggio dell'oggetto cambiato non riesce, la bozza riaperta ha ancora il vecchio e la spunta torna lo stesso */
    var s0 = subj();
    if (m && /[?&]cmd=/.test(location.search) && !c.checked) {
      var rec = map[lb + '/' + m[1]];
      /* v64 (Codex 51 #3): anche uno degli oggetti intermedi (quello salvato pu\u00f2 non essere n\u00e9 il primo n\u00e9 l'ultimo) */
      if (rec && (rec.s === subj() || rec.s0 === subj() || (rec.ss && rec.ss.indexOf(subj()) >= 0)) && Date.now() - rec.t < 60 * 24 * 3600 * 1000) c.checked = true;
    }
    var finale = false;
    f.addEventListener('submit', function (ev) {
      var s = ev.submitter;
      /* Invia, Elimina, Ripristina, Indietro chiudono la voce; Carica, Anteprima e Salva la lasciano aperta */
      if (s && s.name === 'cmd' && !/^(Carica|Upload|Anteprima|Preview|Salva|Save)$/i.test(s.value)) finale = true;
    });
    /* v24: la scelta viene scritta subito (al cambio della spunta e ogni pochi secondi, appena la bozza ha un
       numero), non solo alla chiusura della pagina; e "inviata" vuol dire il pulsante Invia disattivato da ELOG
       ("Attendere..."), non il pulsante Ripristina che nasce già disattivato. */
    var save = function (closing) {
      var i = id();
      if (!i) return;
      if (closing && [].some.call(f.querySelectorAll('input[type="submit"][name="cmd"]'), function (b) { return b.disabled && b.id !== 'restore'; })) finale = true;
      try {
        var cur = readMap(), k, now = Date.now();
        for (k in cur) if (!cur[k] || now - cur[k].t > 60 * 24 * 3600 * 1000) delete cur[k];
        /* v28: dopo Invia la scelta resta finché la voce non compare davvero salvata (vedi dimenticaDopoInvio):
           se l'invio non riesce e la bozza viene riaperta, la spunta c'è ancora */
        if (c.checked) {
          var ss = (cur[lb + '/' + i] && cur[lb + '/' + i].ss) ? cur[lb + '/' + i].ss.slice() : [];
          [s0, subj()].forEach(function (v) { if (ss.indexOf(v) < 0) ss.push(v); });
          if (ss.length > 40) ss = ss.slice(-40);
          cur[lb + '/' + i] = { t: now, s: subj(), s0: s0, ss: ss };
        } else delete cur[lb + '/' + i];
        localStorage.setItem(DKEY, JSON.stringify(cur));
      } catch (e) {}
    };
    c.addEventListener('change', function () { save(false); });
    /* v64: ogni oggetto confermato (uscendo dal campo) viene ricordato */
    f.elements.Subject.addEventListener('change', function () { if (c.checked) save(false); });
    setInterval(function () { if (!finale) save(false); }, 5000);
    window.addEventListener('pagehide', function () {
      /* v65 (Codex 52 #2): eliminata dal modulo: la spunta non viene riscritta (si toglie quando la voce sparisce) */
      if (f.elements.jcmd && f.elements.jcmd.value === 'XDelete') { if (id() && window.crystalabElimAttesa) window.crystalabElimAttesa(lb, [id()]); return; }
      /* v86 (Codex 76 #2): un modulo gi\u00e0 inviato, ripreso con Indietro e lasciato senza toccarlo, non riscrive la spunta
         (la modifica successiva sarebbe partita di nuovo senza notifiche) */
      if (f._clDopoInvio && !f._clModDopo) return;
      save(true);
    });
  }

  /* date che il programma scrive in inglese ("Mon, 14 Dec 2026 00:29:48 +0100", "Sun Dec 13 00:33:55 2026") */
  var MON = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
  var MN = '(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)', DW = '(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)';
  var RE1 = new RegExp(DW + ',?\\s+(\\d{1,2})\\s+' + MN + '\\s+(\\d{4})\\s+(\\d{2}):(\\d{2})(?::\\d{2})?(?:\\s+[+-]\\d{4})?', 'g');
  var RE2 = new RegExp(DW + '\\s+' + MN + '\\s+(\\d{1,2})\\s+(\\d{2}):(\\d{2})(?::\\d{2})?\\s+(\\d{4})', 'g');
  function p2(n) { n = String(n); return n.length < 2 ? '0' + n : n; }
  function itDate(s) {
    return s.replace(RE1, function (x, d, mo, y, h, mi) { return p2(d) + '/' + MON[mo] + '/' + y + ' ' + h + ':' + mi; })
            .replace(RE2, function (x, mo, d, h, mi, y) { return p2(d) + '/' + MON[mo] + '/' + y + ' ' + h + ':' + mi; });
  }
  function dates() {
    var sel = 'td.draftsel';
    if (/[?&]new_entries=1/.test(location.search)) sel += ', td.listframe td.attribvalue, table.listframe td.attribvalue';
    [].forEach.call(document.querySelectorAll(sel), function (td) {
      [].forEach.call(td.childNodes, function (n) {
        if (n.nodeType !== 3) return;
        var v = itDate(n.nodeValue);
        if (v !== n.nodeValue) n.nodeValue = v;
      });
    });
  }

  /* conferma di cancellazione: il pulsante dice "Si"; il server vuole ricevere proprio "Si", quindi cambia solo la scritta */
  function si() {
    [].forEach.call(document.querySelectorAll('input[type="submit"][name="confirm"][value="Si"]'), function (i) {
      var b = document.createElement('button');
      b.type = 'submit'; b.formMethod = i.formMethod || ''; b.name = 'confirm'; b.value = 'Si'; b.textContent = 'S\u00ec'; b.className = i.className;
      i.parentNode.replaceChild(b, i);
    });
  }

  /* unità di misura (logbook BOND): nel modulo ci sono, nella voce no. Nell'elenco le mette il CSS (v29). */
  var UNITA = { temperatura: '\u00b0C', tensione: 'V', tempo: 'min' };
  function unit(text) { var s = document.createElement('span'); s.className = 'cl-unit'; s.textContent = text; return s; }
  function unita() {
    [].forEach.call(document.querySelectorAll('td.attribname'), function (n) {
      var k = txt(n).replace(/\s*:$/, '').toLowerCase(), v = n.nextElementSibling;
      if (!UNITA[k] || !v || !v.classList.contains('attribvalue') || v.querySelector('input,select,textarea,.cl-unit')) return;
      if (!/^\s*[-+]?(\d+([.,]\d*)?|[.,]\d+)\s*$/.test(txt(v))) return;
      v.appendChild(unit(' ' + UNITA[k]));
    });
  }

  window.crystalabUnita = unita;   /* v101 */
  /* contatore "N Elementi": numero e parola restano sulla stessa riga */
  function contatore() {
    if (!document.querySelector('table.listframe') || !document.createTreeWalker) return;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      if (/^\s*\d+\s+[Ee]lement[io]\s*$/.test(n.nodeValue)) { n.nodeValue = n.nodeValue.replace(/(\d+)\s+/, '$1\u00a0'); break; }
    }
  }

  function titoli() { if (document.title === 'Draft query') document.title = 'ELOG Bozza'; }

  ready(function () {
    try { draftSuppress(); } catch (e) {}
    try { dates(); } catch (e) {}
    try { si(); } catch (e) {}
    try { unita(); } catch (e) {}
    try { contatore(); } catch (e) {}
    try { titoli(); } catch (e) {}
  });
})();

/* ---- Crystalab v23-v24: immagini nelle ricerche, incolla-immagine come allegato, Duplica con immagini proprie,
        importazione dei CSV esportati da ELOG, voce inesistente, piccoli ritocchi ---- */
(function () {
  function ready(fn) { if (document.readyState !== 'loading') setTimeout(fn, 0); else document.addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }
  function txt(el) { return (el.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim(); }
  var ATT = /^\d{6}_\d{6}[\/_]/;                       // indirizzo di un allegato della voce: 261214_004545/nome.png

  /* 1) Ricerca in vista Completo: ELOG evidenzia la parola cercata anche dentro gli indirizzi di immagini e
        collegamenti, che così si rompono. La voce rovinata viene riletta pulita dal server e l'evidenziazione
        rifatta solo sul testo.
     2) Ricerca su tutti i logbook: gli indirizzi degli allegati sono relativi al logbook della voce, non a
        quello in cui si guarda l'elenco: vengono completati con il nome del logbook giusto. */
  function entryOf(cell) {
    var row = cell.parentElement;
    while (row && !(row.classList && row.classList.contains('cl-row'))) row = row.previousElementSibling;
    var a = row && row.querySelector('a[href]');
    var m = a && /^(?:\.\.\/)?([^\/?#]+)\/(\d+)$/.exec(a.getAttribute('href') || '');
    return m ? { lb: m[1], id: m[2] } : null;
  }
  function relink(cell, lb) {
    [].forEach.call(cell.querySelectorAll('img[src], a[href]'), function (el) {
      var at = el.tagName === 'IMG' ? 'src' : 'href', v = el.getAttribute(at) || '';
      if (ATT.test(v)) el.setAttribute(at, '../' + lb + '/' + v);
      /* v67 (Codex 55 #3): anche i collegamenti elog:12 ed elog:12/1, che ELOG scrive relativi al logbook della voce */
      else if (at === 'href' && /^\d+(\/\d+)?([?#].*)?$/.test(v)) /* v94 (Codex 84 #2): anche "42/1?thumb=1" */ el.setAttribute(at, '../' + lb + '/' + v);
      /* v92 (Codex 82 #4): anche le immagini con indirizzo numerico "42/1" */
      else if (at === 'src' && /^\d+\/\d+([?#].*)?$/.test(v)) el.setAttribute(at, '../' + lb + '/' + v);
    });
  }
  function highlight(cell, re) {
    var w = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var s = node.nodeValue, last = 0, m, frag = null;
      re.lastIndex = 0;
      while ((m = re.exec(s))) {
        if (!m[0]) { re.lastIndex++; continue; }
        frag = frag || document.createDocumentFragment();
        frag.appendChild(document.createTextNode(s.slice(last, m.index)));
        var b = document.createElement('b');
        b.style.cssText = 'color:black;background-color:#ffff66';
        b.textContent = m[0];
        frag.appendChild(b);
        last = m.index + m[0].length;
      }
      if (frag) { frag.appendChild(document.createTextNode(s.slice(last))); node.parentNode.replaceChild(frag, node); }
    });
  }
  /* v62 (Codex 48 #2): evidenzia sul testo intero della cella, anche quando la frase \u00e8 spezzata dalla formattazione
     ("campione di <strong>quarzo</strong>") o contiene spazi non separabili */
  function highlightAll(cell, re) {
    /* v63 (Codex 49 #4, #5): gira sempre su tutta la cella; le parti gi\u00e0 evidenziate dal server restano come sono;
       a capo e blocchi (br, p, li...) contano come uno spazio, come nella ricerca del server (fix31) */
    var BLOCCHI = /^(P|BR|DIV|LI|TR|TD|TH|UL|OL|TABLE|BLOCKQUOTE|PRE|HR|H[1-6])$/;
    var w = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null), nodes = [], starts = [], s = '', n, m, ms = [];
    var marcato = function (x) {
      for (var p = x.parentNode; p && p !== cell; p = p.parentNode) if (p.nodeType === 1 && /ffff66|255,\s*255,\s*102/i.test(p.getAttribute('style') || '')) return true;
      return false;
    };
    while ((n = w.nextNode())) {
      if (n.nodeType === 1) { if (BLOCCHI.test(n.nodeName) && s && !/\s$/.test(s)) s += ' '; continue; }
      if (n.parentNode && /^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) continue;
      /* v72 (Codex 62 #2): le formule non si toccano (un <b> dentro il TeX impediva a MathJax di disegnarle): contano come uno spazio */
      if (n.parentNode && n.parentNode.closest && n.parentNode.closest('.math-tex, .MathJax, .MathJax_Display, .MathJax_Preview')) { if (s && !/\s$/.test(s)) s += ' '; continue; }
      starts.push(s.length); nodes.push(n); s += n.nodeValue;
    }
    var norm = s.replace(/\u00a0/g, ' ');
    re.lastIndex = 0;
    while ((m = re.exec(norm))) { if (!m[0]) { re.lastIndex++; continue; } ms.push([m.index, m.index + m[0].length]); }
    for (var k = ms.length - 1; k >= 0; k--) {
      for (var i = nodes.length - 1; i >= 0; i--) {
        var ns = starts[i], ne = ns + nodes[i].nodeValue.length;
        if (ne <= ms[k][0] || ns >= ms[k][1] || marcato(nodes[i])) continue;
        var x = Math.max(ms[k][0], ns) - ns, y = Math.min(ms[k][1], ne) - ns, node = nodes[i];
        if (y < node.nodeValue.length) node.splitText(y);
        var mid = x > 0 ? node.splitText(x) : node;
        var b = document.createElement('b');
        b.style.cssText = 'color:black;background-color:#ffff66';
        mid.parentNode.insertBefore(b, mid);
        b.appendChild(mid);
      }
    }
  }
  /* v71 (Codex 61 #1, #2): corpo delle voci nella vista Ad albero espansa (td.cl-tbody, fix43): indirizzi relativi
     completati con il logbook della voce ed evidenziazione delle parole cercate fatta qui (il server non la mette pi\u00f9) */
  function treeBodies() {
    var cells = document.querySelectorAll('td.cl-tbody[data-lb]');
    if (!cells.length) return;
    var sub = null, re = null, cs = false;
    try { var q = new URLSearchParams(location.search); sub = q.get('subtext'); cs = !!q.get('casesensitive'); } catch (e) {}
    if (sub) { try { re = new RegExp(sub, cs ? 'g' : 'gi'); } catch (e) { re = null; } }
    [].forEach.call(cells, function (cell) {
      relink(cell, cell.getAttribute('data-lb'));
      if (re) highlightAll(cell, re);
    });
  }
  function searchImages() {
    try { treeBodies(); } catch (e) {}
    var cells = document.querySelectorAll('table.listframe td.messagelist');
    if (!cells.length) return;
    var sub = null, re = null;
    try { sub = new URLSearchParams(location.search).get('subtext'); } catch (e) {}
    var cs = false;
    try { cs = !!new URLSearchParams(location.search).get('casesensitive'); } catch (e) {}
    if (sub) { try { re = new RegExp(sub, cs ? 'g' : 'gi'); } catch (e) { re = null; } }   /* v62 (Codex 48 #3) */
    [].forEach.call(cells, function (cell) {
      var en = entryOf(cell);
      if (!en) return;
      var broken = [].some.call(cell.querySelectorAll('img, a'), function (el) {
        var v = (el.getAttribute('src') || '') + ' ' + (el.getAttribute('href') || '');
        return /<|%3C/i.test(v) || [].some.call(el.attributes, function (a) { return /ffff66|[;"]/.test(a.name); });
      });
      if (!broken || !window.fetch) {
        relink(cell, en.lb);
        /* v61 (Codex 47 #4): se il server non ha evidenziato nulla (la frase era spezzata da tag o entit\u00e0), lo fa il tema */
        if (re) highlightAll(cell, re);
        return;
      }
      fetch('/' + en.lb + '/' + en.id, { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var src = doc.querySelector('td.messageframe');
        if (!src) { relink(cell, en.lb); return; }
        cell.innerHTML = src.innerHTML;
        try { if (window.crystalabFormule) window.crystalabFormule(cell); } catch (e) {}
        relink(cell, en.lb);
        if (re) highlightAll(cell, re);
        try { externalLinks(); } catch (e) {}
      }).catch(function () { relink(cell, en.lb); });
    });
  }

  /* caricare un file come allegato della voce in scrittura, come fa ELOG quando si trascina un file.
     v28: TUTTI i caricamenti - incolla, Duplica, trascinamento sul riquadro, pulsante Immagine dell'editor - passano
     da una sola coda, uno alla volta: ognuno, al momento di partire, comunica al server gli allegati aggiunti dai
     precedenti (prima ognuno usava l'elenco di quando era stato preparato, e due caricamenti vicini potevano
     ricevere lo stesso numero di allegato). "occupato()" dice se un caricamento o una copia sono in corso. */
  var coda = Promise.resolve(), inCorso = 0, occupati = 0;
  function occupato() { return inCorso > 0 || occupati > 0; }
  function codaUpload() {
    var $ = window.jQuery;
    if (!$ || !$.ajax || $.ajax._clCoda || !window.FormData) return;
    var orig = $.ajax;
    var avvolto = function (url, options) {
      var o = (typeof url === 'object') ? url : $.extend({}, options || {}, { url: url });
      if (!o || String(o.type || o.method || '').toUpperCase() !== 'POST' || !/^upload\.html/.test(String(o.url || '')) || !(o.data instanceof FormData))
        return orig.apply(this, arguments);
      /* v39: modifica di più voci insieme: niente allegati (non sarebbero associati a nessuna voce) */
      if (document.forms.form1 && document.forms.form1.elements.nsel) {
        try { if (window.progressJs) window.progressJs().end(); } catch (e) {}
        alert('Nella modifica di più voci insieme non si possono aggiungere immagini o allegati: aggiungili modificando le voci una alla volta.');
        try { if (o.error) o.error.call(o, { _clDetto: true }, 'multipla', 'multipla')   /* v85 (Codex 75 #2): gi\u00e0 spiegato, l'editor non aggiunge il suo avviso */; } catch (e) {}
        return $.Deferred().reject().promise();
      }
      /* v37: una voce ha al massimo 50 allegati: oltre, il server rifiuta (e prima lasciava file sul disco) */
      try {
        var nf = 0, gia = $("input[name^='attachment']").length;
        o.data.forEach(function (v) { if (typeof File !== 'undefined' && v instanceof File) nf++; });
        if (nf && gia + nf > 50) {
          try { if (window.progressJs) window.progressJs().end(); } catch (e) {}
          alert('Una voce può avere al massimo 50 allegati: ne ha già ' + gia + ', quindi ' +
                (nf === 1 ? 'questo file non è stato caricato.' : 'questi ' + nf + ' file non sono stati caricati.'));
          /* v38: chi aspettava il caricamento (incolla, Duplica) riceve l'errore, altrimenti restava in attesa per sempre */
          try { if (o.error) o.error.call(o, { _clDetto: true }, 'limite', 'limite'); } catch (e) {}
          return $.Deferred().reject().promise();
        }
      } catch (e) {}
      inCorso++;
      var d = $.Deferred();
      var p = coda.then(function () {
        return new Promise(function (res) {
          /* v30: dnd.js passa il gestore d'errore come "fail", che jQuery non conosce: senza questo un caricamento
             trascinato non riuscito lasciava la barra di avanzamento e nessun messaggio */
          var o2 = $.extend({}, o), ok = o.success, ko = o.error || o.fail, nostro = !o.error && !!o.fail, nomi = [];
          try { o.data.forEach(function (v) { if (typeof File !== 'undefined' && v instanceof File) nomi.push(v.name); }); } catch (e) {}
          try {
            /* l'elenco va PRIMA del file: elogd legge i campi in ordine e numera il nuovo allegato in base
               agli allegati che ha già visto (v29) */
            var nuovo = new FormData();
            $("input[name^='attachment']").each(function (i, el) { nuovo.append(el.name, el.value); });
            o.data.forEach(function (v, k) {
              if (/^attachment\d+$/.test(k)) return;
              if (typeof File !== 'undefined' && v instanceof File) nuovo.append(k, v, v.name); else nuovo.append(k, v);
            });
            o2.data = nuovo;
          } catch (e) {}
          delete o2.fail;
          o2.success = function () {
            var a = arguments, th = this;
            /* v39: accesso scaduto: ELOG risponde con la pagina di accesso (stato 200); il modulo non va toccato */
            if (typeof a[0] === 'string' && /name="upassword"|name=upassword/.test(a[0])) {
              alert('L\'accesso al logbook è scaduto: il file non è stato caricato.\nApri il logbook in un\'altra scheda, accedi di nuovo e poi riprova.');
              return o2.error.call(th, { _clDetto: true }, 'login', 'login');
            }
            try { if (ok) ok.apply(th, a); } finally {
              res();
              d.resolveWith(th, a);
              /* v30: l'elenco degli allegati è cambiato: la bozza va salvata di nuovo (il trascinamento non lo chiedeva) */
              try { if (window.mod) window.mod(); } catch (e) {}
              /* v87 (Codex 77 #5): un allegato aggiunto \u00e8 una modifica anche per l'avviso di uscita dopo un invio */
              try { var fm = document.forms.form1; if (fm) { fm._clModN = (fm._clModN || 0) + 1; if (fm._clDopoInvio) fm._clModDopo = true; } } catch (e) {}
            }
          };
          o2.error = function () {
            var a = arguments, th = this, detto = !!(arguments[0] && arguments[0]._clDetto);   /* v85: già spiegato dal tema */
            /* v82 (Codex 71 #4): un nome di file rifiutato da ELOG non \u00e8 un problema di connessione: lo si dice */
            try {
              var rt = (a[0] && a[0].responseText) || '';
              var mm = /Filename &quot;([^&]*)&quot; contains invalid character|Filename "([^"]*)" contains invalid character/.exec(rt);
              if (mm) {
                detto = true;
                if (a[0]) a[0]._clDetto = true;
                alert('Il nome del file "' + (mm[1] || mm[2]) + '" contiene un carattere che ELOG non accetta (virgola, punto e virgola, + oppure =).\n' +
                      'Rinomina il file (per esempio "Na+" in "Na_plus") e caricalo di nuovo. Nessun file di questo invio \u00e8 stato tenuto.');
              }
            } catch (e) {}
            try { if (ko) ko.apply(th, a); } catch (e) {} finally {
              res();
              d.rejectWith(th, a);
              if (nostro) {
                try { if (window.progressJs) window.progressJs().end(); } catch (e) {}
                if (!detto) alert('Caricamento non riuscito' + (nomi.length ? ': ' + nomi.join(', ') : '') + '.\nControlla la connessione e riprova.');
              }
            }
          };
          orig.call($, o2);
        });
      });
      coda = p.then(function () { inCorso--; }, function () { inCorso--; });
      /* v30: chi aggiunge .done/.fail/.always li vede davvero chiamati */
      return d.promise();
    };
    avvolto._clCoda = true;
    $.ajax = avvolto;
  }
  function clUpload(file, name) {
    return new Promise(function (resolve, reject) {
      var $ = window.jQuery;
      if (!$ || !window.FormData || typeof window.next_attachment === 'undefined') { reject(new Error('non disponibile')); return; }
      codaUpload();
      var fd = new FormData();
      $("input[name^='attachment']").each(function (i, el) { fd.append(el.name, el.value); });
      fd.append('drop-count', 1);
      fd.append('next_attachment', window.next_attachment);
      fd.append('encoding', 'HTML');
      fd.append('attfile', file, name || file.name || 'file');
      fd.append('cmd', 'Upload');
      var au = document.querySelector("input[name='Author']");
      if (au) fd.append('Author', au.value);
      $.ajax({
        contentType: false, processData: false, type: 'POST', data: fd,
        url: 'upload.html?next_attachment=' + (window.next_attachment + 1),
        success: function (data) {
          /* allegati presenti adesso (subito prima di questa risposta): il nuovo deve essere diverso da tutti */
          var prima = [];
          $("input[name^='attachment']").each(function (i, el) { prima.push(el.value); });
          var page = $(data), attch = $('.attachment', page).slice(-1), up = $('#attachment_upload', page), val = '';
          $('input', attch).each(function () { if (/^attachment\d+$/.test(this.name)) val = this.defaultValue || this.value; });
          if (!val || prima.indexOf(val) >= 0) { reject(new Error('risposta inattesa')); return; }
          window.next_attachment += 1;
          $('#attachment_upload').before(attch);
          /* al cinquantesimo allegato ELOG non propone più la riga per caricarne altri: il caricamento è riuscito lo stesso */
          if (up.length) $('#attachment_upload').replaceWith(up); else $('#attachment_upload').hide();
          resolve(val);
        },
        error: function (x) { var er = new Error('caricamento non riuscito'); er.detto = !!(x && x._clDetto); reject(er); }
      });
    });
  }
  /* finché un caricamento o una copia sono in corso i pulsanti del modulo (Invia, Salva, Anteprima, Carica...) aspettano */
  var MAXMB = 25;
  function uploadGuard() {
    var f = document.forms.form1;
    if (!f || f._clGuardUp) return;
    f._clGuardUp = true;
    /* v41: tolto il rinnovo della firma al ritorno con Indietro (v40): faceva rifiutare i salvataggi della stessa pagina */
    /* v39: chiudendo la pagina di modifica, ELOG toglie il blocco con una richiesta che il browser spesso interrompe;
       questa (keepalive) arriva anche a pagina chiusa. Solo dove il server ha preso il blocco (unload con Unlock). */
    try {
      if (typeof window.unload === 'function' && /jcmd=Unlock/.test(String(window.unload)) && window.fetch) {
        window.addEventListener('pagehide', function () {
          var e = f.elements.edit_id;
          if (window.submitted === true || !e || !e.value || e.value === '0') return;
          try { fetch('?jcmd=Unlock&edit_id=' + encodeURIComponent(e.value), { credentials: 'same-origin', keepalive: true }); } catch (x) {}
        });
        document.addEventListener('click', function (ev) {
          var a = ev.target.closest && ev.target.closest('a[href*="cmd=Esci"], a[href*="cmd=Logout"]'), e = f.elements.edit_id;
          if (!a || ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey || window.submitted === true || !e || !e.value || e.value === '0') return;
          ev.preventDefault(); ev.stopImmediatePropagation();
          if (!confirm('Stai modificando questa voce: uscendo si perde quello che non hai ancora salvato. Vuoi uscire?')) return;
          window.onbeforeunload = null; f._clUscendo = true;
          var via = function () { via = function () {}; location.href = a.href; };
          setTimeout(via, 3000);
          fetch('?jcmd=Unlock&edit_id=' + encodeURIComponent(e.value), { credentials: 'same-origin' }).then(function () { via(); }, function () { via(); });
        }, true);
      }
    } catch (e) {}
    /* v45: la stessa verifica dell'accesso di Invia, per il cestino delle immagini (che invia il modulo da solo) */
    var clPing = function (ok) {
      if (!window.fetch) { ok(); return; }
      if (f._clSess) return;
      f._clSess = true;
      var fine = function () { f._clSess = false; document.documentElement.style.cursor = ''; };
      var ctl = window.AbortController ? new AbortController() : null;
      var tmo = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
      document.documentElement.style.cursor = 'progress';
      fetch(location.pathname.replace(/[^\/]*$/, '') + '?acmd=ClPing', { credentials: 'same-origin', cache: 'no-store', signal: ctl ? ctl.signal : undefined })
        .then(esitoPing)
        .then(function (html) {
          clearTimeout(tmo); fine();
          if (html === 'CLVIA') { avvisaVia('l\'allegato NON \u00e8 stato tolto'); return; }
          if (/name="upassword"|name=upassword/.test(html)) {
            alert('L\'accesso al logbook \u00e8 scaduto: l\'allegato NON \u00e8 stato tolto, il testo \u00e8 ancora in questa pagina.\n\n' +
                  'Apri il logbook in un\'altra scheda e accedi di nuovo, poi torna qui e riprova.');
            return;
          }
          if (!/CLOK/.test(html)) throw new Error('risposta');
          ok();
        }).catch(function () {
          clearTimeout(tmo); fine();
          alert('Non sono riuscito a verificare l\'accesso al logbook (connessione o server non disponibili): ' +
                'l\'allegato NON \u00e8 stato tolto, il testo \u00e8 ancora in questa pagina. Riprova tra poco.');
        });
    };
    /* v36: il cestino delle immagini (deleteAtt) invia il modulo direttamente, senza passare dai pulsanti */
    if (typeof window.deleteAtt === 'function' && !window.deleteAtt._clGuard) {
      var delOrig = window.deleteAtt;
      window.deleteAtt = function () {
        if (occupato() || window.in_asend === true || f._clAttesa) {
          alert('Sto ancora salvando la bozza o caricando un file: aspetta qualche secondo e riprova.');
          return;
        }
        /* v46 (Opus 17 #1): la conferma in vigore al clic (Duplica la sostituisce per sapere cosa viene tolto) vale
           anche quando, dopo la verifica dell'accesso, parte la cancellazione: prima una foto tolta tornava a Invia */
        var th = this, a = arguments, cf = window.confirm;
        clPing(function () {
          /* v47 (Opus 18 #2): durante la verifica dell'accesso pu\u00f2 essere partito un salvataggio automatico */
          if (occupato() || window.in_asend === true || f._clAttesa) {
            alert('Sto ancora salvando la bozza o caricando un file: aspetta qualche secondo e riprova.');
            return;
          }
          var prima = window.confirm;
          window.confirm = cf;
          try { delOrig.apply(th, a); } finally { window.confirm = prima; }
        });
      };
      window.deleteAtt._clGuard = true;
    }
    f.addEventListener('click', function (ev) {
      var b = ev.target;
      if (!b || b.type !== 'submit' || b._clOwn) return;
      /* v33: mentre un comando aspetta il salvataggio automatico, gli altri clic non accodano altro */
      if (f._clAttesa && !b._clDopo) { ev.preventDefault(); ev.stopImmediatePropagation(); return; }
      if (occupato()) {
        ev.preventDefault(); ev.stopImmediatePropagation();
        alert('Sto ancora caricando un file: aspetta qualche secondo e riprova.');
        return;
      }
      /* v32: un file scelto con "Sfoglia" parte con tutto il modulo: il totale si ricontrolla adesso, con il
         testo di adesso (prima solo quando si sceglieva il file) */
      if (b.id !== 'restore') {
        try {
          var tot = 0, testo = '';
          [].forEach.call(f.querySelectorAll('input[type="file"]'), function (i) { [].forEach.call(i.files || [], function (x) { tot += x.size; }); });
          if (tot > 0) {
            try { testo = window.CKEDITOR && CKEDITOR.instances.Text ? CKEDITOR.instances.Text.getData() : ((f.elements.Text || {}).value || ''); } catch (e) {}
            tot += new Blob([testo]).size + 20000;
            if (tot > MAXMB * 1024 * 1024) {
              ev.preventDefault(); ev.stopImmediatePropagation();
              alert('Il file scelto e il testo della voce insieme pesano ' + (tot / 1048576).toFixed(1).replace('.', ',') +
                    ' MB: il logbook accetta fino a ' + MAXMB + ' MB per volta.\nTogli il file (o riducilo) e riprova.');
              return;
            }
          }
        } catch (e) {}
      }
      /* v32: un salvataggio automatico della bozza ancora senza risposta: Invia aspetta la risposta (che porta il
         numero della bozza), altrimenti potevano restare una bozza in più o due voci */
      if (window.in_asend === true) {
        ev.preventDefault(); ev.stopImmediatePropagation();
        /* v33: un solo comando in attesa; finita l'attesa il clic ripassa da TUTTI i controlli qui sopra (caricamenti
           iniziati nel frattempo, 25 MB); se il server non risponde entro 30 secondi non si invia alla cieca */
        f._clAttesa = true;
        var n = 0, tm = setInterval(function () {
          if (window.in_asend === true && ++n < 150) return;
          clearInterval(tm);
          f._clAttesa = false;
          if (window.in_asend === true) {
            alert('Il salvataggio automatico della bozza non ha ancora avuto risposta dal server, quindi la voce non è stata inviata.\n' +
                  'Controlla la connessione e premi di nuovo il pulsante.');
            return;
          }
          b._clDopo = true; b.click(); b._clDopo = false;
        }, 200);
        return;
      }
      /* v39: Invia: prima si verifica che l'accesso sia ancora valido. Se è scaduto (o elogd è stato riavviato)
         ELOG rispondeva con la pagina di accesso e il testo appena scritto andava perso; ora resta qui. */
      if (((b.name === 'cmd' && /^(Invia|Submit|Anteprima|Preview|Carica|Upload)$/.test(b.value)) || /^delatt\d+$/.test(b.name || '')) && !b._clSessOk && window.fetch) {
        ev.preventDefault(); ev.stopImmediatePropagation();
        if (f._clSess) return;
        f._clSess = true;
        var vai = function () { f._clSess = false; document.documentElement.style.cursor = ''; b._clSessOk = true; b.click(); b._clSessOk = false; };
        /* v40: richiesta leggera (acmd=ClPing: "CLOK" o la pagina di accesso), che non cambia la vista preferita
           dell'elenco; entro 15 secondi; se la verifica non riesce la voce non parte e il testo resta qui */
        var fallita = function () {
          f._clSess = false; document.documentElement.style.cursor = '';
          alert('Non sono riuscito a verificare l\'accesso al logbook (connessione o server non disponibili): ' +
                'il comando NON è partito, il testo è ancora in questa pagina.\n\nRiprova tra poco premendo di nuovo il pulsante.');
        };
        var ctl = window.AbortController ? new AbortController() : null;
        var tmo = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
        document.documentElement.style.cursor = 'progress';
        fetch(location.pathname.replace(/[^\/]*$/, '') + '?acmd=ClPing', { credentials: 'same-origin', cache: 'no-store', signal: ctl ? ctl.signal : undefined })
          .then(esitoPing)
          .then(function (html) {
            clearTimeout(tmo);
            if (html === 'CLVIA') { f._clSess = false; document.documentElement.style.cursor = ''; avvisaVia('il comando NON \u00e8 partito'); return; }
            if (/name="upassword"|name=upassword/.test(html)) {
              f._clSess = false; document.documentElement.style.cursor = '';
              alert('L\'accesso al logbook è scaduto: il comando NON è partito, il testo è ancora in questa pagina.\n\n' +
                    'Apri il logbook in un\'altra scheda e accedi di nuovo, poi torna qui e premi di nuovo il pulsante.');
              return;
            }
            if (!/CLOK/.test(html)) { fallita(); return; }
            vai();
          }, function () { clearTimeout(tmo); fallita(); });
      }
    }, true);
  }
  /* il salvataggio automatico della bozza (ELOG lo fa da solo ogni tanto) aspetta la fine dei caricamenti:
     prima poteva salvare il segnaposto dell'immagine o una copia di Duplica a metà */
  function autosaveGuard() {
    if (typeof window.asend !== 'function' || window.asend._clGuard) return;
    var orig = window.asend, attesa = null;
    /* v30: un salvataggio parte solo quando il precedente ha avuto risposta (in_asend di dnd.js): il primo
       salvataggio di una voce nuova riceve il numero della bozza, e il secondo deve già averlo, altrimenti
       nascono due bozze. I salvataggi chiesti nel frattempo diventano uno solo. */
    var libero = function () { return !occupato() && window.in_asend !== true; };
    var parti = function () {
      /* i file scelti con "Sfoglia" e non ancora caricati non vanno nel salvataggio automatico (FormData salta i
         campi disattivati): partirebbero con ogni salvataggio, e con il testo potevano superare il limite */
      var f = document.forms.form1, spenti = [];
      try {
        [].forEach.call(f ? f.querySelectorAll('input[type="file"]') : [], function (i) { if (i.files && i.files.length && !i.disabled) { i.disabled = true; spenti.push(i); } });
        return orig();
      } finally { spenti.forEach(function (i) { i.disabled = false; }); }
    };
    var w = function () {
      /* v49 (Opus 21 #1): dopo Invia nessun salvataggio automatico: uno rinviato partiva dopo l'invio e rimetteva in
         bozza la voce appena inviata */
      if (window.submitted === true && !window._clSalvaManuale) return;
      /* v57: un modulo gi\u00e0 inviato (ripreso con Indietro) non salva mai da solo, solo con Salva */
      var fd = document.forms.form1;
      if (fd && fd._clDopoInvio && !window._clSalvaManuale) return;
      var man = window._clSalvaManuale === true;
      if (!libero()) {
        if (!attesa) attesa = setInterval(function () {
          if ((window.submitted === true || (fd && fd._clDopoInvio)) && !man) { clearInterval(attesa); attesa = null; return; }
          if (libero()) { clearInterval(attesa); attesa = null; parti(); }
        }, 300);
        return;
      }
      return parti();
    };
    w._clGuard = true;
    window.asend = w;
  }
  function attUrl(val) { return ATT.test(val) ? val.slice(0, 13) + '/' + val.slice(14) : val; }   // 261214_004545_nome -> 261214_004545/nome
  /* v26: lo stesso file può essere scritto "nome file.png", "nome+file.png" o "nome%20file.png": per confrontare si usa la forma decodificata */
  /* v93 (Codex 83 #1, #2): parametri e frammento ("?thumb=1", "#page=3") non fanno parte del nome del file; attCoda li rimette */
  function attCoda(val) { var m = /[?#].*$/.exec(String(val)); return m ? m[0] : ''; }
  function attKey(val) { var u = attUrl(String(val).replace(/[?#].*$/, '')); try { return decodeURIComponent(u.replace(/\+/g, ' ')); } catch (e) { return u; } }
  /* indirizzo da scrivere nel testo per un allegato appena caricato (il nome può contenere # o %) */
  function attHref(val) { return ATT.test(val) ? val.slice(0, 13) + '/' + encodeURIComponent(val.slice(14)) : val; }
  function dataToFile(uri, name) {
    var m = /^data:(image\/[a-z0-9.+-]+);base64,(.*)$/i.exec(uri);
    if (!m) return null;
    var bin = atob(m[2]), arr = new Uint8Array(bin.length), i;
    for (i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    var ext = m[1].split('/')[1].replace('jpeg', 'jpg').replace(/\+.*$/, '');
    return new File([arr], name + '.' + ext, { type: m[1] });
  }
  function stamp() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()); }

  /* 5) Un'immagine incollata (Ctrl+V) finiva scritta per intero dentro il testo della voce. Ora viene caricata
        come allegato e nel testo resta solo il suo indirizzo, come con il pulsante "Immagine". */
  function pasteImages(editor) {
    var conta = 0;
    editor.on('paste', function (evt) {
      var html = evt.data && evt.data.dataValue;
      if (!html || html.indexOf('data:image/') < 0) return;
      var box = document.createElement('div');
      box.innerHTML = html;
      var imgs = [].slice.call(box.querySelectorAll('img[src^="data:image/"]'));
      if (!imgs.length) return;
      evt.cancel();
      /* v38: nella modifica di più voci insieme gli allegati non si possono aggiungere */
      if (document.forms.form1 && document.forms.form1.elements.nsel) {
        alert('Nella modifica di più voci insieme non si possono aggiungere immagini o allegati: aggiungili modificando le voci una alla volta.');
        return;
      }
      /* v26: un segnaposto resta nel punto in cui si è incollato; l'immagine arriva lì anche se nel frattempo
         si continua a scrivere altrove */
      var tag = 'cl-incolla-' + Date.now() + '-' + (++conta);
      try { editor.insertHtml('<span id="' + tag + '" style="color:#a99e90">[caricamento immagine\u2026]</span>', 'unfiltered_html'); } catch (e) {}
      var k = 0, falliti = 0, avviso = null;
      try { if (editor.showNotification) avviso = editor.showNotification("Caricamento dell'immagine incollata\u2026", 'info', 120000); } catch (e) {}
      var fine = function () {
        try { if (avviso) avviso.hide(); } catch (e) {}
        var resto = box.innerHTML.replace(/\s|&nbsp;/g, '') ? box.innerHTML : '';
        var doc = editor.document && editor.document.$, segno = doc && doc.getElementById(tag);
        if (segno) {
          /* v28: il punto in cui si sta scrivendo viene ricordato e rimesso dopo l'inserimento */
          var bm = null;
          try { if (editor.focusManager.hasFocus) bm = editor.getSelection().createBookmarks(true); } catch (e) { bm = null; }
          var r = editor.createRange(), el = new CKEDITOR.dom.element(segno);
          r.setStartBefore(el); r.setEndAfter(el);
          editor.getSelection().selectRanges([r]);
          editor.insertHtml(resto || ' ');
          try { if (bm) editor.getSelection().selectBookmarks(bm); } catch (e) {}
        } else if (resto) {
          /* il segnaposto è stato cancellato mentre l'immagine si caricava: nel testo non si rimette nulla */
          try { if (editor.showNotification) editor.showNotification("L'immagine incollata \u00e8 stata aggiunta agli allegati, sotto il testo.", 'info', 6000); } catch (e) {}
        }
        /* la bozza salvata nel frattempo può non avere ancora l'immagine: se ne chiede un altro salvataggio */
        try { if (window.mod) window.mod(); } catch (e) {}
        if (falliti) alert("Non sono riuscito a caricare l'immagine incollata" + (falliti > 1 ? ' (' + falliti + ' immagini)' : '') +
                           ". Riprova, oppure usa il pulsante Immagine della barra.");
      };
      var next = function () {
        if (k >= imgs.length) { fine(); return; }
        var img = imgs[k++], file = dataToFile(img.getAttribute('src'), 'incollata-' + stamp() + (imgs.length > 1 ? '-' + k : ''));
        var bad = function () { falliti++; if (img.parentNode) img.parentNode.removeChild(img); next(); };
        if (!file) { bad(); return; }
        clUpload(file).then(function (val) {
          img.setAttribute('src', attHref(val));
          img.removeAttribute('data-cke-saved-src');
          next();
        }, bad);
      };
      next();
    }, null, null, 1);
  }

  /* v109 (giro 98): file trascinati nel testo. Prima lo faceva il componente "dndfiles" di ELOG: spostando una parola
     toglieva dal modulo la riga degli allegati (i file caricati dopo non entravano nella voce), una foto veniva caricata
     due volte e dopo "Sorgente" non funzionava piu'. Ora ogni file si carica una volta, con il suo nome, nel punto in
     cui lo si lascia; "dndfiles" non fa piu' niente. */
  function trascina(editor) {
    var preso = false, conta = 0;
    var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
    /* il cursore va dopo cio' che e' selezionato: una foto appena inserita resta selezionata e veniva sostituita */
    function dopoSelezione() {
      try { var x = editor.getSelection().getRanges()[0]; if (x && !x.collapsed) { x.collapse(false); x.select(); } } catch (e) {}
    }
    /* modo (v120, solo per le immagini): "testo", "allegato" (un rimando nel testo) o "entrambi" */
    function carica(files, range, modo) {
      if (document.forms.form1 && document.forms.form1.elements.nsel) {
        alert('Nella modifica di pi\u00f9 voci insieme non si possono aggiungere immagini o allegati: aggiungili modificando le voci una alla volta.');
        return;
      }
      var tag = 'cl-trascina-' + Date.now() + '-' + (++conta), html = [], falliti = [], k = 0, avviso = null;
      try { editor.focus(); if (range) range.select(); } catch (e) {}
      dopoSelezione();
      try { editor.insertHtml('<span id="' + tag + '" style="color:#a99e90">[caricamento\u2026]</span>', 'unfiltered_html'); } catch (e) {}
      try { if (editor.showNotification) avviso = editor.showNotification('Caricamento dei file\u2026', 'info', 120000); } catch (e) {}
      function fine() {
        try { if (avviso) avviso.hide(); } catch (e) {}
        var doc = editor.document && editor.document.$, segno = doc && doc.getElementById(tag);
        if (segno) {
          var bm = null;
          /* il punto in cui nel frattempo si sta scrivendo resta dov'e' */
          try { if (editor.focusManager.hasFocus && !segno.contains(doc.getSelection().anchorNode)) bm = editor.getSelection().createBookmarks(true); } catch (e) { bm = null; }
          var r = editor.createRange(), el = new CKEDITOR.dom.element(segno);
          r.setStartBefore(el); r.setEndAfter(el);
          editor.getSelection().selectRanges([r]);
          editor.insertHtml((html.join(' ') || ' ') + (/<\/a>$/.test(html[html.length - 1] || '') ? '&nbsp;' : ''));   /* chi continua a scrivere non finisce dentro il collegamento */
          if (!bm) dopoSelezione();
          try { if (bm) editor.getSelection().selectBookmarks(bm); } catch (e) {}
        } else if (html.length) {
          try { if (editor.showNotification) editor.showNotification('I file sono stati aggiunti agli allegati, sotto il testo.', 'info', 6000); } catch (e) {}
        }
        try { if (window.mod) window.mod(); } catch (e) {}
        if (falliti.length) alert('Non sono riuscito a caricare: ' + falliti.join(', ') + '. Riprova, oppure usa il riquadro degli allegati sotto il testo.');
      }
      (function next() {
        if (k >= files.length) { fine(); return; }
        var file = files[k++];
        clUpload(file).then(function (val) {
          var nome = ATT.test(val) ? val.slice(14) : val;
          var foto = /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(nome);
          if (foto && modo !== 'allegato') html.push('<img src="' + esc(attHref(val)) + '" alt="' + esc(nome) + '">');
          if (!foto || modo === 'allegato' || modo === 'entrambi') html.push('<a href="' + esc(attHref(val)) + '">' + esc(nome) + '</a>');
          next();
        }, function (e) { if (!(e && e.detto)) falliti.push(file.name || 'file'); next(); });
      })();
    }
    function chiedi(files, range) { if (window.crystalabChiedi) window.crystalabChiedi(files, function (m) { carica(files, range, m); }); else carica(files, range); }
    /* l'evento dell'editor conosce il punto in cui si lascia il file; annullandolo, l'editor non carica una seconda copia
       della foto e non avvisa che il formato non e' supportato */
    editor.on('drop', function (evt) {
      var dt = evt.data && evt.data.dataTransfer, n = 0, files = [], i;
      try { n = dt ? dt.getFilesCount() : 0; } catch (e) {}
      if (!n) return;
      /* un'immagine della voce spostata nel testo: ci pensa l'editor */
      try { if (dt.getTransferType(editor) === CKEDITOR.DATA_TRANSFER_INTERNAL) { preso = true; return; } } catch (e) {}
      for (i = 0; i < n; i++) { var f = dt.getFile(i); if (f) files.push(f); }
      if (!files.length) return;
      preso = true; evt.cancel();
      var range = evt.data.dropRange;
      setTimeout(function () { chiedi(files, range); }, 0);
    }, null, null, 2);      /* 2: i dati del trascinamento li mette l'editor con priorita' 1 */
    function lega() {
      var doc = editor.document && editor.document.$;
      /* il segno sta sul contenuto: setData riscrive lo stesso documento, che perde gli ascoltatori */
      if (!doc || !doc.documentElement || doc.documentElement._clTrascina) return;
      doc.documentElement._clTrascina = true;
      var html = doc.documentElement, conFile = function (e) { return e.dataTransfer && [].indexOf.call(e.dataTransfer.types || [], 'Files') >= 0; };
      doc.addEventListener('dragover', function (e) { if (conFile(e)) { e.preventDefault(); html.style.boxShadow = 'inset 0 0 10px 1px #999998'; } });
      doc.addEventListener('dragleave', function (e) { if (!e.relatedTarget) html.style.boxShadow = ''; });
      doc.addEventListener('drop', function (e) {
        html.style.boxShadow = '';
        preso = false;            /* fase di cattura: prima dell'editor, che puo' fermare l'evento */
        if (!conFile(e)) return;
        e.preventDefault();
        var files = [].slice.call(e.dataTransfer.files || []);
        /* se l'editor non ha riconosciuto il punto, i file si caricano comunque (dove si stava scrivendo) */
        var daPagina = [].indexOf.call(e.dataTransfer.types || [], 'text/html') >= 0;
        setTimeout(function () { if (!preso && files.length && !daPagina) chiedi(files, null); }, 0);
      }, true);
    }
    lega();
    editor.on('contentDom', lega);      /* dopo Sorgente, Ripristina o Duplica il documento e' nuovo */
    editor._clCarica = carica;          /* la usa il pulsante della fotocamera (telefono) */
  }
  /* un testo trascinato sul riquadro degli allegati non e' un file: dnd.js toglieva la riga degli allegati */
  (function () {
    var u = window.upload;
    if (typeof u !== 'function' || u._clVuoto) return;
    window.upload = function (files) { if (!files || !files.length) return; return u.apply(this, arguments); };
    window.upload._clVuoto = true;
  })();
  /* i componenti dell'editor cambiano indirizzo: il vecchio "dndfiles" non resta nella memoria del browser */
  try { if (window.CKEDITOR && CKEDITOR.timestamp) CKEDITOR.timestamp = 'EL10-122'; } catch (e) {}

  var DUP = 'crystalab-duplica', dupSaved = null;
  /* v28: lo stato non viene più tolto da una pagina qualunque, solo da un modulo che lo usa */
  try { dupSaved = JSON.parse(sessionStorage.getItem(DUP) || 'null'); } catch (e) {}
  /* una copia salvata come bozza a copia dei file non finita: lo stato resta legato a quella bozza */
  var DUPB = 'crystalab-duplica-bozze';
  function leggiDupB() { try { return JSON.parse(localStorage.getItem(DUPB) || '{}') || {}; } catch (e) { return {}; } }
  function scriviDupB(m) { try { var k, now = Date.now(); for (k in m) if (!m[k] || now - m[k].t > 30 * 24 * 3600 * 1000) delete m[k]; localStorage.setItem(DUPB, JSON.stringify(m)); } catch (e) {} }
  /* 6) Duplica: ELOG non dà alla copia nessun allegato, e le immagini e i file nel testo puntano a quelli della
        voce originale (cancellata quella, si rompono).
     v26: i file dell'originale - quelli nel testo E quelli allegati sotto la voce - vengono copiati nella nuova
     voce alla PRIMA modifica (o al più tardi a Invia), così anche la bozza salvata li ha già suoi. Finché la
     copia non è avvenuta lo stato passa da una pagina alla successiva (Anteprima, Carica). */
  function duplicateFiles(editor) {
    var f = document.forms.form1;
    if (!f || !f.elements.Subject) return;
    var lb = location.pathname.split('/')[1] || '';
    var nuovo = /[?&]cmd=Duplica(&|$)/.test(location.search);
    var st = null;
    if (nuovo) {
      var mm = /\/(\d+)$/.exec(location.pathname);
      st = { lb: lb, t: Date.now(), src: mm ? mm[1] : '', extra: null, fatto: false, map: {} };
    } else if (dupSaved && dupSaved.lb === lb && !/[?&]cmd=/.test(location.search) && Date.now() - dupSaved.t < 2 * 3600 * 1000) {
      st = dupSaved;
    } else {
      var mb = /\/(\d+)$/.exec(location.pathname);
      if (mb && /[?&]cmd=(Modifica|Edit)(&|$)/.test(location.search)) {
        var rb = leggiDupB()[lb + '/' + mb[1]];
        /* v47: un numero riusato da una voce diversa non riprende la copia di un'altra voce.
           v48 (Opus 19 #1): \u00e8 la stessa voce se l'oggetto salvato \u00e8 uno di quelli scritti in quella pagina, oppure se
           tra i suoi allegati c'\u00e8 un file gi\u00e0 copiato da Duplica (prima contava solo l'oggetto alla chiusura) */
        var stessaVoce = function (r) {
          var cur = String(f.elements.Subject.value), subjs = (r.subjs || []).slice(), k;
          if (typeof r.subj === 'string') subjs.push(r.subj);
          if (!subjs.length || subjs.indexOf(cur) >= 0) return true;
          var own = [].map.call(f.querySelectorAll("input[name^='attachment']"), function (i) { return attUrl(String(i.value)); });   /* v57 (Codex 43 #3) */
          for (k in (r.map || {})) if (own.indexOf(attKey(r.map[k])) >= 0) return true;
          return false;
        };
        if (rb && !stessaVoce(rb)) {
          try { var mx = leggiDupB(); delete mx[lb + '/' + mb[1]]; scriviDupB(mx); } catch (x) {}
          rb = null;
        }
        if (rb) st = rb;                                 // v32: anche a copia finita, per la mappa
      }
    }
    try { sessionStorage.removeItem(DUP); } catch (e) {}
    if (!st) return;
    st.map = st.map || {};
    /* v48: gli oggetti scritti in questa pagina (uno di questi \u00e8 quello che il salvataggio automatico ha salvato) */
    st.subjs = st.subjs || [];
    var ricordaOggetto = function () {
      try {
        var v = String(f.elements.Subject.value);
        if (st.subjs.indexOf(v) < 0) { st.subjs.push(v); if (st.subjs.length > 40) st.subjs.shift(); }
      } catch (x) {}
    };
    ricordaOggetto();
    try { f.elements.Subject.addEventListener('input', ricordaOggetto); f.elements.Subject.addEventListener('change', ricordaOggetto); } catch (x) {}
    st.forza = false;                                   // "invia lo stesso" vale solo per l'invio di questa pagina
    /* v30: lo stato resta finché la voce non risulta davvero salvata (vedi dimenticaDopoInvio): prima veniva tolto
       appena ELOG disattivava Invia, cioè anche quando l'invio poi non riusciva */
    window.addEventListener('pagehide', function () {
      var e = f.elements.edit_id, bid = (e && e.value && e.value !== '0') ? String(e.value) : '';
      /* v47 (Opus 18 #1): la voce viene eliminata dal modulo (Elimina): il suo numero torner\u00e0 libero per una voce
         nuova, quindi lo stato della copia non va conservato (prima veniva riscritto proprio ora) */
      if (f.elements.jcmd && f.elements.jcmd.value === 'XDelete') {
        try { sessionStorage.removeItem(DUP); } catch (x) {}
        if (bid) eliminazioneInAttesa(lb, [bid]);     /* v65: tolto solo se la voce sparisce davvero */
        return;
      }
      st.t = Date.now();
      try { st.subj = f.elements.Subject ? String(f.elements.Subject.value) : ''; } catch (x) {}
      /* v32: si conserva anche a copia finita: dopo Anteprima, Carica o riaprendo la bozza la mappa serve ancora
         (Ripristina rimette gli indirizzi dell'originale); si toglie quando la voce risulta salvata */
      try { sessionStorage.setItem(DUP, JSON.stringify(st)); } catch (x) {}
      if (bid) { var m = leggiDupB(); m[lb + '/' + bid] = st; scriviDupB(m); }
    });
    /* v30: Ripristina (o un testo incollato dall'originale) rimette nel testo gli indirizzi dei file della voce di
       partenza: quelli già copiati si sostituiscono con le copie, senza caricarli di nuovo */
    /* v32: una copia ricordata vale solo se quel file è ancora tra gli allegati della nuova voce (tolto, o non
       salvato nella bozza, il file va copiato di nuovo) */
    /* v57 (Codex 43 #3): un nome come "test%20quarzo.csv" non va decodificato (\u00e8 il nome vero del file) */
    var miei = function () { return [].map.call(f.querySelectorAll("input[name^='attachment']"), function (i) { return attUrl(String(i.value)); }); };
    var valide = function () {
      var own = miei(), k;
      for (k in st.map) if (own.indexOf(attKey(st.map[k])) < 0) delete st.map[k];
    };
    var rimappa = function () {
      valide();
      return new Promise(function (resolve) {
        var box = document.createElement('div'), cambiato = false;
        box.innerHTML = editor.getData();
        [].forEach.call(box.querySelectorAll('img[src], a[href]'), function (el) {
          var at = el.tagName === 'IMG' ? 'src' : 'href', v = el.getAttribute(at) || '';
          if (ATT.test(v) && st.map[attKey(v)]) { el.setAttribute(at, st.map[attKey(v)] + attCoda(v)); cambiato = true; }
        });
        if (cambiato) editor.setData(box.innerHTML, function () { editor.updateElement(); resolve(); }); else resolve();
      });
    };
    var rb = document.getElementById('restore');
    if (rb) rb.addEventListener('click', function () { setTimeout(function () { rimappa(); }, 300); });
    /* v33: un allegato tolto con il cestino di ELOG non va ricopiato */
    var registraTolto = function (idx) {
      try {
        var inp = f.elements['attachment' + idx], v = inp ? attUrl(String(inp.value)) : '', k;   /* v57: nome del file, non indirizzo */
        if (!v) return;
        var chiave = v;
        for (k in st.map) if (attKey(st.map[k]) === v) chiave = k;
        if (st.tolti.indexOf(chiave) < 0) st.tolti.push(chiave);
        st.t = Date.now();
        sessionStorage.setItem(DUP, JSON.stringify(st));
        var e = f.elements.edit_id, bid = (e && e.value && e.value !== '0') ? String(e.value) : '';
        if (bid) { var mm2 = leggiDupB(); mm2[lb + '/' + bid] = st; scriviDupB(mm2); }
      } catch (x) {}
    };
    if (typeof window.deleteAtt === 'function' && !window.deleteAtt._clDup) {
      var origDel = window.deleteAtt;
      /* v36: si registra solo se la conferma di ELOG ("Sei sicuro...?") risponde di sì */
      window.deleteAtt = function (idx) {
        var self = this, args = arguments, oc = window.confirm;
        window.confirm = function (m) { var ok = oc.call(window, m); if (ok) registraTolto(idx); return ok; };
        try { return origDel.apply(self, args); } finally { window.confirm = oc; }
      };
      window.deleteAtt._clDup = true;
    }
    /* v36: gli allegati senza anteprima hanno un pulsante "Elimina" (delattN) invece del cestino */
    f.addEventListener('click', function (ev) {
      var b = ev.target, m = b && b.name && /^delatt(\d+)$/.exec(b.name);
      if (m) registraTolto(m[1]);
    }, true);
    /* allegati della voce originale (anche quelli non citati nel testo) */
    /* v28: se la voce originale non si riesce a leggere (rete, accesso scaduto, voce cancellata) NON si conclude
       che non avesse allegati: risolve false, e a Invia si chiede cosa fare */
    /* v33: st.orig = TUTTI gli allegati dell'originale (non si accorcia mai); st.tolti = quelli che l'utente ha
       tolto apposta dalla copia. Prima l'elenco si accorciava dopo ogni copia, e un file copiato ma non arrivato
       nella bozza salvata veniva dimenticato. */
    st.tolti = st.tolti || [];
    if (!st.orig && st.extra) st.orig = st.extra.slice();
    var leggiOriginale = function () {
      if (st.orig) return Promise.resolve(true);
      if (!st.src) { st.orig = []; st.extra = []; return Promise.resolve(true); }
      return fetch('/' + lb + '/' + st.src, { credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        return r.text();
      }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html'), list = [];
        if (!doc.querySelector('td.attribname')) throw new Error('voce non leggibile');
        [].forEach.call(doc.querySelectorAll('td.attribvalue a[href], td.attachmentframe a[href]'), function (a) {
          /* v89 (Codex 79 #1): un indirizzo che comincia gi\u00e0 con il prefisso dell'allegato resta com'\u00e8 (se il nome del file
             comincia a sua volta con una data, il prefisso veniva preso per il nome del logbook e tolto) */
          var h0 = (a.getAttribute('href') || '').split('?')[0];
          var v = /^\d{6}_\d{6}[\/_]/.test(h0) ? h0 : h0.replace(/^(\.\.\/)?[^\/]*\/(?=\d{6}_\d{6}[\/_])/, '');
          if (ATT.test(v) && list.indexOf(attKey(v)) < 0) list.push(attKey(v));
        });
        st.extra = list;
        st.orig = list.slice();
        return true;
      }).catch(function () { return false; });
    };
    var ORIG_KO = "l'elenco degli allegati della voce originale (non riesco a leggerla)";
    var daCopiare = function () {
      valide();
      var own = miei();
      var box = document.createElement('div'), list = [];
      box.innerHTML = editor.getData();                    // vale anche in modalità Sorgente
      var add = function (key, forma) {
        if (own.indexOf(key) >= 0 || st.map[key]) return;
        var rec = null;
        list.forEach(function (x) { if (x.key === key) rec = x; });
        if (!rec) { rec = { key: key, forms: [] }; list.push(rec); }
        if (forma && rec.forms.indexOf(forma) < 0) rec.forms.push(forma);
      };
      [].forEach.call(box.querySelectorAll('img[src], a[href]'), function (el) {
        var v = el.getAttribute(el.tagName === 'IMG' ? 'src' : 'href') || '';
        if (ATT.test(v)) add(attKey(v), v);
      });
      (st.orig || st.extra || []).forEach(function (key) { if (st.tolti.indexOf(key) < 0) add(key, null); });
      return list;
    };
    var inCopia = null;
    /* copia i file mancanti; risolve con l'elenco dei nomi non copiati */
    var copia = function () {
      if (inCopia) return inCopia;
      occupati++;
      inCopia = leggiOriginale().then(function (letta) {
        if (!letta) return [ORIG_KO];
        var list = daCopiare(), map = st.map, falliti = [], k = 0;
        if (!list.length) { st.fatto = true; return falliti; }
        return new Promise(function (resolve) {
          var finish = function () {
            /* v28: gli indirizzi si cambiano sugli attributi src/href, comunque siano scritti nel testo */
            var box = document.createElement('div'), cambiato = false;
            box.innerHTML = editor.getData();
            [].forEach.call(box.querySelectorAll('img[src], a[href]'), function (el) {
              var at = el.tagName === 'IMG' ? 'src' : 'href', v = el.getAttribute(at) || '';
              if (!ATT.test(v)) return;
              var nuovo = map[attKey(v)];
              if (nuovo) { el.setAttribute(at, nuovo + attCoda(v)); cambiato = true; }
            });
            st.extra = (st.extra || []).filter(function (key) { return !map[key]; });
            var end = function () { if (!falliti.length) st.fatto = true; try { if (window.mod) window.mod(); } catch (e) {} resolve(falliti); };
            if (cambiato) editor.setData(box.innerHTML, function () { editor.updateElement(); end(); }); else end();
          };
          var next = function () {
            if (k >= list.length) { finish(); return; }
            var rec = list[k++], name = rec.key.slice(14);
            /* l'indirizzo da cui leggere il file: la forma scritta nel testo, altrimenti quella ricostruita */
            var da = rec.forms[0] ? attUrl(rec.forms[0].replace(/[?#].*$/, '')) : rec.key.slice(0, 14) + encodeURIComponent(name);
            fetch(da, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('404'); return r.blob(); })
              .then(function (blob) { return clUpload(new File([blob], name, { type: blob.type }), name); })
              .then(function (val) { map[rec.key] = attHref(val); next(); }, function () { falliti.push(name); next(); });
          };
          next();
        });
      }).then(function (falliti) { inCopia = null; occupati--; return falliti; }, function () { inCopia = null; occupati--; return ['?']; });
      return inCopia;
    };
    /* alla prima modifica (testo o campi) la copia parte da sola */
    var avviata = false;
    var prima = function () { if (avviata || st.fatto) return; avviata = true; copia(); };
    editor.on('change', prima);
    f.addEventListener('change', prima);
    /* v96 (Codex 88 #2): il permesso dato a copia finita vale per quell'invio: se non parte (accesso non verificato, campo
       mancante) e si preme di nuovo Invia, il controllo delle copie si rif\u00e0, e cos\u00ec la domanda sui file mancanti */
    window.addEventListener('click', function (ev) {
      var b = ev.target;
      if (ev.isTrusted && b && b.form === f && b.type === 'submit') azzeraDup(b);
    }, true);
    f._clAzzeraDup = function (b) { b._clDupOk = false; st.forza = false; };
    function azzeraDup(b) { f._clAzzeraDup(b); }
    /* a Invia si controlla comunque di nuovo, ogni volta */
    f.addEventListener('click', function (ev) {
      var b = ev.target;
      if (!b || b.type !== 'submit' || b.name !== 'cmd' || !/^(Invia|Submit)$/.test(b.value) || b._clOwn) return;
      if (b._clDupOk) { b._clDupOk = false; return; }
      ev.preventDefault(); ev.stopImmediatePropagation();
      /* v40: finita la copia, il clic ripassa dai controlli generali (salvataggio automatico in corso, accesso) */
      var vai = function () { b._clDupOk = true; b.click(); };
      rimappa().then(function () {
        if (st.fatto && !daCopiare().length) { vai(); return; }
        copia().then(function (falliti) {
          if (falliti.length) {
            /* la voce non parte da sola: si può riprovare, oppure inviarla sapendo cosa manca */
            if (!confirm('Non sono riuscito a copiare nella nuova voce: ' + falliti.join(', ') + '.\n\n' +
                         'OK = invia lo stesso, senza quei file\nAnnulla = resta qui (puoi riprovare premendo di nuovo Invia)')) return;
            /* v30: non si segna "fatto": se l'invio non riesce, riaprendo la bozza si può ancora riprovare */
            st.forza = true;
          }
          vai();
        });
      });
    }, true);
  }

  /* v30: il comando Salva dell'editor (Ctrl+S) di load-ckeditor.js chiamava chkform() senza il pulsante: si
     fermava con un errore e saltava i controlli del tema (caricamenti in corso, Duplica). Ora preme Invia. */
  function salvaComeInvia(ed) {
    /* v31: load-ckeditor.js sostituisce la funzione exec sullo stesso comando quando l'editor è pronto: si
       rimette la nostra, e si controlla la funzione, non l'oggetto */
    var mio = function () {
      var b = [].filter.call(document.querySelectorAll('input[type="submit"][name="cmd"]'), function (x) { return /^(Invia|Submit)$/.test(x.value) && !x.disabled; })[0];
      if (b) { if (b.form && b.form._clAzzeraDup) b.form._clAzzeraDup(b); b.click(); }   /* v96: come un clic nuovo */
      return true;
    };
    var metti = function () {
      try {
        var c = ed.getCommand('save');
        if (c) { if (c.exec !== mio) c.exec = mio; }
        else ed.addCommand('save', { modes: { wysiwyg: 1, source: 1 }, readOnly: 1, canUndo: false, exec: mio });
      } catch (e) {}
    };
    metti(); setTimeout(metti, 0); setTimeout(metti, 1000); setTimeout(metti, 3000);
    try { ed.on('instanceReady', function () { setTimeout(metti, 0); }); } catch (e) {}
  }
  function editorHooks() {
    if (!window.CKEDITOR) return;
    var hook = function (ed) { if (ed && ed.name === 'Text') salvaComeInvia(ed); if (ed && ed.name === 'Text' && !ed._clV23) { ed._clV23 = true; try { codaUpload(); } catch (e) {} try { autosaveGuard(); } catch (e) {} try { uploadGuard(); } catch (e) {} try { pasteImages(ed); } catch (e) {} try { trascina(ed); } catch (e) {} try { duplicateFiles(ed); } catch (e) {} } };
    CKEDITOR.on('instanceReady', function (ev) { hook(ev.editor); });
    if (CKEDITOR.instances && CKEDITOR.instances.Text && CKEDITOR.instances.Text.status === 'ready') hook(CKEDITOR.instances.Text);
  }

  /* 3) Importazione CSV: un file esportato da ELOG comincia con le colonne "ID messaggio" e "Data", che
        nell'importazione non esistono: tutti i campi slittavano di due posti. Se il file è di quel tipo le due
        colonne vengono tolte prima dell'invio (non con "Deduci gli attributi dal file CSV"). */
  /* v30: ogni riga ricorda il numero di riga del file in cui comincia (row.line), come nei messaggi di elogd;
     le righe vuote non contano come voci */
  function parseCsv(t, sep) {
    var rows = [], row = [], cur = '', q = false, i, c, line = 1, start = 1;
    var chiudi = function () { row.push(cur); if (!(row.length === 1 && /^\s*$/.test(row[0]))) { row.line = start; rows.push(row); } row = []; cur = ''; };
    for (i = 0; i < t.length; i++) {
      c = t.charAt(i);
      if (c === '\n') line++;
      if (q) { if (c === '"') { if (t.charAt(i + 1) === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"') q = true;
      else if (c === sep) { row.push(cur); cur = ''; }
      else if (c === '\n') { chiudi(); start = line; }
      else if (c !== '\r') cur += c;
    }
    if (cur !== '' || row.length) chiudi();
    return rows;
  }
  var NON_ATTR = /^(mode|attach|printable|reverse|all|npp|ma|da|ya|ha|na|ca|last|mb|db|yb|hb|nb|cb|subtext|sall|casesensitive|cmd|unm|upwd|jcmd|smcmd|cl_.*|crystalab_.*)?$/;   /* v97 (Codex 89 #1): i campi di servizio (cl_attform) non sono attributi: i CSV esportati venivano rifiutati */
  /* v27: elogd (fix8) importa da solo i file esportati da ELOG - riconosce "ID messaggio", "Data" e "Text",
     mantiene la data, il testo intero e la formattazione HTML. Qui restano solo i controlli e gli avvisi. */
  var MAXTESTO = 249000;                                 // v32: testo di una voce (elogd controlla il totale esatto)
  var MAXCAMPO = 1499;                                   // v32: ogni altro campo, come elogd
  function bytes(s) { try { return new Blob([s]).size; } catch (e) { return String(s).length * 2; } }
  function soloTesto(html) {
    if (!/<[a-z!\/][^>]*>/i.test(html)) return html;
    var d = new DOMParser().parseFromString(String(html).replace(/<\s*br\s*\/?>/gi, '\n').replace(/<\/(p|div|h[1-6]|li|tr)>/gi, '\n'), 'text/html').body;
    return (d.textContent || '').replace(/\u00a0/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  var CSVKEY = 'crystalab-csv-anteprima';
  /* pagina di anteprima dell'importazione: "Importa CSV" richiedeva di scegliere di nuovo il file. Se il file è
     quello appena visto in anteprima (ricordato in questa scheda) viene inviato direttamente. */
  /* v36: ruota/ingrandisci (im.js) usano una sola richiesta condivisa: due operazioni ravvicinate su immagini
     diverse si scambiavano i riferimenti. Qui partono una alla volta. */
  function imUnoAllaVolta() {
    if (typeof window.im !== 'function' || window.im._clCoda) return;
    var orig = window.im, attesa = [], occ = false;
    var prossima = function () {
      if (!attesa.length) { occ = false; return; }
      var a = attesa.shift();
      occ = true;
      orig.apply(window, a);
      var r = window.imReq, n = 0;
      var tm = setInterval(function () {
        if ((r && r.readyState === 4) || ++n > 600) { clearInterval(tm); setTimeout(prossima, 50); }
      }, 100);
    };
    window.im = function () {
      attesa.push([].slice.call(arguments));
      if (!occ) prossima();
    };
    window.im._clCoda = true;
  }
  /* v36: l'anteprima dell'importazione XML chiedeva di scegliere di nuovo il file per importarlo: come per il CSV,
     il file visto in anteprima viene ricordato in questa scheda e reinviato */
  var XMLKEY = 'crystalab-xml-anteprima';
  function xmlPreview() {
    var f = document.forms[0];
    if (!f || !window.fetch || !window.FormData) return;
    var inp = f.elements.xmlfile;
    if (!inp) return;
    if (inp.type === 'file') {
      /* v37: l'invio aspetta la lettura del file (prima la pagina poteva cambiare prima che fosse ricordato) */
      var pronto = false;
      inp.addEventListener('change', function () { pronto = false; });
      window.addEventListener('pageshow', function (e) { if (e.persisted) pronto = false; });
      f.addEventListener('submit', function (ev) {
        if (pronto) return;
        var s = ev.submitter, file = inp.files && inp.files[0];
        try { sessionStorage.removeItem(XMLKEY); } catch (e) {}
        if (!file || !f.elements.preview || !f.elements.preview.checked) return;
        if (s && s.name === 'cmd' && /^(Annulla|Cancel)$/i.test(s.value)) return;
        if (file.size > 1500000) {
          alert('Il file è troppo grande per essere ricordato dopo l\'anteprima: per importarlo, dalla pagina di anteprima dovrai sceglierlo di nuovo.');
          return;
        }
        ev.preventDefault(); ev.stopImmediatePropagation();
        /* v58 (Codex 44 #1): "pronto" vale solo per questo reinvio (prima restava vero: tornando indietro e scegliendo
           un altro file con lo stesso nome, l'anteprima mostrava il nuovo e l'importazione mandava il vecchio) */
        var vai = function () { pronto = true; try { if (s && s.click) s.click(); else f.submit(); } finally { pronto = false; } };
        var rd = new FileReader();
        rd.onload = function () {
          try { sessionStorage.setItem(XMLKEY, JSON.stringify({ lb: location.pathname.split('/')[1] || '', nome: file.name, testo: rd.result, t: Date.now() })); }
          catch (e) { alert('Non riesco a ricordare il file: dopo l\'anteprima dovrai sceglierlo di nuovo per importarlo.'); }
          vai();
        };
        rd.onerror = vai;
        rd.readAsText(file);
      }, true);
      return;
    }
    if (inp.type !== 'hidden') return;
    var rec = null;
    try { rec = JSON.parse(sessionStorage.getItem(XMLKEY) || 'null'); } catch (e) {}
    var lb = location.pathname.split('/')[1] || '';
    if (!rec || rec.lb !== lb || rec.nome !== inp.value || Date.now() - rec.t > 3600 * 1000) return;
    var occupatoX = false;
    f.addEventListener('submit', function (ev) {
      var s = ev.submitter;
      if (!s || s.name !== 'cmd' || /^(Annulla|Cancel)$/i.test(s.value)) return;
      ev.preventDefault(); ev.stopImmediatePropagation();
      if (occupatoX) return;
      occupatoX = true;
      var fd = new FormData();
      fd.append('cmd', 'Importa');
      ['keep', 'head'].forEach(function (k) { var e = f.elements[k]; if (e && e.value) fd.append(k, e.value); });
      fd.append('xmlfile', new File([rec.testo], rec.nome, { type: 'text/xml' }), rec.nome);
      fetch(location.pathname, { method: 'POST', body: fd, credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (html) {
        try { sessionStorage.removeItem(XMLKEY); } catch (e) {}
        document.open(); document.write(html); document.close();
      }).catch(function () { occupatoX = false; alert('Importazione non riuscita: riprova scegliendo di nuovo il file.'); });
    }, true);
  }
  function csvPreview() {
    var f = document.forms[0], nome = f && f.elements.csvfile;
    if (!nome || nome.type !== 'hidden' || !window.fetch || !window.FormData) return;
    var rec = null;
    try { rec = JSON.parse(sessionStorage.getItem(CSVKEY) || 'null'); } catch (e) {}
    var lb = location.pathname.split('/')[1] || '';
    if (!rec || rec.lb !== lb || rec.nome !== nome.value || Date.now() - rec.t > 3600 * 1000) return;
    var occupato = false;
    f.addEventListener('submit', function (ev) {
      var s = ev.submitter;
      if (!s || s.name !== 'cmd' || /^(Annulla|Cancel)$/i.test(s.value)) return;
      ev.preventDefault(); ev.stopImmediatePropagation();
      if (occupato) return;
      occupato = true;
      var fd = new FormData();
      fd.append('cmd', 'Importa');
      ['sep', 'head', 'notignore', 'filltext'].forEach(function (k) { var e = f.elements[k]; if (e && e.value) fd.append(k, e.value); });
      fd.append('csvfile', new File([rec.testo], rec.nome, { type: 'text/csv' }), rec.nome);
      fetch(location.pathname, { method: 'POST', body: fd, credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (html) {
        try { sessionStorage.removeItem(CSVKEY); } catch (e) {}
        document.open(); document.write(html); document.close();
      }).catch(function () { occupato = false; alert('Importazione non riuscita: riprova scegliendo di nuovo il file.'); location.href = location.pathname + '?cmd=Importa+CSV'; });
    }, true);
  }

  function csvImport() {
    var f = document.forms[0], inp = f && f.elements.csvfile;
    if (!inp || inp.type !== 'file' || !window.FileReader || !window.DataTransfer) return;
    var note = document.createElement('div');
    note.className = 'cl-csv-note';
    inp.parentNode.appendChild(note);
    var schema = null, orig = null, pronto = false, occupato = false;
    /* i campi di questo logbook, nell'ordine in cui l'importazione li riempie: si leggono dal modulo Cerca.
       v26: "Importa" aspetta che questa lettura sia finita. */
    var schemaP = fetch(location.pathname + '?cmd=Cerca', { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html'), frm = doc.forms.form1 || doc.forms[0], names = [];
      if (!frm) return;
      [].forEach.call(frm.elements, function (e) { if (e.name && !NON_ATTR.test(e.name) && names.indexOf(e.name) < 0) names.push(e.name); });
      if (names.length) { schema = names; if (orig) descrivi(); }
    }).catch(function () {});
    var leggi = function (file) {
      return new Promise(function (resolve, reject) {
        var r = new FileReader();
        r.onload = function () {
          /* UTF-8 se lo \u00e8 davvero, altrimenti la codifica di Windows (file salvati da Excel): il file inviato \u00e8
             sempre questo testo, in UTF-8 e senza il segno iniziale, sia per l'importazione diretta sia dopo l'anteprima */
          var buf = new Uint8Array(r.result), testo;
          try { testo = new TextDecoder('utf-8', { fatal: true }).decode(buf); }
          catch (e) { try { testo = new TextDecoder('windows-1252').decode(buf); } catch (e2) { testo = new TextDecoder('utf-8').decode(buf); } }
          resolve(testo.replace(/^\uFEFF/, ''));
        };
        r.onerror = reject;
        r.readAsArrayBuffer(file);
      });
    };
    var analizza = function (t) {
      var first = t.split(/\r?\n/)[0] || '';
      var sep = first.split(';').length >= first.split(',').length ? ';' : ',';
      var rows = parseCsv(t, sep), a = { elog: false, sep: sep, rows: rows };
      if (rows.length < 2 || rows[0].length < 3) return a;
      var h = rows[0].map(function (x) { return String(x).trim(); });
      if (!/^(id messaggio|message id)$/i.test(h[0]) || !/^(data|date)$/i.test(h[1])) return a;
      a.elog = true;
      a.campi = h.slice(2);
      a.testo = /^(text|testo)$/i.test(a.campi[a.campi.length - 1] || '');
      if (a.testo) a.campi = a.campi.slice(0, -1);
      a.dedurre = !!(f.elements.head && f.elements.head.checked);
      a.conTesto = !!(f.elements.filltext && f.elements.filltext.checked);
      a.nonIgnora = !!(f.elements.notignore && f.elements.notignore.checked);   /* v70 (Codex 59 #2) */
      /* v32: le stesse colonne in un altro ordine vanno bene: elogd (fix10) le prende per nome */
      var norm = function (l) { return l.map(function (x) { return String(x).toLowerCase(); }).sort().join('\u0001'); };
      a.uguali = !!schema && schema.length === a.campi.length && norm(schema) === norm(a.campi);
      return a;
    };
    var descrivi = function () {
      note.textContent = ''; note.classList.remove('cl-csv-warn');
      if (!orig) return;
      var mio = orig;
      leggi(orig).then(function (t) {
        if (mio !== orig) return;                       // nel frattempo è stato scelto un altro file
        var a = analizza(t);
        if (!a.elog) return;
        if (a.dedurre) {
          note.classList.add('cl-csv-warn');
          note.textContent = 'Attenzione: "Deduci gli attributi dal file CSV" cambia i campi di questo logbook nella configurazione. ' +
            'Per reimportare un file esportato da ELOG non serve: toglila.';
          return;
        }
        if (a.nonIgnora) {
          note.classList.add('cl-csv-warn');
          note.textContent = 'Attenzione: questo file \u00e8 esportato da ELOG e la sua prima riga contiene i nomi dei campi. ' +
            'Togli la spunta da "Non ignorare la prima riga", altrimenti il file non si pu\u00f2 importare.';
          return;
        }
        if (!schema) { note.textContent = 'File esportato da ELOG riconosciuto: sto leggendo i campi di questo logbook\u2026'; return; }
        if (!a.uguali) {
          note.classList.add('cl-csv-warn');
          note.textContent = 'Attenzione: questo file ha i campi "' + a.campi.join(', ') + '", questo logbook ha "' + schema.join(', ') +
            '". Non coincidono, quindi non si pu\u00f2 importare qui: probabilmente viene da un altro logbook.';
          return;
        }
        note.textContent = 'File esportato da ELOG riconosciuto: i campi finiscono al posto giusto e le voci mantengono la loro data. ' +
          'Ogni riga diventa una voce NUOVA: le voci gi\u00e0 presenti non vengono aggiornate, quindi reimportando un file corretto ' +
          'le voci risulteranno doppie. Per correggere i campi di voci esistenti usa invece Seleziona e poi Modifica nell\'elenco. ' +
          'Non eliminare le voci originali: il CSV non contiene allegati e risposte (e il testo solo nel formato con testo).' +
          (a.testo ? ' Il testo delle voci viene importato solo con "Riempi il testo del corpo". Allegati e immagini non fanno parte del CSV.' : '');
      }).catch(function () {});
    };
    inp.addEventListener('change', function () { orig = inp.files && inp.files[0] || null; pronto = false; descrivi(); });
    [].forEach.call(f.querySelectorAll('input[type="checkbox"], input[type="radio"]'), function (o) { o.addEventListener('change', function () { pronto = false; descrivi(); }); });
    /* la trasformazione avviene al momento di "Importa", sempre dal file scelto dall'utente e con le opzioni di
       quel momento; finché non è finita il modulo non parte */
    f.addEventListener('submit', function (ev) {
      var s = ev.submitter;
      if (pronto || !orig || (s && s.name === 'cmd' && /^(Annulla|Cancel)$/i.test(s.value))) return;
      ev.preventDefault(); ev.stopImmediatePropagation();
      if (occupato) return;
      occupato = true;
      var file = orig;
      var riparti = function () { occupato = false; pronto = true; if (s && s.click) s.click(); else f.submit(); };
      var fermo = function (msg) { occupato = false; if (msg) alert(msg); };
      var metti = function (out, sep) {
        var dt = new DataTransfer();
        dt.items.add(new File([out], file.name, { type: 'text/csv' }));
        inp.files = dt.files;
        [].forEach.call(f.querySelectorAll('input[name="sep"]'), function (r) { r.checked = (r.value === sep); });
      };
      /* v28: il file inviato è il testo letto qui, cioè senza il segno iniziale (BOM) che Excel e l'esportazione
         "per Excel" di questo sito mettono in testa: ELOG lo prendeva per parte del nome della prima colonna */
      var pulito = function (testo) {
        try { var dt = new DataTransfer(); dt.items.add(new File([testo], file.name, { type: 'text/csv' })); inp.files = dt.files; } catch (e) {}
      };
      var ricorda = function (testo, sep) {
        pulito(testo);
        try {
          sessionStorage.removeItem(CSVKEY);
          if (f.elements.preview && f.elements.preview.checked) {
            if (testo.length >= 2000000) throw new Error('grande');
            sessionStorage.setItem(CSVKEY, JSON.stringify({ lb: location.pathname.split('/')[1] || '', nome: file.name, testo: testo, t: Date.now() }));
          }
        } catch (e) {
          /* v30: prima falliva in silenzio, e "Importa CSV" dall'anteprima chiedeva di nuovo il file senza dire perché */
          alert('Il file è troppo grande per essere ricordato dopo l\'anteprima: per importarlo, dalla pagina di anteprima ' +
                'dovrai scegliere di nuovo il file (oppure importalo direttamente, senza anteprima).');
        }
      };
      schemaP.then(function () { return leggi(file); }).then(function (t) {
        if (file !== orig) { fermo(); return; }          // v26: nel frattempo è stato scelto un altro file
        var a = analizza(t);
        /* v32: l'avviso su "Deduci" vale per ogni file, non solo per quelli esportati da ELOG */
        if (f.elements.head && f.elements.head.checked) {
          if (!confirm('"Deduci gli attributi dal file CSV" cambia i campi di questo logbook nella configurazione.\n\nContinuare?')) { fermo(); return; }
          ricorda(t, a.sep);
          riparti(); return;
        }
        if (!a.elog) { ricorda(t, a.sep); riparti(); return; }
        if (a.dedurre) {
          if (!confirm('"Deduci gli attributi dal file CSV" cambia i campi di questo logbook nella configurazione.\n\nContinuare?')) { fermo(); return; }
          ricorda(t, a.sep);
          riparti(); return;
        }
        if (a.nonIgnora) {
          fermo('Questo file \u00e8 esportato da ELOG: la sua prima riga contiene i nomi dei campi.\n\n' +
                'Togli la spunta da "Non ignorare la prima riga" e premi di nuovo Importa.');
          return;
        }
        if (!schema) { fermo('Non riesco a leggere i campi di questo logbook, quindi non posso controllare il file esportato da ELOG.\nRicarica la pagina e riprova.'); return; }
        if (!a.uguali) {
          /* v58 (Codex 44 #4): elogd rifiuta comunque un file con campi diversi (fix10/fix11): si spiega cosa non va */
          var lo = function (l) { return l.map(function (x) { return String(x).toLowerCase(); }); };
          var sl = lo(schema), cl = lo(a.campi);
          var manca = schema.filter(function (x, i) { return cl.indexOf(sl[i]) < 0; });
          var inpiu = a.campi.filter(function (x, i) { return sl.indexOf(cl[i]) < 0; });
          fermo('I campi del file non coincidono con quelli di questo logbook, quindi non si pu\u00f2 importare qui.' +
                (manca.length ? '\nMancano nel file: ' + manca.join(', ') + '.' : '') +
                (inpiu.length ? '\nNel file ci sono in pi\u00f9: ' + inpiu.join(', ') + '.' : '') +
                '\n\nProbabilmente il file viene da un altro logbook: importalo l\u00ec.');
          return;
        }
        var lunghe = [];
        a.rows.forEach(function (row, n) {
          if (n === 0) return;
          var r = row.slice(2), testo = a.testo ? r.pop() : '';
          if (r.some(function (v) { return bytes(v) > MAXCAMPO; }) || (a.conTesto && bytes(testo) > MAXTESTO)) lunghe.push(row.line || n + 1);
        });
        if (lunghe.length) {
          fermo('Importazione fermata: ' + (lunghe.length === 1 ? 'la riga ' + lunghe[0] + ' ha' : 'le righe ' + lunghe.slice(0, 10).join(', ') + ' hanno') +
                ' un campo pi\u00f9 lungo di quanto una voce possa contenere (campo o testo).');
          return;
        }
        /* il file parte cos\u00ec com'\u00e8: si allinea solo il separatore scelto nel modulo a quello del file */
        try { [].forEach.call(f.querySelectorAll('input[name="sep"]'), function (r) { r.checked = (r.value === a.sep); }); } catch (e) {}
        ricorda(t, a.sep);
        riparti();
      }, function () { fermo('Non riesco a leggere il file scelto.'); });
    }, true);
  }

  /* 7) Una voce che non esiste: ELOG dice "è stato cancellato", lascia la scheda senza titolo e offre comandi inutili */
  function missingEntry() {
    if (!/^\/[^\/]+\/\d+$/.test(location.pathname) || document.querySelector('td.attribname')) return;
    var hit = null;
    [].forEach.call(document.querySelectorAll('td'), function (td) {
      if (!td.children.length && /^Questo elemento \u00e8 stato cancellato$/.test(txt(td))) hit = td;
    });
    if (!hit) return;
    hit.textContent = 'Questa voce non esiste, oppure \u00e8 stata cancellata.';
    if (!document.title || /^https?:/.test(document.title)) document.title = 'ELOG - voce inesistente';
    [].forEach.call(document.querySelectorAll('td.menuframe a[href]'), function (a) {
      if (/[?&]cmd=(Modifica|Elimina|Rispondi|Duplica)(&|$)/.test(a.getAttribute('href'))) a.style.display = 'none';
    });
  }

  /* 17 Codex) la pagina Cerca dice che i campi sono "espressioni regolari", ma qui il testo si cerca alla lettera */
  function regexNote() {
    var a = [].filter.call(document.querySelectorAll('a'), function (x) { return /^espressioni regolari$/i.test(txt(x)); })[0];
    if (!a || !document.forms.form1 || !document.forms.form1.elements.subtext) return;
    var prima = a.previousSibling, dopo = a.nextSibling;
    if (!prima || prima.nodeType !== 3 || !/considerati come\s*$/.test(prima.nodeValue)) return;
    prima.nodeValue = prima.nodeValue.replace(/\(?[^()]*considerati come\s*$/, "(si cerca il testo cos\u00ec com'\u00e8 scritto, almeno 2 caratteri");
    a.parentNode.removeChild(a);
    if (dopo && dopo.nodeType === 3 && !/^\s*\)/.test(dopo.nodeValue)) dopo.nodeValue = ')' + dopo.nodeValue;
  }

  /* 9) tolta la scelta della codifica, sopra "Disattiva l'invio di e-mail" restava una riga vuota */
  function gap() {
    var c = document.getElementById('suppress'), n = c && c.previousSibling, seen = 0;
    while (n && seen < 6) {
      var p = n.previousSibling;
      if (n.nodeType === 1 && n.tagName === 'BR') { n.parentNode.removeChild(n); break; }
      if (n.nodeType === 1 && !(n.tagName === 'INPUT' && n.type === 'hidden')) break;
      n = p; seen++;
    }
  }

  /* v123: risposta di acmd=ClPing; 'CLVIA' = questo logbook non c'e' piu' con questo nome */
  function esitoPing(r) {
    return r.text().then(function (x) {
      if (r.status === 404 && /non esiste|not defined in elogd/.test(x)) return 'CLVIA';
      if (!r.ok) throw new Error('http ' + r.status);
      return x;
    });
  }
  function avvisaVia(cosa) {
    alert('Questo logbook nel frattempo \u00e8 stato rinominato o tolto: ' + cosa + ', il testo \u00e8 ancora in questa pagina.\n\n' +
          'Copia il testo, poi apri il logbook dalla pagina iniziale e incollalo in una voce nuova.');
  }

  /* 10) i collegamenti verso altri siti nel testo delle voci si aprono in una nuova scheda */
  /* v123: lo stesso logbook sta a piu' indirizzi: un collegamento a un logbook o a una voce si apre sul sito che si sta guardando */
  var GEMELLI = /^(cryslog\.(fe|baltig-pages)\.infn\.it|crystalab-logbook\.(github\.io|baltig-pages\.infn\.it))$/i;
  function externalLinks() {
    [].forEach.call(document.querySelectorAll('td.messageframe a[href], td.messagelist a[href], td.cl-tbody a[href]'), function (a) {
      if (a.host !== location.host && GEMELLI.test(a.hostname) && /^\/[^\/]+\/(\d+)?$/.test(a.pathname) && !a.search) { a.setAttribute('href', a.pathname + a.hash); return; }
      if (/^https?:\/\//i.test(a.getAttribute('href')) && a.host !== location.host) { a.target = '_blank'; a.rel = 'noopener'; }
    });
  }

  /* unità di misura nell'elenco: solo accanto a valori numerici (prima le metteva il CSS, anche su un testo) */
  var UNITA = { 'cl-c-temperatura': '\u00b0C', 'cl-c-tensione': 'V', 'cl-c-tempo': 'min' };
  function listUnits() {
    Object.keys(UNITA).forEach(function (cls) {
      [].forEach.call(document.querySelectorAll('table.listframe tr.cl-row > td.' + cls), function (td) {
        if (td.querySelector('.cl-unit') || !/^\s*[-+]?(\d+([.,]\d*)?|[.,]\d+)\s*$/.test(txt(td))) return;
        var s = document.createElement('span');
        s.className = 'cl-unit'; s.textContent = ' ' + UNITA[cls];
        td.appendChild(s);
      });
    });
  }

  /* cancellando una voce dall'elenco o dalla sua pagina si dimentica anche la spunta e-mail ricordata per lei */
  function forgetOnDelete() {
    var b = document.querySelector('button[name="confirm"], input[name="confirm"]');
    if (!b || !/[?&]cmd=Elimina(&|$)/.test(location.search)) return;
    b.addEventListener('click', function () {
      /* v65 (Codex 52 #1): si dimenticano solo dopo che la cancellazione \u00e8 davvero avvenuta (il server pu\u00f2 rifiutarla) */
      if (!/^(S\u00ec|Si|Yes)$/i.test(String(b.value || ''))) return;
      try {
        var lb = location.pathname.split('/')[1] || '', ids = [], m = /\/(\d+)$/.exec(location.pathname);
        if (m) ids.push(m[1]);
        new URLSearchParams(location.search).forEach(function (v, k) { if (/^s\d+$/.test(k)) ids.push(v); });
        eliminazioneInAttesa(lb, ids);
      } catch (e) {}
    });
  }
  /* v65 (Codex 52 #3): ELOG ascolta "keypress", che i browser di oggi non mandano per Home/Fine/PagSu/PagGi\u00f9;
     Ctrl+PagSu/PagGi\u00f9 cambiano scheda. Qui keydown: Ctrl+Home/Fine prima/ultima voce, Alt+PagSu/PagGi\u00f9 (anche
     Ctrl+PagSu/PagGi\u00f9, dove il browser li lascia passare) precedente/successiva; i suggerimenti dei pulsanti si aggiornano */
  function tastiNavigazione() {
    var B = { first: 'input[name="cmd_first"]', previous: 'input[name="cmd_previous"]', next: 'input[name="cmd_next"]', last: 'input[name="cmd_last"]' };
    if (!document.querySelector(B.first)) return;
    var nuovi = { previous: 'Voce precedente, Alt+PagSu', next: 'Voce successiva, Alt+PagGi\u00f9', first: 'Prima voce, Ctrl+Home', last: 'Ultima voce, Ctrl+Fine' };
    Object.keys(B).forEach(function (k) { var e = document.querySelector(B[k]); if (e) { e.title = nuovi[k]; e.alt = nuovi[k]; } });
    document.addEventListener('keydown', function (ev) {
      var tg = ev.target, tn = tg && tg.tagName;
      if (tn === 'INPUT' || tn === 'TEXTAREA' || tn === 'SELECT' || (tg && tg.isContentEditable)) return;
      var k = null;
      if (ev.shiftKey) return;   /* v77 (Codex 66 #4): Ctrl+Maiusc+Home/Fine selezionano il testo */
      if (ev.ctrlKey && !ev.altKey && ev.key === 'Home') k = 'first';
      else if (ev.ctrlKey && !ev.altKey && ev.key === 'End') k = 'last';
      else if ((ev.altKey || ev.ctrlKey) && ev.key === 'PageUp') k = 'previous';
      else if ((ev.altKey || ev.ctrlKey) && ev.key === 'PageDown') k = 'next';
      if (!k) return;
      var b = document.querySelector(B[k]);
      if (!b) return;
      ev.preventDefault();
      b.click();
    });
  }
  /* v65: cancellazione chiesta: le preferenze della voce (spunta e-mail, stato di Duplica) si tolgono alla pagina
     successiva, solo per le voci che non esistono pi\u00f9 */
  var ATTESA = 'crystalab-elim-attesa';
  function eliminazioneInAttesa(lb, ids) {
    try { sessionStorage.setItem(ATTESA, JSON.stringify({ lb: lb, ids: ids, t: Date.now() })); } catch (e) {}
  }
  window.crystalabElimAttesa = eliminazioneInAttesa;     /* serve anche al blocco della spunta e-mail */
  function chiudiEliminazioni() {
    var p = null;
    try { p = JSON.parse(sessionStorage.getItem(ATTESA) || 'null'); sessionStorage.removeItem(ATTESA); } catch (e) {}
    if (!p || !p.ids || !p.ids.length || Date.now() - p.t > 10 * 60 * 1000 || !window.fetch) return;
    /* v66 (Codex 53 #2): si controllano anche le altre voci ricordate dello stesso logbook (le risposte cancellate
       insieme alla voce principale non sono nell'indirizzo della conferma) */
    var ids = {}, n = 0;
    p.ids.forEach(function (i) { ids[String(i)] = 1; });
    try {
      var cur0 = JSON.parse(localStorage.getItem('crystalab-suppress-bozze') || '{}') || {}, db0 = leggiDupB();
      Object.keys(cur0).concat(Object.keys(db0)).forEach(function (k) { var m = /^(.*)\/(\d+)$/.exec(k); if (m && m[1] === p.lb) ids[m[2]] = 1; });
    } catch (e) {}
    Object.keys(ids).forEach(function (i) {
      if (!/^\d+$/.test(i) || ++n > 60) return;
      fetch('/' + p.lb + '/' + i, { credentials: 'same-origin', cache: 'no-store' }).then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        return r.text();
      }).then(function (h) {
        /* v66 (Codex 53 #3): si dimentica solo se la pagina dice esplicitamente che la voce non esiste */
        if (!/Questo elemento \u00e8 stato cancellato|This entry has been deleted/.test(h)) return;
        try {
          var cur = JSON.parse(localStorage.getItem('crystalab-suppress-bozze') || '{}') || {};
          delete cur[p.lb + '/' + i];
          localStorage.setItem('crystalab-suppress-bozze', JSON.stringify(cur));
          var db = leggiDupB(); delete db[p.lb + '/' + i]; scriviDupB(db);
        } catch (e) {}
      }).catch(function () {});
    });
  }


  /* la voce \u00e8 stata salvata (ELOG mostra la voce con "?suppress=1"): la spunta e-mail ricordata per lei non serve pi\u00f9 */
  /* v33: un clic su Invia viene ricordato per un minuto; se subito dopo si apre la pagina di una voce, l'invio è
     riuscito (con le notifiche attive ELOG non aggiunge "?suppress=1", e prima lo stato di Duplica restava) */
  var INVIO = 'crystalab-inviato', NUOVE = 'crystalab-nuove';
  function segnaInvio() {
    var f = document.forms.form1;
    /* v34: il modulo di scrittura ha il campo Text (anche la pagina di una voce ha un form1 con Subject) */
    if (!f || !f.elements.Text || f._clInvio) return;
    f._clInvio = true;
    var segna = function () {
      var e = f.elements.edit_id;
      /* v53: anche il token del modulo, per riconoscere poi quale voce ha creato proprio questo modulo */
      var tk = f.elements.crystalab_tok ? String(f.elements.crystalab_tok.value) : '';
      try { sessionStorage.setItem(INVIO, JSON.stringify({ lb: location.pathname.split('/')[1] || '', id: (e && e.value && e.value !== '0') ? String(e.value) : '', t: Date.now(), tok: tk })); } catch (x) {}
    };
    /* v34: ELOG disattiva Invia quando parte davvero l'invio: all'uscita dalla pagina vale come invio */
    window.addEventListener('pagehide', function () {
      /* v35: ELOG cambia la scritta del pulsante in "Attendere...": vale ogni pulsante disattivato tranne Ripristina */
      if ([].some.call(f.querySelectorAll('input[type="submit"][name="cmd"]'), function (b) { return b.disabled && b.id !== 'restore'; })) segna();
    });
    /* v35: il clic si guarda nella fase di cattura, prima che ELOG cambi la scritta del pulsante */
    f.addEventListener('click', function (ev) {
      var b = ev.target;
      if (!b || b.type !== 'submit' || b.name !== 'cmd' || !/^(Invia|Submit)$/.test(b.value)) return;
      segna();
    }, true);
  }
  function leggiNuove() { try { return JSON.parse(localStorage.getItem(NUOVE) || '{}') || {}; } catch (e) { return {}; } }
  function scriviNuove(m) { try { var k, now = Date.now(); for (k in m) if (now - m[k] > 60 * 24 * 3600 * 1000) delete m[k]; localStorage.setItem(NUOVE, JSON.stringify(m)); } catch (e) {} }
  /* v33: una voce nuova salvata come bozza e riaperta con Modifica perdeva il segno di "voce nuova", e la notifica
     e-mail diceva "voce esistente aggiornata". Il segno si ricorda qui e si rimette nel modulo. */
  function voceNuova() {
    /* v37: l'elenco delle bozze nate come voci nuove lo tiene il server (fix13), valido da ogni computer; la vecchia
       memoria del browser poteva contraddirlo (bozza pubblicata da un altro dispositivo): si svuota e basta */
    try { localStorage.removeItem(NUOVE); } catch (e) {}
  }

  /* la voce è stata salvata (ELOG mostra la voce con "?suppress=1"): la spunta e-mail ricordata per lei non serve più */
  function dimenticaDopoInvio() {
    var m = /^\/([^\/]+)\/(\d+)$/.exec(location.pathname);
    if (!m || !document.querySelector('td.attribname') || document.forms.form1 && document.forms.form1.elements.Text) return;
    var rec = null;
    try { rec = JSON.parse(sessionStorage.getItem(INVIO) || 'null'); } catch (e) {}
    var appena = rec && rec.lb === m[1] && (!rec.id || rec.id === m[2]) && Date.now() - rec.t < 60000;
    if (appena) {
      try { sessionStorage.removeItem(INVIO); } catch (e) {}
      /* v52: la voce \u00e8 arrivata: se si torna indietro al modulo con cui \u00e8 stata creata, quello la deve modificare */
      /* v53 (Opus 27 #1): una voce per modulo (token): con pi\u00f9 invii nella stessa scheda ogni modulo ritrova la sua */
      try {
        if (rec.tok) {
          var av = JSON.parse(sessionStorage.getItem('crystalab-arrivate') || '{}') || {}, k, adesso = Date.now();
          for (k in av) if (!av[k] || adesso - av[k].t > 2 * 3600 * 1000) delete av[k];
          av[rec.tok] = { lb: m[1], id: m[2], t: adesso };
          sessionStorage.setItem('crystalab-arrivate', JSON.stringify(av));
        }
      } catch (e) {}
      try { var db0 = leggiDupB(); if (db0[m[1] + '/' + m[2]]) { delete db0[m[1] + '/' + m[2]]; scriviDupB(db0); } } catch (e) {}
      try { var ds0 = JSON.parse(sessionStorage.getItem(DUP) || 'null'); if (ds0 && ds0.lb === m[1]) sessionStorage.removeItem(DUP); } catch (e) {}
      try { var nn = leggiNuove(); if (nn[m[1] + '/' + m[2]]) { delete nn[m[1] + '/' + m[2]]; scriviNuove(nn); } } catch (e) {}
    }
    if (!/[?&]suppress=1(&|$)/.test(location.search)) return;
    /* v86 (Codex 76 #3): solo subito dopo l'invio da questa scheda; una vecchia pagina ricaricata non cancella la
       scelta di una bozza fatta dopo. E l'indirizzo perde suppress=1, che non serve pi\u00f9 */
    try { history.replaceState(history.state, '', location.pathname + location.search.replace(/([?&])suppress=1(&|$)/, function (x, a, b) { return b ? a : ''; }).replace(/[?&]$/, '') + location.hash); } catch (e) {}
    if (!appena) return;
    try {
      var cur = JSON.parse(localStorage.getItem('crystalab-suppress-bozze') || '{}') || {};
      delete cur[m[1] + '/' + m[2]];
      localStorage.setItem('crystalab-suppress-bozze', JSON.stringify(cur));
    } catch (e) {}
    /* v30: anche lo stato di Duplica (copia degli allegati) della voce appena salvata */
    try { var db = leggiDupB(); if (db[m[1] + '/' + m[2]]) { delete db[m[1] + '/' + m[2]]; scriviDupB(db); } } catch (e) {}
    try { var ds = JSON.parse(sessionStorage.getItem(DUP) || 'null'); if (ds && ds.lb === m[1]) sessionStorage.removeItem(DUP); } catch (e) {}
  }

  try { editorHooks(); } catch (e) {}
  try { codaUpload(); } catch (e) {}
  ready(function () {
    try { codaUpload(); } catch (e) {}
    try { autosaveGuard(); } catch (e) {}
    try { dimenticaDopoInvio(); } catch (e) {}
    try { segnaInvio(); } catch (e) {}
    try { voceNuova(); } catch (e) {}
    try { searchImages(); } catch (e) {}
    try { csvImport(); } catch (e) {}
    try { csvPreview(); } catch (e) {}
    try { xmlPreview(); } catch (e) {}
    try { imUnoAllaVolta(); } catch (e) {}
    try { missingEntry(); } catch (e) {}
    try { regexNote(); } catch (e) {}
    try { gap(); } catch (e) {}
    try { externalLinks(); } catch (e) {}
    try { listUnits(); } catch (e) {}
    try { forgetOnDelete(); } catch (e) {}
    try { chiudiEliminazioni(); } catch (e) {}
    try { tastiNavigazione(); } catch (e) {}
    try { editorHooks(); } catch (e) {}
  });
})();

/* ---- Crystalab v25-v26: formule con MathJax installato sul server (niente servizi esterni) ---- */
(function () {
  function ready(fn) { if (document.readyState !== 'loading') setTimeout(fn, 0); else document.addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }
  /* le formule scritte con il pulsante dell'editor sono <span class="math-tex">\\( ... \\)</span>: nella voce e
     negli elenchi vanno disegnate. MathJax si carica solo se nella pagina c'è almeno una formula, e lavora solo
     su quegli elementi (non sul resto del testo). */
  var inAttesa = [];
  function formule(root) {
    var nodes = [].slice.call((root || document).querySelectorAll(root ? '.math-tex' : 'td.messageframe .math-tex, td.messagelist .math-tex, td.cl-tbody .math-tex'));
    if (!nodes.length) return;
    if (window.MathJax && MathJax.Hub && MathJax.Hub.Queue && MathJax.isReady) { MathJax.Hub.Queue(['Typeset', MathJax.Hub, nodes]); return; }
    inAttesa = inAttesa.concat(nodes);
    if (window.MathJax) return;                          // già in caricamento: verranno disegnate all'avvio
    window.MathJax = {
      skipStartupTypeset: true, showMathMenu: false, messageStyle: 'none',
      tex2jax: { inlineMath: [['\\(', '\\)']], displayMath: [['\\[', '\\]']] },
      AuthorInit: function () {
        /* i comandi \href e \style delle formule non devono poter eseguire script */
        MathJax.Hub.Register.StartupHook('Begin Extensions', function () { var e = MathJax.Hub.config.extensions; if (e.indexOf('Safe.js') < 0) e.push('Safe.js'); });
        MathJax.Hub.Register.StartupHook('End', function () { var n = inAttesa; inAttesa = []; MathJax.Hub.Queue(['Typeset', MathJax.Hub, n]); });
      }
    };
    var s = document.createElement('script');
    s.src = '/mathjax/MathJax.js?config=TeX-AMS_HTML';
    document.head.appendChild(s);
  }
  window.crystalabFormule = formule;
  ready(function () { try { formule(); } catch (e) {} });
})();

/* ---- Crystalab v28-v29 ---- */
(function () {
  /* i pulsanti dell'immagine nel modulo (rimpicciolisci, ruota...) mostravano a ogni clic l'avviso tecnico di
     ImageMagick 7 "The convert command is deprecated": l'operazione riesce, l'avviso non serve a nessuno.
     (elogd fix9 usa direttamente "magick"; questo filtro resta come riserva.) */
  var vecchio = window.alert;
  window.alert = function (m) {
    if (/convert command is deprecated in IMv7/i.test(String(m))) return;
    return vecchio.apply(window, arguments);
  };
})();

/* v43 (Opus 14 #5): Ruota/Ingrandisci di im.js mettevano il nome del file nell'indirizzo senza codificarlo: con
   "#" o "%" nel nome (es. campione#3.jpg) la richiesta arrivava tagliata e l'immagine non girava */
(function () {
  function avvolgi() {
    /* v44 (Opus 15 #1): una sola volta per pagina (il segno sta su window): la coda della v36 sostituiva im() e
       all'evento load la si avvolgeva di nuovo: il nome veniva codificato due volte (spazi -> %2520) */
    if (typeof window.im !== 'function' || window._clImEnc) return;
    window._clImEnc = true;
    var orig = window.im;
    window.im = function (name, thumb, image, cmd) {
      var t = String(thumb).replace(/%/g, '%25').replace(/#/g, '%23');
      return orig.call(this, name, t, encodeURIComponent(String(image)), cmd);
    };
  }
  avvolgi();
  document.addEventListener('DOMContentLoaded', avvolgi);
  window.addEventListener('load', avvolgi);
})();


/* v49 (Opus 21 #2): nella modifica di pi\u00f9 voci insieme il pulsante "Elimina" chiedeva "Eliminare davvero questa voce?"
   e poi tornava all'elenco senza eliminare niente: lì non serve e viene nascosto (si elimina dall'elenco o dalla voce) */
(function () {
  function nascondi() {
    var f = document.forms.form1;
    if (!f || !f.elements.nsel || f.method === 'get') return;
    [].forEach.call(f.querySelectorAll('input[type="submit"][name="cmd"]'), function (b) {
      var oc = b.getAttribute('onclick') || '';
      if (/check_delete/.test(oc) || /^(Elimina|Delete)$/.test(b.value)) b.style.display = 'none';
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', nascondi); else nascondi();
})();


/* v50 (Opus 22 #2): una pagina di modifica ripresa dalla cronologia (Indietro, soprattutto sui telefoni) restava
   "inviata": Anteprima e Carica la segnano cos\u00ec e la v49 non vi faceva pi\u00f9 partire il salvataggio automatico.
   Se era stata lasciata con Anteprima, Carica o Indietro torna normale; se era stata lasciata con Invia (pulsante
   disattivato da ELOG) il salvataggio automatico resta spento, per non rimettere in bozza la voce inviata, ma i
   pulsanti tornano utilizzabili. */
(function () {
  function ricorda() {
    var f = document.forms.form1;
    if (!f || !f.elements.Text) return;
    /* v51 (Opus 23 #1): si ricorda anche se il pulsante nasce gi\u00e0 disattivato (Ripristina lo \u00e8 finch\u00e9 non si modifica nulla) */
    [].forEach.call(f.querySelectorAll('input[type="submit"]'), function (b) {
      if (b.getAttribute('data-cl-val') === null) { b.setAttribute('data-cl-val', b.value); b.setAttribute('data-cl-dis', b.disabled ? '1' : '0'); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ricorda); else ricorda();
  window.addEventListener('pagehide', function () { var f = document.forms.form1; if (f) f._clUscita = Date.now(); });
  window.addEventListener('pageshow', function (ev) {
    if (!ev.persisted) return;
    var f = document.forms.form1;
    if (!f || !f.elements.Text) return;
    var inviata = false;
    var nuovoInvio = false;
    [].forEach.call(f.querySelectorAll('input[type="submit"]'), function (b) {
      var v = b.getAttribute('data-cl-val');
      if (b.disabled && v !== null && b.getAttribute('data-cl-dis') === '0' && b.id !== 'restore') { inviata = true; nuovoInvio = true; b.disabled = false; b.value = v; }
    });
    if (f._clDopoInvio) inviata = true;     /* v57 (Codex 43 #2): anche al secondo ritorno con Indietro */
    /* v87 (Codex 77 #2): un nuovo invio riuscito da questo modulo (la voce \u00e8 arrivata dopo l'uscita) azzera le modifiche
       fatte prima: altrimenti, lasciando il modulo, la spunta "niente e-mail" veniva riscritta */
    if (nuovoInvio) {
      try {
        var av0 = JSON.parse(sessionStorage.getItem('crystalab-arrivate') || '{}') || {};
        var tk0 = f.elements.crystalab_tok ? String(f.elements.crystalab_tok.value) : '';
        if (tk0 && av0[tk0] && av0[tk0].t >= (f._clUscita || 0)) f._clModDopo = false;
      } catch (x) {}
    }
    if (!inviata) {
      window.submitted = false;
      /* v55 (Codex 41 #1): Anteprima/Carica cancellano il timer ma lasciano draft_modified vero: mod() non ne
         programmava pi\u00f9 un altro e il salvataggio automatico restava fermo; se c'erano modifiche lo si riprogramma */
      try {
        if (window.draft_modified === true && !f.elements.nsel) {
          window.draft_modified = false;
          if (typeof window.mod === 'function') window.mod();
        }
      } catch (x) {}
    } else {
      /* v55 (Codex 41 #2): dopo Invia il salvataggio automatico resta spento (non rimette in bozza la voce inviata),
         ma il pulsante Salva \u00e8 una richiesta esplicita e deve funzionare; e se si scrive ancora, uscendo dalla
         pagina compare l'avviso */
      f._clDopoInvio = true;
    }
    /* v52 (Opus 26 #1): il modulo di una voce NUOVA lasciato con Invia, e la voce \u00e8 arrivata (la sua pagina si \u00e8 aperta
       dopo l'uscita da qui): il modulo prende il numero di quella voce, cos\u00ec un nuovo Invia la aggiorna invece di
       crearne un doppione (che avrebbe condiviso i file degli allegati) */
    if (inviata) {
      try {
        var e = f.elements.edit_id, tk = f.elements.crystalab_tok ? String(f.elements.crystalab_tok.value) : '';
        var av = JSON.parse(sessionStorage.getItem('crystalab-arrivate') || '{}') || {}, arr = tk ? av[tk] : null;
        var lb = location.pathname.split('/')[1] || '';
        if ((!e || !e.value || e.value === '0') && arr && arr.lb === lb && /^\d+$/.test(String(arr.id)) &&
            f._clUscita && arr.t >= f._clUscita) {
          if (!e) { e = document.createElement('input'); e.type = 'hidden'; e.name = 'edit_id'; e.id = 'edit_id'; f.appendChild(e); }
          e.value = String(arr.id);
        }
      } catch (x) {}
    }
    try { f._clSess = false; document.documentElement.style.cursor = ''; } catch (e) {}
  });
})();

/* v54 (Opus 37 #1): /etc/elogd.cfg non è scrivibile da elogd (gira come utente elog): "Modifica il file di
   configurazione", Crea/Rinomina/Cancella logbook e "Deduci gli attributi" (CSV e XML) fallivano sempre con
   "Permission denied". v119: elogd ora puo' scriverla (fix78) e i comandi sono tornati; resta tolta solo la casella "Deduci". */
(function () {
  return;   /* versione senza server: qui la configurazione si cambia dal sito, "Deduci" funziona */
  function togli() {
    /* la casella "Deduci" (nasce anche gi\u00e0 spuntata) viene tolta dal modulo, con la sua etichetta */
    var h = document.getElementById('head');
    if (h && h.type === 'checkbox' && h.name === 'head') {
      var l = document.querySelector('label[for="head"]');
      if (l) { var br = l.nextSibling; if (br && br.nodeName === 'BR') br.parentNode.removeChild(br); l.parentNode.removeChild(l); }
      h.checked = false;                 /* anche per chi ne avesse gi\u00e0 preso il riferimento */
      h.parentNode.removeChild(h);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', togli); else togli();
})();


/* v55 (Codex 41 #2) e v56 (Codex 42 #1, #2): pagina di modifica ripresa dopo Invia: il pulsante Salva funziona (il
   salvataggio automatico resta spento) e, se si scrive ancora, chiudendo la pagina il browser avvisa.
   v56: Salva si riconosce dal clic sul pulsante (ELOG usa save_draft() anche per il timer automatico, che la v55
   scambiava per un Salva manuale); la pagina "sta uscendo" solo quando ELOG procede davvero (mark_submitted, o
   Invia con il pulsante disattivato da chkform), non a ogni clic: un Elimina annullato non spegne pi\u00f9 l'avviso. */
(function () {
  function prepara() {
    var f = document.forms.form1;
    if (!f || !f.elements.Text || f._clV56) return;
    f._clV56 = true;
    f.addEventListener('click', function (ev) {
      var b = ev.target;
      if (!b || b.type !== 'submit' || !/save_draft/.test(b.getAttribute('onclick') || '')) return;
      window._clSalvaManuale = true;
      setTimeout(function () { window._clSalvaManuale = false; }, 0);
      /* v57 (Codex 43 #1): le modifiche contano come salvate solo quando dnd.js aggiorna "Bozza salvata" (risposta
         riuscita) e nel frattempo non se ne sono fatte altre; se il salvataggio non riesce l'avviso resta */
      var s1 = document.getElementById('saved1'), prima = s1 ? s1.innerHTML : null, n0 = f._clModN || 0, k = 0;
      var tm = setInterval(function () {
        var e1 = document.getElementById('saved1');
        if (e1 && e1.innerHTML !== prima && window.in_asend !== true) {
          clearInterval(tm);
          if (f._clDopoInvio && (f._clModN || 0) === n0) f._clModDopo = false;
        } else if (++k > 200) clearInterval(tm);
      }, 300);
    }, true);
    var segna = function () { f._clModN = (f._clModN || 0) + 1; if (f._clDopoInvio) f._clModDopo = true; };
    f.addEventListener('input', segna, true);
    f.addEventListener('change', segna, true);
    try { if (window.CKEDITOR) CKEDITOR.on('instanceReady', function (ev) { if (ev.editor.name === 'Text') ev.editor.on('change', segna); }); } catch (e) {}
    try { if (window.CKEDITOR && CKEDITOR.instances.Text) CKEDITOR.instances.Text.on('change', segna); } catch (e) {}
    ['mark_submitted', 'cond_submit'].forEach(function (n) {
      if (typeof window[n] === 'function' && !window[n]._clV56) {
        var o = window[n];
        window[n] = function () { f._clUscendo = true; return o.apply(this, arguments); };
        window[n]._clV56 = true;
      }
    });
    f.addEventListener('submit', function () { f._clUscendo = true; }, true);
    window.addEventListener('beforeunload', function (e) {
      var inviando = [].some.call(f.querySelectorAll('input[type="submit"]'), function (x) {
        return x.disabled && x.getAttribute('data-cl-dis') === '0' && x.id !== 'restore';
      });
      if (f._clDopoInvio && f._clModDopo && !f._clUscendo && !inviando) { e.preventDefault(); e.returnValue = ''; return ''; }
    });
    window.addEventListener('pageshow', function () { f._clUscendo = false; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', prepara); else prepara();
  window.addEventListener('load', prepara);
})();


/* v58 (Codex 44 #2): nell'anteprima dell'importazione XML la colonna ID non viene nascosta sul telefono */
(function () {
  function mostra() {
    if (!document.querySelector('input[type="hidden"][name="xmlfile"]')) return;
    [].forEach.call(document.querySelectorAll('table.listframe td.cl-c-id'), function (td) { td.style.setProperty('display', 'block', 'important'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mostra); else mostra();
  window.addEventListener('load', mostra);
  setTimeout(mostra, 500);
})();

/* ---- Crystalab v73 (Codex 63 #5, #6): allegati nel modulo di modifica ---- */
(function () {
  function ready(fn) { if (document.readyState !== 'loading') setTimeout(fn, 0); else document.addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }
  function decodifica(s) {
    /* v88 (Codex 78 #1): "+" negli indirizzi di ELOG \u00e8 uno spazio (nei nomi degli allegati un + non pu\u00f2 esserci) */
    return s.replace(/\+/g, ' ').replace(/(%[0-9a-f]{2})+/gi, function (m) { try { return decodeURIComponent(m); } catch (e) { return m; } });
  }
  ready(function () {
    /* #6: im.js numera le miniature aggiornate da 0 a ogni apertura del modulo, e il browser poteva riusare una
       miniatura di prima: si parte da un numero sempre nuovo */
    try { if (typeof window.dummy === 'number' && window.dummy < 1000) window.dummy = Date.now(); } catch (e) {}
    /* #5: eliminare un allegato che \u00e8 inserito nel testo lascia nel testo un'immagine mancante: prima si chiede */
    if (typeof window.deleteAtt !== 'function' || window.deleteAtt._cl) return;
    var orig = window.deleteAtt;
    /* v74 (Codex 64 #2): lo stesso controllo vale per il pulsante Elimina degli allegati senza miniatura (delattN) */
    function usatoNelTesto(idx) {
      try {
        var inp = document.querySelector('input[name="attachment' + idx + '"]'), val = inp && inp.value;
        if (val && /^\d{6}_\d{6}_/.test(val)) {
          var html = '';
          if (window.CKEDITOR && CKEDITOR.instances) for (var k in CKEDITOR.instances) html += CKEDITOR.instances[k].getData();
          if (!html) { var ta = document.querySelector('textarea[name="Text"]'); html = ta ? ta.value : ''; }
          /* v87 (Codex 77 #1): anche la forma "AAMMGG_HHMMSS_nome" dei collegamenti messi con la graffetta */
          var dh = decodifica(html);
          /* v98 (Codex 90 #3): il nome deve finire l\u00ec: "misure.csv" non \u00e8 usato se nel testo c'\u00e8 solo "misure.csv.gz"
             (le miniature "foto.jpg.png" e "foto.jpg-0.png" seguono invece il loro file) */
          var trova = function (nome) {
            for (var p = dh.indexOf(nome); p >= 0; p = dh.indexOf(nome, p + 1)) {
              var r = dh.slice(p + nome.length, p + nome.length + 12);
              if (nome.indexOf('.', 14) > 0) r = r.replace(/^(-\d+)?\.png/, '');
              /* v99 (Codex 91 #2): dentro un indirizzo il nome finisce alle virgolette, a ? o a # ("run1" non \u00e8 "run1(2).csv") */
              var dentro = dh.lastIndexOf('<', p) > dh.lastIndexOf('>', p);
              if (dentro ? /^(["'?#<>]|$)/.test(r) : !/^([\w\-%+~(\[{@$=&\u0080-\uffff]|\.\w)/.test(r)) return true;
            }
            return false;
          };
          return trova(val.slice(0, 13) + '/' + val.slice(14)) || trova(val);
        }
      } catch (e) {}
      return false;
    }
    var AVVISO = 'Questo allegato \u00e8 usato nel testo della voce (immagine o collegamento): eliminandolo, nel testo rester\u00e0 un riferimento interrotto.\n\n' +
                 'Togli prima il riferimento dal testo, oppure premi OK per eliminarlo comunque.';
    /* v90 (Codex 80 #2): anche i collegamenti numerici alla voce stessa ("42/2", da elog:/2): eliminando un allegato
       quelli dopo cambiano numero e aprirebbero un altro file */
    function avviso(idx) {
      var perNome = usatoNelTesto(idx);
      try {
        var f0 = document.forms.form1, id = f0 && f0.elements.edit_id && f0.elements.edit_id.value;
        var html = '';
        if (window.CKEDITOR && CKEDITOR.instances) for (var k in CKEDITOR.instances) html += CKEDITOR.instances[k].getData();
        if (!html) { var ta = document.querySelector('textarea[name="Text"]'); html = ta ? ta.value : ''; }
        var m, stesso = false, dopo = false, n = Number(idx) + 1, ids = [];
        var conta = function (k) { if (k === n) stesso = true; else if (k > n) dopo = true; ids.push(k); };
        /* v91 (Codex 81 #2): anche "elog:/N" scritto nel testo (diventa ID/N solo all'invio), pure in una voce nuova */
        var rr = /elog:\/(\d+)/gi;   /* v92 (Codex 82 #3): anche ELOG:/2, come il server */
        while ((m = rr.exec(html))) conta(Number(m[1]));
        if (id && id !== '0') {
          /* v91 (Codex 81 #4): solo collegamenti a questo logbook ("42/2", "../NOA61/42/2"), non a un altro con lo stesso numero */
          /* v92 (Codex 82 #2): ogni indirizzo viene risolto rispetto alla pagina, cos\u00ec vale anche l'indirizzo completo
             (https://.../NOA61/42/2) e restano esclusi gli altri logbook */
          var lb0 = location.pathname.split('/')[1] || '', ra = /(?:href|src)="([^"]*)"/gi;
          var base = location.origin + '/' + lb0 + '/' + id;
          while ((m = ra.exec(html))) {
            try {
              var u = new URL(m[1].replace(/&amp;/g, '&'), base);
              var pm = /^\/([^\/]+)\/(\d+)\/(\d+)$/.exec(u.pathname);
              if (u.origin === location.origin && pm && decodifica(pm[1]) === decodifica(lb0) && pm[2] === String(id)) conta(Number(pm[3]));
            } catch (x) {}
          }
          var rt = new RegExp('elog:' + id + '/(\\d+)', 'gi');
          while ((m = rt.exec(html))) conta(Number(m[1]));
          /* v95 (Codex 86 #2): anche "elog:NOA61/42/2" scritto nel testo, se il logbook \u00e8 questo */
          var rl = new RegExp('elog:([^\\s<>"/]+)/' + id + '/(\\d+)', 'gi');
          while ((m = rl.exec(html))) if (decodifica(m[1].replace(/&amp;/g, '&')).toLowerCase() === decodifica(lb0).toLowerCase()) conta(Number(m[2]));
        } else id = '';
        /* v96 (Codex 88 #3): se dopo questo c'\u00e8 un altro allegato, "42/1" non resta interrotto: apre quello che prende il suo posto */
        var altri = !!document.querySelector('input[name="attachment' + n + '"]');
        if (dopo || (stesso && altri)) {
          var es = ids.filter(function (k) { return k >= n; }).sort(function (a, b) { return a - b; })[0];
          return (perNome ? 'Questo allegato \u00e8 usato nel testo della voce (immagine o collegamento): eliminandolo, l\u00ec rester\u00e0 un riferimento interrotto.\n\n' : '') +
                 'Nel testo ci sono collegamenti numerici agli allegati di questa voce (per esempio ' + (id ? id + '/' : 'elog:/') + es + '): eliminando questo allegato, quelli che vengono dopo cambiano numero, e quei collegamenti potrebbero aprire un file diverso o non funzionare pi\u00f9.\n\n' +
                 'Correggi prima quei collegamenti, oppure premi OK per eliminarlo comunque.';
        }
        if (stesso) return AVVISO;
      } catch (e) {}
      return perNome ? AVVISO : '';
    }
    document.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest && ev.target.closest('input[type="submit"][name^="delatt"]');
      if (!b || b._clSessOk || b._clDopo) return;   /* v77 (Codex 66 #3): anche il clic ripetuto dopo il salvataggio automatico */   /* v76 (Codex 65 #4): il secondo clic, dopo il controllo dell'accesso, non chiede di nuovo */
      var m = /^delatt(\d+)$/.exec(b.name);
      var msg = m ? avviso(m[1]) : '';
      if (msg && !confirm(msg)) { ev.preventDefault(); ev.stopImmediatePropagation(); }
    }, true);
    var nuovo = function (idx, str) {
      var msg = avviso(idx);
      if (msg && !confirm(msg)) return;
      return orig.apply(this, arguments);
    };
    nuovo._cl = true;
    window.deleteAtt = nuovo;
  });
})();


/* ---- Crystalab v78 (Codex 67 #5): diciture degli allegati scritte in inglese dentro il programma ---- */
(function () {
  function ready(fn) { if (document.readyState !== 'loading') setTimeout(fn, 0); else document.addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }
  /* v104 (Codex 92 #5): anche per le voci della conversazione aggiunte dopo (v101) */
  window.crystalabDiciture = function () {
    /* solo negli elementi che scrive il programma (span.uploaded e, con fix49, i.cl-att-lines), mai nel testo delle voci (v79, Codex 68 #5) */
    [].forEach.call(document.querySelectorAll('span.uploaded, i.cl-att-lines > b'), function (el) {
      [].forEach.call(el.childNodes, function (n) {
      if (n.nodeType !== 3) return;
      var m;
      var v = n.nodeValue;
      if ((m = /^(\s*)Uploaded (.+)$/.exec(v))) n.nodeValue = m[1] + 'Caricato il ' + m[2];
      else if ((m = /^(\s*)\.\.\. (\d+) more lines \.\.\.(\s*)$/.exec(v))) n.nodeValue = m[1] + (m[2] === '1' ? '... un\'altra riga ...' : '... altre ' + m[2] + ' righe ...') + m[3];
      else if ((m = /^(\s*)(\d+) lines(\s*)$/.exec(v))) n.nodeValue = m[1] + m[2] + (m[2] === '1' ? ' riga' : ' righe') + m[3];
      });
    });
  };
  ready(window.crystalabDiciture);
})();


/* ---- Crystalab v100: le immagini delle voci sono miniature (CSS v46); un clic apre l'immagine in una finestra ---- */
(function () {
  if (!window.HTMLDialogElement) return;             /* browser vecchi: resta il collegamento di prima */
  var DOVE = 'td.messageframe, td.messagelist, td.cl-tbody, td.attachmentframe', EST = /\.(png|jpe?g|gif|webp|bmp|svg|avif)$/i;
  var dlg, foto, nome, orig, prec, succ, lista = [], pos = 0;
  function percorso(u) { try { return decodeURIComponent(new URL(u, location.href).pathname); } catch (e) { return String(u); } }
  /* "42/1" nella pagina della voce 42 e' il suo primo allegato: si usa l'indirizzo con il nome del file, cos\u00ec nella finestra
     compare il nome e l'immagine non e' contata due volte */
  function nomeVero(u) {
    var m = /\/(\d+)\/(\d+)$/.exec(String(u)), a, x, lb;
    if (!m) return u;
    /* v104 (Codex 92 #2): solo un indirizzo di questo stesso logbook; "/NOA61/42/1" in un altro logbook resta com'e' */
    try { x = new URL(String(u), location.href); } catch (e) { return u; }
    lb = function (p) { try { return decodeURIComponent(p.split('/')[1].replace(/\+/g, ' ')); } catch (e) { return p.split('/')[1]; } };
    if (x.origin !== location.origin || x.search || x.pathname.split('/').length !== 4 || lb(x.pathname) !== lb(location.pathname)) return u;
    /* v101: nella conversazione ogni voce ha i suoi allegati (data-post, data-att) */
    a = document.querySelector('tr[data-post="' + m[1] + '"] a[data-att="att' + m[2] + '"][href]') ||
        (m[1] === location.pathname.split('/').pop() ? document.querySelector('td.attachmentframe a[name="att' + m[2] + '"][href]') : null);
    return a ? a.href : u;
  }
  /* l'indirizzo dell'immagine grande, oppure '' se l'elemento non e' un'immagine da aprire (faccine, anteprime di PDF,
     immagini che l'autore ha usato come collegamento a un'altra pagina) */
  function grande(im) {
    if (!im || im.tagName !== 'IMG' || !im.closest(DOVE) || /\/?icons\//.test(im.getAttribute('src') || '')) return '';
    var a = im.closest('a[href]');
    var src = nomeVero(String(im.src).replace(/([?&])thumb=1(&|$)/, function (m, p, s) { return s ? p : ''; }));
    if (!a) return src;
    var h = nomeVero(a.href);
    if (EST.test(percorso(h)) || h === src) return h;
    return tiff(h, src) ? src : '';
  }
  /* v104 (Codex 92 #3): un .tif/.tiff si mostra con l'anteprima PNG che fa il server (x.tif.png o x.tif-N.png);
     "Apri originale" porta al file TIFF */
  function tiff(h, src) {
    var ph = percorso(h), ps = percorso(src), base;
    if (/\.(tiff?|eps)$/i.test(ph)) return ps.indexOf(ph) === 0 && /^(-\d+)?\.png$/i.test(ps.slice(ph.length));
    /* v105 (giro 93 #3): le pagine di un PDF (x-0.png ... x-7.png, o x.png) si leggono nella finestra; "Apri originale" apre il PDF */
    if (!/\.(pdf|ps)$/i.test(ph)) return false;
    base = ph.replace(/\.[^.\/]+$/, '');
    return ps.indexOf(base) === 0 && /^(-\d+)?\.png$/i.test(ps.slice(base.length));
  }
  function originale(im, u) {
    var a = im.closest('a[href]');
    return a && tiff(a.href, u) ? a.href : u;
  }
  function titolo(im, u) {
    if (/^(data|blob):/.test(u)) return im.alt || 'Immagine';
    /* v106 (giro 95 #4): negli indirizzi di ELOG lo spazio e' "+" (un vero + e' %2B) */
    var n = percorso(String(u).replace(/\+/g, '%20')).split('/').pop().replace(/^\d{6}_\d{6}_/, '');
    return /^\d+$/.test(n) ? im.alt || 'Allegato ' + n : n || im.alt || 'Immagine';
  }
  function crea() {
    dlg = document.createElement('dialog');
    dlg.className = 'cl-foto';
    dlg.setAttribute('aria-label', 'Immagine della voce');
    dlg.innerHTML = '<div class="cl-foto-testa"><span class="cl-foto-nome" aria-live="polite"></span><a target="_blank" rel="noopener">Apri originale</a>' +
      '<button type="button" class="cl-foto-chiudi" autofocus>Chiudi</button></div><div class="cl-foto-corpo">' +
      '<button type="button" aria-label="Immagine precedente">\u2190</button><figure><img alt=""></figure><button type="button" aria-label="Immagine successiva">\u2192</button></div>';
    /* dentro un modulo di ELOG un Invio non deve spedire nulla: la finestra sta in fondo alla pagina, fuori dai moduli */
    document.body.appendChild(dlg);
    foto = dlg.querySelector('img'); nome = dlg.querySelector('.cl-foto-nome'); orig = dlg.querySelector('a');
    var b = dlg.querySelectorAll('.cl-foto-corpo button'); prec = b[0]; succ = b[1];
    prec.addEventListener('click', function () { mostra(pos - 1); });
    succ.addEventListener('click', function () { mostra(pos + 1); });
    dlg.querySelector('.cl-foto-chiudi').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (ev) { if (!ev.target.closest('img, a, button')) dlg.close(); });
    dlg.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowLeft') mostra(pos - 1); else if (ev.key === 'ArrowRight') mostra(pos + 1);
      ev.stopPropagation();                          /* le frecce non devono cambiare voce dietro la finestra */
    });
    dlg.addEventListener('close', function () { foto.removeAttribute('src'); document.documentElement.style.overflow = ''; });
    foto.addEventListener('error', function () { if (foto.getAttribute('src')) nome.textContent = 'Immagine non disponibile: ' + lista[pos].n; });
  }
  function mostra(i) {
    if (i < 0 || i >= lista.length) return;
    pos = i;
    var v = lista[i];
    foto.src = v.u; foto.alt = v.alt || v.n; orig.href = v.o || v.u;
    nome.textContent = v.n + (lista.length > 1 ? '  (' + (i + 1) + ' di ' + lista.length + ')' : '');
    orig.style.display = /^(data|blob):/.test(v.u) ? 'none' : '';
    prec.style.visibility = i > 0 ? '' : 'hidden'; succ.style.visibility = i < lista.length - 1 ? '' : 'hidden';
  }
  function apri(im) {
    if (!dlg) crea();
    lista = []; pos = 0;
    /* le immagini della pagina, ognuna una volta sola */
    [].forEach.call(document.querySelectorAll('td.messageframe img, td.messagelist img, td.cl-tbody img, td.attachmentframe img'), function (x) {
      var u = grande(x), k;
      if (!u) return;
      for (k = 0; k < lista.length && lista[k].u !== u; k++);
      if (k === lista.length) { var o = originale(x, u); lista.push({ u: u, o: o, n: titolo(x, o), alt: x.alt }); }
      if (x === im) pos = k;
    });
    mostra(pos);
    document.documentElement.style.overflow = 'hidden';
    dlg.showModal();
  }
  document.addEventListener('click', function (ev) {
    if (ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;   /* Ctrl+clic apre una scheda, come sempre */
    var im = ev.target;
    if (im && im.tagName === 'A') im = im.closest('td.attachmentframe') ? im.querySelector('img') : null;   /* Invio sul collegamento */
    if (!grande(im)) return;
    ev.preventDefault(); ev.stopPropagation();
    apri(im);
  }, true);
  document.addEventListener('keydown', function (ev) {
    var im = ev.target;
    if ((ev.key === 'Enter' || ev.key === ' ') && im && im.tagName === 'IMG' && grande(im)) { ev.preventDefault(); ev.stopPropagation(); apri(im); }
  }, true);
  /* da tastiera: le immagini che non sono dentro un collegamento diventano raggiungibili con Tab */
  function tasti() {
    [].forEach.call(document.querySelectorAll('td.messageframe img, td.messagelist img, td.cl-tbody img, td.attachmentframe img'), function (x) {
      var u = grande(x);
      if (!u) { x.style.cursor = x.closest('a[href]') ? 'pointer' : 'default'; return; }
      if (!x.title || x.title === x.alt) x.title = 'Clic per ingrandire';
      if (!x.closest('a[href]')) { x.tabIndex = 0; x.setAttribute('role', 'button'); if (!x.alt) x.setAttribute('aria-label', 'Ingrandisci ' + titolo(x, u)); }
    });
  }
  window.crystalabFoto = tasti;
  if (document.readyState === 'complete') tasti(); else window.addEventListener('load', tasti);
})();


/* ---- Crystalab v101: la conversazione tutta di seguito, come in un forum (CSS v47) ----
   ELOG mostra in alto l'elenco delle risposte e sotto una voce sola. Qui le altre voci si leggono dal server (le stesse
   pagine che si aprirebbero con un clic) e si mettono sotto, nell'ordine dell'elenco. I clic sull'elenco scorrono la pagina. */
(function () {
  function ready(fn) { if (document.readyState !== 'loading') setTimeout(fn, 0); else document.addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }
  function txt(el) { return (el.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim(); }
  function crea(tag, cls, testo) { var e = document.createElement(tag); if (cls) e.className = cls; if (testo) e.textContent = testo; return e; }
  /* la riga della pagina che contiene i campi della voce (numero, data, attributi) */
  function rigaCampi(doc) {
    var h = doc.querySelector('td.attribhead'), t = h && h.closest('table');
    return t ? t.parentNode.closest('tr') : null;
  }
  function leggi(doc, id) {
    var riga = rigaCampi(doc);
    if (!riga) return null;
    var v = { id: id, riga: riga, titolo: '', cmd: {} };
    [].forEach.call(riga.querySelectorAll('td.attribname'), function (n) {
      if (n.nextElementSibling && /^(subject|oggetto)\s*:?$/i.test(txt(n))) v.titolo = txt(n.nextElementSibling);
    });
    [].forEach.call(doc.querySelectorAll('td.menuframe a[href]'), function (a) {
      var h = a.getAttribute('href'), k = /^\d+\?cmd=(Rispondi|Modifica|Duplica|Elimina)$/.exec(h);
      if (k) v.cmd[k[1]] = h;
    });
    /* v108 (giro 97 #1): Elimina su ogni voce; se ha risposte lo dice, perche' si cancellano insieme */
    v.figli = [].some.call(riga.querySelectorAll('td.attribhead'), function (h) { return /Risposte:|Reply to this:/.test(txt(h)); });
    return v;
  }
  function testata(v, n, tot) {
    var tr = crea('tr', 'cl-post-riga'), td = crea('td', 'cl-post-cella'), box = crea('section', 'cl-post-testa');
    tr.setAttribute('data-post', v.id); box.id = 'voce-' + v.id; box.tabIndex = -1;
    var t = crea('div', 'cl-post-titolo'), h = crea('h2', '', v.titolo || 'Voce ' + v.id);
    h.id = 'voce-titolo-' + v.id; box.setAttribute('aria-labelledby', h.id);
    t.appendChild(crea('span', 'cl-post-n', n === 1 ? 'Voce principale' : 'Risposta ' + (n - 1) + ' di ' + (tot - 1))); t.appendChild(h);
    box.appendChild(t); td.appendChild(box); tr.appendChild(td);
    return tr;
  }
  /* v120: in fondo a ogni post la barra con i suoi comandi */
  function barra(v, molte) {
    var tr = crea('tr', 'cl-fine-riga'), td = crea('td', 'cl-fine-cella'), nav = crea('nav', 'cl-fine');
    tr.setAttribute('data-post', v.id); nav.setAttribute('aria-label', 'Comandi di: ' + (v.titolo || 'voce ' + v.id));
    ['Rispondi', 'Modifica', 'Duplica', 'Elimina'].forEach(function (k) {
      if (!v.cmd[k]) return;
      var a = crea('a', k === 'Rispondi' ? 'cl-fine-si' : '', k === 'Elimina' && v.figli ? 'Elimina con le risposte' : k); a.href = v.cmd[k]; nav.appendChild(a);
    });
    if (!nav.firstChild) return null;
    if (molte) { var su = crea('a', 'cl-post-su', 'Torna all\'elenco'); su.href = '#'; nav.appendChild(su); }
    td.appendChild(nav); tr.appendChild(td); document.documentElement.classList.add('cl-comandi-post'); return tr;
  }
  /* v124: conversazioni a pagine di 20 post, come nei forum (la voce principale e' il primo post). La pagina e' quella
     che contiene la voce aperta: ogni numero porta alla prima voce di quella pagina, con il suo indirizzo di sempre */
  var PER_PAGINA = 20;
  function indirizzo(v) { return location.pathname.replace(/\d+$/, v.id); }
  function pagine(tutte, qui, quante, rispondi) {
    var tr = crea('tr', 'cl-pagine-riga'), td = crea('td', 'cl-pagine-cella'), nav = crea('nav', 'cl-pagine'), p, prima = 0;
    nav.setAttribute('aria-label', 'Pagine della conversazione');
    if (rispondi && qui > 1) { var r = crea('a', 'cl-pagine-si', 'Rispondi alla voce principale'); r.href = indirizzo(tutte[0]).replace(/^.*\//, '') + '?cmd=Rispondi'; nav.appendChild(r); }
    nav.appendChild(crea('span', 'cl-pagine-n', tutte.length + ' post \u00b7 pagina ' + qui + ' di ' + quante));
    function numero(n, testo, nome) {
      var a = crea('a', 'cl-pagina' + (testo ? ' cl-pagina-freccia' : ''), testo || String(n));
      a.href = indirizzo(tutte[(n - 1) * PER_PAGINA]); a.setAttribute('aria-label', nome || 'Pagina ' + n); a.title = nome || 'Pagina ' + n; nav.appendChild(a);
    }
    if (qui > 1) numero(qui - 1, '\u2039', 'Pagina precedente');
    for (p = 1; p <= quante; p++) {
      if (p !== 1 && p !== quante && Math.abs(p - qui) > 1 && !(p === 2 && qui === 4) && !(p === quante - 1 && qui === quante - 3)) continue;
      if (p - prima > 1) nav.appendChild(crea('span', 'cl-pagine-salto', '\u2026'));
      if (p === qui) { var s = crea('span', 'cl-pagina cl-pagina-qui', String(p)); s.setAttribute('aria-current', 'page'); s.setAttribute('aria-label', 'Pagina ' + p + ', aperta'); nav.appendChild(s); } else numero(p);
      prima = p;
    }
    if (qui < quante) numero(qui + 1, '\u203a', 'Pagina successiva');
    td.appendChild(nav); tr.appendChild(td); return tr;
  }
  function daSola(mia) { var b = barra(mia, false); if (b) mia.riga.parentNode.appendChild(b); }
  function prendi(u) {
    var ctl = window.AbortController ? new AbortController() : null, tmo = setTimeout(function () { if (ctl) ctl.abort(); }, 30000);
    return fetch(u, { credentials: 'same-origin', cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.text(); })
      .then(function (h) { clearTimeout(tmo); return new DOMParser().parseFromString(h, 'text/html'); }, function (e) { clearTimeout(tmo); throw e; });
  }
  function conversazione() {
    var pm = /^\/([^\/]+)\/(\d+)$/.exec(location.pathname);
    if (!pm || /[?&](cmd|printable)=/i.test(location.search) ) return;
    var io = pm[2], mia = leggi(document, io);
    if (!mia) return;
    if (!window.fetch || !window.DOMParser || !document.querySelector('td.threadreply')) { daSola(mia); return; }
    /* l'ordine \u00e8 quello dell'elenco; le bozze (td.threaddraft) e i collegamenti con un comando restano solo nell'elenco */
    var voci = [];
    [].forEach.call(document.querySelectorAll('td.thread, td.threadreply, td.threaddraft'), function (td) {
      if (td.classList.contains('thread')) { voci.push({ id: io, td: td }); return; }
      var a = td.querySelector('a[href]'), m = a && /^\/([^\/]+)\/(\d+)$/.exec(new URL(a.href).pathname);
      /* v105 (fix73): una riga "bozza" senza collegamento alla voce e' la voce aperta */
      if (td.classList.contains('threaddraft') && !m) { if (![].some.call(td.querySelectorAll('a[href]'), function (b) { return /^\/[^\/]+\/\d+$/.test(new URL(b.href).pathname); })) voci.push({ id: io, td: td }); return; }
      if (m && !a.search && a.origin === location.origin) voci.push({ id: m[2], td: td, a: a, u: a.href,
        /* v104 (Codex 92 #1): ELOG scrive un collegamento per l'icona e uno per data e oggetto: valgono tutti e due */
        tutti: [].filter.call(td.querySelectorAll('a[href]'), function (b) { return b.href === a.href; }) });
    });
    if (voci.length < 2 || voci.filter(function (v) { return v.id === io; }).length !== 1) { daSola(mia); return; }
    var tutte = voci, posto = 0; tutte.forEach(function (v, i) { if (v.id === io) posto = i; });
    var qui = Math.floor(posto / PER_PAGINA) + 1, quante = Math.ceil(tutte.length / PER_PAGINA), salto = (qui - 1) * PER_PAGINA;
    voci = tutte.slice(salto, salto + PER_PAGINA);
    var tabella = mia.riga.parentNode, avviso = crea('tr', 'cl-post-avviso'), nota = crea('td', 'cl-post-nota');
    nota.setAttribute('role', 'status'); nota.textContent = 'Carico le altre voci della conversazione\u2026'; avviso.appendChild(nota); tabella.appendChild(avviso);
    var mosso = false, segna = function () { mosso = true; };
    ['wheel', 'touchstart', 'mousedown', 'keydown'].forEach(function (e) { window.addEventListener(e, segna, { passive: true, once: true, capture: true }); });

    /* quattro richieste alla volta: elogd risponde a una per volta */
    var coda = voci.filter(function (v) { return v.id !== io; });
    function operaio() {
      var v = coda.shift();
      if (!v) return Promise.resolve();
      return prendi(v.u).then(function (d) { v.dati = leggi(d, v.id); }).catch(function () {}).then(operaio);
    }
    Promise.all([operaio(), operaio(), operaio(), operaio()]).then(monta).catch(function (e) { if (avviso.parentNode) avviso.parentNode.removeChild(avviso); if (window.console) console.error(e); });

    function monta() {
      var radice = document.documentElement, mieRighe = [], r, primaY;
      avviso.parentNode.removeChild(avviso);
      for (r = mia.riga; r; r = r.nextElementSibling) mieRighe.push(r);
      var rif = mia.riga;
      primaY = rif.getBoundingClientRect().top;
      radice.style.overflowAnchor = 'none';
      var sopra = document.createDocumentFragment(), sotto = document.createDocumentFragment(), dopo = false;
      if (quante > 1) sopra.appendChild(pagine(tutte, qui, quante, false));
      voci.forEach(function (v, i) {
        var dest = dopo ? sotto : sopra;
        if (v.id === io) {
          sopra.appendChild(testata(mia, salto + i + 1, tutte.length)); dopo = true;
          mieRighe.forEach(function (x) { x.setAttribute('data-post', io); });
          var mb = barra(mia, true); if (mb) sotto.appendChild(mb);
          return;
        }
        if (!v.dati) {
          var tr = crea('tr', 'cl-altra'), td = crea('td', 'cl-post-nota', 'Non sono riuscito a caricare questa voce: '), a = crea('a', '', 'aprila da sola');
          a.href = v.u; td.appendChild(a); tr.appendChild(td); dest.appendChild(tr); v.manca = true;
          return;
        }
        var testa = testata(v.dati, salto + i + 1, tutte.length);
        testa.classList.add('cl-altra'); dest.appendChild(testa);
        for (var x = v.dati.riga, y; x; x = x.nextElementSibling) {
          y = document.importNode(x, true);
          y.classList.add('cl-altra'); y.setAttribute('data-post', v.id);
          /* i campi nascosti di ELOG valgono per la voce aperta: quelli delle altre non vanno nel modulo della pagina */
          [].forEach.call(y.querySelectorAll('input[type="hidden"]'), function (q) { q.parentNode.removeChild(q); });
          /* v105 (giro 93 #2): immagini delle altre voci caricate solo quando servono */
          [].forEach.call(y.querySelectorAll('img'), function (q) { q.setAttribute('loading', 'lazy'); });
          [].forEach.call(y.querySelectorAll('a[name^="att"]'), function (q) { q.setAttribute('data-att', q.name); q.removeAttribute('name'); });
          /* "Nascondi" ricaricherebbe la pagina di quell'altra voce */
          [].forEach.call(y.querySelectorAll('span.bytes a[href*="?hide="]'), function (q) { var s = q.closest('span.bytes'); if (s && s.parentNode) s.parentNode.removeChild(s); });
          dest.appendChild(y);
        }
        var vb = barra(v.dati, true); if (vb) { vb.classList.add('cl-altra'); dest.appendChild(vb); }
      });
      if (quante > 1) sotto.appendChild(pagine(tutte, qui, quante, !!mia.cmd.Rispondi));
      tabella.insertBefore(sopra, mia.riga);
      tabella.appendChild(sotto);
      [].forEach.call(tabella.querySelectorAll('tr.cl-altra td.messageframe a[href]'), function (a) {
        if (/^https?:\/\//i.test(a.getAttribute('href')) && a.host !== location.host) { a.target = '_blank'; a.rel = 'noopener'; }
      });
      /* l'elenco in alto scorre fino alla voce; con Ctrl o il tasto centrale si apre da sola, come prima */
      voci.forEach(function (v) {
        if (v.manca) return;
        if (v.id === io) { v.td.classList.add('cl-salta'); v.td.addEventListener('click', function (ev) { if (!ev.target.closest('a')) vai(io, true); }); return; }
        v.tutti.forEach(function (l) {
          l.addEventListener('click', function (ev) {
            if (ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey || ev.target.closest('a') !== l) return;
            ev.preventDefault(); vai(v.id, true);
          });
        });
      });
      [].forEach.call(tabella.querySelectorAll('a.cl-post-su'), function (a) {
        a.addEventListener('click', function (ev) {
          ev.preventDefault();
          scorri(tutte[0].td, true);
          var f = tutte[0].a || tutte[1].a;
          if (f && !f.getClientRects().length) f = document.querySelector('.cl-elenco-b:not([disabled])') || f;
          if (f) f.focus({ preventScroll: true });
        });
      });
      if (mia.figli) [].forEach.call(document.querySelectorAll('td.menuframe a[href$="?cmd=Elimina"]'), function (a) { if (txt(a) === 'Elimina') a.textContent = 'Elimina con le risposte'; });
      if (window.crystalabColori) window.crystalabColori();
      if (window.crystalabUnita) window.crystalabUnita();
      if (window.crystalabScarica) window.crystalabScarica();
      if (window.crystalabFormule) window.crystalabFormule();
      if (window.crystalabFoto) window.crystalabFoto();
      if (window.crystalabDiciture) window.crystalabDiciture();
      if (window.crystalabTestiAllegati) window.crystalabTestiAllegati();
      if (window.crystalabNumeri) window.crystalabNumeri();
      if (window.crystalabGalleria) window.crystalabGalleria();
      /* aperta una risposta: si va a quella; altrimenti la pagina non si muove sotto gli occhi di chi legge */
      var arriva = !mosso && !location.hash && window.pageYOffset < 5 && voci[0].id !== io;
      if (arriva) {
        vai(io, false);
        /* immagini e formule delle voci sopra arrivano dopo e spostano tutto: per qualche secondo si resta sulla voce */
        var fine = Date.now() + 8000;
        var ro = window.ResizeObserver ? new ResizeObserver(function () {
          if (mosso || Date.now() > fine) { ro.disconnect(); radice.style.overflowAnchor = ''; return; }
          vai(io, false);
        }) : null;
        if (ro) { ro.observe(tabella); setTimeout(function () { ro.disconnect(); radice.style.overflowAnchor = ''; }, 8000); return; }
      } else if (window.pageYOffset >= 5) window.scrollBy(0, rif.getBoundingClientRect().top - primaY);
      setTimeout(function () { radice.style.overflowAnchor = ''; }, 0);
    }
    function scorri(el, dolce) {
      var fermo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: dolce && !fermo ? 'smooth' : 'auto', block: 'start' });
    }
    function vai(id, dolce) {
      var el = document.getElementById('voce-' + id);
      if (!el) return;
      scorri(el, dolce);
      if (dolce) el.focus({ preventScroll: true });
    }
  }
  ready(function () { setTimeout(function () { try { conversazione(); } catch (e) { if (window.console) console.error(e); } }, 0); });
})();

/* v102: righe "ad albero" scritte da "Thread display = $entry time | $Subject | $Author":
   data e ora, oggetto, e l'autore staccato a destra */
(function () {
  'use strict';
  function ready(fn) { if (document.readyState !== 'loading') setTimeout(fn, 0); else document.addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }
  var SEP = ' | ';
  function testi(el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), out = [], n;
    while ((n = w.nextNode())) out.push(n);
    return out;
  }
  function riga(td) {
    if (td.classList.contains('cl-al')) return;
    var t = testi(td), primo = null, ultimo = null, i;
    for (i = 0; i < t.length; i++) if (t[i].nodeValue.indexOf(SEP) >= 0) { primo = t[i]; break; }
    for (i = t.length - 1; i >= 0; i--) if (t[i].nodeValue.indexOf(SEP) >= 0) { ultimo = t[i]; break; }
    if (!primo) return;
    var p = primo.nodeValue.indexOf(SEP), q = ultimo.nodeValue.lastIndexOf(SEP);
    if (primo === ultimo && p === q) return;
    var data = primo.nodeValue.slice(0, p).replace(/^\s+/, '');
    if (!/^\d{1,2}\/\d{1,2}\/\d{4} \d{1,2}:\d{2}$/.test(data)) return;
    /* autore: dall'ultimo separatore alla fine di quel testo (dopo vengono solo le graffette) */
    var aut = ultimo.nodeValue.slice(q + SEP.length).replace(/[\s\u00a0]+$/, '');
    ultimo.nodeValue = ultimo.nodeValue.slice(0, q) + '\u00a0';
    var rest = primo.nodeValue.slice(p + SEP.length);
    primo.nodeValue = rest;
    var sd = document.createElement('span'); sd.className = 'cl-al-data'; sd.textContent = data;
    primo.parentNode.insertBefore(sd, primo);
    /* v107 (giro 96 #2): nei risultati da tutti i logbook, accanto all'autore il logbook della voce */
    if (/[?&]all=1(&|$)/.test(location.search)) {
      var la = td.querySelector('a[href]'), lm = la && /^\/([^\/]+)\/\d+$/.exec(new URL(la.href).pathname), ln = '';
      if (lm) { try { ln = decodeURIComponent(lm[1].replace(/\+/g, '%20')); } catch (e) { ln = lm[1]; } }
      if (ln) aut = ln + (aut ? ' \u00b7 ' + aut : '');
    }
    if (aut) {
      var sa = document.createElement('span'); sa.className = 'cl-al-aut'; sa.textContent = aut;
      td.insertBefore(sa, td.firstChild);
    }
    /* v105 (giro 93 #4): una bozza si riconosceva solo dal colore di fondo */
    if (td.classList.contains('threaddraft') && !td.querySelector('.cl-bozza-tag')) {
      var tb = document.createElement('span'); tb.className = 'cl-bozza-tag'; tb.textContent = 'Bozza';
      tb.style.cssText = 'display:inline-block;background:#efe7da;color:#6b5a44;border:1px solid #d8cbb6;border-radius:3px;padding:0 6px;margin-right:6px;font-size:.85em;font-weight:600;';
      sd.parentNode.insertBefore(tb, sd.nextSibling);
    }
    td.classList.add('cl-al');
  }
  ready(function () {
    try { [].forEach.call(document.querySelectorAll('td.thread, td.threadreply, td.threadh, td.threadreplyh, td.threaddraft'), riga); }
    catch (e) { if (window.console) console.error(e); }
  });
  window.crystalabAlbero = function (radice) { [].forEach.call((radice || document).querySelectorAll('td.thread, td.threadreply, td.threadh, td.threadreplyh, td.threaddraft'), riga); };
})();

/* v103: il contenuto degli allegati di testo (.txt, .dat, .csv...) resta chiuso: si apre con "Mostra il contenuto" */
(function () {
  'use strict';
  function ready(fn) { if (document.readyState !== 'loading') setTimeout(fn, 0); else document.addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function chiudi() {
    [].forEach.call(document.querySelectorAll('td.messageframe'), function (td) {
      if (td.querySelector('details.cl-att-testo')) return;
      var anc = null, pre = null, nota = null, c;
      for (c = td.firstElementChild; c; c = c.nextElementSibling) {
        if (!anc && c.tagName === 'A' && /^att\d+$/.test(c.getAttribute('name') || c.getAttribute('data-att') || '')) anc = c;
        else if (!pre && c.tagName === 'PRE' && c.classList.contains('messagepre')) pre = c;
        else if (!nota && c.classList.contains('cl-att-lines')) nota = c;
      }
      if (!anc || !pre) return;
      var testo = pre.textContent.replace(/\n$/, '');
      var righe = testo ? testo.split('\n').length : 0, nt = nota ? nota.textContent : '', m = /(\d+)/.exec(nt), piu = 0;
      /* v104 (Codex 92 #4): una sola riga in piu' e' "un'altra riga" (v79), senza cifre */
      if (/un'altra riga/.test(nt)) piu = 1;
      else if (m && /more|altre/.test(nt)) piu = parseInt(m[1], 10);
      if (piu) {
        righe += piu;
        nota.textContent = piu === 1 ? "\u2026 un'altra riga: per vederla apri il file" : "\u2026 altre " + num(piu) + " righe: per vederle tutte apri il file";
      }
      if (!righe) return;
      var d = document.createElement('details'), s = document.createElement('summary');
      d.className = 'cl-att-testo';
      var chiusa = 'Mostra il contenuto (' + num(righe) + (righe === 1 ? ' riga)' : ' righe)');
      s.textContent = chiusa;
      d.appendChild(s);
      td.insertBefore(d, pre);
      d.appendChild(pre);
      if (nota) d.appendChild(nota);
      d.addEventListener('toggle', function () { s.textContent = d.open ? 'Nascondi il contenuto' : chiusa; });
    });
  }
  window.crystalabTestiAllegati = function () { try { chiudi(); } catch (e) { if (window.console) console.error(e); } };
  ready(window.crystalabTestiAllegati);
})();

/* v116: pagina di una voce: l'elenco della conversazione parte chiuso (si vedono la prima voce e quella aperta);
   v118: numero di risposte e pulsanti "Espandi" e "Comprimi" (icone) sulla riga della prima voce */
(function () {
  'use strict';
  function ready(fn) { if (document.readyState !== 'loading') setTimeout(fn, 0); else document.addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }
  function elenco() {
    if (!/^\/[^\/]+\/\d+$/.test(location.pathname) || /[?&](cmd|printable)=/i.test(location.search) || document.querySelector('.cl-elenco')) return;
    var primo = document.querySelector('td.thread, td.threadreply, td.threaddraft'), tab = primo && primo.closest('table');
    if (!tab) return;
    var righe = [].filter.call(tab.rows, function (r) { return r.querySelector('td.thread, td.threadreply, td.threaddraft'); });
    /* la voce aperta non ha il collegamento a se stessa */
    function aperta(r) {
      return !!r.querySelector('td.thread') || ![].some.call(r.querySelectorAll('a[href]'), function (a) { return /^\/[^\/]+\/\d+$/.test(new URL(a.href).pathname); });
    }
    var via = righe.filter(function (r, i) { return i > 0 && !aperta(r); });
    if (!via.length) return;
    var td = document.createElement('span'), n = document.createElement('span'), quante = righe.length - 1;
    td.className = 'cl-elenco'; n.className = 'cl-elenco-n';
    n.textContent = quante === 1 ? '1 risposta' : quante + ' risposte';
    function pulsante(t, forma, f) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'cl-elenco-b'; b.title = t; b.setAttribute('aria-label', t);
      b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + forma + '"/></svg>';
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); f(); }); td.appendChild(b); return b;
    }
    td.appendChild(n);
    var apri = pulsante("Espandi l'elenco delle risposte", 'M6 5l6 6 6-6M6 13l6 6 6-6', function () { mostra(true); chiudi.focus(); }), chiudi = pulsante("Comprimi l'elenco delle risposte", 'M6 11l6-6 6 6M6 19l6-6 6 6', function () { mostra(false); apri.focus(); });
    function mostra(si) {
      via.forEach(function (r) { r.classList.toggle('cl-elenco-via', !si); });
      apri.disabled = si; chiudi.disabled = !si;
    }
    mostra(false);
    (righe[0].querySelector('td.thread, td.threadreply, td.threaddraft') || righe[0].cells[0]).appendChild(td);
  }
  ready(function () { try { elenco(); } catch (e) { if (window.console) console.error(e); } });
})();

/* v117: nella testata di una voce le risposte si chiamano 1, 2, 3... (il posto che hanno nella conversazione: se una si
   cancella gli altri numeri scalano da soli); il collegamento usa sempre l'ID, che resta scritto in piccolo in fondo */
(function () {
  'use strict';
  function ready(fn) { if (document.readyState !== 'loading') setTimeout(fn, 0); else document.addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }
  var VOCE = /^\/([^\/]+)\/(\d+)$/;
  function numero(a) { var u = new URL(a.href), m = VOCE.exec(u.pathname); return m && !u.search && u.origin === location.origin ? m[2] : ''; }
  function numeri() {
    var pm = VOCE.exec(location.pathname);
    if (!pm || /[?&](cmd|printable)=/i.test(location.search)) return;
    /* lo stesso ordine di "Risposta 3 di 10": quello dell'elenco in alto; le bozze senza collegamento non contano */
    var posto = {}, n = 0;
    [].forEach.call(document.querySelectorAll('td.thread, td.threadreply, td.threaddraft'), function (td) {
      var l = [].filter.call(td.querySelectorAll('a[href]'), function (a) { return VOCE.test(new URL(a.href).pathname); });
      var id = td.classList.contains('thread') || !l.length ? pm[2] : numero(l[0]);
      if (id && !(id in posto)) posto[id] = n++;
    });
    [].forEach.call(document.querySelectorAll('td.attribhead'), function (h) {
      if (h.classList.contains('cl-numeri')) return;
      h.classList.add('cl-numeri');
      [].forEach.call(h.querySelectorAll('a[href]'), function (a) {
        var id = numero(a);
        if (!id || !(id in posto) || a.textContent.trim() !== id) return;
        a.textContent = posto[id] ? String(posto[id]) : 'voce principale';
        a.title = (posto[id] ? 'Risposta ' + posto[id] : 'Voce principale') + ' (ID ' + id + ')';
        a.setAttribute('aria-label', a.title);
      });
      /* "ID messaggio: 6" passa in fondo, in piccolo */
      for (var x = h.firstChild; x; x = x.nextSibling) {
        if (x.nodeType !== 3 || !/(ID messaggio|Message ID):/.test(x.nodeValue)) continue;
        var b = x.nextSibling, s = document.createElement('span');
        if (!b || b.nodeName !== 'B' || !/^\d+$/.test(b.textContent.trim())) return;
        s.className = 'cl-id'; s.textContent = 'ID messaggio ' + b.textContent.trim();
        s.title = 'Numero fisso di questa voce: non cambia mai, usalo per citarla';
        if (b.nextSibling && b.nextSibling.nodeType === 3) b.nextSibling.nodeValue = b.nextSibling.nodeValue.replace(/^[\s\u00a0]+/, '');
        x.nodeValue = x.nodeValue.replace(/(ID messaggio|Message ID):[\s\u00a0]*/, '');
        h.removeChild(b); h.appendChild(s);
        return;
      }
    });
  }
  window.crystalabNumeri = function () { try { numeri(); } catch (e) { if (window.console) console.error(e); } };
  ready(window.crystalabNumeri);
})();

/* v120: gli allegati di una voce affiancati, come in Gmail; i collegamenti del testo che portano a un allegato diventano
   rimandi (con la miniatura, se e' un'immagine); il nome del logbook riporta al logbook */
(function () {
  'use strict';
  function ready(fn) { if (document.readyState !== 'loading') setTimeout(fn, 0); else document.addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }
  function crea(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
  var FOTO = /\.(png|jpe?g|gif|webp|bmp|svg|avif)$/i, AUDIO = /\.(m4a|mp3|webm|ogg|oga|opus|wav|aac)$/i;
  /* "261223_164336/foto.jpg": lo stesso file, comunque sia scritto l'indirizzo */
  function chiave(u) {
    try { var x = new URL(u, location.href), m = x.origin === location.origin && /\/(\d{6}_\d{6})[\/_]([^\/]+)$/.exec(decodeURIComponent(x.pathname.replace(/\+/g, ' '))); return m ? m[1] + '/' + m[2] : ''; } catch (e) { return ''; }
  }
  function scheda(k, nome, url) {
    var li = crea('li', 'cl-gal'); li.setAttribute('data-file', k); li.tabIndex = -1;
    var su = crea('div', 'cl-gal-su'), giu = crea('div', 'cl-gal-giu'); li.appendChild(su); li.appendChild(giu);
    li._su = su; li._giu = giu; li._nome = nome; li._url = url; return li;
  }
  function segno(li) {   /* niente anteprima: un riquadro con il tipo del file */
    if (li._su.firstChild) return;
    var e = (/\.([a-z0-9]{1,5})$/i.exec(li._nome) || [])[1], a = crea('a', 'cl-gal-tipo', e ? e.toUpperCase() : 'FILE');
    a.href = li._url; a.target = '_blank'; a.tabIndex = -1; a.setAttribute('aria-hidden', 'true'); li._su.appendChild(a);
  }
  function galleria() {
    if (!/^\/[^\/]+\/\d+$/.test(location.pathname) || /[?&](cmd|printable)=/i.test(location.search)) return;
    var h = document.querySelector('td.attribhead'), t = h && h.closest('table'), corpo = t && t.parentNode.closest('tr') && t.parentNode.closest('tr').parentNode;
    if (!corpo) return;
    var gruppi = [], g = null;
    [].slice.call(corpo.children).forEach(function (r) {
      var post = r.getAttribute('data-post') || '', testa = r.querySelector('td.attribhead');
      if (testa || !g || g.post !== post) { if (testa || g) { g = { post: post, righe: [], testo: null, lista: null }; gruppi.push(g); } }
      if (g) g.righe.push(r);
    });
    gruppi.forEach(function (g) {
      var riga = null, ul = null, schede = {}, i, r, n, v, a, li;
      function lista(prima) {
        if (ul) return;
        riga = crea('tr', 'cl-gal-riga'); if (g.post) riga.setAttribute('data-post', g.post);
        if (g.righe[0].classList.contains('cl-altra')) riga.classList.add('cl-altra');
        var td = crea('td', 'attachmentframe cl-gal-cella'); ul = crea('ul', 'cl-galleria'); ul.setAttribute('aria-label', 'Allegati'); td.appendChild(ul); riga.appendChild(td);
        prima.parentNode.insertBefore(riga, prima);
      }
      for (i = 0; i < g.righe.length; i++) {
        r = g.righe[i];
        if (r.classList.contains('cl-gal-riga')) { riga = r; ul = r.querySelector('ul'); [].forEach.call(ul.children, function (x) { schede[x.getAttribute('data-file')] = x; }); continue; }
        if (!g.testo && r.children.length === 1 && r.firstElementChild.classList.contains('messageframe') && !r.querySelector('a[name^="att"], a[data-att]')) { g.testo = r.firstElementChild; continue; }
        n = r.querySelector('table.listframe td.attribname'); v = n && n.nextElementSibling;
        if (!n || !/^(Allegato|Attachment)\s+\d+:/.test(n.textContent.trim()) || !v) continue;
        a = v.querySelector('a[href]'); if (!a || !chiave(a.href)) continue;
        lista(r);
        li = scheda(chiave(a.href), a.textContent.trim(), a.href); schede[chiave(a.href)] = li;
        a.classList.add('cl-gal-nome'); a.title = a.textContent.trim(); li._giu.appendChild(a);
        var peso = [].filter.call(v.querySelectorAll('span.bytes'), function (x) { return !x.querySelector('a'); })[0]; if (peso) li._giu.appendChild(peso);
        [].forEach.call(v.querySelectorAll('.cl-voce-audio'), function (x) { li.appendChild(x); li.classList.add('cl-gal-largo'); });
        var q = g.righe[i + 1], cella = q && q.children.length === 1 ? q.firstElementChild : null;
        if (cella && cella.querySelector('a[name^="att"], a[data-att]')) {
          var foto = [].slice.call(cella.querySelectorAll('img'));
          [].slice.call(cella.childNodes).forEach(function (x) { if (x.nodeType === 1) (x.tagName === 'A' ? li._su : li).appendChild(x); });
          foto.forEach(function (x, k) { if (k) (x.closest('a') && x.closest('a').querySelectorAll('img').length === 1 ? x.closest('a') : x).classList.add('cl-gal-via'); });
          if (!foto.length) { [].slice.call(li._su.childNodes).forEach(function (x) { li.appendChild(x); }); }
          q.parentNode.removeChild(q); i++;
        }
        segno(li); ul.appendChild(li); r.parentNode.removeChild(r);
      }
      if (g.testo) rimandi(g, schede, function (k, nome, url, im) {
        /* immagine nel testo e anche fra gli allegati: ELOG in fondo non la ripete, la si aggiunge qui */
        var dopo = g.testo.parentNode; if (!ul) { if (dopo.nextElementSibling) lista(dopo.nextElementSibling); else { lista(dopo); dopo.parentNode.insertBefore(dopo, riga); } }
        var x = scheda(k, nome, url), l = crea('a'), m = crea('img'), z = crea('a', 'cl-gal-nome', nome);
        l.href = url; m.src = im.src; m.alt = nome; m.setAttribute('loading', 'lazy'); l.appendChild(m); x._su.appendChild(l);
        z.href = url; z.target = '_blank'; z.title = nome; x._giu.appendChild(z); ul.appendChild(x); schede[k] = x; return x;
      });
    });
    if (window.crystalabFoto) window.crystalabFoto();
  }
  function rimandi(g, schede, aggiungi) {
    var nel = {};
    [].forEach.call(g.testo.querySelectorAll('img[src]'), function (x) { var k = chiave(x.src); if (k && !x.closest('.cl-rimando')) nel[k] = x; });
    [].slice.call(g.testo.querySelectorAll('a[href]')).forEach(function (a) {
      if (a.classList.contains('cl-rimando-nome') || a.closest('.cl-rimando, .cl-voce-audio') || a.querySelector('img')) return;
      var k = chiave(a.href), nome = k.slice(14); if (!k || AUDIO.test(nome)) return;
      var li = schede[k]; if (!li && nel[k]) li = aggiungi(k, nome, a.href, nel[k]);
      if (!li) return;
      var s = crea('span', 'cl-rimando'), im = li.querySelector('.cl-gal-su img');
      a.parentNode.insertBefore(s, a);
      if (FOTO.test(nome) && im && !nel[k]) {
        var l = crea('a', 'cl-rimando-foto'), m = crea('img'); l.href = a.href; m.src = im.src; m.alt = nome; l.appendChild(m); s.appendChild(l);
      }
      s.appendChild(a); a.classList.add('cl-rimando-nome'); a.title = 'Vai all\u2019allegato ' + nome;
      a.addEventListener('click', function (ev) {
        if (ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;   /* Ctrl+clic apre il file */
        ev.preventDefault();
        var fermo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        li.scrollIntoView({ behavior: fermo ? 'auto' : 'smooth', block: 'center' }); li.focus({ preventScroll: true });
        li.classList.add('cl-gal-qui'); setTimeout(function () { li.classList.remove('cl-gal-qui'); }, 2500);
      });
    });
  }
  function nome() {
    var t = document.querySelector('td.title1'), f = document.forms.form1, pm = /^\/([^\/]+)\//.exec(location.pathname);
    if (!t || !pm || t.querySelector('a') || (f && f.elements.Text) || !(document.querySelector('td.attribhead') || /[?&]cmd=/.test(location.search))) return;
    var e = document.querySelector('td.menuframe a[href^=".?id="]'), a = crea('a', 'cl-torna', t.textContent.replace(/\u00a0/g, ' ').trim());
    if (!a.textContent) return;
    a.href = e ? e.getAttribute('href') : '/' + pm[1] + '/'; a.title = 'Torna al logbook'; t.textContent = '\u00a0\u00a0'; t.appendChild(a);
    if (e) document.documentElement.classList.add('cl-senza-elenca');
  }
  window.crystalabGalleria = function () { try { galleria(); } catch (e) { if (window.console) console.error(e); } };
  ready(function () { try { nome(); } catch (e) { if (window.console) console.error(e); } setTimeout(window.crystalabGalleria, 0); });
})();

/* v126: nell'elenco ad albero chiuso ELOG scrive un "+" davanti alle voci che hanno risposte, senza dire quante.
   Al suo posto, a destra del titolo, "N risposte" (contate dalla stessa pagina con expand=1). */
(function () {
  'use strict';
  function ready(fn) { if (document.readyState !== 'loading') setTimeout(fn, 0); else document.addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }
  var SEL = 'td.thread, td.threadh, td.threaddraft';
  function idDi(td) {
    var a = td.querySelector('a[href]'), m = a && /\/(\d+)$/.exec(a.getAttribute('href').split('?')[0]);
    return m ? m[1] : null;
  }
  /* il "+" e' un testo subito dopo l'autore (o all'inizio della cella) */
  function segno(td) {
    for (var n = td.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 1) { if (n.classList && n.classList.contains('cl-al-aut')) continue; return null; }
      if (n.nodeType === 3) { if (/^[\s\u00a0]*\+[\s\u00a0]*$/.test(n.nodeValue)) return n; if (/\S/.test(n.nodeValue.replace(/\u00a0/g, ''))) return null; }
    }
    return null;
  }
  function etichetta(td, n) {
    if (td.querySelector('.cl-risp')) return;
    var tit = td.querySelector('a .cl-al-data'), link = tit ? tit.parentNode : td.querySelectorAll('a[href]')[1] || td.querySelector('a[href]');
    if (!link) return;
    var a = document.createElement('a');
    a.className = 'cl-risp'; a.href = link.getAttribute('href');
    a.textContent = n == null ? 'risposte' : (n === 1 ? '1 risposta' : n + ' risposte');
    a.title = 'Apri la voce con le risposte';
    a.style.cssText = 'display:inline-block;margin:0 6px 0 4px;padding:0 7px;border:1px solid var(--line-2,#d8cbb6);border-radius:999px;font-size:.82em;font-weight:600;line-height:1.5;color:var(--ink-2,#6b5a44) !important;background:var(--surface,#fff);white-space:nowrap;vertical-align:1px;text-decoration:none;';
    link.parentNode.insertBefore(a, link.nextSibling);
  }
  function conta(doc) {
    var mappa = {}, radice = null;
    [].forEach.call(doc.querySelectorAll('td.thread, td.threadh, td.threadreply, td.threadreplyh, td.threaddraft'), function (td) {
      var risposta = td.classList.contains('threadreply') || td.classList.contains('threadreplyh');
      if (td.classList.contains('threaddraft')) return; /* le bozze non contano */
      if (!risposta) { radice = idDi(td); if (radice) mappa[radice] = 0; return; }
      if (radice) mappa[radice]++;
    });
    return mappa;
  }
  function risposte() {
    if (/[?&]expand=1(&|$)/.test(location.search)) return;
    var celle = [].filter.call(document.querySelectorAll(SEL), function (td) { return segno(td); });
    if (!celle.length) return;
    celle.forEach(function (td) { var s = segno(td); if (s) s.parentNode.removeChild(s); etichetta(td, null); });
    var u = new URL(location.href); u.searchParams.set('expand', '1');
    fetch(u.href, { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.text() : Promise.reject(r.status); }).then(function (h) {
      var mappa = conta(new DOMParser().parseFromString(h, 'text/html'));
      celle.forEach(function (td) {
        var id = idDi(td), a = td.querySelector('.cl-risp');
        if (a && id && mappa[id] > 0) a.textContent = mappa[id] === 1 ? '1 risposta' : mappa[id] + ' risposte';
      });
    }).catch(function () {});
  }
  ready(function () { setTimeout(function () { try { risposte(); } catch (e) { if (window.console) console.error(e); } }, 0); });
})();

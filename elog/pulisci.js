/* Toglie dai testi delle voci tutto quello che potrebbe eseguire comandi nel browser di chi legge (script, onclick, javascript:, moduli...).
   Passa solo cio' che e' nell'elenco; il resto del testo rimane identico. */
'use strict';
const Pulisci = (() => {
  const TAG = new Set(('a abbr acronym address article aside b bdi bdo big blockquote br caption center cite code col colgroup dd del details dfn dir div dl dt em figcaption figure font footer h1 h2 h3 h4 h5 h6 header hr i img ins kbd li mark menu nav ol p pre q rp rt ruby s samp section small span strike strong sub summary sup table tbody td tfoot th thead time tr tt u ul var wbr').split(' '));
  /* di questi si butta anche il contenuto */
  const VIA = 'script|style|title|textarea|iframe|noscript|noembed|noframes|xmp|plaintext|template|object|svg|math|select|audio|video|canvas';
  const ATT = new Set(('class style title dir lang align valign width height border cellpadding cellspacing bgcolor bordercolor color face size colspan rowspan rules frame scope summary alt src href target rel id start type value hspace vspace nowrap span clear datetime cite background noshade compact reversed open name').split(' '));
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", colon: ':', tab: '\t', newline: '\n', sol: '/', bsol: '\\', num: '#', quest: '?', equals: '=', lpar: '(', rpar: ')', nbsp: '\u00a0' };
  for (const [k, v] of [['agrave', 'à'], ['egrave', 'è'], ['eacute', 'é'], ['igrave', 'ì'], ['ograve', 'ò'], ['ugrave', 'ù'], ['percnt', '%'], ['plus', '+'], ['period', '.'], ['comma', ','], ['semi', ';'], ['lowbar', '_'], ['hyphen', '-'], ['commat', '@']]) ENT[k] = v;
  /* senza il punto e virgola il browser ne riconosce solo alcuni: "?a=1&tab=2" resta com'e' */
  const SENZA = /^(amp|lt|gt|quot|AMP|LT|GT|QUOT|nbsp|[aeiou]grave|eacute)$/;
  const leggi = s => s.replace(/&#x([0-9a-f]+);?|&#(\d+);?|&([a-z]+);?/gi, (m, x, d, n, i, t) => { if (n) { if (!m.endsWith(';') && (!SENZA.test(n) || /[=0-9]/.test(t[i + m.length] || ''))) return m; const e = ENT[/^(AMP|LT|GT|QUOT|Tab|NewLine)$/.test(n) ? n.toLowerCase() : n]; return e === undefined ? m : e; } const c = x ? parseInt(x, 16) : +d; return c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : ''; });
  /* un collegamento non deve far partire un comando del logbook */
  function comando(q) { for (const [k, w] of new URLSearchParams(q)) if (/^(j|a|sm)?cmd$/i.test(k) && !/^(Cerca|Find|Nuovo|New|Aiuto|Help)$/i.test(w) || /^(confirm|config|cfgpage)$/i.test(k)) return true; return false; }
  const IND = /^(src|href|background|cite)$/, SEMPLICE = /^<[a-zA-Z][a-zA-Z0-9]*(?: [a-zA-Z][\w-]*(?:="(?:[^"<>&\x00-\x1f]|&(?:amp|quot|lt|gt|nbsp|#39);)*")?)*(?: ?\/)?>$/;
  function indirizzo(v, tag, nome) {
    const u = leggi(v).replace(/[\u0000-\u0020\u007f-\u00a0\u2028\u2029]+/g, ''), s = /^([^:\/?#]*):/.exec(u);
    try { const x = new URL(u, self.location.origin + '/a/'); if (/^https?:$/.test(x.protocol) && x.host === self.location.host) return !comando(x.search); } catch (e) { return false; }
    if (s) return /^(https?|mailto|ftps?|tel|file|elog)$/i.test(s[1]) || tag === 'img' && nome === 'src' && /^data:image\/(png|jpe?g|gif|webp|bmp)[;,]/i.test(u);
    return true;
  }
  const buono = (tag, n, v) => (ATT.has(n) || /^data-(?!cke|bs|cl)[a-z0-9-]+$/.test(n)) && !(n === 'name' && tag !== 'a') &&
    (IND.test(n) ? indirizzo(v, tag, n) : n === 'style' ? !/url\s*\(|image-set|@import|expression|javascript|behavior|-moz-binding|position\s*:\s*(fixed|sticky)/i.test(leggi(v).replace(/\\|\/\*[\s\S]*?\*\//g, '')) : true);
  function apre(intero, tag, resto) {
    /* solo gli spazi che l'HTML riconosce: \s ne accetta altri, e i due leggerebbero cose diverse */
    const re = /[ \t\n\f\r\/]+([a-zA-Z_][\w:.-]*)(?:[ \t\n\f\r]*=[ \t\n\f\r]*(?:"([^"]*)"|'([^']*)'|([^ \t\n\f\r"'=<>`]+)))?/y;
    let i = 0, m, ok = true, r = '<' + tag; const visti = new Set();
    for (;;) {
      re.lastIndex = i; m = re.exec(resto);
      if (!m) { if (!/^[ \t\n\f\r\/]*$/.test(resto.slice(i))) { ok = false; const j = resto.slice(i + 1).search(/[ \t\n\f\r]/); if (j < 0) break; i += j + 1; continue; } break; }
      i = re.lastIndex;
      const n = m[1].toLowerCase(), v = m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4] || '';
      if (visti.has(n) || !buono(tag, n, v)) { ok = false; continue; }
      visti.add(n);
      /* quello che si e' controllato e' esattamente quello che il browser leggera' */
      r += ` ${n}="${IND.test(n) || n === 'style' ? leggi(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : v.replace(/"/g, '&quot;').replace(/</g, '&lt;')}"`;
    }
    return ok && SEMPLICE.test(intero) ? intero : r + (/\/\s*$/.test(resto) ? ' />' : '>');
  }
  return t => {
    t = String(t == null ? '' : t).replace(/\u0000/g, '');
    if (!t.includes('<')) return t;
    /* prima gli elementi da buttare col loro contenuto (anche se non chiusi), finche' non ne resta nessuno */
    const RE = new RegExp(`<!--[\\s\\S]*?(?:-->|$)|<(${VIA})(?![\\w:-])[\\s\\S]*?(?:<\\/\\1(?![\\w:-])[^>]*>|$)|<(\\/?)([a-zA-Z][\\w:-]*)((?:[^<>"']|"[^"]*"|'[^']*')*)>|<`, 'gi');
    return t.replace(RE, (m, via, chiude, tag, resto) => {
      if (via || m.startsWith('<!--')) return '';
      if (!tag) return '&lt;';
      tag = tag.toLowerCase(); if (!TAG.has(tag)) return '';
      return chiude ? `</${tag}>` : apre(m, tag, resto);
    });
  };
})();

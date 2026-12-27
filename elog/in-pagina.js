/* Il logbook senza service worker: si usa solo quando il browser non lo lascia partire. Ogni indirizzo del sito apre la pagina
   d'avvio, che carica questo file: qui si chiede la pagina al motore (motore-pagina.js) e la si scrive al suo posto. */
(function () {
  'use strict';
  var CASA = location.origin, w, attese = {}, conta = 0, VUOTA = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  function memoria(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} return null; }
  /* gli indirizzi a cui risponde il motore: la stessa regola di elog-sw.js */
  function suo(u) {
    var x; try { x = new URL(u, document.baseURI); } catch (e) { return ''; }
    if (x.origin !== CASA) return '';
    var p = x.pathname.split('/').slice(1);
    return /^(elog|ckeditor|icons|mathjax|progress)$/.test(p[0]) || p.length === 1 && /\.\w{2,5}$/.test(p[0]) && p[0] !== 'index.html' ? '' : x.href;
  }
  function chiedi(d, segnale) {
    return new Promise(function (ok, ko) {
      d.n = ++conta; attese[d.n] = [ok, ko];
      if (segnale) { if (segnale.aborted) return ko(new DOMException('Annullata', 'AbortError')); segnale.addEventListener('abort', function () { delete attese[d.n]; ko(new DOMException('Annullata', 'AbortError')); }); }
      w.postMessage(d);
    }).then(function (r) { r.t = new Headers(r.testate); return r; });
  }
  /* come il browser: dopo un rinvio si chiede la pagina nuova */
  function segui(d, segnale, giri) {
    return chiedi(d, segnale).then(function (r) {
      var l = r.stato >= 300 && r.stato < 400 && r.t.get('Location'); r.url = new URL(d.url, CASA).href;
      if (!l || giri > 5) return r;
      return segui({ url: l, metodo: 'GET', da: d.da, per: d.per }, segnale, (giri || 0) + 1).then(function (x) { x.rinviata = true; return x; });
    });
  }
  /* i campi di un modulo, con gli a capo scritti come li spedisce il browser */
  function campi(f) { var l = []; f.forEach(function (v, k) { l.push([k, typeof v === 'string' ? v.replace(/\r\n|\r|\n/g, '\r\n') : v]); }); return l; }
  function corpo(d, b) {
    if (b == null) return Promise.resolve(d);
    if (b instanceof FormData) { d.campi = campi(b); return Promise.resolve(d); }
    if (b instanceof URLSearchParams) b = String(b);
    return new Response(b).arrayBuffer().then(function (x) { d.corpo = x; return d; });
  }

  /* ---- richieste fatte dalle pagine: fetch e XMLHttpRequest ---- */
  var fetchVero = window.fetch.bind(window);
  function mioFetch(a, o) {
    var q = a instanceof Request ? a : null, u = suo(q ? q.url : a); o = o || {};
    if (!u) return fetchVero(a, o);
    var m = String(o.method || q && q.method || 'GET').toUpperCase(), h = {};
    new Headers(o.headers || q && q.headers || {}).forEach(function (v, k) { h[k] = v; });
    return (q && m !== 'GET' && o.body == null ? q.arrayBuffer() : Promise.resolve(o.body)).then(function (b) { return corpo({ url: u, metodo: m, da: location.href, per: '', testate: h }, b); })
      .then(function (d) { return segui(d, o.signal || q && q.signal); }).then(function (r) {
        var x = new Response(/^(204|205|304)$/.test(r.stato) ? null : r.corpo, { status: r.stato, headers: r.t });
        Object.defineProperty(x, 'url', { value: r.url }); Object.defineProperty(x, 'redirected', { value: !!r.rinviata }); return x;
      }, function (e) { throw e.name === 'AbortError' ? e : new TypeError('Failed to fetch'); });
  }
  function xhr() {
    var P = XMLHttpRequest.prototype, V = {}; ['open', 'send', 'abort', 'setRequestHeader', 'getResponseHeader', 'getAllResponseHeaders'].forEach(function (k) { V[k] = P[k]; });
    var metti = function (x, k, v) { Object.defineProperty(x, k, { value: v, configurable: true }); };
    P.open = function (m, u) {
      var s = suo(u); this._mio = s ? { metodo: String(m).toUpperCase(), url: s, h: {} } : null;
      if (!s) return V.open.apply(this, arguments);
      metti(this, 'readyState', 1); metti(this, 'status', 0); metti(this, 'responseText', ''); metti(this, 'response', '');
      this.dispatchEvent(new Event('readystatechange'));
    };
    P.setRequestHeader = function (k, v) { if (this._mio) this._mio.h[k.toLowerCase()] = v; else V.setRequestHeader.apply(this, arguments); };
    P.send = function (b) {
      var x = this, s = x._mio; if (!s) return V.send.apply(x, arguments);
      var ferma = x.timeout > 0 ? setTimeout(function () { fine('timeout'); }, x.timeout) : 0;
      function fine(tipo) { if (x._mio !== s || s.chiusa) return; s.chiusa = true; clearTimeout(ferma); metti(x, 'readyState', 4); ['readystatechange', tipo, 'loadend'].forEach(function (t) { x.dispatchEvent(/^r/.test(t) ? new Event(t) : new ProgressEvent(t)); }); }
      s.fine = fine;
      corpo({ url: s.url, metodo: s.metodo, da: location.href, per: '', testate: s.h }, b).then(function (d) { return segui(d); }).then(function (r) {
        if (x._mio !== s || s.chiusa) return;
        s.t = r.t; var testo = new TextDecoder().decode(r.corpo), n = r.corpo.byteLength;
        metti(x, 'status', r.stato); metti(x, 'statusText', r.stato === 200 ? 'OK' : ''); metti(x, 'responseURL', r.url);
        if (!x.responseType || x.responseType === 'text') metti(x, 'responseText', testo);
        metti(x, 'response', x.responseType === 'arraybuffer' ? r.corpo : x.responseType === 'blob' ? new Blob([r.corpo], { type: r.t.get('Content-Type') || '' }) : x.responseType === 'json' ? JSON.parse(testo) : testo);
        x.upload.dispatchEvent(new ProgressEvent('progress', { lengthComputable: true, loaded: n || 1, total: n || 1 })); fine('load');
      }).catch(function () { fine('error'); });
    };
    P.abort = function () { var s = this._mio; if (!s) return V.abort.apply(this, arguments); if (s.fine) s.fine('abort'); };
    P.getResponseHeader = function (k) { return this._mio ? this._mio.t ? this._mio.t.get(k) : null : V.getResponseHeader.apply(this, arguments); };
    P.getAllResponseHeaders = function () { if (!this._mio) return V.getAllResponseHeaders.apply(this, arguments); var l = ''; if (this._mio.t) this._mio.t.forEach(function (v, k) { l += k + ': ' + v + '\r\n'; }); return l; };
  }

  /* ---- immagini e audio: il contenuto arriva dal motore; per chi legge "src" l'indirizzo resta quello vero ---- */
  var veri = {}, copie = {}, aspetta = new WeakMap();
  function copia(u) {
    return copie[u] || (copie[u] = segui({ url: u, metodo: 'GET', da: location.href, per: 'image' }).then(function (r) {
      if (r.stato !== 200) throw new Error(r.stato);
      var b = URL.createObjectURL(new Blob([r.corpo], { type: r.t.get('Content-Type') || '' })); veri[b] = u; return b;
    }).catch(function (e) { delete copie[u]; throw e; }));
  }
  var leggiAttr = Element.prototype.getAttribute, scriviAttr = Element.prototype.setAttribute, MEDIA = 'img[src],audio[src],video[src],source[src]';
  function sistema(el) {
    var s = leggiAttr.call(el, 'src'); if (!s || /^(data|blob|about):/i.test(s)) return;
    var u; try { u = suo(new URL(s, el.ownerDocument.baseURI).href); } catch (e) { return; }
    if (!u || aspetta.get(el) === u) return;
    aspetta.set(el, u); if (el.localName === 'img') scriviAttr.call(el, 'src', VUOTA);
    copia(u).then(function (b) { if (aspetta.get(el) !== u) return; aspetta.delete(el); scriviAttr.call(el, 'src', b); if (el.localName === 'source' && el.parentNode && el.parentNode.load) el.parentNode.load(); },
      function () { if (aspetta.get(el) !== u) return; aspetta.delete(el); veri['data:,manca'] = u; scriviAttr.call(el, 'src', 'data:,manca'); });
  }
  function guarda(doc) {
    if (!doc || doc._logbook) return; doc._logbook = true;
    new MutationObserver(function (l) {
      l.forEach(function (m) {
        if (m.type === 'attributes') { if (m.target.matches(MEDIA)) sistema(m.target); return; }
        [].forEach.call(m.addedNodes, function (n) { if (n.nodeType !== 1) return; if (n.matches(MEDIA)) sistema(n); [].forEach.call(n.querySelectorAll(MEDIA), sistema); });
      });
    }).observe(doc, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
    [].forEach.call(doc.querySelectorAll(MEDIA), sistema);
  }
  function indirizzi() {
    var vero = function (el, s) { return aspetta.get(el) || veri[s] || s; };
    [HTMLImageElement, HTMLMediaElement].forEach(function (K) {
      var d = Object.getOwnPropertyDescriptor(K.prototype, 'src');
      Object.defineProperty(K.prototype, 'src', { configurable: true, enumerable: true, get: function () { return vero(this, d.get.call(this)); }, set: function (v) { aspetta.delete(this); d.set.call(this, v); sistema(this); } });
    });
    var cs = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'currentSrc');
    if (cs) Object.defineProperty(HTMLImageElement.prototype, 'currentSrc', { configurable: true, get: function () { return vero(this, cs.get.call(this)); } });
    Element.prototype.getAttribute = function (k) { var v = leggiAttr.call(this, k); return v && String(k).toLowerCase() === 'src' && /^(img|audio|video|source)$/.test(this.localName) ? vero(this, v) : v; };
  }

  /* ---- moduli e file da scaricare ---- */
  function scarica(r, nome) {
    var c = r.t.get('Content-Disposition') || '', m = /filename\*?="?(?:UTF-8'')?([^";]+)/i.exec(c), a = document.createElement('a'), n = nome || m && m[1] || decodeURIComponent(new URL(r.url).pathname.split('/').pop()) || 'file';
    try { n = nome || decodeURIComponent(n); } catch (e) {}
    a.href = URL.createObjectURL(new Blob([r.corpo], { type: r.t.get('Content-Type') || '' })); a.download = n; a._logbook = true;
    (document.body || document.documentElement).appendChild(a); a.click(); a.parentNode.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }
  function eHtml(r) { return /^text\/html/i.test(r.t.get('Content-Type') || '') && !/attachment/i.test(r.t.get('Content-Disposition') || ''); }
  function spedisci(f, b) {
    var d; try { d = new FormData(f, b || null); } catch (e) { d = new FormData(f); if (b && b.name) d.append(b.name, b.value); }
    var u = b && b.hasAttribute('formaction') ? b.formAction : new URL(leggiAttr.call(f, 'action') || location.href, document.baseURI).href;
    document.documentElement.style.cursor = 'progress';
    chiedi({ url: u, metodo: 'POST', da: location.href, per: 'document', campi: campi(d) }).then(function (r) {
      document.documentElement.style.cursor = ''; r.url = u;
      var l = r.stato >= 300 && r.stato < 400 && r.t.get('Location');
      if (l) { vai(new URL(l, CASA).href); return; }
      if (!eHtml(r)) { scarica(r); return; }
      /* la risposta si scrive in una pagina nuova, all'indirizzo del modulo, come fa il browser */
      return caches.open('risposte').then(function (c) { return c.put('/risposta-modulo', new Response(r.corpo, { headers: { 'Content-Type': 'text/html;charset=UTF-8' } })); }).then(function () { memoria('logbook-risposta', u.replace(/#.*/, '')); vai(u); });
    }).catch(function (e) { document.documentElement.style.cursor = ''; alert('Il logbook non risponde: niente \u00e8 stato inviato. Riprova. (' + e.message + ')'); });
  }
  function vai(u) { if (u.replace(/#.*/, '') === location.href.replace(/#.*/, '')) { if (u !== location.href) history.replaceState(history.state, '', u); location.reload(); } else location.href = u; }

  function aggancia() {
    window.addEventListener('submit', function (e) { var f = e.target, b = e.submitter; if (e.defaultPrevented || String(b && leggiAttr.call(b, 'formmethod') || leggiAttr.call(f, 'method')).toUpperCase() !== 'POST' || !suo(leggiAttr.call(f, 'action') || location.href)) return; e.preventDefault(); spedisci(f, e.submitter); });
    window.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[download][href]'); if (!a || a._logbook || e.defaultPrevented) return;
      var u = suo(a.href); if (!u) return; e.preventDefault();
      segui({ url: u, metodo: 'GET', da: location.href, per: 'document' }).then(function (r) { if (r.stato !== 200) throw new Error(r.stato); scarica(r, a.getAttribute('download')); }).catch(function () { alert('Il file non si riesce a scaricare: riprova.'); });
    });
    /* finche' il contenuto vero non e' arrivato, "caricata" ed "errore" non contano */
    ['load', 'error'].forEach(function (t) { document.addEventListener(t, function (e) {
      var x = e.target; if (x && x.localName === 'img' && aspetta.has(x)) e.stopImmediatePropagation();
      if (t === 'load' && x && x.localName === 'iframe') try { guarda(x.contentDocument); } catch (y) {}
    }, true); });
    /* "Indietro": anche la pagina iniziale si ricarica, cosi' dopo Esci non resta leggibile (i moduli li controlla testa.html) */
    window.addEventListener('pageshow', function (e) { if (e.persisted && !document.querySelector('form[method="POST" i]')) location.reload(); });
    window.addEventListener('load', function () { var h = location.hash.slice(1), el = h && !/=/.test(h) && document.getElementById(h); if (el) el.scrollIntoView(); });
  }
  /* dentro un logbook "elog.css" vuol dire /elog.css: di solito lo traduce il motore, qui i fogli e gli script li chiede il browser */
  function fogli(testo) {
    return testo.replace(/(<(?:link|script|img|input|body|td)\b[^>]*?\s(?:src|href|background)=)(["']?)([^"'\s>]+)\2/gi, function (tutto, prima, q, u) {
      var x; try { x = new URL(u.replace(/&amp;/g, '&'), location.href); } catch (e) { return tutto; }
      var m = x.origin === CASA && !/^\//.test(u) && /^\/[^\/]+\/(?!\d{6}_\d{6}[\/_])(.+\.(?:css|js|png|gif|ico|svg))$/i.exec(x.pathname);
      return m && suo(x.href) ? prima + '"/' + m[1] + x.search.replace(/&/g, '&amp;') + '"' : tutto;
    });
  }
  function scrivi(testo) {
    testo = fogli(testo);
    window.crystalabSenza = true;   /* la pagina non deve cercare di riaccendere il service worker */
    document.open(); document._logbook = false; aggancia(); guarda(document); document.write(testo); document.close();
  }
  var pulito = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };

  window.logbookInPagina = function (ko) {
    var morto = function (e) { w && w.terminate(); ko(e instanceof Error ? e : new Error(e && e.message || 'motore')); };
    try { w = new Worker('/elog/motore-pagina.js'); } catch (e) { return ko(e); }
    var tempo = setTimeout(morto, 30000);
    w.onerror = function (e) { clearTimeout(tempo); morto(e); };
    w.onmessage = function (e) {
      var d = e.data, a;
      if (d.pronto) { clearTimeout(tempo); w.onerror = null; memoria('logbook-in-pagina', '1'); return inizia().catch(morto); }
      a = attese[d.n]; if (!a) return; delete attese[d.n]; if (d.guaio) a[1](new Error(d.guaio)); else a[0](d);
    };
    async function inizia() {
      window.fetch = mioFetch; xhr(); indirizzi();
      HTMLFormElement.prototype.submit = (function (v) { return function () { if (String(leggiAttr.call(this, 'method')).toUpperCase() !== 'POST' || !suo(leggiAttr.call(this, 'action') || location.href)) return v.call(this); spedisci(this); }; })(HTMLFormElement.prototype.submit);
      var qui = location.href.replace(/#.*/, ''), mia = memoria('logbook-risposta'); memoria('logbook-risposta', null);
      if (mia === qui) { var c = await caches.open('risposte'), x = await c.match('/risposta-modulo'); if (x) { var t = await x.text(); await c.delete('/risposta-modulo'); return scrivi(t); } }
      var r = await chiedi({ url: qui, metodo: 'GET', da: document.referrer, per: 'document' }), l = r.stato >= 300 && r.stato < 400 && r.t.get('Location'), tipo = r.t.get('Content-Type') || '';
      r.url = qui;
      if (l) { l = new URL(l, CASA).href; if (l === location.href) location.reload(); else location.replace(l); return; }
      if (eHtml(r)) return scrivi(new TextDecoder().decode(r.corpo));
      var nome = pulito(decodeURIComponent(location.pathname.split('/').pop())), b = URL.createObjectURL(new Blob([r.corpo], { type: tipo }));
      if (!/attachment/i.test(r.t.get('Content-Disposition') || '')) {
        var testa = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + nome + '</title></head>';
        if (/^image\//.test(tipo)) return scrivi(testa + '<body style="margin:0;background:#222;display:flex;min-height:100vh"><img style="margin:auto;max-width:100%" src="' + b + '" alt="' + nome + '"></body></html>');
        if (/^text\/plain/.test(tipo)) return scrivi(testa + '<body><pre style="white-space:pre-wrap">' + pulito(new TextDecoder().decode(r.corpo)) + '</pre></body></html>');
        if (tipo === 'application/pdf') return scrivi(testa + '<body style="margin:0"><embed src="' + b + '" type="application/pdf" style="width:100%;height:100vh"></body></html>');
        if (/^(audio|video)\//.test(tipo)) return scrivi(testa + '<body><video controls style="width:100%;max-height:95vh" src="' + b + '"></video></body></html>');
      }
      scarica(r); if (history.length > 1) setTimeout(function () { history.back(); }, 500); else document.body.textContent = 'File scaricato.';
    }
  };
})();

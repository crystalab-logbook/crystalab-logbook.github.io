/* iPhone e iPad (Safari e Chrome, versioni 26.5 e vicine) spediscono vuoto un file scelto dal telefono: la foto non arriva mai.
   Qui il file si legge prima in memoria e parte come semplici byte. Vale per tutti i browser; se non si riesce a leggerlo si spedisce come prima. */
(function () {
  'use strict';
  if (!window.Blob || !Blob.prototype.arrayBuffer || !window.TextEncoder) return;
  /* caricamenti dell'editor, incolla e trascina */
  var spedisci = XMLHttpRequest.prototype.send, ferma = XMLHttpRequest.prototype.abort;
  var nome = function (s) { return String(s).replace(/\r\n|\r|\n/g, '%0D%0A').replace(/"/g, '%22'); };
  async function byte(f) {
    var riga = '----logbook' + Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2), voci = [], pezzi = [];
    f.forEach(function (v, k) { voci.push([k, v]); });
    for (var i = 0; i < voci.length; i++) {
      var k = voci[i][0], v = voci[i][1], t = '--' + riga + '\r\nContent-Disposition: form-data; name="' + nome(k) + '"';
      if (typeof v === 'string') pezzi.push(t + '\r\n\r\n' + v.replace(/\r\n|\r|\n/g, '\r\n') + '\r\n');
      else pezzi.push(t + '; filename="' + nome(v.name || 'file') + '"\r\nContent-Type: ' + (v.type || 'application/octet-stream') + '\r\n\r\n', await v.arrayBuffer(), '\r\n');
    }
    pezzi.push('--' + riga + '--\r\n');
    var e = new TextEncoder(), b = pezzi.map(function (p) { return typeof p === 'string' ? e.encode(p) : new Uint8Array(p); }), n = 0, tutto = new Uint8Array(b.reduce(function (s, x) { return s + x.length; }, 0));
    b.forEach(function (x) { tutto.set(x, n); n += x.length; });
    return { tipo: 'multipart/form-data; boundary=' + riga, corpo: tutto };
  }
  XMLHttpRequest.prototype.send = function (d) {
    var x = this, file = false;
    if (d instanceof FormData) d.forEach(function (v) { if (typeof v !== 'string') file = true; });
    if (!file) return spedisci.apply(x, arguments);
    var g = x._logbookInvio = {};
    byte(d).then(function (m) { if (x._logbookInvio !== g) return; x.setRequestHeader('Content-Type', m.tipo); spedisci.call(x, m.corpo); },
      function () { if (x._logbookInvio === g) spedisci.call(x, d); });
  };
  XMLHttpRequest.prototype.abort = function () { this._logbookInvio = null; return ferma.apply(this, arguments); };
  /* pulsanti "Scegli file" delle pagine: il file scelto si sostituisce con la sua copia in memoria */
  document.addEventListener('change', function (ev) {
    var c = ev.target;
    if (c && c.type === 'file') setTimeout(function () { inMemoria(c); }, 0);   /* dopo chi corregge i nomi dei file */
  }, true);
  function inMemoria(c) {
    var scelti = c.files ? Array.prototype.slice.call(c.files) : [];
    if (!scelti.length || scelti.reduce(function (s, f) { return s + f.size; }, 0) > 60 * 1048576) return;
    Promise.all(scelti.map(function (f) { return f.arrayBuffer().then(function (b) { return new File([b], f.name, { type: f.type, lastModified: f.lastModified }); }); })).then(function (copie) {
      if (c.files.length !== scelti.length || scelti.some(function (f, i) { return c.files[i] !== f; })) return;   /* nel frattempo ne ha scelto un altro */
      var d = new DataTransfer(); copie.forEach(function (f) { d.items.add(f); }); c.files = d.files;
    }).catch(function () {});
  }
})();

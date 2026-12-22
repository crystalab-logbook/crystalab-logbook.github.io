/* Immagini delle prime 8 pagine di PDF ("scheda-0.png" ... "scheda-7.png") e TIFF ("foto.tif.png", oppure "foto.tif-0.png" ... se ha piu' pagine),
   con gli stessi nomi e le stesse misure di elogd. pdf.js e UTIF si caricano solo quando servono. */
'use strict';
const Anteprime = (() => {
  const CASA = '/elog/pdfjs/', MAX = 8, LATO = 5000, DOC = /\.(pdf|tiff?)$/i;
  let _lib, _tiff; const corso = new Map(), guasti = new Set();
  const carica = async l => { for (const f of l) { const r = await statico(f, { cache: 'no-cache' }); if (!r.ok) throw new Error(f); await (0, eval)(await r.text()); } };
  const lib = () => _lib || (_lib = (async () => {
    await carica([CASA + 'pdf.worker.js', CASA + 'pdf.js']);
    return self.pdfjsLib;
  })().catch(e => { _lib = null; throw e; }));
  const libTiff = () => _tiff || (_tiff = carica(['/elog/tiff/pako_inflate.js', '/elog/tiff/UTIF.js']).then(() => self.UTIF).catch(e => { _tiff = null; throw e; }));
  class Tele { create(w, h) { const canvas = new OffscreenCanvas(w, h); return { canvas, context: canvas.getContext('2d') }; } reset(c, w, h) { c.canvas.width = w; c.canvas.height = h; } destroy(c) { c.canvas.width = c.canvas.height = 0; c.canvas = c.context = null; } }
  class Filtri { addFilter() { return 'none'; } addHCMFilter() { return 'none'; } addAlphaFilter() { return 'none'; } addLuminosityFilter() { return 'none'; } addKnockoutFilter() { return 'none'; } addHighlightHCMFilter() { return 'none'; } destroy() {} }

  /* la rotazione si scrive dopo la fine del PNG, dove chi legge l'immagine non guarda */
  const segna = (b, giro) => giro ? new Blob([b, 'giro=' + String(giro).padStart(3, '0')], { type: 'image/png' }) : b;
  const giroDi = async b => { const m = /giro=(\d{3})$/.exec(await b.slice(-8).text()); return m ? +m[1] : 0; };

  /* immagine girata (gradi) e larga quanto chiesto */
  async function gira(b, giro, largo) {
    const storto = giro % 180 !== 0, k = largo / (storto ? b.height : b.width), w = Math.max(1, Math.round(b.width * k)), h = Math.max(1, Math.round(b.height * k)), c = new OffscreenCanvas(storto ? h : w, storto ? w : h), g = c.getContext('2d');
    g.imageSmoothingQuality = 'high'; g.translate(c.width / 2, c.height / 2); g.rotate(giro * Math.PI / 180); g.drawImage(b, -w / 2, -h / 2, w, h);
    return segna(await c.convertToBlob({ type: 'image/png' }), giro);
  }
  const nomi = a => { const n = [...Array(MAX).keys()].map(i => (/\.pdf$/i.test(a) ? a.replace(/\.pdf$/i, '') : a) + `-${i}.png`); return /\.pdf$/i.test(a) ? n : /\.tiff?$/i.test(a) ? [a + '.png'].concat(n) : []; };
  /* chiama f(nome, disegna) per ogni pagina, dall'ultima: se c'e' la prima, ci sono tutte */
  async function pagine(blob, a, f) { return /\.pdf$/i.test(a) ? pagineP(blob, a, f) : pagineT(blob, a, f); }
  async function pagineT(blob, a, f) {
    const U = await libTiff(), b = await blob.arrayBuffer(), l = U.decode(b).filter(x => x.t256 && x.t257).slice(0, MAX);
    for (let i = l.length - 1; i >= 0; i--) {
      const x = l[i]; if (x.t256[0] * x.t257[0] > 1e8) throw new Error('TIFF troppo grande');
      U.decodeImage(b, x); const d = U.toRGBA8(x); let c = new OffscreenCanvas(x.width, x.height); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d.buffer, d.byteOffset, x.width * x.height * 4), x.width, x.height), 0, 0); x.data = null;
      /* foto salvate di traverso (Orientation) */
      const o = x.t274 ? x.t274[0] : 1, q = { 1: [0, 0], 2: [0, 1], 3: [180, 0], 4: [180, 1], 5: [90, 1], 6: [90, 0], 7: [270, 1], 8: [270, 0] }[o] || [0, 0];
      if (q[0] || q[1]) { const st = q[0] % 180 !== 0, n = new OffscreenCanvas(st ? c.height : c.width, st ? c.width : c.height), g = n.getContext('2d'); g.translate(n.width / 2, n.height / 2); if (q[1]) g.scale(-1, 1); g.rotate((q[1] ? -q[0] : q[0]) * Math.PI / 180); g.drawImage(c, -c.width / 2, -c.height / 2); c = n; }
      await f(l.length > 1 ? `${a}-${i}.png` : a + '.png', (giro, largo) => { const st = (giro || 0) % 180 !== 0, w = st ? c.height : c.width, h = st ? c.width : c.height; return gira(c, giro || 0, Math.min(largo || w, 8000, 8000 * w / h)); });
    }
  }
  /* apre il PDF e chiama f(numero, disegna) per ogni pagina; disegna(giro, larghezza) restituisce il PNG */
  async function pagineP(blob, a, f) {
    const L = await lib(), t = L.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), CanvasFactory: Tele, FilterFactory: Filtri, disableFontFace: true, useSystemFonts: false, useWorkerFetch: true, isEvalSupported: false, enableXfa: false,
      standardFontDataUrl: self.location.origin + CASA + 'font/', wasmUrl: self.location.origin + CASA + 'wasm/', verbosity: 0 });
    let fine; const tempo = new Promise((ok, ko) => { fine = setTimeout(() => ko(new Error('PDF troppo lento')), 120000); });
    try {
      await Promise.race([tempo, (async () => {
        const d = await t.promise;
        for (let i = Math.min(MAX, d.numPages) - 1; i >= 0; i--) {
          const p = await d.getPage(i + 1);
          await f(a.replace(/\.pdf$/i, '') + `-${i}.png`, async (giro, larghezza) => {
            const v1 = p.getViewport({ scale: 1, rotation: (p.rotate + (giro || 0)) % 360 }), k = Math.min(larghezza ? larghezza / v1.width : 1, LATO / v1.width, LATO / v1.height), v = p.getViewport({ scale: k, rotation: v1.rotation });
            const c = new OffscreenCanvas(Math.max(1, Math.round(v.width)), Math.max(1, Math.round(v.height))), g = c.getContext('2d');
            await p.render({ canvas: null, canvasContext: g, viewport: v, background: '#ffffff' }).promise;
            return segna(await c.convertToBlob({ type: 'image/png' }), giro);
          });
          p.cleanup();
        }
      })()]);
    } finally { clearTimeout(fine); await t.destroy().catch(() => {}); }
  }

  /* crea le anteprime che mancano; un PDF illeggibile o protetto resta senza, come su elogd */
  function crea(lb, a) {
    const k = lb + '/' + a; if (corso.has(k)) return corso.get(k);
    const p = (async () => {
      if (guasti.has(k)) return;
      const n = nomi(a); if (await Archivio.info(lb, n[0]) || /\.tiff?$/i.test(a) && await Archivio.info(lb, n[1])) return;
      const b = await Archivio.file(lb, a); if (!b) return;
      await pagine(b, a, async (x, disegna) => { await Archivio.salvaFile(lb, x, await disegna(), true); });
    })().catch(e => { console.warn('anteprima:', a, String(e)); if (!e.codice) guasti.add(k); }).finally(() => corso.delete(k));
    corso.set(k, p); return p;
  }
  return { crea, pagine, nomi, gira, giroDi, DOC };
})();

/* Lo stesso motore di elog-sw.js, per i browser che non lasciano partire un service worker (per esempio quelli dentro un'altra app).
   Gira in un "worker" della pagina: la pagina (in-pagina.js) gli manda le richieste e lui risponde con le stesse pagine. */
'use strict';
let _rispondi = null;
{
  const vero = self.addEventListener.bind(self);
  self.addEventListener = (t, f, o) => { if (t === 'fetch') _rispondi = f; else if (!/^(install|activate|message)$/.test(t)) vero(t, f, o); };
  importScripts('/elog-sw.js');
  self.addEventListener = vero;
}
/* cambiando pagina il worker si ferma: prima di rispondere a un modulo si aspettano le scritture ancora in viaggio (al massimo 15 secondi) */
const _viaggio = new Set(), _fetch = self.fetch.bind(self);
self.fetch = (u, o) => { const p = _fetch(u, o); if (o && o.method && o.method !== 'GET') { const q = p.then(r => r.clone().arrayBuffer()).catch(() => {}).finally(() => _viaggio.delete(q)); _viaggio.add(q); } return p; };
const finite = () => Promise.race([(async () => { await new Promise(r => setTimeout(r, 0)); while (_viaggio.size) { await Promise.all(_viaggio); await new Promise(r => setTimeout(r, 0)); } })(), new Promise(r => setTimeout(r, 15000))]);
self.addEventListener('message', async e => {
  const d = e.data;
  try {
    const url = new URL(d.url, self.location.origin).href, testate = new Headers(d.testate || {});
    const req = { url, method: d.metodo, referrer: d.da || '', destination: d.per || '', headers: testate,
      formData: async () => {
        if (d.corpo) return new Response(d.corpo, { headers: { 'Content-Type': testate.get('content-type') || 'application/x-www-form-urlencoded' } }).formData();
        const f = new FormData(); for (const [k, v] of d.campi || []) f.append(k, v); return f;
      } };
    let p = null; _rispondi({ request: req, respondWith: x => { p = x; }, waitUntil: () => {} });
    const r = await (p || fetch(url)), corpo = await r.arrayBuffer();
    if (d.metodo !== 'GET') await finite();
    self.postMessage({ n: d.n, stato: r.status, testate: [...r.headers], corpo }, [corpo]);
  } catch (x) { self.postMessage({ n: d.n, guaio: String(x && x.message || x) }); }
});
self.postMessage({ pronto: true });

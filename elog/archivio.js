/* Archivio dei dati. In questa prova: IndexedDB, cioe' solo in questo browser.
   E' l'unico file da sostituire quando i dati andranno su un servizio vero. */
'use strict';
const IN_RETE = !!COLLEGAMENTO.url;
/* i nomi degli allegati: come li fa il logbook, senza simboli che nelle pagine diventerebbero codice */
const NOMEFILE = /^\d{6}_\d{6}_[^<>"\/\\\x00-\x1f\x7f]+$/;
class Guaio extends Error { constructor(codice, testo) { super(testo || codice); this.codice = codice; } }
/* "261222_143005": l'inizio del nome di ogni allegato */
const timbro = t => { const d = new Date(t), due = n => String(n).padStart(2, '0'); return due(d.getFullYear() % 100) + due(d.getMonth() + 1) + due(d.getDate()) + '_' + due(d.getHours()) + due(d.getMinutes()) + due(d.getSeconds()); };
const Archivio = (() => {
  let _db;
  const apri = () => _db || (_db = new Promise((ok, ko) => {
    const r = indexedDB.open('logbook-elog', 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore('voci', { keyPath: ['lb', 'id'] });
      d.createObjectStore('file');
      d.createObjectStore('kv');
    };
    r.onsuccess = () => { const d = r.result, via = () => { _db = null; }; d.onclose = via; d.onversionchange = () => { d.close(); via(); }; ok(d); };   /* dati del sito cancellati mentre il motore e' acceso: si riapre */
    r.onerror = () => { _db = null; ko(r.error); };
  }));
  const fa = async (s, modo, f) => {
    const d = await apri();
    return new Promise((ok, ko) => {
      const t = d.transaction(s, modo), q = f(t.objectStore(s));
      t.oncomplete = () => ok(q && q.result);
      t.onerror = t.onabort = () => ko(t.error);
    });
  };
  const leggi = k => fa('kv', 'readonly', s => s.get(k)), scrivi = (k, v) => fa('kv', 'readwrite', s => v === undefined ? s.delete(k) : s.put(v, k));
  const impronta = async p => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('logbook-prova:' + p)))].map(b => b.toString(16).padStart(2, '0')).join('');
  return {
    voci: lb => fa('voci', 'readonly', s => lb ? s.getAll(IDBKeyRange.bound([lb, 0], [lb, Infinity])) : s.getAll()),
    voce: (lb, id) => fa('voci', 'readonly', s => s.get([lb, id])),
    salva: v => fa('voci', 'readwrite', s => s.put(v)),
    /* numero e salvataggio nella stessa operazione: due schede non prendono lo stesso numero */
    async nuova(v) {
      const d = await apri();
      return new Promise((ok, ko) => {
        const t = d.transaction('voci', 'readwrite'), s = t.objectStore('voci');
        const c = s.openKeyCursor(IDBKeyRange.bound([v.lb, 0], [v.lb, Infinity]), 'prev');
        c.onsuccess = () => { v.id = c.result ? c.result.key[1] + 1 : 1; v.testo = String(v.testo || '').split('{{id-voce}}').join(v.id); s.put(v); };
        t.oncomplete = () => ok(v.id);
        t.onerror = t.onabort = () => ko(t.error);
      });
    },
    elimina: (lb, id) => fa('voci', 'readwrite', s => s.delete([lb, id])),
    file: (lb, nome) => fa('file', 'readonly', s => s.get(lb + '/' + nome)),
    salvaFile: (lb, nome, blob) => fa('file', 'readwrite', s => s.put(blob, lb + '/' + nome)),
    eliminaFile: (lb, nome) => fa('file', 'readwrite', s => s.delete(lb + '/' + nome)),
    async liberi(lb, nomi, mia) {
      const l = await this.voci();
      return nomi.filter(a => !l.some(v => v.lb === lb && (v.att || []).includes(a) || !(v.lb === lb && v.id === mia) && [a.slice(0, 13) + '/', a.slice(0, 14)].some(x => (v.testo || '').includes(x))));
    },
    leggi, scrivi, aggiorna: async () => {},
    /* ---- persone: nella prova stanno in questo browser, della password si tiene solo l'impronta ---- */
    utenti: async () => ((await leggi('utenti')) || []).sort((a, b) => a.login < b.login ? -1 : 1),
    async io() { const s = await leggi('sessione'); return s && s.fine > Date.now() ? (await this.utenti()).find(u => u.id === s.id && u.attivo) || null : null; },
    async entra(nome, parola, ricorda) {
      nome = nome.trim().toLowerCase(); const i = await impronta(parola), u = (await this.utenti()).find(x => (x.login === nome || x.email === nome) && x.pw === i);
      if (!u) throw new Guaio('negato'); if (!u.attivo) throw new Guaio('non_membro');
      await scrivi('sessione', { id: u.id, fine: Date.now() + (ricorda ? 41 : 1) * 864e5 });
    },
    esci: () => scrivi('sessione'),
    async registra(d, attivo) {
      const l = await this.utenti(), login = d.login.toLowerCase(), email = d.email.toLowerCase();
      if (l.some(x => x.login === login)) throw new Guaio('utente_esiste'); if (l.some(x => x.email === email)) throw new Guaio('email_esiste'); if (l.some(x => x.nome.toLowerCase() === d.nome.toLowerCase())) throw new Guaio('utente_esiste');
      l.push({ id: crypto.randomUUID(), login, nome: d.nome, email, pw: await impronta(d.parola), attivo: !!attivo, admin: false, iscrizioni: [] }); await scrivi('utenti', l);
    },
    async salvaUtente(d) {
      const l = await this.utenti(), io = await this.io(), u = l.find(x => x.id === d.id); if (!u) throw new Guaio('utente_mancante'); if (u.id !== io.id && !io.admin) throw new Guaio('solo_admin');
      d.login = d.login.toLowerCase(); d.email = d.email.toLowerCase(); if (l.some(x => x !== u && x.login === d.login)) throw new Guaio('utente_esiste'); if (l.some(x => x !== u && x.email === d.email)) throw new Guaio('email_esiste');
      const k = Config.costruisci((await leggi('cfg')).testo); if (d.login !== u.login && k.admin.concat(k.accessi).some(x => x === u.login || x === d.login)) throw new Guaio('nome_admin'); if (d.nome !== u.nome && l.some(x => x !== u && x.nome.toLowerCase() === d.nome.toLowerCase())) throw new Guaio('nome_esiste');
      if (d.nome !== u.nome) for (const v of await this.voci()) if (v.bozza === u.nome) { v.bozza = d.nome; await fa('voci', 'readwrite', s => s.put(v)); }
      Object.assign(u, { login: d.login, nome: d.nome, email: d.email, iscrizioni: d.iscrizioni }); if (io.admin) u.attivo = d.attivo;
      if (!l.some(x => x.attivo && x.admin)) throw new Guaio('ultimo_admin'); await scrivi('utenti', l);
    },
    async cambiaPassword(id, vecchia, nuova) {
      const l = await this.utenti(), io = await this.io(), u = l.find(x => x.id === id); if (!u) throw new Guaio('utente_mancante');
      if (id === io.id) { if (u.pw !== await impronta(vecchia)) throw new Guaio('negato'); } else if (!io.admin) throw new Guaio('solo_admin');
      if (nuova.length < 6) throw new Guaio('password_corta'); u.pw = await impronta(nuova); await scrivi('utenti', l);
    },
    async cancellaUtente(id) { const io = await this.io(), l = (await this.utenti()).filter(x => x.id !== id); if (id !== io.id && !io.admin) throw new Guaio('solo_admin'); { const k = Config.costruisci((await leggi('cfg')).testo), u = (await this.utenti()).find(x => x.id === id); if (u && k.admin.concat(k.accessi).includes(u.login)) throw new Guaio('nome_admin'); } if (!l.some(x => x.attivo && x.admin)) throw new Guaio('ultimo_admin'); await scrivi('utenti', l); if (id === io.id) await scrivi('sessione'); },
    /* ---- configurazione ---- */
    cfg: () => leggi('cfg'),
    async salvaCfg(testo, attesa, admin) {
      const io = await this.io(), c = await leggi('cfg'); if (!io.admin) throw new Guaio('solo_admin'); if (c.versione !== attesa) throw new Guaio('configurazione_cambiata');
      if (admin.length) { if (!admin.includes(io.login)) throw new Guaio('admin_te_stesso'); const l = await this.utenti(), no = admin.filter(x => !l.some(u => u.attivo && u.login === x)); if (no.length) throw new Guaio('admin_mancante', no.join(', ')); l.forEach(u => { u.admin = admin.includes(u.login); }); await scrivi('utenti', l); }
      { const l = await this.utenti(), no = Config.costruisci(testo).accessi.filter(x => !l.some(u => u.attivo && u.login === x)); if (no.length) throw new Guaio('accesso_mancante', no.join(', ')); }
      await scrivi('cfg', { testo, versione: attesa + 1 });
    },
    /* la prova non spedisce email */
    avvisa: async () => [],
    async dimenticata() { throw new Guaio('posta_spenta'); }, async passwordNuova() { throw new Guaio('posta_spenta');
    },
    async rinomina(da, a, testo, attesa, admin) {
      if ((await this.voci()).some(v => v.lb.toLowerCase() === a.toLowerCase() && v.lb !== da)) throw new Guaio('logbook_occupato');
      await this.salvaCfg(testo, attesa, admin);
      const d = await apri(), voci = await this.voci(da);
      await new Promise((ok, ko) => {
        const t = d.transaction(['voci', 'file'], 'readwrite'), v = t.objectStore('voci'), f = t.objectStore('file');
        for (const x of voci) { v.delete([da, x.id]); v.put(Object.assign(x, { lb: a })); }
        f.openCursor(IDBKeyRange.bound(da + '/', da + '/\uffff')).onsuccess = e => { const c = e.target.result; if (!c) return; f.put(c.value, a + '/' + c.key.slice(da.length + 1)); c.delete(); c.continue(); };
        t.oncomplete = ok; t.onerror = t.onabort = () => ko(t.error);
      });
      const l = await this.utenti(); l.forEach(u => { u.iscrizioni = u.iscrizioni.map(x => x === da ? a : x); }); await scrivi('utenti', l);
    },
    /* ---- piu' voci in una volta: tutte o nessuna ---- */
    async salvaMolte(lb, m) {
      const v = await Promise.all(m.map(x => this.voce(lb, x.id))), no = m.filter((x, i) => !v[i] || (v[i].versione || 1) !== x.attesa).map(x => x.id); if (no.length) throw new Guaio('cambiate', no.join(', '));
      v.forEach((x, i) => { x.attr = Object.assign({}, x.attr, m[i].attr); if (m[i].testo != null) x.testo = m[i].testo; x.versione = (x.versione || 1) + 1; x.gettone = ''; });
      const d = await apri(); await new Promise((ok, ko) => { const t = d.transaction('voci', 'readwrite'), s = t.objectStore('voci'); v.forEach(x => s.put(x)); t.oncomplete = ok; t.onerror = t.onabort = () => ko(t.error); });
    },
    prossimo: async function (lb) { return (await this.voci(lb)).reduce((n, v) => Math.max(n, v.id), 0) + 1; },
    async importa(lb, base, voci, cfg) {
      if (cfg) await this.salvaCfg(cfg.testo, cfg.attesa, cfg.admin);
      const gia = new Map((await this.voci(lb)).map(v => [v.id, v]));
      const d = await apri(); await new Promise((ok, ko) => { const t = d.transaction('voci', 'readwrite'), s = t.objectStore('voci'); voci.forEach(x => { const y = Object.assign({ lb }, x, { attr: Object.assign({}, (gia.get(x.id) || {}).attr, x.attr), versione: (x.attesa || 0) + 1 }); delete y.attesa; s.put(y); }); t.oncomplete = ok; t.onerror = t.onabort = () => ko(t.error); });
    }
  };
})();

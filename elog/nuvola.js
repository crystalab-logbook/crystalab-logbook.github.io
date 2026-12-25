/* Archivio condiviso su Supabase. Stesse funzioni di archivio.js, piu' accesso e aggiornamento.
   Il browser tiene una copia delle voci e scarica solo le novita'; ogni scrittura passa prima dal database.
   Se manca la rete si continua a leggere la copia; scrivere da' errore, mai un salvataggio finto. */
'use strict';

/* che cos'e' un file: peso, tipo ("text/plain" se e' leggibile come testo), misure se e' un'immagine */
async function descrivi(nome, b) {
  const d = { peso: b.size, tipo: b.type || 'application/octet-stream', larg: null, alt: null };
  if (/\.(png|jpe?g|gif|webp|bmp|ico)$/i.test(nome)) { try { const i = await createImageBitmap(b); d.larg = i.width; d.alt = i.height; i.close(); } catch (e) {} } else if (!/\.(pdf|html?|e?ps|svg|tiff?|zip)$/i.test(nome) && b.size && b.size < 2e6) {
    const t = new Uint8Array(await b.slice(0, 2000).arrayBuffer());
    d.tipo = t.some(c => c < 9) ? (/^text\//.test(d.tipo) ? 'application/octet-stream' : d.tipo) : 'text/plain';
  } else if (/^text\//.test(d.tipo)) d.tipo = 'application/octet-stream';
  return d;
}
Archivio.info = async (lb, nome) => { const b = await Archivio.file(lb, nome); return b ? descrivi(nome, b) : null; };

if (IN_RETE) (() => {
  const URL_ = COLLEGAMENTO.url.replace(/\/+$/, ''), FERMO = 1500;
  let _db;
  const apri = () => _db || (_db = new Promise((ok, ko) => {
    const r = indexedDB.open('logbook2-' + new URL(URL_).host, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('voci', { keyPath: ['lb', 'id'] }); for (const s of ['file', 'info', 'kv']) r.result.createObjectStore(s); };
    r.onsuccess = () => { const d = r.result, via = () => { _db = null; }; d.onclose = via; d.onversionchange = () => { d.close(); via(); }; ok(d); };   /* dati del sito cancellati mentre il motore e' acceso: si riapre */
    r.onerror = () => { _db = null; ko(r.error); };
  }));
  const tx = async (nomi, modo, f) => {
    let d = await apri(), t; try { t = d.transaction(nomi, modo); } catch (e) { if (!/InvalidState|Unknown/.test(e.name)) throw e; _db = null; d = await apri(); t = d.transaction(nomi, modo); }   /* collegamento caduto: si riapre una volta */
    return new Promise((ok, ko) => { const q = f(...[].concat(nomi).map(n => t.objectStore(n))); t.oncomplete = () => ok(q && q.result); t.onabort = () => ko(t.error || new Error('archivio del browser')); });
  };
  const leggi = k => tx('kv', 'readonly', s => s.get(k)), scrivi = (k, v) => tx('kv', 'readwrite', s => v === undefined ? s.delete(k) : s.put(v, k));
  let turno = 0, _agg = null, ultimo = 0, _rin = null;
  async function svuota() { const noti = await leggi('noti'); turno++; ultimo = 0; await tx(['voci', 'file', 'info', 'kv'], 'readwrite', (...s) => { s.forEach(x => x.clear()); if (noti) s[3].put(noti, 'noti'); }); }

  /* ---- richieste ---- */
  async function vai_(via, o, ms) {
    try { return await fetch(URL_ + via, Object.assign({ cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(ms || 20000) }, o)); } catch (e) { console.warn('logbook, rete:', via, String(e)); throw new Guaio('rete', String(e)); }
  }
  async function entra(tipo, corpo) {
    const r = await vai_('/auth/v1/token?grant_type=' + tipo, { method: 'POST', headers: { apikey: COLLEGAMENTO.chiave, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    if (r.status >= 500) throw new Guaio('rete');
    if (r.status === 429) throw new Guaio('troppi');
    /* risposta tagliata a meta' o senza un motivo scritto: e' la rete, non una password sbagliata */
    const j = await r.json().catch(() => null), no = j && (j.error_code || j.error || j.code);
    if (!j || (r.ok ? !j.access_token : !no)) throw new Guaio('rete');
    if (!r.ok) throw new Guaio(no === 'email_not_confirmed' ? 'conferma_accesa' : 'negato');
    return passo(j);
  }
  const passo = j => ({ accesso: j.access_token, rinnovo: j.refresh_token, scade: Date.now() + (j.expires_in || 3600) * 1000, chi: j.user.id });
  /* il lasciapassare dura un'ora: si rinnova una volta sola anche se arrivano molte richieste insieme */
  const rinnova = () => _rin || (_rin = (async () => {
    const s = await leggi('sessione'); if (!s) throw new Guaio('scaduta');
    const t = turno;
    try { const n = Object.assign({}, s, await entra('refresh_token', { refresh_token: s.rinnovo })); if (t !== turno) throw new Guaio('scaduta'); await scrivi('sessione', n); return n; } catch (e) { if (e.codice === 'negato') { await svuota(); throw new Guaio('scaduta'); } throw e; }
  })().finally(() => { _rin = null; }));
  async function chiedi(via, o, ms) {
    let s = await leggi('sessione'); if (!s) throw new Guaio('scaduta');
    if (s.scade < Date.now() + 60000) s = await rinnova();
    const fa = x => vai_(via, Object.assign({}, o, { headers: Object.assign({ apikey: COLLEGAMENTO.chiave, Authorization: 'Bearer ' + x.accesso }, o && o.headers) }), ms);
    let r = await fa(s);
    if (r.status === 401) r = await fa(await rinnova());
    if (r.status >= 500) { const j = await r.json().catch(() => ({})); throw new Guaio(j && j.code === '57014' ? 'lento' : 'rete'); }
    if (r.status === 401) throw new Guaio('scaduta');
    return r;
  }
  async function funzione(nome, dati, ms) {
    /* il carattere nullo non e' ammesso dal database */
    const r = await chiedi('/rest/v1/rpc/' + nome, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dati, (k, v) => typeof v === 'string' ? v.replace(/\0/g, '') : v) }, ms || 30000);
    let j = await r.text().catch(e => { throw new Guaio('rete', String(e)); }); try { j = j.trim() ? JSON.parse(j) : null; } catch (e) { if (r.ok) throw new Guaio('rete', String(e)); j = null; }
    if (r.ok) return j;
    const m = j && j.message || 'errore ' + r.status;
    if (m === 'non_membro') { await svuota(); throw new Guaio('non_membro'); }
    const c = /^(\w+)(?::(.*))?$/.exec(m); throw new Guaio(c ? c[1] : 'database', c ? c[2] || m : m);
  }

  /* la richiesta e' partita ma la risposta non e' arrivata: puo' essere riuscita lo stesso */
  const dubbio = e => { throw e.codice === 'rete' && navigator.onLine !== false ? new Guaio('esito_ignoto', e.message) : e; };

  /* voci: se la risposta si perde si rimanda una volta; il database riconosce lo stesso invio (gettone) e non lo doppia */
  const sicura = (nome, dati) => funzione(nome, dati).catch(async e => { if (e.codice !== 'rete' || navigator.onLine === false) throw e; await new Promise(k => setTimeout(k, 1000)); return funzione(nome, dati).catch(dubbio); });

  /* funzioni che si usano senza essere entrati */
  async function libera(nome, dati) {
    const r = await vai_('/rest/v1/rpc/' + nome, { method: 'POST', headers: { apikey: COLLEGAMENTO.chiave, 'Content-Type': 'application/json' }, body: JSON.stringify(dati) }), j = await r.json().catch(() => null);
    if (!r.ok) throw new Guaio(r.status >= 500 ? 'rete' : j && /^\w+$/.test(j.message || '') ? j.message : 'database', j && j.message);
    return j;
  }

  /* ---- novita' ---- */
  async function scarica() {
    const t = turno; let da = (await leggi('rev')) || 0, k = (await leggi('cfg')) || { versione: 0 }, ep = await leggi('epoca');
    for (;;) {
      const n = await funzione('novita', { da, cfg: k.versione }, 60000);
      if (t !== turno) throw new Guaio('scaduta');
      /* database ripartito da capo, o un logbook ha cambiato nome */
      if (n.rev < da || da && n.epoca !== ep) { await tx(['voci', 'file', 'info'], 'readwrite', (...s) => { s.forEach(x => x.clear()); }); da = 0; ep = n.epoca; await scrivi('intera'); await scrivi('rev', 0); continue; }
      ep = n.epoca; if (n.cfg != null) k = { testo: n.cfg, versione: n.cfg_versione };
      const metti_ = () => tx(['voci', 'file', 'info', 'kv'], 'readwrite', (voci, file, info, kv) => {
        for (const v of n.voci) if (v.eliminata) voci.delete([v.lb, v.id]); else voci.put(pulita(v));
        for (const f of n.file) {
          const k = f.lb + '/' + f.nome, q = info.get(k);
          q.onsuccess = () => { if (!q.result || q.result.rev !== f.rev) file.delete(k); if (f.eliminato) info.delete(k); else info.put(f, k); };
        }
        kv.put(n.utenti || [], 'utenti'); kv.put(k, 'cfg'); kv.put(ep, 'epoca'); kv.put(n.rev, 'rev'); if (!n.altro) kv.put(1, 'intera');
      });
      /* disco pieno: gli allegati tenuti qui sono solo copie, si buttano e si riprova */
      await metti_().catch(async () => { await tx('file', 'readwrite', s => s.clear()).catch(() => {}); await metti_().catch(e => { throw new Guaio('disco', String(e)); }); });
      da = n.rev; if (!n.altro) break;
    }
    ultimo = Date.now();
  }
  const pulita = v => { const x = Object.assign({}, v, { testo: Pulisci(v.testo), att: (v.att || []).filter(a => typeof a === 'string' && NOMEFILE.test(a)), attr: Object.fromEntries(Object.entries(v.attr || {}).map(([k, y]) => [k, typeof y === 'string' ? y : ''])) }); if (!x.bozza) delete x.bozza; if (!x.nuova) delete x.nuova; delete x.eliminata; return x; };
  const aggiorna = subito => _agg || (!subito && Math.abs(Date.now() - ultimo) < FERMO ? Promise.resolve() : (_agg = scarica().finally(() => { _agg = null; })));
  /* dopo una scrittura: aspetta un eventuale scarico gia' partito, poi scarica di nuovo */
  const rileggi = async () => { if (_agg) await _agg.catch(() => {}); await aggiorna(true).catch(e => { console.warn('logbook, rilettura:', String(e)); ultimo = 0; }); };   /* la scrittura e' riuscita: un guaio qui non la fa sembrare fallita */

  /* la voce appena salvata entra subito nella copia di qui, anche se la rete cade prima di rileggere */
  const metti = async (r, t, via) => { /* se lo scarico e' gia' passato oltre, qui c'e' gia' qualcosa di piu' nuovo */
    if (r && r.id && t === turno) await tx(['voci', 'kv'], 'readwrite', (s, kv) => { const q = kv.get('rev'); q.onsuccess = () => { if (q.result >= r.rev) return; if (via) s.delete([r.lb, +via]); s.put(pulita(r)); }; }).catch(() => {}); await rileggi(); return r.id; };

  /* nome del file nell'archivio: solo caratteri ammessi, reversibile */
  const sicuro_ = s => [...new TextEncoder().encode(s)].map(c => /[A-Za-z0-9._-]/.test(String.fromCharCode(c)) ? String.fromCharCode(c) : '=' + c.toString(16).toUpperCase().padStart(2, '0')).join('');
  const percorso = (lb, nome) => sicuro_(lb) + '/' + sicuro_(nome);
  const inviabile = v => ({ lb: v.lb, id: v.id, padre: v.padre || 0, padre_data: v.padre_data || null, attr: v.attr, testo: v.testo, att: v.att || [], gettone: v.gettone || '', bozza: v.bozza || null });

  Object.assign(Archivio, {
    leggi, scrivi, aggiorna,
    voci: lb => tx('voci', 'readonly', s => lb ? s.getAll(IDBKeyRange.bound([lb, 0], [lb, Infinity])) : s.getAll()),
    voce: (lb, id) => tx('voci', 'readonly', s => s.get([lb, id])),
    async nuova(v) { const t = turno; return metti(await sicura('nuova_voce', { v: inviabile(v) }), t); },
    async salva(v, attesa) { const t = turno; await metti(await sicura('salva_voce', { v: inviabile(v), attesa: +attesa || 0 }), t); },
    async reinvia(v, attesa) { const t = turno; return metti(await sicura('reinvia_voce', { v: inviabile(v), attesa: +attesa || 0 }), t, v.id); },
    async cancella(lb, ids, conRisposte, attese) { await funzione('elimina_voci', { p_lb: lb, p_ids: ids, con_risposte: !!conRisposte, attese }).catch(e => { throw e.codice === 'rete' ? new Guaio('esito_ignoto') : e; }); await rileggi(); },
    info: (lb, nome) => tx('info', 'readonly', s => s.get(lb + '/' + nome)),
    async file(lb, nome) {
      const k = lb + '/' + nome, i = await Archivio.info(lb, nome); if (!i) return undefined;
      const c = await tx('file', 'readonly', s => s.get(k)); if (c) return c;
      const r = await chiedi('/storage/v1/object/authenticated/allegati/' + (i.percorso || percorso(lb, nome)), {}, 120000);
      /* solo "non esiste" vuol dire che il file manca: un guasto passeggero non deve sembrare un file perso */
      if (!r.ok) { const j = await r.json().catch(() => ({})); if (r.status === 404 || String(j && j.statusCode) === '404') return undefined; throw new Guaio('rete'); }
      const b = new Blob([await r.arrayBuffer().catch(() => { throw new Guaio('rete'); })], { type: i.tipo });
      const ora = await Archivio.info(lb, nome);
      if (ora && ora.rev === i.rev) await tx('file', 'readwrite', s => s.put(b, k)).catch(() => {});   /* disco pieno: si mostra lo stesso */
      return b;
    },
    /* false = esiste gia' un file con questo nome (e non si puo' sostituire) */
    async salvaFile(lb, nome, b, sostituisci) {
      const d = await descrivi(nome, b), gia = await Archivio.info(lb, nome), dove = gia && gia.percorso || percorso(lb, nome);
      const r = await chiedi('/storage/v1/object/allegati/' + dove, { method: 'POST', headers: { 'Content-Type': b.type || 'application/octet-stream', 'x-upsert': sostituisci ? 'true' : 'false', 'cache-control': 'max-age=0' }, body: await b.arrayBuffer() }, 300000);
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        if (r.status === 409 || String(j.statusCode) === '409') return false;
        throw new Guaio(r.status === 413 || String(j.statusCode) === '413' ? 'grande' : 'file', j.message);
      }
      const i = await funzione('registra_file', { f: Object.assign({ lb, nome, percorso: dove }, d) });
      await tx(['info', 'kv'], 'readwrite', (n, kv) => { const q = kv.get('rev'); q.onsuccess = () => { if (!(q.result >= i.rev)) n.put(i, lb + '/' + nome); }; }).catch(() => {});
      await tx('file', 'readwrite', f => f.put(b, lb + '/' + nome)).catch(() => {});   /* disco pieno: il file nell'archivio c'e' */
      return true;
    },
    liberi: (lb, nomi, mia) => funzione('file_liberi', { p_lb: lb, p_nomi: nomi, p_mia: mia || 0 }),
    async eliminaFile(lb, nome) {
      const i = await Archivio.info(lb, nome); if (!i) return;
      await funzione('togli_file', { p_lb: lb, p_nome: nome });
      await tx(['file', 'info'], 'readwrite', (f, n) => { f.delete(lb + '/' + nome); n.delete(lb + '/' + nome); });
      await chiedi('/storage/v1/object/allegati/' + (i.percorso || percorso(lb, nome)), { method: 'DELETE' }).catch(() => {});
    },
    /* ---- persone ---- */
    async entra(nome, parola, ricorda) {
      nome = nome.trim().toLowerCase(); if (!nome || !parola) throw new Guaio('negato');
      /* si entra con l'email, o col nome utente: l'indirizzo usato qui l'ultima volta; se non va lo dice il database (solo con la password giusta) */
      const noti = (await leggi('noti')) || {}; let s = null;
      const prova = async email => { try { s = await entra('password', { email, password: parola }); } catch (e) {
        if (e.codice === 'conferma_accesa') { const r = await vai_('/auth/v1/resend', { method: 'POST', headers: { apikey: COLLEGAMENTO.chiave, 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'signup', email }) }).catch(() => null); if (r && r.ok) throw new Guaio('conferma_rimandata'); }
        if (e.codice !== 'negato') throw e;
      } };
      if (nome.includes('@')) await prova(nome);
      else {
        if (noti[nome]) await prova(noti[nome]);
        if (!s) { const email = await libera('email_accesso', { p_nome: nome, p_parola: parola }); if (email && email !== noti[nome]) await prova(email); }
      }
      if (!s) throw new Guaio('negato');
      const prima = await leggi('padrone'); if (prima !== s.chi) await svuota();
      await scrivi('padrone', s.chi); await scrivi('sessione', Object.assign(s, { fine: Date.now() + (ricorda ? 41 : 1) * 864e5 }));
      await aggiorna(true);
      const u = await Archivio.io(); if (u) await scrivi('noti', Object.assign({}, noti, { [u.login]: u.email }));
    },
    async esci() {
      const s = await leggi('sessione'); await svuota();
      if (s) await vai_('/auth/v1/logout?scope=local', { method: 'POST', headers: { apikey: COLLEGAMENTO.chiave, Authorization: 'Bearer ' + s.accesso } }, 5000).catch(() => {});
    },
    async io() {
      const s = await leggi('sessione'); if (!s) return null;
      if (s.fine < Date.now()) { await Archivio.esci(); return null; }
      return ((await leggi('utenti')) || []).find(u => u.id === s.chi) || null;
    },
    utenti: async () => (await leggi('utenti')) || [],
    /* il nuovo utente nasce non attivo: lo attiva un amministratore (se e' lui a crearlo, subito) */
    async registra(d, attivo) {
      const r = await vai_('/auth/v1/signup', { method: 'POST', headers: { apikey: COLLEGAMENTO.chiave, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: d.email.toLowerCase(), password: d.parola, data: { login: d.login.toLowerCase(), nome: d.nome } }) }).catch(dubbio);
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Guaio(/Database error/i.test(j.msg || j.message || '') ? 'utente_esiste' : /confirmation (e-?)?mail/i.test(j.msg || j.message || '') ? 'conferma_ferma' : { user_already_exists: 'email_esiste', email_exists: 'email_esiste', weak_password: 'password_corta', signup_disabled: 'registrazione_spenta', email_provider_disabled: 'registrazione_spenta', email_address_invalid: 'email_non_valida', email_address_not_authorized: 'conferma_ferma', over_email_send_rate_limit: 'conferma_ferma' }[j.error_code] || (r.status === 429 ? 'troppi' : r.status >= 500 ? 'esito_ignoto' : 'database'), j.msg || j.message);
      /* con la conferma accesa Supabase risponde "ok" anche se l'email c'e' gia', con un utente finto senza identita' */
      const ids = (j.user || j).identities; if (Array.isArray(ids) && !ids.length) throw new Guaio('email_esiste');
      if (!attivo) return;
      if (_agg) await _agg.catch(() => {}); await aggiorna(true).catch(dubbio); const u = (await Archivio.utenti()).find(x => x.email === d.email.toLowerCase() && x.login === d.login.toLowerCase()); if (!u) throw new Guaio('email_esiste');
      await Archivio.salvaUtente(Object.assign({}, u, { attivo: true }));
    },
    async salvaUtente(d) { await funzione('salva_utente', { p: { id: d.id, login: d.login, nome: d.nome, email: d.email, attivo: !!d.attivo, iscrizioni: d.iscrizioni || [] } }).catch(dubbio); await rileggi(); },
    async cambiaPassword(id, vecchia, nuova) {
      const s = await leggi('sessione'); if (!s) throw new Guaio('scaduta');
      if (id !== s.chi) return funzione('cambia_password', { p_id: id, p_nuova: nuova }).catch(dubbio);
      const io = await Archivio.io(), n = await entra('password', { email: io.email, password: vecchia });
      await scrivi('sessione', Object.assign({}, s, n));
      const r = await chiedi('/auth/v1/user', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: nuova, current_password: vecchia }) }).catch(dubbio), j = await r.json().catch(() => ({}));
      if (!r.ok && j.error_code !== 'same_password') throw new Guaio(j.error_code === 'weak_password' ? 'password_corta' : 'database', j.msg || j.message);
    },
    async cancellaUtente(id) { const s = await leggi('sessione'); await funzione('cancella_utente', { p_id: id }).catch(dubbio); if (s && s.chi === id) await svuota(); else await rileggi(); },
    cfg: () => leggi('cfg'),
    async salvaCfg(testo, attesa, admin) { await funzione('salva_config', { p_testo: testo, attesa, p_admin: admin }).catch(dubbio); await rileggi(); },
    async rinomina(da, a, testo, attesa, admin) { await funzione('rinomina_logbook', { p_da: da, p_a: a, p_testo: testo, attesa, p_admin: admin }).catch(dubbio); await rileggi(); },
    async salvaMolte(lb, voci) { await funzione('salva_molte', { p: { lb, voci } }).catch(e => { throw e.codice === 'rete' ? new Guaio('esito_ignoto') : e; }); await rileggi(); },
    /* ---- posta ---- */
    avvisa: (lb, id, vecchia) => funzione('avvisa', { p_lb: lb, p_id: id, p_vecchia: vecchia }).catch(dubbio),
    dimenticata: chi => libera('password_dimenticata', { p_chi: chi }),
    passwordNuova: (gettone, nuova) => libera('password_nuova', { p_gettone: gettone, p_nuova: nuova }).catch(dubbio),
    prossimo: lb => funzione('prossimo_numero', { p_lb: lb }),
    async importa(lb, base, voci, cfg) {
      const p = Object.assign({ lb, base, voci, gettone: crypto.randomUUID() }, cfg ? { cfg } : {});
      /* se la risposta si perde si rimanda una volta: il database riconosce lo stesso invio e non doppia le voci */
      await funzione('importa_voci', { p }, 120000).catch(e => { if (e.codice !== 'rete') throw e; return funzione('importa_voci', { p }, 120000).catch(x => { throw x.codice === 'rete' ? new Guaio('esito_ignoto') : x; }); });
      await rileggi();
    }
  });
})();

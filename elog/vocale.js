/* Messaggi vocali. Nell'editor: pulsante microfono (telefono e computer); si parla, si ferma e l'audio si carica fra gli
   allegati, con il collegamento nel testo. Nelle voci: un lettore accanto a ogni allegato audio. Uguale su cryslog e su GitHub. */
(function () {
  'use strict';
  var AUDIO = /\.(m4a|mp3|webm|ogg|oga|opus|wav|aac)$/i, TIPI = { m4a: 'audio/mp4', aac: 'audio/aac', mp3: 'audio/mpeg', webm: 'audio/webm', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', wav: 'audio/wav' };
  var stile = document.createElement('style');
  stile.textContent = '.cl-voce-audio{display:block;margin:8px 0;max-width:420px}.cl-voce-audio audio{display:block;width:100%;height:40px}.cl-voce-audio small{color:#8a3324}' +
    '.cl-registra{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:100000;box-sizing:border-box;width:max-content;max-width:calc(100vw - 24px);display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px;padding:14px 18px;border:1px solid #d8cbb6;border-radius:12px;background:#fffdf9;color:#241f1a;box-shadow:0 8px 32px rgba(40,30,20,.22);font:600 15px/1.3 "Segoe UI",system-ui,sans-serif}' +
    '.cl-registra i{width:12px;height:12px;border-radius:50%;background:#c0392b}.cl-registra.cl-attivo i{animation:cl-reg 1.2s ease-in-out infinite}@keyframes cl-reg{50%{opacity:.25}}@media (prefers-reduced-motion:reduce){.cl-registra.cl-attivo i{animation:none}}' +
    '.cl-registra b{min-width:44px;font-variant-numeric:tabular-nums}.cl-registra button{box-sizing:border-box;min-height:44px;margin:0;padding:6px 16px;border:1px solid #d8cbb6;border-radius:8px;background:#fff;color:#241f1a;font:inherit;cursor:pointer}.cl-registra button.cl-si{border-color:#1f8a4c;background:#1f8a4c;color:#fff}.cl-registra button:focus-visible{outline:2px solid #1f8a4c;outline-offset:2px}' +
    '@media print{.cl-voce-audio,.cl-registra{display:none}}';
  document.head.appendChild(stile);

  /* ---- lettore ---- */
  function nomeDi(a) {
    try { var u = new URL(a.href, location.href); if (u.origin !== location.origin) return ''; var n = decodeURIComponent(u.pathname.split('/').pop()); return AUDIO.test(n) ? n : AUDIO.test(a.textContent.trim()) ? a.textContent.trim() : ''; } catch (e) { return ''; }
  }
  function carica(s) {
    if (s._via) return; s._via = true;
    fetch(s._url, { credentials: 'same-origin' }).then(function (r) { if (!r.ok || /text\/html/.test(r.headers.get('Content-Type') || '')) throw new Error(r.status); return r.arrayBuffer(); }).then(function (b) {
      /* da memoria e con il tipo giusto: cosi' va anche su iPhone, che vuole un server capace di mandare il file a pezzi */
      var p = s.querySelector('audio'); p.src = URL.createObjectURL(new Blob([b], { type: TIPI[s._est] }));
      p.addEventListener('loadedmetadata', function () {
        if (p.duration !== Infinity) return;   /* registrazione senza durata scritta: la si scopre andando in fondo */
        p.addEventListener('timeupdate', function via() { p.removeEventListener('timeupdate', via); p.currentTime = 0; }); p.currentTime = 1e7;
      }, { once: true });
      p.addEventListener('error', function () { avviso(s, 'Questo browser non riesce a riprodurre l\u2019audio: scaricalo dal collegamento.'); });
    }).catch(function () { avviso(s, 'Audio non caricato: riprova ricaricando la pagina.'); });
  }
  function avviso(s, t) { if (s.querySelector('small')) return; var m = document.createElement('small'); m.textContent = t; s.appendChild(m); }
  var vista = window.IntersectionObserver ? new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) { vista.unobserve(x.target); carica(x.target); } }); }, { rootMargin: '300px' }) : null;
  function lettori() {
    var fatti = {};
    [].forEach.call(document.querySelectorAll('.cl-voce-audio'), function (s) { fatti[s._chi] = true; });
    /* prima i collegamenti nel testo, poi gli allegati che nel testo non ci sono */
    ['td.messageframe a[href], td.messagelist a[href], td.cl-tbody a[href]', 'td.attachmentframe a[href], span.uploaded a[href], td.attribvalue a[href]'].forEach(function (dove) {
      [].forEach.call(document.querySelectorAll(dove), function (a) {
        if (a._clAudio || a.closest('.cl-voce-audio')) return;
        var n = nomeDi(a); if (!n) return; a._clAudio = true;
        var u = new URL(a.href, location.href), chi = n.replace(/^\d{6}_\d{6}[_\/]/, '') + ' ' + ((/(\d{6}_\d{6})/.exec(u.pathname) || [])[1] || u.pathname);
        if (fatti[chi]) return; fatti[chi] = true;
        var s = document.createElement('span'), p = document.createElement('audio');
        s.className = 'cl-voce-audio'; s._chi = chi; s._url = u.href; s._est = AUDIO.exec(n)[1].toLowerCase();
        p.controls = true; p.preload = 'metadata'; p.setAttribute('aria-label', 'Messaggio vocale ' + n); s.appendChild(p);
        a.parentNode.insertBefore(s, a.nextSibling);
        if (vista) vista.observe(s); else carica(s);
      });
    });
  }
  function avvia() {
    lettori(); var t = 0;   /* le risposte e gli allegati nuovi arrivano dopo */
    if (window.MutationObserver) new MutationObserver(function () { clearTimeout(t); t = setTimeout(lettori, 250); }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia); else avvia();

  /* ---- registratore ---- */
  if (!window.CKEDITOR || CKEDITOR.crystalabVocale || !window.MediaRecorder || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
  CKEDITOR.crystalabVocale = true;
  /* m4a prima di tutto: si ascolta ovunque; il "#" in fondo tiene fuori dal disegno cio' che l'editor aggiunge all'indirizzo */
  var FORMATI = [['audio/mp4;codecs=mp4a.40.2', 'm4a'], ['audio/webm;codecs=opus', 'webm'], ['audio/ogg;codecs=opus', 'ogg'], ['audio/mp4', 'm4a'], ['audio/webm', 'webm']], MASSIMO = 30 * 60;
  var icona = 'data:image/svg+xml;utf8,' + '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="%23474747" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22M8.5 22h7"/></svg>'.replace(/[<>"]/g, function (c) { return encodeURIComponent(c); }) + '#';
  CKEDITOR.on('instanceCreated', function (ev) {
    var ed = ev.editor, toccato = false, occupato = false;
    ed.on('configLoaded', function () {
      (ed.config.toolbar || []).forEach(function (g) {
        if (!g || !g.items || g.items.indexOf('Vocale') >= 0) return;
        var i = Math.max(g.items.indexOf('FileUpload'), g.items.indexOf('Fotocamera'));
        if (i >= 0) g.items = g.items.slice(0, i + 1).concat('Vocale', g.items.slice(i + 1));
      });
    });
    ed.on('focus', function () { toccato = true; });
    ed.on('pluginsLoaded', function () { ed.ui.addButton('Vocale', { label: 'Registra un messaggio vocale', icon: icona, toolbar: 'insert', click: registra }); });
    function registra() {
      if (occupato) return;
      if (!ed._clCarica) { alert('La pagina non \u00e8 ancora pronta: aspetta un momento e riprova. Se non basta, ricaricala.'); return; }
      occupato = true;
      var punto = null, box = document.createElement('div'), t = document.createElement('span'), ora = document.createElement('b'), si = document.createElement('button'), no = document.createElement('button');
      try { if (toccato) punto = ed.getSelection().getRanges()[0] || null; if (!punto) { punto = ed.createRange(); punto.moveToElementEditEnd(ed.editable()); } } catch (e) { punto = null; }
      box.className = 'cl-registra'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Messaggio vocale');
      box.appendChild(document.createElement('i')); t.textContent = 'Permetti l\u2019uso del microfono\u2026'; t.setAttribute('role', 'status'); box.appendChild(t);
      no.type = si.type = 'button'; no.textContent = 'Annulla'; si.textContent = 'Ferma e allega'; si.className = 'cl-si'; box.appendChild(no); document.body.appendChild(box); no.focus();
      var flusso = null, reg = null, pezzi = [], inizio = 0, tic = 0, buttato = false, finito = false, luce = null;
      var esce = function (e) { e.preventDefault(); e.returnValue = ''; };
      function chiudi() {
        finito = true; clearInterval(tic); window.removeEventListener('beforeunload', esce);
        if (flusso) flusso.getTracks().forEach(function (x) { x.stop(); });
        if (luce) try { luce.release(); } catch (e) {}
        if (box.parentNode) box.parentNode.removeChild(box); occupato = false;
      }
      function ferma() { if (reg && reg.state !== 'inactive') reg.stop(); }
      no.addEventListener('click', function () {
        if (inizio && Date.now() - inizio > 10000 && !confirm('Buttare via la registrazione?')) return;
        buttato = true; if (reg && reg.state !== 'inactive') reg.stop(); else chiudi();
      });
      si.addEventListener('click', ferma);
      navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(function (f) {
        flusso = f; if (finito) { f.getTracks().forEach(function (x) { x.stop(); }); return; }
        var s = FORMATI.filter(function (x) { return MediaRecorder.isTypeSupported(x[0]); })[0] || ['', 'webm'];
        reg = new MediaRecorder(f, s[0] ? { mimeType: s[0], audioBitsPerSecond: 64000 } : { audioBitsPerSecond: 64000 });
        reg.ondataavailable = function (e) { if (e.data && e.data.size) pezzi.push(e.data); };
        reg.onstop = function () {
          var tipo = (reg.mimeType || s[0]).split(';')[0], est = /mp4/.test(tipo) ? 'm4a' : /ogg/.test(tipo) ? 'ogg' : s[1], d = new Date(inizio || Date.now()), z = function (n) { return ('0' + n).slice(-2); };
          chiudi(); if (buttato) return;
          var b = new Blob(pezzi, { type: tipo }); if (b.size < 200) { alert('Non \u00e8 stato registrato niente: controlla il microfono e riprova.'); return; }
          ed._clCarica([new File([b], 'vocale-' + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + '-' + z(d.getHours()) + z(d.getMinutes()) + z(d.getSeconds()) + '.' + est, { type: tipo })], punto);
        };
        /* una telefonata o il microfono staccato: si tiene quello che c'e' */
        f.getAudioTracks().forEach(function (x) { x.addEventListener('ended', ferma); });
        reg.start(1000); inizio = Date.now(); window.addEventListener('beforeunload', esce);
        box.classList.add('cl-attivo'); t.textContent = 'Sto registrando'; ora.textContent = '0:00'; box.insertBefore(ora, no); box.appendChild(si); si.focus();
        tic = setInterval(function () { var n = Math.floor((Date.now() - inizio) / 1000); ora.textContent = Math.floor(n / 60) + ':' + ('0' + n % 60).slice(-2); if (n >= MASSIMO) ferma(); }, 250);
        if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { if (finito) l.release(); else luce = l; }).catch(function () {});
      }).catch(function (e) {
        var gia = finito; chiudi(); if (gia) return;
        alert(e && /NotAllowed|Security/.test(e.name) ? 'Il browser non ha il permesso di usare il microfono: attivalo nelle impostazioni del sito (il lucchetto o \u201caA\u201d accanto all\u2019indirizzo) e riprova.' : e && /NotFound|Overconstrained/.test(e.name) ? 'Non trovo nessun microfono.' : 'Non riesco a usare il microfono: forse lo sta usando un altro programma.');
      });
    }
  });
})();

/* Un solo pulsante per caricare file e immagini. Per le immagini si sceglie: nel testo, come allegato (con un
   rimando nel testo) o tutti e due. v2: cliccando su un'immagine se ne sceglie la misura, e un collegamento a
   un'immagine puo' diventare l'immagine. Uguale su cryslog e su GitHub. */
(function () {
  'use strict';
  var FOTO = /\.(png|jpe?g|gif|webp|bmp|svg)$/i;
  function crea(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
  /* fatto('testo' | 'allegato' | 'entrambi'); se si annulla non si carica niente */
  window.crystalabChiedi = function (files, fatto) {
    var foto = [].filter.call(files, function (f) { return FOTO.test(f.name || '') || (!/\.\w+$/.test(f.name || '') && /^image\//.test(f.type || '')); });
    if (!foto.length || !window.HTMLDialogElement) { fatto('testo'); return; }
    if (!document.getElementById('cl-chiedi-stile')) {
      var s = crea('style'); s.id = 'cl-chiedi-stile';
      s.textContent = 'dialog.cl-chiedi{box-sizing:border-box;width:440px;max-width:calc(100vw - 24px);margin:auto;padding:22px;border:1px solid #d8cbb6;border-radius:12px;background:#fffdf9;color:#241f1a;box-shadow:0 12px 40px rgba(40,30,20,.28);font:15px/1.4 "Segoe UI",system-ui,sans-serif}dialog.cl-chiedi::backdrop{background:rgba(34,29,23,.45)}' +
        '.cl-chiedi h2{margin:0 0 12px;font-size:17px;line-height:1.3}.cl-chiedi-foto{display:flex;gap:8px;margin:0 0 14px;overflow:hidden}.cl-chiedi-foto img{height:72px;width:auto;max-width:150px;object-fit:contain;border-radius:6px;background:#f1ebe1}.cl-chiedi-foto span{align-self:center;color:#6b5f52}' +
        '.cl-chiedi button{display:block;box-sizing:border-box;width:100%;min-height:48px;margin:0 0 8px;padding:8px 14px;border:1px solid #d8cbb6;border-radius:8px;background:#fff;color:#241f1a;font:inherit;text-align:left;cursor:pointer}.cl-chiedi button b{display:block}.cl-chiedi button small{color:#6b5f52;font-size:13px}.cl-chiedi button:hover{border-color:#1f8a4c;background:#eef7f1}.cl-chiedi button:focus-visible{outline:2px solid #1f8a4c;outline-offset:2px}.cl-chiedi button.cl-no{min-height:40px;margin:4px 0 0;border-color:transparent;background:none;text-align:center;font-weight:600}';
      document.head.appendChild(s);
    }
    var d = crea('dialog', 'cl-chiedi'), h = crea('h2', '', foto.length === 1 ? 'Dove metto l\u2019immagine?' : 'Dove metto le ' + foto.length + ' immagini?'), box = crea('div', 'cl-chiedi-foto'), via = [];
    h.id = 'cl-chiedi-titolo'; d.setAttribute('aria-labelledby', h.id); d.appendChild(h);
    foto.slice(0, 3).forEach(function (f) { var i = crea('img'); i.alt = f.name || ''; i.src = URL.createObjectURL(f); via.push(i.src); box.appendChild(i); });
    if (foto.length > 3) box.appendChild(crea('span', '', '+' + (foto.length - 3)));
    d.appendChild(box);
    var scelta = '';
    [['testo', 'Nel testo', 'Si vede nel punto in cui stai scrivendo'], ['allegato', 'Come allegato', 'In fondo al post, con un rimando nel testo'], ['entrambi', 'Tutti e due', 'Nel testo e anche fra gli allegati']].forEach(function (x) {
      var b = crea('button'); b.type = 'button'; b.appendChild(crea('b', '', x[1])); b.appendChild(crea('small', '', x[2]));
      b.addEventListener('click', function () { scelta = x[0]; d.close(); }); d.appendChild(b);
    });
    var no = crea('button', 'cl-no', 'Annulla'); no.type = 'button'; no.addEventListener('click', function () { d.close(); }); d.appendChild(no);
    d.addEventListener('close', function () { via.forEach(function (u) { URL.revokeObjectURL(u); }); d.parentNode.removeChild(d); if (scelta) fatto(scelta); });
    d.addEventListener('keydown', function (e) { e.stopPropagation(); });
    document.body.appendChild(d); d.showModal(); d.querySelector('button').focus();
  };
  /* pagina di modifica: un clic sulla miniatura di un allegato apre il file */
  document.addEventListener('click', function (ev) {
    var i = ev.target, r = i && i.tagName === 'IMG' && /^att\d/.test(i.name || '') && i.closest('tr.attachment'), v = r && r.querySelector('input[type="hidden"][name^="attachment"]');
    if (v && /^\d{6}_\d{6}_/.test(v.value)) window.open(v.value.slice(0, 13) + '/' + encodeURIComponent(v.value.slice(14)), '_blank', 'noopener');
  });
  if (!window.CKEDITOR || CKEDITOR.crystalabCarica) return;
  CKEDITOR.crystalabCarica = true;
  /* il pulsante Immagine si nasconde soltanto: togliendolo dalla barra l'editor non accetterebbe piu' immagini nel testo */
  var via = crea('style'); via.textContent = '.cke_button.cke_button__image{display:none!important}'; document.head.appendChild(via);
  /* mentre si scrive le immagini si vedono come nel post: miniature, salvo quelle di cui si e' scelta la misura */
  CKEDITOR.addCss('img:not(.cl-misura):not([src*="icons/"]){max-width:min(320px,100%);max-height:240px}img.cl-misura{max-width:100%;height:auto!important}.cke_image_resizer{width:16px!important;height:16px!important;bottom:-6px!important;border-radius:4px;background:#1f8a4c!important}.cke_widget_focused .cke_image_resizer{display:block!important}');
  CKEDITOR.on('instanceCreated', function (ev) { misure(ev.editor); });
  CKEDITOR.on('instanceCreated', function (ev) {
    var ed = ev.editor, campo = null, punto = null, toccato = false;
    ed.on('focus', function () { toccato = true; });
    /* il pulsante "Carica un file" apre subito la scelta dei file, senza la finestra intermedia */
    ed.on('pluginsLoaded', function () { if (ed.getCommand('fileupload')) { ed.addCommand('fileupload', { exec: scegli, canUndo: false, async: true }); if (ed.ui.items && ed.ui.items.FileUpload) ed.ui.items.FileUpload.args[0].label = 'Carica file o immagini'; } });
    function scegli() {
      if (!ed._clCarica) { alert('La pagina non \u00e8 ancora pronta: aspetta un momento e riprova. Se non basta, ricaricala.'); return; }
      punto = null;
      try { if (toccato) punto = ed.getSelection().getRanges()[0] || null; if (!punto) { punto = ed.createRange(); punto.moveToElementEditEnd(ed.editable()); } } catch (e) { punto = null; }
      if (!campo) {
        campo = crea('input'); campo.type = 'file'; campo.multiple = true; campo.id = 'cl-carica-file';
        campo.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none'; campo.tabIndex = -1; campo.setAttribute('aria-hidden', 'true');
        campo.addEventListener('change', function () {
          var l = [].slice.call(campo.files || []); if (!l.length) return;
          window.crystalabChiedi(l, function (modo) { ed._clCarica(l, punto, modo); }); campo.value = '';
        });
        document.body.appendChild(campo);   /* fuori dal modulo: non parte insieme alla voce */
      }
      campo.click();
    }
  });

  /* ---- riquadro sull'immagine o sul collegamento a un'immagine ---- */
  function misure(ed) {
    var box = null, su = null, tipo = '', guarda = null;
    ed.on('configLoaded', function () { var x = ed.config.extraAllowedContent; ed.config.extraAllowedContent = (typeof x === 'string' && x ? x + ';' : '') + 'img(cl-misura)'; });
    function via() { if (box) box.style.display = 'none'; su = null; }
    function nomeFoto(a) { try { var p = decodeURIComponent(new URL(a.href, location.href).pathname); return new URL(a.href, location.href).origin === location.origin && /\/\d{6}_\d{6}[\/_]/.test(p) && FOTO.test(p); } catch (e) { return false; } }
    function widget(im) { try { return ed.widgets.getByElement(new CKEDITOR.dom.element(im)); } catch (e) { return null; } }
    function misura(im, w) {
      var r = im.naturalWidth ? im.naturalHeight / im.naturalWidth : 0; if (!r) return;
      ed.fire('saveSnapshot');
      var g = widget(im); im.classList.add('cl-misura');
      if (g && g.setData) g.setData({ width: w, height: Math.round(w * r) }); else { im.setAttribute('width', w); im.setAttribute('height', Math.round(w * r)); }
      ed.fire('saveSnapshot'); ed.fire('change'); setTimeout(posto, 30);
    }
    function scambia(vecchio, html) {   /* al posto di un elemento, un altro */
      ed.focus(); ed.fire('saveSnapshot');
      var g = tipo === 'foto' && widget(vecchio), e = g ? g.wrapper : new CKEDITOR.dom.element(vecchio), r = ed.createRange();
      r.setStartBefore(e); r.setEndAfter(e); ed.getSelection().selectRanges([r]); ed.insertHtml(html); ed.fire('saveSnapshot'); via();
    }
    function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function inFoto(a, anche) {
      var h = a.getAttribute('data-cke-saved-href') || a.getAttribute('href'), n = a.textContent.trim(), link = anche ? a.outerHTML.replace(/ data-cke-[\w-]+="[^"]*"/g, '') : '', im = new Image();
      im.onload = function () {
        if (!a.isConnected) return;
        var w = Math.min(im.naturalWidth || 480, im.naturalHeight > im.naturalWidth ? 320 : 480);
        scambia(a, '<img class="cl-misura" src="' + esc(h) + '" alt="' + esc(n) + '" width="' + w + '" height="' + Math.round(w * im.naturalHeight / im.naturalWidth) + '">' + (link ? ' ' + link : ''));
      };
      im.onerror = function () { alert('Non riesco ad aprire questa immagine.'); };
      im.src = a.href;
    }
    function inLink(im) { var h = im.getAttribute('data-cke-saved-src') || im.getAttribute('src'), n = im.alt; if (!n) try { n = decodeURIComponent(h.split('/').pop()).replace(/^\d{6}_\d{6}_/, ''); } catch (e) { n = 'immagine'; } scambia(im, '<a href="' + esc(h) + '">' + esc(n) + '</a>&nbsp;'); }
    function crea2() {
      box = crea('div', 'cl-misure'); box.setAttribute('role', 'toolbar');
      box.style.cssText = 'position:absolute;z-index:10050;display:none;flex-wrap:wrap;gap:4px;box-sizing:border-box;max-width:calc(100vw - 16px);padding:6px;border:1px solid #d8cbb6;border-radius:8px;background:#fffdf9;box-shadow:0 6px 22px rgba(40,30,20,.22)';
      box.addEventListener('mousedown', function (e) { e.preventDefault(); });   /* il cursore resta nel testo */
      document.body.appendChild(box);
    }
    function mostra(el, che) {
      if (!box) crea2();
      if (su !== el || tipo !== che) {
        su = el; tipo = che; box.textContent = ''; box.setAttribute('aria-label', che === 'foto' ? 'Misura dell\u2019immagine' : 'Collegamento a un\u2019immagine');
        (che === 'foto' ? [['Piccola', function () { misura(su, 240); }], ['Media', function () { misura(su, 480); }], ['Grande', function () { misura(su, 800); }], ['Intera', function () { misura(su, su.naturalWidth || 1600); }], ['Solo link', function () { inLink(su); }]]
          : [['Mostra l\u2019immagine', function () { inFoto(su, false); }], ['Immagine e link', function () { inFoto(su, true); }]]).forEach(function (x) {
          var b = crea('button', '', x[0]); b.type = 'button';
          b.style.cssText = 'min-height:34px;margin:0;padding:4px 12px;border:1px solid #d8cbb6;border-radius:6px;background:#fff;color:#241f1a;font:600 13px/1.2 "Segoe UI",system-ui,sans-serif;cursor:pointer';
          b.addEventListener('click', function () { if (su && su.isConnected) x[1](); else via(); }); box.appendChild(b);
        });
      }
      box.style.display = 'flex'; posto();
    }
    function posto() {
      if (!su || !box) return; if (!su.isConnected) { via(); return; }
      var f = ed.window && ed.window.getFrame(); if (!f) return;
      var q = f.$.getBoundingClientRect(), r = su.getBoundingClientRect(), y = q.top + r.top - box.offsetHeight - 6, x = q.left + r.left;
      if (r.bottom < 0 || r.top > q.height) { box.style.visibility = 'hidden'; return; }
      box.style.visibility = '';
      if (y < q.top + 2) y = tipo === 'foto' ? q.top + Math.max(r.top, 0) + 6 : q.top + r.bottom + 6;   /* sopra non c'e' posto */
      box.style.top = y + window.pageYOffset + 'px'; box.style.left = Math.max(8, Math.min(x, document.documentElement.clientWidth - box.offsetWidth - 8)) + window.pageXOffset + 'px';
    }
    function scegli2() {
      if (ed.readOnly || ed.mode !== 'wysiwyg') { via(); return; }
      var g = ed.widgets && ed.widgets.focused, im = g && g.name === 'image' && g.parts && g.parts.image && g.parts.image.$, e, a;
      if (im && !/icons\//.test(im.getAttribute('src') || '')) { mostra(im, 'foto'); return; }
      try { e = ed.getSelection().getStartElement(); a = e && e.getAscendant('a', true); } catch (x) { a = null; }
      if (a && a.$.href && nomeFoto(a.$) && !a.$.querySelector('img')) mostra(a.$, 'link'); else via();
    }
    ed.on('contentDom', function () {
      var doc = ed.document.$; via();
      if (guarda) guarda.disconnect();
      /* trascinando l'angolo cambia la larghezza: da quel momento la misura e' scelta */
      guarda = new MutationObserver(function (l) { l.forEach(function (m) { var i = m.target; if (i.tagName === 'IMG' && i.getAttribute('width') && i.getAttribute('width') !== m.oldValue && !i.classList.contains('cl-misura') && !/icons\//.test(i.getAttribute('src') || '')) i.classList.add('cl-misura'); }); posto(); });
      guarda.observe(doc.body, { subtree: true, attributes: true, attributeFilter: ['width'], attributeOldValue: true });
      doc.addEventListener('mouseup', function () { setTimeout(scegli2, 60); }); doc.addEventListener('keyup', function () { setTimeout(scegli2, 60); });
      ed.window.$.addEventListener('scroll', posto);
    });
    ed.on('selectionChange', function () { setTimeout(scegli2, 60); });
    ed.on('blur', function () { setTimeout(function () { if (!box || !box.contains(document.activeElement)) via(); }, 150); });
    ed.on('mode', via); ed.on('destroy', function () { via(); if (box && box.parentNode) box.parentNode.removeChild(box); });
    window.addEventListener('scroll', posto, { passive: true }); window.addEventListener('resize', posto);
  }
})();

/* Un solo pulsante per caricare file e immagini. Per le immagini si sceglie: nel testo, come allegato (con un
   rimando nel testo) o tutti e due. Uguale su cryslog e su GitHub. */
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
  if (!window.CKEDITOR || CKEDITOR.crystalabCarica) return;
  CKEDITOR.crystalabCarica = true;
  /* il pulsante Immagine si nasconde soltanto: togliendolo dalla barra l'editor non accetterebbe piu' immagini nel testo */
  var via = crea('style'); via.textContent = '.cke_button.cke_button__image{display:none!important}'; document.head.appendChild(via);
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
})();

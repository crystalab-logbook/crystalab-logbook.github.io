/* Pulsante "Scatta una foto" nella barra dell'editor, accanto a "Carica un file": solo su telefoni e tablet.
   Apre la fotocamera; la foto si carica fra gli allegati e compare nel testo, dove si stava scrivendo. */
(function () {
  'use strict';
  if (!window.CKEDITOR || CKEDITOR.crystalabFoto || !(navigator.maxTouchPoints > 0) || !matchMedia('(hover: none) and (pointer: coarse)').matches) return;
  CKEDITOR.crystalabFoto = true;
  var icona = document.currentScript.src.replace(/\.js(\?.*)?$/, '.svg');
  CKEDITOR.on('instanceCreated', function (ev) {
    var ed = ev.editor, campo = null, punto = null, toccato = false;
    ed.on('configLoaded', function () {
      (ed.config.toolbar || []).forEach(function (g) {
        var i = g && g.items ? g.items.indexOf('FileUpload') : -1;
        if (i >= 0 && g.items.indexOf('Fotocamera') < 0) g.items = g.items.slice(0, i + 1).concat('Fotocamera', g.items.slice(i + 1));
      });
    });
    ed.on('focus', function () { toccato = true; });
    ed.on('pluginsLoaded', function () {
      ed.ui.addButton('Fotocamera', { label: 'Scatta una foto', icon: icona, toolbar: 'insert', click: scatta });
    });
    function scatta() {
      if (!ed._clCarica) { alert('La pagina non è ancora pronta: aspetta un momento e riprova. Se non basta, ricaricala.'); return; }
      /* la foto va dove si stava scrivendo; se il testo non è mai stato toccato, in fondo */
      punto = null;
      try {
        if (toccato) punto = ed.getSelection().getRanges()[0] || null;
        if (!punto) { punto = ed.createRange(); punto.moveToElementEditEnd(ed.editable()); }
      } catch (e) { punto = null; }
      if (!campo) {
        campo = document.createElement('input'); campo.type = 'file'; campo.accept = 'image/*'; campo.setAttribute('capture', 'environment');
        campo.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none'; campo.tabIndex = -1; campo.setAttribute('aria-hidden', 'true');
        campo.addEventListener('change', function () {
          var foto = [].slice.call(campo.files || []); if (!foto.length) return;
          (window.crystalabChiedi || function (f, si) { si('testo'); })(foto, function (modo) { ed._clCarica(foto, punto, modo); }); campo.value = '';   /* così la stessa foto si può rimettere */
        });
        document.body.appendChild(campo);   /* fuori dal modulo: non parte insieme alla voce */
      }
      campo.click();   /* subito, dentro il tocco: altrimenti il telefono non apre la fotocamera */
    }
  });
})();

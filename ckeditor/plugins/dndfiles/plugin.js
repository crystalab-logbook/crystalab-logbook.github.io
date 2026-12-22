/* Crystalab: i file trascinati nel testo li gestisce il tema (crystalab-polish v109 e successive, funzione trascina).
   Questo componente resta registrato perche' la configurazione dell'editor lo nomina; l'originale di ELOG e' in
   ~/dndfiles-plugin.js.originale */
CKEDITOR.plugins.add( 'dndfiles', {
	init: function( editor ) {
		editor.addCommand( 'dragndrop', { exec: function() { return true; } } );
	}
} );

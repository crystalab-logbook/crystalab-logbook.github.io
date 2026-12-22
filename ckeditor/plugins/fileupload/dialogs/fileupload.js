/**
 * ELOG - finestra "Carica file" (pulsante freccia della barra dell'editor).
 * Versione Crystalab: il file viene caricato da solo appena scelto (o premendo OK),
 * senza dover premere "Carica" e senza dover scrivere a mano URL e nome.
 */
CKEDITOR.dialog.add( 'fileuploadDialog', function( editor ) {

	var lang = editor.lang.image2;
	var commonLang = editor.lang.common;

	function selectedFiles( dialog ) {
		var el = dialog.getContentElement( 'Upload', 'upload' );
		var inp = el && el.getInputElement();
		return ( inp && inp.$.files ) || [];
	}

	function setStatus( dialog, text ) {
		var el = dialog.getContentElement( 'Upload', 'status' );
		if ( el ) el.getElement().setHtml( text ? CKEDITOR.tools.htmlEncode( text ) : '&nbsp;' );
	}

	/* Carica i file scelti come allegati ELOG; se thenOk è vero, al termine conferma la finestra. */
	function upload( dialog, thenOk ) {
		var files = selectedFiles( dialog );
		if ( !files.length || dialog._elogUploading ) return false;
		dialog._elogUploading = true;
		dialog._elogThenOk = !!thenOk || !!dialog._elogThenOk;
		setStatus( dialog, 'Caricamento in corso…' );

		// ogni caricamento ha un numero: se nel frattempo la finestra viene chiusa o riaperta, il risultato non la tocca
		var token = dialog._elogToken = ( dialog._elogToken || 0 ) + 1;
		var startNext = parent.next_attachment;
		var before = {};

		var formData = new FormData();
		$( "input[name^='attachment']" ).each( function( idx, el ) {
			before[ el.value ] = 1;
			formData.append( $( el ).attr( 'name' ), $( el ).attr( 'value' ) );
		} );
		formData.append( 'drop-count', files.length );
		var firstName = files[ 0 ].name;
		for ( var i = 0; i < files.length; i++ ) {
			formData.append( 'next_attachment', parent.next_attachment );
			formData.append( 'encoding', 'HTML' );
			formData.append( 'attfile', files[ i ] );
			parent.next_attachment += 1;
		}
		formData.append( 'cmd', 'Upload' );

		var hasProgress = typeof progressJs === 'function';
		function done() {
			if ( hasProgress ) progressJs().end();
			dialog._elogUploading = false;
		}

		$.ajax( {
			xhr: function() {
				var xhr = new window.XMLHttpRequest();
				if ( hasProgress ) progressJs().start();
				xhr.upload.addEventListener( 'progress', function( e ) {
					if ( e.lengthComputable && hasProgress ) progressJs().set( e.loaded / e.total );
				}, false );
				return xhr;
			},
			contentType: false,
			processData: false,
			type: 'POST',
			url: 'upload.html?next_attachment=' + parent.next_attachment,
			data: formData,
			success: function( data ) {
				var src = '';
				try {
					var $d = $( data );
					var attch_upload = $( '#attachment_upload', $d );
					// il file nuovo è quello che prima non c'era
					var fresh = $( "input[name^='attachment']", $d ).filter( function() { return this.value && !before[ this.value ]; } );
					// la pagina va aggiornata solo se ELOG ha davvero restituito il modulo con il file aggiunto
					if ( attch_upload.length && fresh.length ) {
						$( '#attachment_upload' ).before( $( '.attachment', $d ).slice( -fresh.length ) );
						$( '#attachment_upload' ).replaceWith( attch_upload );
						src = fresh[ 0 ].value;
					}
				} catch ( e ) {}
				done();
				if ( !src ) parent.next_attachment = startNext;

				// finestra chiusa o riaperta nel frattempo: il file resta fra gli allegati, ma non si tocca la finestra
				if ( token !== dialog._elogToken || !dialog.parts.dialog.isVisible() ) { dialog._elogThenOk = false; return; }

				// nel frattempo è stato scelto un altro file: si carica anche quello
				var cur = selectedFiles( dialog )[ 0 ];
				if ( src && cur && cur !== files[ 0 ] ) { upload( dialog, dialog._elogThenOk ); return; }

				if ( src ) {
					dialog.getContentElement( 'Upload', 'src' ).setValue( src );
					if ( !dialog.getValueOf( 'Upload', 'name' ) ) {
						dialog.getContentElement( 'Upload', 'name' ).setValue( firstName );
						dialog._elogAutoName = firstName;
					}
					setStatus( dialog, 'File caricato: premi OK per inserire il collegamento nel testo.' );
					if ( dialog._elogThenOk ) {
						dialog._elogThenOk = false;
						setTimeout( function() { dialog.click( 'ok' ); }, 100 );
					}
				} else {
					dialog._elogThenOk = false;
					setStatus( dialog, '' );
					alert( 'Caricamento non riuscito: ELOG non ha restituito il file. Riprova.' );
				}
			},
			error: function() {
				done();
				parent.next_attachment = startNext;
				dialog._elogThenOk = false;
				if ( token !== dialog._elogToken ) return;
				setStatus( dialog, '' );
				alert( 'Errore durante il caricamento del file. Riprova.' );
			}
		} );
		return true;
	}

	return {
		title: 'Carica un file',
		minWidth: 260,
		minHeight: 150,

		contents: [
			{
				id: 'Upload',
				label: lang.uploadTab,
				elements: [
					{
						type: 'file',
						id: 'upload',
						label: 'Scegli il file da caricare',
						style: 'height:40px',
						// caricamento automatico appena si sceglie il file
						onChange: function() {
							var dialog = this.getDialog();
							dialog.getContentElement( 'Upload', 'src' ).setValue( '' );
							// il testo scritto a mano resta; si toglie solo il nome messo in automatico per il file precedente
							var nameEl = dialog.getContentElement( 'Upload', 'name' );
							if ( nameEl.getValue() === dialog._elogAutoName ) nameEl.setValue( '' );
							setTimeout( function() { upload( dialog, false ); }, 0 );
						}
					},
					{
						type: 'html',
						id: 'status',
						html: '<div style="min-height:18px;white-space:normal;color:#216235">&nbsp;</div>'
					},
					{
						type: 'text',
						id: 'name',
						label: 'Testo del collegamento (facoltativo)'
					},
					{
						// compilato automaticamente dopo il caricamento
						type: 'text',
						id: 'src',
						label: commonLang.url,
						hidden: true
					}
				]
			}
		],

		onShow: function() {
			this._elogToken = ( this._elogToken || 0 ) + 1;
			this._elogThenOk = false;
			setStatus( this, '' );
		},

		onCancel: function() {
			this._elogToken = ( this._elogToken || 0 ) + 1;
			this._elogThenOk = false;
		},

		buttons: [
			CKEDITOR.dialog.okButton.override( {
				onClick: function( evt ) {
					var dialog = evt.data.dialog;
					var src = dialog.getValueOf( 'Upload', 'src' );
					if ( !src ) {
						if ( dialog._elogUploading ) { dialog._elogThenOk = true; return false; }
						if ( selectedFiles( dialog ).length ) { upload( dialog, true ); return false; }
						alert( 'Scegli prima un file da caricare.' );
						return false;
					}
					if ( dialog.fire( 'ok', { hide: true } ).hide !== false ) dialog.hide();
					return false;
				}
			} ),
			CKEDITOR.dialog.cancelButton
		],

		onOk: function() {
			var dialog = this;
			var src = dialog.getValueOf( 'Upload', 'src' );
			var name = dialog.getValueOf( 'Upload', 'name' ) || src;
			// uno spazio dopo il collegamento: due file inseriti di seguito non si attaccano l'uno all'altro
			var enc = CKEDITOR.tools.htmlEncode;
			editor.insertHtml( '<a href="' + enc( encodeURIComponent( src ) ) + '">' + enc( name ) + '</a> ' );
		}
	};
} );

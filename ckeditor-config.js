/**
 * ELOG - configurazione CKEditor 4.22.1
 * Barra snellita su una riga, skin moono-lisa.
 * Include il porting della scheda "Upload" della finestra Immagine che ELOG
 * aveva aggiunto al plugin image2 della versione 4.5.1 (vedi backup/).
 */
CKEDITOR.editorConfig = function( config ) {
	config.skin = 'moono-lisa';
	config.versionCheck = false;          // niente avviso "versione non supportata"
	// save: richiesto da load-ckeditor.js (Ctrl+S = invia voce)
	config.extraPlugins = 'save,colorbutton,image2,timestamp,dndfiles,eqneditor,fileupload';
	config.removePlugins = 'image,uploadimage,easyimage,cloudservices,exportpdf,scayt,elementspath';
	config.toolbarCanCollapse = false;
	// accenti salvati come caratteri veri (non &agrave;): così la ricerca di ELOG li trova
	config.entities = false;             // anche µ ° ± ecc. come caratteri veri
	config.entities_latin = false;
	config.entities_greek = false;
	config.format_tags = 'p;h1;h2;h3;pre';
	config.colorButton_colors = 'B4232F,D97706,15803D,1D4ED8,6D28D9,111827,6B7280';
	config.colorButton_enableMore = false;
	config.removeDialogTabs = 'link:advanced;table:advanced';

	config.toolbar = [
		{ name: 'format',  items: [ 'Format' ] },
		{ name: 'basic',   items: [ 'Bold', 'Italic', 'Underline', 'Strike', 'Subscript', 'Superscript', '-', 'TextColor', 'BGColor', '-', 'RemoveFormat' ] },
		{ name: 'para',    items: [ 'NumberedList', 'BulletedList', '-', 'Outdent', 'Indent', '-', 'Blockquote' ] },
		{ name: 'links',   items: [ 'Link', 'Unlink' ] },
		{ name: 'insert',  items: [ 'Image', 'FileUpload', 'Table', 'HorizontalRule', 'SpecialChar', 'EqnEditor', 'Timestamp' ] },
		{ name: 'history', items: [ 'Undo', 'Redo' ] },
		{ name: 'tools',   items: [ 'Source', 'Maximize' ] }
	];
};

/* ---- Porting della scheda Upload di ELOG nella finestra Immagine (image2) ---- */
if ( !CKEDITOR.elogImageUploadPatched ) {
	CKEDITOR.elogImageUploadPatched = true;

	function elogSelectedFiles( dialog ) {
		var el = dialog.getContentElement( 'Upload', 'upload' );
		var inp = el && el.getInputElement();
		return ( inp && inp.$.files ) || [];
	}

	/* Carica i file scelti come allegati ELOG e mette l'URL nel campo "src".
	   Se thenOk è vero, al termine conferma il dialogo (inserisce l'immagine). */
	function elogUpload( dialog, thenOk ) {
		var files = elogSelectedFiles( dialog );
		/* Crystalab (Codex 64 #4): un file scelto mentre il precedente si sta ancora caricando non si perde: si carica
		   subito dopo, ed è quello che finisce nel testo */
		/* Crystalab (Codex 65 #2): solo se il file scelto è davvero un altro (il pulsante "Invia al server" premuto
		   durante il caricamento automatico caricava due volte lo stesso file) */
		var chiave = function( f ) { return f ? f.name + '|' + f.size + '|' + f.lastModified : ''; };
		if ( files.length && dialog._elogUploading ) {
			dialog._elogAgain = chiave( files[ 0 ] ) !== dialog._elogFile;
			if ( thenOk ) dialog._elogThenOk = true;
			return true;
		}
		if ( !files.length ) return false;
		dialog._elogUploading = true;
		dialog._elogFile = chiave( files[ 0 ] );
		var gen = dialog._elogGen || 0;   // Crystalab (Codex 64 #6): apertura della finestra a cui appartiene il caricamento
		dialog._elogThenOk = !!thenOk || !!dialog._elogThenOk;

		var formData = new FormData();
				// allegati già presenti nella voce
				$( "input[name^='attachment']" ).each( function( idx, el ) {
					formData.append( $( el ).attr( 'name' ), $( el ).attr( 'value' ) );
				} );
				formData.append( 'drop-count', files.length );
				for ( var i = 0; i < files.length; i++ ) {
					formData.append( 'next_attachment', parent.next_attachment );
					formData.append( 'encoding', 'HTML' );
					formData.append( 'attfile', files[ i ] );
					parent.next_attachment += 1;
				}
				formData.append( 'cmd', 'Upload' );

				var URL = 'upload.html?next_attachment=' + parent.next_attachment;
				var hasProgress = typeof progressJs === 'function';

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
					url: URL,
					data: formData,
					success: function( data ) {
						var attch = $( '.attachment', $( data ) ).last();
						var attch_upload = $( '#attachment_upload', $( data ) );
						var src = ( attch.find( "img" ).last().attr( "src" ) || "" ).split( "?" )[ 0 ];   // con o senza ImageMagick (?thumb)
						// con ImageMagick ELOG mostra la copia "nome.jpg.png": nel testo si usa il file originale
						src = src.replace( /(\.(?:jpe?g|png|gif|bmp|webp|svg))\.png$/i, "$1" );
						/* Crystalab (Codex 63 #2): l'indirizzo si ricava dal nome dell'allegato appena caricato (ELOG non mostra
						   come immagine i WebP e i BMP, e l'<img> mancava) */
						try {
							var vals = $( "input[name^='attachment']", $( data ) ).map( function() { return this.value; } ).get();
							var val = vals.length ? vals[ vals.length - 1 ] : '';
							if ( /^\d{6}_\d{6}_/.test( val ) && /\.(?:jpe?g|png|gif|bmp|webp|svg)$/i.test( val ) )
								src = val.slice( 0, 13 ) + '/' + encodeURIComponent( val.slice( 14 ) );
						} catch ( e ) {}

						$( '#attachment_upload' ).before( attch.slice( -files.length ) );
						$( '#attachment_upload' ).replaceWith( attch_upload );
						if ( hasProgress ) progressJs().end();
						if ( ( dialog._elogGen || 0 ) !== gen ) return;   // finestra chiusa nel frattempo: non la si tocca
						dialog._elogUploading = false;
						if ( dialog._elogAgain ) { dialog._elogAgain = false; elogUpload( dialog, dialog._elogThenOk ); return; }

						if ( src ) {
							dialog.getContentElement( 'info', 'src' ).setValue( src );
							dialog.selectPage( 'info' );
							if ( dialog._elogThenOk ) {
								dialog._elogThenOk = false;
								// lascia a image2 il tempo di leggere le dimensioni
								/* Crystalab (Codex 65 #5): non se nel frattempo la finestra è stata chiusa (e magari riaperta) */
								setTimeout( function() { if ( ( dialog._elogGen || 0 ) === gen ) dialog.click( 'ok' ); }, 400 );
							}
						} else {
							dialog._elogThenOk = false;
							alert( 'Caricamento riuscito ma immagine non trovata nella risposta di ELOG' );
						}
					},
					error: function( xhr ) {
						if ( hasProgress ) progressJs().end();
						if ( ( dialog._elogGen || 0 ) !== gen ) return;
						dialog._elogUploading = false;
						/* Crystalab (Codex 65 #3): se nel frattempo era stato scelto un altro file, si carica quello */
						if ( dialog._elogAgain ) { dialog._elogAgain = false; elogUpload( dialog, dialog._elogThenOk ); return; }
						dialog._elogThenOk = false;
						if ( !( xhr && xhr._clDetto ) ) alert( 'Errore durante il caricamento dell\'immagine' );   // Crystalab (Codex 71 #4): il tema ha già spiegato il nome rifiutato
					}
				} );
				return true;
	}

	CKEDITOR.on( 'dialogDefinition', function( ev ) {
		if ( ev.data.name !== 'image2' ) return;
		var def = ev.data.definition;
		/* Crystalab (Codex 64 #6): chiudendo la finestra (Annulla o OK) un caricamento ancora in corso non la aggiorna
		   più e non la conferma alla riapertura */
		var clHide = def.onHide;
		def.onHide = function() {
			this._elogGen = ( this._elogGen || 0 ) + 1;
			this._elogThenOk = false;
			this._elogAgain = false;
			this._elogUploading = false;
			if ( clHide ) return clHide.apply( this, arguments );
		};
		var tab = def.getContents( 'Upload' );
		if ( !tab ) return;

		tab.hidden = false;
		delete tab.filebrowser;

		var fileEl = tab.get( 'upload' );
		if ( fileEl ) {
			fileEl.hidden = false;
			// caricamento automatico appena si sceglie il file
			fileEl.onChange = function() {
				var dialog = this.getDialog();
				setTimeout( function() { elogUpload( dialog, false ); }, 0 );
			};
		}

		var btn = tab.get( 'uploadButton' );
		if ( btn ) {
			btn.hidden = false;
			delete btn.filebrowser;
			btn.onLoad = function() {
				CKEDITOR.document.getById( this.domId ).on( 'click', function() {
					var dialog = this.getDialog();
					if ( !elogSelectedFiles( dialog ).length ) {
						alert( typeof localize === 'function' ? localize( 'Please select a file!' ) : 'Please select a file!' );
						return false;
					}
					elogUpload( dialog, false );
					return false;
				}, this );
			};
		}

		// OK premuto con file scelto ma URL ancora vuoto: carica prima, poi inserisce
		// (si sostituisce il pulsante OK: annullare l'evento "ok" farebbe chiudere il dialogo)
		def.buttons = [
			CKEDITOR.dialog.okButton.override( {
				onClick: function( evt ) {
					var dialog = evt.data.dialog;
					var src = dialog.getContentElement( 'info', 'src' ).getValue();
					/* Crystalab (Codex 63 #3): con un caricamento in corso si aspetta sempre, anche quando c'è già
					   l'indirizzo dell'immagine che si sta sostituendo */
					if ( dialog._elogUploading ) {
						dialog._elogThenOk = true;
						return false;
					}
					if ( !src && ( dialog._elogUploading || elogSelectedFiles( dialog ).length ) ) {
						if ( !dialog._elogUploading ) elogUpload( dialog, true );
						else dialog._elogThenOk = true;
						return false;
					}
					// comportamento standard del pulsante OK
					if ( dialog.fire( 'ok', { hide: true } ).hide !== false ) dialog.hide();
					return false;
				}
			} ),
			CKEDITOR.dialog.cancelButton
		];
	} );
}

/* immagini nell'area di scrittura: mai più larghe dell'editor */
if ( !CKEDITOR.elogCssPatched ) { CKEDITOR.elogCssPatched = true; CKEDITOR.addCss( 'img{max-width:100%;height:auto}' ); }

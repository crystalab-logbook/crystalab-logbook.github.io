/* Altre pagine di elogd, riga per riga: importazione, password, utenti, configurazione, RSS. */
'use strict';
Object.assign(Pagine, (() => {
  const { testa, pagina, titolo, fine, esc, rfc } = Pagine;
  const chiudi = '</form></body></html>\r\n', dlg = '<table class="dlgframe" cellspacing=0 align=center>';
  const spunta = (n, v, on, t, br) => `<input type=checkbox ${on ? 'checked ' : ''}id="${n}" name="${n}" value="${v}">\n<label for="${n}">${t}</label>${br ? '<br>' : ''}\n`;
  const post = (lb, utente, t, comandi) => testa(t) + '<body><form method="POST" action="./" enctype="multipart/form-data">\n' + titolo(lb, utente) + `<tr><td class="menuframe"><span class="menu1">\n${comandi}</span></td></tr>\n\n`;
  const bottone = (v, n, manda) => `<input type=submit${manda ? ' formmethod=post' : ''} name=${n || 'cmd'} value="${v}">\n`;

  const importa = () => pagina('ELog query', 'Importazione in ELOG') + dlg + `<tr><td class="dlgtitle">
Importazione in ELOG</td></tr>
<tr><td align=center class="dlgform">
Scegli il formato da importare:<br><br>
<input type=button value="CSV" onClick="window.location.href='?cmd=Importa+CSV';">
<input type=button value="XML" onClick="window.location.href='?cmd=Importazione+XML';">
</td></tr>

</table>
` + fine() + chiudi;

  function importaCsv(lb, utente, p) {
    const s = p.sep || '', radio = (id, v, on, t) => `<input type="radio"${on ? ' checked' : ''} id="${id}" name="sep" value="${v}"><label for="${id}">${t}</label>\n`;
    return post(lb, utente, 'Importa CSV ELOG', bottone('Annulla') + bottone('Importa')) + `<tr><td class="form2"><table width="100%" cellspacing=0>
<tr><td class="attribname" nowrap width="10%">Separatore di campo:</td>
<td class="attribvalue">` + radio('sepauto', 'auto', s !== ',' && s !== ';', 'seleziona automaticamente') + radio('comma', ',', s === ',', 'Virgola (,)') + radio('semi', ';', s === ';', 'Punto e virgola (;)') + `</td></tr>
<tr><td class="attribname" nowrap width="10%">Opzioni:</td>
<td class="attribvalue">` + spunta('head', 1, p.head, 'Deduci gli attributi dal file CSV', 1) + spunta('notignore', 1, p.notignore, 'Non ignorare la prima riga', 1) + spunta('preview', 1, 0, 'Anteprima dell\'importazione', 1) +
      spunta('filltext', 1, p.filltext, 'Riempi il testo del corpo (Nel file CSV deve essere presente la colonna di intestazione \'testo\')', 1) + `</td></tr>
<tr><td class="attribname" nowrap width="10%">Nome del file CSV:</td>
<td class="attribvalue">${p.csvfile ? '<b>Re-immettere il nome del file</b>:<br>\n' : ''}<input type="file" size="60" maxlength="200" name="csvfile" ></td></tr>
</table></td></tr></table>

` + fine() + chiudi;
  }
  const importaXml = (lb, utente, p) => post(lb, utente, 'Importazione XML in ELOG', bottone('Annulla') + bottone('Importa')) + `<tr><td class="form2"><table width="100%" cellspacing=0>
<tr><td class="attribname" nowrap width="10%">Opzioni:</td>
<td class="attribvalue">` + spunta('head', 1, p.head, 'Ricava i campi dal file XML', 1) + spunta('keep', 1, p.keep, 'Mantieni gli ID originali delle voci (sovrascrive le voci di questo logbook con lo stesso numero; non serve per le risposte, che vengono ricollegate anche con numeri nuovi)', 1) + spunta('preview', 1, 0, 'Anteprima dell\'importazione', 1) + `</td></tr>
<tr><td class="attribname" nowrap width="10%">Nome del file XML:</td>
<td class="attribvalue">${p.xmlfile ? '<b>Re-immettere il nome del file</b>:<br>\n' : ''}<input type="file" size="60" maxlength="200" name="xmlfile" ></td></tr>
</table></td></tr></table>

` + fine() + chiudi;

  /* d: { tipo: 'CSV' | 'XML', file, nascosti: { sep, head, … }, campi, voci, testo } */
  function anteprimaImporta(d) {
    const t = `Anteprima dell'importazione ${d.tipo} di ${esc(d.file)}`, x = d.tipo === 'XML', cella = (v, i) => `<td class="list${i % 2 ? 2 : 1}">${v === '' ? '&nbsp;' : esc(v)}</td>\n`;
    const breve = s => { const n = s.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').split('\n').map(r => r.trim()).filter(Boolean).slice(0, 3).join('\n').slice(0, 460); return n ? n.replace(/</g, '&lt;') : '&nbsp;'; };
    return pagina(t, './') + `<table class="frame" cellpadding="0" cellspacing="0">
<tr><td class="title1">${t}</td></tr>
<tr><td class="menuframe"><span class="menu1">
` + bottone('Annulla') + bottone(x ? 'Importazione XML' : 'Importa CSV') + Object.entries(d.nascosti).filter(([, v]) => v).map(([k, v]) => `<input type=hidden name=${k} value="${esc(v)}">\n`).join('') + `<input type=hidden name=${x ? 'xmlfile' : 'csvfile'} value="${esc(d.file)}">
</span></td></tr>

<tr><td><table class="listframe" width="100%" cellspacing=0>` + '<tr>\n' + (x ? ['ID', 'Data'] : []).concat(d.campi.map(c => c.n), x ? ['Testo'] : d.testo ? ['testo'] : []).map(n => `<th class="listtitle">${esc(n)}</th>\n`).join('') + '</tr>\n' +
      d.voci.map((v, i) => '<tr>\n' + (x ? cella(String(v.mid), i) + cella(rfc(v.data), i) : '') + d.campi.map(c => cella(v.attr[c.n], i)).join('') + (x || d.testo ? `<td class="summary">${breve(v.testo)}</td>\n` : '') + '</tr>\n').join('') + '</table></td></tr></table>\n' + fine() + chiudi;
  }

  /* ---- password ---- */
  function password(chi, vecchia, errore) {
    return pagina('ELOG cambia password', '.') + '<script>document.form1.method=\'post\';document.form1.enctype=\'multipart/form-data\';</script>\n' + dlg + (errore ? `<tr><td colspan=2 class="dlgerror">${errore}!</td></tr>\n` : '') + `<tr><td colspan=2 class="dlgtitle">
<input type=hidden name=config value="${esc(chi.login)}"><input type=hidden name=cmd value="Modifica password">Cambia la password dell'utente "${esc(chi.login)}"</td></tr>
` + (vecchia ? '<tr><td align=right class="dlgform">Vecchia password:\n<td align=left class="dlgform"><input type=password name=oldpwd>\n</td></tr>\n' : '') + `<tr><td align=right class="dlgform">Nuova password:</td>
<td align=left class="dlgform"><input type=password name=newpwd></td></tr>
<tr><td align=right class="dlgform">Riscrivi la nuova password:</td>
<td align=left class="dlgform"><input type=password name=newpwd2></td></tr>
<tr><td align=center colspan=2 class="dlgform"><input type=submit value="Invia"></td></tr></table>
` + fine() + chiudi;
  }
  const dimenticata = () => pagina('ELOG ripristino password', '.') + dlg + `<tr><td class="dlgtitle">Inserisci il tuo nome utente o l'indirizzo e-mail</td></tr>
<tr><td align=center class="dlgform">
<input type=hidden name=cmd value=Dimenticata>
<input type=text size=40 name=login_name></td></tr>
<tr><td align=center class="dlgform"><input type=submit formmethod=post value="Invia">
</td></tr></table>

` + fine() + chiudi;

  /* arrivando dall'email "password dimenticata" */
  const passwordNuova = (gettone, errore) => pagina('ELOG ripristino password', '/') + dlg + (errore ? `<tr><td colspan=2 class="dlgerror">${errore}!</td></tr>\n` : '') + `<tr><td colspan=2 class="dlgtitle">
<input type=hidden name=cmd value=Dimenticata><input type=hidden name=gettone value="${esc(gettone)}">Scegli una nuova password</td></tr>
<tr><td align=right class="dlgform">Nuova password:</td>
<td align=left class="dlgform"><input type=password name=newpwd></td></tr>
<tr><td align=right class="dlgform">Riscrivi la nuova password:</td>
<td align=left class="dlgform"><input type=password name=newpwd2></td></tr>
<tr><td align=center colspan=2 class="dlgform"><input type=submit formmethod=post value="Invia"></td></tr></table>
` + fine() + chiudi;
  const avviso = (t, x) => pagina(t, '') + dlg + `<tr><td colspan=2 class="dlgtitle">\n${x}</td></tr></table>\n` + fine() + chiudi;

  /* ---- utenti ---- */
  const nuovoUtente = lb => testa('ELOG nuovo utente') + `<body><center><br><br>
${Pagine.testo_alto()}<form name="form1" id="form1" method="POST" action="." enctype="multipart/form-data">

<table class="pframe" cellpadding="0" cellspacing="0"><!-- show_standard_title -->

<tr><td><table width="100%" border="0" cellpadding="0" cellspacing="0">
<tr><td class="title1">&nbsp;&nbsp;${lb ? lb.titolo : 'Crystalab Logbook'}&nbsp;</td>
<td class="title3"><img border=0 src="elog.png" alt="ELOG logo" title="ELOG logo"></td>
</tr></table></td></tr>

<tr><td class="form2"><table width="100%" cellspacing=0>
<tr><td nowrap>Nome utente:</td>
<td><input type=text size=40 name=new_user_name></td>
<td nowrap align=left><font size=2><i>(il nome non può contenere spazi)</i></font></td></tr>
<tr><td nowrap>Nome completo:</td>
<td colspan=2><input type=text size=40 name=new_full_name></tr>
<tr><td nowrap>Email:</td>
<td colspan=2><input type=text size=40 name=new_user_email></tr>
<tr><td nowrap>Password:</td>
<td colspan=2><input type=password size=40 name=newpwd>
<tr><td nowrap>Riscrivi la password:</td>
<td colspan=2><input type=password size=40 name=newpwd2>
</td></tr></table>
<tr><td class="menucenter">
` + bottone('Salva') + bottone('Annulla') + `</td></tr>

</td></tr></table>

</form></center></body></html>
`;
  const richiesto = conferma => pagina('ELOG Registrazione', '') + dlg + '<tr><td colspan=2 class="dlgtitle">\nLa tua richiesta è stata inoltrata all\'amministratore.' + (conferma ? '<br>\nTi è stata mandata un\'email: apri il collegamento che contiene per confermare il tuo indirizzo (guarda anche nello spam).' : '') + '<br>\nPotrai entrare appena l\'amministratore avrà attivato il tuo account.' + (conferma ? '<br>\nLa prima volta usa l\'indirizzo email al posto del nome utente.' : '') + '</td></tr></table>\n' + fine() + chiudi;

  /* io: chi e' collegato; u: la scheda mostrata */
  function configurazione(lb, io, u, utenti, o) {
    const capo = io.admin, per = o.perEmail, lista = utenti.slice().sort((a, b) => { const k = x => per ? x.email + '\u0001' + x.login : x.login; return k(a) < k(b) ? -1 : 1; }), js = esc(u.login).replace(/\\/g, '');
    let h = pagina('ELOG configurazione utente', '.') + `<script type="text/javascript">
<!--

function chkrem()
{
    var subm = confirm("Eliminare davvero l'utente \\"${js}\\"?");
    return subm;
}

function chkdeact(c)
{
    if (c.checked == false)
       return confirm("Sei sicuro di voler disattivare il tuo account?");
    return true;
}

//-->
</script>

` + titolo(lb, io) + (o.avviso ? `<tr><td class="notifymsg" colspan=2>\n${o.avviso}</tr>\n` : '') + `<tr><td class="menuframe"><span class="menu1">
<input type=hidden name=cmd value="Configurazione">
<input type=submit formmethod=post name=cmd value="Salva">
<input type=submit name=cmd value="Indietro">
<input type=hidden name=config value="${esc(u.login)}">
<input type=hidden name=cfgpage value="1">
</span></td></tr>

<tr><td class="form2"><table width="100%" cellspacing=0>
`;
    if (capo) h += `<input type=hidden name=admin value=1>
<tr><td nowrap width="10%">Scegli l'utente:</td>
<td><select name=cfg_user onChange="document.form1.submit()">
` + lista.map(x => `<option ${x.id === u.id ? 'selected ' : ''}value="${esc(x.login)}">${per ? `&lt;${esc(x.email)}&gt; ${esc(x.login)}` : `${esc(x.login)} &lt;${esc(x.email)}&gt;`}\n`).join('') + `</select>
<noscript>
<input type=submit value="Aggiorna">
</noscript>
<input type="checkbox"${per ? ' checked' : ''} name="sort_email" value="1" onChange="document.form1.submit()">Sort by email`;
    h += `<tr><td nowrap width="${capo ? 15 : 10}%">Attivo:</td>\n<td><input type=checkbox name=active value=1${capo ? '' : ' disabled'}${u.attivo ? ' checked' : ''}${capo && u.id === io.id ? ' onClick="return chkdeact(this);"' : ''}></td></tr>
<tr><td nowrap width="15%">Nome utente:</td>
<td><input type=text size=40 name=new_user_name value="${esc(u.login)}"></td></tr>
<tr><td nowrap width="15%">Nome completo:</td>
<td><input type=text size=40 name=new_full_name value="${esc(u.nome)}"></tr>
<tr><td nowrap width="15%">Email:</td>
<td><input type=text size=40 name=new_user_email value="${esc(u.email)}"></td></tr>
<tr><td colspan="2"><br />Iscriviti ai logbook:
<br><span class="selcomment"><b>(abilita la notifica automatica via email)</b></span>
<td></tr>
<tr><td colspan="2"><table><tr>
`;
    const col = Math.min(5, Math.floor(LOGBOOK.length / 16) + 1);
    LOGBOOK.forEach((l, i) => { h += `${i && i % col === 0 ? '<tr>' : ''}<td><input type=checkbox${(u.iscrizioni || []).includes(l.nome) ? ' checked' : ''} id="lb${i}" name="sub_lb${i}" value="${esc(l.nome)}">\n<label for="lb${i}">${l.nome}</label></td>\n` + (i % col === col - 1 ? '</tr>\n' : ''); });
    return h.replace(/\n$/, '') + `<input type=hidden name=crystalab_lb value="${esc(JSON.stringify(LOGBOOK.map(l => l.nome)))}">
</tr></table><br />
<script language="JavaScript" type="text/javascript">
<!--
function SetNone()
  {
    for (var i=0,els=document.querySelectorAll('[name^="sub_lb"]') ; i<els.length ; i++)
      els[i].checked = false;
  }
function SetAll()
  {
    for (var i=0,els=document.querySelectorAll('[name^="sub_lb"]') ; i<els.length ; i++)
      els[i].checked = true;
  }
//-->
</script>
<input type=button value="Imposta tutti" onClick="SetAll();">
<input type=button value="Imposta nessuno" onClick="SetNone();">
</td></tr>
</table></td></tr>
<tr><td class="menuframe"><span class="menu1">
<input type=submit name=cmd value="Modifica password">
<input type=submit formmethod=post name=cmd value="Cancella l'utente" onClick="return chkrem();">
` + (capo ? '<input type=submit name=cmd value="Crea nuovo utente">\n<input type=submit name=cmd value="Modifica il file di configurazione">\n' : '') + '</span></td></tr></table>\n\n' + fine() + chiudi;
  }

  /* ---- file di configurazione ---- */
  function fileCfg(lb, utente, d) {
    return post(lb, utente, 'ELOG Amministratore', bottone('Salva') + bottone('Annulla') + `<input type=hidden name=cfgpage value="1">\n<input type=hidden name=crystalab_ver value="${d.versione}">\n` + (d.globale ? '<input type=hidden name=global value="global">\n<br><center><b>[global]</b></center>' :
      bottone('Cambia [global]') + bottone('Cancella questo logbook') + bottone('Rinomina questo logbook') + bottone('Crea un nuovo logbook'))) + `<tr><td class="form1">
<textarea cols=120 rows=30 wrap=virtual name=Text>
${esc(d.testo)}</textarea>
${d.globale ? '<br><small>Per creare un logbook basta aggiungere il suo nome in una riga &laquo;Group&raquo;: prende le impostazioni del primo logbook dello stesso gruppo.</small>\n' : ''}<br><a target="_blank" href="https://elog.psi.ch/elog/config.html">Syntax Help</a></td></tr>
<tr><td class="menuframe"><span class="menu1">
` + bottone('Salva') + bottone('Annulla') + '</span></td></tr>\n\n</table>\n\n' + fine() + chiudi;
  }
  const togliLb = lb => pagina('Delete logbook', '') + dlg + `<tr><td class="dlgtitle">
<input type=hidden name=cmd value="Cancella questo logbook">
Sicuro di voler cancellare il logbook '${esc(lb.nome)}'?<br><small>Le sue voci restano nel database: tornano se lo ricrei con lo stesso nome.</small></td></tr>
<tr><td align=center class="dlgform">` + bottone('Si', 'confirm', 1) + bottone('No', 'confirm') + '</td></tr>\n\n</table>\n' + fine() + chiudi;
  const rinominaLb = () => pagina('Rinomina il logbook', '') + dlg + `<tr><td class="dlgtitle">
<input type=hidden name=cmd value="Rinomina questo logbook">
Inserisci un nuovo nome per il logbook</td></tr>
<tr><td align=center class="dlgform"><input type=text name="lbname"><br><br>
` + bottone('Rinomina questo logbook', '', 1) + bottone('Annulla') + '</td></tr>\n\n</table>\n' + fine() + chiudi;
  /* dove mettere il logbook nuovo: l'albero di adesso; si parte dal gruppo del logbook aperto */
  const doveLb = lb => {
    const q = (nodi, su) => { for (const n of nodi) { if (n === lb) return su; const r = n.gruppo && q(n.figli, 'g:' + n.gruppo); if (r) return r; } return ''; }, qui = q(ALBERO, '');
    const righe = (nodi, l, su) => nodi.map(n => { if (!n.gruppo && n.nome === su) return ''; const v = (n.gruppo ? 'g:' : 'l:') + (n.gruppo || n.nome); return `<option value="${esc(v)}"${v === qui ? ' selected' : ''}>${'&nbsp;&nbsp;&nbsp;&nbsp;'.repeat(l)}${n.gruppo || n.nome}\n` + (n.gruppo ? righe(n.figli, l + 1, n.gruppo) : ''); }).join('');
    return '<select name=dove>\n<option value="">- nessuno, al primo livello -\n' + righe(ALBERO, 0) + '</select>';
  };
  const nuovoLb = lb => pagina('Crea un nuovo logbook', '') + dlg + `<tr><td class="dlgtitle">
<input type=hidden name=cmd value="Crea un nuovo logbook">
Crea un nuovo logbook</td></tr>
<tr><td align=center class="dlgform">
Nom del logbook :&nbsp;&nbsp;<input type=text name=lbname>
</td></tr>
<tr><td align=center class="dlgform">
Utilizza un logbook esistente come modello : 
<select name=template>
<option value="">- nessuno -
` + LOGBOOK.map(l => `<option value="${esc(l.nome)}">${l.nome}\n`).join('') + `</select>
</td></tr>
<tr><td align=center class="dlgform">
Mettilo dentro : 
${doveLb(lb)}
</td></tr>

<tr><td align=center class="dlgform">
` + bottone('Crea un nuovo logbook', '', 1) + bottone('Annulla', 'tmp') + '</td></tr>\n\n</table>\n' + fine() + chiudi;
  const riapriLb = (n, modello, voci, dove) => pagina('Crea un nuovo logbook', '') + dlg + `<tr><td class="dlgtitle">
<input type=hidden name=cmd value="Crea un nuovo logbook"><input type=hidden name=lbname value="${esc(n)}"><input type=hidden name=template value="${esc(modello)}"><input type=hidden name=dove value="${esc(dove)}">
Un logbook '${esc(n)}' c'era gi&agrave; ed &egrave; stato tolto: le sue ${voci} voci sono ancora nel database e torneranno visibili. Vuoi riaprirlo?</td></tr>
<tr><td align=center class="dlgform">` + bottone('Si', 'confirm', 1) + bottone('No', 'confirm', 1) + '</td></tr>\n\n</table>\n' + fine() + chiudi;

  /* ---- ultime voci in formato RSS ---- */
  function rss(lb, voci, sito) {
    const u = sito + '/' + lbEnc(lb.nome), x = s => String(s || '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const duemila = t => { const b = new TextEncoder().encode(t); return b.length > 2048 ? new TextDecoder().decode(b.slice(0, 2048)).replace(/\uFFFD+$/, '') : t; };
    return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n<channel>\n<title>ELOG ${x(lb.nome)}</title>\n<link>${u}</link>\n<description>${x(lb.titolo)}</description>\n<generator>${VERSIONE.replace(/-.*/, '')}</generator>\n<image>\n<url>${u}/elog.png</url>\n<title>ELOG ${x(lb.nome)}</title>\n<link>${u}</link>\n</image>\n` +
      voci.map(v => `<item>\n<title>${x(lb.campi.map(c => v.attr[c.n]).filter(Boolean).join(', '))}</title>\n<link>${u}/${v.id}</link>\n<description>\n${x(duemila(v.testo))}</description>\n<pubDate>\n${rfc(v.data)}</pubDate>\n</item>\n`).join('') + '</channel>\n</rss>\n';
  }
  return { importa, importaCsv, importaXml, anteprimaImporta, password, dimenticata, passwordNuova, avviso, riapriLb, nuovoUtente, richiesto, configurazione, fileCfg, togliLb, rinominaLb, nuovoLb, rss };
})());

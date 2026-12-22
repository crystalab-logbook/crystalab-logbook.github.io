/* Voci, utenti e file FINTI per provare il sito prima di collegarlo ai dati. Si usa solo se l'indirizzo in collegamento.js e' vuoto. */
'use strict';
const UTENTI = [
  { login: 'demo', nome: 'Mario Rossi', email: 'demo@example.com', parola: 'demo', admin: true },
  { login: 'verdi', nome: 'Giulia Verdi', email: 'verdi@example.com', parola: 'demo' },
  { login: 'neri', nome: 'Paolo Neri', email: 'neri@example.com', parola: 'demo' }
];
const Prova = (() => {
  async function png(w, h, f) {
    const c = new OffscreenCanvas(w, h), g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#222'; g.strokeStyle = '#222'; g.font = '15px sans-serif'; f(g);
    return c.convertToBlob({ type: 'image/png' });
  }
  const picco = (tit, larg) => png(760, 430, g => {
    g.strokeRect(70, 40, 650, 320); g.textAlign = 'center'; g.fillText(tit, 395, 26); g.fillText('omega (secondi d\'arco)', 395, 408);
    for (let i = 0; i <= 6; i++) { const x = 70 + i * 650 / 6; g.beginPath(); g.moveTo(x, 360); g.lineTo(x, 354); g.stroke(); g.fillText(String(-60 + i * 20), x, 380); }
    g.save(); g.translate(28, 200); g.rotate(-Math.PI / 2); g.fillText('intensità (u.a.)', 0, 0); g.restore();
    g.strokeStyle = '#1d4ed8'; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i <= 650; i++) { const u = (i - 325) / larg, y = 350 - 290 / (1 + u * u) - Math.abs(Math.sin(i * 7.3)) * 3; i ? g.lineTo(70 + i, y) : g.moveTo(70, y); } g.stroke();
  });
  const pdf = () => new Blob(['%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 420]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length 78>>stream\nBT /F1 22 Tf 60 340 Td (Scheda del campione S-014) Tj 0 -36 Td (Prova) Tj ET\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF'], { type: 'application/pdf' });
  const H = (...r) => r.join('\r\n\r\n');
  /* struttura dei logbook e utenti */
  async function base() {
    await Archivio.scrivi('cfg', { testo: await (await fetch('/elog/logbook.cfg')).text(), versione: 1 });
    for (const u of UTENTI) await Archivio.registra(u, true);
    const ut = await Archivio.utenti(); ut.find(u => u.login === 'demo').admin = true; await Archivio.scrivi('utenti', ut);
  }
  async function riempi() {
    const G = 864e5, ora = new Date(); ora.setHours(10, 20, 0, 0);
    const t = (g, h, m) => { const d = new Date(+ora - g * G); d.setHours(h, m, 12); return +d; };
    const file = async (lb, quando, nome, blob) => { const a = timbro(quando) + '_' + nome; await Archivio.salvaFile(lb, a, blob); return a; };
    const nuova = (lb, data, chi, attr, testo, att, padre) => Archivio.nuova({ lb, data, padre: padre || 0, attr: Object.assign({ Author: chi }, attr), testo, att: att || [] });
    const V = 'Giulia Verdi', N = 'Paolo Neri', R = 'Mario Rossi', Q = 'Prova A', B = 'Prova D';

    let a = await file(Q, t(6, 10, 24), 'curva_S-014.png', await picco('Campione S-014, riflessione di prova', 26));
    let b = await file(Q, t(6, 10, 25), 'misure_S-014.csv', new Blob(['omega;conteggi\n-20;112\n-10;845\n0;9870\n10;861\n20;120\n'], { type: 'text/csv' }));
    let p = await file(Q, t(6, 10, 26), 'scheda_S-014.pdf', pdf());
    await Archivio.salvaFile(Q, p.replace(/\.pdf$/, '') + '-0.png', await png(595, 420, g => { g.font = '22px Helvetica, Arial, sans-serif'; g.fillText('Scheda del campione S-014', 60, 80); g.fillText('Prova', 60, 116); }));
    const q1 = await nuova(Q, t(6, 10, 20), R, { Type: 'Routine', Campione: 'S-014', Temperatura: '', Tempo: '45', Esito: 'OK', Subject: 'Misura del campione S-014' },
      H('<h3>Obiettivo</h3>', '<p>Controllare la larghezza del picco dopo il taglio.</p>', '<h3>Procedura</h3>', '<ol>\r\n\t<li>Allineamento del campione</li>\r\n\t<li>Curva omega, passo 0,5&Prime;</li>\r\n</ol>', '<h3>Risultato</h3>',
        '<p>La larghezza a met&agrave; altezza &egrave; <strong>5,2&Prime;</strong>. La relazione usata &egrave; <span class="math-tex">\\(n\\lambda = 2d\\sin\\theta\\)</span>.</p>',
        '<table border="1" cellpadding="1" cellspacing="1" style="width:500px">\r\n\t<tbody>\r\n\t\t<tr>\r\n\t\t\t<td>Posizione (mm)</td>\r\n\t\t\t<td>Larghezza (&Prime;)</td>\r\n\t\t</tr>\r\n\t\t<tr>\r\n\t\t\t<td>0,0</td>\r\n\t\t\t<td>5,2</td>\r\n\t\t</tr>\r\n\t\t<tr>\r\n\t\t\t<td>2,5</td>\r\n\t\t\t<td>5,4</td>\r\n\t\t</tr>\r\n\t</tbody>\r\n</table>', '<h3>Note</h3>', '<p>Voce di prova con dati inventati.</p>'), [a, b, p]);
    a = await file(Q, t(5, 9, 41), 'dopo_attacco.png', await picco('S-014 dopo attacco chimico', 17));
    const q2 = await nuova(Q, t(5, 9, 40), V, { Type: 'Info', Campione: 'S-014', Temperatura: '22', Tempo: '10', Esito: 'OK', Subject: 'Re: Misura del campione S-014' },
      H('<p>Ripetuta dopo l\'attacco chimico: il picco &egrave; pi&ugrave; stretto.</p>', `<p><img alt="" src="${a.slice(0, 13)}/${a.slice(14)}" /></p>`), [a], q1);
    await nuova(Q, t(5, 11, 5), R, { Type: 'Info', Campione: 'S-014', Temperatura: '', Tempo: '', Esito: 'Da verificare', Subject: 'Re: Misura del campione S-014' }, '<p>Bene. Serve una seconda misura a 90 gradi.</p>', [], q2);
    await nuova(Q, t(4, 15, 30), N, { Type: 'Problema', Campione: 'S-015', Temperatura: '', Tempo: '', Esito: 'Fallito', Subject: 'Re: Misura del campione S-014' }, '<p>Il campione S-015 si &egrave; mosso durante la misura: da rifare.</p>', [], q1);
    await nuova(Q, t(2, 14, 12), V, { Type: 'Routine', Campione: 'S-016', Temperatura: '65', Tempo: '120', Esito: 'Parziale', Subject: 'Pulizia e ispezione del campione S-016' }, H('<h3>Obiettivo</h3>', '<p>Pulizia prima dell\'incollaggio.</p>', '<h3>Risultato</h3>', '<p>Restano due macchie vicino al bordo.</p>'));
    a = await file('Prova B', t(3, 16, 2), 'incollaggio.jpg', await (async () => { const c = new OffscreenCanvas(640, 420), g = c.getContext('2d'), z = g.createLinearGradient(0, 0, 640, 420); z.addColorStop(0, '#d8d2c6'); z.addColorStop(1, '#8c97a0'); g.fillStyle = z; g.fillRect(0, 0, 640, 420); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(170, 90, 300, 240); g.strokeStyle = '#555'; g.strokeRect(170, 90, 300, 240); g.fillStyle = '#333'; g.font = '18px sans-serif'; g.fillText('immagine finta', 262, 218); return c.convertToBlob({ type: 'image/jpeg', quality: .88 }); })());
    await nuova('Prova B', t(3, 16, 0), N, { Type: 'Routine', Campione: 'V-03', Temperatura: '50', Tempo: '30', Esito: 'OK', Subject: 'Incollaggio di prova V-03' }, H('<h3>Obiettivo</h3>', '<p>Prova di incollaggio tra due vetri.</p>', '<h3>Risultato</h3>', '<p>Nessuna bolla visibile.</p>'), [a]);
    await nuova('Prova B', t(1, 9, 15), R, { Type: 'Problema', Campione: 'V-04', Temperatura: '50', Tempo: '30', Esito: 'Fallito', Subject: 'Bolle nell\'incollaggio V-04' }, '<p>Bolle al centro. Da ripetere con meno colla.</p>');
    await nuova('Prova C', t(8, 11, 0), V, { Type: 'Routine', Campione: 'AB-2', Temperatura: '350', Tensione: '800', Tempo: '20', Esito: 'OK', Subject: 'Bonding anodico AB-2' }, '<p>Voce di prova.</p>');
    await nuova(B, t(1, 12, 20), R, { Type: '', Campione: '2', Subject: 'Taglio di prova del silicio' }, H('<h3>Obiettivo</h3>', '<p>Tagliare un componente di prova.</p>', '<h3>Risultati</h3>', '<p>&nbsp;</p>'));
    await nuova('Macchina 1', t(7, 8, 50), N, { Type: 'Manutenzione', Campione: '', Subject: 'Cambio lama' }, '<p>Lama sostituita, vecchia lama a fine vita.</p>');
    await nuova('Macchina 1', t(2, 17, 5), R, { Type: 'Uso', Campione: 'S-016', Subject: 'Taglio del campione S-016' }, '<p>Dieci tagli, passo 2 mm.</p>');
    await nuova('Macchina 2', t(3, 9, 30), V, { Type: 'Calibrazione', Campione: '', Subject: 'Controllo dello zero' }, '<p>Zero corretto di 0,002&deg;.</p>');
  }
  return { base, riempi };
})();

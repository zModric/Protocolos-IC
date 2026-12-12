/**
 * Protocolos I&C – envío de PDF por correo
 * Pegar en un proyecto nuevo de Google Apps Script (script.google.com) con la cuenta christhopher.uv@gmail.com
 * y publicar como Aplicación web: Ejecutar como "Yo", Acceso "Cualquier usuario".
 */

// Correos de los coordinadores (los nombres se muestran en la app; aquí van solo los correos)
const COORDINADORES = {
  CU: 'christhopher.urquieta@operadoratacamacsp.cl', // CHRISTHOPHER URQUIETA
  PO: 'PEGAR_CORREO_DE_PATRICIO_AQUI'               // PATRICIO ORTIZ
};

// Correos que reciben copia de TODOS los protocolos (no aparecen en la app).
// COPIA: se ven en el correo como "CC".  COPIA_OCULTA: nadie más los ve ("CCO").
// Ejemplo: const COPIA = ['jefe@operadoratacamacsp.cl', 'otro@operadoratacamacsp.cl'];
const COPIA = [];
const COPIA_OCULTA = [];

// Debe ser igual a KEY en index.html
const CLAVE = 'YHj24vGzn5YpEEjW';

// Solo se envía a correos de estos dominios (deja [] para permitir cualquiera)
const DOMINIOS_PERMITIDOS = ['operadoratacamacsp.cl'];

// Opcional: ID de una carpeta de Google Drive para guardar copia de cada PDF ('' = no guardar)
const CARPETA_DRIVE_ID = '';

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.key !== CLAVE) return salida({ ok: false, error: 'clave inválida' });

    // Si el coordinador aún no tiene correo configurado, se envía igual al técnico y a las copias
    const coord = COORDINADORES[d.coord];
    const cc = COPIA.slice();
    if (coord && coord.indexOf('@') > 0) cc.unshift(coord);

    const tec = String(d.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(tec)) return salida({ ok: false, error: 'correo del técnico inválido' });
    if (DOMINIOS_PERMITIDOS.length && !DOMINIOS_PERMITIDOS.some(x => tec.endsWith('@' + x)))
      return salida({ ok: false, error: 'el correo debe ser @' + DOMINIOS_PERMITIDOS.join(' o @') });

    const nombre = String(d.filename || 'Protocolo.pdf').replace(/[^\w .\-]/g, '-').slice(0, 120);
    const pdf = Utilities.newBlob(Utilities.base64Decode(d.pdf), 'application/pdf', nombre);

    MailApp.sendEmail({
      to: tec,
      cc: cc.join(','),
      bcc: COPIA_OCULTA.join(','),
      subject: String(d.subject || 'Protocolo I&C').slice(0, 200),
      body: String(d.body || '').slice(0, 2000),
      attachments: [pdf],
      name: 'Protocolos I&C'
    });

    if (CARPETA_DRIVE_ID) DriveApp.getFolderById(CARPETA_DRIVE_ID).createFile(pdf);
    return salida({ ok: true });
  } catch (err) {
    return salida({ ok: false, error: String(err) });
  }
}

function salida(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Ejecuta esta función una vez desde el editor para autorizar el envío de correos.
function autorizar() {
  MailApp.getRemainingDailyQuota();
}

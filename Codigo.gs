/**
 * Protocolos I&C – envío de PDF por correo
 * Pegar en un proyecto nuevo de Google Apps Script (script.google.com) con la cuenta christhopher.uv@gmail.com
 * y publicar como Aplicación web: Ejecutar como "Yo", Acceso "Cualquier usuario".
 */

// Correo institucional común de los mantenedores (destinatario principal de todos los protocolos)
const CORREO_MANTENEDORES = 'instrumentista@operadoratacamacsp.cl';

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

// Opcional: ID de una carpeta de Google Drive para guardar copia de cada PDF ('' = no guardar)
const CARPETA_DRIVE_ID = '';

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.key !== CLAVE) return salida({ ok: false, error: 'clave inválida' });

    // Destinatarios: correo de mantenedores + coordinador elegido + copias fijas.
    // Si el coordinador aún no tiene correo configurado, se envía igual al resto.
    const valido = x => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(x || '').trim());
    const coord = COORDINADORES[d.coord];
    const para = [CORREO_MANTENEDORES].filter(valido);
    const cc = COPIA.filter(valido);
    if (valido(coord)) cc.unshift(coord);
    const cco = COPIA_OCULTA.filter(valido);
    if (!para.length && !cc.length && !cco.length) return salida({ ok: false, error: 'no hay correos configurados en el script' });

    const nombre = String(d.filename || 'Protocolo.pdf').replace(/[^\w .\-]/g, '-').slice(0, 120);
    const pdf = Utilities.newBlob(Utilities.base64Decode(d.pdf), 'application/pdf', nombre);

    MailApp.sendEmail({
      to: (para.length ? para : cc.length ? [cc.shift()] : [cco.shift()]).join(','),
      cc: cc.join(','),
      bcc: cco.join(','),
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

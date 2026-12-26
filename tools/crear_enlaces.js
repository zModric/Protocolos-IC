// Crea enlaces de OneDrive "Cualquier persona – Puede ver" para cada PDF de la carpeta PROTOCOLOS DE PRUEBA.
// Se ejecuta en el navegador integrado de la app de Claude, en una pestaña de
// https://operadoratacamacsp-my.sharepoint.com con la sesión de Christhopher iniciada
// (window._spPageContextInfo.isAnonymousGuestUser debe ser false).
// Reemplaza __RUTAS__ por el contenido de faltantes.json (lista de "Subcarpeta/archivo.pdf").
// Resultado: window.__enlaces = {"archivo.pdf": "https://..."} y window.__errores = {ruta: motivo}.
(async () => {
  const R = __RUTAS__;
  const web = '/personal/christhopher_urquieta_operadoratacamacsp_cl';
  const root = web + '/Documents/2. AREA INSTRUMENTACIÓN/PROTOCOLOS DE PRUEBA/';
  const c = window._spPageContextInfo || {};
  if (c.isAnonymousGuestUser !== false) return { error: 'sin sesión iniciada en OneDrive' };
  const H = { Accept: 'application/json;odata=nometadata' };
  const dig = (await (await fetch(web + '/_api/contextinfo', { method: 'POST', headers: H })).json()).FormDigestValue;
  const ok = {}, bad = {};
  for (const r of R) {
    try {
      const u = web + "/_api/web/GetFileByServerRelativePath(decodedurl='" + encodeURIComponent((root + r).replace(/'/g, "''")) + "')/ListItemAllFields/ShareLink";
      const x = await fetch(u, {
        method: 'POST',
        headers: { ...H, 'Content-Type': 'application/json;odata=nometadata', 'X-RequestDigest': dig },
        body: JSON.stringify({ request: { createLink: true, settings: { linkKind: 4, expiration: null } } })
      });
      const j = await x.json();
      const i = j.sharingLinkInfo;
      if (x.ok && i && i.LinkKind === 4 && i.Url) ok[r.split('/').pop()] = i.Url;
      else bad[r] = x.status + ' ' + JSON.stringify(j['odata.error'] || j).slice(0, 150);
    } catch (e) { bad[r] = String(e); }
  }
  window.__enlaces = ok; window.__errores = bad;
  return { creados: Object.keys(ok).length, errores: bad };
})()

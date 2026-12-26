#!/usr/bin/env python3
"""Genera protocolos.json (índice del buscador de la app) a partir del listado
de la carpeta PROTOCOLOS DE PRUEBA de OneDrive.

Uso:  python3 tools/generar_indice.py <listado> [salida] [--enlaces enlaces.json] [--faltantes faltantes.json]
  <listado>  JSON devuelto por device_list_dir (recursive=true) o un texto con
             una ruta "Subcarpeta/archivo.pdf" por línea.
  [salida]   por defecto protocolos.json en la raíz del repositorio.

  --enlaces   JSON {"archivo.pdf": "enlace de OneDrive"} con enlaces directos nuevos
             (los ya guardados en protocolos.json se conservan).
  --faltantes escribe la lista JSON de rutas "Subcarpeta/archivo.pdf" que aún no tienen enlace
             (para crearlos con tools/crear_enlaces.js).

Solo se indexan archivos con el formato TAG_AAAA-MM-DD[_HHMM]_Prot-Tipo.pdf.
El campo "actualizado" cambia solo si cambia la lista de protocolos.
"""
import json, re, sys
from datetime import datetime
from zoneinfo import ZoneInfo
from pathlib import Path

PAT = re.compile(r'^(?P<t>.+?)_(?P<f>\d{4}-\d{2}-\d{2})(?:_(?P<h>\d{4}))?_Prot-(?P<ti>[A-Za-z]+)(?:_\d+)?\.pdf$', re.I)


def rutas(texto):
    texto = texto.strip()
    if texto.startswith('{') or texto.startswith('['):
        d = json.loads(texto)
        ents = d.get('entries', d) if isinstance(d, dict) else d
        return [e['name'] for e in ents if isinstance(e, dict) and e.get('type') == 'file']
    return [l.strip() for l in texto.splitlines() if l.strip()]


def opcion(args, nombre):
    if nombre in args:
        i = args.index(nombre)
        v = args[i + 1]
        del args[i:i + 2]
        return v
    return None


def main():
    args = sys.argv[1:]
    f_enl = opcion(args, '--enlaces')
    f_falt = opcion(args, '--faltantes')
    src = Path(args[0])
    out = Path(args[1]) if len(args) > 1 else Path(__file__).resolve().parent.parent / 'protocolos.json'
    items = []
    for r in rutas(src.read_text(encoding='utf-8')):
        r = r.replace('\\', '/')
        carpeta, _, nombre = r.rpartition('/')
        m = PAT.match(nombre)
        if not m:
            continue
        items.append({'t': m['t'].upper(), 'f': m['f'], 'h': m['h'] or '', 'ti': m['ti'],
                      's': carpeta or 'Sin carpeta', 'n': nombre})
    items.sort(key=lambda x: (x['t'], x['f'], x['h']))
    prev = None
    if out.exists():
        try:
            prev = json.loads(out.read_text(encoding='utf-8'))
        except Exception:
            prev = None
    enl = {x['n']: x['u'] for x in (prev or {}).get('p', []) if x.get('u')}
    if f_enl:
        nuevos = json.loads(Path(f_enl).read_text(encoding='utf-8'))
        enl.update({k: v for k, v in nuevos.items() if str(v).startswith('https://')})
    for x in items:
        if x['n'] in enl:
            x['u'] = enl[x['n']]
    falt = [x['s'] + '/' + x['n'] for x in items if not x.get('u')]
    if f_falt:
        Path(f_falt).write_text(json.dumps(falt, ensure_ascii=False), encoding='utf-8')
    print(f'Protocolos sin enlace directo: {len(falt)}.')
    if prev and prev.get('p') == items:
        print(f'Sin cambios ({len(items)} protocolos).')
        return
    ahora = datetime.now(ZoneInfo('America/Santiago')).strftime('%Y-%m-%d %H:%M')
    out.write_text(json.dumps({'actualizado': ahora, 'p': items}, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'Índice actualizado: {len(items)} protocolos de {len({i["t"] for i in items})} equipos.')


if __name__ == '__main__':
    main()

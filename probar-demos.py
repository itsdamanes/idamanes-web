"""Ejecuta cada demostración de github/demos en Chrome, dentro de un marco aislado como el del sitio,
y anota en github/estado.json cuáles funcionan. Las librerías de la CDN se sirven desde una carpeta local
y los archivos del repositorio salen de git; el resto de la red queda cortado.
Uso: python3 probar-demos.py [--todo] [--capturas]"""
import asyncio, html, json, mimetypes, os, re, subprocess, sys
from urllib.parse import unquote
from playwright.async_api import async_playwright

AQUI = os.path.dirname(os.path.abspath(__file__))
GH = os.path.join(AQUI, 'github')
CDN = os.environ.get('CDN_LOCAL', '/home/claude/trabajo/cdn-prueba/node_modules')
ALIAS = {('react', '17.0.2'): 'react17', ('react-dom', '17.0.2'): 'reactdom17', ('react', '18.3.1'): 'react18', ('react-dom', '18.3.1'): 'reactdom18', ('prop-types', '15.8.1'): 'prop-types',
         ('bootstrap', '5.3.3'): 'bootstrap533', ('bootstrap', '5.2.2'): 'bootstrap522', ('bootstrap', '5.3.0-alpha1'): 'bootstrap530a1', ('bootstrap', '5.3.0-alpha3'): 'bootstrap530a3'}
ARNES = open(os.path.join(AQUI, 'src', 'arnes.js'), encoding='utf-8').read()
informe = json.load(open(os.path.join(GH, 'informe.json'), encoding='utf-8'))
ruta_estado = os.path.join(GH, 'estado.json')
estado = json.load(open(ruta_estado, encoding='utf-8')) if os.path.exists(ruta_estado) else {}
TODO = '--todo' in sys.argv; CAPTURAS = '--capturas' in sys.argv; LOTE = 1 if '--de-a-uno' in sys.argv else 3
casos = {}
for n in informe:
    for v in n['versiones']:
        for d in v['demos'] + v.get('descartadas', []):
            if d.get('huella'): casos.setdefault(d['huella'], {'repo': n['repo'], 'sha': v['sha'], 'nombre': d['nombre'], 'modo': d.get('modo', '')})
faltantes = []
import tempfile
TMP = tempfile.mkdtemp(prefix='demos-')

async def ruta(route):
    url = route.request.url
    m = re.match(r'https://cdn\.jsdelivr\.net/npm/((?:@[^/]+/)?[^@/]+)@([^/]+)/(.+?)(?:[?#].*)?$', url)
    if m:
        carpeta = ALIAS.get((m.group(1), m.group(2)))
        f = carpeta and os.path.join(CDN, carpeta, m.group(3))
        if f and os.path.isfile(f): return await route.fulfill(body=open(f, 'rb').read(), content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream', headers={'access-control-allow-origin': '*'})
        faltantes.append(url); return await route.abort()
    m = re.match(r'https://cdn\.jsdelivr\.net/gh/[^/]+/([^@/]+)@([0-9a-f]+)/(.+?)(?:[?#].*)?$', url)
    if m:
        r = subprocess.run(['git', '-C', os.path.join(GH, 'repos', m.group(1)), 'show', m.group(2) + ':' + unquote(m.group(3))], capture_output=True)
        if r.returncode == 0: return await route.fulfill(body=r.stdout, content_type=mimetypes.guess_type(m.group(3))[0] or 'application/octet-stream', headers={'access-control-allow-origin': '*'})
        return await route.fulfill(status=404, body='')
    if url.startswith(('about:', 'data:', 'blob:', 'file:')): return await route.continue_()
    await route.abort()

MARCO = """<!doctype html><meta charset="utf-8"><body style="margin:0"><script>window.__m = []; addEventListener('message', function (e) { if (e.data && e.data.idamanes === 1) window.__m.push({ t: e.data.t, d: e.data.d }); });</script>
<iframe id="m" sandbox="allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox" style="border:0;display:block;width:1280px;height:800px" srcdoc="%s"></iframe>"""
REVISION = """(() => { const b = document.body; if (!b) return { texto: 0, hijos: 0, raiz: null };
  const raiz = document.getElementById('root') || document.getElementById('app');
  return { texto: (b.innerText || '').trim().length, hijos: b.querySelectorAll('img, input, button, form, canvas, svg, pre, table').length, raiz: raiz ? raiz.childElementCount : null, primeras: (b.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 110) }; })()"""

async def probar(ctx, h, caso):
    pg = await ctx.new_page()
    try:
        demo = open(os.path.join(GH, 'demos', h + '.html'), encoding='utf-8').read().replace('<!--ARNES-->', '<script>' + ARNES + '</script>', 1)
        envoltura = os.path.join(TMP, h + '.html')      # el marco se abre desde un archivo: así se parece al sitio real
        open(envoltura, 'w', encoding='utf-8').write(MARCO % html.escape(demo, quote=True))
        await pg.goto('file://' + envoltura, wait_until='domcontentloaded')
        for _ in range(30):
            await pg.wait_for_timeout(100)
            if any(x['t'] == 'cargado' for x in await pg.evaluate('window.__m')): break
        marco = [f for f in pg.frames if f != pg.main_frame]
        fin = {'pruebas': 'Pruebas:', 'consola': 'El programa terminó.'}.get(caso['modo'])
        for _ in range(60 if fin else 7):                      # las pruebas y los programas de consola escriben de a una línea: se espera el final
            await pg.wait_for_timeout(100)
            if fin and marco and fin in (await marco[0].evaluate("document.body ? document.body.innerText : ''")): break
        await pg.wait_for_timeout(1500 if caso['modo'] == 'cuaderno' else 150)
        mensajes = await pg.evaluate('window.__m')
        rev = await marco[0].evaluate(REVISION) if marco else {'texto': 0, 'hijos': 0, 'raiz': None}
        errores = [x['d'].get('x', '') for x in mensajes if x['t'] == 'error']
        fallo = None
        if not any(x['t'] == 'listo' for x in mensajes): fallo = 'la página no llegó a cargarse'
        elif errores: fallo = errores[0]
        elif rev['raiz'] == 0: fallo = 'la aplicación no dibujó nada'
        elif rev['texto'] == 0 and rev['hijos'] == 0: fallo = 'la página queda en blanco'
        elif caso['modo'] == 'pruebas' and ' FAIL ' in (await marco[0].evaluate('document.body.innerText')): fallo = 'las pruebas no pasan en esta versión'
        if CAPTURAS:
            os.makedirs(os.path.join(AQUI, 'capturas', 'demos'), exist_ok=True)
            await pg.screenshot(path=os.path.join(AQUI, 'capturas', 'demos', '%s-%s-%s.png' % (caso['repo'], caso['sha'], h[:6])))
        consola = [x['d'].get('x', '') for x in mensajes if x['t'] == 'consola'][:3]
        return h, ({'ok': False, 'error': fallo[:200]} if fallo else {'ok': True}), rev.get('primeras', ''), consola
    finally:
        await pg.close()

async def main():
    pendientes = [h for h in casos if TODO or h not in estado]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--disable-features=IsolateSandboxedIframes'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 800}); await ctx.route('**/*', ruta)
        for i in range(0, len(pendientes), LOTE):
            for h, res, primeras, consola in await asyncio.gather(*[probar(ctx, h, casos[h]) for h in pendientes[i:i + LOTE]]):
                estado[h] = res; c = casos[h]
                print(('  ok   ' if res['ok'] else '  FALLA') + ' %-32s %s %-22s %s' % (c['repo'][:32], c['sha'], c['nombre'][:22], res.get('error') or (primeras[:70] + (' | consola: ' + ' / '.join(consola)[:60] if consola else ''))))
        await b.close()
    vivos = {h: estado[h] for h in estado if h in casos}        # solo se guarda el estado de las demostraciones que existen
    json.dump(vivos, open(ruta_estado, 'w', encoding='utf-8'), indent=1, ensure_ascii=False, sort_keys=True)
    print('%d probadas ahora, %d en total, %d fallan' % (len(pendientes), len(vivos), sum(1 for v in vivos.values() if not v['ok'])))
    if faltantes: print('Librerías que la CDN local no tiene:', sorted(set(faltantes)))
if __name__ == "__main__": asyncio.run(main())

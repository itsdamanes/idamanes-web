# Dibuja las imágenes que aparecen al compartir un enlace (1200×630) en publicar/og/es y publicar/og/en.
# Solo hace falta volver a ejecutarlo si cambian los libros o los nombres de las secciones:  python3 og.py   (necesita Playwright y Chrome)
import asyncio, html, json, os, subprocess, sys
from playwright.async_api import async_playwright
RAIZ = os.path.dirname(os.path.abspath(__file__)); F = 'file://' + RAIZ + '/node_modules/@fontsource-variable/'
D = json.loads(subprocess.check_output(['node', '-e', "const fs=require('fs');const d=new Function(fs.readFileSync('src/datos.js','utf8')+';return {TEMAS,LIBROS};')();process.stdout.write(JSON.stringify(d))"], cwd=RAIZ))
EN = json.load(open(RAIZ + '/src/en/datos.json', encoding='utf-8'))
CSS = """@font-face{font-family:Newsreader;font-weight:200 800;src:url(%snewsreader/files/newsreader-latin-standard-normal.woff2)}@font-face{font-family:Newsreader;font-weight:200 800;src:url(%snewsreader/files/newsreader-latin-ext-standard-normal.woff2);unicode-range:U+0100-02BA}
@font-face{font-family:Inter;font-weight:100 900;src:url(%sinter/files/inter-latin-wght-normal.woff2)}@font-face{font-family:Inter;font-weight:100 900;src:url(%sinter/files/inter-latin-ext-wght-normal.woff2);unicode-range:U+0100-02BA}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;background:#fff;color:#0B1B3A;font-family:Inter;position:relative}
.s{font-family:Newsreader;font-weight:400;letter-spacing:-.02em;line-height:1}
.nombre{position:absolute;left:76px;top:52px;font-size:46px}.portada .nombre{font-size:146px;top:38px}
.bajada{position:absolute;left:76px;top:190px;font-size:33px;color:#46557A}
.puertas{position:absolute;left:72px;right:72px;bottom:0;height:344px;display:flex;align-items:flex-end;gap:12px}
.p{flex:1;border-radius:12px 12px 0 0;padding:26px 30px 40px;display:flex;flex-direction:column;justify-content:flex-end;position:relative}
.p::before{content:'';position:absolute;left:30px;right:30px;top:26px;height:10px;border-top:2px solid currentColor;border-bottom:1px solid currentColor;opacity:.55}
.p b{font-family:Newsreader;font-weight:400;letter-spacing:-.02em;font-size:56px;line-height:1}
.ing{background:#0B1B3A;color:#fff;height:90%%}.lit{background:#1D4ED8;color:#fff;height:100%%}.eve{background:#7CC0FF;color:#0B1B3A;height:82%%}
.seccion .puertas{height:470px}.seccion .p{flex:0 0 150px;height:34%%}.seccion .p.activa{flex:1;height:100%%;padding:34px 44px 48px}.seccion .p.activa::before{left:44px;right:44px;top:34px}
.seccion .p.activa b{font-size:112px}.seccion .p.activa span{font-size:31px;line-height:1.3;margin-top:22px;max-width:23em;opacity:.94}
.saber .titulo{position:absolute;left:76px;top:150px;font-size:98px;max-width:1000px}.saber .bajada{top:372px;max-width:900px;line-height:1.3}.saber .puertas{height:130px}.saber .p{height:100%%}.saber .p.lit{height:76%%}.saber .p.eve{height:54%%}
.libro .tomo{position:absolute;left:76px;top:150px;width:290px;height:420px;border-radius:6px 14px 14px 6px;padding:50px 30px 34px 38px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 24px 50px rgba(11,27,58,.22)}
.libro .tomo::before{content:'';position:absolute;left:38px;right:30px;top:28px;height:9px;border-top:2px solid currentColor;border-bottom:1px solid currentColor;opacity:.55}
.libro .tomo b{font-family:Newsreader;font-weight:400;font-size:34px;line-height:1.08;letter-spacing:-.01em}.libro .tomo i{font-style:normal;font-size:18px;opacity:.85}
.libro .datos{position:absolute;left:430px;right:76px;top:150px;height:420px;display:flex;flex-direction:column;justify-content:center;gap:22px}
.libro .tema{font-size:25px;font-weight:600;display:flex;align-items:center;gap:12px}.libro .tema u{width:20px;height:20px;border-radius:5px;display:block}
.libro .titulo{font-size:var(--t)}.libro .autor{font-size:34px;color:#46557A}.libro .pie{font-size:24px;color:#46557A;margin-top:10px}
""" % (F, F, F, F)
T = {'es': {'bajada': 'Construyo, leo y organizo.', 'ing': 'Ingeniería', 'lit': 'Literatura', 'eve': 'Eventos', 'pie': 'De la biblioteca de Ignacio Damanes',
            'ingenieria': 'Lo que construyo, y una bitácora que ejecuta mi código día por día.', 'literatura': 'Un estante para hojear, un mapa para perderse y reseñas abiertas.', 'eventos': 'TEDxVitacura y el congreso «IA y el Futuro del Trabajo».',
            'saber': 'Lo que sé y me gusta saber', 'saber2': 'Lo que estudié, lo que aprendí trabajando y lo que leo por gusto, en un solo árbol.'},
     'en': {'bajada': 'I build, I read and I organize.', 'ing': 'Engineering', 'lit': 'Reading', 'eve': 'Events', 'pie': 'From Ignacio Damanes’s library',
            'ingenieria': 'What I build, and a log that runs my code day by day.', 'literatura': 'A shelf to browse, a map to get lost in and open reviews.', 'eventos': 'TEDxVitacura and the “AI and the Future of Work” conference.',
            'saber': 'What I know and like to learn', 'saber2': 'What I studied, what I learned on the job and what I read for pleasure, in a single tree.'}}
COLOR = {'fil': ('#0B1B3A', '#fff', '#0B1B3A'), 'des': ('#1D4ED8', '#fff', '#1D4ED8'), 'lit': ('#7CC0FF', '#0B1B3A', '#7CC0FF'), 'cie': ('#E3ECFD', '#0B1B3A', '#7F93BF')}
e = html.escape
def pagina(clase, cuerpo): return '<!doctype html><meta charset="utf-8"><style>' + CSS + '</style><body class="' + clase + '"><div class="nombre s">Ignacio Damanes</div>' + cuerpo
def puertas(t, activa=None, texto=''):
    return '<div class="puertas">' + ''.join('<div class="p %s%s">%s</div>' % (k, ' activa' if k == activa else '', ('<b>' + e(t[k]) + '</b>' + ('<span>' + e(texto) + '</span>' if k == activa else '')) if activa in (None, k) else '') for k in ('ing', 'lit', 'eve')) + '</div>'
def laminas(idioma):
    t = T[idioma]; L = {'portada': pagina('portada', '<div class="bajada" style="top:206px">' + e(t['bajada']) + '</div>' + puertas(t))}
    for nombre, k in (('ingenieria', 'ing'), ('literatura', 'lit'), ('eventos', 'eve')): L[nombre] = pagina('seccion', puertas(t, k, t[nombre]))
    L['saber'] = pagina('saber', '<div class="titulo s">' + e(t['saber']) + '</div><div class="bajada">' + e(t['saber2']) + '</div><div class="puertas"><div class="p ing"></div><div class="p lit"></div><div class="p eve"></div></div>')
    for l in D['LIBROS']:
        titulo, autor, tema = l['titulo'], l['autor'], D['TEMAS'][l['tema']]
        if idioma == 'en': titulo, autor, tema = EN['libros'][l['id']][0], EN['autores'].get(autor, autor), EN['TEMAS'][l['tema']]
        c = COLOR[l['tema']]; n = len(titulo); tam = 104 if n <= 14 else 88 if n <= 24 else 72 if n <= 40 else 58
        L['libro-' + l['id']] = pagina('libro', '<div class="tomo" style="background:%s;color:%s;border:2px solid %s"><b>%s</b><i>%s</i></div><div class="datos"><div class="tema"><u style="background:%s;border:2px solid %s"></u>%s</div><div class="titulo s" style="--t:%dpx">%s</div><div class="autor">%s</div><div class="pie">%s</div></div>'
                                       % (c[0], c[1], c[2], e(titulo), e(autor), c[0], c[2], e(tema), tam, e(titulo), e(autor), e(t['pie'])))
    return L
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox']); pg = await b.new_page(viewport={'width': 1200, 'height': 630}); n = 0
        for idioma in ('es', 'en'):
            os.makedirs(RAIZ + '/publicar/og/' + idioma, exist_ok=True); tmp = RAIZ + '/.og-lamina.html'
            for nombre, h in laminas(idioma).items():
                open(tmp, 'w', encoding='utf-8').write(h); await pg.goto('file://' + tmp); await pg.evaluate('document.fonts.ready')
                desborda = await pg.evaluate("[...document.querySelectorAll('.titulo, .tomo b, .p.activa')].some(x => x.scrollHeight > x.clientHeight + 2 || x.getBoundingClientRect().bottom > 632)")
                if desborda: print('revisar (texto apretado):', idioma, nombre)
                await pg.screenshot(path='%s/publicar/og/%s/%s.png' % (RAIZ, idioma, nombre)); n += 1
            os.remove(tmp)
        await b.close(); print(n, 'imágenes en publicar/og/')
asyncio.run(main())

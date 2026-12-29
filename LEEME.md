# Sitio de Ignacio Damanes

Sitio personal en español y en inglés: una portada con tres entradas (Ingeniería, Literatura, Eventos)
y un cuarto acceso, Currículum, que se abre con un código. Debajo, el botón «¿Qué es lo que sé y me
gusta saber?» abre un árbol que mezcla lo estudiado, lo aprendido trabajando y los libros leídos.
En Ingeniería, la bitácora de código ejecuta dentro de la página los proyectos de GitHub: primero los
destacados y, si alguien quiere más, todos los días. En Literatura, los visitantes pueden reseñar cada libro.

## Verlo en tu computador

Hay dos formas:

```bash
npm start        # sirve publicar/ en http://localhost:4173, igual que Vercel (inglés: /en)
```

Así ves el sitio tal como quedará publicado, con sus direcciones reales. No necesita `npm install`; se
detiene con Ctrl + C. El contador de visitas no corre en localhost, y los avisos solo se muestran en la terminal.
Las reseñas también se pueden probar: quedan en la memoria del programa (se borran al detenerlo) y se aprueban en
http://localhost:4173/moderar con la clave `clave-de-prueba-local`.

La otra forma, sin terminal:

Abre `vista-previa/Idamanes_sitio_interactivo.html` con doble clic (o `Idamanes_sitio_interactivo_en.html`
para la versión en inglés). No hace falta servidor: cada archivo trae el sitio entero y navega con `#`.
La carpeta `publicar/` es la misma página repartida en archivos, hecha para Vercel; abierta con doble clic
no funciona, porque sus direcciones (`/libro/fundacion`) necesitan un servidor.
La vista previa necesita internet para las portadas de los libros (Open Library), las tipografías (Google Fonts) y,
en las demostraciones de código, para React, Bootstrap y las imágenes de cada repositorio (jsDelivr).
Sin conexión, cada libro muestra una tapa dibujada, el texto usa la tipografía del sistema y solo
funcionan las demostraciones hechas con HTML y CSS.

## Qué hay en cada carpeta

| Archivo | Para qué sirve |
|---|---|
| `src/datos.js` | Todo el contenido público: correo de contacto, libros, temas, trabajos de ingeniería, proyectos destacados, árbol de conocimientos, eventos y charlas |
| `conocimientos-origen.md` | Qué ramos de la malla alimentan cada tema del árbol. **Privado: no se publica** |
| `src/cv-privado.json` | El currículum, sin cifrar. **No se publica ni se sube a git** |
| `codigo-cv.txt` | El código que abre el currículum, en una sola línea. **No se sube a git** |
| `src/plantilla.html`, `src/estilos.css`, `src/app.js` | Estructura, diseño (tema claro y oscuro) y comportamiento |
| `src/api/resenas.js` | La función que recibe, entrega y modera las reseñas. `npm run build` la deja lista en `publicar/api/resenas.mjs` |
| `src/api/en-memoria.js` | El reemplazo de la base de datos para `npm start` y las pruebas. No se publica |
| `src/moderar.jsx`, `src/moderar.html` | El panel privado `/moderar`, hecho con React |
| `github.mjs` | Lee los repositorios de GitHub y prepara cada versión para ejecutarse (`src/codigo.json`) |
| `github/ajustes.json` | Usuario de GitHub, títulos y resúmenes de cada proyecto, y lo que se quiere ocultar |
| `github/estado.json` | Qué demostraciones funcionaron al probarlas en un navegador |
| `src/arnes.js` | El código que acompaña a cada demostración dentro de su marco aislado |
| `src/en/interfaz.json`, `src/en/plantilla.json` | Las traducciones al inglés de botones, mensajes y textos fijos (español → inglés) |
| `src/en/datos.json` | Las traducciones al inglés del contenido: libros, etiquetas, trabajos, eventos, árbol y proyectos de código |
| `src/cv-privado.en.json` | El currículum en inglés, sin cifrar. **No se publica ni se sube a git** |
| `i18n.mjs` | Aplica las traducciones al generar el sitio y avisa si falta alguna |
| `servir.mjs` | Sirve `publicar/` en tu computador como lo hace Vercel (`npm start`) |
| `construir.mjs` | Genera `publicar/` (una página por dirección, en los dos idiomas) y `vista-previa/` (un archivo por idioma), y cifra el currículum |
| `og.py` | Dibuja las imágenes que aparecen al compartir un enlace (`publicar/og/`). Ya vienen hechas |
| `vista-previa/` | El sitio en un solo archivo por idioma, para abrirlo con doble clic. No se publica |
| `publicar/` | **La carpeta que se sube a Vercel**: el sitio, la función de avisos, los iconos y la imagen que aparece al compartir el enlace |
| `publicar/api/aviso.js` | La función que te avisa cuando alguien entra o abre el currículum |
| `publicar/miniaturas/` | La imagen del primer proyecto destacado |
| `cambiar-codigo.mjs` | Cambia el código del currículum sin instalar nada |
| `probar-aviso.mjs`, `probar-resenas.mjs` | Pruebas de las dos funciones (`npm test`, no usan internet) |

## Cambiar algo y volver a generar el sitio

```bash
npm install      # solo la primera vez
npm run build    # genera publicar/ y vista-previa/
```

Si agregas o cambias un texto en español y no tiene traducción, `npm run build` se detiene y lista lo que
falta; se completa en `src/en/` (ver «El sitio en inglés»).

En una copia recién bajada de git no están el currículum ni su código (son privados y viven solo en tu
computador). Ahí `npm run build` también funciona: conserva el currículum que ya está cifrado en `publicar/datos/`.

### La frase de la portada, el correo y los proyectos destacados

- La frase que te presenta está en `src/plantilla.html`, justo debajo del nombre (`class="bajada"`), y su versión en inglés
  en `src/en/plantilla.json`. La descripción que muestran Google y LinkedIn está en `construir.mjs`, en `TXT`.
- `CORREO`, al comienzo de `src/datos.js`, es la dirección pública de contacto: aparece en la portada, en Currículum, en
  el pie y en el buscador. Si lo dejas vacío (`''`), esos enlaces desaparecen.
- `DESTACADOS`, también en `src/datos.js`, son los repositorios que la bitácora de código muestra primero, en ese orden.
  El primero va a todo el ancho y con imagen si existe `publicar/miniaturas/<repositorio>.webp` (1200 × 750).

### Agregar un libro

En `src/datos.js`, dentro de `LIBROS`:

```js
{ id: 'mi-libro', titulo: 'Título', autor: 'Autora', tema: 'lit', etiquetas: ['novela', 'chile'],
  portada: 1234567,        // opcional: número de portada en Open Library, o una imagen tuya
  resena: 'Mi reseña…',    // opcional
  estrellas: 4,            // opcional: mi nota, de 1 a 5
  paginas: 320 }           // opcional: define el grosor del lomo
```

- `tema` es uno de `fil`, `des`, `lit`, `cie` (se definen en `TEMAS`).
- Las `etiquetas` crean las conexiones del mapa: dos libros se unen si comparten autor o etiquetas.
- Para encontrar el número de portada: busca el libro en openlibrary.org, abre la edición y copia
  el número de la dirección de la imagen (`covers.openlibrary.org/b/id/NÚMERO-L.jpg`).
  Mira la imagen antes de usarla: hay portadas de otro libro, páginas interiores, sellos de biblioteca encima
  y algunas que avisan «This is not the actual book cover». Conviene que mida 300 px de ancho o más.
  Si no pones `portada`, el sitio dibuja una tapa con el título y el autor.
- Para usar una foto de tu ejemplar, guárdala en `publicar/portadas/` y pon su dirección:
  `portada: '/portadas/mi-libro.jpg'`. En la vista previa de un solo archivo se verá la tapa dibujada.
- Si la foto es cuadrada, con la tapa al centro y márgenes blancos a los lados, agrega `recorte: 0.643`
  (el ancho de la tapa dividido por su alto) y el sitio muestra solo la tapa.
- Agrega también su título en inglés en `src/en/datos.json`, dentro de `libros` (`"mi-libro": ["Title"]`), sus
  etiquetas nuevas en `etiquetas` y, si escribiste `resena`, su traducción en `resenas` (`"mi-libro": "My review…"`).
  Si falta algo, `npm run build` se detiene y dice qué.

### El árbol «Lo que sé y me gusta saber»

Está en `src/datos.js`: `RAMAS` (las ramas, repartidas a los dos lados) y `SABERES` (los temas).

```js
{ id: 'negociar', rama: 'per', nombre: 'Negociación', base: ['equipo'],
  libros: ['supere'],                                   // opcional: ids de LIBROS que acompañan al tema
  texto: 'Preparar una conversación difícil y buscar acuerdos que sirvan a ambas partes.',
  ver: [['Texto del enlace', '#/eventos']] }            // opcional: dónde aparece en el sitio
```

- `base` son los temas en que se apoya; con eso se dibujan las conexiones al elegir un tema.
- `libros` muestra cada libro como un lomo junto al tema y en su ficha. La página de cada libro
  enlaza de vuelta a los temas donde aparece. **Al agregar un libro nuevo, súmalo a algún tema.**
- Los nombres son de temas, no de ramos, y el árbol no habla de la carrera ni de fechas.
  La correspondencia con la malla (y qué ramos siguen pendientes) está solo en `conocimientos-origen.md`.
- `npm run build` se detiene si un tema apunta a otro tema o a un libro que no existe.

### Cambiar el código del currículum

```bash
node cambiar-codigo.mjs
```

Te pide el código nuevo dos veces, vuelve a cifrar el currículum (español e inglés, en `publicar/datos/` y en `vista-previa/`) y deja el código
en `codigo-cv.txt`. No necesita `npm install`. Después hay que volver a publicar.
(También sirve el camino largo: escribir el código en `codigo-cv.txt` y ejecutar `npm run build`.)

Quien no tiene el código ve en la misma página un botón para pedírtelo por correo, con el mensaje ya empezado.

El currículum va cifrado en `publicar/datos/cv.es.json` y `cv.en.json` (AES-256-GCM, con la clave derivada del código);
el navegador lo descarga recién cuando alguien escribe un código.
Sin el código no se puede leer, ni siquiera mirando el código fuente de la página. Por eso conviene
un código largo: cuatro palabras al azar o más de 16 caracteres. Uno corto se puede adivinar probando.

## La bitácora de código (GitHub)

```bash
npm run github   # lee github.com/itsdamanes y actualiza src/codigo.json
npm run build    # vuelve a generar publicar/ y vista-previa/
```

`npm run github` descarga cada repositorio propio (no los forks) y recorre los commits hechos desde
que se creó el repositorio. Para cada commit arma una versión que se pueda ejecutar en el navegador:

- páginas HTML y CSS: tal cual, en un solo documento;
- proyectos con React, Vite, Create React App o webpack: compilados con esbuild
  (React y Bootstrap se piden a la CDN de jsDelivr);
- pruebas con Jest: se ejecutan en el navegador con un intérprete compatible (`test`, `expect`);
- programas de consola: se ejecutan y se muestra lo que escriben;
- cuadernos de Jupyter: se muestran con las salidas que quedaron guardadas (Python no se ejecuta).

El código de los repositorios se lee y se compila, pero no se ejecuta en tu computador.
En el sitio, cada demostración corre en un marco aislado (`iframe` con `sandbox`): no puede leer
ni cambiar nada del resto de la página.

No aparecen los repositorios vacíos, los que solo tienen la plantilla, las páginas iniciales de una
plantilla sin cambios (lista `plantillas` de `github/ajustes.json`) ni las versiones marcadas como
fallidas en `github/estado.json`. El script escribe al final qué dejó fuera y por qué.

En `github/ajustes.json` puedes:

- cambiar el título y el resumen de un proyecto (`proyectos`);
- ocultar un repositorio completo: `"ocultar": { "nombre-del-repo": "motivo" }`;
- ocultar una sola versión: `"ocultarVersiones": ["nombre-del-repo@abc1234"]`.

`probar-demos.py` es opcional: abre cada demostración en Chrome con Playwright y actualiza
`github/estado.json`. Necesita `pip install playwright` y una carpeta con las librerías de la CDN
(variable `CDN_LOCAL`). Sin ese paso, las versiones nuevas aparecen sin probar.

## Saber quién entra

El sitio tiene dos formas de contarte las visitas. Ninguna usa cookies y las dos funcionan solo con el
sitio publicado (al abrir el archivo en tu computador no se cuenta nada).

### 1. El contador: Vercel Web Analytics

Muestra cuánta gente entra, a qué páginas, desde qué país, con qué dispositivo y desde qué sitio llegó.

- Se activa una vez: en vercel.com, proyecto `idamanes` → **Analytics** → **Enable**. Empieza a contar
  desde la publicación siguiente, así que conviene activarlo antes de publicar.
- Como el sitio navega con `#`, cada sección se informa con una dirección propia: `/`, `/ingenieria`,
  `/conocimientos`, `/literatura`, `/mapa`, `/eventos`, `/cv`, `/libro/<libro>` y `/codigo/<proyecto>`.
  **`/cv/abierto` significa que alguien abrió el currículum con el código.**
- En el plan Hobby, a diciembre de 2026, Vercel incluye 50.000 eventos al mes y guarda un mes de historia.

### 2. El aviso al teléfono

`publicar/api/aviso.js` te manda un mensaje cuando alguien entra (una vez por visita) y cuando alguien
abre el currículum. Dice desde qué ciudad y país, por qué sección entró, de qué sitio venía, con qué
tipo de dispositivo y la hora de Chile. Ejemplo:

    Alguien entró a tu sitio
    Desde Viña del Mar, Chile, con un teléfono.
    Entró por la portada y venía de www.linkedin.com.

Está apagado hasta que elijas por dónde recibirlo. Se elige con variables de entorno del proyecto en
Vercel (**Settings → Environment Variables**, o `npx vercel env add NOMBRE --environment production`
desde la carpeta `publicar/`). Basta una de estas opciones:

| Variable | Qué poner |
|---|---|
| `NTFY_TEMA` | Lo más simple. Instala la app **ntfy** en el teléfono, suscríbete a un tema con un nombre largo e imposible de adivinar y escribe ese mismo nombre aquí. El nombre hace de contraseña: quien lo sepa puede leer los avisos |
| `TELEGRAM_TOKEN` y `TELEGRAM_CHAT` | El token de un bot creado con @BotFather y el número del chat que recibe los mensajes |
| `AVISO_WEBHOOK` | La dirección de un webhook entrante de Slack (o cualquiera que reciba `{"text": "…"}`) |

Las variables valen desde la publicación siguiente. Para dejar de recibir avisos, borra la variable.

### No contar tus propias visitas

Abre una vez `https://idamanes.vercel.app/#/no-contarme` en cada navegador que uses (computador y teléfono).
Desde ahí tus visitas no se cuentan ni generan avisos. Con `#/contarme` se vuelve atrás.

### Qué se guarda y qué no

- No hay cookies. La dirección IP no se guarda ni se reenvía: la función solo la usa, mezclada y en
  memoria, para no avisar dos veces por la misma persona en media hora.
- No se cuenta a quien tiene activado «No rastrear» (Do Not Track o Global Privacy Control), ni a los
  robots, ni las vistas del archivo abierto en el computador.
- El pie del sitio avisa que las visitas se cuentan.
- De las reseñas se guarda el libro, la puntuación, el texto, el nombre (si la persona lo escribe) y la fecha.

## Las reseñas de los visitantes

En la página de cada libro, cualquiera puede dejar una puntuación y un comentario. Nada se publica solo: cada
reseña queda esperando, te llega un aviso (por los mismos canales de «El aviso al teléfono») y tú decides en
**`/moderar`** si se publica, se retira o se borra. Las que publicas las ve todo el mundo, en los dos idiomas.

Mientras no haya una base de datos conectada, el sitio funciona igual y la sección de reseñas no aparece.

### Activarlas, una sola vez

Los nombres de los botones de Vercel pueden haber cambiado un poco.

1. **La base de datos.** En vercel.com, proyecto `idamanes` → **Storage** → crea una base **Neon** (Postgres), con el plan
   gratis y la región de Washington D. C. (`iad1`, donde Vercel ejecuta las funciones si no eliges otra), y conéctala al
   proyecto. Eso agrega sola la variable `DATABASE_URL`. La tabla la crea el sitio la primera vez que la necesita.
2. **La clave del panel.** En **Settings → Environment Variables** agrega `RESENAS_CLAVE`, con una contraseña de 16
   caracteres o más. Es la que pide `/moderar`; guárdala en tu gestor de contraseñas y no la escribas en ningún archivo.
3. **Publica** el sitio (más abajo): las variables valen desde la publicación siguiente.
4. **Pruébalas:** reseña un libro, entra a `https://idamanes.vercel.app/moderar`, publica la reseña y mira la página del
   libro. Puede tardar unos minutos en verse, porque Vercel guarda una copia de la lista para no consultar la base
   en cada visita.

Para cambiar la clave, cambia la variable y vuelve a publicar.

### Cómo se cuidan

- Una persona puede enviar unas cinco reseñas cada media hora (la cuenta se lleva en la memoria de la función, así que es
  aproximada) y nunca hay más de trescientas esperando revisión: eso sí lo cuida la base, y evita que alguien la llene.
- Tras diez claves equivocadas, `/moderar` deja de responderle a esa conexión durante media hora.
- El panel recuerda la clave en el navegador donde entraste, hasta que presiones **Salir**. No lo dejes abierto en un
  computador ajeno.
- React se descarga solo al abrir `/moderar`: quien visita el sitio no lo carga.

## El pueblo que gobiernan tres filósofos

En `/pueblo` se ve la repetición de una partida: una IA interpreta a Platón, Maquiavelo y Marx, que gobiernan un pueblo durante
ocho estaciones. La página es estática y no consulta a ninguna IA, así que las visitas no cuestan nada. Por ahora solo está en
español, ninguna página del sitio la enlaza y pide a los buscadores que no la muestren.

- `pueblo/reglas.js`: las leyes, los sucesos y todas las cuentas. Sin IA.
- `pueblo/personajes.js`: cómo piensa cada gobernante.
- `pueblo/partidas/`: solo guardan decisiones; la página vuelve a calcular el resto. Si cambias las reglas, las partidas viejas
  pueden dejar de ser válidas: `npm test` avisa.
- La página muestra `partida-1.json`. Para mostrar otra, cambia ese nombre al comienzo de `src/pueblo.js` y ejecuta `npm run build`.

Para crear otra partida, en la que cada gobernante es una consulta aparte a Claude:

```bash
ant auth login   # o la variable ANTHROPIC_API_KEY; el programa ant: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm run pueblo -- --semilla 7 --tope 5
```

Son 48 consultas que se pagan por uso. `--tope` es el gasto máximo en dólares: al alcanzarlo, no hace más consultas y la partida
no se guarda. El gasto real puede pasarse por las consultas que ya iban en camino. La primera partida es distinta: la jugó
Claude en una sola conversación, y la página lo dice.

## Publicarlo en Vercel

Se publica **solo la carpeta `publicar/`**. Ahí no hay nada privado: el currículum va cifrado en
`datos/`. `codigo-cv.txt` y `src/cv-privado*.json` quedan fuera de esa carpeta y además están en
`.gitignore`: no deben subirse nunca. Publica siempre desde `publicar/`; el archivo `.vercelignore` de esta
carpeta es una red de seguridad por si alguna vez se ejecuta `vercel` un nivel más arriba.

```bash
cd publicar
npx vercel            # vista previa: entrega una dirección para revisar (pide iniciar sesión si hace falta)
npx vercel --prod     # producción: reemplaza lo que hay en idamanes.vercel.app
```

La vista previa no toca el sitio actual; solo `--prod` lo reemplaza. La carpeta ya viene enlazada con tu
proyecto `idamanes` de Vercel (`publicar/.vercel/project.json`, copiado de tu carpeta `Portafolio Idamanes`).
Si alguna vez hay que enlazarla de nuevo: `npx vercel link --yes --project idamanes`.

Antes de pasar a producción:

1. Pon tu propio código del currículum (`node cambiar-codigo.mjs`, desde la carpeta del proyecto).
2. Activa Analytics en el proyecto (arriba) y, si quieres avisos, agrega la variable del canal.
3. Conecta la base de datos y la clave de las reseñas: la portada invita a leerlas y, sin la base, la sección no aparece.
4. Revisa la vista previa en el computador y en el teléfono.

Cada vez que cambies algo: `npm run build` y otra vez `npx vercel --prod` desde `publicar/`.

Dos cosas a tener presentes:

- El proyecto `idamanes` de Vercel está conectado al repositorio del portafolio anterior
  (`github.com/itsdamanes/idamanes.com`). Si algún día haces `git push` a `main` en ese repositorio, Vercel
  volverá a publicar el sitio viejo encima de este. Para evitarlo, desconecta el repositorio en
  **Settings → Git** o reemplaza su contenido por el de la carpeta `publicar/`.
- Si más adelante usas un dominio propio, agrégalo al principio de `DOMINIOS` en `src/datos.js` y ejecuta
  `npm run build`: el contador solo funciona en los dominios de esa lista (y en `*.vercel.app`), y de ahí
  sale también la dirección que usan las vistas previas al compartir el enlace.

## Direcciones, carga por partes e inglés

### Direcciones reales

En el sitio publicado cada página tiene su propia dirección, sin `#`: `/ingenieria`, `/libro/fundacion`,
`/conocimientos/agentes`, `/codigo/Filoso_IA`. `npm run build` deja en `publicar/` una página ya armada por
dirección (264 en total, sumando los dos idiomas), cada una con su título, su descripción y su imagen para
compartir, además de `sitemap.xml` y `robots.txt` para los buscadores. Dentro del sitio se sigue navegando
sin recargar. Los enlaces antiguos con `#` (`/#/libro/fundacion`) siguen funcionando: pasan solos a la
dirección nueva. Una dirección que no existe responde 404 y deja al visitante en la portada.

`publicar/vercel.json` le dice a Vercel que sirva las páginas sin `.html`, y qué hacer con las direcciones que
no tienen página propia (un libro dentro del mapa, una versión concreta de un proyecto).

En `src/app.js` y `src/datos.js` los enlaces internos se siguen escribiendo `#/libro/fundacion`: el propio sitio
los convierte a la dirección real, en el idioma que corresponda.

### Carga por partes

| Parte | Cuándo se descarga |
|---|---|
| Página, estilos, GSAP y el código del sitio | Siempre |
| `assets/grafo.*.js` (220 KB) | Solo al abrir el mapa de lecturas |
| `assets/codigo.*.json` (524 KB) | Solo al ejecutar un proyecto de la bitácora |
| `datos/cv.*.json` | Solo al escribir un código en Currículum |
| `/api/resenas` | Solo en Literatura, en el mapa y en la página de un libro |
| `assets/moderar.*.js` (React, 229 KB) | Solo en `/moderar` |
| Tipografías (`fuentes/`) | Desde tu propio dominio, solo las que la página usa |

Los archivos de `assets/` llevan una huella en el nombre (`app.es.5c620be2c5.js`): el navegador los guarda un
año y, cuando cambias algo, el nombre cambia y se bajan de nuevo. Los estilos y el código van compactados en
`publicar/`; la versión legible es la de `src/`.

Las portadas de los libros siguen llegando desde Open Library: son imágenes de las editoriales y no me
corresponde copiarlas a tu sitio. Si quieres servirlas tú, guárdalas en `publicar/portadas/` y cambia el
campo `portada` de cada libro en `src/datos.js` por la dirección de la imagen (`'/portadas/mi-libro.jpg'`).

### El sitio en inglés

La versión en inglés vive bajo `/en` (`/en/reading`, `/en/book/fundacion`, `/en/knowledge`…) y se llega con el
botón **EN / ES** de la barra, que lleva a la misma página en el otro idioma. Las direcciones internas del
código son siempre las españolas; el inglés solo cambia las palabras de la dirección.

El español es la fuente. Al generar el sitio se aplican tres archivos:

- `src/en/interfaz.json` y `src/en/plantilla.json`: pares «texto en español → texto en inglés».
- `src/en/datos.json`: el contenido, por identificador (libros, etiquetas, trabajos, eventos, ramas y temas
  del árbol, títulos de los proyectos de código).
- `src/cv-privado.en.json`: el currículum en inglés (privado, igual que el español).

No se traducen los títulos de las charlas TEDx ni los mensajes de los commits: son como fueron publicados.
Las reseñas de visitantes se muestran como cada persona las escribió.

### Imágenes para compartir

`publicar/og/es/` y `publicar/og/en/` traen una imagen por sección y una por libro. Si agregas un libro,
`python3 og.py` las vuelve a dibujar (necesita Playwright y Chrome); mientras no exista la del libro nuevo,
su página usa la imagen de Literatura.

## Créditos

- Portadas: Open Library Covers API (openlibrary.org).
- Animación: GSAP y su plugin Flip (gsap.com; licencia estándar sin costo de GSAP).
- Mapa de grafos: force-graph, de Vasco Asturiano (licencia MIT).
- Iconos: Lucide (licencia ISC).
- Reseñas: el controlador de Postgres de Neon y, en el panel, React (los dos con licencia MIT).
- Compilación de los proyectos de GitHub: esbuild (licencia MIT). Sus archivos y librerías llegan por jsDelivr.
- Tipografías: Newsreader, Space Grotesk e Inter (licencia OFL), servidas por Google Fonts.
- Criterios de movimiento y estilo: ui-ux-pro-max-skill (licencia MIT).

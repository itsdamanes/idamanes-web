/* ═══════════ CONTENIDO PÚBLICO: edita aquí ═══════════
   Cada libro: id (no lo cambies una vez publicado), titulo, autor, tema y etiquetas.
   Opcionales: corto (título breve para el lomo), portada (número de portada en Open Library, o una imagen tuya: '/portadas/mi-libro.jpg'),
   recorte (ancho ÷ alto de la tapa, solo si esa foto trae márgenes blancos a los lados),
   resena (tu opinión) y estrellas (tu puntuación, de 1 a 5).
   Las etiquetas arman el mapa: dos libros se enlazan si comparten autor o etiquetas. */
/* Dominios donde está publicado el sitio. El contador de visitas solo funciona ahí y en las vistas previas de Vercel. */
const DOMINIOS = ['idamanes.vercel.app'];
/* Correo de contacto: aparece en la portada, en Currículum y en el pie, a la vista de cualquiera. Si queda vacío (''), se ocultan esos botones. */
const CORREO = 'ignacio.damanes@robotipy.dev';

const TEMAS = { fil: 'Filosofía', des: 'Desarrollo personal', lit: 'Literatura', cie: 'Ciencia y crónica' };

const LIBROS = [
  { id: 'apologia', titulo: 'Apología de Sócrates', autor: 'Platón', tema: 'fil', portada: 3350407, etiquetas: ['antigüedad', 'grecia', 'sócrates', 'ética', 'diálogo'] },
  { id: 'criton', titulo: 'Critón', autor: 'Platón', tema: 'fil', portada: 7900509, etiquetas: ['antigüedad', 'grecia', 'sócrates', 'ética', 'política', 'diálogo'] },
  { id: 'dialogos', titulo: 'Diálogos', autor: 'Platón', tema: 'fil', portada: 14409541, etiquetas: ['antigüedad', 'grecia', 'sócrates', 'metafísica', 'diálogo'] },
  { id: 'presocraticos', titulo: 'Los presocráticos', autor: 'Varios autores', tema: 'fil', portada: 5245490, etiquetas: ['antigüedad', 'grecia', 'presocráticos', 'metafísica', 'cosmos'] },
  { id: 'heraclito', titulo: 'Heráclito y Diógenes', autor: 'Guy Davenport (traductor)', tema: 'fil', portada: 6622630, etiquetas: ['antigüedad', 'grecia', 'presocráticos', 'aforismos', 'cinismo'] },
  { id: 'meditaciones', titulo: 'Meditaciones', autor: 'Marco Aurelio', tema: 'fil', portada: 10463661, etiquetas: ['antigüedad', 'roma', 'estoicismo', 'ética', 'aforismos', 'serenidad'] },
  { id: 'analectas', titulo: 'Analectas y otros tratados políticos y morales', autor: 'Confucio', tema: 'fil', corto: 'Analectas', portada: 12326755, etiquetas: ['antigüedad', 'china', 'ética', 'política', 'aforismos'] },
  { id: 'principe', titulo: 'El príncipe', autor: 'Nicolás Maquiavelo', tema: 'fil', portada: 14083564, etiquetas: ['renacimiento', 'italia', 'política', 'poder'] },
  { id: 'metafisicas', titulo: 'Meditaciones metafísicas', autor: 'René Descartes', tema: 'fil', portada: 10724711, etiquetas: ['modernidad', 'francia', 'razón', 'conocimiento', 'metafísica'] },
  { id: 'pensamientos', titulo: 'Pensamientos', autor: 'Blaise Pascal', tema: 'fil', portada: 13732797, etiquetas: ['modernidad', 'francia', 'fe', 'aforismos', 'existencia'] },
  { id: 'critica', titulo: 'Crítica de la razón pura', autor: 'Immanuel Kant', tema: 'fil', portada: 13221708, etiquetas: ['modernidad', 'alemania', 'razón', 'conocimiento', 'metafísica'] },
  { id: 'manifiesto', titulo: 'El manifiesto comunista', autor: 'Karl Marx y Friedrich Engels', tema: 'fil', portada: 13868998, etiquetas: ['siglo xix', 'alemania', 'política', 'economía'] },
  { id: 'viajero', titulo: 'El viajero y su sombra', autor: 'Friedrich Nietzsche', tema: 'fil', portada: 13670345, etiquetas: ['siglo xix', 'alemania', 'aforismos', 'ética', 'existencia'] },
  { id: 'tractatus', titulo: 'Tractatus logico-philosophicus', autor: 'Ludwig Wittgenstein', tema: 'fil', corto: 'Tractatus', portada: 8275628, etiquetas: ['siglo xx', 'lógica', 'lenguaje', 'aforismos', 'conocimiento'] },
  { id: 'cimas', titulo: 'En las cimas de la desesperación', autor: 'Emil Cioran', tema: 'fil', portada: 13589555, etiquetas: ['siglo xx', 'pesimismo', 'nihilismo', 'aforismos', 'existencia'] },
  { id: 'preocupaciones', titulo: 'Cómo suprimir las preocupaciones y disfrutar de la vida', autor: 'Dale Carnegie', tema: 'des', corto: 'Cómo suprimir las preocupaciones', portada: 10332531, etiquetas: ['hábitos', 'serenidad', 'clásico de autoayuda'] },
  { id: 'habitos', titulo: 'Los 7 hábitos de la gente altamente efectiva', autor: 'Stephen R. Covey', tema: 'des', corto: 'Los 7 hábitos', portada: 7383820, etiquetas: ['hábitos', 'liderazgo', 'productividad'] },
  { id: 'mananas', titulo: 'Mañanas milagrosas', autor: 'Hal Elrod', tema: 'des', portada: 13601244, etiquetas: ['hábitos', 'productividad', 'rutina'] },
  { id: 'supere', titulo: 'Supere el no', autor: 'William Ury', tema: 'des', portada: 14215142, etiquetas: ['negociación', 'comunicación', 'liderazgo'] },
  { id: 'creer', titulo: 'El poder de creer en uno mismo', autor: 'Orison Swett Marden', tema: 'des', portada: 12335142, etiquetas: ['mentalidad', 'confianza'] },
  { id: 'piense', titulo: 'Piense y hágase rico', autor: 'Napoleon Hill', tema: 'des', portada: 14091660, etiquetas: ['mentalidad', 'dinero', 'clásico de autoayuda'] },
  { id: 'dinero', titulo: 'Dinero: domina el juego', autor: 'Tony Robbins', tema: 'des', portada: 12395967, etiquetas: ['dinero', 'inversión', 'mentalidad'] },
  { id: 'fundacion', titulo: 'Fundación', autor: 'Isaac Asimov', tema: 'lit', portada: 14560069, etiquetas: ['ciencia ficción', 'futuro', 'ciencia', 'política', 'poder'] },
  { id: 'padres', titulo: 'Padres e hijos', autor: 'Iván Turguénev', tema: 'lit', portada: 14042120, etiquetas: ['novela', 'rusia', 'siglo xix', 'nihilismo'] },
  { id: 'vaso', titulo: 'El vaso de leche', autor: 'Manuel Rojas', tema: 'lit', portada: 13922215, etiquetas: ['cuento', 'chile', 'realismo'] },
  { id: 'amor', titulo: 'El amor es un perro del infierno', autor: 'Charles Bukowski', tema: 'lit', portada: 8571006, recorte: 0.643, etiquetas: ['poesía', 'estados unidos', 'realismo'] },
  { id: 'hawking', titulo: 'Breves respuestas a las grandes preguntas', autor: 'Stephen Hawking', tema: 'cie', corto: 'Breves respuestas', portada: 8570293, etiquetas: ['ciencia', 'cosmos', 'futuro', 'divulgación'] },
  { id: 'testigos', titulo: 'Últimos testigos', autor: 'Svetlana Alexiévich', tema: 'cie', portada: 14598099, etiquetas: ['crónica', 'rusia', 'guerra', 'siglo xx', 'testimonio'] }
];

/* Tres puertas de entrada a la biblioteca (dos libros por tema). */
const ENTRADAS = [
  { tema: 'fil', libros: ['apologia', 'meditaciones'] },
  { tema: 'des', libros: ['habitos', 'supere'] },
  { tema: 'lit', libros: ['fundacion', 'padres'] }
];

/* ═══════════ INGENIERÍA: tus trabajos ═══════════ */
const TRABAJOS = [
  { titulo: 'Robotipy', fecha: '2026 – hoy', rol: 'Technical Business Manager', tecnologias: ['RPA', 'Agentes de IA', 'Visión artificial'],
    texto: 'Trabajo en una consultora de software que automatiza procesos con RPA, agentes de IA y visión artificial, presente en 4 países.' },
  { titulo: 'Esta bitácora', fecha: '2026', rol: 'Diseño y desarrollo', tecnologias: ['JavaScript', 'HTML', 'CSS', 'GSAP', 'force-graph'],
    texto: 'El sitio que estás recorriendo: un estante interactivo, un mapa de grafos con la red de mis lecturas y reseñas abiertas a cualquier visitante.' },
  { titulo: 'Proyecto final de 4Geeks Academy', fecha: '2023', rol: 'Bootcamp Full Stack Developer', tecnologias: ['React', 'JavaScript'],
    texto: 'Aplicación web en React, cierre de seis meses de bootcamp.', enlace: 'https://github.com/itsdamanes/Final-proyect-4geeks', enlaceTexto: 'Ver el repositorio', codigo: 'Final-proyect-4geeks' },
  { titulo: 'Fooddam', fecha: '2018 – 2019', rol: 'Fundador', tecnologias: ['Producto digital'],
    texto: 'Servicio de tecnología para facilitar la compra de alimentos perecibles.' },
  { titulo: 'EventApp', fecha: '2016', rol: 'Cofundador', tecnologias: ['Aplicación móvil'],
    texto: 'Aplicación para conectar eventos con estudiantes universitarios. Fue finalista en un torneo de emprendimiento.' }
];

/* Proyectos de GitHub que la bitácora muestra primero (nombre del repositorio). El primero va a todo el ancho y con su
   imagen, si existe publicar/miniaturas/<repositorio>.webp (1200 × 750). */
const DESTACADOS = ['Filoso_IA', 'Final-proyect-4geeks', 'Testing-Jest-proyect'];

/* ═══════════ EVENTOS ═══════════ */
const EVENTOS = [
  { id: 'congreso', nombre: 'Congreso «IA y el Futuro del Trabajo»', rol: 'Organizador', fecha: '1 de diciembre de 2026',
    texto: 'Un congreso para conversar sobre cómo la inteligencia artificial está cambiando el trabajo. La primera edición reunió a 5 speakers y cerca de 40 asistentes.',
    datos: [['5', 'speakers'], ['40', 'asistentes, aproximadamente'], ['Marzo de 2027', 'segunda edición, en preparación']] },
  { id: 'tedx', nombre: 'TEDxVitacura 2024', rol: 'Coordinador de oradores, como voluntario', fecha: '6 de agosto de 2024',
    texto: 'Coordiné el equipo que entrenó a 10 de los speakers durante seis meses, y a más de 30 personas antes y durante el evento.',
    datos: [['10', 'speakers entrenados por mi equipo'], ['30+', 'personas coordinadas'], ['6 meses', 'de preparación']] }
];
/* Charlas de TEDxVitacura 2024 publicadas en el canal TEDx Talks. Visualizaciones al 14 de diciembre de 2026. */
const CHARLAS_FECHA = '14 de diciembre de 2026';
const CHARLAS = [
  ['YP8yHuNIhYE', 'Descubre los 4 pilares para tu bienestar financiero', 'Francisco Ackermann Marín', 64382],
  ['ZHN3pZOH6cU', 'Are we chasing dreams or just running?', 'Sofía Tuane', 56110],
  ['Aw8UlyJtVME', 'Usa el miedo como un combustible para hablar en público', 'Francisca Andler', 33518],
  ['itQPqajXIVM', '¿Qué quieres ser cuando grande? La pregunta incorrecta', 'Thomas Eckschmidt', 29894],
  ['6HcQ0OXJpQU', 'La Ley de los 30 cm', 'Matías Muchnick', 19933],
  ['zzLkLb1MriE', 'Los imposibles de otros, no son los tuyos', 'Fernando Demaria', 19774],
  ['SMKEw2Q52Gc', 'La fórmula 365: cómo vivir apasionadamente de lo que te gusta', 'Felipe Sánchez', 16481],
  ['MNiGh1uyUsA', 'Te vas a quedar sin trabajo', 'Denisse Goldfarb', 15097],
  ['ITvdBs_ijZY', 'El decálogo del éxito', 'Mario Kreutzberger', 11247],
  ['W_TWXULJO_s', 'Oportunidad de oro, la nueva persona mayor', 'Michelle Schnitzer', 10698],
  ['0sPj9tQr8h4', 'La magia de crear comunidades', 'Hussam Sufan', 9436],
  ['TVQVOVHZEBI', 'Agradezco mi gran fracaso', 'Magdalena Martin', 8609],
  ['wuphP9p8Nn4', 'Aprendamos a escuchar a quienes hablan distinto', 'Eduardo Guzmán', 5884],
  ['O5CYHVW1N60', 'El poder de conectar con la gente', 'Tomás Ffrench-Davis', 4033],
  ['TGbfSrSH5ZQ', 'Vida o muerte: el secreto médico para decidir bajo presión', 'Ramón Kong', 3648],
  ['elIIJ7GVgAI', 'Equidad: ¿moda o deber?', 'Marcela Sabat', 1863],
  ['D3ivkDpdw4I', 'Conectando vidas a través del asombro', 'Ignacio de Jourdan', 1787],
  ['BQOWhlBEY0U', 'Cuidar emprendedores', 'Rodrigo Silva', 1269],
  ['AWFdlGuxc9g', 'Del abismo del cáncer a la cumbre del Everest', 'María Paz Valenzuela', 987]
];

/* Lo que sé y me gusta saber: temas agrupados en ramas (las "izq" a un lado del árbol y las "der" al otro).
   "base" dice en qué otros temas se apoya cada uno, "libros" son las lecturas que lo acompañan (ids de LIBROS)
   y "ver" enlaza con otras partes de este sitio. "tono" elige el color de la rama entre los tres de la portada. */
const RAIZ_SABER = 'Ignacio';
const RAMAS = [
  { id: 'mat', tono: 'ing', lado: 'izq', nombre: 'Matemática', texto: 'El lenguaje para plantear un problema con precisión antes de resolverlo.' },
  { id: 'pro', tono: 'lit', lado: 'izq', nombre: 'Probabilidad y estadística', texto: 'Razonar y decidir cuando no se sabe exactamente qué va a pasar.' },
  { id: 'fis', tono: 'eve', lado: 'izq', nombre: 'Ciencias físicas', texto: 'Cómo se mueve, reacciona y resiste el mundo material.' },
  { id: 'ope', tono: 'ing', lado: 'izq', nombre: 'Operaciones', texto: 'Que las cosas se hagan bien, a tiempo y sin desperdicio.' },
  { id: 'sof', tono: 'lit', lado: 'izq', nombre: 'Software y automatización', texto: 'Construir con código y dejar que las máquinas hagan lo repetitivo.' },
  { id: 'ia', tono: 'eve', lado: 'izq', nombre: 'Datos e inteligencia artificial', texto: 'Convertir datos en decisiones y enseñarle a un modelo a ayudar.' },
  { id: 'eco', tono: 'lit', lado: 'der', nombre: 'Economía y finanzas', texto: 'Entender los incentivos y ponerle números a una decisión.' },
  { id: 'neg', tono: 'eve', lado: 'der', nombre: 'Estrategia y negocios', texto: 'Elegir dónde competir y convertir una idea en algo que funcione.' },
  { id: 'per', tono: 'ing', lado: 'der', nombre: 'Personas y comunicación', texto: 'Trabajar con otros, conducir un grupo y hacerse entender.' },
  { id: 'des', tono: 'lit', lado: 'der', nombre: 'Desarrollo personal', texto: 'Conocerse, ordenarse y seguir aprendiendo.' },
  { id: 'fil', tono: 'eve', lado: 'der', nombre: 'Filosofía y letras', texto: 'Las preguntas de siempre y las historias que ayudan a pensarlas.' }
];
const SABERES = [
  { id: 'calculo', rama: 'mat', nombre: 'Cálculo', base: [], texto: 'Derivadas e integrales: medir cómo cambia algo y cuánto se acumula.' },
  { id: 'matrices', rama: 'mat', nombre: 'Vectores y matrices', base: [], texto: 'Sistemas de ecuaciones y transformaciones lineales: la base de casi todo cálculo con datos.' },
  { id: 'varias', rama: 'mat', nombre: 'Funciones de varias variables', base: ['calculo'], texto: 'Gradientes y superficies, para cuando un resultado depende de muchas cosas a la vez.' },
  { id: 'dinamicos', rama: 'mat', nombre: 'Modelos dinámicos', base: ['calculo', 'matrices'], texto: 'Ecuaciones que describen cómo cambia un sistema con el tiempo.' },
  { id: 'optimizar', rama: 'mat', nombre: 'Programación lineal', base: ['matrices', 'varias'], texto: 'Encontrar la mejor opción dentro de lo que las restricciones permiten.' },

  { id: 'probabilidad', rama: 'pro', nombre: 'Probabilidad', base: ['calculo'], texto: 'Variables aleatorias y distribuciones, para razonar cuando hay incertidumbre.' },
  { id: 'estadistica', rama: 'pro', nombre: 'Estadística', base: ['probabilidad'], texto: 'Estimar y contrastar hipótesis a partir de una muestra.' },
  { id: 'estocasticos', rama: 'pro', nombre: 'Procesos aleatorios', base: ['probabilidad', 'matrices'], texto: 'Colas de espera y cadenas de Markov: sistemas que evolucionan al azar.' },
  { id: 'simulacion', rama: 'pro', nombre: 'Simulación de procesos', base: ['probabilidad', 'programar'], texto: 'Probar un proceso en el computador antes de cambiarlo en la realidad.' },

  { id: 'movimiento', rama: 'fis', nombre: 'Fuerzas y movimiento', base: ['calculo'], texto: 'Leyes de Newton, energía y equilibrio de los cuerpos.' },
  { id: 'electro', rama: 'fis', nombre: 'Electromagnetismo', base: ['varias', 'movimiento'], texto: 'Cargas, campos y circuitos eléctricos.' },
  { id: 'quimica', rama: 'fis', nombre: 'Química', base: [], texto: 'Estructura de la materia, reacciones y balances.' },
  { id: 'materiales', rama: 'fis', nombre: 'Comportamiento de materiales', base: ['quimica', 'movimiento'], texto: 'Por qué un material resiste, se deforma o falla según su estructura.' },
  { id: 'fluidos', rama: 'fis', nombre: 'Hidráulica y fluidos', base: ['movimiento', 'dinamicos'], texto: 'Presión, caudal y pérdidas de energía en líquidos y gases.' },
  { id: 'calor', rama: 'fis', nombre: 'Energía y calor', base: ['varias', 'quimica'], texto: 'Cómo se transforma la energía en calor y trabajo, y qué límites tiene esa conversión.' },
  { id: 'laboratorio', rama: 'fis', nombre: 'Método experimental', base: ['movimiento', 'electro', 'quimica', 'fluidos'], texto: 'Medir en el laboratorio, estimar el error y sostener una conclusión con datos.' },
  { id: 'cosmos', rama: 'fis', nombre: 'Cosmología', base: ['movimiento'], libros: ['hawking'], texto: 'El origen del universo, los agujeros negros y las preguntas grandes de la física.' },

  { id: 'sistemas', rama: 'ope', nombre: 'Enfoque de sistemas', base: [], texto: 'Ver una organización como procesos que se pueden medir y mejorar.' },
  { id: 'calidad', rama: 'ope', nombre: 'Calidad y mejora continua', base: ['sistemas'], texto: 'Estandarizar un proceso, medirlo y mejorarlo de forma sostenida.' },
  { id: 'produccion', rama: 'ope', nombre: 'Producción e inventarios', base: ['sistemas', 'optimizar'], texto: 'Planificar la producción, la capacidad y los inventarios.' },
  { id: 'logistica', rama: 'ope', nombre: 'Logística y abastecimiento', base: ['produccion', 'optimizar'], texto: 'Mover y almacenar productos desde el proveedor hasta el cliente.' },
  { id: 'sustentable', rama: 'ope', nombre: 'Sustentabilidad', base: ['sistemas'], texto: 'Sumar el impacto ambiental y social a la evaluación de un proyecto.' },

  { id: 'programar', rama: 'sof', nombre: 'Programación', base: [], texto: 'Pensar un problema como algoritmo y resolverlo con código.', ver: [['Bitácora de código: mis proyectos en ejecución', '#/ingenieria/bitacora']] },
  { id: 'web', rama: 'sof', nombre: 'Desarrollo web', base: ['programar'], texto: 'Sitios y aplicaciones con HTML, CSS, JavaScript y React.', ver: [['Bitácora de código: mis proyectos en ejecución', '#/ingenieria/bitacora'], ['Este sitio y el proyecto final de 4Geeks', '#/ingenieria']] },
  { id: 'digitales', rama: 'sof', nombre: 'Herramientas digitales', base: [], texto: 'Software y tecnologías de apoyo para el trabajo de ingeniería.' },
  { id: 'automatizar', rama: 'sof', nombre: 'Automatización de procesos', base: ['programar', 'sistemas'], texto: 'Robots de software que hacen tareas repetitivas de principio a fin.', ver: [['Robotipy: automatización con RPA', '#/ingenieria']] },
  { id: 'gestion-ti', rama: 'sof', nombre: 'Sistemas de gestión empresarial', base: ['digitales', 'sistemas'], texto: 'Sistemas de información que integran las áreas de una empresa.' },
  { id: 'estrategia-ti', rama: 'sof', nombre: 'Estrategia de TI', base: ['gestion-ti', 'estrategia'], texto: 'Alinear la tecnología de una empresa con lo que su negocio necesita.' },

  { id: 'datos', rama: 'ia', nombre: 'Ciencia de datos', base: ['programar', 'probabilidad'], texto: 'Explorar, limpiar y visualizar datos para responder una pregunta.' },
  { id: 'visualizar', rama: 'ia', nombre: 'Visualización de datos', base: ['datos'], texto: 'Contar con gráficos lo que los datos dicen.' },
  { id: 'aprendizaje', rama: 'ia', nombre: 'Aprendizaje automático', base: ['datos', 'matrices', 'probabilidad'], texto: 'Modelos que aprenden de ejemplos para predecir o clasificar.' },
  { id: 'escala', rama: 'ia', nombre: 'Datos a gran escala', base: ['datos', 'programar'], texto: 'Procesar volúmenes de datos que ya no caben en una planilla ni en un solo computador.' },
  { id: 'tableros', rama: 'ia', nombre: 'Analítica de negocio', base: ['datos', 'visualizar'], texto: 'Convertir los datos de una empresa en indicadores y tableros para decidir.' },
  { id: 'agentes', rama: 'ia', nombre: 'Agentes de IA', base: ['aprendizaje', 'programar'], texto: 'Asistentes que razonan sobre una tarea y usan herramientas para completarla.', ver: [['Robotipy: agentes de IA', '#/ingenieria'], ['Congreso «IA y el Futuro del Trabajo»', '#/eventos']] },
  { id: 'vision', rama: 'ia', nombre: 'Visión artificial', base: ['aprendizaje'], texto: 'Modelos que interpretan lo que aparece en imágenes y video.', ver: [['Robotipy: visión artificial', '#/ingenieria']] },

  { id: 'economia', rama: 'eco', nombre: 'Economía', base: [], texto: 'Escasez, incentivos y cómo se coordinan los mercados.' },
  { id: 'mercados', rama: 'eco', nombre: 'Mercados y precios', base: ['economia', 'calculo'], texto: 'Cómo deciden consumidores y empresas, y qué pasa con los precios cuando compiten.' },
  { id: 'costos', rama: 'eco', nombre: 'Costos y contabilidad', base: ['economia'], texto: 'Registrar lo que entra y lo que sale, y saber cuánto cuesta de verdad producir algo.' },
  { id: 'inversiones', rama: 'eco', nombre: 'Evaluación de inversiones', base: ['economia'], texto: 'Valor del dinero en el tiempo, VAN y TIR para comparar alternativas.' },
  { id: 'finanzas', rama: 'eco', nombre: 'Finanzas de empresa', base: ['inversiones', 'costos'], texto: 'Leer estados financieros y decidir cómo financiar y usar el capital.' },
  { id: 'proyectos', rama: 'eco', nombre: 'Proyectos de inversión', base: ['inversiones', 'mercados', 'costos'], texto: 'Formular un proyecto completo y decidir si conviene hacerlo.' },
  { id: 'indicadores', rama: 'eco', nombre: 'Indicadores de gestión', base: ['finanzas', 'costos', 'estrategia'], texto: 'Medir si una organización avanza hacia sus metas y corregir a tiempo.' },

  { id: 'estrategia', rama: 'neg', nombre: 'Estrategia', base: ['mercados'], libros: ['principe'], texto: 'Leer el entorno y elegir dónde y cómo competir.' },
  { id: 'marketing', rama: 'neg', nombre: 'Marketing', base: ['mercados', 'estrategia'], texto: 'Segmentar, posicionar y construir una propuesta de valor.' },
  { id: 'ventas', rama: 'neg', nombre: 'Ventas', base: ['marketing', 'negociar'], texto: 'Entender el problema de un cliente y mostrar cómo la tecnología lo resuelve.', ver: [['Robotipy: Technical Business Manager', '#/ingenieria']] },
  { id: 'negocios', rama: 'neg', nombre: 'Innovación y nuevos negocios', base: ['marketing', 'inversiones'], texto: 'Llevar una idea a un modelo de negocio y probarlo con clientes.', ver: [['Fooddam y EventApp, dos emprendimientos', '#/ingenieria']] },

  { id: 'equipo', rama: 'per', nombre: 'Trabajo en equipo', base: [], texto: 'Repartir roles, llegar a acuerdos y cumplir entregas con otras personas.' },
  { id: 'liderazgo', rama: 'per', nombre: 'Liderazgo', base: ['equipo', 'propio'], libros: ['habitos'], texto: 'Conducir a un grupo hacia un objetivo, partiendo por conocerse.', ver: [['TEDxVitacura 2024: coordinación de oradores', '#/eventos']] },
  { id: 'negociar', rama: 'per', nombre: 'Negociación', base: ['equipo'], libros: ['supere'], texto: 'Preparar una conversación difícil y buscar acuerdos que sirvan a ambas partes.' },
  { id: 'oratoria', rama: 'per', nombre: 'Hablar en público', base: [], texto: 'Ordenar una idea y decirla frente a una audiencia.', ver: [['TEDxVitacura 2024: entrenar a los oradores', '#/eventos']] },
  { id: 'eventos', rama: 'per', nombre: 'Organización de eventos', base: ['equipo'], texto: 'Armar un programa, coordinar equipos y sacar adelante un encuentro.', ver: [['Congreso «IA y el Futuro del Trabajo» y TEDxVitacura', '#/eventos']] },
  { id: 'gestion-personas', rama: 'per', nombre: 'Gestión de personas', base: ['liderazgo', 'equipo'], texto: 'Atraer, desarrollar y retener a quienes hacen funcionar una organización.' },
  { id: 'ingles', rama: 'per', nombre: 'Inglés profesional', base: [], texto: 'Leer, escribir y conversar en inglés, también en contextos técnicos y de negocios.' },

  { id: 'propio', rama: 'des', nombre: 'Autoconocimiento', base: [], libros: ['meditaciones'], texto: 'Reconocer las propias fortalezas y límites para decidir mejor.' },
  { id: 'aprender', rama: 'des', nombre: 'Aprender a aprender', base: [], texto: 'Métodos para estudiar y dominar un tema nuevo por cuenta propia.' },
  { id: 'rutinas', rama: 'des', nombre: 'Hábitos y productividad', base: ['propio'], libros: ['habitos', 'mananas'], texto: 'Rutinas y prioridades para avanzar todos los días en lo importante.' },
  { id: 'mentalidad', rama: 'des', nombre: 'Mentalidad y confianza', base: ['propio'], libros: ['preocupaciones', 'creer'], texto: 'Manejar la preocupación y sostener la confianza cuando algo cuesta.' },
  { id: 'dinero-propio', rama: 'des', nombre: 'Finanzas personales', base: ['inversiones'], libros: ['piense', 'dinero'], texto: 'Ahorrar, invertir y ordenar la relación con el dinero.' },

  { id: 'antigua', rama: 'fil', nombre: 'Filosofía antigua', base: [], libros: ['apologia', 'criton', 'dialogos', 'presocraticos', 'heraclito', 'meditaciones', 'analectas'], texto: 'De los presocráticos y Platón a los estoicos y Confucio: las primeras preguntas sobre cómo vivir y qué es verdad.' },
  { id: 'moderna', rama: 'fil', nombre: 'Filosofía moderna', base: ['antigua'], libros: ['metafisicas', 'pensamientos', 'critica'], texto: 'Descartes, Pascal y Kant: qué podemos conocer y con qué certeza.' },
  { id: 'contemporanea', rama: 'fil', nombre: 'Pensamiento contemporáneo', base: ['moderna'], libros: ['viajero', 'tractatus', 'cimas'], texto: 'Nietzsche, Wittgenstein y Cioran: el lenguaje, el sentido y sus límites.' },
  { id: 'politica', rama: 'fil', nombre: 'Filosofía política', base: ['antigua'], libros: ['principe', 'manifiesto'], texto: 'El poder, el Estado y las ideas que han organizado a las sociedades.' },
  { id: 'etica', rama: 'fil', nombre: 'Ética y moral', base: ['antigua'], libros: ['analectas'], texto: 'Decidir bien cuando lo correcto y lo conveniente no coinciden.' },
  { id: 'cultura', rama: 'fil', nombre: 'Persona y cultura', base: [], texto: 'Entender a las personas y sus culturas antes de diseñar para ellas.' },
  { id: 'narrativa', rama: 'fil', nombre: 'Narrativa', base: [], libros: ['fundacion', 'padres', 'vaso'], texto: 'Novelas y cuentos, de la ciencia ficción a los clásicos rusos y chilenos.' },
  { id: 'poesia', rama: 'fil', nombre: 'Poesía', base: [], libros: ['amor'], texto: 'Decir mucho con pocas palabras.' },
  { id: 'cronica', rama: 'fil', nombre: 'Crónica e historia', base: [], libros: ['testigos'], texto: 'La historia contada por quienes la vivieron.' }
];

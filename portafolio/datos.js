/*
  DATOS DEL PORTAFOLIO
  ====================
  Todo lo que se ve en la página sale de aquí. Para editar el portafolio no hace falta tocar
  ni el HTML ni el CSS.

  Añadir un proyecto nuevo:
    1. Crea su mockup en  Mockups/<Carpeta>/index.html  (HTML + CSS + JS).
    2. Pon sus capturas en  portafolio/img/<Carpeta>/  (JPG; escritorio 1440 px de ancho, móvil 390 px).
    3. Copia uno de los bloques de PROYECTOS, cámbialo y ponlo donde quieras en la lista
       (el orden de la lista es el orden en la página).

  Los campos vacíos ('') no se muestran.

  Campos que controlan cómo se enseña la demo en vivo (todos opcionales):
    color        color de la marca del proyecto (tiñe el fondo de su marco).
    marco        'navegador' (por defecto) o 'telefono'.
    ancho, alto  tamaño de la pantalla de la demo (por defecto 1440 × 900; móvil 390 × 844).
    fijo         true si es una ventana de tamaño fijo (app de escritorio): se escala entera en el visor.
    dispositivo  tamaño con el que se abre en el visor: 'escritorio' (por defecto), 'tableta' o 'movil'.
*/

window.PERFIL = {
  nombre: 'Beatriz Gutierrez',
  rol: 'Desarrollo web y aplicaciones',
  intro: 'Hago webs para negocios, apps móviles y herramientas de escritorio, desde el diseño hasta que funcionan. Aquí tienes una selección: cada proyecto tiene una demo navegable con datos de ejemplo.',
  ubicacion: '',

  // Enlaces de contacto. Rellena los que quieras mostrar.
  email: '',
  github: '',      // p. ej. 'https://github.com/usuario'
  linkedin: '',
  otros: [],       // p. ej. [{ texto: 'Instagram', url: 'https://...' }]

  // Si subes el repositorio a GitHub, pon aquí su URL y cada proyecto tendrá su botón "Código".
  // p. ej. 'https://github.com/usuario/portafolio'
  repo: 'https://github.com/Beaguti248/portafolio-mockups'
};

// Demos que se enseñan en vivo en la portada: una en portátil y otra en móvil (ids de PROYECTOS).
window.PORTADA = { escritorio: 'ahorro', movil: 'calendarioingresos' };

window.PROYECTOS = [
  {
    id: 'calaneta',
    nombre: 'CalaNeta',
    tipo: 'Web',
    color: '#1c6e7a',
    marco: 'navegador',
    resumen: 'Web de una empresa de limpieza en la Costa Brava: servicios, confianza y formulario de presupuesto.',
    descripcion: 'Web corporativa con una identidad visual propia (paleta mediterránea y tipografía cuidada). El formulario de presupuesto valida los campos y genera un resumen de la solicitud listo para copiar.',
    puntos: [
      '4 páginas: inicio, servicios, confianza y contacto',
      'Formulario con validación accesible y resumen de la solicitud',
      'Paleta y tipografía propias definidas con Tailwind CSS 4',
      'Menú móvil y diseño responsive'
    ],
    tecnologias: ['React', 'Vite', 'Tailwind CSS', 'React Router'],
    carpeta: 'Mockups/CalaNeta',
    demo: 'Mockups/CalaNeta/index.html',
    paginas: [
      ['Servicios', 'Mockups/CalaNeta/servicios.html'],
      ['Confianza', 'Mockups/CalaNeta/confianza.html'],
      ['Contacto', 'Mockups/CalaNeta/contacto.html']
    ],
    capturas: [
      ['CalaNeta/01-inicio-desktop.jpg', 'Inicio'],
      ['CalaNeta/02-servicios-desktop.jpg', 'Servicios'],
      ['CalaNeta/03-contacto-desktop.jpg', 'Contacto'],
      ['CalaNeta/01-inicio-mobile.jpg', 'Inicio en móvil'],
      ['CalaNeta/02-servicios-mobile.jpg', 'Servicios en móvil'],
      ['CalaNeta/03-contacto-mobile.jpg', 'Contacto en móvil']
    ]
  },
  {
    id: 'ahorro',
    nombre: 'Ahorro',
    tipo: 'Herramienta',
    color: '#0f766e',
    marco: 'navegador',
    resumen: 'Reparte el dinero del mes: primero el alquiler y luego el resto entre necesidades, ahorro y ocio.',
    descripcion: 'Asistente en tres pasos para planificar el mes. Indicas el dinero disponible, se aparta el alquiler como gasto fijo y el resto se reparte en necesidades, ahorro y ocio.',
    puntos: [
      'Asistente de 3 pasos: dinero, alquiler y reparto',
      'Reparto automático con barra, detalle e importes',
      'Iconos grandes y textos claros, pensados para personas mayores',
      'La demo calcula de verdad con el mismo motor que la app'
    ],
    tecnologias: ['React', 'Vite', 'CSS'],
    carpeta: 'Mockups/Ahorro',
    demo: 'Mockups/Ahorro/index.html',
    paginas: [],
    capturas: [
      ['Ahorro/01-dinero-desktop.jpg', 'Paso 1: dinero'],
      ['Ahorro/02-alquiler-desktop.jpg', 'Paso 2: alquiler'],
      ['Ahorro/03-reparto-desktop.jpg', 'Paso 3: reparto'],
      ['Ahorro/03-reparto-mobile.jpg', 'Reparto en móvil']
    ]
  },
  {
    id: 'horariomensual',
    nombre: 'HorarioMensual',
    tipo: 'App móvil',
    color: '#d4704a',
    marco: 'telefono',
    ancho: 390,
    alto: 844,
    dispositivo: 'movil',
    resumen: 'Gestor de horario mensual: turnos, horas extra, festivos y vacaciones, con resumen por semana.',
    descripcion: 'App para organizar el horario de trabajo de cada mes. Calcula las horas por semana y del mes, marca festivos y vacaciones y guarda todo en el propio dispositivo. Se instala como app web o como app Android.',
    puntos: [
      'Turnos, horas extra, festivos y vacaciones',
      'Resumen semanal y mensual de horas',
      'Tema claro y oscuro',
      'Instalable como PWA y como app Android'
    ],
    tecnologias: ['JavaScript', 'PWA', 'Capacitor', 'Android'],
    carpeta: 'Mockups/HorarioMensual',
    demo: 'Mockups/HorarioMensual/index.html',
    paginas: [],
    capturas: [
      ['HorarioMensual/01-resumen-mobile.jpg', 'Resumen del mes'],
      ['HorarioMensual/02-semanas-mobile.jpg', 'Semanas'],
      ['HorarioMensual/03-claro-mobile.jpg', 'Tema claro'],
      ['HorarioMensual/01-resumen-desktop.jpg', 'Resumen en escritorio'],
      ['HorarioMensual/03-claro-desktop.jpg', 'Tema claro en escritorio']
    ]
  },
  {
    id: 'calendarioingresos',
    nombre: 'CalendarioIngresos',
    tipo: 'App móvil',
    color: '#15803d',
    marco: 'telefono',
    ancho: 390,
    alto: 844,
    dispositivo: 'movil',
    resumen: 'Calendario para apuntar los días trabajados y lo ganado, con cálculo mensual y anual.',
    descripcion: 'App para llevar la cuenta de los días trabajados y el dinero de cada día. Muestra el total del mes y del año y funciona sin conexión. Hay versión web y app Android.',
    puntos: [
      'Registro de días trabajados e ingresos por día',
      'Totales por mes y por año',
      'Datos guardados en el dispositivo, sin conexión',
      'App Android firmada con Capacitor'
    ],
    tecnologias: ['HTML', 'CSS', 'JavaScript', 'Capacitor', 'Android'],
    carpeta: 'Mockups/CalendarioIngresos',
    demo: 'Mockups/CalendarioIngresos/index.html',
    paginas: [],
    capturas: [
      ['CalendarioIngresos/01-calendario-mobile.jpg', 'Calendario'],
      ['CalendarioIngresos/03-dia-mobile.jpg', 'Editar un día'],
      ['CalendarioIngresos/02-calculo-mobile.jpg', 'Cálculo'],
      ['CalendarioIngresos/01-calendario-desktop.jpg', 'Calendario en escritorio']
    ]
  },
  {
    id: 'multichat',
    nombre: 'MultiChat',
    tipo: 'Herramienta',
    color: '#a970ff',
    marco: 'navegador',
    resumen: 'Lector de chat unificado para Twitch, YouTube, Kick y TikTok, con lectura en voz alta en español.',
    descripcion: 'Herramienta para streamers que junta en una sola vista los chats de varias plataformas. Se puede filtrar por plataforma, cambiar el tamaño del texto y hacer que lea los mensajes en voz alta.',
    puntos: [
      'Chats de Twitch, YouTube, Kick y TikTok en un solo listado',
      'Filtros por plataforma y tres tamaños de texto',
      'Lectura de mensajes en voz alta en español',
      'En la demo los mensajes van llegando solos'
    ],
    tecnologias: ['React', 'TypeScript', 'Vite', 'tmi.js'],
    carpeta: 'Mockups/MultiChat',
    demo: 'Mockups/MultiChat/index.html',
    paginas: [],
    capturas: [
      ['MultiChat/01-chat-desktop.jpg', 'Chat unificado'],
      ['MultiChat/01-chat-mobile.jpg', 'Chat en móvil']
    ]
  },
  {
    id: 'frameanim',
    nombre: 'FrameAnim',
    tipo: 'Escritorio',
    color: '#29b6f6',
    marco: 'navegador',
    ancho: 1464,
    alto: 861,
    fijo: true,
    resumen: 'Programa de animación 2D cuadro a cuadro para Windows, con presión de tableta gráfica y piel de cebolla.',
    descripcion: 'Aplicación de escritorio para dibujar animaciones fotograma a fotograma. Lee la presión real del lápiz de tabletas Huion, muestra los cuadros anterior y siguiente en transparencia (piel de cebolla) y reproduce la animación desde la línea de tiempo.',
    puntos: [
      'Presión del lápiz con Windows Ink y WinTab',
      'Piel de cebolla, capas y línea de tiempo con miniaturas',
      'Reproducción de la animación y gestión de proyectos',
      'En la demo: abre el proyecto de ejemplo y pulsa reproducir'
    ],
    tecnologias: ['Electron', 'JavaScript', 'Canvas', 'Windows Ink / WinTab'],
    carpeta: 'Mockups/FrameAnim',
    demo: 'Mockups/FrameAnim/index.html',
    paginas: [],
    capturas: [
      ['FrameAnim/01-editor-desktop.jpg', 'Editor'],
      ['FrameAnim/02-inicio-desktop.jpg', 'Proyectos']
    ]
  },
  {
    id: 'tiktok2mp3',
    nombre: 'TikTok2MP3',
    tipo: 'Herramienta',
    color: '#d4123f',
    marco: 'navegador',
    resumen: 'Pegas el enlace de un vídeo de TikTok y descarga solo el audio en MP3.',
    descripcion: 'Aplicación web con su propio servidor: el cliente envía el enlace, el servidor descarga el vídeo y extrae el audio en MP3. La interfaz informa de cada estado (enlace no válido, convirtiendo, listo para descargar).',
    puntos: [
      'Frontend en React y servidor en Express',
      'Descarga con yt-dlp y conversión con ffmpeg',
      'Instrucciones en 3 pasos y botón «Pegar» para quien no es técnico',
      'Estados claros: vacío, error, convirtiendo y listo',
      'La demo simula la conversión'
    ],
    tecnologias: ['React', 'Vite', 'Express', 'Node.js', 'yt-dlp', 'ffmpeg'],
    carpeta: 'Mockups/TikTok2MP3',
    demo: 'Mockups/TikTok2MP3/index.html',
    paginas: [],
    capturas: [
      ['TikTok2MP3/01-inicio-desktop.jpg', 'Inicio'],
      ['TikTok2MP3/02-enlace-desktop.jpg', 'Con enlace'],
      ['TikTok2MP3/01-inicio-mobile.jpg', 'Inicio en móvil'],
      ['TikTok2MP3/02-enlace-mobile.jpg', 'Con enlace en móvil']
    ]
  }
];

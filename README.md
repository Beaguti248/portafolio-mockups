# Portafolio de proyectos

Portafolio con siete proyectos y una demo navegable de cada uno: webs, apps móviles y herramientas de escritorio.
Las demos son versiones estáticas con **datos de ejemplo**; no hay servidores, cuentas ni datos reales.

**Verlo en línea:** https://beaguti248.github.io/portafolio-mockups/

## Cómo verlo en tu ordenador

Abre `index.html` en el navegador (doble clic). No necesita instalar nada ni conexión a internet.

- `index.html`: la portada con los proyectos, las demos en vivo y el visor a pantalla completa
  (escritorio, tableta y móvil). Tiene tema claro y oscuro.
- `Mockups/index.html`: la misma presentación como galería independiente.
- `Mockups/<Proyecto>/index.html`: cada demo por separado. Cada carpeta contiene su código.

Si prefieres servirlo desde un servidor local, vale cualquiera de archivos estáticos.

## Estructura

```
index.html          portada
portafolio/         estilos, lógica y datos de la portada (datos.js) + capturas
Mockups/            una carpeta por demo, más la galería
```

Para cambiar textos, orden o añadir un proyecto basta con editar `portafolio/datos.js`.

## Notas

- Sin dependencias ni paso de compilación: HTML, CSS y JavaScript.
- Las tipografías incluidas (Figtree, Atkinson Hyperlegible Next, Hanken Grotesk e IBM Plex Sans)
  son de código abierto con licencia SIL Open Font License.

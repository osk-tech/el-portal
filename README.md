# Hostal El Portal · elportalsemuc.com

Sitio estático (GitHub Pages) en español e inglés.

## Cómo editar

`index.html` y `en/index.html` **se generan**; no los edites a mano.

| Quiero cambiar…                         | Edito                     |
|-----------------------------------------|---------------------------|
| Textos en español                        | `src/es.json`             |
| Textos en inglés                         | `src/en.json`             |
| Estructura, secciones, fotos             | `src/template.html`       |
| Ilustraciones (tucán, mono, mapa…)       | `src/art/*.svg`           |
| Colores, tipografía, diseño              | `style.css`               |
| Menú, formulario de reserva, galería     | `script.js`               |

Después de cualquier cambio:

```bash
python3 build.py
```

El script avisa si a un idioma le falta un texto que el otro sí tiene, y
actualiza solo la versión de `style.css` / `script.js` para que los
visitantes no vean archivos viejos en caché.

## Fotos

Cada foto `assets/x/foto.webp` tiene una versión móvil `foto-sm.webp`
(800 px de ancho) y, las de habitaciones, una miniatura `foto-th.webp`
(240 px). Para una foto nueva:

```bash
cwebp -q 76 -resize 1600 0 original.jpg -o assets/front/foto.webp
cwebp -q 72 -resize 800 0 assets/front/foto.webp -o assets/front/foto-sm.webp
```

## Probar en local

```bash
python3 -m http.server 8765
```

y abre <http://localhost:8765/>.

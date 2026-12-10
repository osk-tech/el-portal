#!/usr/bin/env python3
"""
Genera las páginas del sitio a partir de una sola plantilla:

    src/template.html  +  src/es.json  ->  index.html
    src/template.html  +  src/en.json  ->  en/index.html

Uso:   python3 build.py

Sintaxis de la plantilla:
  {{clave.sub}}     texto del JSON del idioma (puede contener HTML)
  {{json:js}}       el objeto "js" del idioma, como JSON (para script.js)
  {{base}}          prefijo de rutas ("" en español, "../" en inglés)
  {{version}}       versión para invalidar la caché de style.css / script.js
  {{year}}          año actual
  {{>nombre}}       inserta la ilustración src/art/nombre.svg

  <img data-build src="front/pool.webp" alt="..." sizes="...">
      -> añade la ruta completa, srcset con la versión -sm.webp, width/height
         reales, loading="lazy" y decoding="async".
  data-build="hero"   igual, pero con carga prioritaria (sin lazy).
  data-build="thumb"  usa la miniatura -th.webp.

Solo usa la librería estándar de Python.
"""
import datetime
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
ASSETS = ROOT / "assets"

PAGES = {
    "es": {"out": ROOT / "index.html", "base": ""},
    "en": {"out": ROOT / "en" / "index.html", "base": "../"},
}


def webp_size(path: Path):
    """Ancho y alto de un .webp leyendo su cabecera (VP8, VP8L o VP8X)."""
    data = path.read_bytes()[:40]
    if data[:4] != b"RIFF" or data[8:12] != b"WEBP":
        raise ValueError(f"{path} no es un WebP válido")
    chunk = data[12:16]
    if chunk == b"VP8X":
        w = 1 + int.from_bytes(data[24:27], "little")
        h = 1 + int.from_bytes(data[27:30], "little")
    elif chunk == b"VP8 ":
        w = int.from_bytes(data[26:28], "little") & 0x3FFF
        h = int.from_bytes(data[28:30], "little") & 0x3FFF
    elif chunk == b"VP8L":
        bits = int.from_bytes(data[21:25], "little")
        w = (bits & 0x3FFF) + 1
        h = ((bits >> 14) & 0x3FFF) + 1
    else:
        raise ValueError(f"{path}: formato WebP desconocido")
    return w, h


def flatten(obj, prefix=""):
    out = {}
    for key, value in obj.items():
        full = f"{prefix}{key}"
        if isinstance(value, dict):
            out.update(flatten(value, full + "."))
        else:
            out[full] = value
    return out


def asset_version():
    """Hash corto de style.css + script.js: cambia solo si cambian."""
    h = hashlib.sha1()
    for name in ("style.css", "script.js"):
        h.update((ROOT / name).read_bytes())
    return h.hexdigest()[:8]


ATTR_RE = re.compile(r'([\w-]+)(?:="([^"]*)")?')


def render_img(match, base):
    attrs = dict(ATTR_RE.findall(match.group(1)))
    mode = attrs.pop("data-build", "") or "lazy"
    src = attrs.pop("src")
    path = ASSETS / src
    if not path.exists():
        raise FileNotFoundError(f"Falta la imagen {path}")

    stem = src[: -len(".webp")]
    if mode == "thumb":
        thumb = ASSETS / f"{stem}-th.webp"
        if not thumb.exists():
            raise FileNotFoundError(f"Falta la miniatura {thumb}")
        w, h = webp_size(thumb)
        parts = [f'src="{base}assets/{stem}-th.webp"']
    else:
        w, h = webp_size(path)
        parts = [f'src="{base}assets/{src}"']
        small = ASSETS / f"{stem}-sm.webp"
        if small.exists():
            sw, _ = webp_size(small)
            parts.append(f'srcset="{base}assets/{stem}-sm.webp {sw}w, {base}assets/{src} {w}w"')
    parts.append(f'width="{w}" height="{h}"')

    for key, value in attrs.items():
        parts.append(f'{key}="{value}"' if value is not None else key)

    if mode == "hero":
        parts.append('fetchpriority="high" decoding="async"')
    else:
        parts.append('loading="lazy" decoding="async"')
    return "<img " + " ".join(parts) + ">"


def build(lang, strings, template, version):
    cfg = PAGES[lang]
    flat = flatten(strings)
    special = {
        "base": cfg["base"],
        "version": version,
        "year": str(datetime.date.today().year),
    }

    def replace(match):
        key = match.group(1).strip()
        if key.startswith("json:"):
            value = strings
            for part in key[5:].split("."):
                value = value[part]
            return json.dumps(value, ensure_ascii=False)
        if key in special:
            return special[key]
        if key not in flat:
            raise KeyError(f"[{lang}] falta la clave '{key}' en src/{lang}.json")
        return str(flat[key])

    # {{>nombre}} inserta src/art/nombre.svg
    template = re.sub(r"\{\{>(\w+)\}\}", lambda m: (SRC / "art" / f"{m.group(1)}.svg").read_text(encoding="utf-8"), template)
    html = re.sub(r"\{\{\s*([^}]+?)\s*\}\}", replace, template)
    html = re.sub(r"<img\s+(data-build[^>]*?)>", lambda m: render_img(m, cfg["base"]), html)

    cfg["out"].parent.mkdir(parents=True, exist_ok=True)
    cfg["out"].write_text(html, encoding="utf-8")
    return cfg["out"]


def main():
    template = (SRC / "template.html").read_text(encoding="utf-8")
    langs = {lang: json.loads((SRC / f"{lang}.json").read_text(encoding="utf-8")) for lang in PAGES}

    # Los dos idiomas deben tener exactamente las mismas claves.
    keys = {lang: set(flatten(data)) for lang, data in langs.items()}
    missing = {lang: sorted(set().union(*keys.values()) - k) for lang, k in keys.items()}
    if any(missing.values()):
        for lang, items in missing.items():
            for item in items:
                print(f"  [{lang}] falta: {item}", file=sys.stderr)
        sys.exit("Error: los idiomas no tienen las mismas claves.")

    version = asset_version()
    for lang, strings in langs.items():
        out = build(lang, strings, template, version)
        print(f"✓ {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

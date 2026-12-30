#!/usr/bin/env python3
"""Regenera sw.js con la lista de archivos y una versión nueva.

Uso:
  python3 herramientas/armar.py                       después de cambiar algo
  python3 herramientas/armar.py mi-botonera.json      deja una copia exportada como original
"""
import base64, hashlib, json, re, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
EXT = {"audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/wav": "wav", "audio/x-wav": "wav",
       "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/x-m4a": "m4a"}

if len(sys.argv) > 1:
    copia = json.loads(Path(sys.argv[1]).read_text("utf-8"))
    assert copia.get("botonera") == 1, "No es una copia de la botonera"
    for it in copia["items"]:
        if it.get("archivo"):
            assert (RAIZ / it["archivo"]).is_file(), it["archivo"]
            continue
        cabeza, cuerpo = copia["audios"][it["id"]].split(",", 1)
        tipo = re.match(r"data:([^;,]*)", cabeza).group(1)
        nombre = re.sub(r"[^A-Za-z0-9-]", "", it["id"]) + "." + EXT.get(tipo, "mp3")
        (RAIZ / "sonidos" / nombre).write_bytes(base64.b64decode(cuerpo))
        it["archivo"] = "sonidos/" + nombre
    (RAIZ / "config.json").write_text(
        json.dumps({"items": copia["items"]}, ensure_ascii=False, indent=1) + "\n", "utf-8")

config = json.loads((RAIZ / "config.json").read_text("utf-8"))
archivos = ["index.html", "app.js", "estilos.css", "config.json", "manifest.webmanifest", "icono.svg"]
archivos += sorted(p.relative_to(RAIZ).as_posix() for p in (RAIZ / "fuentes").glob("*.woff2"))
archivos += sorted({i["archivo"] for i in config["items"]})
h = hashlib.sha256()
for a in archivos:
    h.update(a.encode())
    h.update((RAIZ / a).read_bytes())
lista = ["./"] + [a for a in archivos if a != "index.html"]
(RAIZ / "sw.js").write_text(f"""// Generado por herramientas/armar.py: no editar a mano
const VERSION = 'botonera-{h.hexdigest()[:12]}';
const ARCHIVOS = {json.dumps(lista, ensure_ascii=False, indent=1)};
self.addEventListener('install', (e) => {{
  e.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, {{ cache: 'reload' }}))))
    .then(() => self.skipWaiting()));
}});
self.addEventListener('activate', (e) => {{
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('botonera-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
}});
self.addEventListener('fetch', (e) => {{
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const pedido = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(VERSION).then((c) => c.match(pedido, {{ ignoreSearch: true }})).then((r) => r || fetch(e.request)));
}});
""", "utf-8")
print(len(config["items"]), "sonidos,", len(lista), "archivos")

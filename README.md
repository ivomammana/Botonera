# Botonera

Botonera de sonidos para pantalla grande. Es una página estática: Vercel la publica tal cual, sin compilar nada.

- **Tocar un botón** reproduce el sonido y corta el anterior.
- **Barra espaciadora** o **Parar todo** baja el volumen en medio segundo y corta.
- **Editar** permite cambiar nombre, color, volumen y orden, y agregar u ocultar audios.
- Cuando aparece **Listo para usar sin internet**, sigue funcionando aunque se corte la conexión.

Los cambios se guardan en el navegador de cada compu. Para pasarlos a otra, usá **Exportar** e **Importar**.

## Dejar una copia exportada como configuración original

```
python3 herramientas/armar.py mi-botonera.json
```

Guarda los audios agregados en `sonidos/`, actualiza `config.json` y genera una versión nueva de `sw.js`.
Después de cambiar cualquier otro archivo, corré `python3 herramientas/armar.py` sin nada más.

## Probar en tu compu

```
python3 -m http.server 8000
```

Después abrí http://localhost:8000

// Generado por herramientas/armar.py: no editar a mano
const VERSION = 'botonera-abfc19f002ac';
const ARCHIVOS = [
 "./",
 "app.js",
 "estilos.css",
 "config.json",
 "manifest.webmanifest",
 "icono.svg",
 "fuentes/barlow-500.woff2",
 "fuentes/barlow-600.woff2",
 "fuentes/barlow-700.woff2",
 "sonidos/20th-century-fox.mp3",
 "sonidos/ahh.mp3",
 "sonidos/ahi-lo-tenes-al-pelotudo.mp3",
 "sonidos/aleluya.mp3",
 "sonidos/among-us.mp3",
 "sonidos/atiendo-boludos.mp3",
 "sonidos/audio-2.mp3",
 "sonidos/aura.mp3",
 "sonidos/bonk.mp3",
 "sonidos/buzzer-de-error.mp3",
 "sonidos/cancion-india.mp3",
 "sonidos/cano-metalico.mp3",
 "sonidos/crac-de-huesos.mp3",
 "sonidos/creditos-finales.mp3",
 "sonidos/cronica-tv.mp3",
 "sonidos/dexter.mp3",
 "sonidos/eder.mp3",
 "sonidos/el-batido.mp3",
 "sonidos/el-padrino.mp3",
 "sonidos/el-senor-de-la-noche.mp3",
 "sonidos/esto-no-es-coca-papi.mp3",
 "sonidos/estoy-cansado-jefe.mp3",
 "sonidos/eye-of-the-tiger.mp3",
 "sonidos/faaah.mp3",
 "sonidos/fanfarria-de-carrera.mp3",
 "sonidos/grillos.mp3",
 "sonidos/gta-san-andreas.mp3",
 "sonidos/harry-potter.mp3",
 "sonidos/hee-hee.mp3",
 "sonidos/impacto.mp3",
 "sonidos/mercado-pago.mp3",
 "sonidos/miau-triste.mp3",
 "sonidos/mision-imposible.mp3",
 "sonidos/musica-de-ascensor.mp3",
 "sonidos/no-se-que-dijo-pero-miente.mp3",
 "sonidos/oh-my-god.mp3",
 "sonidos/pedo-seco.mp3",
 "sonidos/pefeto-caballedo.mp3",
 "sonidos/pina.mp3",
 "sonidos/pip-de-censura.mp3",
 "sonidos/piuw.mp3",
 "sonidos/ponele-voluntad.mp3",
 "sonidos/que-dificil-me-la-pusiste.mp3",
 "sonidos/que-exagerado.mp3",
 "sonidos/que-miras-bobo.mp3",
 "sonidos/redoble-de-suspenso.mp3",
 "sonidos/remate-de-chiste.mp3",
 "sonidos/romanceeee.mp3",
 "sonidos/sirena-de-peligro.mp3",
 "sonidos/spiderman.mp3",
 "sonidos/suspenso-multimedios.mp3",
 "sonidos/trombon-triste.mp3",
 "sonidos/trompeta-funebre.mp3",
 "sonidos/universal.mp3",
 "sonidos/van-a-sortear-el-chancho.mp3",
 "sonidos/violin-triste.mp3",
 "sonidos/windows-xp.mp3"
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('botonera-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const pedido = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(VERSION).then((c) => c.match(pedido, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});

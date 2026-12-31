// Generado por herramientas/armar.py: no editar a mano
const VERSION = 'botonera-b73ddd4d5fa8';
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
 "sonidos/propio-0af51674-abd3-410d-a216-493afde5ac7a.mp3",
 "sonidos/propio-0b249e25-b8bc-4b58-b461-fffed6dc2823.mp3",
 "sonidos/propio-1bf6a8ac-b6fd-4212-9a38-0d3fe00efb9f.mp3",
 "sonidos/propio-23d678e0-6df1-404f-aeec-88006bbceb0c.mp3",
 "sonidos/propio-3dec92c7-1754-44ba-8b8c-e4dff1e111d3.mp3",
 "sonidos/propio-4c3ee6c7-a411-42f3-99be-8f753101b287.mp3",
 "sonidos/propio-8572e728-7298-4bbc-a250-e3aa2caccdbb.mp3",
 "sonidos/propio-ac1f314a-6ecc-4304-bcf4-f935d9d5ea97.mp3",
 "sonidos/propio-b8b7afa7-6a1a-49cf-a372-f39989751d44.mp3",
 "sonidos/propio-c4c53d1b-f874-47e3-8bb4-be1a010ef652.mp3",
 "sonidos/propio-d9342103-7dce-4948-9c16-c8b57a63be71.mp3",
 "sonidos/propio-eebadb8a-3ae3-429b-b9c8-9a8adc75bb9f.mp3",
 "sonidos/propio-f5fdb19a-4062-44c1-83df-0cb73f8b791e.mp3",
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

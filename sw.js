const CACHE_NAME = 'cello-coach-v1';

const CORE_ASSETS = Array.of(
    './',
    './index.html',
    './style.css',
    './app.js',
    './audioEngine.js',
    './midiHandler.js',
    './fretboardUI.js',
    './metronome.js',
    './midiRecorder.js',
    './uiController.js',
    './manifest.webmanifest',
    './icon.svg',
    './midi/manifest.json'
);

// Installation: Kern-Dateien + alle in manifest.json gelisteten .mid-Dateien cachen
self.addEventListener('install', (event) => {
    event.waitUntil(
        (async () => {
            const cache = await caches.open(CACHE_NAME);
            await cache.addAll(CORE_ASSETS);

            try {
                const res = await fetch('./midi/manifest.json');
                if (res.ok) {
                    const manifest = await res.json();
                    const midiUrls = manifest
                        .map(item => item.path)
                        .filter(p => p && !p.startsWith('local://'));
                    await cache.addAll(midiUrls);
                }
            } catch (e) {
                console.warn('Konnte MIDI-Dateien beim Installieren nicht vorladen:', e);
            }
            self.skipWaiting();
        })()
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
        )
    );
    self.clients.claim();
});

// Offline-First Strategie: Erst aus dem Cache bedienen, bei Bedarf aus dem Netz nachladen
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    event.respondWith(
        caches.match(event.request).then((cachedResponse) => {
            if (cachedResponse) {
                return cachedResponse;
            }
            return fetch(event.request).then((networkResponse) => {
                if (networkResponse && networkResponse.status === 200) {
                    const copy = networkResponse.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
                }
                return networkResponse;
            });
        })
    );
});

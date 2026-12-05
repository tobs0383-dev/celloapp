const CACHE_NAME = 'cello-coach-v11';

const CORE_ASSETS = Array.of(
    './index.html',
    './style.css',
    './app.js',
    './audioEngine.js',
    './midihandler.js',
    './fretboardUI.js',
    './metronome.js',
    './midiRecorder.js',
    './audioRecorder.js',
    './feedbackService.js',
    './uicontroller.js',
    './manifest.webmanifest',
    './icon.svg',
    './midi/manifest.json'
);


self.addEventListener('install', (event) => {
    event.waitUntil(
        (async () => {
            const cache = await caches.open(CACHE_NAME);

            for (const url of CORE_ASSETS) {
                try {
                    await cache.add(url);
                } catch (err) {
                    console.warn('Konnte Core-Asset nicht cachen:', url, err);
                }
            }

            try {
                const res = await fetch('./midi/manifest.json');
                if (res.ok) {
                    const manifest = await res.json();
                    for (const item of manifest) {
                        if (item.path && !item.path.startsWith('local://')) {
                            try {
                                await cache.add('./' + item.path.replace(/^\.\//, ''));
                            } catch (e) {
                                console.warn('MIDI nicht gecacht:', item.path);
                            }
                        }
                    }
                }
            } catch (e) {
                console.warn('Manifest-Caching übersprungen:', e);
            }

            await self.skipWaiting();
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

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    event.respondWith(
        (async () => {
            if (event.request.mode === 'navigate') {
                const cachedIndex = await caches.match('./index.html', { ignoreSearch: true });
                if (cachedIndex) {
                    fetch(event.request).then(res => {
                        if (res && res.ok) {
                            caches.open(CACHE_NAME).then(c => c.put('./index.html', res));
                        }
                    }).catch(() => {});
                    return cachedIndex;
                }
            }

            const cached = await caches.match(event.request, { ignoreSearch: true });
            if (cached) {
                return cached;
            }

            try {
                const netRes = await fetch(event.request);
                if (netRes && netRes.ok) {
                    const cache = await caches.open(CACHE_NAME);
                    cache.put(event.request, netRes.clone());
                }
                return netRes;
            } catch (err) {
                return new Response('Offline nicht verfügbar', { status: 503 });
            }
        })()
    );
});

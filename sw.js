const CACHE_NAME = 'cello-coach-v104';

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
    './profileStore.js',
    './pitchCurve.js',
    './tutorials.js',
    './noteFlightGame.js',
    './noteFlightThemes.js',
    './noteFlightAudio.js',
    './chordNinjaGame.js',
    './frogLadderGame.js',
    './frogLadderAudio.js',
    './museumAudio.js',
    './museumGame.js',
    './bogentaucherAudio.js',
    './bogentaucherGame.js',
    './katzenparadeAudio.js',
    './katzenparadeGame.js',
    './assets/katzen_hof_bg.jpg',
    './assets/katzen_sprites.jpg',
    './assets/pool_bg.jpg',
    './assets/pool_chars_1.jpg',
    './assets/pool_chars_2.jpg',
    './assets/pool_chars_3.jpg',
    './midiOut.js',
    './submissionBundle.js',
    './versionChecker.js',
    './whatsNew.js',
    './CHANGELOG.md',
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
                    await cache.add(new Request(url, { cache: 'no-cache' }));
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
        (async () => {
            const keys = await caches.keys();
            await Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)));
            await self.clients.claim();
        })()
    );
});

self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    const url = new URL(event.request.url);
    if (url.pathname.endsWith('/version.json') || url.pathname === '/version.json') {
        event.respondWith(fetch(event.request, { cache: 'no-store' }));
        return;
    }

    const isMidi = url.pathname.endsWith('.mid') || url.pathname.endsWith('.midi');

    event.respondWith(
        (async () => {
            // MIDI-Dateien bleiben unverändert -> Cache-First; App-Code (HTML/JS/CSS) -> Network-First mit Offline-Fallback
            if (isMidi) {
                const cachedMidi = await caches.match(event.request, { ignoreSearch: true });
                if (cachedMidi) return cachedMidi;
            }

            try {
                const netRes = await fetch(event.request, isMidi ? undefined : { cache: 'no-cache' });
                if (netRes && netRes.ok) {
                    const cache = await caches.open(CACHE_NAME);
                    const cacheKey = event.request.mode === 'navigate' ? './index.html' : event.request;
                    cache.put(cacheKey, netRes.clone());
                }
                return netRes;
            } catch (err) {
                const fallbackKey = event.request.mode === 'navigate' ? './index.html' : event.request;
                const cached = await caches.match(fallbackKey, { ignoreSearch: true });
                if (cached) return cached;
                return new Response('Offline nicht verfügbar', { status: 503 });
            }
        })()
    );
});

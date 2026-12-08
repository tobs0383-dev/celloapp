export const APP_VERSION = '1.45.1';
export const VERSION_CHECK_INTERVAL_MS = 10 * 60 * 1000; // Alle 10 Minuten

/**
 * Vergleicht zwei SemVer-Versionsstrings (z. B. "1.6.0" vs. "1.5.2").
 * Gibt > 0 zurück, wenn a > b, < 0 wenn a < b, 0 bei Gleichheit.
 */
export function compareVersions(a, b) {
    const parse = (v) => String(v || '0')
        .replace(/^v/i, '')
        .split('.')
        .map((n) => parseInt(n, 10) || 0);
    const pa = parse(a);
    const pb = parse(b);
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i++) {
        const diff = (pa[i] || 0) - (pb[i] || 0);
        if (diff !== 0) return diff;
    }
    return 0;
}

/**
 * Prüft periodisch (alle 10 Minuten), ob auf dem Server eine neuere App-Version vorliegt,
 * aktualisiert die Footer-Statusanzeige und rendert das Changelog bei Bedarf.
 */
export class VersionChecker {
    constructor({
        currentVersion = APP_VERSION,
        intervalMs = VERSION_CHECK_INTERVAL_MS,
        onStatusChange = null,
        onUpdateAvailable = null
    } = {}) {
        this.currentVersion = currentVersion;
        this.intervalMs = intervalMs;
        this.onStatusChange = onStatusChange;
        this.onUpdateAvailable = onUpdateAvailable;
        this.latestVersion = currentVersion;
        this.lastCheckMs = 0;
        this.timerId = null;
        this.isChecking = false;
    }

    start() {
        this.stop();
        // Erste Prüfung kurz nach dem Start, danach alle 10 Minuten
        this.checkForUpdates();
        this.timerId = window.setInterval(() => this.checkForUpdates(), this.intervalMs);

        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible' && (Date.now() - this.lastCheckMs) >= this.intervalMs) {
                this.checkForUpdates();
            }
        });
    }

    stop() {
        if (this.timerId !== null) {
            window.clearInterval(this.timerId);
            this.timerId = null;
        }
    }

    async checkForUpdates() {
        if (this.isChecking) return null;
        this.isChecking = true;
        this.notifyStatus('Prüfe Version …', 'checking');

        try {
            if ('serviceWorker' in navigator) {
                const reg = await navigator.serviceWorker.getRegistration();
                if (reg) {
                    reg.update().catch(() => {});
                }
            }

            const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            const data = await res.json();
            const remoteVersion = String(data?.version || '').trim();
            if (!remoteVersion) throw new Error('Ungültige version.json');

            this.lastCheckMs = Date.now();
            this.latestVersion = remoteVersion;
            const timeStr = new Date(this.lastCheckMs).toLocaleTimeString('de-DE', {
                hour: '2-digit',
                minute: '2-digit'
            });

            if (compareVersions(remoteVersion, this.currentVersion) > 0) {
                this.notifyStatus(`🆕 Neue Version v${remoteVersion} verfügbar!`, 'outdated');
                if (this.onUpdateAvailable) this.onUpdateAvailable(remoteVersion, data);
                return { upToDate: false, remoteVersion, currentVersion: this.currentVersion };
            }

            this.notifyStatus(`✓ Aktuell (geprüft ${timeStr} · alle 10 Min.)`, 'current');
            return { upToDate: true, remoteVersion, currentVersion: this.currentVersion };
        } catch (err) {
            this.lastCheckMs = Date.now();
            this.notifyStatus('Offline · automatische Prüfung alle 10 Min.', 'offline');
            return null;
        } finally {
            this.isChecking = false;
        }
    }

    async applyUpdate() {
        this.notifyStatus('Lade Update …', 'checking');
        try {
            if ('caches' in window) {
                const keys = await caches.keys();
                await Promise.all(keys.map((k) => caches.delete(k)));
            }
        } catch (err) {
            console.warn('Cache-Bereinigung vor Update übersprungen:', err);
        }

        if ('serviceWorker' in navigator) {
            try {
                const reg = await navigator.serviceWorker.getRegistration();
                if (reg) {
                    const waitController = new Promise((resolve) => {
                        let done = false;
                        const finish = () => {
                            if (done) return;
                            done = true;
                            resolve();
                        };
                        navigator.serviceWorker.addEventListener('controllerchange', finish, { once: true });
                        window.setTimeout(finish, 1400);
                    });

                    await reg.update().catch(() => {});
                    const targetWorker = reg.waiting || reg.installing;
                    if (targetWorker) {
                        targetWorker.postMessage({ type: 'SKIP_WAITING' });
                        await waitController;
                    }
                }
            } catch (err) {
                console.warn('SW Update vor Reload übersprungen:', err);
            }
        }

        const url = new URL(window.location.href);
        url.searchParams.set('updated', String(Date.now()));
        window.location.replace(url.toString());
    }

    async fetchChangelogText() {
        const res = await fetch(`./CHANGELOG.md?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.text();
    }

    notifyStatus(text, state) {
        if (this.onStatusChange) this.onStatusChange(text, state);
    }
}

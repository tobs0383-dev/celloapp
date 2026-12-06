/**
 * Katalog für kurze Feature-Ankündigungen beim App-Start.
 * Um künftig neue Highlights einmalig beim Öffnen anzuzeigen:
 * 1. `WHATS_NEW_RELEASE_ID` auf eine neue eindeutige Kennung hochzählen (z. B. "2026-12-10-v1.34.0").
 * 2. Einträge in `WHATS_NEW_HIGHLIGHTS` aktualisieren (max. 3–4 prägnante Karten).
 */
export const WHATS_NEW_RELEASE_ID = '2026-12-06-v1.40.1';
export const WHATS_NEW_STORAGE_KEY = 'celloCoachSeenWhatsNewId';

export const WHATS_NEW_INTRO = 'Die neuesten Highlights, Spiele, Stimm-Hilfen & wichtigen Bugfixes auf einen Blick:';

export const WHATS_NEW_HIGHLIGHTS = [
    {
        id: 'froschleiter',
        badge: 'NEUES SPIEL',
        icon: '🐸',
        title: 'Frosch-Leiter (Fingerbrett-Training)',
        description: 'Füttere den Comic-Frosch auf 4 Cello- oder 6 Gitarren-Sprossen: Elastische Zunge je nach Tonhöhe, Zunehmen/Abnehmen pro Fliege, Cartoon-Sounds (bsss, yum, Lachen, Rülpser) & Auswertung nach Fang-Quote.',
        actionType: 'mode',
        actionTarget: 'froschleiter',
        actionLabel: '▶ Frosch-Leiter spielen'
    },
    {
        id: 'games-upgrade',
        badge: 'SPIELE-UPGRADE',
        icon: '🚀',
        title: 'Noten-Flug & Akkord-Ninja verbessert',
        description: 'Noten-Flug: Bei Kollision prallt die Note mit Korrektur-Pfeilen ab und bleibt am Tor unverwundbar (ab dem 3. Fehlversuch erscheint unten das Griffbrett). Akkord-Ninja: Getroffene Noten schenken Bonus-Zeit für den Akkord.',
        actionType: 'mode',
        actionTarget: 'notenflug',
        actionLabel: '▶ Noten-Flug öffnen'
    },
    {
        id: 'tuning-ecosystem',
        badge: 'STIMMEN & KALIBRIERUNG',
        icon: '🎚',
        title: 'Saiten-Kalibrierung, Cello-Tipps & Nachstimm-Hinweis',
        description: 'Automatische Profil-Kalibrierung beim Stimmen der leeren Saiten, Erststart-Tutorial „Stimmen ist wichtig“, bebilderte „Tipps zum Cello stimmen“ (Feinstimmer, Wirbel, Steg) sowie Nachstimm-Hinweis bei verstimmten Leersaiten.',
        actionType: 'celloTips',
        actionTarget: null,
        actionLabel: '📖 Tipps zum Cello stimmen'
    },
    {
        id: 'major-bugfixes',
        badge: 'MAJOR BUGFIXES & SPEED',
        icon: '⚡',
        title: 'Tonerkennung, Auto-Gain & Performance repariert',
        description: 'Halbton-Übergänge (E→F, H→C) ohne -70-Cent-Nachhallfehler · WAV-Ringpuffer für Referenz-Aufnahmen gefixt · Auto-Gain wartet auf echte Töne (Klatsch-Steuerung entfernt) · weniger CPU-Last beim Moduswechsel.',
        actionType: 'changelog',
        actionTarget: null,
        actionLabel: '📋 Details im Changelog'
    }
];

export function hasUnseenWhatsNew() {
    try {
        return localStorage.getItem(WHATS_NEW_STORAGE_KEY) !== WHATS_NEW_RELEASE_ID;
    } catch (_) {
        return false;
    }
}

export function markWhatsNewSeen(releaseId = WHATS_NEW_RELEASE_ID) {
    try {
        localStorage.setItem(WHATS_NEW_STORAGE_KEY, releaseId);
    } catch (_) {}
}

/**
 * Katalog für kurze Feature-Ankündigungen beim App-Start.
 * Um künftig neue Highlights einmalig beim Öffnen anzuzeigen:
 * 1. `WHATS_NEW_RELEASE_ID` auf eine neue eindeutige Kennung hochzählen (z. B. "2026-12-10-v1.34.0").
 * 2. Einträge in `WHATS_NEW_HIGHLIGHTS` aktualisieren (max. 3–4 prägnante Karten).
 */
export const WHATS_NEW_RELEASE_ID = '2026-12-07-v1.43.0';
export const WHATS_NEW_STORAGE_KEY = 'celloCoachSeenWhatsNewId';

export const WHATS_NEW_INTRO = 'Großes Spiele-, Handy- & Audio-Update (v1.43.0) auf einen Blick:';

export const WHATS_NEW_HIGHLIGHTS = [
    {
        id: 'mobile-games',
        badge: 'HANDY-OPTIMIERT',
        icon: '📱',
        title: 'Alle 3 Spiele perfekt für kleine Bildschirme',
        description: 'Hoch- & Querformat-Layouts, große Lesbarkeit, gut sichtbare Live-Feedback-Leiste unten (Zielton vs. Gespielt + Richtung) und klare Icon-Effekte statt kleiner Sprechblasen.',
        actionType: 'mode',
        actionTarget: 'froschleiter',
        actionLabel: '🐸 Frosch-Leiter testen'
    },
    {
        id: 'notenflug-genre-music',
        badge: 'NEUE MUSIK & KATEGORIE',
        icon: '🚀',
        title: 'Noten-Flug: Genre-Musik & eigene Top-Kategorie',
        description: 'Jedes der 6 Grafik-Sets (Klassik, Rock, Punk, Synthwave, Rave, Goth) hat jetzt eigene Synthesizer & Rhythmen. Neue Top-Kategorie „🚀 Noten-Flug (Mit Thema-Musik)“ direkt am Anfang des Lademenüs – plus sanftes Absinken bei Stille!',
        actionType: 'mode',
        actionTarget: 'notenflug',
        actionLabel: '🚀 Noten-Flug öffnen'
    },
    {
        id: 'audio-isolation',
        badge: 'CLEVERE AUDIO-ISOLATION',
        icon: '🎧',
        title: 'Spiel-Musik & Sounds ohne Tonerkennungs-Störung',
        description: 'Bestätigungstöne (≥ 2093 Hz) liegen über dem Saiten-Tiefpass, Cartoon-SFX pausieren kurz die Erkennung und Noten-Flug nutzt einen Live-Notch-Filter auf dem Zielton.',
        actionType: 'mode',
        actionTarget: 'akkordninja',
        actionLabel: '⚔️ Akkord-Ninja spielen'
    },
    {
        id: 'pause-tutorials-and-help',
        badge: 'SMARTE HILFE',
        icon: '⏸️',
        title: 'Kurze Tutorials + Pause-Erklärung im Spiel',
        description: 'Start-Popups aufs Wesentliche gekürzt: Wichtige Mechaniken (Abprall, Griffbrett-Hilfe, Zunge, Bonus-Zeit) pausieren einmalig beim ersten Vorkommen kurz das Spiel.',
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

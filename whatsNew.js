/**
 * Katalog für kurze Feature-Ankündigungen beim App-Start.
 * Um künftig neue Highlights einmalig beim Öffnen anzuzeigen:
 * 1. `WHATS_NEW_RELEASE_ID` auf eine neue eindeutige Kennung hochzählen (z. B. "2026-12-10-v1.34.0").
 * 2. Einträge in `WHATS_NEW_HIGHLIGHTS` aktualisieren (max. 3–4 prägnante Karten).
 */
export const WHATS_NEW_RELEASE_ID = '2026-12-08-v1.45.0';
export const WHATS_NEW_STORAGE_KEY = 'celloCoachSeenWhatsNewId';

export const WHATS_NEW_INTRO = 'Großes Grafik-Update (v1.45.0): Bogen-Taucher & Katzen-Parade im Retro-Cartoon-Look!';

export const WHATS_NEW_HIGHLIGHTS = [
    {
        id: 'games-hub',
        badge: 'NEUES MENÜ',
        icon: '🎮',
        title: 'Zentrales Spiele-Auswahlmenü',
        description: 'Alle 6 Spiele übersichtlich nach Niveau sortiert – von 🟢 Einsteiger bis 🔴 Fortgeschritten – unter „🎮 Spiele“ im Modus-Menü.',
        actionType: 'mode',
        actionTarget: 'spiele',
        actionLabel: '🎮 Spiele öffnen'
    },
    {
        id: 'bogentaucher',
        badge: 'NEUES SPIEL',
        icon: '🏊‍♂️',
        title: 'Bogen-Taucher (12 Retro-Schwimmer)',
        description: 'Trainiere lange, ruhige Bogenstriche auf den 4 Leersaiten – mit Unterwasser-Feedback, Stoppuhr und 3er-Treppchen samt Fotoapparat-Gag.',
        actionType: 'mode',
        actionTarget: 'bogentaucher',
        actionLabel: '🏊‍♂️ Abtauchen'
    },
    {
        id: 'katzenparade',
        badge: 'NEUES SPIEL',
        icon: '🐱',
        title: 'Katzen-Parade (Finger-Liegenlassen)',
        description: 'Hebe die maunzenden Kätzchen nacheinander auf und setze sie rückwärts wieder ab – optimiert für iPad & PC im Querformat.',
        actionType: 'mode',
        actionTarget: 'katzenparade',
        actionLabel: '🐱 Parade starten'
    },
    {
        id: 'museumswaechter',
        badge: 'NEUES SPIEL',
        icon: '🚨',
        title: 'Museums-Wächter (3 Themen-Museen)',
        description: 'Finde den Dieb nach Gehör über das Comic-Alarmpult (Ägypten, Musik, Sci-Fi) – mit automatischem Alarm-Rhythmus und Decken-Spot.',
        actionType: 'mode',
        actionTarget: 'museumswaechter',
        actionLabel: '🚨 Wache antreten'
    },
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

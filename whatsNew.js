/**
 * Katalog für kurze Feature-Ankündigungen beim App-Start.
 * Um künftig neue Highlights einmalig beim Öffnen anzuzeigen:
 * 1. `WHATS_NEW_RELEASE_ID` auf eine neue eindeutige Kennung hochzählen (z. B. "2026-12-10-v1.34.0").
 * 2. Einträge in `WHATS_NEW_HIGHLIGHTS` aktualisieren (max. 3–4 prägnante Karten).
 */
export const WHATS_NEW_RELEASE_ID = '2026-12-06-v1.33.2';
export const WHATS_NEW_STORAGE_KEY = 'celloCoachSeenWhatsNewId';

export const WHATS_NEW_INTRO = 'Kurzüberblick über die wichtigsten neuen Funktionen:';

export const WHATS_NEW_HIGHLIGHTS = [
    {
        id: 'notenflug',
        badge: 'NEUES SPIEL',
        icon: '🚀',
        title: 'Noten-Flug',
        description: 'Fliege mit deinem gespielten Ton durch Noten-Tore, weiche Hindernissen aus, wähle Parodie-Musiksets und erreiche 4 Tempo-Stufen samt tanzendem Publikum.',
        actionType: 'mode',
        actionTarget: 'notenflug',
        actionLabel: '▶ Noten-Flug öffnen'
    },
    {
        id: 'akkordninja',
        badge: 'NEUES SPIEL',
        icon: '⚔️',
        title: 'Akkord-Ninja',
        description: 'Dreiklänge im Bogenflug: Spiele hochgeworfene Akkordnoten sauber auf deinem Instrument (oder teste per Wischen) und zerplatze sie auf Notenblatt & Griffbrett.',
        actionType: 'mode',
        actionTarget: 'akkordninja',
        actionLabel: '▶ Akkord-Ninja öffnen'
    },
    {
        id: 'calibration',
        badge: 'TONERKENNUNG',
        icon: '🎻',
        title: 'Instrument-Referenz aufnehmen',
        description: 'Hilf mit, bestehende und neue Instrumente (akustisch, elektrisch oder mit Effekten wie Verzerrung) einzulernen: „C-Dur (2 Oktaven)“ sauber spielen und mit Setup-Infos einreichen (Lehrer-/Tester-Zugang unter ❓ Hilfe).',
        actionType: 'calibration',
        actionTarget: null,
        actionLabel: '🎙 Referenz-Aufnahme öffnen'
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

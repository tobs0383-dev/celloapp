const SVG_BY_MODE = {
    position: `<svg viewBox="0 0 420 130" class="tutorial-svg" aria-hidden="true">
        <rect x="6" y="6" width="408" height="118" rx="12" fill="#121417" stroke="#2d333b"/>
        <rect x="18" y="18" width="115" height="94" rx="10" fill="#1e2229" stroke="#10b981" stroke-width="2"/>
        <text x="75" y="62" text-anchor="middle" fill="#f0f2f5" font-size="24" font-weight="800">D3</text>
        <text x="75" y="84" text-anchor="middle" fill="#10b981" font-size="11" font-weight="600">+2 Cent ✓</text>
        <text x="32" y="64" fill="#3b82f6" font-size="18" font-weight="700">◀</text>
        <text x="108" y="64" fill="#ef4444" font-size="18" font-weight="700">▶</text>
        <rect x="148" y="18" width="254" height="44" rx="8" fill="#1e2229" stroke="#2d333b"/>
        <line x1="160" y1="31" x2="390" y2="31" stroke="#444c56" stroke-width="1.5"/>
        <line x1="160" y1="49" x2="390" y2="49" stroke="#444c56" stroke-width="1.5"/>
        <circle cx="230" cy="31" r="8" fill="#3b82f6"/>
        <circle cx="290" cy="49" r="9" fill="#10b981" stroke="#fff" stroke-width="1.5"/>
        <text x="290" y="53" text-anchor="middle" fill="#fff" font-size="10" font-weight="700">1</text>
        <rect x="148" y="70" width="254" height="42" rx="8" fill="#181b20" stroke="#2d333b"/>
        <rect x="154" y="85" width="242" height="12" fill="rgba(16,185,129,0.12)"/>
        <path d="M158 102 C195 100, 215 91, 250 91 C285 91, 315 88, 355 91 L390 91" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round"/>
        <circle cx="390" cy="91" r="4" fill="#10b981" stroke="#fff"/>
        <text x="172" y="81" fill="#8b949e" font-size="9">Zeitlinie</text>
    </svg>`,
    tuner: `<svg viewBox="0 0 420 120" class="tutorial-svg" aria-hidden="true">
        <rect x="6" y="6" width="408" height="108" rx="12" fill="#121417" stroke="#2d333b"/>
        <rect x="18" y="20" width="88" height="80" rx="10" fill="#1e2229" stroke="#10b981" stroke-width="2"/>
        <text x="62" y="42" text-anchor="middle" fill="#f0f2f5" font-size="12" font-weight="700">C2 ✓</text>
        <rect x="28" y="56" width="68" height="8" rx="4" fill="#121417"/>
        <circle cx="62" cy="60" r="5" fill="#10b981"/>
        <text x="62" y="84" text-anchor="middle" fill="#10b981" font-size="10">Sauber</text>
        <rect x="116" y="20" width="88" height="80" rx="10" fill="#1e2229" stroke="#3b82f6" stroke-width="2"/>
        <text x="160" y="42" text-anchor="middle" fill="#f0f2f5" font-size="12" font-weight="700">G2</text>
        <rect x="126" y="56" width="68" height="8" rx="4" fill="#121417"/>
        <circle cx="145" cy="60" r="5" fill="#60a5fa"/>
        <text x="160" y="84" text-anchor="middle" fill="#8b949e" font-size="10">-14 Cent</text>
        <rect x="214" y="20" width="88" height="80" rx="10" fill="#1e2229" stroke="#2d333b"/>
        <text x="258" y="42" text-anchor="middle" fill="#f0f2f5" font-size="12" font-weight="700">D3</text>
        <text x="258" y="84" text-anchor="middle" fill="#8b949e" font-size="10">Tippen = Ton</text>
        <rect x="312" y="20" width="88" height="80" rx="10" fill="#1e2229" stroke="#2d333b"/>
        <text x="356" y="42" text-anchor="middle" fill="#f0f2f5" font-size="12" font-weight="700">A3</text>
        <text x="356" y="84" text-anchor="middle" fill="#8b949e" font-size="10">221,0 Hz</text>
    </svg>`,
    melody: `<svg viewBox="0 0 420 120" class="tutorial-svg" aria-hidden="true">
        <rect x="6" y="6" width="408" height="108" rx="12" fill="#121417" stroke="#2d333b"/>
        <line x1="25" y1="36" x2="395" y2="36" stroke="#30363d"/>
        <line x1="25" y1="48" x2="395" y2="48" stroke="#30363d"/>
        <line x1="25" y1="60" x2="395" y2="60" stroke="#30363d"/>
        <circle cx="80" cy="60" r="8" fill="#10b981"/>
        <circle cx="145" cy="48" r="9" fill="#f59e0b" stroke="#fff" stroke-width="2"/>
        <text x="145" y="78" text-anchor="middle" fill="#f59e0b" font-size="10" font-weight="700">Jetzt!</text>
        <circle cx="210" cy="36" r="8" fill="rgba(245,158,11,0.35)" stroke="#f59e0b" stroke-dasharray="2,2"/>
        <text x="210" y="78" text-anchor="middle" fill="#8b949e" font-size="10">→ Danach</text>
        <circle cx="275" cy="48" r="7" fill="#d1d5db"/>
        <rect x="308" y="24" width="90" height="58" rx="8" fill="#1e2229" stroke="#10b981"/>
        <text x="353" y="48" text-anchor="middle" fill="#10b981" font-size="16" font-weight="800">94 Pkt</text>
        <text x="353" y="66" text-anchor="middle" fill="#f0f2f5" font-size="11">⭐⭐⭐</text>
    </svg>`,
    record: `<svg viewBox="0 0 420 115" class="tutorial-svg" aria-hidden="true">
        <rect x="6" y="6" width="408" height="103" rx="12" fill="#121417" stroke="#2d333b"/>
        <rect x="22" y="28" width="110" height="58" rx="10" fill="#1e2229" stroke="#ef4444" stroke-width="2"/>
        <circle cx="44" cy="57" r="9" fill="#ef4444"/>
        <text x="90" y="61" text-anchor="middle" fill="#f0f2f5" font-size="12" font-weight="700">Aufnahme</text>
        <text x="154" y="62" fill="#8b949e" font-size="18">→</text>
        <rect x="180" y="28" width="105" height="58" rx="10" fill="#1e2229" stroke="#3b82f6"/>
        <text x="232" y="54" text-anchor="middle" fill="#f0f2f5" font-size="12" font-weight="700">♪ ♫ ♩</text>
        <text x="232" y="72" text-anchor="middle" fill="#8b949e" font-size="10">Noten + WAV</text>
        <text x="303" y="62" fill="#8b949e" font-size="18">→</text>
        <rect x="328" y="28" width="74" height="58" rx="10" fill="#1e2229" stroke="#10b981"/>
        <text x="365" y="54" text-anchor="middle" fill="#10b981" font-size="12" font-weight="700">💾</text>
        <text x="365" y="72" text-anchor="middle" fill="#f0f2f5" font-size="10">Lehrplan/DAW</text>
    </svg>`,
    editor: `<svg viewBox="0 0 420 115" class="tutorial-svg" aria-hidden="true">
        <rect x="6" y="6" width="408" height="103" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>
        <line x1="24" y1="38" x2="396" y2="38" stroke="#94a3b8"/>
        <line x1="24" y1="52" x2="396" y2="52" stroke="#94a3b8"/>
        <line x1="24" y1="66" x2="396" y2="66" stroke="#94a3b8"/>
        <circle cx="95" cy="66" r="8" fill="#10b981"/>
        <circle cx="170" cy="52" r="9" fill="#3b82f6"/>
        <rect x="148" y="34" width="142" height="44" rx="6" fill="rgba(59,130,246,0.14)" stroke="#3b82f6" stroke-dasharray="4,3"/>
        <circle cx="265" cy="38" r="8" fill="#f59e0b"/>
        <text x="219" y="26" text-anchor="middle" fill="#1d4ed8" font-size="10" font-weight="700">✏️ Stift · ⬚ Auswahl · 📋 Kopieren</text>
        <rect x="306" y="78" width="94" height="24" rx="6" fill="#2563eb"/>
        <text x="353" y="94" text-anchor="middle" fill="#fff" font-size="10" font-weight="700">💾 / ⬇ .mid</text>
    </svg>`,
    progress: `<svg viewBox="0 0 420 115" class="tutorial-svg" aria-hidden="true">
        <rect x="6" y="6" width="408" height="103" rx="12" fill="#121417" stroke="#2d333b"/>
        <rect x="18" y="18" width="175" height="78" rx="10" fill="#1e2229" stroke="#3b82f6"/>
        <text x="30" y="38" fill="#93c5fd" font-size="11" font-weight="700">📋 Lehrplan (To-Do)</text>
        <text x="30" y="58" fill="#10b981" font-size="11">☑ 1. Lage Übung (88 Pkt)</text>
        <text x="30" y="78" fill="#fbbf24" font-size="11">☐ D-Dur Etüde (Ziel: 75)</text>
        <rect x="206" y="18" width="196" height="78" rx="10" fill="#1e2229" stroke="#2d333b"/>
        <rect x="220" y="34" width="135" height="10" rx="5" fill="#10b981"/>
        <text x="388" y="43" text-anchor="end" fill="#f0f2f5" font-size="10">92 Pkt</text>
        <rect x="220" y="54" width="105" height="10" rx="5" fill="#3b82f6"/>
        <text x="388" y="63" text-anchor="end" fill="#f0f2f5" font-size="10">76 Pkt</text>
        <rect x="220" y="74" width="75" height="10" rx="5" fill="#f59e0b"/>
        <text x="388" y="83" text-anchor="end" fill="#f0f2f5" font-size="10">58 Pkt</text>
    </svg>`,
    teacher: `<svg viewBox="0 0 420 115" class="tutorial-svg" aria-hidden="true">
        <rect x="6" y="6" width="408" height="103" rx="12" fill="#121417" stroke="#2d333b"/>
        <rect x="18" y="18" width="182" height="78" rx="10" fill="#1e2229" stroke="#3b82f6"/>
        <text x="30" y="38" fill="#f0f2f5" font-size="11" font-weight="700">🎓 Mia · Lehrplan (2)</text>
        <rect x="30" y="48" width="150" height="7" rx="3" fill="#2d333b"/>
        <rect x="30" y="48" width="122" height="7" rx="3" fill="#10b981"/>
        <text x="30" y="72" fill="#93c5fd" font-size="10">📥 ZIP Import: 86 Pkt</text>
        <rect x="214" y="18" width="188" height="78" rx="10" fill="#1e2229" stroke="#10b981"/>
        <text x="226" y="38" fill="#10b981" font-size="11" font-weight="700">✏️ Abgabe im Editor</text>
        <text x="226" y="58" fill="#f0f2f5" font-size="10">C3: +4c (92P) · D3: -12c (79P)</text>
        <text x="226" y="77" fill="#fbbf24" font-size="10">🔊 Original-Audio anhören</text>
    </svg>`,
    audiomidi: `<svg viewBox="0 0 420 115" class="tutorial-svg" aria-hidden="true">
        <rect x="6" y="6" width="408" height="103" rx="12" fill="#121417" stroke="#2d333b"/>
        <rect x="18" y="28" width="102" height="58" rx="10" fill="#1e2229" stroke="#10b981" stroke-width="2"/>
        <text x="69" y="53" text-anchor="middle" fill="#10b981" font-size="13" font-weight="800">🎤 Cello</text>
        <text x="69" y="72" text-anchor="middle" fill="#8b949e" font-size="10">Live Audio</text>
        <text x="142" y="61" fill="#3b82f6" font-size="20" font-weight="700">→</text>
        <rect x="166" y="28" width="96" height="58" rx="10" fill="#1e2229" stroke="#3b82f6"/>
        <text x="214" y="53" text-anchor="middle" fill="#f0f2f5" font-size="12" font-weight="700">MIDI 50</text>
        <text x="214" y="72" text-anchor="middle" fill="#93c5fd" font-size="10">D3 · Vel 94</text>
        <text x="282" y="61" fill="#f59e0b" font-size="20" font-weight="700">→</text>
        <rect x="304" y="28" width="98" height="58" rx="10" fill="#1e2229" stroke="#f59e0b"/>
        <text x="353" y="52" text-anchor="middle" fill="#f59e0b" font-size="12" font-weight="700">🎹 Synth /</text>
        <text x="353" y="70" text-anchor="middle" fill="#f0f2f5" font-size="11">DAW Port</text>
    </svg>`,
    notenflug: `<svg viewBox="0 0 420 120" class="tutorial-svg" aria-hidden="true">
        <rect x="6" y="6" width="408" height="108" rx="12" fill="#0b152c" stroke="#d4a644"/>
        <line x1="20" y1="45" x2="400" y2="45" stroke="rgba(218,178,92,0.45)"/>
        <line x1="20" y1="58" x2="400" y2="58" stroke="rgba(218,178,92,0.45)"/>
        <line x1="20" y1="71" x2="400" y2="71" stroke="rgba(218,178,92,0.45)"/>
        <circle cx="88" cy="58" r="11" fill="#181b22" stroke="#d4a644" stroke-width="2"/>
        <path d="M98 58 L98 33 Q108 38 109 46" fill="none" stroke="#d4a644" stroke-width="2.5"/>
        <path d="M77 55 L61 46 Q65 60 77 62 Z" fill="#f5eedc" stroke="#1b1713"/>
        <rect x="200" y="14" width="60" height="12" rx="3" fill="#8b5e34" stroke="#f5eedc"/>
        <line x1="210" y1="6" x2="210" y2="14" stroke="#b48a52" stroke-width="2"/>
        <line x1="250" y1="6" x2="250" y2="14" stroke="#b48a52" stroke-width="2"/>
        <rect x="202" y="92" width="56" height="22" rx="3" fill="#e6decb" stroke="#f5eedc"/>
        <circle cx="230" cy="58" r="15" fill="rgba(16,185,129,0.28)" stroke="#10b981" stroke-width="2"/>
        <text x="230" y="62" text-anchor="middle" fill="#d1fae5" font-size="11" font-weight="800">D3</text>
        <text x="340" y="45" text-anchor="middle" fill="#fde68a" font-size="11" font-weight="700">👏 Treffer = Heilung</text>
        <text x="340" y="66" text-anchor="middle" fill="#93c5fd" font-size="10">Lauf 1: ±40 Cent</text>
        <text x="340" y="84" text-anchor="middle" fill="#fca5a5" font-size="10">4× Crash = Game Over</text>
    </svg>`,
    tuning_intro: `<svg viewBox="0 0 420 120" class="tutorial-svg" aria-hidden="true">
        <rect x="6" y="6" width="408" height="108" rx="12" fill="#121417" stroke="#2d333b"/>
        <rect x="18" y="18" width="178" height="84" rx="10" fill="#1e2229" stroke="#ef4444" stroke-width="1.8"/>
        <text x="107" y="38" text-anchor="middle" fill="#fca5a5" font-size="11" font-weight="800">⚠️ Verstimmt</text>
        <text x="107" y="57" text-anchor="middle" fill="#f0f2f5" font-size="10">Tonerkennung unruhig</text>
        <text x="107" y="74" text-anchor="middle" fill="#fca5a5" font-size="10">✗ Falsche Griff-Positionen</text>
        <text x="107" y="91" text-anchor="middle" fill="#8b949e" font-size="9">Ohr &amp; Hand gewöhnen sich falsch</text>
        <text x="208" y="65" text-anchor="middle" fill="#3b82f6" font-size="18" font-weight="800">→</text>
        <rect x="220" y="18" width="182" height="84" rx="10" fill="#1e2229" stroke="#10b981" stroke-width="2"/>
        <text x="311" y="38" text-anchor="middle" fill="#6ee7b7" font-size="11" font-weight="800">✅ Sorgfältig gestimmt</text>
        <text x="311" y="57" text-anchor="middle" fill="#f0f2f5" font-size="10">Klare Tonerkennung &amp; Griffe</text>
        <text x="311" y="74" text-anchor="middle" fill="#93c5fd" font-size="10">🎯 App passt sich automatisch</text>
        <text x="311" y="91" text-anchor="middle" fill="#8b949e" font-size="9">ans Instrument &amp; Profil an</text>
    </svg>`
};

export function getTutorialForMode(mode, role = 'student', deviceMode = 'desktop', playedInstrument = 'cello') {
    const tut = resolveTutorial(mode, role, deviceMode, playedInstrument);
    if (deviceMode === 'mobile' && !Array.of('tuner', 'position', 'melody', 'tuning_intro').includes(mode)) {
        return {
            title: tut.title,
            subtitle: `📱 Hinweis: Dieser Modus ist für größere Displays (iPad / PC) optimiert – du kannst ihn aber auch auf dem Handy voll nutzen. (${tut.subtitle})`,
            svg: tut.svg,
            steps: tut.steps.concat('Über die obere Menüleiste (<strong>📁 Datei · 🎯 Modus · 👁 Ansicht · ⏱ Metronom · ⚙️ Einstellungen · 👤 User</strong>) wechselst du jederzeit Modus, Layout oder Instrument.')
        };
    }
    return tut;
}

function resolveTutorial(mode, role = 'student', deviceMode = 'desktop', playedInstrument = 'cello') {
    if (mode === 'tuning_intro') {
        return {
            title: '🎚 Stimmen ist wichtig',
            subtitle: 'Warum kurzes, sorgfältiges Stimmen vor dem Spielen gleich dreifach hilft:',
            svg: SVG_BY_MODE.tuning_intro,
            steps: [
                '<strong>Genauere Tonerkennung:</strong> Bei einem schlecht gestimmten Instrument funktioniert die Erkennung schlechter – Töne werden unruhiger erkannt und springen schneller.',
                '<strong>Noch wichtiger – saubere Fingerpositionen:</strong> Wenn Leersaiten nicht stimmen, lernst du automatisch <strong>falsche Griff- und Fingerpositionen</strong>, weil du unbewusst nachkorrigierst.',
                '<strong>App passt sich deinem Instrument an:</strong> Während du dein Instrument stimmst, kalibriert sich die App automatisch auf genau dein Instrument. Bitte stimme deshalb besonders <strong>sorgfältig</strong> – bei Bedarf direkt über <strong>🎚 Jetzt direkt stimmen</strong>.'
            ]
        };
    }
    if (deviceMode === 'mobile') {
        if (mode === 'tuner') {
            const isGuitar = playedInstrument === 'guitar';
            return {
                title: isGuitar ? '📱 Gitarren-Tuner (Handy-Ansicht)' : '📱 Cello-Stimmgerät (Handy-Ansicht)',
                subtitle: isGuitar
                    ? 'Standard-Tuning E2 · A2 · D3 · G3 · H3 · E4 direkt auf einen Blick.'
                    : 'Auf das Wesentliche reduziert: Mikrofon an & alle 4 Saiten direkt ablesen.',
                svg: SVG_BY_MODE.tuner,
                steps: [
                    isGuitar
                        ? 'Tippe eine der <strong>6 Gitarrensaiten (E, A, D, G, H, e)</strong> für den Referenzton an.'
                        : 'Tippe eine der <strong>4 Saitenkarten (C, G, D, A)</strong> für den Referenzton an.',
                    'Starte in der Symbolleiste <strong>🎤 Mikrofon starten</strong> und schlage/streiche jede Saite ruhig an, bis der Balken <strong>grün (✓)</strong> leuchtet.',
                    'Über die obere Menüleiste wechselst du unter <strong>🎯 Modus</strong>, stellst in <strong>⚙️ Einstellungen</strong> dein Instrument ein oder öffnest unter <strong>👤 User → 📊 Fortschrittsübersicht</strong> deine Ergebnisse.'
                ]
            };
        }
        if (mode === 'position') {
            return {
                title: '📱 Intonation (Handy-Ansicht)',
                subtitle: 'Kompaktes Live-Feedback mit Großanzeige & Griffbrett für kleine Bildschirme.',
                svg: SVG_BY_MODE.position,
                steps: [
                    'Tippe in der Symbolleiste auf <strong>🎤 Mikrofon starten</strong> und wähle im Übungs-Dropdown deine <strong>Lage oder Tonleiter</strong>.',
                    'Die große Anzeige zeigt dir <strong>Note + Cent</strong>, das Griffbrett deinen <strong>Fingerplatz</strong>.',
                    'Über die obere Menüleiste erreichst du <strong>🎯 Modus</strong>, <strong>⏱ Metronom</strong>, <strong>⚙️ Einstellungen</strong>, <strong>👤 User</strong> (Fortschritt) oder unter <strong>👁 Ansicht → 💻 iPad / PC</strong> die Vollansicht.'
                ]
            };
        }
        if (mode === 'melody') {
            const instHint = playedInstrument === 'guitar' ? 'Gitarre + Tab' : (playedInstrument === 'piano' ? 'Klavier + Noten' : 'Cello-Griffbrett');
            return {
                title: '📱 Melodie (Handy-Ansicht)',
                subtitle: `Direkt passend für ${instHint} – Fokus auf Zielton & Score.`,
                svg: SVG_BY_MODE.melody,
                steps: [
                    'Wähle in der Symbolleiste ein Stück und höre es bei Bedarf über <strong>🎹 Melodie anhören</strong> (oder <strong>🔊 Zielton</strong>) vor.',
                    'Starte <strong>🎤 Mikrofon</strong> und spiele die <strong>orange markierte Note</strong> nach, bis am Ende deine Punktzahl (0–100) erscheint.',
                    'Über die obere Menüleiste wechselst du unter <strong>🎯 Modus</strong>, passt unter <strong>⏱ Metronom</strong> das Tempo an oder siehst deinen Verlauf unter <strong>👤 User → 📊 Fortschrittsübersicht</strong>.'
                ]
            };
        }
    }

    if (role === 'teacher') {
        if (mode === 'teacher') {
            return {
                title: '👩‍🏫 Lehrer-Bereich (im User-Menü): Übungen, Abgaben & Schüler',
                subtitle: 'Erreichbar über 👤 User → 👩‍🏫 Lehrer-Bereich – alle Schüler, Lehrpläne & Abgaben an einem Ort.',
                svg: SVG_BY_MODE.teacher,
                steps: [
                    '<strong>Übung anlegen:</strong> Klicke auf <strong>➕ Übung im Editor anlegen</strong> (oder wähle unter <strong>⚡ Weitere Aktionen… → ⏺ Übung live einspielen</strong>) und speichere die Lektion per <strong>💾 Speichern</strong> direkt in einen <strong>Schüler-Lehrplan</strong>.',
                    '<strong>Abgaben (.zip) prüfen:</strong> Über <strong>📥 Schüler-Abgabe (.zip)</strong> (oder oben über <strong>📁 Datei → 📥 Schüler-Abgabe (.zip) prüfen…</strong>) lädst du Pakete vertrauter Schüler und prüfst <strong>Score pro Note</strong> &amp; <strong>🔊 Audio</strong> im Editor.',
                    '<strong>Lehrplan &amp; Fortschritt:</strong> Auf jeder Schüler-Karte springst du mit <strong>📋 Zum Lehrplan &amp; Fortschritt</strong> zur To-Do-Liste; über <strong>👤 User → 👩‍🏫 Lehrer-Bereich</strong> kommst du jederzeit hierher zurück.'
                ]
            };
        }
        if (mode === 'record') {
            return {
                title: '👩‍🏫 Lehrer-Workflow: Lektion direkt einspielen',
                subtitle: 'Spiele deinem Schüler eine Übung vor und lege sie direkt in seinen Lehrplan.',
                svg: SVG_BY_MODE.record,
                steps: [
                    'Öffne oben <strong>⏱ Metronom</strong> für Tempo/Taktart (oder einen <strong>🥁 Drums-Groove</strong>) und tippe in der Aufnahme-Leiste auf <strong>⏺ Aufnahme starten</strong>.',
                    'Spiele die gewünschte Passage oder Tonleiter auf dem Cello ein und glätte Ausreißer bei Bedarf über <strong>⚡ Aktion… → 🧹 Auto-Bereinigen</strong>.',
                    'Tippe auf <strong>💾 Speichern</strong>: Wähle das <strong>Schüler-Profil</strong>, setze eine <strong>Ziel-Punktzahl</strong> (z. B. 75 Pkt) und optional einen Hinweis – die Lektion erscheint sofort im <strong>Lehrplan</strong> unter <strong>👤 User → 📊 Fortschrittsübersicht</strong>!'
                ]
            };
        }
        if (mode === 'editor') {
            return {
                title: '👩‍🏫 Lehrer-Workflow: Lektion im Editor erstellen',
                subtitle: 'Zeichne individuelle Übungen Note für Note oder spiele sie direkt live per Mikrofon ein.',
                svg: SVG_BY_MODE.editor,
                steps: [
                    'Wähle im Werkzeug-Dropdown <strong>✏️ Stift (Note)</strong> oder <strong>⏸ Pause</strong>, nutze <strong>⏺ Aufnahme</strong> für Live-Eingabe über das Mikrofon oder <strong>⬚ Auswahl + ✂️ Auswahl… → 📋 Kopieren / 📌 Einfügen</strong>.',
                    'Spiele die Lektion zur Kontrolle mit <strong>▶ Abspielen</strong> ab und exportiere bei Bedarf über <strong>⚡ Blatt / Export…</strong> ein Arbeitsblatt als <strong>🖼 Notenblatt (.png)</strong>.',
                    'Tippe auf <strong>💾 Speichern</strong> und weise die Übung direkt einem <strong>Schüler-Lehrplan</strong> (inkl. Ziel-Punktzahl) zu.'
                ]
            };
        }
        if (mode === 'progress') {
            return {
                title: '👩‍🏫 Lehrer-Ansicht: Fortschrittsübersicht (im User-Menü)',
                subtitle: 'Kontrolliere erledigte Aufgaben (To-Dos) und Punktzahlen deiner Schüler.',
                svg: SVG_BY_MODE.progress,
                steps: [
                    'Wechsle oben über <strong>👤 User → 👤 Profil wechseln / Neu…</strong> in das jeweilige Schüler-Profil (oder klicke auf <strong>← Lehrer-Seite</strong> bzw. <strong>👤 User → 👩‍🏫 Lehrer-Bereich</strong>).',
                    'Unter <strong>📋 Lehrplan (To-Do-Liste)</strong> siehst du sofort, welche deiner zugewiesenen Lektionen bereits mit Ziel-Punktzahl erledigt wurden (✅).',
                    'Über <strong>📁 Datei → 📥 Schüler-Abgabe (.zip) prüfen…</strong> öffnest du Schüler-Pakete (Ergebnis, Noten &amp; Audio) von vertrauenswürdigen Schülern direkt mit farbiger Intonations-Anzeige im Editor.'
                ]
            };
        }
    }

    if (role === 'songwriter') {
        if (mode === 'position') {
            return {
                title: '🎸 Songwriter-Start: Riffs, Drumkit & Live-Ideen',
                subtitle: 'Nutze den Intonations-Modus mit Drum-Grooves für saubere Lines.',
                svg: SVG_BY_MODE.position,
                steps: [
                    'Öffne oben <strong>⏱ Metronom</strong>, schalte von <strong>⏱ Klick</strong> auf <strong>🥁 Drums</strong> und wähle aus <strong>Rock-, Pop-, Jazz- oder Blues-Grooves</strong>.',
                    'Spiele Basslines oder Melodien live über <strong>🎤 Mikrofon starten</strong> – die Zeitlinie unten zeigt Stabilität und Tonansatz in Echtzeit.',
                    'Wechsle danach oben im Menü <strong>🎯 Modus</strong> zu <strong>⏺ Aufnahme</strong>, <strong>✏️ Editor</strong> oder <strong>🎛 Audio → MIDI</strong>, um Parts festzuhalten, zu arrangieren und in deine DAW zu exportieren!'
                ]
            };
        }
        if (mode === 'record') {
            return {
                title: '🎸 Songwriter-Studio: Parts einspielen (Audio + MIDI)',
                subtitle: 'Nimm Ideen zum Drumkit auf und exportiere Audio (.wav) + MIDI (.mid) für deine DAW.',
                svg: SVG_BY_MODE.record,
                steps: [
                    'Stelle oben in <strong>⏱ Metronom</strong> deinen Wunsch-Groove (<strong>🥁 Drums</strong>) + BPM ein und starte mit <strong>⏺ Aufnahme starten</strong>.',
                    'Während der Aufnahme zeichnet die App sowohl deine erkannten <strong>MIDI-Noten</strong> als auch dein rohes <strong>Audio</strong> parallel auf.',
                    'Exporte über <strong>⚡ Aktion… → ⬇ Als .mid laden</strong> oder wechsle über <strong>🎯 Modus → ✏️ Editor</strong> zum Arrangieren – unter <strong>👁 Ansicht → 🎙️ Mikrofon-Aufnahme (.wav)</strong> kannst du zusätzlich direkt aufnehmen.'
                ]
            };
        }
        if (mode === 'editor') {
            return {
                title: '🎸 Songwriter-Studio: 4-Spur-Editor & DAW-Export',
                subtitle: 'Arrangiere bis zu 4 Spuren (Bass, Gesang, Klavier, Cello) per Stift oder Live-Aufnahme.',
                svg: SVG_BY_MODE.editor,
                steps: [
                    'Nutze oben im <strong>🎛 Mehrspur-Arranger</strong> das Dropdown <strong>➕ Spur hinzufügen…</strong> (bis <strong>4 Spuren</strong>), um Begleit- und Melodiespuren gemeinsam abzuspielen.',
                    'Gib Noten direkt per <strong>⏺ Aufnahme</strong> (<strong>Live-Aufnahme</strong> per Mikrofon/Cello auf der gewählten Spur) oder mit <strong>✏️ Stift</strong> / <strong>⏸ Pause</strong> ein und baue Variationen via <strong>⬚ Auswahl + ✂️ Auswahl…</strong>.',
                    'Exportiere alle aktiven Spuren als echte Mehrspur-MIDI-Datei über <strong>⚡ Blatt / Export… → ⬇ Als MIDI (.mid)</strong> direkt in deine DAW!'
                ]
            };
        }
        if (mode === 'audiomidi') {
            return {
                title: '🎛 Audio → MIDI Live (Für Instrument & DAW)',
                subtitle: 'Halbton-Transposition (±2 Okt.), Arpeggiator & ADSR-Velocity direkt aus dem Cello!',
                svg: SVG_BY_MODE.audiomidi,
                steps: [
                    'Starte in der Symbolleiste <strong>🎤 Mikrofon starten</strong> (oder teste direkt über <strong>🎹 Test-Ton (C3)</strong>) und stelle den <strong>Halbton-Shift (±24 HT / ±2 Okt.)</strong> ein.',
                    'Schalte bei Bedarf den <strong>🔁 Arpeggiator</strong> (inkl. <strong>BPM</strong>, <strong>Notenwert</strong>, <strong>Schrittanzahl</strong>, <strong>Schrittgröße</strong> und <strong>Tonart</strong>) für rhythmische Patterns ein.',
                    'Forme die Dynamik (<em>Attack, Decay, Sustain, Release</em>) in der <strong>📈 ADSR-Sektion</strong> und sende alles ans interne Instrument oder per Web MIDI an deine DAW.'
                ]
            };
        }
    }

    const baseMap = {
        position: {
            title: '🎯 Intonations-Modus – Dein Live-Feedback',
            subtitle: 'Ideal zum Einsteigen und für saubere Finger-Abstände auf dem Cello.',
            svg: SVG_BY_MODE.position,
            steps: [
                'Tippe in der Symbolleiste auf <strong>🎤 Mikrofon starten</strong> (der grüne Balken zeigt sofort an, ob Ton ankommt) – Instrument, Gain &amp; Audio findest du jederzeit in <strong>⚙️ Einstellungen</strong>.',
                'Wähle rechts eine Lage oder Tonleiter (Standard: <strong>C-Dur 2 Oktaven</strong>) und achte auf <strong>◀ (zu hoch)</strong> / <strong>▶ (zu tief)</strong>.',
                'Darunter zeigt dir die <strong>📈 Tonhöhe-über-Zeit-Linie</strong>, ob dein Ton ruhig in der <strong>grünen Zone</strong> bleibt; über <strong>🎯 Modus</strong> wechselst du zu Stimmgerät, Melodie, Aufnahme &amp; Editor.'
            ]
        },
        tuner: {
            title: playedInstrument === 'guitar' ? '🎸 Gitarren-Stimmgerät – Standard-Tuning' : '🎚 Stimmgerät – Alle 4 Cello-Saiten',
            subtitle: playedInstrument === 'guitar'
                ? 'Standardstimmung E2 · A2 · D3 · G3 · H3 · E4 entspannt durchstimmen.'
                : 'Stimme C2, G2, D3 und A3 vor jeder Übung entspannt durch.',
            svg: SVG_BY_MODE.tuner,
            steps: [
                playedInstrument === 'guitar'
                    ? 'Tippe eine der <strong>6 Saitenkarten (E2, A2, D3, G3, H3, E4)</strong> an, um den Referenzton vorzuhören.'
                    : 'Tippe eine der <strong>4 Saitenkarten (C, G, D, A)</strong> an, um den Referenzton vorzuhören.',
                'Starte oben <strong>🎤 Mikrofon starten</strong> und streiche bzw. zupfe die leere Saite gleichmäßig an.',
                'Stimme nach, bis der Balken mittig <strong>grün</strong> wird und ein grüner <strong>✓ Haken</strong> erscheint.'
            ]
        },
        melody: {
            title: '🎵 Melodie-Modus – Lieder nach Schwierigkeit üben',
            subtitle: 'Folge dem orange leuchtenden Zielton – mit Punktzahl (0–100) & Gehör-Challenge!',
            svg: SVG_BY_MODE.melody,
            steps: [
                'Wähle in der Symbolleiste ein Stück (<strong>🟢 Einsteiger</strong> bis <strong>🔴 Fortgeschritten</strong>) oder starte eine Aufgabe aus deinem <strong>📋 Lehrplan</strong>.',
                'Hör dir das Stück zuerst mit <strong>🎹 Melodie anhören</strong> an und spiele die <strong>orange markierte Note</strong> nach (optional im Dropdown <strong>🎯 Übe-Modus</strong> z. B. mit <strong>👂 Nach Gehör</strong>).',
                'Alle Ergebnisse siehst du später unter <strong>👤 User → 📊 Fortschrittsübersicht</strong> oder teilst sie per <strong>📤 An Lehrer senden</strong>.'
            ]
        },
        record: {
            title: '⏺ Aufnahme-Modus – Eigene Melodien festhalten',
            subtitle: 'Spiele dein eigenes Stück ein und speichere es als Übung oder MIDI.',
            svg: SVG_BY_MODE.record,
            steps: [
                'Tippe auf <strong>⏺ Aufnahme starten</strong>.',
                'Spiele dein Instrument – Noten &amp; Mikrofonspur werden gleichzeitig aufgezeichnet (stelle oben unter <strong>⏱ Metronom</strong> gern einen <strong>🥁 Drums-Groove</strong> ein!).',
                'Über <strong>⚡ Aktion… → 🧹 Auto-Bereinigen</strong> glättest du Ausreißer und speicherst mit <strong>💾 Speichern</strong> direkt in deine Bibliothek.'
            ]
        },
        editor: {
            title: '✏️ Notenblatt-Editor – Zeichnen, Live aufnehmen & Exportieren',
            subtitle: 'Zeichne Noten & Pausen, spiele Ideen live über ⏺ Aufnahme ein und exportiere PNG oder MIDI.',
            svg: SVG_BY_MODE.editor,
            steps: [
                'Wähle im Werkzeug-Dropdown <strong>👆 Bearbeiten</strong>, <strong>✏️ Stift (Note)</strong>, <strong>⏸ Pause</strong> oder <strong>🧽 Radierer</strong> – oder tippe auf <strong>⏺ Aufnahme</strong> für direkte Live-Eingabe per Mikrofon.',
                'Ziehe mit <strong>⬚ Auswahl</strong> einen Rahmen um mehrere Noten und nutze <strong>✂️ Auswahl… → 📋 Kopieren / 📌 Einfügen</strong>.',
                'Speichere per <strong>💾 Speichern</strong> in die App (auch für Schüler-Lehrpläne) oder exportiere über <strong>⚡ Blatt / Export…</strong> als <strong>⬇ .mid</strong> / <strong>🖼 Notenblatt (.png)</strong>.'
            ]
        },
        progress: {
            title: '📊 Fortschrittsübersicht & Lehrplan (im User-Menü)',
            subtitle: 'Jederzeit erreichbar oben über 👤 User → 📊 Fortschrittsübersicht.',
            svg: SVG_BY_MODE.progress,
            steps: [
                'Oben unter <strong>📋 Lehrplan (To-Do-Liste)</strong> siehst du alle Übungen, die dein Lehrer für dein Profil gespeichert hat – inkl. Ziel-Punktzahl.',
                'Sobald du ein Stück im Melodie-Modus mit genug Punkten abschließt, wird es automatisch als <strong>✅ Erledigt</strong> markiert; unter <strong>👤 User</strong> wechselst du jederzeit dein Profil.',
                'Lehrer können empfangene Abgaben jederzeit über <strong>📁 Datei → 📥 Schüler-Abgabe (.zip) prüfen…</strong> laden und im Editor auswerten.'
            ]
        },
        audiomidi: {
            title: '🎛 Audio → MIDI Live-Umwandler',
            subtitle: 'Mit ±24-Halbton-Transposition, Arpeggiator und ADSR-Velocity für Synth & DAW.',
            svg: SVG_BY_MODE.audiomidi,
            steps: [
                'Starte oben <strong>🎤 Mikrofon starten</strong> (oder klicke <strong>🎹 Test-Ton (C3)</strong>) und verschiebe Töne halbtonweise bis <strong>±2 Oktaven</strong>.',
                'Nutze den <strong>🔁 Arpeggiator</strong> (BPM, Notenwert, Schritte, Schrittgröße &amp; Tonart) für musikalische Patterns.',
                'Regle mit <strong>📈 ADSR (Attack, Decay, Sustain, Release)</strong> den Verlauf der MIDI-Velocity und nutze <strong>🔇 Panic</strong> gegen Notenhänger.'
            ]
        },
        notenflug: {
            title: '🎮 Noten-Flug – Tonhöhen-Spiel',
            subtitle: 'Steuere deine Note per Tonhöhe (oder Touch) durch die Lücken!',
            svg: SVG_BY_MODE.notenflug,
            steps: [
                'Wähle Song &amp; Bühne und starte das <strong>🎤 Mikrofon</strong> (oder <strong>👆 Touch/Maus</strong>) – deine Tonhöhe hebt die Note, bei Stille sinkt sie langsam ab.',
                'Details wie Abprall-Schutz, Griffbrett-Hilfe und Tempo-Stufen erklären wir automatisch per kurzer Pause, sobald sie im Spiel zum ersten Mal passieren.'
            ]
        },
        akkordninja: {
            title: '⚔️ Akkord-Ninja – Akkorde treffen',
            subtitle: 'Triff die 3 schwebenden Akkordnoten rechtzeitig auf dem Griffbrett!',
            svg: SVG_BY_MODE.notenflug,
            steps: [
                'Spiele die angezeigten Töne auf deinem Instrument (oder tippe/wische zum Testen per <strong>👆 Touch/Maus</strong>), bevor sie herabfallen.',
                'Bonus-Zeit, Kombo &amp; Herz-Heilung erklären wir dir beim ersten Vorkommen kurz direkt im Spiel.'
            ]
        },
        froschleiter: {
            title: '🐸 Frosch-Leiter – Fingerbrett-Übung',
            subtitle: 'Füttere den Frosch 2 Minuten lang per Zunge mit Fliegen!',
            svg: SVG_BY_MODE.notenflug,
            steps: [
                'Die Sprossen zeigen deine Saiten – spiele den Ton der Fliege und halte ihn kurz, bis die Zunge zuschnappt.',
                'Wie Zungenlänge und Frosch-Anzeige reagieren, wird dir beim ersten Ereignis direkt im Spiel erklärt.'
            ]
        }
    };
    return baseMap[mode] || baseMap.position;
}

export function getBeginnerGuideText(mode, { isMicRunning = false, isRecording = false, melodyTarget = null, role = 'student', deviceMode = 'desktop' } = {}) {
    if (deviceMode === 'mobile' && !Array.of('tuner', 'position', 'melody').includes(mode)) {
        return '<strong>📱 Hinweis:</strong> Dieser Modus ist für <strong>größere Displays (iPad / PC)</strong> optimiert, bleibt aber auch auf dem Handy voll nutzbar.';
    }
    if (deviceMode === 'mobile') {
        if (mode === 'tuner') {
            return isMicRunning
                ? '<strong>📱 Handy-Tuner:</strong> Spiele eine Saite an – grün mit <strong>✓</strong> bedeutet sauber gestimmt.'
                : '<strong>📱 Handy-Tuner:</strong> Saite antippen für Referenzton oder in der Symbolleiste <strong>🎤 Mikrofon starten</strong>.';
        }
        if (mode === 'position') {
            return isMicRunning
                ? '<strong>📱 Handy-Intonation:</strong> Achte auf Note, <strong>◀ / ▶</strong> und das Griffbrett bis es <strong>grün</strong> wird.'
                : '<strong>📱 Handy-Intonation:</strong> Starte <strong>🎤 Mikrofon</strong> und wähle oben deine Lage oder Tonleiter.';
        }
        if (mode === 'melody') {
            if (!isMicRunning) {
                return '<strong>📱 Handy-Melodie:</strong> Über <strong>🎹 Melodie anhören</strong> vorhören, dann <strong>🎤 Mikrofon</strong> starten.';
            }
            return melodyTarget
                ? `<strong>📱 Jetzt spielen:</strong> Greife <strong>${melodyTarget}</strong> (orange markiert), bis der Ton grün bestätigt wird.`
                : '<strong>📱 Bereit:</strong> Spiele die orange markierte Note sauber – am Ende siehst du deinen Score.';
        }
    }
    if (mode === 'audiomidi') {
        return isMicRunning
            ? '<strong>Audio → MIDI aktiv:</strong> Spiele einzelne Töne – Halbton-Shift (±2 Okt.), Arpeggiator &amp; ADSR-Velocity greifen sofort.'
            : '<strong>Start:</strong> Tippe auf <strong>🎤 Mikrofon starten</strong> (oder teste direkt mit <strong>🎹 Test-Ton (C3)</strong>) und stelle Shift, Arpeggiator &amp; ADSR ein.';
    }
    if (mode === 'position') {
        if (role === 'songwriter') {
            return isMicRunning
                ? '<strong>Groove &amp; Live-Pitch:</strong> Teste deinen Riff zum Metronom/Drumkit – wechsle über <strong>🎯 Modus → ⏺ Aufnahme</strong> für Takes.'
                : '<strong>Songwriter:</strong> Öffne oben <strong>⏱ Metronom</strong> für <strong>🥁 Drums</strong> (Rock/Pop/Jazz/Blues) und starte <strong>🎤 Mikrofon</strong>.';
        }
        return isMicRunning
            ? '<strong>Schritt 2:</strong> Spiele langsame Töne – halte den Finger, bis Punkt und Zeitlinie <strong>grün</strong> leuchten.'
            : '<strong>Schritt 1:</strong> Tippe auf <strong>🎤 Mikrofon starten</strong>, spiele <strong>C-Dur</strong> oder wähle oben unter <strong>🎯 Modus</strong> deinen Modus.';
    }
    if (mode === 'tuner') {
        return isMicRunning
            ? '<strong>Stimmen:</strong> Spiele jede leere Saite einzeln an – drehe sanft, bis jede Karte den grünen <strong>✓ Haken</strong> zeigt.'
            : '<strong>Stimmen:</strong> Tippe auf eine Saiten-Karte zum Vorhören oder starte oben <strong>🎤 Mikrofon starten</strong> zum Stimmen.';
    }
    if (mode === 'melody') {
        if (!isMicRunning) {
            return '<strong>Los geht’s:</strong> Höre zuerst mit <strong>🎹 Melodie anhören</strong> rein, dann starte <strong>🎤 Mikrofon</strong> und spiele den orangenen Ton.';
        }
        return melodyTarget
            ? `<strong>Jetzt spielen:</strong> Greife <strong>${melodyTarget}</strong> (orange markiert), bis der Ton grün bestätigt wird.`
            : '<strong>Bereit:</strong> Spiele die orange markierte Note sauber – am Ende siehst du deine Punktzahl (0–100).';
    }
    if (mode === 'record') {
        if (role === 'teacher') {
            return isRecording
                ? '<strong>Lektion wird aufgenommen:</strong> Nach dem Stoppen kannst du die Übung per <strong>💾 Speichern</strong> direkt in den Lehrplan eines Schülers legen.'
                : '<strong>Lehrer-Aufnahme:</strong> Spiele eine Übung für deinen Schüler ein und speichere sie danach direkt in dessen <strong>Lehrplan</strong>.';
        }
        return isRecording
            ? '<strong>Aufnahme läuft:</strong> Spiele ruhig im Takt – tippe auf <strong>⏹ Aufnahme stoppen</strong> (oder stoppe mit 2 Takten Stille).'
            : '<strong>Aufnehmen:</strong> Tippe auf <strong>⏺ Aufnahme starten</strong>, um dein Spiel aufzuzeichnen.';
    }
    if (mode === 'editor') {
        if (role === 'teacher') {
            return '<strong>Lehrer-Editor:</strong> Prüfe Abgaben (<strong>Score</strong> &amp; <strong>🔊 Audio</strong>) oder erstelle mit <strong>✏️ Stift</strong> bzw. <strong>⏺ Aufnahme</strong> (live) neue Übungen.';
        }
        if (role === 'songwriter') {
            return '<strong>4-Spur-Studio:</strong> Ergänze bis zu 4 Spuren (<strong>Bass</strong>, <strong>Gesang</strong>, <strong>Klavier</strong>), spiele Noten per <strong>✏️ Stift</strong> oder <strong>⏺ Aufnahme</strong> ein und exportiere über <strong>⚡ Blatt / Export…</strong>.';
        }
        return '<strong>Noten eingeben &amp; bearbeiten:</strong> Wähle im Werkzeug-Dropdown <strong>✏️ Stift</strong> / <strong>⏸ Pause</strong> oder nutze <strong>⏺ Aufnahme</strong> für eine Live-Aufnahme.';
    }
    if (mode === 'teacher') {
        return '<strong>Lehrer-Bereich (👤 User):</strong> Verwalte Schüler, öffne ihren <strong>📋 Lehrplan &amp; Fortschritt</strong>, erstelle Übungen oder prüfe <strong>📥 .zip-Abgaben</strong>.';
    }
    if (mode === 'progress') {
        return role === 'teacher'
            ? '<strong>Fortschrittsübersicht (👤 User):</strong> Prüfe den <strong>📋 Lehrplan</strong> und die Punktzahlen oder wechsle über <strong>👤 User</strong> das Schüler-Profil.'
            : '<strong>Fortschrittsübersicht (👤 User):</strong> Erledige offene Aufgaben aus deinem <strong>📋 Lehrplan</strong> und steigere deine Punktzahlen.';
    }
    if (mode === 'notenflug') {
        return '<strong>🎮 Noten-Flug:</strong> Steuere deine Note per Tonhöhe durch die Lücken – jedes saubere Tor heilt um 1 Stufe, 4 Treffer führen zum Absturz.';
    }
    if (mode === 'akkordninja') {
        return '<strong>⚔️ Akkord-Ninja:</strong> Spiele die 3 auf dem Notenblatt schwebenden Akkordtöne rechtzeitig, bevor sie herabfallen.';
    }
    if (mode === 'froschleiter') {
        return '<strong>🐸 Frosch-Leiter:</strong> Spiele die Töne der schwebenden Fliegen auf dem Fingerbrett und halte den Ton kurz, damit der Frosch sie fängt!';
    }
    return '';
}

export const GAME_EVENT_TIPS = {
    katzen_pickup: {
        icon: '🐱',
        title: 'Kätzchen aufheben & Finger liegen lassen!',
        body: 'Triff den maunzenden Ton sauber! Jedes aufgehobene Kätzchen bleibt im Maul der Katzenmama – lass deine Greiffinger dabei ruhig auf dem Griffbrett liegen.'
    },
    katzen_dropoff: {
        icon: '🏡',
        title: 'Sicher absetzen (rückwärts)!',
        body: 'Alle Kätzchen sind über den Hof gehüpft! Jetzt setzt du sie rückwärts (z. B. 4 → 3 → 1) wieder ab.'
    },
    katzen_opinion: {
        icon: '❓',
        title: 'Meinungswechsel!',
        body: 'Überraschung: Die Katzen-Familie hat es sich anders überlegt und marschiert sofort auf derselben Saite wieder zurück!'
    },
    bogentaucher_dive: {
        icon: '🏊‍♂️',
        title: 'Abgetaucht! Bogen ruhig halten',
        body: 'Solange dein Ton sauber und stabil klingt, schwebt der Schwimmer unter Wasser und die Stoppuhr läuft. Sinkt der Pegel, läuft er rot an!'
    },
    bogentaucher_gluck: {
        icon: '💧',
        title: 'Gluck! Bogen-Wackler erkannt',
        body: 'Bei Kratzen oder kurzem Aussetzer schluckt die Figur Wasser. Nach 3-mal Wasserschlucken taucht sie vorzeitig auf!'
    },
    bogentaucher_podium: {
        icon: '📸',
        title: 'Siegerehrung & Erinnerungsfoto!',
        body: 'Alle 4 Saiten geschafft! Die Top 3 stehen auf dem Treppchen, während Platz 4 am Holz-Fotoapparat das Erinnerungsfoto schießt.'
    },
    museum_spotlight: {
        icon: '🔦',
        title: 'Decken-Spot aktiviert!',
        body: 'Du hast den Ton sauber gehalten (±12 Cent)! Der Decken-Spot leuchtet 1,5 Sekunden lang das Exponat aus. Steht der Dieb dort, wird er sofort geschnappt!'
    },
    museum_shortcircuit: {
        icon: '⚡',
        title: 'Anti-Slide-Kurzschluss!',
        body: 'Du bist zu schnell über 3 benachbarte Tasten geglitten! Das Pult hat einen Kurzschluss ausgelöst – der Dieb erschrickt und flieht an ein neues Exponat.'
    },
    museum_arrest: {
        icon: '🚓',
        title: 'Dieb geschnappt!',
        body: 'Volltreffer! Der Comic-Polizist flitzt durch den Gang und nimmt den Dieb fest (+1 Punkt). Gleich ertönt der nächste Alarm-Ton!'
    },
    nf_first_gate: {
        icon: '🎯',
        title: 'Erste Tor-Lücke · Flughöhe steuern',
        body: 'Spiele den angezeigten Zielton (alternativ per Touch/Maus steuern). Deine Note fliegt direkt auf diese Höhe – bei Stille sinkt sie langsam ab. Die Pfeile ▲ / ▼ und die Leiste unten zeigen dir jederzeit, in welche Richtung es geht!'
    },
    nf_first_bounce: {
        icon: '🛡️',
        title: 'Abprall & Unverwundbarkeit',
        body: 'Keine Panik beim Zusammenstoß! Du prallst leicht zurück (1 Pflaster) und bist ab jetzt für alle weiteren Versuche an DIESEM Tor unverwundbar. Erst der 4. Treffer an verschiedenen Toren führt zum Absturz – jedes geschaffte Tor heilt 1 Stufe!'
    },
    nf_first_fret_help: {
        icon: '🎻',
        title: 'Automatische Griffbrett-Hilfe',
        body: 'Ab dem 3. Fehlversuch an einem Tor erscheint unten automatisch dein Griffbrett und markiert den genauen Griff. Schau kurz hin und triff die Saite sauber!'
    },
    nf_speed_up: {
        icon: '⚡',
        title: '3er-Serie & Tempo-Stufe!',
        body: '3 Tore in Folge ohne Fehler! Dein Publikum tanzt und du schaltest schnelleres Flugtempo frei (👟 → ⚡ → 🏎️ → 🦸).'
    },
    cn_first_chord: {
        icon: '⚔️',
        title: 'Schwebende Akkord-Noten',
        body: 'Triff die 3 angezeigten Töne des Akkords, bevor ihr Timer-Ring abläuft. Unten auf dem Griffbrett leuchten live alle passenden Positionen!'
    },
    cn_chord_cleared: {
        icon: '⏱️',
        title: 'Akkord komplett · Bonus-Zeit & Heilung',
        body: 'Klasse! Jeder Treffer schenkt den übrigen Tönen desselben Akkords Extra-Zeit – schaffst du alle 3 Noten, heilt das sogar 1 verlorenes Herz!'
    },
    fl_first_fly: {
        icon: '🐸',
        title: 'Zungen-Steuerung per Tonhöhe',
        body: 'Spiele den Ton der Fliege auf der markierten Saite und halte ihn kurz! Zu hoher Ton = Zunge schießt zu weit hinaus, zu tiefer Ton = Zunge bleibt zu kurz. Bei Stille fährt sie ein.'
    },
    fl_first_escape: {
        icon: '📉',
        title: 'Fliege entwischt · Bauch-Anzeige',
        body: 'Hoppla – entwischt eine Fliege, wird dein Frosch wieder etwas dünner. Jeder sichere Fang füttert ihn weiter nach oben!'
    }
};

export function pickTutorialExamples(mode, manifest = new Array()) {
    if (mode === 'tuning_intro') {
        return new Array();
    }
    if (mode === 'tuner') {
        return Array.of(
            { type: 'tone', midi: 57, label: '🔊 A-Saite (A3)', badge: 'Leersaite' },
            { type: 'tone', midi: 50, label: '🔊 D-Saite (D3)', badge: 'Leersaite' },
            { type: 'tone', midi: 43, label: '🔊 G-Saite (G2)', badge: 'Leersaite' }
        );
    }

    if (mode === 'audiomidi') {
        return Array.of(
            { type: 'midiInst', inst: 'organ', label: '⛪ Orgel live anspielen', badge: 'Interner Synth' },
            { type: 'midiInst', inst: 'piano', label: '🎹 Klavier live anspielen', badge: 'Interner Synth' },
            { type: 'midiInst', inst: 'choir', label: '🎶 Chor live anspielen', badge: 'Interner Synth' }
        );
    }

    if (mode === 'position') {
        const wanted = Array.of('Lagen', 'Tonleitern', 'Arpeggios');
        const picked = new Array();
        for (const cat of wanted) {
            const found = manifest.find(m => m.category === cat);
            if (found) {
                picked.push({
                    type: 'exercise',
                    path: found.path,
                    label: found.name,
                    badge: found.difficultyLabel || 'Einsteiger'
                });
            }
        }
        return picked.slice(0, 3);
    }

    const melodies = manifest
        .filter(m => m.mode === 'melody' && m.category !== 'Aufzeichnungen')
        .slice()
        .sort((a, b) => (a.difficultyScore || 50) - (b.difficultyScore || 50));

    const easy = melodies.filter(m => (m.difficulty || 1) === 1);
    const medium = melodies.filter(m => (m.difficulty || 2) === 2);
    const picked = new Array();

    const pickByName = (list, hint) => list.find(item => item.name.toLowerCase().includes(hint));
    const ex1 = pickByName(easy, 'largo') || pickByName(easy, 'allegretto') || easy[0];
    const ex2 = pickByName(melodies, 'ode an die freude') || pickByName(easy, 'weihnachtsmann') || easy[1] || melodies[1];
    const ex3 = pickByName(medium, 'kanon') || pickByName(melodies, 'entchen') || medium[0] || melodies[2];

    for (const item of Array.of(ex1, ex2, ex3)) {
        if (item && !picked.some(p => p.path === item.path)) {
            picked.push({
                type: mode === 'editor' ? 'editor' : 'exercise',
                path: item.path,
                label: item.name,
                badge: `${item.difficultyLabel || 'Einsteiger'} · ${item.bpm || 100} BPM · ${item.stringsUsed || 2} Saiten`
            });
        }
    }
    return picked.slice(0, 3);
}

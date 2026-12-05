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
    </svg>`
};

export function getTutorialForMode(mode, role = 'student', deviceMode = 'desktop', playedInstrument = 'cello') {
    if (mode === 'mobilemenu') {
        return {
            title: '☰ Handy-Menü: Alles klar sortiert',
            subtitle: 'Hier findest du Modi, Instrumenten-Wahl, Metronom und Einstellungen kompakt an einem Ort.',
            svg: SVG_BY_MODE.tuner,
            steps: [
                '<strong>1. Modus wählen:</strong> Wechsle zwischen den Modi – je nach gewähltem Instrument blendet das Menü unnötige Modi automatisch aus.',
                '<strong>2. Instrument wechseln:</strong> Wähle jederzeit zwischen <strong>🎻 Cello (Empfohlen)</strong>, <strong>🎸 Gitarre</strong> und <strong>🎹 Klavier</strong> – Melodie-Ansicht &amp; Tuner passen sich sofort an.',
                '<strong>3. Üben &amp; Setup:</strong> Unten findest du <strong>Metronom / Drums</strong>, die gepufferte Aufnahme, Profil-Wechsel, <strong>iPad/PC-Ansicht</strong> sowie Audio-Einstellungen &amp; Hilfe.'
            ]
        };
    }

    const tut = resolveTutorial(mode, role, deviceMode, playedInstrument);
    if (deviceMode === 'mobile' && !Array.of('tuner', 'position', 'melody').includes(mode)) {
        return {
            title: tut.title,
            subtitle: `📱 Hinweis: Dieser Modus ist für größere Displays (iPad / PC) optimiert – du kannst ihn aber auch auf dem Handy voll nutzen. (${tut.subtitle})`,
            svg: tut.svg,
            steps: tut.steps.concat('Über <strong>☰ Menü</strong> oben rechts wechselst du jederzeit Modus, Instrument, Metronom oder Display-Ansicht.')
        };
    }
    return tut;
}

function resolveTutorial(mode, role = 'student', deviceMode = 'desktop', playedInstrument = 'cello') {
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
                    'Starte oben <strong>🎤 Mikrofon starten</strong> und schlage/streiche jede Saite ruhig an, bis der Balken <strong>grün (✓)</strong> leuchtet.',
                    'Über <strong>☰ Menü</strong> oben rechts wechselst du zu Melodie, Instrumenten-Wahl oder Einstellungen.'
                ]
            };
        }
        if (mode === 'position') {
            return {
                title: '📱 Intonation (Handy-Ansicht)',
                subtitle: 'Kompaktes Live-Feedback mit Großanzeige & Griffbrett für kleine Bildschirme.',
                svg: SVG_BY_MODE.position,
                steps: [
                    'Tippe auf <strong>🎤 Mikrofon starten</strong> und wähle oben eine <strong>Lage oder Tonleiter</strong>.',
                    'Die große Anzeige zeigt dir <strong>Note + Cent</strong>, das Griffbrett deinen <strong>Fingerplatz</strong>.',
                    'Über <strong>☰ Menü</strong> oben rechts wechselst du Modus, Instrument, Metronom oder zur <strong>💻 iPad/PC-Ansicht</strong> (mit Zeitlinie &amp; Notenverlauf).'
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
                    'Wähle oben ein Stück und höre es bei Bedarf über <strong>🎹 Melodie anhören</strong> (oder <strong>🔊 Zielton</strong>) vor.',
                    'Starte <strong>🎤 Mikrofon</strong> und spiele die <strong>orange markierte Note</strong> nach, bis am Ende deine Punktzahl (0–100) erscheint.',
                    'Über <strong>☰ Menü</strong> oben rechts erreichst du Moduswechsel, Instrument-Auswahl, Metronom &amp; weitere Einstellungen.'
                ]
            };
        }
    }

    if (role === 'teacher') {
        if (mode === 'teacher') {
            return {
                title: '👩‍🏫 Lehrer-Bereich: Übungen, Abgaben & Schüler',
                subtitle: 'Alle Schüler, Lehrpläne, Fortschritte und ZIP-Abgaben an einem Ort.',
                svg: SVG_BY_MODE.teacher,
                steps: [
                    '<strong>Übung anlegen:</strong> Klicke auf <strong>➕ Übung im Editor anlegen</strong> oder <strong>⏺ Übung einspielen</strong>, setze Noten bzw. spiel die Passage vor und speichere sie per <strong>💾 Speichern</strong> direkt in einen <strong>Schüler-Lehrplan</strong>.',
                    '<strong>Abgaben (.zip) prüfen:</strong> Über <strong>📥 Schüler-Abgabe (.zip) importieren</strong> lädst du Schüler-Pakete (nur von vertrauten Personen!), speicherst den Fortschritt oder öffnest die Noten inkl. <strong>Score pro Note</strong> &amp; <strong>🔊 Audio</strong> im Editor.',
                    '<strong>Lehrplan &amp; Export:</strong> Auf jeder Schüler-Karte siehst du importierten/gespielten Fortschritt und springst mit <strong>📋 Zum Lehrplan &amp; Fortschritt</strong> direkt zur To-Do-Liste; über <strong>📤 Export</strong> sicherst du den Gesamtbericht.'
                ]
            };
        }
        if (mode === 'record') {
            return {
                title: '👩‍🏫 Lehrer-Workflow: Lektion direkt einspielen',
                subtitle: 'Spiele deinem Schüler eine Übung vor und lege sie direkt in seinen Lehrplan.',
                svg: SVG_BY_MODE.record,
                steps: [
                    'Stelle oben Tempo/Taktart ein (oder wähle einen <strong>🥁 Drums-Groove</strong> als Begleitung) und tippe auf <strong>⏺ Aufnahme starten</strong>.',
                    'Spiele die gewünschte Passage oder Tonleiter auf dem Cello ein und glätte Ausreißer bei Bedarf mit <strong>🧹 Auto-Bereinigen</strong>.',
                    'Tippe auf <strong>💾 In App speichern</strong>: Wähle im Speichern-Fenster das <strong>Schüler-Profil</strong>, setze eine <strong>Ziel-Punktzahl</strong> (z. B. 75 Pkt) und optional einen Übe-Hinweis – die Lektion landet sofort im <strong>Lehrplan (To-Do)</strong> des Schülers!'
                ]
            };
        }
        if (mode === 'editor') {
            return {
                title: '👩‍🏫 Lehrer-Workflow: Lektion im Editor erstellen',
                subtitle: 'Zeichne individuelle Übungen Note für Note oder spiele sie direkt live per Mikrofon ein.',
                svg: SVG_BY_MODE.editor,
                steps: [
                    'Nutze <strong>✏️ Stift</strong>, um eigene Notenfolgen einzuzeichnen, <strong>⏺ Aufnahme</strong> für direkte <strong>Live-Eingabe über das Mikrofon</strong> oder <strong>⬚ Auswahl + 📋 Kopieren / 📌 Einfügen</strong>.',
                    'Spiele die Lektion zur Kontrolle mit <strong>▶ Abspielen</strong> ab und exportiere bei Bedarf ein gedrucktes Arbeitsblatt über <strong>🖼 Notenblatt</strong>.',
                    'Tippe auf <strong>💾 Speichern</strong> und weise die Übung direkt einem <strong>Schüler-Lehrplan</strong> (inkl. Ziel-Punktzahl) zu.'
                ]
            };
        }
        if (mode === 'progress') {
            return {
                title: '👩‍🏫 Lehrer-Ansicht: Lehrplan & Schülerstand',
                subtitle: 'Kontrolliere erledigte Aufgaben (To-Dos) und Punktzahlen deiner Schüler.',
                svg: SVG_BY_MODE.progress,
                steps: [
                    'Wechsle oben über <strong>👤 Profil wechseln / Neu</strong> in das jeweilige Schüler-Profil.',
                    'Unter <strong>📋 Lehrplan (To-Do-Liste)</strong> siehst du sofort, welche deiner zugewiesenen Lektionen schon mit der Ziel-Punktzahl erledigt wurden (✅).',
                    'Über <strong>📥 Schüler-Abgabe importieren</strong> lädst du Abgaben (.zip inkl. Score, Noten &amp; Audio) von vertrauenswürdigen Schülern und öffnest sie mit Pitch-Farben im Editor.'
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
                    'Schalte oben im Metronom von <strong>⏱ Klick</strong> auf <strong>🥁 Drums</strong> und wähle aus je 3 <strong>Rock-, Pop-, Jazz- oder Blues-Grooves</strong>.',
                    'Spiele Basslines oder Melodien live über <strong>🎤 Mikrofon starten</strong> – die Zeitlinie unten zeigt Stabilität und Tonansatz in Echtzeit.',
                    'Wechsle danach in <strong>⏺ Aufnahme</strong>, <strong>✏️ Editor</strong> oder <strong>🎛 Audio→MIDI</strong>, um Parts festzuhalten, zu variieren und in deine DAW zu senden!'
                ]
            };
        }
        if (mode === 'record') {
            return {
                title: '🎸 Songwriter-Studio: Parts einspielen (Audio + MIDI)',
                subtitle: 'Nimm Ideen zum Drumkit auf und exportiere Audio (.wav) + MIDI (.mid) für deine DAW.',
                svg: SVG_BY_MODE.record,
                steps: [
                    'Wähle deinen Wunsch-Groove (<strong>🥁 Drums</strong>) + BPM und starte mit <strong>⏺ Aufnahme starten</strong> (oder 4× Klatschen).',
                    'Während der Aufnahme zeichnet die App sowohl deine erkannten <strong>MIDI-Noten</strong> als auch dein rohes <strong>Audio</strong> parallel auf.',
                    'Exportiere fertige Takes direkt über <strong>⬇ .mid</strong> oder wechsle per Tab in <strong>✏️ Editor</strong>, um Variationen zu bauen – unter <strong>🔊 Anhören / ⚙️ Audio-Test</strong> kannst du zusätzlich jederzeit <strong>.wav</strong>-Audio für deine DAW herunterladen.'
                ]
            };
        }
        if (mode === 'editor') {
            return {
                title: '🎸 Songwriter-Studio: 4-Spur-Editor & DAW-Export',
                subtitle: 'Arrangiere bis zu 4 Spuren (Bass, Gesang, Klavier, Cello) per Stift oder Live-Aufnahme.',
                svg: SVG_BY_MODE.editor,
                steps: [
                    'Nutze oben im <strong>🎛 Mehrspur-Arranger</strong> die Tasten <strong>➕ Bass / ➕ Gesang / ➕ Klavier</strong> (bis <strong>4 Spuren</strong>), um Begleit- und Melodiespuren auf unserem Software-Synth parallel abzuspielen.',
                    'Gib Noten direkt per <strong>⏺ Aufnahme</strong> (<strong>Live-Aufnahme</strong> per Mikrofon/Cello auf der gewählten Spur) oder mit <strong>✏️ Stift</strong> ein und baue Variationen via <strong>⬚ Auswahl + 📋 Kopieren / 📌 Einfügen</strong>.',
                    'Exportiere alle aktiven Spuren als echte Mehrspur-MIDI-Datei über <strong>⬇ .mid</strong> direkt in deine DAW!'
                ]
            };
        }
        if (mode === 'audiomidi') {
            return {
                title: '🎛 Audio → MIDI Live (Für Instrument & DAW)',
                subtitle: 'Halbton-Transposition (±2 Okt.), Arpeggiator & ADSR-Velocity direkt aus dem Cello!',
                svg: SVG_BY_MODE.audiomidi,
                steps: [
                    'Starte oben links <strong>🎤 Mikrofon starten</strong> (oder teste direkt über <strong>🎹 Test-Ton (C3)</strong>) und stelle den <strong>Halbton-Shift (±24 Halbtöne / ±2 Oktaven)</strong> ein.',
                    'Schalte bei Bedarf den <strong>🔁 Arpeggiator</strong> (inkl. <strong>BPM</strong>, <strong>Notenwert</strong>, <strong>Schrittanzahl</strong>, <strong>Schrittgröße</strong> und <strong>Tonart</strong>) für rhythmische Patterns ein.',
                    'Forme den zeitlichen Velocity-Verlauf (<em>Attack, Decay, Sustain, Release</em>) in der <strong>📈 ADSR-Sektion</strong> und sende alles ans interne Instrument oder per Web MIDI an deine DAW.'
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
                'Tippe oben links auf <strong>🎤 Mikrofon starten</strong> (der grüne Balken zeigt sofort an, ob Ton ankommt).',
                'Spiele eine Note deiner gewählten Lage oder Tonleiter und achte auf <strong>◀ (zu hoch)</strong> / <strong>▶ (zu tief)</strong>.',
                'Darunter zeigt dir die <strong>📈 Tonhöhe-über-Zeit-Linie</strong>, ob dein Ton ruhig in der <strong>grünen Zone</strong> bleibt.'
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
                'Starte das Mikrofon und streiche bzw. zupfe die leere Saite gleichmäßig an.',
                'Stimme nach, bis der Balken mittig <strong>grün</strong> wird und ein grüner <strong>✓ Haken</strong> erscheint.'
            ]
        },
        melody: {
            title: '🎵 Melodie-Modus – Lieder nach Schwierigkeit üben',
            subtitle: 'Folge dem orange leuchtenden Zielton – mit Punktzahl (0–100) & Gehör-Challenge!',
            svg: SVG_BY_MODE.melody,
            steps: [
                'Wähle ein Stück (<strong>🟢 Einsteiger</strong> bis <strong>🔴 Fortgeschritten</strong>) oder eines aus deinem <strong>📋 Lehrplan</strong>.',
                'Hör dir das Stück zuerst mit <strong>🎹 Melodie anhören</strong> an und spiele dann die <strong>orange markierte Note</strong> nach (optional mit <strong>👂 Nach Gehör</strong> ab Lauf 3).',
                'Nach dem Durchlauf kannst du dein Ergebnis samt Noten-Bewertung &amp; Audio über <strong>📤 An Lehrer senden</strong> (Teilen-Menü / Download) direkt abschicken.'
            ]
        },
        record: {
            title: '⏺ Aufnahme-Modus – Eigene Melodien festhalten',
            subtitle: 'Spiele dein eigenes Stück ein und speichere es als Übung oder MIDI.',
            svg: SVG_BY_MODE.record,
            steps: [
                'Tippe auf <strong>⏺ Aufnahme starten</strong> (oder klatsche 4× mit den Händen für freihändigen Start).',
                'Spiele dein Cello – Noten & Mikrofonspur werden gleichzeitig aufgezeichnet (gern auch zum <strong>🥁 Drums-Groove</strong>!).',
                'Mit <strong>🧹 Auto-Bereinigen</strong> glättest du Ausreißer und speicherst direkt in deine Bibliothek.'
            ]
        },
        editor: {
            title: '✏️ Notenblatt-Editor – Zeichnen, Live aufnehmen & Exportieren',
            subtitle: 'Zeichne neue Noten, spiele Ideen live über ⏺ Aufnahme ein und exportiere PDF/PNG oder MIDI.',
            svg: SVG_BY_MODE.editor,
            steps: [
                'Nutze <strong>👆 Bearbeiten</strong> zum Verschieben, <strong>✏️ Stift</strong> zum Einzeichnen neuer Noten, <strong>🧽 Radierer</strong> zum Löschen – oder tippe auf <strong>⏺ Aufnahme</strong>, um Noten direkt als <strong>Live-Aufnahme über das Mikrofon</strong> einzugeben.',
                'Ziehe mit <strong>⬚ Auswahl</strong> einen Rahmen um mehrere Noten und nutze <strong>📋 Kopieren / 📌 Einfügen</strong>.',
                'Speichere per <strong>💾 Speichern</strong> in die App (auch für Schüler-Lehrpläne) oder exportiere als <strong>⬇ .mid</strong> / <strong>🖼 Notenblatt</strong>.'
            ]
        },
        progress: {
            title: '📊 Dein Fortschritt & Lehrplan (To-Do)',
            subtitle: 'Erledige Aufgaben deines Lehrers und steigere deine Punktzahlen (0–100 Pkt.).',
            svg: SVG_BY_MODE.progress,
            steps: [
                'Oben siehst du im <strong>📋 Lehrplan</strong> alle Übungen, die dein Lehrer für dich gespeichert hat – inkl. Ziel-Punktzahl.',
                'Sobald du ein Stück im Melodie-Modus mit genug Punkten abschließt, wird es automatisch als <strong>✅ Erledigt</strong> markiert (und kann über <strong>📤 An Lehrer senden</strong> als .zip geteilt werden).',
                'Lehrer können empfangene Abgaben hier über <strong>📥 Schüler-Abgabe importieren</strong> (nur von vertrauenswürdigen Personen!) direkt auswerten und anhören.'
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
                ? '<strong>📱 Handy-Tuner:</strong> Streiche C, G, D oder A an – grün mit <strong>✓</strong> bedeutet gestimmt.'
                : '<strong>📱 Handy-Tuner:</strong> Saite antippen für Referenzton oder oben <strong>🎤 Mikrofon</strong> starten.';
        }
        if (mode === 'position') {
            return isMicRunning
                ? '<strong>📱 Handy-Intonation:</strong> Achte auf Note, <strong>◀ / ▶</strong> und das Griffbrett bis es <strong>grün</strong> wird.'
                : '<strong>📱 Handy-Intonation:</strong> Starte <strong>🎤 Mikrofon</strong> und wähle oben deine Lage/Tonleiter.';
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
                ? '<strong>Groove & Live-Pitch:</strong> Teste deinen Riff zum Metronom/Drumkit – wechsle für Takes in <strong>⏺ Aufnahme</strong>.'
                : '<strong>Songwriter:</strong> Wähle im Metronom optional <strong>🥁 Drums</strong> (Rock/Pop/Jazz/Blues) und starte <strong>🎤 Mikrofon</strong>.';
        }
        return isMicRunning
            ? '<strong>Schritt 2:</strong> Spiele langsame Töne – halte den Finger, bis Punkt und Zeitlinie <strong>grün</strong> leuchten.'
            : '<strong>Schritt 1:</strong> Tippe oben links auf <strong>🎤 Mikrofon starten</strong>, wähle eine Lage/Tonleiter und spiele einen Ton.';
    }
    if (mode === 'tuner') {
        return isMicRunning
            ? '<strong>Stimmen:</strong> Streiche C, G, D oder A einzeln – drehe sanft, bis jede Karte den grünen <strong>✓ Haken</strong> zeigt.'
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
                ? '<strong>Lektion wird aufgenommen:</strong> Nach dem Stoppen kannst du die Übung per <strong>💾 In App speichern</strong> direkt in den Lehrplan eines Schülers legen.'
                : '<strong>Lehrer-Aufnahme:</strong> Spiele eine Übung für deinen Schüler ein und speichere sie danach direkt in dessen <strong>Lehrplan</strong>.';
        }
        return isRecording
            ? '<strong>Aufnahme läuft:</strong> Spiele ruhig im Takt – tippe auf <strong>⏹ Aufnahme stoppen</strong> (oder stoppe mit 2 Takten Stille).'
            : '<strong>Aufnehmen:</strong> Tippe auf <strong>⏺ Aufnahme starten</strong> (oder klatsche 4×), um dein Spiel aufzuzeichnen.';
    }
    if (mode === 'editor') {
        if (role === 'teacher') {
            return '<strong>Lehrer-Editor:</strong> Prüfe Abgaben (<strong>Score</strong> &amp; <strong>🔊 Audio</strong>) oder erstelle mit <strong>✏️ Stift</strong> bzw. <strong>⏺ Aufnahme</strong> (live) neue Übungen.';
        }
        if (role === 'songwriter') {
            return '<strong>4-Spur-Studio:</strong> Ergänze bis zu 4 Spuren (<strong>Bass</strong>, <strong>Gesang</strong>, <strong>Klavier</strong>), spiele Noten per <strong>✏️ Stift</strong> oder <strong>⏺ Aufnahme</strong> (live) ein und exportiere <strong>⬇ .mid</strong>.';
        }
        return '<strong>Noten eingeben &amp; bearbeiten:</strong> Zeichne mit <strong>✏️ Stift</strong> oder nutze unten <strong>⏺ Aufnahme</strong> für eine Live-Mikrofonaufnahme – Export per <strong>🖼 Notenblatt</strong>.';
    }
    if (mode === 'teacher') {
        return '<strong>Lehrer-Bereich:</strong> Verwalte Schüler, öffne ihren <strong>📋 Lehrplan &amp; Fortschritt</strong>, erstelle neue Übungen oder importiere <strong>📥 .zip-Abgaben</strong>.';
    }
    if (mode === 'progress') {
        return role === 'teacher'
            ? '<strong>Lehrer-Überblick:</strong> Prüfe den <strong>📋 Lehrplan</strong> und die Punktzahlen des gewählten Profils oder wechsle oben das Schüler-Profil.'
            : '<strong>Dein Übestand:</strong> Erledige offene Aufgaben aus deinem <strong>📋 Lehrplan</strong> und verbessere deine Punktzahlen.';
    }
    return '';
}

export function pickTutorialExamples(mode, manifest = new Array()) {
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

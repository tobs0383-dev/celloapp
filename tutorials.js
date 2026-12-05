export const MODE_TUTORIALS = {
    position: {
        title: '🎯 Intonations-Modus – Dein Live-Feedback',
        subtitle: 'Ideal zum Einsteigen und für saubere Finger-Abstände auf dem Cello.',
        steps: [
            'Tippe oben links auf <strong>🎤 Mikrofon starten</strong> (der grüne Balken zeigt sofort an, ob Ton ankommt).',
            'Spiele eine Note deiner gewählten Lage oder Tonleiter und achte auf <strong>◀ (zu hoch)</strong> / <strong>▶ (zu tief)</strong>.',
            'Darunter zeigt dir die neue <strong>📈 Tonhöhe-über-Zeit-Linie</strong>, ob dein Ton ruhig in der <strong>grünen Zone</strong> bleibt oder beim Vibrato/Lagenwechsel schwankt.'
        ],
        svg: `<svg viewBox="0 0 420 130" class="tutorial-svg" aria-hidden="true">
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
        </svg>`
    },
    tuner: {
        title: '🎚 Stimmgerät – Alle 4 Cello-Saiten',
        subtitle: 'Stimme C2, G2, D3 und A3 vor jeder Übung entspannt durch.',
        steps: [
            'Tippe eine der <strong>4 Saitenkarten (C, G, D, A)</strong> an, um den Referenzton vorzuhören.',
            'Starte das Mikrofon und streiche die leere Saite gleichmäßig an.',
            'Drehe Wirbel/Feinstimmer, bis der Balken mittig <strong>grün</strong> wird und ein grüner <strong>✓ Haken</strong> erscheint.'
        ],
        svg: `<svg viewBox="0 0 420 120" class="tutorial-svg" aria-hidden="true">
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
        </svg>`
    },
    melody: {
        title: '🎵 Melodie-Modus – Lieder nach Schwierigkeit üben',
        subtitle: 'Folge dem orange leuchtenden Zielton – am Ende gibt es Punkte (0–100) & Feedback!',
        steps: [
            'Wähle rechts oben ein Stück (<strong>🟢 Einsteiger</strong> bis <strong>🔴 Fortgeschritten</strong>) oder klicke unten direkt eines der Beispiele an.',
            'Hör dir das Stück zuerst mit <strong>🎹 Melodie anhören</strong> an oder prüfe den nächsten Ton per <strong>🔊 Zielton</strong>.',
            'Spiele dann den <strong>orange markierten Ton</strong> sauber nach. Mit <strong>🔁 Loop A–B</strong> übst du schwere Takte gezielt in Schleife.'
        ],
        svg: `<svg viewBox="0 0 420 120" class="tutorial-svg" aria-hidden="true">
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
        </svg>`
    },
    record: {
        title: '⏺ Aufnahme-Modus – Eigene Melodien festhalten',
        subtitle: 'Spiele dein eigenes Stück ein und speichere es als Übung oder MIDI.',
        steps: [
            'Tippe auf <strong>⏺ Aufnahme starten</strong> (oder klatsche 4× mit den Händen, um freihändig mit Einzähltakt zu starten).',
            'Spiele dein Cello – Noten & Mikrofonspur werden gleichzeitig aufgezeichnet.',
            'Mit <strong>🧹 Auto-Bereinigen</strong> glättest du Ausreißer und übernimmst die Noten direkt in den <strong>✏️ Editor</strong> oder speicherst sie als eigene Übung.'
        ],
        svg: `<svg viewBox="0 0 420 115" class="tutorial-svg" aria-hidden="true">
            <rect x="6" y="6" width="408" height="103" rx="12" fill="#121417" stroke="#2d333b"/>
            <rect x="22" y="28" width="110" height="58" rx="10" fill="#1e2229" stroke="#ef4444" stroke-width="2"/>
            <circle cx="44" cy="57" r="9" fill="#ef4444"/>
            <text x="90" y="61" text-anchor="middle" fill="#f0f2f5" font-size="12" font-weight="700">Aufnahme</text>
            <text x="154" y="62" fill="#8b949e" font-size="18">→</text>
            <rect x="180" y="28" width="105" height="58" rx="10" fill="#1e2229" stroke="#3b82f6"/>
            <text x="232" y="54" text-anchor="middle" fill="#f0f2f5" font-size="12" font-weight="700">♪ ♫ ♩</text>
            <text x="232" y="72" text-anchor="middle" fill="#8b949e" font-size="10">Noten erkannt</text>
            <text x="303" y="62" fill="#8b949e" font-size="18">→</text>
            <rect x="328" y="28" width="74" height="58" rx="10" fill="#1e2229" stroke="#10b981"/>
            <text x="365" y="54" text-anchor="middle" fill="#10b981" font-size="12" font-weight="700">💾</text>
            <text x="365" y="72" text-anchor="middle" fill="#f0f2f5" font-size="10">Speichern</text>
        </svg>`
    },
    editor: {
        title: '✏️ Notenblatt-Editor – Korrigieren & Exportieren',
        subtitle: 'Bearbeite deine Aufnahme per Maus oder Finger und exportiere sie.',
        steps: [
            'Tippe eine Note an, um sie auszuwählen (deine letzte Aufnahme wird automatisch geladen, oder nutze <strong>📂 Aufnahme laden…</strong>).',
            'Ziehe die Note <strong>hoch/runter</strong> für die Tonhöhe oder <strong>links/rechts</strong> für die Reihenfolge – Tippen auf <strong>×</strong> löscht sie.',
            'Mit <strong>🖼 Notenblatt</strong> speicherst du ein druckfertiges weißes Notenblatt (<code>.png</code>), mit <strong>⬇ .mid</strong> eine MIDI-Datei.'
        ],
        svg: `<svg viewBox="0 0 420 115" class="tutorial-svg" aria-hidden="true">
            <rect x="6" y="6" width="408" height="103" rx="12" fill="#f8fafc" stroke="#cbd5e1"/>
            <line x1="24" y1="38" x2="396" y2="38" stroke="#94a3b8"/>
            <line x1="24" y1="52" x2="396" y2="52" stroke="#94a3b8"/>
            <line x1="24" y1="66" x2="396" y2="66" stroke="#94a3b8"/>
            <circle cx="95" cy="66" r="8" fill="#10b981"/>
            <circle cx="185" cy="52" r="10" fill="#3b82f6" stroke="#1d4ed8" stroke-width="2"/>
            <text x="185" y="30" text-anchor="middle" fill="#1d4ed8" font-size="10" font-weight="700">↕ Ziehen</text>
            <circle cx="275" cy="38" r="8" fill="#f59e0b"/>
            <rect x="322" y="75" width="76" height="24" rx="6" fill="#2563eb"/>
            <text x="360" y="91" text-anchor="middle" fill="#fff" font-size="10" font-weight="700">🖼 PNG / MID</text>
        </svg>`
    },
    progress: {
        title: '📊 Dein Fortschritt & Profil-Übersicht',
        subtitle: 'Für Schüler und Lehrer: Punkte je Stück, beste Durchläufe und nächste Tipps.',
        steps: [
            'Jeder beendete Durchlauf im Melodie-Modus bekommt eine <strong>Punktzahl (0–100 Pkt.)</strong> und Sterne.',
            'Alle Daten bleiben lokal für dein Profil (<strong>👤</strong>) – ideal, wenn mehrere Schüler am selben iPad üben.',
            'Klicke neben jedem Lied auf <strong>▶ Üben</strong>, um direkt loszulegen.'
        ],
        svg: `<svg viewBox="0 0 420 115" class="tutorial-svg" aria-hidden="true">
            <rect x="6" y="6" width="408" height="103" rx="12" fill="#121417" stroke="#2d333b"/>
            <rect x="20" y="20" width="115" height="74" rx="10" fill="#1e2229" stroke="#2d333b"/>
            <text x="77" y="48" text-anchor="middle" fill="#10b981" font-size="20" font-weight="800">88 Pkt</text>
            <text x="77" y="72" text-anchor="middle" fill="#8b949e" font-size="11">Ø Punktzahl</text>
            <rect x="150" y="20" width="250" height="74" rx="10" fill="#1e2229" stroke="#2d333b"/>
            <rect x="166" y="34" width="170" height="10" rx="5" fill="#10b981"/>
            <text x="378" y="43" text-anchor="end" fill="#f0f2f5" font-size="10">92 Pkt</text>
            <rect x="166" y="54" width="135" height="10" rx="5" fill="#3b82f6"/>
            <text x="378" y="63" text-anchor="end" fill="#f0f2f5" font-size="10">76 Pkt</text>
            <rect x="166" y="74" width="95" height="10" rx="5" fill="#f59e0b"/>
            <text x="378" y="83" text-anchor="end" fill="#f0f2f5" font-size="10">58 Pkt</text>
        </svg>`
    }
};

export function getBeginnerGuideText(mode, { isMicRunning = false, isRecording = false, melodyTarget = null } = {}) {
    if (mode === 'position') {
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
        return isRecording
            ? '<strong>Aufnahme läuft:</strong> Spiele ruhig im Takt – tippe auf <strong>⏹ Aufnahme stoppen</strong> (oder stoppe mit 2 Takten Stille).'
            : '<strong>Eigene Idee:</strong> Tippe auf <strong>⏺ Aufnahme starten</strong> (oder klatsche 4×), um dein Spiel aufzuzeichnen.';
    }
    if (mode === 'editor') {
        return '<strong>Noten bearbeiten:</strong> Note antippen → hoch/runter für Tonhöhe ziehen, links/rechts verschieben oder als <strong>🖼 Notenblatt</strong> exportieren.';
    }
    if (mode === 'progress') {
        return '<strong>Dein Übestand:</strong> Hier findest du deine Punktzahlen je Lied und passende Empfehlungen zum Weiterüben.';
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

    // Für melody / record / editor / progress: 3 ausgewogene Einstiegs-/Steigerungs-Songs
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

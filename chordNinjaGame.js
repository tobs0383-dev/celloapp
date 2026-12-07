import {
    getNoteFlightTheme,
    drawThemeBackdrop,
    drawThemeFrame,
    roundRectPath
} from './noteFlightThemes.js';

/**
 * Kuratierte Cello-Akkord-Programme für „⚔️ Akkord-Ninja“ (1. Lage bis gestreckt, inkl. tiefer C-/G-Saiten).
 */
export const CHORD_NINJA_SETS = {
    dur_grund: {
        id: 'dur_grund',
        label: '🎻 Dur-Dreiklänge (1. Lage)',
        chords: [
            { name: 'C-Dur', midis: [48, 52, 55] }, // C3 - E3 - G3
            { name: 'G-Dur', midis: [43, 47, 50] }, // G2 - B2 - D3
            { name: 'D-Dur', midis: [50, 54, 57] }, // D3 - F#3 - A3
            { name: 'F-Dur', midis: [41, 45, 48] }, // F2 - A2 - C3
            { name: 'A-Dur', midis: [45, 49, 52] }  // A2 - C#3 - E3
        ]
    },
    moll_grund: {
        id: 'moll_grund',
        label: '🌙 Moll-Dreiklänge (1. Lage)',
        chords: [
            { name: 'A-Moll', midis: [45, 48, 52] }, // A2 - C3 - E3
            { name: 'D-Moll', midis: [50, 53, 57] }, // D3 - F3 - A3
            { name: 'E-Moll', midis: [52, 55, 59] }, // E3 - G3 - B3
            { name: 'G-Moll', midis: [43, 46, 50] }, // G2 - Bb2 - D3
            { name: 'C-Moll', midis: [48, 51, 55] }  // C3 - Eb3 - G3
        ]
    },
    kadenz_cello: {
        id: 'kadenz_cello',
        label: '🎼 Cello-Kadenz (C · F · G · Am)',
        chords: [
            { name: 'C-Dur', midis: [48, 52, 55] },
            { name: 'F-Dur', midis: [41, 45, 48] },
            { name: 'G-Dur', midis: [43, 47, 50] },
            { name: 'A-Moll', midis: [45, 48, 52] },
            { name: 'D-Moll', midis: [50, 53, 57] },
            { name: 'G-Dur', midis: [43, 47, 50] }
        ]
    },
    tiefe_saiten: {
        id: 'tiefe_saiten',
        label: '🎻 Tiefe Saiten (C2 & G2 Fokus)',
        chords: [
            { name: 'C-Dur (tief)', midis: [36, 40, 43] }, // C2 - E2 - G2
            { name: 'G-Dur (tief)', midis: [43, 47, 50] }, // G2 - B2 - D3
            { name: 'D-Moll (tief)', midis: [38, 41, 45] }, // D2 - F2 - A2
            { name: 'F-Dur (tief)', midis: [41, 45, 48] }, // F2 - A2 - C3
            { name: 'C-Moll (tief)', midis: [36, 39, 43] }  // C2 - Eb2 - G2
        ]
    },
    alle_gemischt: {
        id: 'alle_gemischt',
        label: '🎲 Bunter Akkord-Mix (Dur & Moll)',
        shuffle: true,
        chords: [
            { name: 'C-Dur', midis: [48, 52, 55] },
            { name: 'A-Moll', midis: [45, 48, 52] },
            { name: 'G-Dur', midis: [43, 47, 50] },
            { name: 'D-Moll', midis: [50, 53, 57] },
            { name: 'F-Dur', midis: [41, 45, 48] },
            { name: 'E-Moll', midis: [52, 55, 59] },
            { name: 'D-Dur', midis: [50, 54, 57] },
            { name: 'G-Moll', midis: [43, 46, 50] }
        ]
    }
};

const FRUIT_PALETTES = Array.of(
    { fillTop: '#4ade80', fillBottom: '#15803d', splash: '#4ade80', stem: '#fef08a' }, // Apfelgrün
    { fillTop: '#fbbf24', fillBottom: '#d97706', splash: '#facc15', stem: '#fef3c7' }, // Mango-Gold
    { fillTop: '#fb7185', fillBottom: '#be123c', splash: '#f43f5e', stem: '#ffe4e6' }  // Himbeer-Pink
);

const SPEED_PRESETS = {
    relaxed: { label: 'Gemütlich', hoverMs: 7800, hitBonusMs: 1800 },
    normal: { label: 'Normal', hoverMs: 5600, hitBonusMs: 1400 },
    fast: { label: 'Ninja-Schnell', hoverMs: 3900, hitBonusMs: 1100 }
};

export class ChordNinjaGame {
    constructor(canvas, { fretUI = null, midiHandler = null, onNoteSlice = null, onChordComplete = null, onMiss = null, onGameOver = null, onEventTip = null } = {}) {
        this.canvas = canvas;
        this.ctx = canvas ? canvas.getContext('2d') : null;
        this.fretUI = fretUI;
        this.midiHandler = midiHandler;
        this.onNoteSlice = onNoteSlice;
        this.onChordComplete = onChordComplete;
        this.onMiss = onMiss;
        this.onGameOver = onGameOver;
        this.onEventTip = onEventTip;

        this.compactMobile = false;
        this.isPortrait = false;
        this.width = 1280;
        this.height = 720;
        this.theme = getNoteFlightTheme('classic');

        // Notenblatt-Geometrie oben/mitte
        this.staffTopY = 126;
        this.staffLineGap = 28;
        this.staffLeftX = 108;
        this.staffRightX = 1172;

        // Griffbrett-Geometrie unten (exakt wie Melodie-Modus)
        this.boardBox = { x: 88, y: 428, w: 1104, h: 254 };

        // Spielzustand
        this.setId = 'dur_grund';
        this.speedId = 'normal';
        this.orderMode = 'frei'; // 'frei' | 'aufsteigend'
        this.running = false;
        this.paused = false;
        this.pausedAtMs = 0;
        this.firstChordTipDone = false;
        this.rafId = null;
        this.lastFrameMs = 0;

        this.waveNumber = 0;
        this.chordCursor = 0;
        this.chordsCleared = 0;
        this.score = 0;
        this.combo = 0;
        this.bestCombo = 0;
        this.maxMisses = 4;
        this.misses = 0;

        this.activeChord = CHORD_NINJA_SETS.dur_grund.chords[0];
        this.flyingNotes = new Array();
        this.waveSettled = false;
        this.nextWaveAtMs = 0;

        // Effekte (Slash-Schweif, zerschnittene Notenhälften, Saft-Partikel, Griffbrett-Impulse)
        this.slashTrail = new Array();
        this.slashArcs = new Array();
        this.splitHalves = new Array();
        this.particles = new Array();
        this.floatingTexts = new Array();
        this.fretImpulses = new Array();
        this.bannerText = '';
        this.bannerUntilMs = 0;
        this.missFlashUntilMs = 0;

        // Live-Pitch & Haltedauer gegen Ausreißer
        this.livePitch = { midi: null, floatMidi: null, cents: 0, updatedAt: 0 };
        this.pitchHoldTargetId = null;
        this.pitchHoldFrames = 0;

        // Touch/Maus Teststeuerung
        this.pointerDown = false;
        this.activePointerId = null;
        this.bindPointerControls();
    }

    getMidiName(midi) {
        return this.midiHandler ? this.midiHandler.midiToNoteName(midi) : `M${midi}`;
    }

    getSetConfig(setId = this.setId) {
        return CHORD_NINJA_SETS[setId] || CHORD_NINJA_SETS.dur_grund;
    }

    getActiveChordMidis() {
        return this.activeChord?.midis ? [...this.activeChord.midis] : [48, 52, 55];
    }

    configure({ setId = null, speedId = null, orderMode = null } = {}) {
        if (setId && CHORD_NINJA_SETS[setId]) this.setId = setId;
        if (speedId && SPEED_PRESETS[speedId]) this.speedId = speedId;
        if (orderMode === 'frei' || orderMode === 'aufsteigend') this.orderMode = orderMode;
        if (!this.running) {
            this.render(performance.now());
        }
    }

    setViewportLayout({ compactMobile = false, isPortrait = false } = {}) {
        this.compactMobile = Boolean(compactMobile);
        this.isPortrait = Boolean(isPortrait);
        const targetW = this.compactMobile ? (this.isPortrait ? 720 : 960) : 1280;
        const targetH = this.compactMobile ? (this.isPortrait ? 920 : 540) : 720;
        if (this.width !== targetW || this.height !== targetH) {
            this.width = targetW;
            this.height = targetH;
            if (this.canvas) {
                this.canvas.width = targetW;
                this.canvas.height = targetH;
            }
        }
        if (this.compactMobile && this.isPortrait) {
            this.staffTopY = 122;
            this.staffLineGap = 31;
            this.staffLeftX = 38;
            this.staffRightX = 682;
            this.boardBox = { x: 24, y: 468, w: 672, h: 374 };
        } else if (this.compactMobile) {
            this.staffTopY = 90;
            this.staffLineGap = 21;
            this.staffLeftX = 54;
            this.staffRightX = 906;
            this.boardBox = { x: 42, y: 316, w: 876, h: 174 };
        } else {
            this.staffTopY = 126;
            this.staffLineGap = 28;
            this.staffLeftX = 108;
            this.staffRightX = 1172;
            this.boardBox = { x: 88, y: 428, w: 1104, h: 254 };
        }
        if (!this.running && this.ctx) {
            this.render(performance.now());
        }
    }

    setPaused(paused) {
        const next = Boolean(paused);
        if (next === this.paused) return;
        const now = performance.now();
        this.paused = next;
        if (next) {
            this.pausedAtMs = now;
        } else if (this.pausedAtMs > 0) {
            const delta = Math.max(0, now - this.pausedAtMs);
            this.pausedAtMs = 0;
            this.lastFrameMs = now;
            if (this.bannerUntilMs > 0) this.bannerUntilMs += delta;
            if (this.missFlashUntilMs > 0) this.missFlashUntilMs += delta;
            if (this.nextWaveAtMs > 0) this.nextWaveAtMs += delta;
            if (this.livePitch?.updatedAt > 0) this.livePitch.updatedAt += delta;
            for (const note of this.flyingNotes) {
                if (note.tossedAtMs > 0) note.tossedAtMs += delta;
                if (note.hoverStartMs > 0) note.hoverStartMs += delta;
                if (note.bonusFlashUntilMs > 0) note.bonusFlashUntilMs += delta;
            }
        }
    }

    mapClientToCanvas(clientX, clientY) {
        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return { x: this.width / 2, y: this.height / 2 };
        const canvasAspect = this.width / this.height;
        const rectAspect = rect.width / rect.height;
        let drawW = rect.width;
        let drawH = rect.height;
        let offsetX = 0;
        let offsetY = 0;
        if (rectAspect < canvasAspect) {
            drawH = rect.width / canvasAspect;
            offsetY = (rect.height - drawH) / 2;
        } else {
            drawW = rect.height * canvasAspect;
            offsetX = (rect.width - drawW) / 2;
        }
        return {
            x: Math.max(0, Math.min(this.width, ((clientX - rect.left - offsetX) / drawW) * this.width)),
            y: Math.max(0, Math.min(this.height, ((clientY - rect.top - offsetY) / drawH) * this.height))
        };
    }

    bindPointerControls() {
        if (!this.canvas) return;

        const checkPointerHits = (pt, prevPt = null) => {
            if (!this.running) return;
            const now = performance.now();
            // 1. Überprüfe Touch-/Maus-Slash auf schwebenden Noten im Notenblatt
            for (const note of this.getEligibleNotes()) {
                const dx = pt.x - note.x;
                const dy = pt.y - note.y;
                if (dx * dx + dy * dy <= 44 * 44) {
                    const ang = prevPt ? Math.atan2(pt.y - prevPt.y, pt.x - prevPt.x) : -0.55;
                    this.sliceNote(note, ang, now);
                    return;
                }
            }

            // 2. Überprüfe Klick/Tipp auf leuchtenden Zielpunkt im Griffbrett unten
            const layout = this.getFretboardLayout();
            for (const note of this.getEligibleNotes()) {
                const pos = this.getNoteFingering(note.midi);
                if (!pos || pos.fret > layout.fretCount) continue;
                const coords = this.fretUI
                    ? this.fretUI.getCoords(pos, layout.padLeft, layout.padTop, layout.fretStep, layout.stringStep)
                    : { x: layout.padLeft + (pos.fret - 0.5) * layout.fretStep, y: layout.padTop + pos.stringIndex * layout.stringStep };
                const dx = pt.x - coords.x;
                const dy = pt.y - coords.y;
                if (dx * dx + dy * dy <= 34 * 34) {
                    this.sliceNote(note, -0.55, now);
                    return;
                }
            }
        };

        this.canvas.addEventListener('pointerdown', (e) => {
            if (!this.running) return;
            this.pointerDown = true;
            this.activePointerId = e.pointerId;
            if (this.canvas.setPointerCapture) {
                try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
            }
            const pt = this.mapClientToCanvas(e.clientX, e.clientY);
            this.slashTrail.push({ x: pt.x, y: pt.y, life: 0.22 });
            checkPointerHits(pt, null);
        });

        this.canvas.addEventListener('pointermove', (e) => {
            if (!this.pointerDown || e.pointerId !== this.activePointerId || !this.running) return;
            const pt = this.mapClientToCanvas(e.clientX, e.clientY);
            const prevPt = this.slashTrail.length > 0 ? this.slashTrail[this.slashTrail.length - 1] : null;
            this.slashTrail.push({ x: pt.x, y: pt.y, life: 0.22 });
            if (this.slashTrail.length > 18) this.slashTrail.shift();
            checkPointerHits(pt, prevPt);
        });

        const release = (e) => {
            if (!this.pointerDown || e.pointerId !== this.activePointerId) return;
            this.pointerDown = false;
            this.activePointerId = null;
        };
        this.canvas.addEventListener('pointerup', release);
        this.canvas.addEventListener('pointercancel', release);
    }

    getNoteFingering(midi) {
        if (!this.fretUI) return null;
        if (this.fretUI.strings?.length === 6 && typeof this.fretUI.getGuitarFingering === 'function') {
            return this.fretUI.getGuitarFingering(midi);
        }
        return this.fretUI.getFingering(midi);
    }

    getStaffPos(midi) {
        if (this.fretUI && typeof this.fretUI.getNoteStaffPosition === 'function') {
            return this.fretUI.getNoteStaffPosition(midi, this.staffTopY, this.staffLineGap);
        }
        return { noteY: this.staffTopY + this.staffLineGap * 2, accidental: '' };
    }

    getEligibleNotes() {
        const active = this.flyingNotes.filter(n => n.phase === 'toss' || n.phase === 'hover');
        if (this.orderMode === 'aufsteigend' && active.length > 0) {
            // Kleinste ungeschnittene MIDI-Note hat Vorrang
            const lowest = active.reduce((best, n) => (!best || n.midi < best.midi ? n : best), null);
            return lowest ? [lowest] : [];
        }
        return active;
    }

    startNewGame({ setId = null, speedId = null, orderMode = null } = {}) {
        this.configure({ setId, speedId, orderMode });
        this.waveNumber = 0;
        this.chordCursor = 0;
        this.chordsCleared = 0;
        this.score = 0;
        this.combo = 0;
        this.bestCombo = 0;
        this.misses = 0;
        this.slashTrail = new Array();
        this.slashArcs = new Array();
        this.splitHalves = new Array();
        this.particles = new Array();
        this.floatingTexts = new Array();
        this.fretImpulses = new Array();
        this.livePitch = { midi: null, floatMidi: null, cents: 0, updatedAt: 0 };
        this.pitchHoldTargetId = null;
        this.pitchHoldFrames = 0;
        this.paused = false;
        this.pausedAtMs = 0;
        this.firstChordTipDone = false;

        this.spawnNextWave(performance.now());
        this.startLoop();
    }

    spawnNextWave(now = performance.now()) {
        const cfg = this.getSetConfig(this.setId);
        const list = cfg.chords;
        let chord;
        if (cfg.shuffle) {
            const pool = list.length > 1 ? list.filter(c => c.name !== this.activeChord?.name) : list;
            chord = pool[Math.floor(Math.random() * pool.length)] || list[0];
        } else {
            chord = list[this.chordCursor % list.length];
            this.chordCursor += 1;
        }
        this.waveNumber += 1;
        this.activeChord = chord;
        this.waveSettled = false;
        this.nextWaveAtMs = 0;
        this.pitchHoldTargetId = null;
        this.pitchHoldFrames = 0;

        const baseHoverMs = (SPEED_PRESETS[this.speedId] || SPEED_PRESETS.normal).hoverMs;
        // Pro Welle ganz sanft herausfordernder (gedeckelt)
        const hoverMs = Math.max(2900, baseHoverMs - Math.min(1400, (this.waveNumber - 1) * 140));
        const xSlots = Array.of(this.width * 0.36, this.width * 0.54, this.width * 0.72);
        const staffBottom = this.staffTopY + 4 * this.staffLineGap;

        this.flyingNotes = chord.midis.map((midi, idx) => {
            const sp = this.getStaffPos(midi);
            const targetY = Math.max(82, Math.min(this.staffTopY + 5.6 * this.staffLineGap, sp.noteY));
            const startX = xSlots[idx] + (idx - 1) * 32;
            return {
                id: `${this.waveNumber}_${idx}_${midi}`,
                index: idx,
                midi,
                label: this.getMidiName(midi),
                accidental: sp.accidental || '',
                targetX: xSlots[idx],
                startX,
                startY: staffBottom + 125,
                x: startX,
                y: staffBottom + 125,
                targetY,
                vy: 0,
                phase: 'toss', // 'toss' | 'hover' | 'sliced' | 'falling' | 'missed'
                tossedAtMs: now + idx * 90,
                tossDurationMs: 620,
                hoverDurationMs: hoverMs,
                hoverPhaseOffset: idx * 1.9,
                palette: FRUIT_PALETTES[idx % FRUIT_PALETTES.length]
            };
        });

        this.bannerText = `⚔️ Welle ${this.waveNumber} · ${chord.name} (${chord.midis.map(m => this.getMidiName(m)).join(' – ')})`;
        this.bannerUntilMs = now + 2100;
    }

    startLoop() {
        this.stopLoop();
        this.running = true;
        this.lastFrameMs = performance.now();
        const tick = (now) => {
            if (!this.running) return;
            const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
            this.lastFrameMs = now;
            if (!this.paused) {
                this.update(dt, now);
            }
            this.render(now);
            if (this.running) {
                this.rafId = requestAnimationFrame(tick);
            }
        };
        this.rafId = requestAnimationFrame(tick);
    }

    stopLoop() {
        this.running = false;
        this.paused = false;
        if (this.rafId) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
    }

    onPitchSample(result) {
        const now = performance.now();
        if (!result || !Number.isFinite(result.midi)) {
            this.pitchHoldFrames = 0;
            this.pitchHoldTargetId = null;
            return;
        }
        const floatMidi = result.midi + (Number(result.cents) || 0) / 100;
        this.livePitch = {
            midi: result.midi,
            floatMidi,
            cents: Math.round(Number(result.cents) || 0),
            updatedAt: now
        };
        if (!this.running) return;

        // Prüfe Treffer gegen schwebende Akkordnoten (±45 Cent Toleranz)
        let bestMatch = null;
        let bestDiff = 0.45;
        for (const note of this.getEligibleNotes()) {
            const diff = Math.abs(floatMidi - note.midi);
            if (diff <= bestDiff) {
                bestDiff = diff;
                bestMatch = note;
            }
        }
        if (bestMatch) {
            if (this.pitchHoldTargetId === bestMatch.id) {
                this.pitchHoldFrames += 1;
            } else {
                this.pitchHoldTargetId = bestMatch.id;
                this.pitchHoldFrames = 1;
            }
            if (this.pitchHoldFrames >= 2) {
                this.sliceNote(bestMatch, -0.52, now);
                this.pitchHoldTargetId = null;
                this.pitchHoldFrames = 0;
            }
        } else {
            this.pitchHoldTargetId = null;
            this.pitchHoldFrames = 0;
        }
    }

    onPreSteerHint(hint) {
        const now = performance.now();
        if (!this.running || this.paused || !hint || !Number.isFinite(hint.rawMidi)) return;
        this.livePitch = {
            midi: hint.rawMidi,
            floatMidi: hint.rawFloatMidi,
            cents: Math.round(hint.rawCents || 0),
            updatedAt: now
        };
    }

    sliceNote(note, angle = -0.55, now = performance.now()) {
        if (!note || (note.phase !== 'toss' && note.phase !== 'hover')) return;
        note.phase = 'sliced';
        note.slicedAtMs = now;

        this.combo += 1;
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        const pts = 25 + Math.min(50, (this.combo - 1) * 5);
        this.score += pts;

        // Diagonale goldene Cello-Bogen-Slash-Spur
        this.slashArcs.push({
            x: note.x,
            y: note.y,
            angle,
            life: 0.34,
            maxLife: 0.34
        });

        // Zwei wegfliegende Comic-Notenhälften
        [-1, 1].forEach(dir => {
            this.splitHalves.push({
                x: note.x + dir * 4,
                y: note.y,
                vx: dir * (75 + Math.random() * 45),
                vy: -95 - Math.random() * 45,
                rot: 0,
                vrot: dir * 4.5,
                side: dir,
                palette: note.palette,
                life: 0.65,
                maxLife: 0.65
            });
        });

        // Saft-Spritzer & Funken am Notenblatt
        for (let i = 0; i < 20; i++) {
            const ang = (Math.PI * 2 * i) / 20 + Math.random() * 0.25;
            const spd = 85 + Math.random() * 190;
            this.particles.push({
                x: note.x,
                y: note.y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 30,
                size: 3.5 + Math.random() * 4.5,
                color: i % 3 === 0 ? note.palette.splash : (i % 3 === 1 ? '#fde047' : '#ffffff'),
                kind: i % 5 === 0 ? 'note' : 'drop',
                life: 0.65 + Math.random() * 0.3,
                maxLife: 0.95
            });
        }

        // Bonus-Zeit für verbleibende aktive Noten desselben Akkords gutschreiben
        const hitBonusMs = (SPEED_PRESETS[this.speedId] || SPEED_PRESETS.normal).hitBonusMs || 1400;
        let extendedCount = 0;
        for (const other of this.flyingNotes) {
            if (other.id === note.id) continue;
            if (other.phase === 'toss' || other.phase === 'hover') {
                other.hoverDurationMs += hitBonusMs;
                other.bonusFlashUntilMs = now + 650;
                extendedCount += 1;
            } else if (other.phase === 'falling' && other.y < this.boardBox.y - 6) {
                other.phase = 'hover';
                other.hoverStartMs = now;
                other.hoverDurationMs = hitBonusMs;
                other.vy = 0;
                other.x = other.targetX;
                other.y = other.targetY;
                other.bonusFlashUntilMs = now + 650;
                extendedCount += 1;
            }
        }

        const bonusSecStr = (hitBonusMs / 1000).toFixed(1).replace('.', ',');
        this.floatingTexts.push({
            x: note.x,
            y: note.y - 34,
            text: extendedCount > 0
                ? `✓ ${note.label}! +${pts} · ⏱ +${bonusSecStr}s`
                : `✓ ${note.label}! +${pts}`,
            color: '#6ee7b7',
            life: 1.05
        });

        // Impulsring + Partikel direkt auf dem zugehörigen Griffbrett-Punkt unten!
        this.fretImpulses.push({
            midi: note.midi,
            life: 0.65,
            maxLife: 0.65,
            color: '#10b981'
        });

        if (this.onNoteSlice) {
            this.onNoteSlice({ note, score: this.score, combo: this.combo });
        }

        // Alle 3 Noten dieses Akkords getroffen?
        const allSliced = this.flyingNotes.every(n => n.phase === 'sliced');
        if (allSliced) {
            this.chordsCleared += 1;
            const chordBonus = 50 + this.combo * 5;
            this.score += chordBonus;
            const healed = this.misses > 0;
            if (healed) {
                this.misses = Math.max(0, this.misses - 1);
            }
            this.floatingTexts.push({
                x: this.width * 0.54,
                y: this.staffTopY - 22,
                text: healed
                    ? `💥 ${this.activeChord.name} KOMPLETT! +${chordBonus} · ❤️ Geheilt!`
                    : `💥 ${this.activeChord.name} KOMPLETT! +${chordBonus}`,
                color: '#fde047',
                life: 1.5
            });
            this.waveSettled = true;
            this.nextWaveAtMs = now + 850;
            if (this.onChordComplete) {
                this.onChordComplete({ chord: this.activeChord, score: this.score, combo: this.combo, healed });
            }
            if (this.onEventTip) {
                this.onEventTip('cn_chord_cleared', { chord: this.activeChord });
            }
        }
    }

    triggerNoteMiss(note, now) {
        if (!note || note.phase === 'missed') return;
        note.phase = 'missed';
        this.misses += 1;
        this.combo = 0;
        this.missFlashUntilMs = now + 450;

        this.floatingTexts.push({
            x: note.x,
            y: this.staffTopY + 5 * this.staffLineGap + 14,
            text: `💨 ${note.label} entwischt!`,
            color: '#fca5a5',
            life: 1.25
        });

        if (this.onMiss) {
            this.onMiss({ note, misses: this.misses });
        }

        if (this.misses >= this.maxMisses) {
            this.stopLoop();
            if (this.onGameOver) {
                this.onGameOver({
                    score: this.score,
                    chordsCleared: this.chordsCleared,
                    bestCombo: this.bestCombo,
                    waveNumber: this.waveNumber
                });
            }
        }
    }

    update(dt, now) {
        for (const note of this.flyingNotes) {
            if (note.phase === 'toss') {
                const elapsed = now - note.tossedAtMs;
                if (elapsed <= 0) continue;
                const t = Math.min(1, elapsed / note.tossDurationMs);
                // Weiche Wurfkurve mit leichtem Überschwinger aufs Notenblatt
                const ease = 1 - Math.pow(1 - t, 3);
                const arcOvershoot = Math.sin(t * Math.PI) * 34;
                note.x = note.startX + (note.targetX - note.startX) * ease;
                note.y = note.startY + (note.targetY - note.startY) * ease - arcOvershoot;
                if (t >= 1) {
                    note.phase = 'hover';
                    note.hoverStartMs = now;
                    note.x = note.targetX;
                    note.y = note.targetY;
                    if (!this.firstChordTipDone) {
                        this.firstChordTipDone = true;
                        if (this.onEventTip) {
                            this.onEventTip('cn_first_chord', { chord: this.activeChord });
                        }
                    }
                }
            } else if (note.phase === 'hover') {
                const hoverElapsed = now - note.hoverStartMs;
                const remaining = note.hoverDurationMs - hoverElapsed;
                const bob = Math.sin(now * 0.0055 + note.hoverPhaseOffset) * 4.5;
                const panicShake = remaining < 1400 ? Math.sin(now * 0.055) * 3.5 : 0;
                note.x = note.targetX + panicShake;
                note.y = note.targetY + bob;
                if (remaining <= 0) {
                    note.phase = 'falling';
                    note.vy = 95;
                }
            } else if (note.phase === 'falling') {
                note.vy += 680 * dt;
                note.y += note.vy * dt;
                if (note.y >= this.boardBox.y + 8) {
                    this.triggerNoteMiss(note, now);
                }
            }
        }

        // Welle beendet, sobald alle Noten geschnitten oder gefallen/verpasst sind
        if (this.running && !this.waveSettled && this.flyingNotes.length > 0) {
            const anyAlive = this.flyingNotes.some(n => n.phase === 'toss' || n.phase === 'hover' || n.phase === 'falling');
            if (!anyAlive) {
                this.waveSettled = true;
                this.nextWaveAtMs = now + 700;
            }
        }
        if (this.running && this.waveSettled && this.nextWaveAtMs > 0 && now >= this.nextWaveAtMs) {
            this.spawnNextWave(now);
        }

        // Partikel & Effekte aktualisieren
        for (let i = this.slashTrail.length - 1; i >= 0; i--) {
            this.slashTrail[i].life -= dt;
            if (this.slashTrail[i].life <= 0) this.slashTrail.splice(i, 1);
        }
        for (let i = this.slashArcs.length - 1; i >= 0; i--) {
            this.slashArcs[i].life -= dt;
            if (this.slashArcs[i].life <= 0) this.slashArcs.splice(i, 1);
        }
        for (let i = this.splitHalves.length - 1; i >= 0; i--) {
            const sh = this.splitHalves[i];
            sh.x += sh.vx * dt;
            sh.y += sh.vy * dt;
            sh.vy += 420 * dt;
            sh.rot += sh.vrot * dt;
            sh.life -= dt;
            if (sh.life <= 0) this.splitHalves.splice(i, 1);
        }
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 320 * dt;
            p.life -= dt;
            if (p.life <= 0) this.particles.splice(i, 1);
        }
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.y -= 34 * dt;
            ft.life -= dt;
            if (ft.life <= 0) this.floatingTexts.splice(i, 1);
        }
        for (let i = this.fretImpulses.length - 1; i >= 0; i--) {
            this.fretImpulses[i].life -= dt;
            if (this.fretImpulses[i].life <= 0) this.fretImpulses.splice(i, 1);
        }
    }

    getFretboardLayout() {
        const box = this.boardBox;
        const fretCount = 12;
        const padLeft = box.x + 76;
        const padRight = 28;
        const padTop = box.y + 48;
        const padBottom = 34;
        const boardW = box.x + box.w - padRight - padLeft;
        const boardH = box.y + box.h - padBottom - padTop;
        const strings = (this.fretUI && this.fretUI.strings?.length)
            ? this.fretUI.strings
            : [{ name: 'A', openMidi: 57 }, { name: 'D', openMidi: 50 }, { name: 'G', openMidi: 43 }, { name: 'C', openMidi: 36 }];
        return {
            fretCount,
            padLeft,
            padTop,
            boardW,
            boardH,
            fretStep: boardW / fretCount,
            stringStep: boardH / Math.max(1, strings.length - 1),
            strings
        };
    }

    render(now = performance.now()) {
        const ctx = this.ctx;
        if (!ctx) return;
        const W = this.width;
        const H = this.height;

        ctx.save();
        if (now < this.missFlashUntilMs) {
            const mag = ((this.missFlashUntilMs - now) / 450) * 6;
            ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
        }

        drawThemeBackdrop(ctx, this.theme, W, H, now);

        // 1. Notenblatt mit Bassschlüssel & zentralem Akkordnamen zwischen Notenblatt & Griffbrett
        this.drawChordStaff(ctx, now);
        this.drawCenterChordTitle(ctx, W, now);

        // 2. Wurf-Bogen-Pfade, fliegende Noten, zerschnittene Hälften, Slashes & Partikel
        this.drawFlyingNotes(ctx, now);
        this.drawEffects(ctx);

        // 3. Angepasste & animierte Melodie-Griffbrett-Ansicht im unteren Bereich
        this.drawAnimatedMelodyFretboard(ctx, now);

        // 4. Cutout-Pergamentrahmen, kompakte HUD-Pille & Wellen-Banner
        drawThemeFrame(ctx, this.theme, W, H);
        this.drawTopHud(ctx, W, now);
        this.drawIntegratedFeedbackStrip(ctx, W, H, now);
        if (now < this.bannerUntilMs && this.bannerText) {
            this.drawBanner(ctx, W);
        }

        ctx.restore();
    }

    drawChordStaff(ctx) {
        const top = this.staffTopY;
        const gap = this.staffLineGap;

        // Dezente Pergament-/Notenblatt-Bühne im Hintergrund des Systems
        ctx.save();
        ctx.fillStyle = 'rgba(245, 238, 220, 0.055)';
        ctx.strokeStyle = 'rgba(218, 178, 92, 0.25)';
        ctx.lineWidth = 2;
        roundRectPath(ctx, this.staffLeftX - 24, top - 28, (this.staffRightX - this.staffLeftX) + 48, gap * 4 + 56, 16);
        ctx.fill();
        ctx.stroke();

        // 5 goldene Notenlinien
        for (let i = 0; i < 5; i++) {
            const y = top + i * gap;
            const grad = ctx.createLinearGradient(this.staffLeftX, y, this.staffRightX, y);
            grad.addColorStop(0, 'rgba(218, 178, 92, 0.22)');
            grad.addColorStop(0.2, 'rgba(245, 206, 118, 0.72)');
            grad.addColorStop(0.8, 'rgba(245, 206, 118, 0.72)');
            grad.addColorStop(1, 'rgba(218, 178, 92, 0.22)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(this.staffLeftX, y);
            ctx.lineTo(this.staffRightX, y);
            ctx.stroke();
        }

        // Großer goldener Bassschlüssel im Paper-Cutout-Stil links
        ctx.font = 'bold 124px Georgia, "Times New Roman", serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.strokeStyle = '#f5eedc';
        ctx.lineWidth = 6;
        ctx.strokeText('𝄢', this.staffLeftX + 6, top + gap * 1.9);
        ctx.fillStyle = '#e5b95c';
        ctx.fillText('𝄢', this.staffLeftX + 6, top + gap * 1.9);

        // Dezente Wellen-Nummer rechts im Notenblatt (Akkordname steht groß in der Mitte)
        ctx.font = '700 15px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(253, 230, 138, 0.55)';
        ctx.fillText(`Welle ${this.waveNumber}`, this.staffRightX - 18, top - 8);
        ctx.restore();
    }

    drawCenterChordTitle(ctx, W, now) {
        if (!this.activeChord) return;
        const cx = W / 2;
        const staffEnd = this.staffTopY + 4 * this.staffLineGap;
        const cy = this.compactMobile
            ? Math.round((staffEnd + this.boardBox.y) * 0.5)
            : 352;
        const allSliced = this.flyingNotes.length > 0 && this.flyingNotes.every(n => n.phase === 'sliced');
        const pulseScale = allSliced ? 1 + Math.sin(now * 0.02) * 0.04 : 1;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(pulseScale, pulseScale);

        const titleSize = this.compactMobile ? (this.isPortrait ? 52 : 40) : 54;
        ctx.font = `900 ${titleSize}px Georgia, "Times New Roman", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        // Weißer Paper-Cutout-Stickerrand + Comic-Tuschkontur
        ctx.strokeStyle = '#f5eedc';
        ctx.lineWidth = 11;
        ctx.strokeText(this.activeChord.name, 0, 0);

        ctx.strokeStyle = '#1b1713';
        ctx.lineWidth = 5;
        ctx.strokeText(this.activeChord.name, 0, 0);

        const fillGrad = ctx.createLinearGradient(0, -24, 0, 24);
        if (allSliced) {
            fillGrad.addColorStop(0, '#bbf7d0');
            fillGrad.addColorStop(1, '#10b981');
        } else {
            fillGrad.addColorStop(0, '#fef3c7');
            fillGrad.addColorStop(0.55, '#fbbf24');
            fillGrad.addColorStop(1, '#d97706');
        }
        ctx.fillStyle = fillGrad;
        ctx.fillText(this.activeChord.name, 0, 0);
        ctx.restore();
    }

    drawFlyingNotes(ctx, now) {
        const activeOrderTarget = this.orderMode === 'aufsteigend' ? this.getEligibleNotes()[0]?.id : null;

        for (const note of this.flyingNotes) {
            if (note.phase === 'sliced' || note.phase === 'missed') continue;

            // Hilfslinien auf der Zielposition anzeigen, sobald die Note im Notenblatt schwebt/fliegt
            if (this.fretUI && (note.phase === 'hover' || note.phase === 'toss')) {
                ctx.save();
                ctx.strokeStyle = 'rgba(245, 206, 118, 0.55)';
                ctx.lineWidth = 2;
                const staffBottom = this.staffTopY + 5 * this.staffLineGap;
                if (note.targetY >= staffBottom) {
                    for (let ly = staffBottom; ly <= note.targetY + 2; ly += this.staffLineGap) {
                        ctx.beginPath();
                        ctx.moveTo(note.targetX - 24, ly);
                        ctx.lineTo(note.targetX + 24, ly);
                        ctx.stroke();
                    }
                } else if (note.targetY <= this.staffTopY - this.staffLineGap) {
                    for (let ly = this.staffTopY - this.staffLineGap; ly >= note.targetY - 2; ly -= this.staffLineGap) {
                        ctx.beginPath();
                        ctx.moveTo(note.targetX - 24, ly);
                        ctx.lineTo(note.targetX + 24, ly);
                        ctx.stroke();
                    }
                }
                ctx.restore();
            }

            // Gepunkteter Wurf-Hinweis während des Aufwurfs
            if (note.phase === 'toss') {
                ctx.save();
                ctx.setLineDash([4, 6]);
                ctx.strokeStyle = 'rgba(253, 230, 138, 0.35)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(note.x, note.y);
                ctx.lineTo(note.targetX, note.targetY);
                ctx.stroke();
                ctx.restore();
            }

            // Zeitbalken / Warnring bei ablaufender Schwebzeit
            const isPriority = activeOrderTarget && note.id === activeOrderTarget;
            if (note.bonusFlashUntilMs && now < note.bonusFlashUntilMs) {
                const bAlpha = Math.max(0, Math.min(1, (note.bonusFlashUntilMs - now) / 650));
                ctx.save();
                ctx.beginPath();
                ctx.arc(note.x, note.y, 33 + (1 - bAlpha) * 8, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(56, 189, 248, ${bAlpha * 0.9})`;
                ctx.lineWidth = 3.5;
                ctx.stroke();
                ctx.restore();
            }
            if (note.phase === 'hover') {
                const elapsed = now - note.hoverStartMs;
                const fracLeft = Math.max(0, Math.min(1, 1 - elapsed / note.hoverDurationMs));
                ctx.save();
                ctx.beginPath();
                ctx.arc(note.x, note.y, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fracLeft);
                ctx.strokeStyle = fracLeft < 0.28 ? '#ef4444' : (isPriority ? '#fde047' : 'rgba(110, 231, 183, 0.72)');
                ctx.lineWidth = isPriority ? 4 : 3;
                ctx.stroke();
                ctx.restore();
            }

            this.drawComicFruitNote(ctx, note, now);
        }
    }

    drawComicFruitNote(ctx, note, now) {
        const pal = note.palette || FRUIT_PALETTES[0];
        const isDizzy = note.phase === 'falling';
        ctx.save();
        ctx.translate(note.x, note.y);
        if (isDizzy) {
            ctx.rotate(Math.sin(now * 0.025) * 0.35);
        }

        // Vorzeichen links im Paper-Cutout
        if (note.accidental) {
            ctx.font = '900 24px sans-serif';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.strokeStyle = '#f5eedc';
            ctx.lineWidth = 5;
            ctx.strokeText(note.accidental, -20, 0);
            ctx.fillStyle = '#fde047';
            ctx.fillText(note.accidental, -20, 0);
        }

        // Notenhals + Fähnchen mit Cutout-Kontur
        const stemDir = note.midi >= 50 ? 1 : -1;
        const sx = stemDir > 0 ? -13 : 13;
        const syEnd = stemDir > 0 ? 40 : -40;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#f5eedc';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, syEnd);
        ctx.stroke();

        ctx.strokeStyle = pal.stem;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, syEnd);
        ctx.stroke();

        // Saftiger Obst-Notenkopf mit weißem Sticker-Rand
        ctx.fillStyle = '#f5eedc';
        ctx.beginPath();
        ctx.ellipse(0, 0, 21, 16, -0.22, 0, Math.PI * 2);
        ctx.fill();

        const headGrad = ctx.createRadialGradient(-5, -4, 3, 0, 0, 18);
        headGrad.addColorStop(0, pal.fillTop);
        headGrad.addColorStop(1, pal.fillBottom);
        ctx.fillStyle = headGrad;
        ctx.strokeStyle = '#1b1713';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 17.5, 13, -0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Comic-Augen
        [-5, 5].forEach((ex, i) => {
            const ey = i === 0 ? -2 : -3;
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#111111';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(ex, ey, 4.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            if (isDizzy) {
                ctx.beginPath();
                ctx.moveTo(ex - 2, ey - 2); ctx.lineTo(ex + 2, ey + 2);
                ctx.moveTo(ex + 2, ey - 2); ctx.lineTo(ex - 2, ey + 2);
                ctx.stroke();
            } else {
                ctx.fillStyle = '#111111';
                ctx.beginPath();
                ctx.arc(ex + 0.8, ey + (note.phase === 'toss' ? -1 : 0.4), 1.8, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        // Notenname klar lesbar auf der freien Seite (gegenüber dem Notenhals)
        ctx.font = '800 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        const labelAbove = stemDir > 0;
        ctx.textBaseline = labelAbove ? 'bottom' : 'top';
        const labelY = labelAbove ? -19 : 19;
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 4;
        ctx.strokeText(note.label, 0, labelY);
        ctx.fillStyle = '#fef3c7';
        ctx.fillText(note.label, 0, labelY);

        ctx.restore();
    }

    drawEffects(ctx) {
        // Zerschnittene Notenhälften
        for (const sh of this.splitHalves) {
            const alpha = Math.max(0, sh.life / sh.maxLife);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(sh.x, sh.y);
            ctx.rotate(sh.rot);
            ctx.fillStyle = sh.palette.fillTop;
            ctx.strokeStyle = '#f5eedc';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, 14, sh.side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, sh.side < 0 ? Math.PI * 1.5 : Math.PI * 0.5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }

        // Goldener Cello-Bogen-Slash-Schweif bei Treffer
        for (const sl of this.slashArcs) {
            const alpha = Math.max(0, sl.life / sl.maxLife);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(sl.x, sl.y);
            ctx.rotate(sl.angle);
            const len = 62 + (1 - alpha) * 26;
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 7 * alpha;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-len, 0);
            ctx.lineTo(len, 0);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.5 * alpha;
            ctx.stroke();
            ctx.restore();
        }

        // Finger-/Maus-Katana-Schweif beim Wischen
        if (this.slashTrail.length > 1) {
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            for (let i = 1; i < this.slashTrail.length; i++) {
                const a = this.slashTrail[i - 1];
                const b = this.slashTrail[i];
                const alpha = Math.max(0, Math.min(1, b.life / 0.22));
                ctx.strokeStyle = `rgba(253, 224, 71, ${alpha * 0.9})`;
                ctx.lineWidth = 6 * alpha;
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Saft-Spritzer & schwebende Treffertexte
        for (const p of this.particles) {
            const alpha = Math.max(0, p.life / (p.maxLife || 1));
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            if (p.kind === 'note') {
                ctx.font = 'bold 18px sans-serif';
                ctx.fillText('♪', p.x, p.y);
            } else {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        for (const ft of this.floatingTexts) {
            const alpha = Math.max(0, Math.min(1, ft.life / 1.1));
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.font = '800 19px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = '#090d16';
            ctx.lineWidth = 4;
            ctx.strokeText(ft.text, ft.x, ft.y);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.restore();
        }
    }

    /**
     * Zeichnet exakt die vertraute Melodie-Modus-Griffbrett-Ansicht (`A – D – G – C` + Bünde 1..12)
     * im Paper-Cutout-Comic-Rahmen und animiert aktive/getroffene Akkordpunkte sowie den Intonationspfeil.
     */
    drawAnimatedMelodyFretboard(ctx, now) {
        const box = this.boardBox;
        const layout = this.getFretboardLayout();
        const { fretCount, padLeft, padTop, boardW, boardH, fretStep, stringStep, strings } = layout;

        ctx.save();
        // Paper-Cutout-Stickerrand um das Griffbrett
        ctx.fillStyle = '#f5eedc';
        ctx.strokeStyle = '#1b1713';
        ctx.lineWidth = 3;
        roundRectPath(ctx, box.x - 5, box.y - 5, box.w + 10, box.h + 10, 18);
        ctx.fill();
        ctx.stroke();

        // Dunkles Ebenholz-Panel wie im Melodie-Modus
        ctx.fillStyle = '#14171d';
        roundRectPath(ctx, box.x, box.y, box.w, box.h, 14);
        ctx.fill();

        // Griffbrett-Grundfläche (analog FretboardUI)
        ctx.fillStyle = '#181a1f';
        ctx.fillRect(padLeft, padTop - 16, boardW, boardH + 32);

        // Aktiver Lagen-Bereich aus FretboardUI
        const minFret = this.fretUI ? this.fretUI.minFret : 1;
        const maxFret = this.fretUI ? this.fretUI.maxFret : 6;
        const zoneStart = Math.min(fretCount, Math.max(1, minFret));
        const zoneEnd = Math.min(fretCount, maxFret);
        if (zoneEnd >= zoneStart) {
            const zx = padLeft + (zoneStart - 1) * fretStep;
            const zw = (zoneEnd - zoneStart + 1) * fretStep;
            ctx.fillStyle = 'rgba(59, 130, 246, 0.10)';
            ctx.fillRect(zx, padTop - 16, zw, boardH + 32);
        }

        // Sattel (Nut) links
        ctx.fillStyle = '#d1d5db';
        ctx.fillRect(padLeft - 7, padTop - 16, 7, boardH + 32);

        // Bundlinien 1..12 & Bundzahlen (wie Melodie-Modus)
        ctx.strokeStyle = '#2d333b';
        ctx.lineWidth = 1.6;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let f = 1; f <= fretCount; f++) {
            const fx = padLeft + f * fretStep;
            ctx.beginPath();
            ctx.moveTo(fx, padTop - 16);
            ctx.lineTo(fx, padTop + boardH + 16);
            ctx.stroke();

            const isMarker = (f === 2 || f === 5 || f === 7 || f === 12);
            ctx.fillStyle = isMarker ? '#e5e7eb' : '#6e7681';
            ctx.font = isMarker ? 'bold 13px sans-serif' : '12px sans-serif';
            ctx.fillText(`${f}`, fx - fretStep / 2, padTop - 27);
        }

        // Saiten zeichnen (A – D – G – C von oben nach unten)
        strings.forEach((str, idx) => {
            const sy = padTop + idx * stringStep;
            ctx.strokeStyle = '#9ca3af';
            ctx.lineWidth = 1.8 + idx * 0.7;
            ctx.beginPath();
            ctx.moveTo(padLeft - 7, sy);
            ctx.lineTo(padLeft + boardW, sy);
            ctx.stroke();

            ctx.fillStyle = '#f0f2f5';
            ctx.font = 'bold 18px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(str.name, box.x + 28, sy);
        });

        // Akkord-Noten auf dem Griffbrett animieren
        const activeOrderTarget = this.orderMode === 'aufsteigend' ? this.getEligibleNotes()[0]?.id : null;
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.009);

        for (const note of this.flyingNotes) {
            const pos = this.getNoteFingering(note.midi);
            if (!pos || pos.fret > fretCount) continue;
            const coords = this.fretUI
                ? this.fretUI.getCoords(pos, padLeft, padTop, fretStep, stringStep)
                : { x: pos.fret === 0 ? padLeft - 24 : padLeft + (pos.fret - 0.5) * fretStep, y: padTop + pos.stringIndex * stringStep };

            const fingerTxt = pos.finger && pos.finger !== '?' ? `Fg.${pos.finger}` : '';
            if (note.phase === 'sliced') {
                // Grüner abgehakter Akkordpunkt
                ctx.save();
                ctx.beginPath();
                ctx.arc(coords.x, coords.y, 17, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(16, 185, 129, 0.92)';
                ctx.fill();
                ctx.lineWidth = 2.5;
                ctx.strokeStyle = '#d1fae5';
                ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.font = '800 11px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(`✓${note.label}`, coords.x, coords.y);
                ctx.restore();
            } else if (note.phase === 'missed' || note.phase === 'falling') {
                ctx.save();
                ctx.beginPath();
                ctx.arc(coords.x, coords.y, 16, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(239, 68, 68, 0.72)';
                ctx.fill();
                ctx.lineWidth = 2;
                ctx.strokeStyle = '#fecaca';
                ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.font = '800 11px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(`✕${note.label}`, coords.x, coords.y);
                ctx.restore();
            } else {
                // Schwebende / aktive Zielnote: animiert pulsierender Melodie-Zielpunkt!
                const isNext = !activeOrderTarget || note.id === activeOrderTarget;
                const remainingFrac = note.phase === 'hover'
                    ? Math.max(0, 1 - (now - note.hoverStartMs) / note.hoverDurationMs)
                    : 1;
                const urgent = remainingFrac < 0.28;
                const outerRadius = 21 + pulse * (urgent ? 8 : 5);

                ctx.save();
                // Animierter Ziel-Ring
                ctx.beginPath();
                ctx.arc(coords.x, coords.y, outerRadius, 0, Math.PI * 2);
                ctx.strokeStyle = urgent
                    ? `rgba(239, 68, 68, ${0.45 + pulse * 0.45})`
                    : (isNext ? `rgba(250, 204, 21, ${0.40 + pulse * 0.45})` : 'rgba(245, 158, 11, 0.30)');
                ctx.lineWidth = isNext ? 2.6 : 1.6;
                ctx.stroke();

                // Zielpunkt (wie Melodie-Modus Orange/Gold)
                ctx.beginPath();
                ctx.arc(coords.x, coords.y, isNext ? 18 : 15, 0, Math.PI * 2);
                ctx.fillStyle = urgent ? 'rgba(239, 68, 68, 0.90)' : (isNext ? 'rgba(245, 158, 11, 0.95)' : 'rgba(245, 158, 11, 0.48)');
                ctx.fill();
                ctx.lineWidth = 2.2;
                ctx.strokeStyle = '#ffffff';
                ctx.stroke();

                ctx.fillStyle = '#ffffff';
                ctx.font = isNext ? '800 12px sans-serif' : '700 11px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(note.label, coords.x, coords.y);

                if (fingerTxt) {
                    ctx.font = '700 10px sans-serif';
                    ctx.strokeStyle = '#14171d';
                    ctx.lineWidth = 3;
                    ctx.strokeText(fingerTxt, coords.x, coords.y + 24);
                    ctx.fillStyle = '#fde68a';
                    ctx.fillText(fingerTxt, coords.x, coords.y + 24);
                }
                ctx.restore();
            }
        }

        // Ausbreitende Treffer-Impulsringe auf dem Griffbrett (wie FretboardUI hitProgress!)
        for (const imp of this.fretImpulses) {
            const pos = this.getNoteFingering(imp.midi);
            if (!pos || pos.fret > fretCount) continue;
            const coords = this.fretUI
                ? this.fretUI.getCoords(pos, padLeft, padTop, fretStep, stringStep)
                : { x: pos.fret === 0 ? padLeft - 24 : padLeft + (pos.fret - 0.5) * fretStep, y: padTop + pos.stringIndex * stringStep };
            const progress = Math.max(0, imp.life / imp.maxLife);
            const expand = (1 - progress) * 34;
            ctx.save();
            ctx.beginPath();
            ctx.arc(coords.x, coords.y, 17 + expand, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(16, 185, 129, ${progress})`;
            ctx.lineWidth = 4.5 * progress;
            ctx.stroke();
            ctx.restore();
        }

        // Live-Intonations-Indikator aus FretboardUI (< / > oder grüner Ring)
        if (this.livePitch.midi !== null && now - this.livePitch.updatedAt < 450 && this.fretUI) {
            const dPos = this.getNoteFingering(this.livePitch.midi);
            if (dPos && dPos.fret <= fretCount) {
                const coords = this.fretUI.getCoords(dPos, padLeft, padTop, fretStep, stringStep);
                const pool = this.getActiveChordMidis();
                const targetMid = this.getEligibleNotes()[0]?.midi ?? null;
                this.fretUI.drawDetectedIndicator(ctx, coords.x, coords.y, fretStep, this.livePitch.midi, this.livePitch.cents, targetMid, pool);
            }
        }

        ctx.restore();
    }

    drawIntegratedFeedbackStrip(ctx, W, H, now) {
        if (!this.running) return;
        const liveValid = this.livePitch.midi !== null && now - this.livePitch.updatedAt < 450;
        const eligible = this.getEligibleNotes();
        const remainingStr = eligible.length > 0
            ? eligible.map(n => n.label).join(' · ')
            : '✓ Alle getroffen!';
        let micTxt = '🎤 Spiele einen offenen Akkordton';
        let accent = '#fbbf24';
        let bg = 'rgba(15, 23, 42, 0.90)';
        if (liveValid) {
            const matchNote = eligible.find(n => Math.abs((this.livePitch.floatMidi ?? this.livePitch.midi) - n.midi) * 100 <= 45);
            const playedLabel = `${this.getMidiName(this.livePitch.midi)} (${this.livePitch.cents >= 0 ? '+' : ''}${this.livePitch.cents}c)`;
            if (matchNote) {
                micTxt = `🎤 ${playedLabel} · ✓ TREFFER ${matchNote.label}!`;
                accent = '#34d399';
                bg = 'rgba(6, 78, 59, 0.92)';
            } else {
                const nearest = eligible.reduce((best, n) => (!best || Math.abs(n.midi - this.livePitch.midi) < Math.abs(best.midi - this.livePitch.midi) ? n : best), null);
                const dirHint = nearest
                    ? (this.livePitch.floatMidi < nearest.midi ? `▲ höher zu ${nearest.label}` : `▼ tiefer zu ${nearest.label}`)
                    : '';
                micTxt = `🎤 ${playedLabel}${dirHint ? ' · ' + dirHint : ''}`;
                accent = '#f59e0b';
            }
        }

        const pillH = this.compactMobile ? 42 : 34;
        const pillW = this.compactMobile ? Math.min(W - 180, 500) : Math.min(W - 280, 620);
        const pillX = this.compactMobile ? W - pillW - 14 : (W - pillW) / 2;
        const pillY = H - pillH - 10;

        ctx.save();
        ctx.fillStyle = bg;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        roundRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = this.compactMobile
            ? '800 17px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
            : '700 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🎯 Offen: ${remainingStr}  |  ${micTxt}`, pillX + pillW / 2, pillY + pillH / 2);
        ctx.restore();
    }

    drawTopHud(ctx, W, now) {
        const chordLabel = this.activeChord
            ? `${this.activeChord.name} (${this.activeChord.midis.map(m => this.getMidiName(m)).join('–')})`
            : '–';
        const heartsLeft = Math.max(0, this.maxMisses - this.misses);
        const heartsStr = '❤️'.repeat(heartsLeft) + '🖤'.repeat(this.misses);
        const centStr = (this.livePitch.midi !== null && now - this.livePitch.updatedAt < 450)
            ? ` · ${this.getMidiName(this.livePitch.midi)} (${this.livePitch.cents >= 0 ? '+' : ''}${this.livePitch.cents}c)`
            : '';

        ctx.save();
        if (this.compactMobile) {
            const hudText = `⚔️ W.${this.waveNumber} · ${this.activeChord?.name || '–'} · x${this.combo} · ${heartsStr} · ★ ${this.score}`;
            ctx.font = '800 19px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            const pillW = Math.min(W - 24, ctx.measureText(hudText).width + 36);
            const pillX = (W - pillW) / 2;
            const pillY = 14;
            ctx.fillStyle = 'rgba(13, 18, 28, 0.88)';
            ctx.strokeStyle = 'rgba(218, 178, 92, 0.65)';
            ctx.lineWidth = 2;
            roundRectPath(ctx, pillX, pillY, pillW, 44, 22);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#f0f2f5';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(hudText, W / 2, pillY + 22);
            ctx.restore();
            return;
        }

        const hudText = `⚔️ Akkord-Ninja · Welle ${this.waveNumber} · ${chordLabel}${centStr} · Combo x${this.combo} · ${heartsStr} · Score: ${this.score}`;
        ctx.font = '600 17px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        const textW = ctx.measureText(hudText).width;
        const pillW = Math.min(W - 48, textW + 42);
        const pillX = (W - pillW) / 2;
        const pillY = 18;

        ctx.fillStyle = 'rgba(13, 18, 28, 0.86)';
        ctx.strokeStyle = 'rgba(218, 178, 92, 0.62)';
        ctx.lineWidth = 1.8;
        roundRectPath(ctx, pillX, pillY, pillW, 40, 20);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f0f2f5';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(hudText, W / 2, pillY + 20);
        ctx.restore();
    }

    drawBanner(ctx, W) {
        ctx.save();
        ctx.font = '700 20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        const tw = ctx.measureText(this.bannerText).width;
        const bw = Math.min(W - 60, tw + 44);
        const bx = (W - bw) / 2;
        const by = 68;
        ctx.fillStyle = 'rgba(16, 185, 129, 0.20)';
        ctx.strokeStyle = 'rgba(110, 231, 183, 0.78)';
        ctx.lineWidth = 2;
        roundRectPath(ctx, bx, by, bw, 38, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ecfdf5';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.bannerText, W / 2, by + 19);
        ctx.restore();
    }

    /**
     * Kompakte Live-Vorschau für das Akkord-Ninja Start-Popup.
     */
    renderPreview(previewCanvas) {
        if (!previewCanvas) return;
        const previewCtx = previewCanvas.getContext('2d');
        if (!previewCtx) return;
        const W = previewCanvas.width || 540;
        const H = previewCanvas.height || 168;
        const savedCtx = this.ctx;
        const savedNotes = this.flyingNotes;
        const savedWave = this.waveNumber;
        const savedChord = this.activeChord;
        const savedBannerUntil = this.bannerUntilMs;
        const now = performance.now();
        const cfg = this.getSetConfig(this.setId);

        this.ctx = previewCtx;
        this.activeChord = cfg.chords[0];
        this.waveNumber = 1;
        this.bannerUntilMs = 0;
        this.flyingNotes = this.activeChord.midis.map((m, i) => {
            const sp = this.getStaffPos(m);
            const x = this.width * (0.36 + i * 0.18);
            const y = Math.max(82, Math.min(this.staffTopY + 5.5 * this.staffLineGap, sp.noteY));
            return {
                id: `prev_${i}`,
                index: i,
                midi: m,
                label: this.getMidiName(m),
                accidental: sp.accidental || '',
                x, y, targetX: x, targetY: y, startX: x, startY: y,
                phase: i === 0 ? 'sliced' : 'hover',
                tossedAtMs: now - 1000,
                hoverStartMs: now - 1200,
                hoverDurationMs: 5600,
                hoverPhaseOffset: i * 1.5,
                palette: FRUIT_PALETTES[i % FRUIT_PALETTES.length]
            };
        });

        previewCtx.save();
        previewCtx.clearRect(0, 0, W, H);
        previewCtx.scale(W / this.width, H / this.height);
        this.render(now);
        previewCtx.restore();

        this.ctx = savedCtx;
        this.flyingNotes = savedNotes;
        this.waveNumber = savedWave;
        this.activeChord = savedChord;
        this.bannerUntilMs = savedBannerUntil;
    }
}

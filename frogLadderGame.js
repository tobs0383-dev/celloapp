import { roundRectPath } from './noteFlightThemes.js';
import { FrogSoundEngine } from './frogLadderAudio.js';

const CELLO_STRINGS = Array.of(
    { name: 'A', openMidi: 57 },
    { name: 'D', openMidi: 50 },
    { name: 'G', openMidi: 43 },
    { name: 'C', openMidi: 36 }
);

const GUITAR_STRINGS = Array.of(
    { name: 'e', openMidi: 64 },
    { name: 'B', openMidi: 59 },
    { name: 'G', openMidi: 55 },
    { name: 'D', openMidi: 50 },
    { name: 'A', openMidi: 45 },
    { name: 'E', openMidi: 40 }
);

// Cello 1. Lage (inkl. Leersaiten 0 und Bünde 1..5)
const CELLO_SCALE_CATALOG = Array.of(
    {
        id: 'cello_cdur',
        label: 'C-Dur (1. Lage)',
        notes: [
            { midi: 36, stringIndex: 3, fret: 0 }, { midi: 38, stringIndex: 3, fret: 2 }, { midi: 40, stringIndex: 3, fret: 4 }, { midi: 41, stringIndex: 3, fret: 5 },
            { midi: 43, stringIndex: 2, fret: 0 }, { midi: 45, stringIndex: 2, fret: 2 }, { midi: 47, stringIndex: 2, fret: 4 }, { midi: 48, stringIndex: 2, fret: 5 },
            { midi: 50, stringIndex: 1, fret: 0 }, { midi: 52, stringIndex: 1, fret: 2 }, { midi: 53, stringIndex: 1, fret: 3 }, { midi: 55, stringIndex: 1, fret: 5 },
            { midi: 57, stringIndex: 0, fret: 0 }, { midi: 59, stringIndex: 0, fret: 2 }, { midi: 60, stringIndex: 0, fret: 3 }
        ]
    },
    {
        id: 'cello_gdur',
        label: 'G-Dur (1. Lage)',
        notes: [
            { midi: 36, stringIndex: 3, fret: 0 }, { midi: 38, stringIndex: 3, fret: 2 }, { midi: 40, stringIndex: 3, fret: 4 },
            { midi: 43, stringIndex: 2, fret: 0 }, { midi: 45, stringIndex: 2, fret: 2 }, { midi: 47, stringIndex: 2, fret: 4 }, { midi: 48, stringIndex: 2, fret: 5 },
            { midi: 50, stringIndex: 1, fret: 0 }, { midi: 52, stringIndex: 1, fret: 2 }, { midi: 54, stringIndex: 1, fret: 4 }, { midi: 55, stringIndex: 1, fret: 5 },
            { midi: 57, stringIndex: 0, fret: 0 }, { midi: 59, stringIndex: 0, fret: 2 }, { midi: 60, stringIndex: 0, fret: 3 }, { midi: 62, stringIndex: 0, fret: 5 }
        ]
    },
    {
        id: 'cello_ddur',
        label: 'D-Dur (1. Lage)',
        notes: [
            { midi: 38, stringIndex: 3, fret: 2 }, { midi: 40, stringIndex: 3, fret: 4 },
            { midi: 43, stringIndex: 2, fret: 0 }, { midi: 45, stringIndex: 2, fret: 2 }, { midi: 47, stringIndex: 2, fret: 4 },
            { midi: 50, stringIndex: 1, fret: 0 }, { midi: 52, stringIndex: 1, fret: 2 }, { midi: 54, stringIndex: 1, fret: 4 }, { midi: 55, stringIndex: 1, fret: 5 },
            { midi: 57, stringIndex: 0, fret: 0 }, { midi: 59, stringIndex: 0, fret: 2 }, { midi: 61, stringIndex: 0, fret: 4 }, { midi: 62, stringIndex: 0, fret: 5 }
        ]
    },
    {
        id: 'cello_fdur',
        label: 'F-Dur (1. Lage)',
        notes: [
            { midi: 36, stringIndex: 3, fret: 0 }, { midi: 38, stringIndex: 3, fret: 2 }, { midi: 40, stringIndex: 3, fret: 4 }, { midi: 41, stringIndex: 3, fret: 5 },
            { midi: 43, stringIndex: 2, fret: 0 }, { midi: 45, stringIndex: 2, fret: 2 }, { midi: 46, stringIndex: 2, fret: 3 }, { midi: 48, stringIndex: 2, fret: 5 },
            { midi: 50, stringIndex: 1, fret: 0 }, { midi: 52, stringIndex: 1, fret: 2 }, { midi: 53, stringIndex: 1, fret: 3 }, { midi: 55, stringIndex: 1, fret: 5 },
            { midi: 57, stringIndex: 0, fret: 0 }, { midi: 58, stringIndex: 0, fret: 1 }, { midi: 60, stringIndex: 0, fret: 3 }
        ]
    },
    {
        id: 'cello_amoll',
        label: 'A-Moll (1. Lage)',
        notes: [
            { midi: 36, stringIndex: 3, fret: 0 }, { midi: 38, stringIndex: 3, fret: 2 }, { midi: 40, stringIndex: 3, fret: 4 },
            { midi: 43, stringIndex: 2, fret: 0 }, { midi: 45, stringIndex: 2, fret: 2 }, { midi: 47, stringIndex: 2, fret: 4 }, { midi: 48, stringIndex: 2, fret: 5 },
            { midi: 50, stringIndex: 1, fret: 0 }, { midi: 52, stringIndex: 1, fret: 2 }, { midi: 53, stringIndex: 1, fret: 3 }, { midi: 55, stringIndex: 1, fret: 5 },
            { midi: 57, stringIndex: 0, fret: 0 }, { midi: 59, stringIndex: 0, fret: 2 }, { midi: 60, stringIndex: 0, fret: 3 }
        ]
    }
);

// Gitarre: Start ab 5. Bund auf der tiefen E-Saite (A2 = MIDI 45), Bünde 4..8
const GUITAR_SCALE_CATALOG = Array.of(
    {
        id: 'guitar_am_pent',
        label: 'A-Moll Pentatonik (ab 5. Bund E-Saite)',
        notes: [
            { midi: 45, stringIndex: 5, fret: 5 }, { midi: 48, stringIndex: 5, fret: 8 },
            { midi: 50, stringIndex: 4, fret: 5 }, { midi: 52, stringIndex: 4, fret: 7 },
            { midi: 55, stringIndex: 3, fret: 5 }, { midi: 57, stringIndex: 3, fret: 7 },
            { midi: 60, stringIndex: 2, fret: 5 }, { midi: 62, stringIndex: 2, fret: 7 },
            { midi: 64, stringIndex: 1, fret: 5 }, { midi: 67, stringIndex: 1, fret: 8 },
            { midi: 69, stringIndex: 0, fret: 5 }, { midi: 72, stringIndex: 0, fret: 8 }
        ]
    },
    {
        id: 'guitar_am_nat',
        label: 'A-Moll / C-Dur (5. Lage ab A2)',
        notes: [
            { midi: 45, stringIndex: 5, fret: 5 }, { midi: 47, stringIndex: 5, fret: 7 }, { midi: 48, stringIndex: 5, fret: 8 },
            { midi: 50, stringIndex: 4, fret: 5 }, { midi: 52, stringIndex: 4, fret: 7 }, { midi: 53, stringIndex: 4, fret: 8 },
            { midi: 55, stringIndex: 3, fret: 5 }, { midi: 57, stringIndex: 3, fret: 7 },
            { midi: 59, stringIndex: 2, fret: 4 }, { midi: 60, stringIndex: 2, fret: 5 }, { midi: 62, stringIndex: 2, fret: 7 },
            { midi: 64, stringIndex: 1, fret: 5 }, { midi: 65, stringIndex: 1, fret: 6 }, { midi: 67, stringIndex: 1, fret: 8 },
            { midi: 69, stringIndex: 0, fret: 5 }, { midi: 71, stringIndex: 0, fret: 7 }, { midi: 72, stringIndex: 0, fret: 8 }
        ]
    },
    {
        id: 'guitar_adur',
        label: 'A-Dur (5. Lage ab A2)',
        notes: [
            { midi: 45, stringIndex: 5, fret: 5 }, { midi: 47, stringIndex: 5, fret: 7 },
            { midi: 49, stringIndex: 4, fret: 4 }, { midi: 50, stringIndex: 4, fret: 5 }, { midi: 52, stringIndex: 4, fret: 7 },
            { midi: 54, stringIndex: 3, fret: 4 }, { midi: 56, stringIndex: 3, fret: 6 }, { midi: 57, stringIndex: 3, fret: 7 },
            { midi: 59, stringIndex: 2, fret: 4 }, { midi: 61, stringIndex: 2, fret: 6 }, { midi: 62, stringIndex: 2, fret: 7 },
            { midi: 64, stringIndex: 1, fret: 5 }, { midi: 66, stringIndex: 1, fret: 7 },
            { midi: 68, stringIndex: 0, fret: 4 }, { midi: 69, stringIndex: 0, fret: 5 }, { midi: 71, stringIndex: 0, fret: 7 }
        ]
    },
    {
        id: 'guitar_dmoll',
        label: 'D-Moll (5. Lage ab A2)',
        notes: [
            { midi: 45, stringIndex: 5, fret: 5 }, { midi: 46, stringIndex: 5, fret: 6 }, { midi: 48, stringIndex: 5, fret: 8 },
            { midi: 50, stringIndex: 4, fret: 5 }, { midi: 52, stringIndex: 4, fret: 7 }, { midi: 53, stringIndex: 4, fret: 8 },
            { midi: 55, stringIndex: 3, fret: 5 }, { midi: 57, stringIndex: 3, fret: 7 }, { midi: 58, stringIndex: 3, fret: 8 },
            { midi: 60, stringIndex: 2, fret: 5 }, { midi: 62, stringIndex: 2, fret: 7 },
            { midi: 64, stringIndex: 1, fret: 5 }, { midi: 65, stringIndex: 1, fret: 6 }, { midi: 67, stringIndex: 1, fret: 8 },
            { midi: 69, stringIndex: 0, fret: 5 }, { midi: 70, stringIndex: 0, fret: 6 }, { midi: 72, stringIndex: 0, fret: 8 }
        ]
    }
);

export const FROG_DIFFICULTIES = {
    easy: { id: 'easy', label: '🐢 Gemütlich (4,5 s · ±40 Cent · Bund-Hilfe)', flyTimeoutMs: 4500, toleranceCents: 40, holdMs: 320, showFretHint: true },
    normal: { id: 'normal', label: '🐸 Normal (3,0 s · ±28 Cent)', flyTimeoutMs: 3000, toleranceCents: 28, holdMs: 420, showFretHint: false },
    hard: { id: 'hard', label: '⚡ Flink (2,2 s · ±18 Cent)', flyTimeoutMs: 2200, toleranceCents: 18, holdMs: 500, showFretHint: false }
};

export const FROG_ROUND_DURATION_MS = 120000; // Exakt 2 Minuten

const QUIPS_TOO_LONG = Array.of(
    '😝 Nanana, Zunge zu lang!',
    '😜 Ha! Drüber geschnappt!',
    '🐝 Zu hoch – vorbei geschossen!',
    '😛 Viel zu lang, Froschi!'
);

const QUIPS_TOO_SHORT = Array.of(
    '😝 Zu kurz, schnapp daneben!',
    '🐝 Nanana, daneben – zu kurz!',
    '😜 Knapp verfehlt – zu tief!',
    '😛 Streck dich mehr, zu kurz!'
);

const QUIPS_SILENT = Array.of(
    '😴 Eingeschlafen? Ich flieg weg!',
    '🐝 Tschüssi, zu langsam!',
    '😜 Keinen Ton gespielt – weg bin ich!'
);

export function getFrogOutcomeTier(fliesCaught = 0, fliesEscaped = 0) {
    const caught = Math.max(0, Number(fliesCaught) || 0);
    const escaped = Math.max(0, Number(fliesEscaped) || 0);
    const totalFlies = caught + escaped;
    const catchRatePct = totalFlies > 0 ? Math.round((caught / totalFlies) * 100) : 0;

    if (caught > 0 && catchRatePct > 70) {
        return {
            key: 'gluecklich_fett',
            emoji: '👑',
            title: 'Glücklicher, fetter Frosch!',
            subtitle: `Fantastische ${catchRatePct}% Fang-Quote – pappsatt, kugelrund und selig!`,
            catchRatePct,
            totalFlies
        };
    }
    if (caught > 0 && catchRatePct > 40) {
        return {
            key: 'satt',
            emoji: '😋',
            title: 'Satter Frosch!',
            subtitle: `Gute ${catchRatePct}% Fang-Quote – dein Frosch lehnt sich zufrieden zurück.`,
            catchRatePct,
            totalFlies
        };
    }
    if (catchRatePct > 20) {
        return {
            key: 'hungrig',
            emoji: '🥺',
            title: 'Hungriger Frosch!',
            subtitle: `Nur ${catchRatePct}% Fang-Quote (21–40%) – der Bauch knurrt noch!`,
            catchRatePct,
            totalFlies
        };
    }
    return {
        key: 'verhungernd',
        emoji: '😵',
        title: 'Verhungernder Frosch!',
        subtitle: `Nur ${catchRatePct}% Fang-Quote (0–20%) – fast alle Fliegen sind entwischt!`,
        catchRatePct,
        totalFlies
    };
}

export class FrogLadderGame {
    constructor(canvas, { midiToNoteName = null, onCatch = null, onEscape = null, onGameOver = null, onLowSfx = null, onEventTip = null } = {}) {
        this.canvas = canvas;
        this.ctx = canvas ? canvas.getContext('2d') : null;
        this.midiToNoteName = midiToNoteName || ((m) => `M${m}`);
        this.onCatch = onCatch;
        this.onEscape = onEscape;
        this.onGameOver = onGameOver;
        this.onEventTip = onEventTip;

        this.compactMobile = false;
        this.isPortrait = false;
        this.width = 1280;
        this.height = 720;

        this.instrument = 'cello'; // 'cello' | 'guitar'
        this.difficultyId = 'normal';
        this.scaleMode = 'random';
        this.activeScale = CELLO_SCALE_CATALOG[0];

        this.running = false;
        this.paused = false;
        this.pausedAtMs = 0;
        this.firstFlyTipDone = false;
        this.firstEscapeTipDone = false;
        this.rafId = null;
        this.lastFrameMs = 0;

        // 2-Minuten-Spielzustand
        this.roundStartedAtMs = 0;
        this.remainingMs = FROG_ROUND_DURATION_MS;
        this.score = 0;
        this.fliesCaught = 0;
        this.fliesEscaped = 0;
        this.bellyFill = 0;
        this.streak = 0;
        this.bestStreak = 0;

        // Leiter & Frosch-Position
        this.ladderLeftX = 120;
        this.ladderRightX = 248;
        this.fretAreaStartX = 330;
        this.fretAreaEndX = 1140;

        this.frogRung = 1.5;
        this.targetFrogRung = 1.5;
        this.frogY = 360;
        this.chompUntilMs = 0;
        this.sadUntilMs = 0;

        // Zunge
        this.tongueTipX = this.ladderRightX - 18;
        this.tongueTargetX = this.ladderRightX - 18;
        this.tongueVisible = false;
        this.tongueTooLongRatio = 0;

        // Aktuelle Fliege & Sprechblasen
        this.activeFly = null;
        this.escapingFlies = new Array();
        this.nextFlyAtMs = 0;
        this.particles = new Array();
        this.floatingTexts = new Array();
        this.bannerText = '';
        this.bannerUntilMs = 0;

        // Live-Tonhöhe + Touch/Maus
        this.liveFloatMidi = null;
        this.liveMidi = null;
        this.liveCents = 0;
        this.lastPitchMs = 0;
        this.pointerDown = false;
        this.activePointerId = null;
        this.pointerControlUntilMs = 0;

        this.soundFx = new FrogSoundEngine({ onLowSfx });

        this.bindPointerControls();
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
            this.ladderLeftX = 82;
            this.ladderRightX = 166;
            this.fretAreaStartX = 212;
            this.fretAreaEndX = 668;
        } else if (this.compactMobile) {
            this.ladderLeftX = 96;
            this.ladderRightX = 192;
            this.fretAreaStartX = 248;
            this.fretAreaEndX = 886;
        } else {
            this.ladderLeftX = 120;
            this.ladderRightX = 248;
            this.fretAreaStartX = 330;
            this.fretAreaEndX = 1140;
        }
        this.frogY = this.getRungY(this.frogRung);
        if (this.activeFly) {
            this.activeFly.targetX = this.fretToX(this.activeFly.fret);
            this.activeFly.targetY = this.getRungY(this.activeFly.stringIndex);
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
            if (this.roundStartedAtMs > 0) this.roundStartedAtMs += delta;
            if (this.nextFlyAtMs > 0) this.nextFlyAtMs += delta;
            if (this.chompUntilMs > 0) this.chompUntilMs += delta;
            if (this.sadUntilMs > 0) this.sadUntilMs += delta;
            if (this.bannerUntilMs > 0) this.bannerUntilMs += delta;
            if (this.lastPitchMs > 0) this.lastPitchMs += delta;
            if (this.pointerControlUntilMs > 0) this.pointerControlUntilMs += delta;
            if (this.activeFly) {
                this.activeFly.spawnedAtMs += delta;
                this.activeFly.hoverStartedAtMs += delta;
            }
        }
    }

    getScaleCatalog(inst = this.instrument) {
        return inst === 'guitar' ? GUITAR_SCALE_CATALOG : CELLO_SCALE_CATALOG;
    }

    configure({ instrument = null, difficultyId = null, scaleMode = null } = {}) {
        if (instrument === 'guitar' || instrument === 'cello') {
            this.instrument = instrument;
        }
        if (difficultyId && FROG_DIFFICULTIES[difficultyId]) {
            this.difficultyId = difficultyId;
        }
        if (scaleMode) {
            this.scaleMode = scaleMode;
        }
        this.pickActiveScale({ forceFirstGuitarNote: false });
    }

    pickActiveScale() {
        const cat = this.getScaleCatalog();
        if (this.scaleMode && this.scaleMode !== 'random') {
            const found = cat.find(s => s.id === this.scaleMode);
            if (found) {
                this.activeScale = found;
                return;
            }
        }
        const idx = Math.floor(Math.random() * cat.length);
        this.activeScale = cat[idx] || cat[0];
    }

    getStrings() {
        return this.instrument === 'guitar' ? GUITAR_STRINGS : CELLO_STRINGS;
    }

    getFretBounds() {
        if (this.instrument === 'guitar') {
            return { minFret: 4, maxFret: 8, anchorFret: 5 };
        }
        return { minFret: 0, maxFret: 5, anchorFret: 0 };
    }

    getRungY(stringIndex) {
        const count = this.getStrings().length;
        const topY = this.compactMobile
            ? (this.isPortrait ? (count === 6 ? 162 : 185) : (count === 6 ? 108 : 122))
            : (count === 6 ? 132 : 158);
        const bottomY = this.compactMobile
            ? (this.isPortrait ? (count === 6 ? 760 : 730) : (count === 6 ? 430 : 412))
            : (count === 6 ? 610 : 582);
        if (count <= 1) return (topY + bottomY) / 2;
        const step = (bottomY - topY) / (count - 1);
        return topY + stringIndex * step;
    }

    fretToX(fret) {
        const { minFret, maxFret } = this.getFretBounds();
        const span = Math.max(1, maxFret - minFret);
        const norm = (fret - minFret) / span;
        return this.fretAreaStartX + 46 + norm * (this.fretAreaEndX - this.fretAreaStartX - 92);
    }

    bindPointerControls() {
        if (!this.canvas) return;
        const mapPointer = (clientX) => {
            const rect = this.canvas.getBoundingClientRect();
            if (!rect.width || !this.activeFly) return;
            const canvasX = ((clientX - rect.left) / rect.width) * this.width;
            const flyX = this.activeFly.targetX;
            const pxPerSemitone = 95;
            const offsetSemis = (canvasX - flyX) / pxPerSemitone;
            const simFloatMidi = this.activeFly.midi + Math.max(-6, Math.min(6, offsetSemis));
            const rounded = Math.round(simFloatMidi);
            const cents = Math.round((simFloatMidi - rounded) * 100);
            const now = performance.now();
            this.liveFloatMidi = simFloatMidi;
            this.liveMidi = rounded;
            this.liveCents = cents;
            this.lastPitchMs = now;
            this.pointerControlUntilMs = now + 260;
        };

        this.canvas.addEventListener('pointerdown', (e) => {
            if (!this.running) return;
            this.pointerDown = true;
            this.activePointerId = e.pointerId;
            try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
            mapPointer(e.clientX);
        });
        this.canvas.addEventListener('pointermove', (e) => {
            if (!this.running || !this.pointerDown || e.pointerId !== this.activePointerId) return;
            mapPointer(e.clientX);
        });
        const release = (e) => {
            if (!this.pointerDown || e.pointerId !== this.activePointerId) return;
            this.pointerDown = false;
            this.activePointerId = null;
        };
        this.canvas.addEventListener('pointerup', release);
        this.canvas.addEventListener('pointercancel', release);
    }

    startNewGame({ instrument = null, difficultyId = null, scaleMode = null } = {}) {
        this.configure({ instrument, difficultyId, scaleMode });
        this.pickActiveScale();

        const now = performance.now();
        this.roundStartedAtMs = now;
        this.remainingMs = FROG_ROUND_DURATION_MS;
        this.score = 0;
        this.fliesCaught = 0;
        this.fliesEscaped = 0;
        this.bellyFill = 0;
        this.streak = 0;
        this.bestStreak = 0;
        this.firstGuitarSpawnDone = false;

        this.activeFly = null;
        this.escapingFlies = new Array();
        this.particles = new Array();
        this.floatingTexts = new Array();
        this.chompUntilMs = 0;
        this.sadUntilMs = 0;
        this.liveFloatMidi = null;
        this.liveMidi = null;
        this.liveCents = 0;
        this.lastPitchMs = 0;
        this.paused = false;
        this.pausedAtMs = 0;
        this.firstFlyTipDone = false;
        this.firstEscapeTipDone = false;

        this.frogRung = this.instrument === 'guitar' ? 5 : 1;
        this.targetFrogRung = this.frogRung;
        this.frogY = this.getRungY(this.frogRung);
        this.tongueTipX = this.ladderRightX - 18;
        this.tongueTargetX = this.tongueTipX;
        this.tongueVisible = false;

        this.soundFx.ensureResumed();
        this.spawnNextFly(now);
        this.bannerText = `🐸 Tonleiter: ${this.activeScale.label} · 2 Minuten!`;
        this.bannerUntilMs = now + 2600;
        this.startLoop();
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

    onPitchSample(res) {
        const now = performance.now();
        if (this.pointerDown || now < this.pointerControlUntilMs) return;
        if (!res || !Number.isFinite(res.midi)) return;
        const cents = Number(res.cents) || 0;
        this.liveFloatMidi = res.midi + cents / 100;
        this.liveMidi = Math.round(res.midi);
        this.liveCents = Math.round(cents);
        this.lastPitchMs = now;
    }

    onPreSteerHint(hint) {
        const now = performance.now();
        if (!this.running || this.paused || !this.activeFly) return;
        if (this.pointerDown || now < this.pointerControlUntilMs) return;
        if (!hint || !Number.isFinite(hint.rawFloatMidi)) return;
        const base = Number.isFinite(hint.prevFloatMidi) ? hint.prevFloatMidi : (this.liveFloatMidi ?? this.activeFly.midi);
        const diff = hint.rawFloatMidi - base;
        if (Math.abs(diff) < 0.75) return;
        const step = Math.max(-2.8, Math.min(2.8, diff * 0.5));
        this.liveFloatMidi = base + step;
        this.lastPitchMs = now;
    }

    spawnNextFly(now = performance.now()) {
        const pool = this.activeScale?.notes || CELLO_SCALE_CATALOG[0].notes;
        let pick = null;

        // Bei Gitarre starten wir sauber auf dem 5. Bund der tiefen E-Saite (A2)
        if (this.instrument === 'guitar' && !this.firstGuitarSpawnDone) {
            this.firstGuitarSpawnDone = true;
            pick = pool.find(n => n.stringIndex === 5 && n.fret === 5) || pool[0];
        } else {
            const candidates = pool.length > 1 && this.activeFly
                ? pool.filter(n => n.midi !== this.activeFly.midi)
                : pool;
            pick = candidates[Math.floor(Math.random() * candidates.length)] || pool[0];
        }

        const diff = FROG_DIFFICULTIES[this.difficultyId] || FROG_DIFFICULTIES.normal;
        const targetX = this.fretToX(pick.fret);
        const targetY = this.getRungY(pick.stringIndex);

        this.targetFrogRung = pick.stringIndex;
        this.activeFly = {
            id: `${now}_${pick.midi}`,
            midi: pick.midi,
            label: this.midiToNoteName(pick.midi),
            stringIndex: pick.stringIndex,
            stringName: this.getStrings()[pick.stringIndex]?.name || '',
            fret: pick.fret,
            startX: this.width + 70,
            startY: targetY - 80 + (Math.random() * 160),
            x: this.width + 70,
            y: targetY,
            targetX,
            targetY,
            spawnedAtMs: now,
            flyInMs: 360,
            hoverStartedAtMs: now + 360,
            timeoutMs: diff.flyTimeoutMs,
            holdMs: 0,
            requiredHoldMs: diff.holdMs,
            tooLongFrames: 0,
            tooShortFrames: 0,
            silentFrames: 0,
            lastRel: 0
        };
        this.soundFx.playFlyBuzz();
        if (!this.firstFlyTipDone) {
            this.firstFlyTipDone = true;
            if (this.onEventTip) this.onEventTip('fl_first_fly', { fly: this.activeFly });
        }
    }

    finishRound() {
        this.stopLoop();
        const tier = getFrogOutcomeTier(this.fliesCaught, this.fliesEscaped);
        if (tier.key === 'satt' || tier.key === 'gluecklich_fett') {
            this.soundFx.playBelch();
        } else {
            this.soundFx.playFailCartoon();
        }
        if (this.onGameOver) {
            this.onGameOver({
                score: this.score,
                fliesCaught: this.fliesCaught,
                fliesEscaped: this.fliesEscaped,
                totalFlies: tier.totalFlies,
                catchRatePct: tier.catchRatePct,
                bestStreak: this.bestStreak,
                scaleLabel: this.activeScale?.label || '',
                tier
            });
        }
    }

    update(dt, now) {
        this.remainingMs = Math.max(0, FROG_ROUND_DURATION_MS - (now - this.roundStartedAtMs));
        if (this.remainingMs <= 0) {
            this.finishRound();
            return;
        }

        // Frosch gleitet/hüpft auf die aktuelle Leiter-Sprosse
        this.frogRung += (this.targetFrogRung - this.frogRung) * Math.min(1, dt * 11);
        this.frogY = this.getRungY(this.frogRung);

        const mouthX = this.ladderRightX - 10;
        if (this.pointerDown) {
            this.lastPitchMs = now;
        }
        const isLive = (now - this.lastPitchMs) < 220 && this.liveFloatMidi !== null;
        const diffCfg = FROG_DIFFICULTIES[this.difficultyId] || FROG_DIFFICULTIES.normal;

        if (this.activeFly) {
            const fly = this.activeFly;
            const sinceSpawn = now - fly.spawnedAtMs;

            if (sinceSpawn < fly.flyInMs) {
                const t = sinceSpawn / fly.flyInMs;
                const ease = 1 - Math.pow(1 - t, 3);
                fly.x = fly.startX + (fly.targetX - fly.startX) * ease;
                fly.y = fly.startY + (fly.targetY - fly.startY) * ease;
            } else {
                const hoverElapsed = now - fly.hoverStartedAtMs;
                const remaining = fly.timeoutMs - hoverElapsed;
                const buzz = Math.sin(now * 0.025) * 4;
                const panic = remaining < 900 ? Math.sin(now * 0.08) * 5 : 0;
                fly.x = fly.targetX + panic;
                fly.y = fly.targetY + buzz;

                // Zunge & Ton-Auswertung
                if (isLive) {
                    this.tongueVisible = true;
                    const diffSemis = this.liveFloatMidi - fly.midi;
                    const diffCents = Math.abs(diffSemis * 100);
                    fly.lastRel = diffSemis;

                    // Zungenlänge proportional zur Tonhöhe relativ zur Fliege
                    const distToFly = fly.targetX - mouthX;
                    if (diffCents <= diffCfg.toleranceCents) {
                        // Ton stimmt! Zungenspitze klebt an der Fliege
                        this.tongueTargetX = fly.x;
                        this.tongueTooLongRatio = 0;
                        fly.holdMs += dt * 1000;

                        if (fly.holdMs >= fly.requiredHoldMs) {
                            this.catchActiveFly(now);
                            return;
                        }
                    } else if (diffSemis > 0) {
                        // Zu hoch -> Zunge ist ZU LANG (schießt über die Fliege hinaus!)
                        fly.tooLongFrames += 1;
                        fly.holdMs = Math.max(0, fly.holdMs - dt * 650);
                        const extra = Math.min(340, 46 + diffSemis * 78);
                        this.tongueTargetX = Math.min(this.width - 36, fly.targetX + extra);
                        this.tongueTooLongRatio = Math.min(1, extra / 220);
                    } else {
                        // Zu tief -> Zunge ist ZU KURZ (erreicht die Fliege nicht!)
                        fly.tooShortFrames += 1;
                        fly.holdMs = Math.max(0, fly.holdMs - dt * 650);
                        const ratio = Math.max(0.14, 1 + diffSemis / 5.5);
                        this.tongueTargetX = mouthX + Math.min(distToFly - 38, distToFly * ratio);
                        this.tongueTooLongRatio = 0;
                    }
                } else {
                    // Stille -> Zunge fährt wieder in den Mund ein!
                    fly.silentFrames += 1;
                    fly.holdMs = Math.max(0, fly.holdMs - dt * 900);
                    this.tongueTargetX = mouthX;
                    this.tongueTooLongRatio = 0;
                    if (Math.abs(this.tongueTipX - mouthX) < 6) {
                        this.tongueVisible = false;
                    }
                }

                if (remaining <= 0) {
                    this.escapeActiveFly(now);
                }
            }
        } else {
            this.tongueTargetX = mouthX;
            if (Math.abs(this.tongueTipX - mouthX) < 6) {
                this.tongueVisible = false;
            }
            if (this.nextFlyAtMs > 0 && now >= this.nextFlyAtMs) {
                this.nextFlyAtMs = 0;
                this.spawnNextFly(now);
            }
        }

        // Weiche, aber direkte Zungen-Animation
        const tongueLerp = isLive ? Math.min(1, dt * 28) : Math.min(1, dt * 18);
        this.tongueTipX += (this.tongueTargetX - this.tongueTipX) * tongueLerp;

        // Entkommene Fliegen mit Sprechblase
        for (let i = this.escapingFlies.length - 1; i >= 0; i--) {
            const ef = this.escapingFlies[i];
            ef.x += ef.vx * dt;
            ef.y += ef.vy * dt;
            ef.vy -= 140 * dt;
            ef.life -= dt;
            if (ef.life <= 0) this.escapingFlies.splice(i, 1);
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 260 * dt;
            p.life -= dt;
            if (p.life <= 0) this.particles.splice(i, 1);
        }
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.y -= 36 * dt;
            ft.life -= dt;
            if (ft.life <= 0) this.floatingTexts.splice(i, 1);
        }
    }

    catchActiveFly(now) {
        const fly = this.activeFly;
        if (!fly) return;
        this.activeFly = null;
        this.fliesCaught += 1;
        this.bellyFill = Math.min(18, this.bellyFill + 1);
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const pts = 15 + Math.min(25, (this.streak - 1) * 3);
        this.score += pts;
        this.chompUntilMs = now + 450;
        this.tongueVisible = false;
        this.tongueTipX = this.ladderRightX - 10;
        this.tongueTargetX = this.tongueTipX;
        this.nextFlyAtMs = now + 380;

        for (let i = 0; i < 16; i++) {
            const ang = (Math.PI * 2 * i) / 16;
            const spd = 70 + Math.random() * 140;
            this.particles.push({
                x: fly.x,
                y: fly.y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 30,
                size: 3 + Math.random() * 4,
                color: i % 2 === 0 ? '#4ade80' : '#fde047',
                life: 0.65,
                maxLife: 0.65
            });
        }
        this.floatingTexts.push({
            x: fly.x,
            y: fly.y - 30,
            text: `😋 *SCHMATZ!* ${fly.label} +${pts}`,
            color: '#6ee7b7',
            life: 1.2
        });
        this.soundFx.playYum();
        if (this.onCatch) this.onCatch({ fly, score: this.score, fliesCaught: this.fliesCaught });
    }

    escapeActiveFly(now) {
        const fly = this.activeFly;
        if (!fly) return;
        this.activeFly = null;
        this.fliesEscaped += 1;
        if (this.bellyFill > 0) {
            this.bellyFill = Math.max(0, this.bellyFill - 1);
            this.floatingTexts.push({
                x: (this.ladderLeftX + this.ladderRightX) / 2,
                y: this.frogY - 38,
                text: '📉 abgenommen!',
                color: '#fca5a5',
                life: 1.05
            });
        }
        this.streak = 0;
        this.sadUntilMs = now + 650;
        this.nextFlyAtMs = now + 750;
        this.soundFx.playCheekyLaugh();

        let quip;
        if (fly.tooLongFrames === 0 && fly.tooShortFrames === 0) {
            quip = QUIPS_SILENT[this.fliesEscaped % QUIPS_SILENT.length];
        } else if (fly.tooLongFrames > fly.tooShortFrames || (fly.tooLongFrames === fly.tooShortFrames && fly.lastRel > 0)) {
            quip = QUIPS_TOO_LONG[this.fliesEscaped % QUIPS_TOO_LONG.length];
        } else {
            quip = QUIPS_TOO_SHORT[this.fliesEscaped % QUIPS_TOO_SHORT.length];
        }

        this.escapingFlies.push({
            x: fly.x,
            y: fly.y,
            vx: 190,
            vy: -130,
            quip,
            tooLong: fly.tooLongFrames > fly.tooShortFrames || (fly.tooLongFrames === fly.tooShortFrames && fly.lastRel > 0),
            silent: fly.tooLongFrames === 0 && fly.tooShortFrames === 0,
            life: 1.55,
            maxLife: 1.55
        });

        if (!this.firstEscapeTipDone) {
            this.firstEscapeTipDone = true;
            if (this.onEventTip) this.onEventTip('fl_first_escape', { fly });
        }
        if (this.onEscape) this.onEscape({ fly, quip });
    }

    render(now = performance.now()) {
        const ctx = this.ctx;
        if (!ctx) return;
        const W = this.width;
        const H = this.height;

        ctx.save();
        this.drawPondBackdrop(ctx, W, H, now);
        this.drawFingerboardLanes(ctx, W, H);
        this.drawWoodenLadder(ctx, now);
        this.drawTongue(ctx, now);
        this.drawComicFrogOnLadder(ctx, now);
        this.drawActiveFly(ctx, now);
        this.drawEscapingFlies(ctx, now);
        this.drawEffects(ctx);
        this.drawIntegratedFeedbackBar(ctx, W, H, now);
        this.drawComicFrame(ctx, W, H);
        this.drawTopHud(ctx, W, now);

        if (now < this.bannerUntilMs && this.bannerText) {
            this.drawBanner(ctx, W);
        }
        ctx.restore();
    }

    drawPondBackdrop(ctx, W, H, now) {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, '#0f272e');
        grad.addColorStop(0.55, '#133a38');
        grad.addColorStop(1, '#0c2420');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Weiche Mond-/Teich-Sonnen-Scheibe hinten rechts
        const sun = ctx.createRadialGradient(W * 0.78, 175, 16, W * 0.78, 175, 220);
        sun.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
        sun.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = sun;
        ctx.fillRect(0, 0, W, H);

        // Seerosenblätter & Schilf im Comic-Cutout-Stil unten
        ctx.fillStyle = '#0f3d2e';
        ctx.fillRect(0, H - 72, W, 72);
        const pads = [140, 390, 670, 960, 1170];
        pads.forEach((px, idx) => {
            const py = H - 36 + (idx % 2) * 8;
            ctx.save();
            ctx.beginPath();
            ctx.ellipse(px, py, 64, 15, 0, 0.25, Math.PI * 1.9);
            ctx.fillStyle = idx % 2 === 0 ? '#15803d' : '#166534';
            ctx.strokeStyle = '#f5eedc';
            ctx.lineWidth = 2;
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        });

        // Leichtes Wasser-Glitzern
        ctx.fillStyle = 'rgba(110, 231, 183, 0.14)';
        for (let i = 0; i < 6; i++) {
            const wx = 340 + i * 165 + Math.sin(now * 0.001 + i) * 14;
            ctx.fillRect(wx, H - 52 + (i % 2) * 18, 44, 3);
        }
    }

    drawFingerboardLanes(ctx, W, H) {
        const strings = this.getStrings();
        const { minFret, maxFret } = this.getFretBounds();

        // Vertikale Bund-Orientierungslinien im Teich
        const laneTop = Math.max(76, this.getRungY(0) - 44);
        const laneBot = Math.min(H - 76, this.getRungY(strings.length - 1) + 40);
        ctx.save();
        for (let f = minFret; f <= maxFret; f++) {
            const fx = this.fretToX(f);
            const isAnchor = (this.instrument === 'guitar' && f === 5) || (this.instrument === 'cello' && f === 0);
            ctx.strokeStyle = isAnchor ? 'rgba(250, 204, 21, 0.34)' : 'rgba(148, 163, 184, 0.18)';
            ctx.lineWidth = isAnchor ? 3 : 1.5;
            ctx.setLineDash(isAnchor ? [] : [5, 5]);
            ctx.beginPath();
            ctx.moveTo(fx, laneTop);
            ctx.lineTo(fx, laneBot);
            ctx.stroke();

            ctx.setLineDash([]);
            ctx.fillStyle = isAnchor ? '#fde047' : 'rgba(203, 213, 225, 0.72)';
            ctx.font = this.compactMobile
                ? (isAnchor ? '800 16px sans-serif' : '700 14px sans-serif')
                : (isAnchor ? '800 13px sans-serif' : '700 12px sans-serif');
            ctx.textAlign = 'center';
            const label = f === 0 ? 'Leer' : (this.compactMobile ? `B${f}` : `Bund ${f}`);
            ctx.fillText(label, fx, laneTop - 12);
        }

        // Saiten-Spuren von jeder Leiter-Sprosse nach rechts
        strings.forEach((str, idx) => {
            const sy = this.getRungY(idx);
            const isTargetLane = this.activeFly && this.activeFly.stringIndex === idx;
            ctx.strokeStyle = isTargetLane ? 'rgba(253, 224, 71, 0.42)' : 'rgba(148, 163, 184, 0.22)';
            ctx.lineWidth = isTargetLane ? 3 : 1.6 + idx * 0.35;
            ctx.beginPath();
            ctx.moveTo(this.ladderRightX, sy);
            ctx.lineTo(this.fretAreaEndX + 20, sy);
            ctx.stroke();
        });
        ctx.restore();
    }

    drawWoodenLadder(ctx) {
        const strings = this.getStrings();
        const topY = this.getRungY(0) - 42;
        const botY = this.getRungY(strings.length - 1) + 42;

        ctx.save();
        // Paper-Cutout-Kontur + Holzbalken links & rechts
        [this.ladderLeftX, this.ladderRightX].forEach((rx) => {
            ctx.fillStyle = '#f5eedc';
            ctx.strokeStyle = '#1b1713';
            ctx.lineWidth = 3;
            roundRectPath(ctx, rx - 12, topY - 4, 24, botY - topY + 8, 10);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#b45309';
            roundRectPath(ctx, rx - 8, topY, 16, botY - topY, 7);
            ctx.fill();
        });

        // 4 (Cello) oder 6 (Gitarre) Sprossen = Saiten
        strings.forEach((str, idx) => {
            const sy = this.getRungY(idx);
            const isActive = this.activeFly && this.activeFly.stringIndex === idx;
            ctx.fillStyle = '#f5eedc';
            ctx.strokeStyle = '#1b1713';
            ctx.lineWidth = 2.5;
            roundRectPath(ctx, this.ladderLeftX - 2, sy - 9, (this.ladderRightX - this.ladderLeftX) + 4, 18, 7);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = isActive ? '#fbbf24' : '#d97706';
            roundRectPath(ctx, this.ladderLeftX + 2, sy - 6, (this.ladderRightX - this.ladderLeftX) - 4, 12, 5);
            ctx.fill();

            // Saitenname links an der Sprosse
            ctx.beginPath();
            ctx.arc(this.ladderLeftX - 36, sy, 19, 0, Math.PI * 2);
            ctx.fillStyle = isActive ? '#fde047' : '#f5eedc';
            ctx.strokeStyle = '#1b1713';
            ctx.lineWidth = 2.8;
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#1b1713';
            ctx.font = '900 16px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(str.name, this.ladderLeftX - 36, sy);
        });
        ctx.restore();
    }

    drawTongue(ctx, now) {
        if (!this.tongueVisible) return;
        const mouthX = this.ladderRightX - 8;
        const mouthY = this.frogY - 6;
        const tipX = Math.max(mouthX + 4, this.tongueTipX);
        const wobble = this.tongueTooLongRatio > 0.1
            ? Math.sin(now * 0.03) * 14 * this.tongueTooLongRatio
            : Math.sin(now * 0.015) * 2;
        const tipY = mouthY + wobble;

        ctx.save();
        // Äußerer Comic-Rand
        ctx.strokeStyle = '#1b1713';
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mouthX, mouthY);
        ctx.quadraticCurveTo((mouthX + tipX) * 0.5, mouthY - wobble * 0.6, tipX, tipY);
        ctx.stroke();

        // Pinke Froschzunge
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(mouthX, mouthY);
        ctx.quadraticCurveTo((mouthX + tipX) * 0.5, mouthY - wobble * 0.6, tipX, tipY);
        ctx.stroke();

        // Klebrige Zungenspitze
        ctx.beginPath();
        ctx.arc(tipX, tipY, 9, 0, Math.PI * 2);
        ctx.fillStyle = '#f43f5e';
        ctx.strokeStyle = '#1b1713';
        ctx.lineWidth = 2.5;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    drawComicFrogOnLadder(ctx, now) {
        const fx = (this.ladderLeftX + this.ladderRightX) / 2;
        const fy = this.frogY - 8;
        const chomp = now < this.chompUntilMs;
        const totalSeen = this.fliesCaught + this.fliesEscaped;
        const tier = getFrogOutcomeTier(this.fliesCaught, this.fliesEscaped);
        const fatRatio = Math.max(0, Math.min(1, this.bellyFill / 12));
        const bodyRx = 16 + fatRatio * 28; // Dünn (16) -> rund & dick vollgefressen (44)
        const bodyRy = 23 + fatRatio * 7;
        const legRx = 9 + fatRatio * 7;
        const legRy = 5 + fatRatio * 4;
        const legOffsetX = Math.max(15, bodyRx * 0.72);
        const isStarving = this.bellyFill < 3;
        const isStuffed = this.bellyFill >= 9 && (totalSeen === 0 || tier.key === 'gluecklich_fett');
        const isSattOrMore = this.bellyFill >= 5 || tier.key === 'satt' || isStuffed;
        const shiverX = (this.bellyFill === 0 && !this.tongueVisible) ? Math.sin(now * 0.04) * 1.4 : 0;

        ctx.save();
        ctx.translate(fx + shiverX, fy);

        // Hinterbeine auf der Sprosse (wachsen mit)
        [-1, 1].forEach((side) => {
            ctx.fillStyle = '#f5eedc';
            ctx.strokeStyle = '#1b1713';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(side * legOffsetX, 16, legRx, legRy, side * 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = isStarving ? '#4d7c0f' : '#15803d';
            ctx.beginPath();
            ctx.ellipse(side * legOffsetX, 16, legRx - 2.5, legRy - 1.5, side * 0.3, 0, Math.PI * 2);
            ctx.fill();
        });

        // Frosch-Körper (startet dünn & hungrig, wird mit jedem Fang dicker bis vollgefressen!)
        ctx.fillStyle = '#f5eedc';
        ctx.strokeStyle = '#1b1713';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.ellipse(0, 4, bodyRx + 4, bodyRy + 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isStarving ? '#65a30d' : '#22c55e';
        ctx.beginPath();
        ctx.ellipse(0, 4, bodyRx, bodyRy, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Bauch (schmal & knochig beim Hungern -> prall & hellgrün beim Vollfressen)
        const bellyRx = Math.max(8, bodyRx * 0.68);
        const bellyRy = Math.max(10, bodyRy * 0.62);
        ctx.fillStyle = isStarving ? '#a3e635' : (isStuffed ? '#d9f99d' : '#bef264');
        ctx.beginPath();
        ctx.ellipse(3, 8, bellyRx, bellyRy, 0, 0, Math.PI * 2);
        ctx.fill();

        // Sichtbare Rippen bei hungrigem/dünnem Frosch (0..3 Fliegen)
        if (isStarving) {
            ctx.strokeStyle = 'rgba(27, 23, 19, 0.72)';
            ctx.lineWidth = 1.8;
            [-3, 4, 11].forEach((ry) => {
                ctx.beginPath();
                ctx.moveTo(-bellyRx * 0.55, ry);
                ctx.lineTo(bellyRx * 0.75, ry);
                ctx.stroke();
            });
        }

        // Kleine Goldkrone wenn vollgefressen ("glücklicher fetter Frosch")
        if (isStuffed) {
            ctx.fillStyle = '#fbbf24';
            ctx.strokeStyle = '#1b1713';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-10, -bodyRy - 2);
            ctx.lineTo(-8, -bodyRy - 15);
            ctx.lineTo(-2, -bodyRy - 7);
            ctx.lineTo(2, -bodyRy - 17);
            ctx.lineTo(6, -bodyRy - 7);
            ctx.lineTo(12, -bodyRy - 15);
            ctx.lineTo(14, -bodyRy - 2);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }

        // Kulleraugen (groß & flehend wenn hungrig, selig lächelnd wenn pappsatt)
        const eyeY = -bodyRy + 5;
        [-2, 11].forEach((ex) => {
            ctx.beginPath();
            ctx.arc(ex, eyeY, isStarving ? 9.5 : 8.8, 0, Math.PI * 2);
            ctx.fillStyle = isStarving ? '#65a30d' : '#22c55e';
            ctx.strokeStyle = '#1b1713';
            ctx.lineWidth = 2.4;
            ctx.fill();
            ctx.stroke();

            if (isStuffed && !this.tongueVisible && !chomp) {
                ctx.strokeStyle = '#1b1713';
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.arc(ex, eyeY + 1, 4.5, Math.PI * 1.15, Math.PI * 1.85);
                ctx.stroke();
            } else {
                ctx.beginPath();
                ctx.arc(ex, eyeY, isStarving ? 6.6 : 6.0, 0, Math.PI * 2);
                ctx.fillStyle = '#ffffff';
                ctx.fill();

                ctx.beginPath();
                ctx.arc(ex + 1.8, eyeY, isStarving ? 3.2 : 2.6, 0, Math.PI * 2);
                ctx.fillStyle = '#111827';
                ctx.fill();
            }
        });

        // Rosige Bäckchen wenn satt oder vollgefressen
        if (isSattOrMore) {
            ctx.fillStyle = isStuffed ? 'rgba(244, 63, 94, 0.45)' : 'rgba(244, 63, 94, 0.25)';
            ctx.beginPath();
            ctx.ellipse(Math.min(bodyRx - 6, 18), 2, 6, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // Mund (offen beim Schmatzen/Zunge, hängend bei Hunger, rundes Grinsen ab Satt)
        const mouthAnchorX = Math.max(11, Math.min(bodyRx - 2, 18));
        ctx.strokeStyle = '#1b1713';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        if (chomp || this.tongueVisible) {
            ctx.ellipse(mouthAnchorX, 0, 8, 6, 0, 0, Math.PI * 2);
            ctx.fillStyle = '#be123c';
            ctx.fill();
            ctx.stroke();
        } else if (now < this.sadUntilMs || this.fliesCaught === 0) {
            ctx.arc(mouthAnchorX - 2, 6, 6.5, Math.PI * 1.15, Math.PI * 1.88);
            ctx.stroke();
        } else {
            ctx.arc(mouthAnchorX - 3, -1, 8 + fatRatio * 4, 0.12 * Math.PI, 0.82 * Math.PI);
            ctx.stroke();
        }

        // Dezenter Hunger-Hinweis bei 0 gefangenen Fliegen (auf Handy als Icon statt winziger Schrift)
        if (this.fliesCaught === 0 && !this.tongueVisible) {
            if (this.compactMobile) {
                ctx.font = '20px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('🍽️', 0, -bodyRy - 14);
            } else {
                ctx.font = '800 11px sans-serif';
                ctx.fillStyle = '#fde68a';
                ctx.strokeStyle = '#1b1713';
                ctx.lineWidth = 3;
                ctx.strokeText('*knurr…*', 2, -bodyRy - 12);
                ctx.fillText('*knurr…*', 2, -bodyRy - 12);
            }
        }

        ctx.restore();
    }

    drawActiveFly(ctx, now) {
        const fly = this.activeFly;
        if (!fly) return;
        const diffCfg = FROG_DIFFICULTIES[this.difficultyId] || FROG_DIFFICULTIES.normal;

        ctx.save();
        ctx.translate(fly.x, fly.y);

        // Countdown-Ring (3s je nach Schwierigkeit)
        const hoverElapsed = Math.max(0, now - fly.hoverStartedAtMs);
        const timeFrac = Math.max(0, Math.min(1, 1 - hoverElapsed / fly.timeoutMs));
        ctx.beginPath();
        ctx.arc(0, 0, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * timeFrac);
        ctx.strokeStyle = timeFrac < 0.30 ? '#ef4444' : '#fde047';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Halte-Fortschrittsring innen (wenn Ton erkannt & in Toleranz)
        if (fly.holdMs > 0) {
            const holdFrac = Math.min(1, fly.holdMs / fly.requiredHoldMs);
            ctx.beginPath();
            ctx.arc(0, 0, 27, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * holdFrac);
            ctx.strokeStyle = '#4ade80';
            ctx.lineWidth = 5;
            ctx.stroke();
        }

        // Flatternde Comic-Flügel
        const flap = Math.sin(now * 0.065) * 0.35;
        [-1, 1].forEach((side) => {
            ctx.save();
            ctx.rotate(side * (0.4 + flap));
            ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
            ctx.strokeStyle = '#1b1713';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(side * 12, -14, 12, 7, side * 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        });

        // Fliegenkörper + Stickerrand (auf Handy vergrößert)
        const flyOuterR = this.compactMobile ? 23 : 17;
        const flyInnerR = this.compactMobile ? 19 : 13.5;
        ctx.beginPath();
        ctx.arc(0, 0, flyOuterR, 0, Math.PI * 2);
        ctx.fillStyle = '#f5eedc';
        ctx.strokeStyle = '#1b1713';
        ctx.lineWidth = 2.8;
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, flyInnerR, 0, Math.PI * 2);
        ctx.fillStyle = '#1e293b';
        ctx.fill();

        // Notenname (und optional Bund-Hilfe auf Gemütlich)
        const label = diffCfg.showFretHint ? `${fly.label}·B${fly.fret}` : fly.label;
        ctx.fillStyle = '#fde047';
        ctx.font = this.compactMobile
            ? (diffCfg.showFretHint ? '800 13px sans-serif' : '900 16px sans-serif')
            : (diffCfg.showFretHint ? '800 10px sans-serif' : '900 12px sans-serif');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 0, 1);

        ctx.restore();
    }

    drawEscapingFlies(ctx, now) {
        for (const ef of this.escapingFlies) {
            const alpha = Math.max(0, Math.min(1, ef.life / (ef.maxLife || 1)));
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(ef.x, ef.y);

            // Mini-Fliege flitzt davon
            ctx.beginPath();
            ctx.arc(0, 0, 11, 0, Math.PI * 2);
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = '#f5eedc';
            ctx.lineWidth = 2;
            ctx.fill();
            ctx.stroke();

            if (this.compactMobile) {
                // Auf Handy: großer Icon-/Kurz-Indikator statt kleiner Sprechblase
                const iconTag = ef.silent ? '💨 WEG!' : (ef.tooLong ? '⚡ ZU HOCH!' : '🐢 ZU KURZ!');
                ctx.font = '800 17px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
                const tw = ctx.measureText(iconTag).width;
                const bw = Math.max(96, tw + 22);
                ctx.fillStyle = 'rgba(127, 29, 29, 0.92)';
                ctx.strokeStyle = '#fca5a5';
                ctx.lineWidth = 2.2;
                roundRectPath(ctx, -bw / 2, -48, bw, 32, 14);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#fef2f2';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(iconTag, 0, -32);
                ctx.restore();
                continue;
            }

            // Freche Sprechblase (Desktop)
            ctx.font = '800 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            const tw = ctx.measureText(ef.quip).width;
            const bw = Math.max(120, tw + 24);
            const bx = -bw / 2;
            const by = -46;
            ctx.fillStyle = '#fff8e7';
            ctx.strokeStyle = '#1b1713';
            ctx.lineWidth = 2.4;
            roundRectPath(ctx, bx, by, bw, 30, 11);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#b91c1c';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(ef.quip, 0, by + 15);
            ctx.restore();
        }
    }

    drawEffects(ctx) {
        for (const p of this.particles) {
            const alpha = Math.max(0, Math.min(1, p.life / (p.maxLife || 1)));
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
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

    drawComicFrame(ctx, W, H) {
        ctx.save();
        ctx.strokeStyle = '#1b1713';
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, W - 10, H - 10);
        ctx.strokeStyle = '#f5eedc';
        ctx.lineWidth = 3;
        ctx.strokeRect(10, 10, W - 20, H - 20);
        ctx.restore();
    }

    drawIntegratedFeedbackBar(ctx, W, H, now) {
        if (!this.running || !this.activeFly) return;
        const fly = this.activeFly;
        const isLive = ((now - this.lastPitchMs) < 260 && this.liveFloatMidi !== null) || this.pointerDown || now < this.pointerControlUntilMs;
        const diffCfg = FROG_DIFFICULTIES[this.difficultyId] || FROG_DIFFICULTIES.normal;

        let dirMsg = `🎤 ${fly.stringName}-Saite · ${fly.fret === 0 ? 'Leer' : 'Bund ' + fly.fret}`;
        let accent = '#fde047';
        let bg = 'rgba(12, 24, 22, 0.90)';
        if (isLive) {
            const diffSemis = this.liveFloatMidi - fly.midi;
            const diffCents = Math.round(diffSemis * 100);
            const playedName = this.midiToNoteName(Math.round(this.liveFloatMidi));
            if (Math.abs(diffCents) <= diffCfg.toleranceCents) {
                dirMsg = `✓ SCHNAPP! ${playedName} halten`;
                accent = '#4ade80';
                bg = 'rgba(6, 78, 59, 0.94)';
            } else if (diffCents > 0) {
                dirMsg = `📏 Zunge ZU LANG (+${diffCents}c) → ▼ TIEFER`;
                accent = '#f97316';
                bg = 'rgba(67, 20, 7, 0.92)';
            } else {
                dirMsg = `📏 Zunge ZU KURZ (${diffCents}c) → ▲ HÖHER`;
                accent = '#fbbf24';
                bg = 'rgba(69, 26, 3, 0.92)';
            }
        }

        const pillH = this.compactMobile ? 44 : 36;
        const pillW = this.compactMobile ? Math.min(W - 180, 490) : Math.min(W - 260, 580);
        const pillX = this.compactMobile ? W - pillW - 14 : (W - pillW) / 2;
        const pillY = H - pillH - 12;

        ctx.save();
        ctx.fillStyle = bg;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.2;
        roundRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = this.compactMobile
            ? '800 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
            : '700 15px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🪰 ${fly.label} · ${dirMsg}`, pillX + pillW / 2, pillY + pillH / 2);
        ctx.restore();
    }

    drawTopHud(ctx, W, now) {
        const secTotal = Math.ceil(this.remainingMs / 1000);
        const mins = Math.floor(secTotal / 60);
        const secs = String(secTotal % 60).padStart(2, '0');
        const instStr = this.instrument === 'guitar' ? '🎸 Gitarre (5. Bund)' : '🎻 Cello (1. Lage)';
        const centStr = (this.liveMidi !== null && (now - this.lastPitchMs) < 350)
            ? ` · ${this.midiToNoteName(this.liveMidi)} (${this.liveCents >= 0 ? '+' : ''}${this.liveCents}c)`
            : '';
        const totalSeen = this.fliesCaught + this.fliesEscaped;
        const quoteStr = totalSeen > 0 ? ` (${Math.round((this.fliesCaught / totalSeen) * 100)}%)` : '';

        ctx.save();
        if (this.compactMobile) {
            const hudText = `🐸 ${mins}:${secs} · Ziel: ${this.activeFly?.label || '–'}${centStr} · 🪰 ${this.fliesCaught}/${totalSeen} · ★ ${this.score}`;
            ctx.font = '800 19px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            const pw = Math.min(W - 24, ctx.measureText(hudText).width + 36);
            const px = (W - pw) / 2;
            const py = 14;
            ctx.fillStyle = secTotal <= 10 ? 'rgba(127, 29, 29, 0.90)' : 'rgba(12, 24, 22, 0.88)';
            ctx.strokeStyle = secTotal <= 10 ? '#fca5a5' : 'rgba(250, 204, 21, 0.65)';
            ctx.lineWidth = 2;
            roundRectPath(ctx, px, py, pw, 44, 22);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#f8fafc';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(hudText, W / 2, py + 22);
            ctx.restore();
            return;
        }

        const hudText = `🐸 Frosch-Leiter · ⏱ ${mins}:${secs} · ${instStr} · ${this.activeScale?.label || ''}${centStr} · Gefangen: ${this.fliesCaught}/${totalSeen}${quoteStr} · Score: ${this.score}`;
        ctx.font = '600 16px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        const tw = ctx.measureText(hudText).width;
        const pw = Math.min(W - 44, tw + 40);
        const px = (W - pw) / 2;
        const py = 18;
        ctx.fillStyle = secTotal <= 10 ? 'rgba(127, 29, 29, 0.88)' : 'rgba(12, 24, 22, 0.86)';
        ctx.strokeStyle = secTotal <= 10 ? '#fca5a5' : 'rgba(250, 204, 21, 0.6)';
        ctx.lineWidth = 2;
        roundRectPath(ctx, px, py, pw, 38, 19);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(hudText, W / 2, py + 19);
        ctx.restore();
    }

    drawBanner(ctx, W) {
        ctx.save();
        ctx.font = '700 18px sans-serif';
        const tw = ctx.measureText(this.bannerText).width;
        const bw = Math.min(W - 180, tw + 44);
        const bx = (W - bw) / 2;
        const by = this.height - 54;
        ctx.fillStyle = 'rgba(6, 46, 36, 0.94)';
        ctx.strokeStyle = 'rgba(110, 231, 183, 0.85)';
        ctx.lineWidth = 2;
        roundRectPath(ctx, bx, by, bw, 36, 18);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ecfdf5';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.bannerText, W / 2, by + 18);
        ctx.restore();
    }

    renderPreview(previewCanvas) {
        if (!previewCanvas) return;
        const ctx = previewCanvas.getContext('2d');
        if (!ctx) return;
        const W = previewCanvas.width || 540;
        const H = previewCanvas.height || 168;
        const now = performance.now();

        ctx.save();
        this.drawPondBackdrop(ctx, W, H, now);
        ctx.strokeStyle = '#f5eedc';
        ctx.lineWidth = 2;
        // Mini-Leiter links
        const rungs = this.instrument === 'guitar' ? 6 : 4;
        for (let r = 0; r < rungs; r++) {
            const ry = 32 + r * ((H - 64) / Math.max(1, rungs - 1));
            ctx.fillStyle = '#d97706';
            ctx.fillRect(58, ry - 3, 56, 6);
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.25)';
            ctx.beginPath();
            ctx.moveTo(114, ry);
            ctx.lineTo(W - 32, ry);
            ctx.stroke();
        }
        ctx.fillStyle = '#b45309';
        ctx.fillRect(54, 18, 8, H - 36);
        ctx.fillRect(108, 18, 8, H - 36);

        // Mini-Zunge + Mini-Fliege
        const targetY = 32 + ((H - 64) / Math.max(1, rungs - 1));
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(98, targetY);
        ctx.lineTo(W * 0.64, targetY);
        ctx.stroke();

        ctx.fillStyle = '#22c55e';
        ctx.strokeStyle = '#1b1713';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(84, targetY, 18, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(W * 0.64, targetY, 12, 0, Math.PI * 2);
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#fde047';
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.font = '800 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.instrument === 'guitar' ? 'A2' : 'E3', W * 0.64, targetY);
        ctx.restore();
    }

    /**
     * Zeichnet am Rundenende eines von 4 ausdrucksstarken Comic-Frosch-Porträts:
     * verhungernd | hungrig | satt | gluecklich_fett
     */
    renderResultFrog(resultCanvas, tierKey = 'hungrig') {
        if (!resultCanvas) return;
        const ctx = resultCanvas.getContext('2d');
        if (!ctx) return;
        const W = resultCanvas.width || 440;
        const H = resultCanvas.height || 185;
        ctx.clearRect(0, 0, W, H);

        // Teich-Bühne
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0f272e');
        bg.addColorStop(1, '#134e4a');
        ctx.fillStyle = bg;
        roundRectPath(ctx, 4, 4, W - 8, H - 8, 14);
        ctx.fill();
        ctx.strokeStyle = '#f5eedc';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        const cx = W / 2;
        const cy = H * 0.56;

        ctx.save();
        ctx.translate(cx, cy);

        // Seerosenblatt unter dem Frosch
        ctx.beginPath();
        ctx.ellipse(0, 48, 118, 22, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#15803d';
        ctx.strokeStyle = '#1b1713';
        ctx.lineWidth = 3;
        ctx.fill();
        ctx.stroke();

        if (tierKey === 'verhungernd') {
            // Dünner, knochiger Frosch mit Schwindel-Augen & leerem Besteck
            ctx.fillStyle = '#f5eedc';
            ctx.strokeStyle = '#1b1713';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(0, 12, 26, 36, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#65a30d';
            ctx.beginPath();
            ctx.ellipse(0, 12, 21, 32, 0, 0, Math.PI * 2);
            ctx.fill();

            // Rippen-Linien
            ctx.strokeStyle = '#1b1713';
            ctx.lineWidth = 2;
            [-4, 6, 16].forEach(ry => {
                ctx.beginPath();
                ctx.moveTo(-12, ry);
                ctx.lineTo(12, ry);
                ctx.stroke();
            });

            // Schwindel-Augen
            [-14, 14].forEach(ex => {
                ctx.beginPath();
                ctx.arc(ex, -26, 11, 0, Math.PI * 2);
                ctx.fillStyle = '#ffffff';
                ctx.fill();
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(ex - 4, -30); ctx.lineTo(ex + 4, -22);
                ctx.moveTo(ex + 4, -30); ctx.lineTo(ex - 4, -22);
                ctx.stroke();
            });

            // Leere Sprechblase "Hunger..."
            ctx.fillStyle = '#fff8e7';
            roundRectPath(ctx, 44, -68, 126, 32, 10);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#b91c1c';
            ctx.font = '800 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('😫 *Magen knurrt!*', 107, -48);
        } else if (tierKey === 'hungrig') {
            // Schlanker Frosch mit großen Bettel-Augen
            ctx.fillStyle = '#22c55e';
            ctx.strokeStyle = '#1b1713';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(0, 12, 36, 32, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#bef264';
            ctx.beginPath();
            ctx.ellipse(0, 18, 22, 18, 0, 0, Math.PI * 2);
            ctx.fill();

            [-16, 16].forEach(ex => {
                ctx.beginPath();
                ctx.arc(ex, -24, 12, 0, Math.PI * 2);
                ctx.fillStyle = '#ffffff';
                ctx.fill();
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(ex, -23, 6, 0, Math.PI * 2);
                ctx.fillStyle = '#111827';
                ctx.fill();
            });
            ctx.beginPath();
            ctx.arc(0, 2, 10, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();

            ctx.fillStyle = '#fff8e7';
            roundRectPath(ctx, 48, -62, 122, 32, 10);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#b45309';
            ctx.font = '800 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🥺 Noch Nachschlag?', 109, -42);
        } else if (tierKey === 'satt') {
            // Runder, zufriedener Frosch
            ctx.fillStyle = '#22c55e';
            ctx.strokeStyle = '#1b1713';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(0, 10, 52, 38, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#bef264';
            ctx.beginPath();
            ctx.ellipse(0, 16, 36, 25, 0, 0, Math.PI * 2);
            ctx.fill();

            [-18, 18].forEach(ex => {
                ctx.beginPath();
                ctx.arc(ex, -28, 11, 0, Math.PI * 2);
                ctx.fillStyle = '#ffffff';
                ctx.fill();
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(ex, -28, 4.5, 0, Math.PI * 2);
                ctx.fillStyle = '#111827';
                ctx.fill();
            });
            ctx.beginPath();
            ctx.arc(0, -10, 16, 0.1 * Math.PI, 0.9 * Math.PI);
            ctx.stroke();

            ctx.fillStyle = '#ecfdf5';
            roundRectPath(ctx, 56, -64, 112, 32, 10);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#047857';
            ctx.font = '800 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('😌 Schön satt!', 112, -44);
        } else {
            // Glücklicher, fetter Königsfrosch mit Krone & riesigem Kugelbauch!
            ctx.fillStyle = '#f5eedc';
            ctx.strokeStyle = '#1b1713';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.ellipse(0, 10, 76, 46, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#22c55e';
            ctx.beginPath();
            ctx.ellipse(0, 10, 71, 42, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#d9f99d';
            ctx.beginPath();
            ctx.ellipse(0, 16, 52, 30, 0, 0, Math.PI * 2);
            ctx.fill();

            // Kleine Goldkrone
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.moveTo(-18, -42);
            ctx.lineTo(-14, -60);
            ctx.lineTo(-5, -48);
            ctx.lineTo(0, -64);
            ctx.lineTo(5, -48);
            ctx.lineTo(14, -60);
            ctx.lineTo(18, -42);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Selige Lach-Augen + rote Bäckchen
            [-22, 22].forEach(ex => {
                ctx.beginPath();
                ctx.arc(ex, -26, 9, Math.PI * 1.1, Math.PI * 1.9);
                ctx.stroke();
                ctx.fillStyle = 'rgba(244, 63, 94, 0.45)';
                ctx.beginPath();
                ctx.ellipse(ex * 1.6, -4, 9, 5, 0, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.beginPath();
            ctx.arc(0, -10, 22, 0.1 * Math.PI, 0.9 * Math.PI);
            ctx.stroke();

            ctx.fillStyle = '#fef3c7';
            roundRectPath(ctx, 64, -66, 132, 34, 10);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#b45309';
            ctx.font = '900 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('👑 QUAAAK! Pappsatt!', 130, -45);
        }

        ctx.restore();
    }
}

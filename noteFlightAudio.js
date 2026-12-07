import { DRUM_PATTERNS } from './metronome.js';

const EXTRA_GENRE_DRUMS = [
    {
        id: 'classic_chamber',
        genre: 'Classic',
        name: 'Klassik · Kammer-Groove',
        subdiv: 2,
        swing: false,
        steps: { kick: [0], snare: [], ch: [2, 4, 6], oh: [] }
    },
    {
        id: 'punk_fast',
        genre: 'Punk',
        name: 'Punk · 8tel Keller-Drive',
        subdiv: 2,
        swing: false,
        steps: { kick: [0, 3, 4, 7], snare: [2, 6], ch: [0, 1, 2, 3, 4, 5, 6, 7], oh: [0, 4] }
    },
    {
        id: 'synth_80s',
        genre: 'Synthwave',
        name: 'Synthwave · 80s Gated Pulse',
        subdiv: 2,
        swing: false,
        steps: { kick: [0, 4], snare: [2, 6], ch: [0, 1, 2, 3, 4, 5, 6, 7], oh: [7] }
    },
    {
        id: 'rave_4onfloor',
        genre: 'Rave',
        name: 'Rave · Four-on-the-Floor 138',
        subdiv: 2,
        swing: false,
        steps: { kick: [0, 2, 4, 6], snare: [2, 6], ch: [0, 4], oh: [1, 3, 5, 7] }
    },
    {
        id: 'goth_doom',
        genre: 'Goth',
        name: 'Goth · Kathedralen-Puls',
        subdiv: 2,
        swing: false,
        steps: { kick: [0, 5], snare: [4], ch: [2, 6], oh: [0] }
    }
];

export const THEME_BACKING_STYLES = {
    classic: {
        id: 'classic',
        badge: '🏛️ Klassik (Cembalo & Pizzicato)',
        drumId: 'classic_chamber',
        drumScale: 0.34,
        bassInst: 'string_pizz',
        padInst: 'strings_pad',
        pluckInst: 'harpsichord',
        defaultChords: [
            { bass: 36, notes: [48, 52, 55] }, // C
            { bass: 41, notes: [48, 53, 57] }, // F
            { bass: 43, notes: [47, 50, 55] }, // G
            { bass: 36, notes: [48, 52, 55] }  // C
        ]
    },
    rock: {
        id: 'rock',
        badge: '🎸 Rock (Power-Riff & Rock-Bass)',
        drumId: 'rock_drive',
        drumScale: 0.65,
        bassInst: 'rock_bass',
        padInst: 'power_guitar',
        pluckInst: 'rock_lead',
        defaultChords: [
            { bass: 36, notes: [48, 55, 60] }, // C5
            { bass: 43, notes: [50, 55, 59] }, // G5
            { bass: 33, notes: [45, 52, 57] }, // A5
            { bass: 41, notes: [48, 53, 57] }  // F5
        ]
    },
    punk: {
        id: 'punk',
        badge: '🧷 Punk (8tel-Bass & Stakkato)',
        drumId: 'punk_fast',
        drumScale: 0.68,
        bassInst: 'punk_pick',
        padInst: 'punk_chord',
        pluckInst: 'punk_riff',
        defaultChords: [
            { bass: 43, notes: [50, 55, 59] }, // G5
            { bass: 36, notes: [48, 52, 55] }, // C5
            { bass: 38, notes: [50, 54, 57] }, // D5
            { bass: 36, notes: [48, 52, 55] }  // C5
        ]
    },
    synthwave: {
        id: 'synthwave',
        badge: '🌆 Synthwave (80s Bass & Neon-Arp)',
        drumId: 'synth_80s',
        drumScale: 0.6,
        bassInst: 'synth_bass',
        padInst: 'warm_pad',
        pluckInst: 'synth_arp',
        defaultChords: [
            { bass: 33, notes: [45, 48, 52] }, // Am
            { bass: 41, notes: [48, 53, 57] }, // F
            { bass: 36, notes: [48, 52, 55] }, // C
            { bass: 43, notes: [47, 50, 55] }  // G
        ]
    },
    rave: {
        id: 'rave',
        badge: '🎧 Rave (Acid-Bass & Laser-Stabs)',
        drumId: 'rave_4onfloor',
        drumScale: 0.68,
        bassInst: 'acid_bass',
        padInst: 'trance_pad',
        pluckInst: 'rave_stab',
        defaultChords: [
            { bass: 38, notes: [50, 53, 57] }, // Dm
            { bass: 34, notes: [46, 50, 53] }, // Bb
            { bass: 36, notes: [48, 52, 55] }, // C
            { bass: 33, notes: [45, 49, 52] }  // A
        ]
    },
    goth: {
        id: 'goth',
        badge: '🦇 Goth (Kirchenorgel & Glocke)',
        drumId: 'goth_doom',
        drumScale: 0.56,
        bassInst: 'organ_bass',
        padInst: 'cathedral_organ',
        pluckInst: 'goth_bell',
        defaultChords: [
            { bass: 38, notes: [50, 53, 57] }, // Dm
            { bass: 43, notes: [50, 55, 58] }, // Gm
            { bass: 34, notes: [46, 50, 53] }, // Bb
            { bass: 33, notes: [45, 49, 52] }  // A
        ]
    }
};

/**
 * Maßgeschneiderte Akkordfolgen & Stile für Tonleiter- und Noten-Flug-Übungen.
 */
const TONLEITER_BACKINGS = {
    'midi/tonleitern/c_dur.mid': {
        label: '🎼 C-Dur Begleitung (C · Am · F · G)',
        drumId: 'pop_ballad',
        style: 'warm_major',
        chords: [
            { bass: 36, notes: [48, 52, 55] }, // C
            { bass: 33, notes: [45, 48, 52] }, // Am
            { bass: 41, notes: [48, 53, 57] }, // F
            { bass: 43, notes: [47, 50, 55] }  // G
        ]
    },
    'midi/tonleitern/g_dur.mid': {
        label: '🎼 G-Dur Begleitung (G · Em · C · D)',
        drumId: 'pop_ballad',
        style: 'folk_major',
        chords: [
            { bass: 43, notes: [50, 55, 59] }, // G
            { bass: 40, notes: [47, 52, 55] }, // Em
            { bass: 36, notes: [48, 52, 55] }, // C
            { bass: 38, notes: [50, 54, 57] }  // D
        ]
    },
    'midi/tonleitern/d_dur.mid': {
        label: '🎼 D-Dur Begleitung (D · Bm · G · A)',
        drumId: 'pop_ballad',
        style: 'warm_major',
        chords: [
            { bass: 38, notes: [50, 54, 57] }, // D
            { bass: 35, notes: [47, 50, 54] }, // Bm
            { bass: 43, notes: [50, 55, 59] }, // G
            { bass: 45, notes: [49, 52, 57] }  // A
        ]
    },
    'midi/tonleitern/f_dur.mid': {
        label: '🎼 F-Dur Begleitung (F · Dm · Bb · C)',
        drumId: 'pop_ballad',
        style: 'pastoral',
        chords: [
            { bass: 41, notes: [48, 53, 57] }, // F
            { bass: 38, notes: [50, 53, 57] }, // Dm
            { bass: 34, notes: [46, 50, 53] }, // Bb
            { bass: 36, notes: [48, 52, 55] }  // C
        ]
    },
    'midi/tonleitern/a_dur.mid': {
        label: '🎼 A-Dur Begleitung (A · F#m · D · E)',
        drumId: 'pop_ballad',
        style: 'folk_major',
        chords: [
            { bass: 45, notes: [52, 57, 61] }, // A
            { bass: 42, notes: [49, 54, 57] }, // F#m
            { bass: 38, notes: [50, 54, 57] }, // D
            { bass: 40, notes: [52, 56, 59] }  // E
        ]
    },
    'midi/tonleitern/g_moll.mid': {
        label: '🎼 G-Moll Begleitung (Gm · Eb · Cm · D)',
        drumId: 'pop_ballad',
        style: 'minor_lush',
        chords: [
            { bass: 43, notes: [50, 55, 58] }, // Gm
            { bass: 39, notes: [46, 51, 55] }, // Eb
            { bass: 36, notes: [48, 51, 55] }, // Cm
            { bass: 38, notes: [50, 54, 57] }  // D
        ]
    },
    'midi/tonleitern/a_moll.mid': {
        label: '🎼 A-Moll Begleitung (Am · F · Dm · E)',
        drumId: 'pop_ballad',
        style: 'minor_lush',
        chords: [
            { bass: 45, notes: [52, 57, 60] }, // Am
            { bass: 41, notes: [48, 53, 57] }, // F
            { bass: 38, notes: [50, 53, 57] }, // Dm
            { bass: 40, notes: [52, 56, 59] }  // E
        ]
    },
    'midi/tonleitern/c_moll_harm.mid': {
        label: '🎼 C-Moll Harm. Begleitung (Cm · Ab · Fm · G7)',
        drumId: 'jazz_bossa',
        style: 'harmonic_minor',
        chords: [
            { bass: 36, notes: [48, 51, 55] },     // Cm
            { bass: 44, notes: [48, 51, 56] },     // Ab
            { bass: 41, notes: [48, 53, 56] },     // Fm
            { bass: 43, notes: [47, 50, 53, 55] }  // G7 (mit Leitton H)
        ]
    },
    'midi/tonleitern/d_moll_harm.mid': {
        label: '🎼 D-Moll Harm. Begleitung (Dm · Bb · Gm · A7)',
        drumId: 'pop_ballad',
        style: 'harmonic_minor',
        chords: [
            { bass: 38, notes: [50, 53, 57] },     // Dm
            { bass: 34, notes: [46, 50, 53] },     // Bb
            { bass: 43, notes: [50, 55, 58] },     // Gm
            { bass: 45, notes: [49, 52, 55, 57] }  // A7 (mit Leitton C#)
        ]
    },
    'midi/tonleitern/a_moll_blues.mid': {
        label: '🎸 A-Moll Blues Begleitung (A7 · D7 · A7 · E7)',
        drumId: 'blues_shuffle',
        style: 'blues',
        chords: [
            { bass: 45, notes: [52, 55, 57, 60] }, // A7/m
            { bass: 38, notes: [50, 54, 57, 60] }, // D7
            { bass: 45, notes: [52, 55, 57, 60] }, // A7/m
            { bass: 40, notes: [52, 55, 59, 62] }  // E7/m
        ]
    },
    'midi/tonleitern/chromatisch_1_lage.mid': {
        label: '🎼 Chromatische Begleitung (Ostinato C–Db–D–Eb)',
        drumId: 'jazz_walking',
        style: 'chromatic',
        chords: [
            { bass: 36, notes: [48, 55, 60] },
            { bass: 37, notes: [49, 56, 61] },
            { bass: 38, notes: [50, 57, 62] },
            { bass: 39, notes: [51, 58, 63] }
        ]
    },
    'midi/notenflug/klassik_barock_flug.mid': {
        label: '🏛️ Barock-Cembalo Begleitung (C · F · G · C)',
        themeId: 'classic',
        style: 'theme_genre',
        chords: [
            { bass: 36, notes: [48, 52, 55] },
            { bass: 41, notes: [48, 53, 57] },
            { bass: 43, notes: [47, 50, 55] },
            { bass: 36, notes: [48, 52, 55] }
        ]
    },
    'midi/notenflug/rock_arena_riff.mid': {
        label: '🎸 Arena-Rock Begleitung (C5 · Bb5 · G5 · C5)',
        themeId: 'rock',
        style: 'theme_genre',
        chords: [
            { bass: 36, notes: [48, 55, 60] },
            { bass: 34, notes: [46, 53, 58] },
            { bass: 43, notes: [50, 55, 59] },
            { bass: 36, notes: [48, 55, 60] }
        ]
    },
    'midi/notenflug/punk_keller_pogo.mid': {
        label: '🧷 Punk-Power Begleitung (G5 · C5 · D5 · G5)',
        themeId: 'punk',
        style: 'theme_genre',
        chords: [
            { bass: 43, notes: [50, 55, 59] },
            { bass: 36, notes: [48, 52, 55] },
            { bass: 38, notes: [50, 54, 57] },
            { bass: 43, notes: [50, 55, 59] }
        ]
    },
    'midi/notenflug/synthwave_neon_highway.mid': {
        label: '🌆 Synthwave 80s Begleitung (Am · F · C · G)',
        themeId: 'synthwave',
        style: 'theme_genre',
        chords: [
            { bass: 33, notes: [45, 48, 52] },
            { bass: 41, notes: [48, 53, 57] },
            { bass: 36, notes: [48, 52, 55] },
            { bass: 43, notes: [47, 50, 55] }
        ]
    },
    'midi/notenflug/rave_laser_drop.mid': {
        label: '🎧 Laser-Rave Begleitung (Dm · Bb · C · A)',
        themeId: 'rave',
        style: 'theme_genre',
        chords: [
            { bass: 38, notes: [50, 53, 57] },
            { bass: 34, notes: [46, 50, 53] },
            { bass: 36, notes: [48, 52, 55] },
            { bass: 33, notes: [45, 49, 52] }
        ]
    },
    'midi/notenflug/goth_kathedrale_nocturne.mid': {
        label: '🦇 Kathedralen-Orgel Begleitung (Dm · Gm · Bb · A)',
        themeId: 'goth',
        style: 'theme_genre',
        chords: [
            { bass: 38, notes: [50, 53, 57] },
            { bass: 43, notes: [50, 55, 58] },
            { bass: 34, notes: [46, 50, 53] },
            { bass: 33, notes: [45, 49, 52] }
        ]
    }
};

export function describeBackingForEntry(entry, fallbackBpm = 100, themeId = null) {
    const resolvedTheme = themeId && THEME_BACKING_STYLES[themeId]
        ? THEME_BACKING_STYLES[themeId]
        : null;

    if (!entry) {
        const ts = resolvedTheme || THEME_BACKING_STYLES.classic;
        return {
            kind: 'tonleiter',
            bpm: fallbackBpm || 100,
            themeId: ts.id,
            drumId: ts.drumId,
            style: 'theme_genre',
            chords: ts.defaultChords,
            label: `${ts.badge} · ${fallbackBpm || 100} BPM`
        };
    }

    const pathKey = entry.path || '';
    const bpm = Number(entry.bpm) || fallbackBpm || 100;
    if (TONLEITER_BACKINGS[pathKey]) {
        const cfg = TONLEITER_BACKINGS[pathKey];
        const ts = (themeId && THEME_BACKING_STYLES[themeId]) || (cfg.themeId && THEME_BACKING_STYLES[cfg.themeId]) || null;
        return {
            kind: 'tonleiter',
            bpm,
            themeId: ts ? ts.id : 'classic',
            drumId: ts ? ts.drumId : cfg.drumId,
            style: cfg.style,
            chords: cfg.chords,
            label: ts && cfg.themeId
                ? `${ts.badge} · ${bpm} BPM`
                : (ts ? `${cfg.label} · ${ts.badge} · ${bpm} BPM` : `${cfg.label} · ${bpm} BPM`)
        };
    }

    if (entry.category === 'Tonleitern' || entry.preferredTheme || entry.category === '🚀 Noten-Flug (Mit Thema-Musik)') {
        const ts = resolvedTheme || THEME_BACKING_STYLES[entry.preferredTheme || 'classic'] || THEME_BACKING_STYLES.classic;
        return {
            kind: 'tonleiter',
            bpm,
            themeId: ts.id,
            drumId: ts.drumId,
            style: 'theme_genre',
            chords: ts.defaultChords,
            label: `${ts.badge} · ${bpm} BPM`
        };
    }

    if (resolvedTheme) {
        return {
            kind: 'tonleiter',
            bpm,
            themeId: resolvedTheme.id,
            drumId: resolvedTheme.drumId,
            style: 'theme_genre',
            chords: resolvedTheme.defaultChords,
            label: `${resolvedTheme.badge} · ${bpm} BPM`
        };
    }

    const cat = entry.category || '';
    const nameLower = (entry.name || '').toLowerCase();
    let drumId = 'pop_four';
    let styleName = 'Pop';

    if (nameLower.includes('blues')) {
        drumId = bpm < 92 ? 'blues_slow' : 'blues_shuffle';
        styleName = 'Blues-Shuffle';
    } else if (cat === 'Rock') {
        drumId = bpm >= 116 ? 'rock_drive' : 'rock_basic';
        styleName = 'Rock';
    } else if (cat === 'Techno') {
        drumId = 'pop_four';
        styleName = 'Four-on-the-Floor';
    } else if (cat === 'Filmmusik' || cat === 'Klassik (Cello)' || bpm < 78) {
        drumId = 'pop_ballad';
        styleName = 'Soft-Groove';
    } else if (cat === 'Lagen' || cat === 'Arpeggios') {
        drumId = 'jazz_bossa';
        styleName = 'Bossa / Groove';
    } else if (cat === 'Memes' || cat === 'Game-Musik') {
        drumId = bpm >= 120 ? 'rock_drive' : 'pop_sync';
        styleName = bpm >= 120 ? 'Upbeat' : 'Pop';
    } else {
        drumId = 'pop_sync';
        styleName = 'Pop';
    }

    return {
        kind: 'drums',
        bpm,
        drumId,
        label: `🥁 ${styleName}-Drumloop (${bpm} BPM)`
    };
}

export class NoteFlightAudioEngine {
    constructor() {
        this.audioCtx = null;
        this.masterGain = null;
        this.melodyBus = null;
        this.targetNotchFilter = null;
        this.harmonicNotchFilter = null;
        this.noiseBuffer = null;
        this.isRunning = false;
        this.paused = false;
        this.timerId = null;

        this.referenceA4 = 442;
        this.activeTargetMidi = null;
        this.config = describeBackingForEntry(null, 100);

        this.nextStepTime = 0;
        this.beatIndex = 0;
        this.subStepIndex = 0;
        this.chordIndex = 0;
        this.beatsPerBar = 4;
    }

    setReferenceFrequency(freq) {
        this.referenceA4 = Number(freq) || 442;
    }

    midiToFreq(midi) {
        return this.referenceA4 * Math.pow(2, (midi - 69) / 12);
    }

    setTargetMidi(midi) {
        this.activeTargetMidi = Number.isFinite(midi) ? Math.round(midi) : null;
        if (!this.audioCtx || !this.targetNotchFilter || !this.harmonicNotchFilter) return;
        const t = this.audioCtx.currentTime;
        if (this.activeTargetMidi === null) {
            this.targetNotchFilter.Q.setTargetAtTime(0.5, t, 0.05);
            this.harmonicNotchFilter.Q.setTargetAtTime(0.5, t, 0.05);
            return;
        }
        const f = Math.max(55, Math.min(1800, this.midiToFreq(this.activeTargetMidi)));
        this.targetNotchFilter.frequency.setTargetAtTime(f, t, 0.025);
        this.targetNotchFilter.Q.setTargetAtTime(6.0, t, 0.03);
        const f2 = Math.min(2400, f * 2);
        this.harmonicNotchFilter.frequency.setTargetAtTime(f2, t, 0.025);
        this.harmonicNotchFilter.Q.setTargetAtTime(5.0, t, 0.03);
    }

    setPaused(paused) {
        this.paused = Boolean(paused);
        if (!this.audioCtx) return;
        if (this.paused) {
            if (this.masterGain) {
                this.masterGain.gain.setTargetAtTime(0.0005, this.audioCtx.currentTime, 0.02);
            }
        } else {
            if (this.audioCtx.state === 'suspended') {
                this.audioCtx.resume().catch(() => {});
            }
            this.nextStepTime = Math.max(this.nextStepTime, this.audioCtx.currentTime + 0.04);
            if (this.masterGain) {
                this.masterGain.gain.setTargetAtTime(0.58, this.audioCtx.currentTime, 0.03);
            }
        }
    }

    getPattern() {
        return EXTRA_GENRE_DRUMS.find(p => p.id === this.config.drumId)
            || DRUM_PATTERNS.find(p => p.id === this.config.drumId)
            || DRUM_PATTERNS[0];
    }

    getThemeStyle() {
        return THEME_BACKING_STYLES[this.config.themeId] || THEME_BACKING_STYLES.classic;
    }

    getNoiseBuffer(ctx) {
        if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
            return this.noiseBuffer;
        }
        const len = Math.floor(ctx.sampleRate * 0.25);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
        return buf;
    }

    start(entry, fallbackBpm = 100, themeId = null) {
        this.stop();
        this.paused = false;
        this.config = describeBackingForEntry(entry, fallbackBpm, themeId);

        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!this.audioCtx || this.audioCtx.state === 'closed') {
            this.audioCtx = new Ctx();
            this.masterGain = this.audioCtx.createGain();
            this.masterGain.gain.value = 0.58;
            this.targetNotchFilter = this.audioCtx.createBiquadFilter();
            this.targetNotchFilter.type = 'notch';
            this.targetNotchFilter.frequency.value = 220;
            this.targetNotchFilter.Q.value = 0.5;
            this.harmonicNotchFilter = this.audioCtx.createBiquadFilter();
            this.harmonicNotchFilter.type = 'notch';
            this.harmonicNotchFilter.frequency.value = 440;
            this.harmonicNotchFilter.Q.value = 0.5;
            this.melodyBus = this.audioCtx.createGain();
            this.melodyBus.gain.value = 0.92;
            this.melodyBus.connect(this.targetNotchFilter);
            this.targetNotchFilter.connect(this.harmonicNotchFilter);
            this.harmonicNotchFilter.connect(this.masterGain);
            this.masterGain.connect(this.audioCtx.destination);
        }
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume().catch(() => {});
        }
        this.masterGain.gain.setValueAtTime(0.58, this.audioCtx.currentTime);
        if (this.activeTargetMidi !== null) {
            this.setTargetMidi(this.activeTargetMidi);
        }

        this.isRunning = true;
        this.beatIndex = 0;
        this.subStepIndex = 0;
        this.chordIndex = 0;
        this.nextStepTime = this.audioCtx.currentTime + 0.06;
        this.timerId = setInterval(() => this.scheduler(), 25);
    }

    stop() {
        this.isRunning = false;
        this.paused = false;
        if (this.timerId) {
            clearInterval(this.timerId);
            this.timerId = null;
        }
    }

    release() {
        this.stop();
        this.noiseBuffer = null;
        this.melodyBus = null;
        this.targetNotchFilter = null;
        this.harmonicNotchFilter = null;
        this.masterGain = null;
        if (this.audioCtx) {
            if (this.audioCtx.state !== 'closed') {
                this.audioCtx.close().catch(() => {});
            }
            this.audioCtx = null;
        }
    }

    scheduler() {
        if (!this.isRunning || this.paused || !this.audioCtx) return;
        const ahead = 0.14;
        while (this.nextStepTime < this.audioCtx.currentTime + ahead) {
            this.scheduleStep(this.beatIndex, this.subStepIndex, this.nextStepTime);
            this.advanceStep();
        }
    }

    avoidTargetCollision(midi) {
        if (this.activeTargetMidi === null || !Number.isFinite(midi)) return midi;
        if (Math.abs(midi - this.activeTargetMidi) <= 1) {
            return (midi + 12 <= 84) ? midi + 12 : midi - 12;
        }
        if (Math.abs((midi % 12) - (this.activeTargetMidi % 12)) === 0) {
            return (midi + 7 <= 84) ? midi + 7 : midi - 5;
        }
        return midi;
    }

    scheduleStep(beat, subStep, time) {
        const pat = this.getPattern();
        const themeStyle = this.getThemeStyle();
        const subdiv = pat.subdiv || 2;
        const barSteps = Math.max(4, this.beatsPerBar * subdiv);
        const flatStep = (beat * subdiv + subStep) % barSteps;
        const patternLen = subdiv === 3 ? 12 : 8;
        const patStep = flatStep % patternLen;

        // 1. Drums (Sub-55 Hz kurzer Kick & >= 1850 Hz Snare/Hats zur Vermeidung von Mic-Störungen)
        const drumScale = themeStyle.drumScale ?? (this.config.kind === 'tonleiter' ? 0.52 : 0.78);
        if (pat.steps.kick && pat.steps.kick.includes(patStep)) {
            this.playKick(time, drumScale);
        }
        if (pat.steps.snare && pat.steps.snare.includes(patStep)) {
            this.playSnare(time, themeStyle.id === 'classic' || pat.genre === 'Jazz', drumScale);
        }
        if (pat.steps.oh && pat.steps.oh.includes(patStep)) {
            this.playHat(time, true, drumScale);
        } else if (pat.steps.ch && pat.steps.ch.includes(patStep)) {
            this.playHat(time, false, drumScale);
        }

        // 2. Genre-Begleitung nach gewähltem Grafik-Set
        if (this.config.kind === 'tonleiter' && Array.isArray(this.config.chords) && this.config.chords.length > 0) {
            const chord = this.config.chords[this.chordIndex % this.config.chords.length];
            const beatSec = 60.0 / Math.max(40, Math.min(200, this.config.bpm || 100));
            const tid = themeStyle.id;

            // Bassline je Genre
            if (tid === 'punk' || tid === 'rock') {
                const bassNote = (flatStep % 4 === 3) ? chord.bass + 7 : chord.bass;
                const bGain = subStep === 0 ? 0.11 : 0.082;
                this.playBassNote(bassNote, time, beatSec * 0.42, bGain, themeStyle.bassInst);
            } else if (tid === 'synthwave') {
                const bassNote = subStep === 1 ? chord.bass + 12 : chord.bass;
                this.playBassNote(bassNote, time, beatSec * 0.42, 0.105, themeStyle.bassInst);
            } else if (tid === 'rave') {
                if (subStep === 1) {
                    this.playBassNote(chord.bass + 12, time, beatSec * 0.4, 0.115, themeStyle.bassInst);
                } else if (beat === 0 && subStep === 0) {
                    this.playBassNote(chord.bass, time, beatSec * 0.45, 0.12, themeStyle.bassInst);
                }
            } else {
                // Classic / Goth / Standard
                if (beat === 0 && subStep === 0) {
                    this.playBassNote(chord.bass, time, beatSec * (tid === 'goth' ? 2.6 : 1.5), 0.115, themeStyle.bassInst);
                } else if (beat === 2 && subStep === 0) {
                    this.playBassNote(chord.bass + 7, time, beatSec * 1.1, 0.09, themeStyle.bassInst);
                }
            }

            // Harmonieteppich auf Schlag 1 (oder Power-Chords im Rock/Punk auf 1 & 3)
            const triggerPad = (beat === 0 && subStep === 0) || ((tid === 'rock' || tid === 'punk') && beat === 2 && subStep === 0);
            if (triggerPad) {
                chord.notes.forEach((n, idx) => {
                    const safeMidi = this.avoidTargetCollision(n);
                    const dur = (tid === 'rock' || tid === 'punk') ? beatSec * 1.4 : beatSec * 3.3;
                    this.playPadNote(safeMidi, time + idx * 0.012, dur, 0.036, themeStyle.padInst);
                });
            }

            // Genre-typisches Arpeggio / Pluck-Pattern
            if (chord.notes.length > 0) {
                if (tid === 'classic' || tid === 'synthwave' || tid === 'rave') {
                    const idx = (beat * 2 + subStep) % chord.notes.length;
                    const octaveShift = (tid === 'rave' && subStep === 1) ? 24 : 12;
                    const safeArp = this.avoidTargetCollision(chord.notes[idx] + octaveShift);
                    this.playPluckNote(safeArp, time, beatSec * (subStep === 0 ? 0.45 : 0.35), subStep === 0 ? 0.048 : 0.036, themeStyle.pluckInst);
                } else if (tid === 'goth' && (beat === 0 || beat === 2) && subStep === 0) {
                    const safeBell = this.avoidTargetCollision(chord.notes[beat % chord.notes.length] + 24);
                    this.playPluckNote(safeBell, time, beatSec * 1.5, 0.048, themeStyle.pluckInst);
                } else if (subStep === 0) {
                    const safePluck = this.avoidTargetCollision(chord.notes[beat % chord.notes.length] + 12);
                    this.playPluckNote(safePluck, time, beatSec * 0.55, 0.046, themeStyle.pluckInst);
                }
            }
        }
    }

    advanceStep() {
        const pat = this.getPattern();
        const subdiv = pat.subdiv || 2;
        const stepSec = (60.0 / Math.max(40, Math.min(200, this.config.bpm || 100))) / subdiv;
        this.nextStepTime += stepSec;
        this.subStepIndex++;
        if (this.subStepIndex >= subdiv) {
            this.subStepIndex = 0;
            this.beatIndex = (this.beatIndex + 1) % this.beatsPerBar;
            if (this.beatIndex === 0) {
                this.chordIndex++;
            }
        }
    }

    playBassNote(midi, time, durSec, peakGain, inst = 'triangle') {
        const ctx = this.audioCtx;
        const out = this.melodyBus || this.masterGain || ctx.destination;
        const safeMidi = this.avoidTargetCollision(midi);
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        const isSaw = inst === 'rock_bass' || inst === 'punk_pick' || inst === 'synth_bass' || inst === 'acid_bass' || inst === 'organ_bass';
        osc.type = isSaw ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(this.midiToFreq(safeMidi), time);
        filter.type = 'lowpass';

        if (inst === 'acid_bass') {
            filter.Q.setValueAtTime(6.5, time);
            filter.frequency.setValueAtTime(950, time);
            filter.frequency.exponentialRampToValueAtTime(220, time + durSec * 0.85);
        } else if (inst === 'rock_bass' || inst === 'punk_pick') {
            filter.Q.setValueAtTime(1.8, time);
            filter.frequency.setValueAtTime(620, time);
            filter.frequency.exponentialRampToValueAtTime(260, time + durSec * 0.8);
        } else if (inst === 'synth_bass') {
            filter.Q.setValueAtTime(2.5, time);
            filter.frequency.setValueAtTime(520, time);
            filter.frequency.exponentialRampToValueAtTime(210, time + durSec * 0.85);
        } else {
            filter.frequency.setValueAtTime(inst === 'organ_bass' ? 420 : 320, time);
        }

        gain.gain.setValueAtTime(0.0005, time);
        gain.gain.linearRampToValueAtTime(peakGain, time + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0005, time + durSec);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(time);
        osc.stop(time + durSec + 0.03);
    }

    playPadNote(midi, time, durSec, peakGain, inst = 'strings_pad') {
        const ctx = this.audioCtx;
        const out = this.melodyBus || this.masterGain || ctx.destination;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        if (inst === 'power_guitar' || inst === 'punk_chord') {
            osc.type = 'sawtooth';
            filter.frequency.setValueAtTime(1350, time);
        } else if (inst === 'cathedral_organ') {
            osc.type = 'triangle';
            filter.frequency.setValueAtTime(920, time);
        } else if (inst === 'warm_pad' || inst === 'trance_pad') {
            osc.type = 'sawtooth';
            filter.frequency.setValueAtTime(840, time);
        } else {
            osc.type = 'sine';
            filter.frequency.setValueAtTime(1050, time);
        }
        osc.frequency.setValueAtTime(this.midiToFreq(midi), time);
        filter.type = 'lowpass';

        const attack = (inst === 'power_guitar' || inst === 'punk_chord') ? 0.02 : Math.min(0.24, durSec * 0.18);
        gain.gain.setValueAtTime(0.0005, time);
        gain.gain.linearRampToValueAtTime(peakGain, time + attack);
        gain.gain.setValueAtTime(peakGain * 0.78, time + Math.max(attack + 0.02, durSec - 0.12));
        gain.gain.exponentialRampToValueAtTime(0.0005, time + durSec);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(time);
        osc.stop(time + durSec + 0.04);
    }

    playPluckNote(midi, time, durSec, peakGain, inst = 'harpsichord') {
        const ctx = this.audioCtx;
        const out = this.melodyBus || this.masterGain || ctx.destination;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        if (inst === 'harpsichord' || inst === 'punk_riff') {
            osc.type = 'sawtooth';
            filter.frequency.setValueAtTime(2400, time);
            filter.frequency.exponentialRampToValueAtTime(680, time + durSec * 0.9);
        } else if (inst === 'synth_arp' || inst === 'rave_stab') {
            osc.type = 'square';
            filter.frequency.setValueAtTime(2200, time);
            filter.frequency.exponentialRampToValueAtTime(520, time + durSec * 0.8);
        } else if (inst === 'goth_bell') {
            osc.type = 'sine';
            filter.frequency.setValueAtTime(2800, time);
        } else {
            osc.type = 'triangle';
            filter.frequency.setValueAtTime(1750, time);
        }
        osc.frequency.setValueAtTime(this.midiToFreq(midi), time);
        filter.type = 'lowpass';

        gain.gain.setValueAtTime(0.0005, time);
        gain.gain.linearRampToValueAtTime(peakGain, time + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0005, time + durSec);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(time);
        osc.stop(time + durSec + 0.03);
    }

    playKick(time, scale = 0.7) {
        const ctx = this.audioCtx;
        const out = this.masterGain || ctx.destination;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        // Ultrakurzer Sub-55-Hz-Kick: druckvoll, aber unterhalb des Cello-Grundtonfensters (>= 65 Hz)
        osc.type = 'sine';
        osc.frequency.setValueAtTime(105, time);
        osc.frequency.exponentialRampToValueAtTime(41, time + 0.055);

        gain.gain.setValueAtTime(0.24 * scale, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);

        osc.connect(gain);
        gain.connect(out);
        osc.start(time);
        osc.stop(time + 0.12);
    }

    playSnare(time, softBrush = false, scale = 0.75) {
        const ctx = this.audioCtx;
        const out = this.masterGain || ctx.destination;
        const noise = ctx.createBufferSource();
        noise.buffer = this.getNoiseBuffer(ctx);

        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(softBrush ? 2400 : 1900, time);

        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime((softBrush ? 0.065 : 0.14) * scale, time);
        nGain.gain.exponentialRampToValueAtTime(0.001, time + (softBrush ? 0.08 : 0.11));

        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(out);
        noise.start(time);
        noise.stop(time + 0.12);
    }

    playHat(time, isOpen = false, scale = 0.8) {
        const ctx = this.audioCtx;
        const out = this.masterGain || ctx.destination;
        const noise = ctx.createBufferSource();
        noise.buffer = this.getNoiseBuffer(ctx);

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(isOpen ? 5800 : 7200, time);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime((isOpen ? 0.07 : 0.055) * scale, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + (isOpen ? 0.16 : 0.04));

        noise.connect(hp);
        hp.connect(gain);
        gain.connect(out);
        noise.start(time);
        noise.stop(time + (isOpen ? 0.18 : 0.05));
    }
}

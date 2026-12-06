import { DRUM_PATTERNS } from './metronome.js';

/**
 * Maßgeschneiderte Akkordfolgen & Stile für alle 11 Tonleiter-Übungen.
 * Akkorde werden relativ in MIDI-Tonhöhen (C2..G4) für warmen Bass + sanfte Begleitharmonien definiert.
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
    }
};

export function describeBackingForEntry(entry, fallbackBpm = 100) {
    if (!entry) {
        return {
            kind: 'drums',
            bpm: fallbackBpm || 100,
            drumId: 'pop_ballad',
            label: `🥁 Drumloop (${fallbackBpm || 100} BPM)`
        };
    }

    const pathKey = entry.path || '';
    if (TONLEITER_BACKINGS[pathKey]) {
        const cfg = TONLEITER_BACKINGS[pathKey];
        const bpm = Number(entry.bpm) || fallbackBpm || 100;
        return {
            kind: 'tonleiter',
            bpm,
            drumId: cfg.drumId,
            style: cfg.style,
            chords: cfg.chords,
            label: `${cfg.label} · ${bpm} BPM`
        };
    }

    if (entry.category === 'Tonleitern') {
        const bpm = Number(entry.bpm) || fallbackBpm || 100;
        return {
            kind: 'tonleiter',
            bpm,
            drumId: 'pop_ballad',
            style: 'warm_major',
            chords: TONLEITER_BACKINGS['midi/tonleitern/c_dur.mid'].chords,
            label: `🎼 Tonleiter-Begleitung · ${bpm} BPM`
        };
    }

    const bpm = Number(entry.bpm) || fallbackBpm || 100;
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
        this.noiseBuffer = null;
        this.isRunning = false;
        this.timerId = null;

        this.referenceA4 = 442;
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

    getPattern() {
        return DRUM_PATTERNS.find(p => p.id === this.config.drumId) || DRUM_PATTERNS[0];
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

    start(entry, fallbackBpm = 100) {
        this.stop();
        this.config = describeBackingForEntry(entry, fallbackBpm);

        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!this.audioCtx || this.audioCtx.state === 'closed') {
            this.audioCtx = new Ctx();
            this.masterGain = this.audioCtx.createGain();
            this.masterGain.gain.value = 0.72;
            this.masterGain.connect(this.audioCtx.destination);
        }
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume().catch(() => {});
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
        if (this.timerId) {
            clearInterval(this.timerId);
            this.timerId = null;
        }
    }

    release() {
        this.stop();
        this.noiseBuffer = null;
        this.masterGain = null;
        if (this.audioCtx) {
            if (this.audioCtx.state !== 'closed') {
                this.audioCtx.close().catch(() => {});
            }
            this.audioCtx = null;
        }
    }

    scheduler() {
        if (!this.isRunning || !this.audioCtx) return;
        const ahead = 0.14;
        while (this.nextStepTime < this.audioCtx.currentTime + ahead) {
            this.scheduleStep(this.beatIndex, this.subStepIndex, this.nextStepTime);
            this.advanceStep();
        }
    }

    scheduleStep(beat, subStep, time) {
        const pat = this.getPattern();
        const subdiv = pat.subdiv || 2;
        const barSteps = Math.max(4, this.beatsPerBar * subdiv);
        const flatStep = (beat * subdiv + subStep) % barSteps;
        const patternLen = subdiv === 3 ? 12 : 8;
        const patStep = flatStep % patternLen;

        // 1. Drums (bei Drumloop normal, bei Tonleitern etwas sanfter im Hintergrund)
        const drumScale = this.config.kind === 'tonleiter' ? 0.55 : 0.85;
        if (pat.steps.kick && pat.steps.kick.includes(patStep)) {
            this.playKick(time, drumScale);
        }
        if (pat.steps.snare && pat.steps.snare.includes(patStep)) {
            this.playSnare(time, pat.genre === 'Jazz' || this.config.kind === 'tonleiter', drumScale);
        }
        if (pat.steps.oh && pat.steps.oh.includes(patStep)) {
            this.playHat(time, true, drumScale);
        } else if (pat.steps.ch && pat.steps.ch.includes(patStep)) {
            this.playHat(time, false, drumScale);
        }

        // 2. Harmonische Tonleiter-Hintergrundmusik
        if (this.config.kind === 'tonleiter' && Array.isArray(this.config.chords) && this.config.chords.length > 0) {
            const chord = this.config.chords[this.chordIndex % this.config.chords.length];
            const beatSec = 60.0 / Math.max(40, Math.min(200, this.config.bpm || 100));

            // Schlag 1 im Takt: warmer Akkord-Teppich + Grundton-Bass
            if (beat === 0 && subStep === 0) {
                this.playBassNote(chord.bass, time, beatSec * 1.6, 0.13);
                chord.notes.forEach((n, idx) => {
                    this.playPadNote(n, time + idx * 0.015, beatSec * 3.4, 0.042);
                });
            }

            // Bass auf Schlag 3 (Walking/Quinte bei Beat 2)
            if (beat === 2 && subStep === 0) {
                const walkNote = this.config.style === 'blues'
                    ? chord.bass + 7
                    : (this.config.style === 'chromatic' ? chord.bass + 7 : chord.bass + 7);
                this.playBassNote(walkNote, time, beatSec * 1.1, 0.10);
            }

            // Sanftes Zupf-/Arpeggio-Muster auf den Zählzeiten
            if (subStep === 0 && chord.notes.length > 0) {
                const arpMidi = chord.notes[beat % chord.notes.length] + 12;
                this.playPluckNote(arpMidi, time, beatSec * 0.65, 0.055);
            } else if (subStep === subdiv - 1 && this.config.style === 'blues' && chord.notes.length > 1) {
                // Blues-Shuffle-Auftakt auf letzter Triole
                const ghost = chord.notes[(beat + 1) % chord.notes.length] + 12;
                this.playPluckNote(ghost, time, beatSec * 0.3, 0.032);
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

    playBassNote(midi, time, durSec, peakGain) {
        const ctx = this.audioCtx;
        const out = this.masterGain || ctx.destination;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(this.midiToFreq(midi), time);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(340, time);

        gain.gain.setValueAtTime(0.0005, time);
        gain.gain.linearRampToValueAtTime(peakGain, time + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0005, time + durSec);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(time);
        osc.stop(time + durSec + 0.03);
    }

    playPadNote(midi, time, durSec, peakGain) {
        const ctx = this.audioCtx;
        const out = this.masterGain || ctx.destination;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(this.midiToFreq(midi), time);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1100, time);

        const attack = Math.min(0.28, durSec * 0.2);
        gain.gain.setValueAtTime(0.0005, time);
        gain.gain.linearRampToValueAtTime(peakGain, time + attack);
        gain.gain.setValueAtTime(peakGain * 0.8, time + durSec - 0.15);
        gain.gain.exponentialRampToValueAtTime(0.0005, time + durSec);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(time);
        osc.stop(time + durSec + 0.04);
    }

    playPluckNote(midi, time, durSec, peakGain) {
        const ctx = this.audioCtx;
        const out = this.masterGain || ctx.destination;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(this.midiToFreq(midi), time);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1750, time);

        gain.gain.setValueAtTime(0.0005, time);
        gain.gain.linearRampToValueAtTime(peakGain, time + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0005, time + durSec);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(time);
        osc.stop(time + durSec + 0.03);
    }

    playKick(time, scale = 0.8) {
        const ctx = this.audioCtx;
        const out = this.masterGain || ctx.destination;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(130, time);
        osc.frequency.exponentialRampToValueAtTime(44, time + 0.09);

        gain.gain.setValueAtTime(0.28 * scale, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);

        osc.connect(gain);
        gain.connect(out);
        osc.start(time);
        osc.stop(time + 0.16);
    }

    playSnare(time, softBrush = false, scale = 0.8) {
        const ctx = this.audioCtx;
        const out = this.masterGain || ctx.destination;
        const noise = ctx.createBufferSource();
        noise.buffer = this.getNoiseBuffer(ctx);

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(softBrush ? 2300 : 1850, time);
        filter.Q.setValueAtTime(0.9, time);

        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime((softBrush ? 0.08 : 0.17) * scale, time);
        nGain.gain.exponentialRampToValueAtTime(0.001, time + (softBrush ? 0.09 : 0.13));

        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(out);
        noise.start(time);
        noise.stop(time + 0.14);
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

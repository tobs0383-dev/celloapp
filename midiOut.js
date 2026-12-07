const SCALE_INTERVALS = {
    chromatic: Array.of(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11),
    major: Array.of(0, 2, 4, 5, 7, 9, 11),
    minor: Array.of(0, 2, 3, 5, 7, 8, 10),
    harmonicMinor: Array.of(0, 2, 3, 5, 7, 8, 11),
    pentMajor: Array.of(0, 2, 4, 7, 9),
    pentMinor: Array.of(0, 3, 5, 7, 10),
    dorian: Array.of(0, 2, 3, 5, 7, 9, 10),
    mixolydian: Array.of(0, 2, 4, 5, 7, 9, 10)
};

const NOTE_VALUE_BEATS = {
    '1/2': 2.0,
    '1/4': 1.0,
    '1/8': 0.5,
    '1/8T': 1.0 / 3.0,
    '1/16': 0.25,
    '1/32': 0.125
};

export class MidiOutputEngine {
    constructor({ onLogEvent = null, onPortsChanged = null, onStateChange = null } = {}) {
        this.onLogEvent = onLogEvent;
        this.onPortsChanged = onPortsChanged;
        this.onStateChange = onStateChange;
        this.midiAccess = null;
        this.webMidiSupported = typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function';
        this.outputs = new Array();

        this.routeMode = 'internal'; // 'internal' | 'external' | 'both'
        this.selectedPortId = '';
        this.midiChannel = 0; // 0..15
        this.instrument = 'piano';
        this.semitoneShift = 0; // -24 .. +24
        this.holdFramesRequired = 3;

        // Arpeggiator
        this.arpEnabled = false;
        this.arpBpm = 120;
        this.arpNoteValue = '1/8';
        this.arpSteps = 4;
        this.arpStepSize = 2;
        this.arpRoot = 0; // 0=C .. 11=H
        this.arpScale = 'major';

        // ADSR zur Steuerung der MIDI-Velocity & Hüllkurve
        this.adsrAttackMs = 40;
        this.adsrDecayMs = 220;
        this.adsrSustainPct = 75;
        this.adsrReleaseMs = 180;

        this.referenceA4 = 442;
        this.audioCtx = null;
        this.internalVoices = new Map(); // midi -> { oscs, gain }
        this.externalActiveNotes = new Set();

        this.activeMidi = null;
        this.candidateMidi = null;
        this.candidateCount = 0;
        this.silenceFrames = 0;

        // Laufzeit-Zustand für Arpeggiator & ADSR
        this.noteStartMs = 0;
        this.peakVelocity = 100;
        this.lastVelocity = 0;
        this.envTimer = null;
        this.releaseTimer = null;
        this.arpTimer = null;
        this.arpGateTimer = null;
        this.arpBaseMidi = null;
        this.arpSequence = new Array();
        this.arpStepCursor = 0;
        this.arpPlayingMidi = null;
        this.testNoteTimer = null;
    }

    async initWebMidi() {
        if (!this.webMidiSupported) {
            return { supported: false, outputs: new Array(), reason: 'Web MIDI wird von diesem Browser nicht unterstützt (interner Synth funktioniert trotzdem).' };
        }
        try {
            this.midiAccess = await navigator.requestMIDIAccess({ sysex: false });
            this.refreshOutputs();
            this.midiAccess.onstatechange = () => this.refreshOutputs();
            return { supported: true, outputs: this.outputs, reason: null };
        } catch (err) {
            return { supported: false, outputs: new Array(), reason: `Web MIDI nicht verfügbar: ${err.message}` };
        }
    }

    refreshOutputs() {
        if (!this.midiAccess) {
            this.outputs = new Array();
            return this.outputs;
        }
        const list = new Array();
        for (const output of this.midiAccess.outputs.values()) {
            list.push({
                id: output.id,
                name: output.name || `MIDI-Ausgang (${output.id})`,
                manufacturer: output.manufacturer || ''
            });
        }
        this.outputs = list;
        if (!this.selectedPortId && list.length > 0) {
            this.selectedPortId = list[0].id;
        } else if (this.selectedPortId && !list.some(o => o.id === this.selectedPortId)) {
            this.selectedPortId = list.length > 0 ? list[0].id : '';
        }
        if (this.onPortsChanged) this.onPortsChanged(this.outputs);
        return this.outputs;
    }

    setRouteMode(mode) {
        if (mode === 'internal' || mode === 'external' || mode === 'both') {
            this.routeMode = mode;
        }
    }

    setExternalPortId(portId) {
        this.panic();
        this.selectedPortId = portId || '';
    }

    setChannel(chNum) {
        this.panic();
        this.midiChannel = Math.max(0, Math.min(15, (Number(chNum) || 1) - 1));
    }

    setInstrument(inst) {
        this.instrument = inst || 'piano';
    }

    setSemitoneShift(semis) {
        this.semitoneShift = Math.max(-24, Math.min(24, Math.round(Number(semis) || 0)));
    }

    setOctaveShift(shift) {
        this.setSemitoneShift((Number(shift) || 0) * 12);
    }

    setHoldFramesRequired(frames) {
        this.holdFramesRequired = Math.max(1, Math.min(10, Number(frames) || 3));
    }

    setReferenceFrequency(a4) {
        this.referenceA4 = Number(a4) || 442;
    }

    setArpEnabled(enabled) {
        const next = Boolean(enabled);
        if (this.arpEnabled !== next) {
            this.panic();
            this.arpEnabled = next;
        }
    }

    setArpBpm(bpm) {
        this.arpBpm = Math.max(30, Math.min(240, Math.round(Number(bpm) || 120)));
        if (this.arpTimer && this.arpBaseMidi !== null) {
            this.restartArpTimer();
        }
    }

    setArpNoteValue(noteValue) {
        if (NOTE_VALUE_BEATS[noteValue]) {
            this.arpNoteValue = noteValue;
            if (this.arpTimer && this.arpBaseMidi !== null) {
                this.restartArpTimer();
            }
        }
    }

    setArpSteps(steps) {
        this.arpSteps = Math.max(1, Math.min(16, Math.round(Number(steps) || 4)));
        if (this.arpBaseMidi !== null) {
            this.arpSequence = this.buildArpSequence(this.arpBaseMidi);
            this.arpStepCursor = this.arpStepCursor % Math.max(1, this.arpSequence.length);
        }
    }

    setArpStepSize(stepSize) {
        this.arpStepSize = Math.max(-7, Math.min(7, Math.round(Number(stepSize) || 0)));
        if (this.arpBaseMidi !== null) {
            this.arpSequence = this.buildArpSequence(this.arpBaseMidi);
        }
    }

    setArpRoot(rootPc) {
        this.arpRoot = ((Math.round(Number(rootPc) || 0) % 12) + 12) % 12;
        if (this.arpBaseMidi !== null) {
            this.arpSequence = this.buildArpSequence(this.arpBaseMidi);
        }
    }

    setArpScale(scaleId) {
        if (SCALE_INTERVALS[scaleId]) {
            this.arpScale = scaleId;
            if (this.arpBaseMidi !== null) {
                this.arpSequence = this.buildArpSequence(this.arpBaseMidi);
            }
        }
    }

    setAdsr({ attack, decay, sustain, release } = {}) {
        if (attack !== undefined) this.adsrAttackMs = Math.max(0, Math.min(2000, Number(attack) || 0));
        if (decay !== undefined) this.adsrDecayMs = Math.max(0, Math.min(2000, Number(decay) || 0));
        if (sustain !== undefined) this.adsrSustainPct = Math.max(10, Math.min(100, Number(sustain) || 10));
        if (release !== undefined) this.adsrReleaseMs = Math.max(0, Math.min(2000, Number(release) || 0));
    }

    getArpStepMs() {
        const beats = NOTE_VALUE_BEATS[this.arpNoteValue] || 0.5;
        return Math.max(45, Math.round((60000 / this.arpBpm) * beats));
    }

    buildScaleMidiLadder() {
        const intervals = SCALE_INTERVALS[this.arpScale] || SCALE_INTERVALS.major;
        const ladder = new Array();
        for (let octave = 0; octave <= 9; octave++) {
            for (const iv of intervals) {
                const midi = octave * 12 + this.arpRoot + iv;
                if (midi >= 24 && midi <= 108) ladder.push(midi);
            }
        }
        return ladder;
    }

    quantizeToScale(midi) {
        const ladder = this.buildScaleMidiLadder();
        if (ladder.length === 0) return Math.max(24, Math.min(108, midi));
        let bestIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < ladder.length; i++) {
            const d = Math.abs(ladder[i] - midi);
            if (d < bestDist) {
                bestDist = d;
                bestIdx = i;
            }
        }
        return { ladder, index: bestIdx, midi: ladder[bestIdx] };
    }

    buildArpSequence(baseMidi) {
        const { ladder, index } = this.quantizeToScale(baseMidi);
        const seq = new Array();
        for (let s = 0; s < this.arpSteps; s++) {
            const rawIdx = index + s * this.arpStepSize;
            const clampedIdx = Math.max(0, Math.min(ladder.length - 1, rawIdx));
            seq.push(ladder[clampedIdx]);
        }
        return seq;
    }

    computeAdsrVelocity(elapsedMs, peakVel = 100) {
        const peak = Math.max(20, Math.min(127, Math.round(peakVel)));
        const sustainVel = Math.max(12, Math.round(peak * (this.adsrSustainPct / 100)));
        const aMs = Math.max(0, this.adsrAttackMs);
        const dMs = Math.max(0, this.adsrDecayMs);

        if (aMs > 0 && elapsedMs < aMs) {
            const frac = Math.max(0, Math.min(1, elapsedMs / aMs));
            const startVel = Math.max(16, Math.round(peak * 0.2));
            return Math.round(startVel + (peak - startVel) * frac);
        }
        const decayElapsed = elapsedMs - aMs;
        if (dMs > 0 && decayElapsed < dMs) {
            const frac = Math.max(0, Math.min(1, decayElapsed / dMs));
            return Math.round(peak + (sustainVel - peak) * frac);
        }
        return sustainVel;
    }

    ensureAudioCtx(existingCtx = null) {
        if (existingCtx && existingCtx.state !== 'closed') {
            this.audioCtx = existingCtx;
        } else if (!this.audioCtx || this.audioCtx.state === 'closed') {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume().catch(() => {});
        }
        return this.audioCtx;
    }

    releaseAudio(sharedCtx = null) {
        this.panic();
        if (this.audioCtx && this.audioCtx !== sharedCtx) {
            if (this.audioCtx.state !== 'closed') {
                this.audioCtx.close().catch(() => {});
            }
        }
        this.audioCtx = null;
    }

    midiToFreq(midi) {
        return this.referenceA4 * Math.pow(2, (midi - 69) / 12);
    }

    startInternalVoice(midi, velocity = 90) {
        if (this.routeMode !== 'internal' && this.routeMode !== 'both') return;
        this.stopInternalVoice(midi, true);

        const ctx = this.ensureAudioCtx();
        const now = ctx.currentTime;
        const freq = this.midiToFreq(midi);
        const peakGain = Math.max(0.04, Math.min(0.24, (velocity / 127) * 0.22));
        const sustainGain = Math.max(0.015, peakGain * (this.adsrSustainPct / 100));
        const aSec = Math.max(0.01, this.adsrAttackMs / 1000);
        const dSec = Math.max(0.02, this.adsrDecayMs / 1000);

        const master = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(4800, freq * 4.5), now);

        const oscs = new Array();
        const inst = this.instrument;

        if (inst === 'guitar') {
            filter.frequency.setValueAtTime(Math.min(5000, freq * 5.0), now);
            filter.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.6), now + 0.28);
            const o1 = ctx.createOscillator();
            const o2 = ctx.createOscillator();
            o1.type = 'triangle';
            o2.type = 'sawtooth';
            const g2 = ctx.createGain();
            g2.gain.setValueAtTime(0.28, now);
            o1.frequency.setValueAtTime(freq, now);
            o2.frequency.setValueAtTime(freq, now);
            o1.connect(filter);
            o2.connect(g2);
            g2.connect(filter);
            oscs.push(o1, o2);
        } else if (inst === 'piano' || inst === 'marimba') {
            const osc = ctx.createOscillator();
            osc.type = inst === 'marimba' ? 'sine' : 'triangle';
            osc.frequency.setValueAtTime(freq, now);
            osc.connect(filter);
            oscs.push(osc);
        } else if (inst === 'organ') {
            for (const mult of Array.of(1, 2, 4)) {
                const o = ctx.createOscillator();
                o.type = mult === 1 ? 'triangle' : 'sine';
                o.frequency.setValueAtTime(freq * mult, now);
                o.connect(filter);
                oscs.push(o);
            }
        } else if (inst === 'harpsichord') {
            filter.frequency.setValueAtTime(Math.min(6200, freq * 6.5), now);
            filter.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 2.1), now + 0.24);
            const o1 = ctx.createOscillator();
            const o2 = ctx.createOscillator();
            o1.type = 'sawtooth';
            o2.type = 'square';
            const g2 = ctx.createGain();
            g2.gain.setValueAtTime(0.32, now);
            o1.frequency.setValueAtTime(freq, now);
            o2.frequency.setValueAtTime(freq * 2, now);
            o1.connect(filter);
            o2.connect(g2);
            g2.connect(filter);
            oscs.push(o1, o2);
        } else if (inst === 'rock_bass') {
            filter.frequency.setValueAtTime(Math.min(1800, freq * 3.8), now);
            filter.frequency.exponentialRampToValueAtTime(Math.max(160, freq * 1.4), now + 0.18);
            const o1 = ctx.createOscillator();
            const o2 = ctx.createOscillator();
            o1.type = 'sawtooth';
            o2.type = 'triangle';
            o1.frequency.setValueAtTime(freq, now);
            o2.frequency.setValueAtTime(freq * 0.5, now);
            o1.connect(filter);
            o2.connect(filter);
            oscs.push(o1, o2);
        } else if (inst === 'synth_lead') {
            filter.frequency.setValueAtTime(Math.min(4800, freq * 5.2), now);
            const o1 = ctx.createOscillator();
            const o2 = ctx.createOscillator();
            o1.type = 'sawtooth';
            o2.type = 'square';
            o1.frequency.setValueAtTime(freq, now);
            o2.frequency.setValueAtTime(freq, now);
            o2.detune.setValueAtTime(9, now);
            o1.connect(filter);
            o2.connect(filter);
            oscs.push(o1, o2);
        } else {
            const o1 = ctx.createOscillator();
            const o2 = ctx.createOscillator();
            o1.type = inst === 'choir' ? 'sine' : 'sawtooth';
            o2.type = 'triangle';
            o1.frequency.setValueAtTime(freq, now);
            o2.frequency.setValueAtTime(freq, now);
            if (inst === 'choir') o2.detune.setValueAtTime(7, now);
            o1.connect(filter);
            o2.connect(filter);
            oscs.push(o1, o2);
        }

        master.gain.setValueAtTime(0.001, now);
        master.gain.linearRampToValueAtTime(peakGain, now + aSec);
        master.gain.linearRampToValueAtTime(sustainGain, now + aSec + dSec);

        filter.connect(master);
        master.connect(ctx.destination);
        oscs.forEach(o => o.start(now));
        this.internalVoices.set(midi, { oscs, gain: master });
    }

    stopInternalVoice(midi, immediate = false) {
        const voice = this.internalVoices.get(midi);
        if (!voice) return;
        this.internalVoices.delete(midi);
        try {
            const ctx = this.audioCtx;
            if (ctx && ctx.state !== 'closed') {
                const now = ctx.currentTime;
                const relSec = immediate ? 0.025 : Math.max(0.035, this.adsrReleaseMs / 1000);
                voice.gain.gain.cancelScheduledValues(now);
                voice.gain.gain.setValueAtTime(Math.max(0.0008, voice.gain.gain.value), now);
                voice.gain.gain.exponentialRampToValueAtTime(0.0004, now + relSec);
                voice.oscs.forEach(o => o.stop(now + relSec + 0.015));
            }
        } catch (_) {}
    }

    sendExternalMessage(bytes) {
        if (this.routeMode !== 'external' && this.routeMode !== 'both') return;
        if (!this.midiAccess || !this.selectedPortId) return;
        const output = this.midiAccess.outputs.get(this.selectedPortId);
        if (output) {
            try {
                output.send(bytes);
            } catch (_) {}
        }
    }

    triggerNoteOn(midi, velocity = 90) {
        const clampedMidi = Math.max(24, Math.min(108, midi));
        const vel = Math.max(12, Math.min(127, Math.round(velocity)));
        this.lastVelocity = vel;
        this.startInternalVoice(clampedMidi, vel);
        if (this.routeMode === 'external' || this.routeMode === 'both') {
            this.sendExternalMessage(Array.of(0x90 | this.midiChannel, clampedMidi, vel));
            this.externalActiveNotes.add(clampedMidi);
        }
        if (this.onLogEvent) {
            this.onLogEvent({ type: 'noteOn', midi: clampedMidi, velocity: vel, ts: Date.now() });
        }
    }

    triggerNoteOff(midi, immediate = false) {
        if (midi === null || midi === undefined) return;
        this.stopInternalVoice(midi, immediate);
        if (this.externalActiveNotes.has(midi)) {
            this.sendExternalMessage(Array.of(0x80 | this.midiChannel, midi, 0));
            this.externalActiveNotes.delete(midi);
        }
        if (this.onLogEvent) {
            this.onLogEvent({ type: 'noteOff', midi, velocity: 0, ts: Date.now() });
        }
    }

    clearTimers() {
        if (this.envTimer) { clearInterval(this.envTimer); this.envTimer = null; }
        if (this.releaseTimer) { clearInterval(this.releaseTimer); this.releaseTimer = null; }
        if (this.arpTimer) { clearInterval(this.arpTimer); this.arpTimer = null; }
        if (this.arpGateTimer) { clearTimeout(this.arpGateTimer); this.arpGateTimer = null; }
        if (this.testNoteTimer) { clearTimeout(this.testNoteTimer); this.testNoteTimer = null; }
    }

    startSustainedEnvelope(midi, peakVel) {
        if (this.envTimer) { clearInterval(this.envTimer); this.envTimer = null; }
        if (this.releaseTimer) { clearInterval(this.releaseTimer); this.releaseTimer = null; }
        this.noteStartMs = performance.now();
        this.peakVelocity = peakVel;
        const initVel = this.adsrAttackMs > 25 ? this.computeAdsrVelocity(0, peakVel) : peakVel;
        this.triggerNoteOn(midi, initVel);

        this.envTimer = setInterval(() => {
            if (this.activeMidi === null || this.arpEnabled) {
                clearInterval(this.envTimer);
                this.envTimer = null;
                return;
            }
            const elapsed = performance.now() - this.noteStartMs;
            const envVel = this.computeAdsrVelocity(elapsed, this.peakVelocity);
            if (envVel !== this.lastVelocity) {
                this.lastVelocity = envVel;
                // Sende CC#7 (Channel Volume) an externe MIDI-Empfänger zur dynamischen Velocity-Hüllkurve
                this.sendExternalMessage(Array.of(0xB0 | this.midiChannel, 7, envVel));
                if (this.onStateChange) {
                    this.onStateChange({ midi: this.activeMidi, velocity: this.lastVelocity, arpSequence: new Array() });
                }
            }
        }, 35);
    }

    beginSustainedRelease(midi) {
        if (this.envTimer) { clearInterval(this.envTimer); this.envTimer = null; }
        if (this.releaseTimer) { clearInterval(this.releaseTimer); this.releaseTimer = null; }
        const relMs = Math.max(0, this.adsrReleaseMs);
        if (relMs <= 30) {
            this.lastVelocity = 0;
            this.triggerNoteOff(midi, true);
            return;
        }
        const startRelMs = performance.now();
        const startVel = Math.max(15, this.lastVelocity || this.peakVelocity);
        this.stopInternalVoice(midi, false);
        this.releaseTimer = setInterval(() => {
            const elapsed = performance.now() - startRelMs;
            const frac = Math.min(1, elapsed / relMs);
            const curVel = Math.max(0, Math.round(startVel * (1 - frac)));
            this.lastVelocity = curVel;
            if (this.routeMode === 'external' || this.routeMode === 'both') {
                this.sendExternalMessage(Array.of(0xB0 | this.midiChannel, 7, curVel));
            }
            if (this.onStateChange) {
                this.onStateChange({ midi, velocity: curVel, arpSequence: new Array() });
            }
            if (frac >= 1) {
                clearInterval(this.releaseTimer);
                this.releaseTimer = null;
                this.lastVelocity = 0;
                this.triggerNoteOff(midi, true);
                this.sendExternalMessage(Array.of(0xB0 | this.midiChannel, 7, 100));
                if (this.onStateChange) {
                    this.onStateChange({ midi: null, velocity: 0, arpSequence: new Array() });
                }
            }
        }, 30);
    }

    triggerArpTick() {
        if (!this.arpEnabled || this.arpBaseMidi === null || this.arpSequence.length === 0) return;
        if (this.arpGateTimer) { clearTimeout(this.arpGateTimer); this.arpGateTimer = null; }
        if (this.arpPlayingMidi !== null) {
            this.triggerNoteOff(this.arpPlayingMidi, true);
            this.arpPlayingMidi = null;
        }
        const idx = this.arpStepCursor % this.arpSequence.length;
        const targetMidi = this.arpSequence[idx];
        this.arpStepCursor = (idx + 1) % this.arpSequence.length;

        const elapsed = performance.now() - this.noteStartMs;
        const stepVel = this.computeAdsrVelocity(elapsed, this.peakVelocity);
        this.activeMidi = targetMidi;
        this.arpPlayingMidi = targetMidi;
        this.triggerNoteOn(targetMidi, stepVel);

        const stepMs = this.getArpStepMs();
        const gateMs = Math.max(25, Math.round(stepMs * 0.8));
        this.arpGateTimer = setTimeout(() => {
            if (this.arpPlayingMidi === targetMidi) {
                this.triggerNoteOff(targetMidi, false);
                this.arpPlayingMidi = null;
            }
        }, gateMs);

        if (this.onStateChange) {
            this.onStateChange({
                midi: targetMidi,
                velocity: this.lastVelocity,
                arpSequence: this.arpSequence
            });
        }
    }

    restartArpTimer() {
        if (this.arpTimer) { clearInterval(this.arpTimer); this.arpTimer = null; }
        const stepMs = this.getArpStepMs();
        this.arpTimer = setInterval(() => this.triggerArpTick(), stepMs);
    }

    startArpeggiator(baseMidi, peakVel) {
        if (this.releaseTimer) { clearInterval(this.releaseTimer); this.releaseTimer = null; }
        this.arpBaseMidi = baseMidi;
        this.arpSequence = this.buildArpSequence(baseMidi);
        this.arpStepCursor = 0;
        this.noteStartMs = performance.now();
        this.peakVelocity = peakVel;
        this.triggerArpTick();
        this.restartArpTimer();
    }

    stopArpeggiator() {
        if (this.arpTimer) { clearInterval(this.arpTimer); this.arpTimer = null; }
        if (this.arpGateTimer) { clearTimeout(this.arpGateTimer); this.arpGateTimer = null; }
        if (this.arpPlayingMidi !== null) {
            this.triggerNoteOff(this.arpPlayingMidi, false);
            this.arpPlayingMidi = null;
        }
        this.arpBaseMidi = null;
        this.arpSequence = new Array();
        this.arpStepCursor = 0;
        this.activeMidi = null;
        this.lastVelocity = 0;
    }

    processDetectedPitch(result, levelPercent = 50, audioCtx = null) {
        if (audioCtx) this.ensureAudioCtx(audioCtx);

        if (!result) {
            this.candidateMidi = null;
            this.candidateCount = 0;
            if (this.activeMidi !== null || this.arpBaseMidi !== null) {
                this.silenceFrames++;
                if (this.silenceFrames >= 3) {
                    this.silenceFrames = 0;
                    if (this.arpEnabled) {
                        this.stopArpeggiator();
                    } else {
                        const prev = this.activeMidi;
                        this.activeMidi = null;
                        this.beginSustainedRelease(prev);
                    }
                }
            }
            return this.activeMidi;
        }

        this.silenceFrames = 0;
        const shiftedMidi = Math.max(24, Math.min(108, result.midi + this.semitoneShift));

        if (this.arpEnabled) {
            if (shiftedMidi === this.arpBaseMidi && this.arpTimer) {
                this.candidateMidi = shiftedMidi;
                this.candidateCount = this.holdFramesRequired;
                return this.activeMidi;
            }
            if (this.candidateMidi === shiftedMidi) this.candidateCount++;
            else {
                this.candidateMidi = shiftedMidi;
                this.candidateCount = 1;
            }
            if (this.candidateCount >= this.holdFramesRequired) {
                const peak = Math.max(45, Math.min(125, Math.round(45 + (levelPercent || 50) * 0.8)));
                this.startArpeggiator(shiftedMidi, peak);
            }
            return this.activeMidi;
        }

        if (shiftedMidi === this.activeMidi) {
            this.candidateMidi = shiftedMidi;
            this.candidateCount = this.holdFramesRequired;
            return this.activeMidi;
        }

        if (this.candidateMidi === shiftedMidi) {
            this.candidateCount++;
        } else {
            this.candidateMidi = shiftedMidi;
            this.candidateCount = 1;
        }

        if (this.candidateCount >= this.holdFramesRequired) {
            const oldMidi = this.activeMidi;
            this.activeMidi = shiftedMidi;
            if (oldMidi !== null && oldMidi !== shiftedMidi) {
                this.triggerNoteOff(oldMidi, true);
            }
            const peak = Math.max(45, Math.min(125, Math.round(45 + (levelPercent || 50) * 0.8)));
            this.startSustainedEnvelope(shiftedMidi, peak);
        }
        return this.activeMidi;
    }

    playTestNote(baseMidi = 48, durationMs = 1300) {
        this.panic();
        this.ensureAudioCtx();
        const shifted = Math.max(24, Math.min(108, baseMidi + this.semitoneShift));
        const peakVel = 108;
        if (this.arpEnabled) {
            this.startArpeggiator(shifted, peakVel);
        } else {
            this.activeMidi = shifted;
            this.startSustainedEnvelope(shifted, peakVel);
        }
        this.testNoteTimer = setTimeout(() => {
            this.testNoteTimer = null;
            if (this.arpEnabled) {
                this.stopArpeggiator();
            } else if (this.activeMidi !== null) {
                const m = this.activeMidi;
                this.activeMidi = null;
                this.beginSustainedRelease(m);
            }
        }, durationMs);
        return shifted;
    }

    panic() {
        this.clearTimers();
        for (const m of Array.from(this.internalVoices.keys())) {
            this.stopInternalVoice(m, true);
        }
        for (const m of Array.from(this.externalActiveNotes)) {
            this.sendExternalMessage(Array.of(0x80 | this.midiChannel, m, 0));
        }
        this.externalActiveNotes.clear();
        // CC 123: All Notes Off + CC 7 Reset
        this.sendExternalMessage(Array.of(0xB0 | this.midiChannel, 123, 0));
        this.sendExternalMessage(Array.of(0xB0 | this.midiChannel, 7, 100));
        this.activeMidi = null;
        this.arpBaseMidi = null;
        this.arpPlayingMidi = null;
        this.arpSequence = new Array();
        this.arpStepCursor = 0;
        this.candidateMidi = null;
        this.candidateCount = 0;
        this.silenceFrames = 0;
        this.lastVelocity = 0;
        if (this.onStateChange) {
            this.onStateChange({ midi: null, velocity: 0, arpSequence: new Array() });
        }
    }
}

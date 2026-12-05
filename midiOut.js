export class MidiOutputEngine {
    constructor({ onLogEvent = null, onPortsChanged = null } = {}) {
        this.onLogEvent = onLogEvent;
        this.onPortsChanged = onPortsChanged;
        this.midiAccess = null;
        this.webMidiSupported = typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function';
        this.outputs = new Array();

        this.routeMode = 'internal'; // 'internal' | 'external' | 'both'
        this.selectedPortId = '';
        this.midiChannel = 0; // 0..15
        this.instrument = 'piano';
        this.octaveShift = 0; // -1 | 0 | 1
        this.holdFramesRequired = 3;

        this.referenceA4 = 442;
        this.audioCtx = null;
        this.internalVoices = new Map(); // midi -> { oscs, gain }
        this.externalActiveNotes = new Set();

        this.activeMidi = null;
        this.candidateMidi = null;
        this.candidateCount = 0;
        this.silenceFrames = 0;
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

    setOctaveShift(shift) {
        this.octaveShift = Math.max(-2, Math.min(2, Number(shift) || 0));
    }

    setHoldFramesRequired(frames) {
        this.holdFramesRequired = Math.max(1, Math.min(10, Number(frames) || 3));
    }

    setReferenceFrequency(a4) {
        this.referenceA4 = Number(a4) || 442;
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

    midiToFreq(midi) {
        return this.referenceA4 * Math.pow(2, (midi - 69) / 12);
    }

    startInternalVoice(midi, velocity = 90) {
        if (this.routeMode !== 'internal' && this.routeMode !== 'both') return;
        this.stopInternalVoice(midi);

        const ctx = this.ensureAudioCtx();
        const now = ctx.currentTime;
        const freq = this.midiToFreq(midi);
        const gainScale = Math.max(0.05, Math.min(0.24, (velocity / 127) * 0.20));

        const master = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(Math.min(4800, freq * 4.5), now);

        const oscs = new Array();
        const inst = this.instrument;

        if (inst === 'piano' || inst === 'marimba') {
            const osc = ctx.createOscillator();
            osc.type = inst === 'marimba' ? 'sine' : 'triangle';
            osc.frequency.setValueAtTime(freq, now);
            master.gain.setValueAtTime(0.001, now);
            master.gain.linearRampToValueAtTime(gainScale, now + 0.015);
            master.gain.exponentialRampToValueAtTime(gainScale * 0.55, now + 0.4);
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
            master.gain.setValueAtTime(0.001, now);
            master.gain.linearRampToValueAtTime(gainScale * 0.6, now + 0.025);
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
            master.gain.setValueAtTime(0.001, now);
            master.gain.linearRampToValueAtTime(gainScale * 0.75, now + 0.04);
            oscs.push(o1, o2);
        }

        filter.connect(master);
        master.connect(ctx.destination);
        oscs.forEach(o => o.start(now));
        this.internalVoices.set(midi, { oscs, gain: master });
    }

    stopInternalVoice(midi) {
        const voice = this.internalVoices.get(midi);
        if (!voice) return;
        this.internalVoices.delete(midi);
        try {
            const ctx = this.audioCtx;
            if (ctx && ctx.state !== 'closed') {
                const now = ctx.currentTime;
                voice.gain.gain.cancelScheduledValues(now);
                voice.gain.gain.setValueAtTime(Math.max(0.001, voice.gain.gain.value), now);
                voice.gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.045);
                voice.oscs.forEach(o => o.stop(now + 0.055));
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
        const vel = Math.max(25, Math.min(127, Math.round(velocity)));
        this.startInternalVoice(clampedMidi, vel);
        if (this.routeMode === 'external' || this.routeMode === 'both') {
            this.sendExternalMessage(Array.of(0x90 | this.midiChannel, clampedMidi, vel));
            this.externalActiveNotes.add(clampedMidi);
        }
        if (this.onLogEvent) {
            this.onLogEvent({ type: 'noteOn', midi: clampedMidi, velocity: vel, ts: Date.now() });
        }
    }

    triggerNoteOff(midi) {
        if (midi === null || midi === undefined) return;
        this.stopInternalVoice(midi);
        if (this.externalActiveNotes.has(midi)) {
            this.sendExternalMessage(Array.of(0x80 | this.midiChannel, midi, 0));
            this.externalActiveNotes.delete(midi);
        }
        if (this.onLogEvent) {
            this.onLogEvent({ type: 'noteOff', midi, velocity: 0, ts: Date.now() });
        }
    }

    processDetectedPitch(result, levelPercent = 50, audioCtx = null) {
        if (audioCtx) this.ensureAudioCtx(audioCtx);

        if (!result) {
            this.candidateMidi = null;
            this.candidateCount = 0;
            if (this.activeMidi !== null) {
                this.silenceFrames++;
                if (this.silenceFrames >= 3) {
                    const prev = this.activeMidi;
                    this.activeMidi = null;
                    this.silenceFrames = 0;
                    this.triggerNoteOff(prev);
                }
            }
            return this.activeMidi;
        }

        this.silenceFrames = 0;
        const shiftedMidi = Math.max(24, Math.min(108, result.midi + this.octaveShift * 12));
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
                this.triggerNoteOff(oldMidi);
            }
            const vel = Math.max(45, Math.min(125, Math.round(45 + (levelPercent || 50) * 0.8)));
            this.triggerNoteOn(shiftedMidi, vel);
        }
        return this.activeMidi;
    }

    panic() {
        for (const m of Array.from(this.internalVoices.keys())) {
            this.stopInternalVoice(m);
        }
        for (const m of Array.from(this.externalActiveNotes)) {
            this.sendExternalMessage(Array.of(0x80 | this.midiChannel, m, 0));
        }
        this.externalActiveNotes.clear();
        // CC 123: All Notes Off
        this.sendExternalMessage(Array.of(0xB0 | this.midiChannel, 123, 0));
        this.activeMidi = null;
        this.candidateMidi = null;
        this.candidateCount = 0;
        this.silenceFrames = 0;
    }
}

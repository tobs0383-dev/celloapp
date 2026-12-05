export class CelloAudioEngine {
    constructor(onPitchDetected, onLevelUpdate = null) {
        this.audioCtx = null;
        this.analyser = null;
        this.gainNode = null;
        this.inputMerger = null;
        this.mediaStream = null;
        this.isRunning = false;
        this.onPitchDetected = onPitchDetected;
        this.onLevelUpdate = onLevelUpdate;

        this.referenceA4 = 442;
        this.allowedMidiNotes = new Array();
        this.targetMidiNote = null;
        this.mode = 'position';

        // Optimiert für akustisches Cello auf dem Notenständer (iPad/iPhone)
        this.micGain = 3;         // 3x Vorverstärkung für eingebaute Mikrofone
        this.rmsThreshold = 0.002; // Deutlich empfindlicher für leise/tiefe Töne
        this.yinThreshold = 0.30;  // Toleranter gegenüber Raumhall beim akustischen Cello

        this.pitchHistory = new Array();
        this.historySize = 4;
    }

    setReferenceFrequency(freq) {
        this.referenceA4 = Number(freq);
    }

    setMicGain(gainValue) {
        this.micGain = Number(gainValue) || 1.0;
        if (this.gainNode && this.audioCtx) {
            this.gainNode.gain.setValueAtTime(this.micGain, this.audioCtx.currentTime);
        }
    }
    
    setInputProfile(profile) {
        if (profile === 'ecello') {
            this.setMicGain(1.0);
            this.rmsThreshold = 0.008;  // Filtert Kabel-/Bogen-Nebengeräusche sauber aus
            this.yinThreshold = 0.22;  // Strenge Tonreinheit für direktes Line-Signal
        } else if (profile === 'acoustic_far') {
            this.setMicGain(5.0);
            this.rmsThreshold = 0.0015; // Sehr empfindlich für größeren Abstand
            this.yinThreshold = 0.34;  // Hohe Raumhall-Toleranz
        } else {
            // Standard: 'acoustic' (iPad/iPhone auf dem Notenständer)
            this.setMicGain(3.0);
            this.rmsThreshold = 0.002;
            this.yinThreshold = 0.30;
        }
    }

    setStabilityLevel(level) {
        const val = Number(level);
        this.historySize = Math.max(2, Math.min(10, Math.round(val / 2)));
    }

    setFilterContext(mode, midiPool, singleTarget = null) {
        this.mode = mode;
        this.allowedMidiNotes = midiPool;
        this.targetMidiNote = singleTarget;
        this.pitchHistory = new Array();
    }

    midiToFreq(midi) {
        return this.referenceA4 * Math.pow(2, (midi - 69) / 12);
    }

    async getAudioInputDevices() {
        const tempStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        tempStream.getTracks().forEach(t => t.stop());

        const devices = await navigator.mediaDevices.enumerateDevices();
        return devices.filter(d => d.kind === 'audioinput');
    }

    async start(deviceId = '') {
        if (this.isRunning) {
            this.stop();
        }
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (this.audioCtx.state === 'suspended') {
            await this.audioCtx.resume();
        }

        const audioConstraints = {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false
        };
        if (deviceId) {
            audioConstraints.deviceId = { exact: deviceId };
        }

        this.mediaStream = await navigator.mediaDevices.getUserMedia({
            audio: audioConstraints
        });

        const source = this.audioCtx.createMediaStreamSource(this.mediaStream);

        // Software-Vorverstärker für iPad/iPhone Mikrofone auf dem Notenständer
        this.gainNode = this.audioCtx.createGain();
        this.gainNode.gain.value = this.micGain;

        // Bandpass-Filter für Cello-Bereich (ca. 40 Hz bis 1250 Hz, schont tiefes C2 bei 65,4 Hz)
        const highpass = this.audioCtx.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.value = 40;

        const lowpass = this.audioCtx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 1250;

        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 4096;

        const merger = this.audioCtx.createChannelMerger(1);
        this.inputMerger = merger;
        source.connect(merger);
        merger.connect(this.gainNode);
        this.gainNode.connect(highpass);
        highpass.connect(lowpass);
        lowpass.connect(this.analyser);

        this.isRunning = true;
        this.buffer = new Float32Array(this.analyser.fftSize);
        this.detectLoop();
    }
    stop() {
        this.isRunning = false;
        this.inputMerger = null;
        if (this.mediaStream) {
            this.mediaStream.getTracks().forEach(t => t.stop());
            this.mediaStream = null;
        }
        if (this.audioCtx) {
            this.audioCtx.close();
            this.audioCtx = null;
        }
        if (this.onLevelUpdate) this.onLevelUpdate(0);
    }

    playSuccessBeep() {
        try {
            const ctx = this.audioCtx || new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(1318.5, ctx.currentTime + 0.06);

            gain.gain.setValueAtTime(0.12, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(ctx.currentTime);
            osc.stop(ctx.currentTime + 0.17);
        } catch (e) {
            console.warn('Audio-Feedback konnte nicht abgespielt werden:', e);
        }
    }

    detectLoop() {
        if (!this.isRunning) return;
        this.analyser.getFloatTimeDomainData(this.buffer);

        const freq = this.analyzePitch(this.buffer, this.audioCtx.sampleRate);

        if (freq > 0) {
            this.pitchHistory.push(freq);
            if (this.pitchHistory.length > this.historySize) {
                this.pitchHistory.shift();
            }
            const smoothedFreq = this.getMedian(this.pitchHistory);
            const result = this.evaluateIntonation(smoothedFreq);
            this.onPitchDetected(result);
        } else {
            this.pitchHistory = new Array();
            this.onPitchDetected(null);
        }

        requestAnimationFrame(() => this.detectLoop());
    }

    analyzePitch(buf, sampleRate) {
        const SIZE = buf.length;
        let rms = 0;
        for (let i = 0; i < SIZE; i++) {
            rms += buf[i] * buf[i];
        }
        rms = Math.sqrt(rms / SIZE);

        if (this.onLevelUpdate) {
            const percent = Math.min(100, Math.round(rms * 350));
            this.onLevelUpdate(percent);
        }

        if (rms < this.rmsThreshold) return -1;

        const candidates = (this.mode === 'melody' && this.targetMidiNote !== null)
            ? Array.of(this.targetMidiNote)
            : this.allowedMidiNotes;

        let minFreq = 60;
        let maxFreq = 900;

        if (candidates && candidates.length > 0) {
            const lowestMidi = Math.min(...candidates);
            const highestMidi = Math.max(...candidates);
            minFreq = this.midiToFreq(lowestMidi - 3);
            maxFreq = this.midiToFreq(highestMidi + 3);
        }

        const minTau = Math.max(2, Math.floor(sampleRate / maxFreq));
        const maxTau = Math.min(Math.floor(SIZE / 2), Math.ceil(sampleRate / minFreq));
        const winSize = Math.min(2048, SIZE - maxTau);

        const diff = new Float32Array(maxTau + 1);
        let runningSum = 0;
        diff[0] = 1;

        for (let tau = 1; tau <= maxTau; tau++) {
            let sum = 0;
            for (let i = 0; i < winSize; i++) {
                const delta = buf[i] - buf[i + tau];
                sum += delta * delta;
            }
            runningSum += sum;
            diff[tau] = sum * tau / (runningSum || 1);
        }

        // Alle lokalen Minima unterhalb yinThreshold sammeln, statt blind beim ersten Oberton-Dip abzubrechen
        const dips = new Array();
        let globalMinVal = 1;

        for (let tau = minTau; tau <= maxTau; tau++) {
            if (diff[tau] < globalMinVal) globalMinVal = diff[tau];
            if (diff[tau] < this.yinThreshold && (tau === minTau || diff[tau] <= diff[tau - 1])) {
                while (tau + 1 <= maxTau && diff[tau + 1] < diff[tau]) {
                    tau++;
                    if (diff[tau] < globalMinVal) globalMinVal = diff[tau];
                }
                dips.push({ tau, val: diff[tau] });
            }
        }

        if (dips.length === 0) return -1;

        // Erstes Minimum wählen, das annähernd so tief ist wie das globale Minimum
        // (verhindert Oktavsprünge bei schwachem C2/D2-Grundton, ohne echte höhere Töne nach unten zu ziehen)
        const acceptLimit = Math.max(0.003, globalMinVal * 2.5);
        let bestTau = dips[0].tau;
        for (const dip of dips) {
            if (dip.val <= acceptLimit) {
                bestTau = dip.tau;
                break;
            }
        }

        const s0 = bestTau > 1 ? diff[bestTau - 1] : diff[bestTau];
        const s1 = diff[bestTau];
        const s2 = bestTau + 1 <= maxTau ? diff[bestTau + 1] : diff[bestTau];
        const denom = 2 * (2 * s1 - s2 - s0);
        const adjustment = denom !== 0 ? (s2 - s0) / denom : 0;
        const exactTau = bestTau + (isFinite(adjustment) ? adjustment : 0);

        return sampleRate / exactTau;
    }

    evaluateIntonation(detectedFreq) {
        const candidates = (this.mode === 'melody' && this.targetMidiNote !== null)
            ? Array.of(this.targetMidiNote)
            : this.allowedMidiNotes;

        let closestMidi = candidates[0] || 36;
        let smallestCentDiff = Infinity;

        for (const midi of candidates) {
            const targetFreq = this.midiToFreq(midi);
            const cents = 1200 * Math.log2(detectedFreq / targetFreq);
            if (Math.abs(cents) < Math.abs(smallestCentDiff)) {
                smallestCentDiff = cents;
                closestMidi = midi;
            }
        }

        return {
            frequency: detectedFreq,
            midi: closestMidi,
            cents: Math.round(smallestCentDiff)
        };
    }

    getMedian(arr) {
        const sorted = Array.from(arr).sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    }
}

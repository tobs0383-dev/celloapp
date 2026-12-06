export class ClapDetector {
    constructor({ onDoubleClap = null, onQuadClap = null, onTapTempo = null, onClapPulse = null, isQuadClapActive = null, isMaskedTime = null } = {}) {
        this.onDoubleClap = onDoubleClap;
        this.onQuadClap = onQuadClap;
        this.onTapTempo = onTapTempo;
        this.onClapPulse = onClapPulse;
        this.isQuadClapActive = isQuadClapActive;
        this.isMaskedTime = isMaskedTime;
        this.enabled = true;
        this.sensitivity = 1.0; // 0.7 = Niedrig, 1.0 = Mittel (Standard), 1.4 = Hoch, 1.9 = Sehr hoch

        this.bgRms = 0.001;
        this.pendingSpike = null;
        this.lastConfirmedMs = 0;
        this.clapTimes = new Array();
        this.doubleClapTimer = null;
    }

    setSensitivity(val) {
        this.sensitivity = Math.max(0.5, Math.min(2.5, Number(val) || 1.0));
    }

    reset() {
        this.bgRms = 0.001;
        this.pendingSpike = null;
        this.clapTimes = new Array();
        if (this.doubleClapTimer) {
            clearTimeout(this.doubleClapTimer);
            this.doubleClapTimer = null;
        }
    }

    processBuffer(buf, nowMs = performance.now(), audioTimeSec = 0) {
        if (!this.enabled) return;

        let sumSq = 0;
        let peak = 0;
        let diffSq = 0;
        let zeroCrossings = 0;
        let prev = buf[0] || 0;

        for (let i = 0; i < buf.length; i++) {
            const s = buf[i];
            sumSq += s * s;
            const abs = s < 0 ? -s : s;
            if (abs > peak) peak = abs;
            if (i > 0) {
                const d = s - prev;
                diffSq += d * d;
                if ((s >= 0 && prev < 0) || (s < 0 && prev >= 0)) zeroCrossings++;
            }
            prev = s;
        }

        const rms = Math.sqrt(sumSq / buf.length);
        const diffRms = Math.sqrt(diffSq / Math.max(1, buf.length - 1));
        const zcr = zeroCrossings / buf.length;

        // Prüfen, ob ein vorheriger Impuls wie ein echtes Klopfen/Klatschen schnell abklingt
        if (this.pendingSpike) {
            const elapsedStart = nowMs - this.pendingSpike.startMs;
            // Innerhalb der ersten 35 ms den wahren Impuls-Peak nachführen (verhindert Frame-Rand-Fehler)
            if (elapsedStart <= 35 && peak > this.pendingSpike.peak) {
                this.pendingSpike.peak = peak;
                this.pendingSpike.rms = Math.max(this.pendingSpike.rms, rms);
                this.pendingSpike.zcr = Math.max(this.pendingSpike.zcr, zcr);
                this.pendingSpike.diffRms = Math.max(this.pendingSpike.diffRms, diffRms);
                this.pendingSpike.peakMs = nowMs;
            } else if ((nowMs - this.pendingSpike.peakMs) >= 70) {
                const decayed = (rms < this.pendingSpike.rms * 0.72) || (peak < this.pendingSpike.peak * 0.58);
                const snappy = this.pendingSpike.zcr > 0.075 || (this.pendingSpike.diffRms / (this.pendingSpike.rms || 1)) > 0.45;
                const spike = this.pendingSpike;
                this.pendingSpike = null;

                if (decayed || snappy) {
                    this.registerConfirmedClap(spike.peakMs);
                }
            }
        }

        // Metronom-Klick-Fenster ignorieren, damit Lautsprecher-Klicks nicht selbst auslösen
        const masked = this.isMaskedTime ? this.isMaskedTime(audioTimeSec) : false;
        const minPeak = 0.036 / this.sensitivity;
        const minRms = 0.0050 / this.sensitivity;

        if (!masked && !this.pendingSpike && (nowMs - this.lastConfirmedMs) > 115) {
            const jumpRatio = rms / Math.max(0.0008, this.bgRms);
            const crest = peak / Math.max(0.0005, rms);
            if (peak > minPeak && rms > minRms && jumpRatio > 2.6 && crest > 2.2) {
                this.pendingSpike = { startMs: nowMs, peakMs: nowMs, rms, peak, diffRms, zcr };
            }
        }

        // Hintergrund-Rauschpegel langsam nachführen (nicht durch kurze Spikes hochreißen lassen)
        if (!this.pendingSpike) {
            this.bgRms = this.bgRms * 0.90 + rms * 0.10;
        }
    }

    registerConfirmedClap(tMs) {
        this.lastConfirmedMs = tMs;

        if (this.clapTimes.length > 0 && (tMs - this.clapTimes[this.clapTimes.length - 1]) > 1850) {
            this.clapTimes = new Array();
        }
        this.clapTimes.push(tMs);
        if (this.clapTimes.length > 8) this.clapTimes.shift();

        if (this.onClapPulse) this.onClapPulse(this.clapTimes.length);

        if (this.doubleClapTimer) {
            clearTimeout(this.doubleClapTimer);
            this.doubleClapTimer = null;
        }

        if (this.clapTimes.length === 2) {
            const gap = this.clapTimes[1] - this.clapTimes[0];
            if (gap >= 100 && gap <= 480) {
                this.doubleClapTimer = setTimeout(() => {
                    this.doubleClapTimer = null;
                    this.clapTimes = new Array();
                    if (this.onDoubleClap) this.onDoubleClap();
                }, 500);
            }
            return;
        }

        if (this.isQuadClapActive && this.isQuadClapActive()) {
            if (this.clapTimes.length === 3) {
                return;
            }
            if (this.clapTimes.length === 4) {
                const intervals = Array.of(
                    this.clapTimes[1] - this.clapTimes[0],
                    this.clapTimes[2] - this.clapTimes[1],
                    this.clapTimes[3] - this.clapTimes[2]
                );
                if (intervals.every(g => g >= 100 && g <= 1850)) {
                    this.clapTimes = new Array();
                    if (this.onQuadClap) this.onQuadClap(intervals);
                    return;
                }
            }
        }

        if (this.clapTimes.length >= 3) {
            const recent = this.clapTimes.slice(-5);
            const intervals = new Array();
            for (let i = 1; i < recent.length; i++) {
                intervals.push(recent[i] - recent[i - 1]);
            }

            const lastGap = intervals[intervals.length - 1];
            const prevGap = intervals[intervals.length - 2];

            // Falls nach einem schnellen Doppel-Klatsch ein neuer langsamer Puls beginnt, neu ansetzen
            if (lastGap > 240 && prevGap > 0 && (lastGap / prevGap > 1.7 || prevGap / lastGap > 1.7)) {
                this.clapTimes = Array.of(recent[recent.length - 2], recent[recent.length - 1]);
                return;
            }

            const validRange = intervals.every(g => g >= 240 && g <= 1850);
            const minGap = Math.min(...intervals);
            const maxGap = Math.max(...intervals);
            if (validRange && maxGap / minGap <= 1.60) {
                const avgMs = intervals.reduce((a, b) => a + b, 0) / intervals.length;
                const bpm = Math.max(30, Math.min(240, Math.round(60000 / avgMs)));
                if (this.onTapTempo) this.onTapTempo(bpm, recent.length);
            }
        }
    }
}

export class CelloAudioEngine {
    constructor(onPitchDetected, onLevelUpdate = null, onOnsetBuffer = null) {
        this.audioCtx = null;
        this.analyser = null;
        this.onsetAnalyser = null;
        this.gainNode = null;
        this.inputMerger = null;
        this.mediaStream = null;
        this.isRunning = false;
        this.onPitchDetected = onPitchDetected;
        this.onLevelUpdate = onLevelUpdate;
        this.onOnsetBuffer = onOnsetBuffer;

        this.referenceA4 = 442;
        this.instrumentType = 'cello';
        this.inputProfile = 'acoustic';
        this.subharmonicTolerance = 2.5;
        this.highpassFilter = null;
        this.lowShelfFilter = null;
        this.lowpassFilter = null;
        this.yinDiffBuffer = new Float32Array(2049);
        this.allowedMidiNotes = new Array();
        this.targetMidiNote = null;
        this.mode = 'position';

        // Optimiert für akustisches Cello auf dem Notenständer (iPad/iPhone)
        this.micGain = 3;         // 3x Vorverstärkung für eingebaute Mikrofone
        this.baseRmsThreshold = 0.0075; // Stille-Schwelle gegen Raumrauschen / Brummen
        this.noiseGateScale = 1.0;
        this.rmsThreshold = this.baseRmsThreshold * this.noiseGateScale;
        this.yinThreshold = 0.28;  // Tolerant gegenüber Raumhall, blockt aber unharmonisches Rauschen
        this.maxCentDeviation = 125; // Verwirft unplausible Rausch-Ausreißer (> 1,25 Halbtöne neben Ziel/Lage)

        this.pitchHistory = new Array();
        this.historySize = 4;
        this.lastDetectedFreq = 0;
        this.lastYinVal = 1;
        this.allowOctaveMatch = false;
        this.vibratoSmoothing = false;
        this.lastDisplayMidi = null;
        this.displayCentBuffer = new Array();
        this.isCalibratingNoise = false;
        this.calibrationRmsSamples = new Array();
        this.isCapturingGainSamples = false;
        this.gainSampleRecords = new Array();
        this.gainCaptureAbort = null;
        this.gradualToneNodes = null;
        this.toneCtx = null;
        this.lastDetectRunMs = 0;
        this.detectIntervalMs = 32; // ~30 Hz verhindert Hauptthread-Überlastung auf 60/120-Hz-Displays
    }

    setReferenceFrequency(freq) {
        this.referenceA4 = Number(freq);
    }

    setMicGain(gainValue) {
        this.micGain = Math.max(0.5, Math.min(15.0, Number(gainValue) || 1.0));
        if (this.gainNode && this.audioCtx) {
            this.gainNode.gain.setValueAtTime(this.micGain, this.audioCtx.currentTime);
        }
    }

    setBaseRmsThreshold(val) {
        const clean = Math.max(0.003, Math.min(0.1, Number(val) || 0.0075));
        this.baseRmsThreshold = clean;
        this.rmsThreshold = this.baseRmsThreshold * this.noiseGateScale;
    }

    abortGainSampleCapture() {
        if (this.gainCaptureAbort) {
            const abortFn = this.gainCaptureAbort;
            this.gainCaptureAbort = null;
            abortFn();
        }
        this.isCapturingGainSamples = false;
        this.gainSampleRecords = new Array();
    }

    captureAudioSampleWindow(durationMs = 2500, onTick = null) {
        this.abortGainSampleCapture();
        return new Promise((resolve) => {
            this.gainSampleRecords = new Array();
            this.isCapturingGainSamples = true;
            const started = performance.now();
            let finished = false;
            let timeoutId = null;
            if (onTick) onTick(0, durationMs);
            const tickId = onTick ? setInterval(() => {
                if (finished) return;
                const elapsed = Math.min(durationMs, performance.now() - started);
                onTick(elapsed, durationMs);
            }, 150) : null;

            const finalize = (aborted = false) => {
                if (finished) return;
                finished = true;
                if (timeoutId) clearTimeout(timeoutId);
                if (tickId) clearInterval(tickId);
                if (this.gainCaptureAbort === abortHandler) this.gainCaptureAbort = null;
                this.isCapturingGainSamples = false;
                const records = aborted ? new Array() : this.gainSampleRecords.slice();
                this.gainSampleRecords = new Array();
                if (!aborted && onTick) onTick(durationMs, durationMs);
                resolve(records);
            };
            const abortHandler = () => finalize(true);
            this.gainCaptureAbort = abortHandler;
            timeoutId = setTimeout(() => finalize(false), durationMs);
        });
    }

    computeOptimalGain(playRecords = new Array(), quietRecords = new Array()) {
        const playRms = playRecords.map(r => r.rawRms).filter(v => Number.isFinite(v)).sort((a, b) => a - b);
        const playPeaks = playRecords.map(r => r.rawPeak).filter(v => Number.isFinite(v)).sort((a, b) => a - b);
        const quietRms = quietRecords.map(r => r.rawRms).filter(v => Number.isFinite(v)).sort((a, b) => a - b);

        const activePlay = playRms.filter(v => v > 0.0003);
        const usedPlay = activePlay.length >= 4 ? activePlay : playRms;

        if (usedPlay.length === 0) {
            return { optimalGain: 5.0, recommendedThreshold: 0.0065, weakSignal: true, playPostRms: 0, noisePostRms: 0 };
        }

        const p90Play = usedPlay[Math.min(usedPlay.length - 1, Math.floor(usedPlay.length * 0.90))];
        const p95Peak = playPeaks.length > 0
            ? playPeaks[Math.min(playPeaks.length - 1, Math.floor(playPeaks.length * 0.95))]
            : (p90Play * 2.5);

        const weakSignal = p90Play < 0.0006;
        let idealGain = weakSignal ? 8.0 : (0.155 / p90Play);
        if (p95Peak > 0.002) {
            const peakCap = 0.78 / p95Peak;
            idealGain = Math.min(idealGain, Math.max(1.0, peakCap));
        }
        const optimalGain = Math.max(1.0, Math.min(12.0, Math.round(idealGain * 2) / 2));

        const p80QuietRaw = quietRms.length > 0
            ? quietRms[Math.min(quietRms.length - 1, Math.floor(quietRms.length * 0.80))]
            : (p90Play * 0.12);

        const playPostRms = p90Play * optimalGain;
        const noisePostRms = p80QuietRaw * optimalGain;
        const rawThresh = Math.max(0.0045, noisePostRms * 1.45);
        const maxSafeThresh = playPostRms > 0.02 ? playPostRms * 0.42 : 0.06;
        const recommendedThreshold = Math.max(0.0045, Math.min(0.06, Number(Math.min(rawThresh, maxSafeThresh).toFixed(4))));

        return {
            optimalGain,
            recommendedThreshold,
            weakSignal,
            playPostRms: Number(playPostRms.toFixed(4)),
            noisePostRms: Number(noisePostRms.toFixed(4))
        };
    }
    
    setNoiseGate(scale) {
        this.noiseGateScale = Math.max(0.4, Math.min(4.0, Number(scale) || 1.0));
        this.rmsThreshold = this.baseRmsThreshold * this.noiseGateScale;
    }

    getPreFilterSettings() {
        const hpFreq = this.instrumentType === 'guitar' ? 65 : 45;
        const lpFreq = this.instrumentType === 'piano'
            ? 3200
            : (this.instrumentType === 'guitar' ? 2200 : 1350);
        const shelfFreq = this.instrumentType === 'guitar' ? 140 : 135;
        const shelfGain = (this.inputProfile === 'ecello' || this.instrumentType === 'piano')
            ? 0
            : (this.instrumentType === 'guitar' ? 2.5 : 4.5);
        return { hpFreq, lpFreq, shelfFreq, shelfGain };
    }

    syncPreFilterChain() {
        if (!this.audioCtx || this.audioCtx.state === 'closed') return;
        const { hpFreq, lpFreq, shelfFreq, shelfGain } = this.getPreFilterSettings();
        const now = this.audioCtx.currentTime;
        if (this.highpassFilter) {
            this.highpassFilter.frequency.setValueAtTime(hpFreq, now);
        }
        if (this.lowShelfFilter) {
            this.lowShelfFilter.frequency.setValueAtTime(shelfFreq, now);
            this.lowShelfFilter.gain.setValueAtTime(shelfGain, now);
        }
        if (this.lowpassFilter) {
            this.lowpassFilter.frequency.setValueAtTime(lpFreq, now);
        }
    }

    setInputProfile(profile) {
        this.inputProfile = profile === 'ecello' ? 'ecello' : 'acoustic';
        if (this.inputProfile === 'ecello') {
            this.baseRmsThreshold = 0.010;  // Filtert Kabel-/Bogen-Nebengeräusche sauber aus
            this.yinThreshold = 0.22;  // Strenge Tonreinheit für direktes Line-Signal
        } else {
            // Standard: 'acoustic' (eingebautes Mikrofon)
            this.baseRmsThreshold = 0.0075;
            this.yinThreshold = 0.28;
        }
        this.rmsThreshold = this.baseRmsThreshold * this.noiseGateScale;
        this.syncPreFilterChain();
    }

    setInstrumentType(instrument = 'cello') {
        this.instrumentType = instrument;
        if (instrument === 'guitar') {
            this.detectIntervalMs = 18; // ~55 Hz für schnelle Zupf-Ansprache
            this.yinThreshold = 0.30;
            this.historySize = 2;
            this.subharmonicTolerance = 2.2;
        } else if (instrument === 'piano') {
            this.detectIntervalMs = 18; // ~55 Hz für schnelle Tasten-Ansprache
            this.yinThreshold = 0.29;
            this.historySize = 2;
            this.subharmonicTolerance = 2.0;
        } else {
            this.detectIntervalMs = 32; // ~31 Hz für ruhige Intonations-Analyse
            this.yinThreshold = this.inputProfile === 'ecello' ? 0.22 : 0.28;
            this.historySize = 4;
            this.subharmonicTolerance = 2.5;
        }
        this.syncPreFilterChain();
        this.pitchHistory = new Array();
        this.lastDetectedFreq = 0;
    }

    setStabilityLevel(level) {
        const val = Number(level);
        this.historySize = Math.max(2, Math.min(10, Math.round(val / 2)));
    }

    setOctaveMatch(enabled) {
        this.allowOctaveMatch = Boolean(enabled);
        this.pitchHistory = new Array();
    }

    setVibratoSmoothing(enabled) {
        this.vibratoSmoothing = Boolean(enabled);
        this.displayCentBuffer = new Array();
        this.lastDisplayMidi = null;
    }

    isStreamHealthy() {
        if (!this.isRunning || !this.mediaStream) return false;
        const tracks = this.mediaStream.getAudioTracks();
        return tracks.length > 0 && tracks.some(t => t.readyState === 'live');
    }

    async ensureResumed() {
        if (this.audioCtx && this.audioCtx.state === 'suspended') {
            try {
                await this.audioCtx.resume();
            } catch (_) {}
        }
    }

    calibrateNoiseFloor(durationMs = 2000) {
        return new Promise((resolve) => {
            this.calibrationRmsSamples = new Array();
            this.isCalibratingNoise = true;
            setTimeout(() => {
                this.isCalibratingNoise = false;
                const samples = this.calibrationRmsSamples.slice().sort((a, b) => a - b);
                this.calibrationRmsSamples = new Array();
                if (samples.length === 0) {
                    resolve({ threshold: this.rmsThreshold, noiseRms: 0 });
                    return;
                }
                const p95Idx = Math.min(samples.length - 1, Math.floor(samples.length * 0.95));
                const p95 = samples[p95Idx];
                this.baseRmsThreshold = Math.max(0.004, Math.min(0.08, Number((p95 * 1.45).toFixed(4))));
                this.noiseGateScale = 1.0;
                this.rmsThreshold = this.baseRmsThreshold;
                resolve({ threshold: this.rmsThreshold, noiseRms: p95 });
            }, durationMs);
        });
    }

    getOutputAudioContext() {
        if (this.audioCtx && this.audioCtx.state !== 'closed') {
            if (this.audioCtx.state === 'suspended') this.audioCtx.resume().catch(() => {});
            return this.audioCtx;
        }
        if (!this.toneCtx || this.toneCtx.state === 'closed') {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return null;
            this.toneCtx = new Ctx();
        }
        if (this.toneCtx.state === 'suspended') {
            this.toneCtx.resume().catch(() => {});
        }
        return this.toneCtx;
    }

    playReferenceTone(midi, durationSec = 0.9) {
        try {
            const ctx = this.getOutputAudioContext();
            if (!ctx) return;

            const now = ctx.currentTime;
            const freq = this.midiToFreq(midi);
            const osc = ctx.createOscillator();
            const sub = ctx.createOscillator();
            const filter = ctx.createBiquadFilter();
            const gain = ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, now);
            sub.type = 'triangle';
            sub.frequency.setValueAtTime(freq, now);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(Math.min(3500, freq * 3.8), now);

            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.16, now + 0.04);
            gain.gain.setValueAtTime(0.15, Math.max(now + 0.05, now + durationSec - 0.12));
            gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

            osc.connect(filter);
            sub.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now);
            sub.start(now);
            osc.stop(now + durationSec + 0.02);
            sub.stop(now + durationSec + 0.02);
        } catch (e) {
            console.warn('Referenzton fehlgeschlagen:', e);
        }
    }

    startGradualReferenceTone(midi, { fadeInSec = 2.4, maxGain = 0.16, holdSec = 5.0 } = {}) {
        this.stopGradualReferenceTone();
        try {
            const ctx = this.getOutputAudioContext();
            if (!ctx) return;

            const now = ctx.currentTime;
            const freq = this.midiToFreq(midi);
            const osc = ctx.createOscillator();
            const sub = ctx.createOscillator();
            const filter = ctx.createBiquadFilter();
            const gain = ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, now);
            sub.type = 'triangle';
            sub.frequency.setValueAtTime(freq, now);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(Math.min(3200, freq * 3.5), now);

            const totalDur = fadeInSec + holdSec;
            gain.gain.setValueAtTime(0.0005, now);
            gain.gain.linearRampToValueAtTime(maxGain * 0.25, now + fadeInSec * 0.45);
            gain.gain.linearRampToValueAtTime(maxGain, now + fadeInSec);
            gain.gain.setValueAtTime(maxGain, now + totalDur - 0.18);
            gain.gain.exponentialRampToValueAtTime(0.0005, now + totalDur);

            osc.connect(filter);
            sub.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);

            osc.start(now);
            sub.start(now);
            osc.stop(now + totalDur + 0.03);
            sub.stop(now + totalDur + 0.03);

            const cleanupTimer = setTimeout(() => {
                if (this.gradualToneNodes && this.gradualToneNodes.osc === osc) {
                    this.gradualToneNodes = null;
                }
            }, (totalDur + 0.1) * 1000);

            this.gradualToneNodes = { ctx, osc, sub, gain, cleanupTimer };
        } catch (e) {
            console.warn('Sanfter Referenzton fehlgeschlagen:', e);
        }
    }

    stopGradualReferenceTone() {
        const nodes = this.gradualToneNodes;
        if (!nodes) return;
        this.gradualToneNodes = null;
        if (nodes.cleanupTimer) clearTimeout(nodes.cleanupTimer);
        try {
            const { ctx, osc, sub, gain } = nodes;
            if (ctx && ctx.state !== 'closed') {
                const now = ctx.currentTime;
                gain.gain.cancelScheduledValues(now);
                gain.gain.setValueAtTime(Math.max(0.0005, gain.gain.value), now);
                gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.045);
                osc.stop(now + 0.055);
                sub.stop(now + 0.055);
            }
        } catch (_) {
            // Bereits gestoppt
        }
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
        if (!navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== 'function') {
            return new Array();
        }
        if (!this.mediaStream && typeof navigator.mediaDevices.getUserMedia === 'function') {
            try {
                const tempStream = await navigator.mediaDevices.getUserMedia({ audio: true });
                tempStream.getTracks().forEach(t => t.stop());
            } catch (_) {}
        }

        const devices = await navigator.mediaDevices.enumerateDevices();
        return devices.filter(d => d.kind === 'audioinput');
    }

    async requestMicrophoneStream(deviceId = '') {
        if (typeof navigator === 'undefined' || !navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
            throw new Error('Mikrofon-API wird nicht unterstützt oder erfordert HTTPS / localhost (Chrome, Edge, Firefox, Safari).');
        }
        const rawConstraints = {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false
        };
        const candidates = new Array();
        if (deviceId) {
            candidates.push({ audio: Object.assign({ deviceId: { exact: deviceId } }, rawConstraints) });
        }
        candidates.push({ audio: rawConstraints });
        candidates.push({ audio: true });

        let lastErr = null;
        for (const constraint of candidates) {
            try {
                return await navigator.mediaDevices.getUserMedia(constraint);
            } catch (err) {
                lastErr = err;
                if (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError' || err.name === 'SecurityError')) {
                    throw err;
                }
            }
        }
        throw lastErr || new Error('Kein nutzbares Mikrofon gefunden.');
    }

    async start(deviceId = '') {
        if (this.isRunning) {
            this.stop();
        }
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) {
            throw new Error('Web Audio API wird von diesem Browser nicht unterstützt.');
        }
        this.audioCtx = new Ctx();
        if (this.audioCtx.state === 'suspended') {
            await this.audioCtx.resume();
        }

        this.mediaStream = await this.requestMicrophoneStream(deviceId);

        const source = this.audioCtx.createMediaStreamSource(this.mediaStream);

        // Software-Vorverstärker für iPad/iPhone Mikrofone auf dem Notenständer
        this.gainNode = this.audioCtx.createGain();
        this.gainNode.gain.value = this.micGain;

        // Bandpass- & Tiefton-Filter dynamisch ans gewählte Instrument/Mikro-Profil anpassen
        const { hpFreq, lpFreq, shelfFreq, shelfGain } = this.getPreFilterSettings();

        const highpass = this.audioCtx.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.value = hpFreq;
        this.highpassFilter = highpass;

        // Sanfter Low-Shelf-Boost hebt schwache C2/G2-Grundwellen kleiner iPad-/Handy-Mikros an
        const lowShelf = this.audioCtx.createBiquadFilter();
        lowShelf.type = 'lowshelf';
        lowShelf.frequency.value = shelfFreq;
        lowShelf.gain.value = shelfGain;
        this.lowShelfFilter = lowShelf;

        const lowpass = this.audioCtx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = lpFreq;
        this.lowpassFilter = lowpass;

        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 4096;

        // Breitband-Analyser vor dem Tiefpass für Klatschen & Klopfen auf den Korpus
        this.onsetAnalyser = this.audioCtx.createAnalyser();
        this.onsetAnalyser.fftSize = 1024;

        const merger = this.audioCtx.createChannelMerger(1);
        this.inputMerger = merger;
        source.connect(merger);
        merger.connect(this.gainNode);
        this.gainNode.connect(this.onsetAnalyser);
        this.gainNode.connect(highpass);
        highpass.connect(lowShelf);
        lowShelf.connect(lowpass);
        lowpass.connect(this.analyser);

        this.isRunning = true;
        this.lastDetectedFreq = 0;
        this.lastYinVal = 1;
        this.buffer = new Float32Array(this.analyser.fftSize);
        this.onsetBuffer = new Float32Array(this.onsetAnalyser.fftSize);
        this.detectLoop();
    }
    stop() {
        this.stopGradualReferenceTone();
        this.isRunning = false;
        this.inputMerger = null;
        this.onsetAnalyser = null;
        this.highpassFilter = null;
        this.lowShelfFilter = null;
        this.lowpassFilter = null;
        this.lastDetectedFreq = 0;
        this.lastYinVal = 1;
        if (this.mediaStream) {
            this.mediaStream.getTracks().forEach(t => t.stop());
            this.mediaStream = null;
        }
        if (this.audioCtx) {
            if (this.audioCtx.state !== 'closed') {
                this.audioCtx.close().catch(() => {});
            }
            this.audioCtx = null;
        }
        if (this.onLevelUpdate) this.onLevelUpdate(0);
    }

    playSuccessBeep() {
        try {
            const ctx = this.getOutputAudioContext();
            if (!ctx) return;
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

    playClapConfirmBeep() {
        try {
            const ctx = this.audioCtx || new (window.AudioContext || window.webkitAudioContext)();
            if (ctx.state === 'suspended') ctx.resume();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(1046.5, ctx.currentTime); // Kurzer, klarer C6-Piep

            gain.gain.setValueAtTime(0.16, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.095);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(ctx.currentTime);
            osc.stop(ctx.currentTime + 0.105);
        } catch (e) {
            console.warn('Bestätigungspiep fehlgeschlagen:', e);
        }
    }

    detectLoop() {
        if (!this.isRunning) return;
        const now = performance.now();
        if ((now - this.lastDetectRunMs) < this.detectIntervalMs) {
            requestAnimationFrame(() => this.detectLoop());
            return;
        }
        this.lastDetectRunMs = now;

        try {
            if (!this.analyser || !this.audioCtx) return;
            this.analyser.getFloatTimeDomainData(this.buffer);

            if (this.onsetAnalyser && this.onOnsetBuffer) {
                this.onsetAnalyser.getFloatTimeDomainData(this.onsetBuffer);
                this.onOnsetBuffer(this.onsetBuffer, this.audioCtx.currentTime);
            }

            const freq = this.analyzePitch(this.buffer, this.audioCtx.sampleRate);

            if (freq > 0) {
                // Bei sauberem Tonwechsel (> 70 Cent) Puffer direkt leeren, damit Läufe nicht verschmieren
                if (this.pitchHistory.length > 0 && this.lastYinVal <= 0.18) {
                    const prevMed = this.getMedian(this.pitchHistory);
                    const jumpCents = Math.abs(1200 * Math.log2(freq / prevMed));
                    if (jumpCents > 70) {
                        this.pitchHistory = new Array();
                    }
                }
                this.pitchHistory.push(freq);
                if (this.pitchHistory.length > this.historySize) {
                    this.pitchHistory.shift();
                }
                const smoothedFreq = this.getMedian(this.pitchHistory);
                const result = this.evaluateIntonation(smoothedFreq);
                if (Math.abs(result.cents) > this.maxCentDeviation) {
                    this.pitchHistory = new Array();
                    this.lastDetectedFreq = 0;
                    this.onPitchDetected(null);
                } else {
                    this.lastDetectedFreq = smoothedFreq;
                    this.onPitchDetected(result);
                }
            } else {
                this.pitchHistory = new Array();
                this.displayCentBuffer = new Array();
                this.lastDisplayMidi = null;
                this.lastDetectedFreq = 0;
                this.lastYinVal = 1;
                this.onPitchDetected(null);
            }
        } catch (err) {
            console.warn('Audio detectLoop Fehler:', err);
        }

        if (this.isRunning) {
            requestAnimationFrame(() => this.detectLoop());
        }
    }

    analyzePitch(buf, sampleRate) {
        const SIZE = buf.length;
        let rms = 0;
        let peak = 0;
        for (let i = 0; i < SIZE; i++) {
            const s = buf[i];
            rms += s * s;
            const abs = s < 0 ? -s : s;
            if (abs > peak) peak = abs;
        }
        rms = Math.sqrt(rms / SIZE);

        if (this.isCalibratingNoise) {
            this.calibrationRmsSamples.push(rms);
        }
        if (this.isCapturingGainSamples) {
            const g = Math.max(0.1, this.micGain || 1.0);
            this.gainSampleRecords.push({ rawRms: rms / g, rawPeak: peak / g });
        }

        if (this.onLevelUpdate) {
            const percent = Math.min(100, Math.round(rms * 350));
            this.onLevelUpdate(percent);
        }

        if (rms < this.rmsThreshold) return -1;

        let candidates;
        if (this.mode === 'melody' && this.targetMidiNote !== null) {
            if (this.allowOctaveMatch) {
                candidates = Array.of(this.targetMidiNote - 12, this.targetMidiNote, this.targetMidiNote + 12)
                    .filter(m => m >= 28 && m <= 96);
            } else {
                candidates = Array.of(this.targetMidiNote);
            }
        } else {
            candidates = this.allowedMidiNotes;
        }

        let minFreq = 60;
        let maxFreq = 900;

        if (candidates && candidates.length > 0) {
            const lowestMidi = Math.min(...candidates);
            const highestMidi = Math.max(...candidates);
            // Schmaler Toleranzbereich nach unten verhindert 50-Hz-Netzbrummen (200-300 Cent zu tief)
            minFreq = Math.max(25, this.midiToFreq(lowestMidi - 1.5));
            maxFreq = Math.min(3600, this.midiToFreq(highestMidi + 2.0));
        }

        const isSpeedMode = (this.instrumentType === 'guitar' || this.instrumentType === 'piano') && this.mode === 'melody';
        const minTau = Math.max(2, Math.floor(sampleRate / maxFreq));
        const maxTau = Math.min(Math.floor(SIZE / 2), this.yinDiffBuffer.length - 1, Math.ceil(sampleRate / minFreq));
        const winSize = Math.min(isSpeedMode ? 1024 : 1536, SIZE - maxTau);
        const sampleStep = isSpeedMode
            ? (sampleRate >= 32000 ? 3 : 2)
            : (sampleRate >= 32000 ? 2 : 1);

        const diff = this.yinDiffBuffer;
        let runningSum = 0;
        diff[0] = 1;

        for (let tau = 1; tau <= maxTau; tau++) {
            let sum = 0;
            for (let i = 0; i < winSize; i += sampleStep) {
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
        const acceptLimit = Math.max(0.003, globalMinVal * (this.subharmonicTolerance || 2.5));
        let chosenDip = dips[0];
        for (const dip of dips) {
            if (dip.val <= acceptLimit) {
                chosenDip = dip;
                break;
            }
        }

        const isFreshOnset = (this.pitchHistory.length === 0);

        // Oktavsprung-Schutz (Hysterese): Bei gehaltenem Ton bevorzugen wir einen Dip nahe der bisherigen Frequenz
        if (!isFreshOnset && this.lastDetectedFreq > 0) {
            const expectedTau = sampleRate / this.lastDetectedFreq;
            const hystMatch = dips.find(d =>
                Math.abs(d.tau - expectedTau) <= expectedTau * 0.08 &&
                d.val <= Math.max(globalMinVal * 3.0, this.yinThreshold * 0.85)
            );
            if (hystMatch) {
                chosenDip = hystMatch;
            }
        } else if (isFreshOnset && chosenDip.tau * 2 <= maxTau) {
            // Bei Erstansatz prüfen, ob bei 2*tau ein deutlich saubererer Grundton statt eines Obertons liegt
            const subTau = chosenDip.tau * 2;
            const subMatch = dips.find(d => Math.abs(d.tau - subTau) <= Math.max(2, subTau * 0.04));
            if (subMatch && subMatch.val < chosenDip.val * 0.72) {
                const subFreq = sampleRate / subMatch.tau;
                if (subFreq >= minFreq && subFreq <= maxFreq) {
                    chosenDip = subMatch;
                }
            }
        }

        // Kratziger / unharmonischer Bogenansatz (hoher diff-Wert beim Erstansatz) wird verworfen
        const onsetMaxDiff = this.inputProfile === 'ecello' ? 0.14 : 0.18;
        if (isFreshOnset && chosenDip.val > onsetMaxDiff) {
            return -1;
        }

        let bestTau = chosenDip.tau;
        this.lastYinVal = chosenDip.val;

        // Feinauflösung mit sampleStep = 1 direkt um bestTau (±3 Samples) verhindert Aliasing bei >= 32 kHz
        let exactTau = bestTau;
        if (sampleStep > 1 && bestTau > 2 && bestTau < maxTau) {
            const tLo = Math.max(1, bestTau - 3);
            const tHi = Math.min(maxTau, bestTau + 3);
            const exactWin = Math.min(winSize, SIZE - tHi - 1);
            if (exactWin >= 64) {
                const localSums = new Float32Array(tHi - tLo + 1);
                let minIdx = bestTau - tLo;
                let minSum = Infinity;
                for (let t = tLo; t <= tHi; t++) {
                    let sum = 0;
                    for (let i = 0; i < exactWin; i++) {
                        const d = buf[i] - buf[i + t];
                        sum += d * d;
                    }
                    const k = t - tLo;
                    localSums[k] = sum;
                    if (t >= bestTau - 2 && t <= bestTau + 2 && sum < minSum) {
                        minSum = sum;
                        minIdx = k;
                    }
                }
                const refinedTau = tLo + minIdx;
                const s0 = minIdx > 0 ? localSums[minIdx - 1] : localSums[minIdx];
                const s1 = localSums[minIdx];
                const s2 = (minIdx + 1) < localSums.length ? localSums[minIdx + 1] : localSums[minIdx];
                const denom = 2 * (2 * s1 - s2 - s0);
                const adjustment = denom !== 0 ? (s2 - s0) / denom : 0;
                exactTau = refinedTau + (isFinite(adjustment) ? Math.max(-1, Math.min(1, adjustment)) : 0);
            }
        } else {
            const s0 = bestTau > 1 ? diff[bestTau - 1] : diff[bestTau];
            const s1 = diff[bestTau];
            const s2 = bestTau + 1 <= maxTau ? diff[bestTau + 1] : diff[bestTau];
            const denom = 2 * (2 * s1 - s2 - s0);
            const adjustment = denom !== 0 ? (s2 - s0) / denom : 0;
            exactTau = bestTau + (isFinite(adjustment) ? Math.max(-1, Math.min(1, adjustment)) : 0);
        }

        return sampleRate / exactTau;
    }

    evaluateIntonation(detectedFreq) {
        let candidates;
        const isMelodySingle = (this.mode === 'melody' && this.targetMidiNote !== null);
        if (isMelodySingle) {
            if (this.allowOctaveMatch) {
                candidates = Array.of(this.targetMidiNote - 12, this.targetMidiNote, this.targetMidiNote + 12)
                    .filter(m => m >= 28 && m <= 96);
            } else {
                candidates = Array.of(this.targetMidiNote);
            }
        } else {
            candidates = this.allowedMidiNotes;
        }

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

        const reportedMidi = isMelodySingle ? this.targetMidiNote : closestMidi;
        const rawCents = Math.round(smallestCentDiff);
        let displayCents = rawCents;

        if (this.vibratoSmoothing) {
            if (this.lastDisplayMidi !== reportedMidi) {
                this.lastDisplayMidi = reportedMidi;
                this.displayCentBuffer = new Array();
            }
            this.displayCentBuffer.push(rawCents);
            if (this.displayCentBuffer.length > 9) {
                this.displayCentBuffer.shift();
            }
            const sum = this.displayCentBuffer.reduce((a, b) => a + b, 0);
            displayCents = Math.round(sum / this.displayCentBuffer.length);
        }

        return {
            frequency: detectedFreq,
            midi: reportedMidi,
            cents: rawCents,
            displayCents,
            confidence: Number(Math.max(0, Math.min(1, 1 - (this.lastYinVal || 0))).toFixed(2))
        };
    }

    getMedian(arr) {
        const sorted = Array.from(arr).sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    }
}

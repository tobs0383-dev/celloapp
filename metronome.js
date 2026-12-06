export const DRUM_PATTERNS = [
    // ROCK (3 Varianten)
    {
        id: 'rock_basic',
        genre: 'Rock',
        name: 'Rock 1 · Standard 8tel',
        subdiv: 2, // Achtel (2 Steps pro Schlag)
        swing: false,
        steps: {
            kick: [0, 4],
            snare: [2, 6],
            ch: [1, 2, 3, 5, 6, 7],
            oh: [0, 4]
        }
    },
    {
        id: 'rock_drive',
        genre: 'Rock',
        name: 'Rock 2 · Driving Beat',
        subdiv: 2,
        swing: false,
        steps: {
            kick: [0, 3, 4],
            snare: [2, 6],
            ch: [0, 1, 2, 3, 4, 5, 6, 7],
            oh: [7]
        }
    },
    {
        id: 'rock_half',
        genre: 'Rock',
        name: 'Rock 3 · Half-Time Power',
        subdiv: 2,
        swing: false,
        steps: {
            kick: [0, 1, 5],
            snare: [4],
            ch: [1, 2, 3, 4, 5, 6, 7],
            oh: [0]
        }
    },

    // POP (3 Varianten)
    {
        id: 'pop_four',
        genre: 'Pop',
        name: 'Pop 1 · Four on the Floor',
        subdiv: 2,
        swing: false,
        steps: {
            kick: [0, 2, 4, 6],
            snare: [2, 6],
            ch: [1, 3, 5, 7],
            oh: [0]
        }
    },
    {
        id: 'pop_sync',
        genre: 'Pop',
        name: 'Pop 2 · Synkopiert Modern',
        subdiv: 2,
        swing: false,
        steps: {
            kick: [0, 3, 5],
            snare: [2, 6],
            ch: [0, 1, 2, 3, 4, 5, 6, 7],
            oh: []
        }
    },
    {
        id: 'pop_ballad',
        genre: 'Pop',
        name: 'Pop 3 · Soft Ballad',
        subdiv: 2,
        swing: false,
        steps: {
            kick: [0, 5],
            snare: [2, 6],
            ch: [0, 1, 2, 3, 4, 5, 6, 7],
            oh: []
        }
    },

    // JAZZ (3 Varianten)
    {
        id: 'jazz_swing',
        genre: 'Jazz',
        name: 'Jazz 1 · Classic Ride Swing',
        subdiv: 3, // Triolen pro Schlag ("Ding - ding a - ding - ding a")
        swing: true,
        steps: {
            kick: [0, 6],
            snare: [3, 9], // Zarte Hi-Hat/Snare auf 2 & 4
            ch: [3, 9],
            oh: [0, 3, 5, 6, 9, 11]
        }
    },
    {
        id: 'jazz_walking',
        genre: 'Jazz',
        name: 'Jazz 2 · Uptempo Walking',
        subdiv: 3,
        swing: true,
        steps: {
            kick: [0, 6, 11],
            snare: [],
            ch: [3, 9],
            oh: [0, 2, 3, 5, 6, 8, 9, 11]
        }
    },
    {
        id: 'jazz_bossa',
        genre: 'Jazz',
        name: 'Jazz 3 · Latin / Bossa Feel',
        subdiv: 2,
        swing: false,
        steps: {
            kick: [0, 3, 4, 7],
            snare: [1, 4, 6],
            ch: [0, 1, 2, 3, 4, 5, 6, 7],
            oh: []
        }
    },

    // BLUES (3 Varianten)
    {
        id: 'blues_shuffle',
        genre: 'Blues',
        name: 'Blues 1 · Chicago Shuffle',
        subdiv: 3,
        swing: true,
        steps: {
            kick: [0, 6],
            snare: [3, 9],
            ch: [0, 2, 3, 5, 6, 8, 9, 11],
            oh: []
        }
    },
    {
        id: 'blues_slow',
        genre: 'Blues',
        name: 'Blues 2 · Slow 12/8 Blues',
        subdiv: 3,
        swing: true,
        steps: {
            kick: [0, 5, 6],
            snare: [3, 9],
            ch: [1, 2, 4, 5, 7, 8, 10, 11],
            oh: [0, 6]
        }
    },
    {
        id: 'blues_boogie',
        genre: 'Blues',
        name: 'Blues 3 · Boogie Drive',
        subdiv: 3,
        swing: true,
        steps: {
            kick: [0, 2, 6, 8],
            snare: [3, 9],
            ch: [0, 2, 3, 5, 6, 8, 9, 11],
            oh: [0]
        }
    }
];

export class Metronome {
    constructor(onBeatCallback = null) {
        this.audioCtx = null;
        this.noiseBuffer = null;
        this.isRunning = false;
        this.bpm = 80;
        this.beatsPerBar = 4;
        this.currentBeat = 0;
        this.currentSubStep = 0;

        this.soundStyle = 'click'; // 'click' | 'drums'
        this.drumPatternId = 'rock_basic';

        this.nextNoteTime = 0.0;
        this.scheduleAheadTime = 0.12; // Lookahead für sauberes Timing
        this.lookaheadInterval = 22;
        this.timerID = null;
        this.recentClickTimes = new Array();

        this.onBeatCallback = onBeatCallback;
    }

    setBpm(newBpm) {
        this.bpm = Math.max(30, Math.min(240, Number(newBpm) || 80));
    }

    setBeatsPerBar(beats) {
        this.beatsPerBar = Number(beats) || 4;
        this.currentBeat = 0;
        this.currentSubStep = 0;
    }

    setSoundStyle(style = 'click') {
        this.soundStyle = (style === 'drums') ? 'drums' : 'click';
        this.currentSubStep = 0;
    }

    setDrumPattern(patternId) {
        if (DRUM_PATTERNS.some(p => p.id === patternId)) {
            this.drumPatternId = patternId;
            this.currentSubStep = 0;
        }
    }

    getActivePattern() {
        return DRUM_PATTERNS.find(p => p.id === this.drumPatternId) || DRUM_PATTERNS[0];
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

    start(existingAudioCtx = null) {
        if (this.isRunning) return;

        if (existingAudioCtx && existingAudioCtx.state !== 'closed') {
            this.audioCtx = existingAudioCtx;
            this.ownsAudioCtx = false;
        } else if (!this.audioCtx || this.audioCtx.state === 'closed') {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            this.ownsAudioCtx = true;
        }

        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }

        this.isRunning = true;
        this.currentBeat = 0;
        this.currentSubStep = 0;
        this.recentClickTimes = new Array();
        this.nextNoteTime = this.audioCtx.currentTime + 0.05;

        this.timerID = setInterval(() => this.scheduler(), this.lookaheadInterval);
    }

    stop() {
        this.isRunning = false;
        if (this.timerID) {
            clearInterval(this.timerID);
            this.timerID = null;
        }
        this.currentBeat = 0;
        this.currentSubStep = 0;
        if (this.onBeatCallback) {
            this.onBeatCallback(-1);
        }
        if (this.ownsAudioCtx && this.audioCtx && this.audioCtx.state === 'running') {
            this.audioCtx.suspend().catch(() => {});
        }
    }

    scheduler() {
        while (this.nextNoteTime < this.audioCtx.currentTime + this.scheduleAheadTime) {
            if (this.soundStyle === 'drums') {
                this.scheduleDrumStep(this.currentBeat, this.currentSubStep, this.nextNoteTime);
                this.advanceDrumStep();
            } else {
                this.scheduleNote(this.currentBeat, this.nextNoteTime);
                this.advanceNote();
            }
        }
    }

    scheduleNote(beatNumber, time) {
        this.recentClickTimes.push(time);
        if (this.recentClickTimes.length > 24) this.recentClickTimes.shift();

        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        const isAccent = (beatNumber === 0);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isAccent ? 1050 : 720, time);

        gain.gain.setValueAtTime(isAccent ? 0.25 : 0.15, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);

        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start(time);
        osc.stop(time + 0.05);

        this.dispatchVisualBeat(beatNumber, time);
    }

    dispatchVisualBeat(beatNumber, time) {
        const delayMs = Math.max(0, (time - this.audioCtx.currentTime) * 1000);
        setTimeout(() => {
            if (this.isRunning && this.onBeatCallback) {
                this.onBeatCallback(beatNumber);
            }
        }, delayMs);
    }

    scheduleDrumStep(beatNumber, subStep, time) {
        const pat = this.getActivePattern();
        const subdiv = pat.subdiv || 2;
        const barSteps = Math.max(4, this.beatsPerBar * subdiv);
        const flatStep = (beatNumber * subdiv + subStep) % barSteps;
        const patternLen = subdiv === 3 ? 12 : 8;
        const patStep = flatStep % patternLen;

        let playedTransient = false;
        if (pat.steps.kick && pat.steps.kick.includes(patStep)) {
            this.playKick(time);
            playedTransient = true;
        }
        if (pat.steps.snare && pat.steps.snare.includes(patStep)) {
            this.playSnare(time, pat.genre === 'Jazz');
            playedTransient = true;
        }
        if (pat.steps.oh && pat.steps.oh.includes(patStep)) {
            this.playHat(time, true);
            playedTransient = true;
        } else if (pat.steps.ch && pat.steps.ch.includes(patStep)) {
            this.playHat(time, false);
        }

        if (playedTransient) {
            this.recentClickTimes.push(time);
            if (this.recentClickTimes.length > 24) this.recentClickTimes.shift();
        }

        if (subStep === 0) {
            this.dispatchVisualBeat(beatNumber, time);
        }
    }

    playKick(time) {
        const ctx = this.audioCtx;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(135, time);
        osc.frequency.exponentialRampToValueAtTime(44, time + 0.09);

        gain.gain.setValueAtTime(0.36, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + 0.17);
    }

    playSnare(time, softBrush = false) {
        const ctx = this.audioCtx;
        const noise = ctx.createBufferSource();
        noise.buffer = this.getNoiseBuffer(ctx);

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(softBrush ? 2400 : 1850, time);
        filter.Q.setValueAtTime(0.9, time);

        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(softBrush ? 0.10 : 0.22, time);
        nGain.gain.exponentialRampToValueAtTime(0.001, time + (softBrush ? 0.09 : 0.13));

        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(ctx.destination);
        noise.start(time);
        noise.stop(time + 0.15);

        if (!softBrush) {
            const body = ctx.createOscillator();
            const bGain = ctx.createGain();
            body.type = 'triangle';
            body.frequency.setValueAtTime(195, time);
            body.frequency.exponentialRampToValueAtTime(115, time + 0.06);
            bGain.gain.setValueAtTime(0.14, time);
            bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
            body.connect(bGain);
            bGain.connect(ctx.destination);
            body.start(time);
            body.stop(time + 0.09);
        }
    }

    playHat(time, isOpen = false) {
        const ctx = this.audioCtx;
        const noise = ctx.createBufferSource();
        noise.buffer = this.getNoiseBuffer(ctx);

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(isOpen ? 5800 : 7200, time);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(isOpen ? 0.10 : 0.08, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + (isOpen ? 0.18 : 0.045));

        noise.connect(hp);
        hp.connect(gain);
        gain.connect(ctx.destination);
        noise.start(time);
        noise.stop(time + (isOpen ? 0.20 : 0.055));
    }

    advanceDrumStep() {
        const pat = this.getActivePattern();
        const subdiv = pat.subdiv || 2;
        const stepSec = (60.0 / this.bpm) / subdiv;
        this.nextNoteTime += stepSec;
        this.currentSubStep++;
        if (this.currentSubStep >= subdiv) {
            this.currentSubStep = 0;
            this.currentBeat = (this.currentBeat + 1) % this.beatsPerBar;
        }
    }

    advanceNote() {
        const secondsPerBeat = 60.0 / this.bpm;
        this.nextNoteTime += secondsPerBeat;
        this.currentBeat = (this.currentBeat + 1) % this.beatsPerBar;
    }

    getCurrentTime() {
        return this.audioCtx ? this.audioCtx.currentTime : performance.now() / 1000;
    }

    isNearClick(audioTimeSec) {
        if (!this.isRunning) return false;
        for (const clickTime of this.recentClickTimes) {
            const diff = audioTimeSec - clickTime;
            if (diff >= -0.015 && diff <= 0.085) return true;
        }
        return false;
    }
}

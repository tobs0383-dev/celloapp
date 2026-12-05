export class Metronome {
    constructor(onBeatCallback = null) {
        this.audioCtx = null;
        this.isRunning = false;
        this.bpm = 80;
        this.beatsPerBar = 4;
        this.currentBeat = 0;

        this.nextNoteTime = 0.0;
        this.scheduleAheadTime = 0.1; // 100ms Lookahead für rock-solid Timing
        this.lookaheadInterval = 25;  // Alle 25ms prüfen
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
    }

    start(existingAudioCtx = null) {
        if (this.isRunning) return;

        if (existingAudioCtx && existingAudioCtx.state !== 'closed') {
            this.audioCtx = existingAudioCtx;
        } else if (!this.audioCtx || this.audioCtx.state === 'closed') {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }

        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }

        this.isRunning = true;
        this.currentBeat = 0;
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
        if (this.onBeatCallback) {
            this.onBeatCallback(-1); // Visuelle LEDs ausschalten
        }
    }

    scheduler() {
        while (this.nextNoteTime < this.audioCtx.currentTime + this.scheduleAheadTime) {
            this.scheduleNote(this.currentBeat, this.nextNoteTime);
            this.advanceNote();
        }
    }

    scheduleNote(beatNumber, time) {
        this.recentClickTimes.push(time);
        if (this.recentClickTimes.length > 16) this.recentClickTimes.shift();

        // Akustischen Klick erzeugen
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

        // Visuelles Feedback synchron zum Audio-Zeitpunkt auslösen
        const delayMs = Math.max(0, (time - this.audioCtx.currentTime) * 1000);
        setTimeout(() => {
            if (this.isRunning && this.onBeatCallback) {
                this.onBeatCallback(beatNumber);
            }
        }, delayMs);
    }

    advanceNote() {
        const secondsPerBeat = 60.0 / this.bpm;
        this.nextNoteTime += secondsPerBeat;
        this.currentBeat = (this.currentBeat + 1) % this.beatsPerBar;
    }

    // Hilfsfunktion für spätere MIDI-Aufnahme: Gibt exakte Beat-Position seit Start zurück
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

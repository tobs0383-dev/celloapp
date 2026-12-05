export function quantizeBeats(durationSec, bpm = 80) {
    const safeDur = Math.max(0.08, durationSec);
    const secondsPerBeat = 60.0 / (bpm || 80);
    const rawBeats = safeDur / secondsPerBeat;
    return Math.max(0.5, Math.round(rawBeats * 2) / 2);
}

function getMedianValue(arr) {
    if (!arr || arr.length === 0) return 0;
    const sorted = Array.from(arr).sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

export class LiveNoteHistory {
    constructor(maxWindowSec = 35) {
        this.maxWindowMs = maxWindowSec * 1000;
        this.notes = new Array();
        this.activeNote = null;
        this.silenceCount = 0;
        this.silenceGraceFrames = 4;
    }

    clear() {
        this.notes = new Array();
        this.activeNote = null;
        this.silenceCount = 0;
    }

    processSample(midi, cents, nowPerfMs, audioTimeSec, metronomeRunning, bpm) {
        if (midi === null || midi === undefined) {
            if (this.activeNote) {
                this.silenceCount++;
                if (this.silenceCount >= this.silenceGraceFrames) {
                    this.finalizeActive(audioTimeSec, nowPerfMs);
                }
            }
            return;
        }

        this.silenceCount = 0;
        if (!this.activeNote) {
            this.activeNote = {
                midi,
                startPerfMs: nowPerfMs,
                endPerfMs: nowPerfMs,
                startAudioSec: audioTimeSec,
                bpmAtStart: bpm || 80,
                hasMetronomeTiming: Boolean(metronomeRunning),
                centsList: Array.of(cents)
            };
        } else if (this.activeNote.midi !== midi) {
            this.finalizeActive(audioTimeSec, nowPerfMs);
            this.activeNote = {
                midi,
                startPerfMs: nowPerfMs,
                endPerfMs: nowPerfMs,
                startAudioSec: audioTimeSec,
                bpmAtStart: bpm || 80,
                hasMetronomeTiming: Boolean(metronomeRunning),
                centsList: Array.of(cents)
            };
        } else {
            this.activeNote.endPerfMs = nowPerfMs;
            this.activeNote.centsList.push(cents);
        }
    }

    finalizeActive(endAudioSec, nowPerfMs = performance.now()) {
        if (!this.activeNote) return;
        const a = this.activeNote;
        const durationBeats = a.hasMetronomeTiming
            ? quantizeBeats(endAudioSec - a.startAudioSec, a.bpmAtStart)
            : 1;

        this.notes.push({
            midi: a.midi,
            startPerfMs: a.startPerfMs,
            endPerfMs: a.endPerfMs,
            avgCents: getMedianValue(a.centsList),
            durationBeats,
            hasMetronomeTiming: a.hasMetronomeTiming
        });
        this.activeNote = null;
        this.prune(nowPerfMs);
    }

    prune(nowPerfMs) {
        const cutoff = nowPerfMs - this.maxWindowMs;
        while (this.notes.length > 0 && this.notes[0].endPerfMs < cutoff) {
            this.notes.shift();
        }
    }

    getNotesInWindow(windowSec = 10, nowPerfMs = performance.now(), currentAudioSec = 0) {
        const cutoff = nowPerfMs - windowSec * 1000;
        const list = this.notes.filter(n => n.endPerfMs >= cutoff);

        if (this.activeNote) {
            const a = this.activeNote;
            const liveBeats = a.hasMetronomeTiming
                ? quantizeBeats(currentAudioSec - a.startAudioSec, a.bpmAtStart)
                : 1;
            list.push({
                midi: a.midi,
                startPerfMs: a.startPerfMs,
                endPerfMs: a.endPerfMs,
                avgCents: getMedianValue(a.centsList),
                durationBeats: liveBeats,
                hasMetronomeTiming: a.hasMetronomeTiming,
                isLive: true
            });
        }
        return list;
    }
}

export class MidiRecorder {
    constructor() {
        this.isRecording = false;
        this.isPlaying = false;
        this.bpm = 80;
        this.recordedNotes = new Array();
        this.activeNote = null;

        this.playTimers = new Array();
        this.playAudioCtx = null;
    }

    start(bpm) {
        this.stopPlayback();
        this.bpm = bpm || 80;
        this.isRecording = true;
        this.activeNote = null;
    }

    stop(currentTime) {
        if (!this.isRecording) return;
        this.finalizeActiveNote(currentTime);
        this.isRecording = false;
    }

    clear() {
        this.stopPlayback();
        this.recordedNotes = new Array();
        this.activeNote = null;
    }

    loadFromNotes(notes, bpm = 80) {
        this.stopPlayback();
        this.isRecording = false;
        this.activeNote = null;
        this.bpm = bpm || 80;
        this.recordedNotes = notes.map(n => ({
            midi: n.midi,
            durationBeats: n.durationBeats || 1
        }));
    }

    processNote(midi, currentTime) {
        if (!this.isRecording) return;

        if (midi === null) {
            this.finalizeActiveNote(currentTime);
            return;
        }

        if (!this.activeNote) {
            this.activeNote = { midi, startTime: currentTime };
        } else if (this.activeNote.midi !== midi) {
            this.finalizeActiveNote(currentTime);
            this.activeNote = { midi, startTime: currentTime };
        }
    }

    finalizeActiveNote(endTime) {
        if (!this.activeNote) return;
        const quantizedBeats = quantizeBeats(endTime - this.activeNote.startTime, this.bpm);

        this.recordedNotes.push({
            midi: this.activeNote.midi,
            durationBeats: quantizedBeats
        });
        this.activeNote = null;
    }

    getNotesWithDurations(currentTime = 0) {
        const list = Array.from(this.recordedNotes);
        if (this.activeNote) {
            const beats = quantizeBeats(currentTime - this.activeNote.startTime, this.bpm);
            list.push({ midi: this.activeNote.midi, durationBeats: beats, isLive: true });
        }
        return list;
    }

    play(bpm, referenceA4 = 442, onNoteHighlight = null, onFinished = null) {
        if (this.recordedNotes.length === 0) {
            alert('Noch keine Noten zum Abspielen vorhanden.');
            if (onFinished) onFinished();
            return;
        }

        this.stopPlayback();
        this.isPlaying = true;
        const playBpm = bpm || this.bpm || 80;
        const secondsPerBeat = 60.0 / playBpm;

        this.playAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const ctx = this.playAudioCtx;
        let currentOffsetSec = 0.05;

        this.recordedNotes.forEach((note, index) => {
            const durSec = note.durationBeats * secondsPerBeat;
            const startTime = ctx.currentTime + currentOffsetSec;
            const freq = referenceA4 * Math.pow(2, (note.midi - 69) / 12);

            const osc = ctx.createOscillator();
            const filter = ctx.createBiquadFilter();
            const gain = ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, startTime);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(freq * 3.5, startTime);

            const playDur = Math.max(0.1, durSec * 0.92);
            gain.gain.setValueAtTime(0.001, startTime);
            gain.gain.linearRampToValueAtTime(0.18, startTime + 0.04);
            gain.gain.setValueAtTime(0.15, startTime + playDur - 0.04);
            gain.gain.exponentialRampToValueAtTime(0.001, startTime + playDur);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);

            osc.start(startTime);
            osc.stop(startTime + playDur + 0.01);

            const timer = setTimeout(() => {
                if (this.isPlaying && onNoteHighlight) {
                    onNoteHighlight(index);
                }
            }, currentOffsetSec * 1000);
            this.playTimers.push(timer);

            currentOffsetSec += durSec;
        });

        const endTimer = setTimeout(() => {
            this.stopPlayback();
            if (onFinished) onFinished();
        }, currentOffsetSec * 1000 + 80);
        this.playTimers.push(endTimer);
    }

    stopPlayback() {
        this.isPlaying = false;
        this.playTimers.forEach(t => clearTimeout(t));
        this.playTimers = new Array();
        if (this.playAudioCtx) {
            this.playAudioCtx.close();
            this.playAudioCtx = null;
        }
    }

    buildMidiBytes() {
        if (this.recordedNotes.length === 0) return null;

        const tpq = 480;
        const trackData = new Array();
        const usPerBeat = Math.round(60000000 / this.bpm);
        trackData.push(0x00, 0xFF, 0x51, 0x03,
            (usPerBeat >> 16) & 0xFF,
            (usPerBeat >> 8) & 0xFF,
            usPerBeat & 0xFF
        );

        const writeVarLen = (val) => {
            const bytes = Array.of(val & 0x7F);
            val >>= 7;
            while (val > 0) {
                bytes.unshift((val & 0x7F) | 0x80);
                val >>= 7;
            }
            return bytes;
        };

        this.recordedNotes.forEach(note => {
            const ticks = Math.round(note.durationBeats * tpq);
            trackData.push(...writeVarLen(0), 0x90, note.midi, 85);
            trackData.push(...writeVarLen(ticks), 0x80, note.midi, 0);
        });

        trackData.push(0x00, 0xFF, 0x2F, 0x00);

        const header = Array.of(
            0x4D, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06,
            0x00, 0x00, 0x00, 0x01, (tpq >> 8) & 0xFF, tpq & 0xFF
        );

        const trackLen = trackData.length;
        const trackHeader = Array.of(
            0x4D, 0x54, 0x72, 0x6B,
            (trackLen >> 24) & 0xFF, (trackLen >> 16) & 0xFF,
            (trackLen >> 8) & 0xFF, trackLen & 0xFF
        );

        return new Uint8Array(header.concat(trackHeader, trackData));
    }

    async saveToAppLibrary(title, posContext = { pos: 1, minFret: 1, maxFret: 6 }) {
        const bytes = this.buildMidiBytes();
        if (!bytes) {
            alert('Es wurden noch keine Töne aufgezeichnet.');
            return null;
        }

        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        const midiBase64 = btoa(binary);

        const safeName = title.toLowerCase().replace(/[^a-z0-9_-]+/g, '_').replace(/^_|_$/g, '') || 'aufnahme';
        const localPath = `local://aufzeichnungen/${safeName}_${Date.now()}.mid`;

        const newEntry = {
            category: "Aufzeichnungen",
            name: title,
            path: localPath,
            mode: "melody",
            pos: posContext.pos,
            minFret: posContext.minFret,
            maxFret: posContext.maxFret,
            midiBase64: midiBase64
        };

        const existing = JSON.parse(localStorage.getItem('cello_local_recordings') || '[]');
        existing.push(newEntry);
        localStorage.setItem('cello_local_recordings', JSON.stringify(existing));

        try {
            await fetch('/api/save-recording', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title,
                    midiBase64,
                    pos: posContext.pos,
                    minFret: posContext.minFret,
                    maxFret: posContext.maxFret
                })
            });
        } catch (e) {
            // Läuft ohne Server (z. B. iOS) nahtlos über localStorage weiter
        }

        return newEntry;
    }

    downloadMidi(filename = 'cello_aufnahme.mid') {
        const fileBytes = this.buildMidiBytes();
        if (!fileBytes) {
            alert('Es wurden noch keine Töne aufgezeichnet.');
            return;
        }

        const blob = new Blob(Array.of(fileBytes), { type: 'audio/midi' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}

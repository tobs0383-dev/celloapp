const GM_PROGRAM_MAP = {
    cello: 42,
    violin: 40,
    guitar: 24,
    bass: 32,
    choir: 52,
    piano: 0,
    organ: 19,
    marimba: 12
};

export function getGmProgramForInstrument(instrument = 'cello') {
    return Object.prototype.hasOwnProperty.call(GM_PROGRAM_MAP, instrument)
        ? GM_PROGRAM_MAP[instrument]
        : 42;
}

export function isRestNote(item) {
    return Boolean(item && (item.isRest || item.midi === null || item.midi === undefined));
}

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

function mergeNoteGroup(targetMidi, items) {
    const first = items[0];
    const last = items[items.length - 1];
    let totalBeats = 0;
    let centsWeightSum = 0;
    let centsTotalWeight = 0;
    let anyMetronome = false;

    for (const item of items) {
        const dur = Math.max(0.5, Number(item.durationBeats) || 1);
        totalBeats += dur;
        if (item.hasMetronomeTiming) anyMetronome = true;
        if (typeof item.avgCents === 'number') {
            const weight = (item.midi === targetMidi) ? dur * 2 : dur * 0.25;
            centsWeightSum += item.avgCents * weight;
            centsTotalWeight += weight;
        }
    }

    const merged = {
        ...first,
        midi: targetMidi,
        durationBeats: Math.max(0.5, Math.round(totalBeats * 2) / 2)
    };
    if (centsTotalWeight > 0) {
        merged.avgCents = Math.round(centsWeightSum / centsTotalWeight);
    }
    if (last.endPerfMs !== undefined) {
        merged.endPerfMs = last.endPerfMs;
    }
    if (anyMetronome) {
        merged.hasMetronomeTiming = true;
    }
    return merged;
}

/**
 * Bereinigt Lese- und Spielfehler in einer Notenfolge:
 * 1. Schnelle Oktavsprünge innerhalb gehaltener Noten (untere Oktave zählt, Dauern werden summiert)
 * 2. Kurze 1–2 Halbton-Wackler (Vibrato/Streichfehler) zwischen identischen gehaltenen Noten
 * 3. In mehrere schnelle Einzelnoten zerfallene gehaltene Töne zu einer langen Note zusammenzählen
 */
export function cleanupNoteSequence(noteList) {
    if (!Array.isArray(noteList) || noteList.length <= 1) {
        return Array.isArray(noteList) ? noteList.map(n => ({ ...n })) : new Array();
    }

    let notes = noteList.map(n => ({
        ...n,
        durationBeats: Math.max(0.5, Number(n.durationBeats) || 1)
    }));

    let changed = true;
    let guard = 0;
    while (changed && guard++ < 25) {
        changed = false;

        // 1a. Oktav-Sandwich (z. B. C2 - C3 - C2) -> zu unterer Oktave zusammenführen
        for (let i = 1; i < notes.length - 1; i++) {
            const prev = notes[i - 1];
            const curr = notes[i];
            const next = notes[i + 1];
            if (isRestNote(prev) || isRestNote(curr) || isRestNote(next)) continue;
            if (prev.midi === next.midi && curr.midi === prev.midi + 12 && curr.durationBeats <= 1.5) {
                notes.splice(i - 1, 3, mergeNoteGroup(prev.midi, Array.of(prev, curr, next)));
                changed = true;
                break;
            }
        }
        if (changed) continue;

        // 1b. Benachbarter Oktavsprung (oberer Ausreißer am Anfang/Ende einer Note -> untere Oktave zählt)
        for (let i = 0; i < notes.length - 1; i++) {
            const a = notes[i];
            const b = notes[i + 1];
            if (isRestNote(a) || isRestNote(b)) continue;
            if (Math.abs(a.midi - b.midi) === 12) {
                const lower = a.midi < b.midi ? a : b;
                const upper = a.midi > b.midi ? a : b;
                if (upper.durationBeats <= 0.5 || (upper.durationBeats <= 1.0 && lower.durationBeats >= upper.durationBeats)) {
                    notes.splice(i, 2, mergeNoteGroup(lower.midi, Array.of(a, b)));
                    changed = true;
                    break;
                }
            }
        }
        if (changed) continue;

        // 2. Kurzer Vibrato-/Halbton-Ausreißer innerhalb einer gehaltenen Note (A - B - A)
        for (let i = 1; i < notes.length - 1; i++) {
            const prev = notes[i - 1];
            const curr = notes[i];
            const next = notes[i + 1];
            if (isRestNote(prev) || isRestNote(curr) || isRestNote(next)) continue;
            const semiDiff = Math.abs(curr.midi - prev.midi);
            const currMs = (curr.endPerfMs !== undefined && curr.startPerfMs !== undefined)
                ? (curr.endPerfMs - curr.startPerfMs)
                : null;
            const isShortCurr = curr.durationBeats <= 0.5 || (currMs !== null && currMs < 220);
            if (
                prev.midi === next.midi &&
                semiDiff >= 1 && semiDiff <= 2 &&
                isShortCurr &&
                (prev.durationBeats + next.durationBeats) >= 1.5 &&
                (semiDiff === 1 || (prev.durationBeats >= 1.0 && next.durationBeats >= 1.0))
            ) {
                notes.splice(i - 1, 3, mergeNoteGroup(prev.midi, Array.of(prev, curr, next)));
                changed = true;
                break;
            }
        }
        if (changed) continue;

        // 3. Viele schnelle Einzelnoten derselben Tonhöhe zu einer langen Note summieren
        //    (Fragmentierte Achtel <= 0.5T bzw. im freien Spiel < 450ms; bewahrt echte Viertelwiederholungen)
        for (let i = 0; i < notes.length - 1; i++) {
            const a = notes[i];
            const b = notes[i + 1];
            if (isRestNote(a) || isRestNote(b)) continue;
            if (a.midi !== b.midi) continue;

            const isQuickFragment = (n) => {
                if (n.durationBeats <= 0.5) return true;
                if (n.hasMetronomeTiming === false && n.endPerfMs !== undefined && n.startPerfMs !== undefined) {
                    return (n.endPerfMs - n.startPerfMs) < 450;
                }
                return false;
            };

            if (isQuickFragment(a) || isQuickFragment(b)) {
                notes.splice(i, 2, mergeNoteGroup(a.midi, Array.of(a, b)));
                changed = true;
                break;
            }
        }
    }

    return notes;
}

export class LiveNoteHistory {
    constructor(maxNotes = 32) {
        this.maxNotes = maxNotes;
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
        while (this.notes.length > this.maxNotes) {
            this.notes.shift();
        }
    }

    getNotesForRows(rows = 1, currentAudioSec = 0) {
        const maxVisible = rows === 4 ? 32 : 8;
        const list = Array.from(this.notes);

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
        return list.slice(-maxVisible);
    }

    cleanup(endAudioSec = 0, nowPerfMs = performance.now()) {
        if (this.activeNote) {
            this.finalizeActive(endAudioSec, nowPerfMs);
        }
        const beforeCount = this.notes.length;
        this.notes = cleanupNoteSequence(this.notes);
        const afterCount = this.notes.length;
        return {
            beforeCount,
            afterCount,
            removedCount: Math.max(0, beforeCount - afterCount)
        };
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
        this.recordedNotes = notes.map(n => {
            if (isRestNote(n)) {
                return { isRest: true, midi: null, durationBeats: n.durationBeats || 1 };
            }
            const item = {
                midi: n.midi,
                durationBeats: n.durationBeats || 1
            };
            if (typeof n.avgCents === 'number') item.avgCents = n.avgCents;
            return item;
        });
    }

    processNote(midi, currentTime, cents = null) {
        if (!this.isRecording) return;

        if (midi === null) {
            this.finalizeActiveNote(currentTime);
            return;
        }

        if (!this.activeNote) {
            this.activeNote = {
                midi,
                startTime: currentTime,
                centsList: typeof cents === 'number' ? Array.of(cents) : new Array()
            };
        } else if (this.activeNote.midi !== midi) {
            this.finalizeActiveNote(currentTime);
            this.activeNote = {
                midi,
                startTime: currentTime,
                centsList: typeof cents === 'number' ? Array.of(cents) : new Array()
            };
        } else if (typeof cents === 'number') {
            this.activeNote.centsList.push(cents);
        }
    }

    finalizeActiveNote(endTime) {
        if (!this.activeNote) return;
        const quantizedBeats = quantizeBeats(endTime - this.activeNote.startTime, this.bpm);

        const item = {
            midi: this.activeNote.midi,
            durationBeats: quantizedBeats
        };
        if (this.activeNote.centsList && this.activeNote.centsList.length > 0) {
            item.avgCents = getMedianValue(this.activeNote.centsList);
        }
        this.recordedNotes.push(item);
        this.activeNote = null;
    }

    getNotesWithDurations(currentTime = 0) {
        const list = Array.from(this.recordedNotes);
        if (this.activeNote) {
            const beats = quantizeBeats(currentTime - this.activeNote.startTime, this.bpm);
            const liveItem = { midi: this.activeNote.midi, durationBeats: beats, isLive: true };
            if (this.activeNote.centsList && this.activeNote.centsList.length > 0) {
                liveItem.avgCents = getMedianValue(this.activeNote.centsList);
            }
            list.push(liveItem);
        }
        return list;
    }

    cleanup(currentTime = 0) {
        if (this.activeNote) {
            this.finalizeActiveNote(currentTime);
        }
        const beforeCount = this.recordedNotes.length;
        this.recordedNotes = cleanupNoteSequence(this.recordedNotes);
        const afterCount = this.recordedNotes.length;
        return {
            beforeCount,
            afterCount,
            removedCount: Math.max(0, beforeCount - afterCount)
        };
    }

    play(bpm, referenceA4 = 442, onNoteHighlight = null, onFinished = null, instrument = 'cello') {
        if (this.recordedNotes.length === 0) {
            alert('Noch keine Noten zum Abspielen vorhanden.');
            if (onFinished) onFinished();
            return;
        }

        this.stopPlayback();
        this.isPlaying = true;
        const playBpm = bpm || this.bpm || 80;
        const secondsPerBeat = 60.0 / playBpm;

        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        this.playAudioCtx = new Ctx();
        if (this.playAudioCtx.state === 'suspended') {
            this.playAudioCtx.resume().catch(() => {});
        }
        const ctx = this.playAudioCtx;
        let currentOffsetSec = 0.05;

        this.recordedNotes.forEach((note, index) => {
            const durSec = (note.durationBeats || 1) * secondsPerBeat;
            if (!isRestNote(note)) {
                const startTime = ctx.currentTime + currentOffsetSec;
                const freq = referenceA4 * Math.pow(2, (note.midi - 69) / 12);
                this.scheduleInstrumentNote(ctx, freq, startTime, durSec, instrument);
            }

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

    playMultiTrack(tracks = new Array(), bpm = 80, referenceA4 = 442, activeTrackIndex = 0, onNoteHighlight = null, onFinished = null) {
        const playable = (tracks || new Array()).filter(t => !t.muted && Array.isArray(t.notes) && t.notes.length > 0);
        if (playable.length === 0) {
            alert('Keine ungemuteten Spuren mit Noten zum Abspielen vorhanden.');
            if (onFinished) onFinished();
            return;
        }

        this.stopPlayback();
        this.isPlaying = true;
        const playBpm = bpm || this.bpm || 80;
        const secondsPerBeat = 60.0 / playBpm;

        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        this.playAudioCtx = new Ctx();
        if (this.playAudioCtx.state === 'suspended') {
            this.playAudioCtx.resume().catch(() => {});
        }
        const ctx = this.playAudioCtx;
        let maxDurationSec = 0;

        tracks.forEach((track, tIdx) => {
            if (track.muted || !Array.isArray(track.notes) || track.notes.length === 0) return;
            let currentOffsetSec = 0.05;
            const inst = track.instrument || 'cello';
            track.notes.forEach((note, index) => {
                const durSec = (note.durationBeats || 1) * secondsPerBeat;
                if (!isRestNote(note)) {
                    const startTime = ctx.currentTime + currentOffsetSec;
                    const freq = referenceA4 * Math.pow(2, (note.midi - 69) / 12);
                    this.scheduleInstrumentNote(ctx, freq, startTime, durSec, inst);
                }

                if (tIdx === activeTrackIndex) {
                    const timer = setTimeout(() => {
                        if (this.isPlaying && onNoteHighlight) onNoteHighlight(index);
                    }, currentOffsetSec * 1000);
                    this.playTimers.push(timer);
                }
                currentOffsetSec += durSec;
            });
            if (currentOffsetSec > maxDurationSec) maxDurationSec = currentOffsetSec;
        });

        const endTimer = setTimeout(() => {
            this.stopPlayback();
            if (onFinished) onFinished();
        }, maxDurationSec * 1000 + 90);
        this.playTimers.push(endTimer);
    }

    buildMultiTrackMidiBytes(tracks = new Array(), bpm = 80) {
        const nonEmpty = (tracks || new Array()).filter(t => Array.isArray(t.notes) && t.notes.length > 0);
        if (nonEmpty.length === 0) return null;
        if (nonEmpty.length === 1) {
            this.loadFromNotes(nonEmpty[0].notes, bpm);
            return this.buildMidiBytes(nonEmpty[0].instrument || 'cello');
        }

        const tpq = 480;
        const usPerBeat = Math.round(60000000 / (bpm || 80));
        const encoder = new TextEncoder();
        const writeVarLen = (val) => {
            const bytes = Array.of(val & 0x7F);
            val >>= 7;
            while (val > 0) {
                bytes.unshift((val & 0x7F) | 0x80);
                val >>= 7;
            }
            return bytes;
        };

        const trackChunks = new Array();
        nonEmpty.forEach((track, idx) => {
            const trackData = new Array();
            if (idx === 0) {
                trackData.push(0x00, 0xFF, 0x51, 0x03,
                    (usPerBeat >> 16) & 0xFF,
                    (usPerBeat >> 8) & 0xFF,
                    usPerBeat & 0xFF
                );
            }
            const nameBytes = encoder.encode(track.name || `Spur ${idx + 1}`);
            trackData.push(0x00, 0xFF, 0x03, ...writeVarLen(nameBytes.length), ...nameBytes);

            const ch = idx % 16;
            const program = getGmProgramForInstrument(track.instrument || 'cello');
            trackData.push(0x00, 0xC0 | ch, program);
            let pendingRestTicks = 0;
            track.notes.forEach(note => {
                const ticks = Math.max(60, Math.round((note.durationBeats || 1) * tpq));
                if (isRestNote(note)) {
                    pendingRestTicks += ticks;
                    return;
                }
                trackData.push(...writeVarLen(pendingRestTicks), 0x90 | ch, note.midi, 85);
                pendingRestTicks = 0;
                trackData.push(...writeVarLen(ticks), 0x80 | ch, note.midi, 0);
            });
            trackData.push(...writeVarLen(pendingRestTicks), 0xFF, 0x2F, 0x00);

            const tLen = trackData.length;
            const tHeader = Array.of(
                0x4D, 0x54, 0x72, 0x6B,
                (tLen >> 24) & 0xFF, (tLen >> 16) & 0xFF,
                (tLen >> 8) & 0xFF, tLen & 0xFF
            );
            trackChunks.push(...tHeader, ...trackData);
        });

        const nTracks = nonEmpty.length;
        const header = Array.of(
            0x4D, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06,
            0x00, 0x01, (nTracks >> 8) & 0xFF, nTracks & 0xFF,
            (tpq >> 8) & 0xFF, tpq & 0xFF
        );
        return new Uint8Array(header.concat(trackChunks));
    }

    scheduleInstrumentNote(ctx, freq, startTime, durSec, instrument = 'cello') {
        const playDur = Math.max(0.12, durSec * 0.92);
        const endTime = startTime + playDur;
        const masterGain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';

        const addOsc = (type, oscFreq, detuneCents, relGain, stopAt = endTime + 0.02) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(oscFreq, startTime);
            if (detuneCents) osc.detune.setValueAtTime(detuneCents, startTime);
            g.gain.setValueAtTime(relGain, startTime);
            osc.connect(g);
            g.connect(filter);
            osc.start(startTime);
            osc.stop(stopAt);
            return osc;
        };

        if (instrument === 'guitar') {
            // Warmer akustischer Gitarren-Zupfklang mit knackigem Attack und abklingendem Filter
            filter.frequency.setValueAtTime(Math.min(5200, freq * 5.2), startTime);
            filter.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.55), startTime + Math.min(playDur * 0.75, 0.35));
            addOsc('triangle', freq, 0, 0.78);
            addOsc('sawtooth', freq, 0, 0.24);
            addOsc('sine', freq * 2, 0, 0.20, Math.min(endTime, startTime + 0.14));

            masterGain.gain.setValueAtTime(0.001, startTime);
            masterGain.gain.linearRampToValueAtTime(0.26, startTime + 0.007);
            masterGain.gain.exponentialRampToValueAtTime(0.06, startTime + Math.min(playDur * 0.75, 0.55));
            masterGain.gain.exponentialRampToValueAtTime(0.001, endTime);
        } else if (instrument === 'piano') {
            filter.frequency.setValueAtTime(Math.min(6000, freq * 6.5), startTime);
            filter.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.8), endTime);
            addOsc('triangle', freq, 0, 0.75);
            addOsc('sine', freq * 2, 0, 0.25);
            addOsc('sine', freq * 3, 0, 0.12);

            masterGain.gain.setValueAtTime(0.001, startTime);
            masterGain.gain.linearRampToValueAtTime(0.24, startTime + 0.008);
            masterGain.gain.exponentialRampToValueAtTime(0.05, startTime + Math.min(playDur * 0.65, 0.5));
            masterGain.gain.exponentialRampToValueAtTime(0.001, endTime);
        } else if (instrument === 'choir') {
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(Math.max(450, Math.min(1150, freq * 2.4)), startTime);
            filter.Q.setValueAtTime(1.4, startTime);
            addOsc('sawtooth', freq, -8, 0.35);
            addOsc('triangle', freq, 0, 0.45);
            addOsc('sawtooth', freq, +8, 0.35);

            const attack = Math.min(0.11, playDur * 0.3);
            const release = Math.min(0.12, playDur * 0.3);
            masterGain.gain.setValueAtTime(0.001, startTime);
            masterGain.gain.linearRampToValueAtTime(0.22, startTime + attack);
            masterGain.gain.setValueAtTime(0.20, Math.max(startTime + attack, endTime - release));
            masterGain.gain.exponentialRampToValueAtTime(0.001, endTime);
        } else if (instrument === 'organ') {
            filter.frequency.setValueAtTime(Math.min(4500, freq * 5), startTime);
            addOsc('sine', freq, 0, 0.55);
            addOsc('triangle', freq * 2, 0, 0.30);
            addOsc('sine', freq * 3, 0, 0.18);

            masterGain.gain.setValueAtTime(0.001, startTime);
            masterGain.gain.linearRampToValueAtTime(0.18, startTime + 0.015);
            masterGain.gain.setValueAtTime(0.17, Math.max(startTime + 0.02, endTime - 0.025));
            masterGain.gain.exponentialRampToValueAtTime(0.001, endTime);
        } else if (instrument === 'bass') {
            // Warmer, druckvoller E-/Kontra-Bass (Oktave tiefer, falls sinnvoll, bzw. satter Grundton)
            const bassFreq = freq > 165 ? freq * 0.5 : freq;
            filter.frequency.setValueAtTime(Math.min(1200, bassFreq * 5.0), startTime);
            filter.frequency.exponentialRampToValueAtTime(Math.max(120, bassFreq * 2.1), endTime);
            addOsc('triangle', bassFreq, 0, 0.85);
            addOsc('sine', bassFreq, 0, 0.45);
            addOsc('sawtooth', bassFreq, 0, 0.22);

            masterGain.gain.setValueAtTime(0.001, startTime);
            masterGain.gain.linearRampToValueAtTime(0.30, startTime + 0.012);
            masterGain.gain.exponentialRampToValueAtTime(0.09, startTime + Math.min(playDur * 0.8, 0.65));
            masterGain.gain.exponentialRampToValueAtTime(0.001, endTime);
        } else if (instrument === 'marimba') {
            filter.frequency.setValueAtTime(Math.min(4000, freq * 5), startTime);
            addOsc('sine', freq, 0, 0.85);
            addOsc('sine', freq * 4, 0, 0.20, Math.min(endTime, startTime + 0.09));

            masterGain.gain.setValueAtTime(0.001, startTime);
            masterGain.gain.linearRampToValueAtTime(0.28, startTime + 0.005);
            masterGain.gain.exponentialRampToValueAtTime(0.001, Math.min(endTime, startTime + Math.max(0.18, playDur * 0.85)));
        } else {
            // 'cello' (Standard) und 'violin' (hellerer Streicher-Klang)
            const isViolin = (instrument === 'violin');
            filter.frequency.setValueAtTime(Math.min(5000, freq * (isViolin ? 5.2 : 3.5)), startTime);
            const mainOsc = addOsc('sawtooth', freq, 0, 0.85);
            if (isViolin) addOsc('triangle', freq * 2, 2, 0.18);

            // Dezentes Vibrato auf gehaltenen Tönen
            if (playDur > 0.25) {
                const lfo = ctx.createOscillator();
                const lfoGain = ctx.createGain();
                lfo.frequency.setValueAtTime(isViolin ? 5.6 : 5.0, startTime);
                lfoGain.gain.setValueAtTime(freq * 0.005, startTime);
                lfo.connect(lfoGain);
                lfoGain.connect(mainOsc.frequency);
                lfo.start(startTime);
                lfo.stop(endTime + 0.02);
            }

            const attack = Math.min(0.045, playDur * 0.25);
            masterGain.gain.setValueAtTime(0.001, startTime);
            masterGain.gain.linearRampToValueAtTime(0.18, startTime + attack);
            masterGain.gain.setValueAtTime(0.15, Math.max(startTime + attack, endTime - 0.04));
            masterGain.gain.exponentialRampToValueAtTime(0.001, endTime);
        }

        filter.connect(masterGain);
        masterGain.connect(ctx.destination);
    }

    stopPlayback() {
        this.isPlaying = false;
        this.playTimers.forEach(t => clearTimeout(t));
        this.playTimers = new Array();
        if (this.playAudioCtx) {
            if (this.playAudioCtx.state !== 'closed') {
                this.playAudioCtx.close().catch(() => {});
            }
            this.playAudioCtx = null;
        }
    }

    buildMidiBytes(instrument = 'cello') {
        if (this.recordedNotes.length === 0) return null;

        const tpq = 480;
        const trackData = new Array();
        const usPerBeat = Math.round(60000000 / this.bpm);
        trackData.push(0x00, 0xFF, 0x51, 0x03,
            (usPerBeat >> 16) & 0xFF,
            (usPerBeat >> 8) & 0xFF,
            usPerBeat & 0xFF
        );
        const program = getGmProgramForInstrument(instrument);
        trackData.push(0x00, 0xC0, program);

        const writeVarLen = (val) => {
            const bytes = Array.of(val & 0x7F);
            val >>= 7;
            while (val > 0) {
                bytes.unshift((val & 0x7F) | 0x80);
                val >>= 7;
            }
            return bytes;
        };

        let pendingRestTicks = 0;
        this.recordedNotes.forEach(note => {
            const ticks = Math.max(60, Math.round((note.durationBeats || 1) * tpq));
            if (isRestNote(note)) {
                pendingRestTicks += ticks;
                return;
            }
            trackData.push(...writeVarLen(pendingRestTicks), 0x90, note.midi, 85);
            pendingRestTicks = 0;
            trackData.push(...writeVarLen(ticks), 0x80, note.midi, 0);
        });

        trackData.push(...writeVarLen(pendingRestTicks), 0xFF, 0x2F, 0x00);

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

    async saveToAppLibrary(title, posContext = { pos: 1, minFret: 1, maxFret: 6 }, overrideBytes = null) {
        const bytes = overrideBytes || this.buildMidiBytes();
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

    downloadMidi(filename = 'cello_aufnahme.mid', instrument = 'cello') {
        const fileBytes = this.buildMidiBytes(instrument);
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

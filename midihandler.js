export class MidiHandler {
    constructor() {
        this.noteNames = Array.of('C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B');
        this.manifest = new Array();
    }

    midiToNoteName(midi) {
        if (midi === null || midi === undefined) return "--";
        const octave = Math.floor(midi / 12) - 1;
        const name = this.noteNames[midi % 12];
        return `${name}${octave}`;
    }

    async loadManifest() {
        let baseManifest = new Array();
        try {
            const res = await fetch('midi/manifest.json');
            if (res.ok) {
                baseManifest = await res.json();
            }
        } catch (e) {
            console.warn('Keine serverseitige manifest.json gefunden, nutze lokalen Speicher.');
        }

        const localRecordings = this.getLocalRecordings();
        const combined = Array.from(baseManifest);

        localRecordings.forEach(rec => {
            if (!combined.some(m => m.path === rec.path || (m.category === rec.category && m.name === rec.name))) {
                combined.push(rec);
            }
        });

        this.manifest = combined;
        return this.manifest;
    }

    getLocalRecordings() {
        try {
            const raw = localStorage.getItem('cello_local_recordings');
            return raw ? JSON.parse(raw) : new Array();
        } catch (e) {
            return new Array();
        }
    }

    async loadMidiFromUrl(url) {
        if (url.startsWith('local://')) {
            const localRecs = this.getLocalRecordings();
            const found = localRecs.find(r => r.path === url);
            if (!found || !found.midiBase64) {
                throw new Error('Lokale Aufzeichnung nicht gefunden');
            }
            const binary = atob(found.midiBase64);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) {
                bytes[i] = binary.charCodeAt(i);
            }
            return this.parseArrayBuffer(bytes.buffer, `${found.name}.mid`);
        }

        const res = await fetch(url);
        if (!res.ok) throw new Error(`MIDI-Datei nicht gefunden: ${url}`);
        const buffer = await res.arrayBuffer();
        return this.parseArrayBuffer(buffer, url.split('/').pop());
    }

    async parseMidiFile(file) {
        const buffer = await file.arrayBuffer();
        return this.parseArrayBuffer(buffer, file.name);
    }

    parseArrayBuffer(buffer, filename = 'custom.mid') {
        const data = new DataView(buffer);
        let offset = 0;

        if (data.getUint32(0) !== 0x4D546864) {
            throw new Error("Ungültige MIDI-Datei");
        }
        const headerLength = data.getUint32(4);
        const numTracks = data.getUint16(10);
        const tpq = data.getUint16(12) || 480;
        offset = 8 + headerLength;

        const extractedNotes = new Array();
        const noteObjects = new Array();
        let detectedBpm = null;

        for (let t = 0; t < numTracks; t++) {
            if (offset >= data.byteLength) break;
            const chunkType = data.getUint32(offset);
            const chunkLength = data.getUint32(offset + 4);
            offset += 8;

            if (chunkType === 0x4D54726B) {
                const trackEnd = offset + chunkLength;
                let runningStatus = 0;
                let currentTick = 0;
                const openNotes = new Map();

                while (offset < trackEnd) {
                    let delta = 0;
                    let byte;
                    do {
                        byte = data.getUint8(offset++);
                        delta = (delta << 7) | (byte & 0x7F);
                    } while (byte & 0x80);
                    currentTick += delta;

                    let status = data.getUint8(offset);
                    if (status < 0x80) {
                        status = runningStatus;
                    } else {
                        offset++;
                        if (status < 0xF0) runningStatus = status;
                    }

                    const eventType = status & 0xF0;

                    if (eventType === 0x90) {
                        const note = data.getUint8(offset++);
                        const velocity = data.getUint8(offset++);
                        if (velocity > 0) {
                            extractedNotes.push(note);
                            const entry = { midi: note, durationBeats: 1, startTick: currentTick };
                            noteObjects.push(entry);
                            openNotes.set(note, entry);
                        } else if (openNotes.has(note)) {
                            const entry = openNotes.get(note);
                            entry.durationBeats = Math.max(0.25, (currentTick - entry.startTick) / tpq);
                            openNotes.delete(note);
                        }
                    } else if (eventType === 0x80) {
                        const note = data.getUint8(offset++);
                        offset++; // velocity
                        if (openNotes.has(note)) {
                            const entry = openNotes.get(note);
                            entry.durationBeats = Math.max(0.25, (currentTick - entry.startTick) / tpq);
                            openNotes.delete(note);
                        }
                    } else if (eventType === 0xA0 || eventType === 0xB0 || eventType === 0xE0) {
                        offset += 2;
                    } else if (eventType === 0xC0 || eventType === 0xD0) {
                        offset += 1;
                    } else if (status === 0xFF) {
                        const metaType = data.getUint8(offset++);
                        let len = 0;
                        let b;
                        do {
                            b = data.getUint8(offset++);
                            len = (len << 7) | (b & 0x7F);
                        } while (b & 0x80);
                        if (metaType === 0x51 && len === 3 && !detectedBpm) {
                            const usPerBeat = (data.getUint8(offset) << 16) | (data.getUint8(offset + 1) << 8) | data.getUint8(offset + 2);
                            if (usPerBeat > 0) detectedBpm = Math.round(60000000 / usPerBeat);
                        }
                        offset += len;
                    } else if (status === 0xF0 || status === 0xF7) {
                        let len = 0;
                        let b;
                        do {
                            b = data.getUint8(offset++);
                            len = (len << 7) | (b & 0x7F);
                        } while (b & 0x80);
                        offset += len;
                    }
                }
            } else {
                offset += chunkLength;
            }
        }

        const finalNotes = extractedNotes.length > 0 ? extractedNotes : Array.of(36);
        const finalNoteObjects = noteObjects.length > 0
            ? noteObjects.map(n => ({ midi: n.midi, durationBeats: Number(n.durationBeats.toFixed(2)) }))
            : Array.of({ midi: 36, durationBeats: 1 });
        return {
            name: filename.replace(/\.mid(i)?$/i, ''),
            notes: finalNotes,
            noteObjects: finalNoteObjects,
            bpm: detectedBpm
        };
    }
}

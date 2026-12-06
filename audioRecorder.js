export async function blobToBase64(blob) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const chunkSize = 0x2000;
    const parts = new Array();
    for (let i = 0; i < bytes.length; i += chunkSize) {
        const slice = bytes.subarray(i, i + chunkSize);
        parts.push(String.fromCharCode(...slice));
    }
    return btoa(parts.join(''));
}

function decodeAudioDataCompat(ctx, arrayBuf) {
    return new Promise((resolve, reject) => {
        try {
            const res = ctx.decodeAudioData(arrayBuf, resolve, reject);
            if (res && typeof res.then === 'function') {
                res.then(resolve, reject);
            }
        } catch (err) {
            reject(err);
        }
    });
}

export function encodeWavChunks(chunks, totalSamples, sampleRate) {
    const dataByteLength = totalSamples * 2;
    const buffer = new ArrayBuffer(44 + dataByteLength);
    const view = new DataView(buffer);

    const writeString = (offset, str) => {
        for (let i = 0; i < str.length; i++) {
            view.setUint8(offset + i, str.charCodeAt(i));
        }
    };

    // Standard 16-bit Mono PCM RIFF/WAV Header
    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataByteLength, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, 'data');
    view.setUint32(40, dataByteLength, true);

    let offset = 44;
    for (const chunk of chunks) {
        for (let i = 0; i < chunk.length; i++) {
            const clamped = Math.max(-1, Math.min(1, chunk[i]));
            const pcm16 = clamped < 0 ? clamped * 0x8000 : clamped * 0x7FFF;
            view.setInt16(offset, pcm16, true);
            offset += 2;
        }
    }

    return new Blob([buffer], { type: 'audio/wav' });
}

export class RollingAudioBuffer {
    constructor(maxSeconds = 30, onHasAudio = null) {
        this.maxSeconds = maxSeconds;
        this.onHasAudio = onHasAudio;
        this.sampleRate = 48000;
        this.ring = null;
        this.writeIdx = 0;
        this.filledSamples = 0;
        this.notifiedReady = false;

        this.processor = null;
        this.muteGain = null;
        this.inputNode = null;
    }

    attach(audioCtx, inputNode) {
        this.detach();
        if (!audioCtx || !inputNode) return;

        const sr = audioCtx.sampleRate || 48000;
        if (!this.ring || this.sampleRate !== sr) {
            this.sampleRate = sr;
            this.ring = new Float32Array(Math.floor(sr * this.maxSeconds));
            this.writeIdx = 0;
            this.filledSamples = 0;
            this.notifiedReady = false;
        }

        this.inputNode = inputNode;
        this.processor = audioCtx.createScriptProcessor(4096, 1, 1);
        this.muteGain = audioCtx.createGain();
        this.muteGain.gain.value = 0;

        this.processor.onaudioprocess = (event) => {
            if (!this.ring) return;
            const input = event.inputBuffer.getChannelData(0);
            const cap = this.ring.length;
            for (let i = 0; i < input.length; i++) {
                this.ring[this.writeIdx] = input[i];
                this.writeIdx = (this.writeIdx + 1) % cap;
                if (this.filledSamples < cap) this.filledSamples++;
            }
            if (!this.notifiedReady && this.filledSamples > this.sampleRate * 0.4) {
                this.notifiedReady = true;
                if (this.onHasAudio) this.onHasAudio(true);
            }
        };

        inputNode.connect(this.processor);
        this.processor.connect(this.muteGain);
        this.muteGain.connect(audioCtx.destination);
    }

    detach({ freeMemory = false } = {}) {
        if (this.processor && this.inputNode) {
            try { this.inputNode.disconnect(this.processor); } catch (_) {}
        }
        if (this.processor) {
            this.processor.onaudioprocess = null;
            try { this.processor.disconnect(); } catch (_) {}
            this.processor = null;
        }
        if (this.muteGain) {
            try { this.muteGain.disconnect(); } catch (_) {}
            this.muteGain = null;
        }
        this.inputNode = null;
        if (freeMemory || this.filledSamples === 0) {
            this.ring = null;
            this.writeIdx = 0;
            this.filledSamples = 0;
            this.notifiedReady = false;
        }
    }

    clear({ freeMemory = !this.processor } = {}) {
        this.writeIdx = 0;
        this.filledSamples = 0;
        this.notifiedReady = false;
        if (freeMemory && !this.processor) {
            this.ring = null;
        } else if (this.ring) {
            this.ring.fill(0);
        }
        if (this.onHasAudio) this.onHasAudio(false);
    }

    hasAudio() {
        return this.filledSamples > 0;
    }

    getDurationSec() {
        return this.sampleRate > 0 ? this.filledSamples / this.sampleRate : 0;
    }

    exportWavBlob(maxSeconds = this.maxSeconds) {
        if (!this.ring || this.filledSamples === 0) return null;
        const cap = this.ring.length;
        const count = Math.min(this.filledSamples, Math.floor(maxSeconds * this.sampleRate));
        const ordered = new Float32Array(count);

        const startIdx = (this.writeIdx - count + cap) % cap;
        const firstPart = Math.min(count, cap - startIdx);
        ordered.set(this.ring.subarray(startIdx, startIdx + firstPart), 0);
        if (firstPart < count) {
            ordered.set(this.ring.subarray(0, count - firstPart), firstPart);
        }

        return encodeWavChunks([ordered], count, this.sampleRate);
    }
}

export class WavPlayer {
    constructor() {
        this.audioCtx = null;
        this.sourceNode = null;
        this.isPlaying = false;
        this.onEnded = null;
    }

    async playBlob(wavBlob, onEnded = null) {
        if (!wavBlob) return false;
        this.stop();
        this.onEnded = onEnded;

        if (!this.audioCtx || this.audioCtx.state === 'closed') {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return false;
            this.audioCtx = new Ctx();
        }
        if (this.audioCtx.state === 'suspended') {
            await this.audioCtx.resume().catch(() => {});
        }
        const arrayBuf = await wavBlob.arrayBuffer();
        const audioBuf = await decodeAudioDataCompat(this.audioCtx, arrayBuf);

        // Leise iPad-Aufnahmen für die Wiedergabe sanft anheben (max. 6x, ohne Originaldatei zu verändern)
        const channel = audioBuf.getChannelData(0);
        let peak = 0;
        for (let i = 0; i < channel.length; i++) {
            const abs = channel[i] < 0 ? -channel[i] : channel[i];
            if (abs > peak) peak = abs;
        }
        const playbackGain = peak > 0.001 ? Math.min(6.0, 0.7 / peak) : 1.0;

        const gainNode = this.audioCtx.createGain();
        gainNode.gain.value = playbackGain;

        this.sourceNode = this.audioCtx.createBufferSource();
        this.sourceNode.buffer = audioBuf;
        this.sourceNode.connect(gainNode);
        gainNode.connect(this.audioCtx.destination);

        this.isPlaying = true;
        this.sourceNode.onended = () => {
            if (this.isPlaying) {
                const cb = this.onEnded;
                this.stop();
                if (cb) cb();
            }
        };
        this.sourceNode.start();
        return true;
    }

    stop() {
        this.isPlaying = false;
        this.onEnded = null;
        if (this.sourceNode) {
            this.sourceNode.onended = null;
            try { this.sourceNode.stop(); } catch (_) {}
            try { this.sourceNode.disconnect(); } catch (_) {}
            this.sourceNode = null;
        }
        if (this.audioCtx && this.audioCtx.state !== 'closed') {
            this.audioCtx.close().catch(() => {});
        }
        this.audioCtx = null;
    }
}

export class RawAudioRecorder {
    constructor(onStatusUpdate = null) {
        this.isRecording = false;
        this.chunks = new Array();
        this.sampleRate = 48000;
        this.totalSamples = 0;
        this.peakAbs = 0;

        this.audioCtx = null;
        this.inputNode = null;
        this.processor = null;
        this.muteGain = null;

        this.wavBlob = null;
        this.wavUrl = null;
        this.timerInterval = null;
        this.startedAt = 0;
        this.maxDurationSec = 0;
        this.onAutoStop = null;
        this.onStatusUpdate = onStatusUpdate;
    }

    start(audioCtx, inputNode, maxDurationSec = 0, onAutoStop = null) {
        if (this.isRecording || !audioCtx || !inputNode) return;

        this.clear();
        this.audioCtx = audioCtx;
        this.inputNode = inputNode;
        this.sampleRate = audioCtx.sampleRate || 48000;
        this.chunks = new Array();
        this.totalSamples = 0;
        this.peakAbs = 0;
        this.isRecording = true;
        this.startedAt = performance.now();
        this.maxDurationSec = maxDurationSec;
        this.onAutoStop = onAutoStop;

        // ScriptProcessorNode funktioniert zuverlässig auf iPadOS Safari, Desktop und in Capacitor
        this.processor = audioCtx.createScriptProcessor(4096, 1, 1);
        this.muteGain = audioCtx.createGain();
        this.muteGain.gain.value = 0;

        this.processor.onaudioprocess = (event) => {
            if (!this.isRecording) return;
            const input = event.inputBuffer.getChannelData(0);
            const copy = new Float32Array(input.length);
            for (let i = 0; i < input.length; i++) {
                const s = input[i];
                copy[i] = s;
                const abs = s < 0 ? -s : s;
                if (abs > this.peakAbs) this.peakAbs = abs;
            }
            this.chunks.push(copy);
            this.totalSamples += copy.length;
        };

        this.inputNode.connect(this.processor);
        this.processor.connect(this.muteGain);
        this.muteGain.connect(audioCtx.destination);

        this.timerInterval = setInterval(() => {
            if (this.isRecording) {
                const elapsedSec = (performance.now() - this.startedAt) / 1000;
                if (this.maxDurationSec > 0 && elapsedSec >= this.maxDurationSec) {
                    const result = this.stop();
                    if (this.onAutoStop) this.onAutoStop(result);
                    return;
                }
                if (this.onStatusUpdate) {
                    this.onStatusUpdate(this.formatStatusText(elapsedSec, true));
                }
            }
        }, 250);

        if (this.onStatusUpdate) {
            this.onStatusUpdate(this.formatStatusText(0, true));
        }
    }

    stop() {
        if (!this.isRecording) return null;
        this.isRecording = false;

        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }

        if (this.processor && this.inputNode) {
            try {
                this.inputNode.disconnect(this.processor);
            } catch (_) {
                // Bereits getrennt
            }
        }
        if (this.processor) {
            this.processor.onaudioprocess = null;
            try {
                this.processor.disconnect();
            } catch (_) {}
            this.processor = null;
        }
        if (this.muteGain) {
            try {
                this.muteGain.disconnect();
            } catch (_) {}
            this.muteGain = null;
        }

        this.audioCtx = null;
        this.inputNode = null;

        if (this.totalSamples === 0) {
            if (this.onStatusUpdate) this.onStatusUpdate('Keine Audiodaten aufgezeichnet');
            return null;
        }

        this.wavBlob = encodeWavChunks(this.chunks, this.totalSamples, this.sampleRate);
        this.wavUrl = URL.createObjectURL(this.wavBlob);
        this.chunks = new Array();

        const durationSec = this.totalSamples / this.sampleRate;
        if (this.onStatusUpdate) {
            this.onStatusUpdate(this.formatStatusText(durationSec, false));
        }

        return {
            blob: this.wavBlob,
            url: this.wavUrl,
            durationSec,
            sampleRate: this.sampleRate
        };
    }

    clear() {
        if (this.isRecording) this.stop();
        if (this.wavUrl) {
            URL.revokeObjectURL(this.wavUrl);
            this.wavUrl = null;
        }
        this.wavBlob = null;
        this.chunks = new Array();
        this.totalSamples = 0;
        this.peakAbs = 0;
    }

    downloadWav(prefix = 'cello_aufnahme') {
        if (!this.wavBlob || !this.wavUrl) return;
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
        const filename = `${prefix}_${stamp}.wav`;

        const a = document.createElement('a');
        a.href = this.wavUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    async uploadToServer(note = '', extraMeta = {}) {
        if (!this.wavBlob) {
            throw new Error('Keine WAV-Aufnahme vorhanden.');
        }

        const wavBase64 = await blobToBase64(this.wavBlob);
        const durationSec = this.sampleRate > 0 ? Number((this.totalSamples / this.sampleRate).toFixed(2)) : 0;
        const payload = {
            wavBase64,
            note,
            meta: {
                sampleRate: this.sampleRate,
                durationSec,
                peakDbfs: this.peakAbs > 0.00001 ? Math.round(20 * Math.log10(this.peakAbs)) : null,
                userAgent: navigator.userAgent,
                ...extraMeta
            }
        };

        const response = await fetch('./api/save-audio-test', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error('Kein lokaler Entwicklungs-Server aktiv (bitte server.py im WLAN starten).');
        }
        return await response.json();
    }

    formatStatusText(durationSec, live) {
        const mins = Math.floor(durationSec / 60);
        const secs = Math.floor(durationSec % 60);
        const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        const peakDb = this.peakAbs > 0.00001
            ? `${Math.round(20 * Math.log10(this.peakAbs))} dBFS`
            : '-∞ dBFS';

        if (live) {
            return `🔴 Aufnahme läuft: ${timeStr} (${Math.round(this.sampleRate / 1000)} kHz · Peak ${peakDb})`;
        }
        const sizeKb = this.wavBlob ? Math.round(this.wavBlob.size / 1024) : 0;
        return `✅ Bereit: ${timeStr} · ${this.sampleRate} Hz · Peak ${peakDb} · ${sizeKb} KB`;
    }
}

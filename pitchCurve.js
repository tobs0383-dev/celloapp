export class PitchHistoryCanvas {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas ? canvas.getContext('2d') : null;
        this.samples = new Array(); // { tMs, midi, cents, rawMidi }
        this.windowMs = 7000;
        this.centerMidi = 48; // Start um C3
        this.halfSpanSemitones = 4.2;
    }

    pushSample(midi, cents, nowMs = performance.now()) {
        const cutoff = nowMs - this.windowMs - 1000;
        while (this.samples.length > 0 && this.samples[0].tMs < cutoff) {
            this.samples.shift();
        }

        if (midi === null || midi === undefined) {
            const last = this.samples[this.samples.length - 1];
            if (!last || last.midi !== null) {
                this.samples.push({ tMs: nowMs, midi: null, cents: 0, rawMidi: null });
            }
            return;
        }

        const rawMidi = midi + (Number(cents) || 0) / 100;
        this.samples.push({ tMs: nowMs, midi, cents: Number(cents) || 0, rawMidi });

        // Vertikales Zentrum sanft an den gespielten Tonbereich anpassen
        const diff = rawMidi - this.centerMidi;
        if (Math.abs(diff) > 2.4) {
            this.centerMidi += diff * 0.28;
        } else {
            this.centerMidi += diff * 0.08;
        }
    }

    clear() {
        this.samples = new Array();
    }

    static getColorForCents(cents) {
        const abs = Math.abs(cents);
        if (abs <= 12) return '#10b981';
        if (cents < 0) return abs <= 25 ? '#60a5fa' : '#3b82f6';
        return abs <= 25 ? '#f59e0b' : '#ef4444';
    }

    draw(noteFormatter = (m) => `M${m}`, nowMs = performance.now()) {
        if (!this.canvas || !this.ctx) return;
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;

        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#121417';
        ctx.fillRect(0, 0, w, h);

        const padLeft = 52;
        const padRight = 18;
        const padTop = 14;
        const padBottom = 22;
        const plotW = w - padLeft - padRight;
        const plotH = h - padTop - padBottom;

        const minMidi = this.centerMidi - this.halfSpanSemitones;
        const maxMidi = this.centerMidi + this.halfSpanSemitones;
        const midiToY = (mVal) => padTop + ((maxMidi - mVal) / (maxMidi - minMidi)) * plotH;
        const timeToX = (tMs) => {
            const age = nowMs - tMs;
            const ratio = Math.max(0, Math.min(1, 1 - age / this.windowMs));
            return padLeft + ratio * plotW;
        };

        // Halbton-Linien + grüner ±12c-Toleranzkorridor
        const firstNote = Math.ceil(minMidi);
        const lastNote = Math.floor(maxMidi);
        ctx.font = '11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';

        for (let m = firstNote; m <= lastNote; m++) {
            const yCenter = midiToY(m);
            const yTopTol = midiToY(m + 0.12);
            const yBotTol = midiToY(m - 0.12);

            ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
            ctx.fillRect(padLeft, yTopTol, plotW, Math.max(2, yBotTol - yTopTol));

            ctx.strokeStyle = 'rgba(139, 148, 158, 0.22)';
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(padLeft, yCenter);
            ctx.lineTo(w - padRight, yCenter);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = '#8b949e';
            ctx.fillText(noteFormatter(m), padLeft - 8, yCenter);
        }

        // Zeit-Markierungen (-6s, -4s, -2s, Jetzt)
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        for (let sec = 0; sec <= 6; sec += 2) {
            const x = timeToX(nowMs - sec * 1000);
            ctx.strokeStyle = 'rgba(139, 148, 158, 0.14)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x, padTop);
            ctx.lineTo(x, padTop + plotH);
            ctx.stroke();

            ctx.fillStyle = '#8b949e';
            ctx.fillText(sec === 0 ? 'Jetzt' : `-${sec}s`, Math.min(w - padRight - 10, x), padTop + plotH + 5);
        }

        // Hinweis bei noch leeren Daten
        const validSamples = this.samples.filter(s => s.midi !== null);
        if (validSamples.length === 0) {
            ctx.fillStyle = 'rgba(139, 148, 158, 0.65)';
            ctx.font = '13px system-ui, -apple-system, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Spiele einen Ton – hier erscheint deine Tonhöhe als farbige Zeitlinie', padLeft + plotW / 2, padTop + plotH / 2);
            return;
        }

        // Kontinuierliche Segmente zeichnen
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3;

        for (let i = 1; i < this.samples.length; i++) {
            const prev = this.samples[i - 1];
            const cur = this.samples[i];
            if (prev.midi === null || cur.midi === null) continue;
            if ((cur.tMs - prev.tMs) > 260) continue;
            if (Math.abs(cur.rawMidi - prev.rawMidi) > 3.5) continue;

            const x1 = timeToX(prev.tMs);
            const y1 = midiToY(prev.rawMidi);
            const x2 = timeToX(cur.tMs);
            const y2 = midiToY(cur.rawMidi);
            if (x2 < padLeft && x1 < padLeft) continue;

            ctx.strokeStyle = PitchHistoryCanvas.getColorForCents(cur.cents);
            ctx.beginPath();
            ctx.moveTo(Math.max(padLeft, x1), y1);
            ctx.lineTo(Math.max(padLeft, x2), y2);
            ctx.stroke();
        }

        // Letzter aktiver Punkt rechts hervorheben
        const lastSample = this.samples[this.samples.length - 1];
        if (lastSample && lastSample.midi !== null && (nowMs - lastSample.tMs) < 350) {
            const lx = timeToX(lastSample.tMs);
            const ly = midiToY(lastSample.rawMidi);
            const color = PitchHistoryCanvas.getColorForCents(lastSample.cents);
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(lx, ly, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
    }
}

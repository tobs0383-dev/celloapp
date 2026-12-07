/**
 * museumAudio.js – Prozedurale Comic-Soundeffekte & 1-Sekunden-Alarm-Ton
 * für den Spielmodus „🚨 Museums-Wächter“ (museumswaechter).
 *
 * Alle Soundeffekte melden ihre Dauer über `onLowSfx(ms)`, damit
 * `audioEngine.suppressPitchForMs(ms)` die Tonerkennung während eigener
 * Sounds (insbesondere während des 1,0 s Alarm-Tons) sauber stummschaltet.
 */
(function (global) {
    'use strict';

    class MuseumAudio {
        constructor(options = {}) {
            this.ctx = null;
            this.muted = false;
            this.onLowSfx = typeof options.onLowSfx === 'function' ? options.onLowSfx : null;
        }

        _ensureCtx() {
            if (this.muted) return null;
            if (!this.ctx) {
                const AudioCtx = global.AudioContext || global.webkitAudioContext;
                if (!AudioCtx) return null;
                this.ctx = new AudioCtx();
            }
            if (this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return this.ctx;
        }

        _suppress(ms) {
            if (this.onLowSfx && ms > 0) {
                try { this.onLowSfx(ms); } catch (_) { /* ignore */ }
            }
        }

        setMuted(muted) {
            this.muted = !!muted;
        }

        /**
         * Spielt den Zielton exakt 1,0 Sekunde lang als gut hörbaren,
         * leicht pulsierenden Alarmanlagen-Ton ab und schaltet das Mikrofon
         * für 1080 ms stumm, damit die App sich nicht selbst erkennt.
         */
        playAlarmTone(freq) {
            this._suppress(1080);
            const ctx = this._ensureCtx();
            if (!ctx || !Number.isFinite(freq) || freq <= 0) return;

            const now = ctx.currentTime;
            const dur = 1.0;

            const master = ctx.createGain();
            master.gain.setValueAtTime(0.0001, now);
            master.gain.exponentialRampToValueAtTime(0.24, now + 0.04);
            master.gain.setValueAtTime(0.22, now + dur - 0.06);
            master.gain.exponentialRampToValueAtTime(0.0001, now + dur);
            master.connect(ctx.destination);

            // Grundton (weicher Sägezahn + Sinus-Fundament für klare Tonhöhe)
            const osc1 = ctx.createOscillator();
            osc1.type = 'triangle';
            osc1.frequency.setValueAtTime(freq, now);

            const osc2 = ctx.createOscillator();
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(freq, now);

            // Dezentes Vibrato/Alarm-Pulsieren
            const lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(6.0, now);
            lfoGain.gain.setValueAtTime(0.05, now);
            lfo.connect(lfoGain);
            lfoGain.connect(master.gain);

            osc1.connect(master);
            osc2.connect(master);

            osc1.start(now);
            osc2.start(now);
            lfo.start(now);

            osc1.stop(now + dur + 0.02);
            osc2.stop(now + dur + 0.02);
            lfo.stop(now + dur + 0.02);
        }

        /**
         * Kurze Comic-Sprechblasen-Geräusche („Knarz!“, „Uff!“, „Hust!“, „Klirr!“).
         */
        playBubbleSfx(kind = 'knarz') {
            this._suppress(260);
            const ctx = this._ensureCtx();
            if (!ctx) return;
            const now = ctx.currentTime;

            if (kind === 'klirr') {
                // Hohes Klirren (kurze metallische Sinustöne)
                [1850, 2420, 3100].forEach((f, idx) => {
                    const osc = ctx.createOscillator();
                    const g = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(f, now + idx * 0.03);
                    g.gain.setValueAtTime(0.07, now + idx * 0.03);
                    g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.03 + 0.14);
                    osc.connect(g);
                    g.connect(ctx.destination);
                    osc.start(now + idx * 0.03);
                    osc.stop(now + idx * 0.03 + 0.16);
                });
                return;
            }

            if (kind === 'uff' || kind === 'hust') {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(kind === 'uff' ? 210 : 280, now);
                osc.frequency.exponentialRampToValueAtTime(95, now + 0.16);
                g.gain.setValueAtTime(0.14, now);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
                osc.connect(g);
                g.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.2);
                return;
            }

            // Default: 'knarz'
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(140, now);
            osc.frequency.linearRampToValueAtTime(195, now + 0.08);
            osc.frequency.linearRampToValueAtTime(115, now + 0.17);
            g.gain.setValueAtTime(0.09, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.2);
        }

        /**
         * Decken-Spot geht an (Knopf-Klick + Licht-Plopp).
         */
        playSpotlightClick() {
            this._suppress(180);
            const ctx = this._ensureCtx();
            if (!ctx) return;
            const now = ctx.currentTime;

            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(520, now);
            osc.frequency.exponentialRampToValueAtTime(1180, now + 0.08);
            g.gain.setValueAtTime(0.12, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.13);
        }

        /**
         * Anti-Slide-Kurzschluss („BRZZZ!“) mit elektrischem Knistern.
         */
        playShortCircuit() {
            this._suppress(520);
            const ctx = this._ensureCtx();
            if (!ctx) return;
            const now = ctx.currentTime;

            // Rausch-Buffer für elektrisches Brutzeln
            const len = Math.floor(ctx.sampleRate * 0.36);
            const buf = ctx.createBuffer(1, len, ctx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < len; i++) {
                data[i] = (Math.random() * 2 - 1) * (i % 180 < 90 ? 1 : 0.35);
            }
            const noise = ctx.createBufferSource();
            noise.buffer = buf;

            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(1400, now);
            bp.Q.setValueAtTime(1.8, now);

            const g = ctx.createGain();
            g.gain.setValueAtTime(0.18, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

            noise.connect(bp);
            bp.connect(g);
            g.connect(ctx.destination);
            noise.start(now);
            noise.stop(now + 0.38);

            // Tiefer Zap
            const osc = ctx.createOscillator();
            const og = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(340, now);
            osc.frequency.exponentialRampToValueAtTime(75, now + 0.28);
            og.gain.setValueAtTime(0.12, now);
            og.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
            osc.connect(og);
            og.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.32);
        }

        /**
         * Eilige Comic-Schritte beim Fliehen des Diebes.
         */
        playFootsteps() {
            this._suppress(360);
            const ctx = this._ensureCtx();
            if (!ctx) return;
            const now = ctx.currentTime;

            [0, 0.08, 0.16, 0.24].forEach((offset, idx) => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(240 + (idx % 2) * 50, now + offset);
                osc.frequency.exponentialRampToValueAtTime(90, now + offset + 0.05);
                g.gain.setValueAtTime(0.11, now + offset);
                g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.06);
                osc.connect(g);
                g.connect(ctx.destination);
                osc.start(now + offset);
                osc.stop(now + offset + 0.07);
            });
        }

        /**
         * Comic-Polizei-Sirene & Festnahme-Fanfare bei Treffer.
         */
        playSirenArrest() {
            this._suppress(780);
            const ctx = this._ensureCtx();
            if (!ctx) return;
            const now = ctx.currentTime;

            // Kurze Tatü-Tata Comic-Sirene
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(660, now);
            osc.frequency.setValueAtTime(880, now + 0.14);
            osc.frequency.setValueAtTime(660, now + 0.28);
            osc.frequency.setValueAtTime(990, now + 0.42);
            g.gain.setValueAtTime(0.16, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.68);
        }
    }

    global.MuseumAudio = MuseumAudio;
})(window);

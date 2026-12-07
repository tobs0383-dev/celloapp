/**
 * katzenparadeAudio.js – Formant-synthetisiertes, süßes Katzen-Miauen in Zieltonhöhe
 * & Retro-Comic-SFX für den Spielmodus „🐱 Katzen-Parade“ (katzenparade).
 */
(function (global) {
    'use strict';

    class KatzenParadeAudio {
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

        /**
         * Süßes, lebendiges Katzen-„Miau“ in der Ziel-Tonhöhe mittels Vokal-Formant-Morphing („i → a → u“),
         * leichtem Vibrato und weicher Sägezahn-/Dreieck-Stimmquelle (inkl. Mikrofon-Stummschaltung).
         */
        playMeow(freq) {
            this._suppress(560);
            const ctx = this._ensureCtx();
            if (!ctx || !Number.isFinite(freq) || freq <= 0) return;

            const now = ctx.currentTime;
            const dur = 0.46;

            // Kätzchen-Stimme: Obertöne im Oktav-/Grundtonbereich (etwas heller/süßer, aber klare Zieltonhöhe)
            const oscMain = ctx.createOscillator();
            oscMain.type = 'sawtooth';
            oscMain.frequency.setValueAtTime(freq * 0.91, now);
            oscMain.frequency.exponentialRampToValueAtTime(freq * 1.08, now + 0.12);
            oscMain.frequency.exponentialRampToValueAtTime(freq * 1.0, now + 0.28);
            oscMain.frequency.exponentialRampToValueAtTime(freq * 0.94, now + dur);

            // Warmes Fundament
            const oscSub = ctx.createOscillator();
            oscSub.type = 'triangle';
            oscSub.frequency.setValueAtTime(freq * 0.91, now);
            oscSub.frequency.exponentialRampToValueAtTime(freq * 1.08, now + 0.12);
            oscSub.frequency.exponentialRampToValueAtTime(freq * 1.0, now + 0.28);
            oscSub.frequency.exponentialRampToValueAtTime(freq * 0.94, now + dur);

            // Sanftes Miauen-Vibrato
            const vib = ctx.createOscillator();
            const vibGain = ctx.createGain();
            vib.type = 'sine';
            vib.frequency.setValueAtTime(6.2, now);
            vibGain.gain.setValueAtTime(freq * 0.015, now);
            vib.connect(vibGain);
            vibGain.connect(oscMain.frequency);
            vibGain.connect(oscSub.frequency);

            // Vokal-Formant-Filter 1 & 2 ("Mi-a-u")
            const f1 = ctx.createBiquadFilter();
            f1.type = 'bandpass';
            f1.Q.setValueAtTime(3.2, now);
            f1.frequency.setValueAtTime(Math.max(420, freq * 1.6), now);
            f1.frequency.exponentialRampToValueAtTime(920, now + 0.16);
            f1.frequency.exponentialRampToValueAtTime(520, now + dur);

            const f2 = ctx.createBiquadFilter();
            f2.type = 'bandpass';
            f2.Q.setValueAtTime(4.0, now);
            f2.frequency.setValueAtTime(2150, now);
            f2.frequency.exponentialRampToValueAtTime(1420, now + 0.18);
            f2.frequency.exponentialRampToValueAtTime(980, now + dur);

            const formantMix = ctx.createGain();
            formantMix.gain.setValueAtTime(0.001, now);
            formantMix.gain.linearRampToValueAtTime(0.24, now + 0.07);
            formantMix.gain.setValueAtTime(0.2, now + 0.26);
            formantMix.gain.exponentialRampToValueAtTime(0.001, now + dur);

            const subGain = ctx.createGain();
            subGain.gain.setValueAtTime(0.001, now);
            subGain.gain.linearRampToValueAtTime(0.11, now + 0.06);
            subGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

            oscMain.connect(f1);
            oscMain.connect(f2);
            f1.connect(formantMix);
            f2.connect(formantMix);
            formantMix.connect(ctx.destination);

            oscSub.connect(subGain);
            subGain.connect(ctx.destination);

            oscMain.start(now);
            oscSub.start(now);
            vib.start(now);

            oscMain.stop(now + dur + 0.03);
            oscSub.stop(now + dur + 0.03);
            vib.stop(now + dur + 0.03);
        }

        /** Sanftes Plopp beim Aufheben eines Kätzchens. */
        playPickup() {
            this._suppress(220);
            const ctx = this._ensureCtx();
            if (!ctx) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(420, now);
            osc.frequency.exponentialRampToValueAtTime(760, now + 0.1);
            g.gain.setValueAtTime(0.12, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.13);
        }

        /** Sanftes Taps beim Absetzen eines Kätzchens. */
        playDrop() {
            this._suppress(200);
            const ctx = this._ensureCtx();
            if (!ctx) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(640, now);
            osc.frequency.exponentialRampToValueAtTime(340, now + 0.1);
            g.gain.setValueAtTime(0.11, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.13);
        }

        /** Witziger „?!“-Sound beim Meinungswechsel. */
        playOpinionChange() {
            this._suppress(320);
            const ctx = this._ensureCtx();
            if (!ctx) return;
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(360, now);
            osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
            g.gain.setValueAtTime(0.14, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.24);
        }
    }

    global.KatzenParadeAudio = KatzenParadeAudio;
})(window);

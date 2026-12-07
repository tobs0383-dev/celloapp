/**
 * katzenparadeAudio.js – Sanfte Katzen-Miaus in Zieltonhöhe & Retro-Comic-SFX
 * für den Spielmodus „🐱 Katzen-Parade“ (katzenparade).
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
         * Kurzes, sanftes Katzen-Miau in der Ziel-Tonhöhe (inkl. Mikrofon-Stummschaltung).
         */
        playMeow(freq) {
            this._suppress(460);
            const ctx = this._ensureCtx();
            if (!ctx || !Number.isFinite(freq) || freq <= 0) return;

            const now = ctx.currentTime;
            const dur = 0.38;

            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            // Typische Miau-Kontur: leicht von unten anschleifen, dann Zielton halten
            osc.frequency.setValueAtTime(freq * 0.92, now);
            osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + 0.12);
            osc.frequency.exponentialRampToValueAtTime(freq, now + 0.24);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + dur);

            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.16, now + 0.06);
            g.gain.setValueAtTime(0.14, now + 0.24);
            g.gain.exponentialRampToValueAtTime(0.001, now + dur);

            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + dur + 0.02);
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

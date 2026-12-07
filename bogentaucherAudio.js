/**
 * bogentaucherAudio.js – Prozedurale Retro-Cartoon-Soundeffekte
 * für den Spielmodus „🏊‍♂️ Bogen-Taucher“ (bogentaucher).
 */
(function (global) {
    'use strict';

    class BogenTaucherAudio {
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

        /** Trockenes „Platsch!“ beim Sprung ins Becken. */
        playSplash() {
            this._suppress(360);
            const ctx = this._ensureCtx();
            if (!ctx) return;
            const now = ctx.currentTime;

            const len = Math.floor(ctx.sampleRate * 0.28);
            const buf = ctx.createBuffer(1, len, ctx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < len; i++) {
                data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.08));
            }
            const noise = ctx.createBufferSource();
            noise.buffer = buf;

            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(900, now);
            bp.frequency.exponentialRampToValueAtTime(320, now + 0.25);
            bp.Q.setValueAtTime(1.2, now);

            const g = ctx.createGain();
            g.gain.setValueAtTime(0.24, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

            noise.connect(bp);
            bp.connect(g);
            g.connect(ctx.destination);
            noise.start(now);
            noise.stop(now + 0.3);
        }

        /** Cartoon-„Gluck!“ beim Wasserschlucken. */
        playGluck() {
            this._suppress(280);
            const ctx = this._ensureCtx();
            if (!ctx) return;
            const now = ctx.currentTime;

            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(240, now);
            osc.frequency.exponentialRampToValueAtTime(580, now + 0.09);
            osc.frequency.exponentialRampToValueAtTime(190, now + 0.18);
            g.gain.setValueAtTime(0.18, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.22);
        }

        /** Auftauch-Prusten. */
        playSurface() {
            this._suppress(320);
            const ctx = this._ensureCtx();
            if (!ctx) return;
            const now = ctx.currentTime;

            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(330, now);
            osc.frequency.exponentialRampToValueAtTime(660, now + 0.16);
            g.gain.setValueAtTime(0.14, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.24);
        }

        /** „Klick-Blitz!“ + Applaus bei der Siegerehrung. */
        playCameraFlashAndApplause() {
            this._suppress(1100);
            const ctx = this._ensureCtx();
            if (!ctx) return;
            const now = ctx.currentTime;

            // Mechanischer Kamera-Klick
            const clickOsc = ctx.createOscillator();
            const clickG = ctx.createGain();
            clickOsc.type = 'square';
            clickOsc.frequency.setValueAtTime(1450, now);
            clickOsc.frequency.exponentialRampToValueAtTime(420, now + 0.04);
            clickG.gain.setValueAtTime(0.16, now);
            clickG.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
            clickOsc.connect(clickG);
            clickG.connect(ctx.destination);
            clickOsc.start(now);
            clickOsc.stop(now + 0.06);

            // Applaus (gefiltertes Rauschen)
            const len = Math.floor(ctx.sampleRate * 1.0);
            const buf = ctx.createBuffer(1, len, ctx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < len; i++) {
                data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
            }
            const noise = ctx.createBufferSource();
            noise.buffer = buf;
            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(1200, now + 0.08);
            bp.Q.setValueAtTime(0.8, now + 0.08);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.001, now + 0.08);
            g.gain.linearRampToValueAtTime(0.16, now + 0.25);
            g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
            noise.connect(bp);
            bp.connect(g);
            g.connect(ctx.destination);
            noise.start(now + 0.08);
            noise.stop(now + 1.08);
        }
    }

    global.BogenTaucherAudio = BogenTaucherAudio;
})(window);

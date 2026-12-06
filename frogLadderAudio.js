/**
 * Prozedurale Comic-Soundeffekte für „🐸 Frosch-Leiter“ (Web Audio API, ohne externe Audiodateien).
 * Jede Kategorie besitzt 3 zufällig gewählte Variationen:
 * - Fliegen-Spawn ("bsss")
 * - Fliege gegessen ("yum")
 * - Entkommene Fliege (freches Lachen)
 * - Rundenende satt (Rülpser)
 * - Rundenende hungrig (Cartoon-Fehlschlag-Melodie)
 */
export class FrogSoundEngine {
    constructor() {
        this.audioCtx = null;
        this.lastVariant = {};
    }

    ensureResumed() {
        try {
            if (!this.audioCtx || this.audioCtx.state === 'closed') {
                const Ctx = window.AudioContext || window.webkitAudioContext;
                if (!Ctx) return null;
                this.audioCtx = new Ctx();
            }
            if (this.audioCtx.state === 'suspended') {
                this.audioCtx.resume().catch(() => {});
            }
            return this.audioCtx;
        } catch (_) {
            return null;
        }
    }

    release() {
        if (this.audioCtx) {
            if (this.audioCtx.state !== 'closed') {
                this.audioCtx.close().catch(() => {});
            }
            this.audioCtx = null;
        }
    }

    pickVariation(key, count = 3) {
        const prev = this.lastVariant[key];
        let idx = Math.floor(Math.random() * count);
        if (count > 1 && idx === prev) {
            idx = (idx + 1 + Math.floor(Math.random() * (count - 1))) % count;
        }
        this.lastVariant[key] = idx;
        return idx;
    }

    playFlyBuzz() {
        const ctx = this.ensureResumed();
        if (!ctx) return;
        const v = this.pickVariation('buzz', 3);
        const now = ctx.currentTime + 0.01;

        try {
            const osc = ctx.createOscillator();
            const lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();
            const bp = ctx.createBiquadFilter();
            const master = ctx.createGain();

            osc.type = 'sawtooth';
            bp.type = 'bandpass';
            bp.Q.value = 3.0;

            lfo.type = 'sine';
            lfo.connect(lfoGain);
            lfoGain.connect(osc.frequency);

            osc.connect(bp);
            bp.connect(master);
            master.connect(ctx.destination);

            if (v === 0) {
                osc.frequency.setValueAtTime(205, now);
                osc.frequency.linearRampToValueAtTime(255, now + 0.11);
                osc.frequency.linearRampToValueAtTime(190, now + 0.26);
                lfo.frequency.value = 46;
                lfoGain.gain.value = 26;
                bp.frequency.value = 1150;
                master.gain.setValueAtTime(0.0001, now);
                master.gain.linearRampToValueAtTime(0.085, now + 0.04);
                master.gain.setValueAtTime(0.075, now + 0.18);
                master.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
                osc.start(now); lfo.start(now);
                osc.stop(now + 0.30); lfo.stop(now + 0.30);
            } else if (v === 1) {
                // Doppeltes Brummen "bz-bzzz"
                osc.frequency.setValueAtTime(225, now);
                osc.frequency.setValueAtTime(248, now + 0.14);
                lfo.frequency.value = 54;
                lfoGain.gain.value = 22;
                bp.frequency.value = 1280;
                master.gain.setValueAtTime(0.0001, now);
                master.gain.linearRampToValueAtTime(0.08, now + 0.025);
                master.gain.exponentialRampToValueAtTime(0.004, now + 0.11);
                master.gain.linearRampToValueAtTime(0.09, now + 0.145);
                master.gain.exponentialRampToValueAtTime(0.0001, now + 0.31);
                osc.start(now); lfo.start(now);
                osc.stop(now + 0.33); lfo.stop(now + 0.33);
            } else {
                // Flinkes Surren nach oben
                osc.frequency.setValueAtTime(275, now);
                osc.frequency.exponentialRampToValueAtTime(175, now + 0.13);
                osc.frequency.exponentialRampToValueAtTime(235, now + 0.25);
                lfo.frequency.value = 50;
                lfoGain.gain.value = 30;
                bp.frequency.value = 1020;
                master.gain.setValueAtTime(0.0001, now);
                master.gain.linearRampToValueAtTime(0.085, now + 0.035);
                master.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);
                osc.start(now); lfo.start(now);
                osc.stop(now + 0.29); lfo.stop(now + 0.29);
            }
        } catch (_) {}
    }

    playYum() {
        const ctx = this.ensureResumed();
        if (!ctx) return;
        const v = this.pickVariation('yum', 3);
        const now = ctx.currentTime + 0.01;

        try {
            const playPopNote = (startFreq, endFreq, t0, dur, vol = 0.14, type = 'triangle') => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(startFreq, t0);
                osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur * 0.8);
                g.gain.setValueAtTime(0.0001, t0);
                g.gain.linearRampToValueAtTime(vol, t0 + 0.02);
                g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
                osc.connect(g);
                g.connect(ctx.destination);
                osc.start(t0);
                osc.stop(t0 + dur + 0.02);
            };

            if (v === 0) {
                // Schnapp + "Mhm-Yum!"
                playPopNote(210, 520, now, 0.10, 0.13, 'sine');
                playPopNote(523, 659, now + 0.09, 0.14, 0.14, 'triangle');
                playPopNote(659, 784, now + 0.19, 0.17, 0.12, 'sine');
            } else if (v === 1) {
                // Verspieltes "Schmatz-Yum!"
                playPopNote(280, 440, now, 0.09, 0.13, 'triangle');
                playPopNote(440, 660, now + 0.08, 0.12, 0.14, 'triangle');
                playPopNote(880, 988, now + 0.18, 0.16, 0.11, 'sine');
            } else {
                // Blubberndes Schlucken "Gluck-Yum!"
                playPopNote(190, 640, now, 0.11, 0.14, 'sine');
                playPopNote(587, 880, now + 0.11, 0.18, 0.13, 'triangle');
            }
        } catch (_) {}
    }

    playCheekyLaugh() {
        const ctx = this.ensureResumed();
        if (!ctx) return;
        const v = this.pickVariation('laugh', 3);
        const now = ctx.currentTime + 0.01;

        try {
            const pip = (fStart, fEnd, t0, dur, vol = 0.11) => {
                const osc = ctx.createOscillator();
                const bp = ctx.createBiquadFilter();
                const g = ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(fStart, t0);
                osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur * 0.85);
                bp.type = 'bandpass';
                bp.frequency.value = 1750;
                bp.Q.value = 2.4;
                g.gain.setValueAtTime(0.0001, t0);
                g.gain.linearRampToValueAtTime(vol, t0 + 0.014);
                g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
                osc.connect(bp);
                bp.connect(g);
                g.connect(ctx.destination);
                osc.start(t0);
                osc.stop(t0 + dur + 0.02);
            };

            if (v === 0) {
                // "Hi-hi-hi-hiii!"
                pip(620, 740, now, 0.075);
                pip(650, 780, now + 0.085, 0.075);
                pip(680, 820, now + 0.17, 0.075);
                pip(720, 960, now + 0.255, 0.15, 0.12);
            } else if (v === 1) {
                // Freches "Nä-nä-nä-näää!"
                pip(784, 740, now, 0.08);
                pip(659, 620, now + 0.09, 0.08);
                pip(698, 740, now + 0.18, 0.08);
                pip(587, 523, now + 0.27, 0.18, 0.12);
            } else {
                // Flinkes Kichern
                pip(660, 780, now, 0.065);
                pip(720, 860, now + 0.07, 0.065);
                pip(680, 800, now + 0.14, 0.065);
                pip(760, 920, now + 0.21, 0.065);
                pip(840, 1020, now + 0.28, 0.14, 0.12);
            }
        } catch (_) {}
    }

    playBelch() {
        const ctx = this.ensureResumed();
        if (!ctx) return;
        const v = this.pickVariation('belch', 3);
        const now = ctx.currentTime + 0.02;

        try {
            const triggerBurpSegment = (t0, dur, fStart, fEnd, formantStart, formantEnd) => {
                const osc = ctx.createOscillator();
                const sub = ctx.createOscillator();
                const wob = ctx.createOscillator();
                const wobGain = ctx.createGain();
                const formant = ctx.createBiquadFilter();
                const g = ctx.createGain();

                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(fStart, t0);
                osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur);

                sub.type = 'square';
                sub.frequency.setValueAtTime(fStart * 0.52, t0);
                sub.frequency.exponentialRampToValueAtTime(fEnd * 0.5, t0 + dur);

                wob.type = 'sine';
                wob.frequency.value = 26;
                wobGain.gain.value = 11;
                wob.connect(wobGain);
                wobGain.connect(osc.frequency);

                formant.type = 'bandpass';
                formant.Q.value = 2.6;
                formant.frequency.setValueAtTime(formantStart, t0);
                formant.frequency.linearRampToValueAtTime(formantEnd, t0 + dur * 0.7);

                g.gain.setValueAtTime(0.0001, t0);
                g.gain.linearRampToValueAtTime(0.16, t0 + 0.045);
                g.gain.setValueAtTime(0.14, t0 + dur * 0.65);
                g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

                osc.connect(formant);
                sub.connect(formant);
                formant.connect(g);
                g.connect(ctx.destination);

                osc.start(t0); sub.start(t0); wob.start(t0);
                osc.stop(t0 + dur + 0.03); sub.stop(t0 + dur + 0.03); wob.stop(t0 + dur + 0.03);
            };

            if (v === 0) {
                triggerBurpSegment(now, 0.58, 94, 64, 320, 150);
            } else if (v === 1) {
                triggerBurpSegment(now, 0.22, 102, 82, 340, 210);
                triggerBurpSegment(now + 0.27, 0.45, 88, 58, 290, 140);
            } else {
                triggerBurpSegment(now, 0.65, 82, 54, 280, 175);
            }
        } catch (_) {}
    }

    playFailCartoon() {
        const ctx = this.ensureResumed();
        if (!ctx) return;
        const v = this.pickVariation('fail', 3);
        const now = ctx.currentTime + 0.02;

        try {
            const brassNote = (fStart, fEnd, t0, dur, vol = 0.13) => {
                const osc = ctx.createOscillator();
                const lp = ctx.createBiquadFilter();
                const g = ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(fStart, t0);
                osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur * 0.9);
                lp.type = 'lowpass';
                lp.frequency.setValueAtTime(880, t0);
                lp.frequency.linearRampToValueAtTime(420, t0 + dur);
                g.gain.setValueAtTime(0.0001, t0);
                g.gain.linearRampToValueAtTime(vol, t0 + 0.03);
                g.gain.setValueAtTime(vol * 0.85, t0 + dur * 0.72);
                g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
                osc.connect(lp);
                lp.connect(g);
                g.connect(ctx.destination);
                osc.start(t0);
                osc.stop(t0 + dur + 0.03);
            };

            if (v === 0) {
                // Klassisches "Wah-wah-wah-waaaah!"
                brassNote(293.66, 288, now, 0.24);
                brassNote(277.18, 271, now + 0.26, 0.24);
                brassNote(261.63, 256, now + 0.52, 0.24);
                brassNote(246.94, 196, now + 0.78, 0.56, 0.14);
            } else if (v === 1) {
                // Hängende Cartoon-Posaune
                brassNote(220, 214, now, 0.22);
                brassNote(207.65, 202, now + 0.24, 0.22);
                brassNote(196, 190, now + 0.48, 0.22);
                brassNote(185, 130.81, now + 0.72, 0.58, 0.14);
            } else {
                // Trauriges Knurren
                brassNote(329.63, 311.13, now, 0.24);
                brassNote(293.66, 261.63, now + 0.26, 0.24);
                brassNote(246.94, 220, now + 0.52, 0.22);
                brassNote(196, 146.83, now + 0.76, 0.54, 0.14);
            }
        } catch (_) {}
    }
}

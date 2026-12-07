/**
 * bogentaucherGame.js – „🏊‍♂️ Bogen-Taucher“ (bogentaucher)
 * Trocken-humorvolles deutsches Retro-Cartoon-Spiel für lange, saubere Bogenstriche
 * auf den 4 leeren Cello-Saiten (A3, D3, G2, C2).
 */
(function (global) {
    'use strict';

    const OPEN_STRINGS = [
        { name: 'A-Saite (A3)', short: 'A3', midi: 57, color: '#f59e0b' },
        { name: 'D-Saite (D3)', short: 'D3', midi: 50, color: '#3b82f6' },
        { name: 'G-Saite (G2)', short: 'G2', midi: 43, color: '#10b981' },
        { name: 'C-Saite (C2)', short: 'C2', midi: 36, color: '#ec4899' }
    ];

    const DIFFICULTY_CFG = {
        beginner: { label: '🟢 Anfänger', minClarity: 0.58, scratchDrop: 0.25, silenceSec: 0.55 },
        normal: { label: '🟡 Normal', minClarity: 0.72, scratchDrop: 0.42, silenceSec: 0.40 },
        concertmaster: { label: '🔴 Konzertmeister', minClarity: 0.82, scratchDrop: 0.58, silenceSec: 0.32 }
    };

    // 12 vielfältige Retro-Cartoon-Schwimmer (1920er–1950er Badekleidung)
    const SWIMMER_POOL = [
        { id: 'lindemann', name: 'Herr Lindemann', skin: '#f5cfa0', hair: '#4b3621', suit: '#1d4ed8', stripe: '#f8fafc', w: 30, h: 66, hat: 'part', glasses: 'round', mustache: false },
        { id: 'weber', name: 'Frau Dr. Weber', skin: '#f7d5b2', hair: '#9ca3af', suit: '#be185d', stripe: '#fbcfe8', w: 42, h: 58, hat: 'flower_cap', glasses: false, mustache: false },
        { id: 'herbert', name: 'Onkel Herbert', skin: '#f3c69f', hair: '#e5e7eb', suit: '#dc2626', stripe: '#fef3c7', w: 40, h: 50, hat: 'bald_side', glasses: false, mustache: 'white' },
        { id: 'amara', name: 'Fräulein Amara', skin: '#6b3e26', hair: '#111827', suit: '#065f46', stripe: '#a7f3d0', w: 28, h: 66, hat: 'bun', glasses: false, mustache: false },
        { id: 'kofi', name: 'Herr Kofi', skin: '#5a321d', hair: '#111827', suit: '#eab308', stripe: '#111827', w: 40, h: 60, hat: 'short', glasses: false, mustache: 'dark' },
        { id: 'gertrud', name: 'Oma Gertrud', skin: '#f6d6b8', hair: '#d1d5db', suit: '#1e3a8a', stripe: '#93c5fd', w: 28, h: 50, hat: 'goggles_forehead', glasses: false, mustache: false },
        { id: 'tanaka', name: 'Herr Tanaka', skin: '#f2cba0', hair: '#111827', suit: '#7f1d1d', stripe: '#fecaca', w: 30, h: 58, hat: 'part', glasses: 'slim', mustache: false },
        { id: 'mei', name: 'Frau Mei', skin: '#f4d0a8', hair: '#111827', suit: '#b91c1c', stripe: '#f8fafc', w: 26, h: 50, hat: 'bob_cap', glasses: false, mustache: false },
        { id: 'schorsch', name: 'Bademeister Schorsch', skin: '#f1c29b', hair: '#b45309', suit: '#0369a1', stripe: '#f8fafc', w: 44, h: 70, hat: 'whistle', glasses: false, mustache: 'red_beard' },
        { id: 'amina', name: 'Frau Amina', skin: '#8d5524', hair: '#1f2937', suit: '#0d9488', stripe: '#ccfbf1', w: 32, h: 58, hat: 'braid_cap', glasses: false, mustache: false },
        { id: 'lukas', name: 'Jung-Schwimmer Lukas', skin: '#f6d2ad', hair: '#92400e', suit: '#2563eb', stripe: '#fde047', w: 24, h: 46, hat: 'messy', glasses: false, mustache: false },
        { id: 'helga', name: 'Tante Helga', skin: '#f5cfa8', hair: '#6b7280', suit: '#6d28d9', stripe: '#ede9fe', w: 38, h: 64, hat: 'bun', glasses: 'pince', mustache: false }
    ];

    class BogenTaucherGame {
        constructor(canvas, options = {}) {
            this.canvas = canvas;
            this.ctx = canvas.getContext('2d');
            this.audio = options.audio || null;
            this.onEvent = typeof options.onEvent === 'function' ? options.onEvent : null;

            this.compactMobile = false;
            this.isPortrait = false;
            this.width = 1280;
            this.height = 720;

            this.difficulty = 'normal';
            this.touchControlEnabled = false;
            this.running = false;
            this.paused = false;
            this._rafId = null;
            this._lastTs = 0;

            // Runden-Zustand
            this.cast = []; // 4 zufällige Schwimmer
            this.currentIdx = 0;
            this.phase = 'waiting_jump'; // 'waiting_jump' | 'underwater' | 'surfaced' | 'podium'
            this.results = []; // { swimmer, stringInfo, timeSec }

            // Unterwasser-Telemetrie
            this.diveTime = 0;
            this.gluckCount = 0;
            this.gluckBubbleTimer = 0;
            this.gluckCooldown = 0;
            this.silenceTimer = 0;
            this.surfaceTimer = 0;
            this.redness = 0; // 0..1 bei sinkendem Pegel
            this.peakRms = 0.04;
            this.lastSampleTs = 0;
            this.currentSignalOk = false;

            // Siegerehrung
            this.podiumTimer = 0;
            this.flashAlpha = 0;
            this.flashTriggered = false;
            this.confetti = [];

            this._pointerDown = false;
            this._bindPointerEvents();
        }

        setViewportLayout({ compactMobile = false, isPortrait = false } = {}) {
            this.compactMobile = !!compactMobile;
            this.isPortrait = !!isPortrait;
            if (this.compactMobile && this.isPortrait) {
                this.width = 720;
                this.height = 920;
            } else if (this.compactMobile) {
                this.width = 960;
                this.height = 540;
            } else {
                this.width = 1280;
                this.height = 720;
            }
            if (this.canvas) {
                this.canvas.width = this.width;
                this.canvas.height = this.height;
            }
        }

        setPaused(paused) {
            this.paused = !!paused;
            if (!this.paused) this._lastTs = performance.now();
        }

        start({ difficulty = 'normal', touchControl = false } = {}) {
            this.difficulty = DIFFICULTY_CFG[difficulty] ? difficulty : 'normal';
            this.touchControlEnabled = !!touchControl;

            // 4 zufällige Charaktere aus dem 12er-Pool ziehen
            const shuffled = SWIMMER_POOL.slice().sort(() => Math.random() - 0.5);
            this.cast = shuffled.slice(0, 4);
            this.currentIdx = 0;
            this.results = [];
            this._resetSwimmerState();

            this.paused = false;
            this.running = true;
            this._lastTs = performance.now();

            if (this._rafId) cancelAnimationFrame(this._rafId);
            const loop = (ts) => {
                if (!this.running) return;
                const dt = Math.min(0.05, Math.max(0.001, (ts - this._lastTs) / 1000));
                this._lastTs = ts;
                if (!this.paused) this._update(dt);
                this._render();
                this._rafId = requestAnimationFrame(loop);
            };
            this._rafId = requestAnimationFrame(loop);
        }

        stop() {
            this.running = false;
            if (this._rafId) {
                cancelAnimationFrame(this._rafId);
                this._rafId = null;
            }
        }

        _resetSwimmerState() {
            this.phase = 'waiting_jump';
            this.diveTime = 0;
            this.gluckCount = 0;
            this.gluckBubbleTimer = 0;
            this.gluckCooldown = 0;
            this.silenceTimer = 0;
            this.surfaceTimer = 0;
            this.redness = 0;
            this.peakRms = 0.04;
            this.currentSignalOk = false;
        }

        /**
         * Wird von app.js mit der Live-YIN-Tonerkennung aufgerufen.
         */
        onPitchSample(result) {
            if (!this.running || this.paused || this.phase === 'surfaced' || this.phase === 'podium') return;
            const cfg = DIFFICULTY_CFG[this.difficulty] || DIFFICULTY_CFG.normal;
            const target = OPEN_STRINGS[this.currentIdx];

            const freq = result?.freq;
            const midi = result?.midi;
            const cents = result?.cents ?? 0;
            const clarity = result?.clarity ?? 0;
            const rms = result?.rms ?? 0;

            const hasTone = Number.isFinite(freq) && freq > 0 && Number.isFinite(midi);
            const isTargetString = hasTone && Math.abs(midi - target.midi) <= 1 && Math.abs(cents) <= 35;

            if (this.phase === 'waiting_jump') {
                if (isTargetString && clarity >= cfg.minClarity) {
                    this._startDive(rms);
                }
                return;
            }

            if (this.phase === 'underwater') {
                if (!hasTone) {
                    this.currentSignalOk = false;
                    return;
                }
                this.lastSampleTs = performance.now();
                this.silenceTimer = 0;
                this.currentSignalOk = true;

                // Pegel-Tracking für Röte
                if (rms > this.peakRms) this.peakRms = rms;
                const relLevel = this.peakRms > 0 ? Math.min(1, rms / this.peakRms) : 1;
                const targetRed = relLevel < 0.65 ? Math.min(1, (0.65 - relLevel) * 2.2) : 0;
                this.redness += (targetRed - this.redness) * 0.15;

                // Kratzen / Bogenhüpfer: Confidence < 0.75 (bzw. cfg.minClarity)
                if ((clarity < cfg.minClarity || !isTargetString) && this.gluckCooldown <= 0) {
                    this._triggerGluck();
                }
            }
        }

        _startDive(initialRms = 0.05) {
            this.phase = 'underwater';
            this.diveTime = 0;
            this.silenceTimer = 0;
            this.peakRms = Math.max(0.03, initialRms);
            this.lastSampleTs = performance.now();
            if (this.audio) this.audio.playSplash();
            if (this.onEvent) this.onEvent('dive');
        }

        _triggerGluck() {
            this.gluckCount += 1;
            this.gluckBubbleTimer = 1.1;
            this.gluckCooldown = 0.75;
            if (this.audio) this.audio.playGluck();
            if (this.onEvent) this.onEvent('gluck');

            if (this.gluckCount >= 3) {
                this._finishDive();
            }
        }

        _finishDive() {
            this.phase = 'surfaced';
            this.surfaceTimer = 2.0;
            this.results.push({
                swimmer: this.cast[this.currentIdx],
                stringInfo: OPEN_STRINGS[this.currentIdx],
                timeSec: Math.round(this.diveTime * 10) / 10
            });
            if (this.audio) this.audio.playSurface();
        }

        _update(dt) {
            if (this.phase === 'underwater') {
                this.diveTime += dt;
                if (this.gluckBubbleTimer > 0) this.gluckBubbleTimer = Math.max(0, this.gluckBubbleTimer - dt);
                if (this.gluckCooldown > 0) this.gluckCooldown = Math.max(0, this.gluckCooldown - dt);

                const cfg = DIFFICULTY_CFG[this.difficulty] || DIFFICULTY_CFG.normal;
                if (!this.currentSignalOk && !this._pointerDown) {
                    this.silenceTimer += dt;
                    if (this.silenceTimer >= cfg.silenceSec) {
                        this._finishDive();
                    }
                }
            } else if (this.phase === 'surfaced') {
                this.surfaceTimer -= dt;
                if (this.surfaceTimer <= 0) {
                    this.currentIdx += 1;
                    if (this.currentIdx >= 4) {
                        this._startPodium();
                    } else {
                        this._resetSwimmerState();
                    }
                }
            } else if (this.phase === 'podium') {
                this.podiumTimer += dt;
                if (this.podiumTimer >= 0.9 && !this.flashTriggered) {
                    this.flashTriggered = true;
                    this.flashAlpha = 0.95;
                    if (this.audio) this.audio.playCameraFlashAndApplause();
                    if (this.onEvent) this.onEvent('podium');
                }
                if (this.flashAlpha > 0) {
                    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.2);
                }
                for (const c of this.confetti) {
                    c.y += c.vy * dt;
                    c.x += Math.sin(this.podiumTimer * 3 + c.phase) * 24 * dt;
                    if (c.y > this.height) c.y = -10;
                }
            }
        }

        _startPodium() {
            this.phase = 'podium';
            this.podiumTimer = 0;
            this.flashAlpha = 0;
            this.flashTriggered = false;
            this.results.sort((a, b) => b.timeSec - a.timeSec);
            this.confetti = Array.from({ length: 42 }, () => ({
                x: Math.random() * this.width,
                y: Math.random() * this.height * 0.6,
                vy: 55 + Math.random() * 80,
                color: ['#f59e0b', '#3b82f6', '#10b981', '#ec4899', '#fde047'][Math.floor(Math.random() * 5)],
                phase: Math.random() * Math.PI * 2
            }));
        }

        _render() {
            const ctx = this.ctx;
            const w = this.width;
            const h = this.height;
            ctx.clearRect(0, 0, w, h);

            if (this.phase === 'podium') {
                this._renderPodium(ctx, w, h);
                return;
            }

            // Retro-Himmel & Hallenbad-Wand
            ctx.fillStyle = '#fef3c7';
            ctx.fillRect(0, 0, w, h * 0.36);

            // Wasser (Seitenansicht)
            const waterY = Math.floor(h * 0.36);
            const waterGrad = ctx.createLinearGradient(0, waterY, 0, h);
            waterGrad.addColorStop(0, '#38bdf8');
            waterGrad.addColorStop(1, '#0369a1');
            ctx.fillStyle = waterGrad;
            ctx.fillRect(0, waterY, w, h - waterY);

            // Beckenrand links
            ctx.fillStyle = '#d6d3d1';
            ctx.strokeStyle = '#1c1917';
            ctx.lineWidth = 3;
            ctx.fillRect(0, waterY - 14, Math.floor(w * 0.18), 22);
            ctx.strokeRect(0, waterY - 14, Math.floor(w * 0.18), 22);

            const swimmer = this.cast[this.currentIdx] || SWIMMER_POOL[0];
            const target = OPEN_STRINGS[this.currentIdx] || OPEN_STRINGS[0];

            // Schwimmer-Position
            let sx = w * 0.11;
            let sy = waterY - 14;
            if (this.phase === 'underwater') {
                sx = w * 0.5;
                sy = waterY + (h - waterY) * 0.45 + Math.sin(this.diveTime * 2.5) * 6;
            } else if (this.phase === 'surfaced') {
                sx = w * 0.5;
                sy = waterY + 12;
            }

            this._drawRetroSwimmer(ctx, sx, sy, swimmer, {
                underwater: this.phase === 'underwater',
                redness: this.redness
            });

            // „Gluck!“ Blase
            if (this.gluckBubbleTimer > 0) {
                this._drawCartoonBubble(ctx, sx + 48, sy - 58, 'Gluck!');
            }

            // Zeit-Tafel beim Auftauchen
            if (this.phase === 'surfaced') {
                const lastRes = this.results[this.results.length - 1];
                const tStr = lastRes ? `${lastRes.timeSec.toFixed(1)} s` : '0.0 s';
                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 3;
                ctx.fillRect(sx + 34, sy - 76, 86, 40);
                ctx.strokeRect(sx + 34, sy - 76, 86, 40);
                ctx.fillStyle = '#0f172a';
                ctx.font = '900 18px "Segoe UI", sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(tStr, sx + 77, sy - 56);
            }

            // HUD oben
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            ctx.fillRect(0, 0, w, 58);
            ctx.fillStyle = target.color;
            ctx.font = `900 ${this.compactMobile ? 15 : 19}px "Segoe UI", sans-serif`;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(`🎻 ${target.name} · ${swimmer.name}`, 20, 29);

            ctx.textAlign = 'right';
            ctx.fillStyle = '#f8fafc';
            const statusTxt = this.phase === 'waiting_jump'
                ? `Spiele ${target.short} zum Sprung!`
                : `⏱ ${this.diveTime.toFixed(1)} s  |  💧 ${this.gluckCount}/3`;
            ctx.fillText(statusTxt, w - 20, 29);
        }

        _drawRetroSwimmer(ctx, x, y, s, { underwater = false, redness = 0 } = {}) {
            ctx.save();
            ctx.strokeStyle = '#111827';
            ctx.lineWidth = 2.5;

            // Körper / Badeanzug (hochgeschlossen 1920er-1950er)
            ctx.fillStyle = s.suit;
            ctx.beginPath();
            ctx.roundRect(x - s.w / 2, y - s.h + 18, s.w, s.h - 18, 8);
            ctx.fill();
            ctx.stroke();

            // Streifen
            ctx.fillStyle = s.stripe;
            ctx.fillRect(x - s.w / 2 + 3, y - s.h * 0.52, s.w - 6, 7);

            // Kopf (läuft bei sinkendem Pegel röter an)
            const r = Math.min(255, Math.round(240 + redness * 15));
            ctx.fillStyle = redness > 0.15 ? `rgb(${r}, ${Math.round(180 - redness * 95)}, ${Math.round(150 - redness * 95)})` : s.skin;
            ctx.beginPath();
            ctx.arc(x, y - s.h + 4, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Knollennase
            ctx.fillStyle = s.skin;
            ctx.beginPath();
            ctx.arc(x + 12, y - s.h + 5, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Stoische Augen
            ctx.fillStyle = '#111827';
            ctx.beginPath();
            ctx.arc(x + 4, y - s.h + 1, 2, 0, Math.PI * 2);
            ctx.fill();

            // Aufgeblasene Backen unter Wasser
            if (underwater) {
                ctx.fillStyle = 'rgba(255,255,255,0.45)';
                ctx.beginPath();
                ctx.arc(x + 2, y - s.h + 9, 5, 0, Math.PI * 2);
                ctx.fill();
            }

            // Badekappe / Haare
            ctx.fillStyle = s.hair;
            ctx.beginPath();
            ctx.arc(x - 1, y - s.h - 4, 14, Math.PI, 0);
            ctx.fill();
            ctx.stroke();

            ctx.restore();
        }

        _drawCartoonBubble(ctx, x, y, text) {
            ctx.save();
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(x - 42, y - 16, 84, 32, 12);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#0f172a';
            ctx.font = '900 15px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, x, y);
            ctx.restore();
        }

        _renderPodium(ctx, w, h) {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(0, 0, w, h);

            // Konfetti
            for (const c of this.confetti) {
                ctx.fillStyle = c.color;
                ctx.fillRect(c.x, c.y, 8, 8);
            }

            ctx.fillStyle = '#fde047';
            ctx.font = `900 ${this.compactMobile ? 22 : 30}px "Segoe UI", sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText('🏆 Bogen-Taucher Siegerehrung!', w / 2, 54);

            // 3er-Treppchen (Platz 2, 1, 3)
            const order = [1, 0, 2];
            const heights = [110, 155, 85];
            const medals = ['🥈', '🥇', '🥉'];
            const baseY = h - 70;
            const stepW = this.compactMobile ? 120 : 170;
            const startX = w * 0.42 - stepW * 1.5;

            order.forEach((rankIdx, slot) => {
                const res = this.results[rankIdx];
                if (!res) return;
                const px = startX + slot * stepW;
                const ph = heights[slot];
                ctx.fillStyle = '#475569';
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 3;
                ctx.fillRect(px + 6, baseY - ph, stepW - 12, ph);
                ctx.strokeRect(px + 6, baseY - ph, stepW - 12, ph);

                this._drawRetroSwimmer(ctx, px + stepW / 2, baseY - ph, res.swimmer, {});

                ctx.fillStyle = '#ffffff';
                ctx.font = '800 16px "Segoe UI", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`${medals[slot]} ${res.timeSec.toFixed(1)}s`, px + stepW / 2, baseY - ph + 28);
                ctx.font = '700 13px "Segoe UI", sans-serif';
                ctx.fillText(res.stringInfo.short, px + stepW / 2, baseY - ph + 50);
            });

            // Platz 4 als Fotograf am Holz-Fotoapparat
            const fourth = this.results[3];
            if (fourth) {
                const fx = w * 0.82;
                this._drawRetroSwimmer(ctx, fx + 26, baseY, fourth.swimmer, {});
                // Dreibein-Stativ & Holzkamera
                ctx.strokeStyle = '#92400e';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.moveTo(fx - 20, baseY - 46);
                ctx.lineTo(fx - 34, baseY);
                ctx.moveTo(fx - 20, baseY - 46);
                ctx.lineTo(fx - 6, baseY);
                ctx.stroke();
                ctx.fillStyle = '#78350f';
                ctx.fillRect(fx - 36, baseY - 68, 32, 24);
                ctx.fillStyle = '#111827';
                ctx.fillRect(fx - 6, baseY - 64, 16, 18); // schwarzes Tuch
            }

            if (this.flashAlpha > 0) {
                ctx.fillStyle = `rgba(255, 255, 255, ${this.flashAlpha})`;
                ctx.fillRect(0, 0, w, h);
            }
        }

        _bindPointerEvents() {
            if (!this.canvas) return;
            this.canvas.addEventListener('pointerdown', () => {
                if (!this.running || this.paused || !this.touchControlEnabled) return;
                this._pointerDown = true;
                if (this.phase === 'waiting_jump') {
                    this._startDive(0.05);
                } else if (this.phase === 'underwater') {
                    this.currentSignalOk = true;
                    this.silenceTimer = 0;
                }
            });
            window.addEventListener('pointerup', () => {
                this._pointerDown = false;
                if (this.touchControlEnabled && this.phase === 'underwater') {
                    this.currentSignalOk = false;
                }
            });
        }

        static renderPreview(canvas) {
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            const w = canvas.width;
            const h = canvas.height;
            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = '#fef3c7';
            ctx.fillRect(0, 0, w, h * 0.4);
            ctx.fillStyle = '#0284c7';
            ctx.fillRect(0, h * 0.4, w, h * 0.6);
            ctx.fillStyle = '#0f172a';
            ctx.font = '800 17px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🏊‍♂️ 12 Retro-Cartoon-Schwimmer · A · D · G · C', w / 2, h * 0.24);
            ctx.fillStyle = '#ffffff';
            ctx.font = '700 14px "Segoe UI", sans-serif';
            ctx.fillText('Halte den Bogen ruhig & sauber unter Wasser!', w / 2, h * 0.72);
        }
    }

    global.BogenTaucherGame = BogenTaucherGame;
})(window);

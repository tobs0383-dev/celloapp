/**
 * katzenparadeGame.js – „🐱 Katzen-Parade“ (katzenparade)
 * Retro-Comic-Spiel für sauberes Aufsetzen, Liegenlassen und rückwärts Abheben
 * der Greiffinger in der 1. Lage (ohne Leersaite) auf iPad / PC Querformat.
 */
(function (global) {
    'use strict';

    // 4 Saiten ohne Leersaite (Finger 1..4) + symmetrische Wegpunkte [L, P1, P2, P3, R]
    const STRING_LEVELS = [
        {
            id: 'A',
            name: 'A-Saite (Dach & Baumkrone)',
            color: '#f59e0b',
            notes: [
                { finger: 1, midi: 59, label: 'H3' },
                { finger: 2, midi: 60, label: 'C4' },
                { finger: 3, midi: 61, label: 'C#4' },
                { finger: 4, midi: 62, label: 'D4' }
            ],
            waypoints: [
                { x: 165, y: 155 },
                { x: 410, y: 125 },
                { x: 640, y: 110 },
                { x: 870, y: 125 },
                { x: 1115, y: 155 }
            ]
        },
        {
            id: 'D',
            name: 'D-Saite (Balkon-Ebene)',
            color: '#3b82f6',
            notes: [
                { finger: 1, midi: 52, label: 'E3' },
                { finger: 2, midi: 53, label: 'F3' },
                { finger: 3, midi: 54, label: 'F#3' },
                { finger: 4, midi: 55, label: 'G3' }
            ],
            waypoints: [
                { x: 165, y: 310 },
                { x: 400, y: 295 },
                { x: 640, y: 280 },
                { x: 880, y: 295 },
                { x: 1115, y: 310 }
            ]
        },
        {
            id: 'G',
            name: 'G-Saite (Schuppen-Ebene)',
            color: '#10b981',
            notes: [
                { finger: 1, midi: 45, label: 'A2' },
                { finger: 2, midi: 46, label: 'B2' },
                { finger: 3, midi: 47, label: 'H2' },
                { finger: 4, midi: 48, label: 'C3' }
            ],
            waypoints: [
                { x: 165, y: 465 },
                { x: 400, y: 450 },
                { x: 640, y: 435 },
                { x: 880, y: 455 },
                { x: 1115, y: 465 }
            ]
        },
        {
            id: 'C',
            name: 'C-Saite (Hofboden)',
            color: '#ec4899',
            notes: [
                { finger: 1, midi: 38, label: 'D2' },
                { finger: 2, midi: 39, label: 'Es2' },
                { finger: 3, midi: 40, label: 'E2' },
                { finger: 4, midi: 41, label: 'F2' }
            ],
            waypoints: [
                { x: 165, y: 625 },
                { x: 400, y: 615 },
                { x: 640, y: 610 },
                { x: 880, y: 615 },
                { x: 1115, y: 625 }
            ]
        }
    ];

    const DIFFICULTY_STEPS = {
        easy: [0, 2],       // 2 Katzenmütter: Finger 1 -> 3
        medium: [0, 2, 3],  // 3 Katzenmütter: Finger 1 -> 3 -> 4
        pro: [0, 1, 2, 3]   // 4 Katzenmütter: Finger 1 -> 2 -> 3 -> 4
    };

    const CAT_COLORS = ['#f97316', '#64748b', '#eab308', '#334155'];

    function midiToFreq(midi) {
        return 440 * Math.pow(2, (midi - 69) / 12);
    }

    class KatzenParadeGame {
        constructor(canvas, options = {}) {
            this.canvas = canvas;
            this.ctx = canvas.getContext('2d');
            this.audio = options.audio || null;
            this.onEvent = typeof options.onEvent === 'function' ? options.onEvent : null;

            this.width = 1280;
            this.height = 720;
            this.difficulty = 'medium';
            this.startString = 'all'; // 'all' | 'A' | 'D' | 'G' | 'C'
            this.touchControlEnabled = false;

            this.running = false;
            this.paused = false;
            this._rafId = null;
            this._lastTs = 0;

            this.score = 0;
            this.stringIdx = 0;
            this.direction = 1; // 1 = L->R, -1 = R->L
            this.phase = 'pickup'; // 'pickup' | 'crossing' | 'dropoff' | 'opinion'
            this.stepIdx = 0;
            this.heldCount = 0;
            this.crossProgress = 0;
            this.opinionTimer = 0;
            this.meowTimer = 0;
            this.holdToneTimer = 0;

            this._bindPointerEvents();
        }

        setPaused(paused) {
            this.paused = !!paused;
            if (!this.paused) this._lastTs = performance.now();
        }

        start({ difficulty = 'medium', startString = 'all', touchControl = false } = {}) {
            this.difficulty = DIFFICULTY_STEPS[difficulty] ? difficulty : 'medium';
            this.startString = startString || 'all';
            this.touchControlEnabled = !!touchControl;

            this.score = 0;
            this.direction = 1;
            this._pickInitialString();
            this._startRound();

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

        _pickInitialString() {
            if (this.startString !== 'all') {
                const idx = STRING_LEVELS.findIndex((s) => s.id === this.startString);
                this.stringIdx = idx >= 0 ? idx : 0;
            } else {
                this.stringIdx = Math.floor(Math.random() * STRING_LEVELS.length);
            }
        }

        _startRound() {
            this.phase = 'pickup';
            this.stepIdx = 0;
            this.heldCount = 0;
            this.crossProgress = 0;
            this.meowTimer = 0.35;
            this.holdToneTimer = 0;
        }

        _getActiveIndices() {
            return DIFFICULTY_STEPS[this.difficulty] || DIFFICULTY_STEPS.medium;
        }

        _getTargetNote() {
            const indices = this._getActiveIndices();
            const level = STRING_LEVELS[this.stringIdx];
            if (this.phase === 'pickup') {
                return level.notes[indices[this.stepIdx]];
            }
            if (this.phase === 'dropoff') {
                const revIdx = indices.length - 1 - this.stepIdx;
                return level.notes[indices[revIdx]];
            }
            return null;
        }

        onPitchSample(result) {
            if (!this.running || this.paused) return;
            if (this.phase !== 'pickup' && this.phase !== 'dropoff') return;
            const target = this._getTargetNote();
            if (!target) return;

            const freq = result?.freq;
            const midi = result?.midi;
            const cents = result?.cents ?? 0;
            const clarity = result?.clarity ?? 0;

            if (Number.isFinite(freq) && freq > 0 && Number.isFinite(midi) && midi === target.midi && Math.abs(cents) <= 22 && clarity >= 0.7) {
                this.holdToneTimer += 0.018;
                if (this.holdToneTimer >= 0.16) {
                    this.holdToneTimer = 0;
                    this._advanceStep();
                }
            } else {
                this.holdToneTimer = Math.max(0, this.holdToneTimer - 0.01);
            }
        }

        _advanceStep() {
            const indices = this._getActiveIndices();
            if (this.phase === 'pickup') {
                this.heldCount += 1;
                this.stepIdx += 1;
                if (this.audio) this.audio.playPickup();
                if (this.onEvent) this.onEvent('pickup');

                if (this.stepIdx >= indices.length) {
                    this.phase = 'crossing';
                    this.crossProgress = 0;
                } else {
                    this.meowTimer = 0.6;
                }
            } else if (this.phase === 'dropoff') {
                this.heldCount = Math.max(0, this.heldCount - 1);
                this.stepIdx += 1;
                if (this.audio) this.audio.playDrop();
                if (this.onEvent) this.onEvent('dropoff');

                if (this.stepIdx >= indices.length) {
                    this.score += 1;
                    this._finishRound();
                } else {
                    this.meowTimer = 0.6;
                }
            }
        }

        _finishRound() {
            // 25% Meinungswechsel, 75% Saitenwechsel
            if (Math.random() < 0.25) {
                this.phase = 'opinion';
                this.opinionTimer = 1.1;
                this.direction *= -1;
                if (this.audio) this.audio.playOpinionChange();
                if (this.onEvent) this.onEvent('opinion');
            } else {
                this.direction *= -1;
                if (this.startString === 'all') {
                    let next;
                    do {
                        next = Math.floor(Math.random() * STRING_LEVELS.length);
                    } while (next === this.stringIdx);
                    this.stringIdx = next;
                }
                this._startRound();
            }
        }

        _update(dt) {
            if (this.phase === 'pickup' || this.phase === 'dropoff') {
                this.meowTimer -= dt;
                if (this.meowTimer <= 0) {
                    this.meowTimer = 3.0;
                    const target = this._getTargetNote();
                    if (target && this.audio) {
                        this.audio.playMeow(midiToFreq(target.midi));
                    }
                }
            } else if (this.phase === 'crossing') {
                this.crossProgress += dt * 0.55;
                if (this.crossProgress >= 1) {
                    this.crossProgress = 1;
                    this.phase = 'dropoff';
                    this.stepIdx = 0;
                    this.meowTimer = 0.5;
                }
            } else if (this.phase === 'opinion') {
                this.opinionTimer -= dt;
                if (this.opinionTimer <= 0) {
                    this._startRound();
                }
            }
        }

        _render() {
            const ctx = this.ctx;
            const w = this.width;
            const h = this.height;
            ctx.clearRect(0, 0, w, h);

            // Retro-Comic-Himmel & Hofboden
            ctx.fillStyle = '#bae6fd';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#d6d3d1';
            ctx.fillRect(0, h - 110, w, 110);

            // Linkes & rechtes Haus
            this._drawHouse(ctx, 0, 70, 190, h - 110, '#fca5a5', true);
            this._drawHouse(ctx, w - 190, 70, 190, h - 110, '#fde68a', false);

            // 4 Ebenen-Wege zeichnen
            for (let s = 0; s < STRING_LEVELS.length; s++) {
                const lvl = STRING_LEVELS[s];
                ctx.save();
                ctx.strokeStyle = s === this.stringIdx ? lvl.color : 'rgba(15,23,42,0.22)';
                ctx.lineWidth = s === this.stringIdx ? 5 : 2;
                ctx.setLineDash([10, 8]);
                ctx.beginPath();
                lvl.waypoints.forEach((pt, idx) => {
                    if (idx === 0) ctx.moveTo(pt.x, pt.y);
                    else ctx.lineTo(pt.x, pt.y);
                });
                ctx.stroke();
                ctx.restore();
            }

            // Aktive Katzen-Familie zeichnen
            const level = STRING_LEVELS[this.stringIdx];
            const route = this.direction === 1 ? level.waypoints : level.waypoints.slice().reverse();
            const indices = this._getActiveIndices();

            let basePt = route[0];
            let hopY = 0;
            if (this.phase === 'crossing') {
                const segFloat = this.crossProgress * (route.length - 1);
                const segIdx = Math.min(route.length - 2, Math.floor(segFloat));
                const t = segFloat - segIdx;
                const a = route[segIdx];
                const b = route[segIdx + 1];
                basePt = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
                hopY = -Math.sin(t * Math.PI) * 34;
            } else if (this.phase === 'dropoff') {
                basePt = route[route.length - 1];
            }

            indices.forEach((nIdx, i) => {
                const offset = (i - (indices.length - 1) / 2) * 46;
                const cx = basePt.x + offset;
                const cy = basePt.y + hopY;
                const hasKittenInMouth = i < this.heldCount;
                this._drawCat(ctx, cx, cy, CAT_COLORS[i % CAT_COLORS.length], hasKittenInMouth);
            });

            // Sprechblase für maunzendes Kätzchen
            const target = this._getTargetNote();
            if (target && (this.phase === 'pickup' || this.phase === 'dropoff')) {
                this._drawBubble(ctx, basePt.x, basePt.y - 54, `Miau! (${target.label} · Finger ${target.finger})`);
            } else if (this.phase === 'opinion') {
                this._drawBubble(ctx, basePt.x, basePt.y - 54, '❓! Meinungswechsel!');
            }

            // HUD oben
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            ctx.fillRect(0, 0, w, 54);
            ctx.fillStyle = level.color;
            ctx.font = '900 18px "Segoe UI", sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(`🐱 ${level.name}`, 20, 27);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#f8fafc';
            ctx.fillText(`🏆 Runden: ${this.score}`, w - 20, 27);
        }

        _drawHouse(ctx, x, y, w, h, color, isLeft) {
            ctx.fillStyle = color;
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            ctx.fillRect(x, y, w, h);
            ctx.strokeRect(x, y, w, h);

            // 4 Ein-/Ausgänge passend zu den 4 Saiten-Ebenen
            const doorX = isLeft ? x + w - 42 : x + 10;
            STRING_LEVELS.forEach((lvl) => {
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(doorX, lvl.waypoints[0].y - 34, 32, 42);
                ctx.strokeRect(doorX, lvl.waypoints[0].y - 34, 32, 42);
            });
        }

        _drawCat(ctx, x, y, color, hasKitten) {
            ctx.save();
            ctx.fillStyle = color;
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.5;
            // Körper
            ctx.beginPath();
            ctx.ellipse(x, y, 16, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Kopf
            ctx.beginPath();
            ctx.arc(x + 10, y - 12, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Kätzchen im Maul
            if (hasKitten) {
                ctx.fillStyle = '#fef08a';
                ctx.beginPath();
                ctx.arc(x + 21, y - 8, 6, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
            ctx.restore();
        }

        _drawBubble(ctx, x, y, text) {
            ctx.save();
            ctx.font = '900 15px "Segoe UI", sans-serif';
            const tw = ctx.measureText(text).width;
            const bw = Math.max(90, tw + 24);
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(x - bw / 2, y - 16, bw, 32, 12);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#0f172a';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, x, y);
            ctx.restore();
        }

        _bindPointerEvents() {
            if (!this.canvas) return;
            this.canvas.addEventListener('pointerdown', () => {
                if (!this.running || this.paused || !this.touchControlEnabled) return;
                if (this.phase === 'pickup' || this.phase === 'dropoff') {
                    this._advanceStep();
                }
            });
        }

        static renderPreview(canvas) {
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            const w = canvas.width;
            const h = canvas.height;
            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = '#bae6fd';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#0f172a';
            ctx.font = '800 17px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🐱 Katzen-Parade · Finger-Liegenlassen', w / 2, h * 0.36);
            ctx.font = '700 14px "Segoe UI", sans-serif';
            ctx.fillText('Aufheben (1→4) · Hof-Überquerung · Absetzen (4→1)', w / 2, h * 0.66);
        }
    }

    global.KatzenParadeGame = KatzenParadeGame;
})(window);

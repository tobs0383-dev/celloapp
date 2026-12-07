/**
 * katzenparadeGame.js – „🐱 Katzen-Parade“ (katzenparade)
 * Retro-Comic-Spiel für sauberes Aufsetzen, Liegenlassen und rückwärts Abheben
 * der Greiffinger in der 1. Lage (ohne Leersaite) auf iPad / PC Querformat.
 *
 * Nutzt assets/katzen_hof_bg.jpg (Hintergrund) und assets/katzen_sprites.jpg
 * (per Flood-Fill freigestellt + Connected-Components Offscreen-Sprites).
 */
(function (global) {
    'use strict';

    // 4 Saiten ohne Leersaite (Finger 1..4) ausgerichtet an den 3 Wäscheleinen + Hofpflaster
    const STRING_LEVELS = [
        {
            id: 'A',
            name: 'A-Saite (Obere Wäscheleine)',
            color: '#f59e0b',
            notes: [
                { finger: 1, midi: 59, label: 'H3' },
                { finger: 2, midi: 60, label: 'C4' },
                { finger: 3, midi: 61, label: 'C#4' },
                { finger: 4, midi: 62, label: 'D4' }
            ],
            waypoints: [
                { x: 215, y: 84 },
                { x: 420, y: 108 },
                { x: 640, y: 120 },
                { x: 860, y: 108 },
                { x: 1045, y: 84 }
            ]
        },
        {
            id: 'D',
            name: 'D-Saite (Mittlere Wäscheleine)',
            color: '#3b82f6',
            notes: [
                { finger: 1, midi: 52, label: 'E3' },
                { finger: 2, midi: 53, label: 'F3' },
                { finger: 3, midi: 54, label: 'F#3' },
                { finger: 4, midi: 55, label: 'G3' }
            ],
            waypoints: [
                { x: 265, y: 242 },
                { x: 450, y: 268 },
                { x: 640, y: 280 },
                { x: 830, y: 268 },
                { x: 1005, y: 242 }
            ]
        },
        {
            id: 'G',
            name: 'G-Saite (Untere Wäscheleine)',
            color: '#10b981',
            notes: [
                { finger: 1, midi: 45, label: 'A2' },
                { finger: 2, midi: 46, label: 'B2' },
                { finger: 3, midi: 47, label: 'H2' },
                { finger: 4, midi: 48, label: 'C3' }
            ],
            waypoints: [
                { x: 215, y: 372 },
                { x: 420, y: 396 },
                { x: 640, y: 408 },
                { x: 860, y: 396 },
                { x: 1045, y: 372 }
            ]
        },
        {
            id: 'C',
            name: 'C-Saite (Hofpflaster)',
            color: '#ec4899',
            notes: [
                { finger: 1, midi: 38, label: 'D2' },
                { finger: 2, midi: 39, label: 'Es2' },
                { finger: 3, midi: 40, label: 'E2' },
                { finger: 4, midi: 41, label: 'F2' }
            ],
            waypoints: [
                { x: 270, y: 638 },
                { x: 455, y: 644 },
                { x: 640, y: 646 },
                { x: 825, y: 644 },
                { x: 1010, y: 638 }
            ]
        }
    ];

    const DIFFICULTY_STEPS = {
        easy: [0, 2],       // 2 Katzenmütter: Finger 1 -> 3
        medium: [0, 2, 3],  // 3 Katzenmütter: Finger 1 -> 3 -> 4
        pro: [0, 1, 2, 3]   // 4 Katzenmütter: Finger 1 -> 2 -> 3 -> 4
    };

    function midiToFreq(midi) {
        return 440 * Math.pow(2, (midi - 69) / 12);
    }

    /**
     * Lädt assets/katzen_sprites.jpg einmalig, stellt den Hintergrund per Flood-Fill
     * frei (schützt weißes Fell!), entfernt die durchgehende Seil-Linie in Reihe 3
     * und extrahiert alle Einzel-Sprites per Connected Components.
     */
    const SpriteSheetCache = {
        loaded: false,
        loading: false,
        sittingMoms: [],  // 4: rot, grau, schwarz, dreifarbig
        kittens: [],      // 5: rot, grau, schwarz, dreifarbig sitzend, dreifarbig maunzend
        walkingMoms: [],  // 4: laufend mit Kätzchen im Maul
        jumpingMoms: [],  // 4: springend/balancierend mit Kätzchen im Maul
        bgImage: null,

        ensureLoaded() {
            if (this.loaded || this.loading) return;
            this.loading = true;

            const bg = new Image();
            bg.onload = () => { this.bgImage = bg; };
            bg.src = 'assets/katzen_hof_bg.jpg';

            const img = new Image();
            img.onload = () => {
                try {
                    this._processSpriteSheet(img);
                    this.loaded = true;
                } catch (err) {
                    console.warn('Katzen-Spritesheet Verarbeitung fehlgeschlagen:', err);
                }
            };
            img.src = 'assets/katzen_sprites.jpg';
        },

        _processSpriteSheet(img) {
            const w = img.naturalWidth || img.width;
            const h = img.naturalHeight || img.height;
            const off = document.createElement('canvas');
            off.width = w;
            off.height = h;
            const octx = off.getContext('2d', { willReadFrequently: true });
            octx.drawImage(img, 0, 0);

            const imgData = octx.getImageData(0, 0, w, h);
            const data = imgData.data;

            // 1. Durchgehende Seil-Linie in der 3. Reihe ganz unten entfernen,
            //    damit die springenden Katzen frei auf den echten Wäscheleinen laufen.
            const ropeCutY = Math.floor(h * 0.916);
            for (let y = ropeCutY; y < h; y++) {
                for (let x = 0; x < w; x++) {
                    const idx = (y * w + x) * 4;
                    data[idx] = 255;
                    data[idx + 1] = 255;
                    data[idx + 2] = 255;
                    data[idx + 3] = 0;
                }
            }

            // 2. Flood-Fill von den Außenrändern & Zwischenräumen (schützt weißes Fell!)
            const visited = new Uint8Array(w * h);
            const stack = [];
            const isBgColor = (pIdx) => {
                const i = pIdx * 4;
                if (data[i + 3] === 0) return true;
                return data[i] > 220 && data[i + 1] > 220 && data[i + 2] > 220;
            };

            const pushSeed = (sx, sy) => {
                const p = sy * w + sx;
                if (!visited[p] && isBgColor(p)) {
                    visited[p] = 1;
                    stack.push(p);
                }
            };

            // Ränder + horizontale Zwischenraum-Linien zwischen den 3 Reihen als Seeds
            for (let x = 0; x < w; x++) {
                pushSeed(x, 0);
                pushSeed(x, h - 1);
                pushSeed(x, Math.floor(h * 0.33));
                pushSeed(x, Math.floor(h * 0.67));
            }
            for (let y = 0; y < h; y++) {
                pushSeed(0, y);
                pushSeed(w - 1, y);
            }

            while (stack.length > 0) {
                const p = stack.pop();
                data[p * 4 + 3] = 0; // Hintergrund transparent setzen
                const x = p % w;
                const y = (p - x) / w;
                if (x > 0) pushSeed(x - 1, y);
                if (x < w - 1) pushSeed(x + 1, y);
                if (y > 0) pushSeed(x, y - 1);
                if (y < h - 1) pushSeed(x, y + 1);
            }

            // 3. Weiche Anti-Aliasing-Kantenglättung an den dunklen Outlines
            for (let y = 1; y < h - 1; y++) {
                for (let x = 1; x < w - 1; x++) {
                    const p = y * w + x;
                    const i = p * 4;
                    if (data[i + 3] === 0) continue;
                    const hasTransparentNeighbor =
                        data[(p - 1) * 4 + 3] === 0 ||
                        data[(p + 1) * 4 + 3] === 0 ||
                        data[(p - w) * 4 + 3] === 0 ||
                        data[(p + w) * 4 + 3] === 0;
                    if (hasTransparentNeighbor && data[i] > 185 && data[i + 1] > 185 && data[i + 2] > 185) {
                        data[i + 3] = Math.round(data[i + 3] * 0.35);
                    }
                }
            }

            octx.putImageData(imgData, 0, 0);

            // 4. Connected-Components-Bounding-Box-Erkennung in 3 Zeilen
            const r1End = Math.floor(h * 0.34);
            const r2End = Math.floor(h * 0.68);

            const row1Boxes = this._extractRowBoxes(data, w, 0, r1End, 18);
            const row2Boxes = this._extractRowBoxes(data, w, r1End, r2End, 24);
            const row3Boxes = this._extractRowBoxes(data, w, r2End, h, 24);

            // Zeile 1: Links 4 sitzende Mütter, rechts 5 Kätzchen
            const row1Sprites = row1Boxes.map((b) => this._cropCanvas(off, b));
            this.sittingMoms = row1Sprites.slice(0, 4);
            this.kittens = row1Sprites.slice(4, 9);
            this.walkingMoms = row2Boxes.slice(0, 4).map((b) => this._cropCanvas(off, b));
            this.jumpingMoms = row3Boxes.slice(0, 4).map((b) => this._cropCanvas(off, b));
        },

        _extractRowBoxes(data, w, yStart, yEnd, minSize) {
            const rowH = yEnd - yStart;
            const seen = new Uint8Array(w * rowH);
            const boxes = [];

            for (let y = yStart; y < yEnd; y++) {
                for (let x = 0; x < w; x++) {
                    const localP = (y - yStart) * w + x;
                    if (seen[localP]) continue;
                    const alpha = data[(y * w + x) * 4 + 3];
                    if (alpha < 20) continue;

                    // BFS für Connected Component
                    let minX = x, maxX = x, minY = y, maxY = y;
                    let count = 0;
                    const q = [localP];
                    seen[localP] = 1;

                    while (q.length > 0) {
                        const cur = q.pop();
                        const cx = cur % w;
                        const cy = yStart + (cur - cx) / w;
                        count++;
                        if (cx < minX) minX = cx;
                        if (cx > maxX) maxX = cx;
                        if (cy < minY) minY = cy;
                        if (cy > maxY) maxY = cy;

                        const neighbors = [
                            cx > 0 ? cur - 1 : -1,
                            cx < w - 1 ? cur + 1 : -1,
                            cy > yStart ? cur - w : -1,
                            cy < yEnd - 1 ? cur + w : -1
                        ];
                        for (const np of neighbors) {
                            if (np >= 0 && !seen[np]) {
                                const nx = np % w;
                                const ny = yStart + (np - nx) / w;
                                if (data[(ny * w + nx) * 4 + 3] >= 20) {
                                    seen[np] = 1;
                                    q.push(np);
                                }
                            }
                        }
                    }

                    const bw = maxX - minX + 1;
                    const bh = maxY - minY + 1;
                    if (bw >= minSize && bh >= minSize && count > 80) {
                        boxes.push({ x: minX, y: minY, w: bw, h: bh });
                    }
                }
            }

            // Von links nach rechts sortieren
            boxes.sort((a, b) => a.x - b.x);
            return boxes;
        },

        _cropCanvas(src, box) {
            const c = document.createElement('canvas');
            c.width = box.w;
            c.height = box.h;
            c.getContext('2d').drawImage(src, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
            return c;
        }
    };

    class KatzenParadeGame {
        constructor(canvas, options = {}) {
            this.canvas = canvas;
            this.ctx = canvas.getContext('2d');
            this.audio = options.audio || null;
            this.onEvent = typeof options.onEvent === 'function' ? options.onEvent : null;

            this.width = 1280;
            this.height = 720;
            this.difficulty = 'medium';
            this.startString = 'all';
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

            SpriteSheetCache.ensureLoaded();
            this._bindPointerEvents();
        }

        setPaused(paused) {
            this.paused = !!paused;
            if (!this.paused) this._lastTs = performance.now();
        }

        start({ difficulty = 'medium', startString = 'all', touchControl = false } = {}) {
            SpriteSheetCache.ensureLoaded();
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
                this.crossProgress += dt * 0.52;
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

            // Hintergrund: assets/katzen_hof_bg.jpg
            if (SpriteSheetCache.bgImage) {
                ctx.drawImage(SpriteSheetCache.bgImage, 0, 0, w, h);
            } else {
                ctx.fillStyle = '#fef3c7';
                ctx.fillRect(0, 0, w, h);
            }

            // Dezente Markierung der aktiven Saite/Leine
            const level = STRING_LEVELS[this.stringIdx];
            ctx.save();
            ctx.strokeStyle = level.color;
            ctx.globalAlpha = 0.35;
            ctx.lineWidth = 4;
            ctx.setLineDash([8, 8]);
            ctx.beginPath();
            level.waypoints.forEach((pt, idx) => {
                if (idx === 0) ctx.moveTo(pt.x, pt.y);
                else ctx.lineTo(pt.x, pt.y);
            });
            ctx.stroke();
            ctx.restore();

            // Katzen-Familie rendern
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
                hopY = -Math.sin(t * Math.PI) * 18;
            } else if (this.phase === 'dropoff') {
                basePt = route[route.length - 1];
            }

            // Spiegeln via ctx.scale(-1, 1), wenn auf der rechten Hofseite oder von R->L laufend
            const faceLeft = (this.phase === 'crossing' && this.direction === -1) ||
                             (this.phase === 'pickup' && this.direction === -1) ||
                             (this.phase === 'dropoff' && this.direction === 1);

            indices.forEach((catTypeIdx, i) => {
                const offset = (i - (indices.length - 1) / 2) * 52;
                const cx = basePt.x + offset;
                const cy = basePt.y + hopY;
                const hasKitten = i < this.heldCount;
                const isWaitingActive = (this.phase === 'pickup' && i === this.stepIdx) ||
                                        (this.phase === 'dropoff' && i === (indices.length - 1 - this.stepIdx));
                this._drawCatSprite(ctx, cx, cy, catTypeIdx, {
                    hasKitten,
                    isCrossing: this.phase === 'crossing',
                    faceLeft,
                    meowOpen: isWaitingActive && (Math.sin(performance.now() * 0.012) > 0.2)
                });
            });

            // Sprechblase für maunzendes Kätzchen
            const target = this._getTargetNote();
            if (target && (this.phase === 'pickup' || this.phase === 'dropoff')) {
                this._drawBubble(ctx, Math.max(130, Math.min(w - 130, basePt.x)), Math.max(85, basePt.y - 78), `Miau! (${target.label} · Finger ${target.finger})`);
            } else if (this.phase === 'opinion') {
                this._drawBubble(ctx, Math.max(130, Math.min(w - 130, basePt.x)), Math.max(85, basePt.y - 78), '❓! Meinungswechsel!');
            }

            // HUD oben
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.fillRect(0, 0, w, 48);
            ctx.fillStyle = level.color;
            ctx.font = '900 18px "Segoe UI", sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(`🐱 ${level.name}`, 20, 24);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#f8fafc';
            ctx.fillText(`🏆 Runden: ${this.score}`, w - 20, 24);
        }

        _drawCatSprite(ctx, x, y, catTypeIdx, { hasKitten, isCrossing, faceLeft, meowOpen }) {
            if (!SpriteSheetCache.loaded) return;

            let momSprite = null;
            if (isCrossing) {
                momSprite = SpriteSheetCache.jumpingMoms[catTypeIdx];
            } else if (hasKitten) {
                momSprite = SpriteSheetCache.walkingMoms[catTypeIdx];
            } else {
                momSprite = SpriteSheetCache.sittingMoms[catTypeIdx];
            }

            const targetH = 68;
            ctx.save();
            ctx.translate(x, y);
            if (faceLeft) ctx.scale(-1, 1);

            if (momSprite) {
                const scale = targetH / momSprite.height;
                const dw = momSprite.width * scale;
                ctx.drawImage(momSprite, -dw / 2, -targetH, dw, targetH);
            }

            // Wenn Kätzchen noch nicht aufgehoben wurde: daneben sitzend/maunzend zeichnen
            if (!hasKitten) {
                const kittenIdx = meowOpen && SpriteSheetCache.kittens[4] ? 4 : catTypeIdx;
                const kSprite = SpriteSheetCache.kittens[kittenIdx];
                if (kSprite) {
                    const kh = 34;
                    const kw = kSprite.width * (kh / kSprite.height);
                    ctx.drawImage(kSprite, 22, -kh, kw, kh);
                }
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
            SpriteSheetCache.ensureLoaded();
            const ctx = canvas.getContext('2d');
            const w = canvas.width;
            const h = canvas.height;
            ctx.clearRect(0, 0, w, h);
            if (SpriteSheetCache.bgImage) {
                ctx.drawImage(SpriteSheetCache.bgImage, 0, 0, w, h);
            } else {
                ctx.fillStyle = '#bae6fd';
                ctx.fillRect(0, 0, w, h);
            }
            ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#fde047';
            ctx.font = '800 17px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🐱 Katzen-Parade · Wäscheleinen & Hofpflaster', w / 2, h * 0.42);
            ctx.fillStyle = '#f8fafc';
            ctx.font = '700 14px "Segoe UI", sans-serif';
            ctx.fillText('Aufheben (1→4) · Überquerung · Absetzen (4→1)', w / 2, h * 0.68);
        }
    }

    global.KatzenParadeGame = KatzenParadeGame;
})(window);

/**
 * katzenparadeGame.js – „🐱 Katzen-Parade“ (katzenparade)
 * Retro-Comic-Spiel für sauberes Aufsetzen, Liegenlassen und rückwärts Abheben
 * der Greiffinger in der 1. Lage (ohne Leersaite) auf iPad / PC Querformat.
 *
 * Nutzt die neu generierten Assets:
 * - assets/katzen_hof_bg.jpg (leere Balkone, sauber festgeknotete 3 Wäscheleinen + Hofpflaster)
 * - assets/katzen_sprites.jpg (reinweißer Hintergrund, 3 Reihen ohne Seil unter den Pfoten)
 */
(function (global) {
    'use strict';

    // 4 Saiten ohne Leersaite (Finger 1..4) exakt ausgerichtet auf die 3 Balkon-/Leinen-Ebenen + Hofpflaster
    const STRING_LEVELS = [
        {
            id: 'A',
            name: 'A-Saite (Oberer Balkon)',
            color: '#f59e0b',
            notes: [
                { finger: 1, midi: 59, label: 'H3' },
                { finger: 2, midi: 60, label: 'C4' },
                { finger: 3, midi: 61, label: 'C#4' },
                { finger: 4, midi: 62, label: 'D4' }
            ],
            floorY: 198,
            doorL: 175,
            standL: 205,
            doorR: 1105,
            standR: 1075,
            ropePoints: [
                { x: 292, y: 140 },
                { x: 465, y: 162 },
                { x: 640, y: 171 },
                { x: 815, y: 162 },
                { x: 988, y: 140 }
            ]
        },
        {
            id: 'D',
            name: 'D-Saite (Mittlerer Balkon)',
            color: '#3b82f6',
            notes: [
                { finger: 1, midi: 52, label: 'E3' },
                { finger: 2, midi: 53, label: 'F3' },
                { finger: 3, midi: 54, label: 'F#3' },
                { finger: 4, midi: 55, label: 'G3' }
            ],
            floorY: 365,
            doorL: 175,
            standL: 205,
            doorR: 1105,
            standR: 1075,
            ropePoints: [
                { x: 292, y: 307 },
                { x: 465, y: 329 },
                { x: 640, y: 338 },
                { x: 815, y: 329 },
                { x: 988, y: 307 }
            ]
        },
        {
            id: 'G',
            name: 'G-Saite (Unterer Balkon)',
            color: '#10b981',
            notes: [
                { finger: 1, midi: 45, label: 'A2' },
                { finger: 2, midi: 46, label: 'B2' },
                { finger: 3, midi: 47, label: 'H2' },
                { finger: 4, midi: 48, label: 'C3' }
            ],
            floorY: 528,
            doorL: 175,
            standL: 205,
            doorR: 1105,
            standR: 1075,
            ropePoints: [
                { x: 292, y: 470 },
                { x: 465, y: 492 },
                { x: 640, y: 501 },
                { x: 815, y: 492 },
                { x: 988, y: 470 }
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
            floorY: 695,
            doorL: 185,
            standL: 295,
            doorR: 1085,
            standR: 985,
            ropePoints: [
                { x: 295, y: 695 },
                { x: 465, y: 695 },
                { x: 640, y: 695 },
                { x: 815, y: 695 },
                { x: 985, y: 695 }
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

    function evalPolyLine(points, t) {
        const clamped = Math.max(0, Math.min(1, t));
        const segFloat = clamped * (points.length - 1);
        const idx = Math.min(points.length - 2, Math.floor(segFloat));
        const localT = segFloat - idx;
        const a = points[idx];
        const b = points[idx + 1];
        return {
            x: a.x + (b.x - a.x) * localT,
            y: a.y + (b.y - a.y) * localT
        };
    }

    /**
     * Lädt assets/katzen_sprites.jpg & assets/katzen_hof_bg.jpg, stellt den weißen
     * Hintergrund per Flood-Fill (schützt weißes Fell!) sauber frei und cached alle
     * 17 Einzel-Sprites als Offscreen-Canvases.
     */
    const SpriteSheetCache = {
        loaded: false,
        loading: false,
        sittingMoms: [],  // 4: rot, grau, schwarz, dreifarbig
        kittens: [],      // 5: rot, grau, schwarz, dreifarbig sitzend, dreifarbig maunzend
        walkingMoms: [],  // 4: laufend mit Kätzchen im Maul
        jumpingMoms: [],  // 4: springend/balancierend mit Kätzchen im Maul
        bgImage: null,
        railingOverlays: null, // [0..2] -> { left, right } für A, D, G

        ensureLoaded() {
            if (this.loaded || this.loading) return;
            this.loading = true;

            const bg = new Image();
            bg.onload = () => {
                this.bgImage = bg;
                try {
                    this.railingOverlays = this._extractRailings(bg);
                } catch (err) {
                    console.warn('Geländer-Extraktion fehlgeschlagen:', err);
                }
            };
            bg.src = 'assets/katzen_hof_bg.jpg?v=2';

            const img = new Image();
            img.onload = () => {
                try {
                    this._processSpriteSheet(img);
                    this.loaded = true;
                } catch (err) {
                    console.warn('Katzen-Spritesheet Verarbeitung fehlgeschlagen:', err);
                }
            };
            img.src = 'assets/katzen_sprites.jpg?v=2';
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

            // Flood-Fill von den Außenrändern und Reihen-Zwischenräumen (schützt weißes Fell!)
            const visited = new Uint8Array(w * h);
            const stack = [];
            const isBgColor = (pIdx) => {
                const i = pIdx * 4;
                return data[i] > 224 && data[i + 1] > 224 && data[i + 2] > 224;
            };

            const pushSeed = (sx, sy) => {
                const p = sy * w + sx;
                if (!visited[p] && isBgColor(p)) {
                    visited[p] = 1;
                    stack.push(p);
                }
            };

            for (let x = 0; x < w; x++) {
                pushSeed(x, 0);
                pushSeed(x, h - 1);
                pushSeed(x, Math.floor(h * 0.34));
                pushSeed(x, Math.floor(h * 0.67));
            }
            for (let y = 0; y < h; y++) {
                pushSeed(0, y);
                pushSeed(w - 1, y);
            }

            while (stack.length > 0) {
                const p = stack.pop();
                data[p * 4 + 3] = 0;
                const x = p % w;
                const y = (p - x) / w;
                if (x > 0) pushSeed(x - 1, y);
                if (x < w - 1) pushSeed(x + 1, y);
                if (y > 0) pushSeed(x, y - 1);
                if (y < h - 1) pushSeed(x, y + 1);
            }

            // Anti-Aliasing-Kantenglättung an Outlines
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
                        data[i + 3] = Math.round(data[i + 3] * 0.3);
                    }
                }
            }

            octx.putImageData(imgData, 0, 0);

            // 3 Zeilen über X-Spalten-Projektion sauber trennen (verhindert Fragmentierung durch Schnurrhaare)
            const r1End = Math.floor(h * 0.34);
            const r2End = Math.floor(h * 0.67);

            const row1Boxes = this._extractRowBoxesByColumns(data, w, 0, r1End, 28);
            const row2Boxes = this._extractRowBoxesByColumns(data, w, r1End, r2End, 45);
            const row3Boxes = this._extractRowBoxesByColumns(data, w, r2End, h, 45);

            const row1Sprites = row1Boxes.map((b) => this._cropCanvas(off, b));
            this.sittingMoms = row1Sprites.slice(0, 4);
            this.kittens = row1Sprites.slice(4, 9);
            this.walkingMoms = row2Boxes.slice(0, 4).map((b) => this._cropCanvas(off, b));
            this.jumpingMoms = row3Boxes.slice(0, 4).map((b) => this._cropCanvas(off, b));
        },

        _extractRowBoxesByColumns(data, w, yStart, yEnd, minWidth) {
            const colHasPixel = new Uint8Array(w);
            for (let x = 0; x < w; x++) {
                let opaqueCount = 0;
                for (let y = yStart; y < yEnd; y++) {
                    if (data[(y * w + x) * 4 + 3] >= 25) {
                        opaqueCount++;
                    }
                }
                if (opaqueCount >= 2) colHasPixel[x] = 1;
            }

            const boxes = [];
            let inSpan = false;
            let spanStart = 0;
            // Kleine Lücken (<= 3 px) innerhalb eines Sprites tolerieren
            let gap = 0;

            for (let x = 0; x <= w; x++) {
                const active = x < w && colHasPixel[x] === 1;
                if (active) {
                    if (!inSpan) {
                        inSpan = true;
                        spanStart = x;
                    }
                    gap = 0;
                } else if (inSpan) {
                    gap++;
                    if (gap > 3 || x === w) {
                        const spanEnd = x - gap;
                        if (spanEnd - spanStart + 1 >= minWidth) {
                            let minY = yEnd, maxY = yStart;
                            for (let sx = spanStart; sx <= spanEnd; sx++) {
                                for (let sy = yStart; sy < yEnd; sy++) {
                                    if (data[(sy * w + sx) * 4 + 3] >= 25) {
                                        if (sy < minY) minY = sy;
                                        if (sy > maxY) maxY = sy;
                                    }
                                }
                            }
                            if (maxY > minY) {
                                boxes.push({ x: spanStart, y: minY, w: spanEnd - spanStart + 1, h: maxY - minY + 1 });
                            }
                        }
                        inSpan = false;
                    }
                }
            }
            return boxes;
        },

        _cropCanvas(src, box) {
            const c = document.createElement('canvas');
            c.width = box.w;
            c.height = box.h;
            c.getContext('2d').drawImage(src, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
            return c;
        },

        /**
         * Schneidet die schmiedeeisernen Balkongeländer für A, D, G als obere Ebene
         * (Vordergrund-Overlay) aus katzen_hof_bg.jpg aus, sodass Katzen auf dem
         * Balkon vor Wand/Tür, aber hinter dem Geländer stehen.
         */
        _extractRailings(bgImg) {
            const bgW = 1280;
            const bgH = 720;
            const src = document.createElement('canvas');
            src.width = bgW;
            src.height = bgH;
            const sctx = src.getContext('2d', { willReadFrequently: true });
            sctx.drawImage(bgImg, 0, 0, bgW, bgH);

            const bands = [
                { y: 134, h: 66 }, // A-Saite Geländer
                { y: 301, h: 66 }, // D-Saite Geländer
                { y: 464, h: 66 }  // G-Saite Geländer
            ];
            const leftBox = { x: 74, w: 230 };
            const rightBox = { x: 976, w: 230 };

            const extractOne = (x, y, w, h) => {
                const c = document.createElement('canvas');
                c.width = w;
                c.height = h;
                const ctx = c.getContext('2d');
                const imgData = sctx.getImageData(x, y, w, h);
                const d = imgData.data;
                for (let i = 0; i < d.length; i += 4) {
                    const r = d[i], g = d[i + 1], b = d[i + 2];
                    const luma = (r + g + b) / 3;
                    // Nur dunkles Schmiedeeisen/Geländerstäbe behalten; Türholz/Wand transparent machen
                    if (luma < 86) {
                        d[i + 3] = 255;
                    } else if (luma < 108) {
                        d[i + 3] = Math.round(((108 - luma) / 22) * 180);
                    } else {
                        d[i + 3] = 0;
                    }
                }
                ctx.putImageData(imgData, 0, 0);
                return { canvas: c, x, y, w, h };
            };

            return bands.map((b) => ({
                left: extractOne(leftBox.x, b.y, leftBox.w, b.h),
                right: extractOne(rightBox.x, b.y, rightBox.w, b.h)
            }));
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
            this.direction = 1; // 1 = Links->Rechts, -1 = Rechts->Links
            this.phase = 'entering'; // 'entering' | 'pickup' | 'crossing' | 'dropoff' | 'exiting' | 'opinion'
            this.phaseProgress = 0;
            this.stepIdx = 0;
            this.heldCount = 0;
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
            this.phase = 'entering';
            this.phaseProgress = 0;
            this.stepIdx = 0;
            this.heldCount = 0;
            this.meowTimer = 0.5;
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

            const freq = result?.frequency ?? result?.freq;
            const midi = result?.midi;
            const cents = result?.cents ?? 0;
            const clarity = result?.confidence ?? result?.clarity ?? 0;

            if (Number.isFinite(freq) && freq > 0 && Number.isFinite(midi) && midi === target.midi && Math.abs(cents) <= 30 && clarity >= 0.65) {
                this.holdToneTimer += 0.025;
                if (this.holdToneTimer >= 0.14) {
                    this.holdToneTimer = 0;
                    this._advanceStep();
                }
            } else {
                this.holdToneTimer = Math.max(0, this.holdToneTimer - 0.008);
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
                    this.phaseProgress = 0;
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
                    this._finishDropoff();
                } else {
                    this.meowTimer = 0.6;
                }
            }
        }

        _finishDropoff() {
            // 25% Meinungswechsel (bleiben draußen und kehren um), 75% gehen durch die Tür hinein
            if (Math.random() < 0.25) {
                this.phase = 'opinion';
                this.opinionTimer = 1.1;
                this.direction *= -1;
                if (this.audio) this.audio.playOpinionChange();
                if (this.onEvent) this.onEvent('opinion');
            } else {
                this.phase = 'exiting';
                this.phaseProgress = 0;
            }
        }

        _update(dt) {
            if (this.phase === 'entering') {
                this.phaseProgress += dt * 1.15;
                if (this.phaseProgress >= 1) {
                    this.phaseProgress = 1;
                    this.phase = 'pickup';
                    this.meowTimer = 0.25;
                }
            } else if (this.phase === 'pickup' || this.phase === 'dropoff') {
                this.meowTimer -= dt;
                if (this.meowTimer <= 0) {
                    this.meowTimer = 3.0;
                    const target = this._getTargetNote();
                    if (target && this.audio) {
                        this.audio.playMeow(midiToFreq(target.midi));
                    }
                }
            } else if (this.phase === 'crossing') {
                this.phaseProgress += dt * 0.48;
                if (this.phaseProgress >= 1) {
                    this.phaseProgress = 1;
                    this.phase = 'dropoff';
                    this.stepIdx = 0;
                    this.meowTimer = 0.45;
                }
            } else if (this.phase === 'exiting') {
                this.phaseProgress += dt * 1.1;
                if (this.phaseProgress >= 1) {
                    // Erst wenn alle Katzen durch die Tür verschwunden sind, wechselt die Seite/Saite!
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
            } else if (this.phase === 'opinion') {
                this.opinionTimer -= dt;
                if (this.opinionTimer <= 0) {
                    this.phase = 'pickup';
                    this.stepIdx = 0;
                    this.heldCount = 0;
                    this.meowTimer = 0.25;
                }
            }
        }

        _render() {
            const ctx = this.ctx;
            const w = this.width;
            const h = this.height;
            ctx.clearRect(0, 0, w, h);

            if (SpriteSheetCache.bgImage) {
                ctx.drawImage(SpriteSheetCache.bgImage, 0, 0, w, h);
            } else {
                ctx.fillStyle = '#fde68a';
                ctx.fillRect(0, 0, w, h);
            }

            const level = STRING_LEVELS[this.stringIdx];
            const indices = this._getActiveIndices();
            const route = this.direction === 1 ? level.ropePoints : level.ropePoints.slice().reverse();

            const startDoorX = this.direction === 1 ? level.doorL : level.doorR;
            const startStandX = this.direction === 1 ? level.standL : level.standR;
            const endStandX = this.direction === 1 ? level.standR : level.standL;
            const endDoorX = this.direction === 1 ? level.doorR : level.doorL;

            let centerX = startStandX;
            let centerY = level.floorY;
            let alpha = 1.0;

            if (this.phase === 'entering') {
                const t = Math.min(1, this.phaseProgress);
                centerX = startDoorX + (startStandX - startDoorX) * t;
                centerY = level.floorY;
                alpha = Math.min(1, t * 2.5);
            } else if (this.phase === 'pickup') {
                centerX = startStandX;
                centerY = level.floorY;
            } else if (this.phase === 'crossing') {
                const pt = evalPolyLine(route, this.phaseProgress);
                centerX = pt.x;
                // Auf C-Saite läuft man direkt auf dem Hofpflaster; auf A/D/G entlang der Leine
                const hop = this.stringIdx < 3 ? -Math.abs(Math.sin(this.phaseProgress * Math.PI * 6)) * 6 : 0;
                centerY = pt.y + hop;
            } else if (this.phase === 'dropoff' || this.phase === 'opinion') {
                centerX = endStandX;
                centerY = level.floorY;
            } else if (this.phase === 'exiting') {
                const t = Math.min(1, this.phaseProgress);
                centerX = endStandX + (endDoorX - endStandX) * t;
                centerY = level.floorY;
                alpha = Math.max(0, 1 - Math.max(0, t - 0.55) * 2.4);
            }

            // Blickrichtung (Sprites schauen standardmäßig nach RECHTS -> faceLeft per ctx.scale(-1, 1))
            // Keine Richtungsänderung beim Warten auf das Absetzen (dropoff)! Erst bei 'opinion' drehen sie um.
            let faceLeft = this.direction === -1;
            if (this.phase === 'exiting') {
                // Beim Hineingehen in die Ziel-Tür in Türrichtung blicken
                faceLeft = endDoorX < endStandX;
            }

            if (alpha > 0.01) {
                ctx.save();
                ctx.globalAlpha = alpha;
                // Tür-Clipping beim Betreten/Verlassen, damit Katzen sauber in der Türöffnung verschwinden
                if (this.phase === 'entering' || this.phase === 'exiting') {
                    ctx.beginPath();
                    ctx.rect(145, 0, w - 290, h);
                    ctx.clip();
                }
                const spacing = this.phase === 'crossing' ? 46 : 30;

                indices.forEach((catTypeIdx, i) => {
                    const offset = (i - (indices.length - 1) / 2) * spacing;
                    let cx = centerX + offset;
                    let cy = centerY;

                    if (this.phase === 'crossing') {
                        const catT = Math.max(0, Math.min(1, this.phaseProgress - i * 0.04));
                        const pt = evalPolyLine(route, catT);
                        cx = pt.x;
                        cy = pt.y + (this.stringIdx < 3 ? -Math.abs(Math.sin(catT * Math.PI * 6)) * 5 : 0);
                    }

                    const hasKitten = i < this.heldCount;
                    const isWaitingActive = (this.phase === 'pickup' && i === this.stepIdx) ||
                                            (this.phase === 'dropoff' && i === (indices.length - 1 - this.stepIdx));
                    this._drawCatSprite(ctx, cx, cy, catTypeIdx, {
                        hasKitten,
                        isCrossing: this.phase === 'crossing' && this.stringIdx < 3,
                        isMoving: this.phase === 'entering' || this.phase === 'exiting' || (this.phase === 'crossing' && this.stringIdx === 3),
                        faceLeft,
                        meowOpen: isWaitingActive && (Math.sin(performance.now() * 0.012) > 0.15)
                    });
                });
                ctx.restore();
            }

            // Obere Ebene: Balkongeländer über die auf dem Balkon stehenden Katzen legen (A, D, G)
            if (SpriteSheetCache.railingOverlays && this.stringIdx < 3 && this.phase !== 'crossing') {
                const railBand = SpriteSheetCache.railingOverlays[this.stringIdx];
                if (railBand) {
                    const onRightSide =
                        (this.phase === 'pickup' || this.phase === 'entering' || this.phase === 'opinion')
                            ? (this.direction === -1)
                            : (this.direction === 1);
                    const rail = onRightSide ? railBand.right : railBand.left;
                    if (rail && rail.canvas) {
                        ctx.drawImage(rail.canvas, rail.x, rail.y, rail.w, rail.h);
                    }
                }
            }

            // Comic-Sprechblase
            const target = this._getTargetNote();
            if (target && (this.phase === 'pickup' || this.phase === 'dropoff')) {
                const bx = Math.max(150, Math.min(w - 150, centerX));
                const by = Math.max(82, centerY - 82);
                this._drawBubble(ctx, bx, by, `Miau! (${target.label} · Finger ${target.finger})`);
            } else if (this.phase === 'opinion') {
                const bx = Math.max(150, Math.min(w - 150, centerX));
                const by = Math.max(82, centerY - 82);
                this._drawBubble(ctx, bx, by, '❓! Meinungswechsel!');
            }

            // Dezente HUD-Leiste oben
            ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
            ctx.fillRect(0, 0, w, 46);
            ctx.fillStyle = level.color;
            ctx.font = '900 18px "Segoe UI", sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(`🐱 ${level.name}`, 20, 23);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#f8fafc';
            ctx.fillText(`🏆 Runden: ${this.score}`, w - 20, 23);
        }

        _drawCatSprite(ctx, x, y, catTypeIdx, { hasKitten, isCrossing, isMoving, faceLeft, meowOpen }) {
            if (!SpriteSheetCache.loaded) return;

            let momSprite = null;
            if (isCrossing) {
                momSprite = SpriteSheetCache.jumpingMoms[catTypeIdx];
            } else if (hasKitten || isMoving) {
                momSprite = SpriteSheetCache.walkingMoms[catTypeIdx];
            } else {
                momSprite = SpriteSheetCache.sittingMoms[catTypeIdx];
            }

            const targetH = isCrossing ? 66 : 62;
            ctx.save();
            ctx.translate(x, y);
            if (faceLeft) ctx.scale(-1, 1);

            if (momSprite) {
                const scale = targetH / momSprite.height;
                const dw = momSprite.width * scale;
                ctx.drawImage(momSprite, -dw / 2, -targetH, dw, targetH);
            }

            // Kätzchen sitzt neben der Mutter, solange es noch nicht aufgehoben wurde
            if (!hasKitten && !isMoving && !isCrossing) {
                const kittenIdx = meowOpen && SpriteSheetCache.kittens[4] ? 4 : catTypeIdx;
                const kSprite = SpriteSheetCache.kittens[kittenIdx];
                if (kSprite) {
                    const kh = 32;
                    const kw = kSprite.width * (kh / kSprite.height);
                    ctx.drawImage(kSprite, 20, -kh, kw, kh);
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
                ctx.fillStyle = '#fde68a';
                ctx.fillRect(0, 0, w, h);
            }
            ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
            ctx.fillRect(0, h - 36, w, 36);
            ctx.fillStyle = '#ffffff';
            ctx.font = '800 14px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🐱 Aufheben (1→4) · Über die Wäscheleine · Absetzen (4→1)', w / 2, h - 13);
        }
    }

    global.KatzenParadeGame = KatzenParadeGame;
})(window);

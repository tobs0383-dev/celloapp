/**
 * bogentaucherGame.js – „🏊‍♂️ Bogen-Taucher“ (bogentaucher)
 * 4-Bahnen-Hallenbad-Querschnitt im Retro-Cartoon-Stil (Ligne Claire + Aquarell)
 * mit 12 freigestellten Schwimmern, 3-Ebenen-Wasser-Overlay, Mobile-Kamera-Schwenk
 * und Siegerehrung inkl. Holz-Fotoapparat-Gag.
 */
(function (global) {
    'use strict';

    const OPEN_STRINGS = [
        { name: 'A-Saite', short: 'A3', midi: 57, color: '#f59e0b' },
        { name: 'D-Saite', short: 'D3', midi: 50, color: '#3b82f6' },
        { name: 'G-Saite', short: 'G2', midi: 43, color: '#10b981' },
        { name: 'C-Saite', short: 'C2', midi: 36, color: '#ec4899' }
    ];

    const DIFFICULTY_CFG = {
        beginner: { label: '🟢 Anfänger', minClarity: 0.58, silenceSec: 0.55 },
        normal: { label: '🟡 Normal', minClarity: 0.72, silenceSec: 0.40 },
        concertmaster: { label: '🔴 Konzertmeister', minClarity: 0.82, silenceSec: 0.32 }
    };

    // 12 Charaktere verteilt über 3 Sprite-Sheets (je 4 Spalten × 3 Reihen)
    const SWIMMER_POOL = [
        { id: 'lindemann', name: 'Herr Lindemann', sheet: 0, col: 0, heightPx: 146 },
        { id: 'weber', name: 'Frau Dr. Weber', sheet: 0, col: 1, heightPx: 136 },
        { id: 'herbert', name: 'Onkel Herbert', sheet: 0, col: 2, heightPx: 124 },
        { id: 'amara', name: 'Fräulein Amara', sheet: 0, col: 3, heightPx: 146 },
        { id: 'kofi', name: 'Herr Kofi', sheet: 1, col: 0, heightPx: 138 },
        { id: 'gertrud', name: 'Oma Gertrud', sheet: 1, col: 1, heightPx: 124 },
        { id: 'tanaka', name: 'Herr Tanaka', sheet: 1, col: 2, heightPx: 136 },
        { id: 'mei', name: 'Frau Mei', sheet: 1, col: 3, heightPx: 122 },
        { id: 'schorsch', name: 'Bademeister Schorsch', sheet: 2, col: 0, heightPx: 154 },
        { id: 'amina', name: 'Frau Amina', sheet: 2, col: 1, heightPx: 136 },
        { id: 'lukas', name: 'Jung-Schwimmer Lukas', sheet: 2, col: 2, heightPx: 112 },
        { id: 'helga', name: 'Tante Helga', sheet: 2, col: 3, heightPx: 144 }
    ];

    const SCENE_W = 1280;
    const SCENE_H = 720;
    const DECK_Y = 324;
    const WATER_Y = 398;
    const DIVE_Y = 548;

    /**
     * Lädt assets/pool_bg.jpg sowie assets/pool_chars_1..3.jpg, stellt den weißen
     * Hintergrund per Flood-Fill sauber frei (schützt weißes Fell/Badekappen/Augen)
     * und cached für alle 12 Charaktere die 3 Posen: stand, underwater, react.
     */
    const PoolSpriteCache = {
        bgImage: null,
        spritesReady: [false, false, false],
        charSprites: Array.from({ length: 12 }, () => ({ stand: null, underwater: null, react: null })),
        loadingStarted: false,

        ensureLoaded() {
            if (this.loadingStarted) return;
            this.loadingStarted = true;

            const bg = new Image();
            bg.onload = () => { this.bgImage = bg; };
            bg.src = 'assets/pool_bg.jpg?v=1';

            const sheetUrls = [
                'assets/pool_chars_1.jpg?v=1',
                'assets/pool_chars_2.jpg?v=1',
                'assets/pool_chars_3.jpg?v=1'
            ];
            sheetUrls.forEach((url, sheetIdx) => {
                const img = new Image();
                img.onload = () => {
                    try {
                        this._processSheet(img, sheetIdx);
                        this.spritesReady[sheetIdx] = true;
                    } catch (err) {
                        console.warn('Pool-Spritesheet Fehler:', url, err);
                    }
                };
                img.src = url;
            });
        },

        _processSheet(img, sheetIdx) {
            const w = img.naturalWidth || img.width;
            const h = img.naturalHeight || img.height;
            const off = document.createElement('canvas');
            off.width = w;
            off.height = h;
            const octx = off.getContext('2d', { willReadFrequently: true });
            octx.drawImage(img, 0, 0);

            const imgData = octx.getImageData(0, 0, w, h);
            const data = imgData.data;

            // Flood-Fill vom Rand & den Zwischenräumen aus (schützt helle Badekappen, Streifen & Augen)
            const visited = new Uint8Array(w * h);
            const stack = [];
            const isWhiteBg = (p) => {
                const i = p * 4;
                return data[i] > 226 && data[i + 1] > 226 && data[i + 2] > 226;
            };
            const pushSeed = (sx, sy) => {
                const p = sy * w + sx;
                if (!visited[p] && isWhiteBg(p)) {
                    visited[p] = 1;
                    stack.push(p);
                }
            };

            for (let x = 0; x < w; x++) {
                pushSeed(x, 0);
                pushSeed(x, h - 1);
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

            // Anti-Aliasing-Kantenglättung an den dunklen Outlines
            for (let y = 1; y < h - 1; y++) {
                for (let x = 1; x < w - 1; x++) {
                    const p = y * w + x;
                    const i = p * 4;
                    if (data[i + 3] === 0) continue;
                    const transparentAdj =
                        data[(p - 1) * 4 + 3] === 0 ||
                        data[(p + 1) * 4 + 3] === 0 ||
                        data[(p - w) * 4 + 3] === 0 ||
                        data[(p + w) * 4 + 3] === 0;
                    if (transparentAdj && data[i] > 185 && data[i + 1] > 185 && data[i + 2] > 185) {
                        data[i + 3] = Math.round(data[i + 3] * 0.32);
                    }
                }
            }
            octx.putImageData(imgData, 0, 0);

            // Echte weiße Zwischenräume zwischen den 3 Reihen per Y-Projektion finden
            const findBestGapY = (yMin, yMax) => {
                let bestY = Math.floor((yMin + yMax) / 2);
                let minOpaque = Infinity;
                for (let y = yMin; y <= yMax; y++) {
                    let count = 0;
                    for (let x = 0; x < w; x++) {
                        if (data[(y * w + x) * 4 + 3] >= 25) count++;
                    }
                    if (count < minOpaque) {
                        minOpaque = count;
                        bestY = y;
                        if (count === 0) return y;
                    }
                }
                return bestY;
            };
            const gap1Y = findBestGapY(Math.floor(h * 0.30), Math.floor(h * 0.48));
            const gap2Y = findBestGapY(Math.floor(h * 0.56), Math.floor(h * 0.74));

            // 4 Spalten × 3 Reihen sauber auf Bounding-Box zuschneiden
            const rowBounds = [
                [0, gap1Y],
                [gap1Y, gap2Y],
                [gap2Y, h]
            ];
            const poseKeys = ['stand', 'underwater', 'react'];

            for (let col = 0; col < 4; col++) {
                const x0 = Math.floor((col * w) / 4);
                const x1 = Math.floor(((col + 1) * w) / 4);
                const charIdx = sheetIdx * 4 + col;

                for (let r = 0; r < 3; r++) {
                    const [y0, y1] = rowBounds[r];
                    const cropped = this._trimCell(off, data, w, x0, y0, x1, y1);
                    this.charSprites[charIdx][poseKeys[r]] = cropped;
                }
            }
        },

        _trimCell(srcCanvas, data, w, x0, y0, x1, y1) {
            let minX = x1, maxX = x0, minY = y1, maxY = y0;
            for (let y = y0; y < y1; y++) {
                for (let x = x0; x < x1; x++) {
                    if (data[(y * w + x) * 4 + 3] >= 25) {
                        if (x < minX) minX = x;
                        if (x > maxX) maxX = x;
                        if (y < minY) minY = y;
                        if (y > maxY) maxY = y;
                    }
                }
            }
            if (maxX <= minX || maxY <= minY) return null;
            const cw = maxX - minX + 1;
            const ch = maxY - minY + 1;
            const c = document.createElement('canvas');
            c.width = cw;
            c.height = ch;
            c.getContext('2d').drawImage(srcCanvas, minX, minY, cw, ch, 0, 0, cw, ch);
            return c;
        },

        getSprite(charIdx, pose) {
            return this.charSprites[charIdx]?.[pose] || null;
        }
    };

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

            // 4 Bahnen (eine pro Leersaite A3, D3, G2, C2)
            this.lanes = [];
            this.currentIdx = 0;
            this.phase = 'waiting_jump'; // 'waiting_jump' | 'diving_in' | 'underwater' | 'surfaced' | 'podium'
            this.results = [];

            // Kamera-Schwenk für schmale Handy-Displays
            this.cameraX = 0;

            // Unterwasser-Animation & Effekte
            this.diveTime = 0;
            this.jumpProgress = 0;
            this.gluckCount = 0;
            this.gluckBubbleTimer = 0;
            this.gluckCooldown = 0;
            this.silenceTimer = 0;
            this.surfaceTimer = 0;
            this.redness = 0;
            this.peakRms = 0.04;
            this.currentSignalOk = false;
            this.bubbles = [];
            this.splashes = [];

            // Siegerehrung
            this.podiumTimer = 0;
            this.flashAlpha = 0;
            this.flashTriggered = false;
            this.confetti = [];

            this._pointerDown = false;
            PoolSpriteCache.ensureLoaded();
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
            PoolSpriteCache.ensureLoaded();
            this.difficulty = DIFFICULTY_CFG[difficulty] ? difficulty : 'normal';
            this.touchControlEnabled = !!touchControl;

            // 4 zufällige Charaktere aus den 12 (0..11) auswählen und den 4 Bahnen zuweisen
            const indices = Array.from({ length: SWIMMER_POOL.length }, (_, i) => i).sort(() => Math.random() - 0.5);
            this.lanes = OPEN_STRINGS.map((strInfo, laneIdx) => {
                const charIdx = indices[laneIdx];
                return {
                    laneIdx,
                    charIdx,
                    swimmer: SWIMMER_POOL[charIdx],
                    stringInfo: strInfo,
                    state: 'waiting', // 'waiting' | 'active' | 'done'
                    timeSec: null,
                    y: DECK_Y
                };
            });

            this.currentIdx = 0;
            this.lanes[0].state = 'active';
            this.results = [];
            this._resetActiveTimers();
            this.cameraX = 0;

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

        _resetActiveTimers() {
            this.phase = 'waiting_jump';
            this.diveTime = 0;
            this.jumpProgress = 0;
            this.gluckCount = 0;
            this.gluckBubbleTimer = 0;
            this.gluckCooldown = 0;
            this.silenceTimer = 0;
            this.surfaceTimer = 0;
            this.redness = 0;
            this.peakRms = 0.04;
            this.currentSignalOk = false;
            this.bubbles = [];
            this.splashes = [];
        }

        onPitchSample(result) {
            if (!this.running || this.paused || this.phase === 'surfaced' || this.phase === 'podium') return;
            const cfg = DIFFICULTY_CFG[this.difficulty] || DIFFICULTY_CFG.normal;
            const target = OPEN_STRINGS[this.currentIdx];

            const freq = result?.frequency ?? result?.freq;
            const midi = result?.midi;
            const cents = result?.cents ?? 0;
            const clarity = result?.confidence ?? result?.clarity ?? 0;
            const rms = result?.rawRms ?? result?.rms ?? 0;

            const hasTone = Number.isFinite(freq) && freq > 0 && Number.isFinite(midi);
            const exactMidi = hasTone ? (midi + cents / 100) : 0;
            const isTargetString = hasTone && Math.abs(exactMidi - target.midi) <= 0.45;

            if (this.phase === 'waiting_jump') {
                if (isTargetString && clarity >= cfg.minClarity) {
                    this._startDive(rms);
                }
                return;
            }

            if (this.phase === 'underwater' || this.phase === 'diving_in') {
                if (!hasTone) {
                    this.currentSignalOk = false;
                    return;
                }
                this.silenceTimer = 0;
                this.currentSignalOk = true;

                if (rms > this.peakRms) this.peakRms = rms;
                const relLevel = this.peakRms > 0 ? Math.min(1, rms / this.peakRms) : 1;
                const targetRed = relLevel < 0.65 ? Math.min(1, (0.65 - relLevel) * 2.3) : 0;
                this.redness += (targetRed - this.redness) * 0.16;

                if (this.phase === 'underwater' && (clarity < cfg.minClarity || !isTargetString) && this.gluckCooldown <= 0) {
                    this._triggerGluck();
                }
            }
        }

        _startDive(initialRms = 0.05) {
            this.phase = 'diving_in';
            this.jumpProgress = 0;
            this.diveTime = 0;
            this.silenceTimer = 0;
            this.peakRms = Math.max(0.03, initialRms);
            this.currentSignalOk = true;

            const laneX = this.currentIdx * 320 + 160;
            this.splashes = Array.from({ length: 14 }, () => ({
                x: laneX + (Math.random() - 0.5) * 30,
                y: WATER_Y,
                vx: (Math.random() - 0.5) * 140,
                vy: -80 - Math.random() * 110,
                life: 0.65
            }));

            if (this.audio) this.audio.playSplash();
            if (this.onEvent) this.onEvent('dive');
        }

        _triggerGluck() {
            this.gluckCount += 1;
            this.gluckBubbleTimer = 1.05;
            this.gluckCooldown = 0.75;
            if (this.audio) this.audio.playGluck();
            if (this.onEvent) this.onEvent('gluck');

            if (this.gluckCount >= 3) {
                this._finishDive();
            }
        }

        _finishDive() {
            this.phase = 'surfaced';
            this.surfaceTimer = 1.8;
            const lane = this.lanes[this.currentIdx];
            const finalSec = Math.round(this.diveTime * 10) / 10;
            lane.timeSec = finalSec;
            lane.state = 'done';
            lane.y = WATER_Y + 54; // Kopf schaut über Wasser, Körper bleibt unter dem Wasser-Overlay

            this.results.push({
                charIdx: lane.charIdx,
                swimmer: lane.swimmer,
                stringInfo: lane.stringInfo,
                timeSec: finalSec
            });
            if (this.audio) this.audio.playSurface();
        }

        _update(dt) {
            const activeLane = this.lanes[this.currentIdx];

            // Kamera-Schwenk für schmales Smartphone-Hochformat
            if (this.compactMobile && this.isPortrait && this.phase !== 'podium') {
                const laneCenter = this.currentIdx * 320 + 160;
                const viewWorldW = (SCENE_H * this.width) / this.height; // ca. 563 px in Szene-Koordinaten
                const targetCam = Math.max(0, Math.min(SCENE_W - viewWorldW, laneCenter - viewWorldW / 2));
                this.cameraX += (targetCam - this.cameraX) * Math.min(1, dt * 6);
            } else {
                this.cameraX = 0;
            }

            // Spritzer updaten
            this.splashes = this.splashes.filter((s) => {
                s.x += s.vx * dt;
                s.y += s.vy * dt;
                s.vy += 320 * dt;
                s.life -= dt;
                return s.life > 0;
            });

            if (this.phase === 'diving_in') {
                this.diveTime += dt;
                this.jumpProgress += dt * 2.8;
                if (activeLane) {
                    const t = Math.min(1, this.jumpProgress);
                    activeLane.y = DECK_Y + (DIVE_Y - DECK_Y) * t;
                }
                if (this.jumpProgress >= 1) {
                    this.phase = 'underwater';
                    if (activeLane) activeLane.y = DIVE_Y;
                }
            } else if (this.phase === 'underwater') {
                this.diveTime += dt;
                if (activeLane) {
                    activeLane.y = DIVE_Y + Math.sin(this.diveTime * 2.6) * 5;
                }
                if (this.gluckBubbleTimer > 0) this.gluckBubbleTimer = Math.max(0, this.gluckBubbleTimer - dt);
                if (this.gluckCooldown > 0) this.gluckCooldown = Math.max(0, this.gluckCooldown - dt);

                // Luftblasen erzeugen
                if (Math.random() < dt * 7) {
                    this.bubbles.push({
                        x: this.currentIdx * 320 + 160 + (Math.random() - 0.5) * 24,
                        y: DIVE_Y - 26,
                        r: 3 + Math.random() * 4.5,
                        vy: 55 + Math.random() * 45
                    });
                }
                this.bubbles = this.bubbles.filter((b) => {
                    b.y -= b.vy * dt;
                    b.x += Math.sin(b.y * 0.06) * 14 * dt;
                    return b.y > WATER_Y - 12;
                });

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
                        this.lanes[this.currentIdx].state = 'active';
                        this._resetActiveTimers();
                    }
                }
            } else if (this.phase === 'podium') {
                this.podiumTimer += dt;
                if (this.podiumTimer >= 0.85 && !this.flashTriggered) {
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
            this.confetti = Array.from({ length: 46 }, () => ({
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

            // Kamera-Transformation für Desktop/iPad (1:1 auf 1280x720) oder Handy-Zoom-Schwenk
            const scale = h / SCENE_H;
            ctx.save();
            ctx.scale(scale, scale);
            ctx.translate(-this.cameraX, 0);

            // EBENE 1: Leeres Hallenbad-Hintergrundbild
            if (PoolSpriteCache.bgImage) {
                ctx.drawImage(PoolSpriteCache.bgImage, 0, 0, SCENE_W, SCENE_H);
            } else {
                ctx.fillStyle = '#fef3c7';
                ctx.fillRect(0, 0, SCENE_W, WATER_Y);
                ctx.fillStyle = '#38bdf8';
                ctx.fillRect(0, WATER_Y, SCENE_W, SCENE_H - WATER_Y);
            }

            // EBENE 2: Alle 4 Schwimmer in ihren Bahnen
            this.lanes.forEach((lane, idx) => {
                const cx = idx * 320 + 160;
                let pose = 'stand';
                if (lane.state === 'active') {
                    if (this.phase === 'diving_in' || this.phase === 'underwater') {
                        pose = this.gluckBubbleTimer > 0 ? 'react' : 'underwater';
                    }
                } else if (lane.state === 'done') {
                    pose = 'react';
                }

                const sprite = PoolSpriteCache.getSprite(lane.charIdx, pose);
                const targetH = lane.swimmer.heightPx;
                // Wenn underwater: liegende Taucherpose etwas flacher zeichnen
                const drawH = pose === 'underwater' ? Math.round(targetH * 0.62) : targetH;

                if (sprite) {
                    const dw = sprite.width * (drawH / sprite.height);
                    const footY = lane.y;
                    ctx.save();
                    if (lane.state === 'waiting') ctx.globalAlpha = 0.92;
                    ctx.drawImage(sprite, cx - dw / 2, footY - drawH, dw, drawH);

                    // Stufenlose Gesichts-Röte bei schwächer werdendem Bogen unter Wasser
                    if (lane.state === 'active' && this.phase === 'underwater' && this.redness > 0.08) {
                        const headX = cx + dw * 0.24;
                        const headY = footY - drawH * 0.55;
                        const rad = ctx.createRadialGradient(headX, headY, 2, headX, headY, 26);
                        rad.addColorStop(0, `rgba(239, 68, 68, ${Math.min(0.65, this.redness * 0.72)})`);
                        rad.addColorStop(1, 'rgba(239, 68, 68, 0)');
                        ctx.fillStyle = rad;
                        ctx.beginPath();
                        ctx.arc(headX, headY, 26, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    ctx.restore();
                }

                // Zeit-Tafel bei fertigen Schwimmern in ihrer Bahn
                if (lane.state === 'done' && lane.timeSec !== null) {
                    ctx.save();
                    ctx.fillStyle = '#ffffff';
                    ctx.strokeStyle = '#0f172a';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.roundRect(cx - 46, WATER_Y - 126, 92, 36, 8);
                    ctx.fill();
                    ctx.stroke();
                    ctx.fillStyle = '#0f172a';
                    ctx.font = '900 18px "Segoe UI", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(`${lane.timeSec.toFixed(1)} s`, cx, WATER_Y - 108);
                    ctx.restore();
                }
            });

            // EBENE 3: Halbtransparentes vorderes Wasser-Overlay + Luftblasen + Spritzer
            ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
            ctx.fillRect(0, WATER_Y, SCENE_W, SCENE_H - WATER_Y);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(0, WATER_Y);
            ctx.lineTo(SCENE_W, WATER_Y);
            ctx.stroke();

            // Luftblasen
            ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
            ctx.strokeStyle = '#0c4a6e';
            ctx.lineWidth = 1.5;
            for (const b of this.bubbles) {
                ctx.beginPath();
                ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }

            // Wasserspritzer beim Sprung
            ctx.fillStyle = '#e0f2fe';
            for (const s of this.splashes) {
                ctx.beginPath();
                ctx.arc(s.x, s.y, 4, 0, Math.PI * 2);
                ctx.fill();
            }

            // „Gluck!“ Comicblase
            if (this.gluckBubbleTimer > 0) {
                const cx = this.currentIdx * 320 + 160;
                this._drawCartoonBubble(ctx, cx + 48, WATER_Y + 60, 'Gluck!');
            }

            // Aktive Bahn-Markierung am oberen Beckenrand & Bahnen-Schilder
            this.lanes.forEach((lane, idx) => {
                const cx = idx * 320 + 160;
                const isActive = idx === this.currentIdx;
                ctx.fillStyle = isActive ? lane.stringInfo.color : 'rgba(15, 23, 42, 0.72)';
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.roundRect(cx - 88, 62, 176, 30, 8);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = isActive ? '#0f172a' : '#f8fafc';
                ctx.font = '800 14px "Segoe UI", sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(`${lane.stringInfo.short} · ${lane.swimmer.name.split(' ').pop()}`, cx, 77);
            });

            ctx.restore();

            // Top-HUD (in Bildschirm-Pixeln)
            const activeLane = this.lanes[this.currentIdx];
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            ctx.fillRect(0, 0, w, 52);
            if (activeLane) {
                ctx.fillStyle = activeLane.stringInfo.color;
                ctx.font = `900 ${this.compactMobile ? 15 : 19}px "Segoe UI", sans-serif`;
                ctx.textAlign = 'left';
                ctx.textBaseline = 'middle';
                ctx.fillText(`🎻 ${activeLane.stringInfo.name} (${activeLane.stringInfo.short}) · ${activeLane.swimmer.name}`, 18, 26);

                ctx.textAlign = 'right';
                ctx.fillStyle = '#f8fafc';
                const statusTxt = this.phase === 'waiting_jump'
                    ? `Spiele ${activeLane.stringInfo.short} zum Sprung!`
                    : `⏱ ${this.diveTime.toFixed(1)} s  |  💧 ${this.gluckCount}/3`;
                ctx.fillText(statusTxt, w - 18, 26);
            }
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
            if (PoolSpriteCache.bgImage) {
                ctx.drawImage(PoolSpriteCache.bgImage, 0, 0, w, h);
                ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
                ctx.fillRect(0, 0, w, h);
            } else {
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(0, 0, w, h);
            }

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
            const heights = [115, 165, 90];
            const medals = ['🥈', '🥇', '🥉'];
            const baseY = h - 75;
            const stepW = this.compactMobile ? 120 : 175;
            const startX = w * 0.42 - stepW * 1.5;

            order.forEach((rankIdx, slot) => {
                const res = this.results[rankIdx];
                if (!res) return;
                const px = startX + slot * stepW;
                const ph = heights[slot];
                ctx.fillStyle = '#e2e8f0';
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 3;
                ctx.fillRect(px + 6, baseY - ph, stepW - 12, ph);
                ctx.strokeRect(px + 6, baseY - ph, stepW - 12, ph);

                const sprite = PoolSpriteCache.getSprite(res.charIdx, 'stand');
                if (sprite) {
                    const sh = Math.min(135, res.swimmer.heightPx * 0.9);
                    const sw = sprite.width * (sh / sprite.height);
                    ctx.drawImage(sprite, px + stepW / 2 - sw / 2, baseY - ph - sh, sw, sh);
                }

                ctx.fillStyle = '#0f172a';
                ctx.font = '900 18px "Segoe UI", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`${medals[slot]} ${res.timeSec.toFixed(1)}s`, px + stepW / 2, baseY - ph + 32);
                ctx.font = '700 13px "Segoe UI", sans-serif';
                ctx.fillText(`${res.stringInfo.short} · ${res.swimmer.name.split(' ').pop()}`, px + stepW / 2, baseY - ph + 56);
            });

            // Platz 4 als Fotograf hinter dem hölzernen Dreibein-Fotoapparat
            const fourth = this.results[3];
            if (fourth) {
                const fx = w * 0.82;
                const sprite4 = PoolSpriteCache.getSprite(fourth.charIdx, 'stand');
                if (sprite4) {
                    const sh = Math.min(135, fourth.swimmer.heightPx * 0.9);
                    const sw = sprite4.width * (sh / sprite4.height);
                    ctx.drawImage(sprite4, fx + 10, baseY - sh, sw, sh);
                }
                // Dreibein-Stativ & Holzkamera mit schwarzem Tuch
                ctx.strokeStyle = '#78350f';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.moveTo(fx - 26, baseY - 64);
                ctx.lineTo(fx - 44, baseY);
                ctx.moveTo(fx - 26, baseY - 64);
                ctx.lineTo(fx - 8, baseY);
                ctx.stroke();
                ctx.fillStyle = '#92400e';
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 2.5;
                ctx.fillRect(fx - 44, baseY - 90, 36, 26);
                ctx.strokeRect(fx - 44, baseY - 90, 36, 26);
                ctx.fillStyle = '#111827';
                ctx.fillRect(fx - 8, baseY - 86, 22, 22); // schwarzes Tuch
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
                } else if (this.phase === 'underwater' || this.phase === 'diving_in') {
                    this.currentSignalOk = true;
                    this.silenceTimer = 0;
                }
            });
            window.addEventListener('pointerup', () => {
                this._pointerDown = false;
                if (this.touchControlEnabled && (this.phase === 'underwater' || this.phase === 'diving_in')) {
                    this.currentSignalOk = false;
                }
            });
        }

        static renderPreview(canvas) {
            if (!canvas) return;
            PoolSpriteCache.ensureLoaded();
            const ctx = canvas.getContext('2d');
            const w = canvas.width;
            const h = canvas.height;
            ctx.clearRect(0, 0, w, h);
            if (PoolSpriteCache.bgImage) {
                ctx.drawImage(PoolSpriteCache.bgImage, 0, 0, w, h);
            } else {
                ctx.fillStyle = '#bae6fd';
                ctx.fillRect(0, 0, w, h);
            }
            ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
            ctx.fillRect(0, h - 36, w, 36);
            ctx.fillStyle = '#ffffff';
            ctx.font = '800 14px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('🏊‍♂️ 4 Bahnen (A3 · D3 · G2 · C2) · 12 Retro-Cartoon-Schwimmer', w / 2, h - 13);
        }
    }

    global.BogenTaucherGame = BogenTaucherGame;
})(window);

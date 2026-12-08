/**
 * museumGame.js – „🚨 Museums-Wächter“ (museumswaechter)
 * Prozedurales Comic-Gehör- & Intonationsspiel für Cello (1. Lage).
 *
 * Obere Hälfte: 4 dunkle horizontale Museumsgänge (A, D, G, C – von oben nach unten).
 * Untere Hälfte: Passendes Comic-Alarmpult mit kontinuierlichem Zeigefinger.
 */
(function (global) {
    'use strict';

    // 4 Cello-Saiten von oben nach unten (wie beim Blick auf ein Griffbrett)
    // Jede Saite hat 5 Töne der 1. Lage (Leersaite + 4 Griffpositionen).
    const MUSEUM_STRINGS = [
        {
            name: 'A',
            color: '#f59e0b',
            notes: [
                { midi: 57, label: 'A3', finger: '0' },
                { midi: 59, label: 'H3', finger: '1' },
                { midi: 60, label: 'C4', finger: '2' },
                { midi: 61, label: 'C#4', finger: '3' },
                { midi: 62, label: 'D4', finger: '4' }
            ]
        },
        {
            name: 'D',
            color: '#3b82f6',
            notes: [
                { midi: 50, label: 'D3', finger: '0' },
                { midi: 52, label: 'E3', finger: '1' },
                { midi: 53, label: 'F3', finger: '2' },
                { midi: 54, label: 'F#3', finger: '3' },
                { midi: 55, label: 'G3', finger: '4' }
            ]
        },
        {
            name: 'G',
            color: '#10b981',
            notes: [
                { midi: 43, label: 'G2', finger: '0' },
                { midi: 45, label: 'A2', finger: '1' },
                { midi: 46, label: 'B2', finger: '2' },
                { midi: 47, label: 'H2', finger: '3' },
                { midi: 48, label: 'C3', finger: '4' }
            ]
        },
        {
            name: 'C',
            color: '#ec4899',
            notes: [
                { midi: 36, label: 'C2', finger: '0' },
                { midi: 38, label: 'D2', finger: '1' },
                { midi: 39, label: 'Es2', finger: '2' },
                { midi: 40, label: 'E2', finger: '3' },
                { midi: 41, label: 'F2', finger: '4' }
            ]
        }
    ];

    const BUBBLE_WORDS = [
        { text: 'Knarz!', kind: 'knarz' },
        { text: 'Uff!', kind: 'uff' },
        { text: 'Hust!', kind: 'hust' },
        { text: 'Klirr!', kind: 'klirr' }
    ];

    const THEMES = {
        egypt: {
            id: 'egypt',
            name: 'Ägyptisches Museum',
            wallTop: '#2a1f14',
            wallBot: '#1a120b',
            corridorBg: '#23180f',
            corridorBorder: '#78552b',
            consoleBg: '#4a3723',
            consoleRim: '#d97706',
            btnFill: '#6b4f2d',
            btnActive: '#f59e0b',
            btnText: '#fef3c7',
            accent: '#fbbf24',
            exhibits: ['Sarkophag', 'Skarabäus', 'Kanope', 'Pharao', 'Sphinx']
        },
        music: {
            id: 'music',
            name: 'Musik-Museum',
            wallTop: '#28111b',
            wallBot: '#160910',
            corridorBg: '#1e0d15',
            corridorBorder: '#7f1d1d',
            consoleBg: '#3f1d12',
            consoleRim: '#b45309',
            btnFill: '#5c2b1a',
            btnActive: '#eab308',
            btnText: '#fef9c3',
            accent: '#facc15',
            exhibits: ['Stradivari', 'Metronom', 'Grammophon', 'Beethoven', 'Horn']
        },
        scifi: {
            id: 'scifi',
            name: 'Sci-Fi-Museum',
            wallTop: '#0b1526',
            wallBot: '#050a14',
            corridorBg: '#0c192c',
            corridorBorder: '#0284c7',
            consoleBg: '#0f172a',
            consoleRim: '#22d3ee',
            btnFill: '#1e293b',
            btnActive: '#38bdf8',
            btnText: '#e0f2fe',
            accent: '#22d3ee',
            exhibits: ['Artefakt', 'Kristall', 'Roboter', 'Laser', 'Kapsel']
        }
    };

    function midiToFreq(midi) {
        return 440 * Math.pow(2, (midi - 69) / 12);
    }

    class MuseumGame {
        constructor(canvas, options = {}) {
            this.canvas = canvas;
            this.ctx = canvas.getContext('2d');
            this.audio = options.audio || null;
            this.onEvent = typeof options.onEvent === 'function' ? options.onEvent : null;
            this.onGameOver = typeof options.onGameOver === 'function' ? options.onGameOver : null;

            this.compactMobile = false;
            this.isPortrait = false;
            this.width = 1280;
            this.height = 720;

            this.themeId = 'egypt';
            this.hintDifficulty = 'easy'; // 'easy' | 'medium' | 'pro'
            this.alarmPauseSec = 4; // 2 | 4 | 8
            this.touchControlEnabled = false;

            this.running = false;
            this.paused = false;
            this._rafId = null;
            this._lastTs = 0;

            // Spielzustand
            this.score = 0;
            this.round = 1;
            this.thief = { stringIdx: 1, colIdx: 2 }; // Aktuelles Versteck
            this.prevThief = null;

            // Alarm-Rhythmus
            this.alarmTimer = 0;
            this.alarmActive = false; // 1.0s Ton läuft
            this.alarmBlinkPhase = 0;

            // Kontinuierlicher Finger über dem Pult
            this.finger = {
                rowFloat: 1.0,
                colFloat: 2.0,
                targetRow: 1.0,
                targetCol: 2.0,
                active: false,
                cents: 0,
                detectedMidi: null,
                holdTimer: 0,
                holdKey: null,
                pressAnim: 0
            };

            // Decken-Spot
            this.spotlight = {
                active: false,
                stringIdx: -1,
                colIdx: -1,
                timer: 0,
                cooldown: 0
            };

            // Treffer / Polizei-Animation
            this.arrestAnim = {
                active: false,
                timer: 0,
                copX: -80,
                stringIdx: 0,
                colIdx: 0
            };

            // Anti-Slide-Kurzschluss
            this.slideHistory = []; // { key, ts }
            this.shortCircuit = {
                active: false,
                timer: 0,
                fleeBubbleTimer: 0,
                fleePos: { stringIdx: 0, colIdx: 0 }
            };

            // Comic-Sprechblasen
            this.bubble = {
                active: false,
                text: '',
                x: 0,
                y: 0,
                timer: 0
            };
            this.nextBubbleTimer = 2.0;

            // Pointer/Touch-Steuerung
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
            if (!this.paused) {
                this._lastTs = performance.now();
            }
        }

        start({ theme = 'egypt', hintDifficulty = 'easy', alarmPauseSec = 4, touchControl = false } = {}) {
            this.themeId = THEMES[theme] ? theme : 'egypt';
            this.hintDifficulty = ['easy', 'medium', 'pro'].includes(hintDifficulty) ? hintDifficulty : 'easy';
            this.alarmPauseSec = [2, 4, 8].includes(Number(alarmPauseSec)) ? Number(alarmPauseSec) : 4;
            this.touchControlEnabled = !!touchControl;

            this.score = 0;
            this.round = 1;
            this.paused = false;
            this.running = true;

            this.spotlight = { active: false, stringIdx: -1, colIdx: -1, timer: 0, cooldown: 0 };
            this.arrestAnim = { active: false, timer: 0, copX: -80, stringIdx: 0, colIdx: 0 };
            this.shortCircuit = { active: false, timer: 0, fleeBubbleTimer: 0, fleePos: { stringIdx: 0, colIdx: 0 } };
            this.bubble = { active: false, text: '', x: 0, y: 0, timer: 0 };
            this.slideHistory = [];

            this._spawnThief();
            // Alarm direkt beim Start einmal abspielen
            this.alarmTimer = 0.25;
            this.alarmActive = false;
            this.nextBubbleTimer = 1.6;

            this._lastTs = performance.now();
            if (this._rafId) cancelAnimationFrame(this._rafId);
            const loop = (ts) => {
                if (!this.running) return;
                const dt = Math.min(0.05, Math.max(0.001, (ts - this._lastTs) / 1000));
                this._lastTs = ts;
                if (!this.paused) {
                    this._update(dt, ts);
                }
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

        _spawnThief() {
            let sIdx, cIdx;
            let guard = 0;
            do {
                sIdx = Math.floor(Math.random() * MUSEUM_STRINGS.length);
                cIdx = Math.floor(Math.random() * MUSEUM_STRINGS[sIdx].notes.length);
                guard++;
            } while (
                guard < 20 &&
                this.prevThief &&
                this.prevThief.stringIdx === sIdx &&
                this.prevThief.colIdx === cIdx
            );
            this.thief = { stringIdx: sIdx, colIdx: cIdx };
            this.prevThief = { ...this.thief };
        }

        /**
         * Wird von app.js mit der Live-YIN-Tonerkennung aufgerufen.
         */
        onPitchSample(freq, midi, cents, clarity) {
            if (freq && typeof freq === 'object') {
                const res = freq;
                freq = res.frequency ?? res.freq;
                midi = res.midi;
                cents = res.cents;
                clarity = res.confidence ?? res.clarity;
            }
            if (!this.running || this.paused) return;
            if (!Number.isFinite(freq) || freq <= 0 || !Number.isFinite(midi)) {
                this.finger.active = false;
                this.finger.holdTimer = 0;
                return;
            }

            // Finde den nächstgelegenen Knopf auf dem 4x5-Pult
            const exactMidi = midi + (Number.isFinite(cents) ? cents / 100 : 0);
            let bestS = 0;
            let bestC = 0;
            let bestDiff = Infinity;

            for (let s = 0; s < MUSEUM_STRINGS.length; s++) {
                const notes = MUSEUM_STRINGS[s].notes;
                for (let c = 0; c < notes.length; c++) {
                    const diff = Math.abs(exactMidi - notes[c].midi);
                    if (diff < bestDiff) {
                        bestDiff = diff;
                        bestS = s;
                        bestC = c;
                    }
                }
            }

            const targetNote = MUSEUM_STRINGS[bestS].notes[bestC];
            const centsOff = (exactMidi - targetNote.midi) * 100;

            // Kontinuierliche Position: Spalte + feiner Cent-Versatz
            this.finger.targetRow = bestS;
            this.finger.targetCol = Math.max(-0.35, Math.min(4.35, bestC + (centsOff / 100) * 0.45));
            this.finger.active = true;
            this.finger.cents = centsOff;
            this.finger.detectedMidi = targetNote.midi;

            this._trackSlideAndHold(bestS, bestC, centsOff);
        }

        onPreSteerHint(deltaSemitones) {
            if (!this.running || this.paused || !Number.isFinite(deltaSemitones)) return;
            if (Math.abs(deltaSemitones) < 0.15) return;
            this.finger.targetCol = Math.max(-0.3, Math.min(4.3, this.finger.targetCol + deltaSemitones * 0.12));
        }

        _trackSlideAndHold(sIdx, cIdx, centsOff) {
            const now = performance.now();
            const key = `${sIdx}:${cIdx}`;

            // Anti-Slide-Kurzschluss: 3 benachbarte/verschiedene Knöpfe in 1.5s überstrichen
            const last = this.slideHistory[this.slideHistory.length - 1];
            if (!last || last.key !== key) {
                this.slideHistory.push({ key, ts: now });
            }
            this.slideHistory = this.slideHistory.filter((item) => now - item.ts <= 1500);
            const uniqueKeys = new Set(this.slideHistory.map((item) => item.key));
            if (uniqueKeys.size >= 3 && !this.shortCircuit.active && !this.arrestAnim.active) {
                this._triggerShortCircuit();
                this.slideHistory = [];
                return;
            }

            // Licht-Aktivierung: ±12 Cent sauber halten, wenn kein Licht aktiv & kein Cooldown
            if (
                Math.abs(centsOff) <= 12 &&
                !this.spotlight.active &&
                this.spotlight.cooldown <= 0 &&
                !this.shortCircuit.active &&
                !this.arrestAnim.active
            ) {
                if (this.finger.holdKey === key) {
                    // holdTimer wird in _update() hochgezählt
                } else {
                    this.finger.holdKey = key;
                    this.finger.holdTimer = 0;
                }
            } else {
                this.finger.holdKey = null;
                this.finger.holdTimer = 0;
            }
        }

        _triggerSpotlight(sIdx, cIdx) {
            this.spotlight.active = true;
            this.spotlight.stringIdx = sIdx;
            this.spotlight.colIdx = cIdx;
            this.spotlight.timer = 1.5;
            this.finger.pressAnim = 1.0;

            if (this.audio) this.audio.playSpotlightClick();
            if (this.onEvent) this.onEvent('spotlight');

            // Treffer prüfen
            if (this.thief.stringIdx === sIdx && this.thief.colIdx === cIdx) {
                this._triggerArrest(sIdx, cIdx);
            }
        }

        _triggerArrest(sIdx, cIdx) {
            this.arrestAnim.active = true;
            this.arrestAnim.timer = 1.65;
            this.arrestAnim.copX = -70;
            this.arrestAnim.stringIdx = sIdx;
            this.arrestAnim.colIdx = cIdx;
            this.score += 1;
            this.round += 1;

            if (this.audio) this.audio.playSirenArrest();
            if (this.onEvent) this.onEvent('arrest');
        }

        _triggerShortCircuit() {
            this.shortCircuit.active = true;
            this.shortCircuit.timer = 0.85;
            this.shortCircuit.fleeBubbleTimer = 1.25;
            this.shortCircuit.fleePos = { ...this.thief };

            if (this.audio) {
                this.audio.playShortCircuit();
                setTimeout(() => {
                    if (this.running && this.audio) this.audio.playFootsteps();
                }, 260);
            }
            if (this.onEvent) this.onEvent('shortcircuit');

            // Dieb flieht an ein neues Exponat mit neuem Zielton
            this._spawnThief();
            this.alarmTimer = 0.9;
            this.alarmActive = false;
        }

        _update(dt) {
            this.alarmBlinkPhase += dt * 4.2;

            // Kontinuierliches Gleiten des Comic-Zeigefingers
            const lerpRate = Math.min(1, dt * 18);
            this.finger.rowFloat += (this.finger.targetRow - this.finger.rowFloat) * lerpRate;
            this.finger.colFloat += (this.finger.targetCol - this.finger.colFloat) * lerpRate;
            if (this.finger.pressAnim > 0) {
                this.finger.pressAnim = Math.max(0, this.finger.pressAnim - dt * 3.5);
            }

            // Finger-Haltezeit für Licht-Aktivierung (ca. 0.26s sauber innerhalb ±12 Cent)
            if (this.finger.active && this.finger.holdKey && !this.spotlight.active && this.spotlight.cooldown <= 0) {
                this.finger.holdTimer += dt;
                if (this.finger.holdTimer >= 0.26) {
                    const [sStr, cStr] = this.finger.holdKey.split(':');
                    this.finger.holdTimer = 0;
                    this.finger.holdKey = null;
                    this._triggerSpotlight(Number(sStr), Number(cStr));
                }
            }

            // Decken-Spot Timer & Cooldown
            if (this.spotlight.active) {
                this.spotlight.timer -= dt;
                if (this.spotlight.timer <= 0) {
                    this.spotlight.active = false;
                    this.spotlight.cooldown = 0.4;
                }
            } else if (this.spotlight.cooldown > 0) {
                this.spotlight.cooldown = Math.max(0, this.spotlight.cooldown - dt);
            }

            // Treffer / Polizei-Animation
            if (this.arrestAnim.active) {
                this.arrestAnim.timer -= dt;
                this.arrestAnim.copX += dt * 560;
                if (this.arrestAnim.timer <= 0) {
                    this.arrestAnim.active = false;
                    this._spawnThief();
                    this.alarmTimer = 0.4;
                    this.alarmActive = false;
                }
            }

            // Kurzschluss-Animation
            if (this.shortCircuit.active) {
                this.shortCircuit.timer -= dt;
                if (this.shortCircuit.timer <= 0) {
                    this.shortCircuit.active = false;
                }
            }
            if (this.shortCircuit.fleeBubbleTimer > 0) {
                this.shortCircuit.fleeBubbleTimer = Math.max(0, this.shortCircuit.fleeBubbleTimer - dt);
            }

            // Automatischer Alarm-Rhythmus (1.0s Ton + 2s/4s/8s Pause)
            if (!this.arrestAnim.active) {
                this.alarmTimer -= dt;
                if (this.alarmTimer <= 0) {
                    if (!this.alarmActive) {
                        this.alarmActive = true;
                        this.alarmTimer = 1.0; // Exakt 1 Sekunde Alarm-Ton
                        const targetNote = MUSEUM_STRINGS[this.thief.stringIdx].notes[this.thief.colIdx];
                        if (this.audio) {
                            this.audio.playAlarmTone(midiToFreq(targetNote.midi));
                        }
                    } else {
                        this.alarmActive = false;
                        this.alarmTimer = this.alarmPauseSec;
                    }
                }
            }

            // Comic-Sprechblasen des Diebes (je nach Schwierigkeit)
            if (this.hintDifficulty !== 'pro' && !this.arrestAnim.active) {
                if (this.bubble.active) {
                    this.bubble.timer -= dt;
                    if (this.bubble.timer <= 0) this.bubble.active = false;
                } else {
                    this.nextBubbleTimer -= dt;
                    if (this.nextBubbleTimer <= 0) {
                        this._spawnThiefBubble();
                        this.nextBubbleTimer = this.hintDifficulty === 'easy' ? 2.6 : 3.4;
                    }
                }
            } else {
                this.bubble.active = false;
            }
        }

        _spawnThiefBubble() {
            const layout = this._getLayout();
            const pos = this._getExhibitPos(this.thief.stringIdx, this.thief.colIdx, layout);
            const word = BUBBLE_WORDS[Math.floor(Math.random() * BUBBLE_WORDS.length)];
            const jitterX = this.hintDifficulty === 'easy' ? (Math.random() - 0.5) * 44 : (Math.random() - 0.5) * 240;
            const jitterY = this.hintDifficulty === 'easy' ? (Math.random() - 0.5) * 26 : (Math.random() - 0.5) * 140;

            this.bubble = {
                active: true,
                text: word.text,
                x: Math.max(90, Math.min(this.width - 90, pos.x + jitterX)),
                y: Math.max(70, Math.min(layout.museumBottom - 30, pos.y - 26 + jitterY)),
                timer: 1.35
            };
            if (this.audio) this.audio.playBubbleSfx(word.kind);
        }

        _getLayout() {
            const w = this.width;
            const h = this.height;
            const hudH = this.compactMobile ? 54 : 58;
            const museumTop = hudH;
            const museumBottom = Math.floor(h * 0.56);
            const consoleTop = museumBottom + 8;
            const consoleBottom = h - 12;
            const padX = this.compactMobile ? 46 : 86;
            const usableW = w - padX * 2;
            const rowH = (museumBottom - museumTop - 16) / 4;
            const btnRowH = (consoleBottom - consoleTop - 36) / 4;
            const colW = usableW / 5;
            return { w, h, hudH, museumTop, museumBottom, consoleTop, consoleBottom, padX, usableW, rowH, btnRowH, colW };
        }

        _getExhibitPos(sIdx, cIdx, layout) {
            const x = layout.padX + (cIdx + 0.5) * layout.colW;
            const y = layout.museumTop + 8 + (sIdx + 0.68) * layout.rowH;
            return { x, y };
        }

        _getButtonRect(sIdx, cIdx, layout) {
            const gap = this.compactMobile ? 6 : 10;
            const bw = layout.colW - gap;
            const bh = layout.btnRowH - 6;
            const x = layout.padX + cIdx * layout.colW + gap / 2;
            const y = layout.consoleTop + 26 + sIdx * layout.btnRowH;
            return { x, y, w: bw, h: bh };
        }

        _render() {
            const ctx = this.ctx;
            const theme = THEMES[this.themeId] || THEMES.egypt;
            const layout = this._getLayout();

            ctx.clearRect(0, 0, layout.w, layout.h);

            // 1. Dunkles Museum (obere Hälfte)
            const wallGrad = ctx.createLinearGradient(0, layout.museumTop, 0, layout.museumBottom);
            wallGrad.addColorStop(0, theme.wallTop);
            wallGrad.addColorStop(1, theme.wallBot);
            ctx.fillStyle = wallGrad;
            ctx.fillRect(0, 0, layout.w, layout.museumBottom);

            // 4 horizontale Gänge (A, D, G, C)
            for (let s = 0; s < 4; s++) {
                const gy = layout.museumTop + 8 + s * layout.rowH;
                ctx.fillStyle = theme.corridorBg;
                ctx.strokeStyle = theme.corridorBorder;
                ctx.lineWidth = 2.5;
                ctx.fillRect(layout.padX - 18, gy + 2, layout.usableW + 36, layout.rowH - 6);
                ctx.strokeRect(layout.padX - 18, gy + 2, layout.usableW + 36, layout.rowH - 6);

                // Saiten-Label links
                ctx.fillStyle = MUSEUM_STRINGS[s].color;
                ctx.font = `900 ${this.compactMobile ? 16 : 20}px "Segoe UI", sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(MUSEUM_STRINGS[s].name, layout.padX - 32, gy + layout.rowH * 0.5);

                // Exponate entlang des Gangs
                for (let c = 0; c < 5; c++) {
                    const pos = this._getExhibitPos(s, c, layout);
                    this._drawExhibit(ctx, pos.x, pos.y, theme, c);
                }
            }

            // Decken-Spot (Lichtkegel)
            if (this.spotlight.active) {
                const pos = this._getExhibitPos(this.spotlight.stringIdx, this.spotlight.colIdx, layout);
                const topY = layout.museumTop + 8 + this.spotlight.stringIdx * layout.rowH + 4;
                const spotGrad = ctx.createRadialGradient(pos.x, pos.y - 10, 6, pos.x, pos.y, 76);
                spotGrad.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
                spotGrad.addColorStop(1, 'rgba(254, 240, 138, 0.0)');
                ctx.fillStyle = spotGrad;
                ctx.beginPath();
                ctx.moveTo(pos.x - 14, topY);
                ctx.lineTo(pos.x + 14, topY);
                ctx.lineTo(pos.x + 56, pos.y + 22);
                ctx.lineTo(pos.x - 56, pos.y + 22);
                ctx.closePath();
                ctx.fill();
            }

            // Dieb (sichtbar im Lichtkegel oder bei Festnahme; sonst Schattenumriss im Dunkeln)
            const thiefPos = this._getExhibitPos(this.thief.stringIdx, this.thief.colIdx, layout);
            const thiefLit =
                (this.spotlight.active &&
                    this.spotlight.stringIdx === this.thief.stringIdx &&
                    this.spotlight.colIdx === this.thief.colIdx) ||
                this.arrestAnim.active;
            this._drawThief(ctx, thiefPos.x + 16, thiefPos.y - 4, thiefLit, this.arrestAnim.active);

            // Fliehender Dieb Blase („😱❗“)
            if (this.shortCircuit.fleeBubbleTimer > 0) {
                const fp = this._getExhibitPos(this.shortCircuit.fleePos.stringIdx, this.shortCircuit.fleePos.colIdx, layout);
                this._drawComicBubble(ctx, fp.x, fp.y - 36, '😱❗');
            }

            // Polizei-Animation bei Treffer
            if (this.arrestAnim.active) {
                const cy = layout.museumTop + 8 + (this.arrestAnim.stringIdx + 0.58) * layout.rowH;
                this._drawCop(ctx, Math.min(thiefPos.x - 18, this.arrestAnim.copX), cy);
            }

            // Comic-Sprechblase („Knarz!“, „Uff!“, etc.)
            if (this.bubble.active) {
                this._drawComicBubble(ctx, this.bubble.x, this.bubble.y, this.bubble.text);
            }

            // 2. Comic-Alarmpult (untere Hälfte)
            this._drawConsole(ctx, theme, layout);

            // 3. HUD & Alarmanlage (oben)
            this._drawHud(ctx, theme, layout);
        }

        _drawExhibit(ctx, x, y, theme, colIdx) {
            // Podest
            ctx.fillStyle = '#334155';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.5;
            ctx.fillRect(x - 18, y + 4, 36, 14);
            ctx.strokeRect(x - 18, y + 4, 36, 14);

            // Thematisches Comic-Exponat
            ctx.fillStyle = theme.accent;
            ctx.strokeStyle = '#090d16';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            if (colIdx % 3 === 0) {
                ctx.arc(x, y - 8, 11, 0, Math.PI * 2);
            } else if (colIdx % 3 === 1) {
                ctx.rect(x - 9, y - 20, 18, 22);
            } else {
                ctx.moveTo(x, y - 22);
                ctx.lineTo(x + 12, y + 2);
                ctx.lineTo(x - 12, y + 2);
                ctx.closePath();
            }
            ctx.fill();
            ctx.stroke();
        }

        _drawThief(ctx, x, y, lit, frozen) {
            ctx.save();
            ctx.globalAlpha = lit ? 1.0 : 0.16;
            // Körper
            ctx.fillStyle = '#111827';
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(x, y - 14, 9, 0, Math.PI * 2); // Kopf
            ctx.fill();
            ctx.stroke();
            // Augenmaske
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(x - 6, y - 17, 12, 4);
            // Torso
            ctx.fillStyle = '#1f2937';
            ctx.fillRect(x - 8, y - 4, 16, 18);
            ctx.strokeRect(x - 8, y - 4, 16, 18);
            if (frozen) {
                // Hände hoch!
                ctx.strokeStyle = '#fef08a';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(x - 8, y);
                ctx.lineTo(x - 16, y - 16);
                ctx.moveTo(x + 8, y);
                ctx.lineTo(x + 16, y - 16);
                ctx.stroke();
            }
            ctx.restore();
        }

        _drawCop(ctx, x, y) {
            ctx.save();
            ctx.fillStyle = '#1d4ed8';
            ctx.strokeStyle = '#090d16';
            ctx.lineWidth = 2.5;
            ctx.fillRect(x - 10, y - 6, 20, 20);
            ctx.strokeRect(x - 10, y - 6, 20, 20);
            ctx.fillStyle = '#fde68a';
            ctx.beginPath();
            ctx.arc(x, y - 14, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Mütze
            ctx.fillStyle = '#1e3a8a';
            ctx.fillRect(x - 9, y - 23, 18, 6);
            ctx.restore();
        }

        _drawComicBubble(ctx, x, y, text) {
            ctx.save();
            ctx.font = '900 15px "Segoe UI", sans-serif';
            const tw = ctx.measureText(text).width;
            const bw = Math.max(54, tw + 22);
            const bh = 30;
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(x - bw / 2, y - bh / 2, bw, bh, 12);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#0f172a';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, x, y + 1);
            ctx.restore();
        }

        _drawConsole(ctx, theme, layout) {
            ctx.fillStyle = theme.consoleBg;
            ctx.strokeStyle = theme.consoleRim;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.roundRect(14, layout.consoleTop, layout.w - 28, layout.consoleBottom - layout.consoleTop, 16);
            ctx.fill();
            ctx.stroke();

            // 4x5 Tastenfeld
            for (let s = 0; s < 4; s++) {
                for (let c = 0; c < 5; c++) {
                    const r = this._getButtonRect(s, c, layout);
                    const note = MUSEUM_STRINGS[s].notes[c];
                    const isLit = this.spotlight.active && this.spotlight.stringIdx === s && this.spotlight.colIdx === c;
                    ctx.fillStyle = isLit ? theme.btnActive : theme.btnFill;
                    ctx.strokeStyle = '#090d16';
                    ctx.lineWidth = 2.5;
                    ctx.beginPath();
                    ctx.roundRect(r.x, r.y, r.w, r.h, 8);
                    ctx.fill();
                    ctx.stroke();

                    ctx.fillStyle = isLit ? '#0f172a' : theme.btnText;
                    ctx.font = `800 ${this.compactMobile ? 13 : 15}px "Segoe UI", sans-serif`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(`${note.label} (${note.finger})`, r.x + r.w / 2, r.y + r.h / 2);
                }
            }

            // Kurzschluss-Blitze
            if (this.shortCircuit.active) {
                ctx.save();
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 4;
                for (let i = 0; i < 6; i++) {
                    const bx = layout.padX + Math.random() * layout.usableW;
                    const by = layout.consoleTop + 30 + Math.random() * (layout.consoleBottom - layout.consoleTop - 50);
                    ctx.beginPath();
                    ctx.moveTo(bx, by);
                    ctx.lineTo(bx + (Math.random() - 0.5) * 60, by + (Math.random() - 0.5) * 40);
                    ctx.stroke();
                }
                this._drawComicBubble(ctx, layout.w / 2, layout.consoleTop + 28, '⚡ BRZZZ! ⚡');
                ctx.restore();
            }

            // Kontinuierlicher Comic-Zeigefinger
            if (this.finger.active || this.touchControlEnabled) {
                const fx = layout.padX + (this.finger.colFloat + 0.5) * layout.colW;
                const fy = layout.consoleTop + 26 + (this.finger.rowFloat + 0.5) * layout.btnRowH + this.finger.pressAnim * 6;
                ctx.save();
                ctx.font = `${this.compactMobile ? 28 : 34}px "Segoe UI Emoji", sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('👇', fx, fy - 14);
                ctx.restore();
            }
        }

        _drawHud(ctx, theme, layout) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.fillRect(0, 0, layout.w, layout.hudH);

            // Blinkende Comic-Alarmanlage
            const blinkOn = this.alarmActive || Math.sin(this.alarmBlinkPhase) > 0.35;
            ctx.fillStyle = blinkOn ? '#ef4444' : '#7f1d1d';
            ctx.strokeStyle = '#090d16';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(34, layout.hudH / 2, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#f8fafc';
            ctx.font = `800 ${this.compactMobile ? 14 : 17}px "Segoe UI", sans-serif`;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            const alarmTxt = this.alarmActive ? '🚨 ALARM-TON!' : `⏱ Nächster Ton: ${Math.ceil(this.alarmTimer)}s`;
            ctx.fillText(alarmTxt, 58, layout.hudH / 2);

            ctx.textAlign = 'center';
            ctx.fillStyle = theme.accent;
            ctx.fillText(`🏆 ${this.score} Festnahmen`, layout.w / 2, layout.hudH / 2);
        }

        _bindPointerEvents() {
            if (!this.canvas) return;
            const handleMove = (clientX, clientY) => {
                if (!this.running || this.paused || !this.touchControlEnabled) return;
                const rect = this.canvas.getBoundingClientRect();
                const x = ((clientX - rect.left) / rect.width) * this.width;
                const y = ((clientY - rect.top) / rect.height) * this.height;
                const layout = this._getLayout();
                if (y < layout.consoleTop) return;

                const colFloat = Math.max(0, Math.min(4, (x - layout.padX) / layout.colW - 0.5));
                const rowFloat = Math.max(0, Math.min(3, (y - (layout.consoleTop + 26)) / layout.btnRowH - 0.5));
                const sIdx = Math.round(rowFloat);
                const cIdx = Math.round(colFloat);
                const centsOff = (colFloat - cIdx) * 40;

                this.finger.targetRow = sIdx;
                this.finger.targetCol = colFloat;
                this.finger.active = true;
                this._trackSlideAndHold(sIdx, cIdx, centsOff);
            };

            this.canvas.addEventListener('pointerdown', (e) => {
                this._pointerDown = true;
                handleMove(e.clientX, e.clientY);
            });
            this.canvas.addEventListener('pointermove', (e) => {
                if (this._pointerDown) handleMove(e.clientX, e.clientY);
            });
            window.addEventListener('pointerup', () => {
                this._pointerDown = false;
            });
        }

        static renderPreview(canvas, themeId = 'egypt') {
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            const theme = THEMES[themeId] || THEMES.egypt;
            const w = canvas.width;
            const h = canvas.height;
            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = theme.wallTop;
            ctx.fillRect(0, 0, w, h * 0.58);
            ctx.fillStyle = theme.consoleBg;
            ctx.fillRect(0, h * 0.58, w, h * 0.42);
            ctx.fillStyle = theme.accent;
            ctx.font = '800 18px "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`🚨 ${theme.name}`, w / 2, h * 0.3);
            ctx.fillStyle = theme.btnText;
            ctx.font = '700 14px "Segoe UI", sans-serif';
            ctx.fillText('A · D · G · C Alarmpult & Dieb-Jagd', w / 2, h * 0.78);
        }
    }

    global.MuseumGame = MuseumGame;
})(window);

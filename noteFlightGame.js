import {
    getNoteFlightTheme,
    pickRandomThemeId,
    drawThemeBackdrop,
    drawThemeStaffLines,
    drawThemeFrame,
    drawThemeBottomObstacle,
    drawThemeTopObstacle,
    drawThemeHeroWings,
    drawThemeHeroBow,
    drawThemeHeroCrown,
    drawThemeHeroSpeedVisual,
    drawThemedSpectator,
    roundRectPath
} from './noteFlightThemes.js';

/**
 * "Noten-Flug": Tonhöhen-gesteuertes Lernspiel im Monty-Python-Cutout-Stil.
 * - Unterstützt 6 parodistische Genre-Grafik-Sets (classic, rock, punk, synthwave, rave, goth).
 * - Gesteuert durch Live-Tonhöhe (MIDI + Cent) entlang der Notenlinien.
 * - Start-Toleranz: ±40 Cent (Lauf 1), wird nach jedem geschafften Durchlauf enger.
 * - 4 Treffer-Stufen: 1. kleines Pflaster -> 2. zweites Pflaster -> 3. Verband -> 4. Absturz (Game Over).
 * - Jedes sauber durchflogene Tor heilt um 1 Stufe und lässt das jeweilige Publikum applaudieren.
 */

const TOLERANCE_STEPS = Array.of(40, 32, 25, 18, 12);

export class NoteFlightGame {
    constructor(canvas, { midiToNoteName = null, onGatePass = null, onHit = null, onGameOver = null, onRunComplete = null, onRenderFretHelp = null, onTargetMidiChange = null, onEventTip = null, themeId = 'random' } = {}) {
        this.canvas = canvas;
        this.ctx = canvas ? canvas.getContext('2d') : null;
        this.midiToNoteName = midiToNoteName || ((m) => `M${m}`);
        this.onGatePass = onGatePass;
        this.onHit = onHit;
        this.onGameOver = onGameOver;
        this.onRunComplete = onRunComplete;
        this.onRenderFretHelp = onRenderFretHelp;
        this.onTargetMidiChange = onTargetMidiChange;
        this.onEventTip = onEventTip;

        this.compactMobile = false;
        this.isPortrait = false;
        this.width = 1280;
        this.height = 720;

        this.running = false;
        this.paused = false;
        this.pausedAtMs = 0;
        this.rafId = null;
        this.lastFrameMs = 0;
        this.lastNotifiedTargetMidi = null;
        this.firstGateTipDone = false;

        // Song- & Tor-Zustand
        this.songTitle = 'C-Dur (2 Oktaven, 1. Lage)';
        this.songMidis = new Array();
        this.gates = new Array();
        this.runNumber = 1;
        this.toleranceCents = TOLERANCE_STEPS[0];
        this.score = 0;
        this.passedTotal = 0;
        this.bestRun = 1;

        // Kamera & Tonhöhen-Skala (72 px pro Halbton = 0,72 px/Cent)
        this.pxPerSemitone = 70;
        this.cameraMidi = 48;
        this.targetCameraMidi = 48;
        this.scrollSpeedPx = 155;
        this.gateSpacingPx = 390;

        // Spielfigur ("geflügelte Note")
        this.birdX = 250;
        this.birdMidi = 48;
        this.targetBirdMidi = 48;
        this.birdY = 360;
        this.birdRadius = 16;
        this.damageLevel = 0; // 0: gesund, 1: 1 Pflaster, 2: 2 Pflaster, 3: Verband, 4: Absturz
        this.speedTier = 1; // 1: Zu Fuß, 2: Rollschuhe, 3: Genre-Fahrzeug, 4: Rakete + Superman-Cape
        this.fullHealthStreak = 0;
        this.speedBoostFlashUntilMs = 0;
        this.crashing = false;
        this.crashVy = 0;
        this.crashRot = 0;
        this.invulnUntilMs = 0;
        this.hitFlashUntilMs = 0;
        this.healFlashUntilMs = 0;
        this.reboundTimer = 0;
        this.reboundDuration = 0.42;
        this.reboundDistancePx = 0;
        this.birdRecoilX = 0;

        // Live-Pitch
        this.lastPitchMs = 0;
        this.lastDetectedMidi = null;
        this.lastDetectedCents = 0;
        this.hasLivePitch = false;

        // Effekte
        this.particles = new Array();
        this.floatingTexts = new Array();
        this.bannerText = '';
        this.bannerUntilMs = 0;

        // Touch-/Maus-Teststeuerung
        this.pointerDown = false;
        this.activePointerId = null;
        this.pointerControlUntilMs = 0;

        this.themeMode = (themeId === 'random' || !themeId) ? 'random' : themeId;
        this.lastPlayedThemeId = null;
        const initialId = this.themeMode === 'random' ? pickRandomThemeId() : this.themeMode;
        this.themeId = initialId;
        this.theme = getNoteFlightTheme(this.themeId);
        this.sprites = this.buildAudienceSprites();
        this.bindPointerControls();
    }

    setViewportLayout({ compactMobile = false, isPortrait = false } = {}) {
        this.compactMobile = Boolean(compactMobile);
        this.isPortrait = Boolean(isPortrait);
        const targetW = this.compactMobile ? (this.isPortrait ? 720 : 960) : 1280;
        const targetH = this.compactMobile ? (this.isPortrait ? 920 : 540) : 720;
        if (this.width !== targetW || this.height !== targetH) {
            this.width = targetW;
            this.height = targetH;
            if (this.canvas) {
                this.canvas.width = targetW;
                this.canvas.height = targetH;
            }
        }
        this.birdX = this.compactMobile ? (this.isPortrait ? 156 : 196) : 250;
        this.gateSpacingPx = this.compactMobile ? (this.isPortrait ? 290 : 320) : 390;
        this.pxPerSemitone = this.compactMobile ? (this.isPortrait ? 72 : 54) : 70;
        this.birdRadius = this.compactMobile ? (this.isPortrait ? 21 : 18) : 16;
        if (!this.running && this.ctx) {
            this.render(performance.now());
        }
    }

    setPaused(paused) {
        const next = Boolean(paused);
        if (next === this.paused) return;
        const now = performance.now();
        this.paused = next;
        if (next) {
            this.pausedAtMs = now;
        } else if (this.pausedAtMs > 0) {
            const delta = Math.max(0, now - this.pausedAtMs);
            this.pausedAtMs = 0;
            this.lastFrameMs = now;
            if (this.lastPitchMs > 0) this.lastPitchMs += delta;
            if (this.invulnUntilMs > 0) this.invulnUntilMs += delta;
            if (this.hitFlashUntilMs > 0) this.hitFlashUntilMs += delta;
            if (this.healFlashUntilMs > 0) this.healFlashUntilMs += delta;
            if (this.speedBoostFlashUntilMs > 0) this.speedBoostFlashUntilMs += delta;
            if (this.bannerUntilMs > 0) this.bannerUntilMs += delta;
            if (this.pointerControlUntilMs > 0) this.pointerControlUntilMs += delta;
            for (const g of this.gates) {
                if (g.stateUntilMs > 0) g.stateUntilMs += delta;
                if (g.lastHitAtMs > 0) g.lastHitAtMs += delta;
            }
        }
    }

    setTheme(themeOrMode = 'random', { avoidCurrent = true, excludeIds = null } = {}) {
        const requested = themeOrMode || 'random';
        this.themeMode = requested === 'random' ? 'random' : getNoteFlightTheme(requested).id;
        const excludeList = excludeIds || (avoidCurrent ? [this.themeId] : null);
        const resolvedId = this.themeMode === 'random'
            ? pickRandomThemeId(excludeList)
            : this.themeMode;
        const nextTheme = getNoteFlightTheme(resolvedId);
        if (nextTheme.id !== this.themeId || !this.sprites) {
            this.themeId = nextTheme.id;
            this.theme = nextTheme;
            this.sprites = this.buildAudienceSprites();
            const quips = this.theme.quips || ['Autsch!'];
            for (const g of this.gates) {
                g.quip = quips[g.index % quips.length];
            }
        }
        if (!this.running) {
            this.render(performance.now());
        }
        return this.theme;
    }

    bindPointerControls() {
        if (!this.canvas) return;
        const mapClientYToCanvasY = (clientY) => {
            const rect = this.canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return this.height * 0.52;
            const canvasAspect = this.width / this.height;
            const rectAspect = rect.width / rect.height;
            let drawHeight = rect.height;
            let offsetY = 0;
            if (rectAspect < canvasAspect) {
                drawHeight = rect.width / canvasAspect;
                offsetY = (rect.height - drawHeight) / 2;
            }
            const relY = (clientY - rect.top - offsetY) / drawHeight;
            return Math.max(20, Math.min(this.height - 20, relY * this.height));
        };

        const applyPointerY = (clientY) => {
            if (!this.running || this.crashing) return;
            const cy = mapClientYToCanvasY(clientY);
            const midi = this.yToMidi(cy);
            const now = performance.now();
            this.targetBirdMidi = midi;
            this.lastPitchMs = now;
            this.pointerControlUntilMs = now + 450;
            this.hasLivePitch = true;

            const nextGate = this.gates.find(g => g.state === 'listening') || this.gates[0];
            if (nextGate) {
                this.lastDetectedCents = Math.round((midi - nextGate.midi) * 100);
            }
        };

        this.canvas.addEventListener('pointerdown', (e) => {
            if (!this.running || this.crashing) return;
            this.pointerDown = true;
            this.activePointerId = e.pointerId;
            if (this.canvas.setPointerCapture) {
                try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
            }
            applyPointerY(e.clientY);
        });

        this.canvas.addEventListener('pointermove', (e) => {
            if (!this.pointerDown || e.pointerId !== this.activePointerId) return;
            applyPointerY(e.clientY);
        });

        const releasePointer = (e) => {
            if (!this.pointerDown || e.pointerId !== this.activePointerId) return;
            this.pointerDown = false;
            this.activePointerId = null;
        };
        this.canvas.addEventListener('pointerup', releasePointer);
        this.canvas.addEventListener('pointercancel', releasePointer);
    }

    buildAudienceSprites() {
        const theme = this.theme || getNoteFlightTheme('classic');
        const makePair = (pose, variant) => {
            const c = document.createElement('canvas');
            c.width = 168;
            c.height = 112;
            const g = c.getContext('2d');
            const archetypes = theme.archetypes[variant % theme.archetypes.length] || theme.archetypes[0];

            // Paper-Cutout Umriss-Schatten + Genre-Charakter
            g.save();
            archetypes.forEach(a => drawThemedSpectator(g, a, theme, pose, true));
            archetypes.forEach(a => drawThemedSpectator(g, a, theme, pose, false));
            g.restore();
            return c;
        };

        return {
            listening: [makePair('listening', 0), makePair('listening', 1), makePair('listening', 2)],
            applause: [makePair('applause', 0), makePair('applause', 1), makePair('applause', 2)],
            offended: [makePair('offended', 0), makePair('offended', 1), makePair('offended', 2)],
            dance0: [makePair('dance0', 0), makePair('dance0', 1), makePair('dance0', 2)],
            dance1: [makePair('dance1', 0), makePair('dance1', 1), makePair('dance1', 2)]
        };
    }

    loadSong(noteObjects = new Array(), title = 'Übung') {
        this.songTitle = title || 'Übung';
        const midis = new Array();
        for (const n of (noteObjects || new Array())) {
            if (!n || n.isRest || n.midi === null || n.midi === undefined) continue;
            const m = Number(n.midi);
            if (!Number.isFinite(m)) continue;
            // Aufeinanderfolgende identische Töne leicht entzerren? Nein – jeder gespielte Ton bekommt sein Tor!
            midis.push(m);
        }
        if (midis.length === 0) {
            // Fallback C-Dur Tonleiter
            for (const m of [36, 38, 40, 41, 43, 45, 47, 48, 50, 52, 53, 55, 57, 59, 60]) {
                midis.push(m);
            }
        }
        this.songMidis = midis;
    }

    getToleranceForRun(run = 1) {
        const idx = Math.max(0, Math.min(TOLERANCE_STEPS.length - 1, run - 1));
        return TOLERANCE_STEPS[idx];
    }

    getGateGeometry(gate) {
        const rawCenterY = this.midiToY(gate.midi);
        const gapTop = Math.max(118, Math.min(this.height - 98 - gate.gapHalf * 2, rawCenterY - gate.gapHalf));
        const gapBottom = gapTop + gate.gapHalf * 2;
        return { gapTop, gapBottom, centerY: (gapTop + gapBottom) / 2 };
    }

    getGapHalfPx(toleranceCents = 40) {
        // ±40c -> ~56 px halbe Lücke (= 112 px Gesamtöffnung bei 32px hoher Note)
        // ±12c -> ~29 px halbe Lücke (= 58 px)
        return Math.round(this.birdRadius + 10 + (toleranceCents * 0.72));
    }

    startNewGame({ songNotes = null, songTitle = '' } = {}) {
        if (songNotes) this.loadSong(songNotes, songTitle);
        if (this.themeMode === 'random') {
            this.setTheme('random', { excludeIds: [this.lastPlayedThemeId, this.themeId] });
        }
        this.lastPlayedThemeId = this.themeId;
        this.runNumber = 1;
        this.toleranceCents = this.getToleranceForRun(1);
        this.score = 0;
        this.passedTotal = 0;
        this.bestRun = 1;
        this.damageLevel = 0;
        this.speedTier = 1;
        this.fullHealthStreak = 0;
        this.speedBoostFlashUntilMs = 0;
        this.crashing = false;
        this.crashVy = 0;
        this.crashRot = 0;
        this.invulnUntilMs = 0;
        this.hitFlashUntilMs = 0;
        this.healFlashUntilMs = 0;
        this.reboundTimer = 0;
        this.reboundDistancePx = 0;
        this.birdRecoilX = 0;
        this.particles = new Array();
        this.floatingTexts = new Array();

        const firstMidi = this.songMidis[0] ?? 48;
        this.birdMidi = firstMidi;
        this.targetBirdMidi = firstMidi;
        this.cameraMidi = firstMidi;
        this.targetCameraMidi = firstMidi;
        this.hasLivePitch = false;
        this.lastPitchMs = 0;
        this.lastDetectedMidi = null;
        this.lastDetectedCents = 0;
        this.paused = false;
        this.pausedAtMs = 0;
        this.firstGateTipDone = false;
        this.lastNotifiedTargetMidi = null;

        this.spawnRunGates(1);
        this.bannerText = `Lauf 1 · ${this.theme.emoji} ${this.theme.name} · ±${this.toleranceCents} Cent`;
        this.bannerUntilMs = performance.now() + 2600;

        const firstGate = this.getActiveListeningGate();
        if (firstGate && this.onTargetMidiChange) {
            this.lastNotifiedTargetMidi = firstGate.midi;
            this.onTargetMidiChange(firstGate.midi);
        }

        this.startLoop();
    }

    spawnRunGates(run = 1) {
        this.toleranceCents = this.getToleranceForRun(run);
        const startX = this.birdX + (this.compactMobile ? 320 : 470);
        const quips = (this.theme && this.theme.quips) || ['Autsch!'];
        this.gates = this.songMidis.map((midi, idx) => ({
            id: `${run}_${idx}`,
            index: idx,
            midi,
            label: this.midiToNoteName(midi),
            x: startX + idx * this.gateSpacingPx,
            gapHalf: this.getGapHalfPx(this.toleranceCents),
            variant: idx % 3,
            state: 'listening', // 'listening' | 'passed'
            stateUntilMs: 0,
            failAttempts: 0,
            collidedOnce: false,
            lastHitAtMs: 0,
            hitSide: null,
            quip: quips[idx % quips.length],
            praiseQuip: ''
        }));
    }

    getActiveListeningGate() {
        return this.gates.find(g => g.state === 'listening') || null;
    }

    startLoop() {
        this.stopLoop();
        this.running = true;
        this.lastFrameMs = performance.now();
        const tick = (now) => {
            if (!this.running) return;
            const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
            this.lastFrameMs = now;
            if (!this.paused) {
                this.update(dt, now);
            }
            this.render(now);
            if (this.running) {
                this.rafId = requestAnimationFrame(tick);
            }
        };
        this.rafId = requestAnimationFrame(tick);
    }

    stopLoop() {
        this.running = false;
        this.paused = false;
        if (this.onTargetMidiChange && this.lastNotifiedTargetMidi !== null) {
            this.lastNotifiedTargetMidi = null;
            this.onTargetMidiChange(null);
        }
        if (this.rafId) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
    }

    onPitchSample(res) {
        const now = performance.now();
        if (this.pointerDown || now < this.pointerControlUntilMs) {
            return;
        }
        if (!res || !Number.isFinite(res.midi)) {
            return;
        }
        this.targetBirdMidi = res.midi + (Number(res.cents) || 0) / 100;
        this.lastDetectedMidi = Math.round(res.midi);
        this.lastDetectedCents = Math.round(Number(res.cents) || 0);
        this.lastPitchMs = now;
        this.hasLivePitch = true;
    }

    onPreSteerHint(hint) {
        const now = performance.now();
        if (!this.running || this.paused || this.crashing) return;
        if (this.pointerDown || now < this.pointerControlUntilMs) return;
        if (!hint || !Number.isFinite(hint.rawFloatMidi)) return;
        const base = Number.isFinite(hint.prevFloatMidi) ? hint.prevFloatMidi : this.birdMidi;
        const diff = hint.rawFloatMidi - base;
        if (Math.abs(diff) < 0.75) return;
        // Sofort-Impuls in erkannte Richtung (~55 % des Sprungs, max ±3,5 Halbtöne), bis geglätteter Wert einrastet
        const step = Math.max(-3.5, Math.min(3.5, diff * 0.55));
        this.targetBirdMidi = base + step;
        this.lastPitchMs = now;
        this.hasLivePitch = true;
    }

    midiToY(midi) {
        return (this.height * 0.52) - ((midi - this.cameraMidi) * this.pxPerSemitone);
    }

    yToMidi(y) {
        return this.cameraMidi + (((this.height * 0.52) - y) / this.pxPerSemitone);
    }

    update(dt, now) {
        const activeGate = this.gates.find(g => g.x + 56 >= this.birdX - 10) || this.gates[this.gates.length - 1];
        if (activeGate) {
            this.targetCameraMidi = activeGate.midi;
        }
        this.cameraMidi += (this.targetCameraMidi - this.cameraMidi) * Math.min(1, dt * 3.2);

        if (this.crashing) {
            this.crashVy += 920 * dt;
            this.birdY += this.crashVy * dt;
            this.crashRot += 6.2 * dt;
            this.updateParticles(dt);
            if (this.birdY > this.height + 90) {
                this.stopLoop();
                if (this.onGameOver) {
                    this.onGameOver({
                        score: this.score,
                        runNumber: this.runNumber,
                        bestRun: this.bestRun,
                        passedTotal: this.passedTotal,
                        toleranceCents: this.toleranceCents
                    });
                }
            }
            return;
        }

        // Tonhöhe der Spielfigur sanft glätten; bei Touch/Maus reagiert sie besonders direkt
        const nowPointerActive = this.pointerDown || now < this.pointerControlUntilMs;
        if (this.pointerDown) {
            this.lastPitchMs = now;
        }
        const silentMs = now - this.lastPitchMs;
        if (nowPointerActive) {
            this.birdMidi += (this.targetBirdMidi - this.birdMidi) * Math.min(1, dt * 22);
        } else if (this.hasLivePitch && silentMs < 340) {
            this.birdMidi += (this.targetBirdMidi - this.birdMidi) * Math.min(1, dt * 20);
        } else if (silentMs >= 340) {
            // Bei Stille sinkt die geflügelte Note kontrolliert nach unten ab
            this.hasLivePitch = false;
            const floorMidi = (this.cameraMidi || 48) - 4.2;
            this.birdMidi = Math.max(floorMidi, this.birdMidi - 2.35 * dt);
        }
        this.birdY = Math.max(58, Math.min(this.height - 76, this.midiToY(this.birdMidi)));

        // Bei Kollisions-Abprall zurückfedern, sonst normal weiter nach links scrollen
        const tierBoostPx = [0, 34, 72, 114][Math.max(0, Math.min(3, this.speedTier - 1))] || 0;
        const speed = this.scrollSpeedPx + tierBoostPx + Math.min(60, (this.runNumber - 1) * 12);
        if (this.reboundTimer > 0) {
            const prevRatio = this.reboundTimer / this.reboundDuration;
            this.reboundTimer = Math.max(0, this.reboundTimer - dt);
            const nextRatio = this.reboundTimer / this.reboundDuration;
            const backStepPx = this.reboundDistancePx * (prevRatio * prevRatio - nextRatio * nextRatio);
            for (const gate of this.gates) {
                gate.x += backStepPx;
            }
            this.birdRecoilX = -Math.sin(nextRatio * Math.PI) * 26;
        } else {
            this.birdRecoilX = 0;
            for (const gate of this.gates) {
                gate.x -= speed * dt;
            }

            // Kollision & Tordurchflug prüfen
            const birdLeft = this.birdX - this.birdRadius + 3;
            const birdRight = this.birdX + this.birdRadius - 3;
            const birdTop = this.birdY - this.birdRadius + 2;
            const birdBottom = this.birdY + this.birdRadius - 2;

            for (const gate of this.gates) {
                if (gate.state !== 'listening') continue;
                const gateLeft = gate.x - 42;
                const gateRight = gate.x + 42;
                const { gapTop, gapBottom } = this.getGateGeometry(gate);

                if (birdRight >= gateLeft && birdLeft <= gateRight) {
                    const hitTop = birdTop < gapTop;
                    const hitBottom = birdBottom > gapBottom;
                    if ((hitTop || hitBottom) && now > this.invulnUntilMs) {
                        this.triggerGateHit(gate, hitTop, hitBottom, now);
                        break;
                    }
                } else if (birdLeft > gateRight) {
                    this.triggerGatePass(gate, now);
                }
            }
        }

        this.updateParticles(dt);

        // Ziel-Tonfrequenz an Audio-Notch-Filter & einmalige Mechanik-Tipps weitergeben
        const liveGate = this.getActiveListeningGate();
        const nextTargetMidi = liveGate ? liveGate.midi : null;
        if (nextTargetMidi !== this.lastNotifiedTargetMidi) {
            this.lastNotifiedTargetMidi = nextTargetMidi;
            if (this.onTargetMidiChange) this.onTargetMidiChange(nextTargetMidi);
        }
        if (!this.firstGateTipDone && liveGate && liveGate.x <= this.width - 40) {
            this.firstGateTipDone = true;
            if (this.onEventTip) this.onEventTip('nf_first_gate', { gate: liveGate });
        }

        // Durchlauf komplett? Nächsten Durchlauf mit engerer Toleranz starten!
        const lastGate = this.gates[this.gates.length - 1];
        if (lastGate && lastGate.x < -120 && !this.crashing) {
            this.runNumber += 1;
            this.bestRun = Math.max(this.bestRun, this.runNumber);
            this.spawnRunGates(this.runNumber);
            this.bannerText = `🎉 Durchlauf ${this.runNumber - 1} geschafft! Lauf ${this.runNumber}: Toleranz ±${this.toleranceCents} Cent`;
            this.bannerUntilMs = now + 3000;
            if (this.onRunComplete) {
                this.onRunComplete({ runNumber: this.runNumber, toleranceCents: this.toleranceCents, score: this.score });
            }
        }
    }

    triggerGatePass(gate, now) {
        gate.state = 'passed';
        gate.stateUntilMs = now + 1800;
        this.passedTotal += 1;
        this.score += 10 * this.runNumber;

        const cleanFirstTry = !gate.collidedOnce;
        const wasFullHealth = cleanFirstTry && this.damageLevel === 0;
        const healed = cleanFirstTry && this.damageLevel > 0;
        if (healed) {
            this.damageLevel = Math.max(0, this.damageLevel - 1);
            this.healFlashUntilMs = now + 700;
            this.fullHealthStreak = 0;
        } else if (wasFullHealth) {
            this.fullHealthStreak += 1;
        }

        let praisedAndBoosted = false;
        if (wasFullHealth && this.fullHealthStreak > 0 && this.fullHealthStreak % 3 === 0) {
            praisedAndBoosted = true;
            const praisePool = this.theme?.praiseQuips || ['Bravissimo!'];
            const praiseIdx = Math.floor(this.fullHealthStreak / 3 + gate.index) % praisePool.length;
            gate.praiseQuip = praisePool[praiseIdx];
            const prevTier = this.speedTier;
            this.speedTier = Math.min(4, this.speedTier + 1);
            this.speedBoostFlashUntilMs = now + 1200;
            this.score += 15 * this.runNumber;
            if (this.speedTier > prevTier) {
                const tierLabels = { 2: '⚡ Rollschuhe!', 3: '🏎️ Fahrzeug-Boost!', 4: '🦸 Rakete + Cape!' };
                this.bannerText = `⚡ Tempo-Stufe ${this.speedTier}/4 · ${tierLabels[this.speedTier] || 'Turbo!'}`;
                this.bannerUntilMs = now + 2200;
                if (prevTier === 1 && this.onEventTip) {
                    this.onEventTip('nf_speed_up');
                }
            }
        }

        const gy = this.midiToY(gate.midi);
        const pCols = this.theme?.particles?.pass || ['#10b981', '#fbbf24'];
        const burstCount = praisedAndBoosted ? 26 : 16;
        for (let i = 0; i < burstCount; i++) {
            const ang = (Math.PI * 2 * i) / burstCount;
            const spd = (praisedAndBoosted ? 85 : 65) + Math.random() * 125;
            this.particles.push({
                x: gate.x,
                y: gy,
                vx: Math.cos(ang) * spd - 30,
                vy: Math.sin(ang) * spd,
                life: 0.75 + Math.random() * 0.4,
                maxLife: 1.05,
                color: pCols[i % pCols.length],
                size: (praisedAndBoosted ? 4 : 3) + Math.random() * 4,
                kind: i % 3 === 0 ? 'note' : 'star'
            });
        }
        this.floatingTexts.push({
            x: gate.x,
            y: gy - 42,
            text: praisedAndBoosted
                ? `🔥 3er-Serie! +${10 * this.runNumber + 15 * this.runNumber} · Tempo St.${this.speedTier}`
                : (healed ? `👏 +${10 * this.runNumber} · 💚 Geheilt!` : (cleanFirstTry ? `👏 +${10 * this.runNumber}` : `👏 Geschafft! +${10 * this.runNumber}`)),
            color: praisedAndBoosted ? '#fde047' : (healed ? '#6ee7b7' : '#fde68a'),
            life: 1.35
        });

        if (this.onGatePass) {
            this.onGatePass({ gate, score: this.score, healed, damageLevel: this.damageLevel, speedTier: this.speedTier });
        }
    }

    triggerGateHit(gate, hitTop, hitBottom, now) {
        gate.failAttempts += 1;
        gate.lastHitAtMs = now;
        gate.hitSide = hitTop ? 'top' : 'bottom';
        const isFirstGateCollision = !gate.collidedOnce;

        const cCols = isFirstGateCollision
            ? (this.theme?.particles?.crash || ['#ef4444', '#f59e0b', '#ffffff'])
            : ['#38bdf8', '#fde047', '#ffffff'];
        const pCount = isFirstGateCollision ? 22 : 12;
        for (let i = 0; i < pCount; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = (isFirstGateCollision ? 90 : 65) + Math.random() * 145;
            this.particles.push({
                x: this.birdX,
                y: this.birdY,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                life: 0.45 + Math.random() * 0.3,
                maxLife: 0.85,
                color: cCols[i % cCols.length],
                size: 3.5 + Math.random() * 4.5,
                kind: 'crash'
            });
        }

        if (isFirstGateCollision) {
            gate.collidedOnce = true;
            this.damageLevel += 1;
            const wasBoosted = this.speedTier > 1;
            this.speedTier = 1;
            this.fullHealthStreak = 0;
            this.hitFlashUntilMs = now + 520;

            const labelByHit = {
                1: '🩹 Kleines Pflaster!',
                2: '🩹 Zweites Pflaster!',
                3: '🤕 Verband! Vorsicht!',
                4: '💥 Absturz!'
            };
            this.floatingTexts.push({
                x: this.birdX,
                y: this.birdY - 40,
                text: (labelByHit[this.damageLevel] || '💥 Treffer!') + (wasBoosted && this.damageLevel < 4 ? ' · Tempo → St. 1' : ''),
                color: '#fca5a5',
                life: 1.4
            });

            if (this.onHit) {
                this.onHit({ gate, damageLevel: this.damageLevel });
            }

            if (this.damageLevel >= 4) {
                this.crashing = true;
                this.crashVy = -190;
                return;
            }
            if (this.onEventTip) {
                this.onEventTip('nf_first_bounce');
            }
        } else {
            // Unverwundbar für alle weiteren Fehlversuche an DIESEM Tor
            this.hitFlashUntilMs = now + 260;
            this.floatingTexts.push({
                x: this.birdX,
                y: this.birdY - 40,
                text: gate.failAttempts >= 3
                    ? `🎻 Versuch ${gate.failAttempts} · Griffbrett-Hilfe!`
                    : `🛡️ Geschützt · Versuch ${gate.failAttempts}`,
                color: '#93c5fd',
                life: 1.35
            });
            if (gate.failAttempts === 3 && this.onEventTip) {
                this.onEventTip('nf_first_fret_help', { gate });
            }
        }

        // Sanfter Rückprall, um dasselbe Tor erneut anzufliegen
        const targetGateX = Math.max(gate.x + 175, this.birdX + 245);
        this.reboundDistancePx = Math.max(175, targetGateX - gate.x);
        this.reboundDuration = 0.42;
        this.reboundTimer = this.reboundDuration;
        this.invulnUntilMs = now + 520;
    }

    updateParticles(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 120 * dt;
            p.life -= dt;
            if (p.life <= 0) this.particles.splice(i, 1);
        }
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.y -= 36 * dt;
            ft.life -= dt;
            if (ft.life <= 0) this.floatingTexts.splice(i, 1);
        }
    }

    render(now) {
        const ctx = this.ctx;
        if (!ctx) return;
        const W = this.width;
        const H = this.height;

        ctx.save();
        // Leichter Bildschirm-Ruckler beim Crash
        if (now < this.hitFlashUntilMs) {
            const mag = ((this.hitFlashUntilMs - now) / 520) * 7;
            ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
        }

        // Bühnen-Hintergrund je aktivem Grafik-Set
        drawThemeBackdrop(ctx, this.theme, W, H, now);

        // 5 Notenlinien zentriert um das aktive Tor-Fenster
        drawThemeStaffLines(ctx, this.theme, W, H);

        // Tore (unten Hindernis + Publikum, oben Schaukel + Publikum)
        for (const gate of this.gates) {
            if (gate.x < -170 || gate.x > W + 170) continue;
            this.drawGate(ctx, gate, now);
        }

        // Partikel & schwebende Texte
        this.drawParticles(ctx);

        // Geflügelte Note ("Spielfigur") inkl. Genre-Accessoires, Schutzschild & Korrekturpfeilen
        this.drawNoteHero(ctx, now);

        // Beim 3. fehlgeschlagenen Versuch: Melodie-Modus Griffbrett einblenden
        const activeGate = this.getActiveListeningGate();
        if (activeGate && activeGate.failAttempts >= 3 && !this.crashing) {
            this.drawMelodyFretboardOverlay(ctx, activeGate, W, H);
        }

        // Gut sichtbare integrierte Live-Feedback-Leiste unten (Tonhöhe vs. Ziel + Richtung)
        if (!this.crashing) {
            this.drawIntegratedFeedbackBar(ctx, W, H, activeGate, now);
        }

        // Papier-Cutout- / Genre-Collage-Rahmen
        drawThemeFrame(ctx, this.theme, W, H);

        // Kompakte HUD-Pille oben (kein Stör-UI)
        this.drawTopHud(ctx, W, now);

        // Laufwechsel-Banner
        if (now < this.bannerUntilMs && this.bannerText) {
            this.drawBanner(ctx, W, H);
        }

        ctx.restore();
    }

    drawGate(ctx, gate, now) {
        const gx = gate.x;
        const { gapTop, gapBottom, centerY: effectiveCenterY } = this.getGateGeometry(gate);

        // Sanftes vertikales Durchflug-Leuchten im Korridor (ohne Kasten-Rahmen!)
        const isPassed = gate.state === 'passed';
        const isRecentlyHit = gate.collidedOnce && !isPassed && (now - gate.lastHitAtMs) < 1900;
        const isHit = gate.state === 'hit' || isRecentlyHit;
        const bp = this.theme.badgePalette;
        const glowGrad = ctx.createRadialGradient(gx, effectiveCenterY, 8, gx, effectiveCenterY, Math.max(55, gate.gapHalf * 1.15));
        if (isPassed) {
            glowGrad.addColorStop(0, 'rgba(16, 185, 129, 0.34)');
            glowGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
        } else if (isHit) {
            glowGrad.addColorStop(0, 'rgba(239, 68, 68, 0.30)');
            glowGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        } else {
            glowGrad.addColorStop(0, bp.glowIdle[0]);
            glowGrad.addColorStop(0.65, bp.glowIdle[1]);
            glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        }
        ctx.fillStyle = glowGrad;
        ctx.fillRect(gx - 55, gapTop, 110, Math.max(20, gapBottom - gapTop));

        // Pose bestimmen: Beleidigt bei Treffer, beeindruckt tanzend ab Tempo-Stufe 2 oder 3er-Serie!
        const shouldDance = !isHit && (this.speedTier >= 2 || (isPassed && Boolean(gate.praiseQuip)));
        const danceFrame = Math.floor(now * (0.006 + (this.speedTier - 1) * 0.0022)) % 2 === 0 ? 'dance0' : 'dance1';
        const poseKey = isHit ? 'offended' : (shouldDance ? danceFrame : (isPassed ? 'applause' : 'listening'));
        const sprite = this.sprites[poseKey][gate.variant % 3];
        const cheerBounce = isPassed
            ? Math.abs(Math.sin(now * 0.015)) * (7 + (this.speedTier - 1) * 2)
            : (shouldDance ? Math.abs(Math.sin(now * (0.009 + this.speedTier * 0.002))) * (3 + this.speedTier * 1.4) : 0);
        const shakeX = (isHit && now < gate.stateUntilMs) ? Math.sin(now * 0.05) * 4 : 0;

        // --- UNTEN: Genre-Podest + Publikum ---
        const specW = this.compactMobile ? 96 : 108;
        const specH = this.compactMobile ? 64 : 72;
        const pillarTopY = gapBottom + specH - 8;
        drawThemeBottomObstacle(ctx, this.theme, gx + shakeX, pillarTopY, this.height, now);
        ctx.drawImage(sprite, gx - specW / 2 + shakeX, gapBottom - cheerBounce, specW, specH);

        // --- OBEN: Genre-Schaukel + Publikum ---
        const swingPlankY = gapTop - 6;
        drawThemeTopObstacle(ctx, this.theme, gx + shakeX, swingPlankY);
        ctx.drawImage(sprite, gx - specW / 2 + shakeX, swingPlankY - specH + 5 - cheerBounce * 0.5, specW, specH);

        // Auf großen Bildschirmen Comic-Sprechblase, auf Handy klarer Icon-Effekt ohne winzige Schrift
        if (isHit) {
            if (this.compactMobile) {
                this.drawComicReactionBadge(ctx, gx + 42, gapBottom + 14, 'hurt', now);
            } else {
                this.drawComicSpeechBubble(ctx, gx + 48, gapBottom + 18, gate.quip || 'Autsch!', 'hurt');
            }
        } else if (isPassed && gate.praiseQuip) {
            if (this.compactMobile) {
                this.drawComicReactionBadge(ctx, gx + 42, gapBottom - 10, 'praise', now);
            } else {
                this.drawComicSpeechBubble(ctx, gx + 48, gapBottom - 10, gate.praiseQuip, 'praise');
            }
        }

        // Zielton-Medaillon in der Lücke (auf Handy vergrößert)
        const badgeR = this.compactMobile ? 27 : 23;
        ctx.save();
        ctx.beginPath();
        ctx.arc(gx, effectiveCenterY, badgeR, 0, Math.PI * 2);
        const badgeGrad = ctx.createRadialGradient(gx - 6, effectiveCenterY - 6, 3, gx, effectiveCenterY, badgeR + 1);
        const pal = isPassed ? bp.passed : (isHit ? bp.hit : bp.idle);
        badgeGrad.addColorStop(0, pal[0]);
        badgeGrad.addColorStop(1, pal[1]);
        ctx.strokeStyle = pal[2];
        ctx.fillStyle = badgeGrad;
        ctx.lineWidth = 2.8;
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = pal[3];
        ctx.font = this.compactMobile ? '900 17px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' : '800 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isPassed ? `${gate.label} ✓` : gate.label, gx, effectiveCenterY);
        ctx.restore();
    }

    drawComicReactionBadge(ctx, x, y, variant = 'hurt', now = 0) {
        const isPraise = variant === 'praise';
        const bob = Math.sin(now * 0.015) * 4;
        ctx.save();
        ctx.translate(x, y + bob);
        ctx.beginPath();
        ctx.arc(0, 0, 21, 0, Math.PI * 2);
        ctx.fillStyle = isPraise ? 'rgba(6, 78, 59, 0.94)' : 'rgba(127, 29, 29, 0.94)';
        ctx.strokeStyle = isPraise ? '#34d399' : '#fca5a5';
        ctx.lineWidth = 2.6;
        ctx.fill();
        ctx.stroke();
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isPraise ? '👏' : '💢', 0, 1);
        ctx.restore();
    }

    drawComicSpeechBubble(ctx, x, y, text, variant = 'hurt') {
        ctx.save();
        ctx.font = '800 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        const bw = Math.max(70, ctx.measureText(text).width + 20);
        const isPraise = variant === 'praise';
        ctx.fillStyle = isPraise ? '#ecfdf5' : '#fff8e7';
        ctx.strokeStyle = isPraise ? '#047857' : '#1b1713';
        ctx.lineWidth = 2;
        roundRectPath(ctx, x - bw / 2, y - 15, bw, 26, 9);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isPraise ? '#047857' : '#b91c1c';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x, y - 2);
        ctx.restore();
    }

    drawNoteHero(ctx, now) {
        const x = this.birdX + this.birdRecoilX;
        const y = this.birdY;
        const activeGate = this.getActiveListeningGate();
        const isGateProtected = Boolean(activeGate && activeGate.collidedOnce && !this.crashing);
        const isHitFlashing = now < this.hitFlashUntilMs;
        const isBlink = now < this.invulnUntilMs && Math.floor(now / 85) % 2 === 1;

        ctx.save();
        ctx.translate(x, y);

        if (this.crashing) {
            ctx.rotate(this.crashRot);
        } else {
            const pitchVelTilt = Math.max(-0.28, Math.min(0.28, (this.birdMidi - this.targetBirdMidi) * 0.25));
            const supermanTilt = this.speedTier >= 4 ? 0.30 : 0;
            ctx.rotate(pitchVelTilt + supermanTilt);
        }

        if (isBlink && !this.crashing) {
            ctx.globalAlpha = 0.65;
        }

        // Geschwindigkeits-Upgrade Schimmer
        if (now < this.speedBoostFlashUntilMs) {
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, 34 + Math.sin(now * 0.03) * 4, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Crash-Effekt-Stern um die Note
        if (isHitFlashing) {
            ctx.save();
            ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
            ctx.strokeStyle = '#fca5a5';
            ctx.lineWidth = 3;
            ctx.beginPath();
            for (let i = 0; i < 16; i++) {
                const ang = (Math.PI * 2 * i) / 16 + now * 0.01;
                const rad = i % 2 === 0 ? 44 : 24;
                if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
                else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }

        // Heilungs-Schimmer bei Heilung um 1 Stufe
        if (now < this.healFlashUntilMs) {
            ctx.strokeStyle = 'rgba(16, 185, 129, 0.85)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, 30 + Math.sin(now * 0.02) * 3, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Geschwindigkeitsstufe hinter der Note (Füße -> Rollschuhe -> Fahrzeug -> Rakete + Cape)
        drawThemeHeroSpeedVisual(ctx, this.theme, this.speedTier, now, 'back');

        // Flügel + Genre-Requisit + Notenhals
        const cut = this.theme.cutoutColor || '#f5eedc';
        const hc = this.theme.hero;
        drawThemeHeroWings(ctx, this.theme, now);

        ctx.strokeStyle = cut;
        ctx.lineWidth = 8.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(11, -33);
        ctx.quadraticCurveTo(23, -24, 24, -13);
        ctx.stroke();

        ctx.strokeStyle = hc.stemColor || '#d4a644';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(11, -33);
        ctx.quadraticCurveTo(23, -24, 24, -13);
        ctx.stroke();

        // Genre-Bogen / Gitarre / Keytar / Glowstick neben der Note
        drawThemeHeroBow(ctx, this.theme);

        // Notenkopf ("Körper")
        ctx.fillStyle = cut;
        ctx.beginPath();
        ctx.ellipse(0, 2, 18, 14, -0.25, 0, Math.PI * 2);
        ctx.fill();

        const headGrad = ctx.createRadialGradient(-4, -2, 2, 0, 2, 16);
        headGrad.addColorStop(0, hc.headTop || '#444b57');
        headGrad.addColorStop(1, hc.headBottom || '#111419');
        ctx.fillStyle = headGrad;
        ctx.strokeStyle = hc.headRim || '#d4a644';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 2, 15, 11.5, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Genre-Stirnband / Iro / Rüschenkragen
        drawThemeHeroCrown(ctx, this.theme);

        // --- VERLETZUNGEN AUF DER NOTE (Stufe 1..3+) ---
        if (this.damageLevel >= 3) {
            // Stufe 3/4: Weißer Kopf-/Körper-Verband mit rotem Kreuz
            ctx.save();
            ctx.rotate(-0.2);
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1.5;
            roundRectPath(ctx, -14, -9, 28, 12, 4);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(-1.5, -6, 3, 6);
            ctx.fillRect(-3, -4.5, 6, 3);
            ctx.restore();
        }
        if (this.damageLevel >= 1) {
            // Stufe 1+: Erstes kleines Pflaster
            this.drawSmallPlaster(ctx, -7, 6, -0.45);
        }
        if (this.damageLevel >= 2) {
            // Stufe 2+: Zweites kleines Pflaster (überkreuz / versetzt)
            this.drawSmallPlaster(ctx, -2, 7, 0.4);
        }

        // Comic-Augen (normal vs. Schwindel-X bei Absturz)
        [-2, 6].forEach((ex, idx) => {
            const ey = idx === 0 ? -1 : -2;
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = '#111111';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.arc(ex, ey, 4.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            if (this.crashing) {
                ctx.strokeStyle = '#111111';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(ex - 2, ey - 2); ctx.lineTo(ex + 2, ey + 2);
                ctx.moveTo(ex + 2, ey - 2); ctx.lineTo(ex - 2, ey + 2);
                ctx.stroke();
            } else {
                ctx.fillStyle = '#111111';
                ctx.beginPath();
                ctx.arc(ex + 1.2, ey, 1.8, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        // Vordergrund-Detail (z. B. vorgestreckter Superman-Arm auf Stufe 4)
        drawThemeHeroSpeedVisual(ctx, this.theme, this.speedTier, now, 'front');

        ctx.restore();

        // Schutzschild-Aura (unverwundbar bis Tor durchflogen wurde)
        if (isGateProtected) {
            ctx.save();
            const pulse = 0.5 + 0.5 * Math.sin(now * 0.01);
            ctx.beginPath();
            ctx.arc(x, y, 36 + pulse * 4, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
            ctx.fill();
            ctx.lineWidth = 2.5;
            ctx.setLineDash([6, 4]);
            ctx.lineDashOffset = -now * 0.03;
            ctx.strokeStyle = `rgba(125, 211, 252, ${0.55 + pulse * 0.35})`;
            ctx.stroke();
            ctx.restore();
        }

        // Korrektur-Pfeile über oder unter der Note nach Kollision
        if (activeGate && activeGate.failAttempts >= 1 && !this.crashing) {
            this.drawPitchCorrectionArrows(ctx, x, y, activeGate, now);
        }
    }

    drawPitchCorrectionArrows(ctx, x, y, gate, now) {
        const diff = gate.midi - this.birdMidi;
        const pulse = Math.sin(now * 0.012) * 3.5;
        let dir = 'ok';
        if (diff > 0.18 || (Math.abs(diff) <= 0.18 && !this.hasLivePitch && gate.hitSide === 'bottom')) {
            dir = 'up';
        } else if (diff < -0.18 || (Math.abs(diff) <= 0.18 && !this.hasLivePitch && gate.hitSide === 'top')) {
            dir = 'down';
        }

        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (dir === 'up') {
            const baseY = Math.max(82, y - 54 - Math.abs(pulse));
            for (let i = 0; i < 2; i++) {
                const ay = baseY - i * 13;
                ctx.beginPath();
                ctx.moveTo(x - 13, ay + 7);
                ctx.lineTo(x, ay - 6);
                ctx.lineTo(x + 13, ay + 7);
                ctx.lineWidth = 6;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.strokeStyle = '#1b1713';
                ctx.stroke();
                ctx.lineWidth = 3.5;
                ctx.strokeStyle = i === 0 ? '#fde047' : '#38bdf8';
                ctx.stroke();
            }
            ctx.font = '800 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            const pw = 76;
            const py = baseY - 30;
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1.8;
            roundRectPath(ctx, x - pw / 2, py - 10, pw, 20, 9);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.fillText('▲ HÖHER', x, py);
        } else if (dir === 'down') {
            const baseY = Math.min(this.height - 62, y + 54 + Math.abs(pulse));
            for (let i = 0; i < 2; i++) {
                const ay = baseY + i * 13;
                ctx.beginPath();
                ctx.moveTo(x - 13, ay - 7);
                ctx.lineTo(x, ay + 6);
                ctx.lineTo(x + 13, ay - 7);
                ctx.lineWidth = 6;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.strokeStyle = '#1b1713';
                ctx.stroke();
                ctx.lineWidth = 3.5;
                ctx.strokeStyle = i === 0 ? '#fde047' : '#38bdf8';
                ctx.stroke();
            }
            ctx.font = '800 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            const pw = 76;
            const py = baseY + 30;
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1.8;
            roundRectPath(ctx, x - pw / 2, py - 10, pw, 20, 9);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.fillText('▼ TIEFER', x, py);
        } else {
            const py = Math.max(78, y - 52);
            ctx.font = '800 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            const pw = 88;
            ctx.fillStyle = '#064e3b';
            ctx.strokeStyle = '#34d399';
            ctx.lineWidth = 1.8;
            roundRectPath(ctx, x - pw / 2, py - 10, pw, 20, 9);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ecfdf5';
            ctx.fillText('✓ HALTEN!', x, py);
        }
        ctx.restore();
    }

    drawMelodyFretboardOverlay(ctx, gate, W, H) {
        if (!this.onRenderFretHelp) return;
        const now = performance.now();
        const detectedMidi = (this.hasLivePitch && (now - this.lastPitchMs < 500)) ? this.lastDetectedMidi : null;
        const fretCanvas = this.onRenderFretHelp(gate.midi, detectedMidi, this.lastDetectedCents);
        if (!fretCanvas) return;

        const cardW = this.compactMobile ? Math.min(600, W - 28) : 600;
        const cardH = this.compactMobile ? (this.isPortrait ? 210 : 185) : 248;
        const cardX = this.compactMobile
            ? Math.round((W - cardW) / 2)
            : Math.max(360, Math.round((W - cardW) / 2 + 75));
        const cardY = H - cardH - (this.compactMobile ? 64 : 18);

        ctx.save();
        // Paper-Cutout-Karte unten (lässt Spielfigur links und Tor-Mitte frei)
        ctx.fillStyle = '#f5eedc';
        ctx.strokeStyle = '#1b1713';
        ctx.lineWidth = 3;
        roundRectPath(ctx, cardX - 4, cardY - 4, cardW + 8, cardH + 8, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#14171d';
        roundRectPath(ctx, cardX, cardY, cardW, cardH, 12);
        ctx.fill();

        ctx.fillStyle = '#fde68a';
        ctx.font = '800 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🎻 Melodie-Griffbrett · Gesuchter Ton: ${gate.label} (Versuch ${gate.failAttempts})`, cardX + 14, cardY + 17);

        ctx.drawImage(fretCanvas, cardX + 8, cardY + 30, cardW - 16, cardH - 36);
        ctx.restore();
    }

    drawSmallPlaster(ctx, x, y, rot) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.fillStyle = '#f3c699';
        ctx.strokeStyle = '#6f4e2b';
        ctx.lineWidth = 1;
        roundRectPath(ctx, -6, -2.6, 12, 5.2, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff3e2';
        ctx.fillRect(-2.2, -2, 4.4, 4);
        ctx.restore();
    }

    drawParticles(ctx) {
        const sym = this.theme?.particles?.symbol || '♪';
        for (const p of this.particles) {
            const alpha = Math.max(0, Math.min(1, p.life / (p.maxLife || 1)));
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            if (p.kind === 'note') {
                ctx.font = 'bold 18px sans-serif';
                ctx.fillText(sym, p.x, p.y);
            } else {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
        for (const ft of this.floatingTexts) {
            const alpha = Math.max(0, Math.min(1, ft.life / 1.25));
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.font = '800 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeStyle = '#090d16';
            ctx.lineWidth = 4;
            ctx.strokeText(ft.text, ft.x, ft.y);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.restore();
        }
    }

    drawIntegratedFeedbackBar(ctx, W, H, activeGate, now) {
        if (!activeGate) return;
        const liveValid = (this.hasLivePitch && now - this.lastPitchMs < 520 && this.lastDetectedMidi !== null)
            || this.pointerDown
            || now < this.pointerControlUntilMs;
        const playedMidiFloat = liveValid
            ? (this.pointerDown || now < this.pointerControlUntilMs ? this.targetBirdMidi : (this.lastDetectedMidi + (this.lastDetectedCents || 0) / 100))
            : null;
        const playedName = playedMidiFloat !== null ? this.midiToNoteName(Math.round(playedMidiFloat)) : '–';
        const diffCents = playedMidiFloat !== null ? Math.round((playedMidiFloat - activeGate.midi) * 100) : null;
        const inTol = diffCents !== null && Math.abs(diffCents) <= this.toleranceCents;

        let dirText = '🎤 Spiele Zielton';
        let accent = '#93c5fd';
        let bg = 'rgba(15, 23, 42, 0.90)';
        if (diffCents !== null) {
            if (inTol) {
                dirText = '✓ TREFFER! Halten';
                accent = '#34d399';
                bg = 'rgba(6, 78, 59, 0.92)';
            } else if (diffCents < 0) {
                dirText = `▲ HÖHER (${diffCents}c)`;
                accent = '#fbbf24';
                bg = 'rgba(69, 26, 3, 0.90)';
            } else {
                dirText = `▼ TIEFER (+${diffCents}c)`;
                accent = '#f97316';
                bg = 'rgba(67, 20, 7, 0.90)';
            }
        }

        const pillH = this.compactMobile ? 44 : 36;
        const pillW = this.compactMobile ? Math.min(W - 180, 480) : Math.min(W - 260, 560);
        const pillX = this.compactMobile ? W - pillW - 14 : (W - pillW) / 2;
        const pillY = H - pillH - 12;

        ctx.save();
        ctx.fillStyle = bg;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.2;
        roundRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = this.compactMobile
            ? '800 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
            : '700 15px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const summary = `🎯 ${activeGate.label} · 🎤 ${playedName} · ${dirText}`;
        ctx.fillText(summary, pillX + pillW / 2, pillY + pillH / 2);
        ctx.restore();
    }

    drawTopHud(ctx, W, now) {
        const nextGate = this.gates.find(g => g.state === 'listening') || this.gates[0];
        const targetLabel = nextGate ? nextGate.label : '–';
        const centStr = (this.hasLivePitch && now - this.lastPitchMs < 500)
            ? `${this.lastDetectedCents >= 0 ? '+' : ''}${this.lastDetectedCents}c`
            : '–';
        const heartsLeft = Math.max(0, 4 - this.damageLevel);
        const statusIcon = this.damageLevel === 0 ? '💚' : (this.damageLevel === 1 ? '🩹' : (this.damageLevel === 2 ? '🩹🩹' : (this.damageLevel === 3 ? '🤕' : '💥')));
        const statusWord = this.damageLevel === 0 ? '💚 Fit' : (this.damageLevel === 1 ? '🩹 1. Pflaster' : (this.damageLevel === 2 ? '🩹 2. Pflaster' : (this.damageLevel === 3 ? '🤕 Verband!' : '💥 Absturz')));
        const tierIcon = ['👟', '⚡', '🏎️', '🦸'][Math.max(0, Math.min(3, this.speedTier - 1))] || '⚡';
        const shieldTag = nextGate?.collidedOnce ? ` · 🛡️ V.${nextGate.failAttempts + 1}` : '';

        ctx.save();
        const hudCol = this.theme?.hud || { bg: 'rgba(13, 18, 28, 0.84)', border: 'rgba(218, 178, 92, 0.55)', text: '#f0f2f5' };
        if (this.compactMobile) {
            const line1 = `${this.theme.emoji} Ziel: ${targetLabel} (${centStr}) · ±${this.toleranceCents}c · ${tierIcon} ${statusIcon} ${heartsLeft}/4 · ★ ${this.score}`;
            ctx.font = '800 19px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            const pillW = Math.min(W - 24, ctx.measureText(line1).width + 36);
            const pillX = (W - pillW) / 2;
            const pillY = 14;
            ctx.fillStyle = hudCol.bg;
            ctx.strokeStyle = hudCol.border;
            ctx.lineWidth = 2;
            roundRectPath(ctx, pillX, pillY, pillW, 44, 22);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = hudCol.text;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(line1, W / 2, pillY + 22);
            ctx.restore();
            return;
        }

        const hudText = `${this.theme.emoji} Noten-Flug · Lauf ${this.runNumber} · ±${this.toleranceCents}c · ${tierIcon} St.${this.speedTier}/4 · Ziel: ${targetLabel} (${centStr})${shieldTag} · ${statusWord} (${heartsLeft}/4) · Score: ${this.score}`;
        ctx.font = '600 17px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        const textW = ctx.measureText(hudText).width;
        const pillW = Math.min(W - 48, textW + 42);
        const pillX = (W - pillW) / 2;
        const pillY = 18;

        ctx.fillStyle = hudCol.bg;
        ctx.strokeStyle = hudCol.border;
        ctx.lineWidth = 1.8;
        roundRectPath(ctx, pillX, pillY, pillW, 40, 20);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = hudCol.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(hudText, W / 2, pillY + 20);
        ctx.restore();
    }

    drawBanner(ctx, W, H) {
        ctx.save();
        ctx.font = '700 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        const tw = ctx.measureText(this.bannerText).width;
        const bw = Math.min(W - 60, tw + 48);
        const bx = (W - bw) / 2;
        const by = 72;
        ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
        ctx.strokeStyle = 'rgba(110, 231, 183, 0.8)';
        ctx.lineWidth = 2;
        roundRectPath(ctx, bx, by, bw, 42, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ecfdf5';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.bannerText, W / 2, by + 21);
        ctx.restore();
    }

    /**
     * Rendert eine kompakte Live-Vorschau des gewählten Genre-Grafik-Sets ins Start-Popup.
     */
    renderPreview(previewCanvas) {
        if (!previewCanvas) return;
        const ctx = previewCanvas.getContext('2d');
        if (!ctx) return;
        const W = previewCanvas.width || 540;
        const H = previewCanvas.height || 148;
        const now = performance.now();

        ctx.save();
        drawThemeBackdrop(ctx, this.theme, W, H, now);
        drawThemeStaffLines(ctx, this.theme, W, H);

        // Zwei Mini-Tore: links lauschend, rechts applaudierend
        const drawMiniGate = (gx, poseKey, variant) => {
            const gapTop = 44;
            const gapBottom = 94;
            const sprite = this.sprites[poseKey][variant % 3];
            const specW = 66;
            const specH = 44;
            drawThemeBottomObstacle(ctx, this.theme, gx, gapBottom + specH - 5, H, now);
            ctx.drawImage(sprite, gx - specW / 2, gapBottom - (poseKey === 'applause' ? 4 : 0), specW, specH);
            drawThemeTopObstacle(ctx, this.theme, gx, gapTop - 4);
            ctx.drawImage(sprite, gx - specW / 2, gapTop - 4 - specH + 4, specW, specH);

            const pal = poseKey === 'applause' ? this.theme.badgePalette.passed : this.theme.badgePalette.idle;
            ctx.beginPath();
            ctx.arc(gx, (gapTop + gapBottom) / 2, 13, 0, Math.PI * 2);
            ctx.fillStyle = pal[0];
            ctx.strokeStyle = pal[2];
            ctx.lineWidth = 2;
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = pal[3];
            ctx.font = '800 9px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(poseKey === 'applause' ? 'D3 ✓' : 'E3', gx, (gapTop + gapBottom) / 2);
        };

        drawMiniGate(W * 0.45, 'applause', 0);
        drawMiniGate(W * 0.78, 'listening', 1);

        // Mini-Spielfigur links (nutzt drawNoteHero über leichte Skalierung)
        const savedX = this.birdX;
        const savedY = this.birdY;
        const savedRecoil = this.birdRecoilX;
        const savedDmg = this.damageLevel;
        const savedCrash = this.crashing;
        const savedTier = this.speedTier;
        const savedGates = this.gates;
        this.birdX = W * 0.17;
        this.birdY = H * 0.49;
        this.birdRecoilX = 0;
        this.damageLevel = 0;
        this.crashing = false;
        this.speedTier = 1;
        this.gates = [];
        ctx.save();
        ctx.translate(this.birdX, this.birdY);
        ctx.scale(0.85, 0.85);
        ctx.translate(-this.birdX, -this.birdY);
        this.drawNoteHero(ctx, now);
        ctx.restore();
        this.birdX = savedX;
        this.birdY = savedY;
        this.birdRecoilX = savedRecoil;
        this.damageLevel = savedDmg;
        this.crashing = savedCrash;
        this.speedTier = savedTier;
        this.gates = savedGates;

        drawThemeFrame(ctx, this.theme, W, H);
        ctx.restore();
    }
}

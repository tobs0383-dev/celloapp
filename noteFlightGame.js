/**
 * "Noten-Flug": Tonhöhen-gesteuertes Lernspiel im Monty-Python-Cutout-Stil.
 * - Gesteuert durch Live-Tonhöhe (MIDI + Cent) entlang der Notenlinien.
 * - Tore aus dem gewählten Song (unten antike Säule, oben Holzschaukel).
 * - Start-Toleranz: ±40 Cent (Lauf 1), wird nach jedem geschafften Durchlauf enger.
 * - 4 Treffer-Stufen: 1. kleines Pflaster -> 2. zweites Pflaster -> 3. Verband -> 4. Absturz (Game Over).
 * - Jedes sauber durchflogene Tor heilt um 1 Stufe und lässt das jeweilige Publikum applaudieren.
 */

const HURT_QUIPS = Array.of('Autsch!', 'Schief!', 'Buh!', 'Oh nein!', 'Daneben!');
const TOLERANCE_STEPS = Array.of(40, 32, 25, 18, 12);

function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
}

export class NoteFlightGame {
    constructor(canvas, { midiToNoteName = null, onGatePass = null, onHit = null, onGameOver = null, onRunComplete = null } = {}) {
        this.canvas = canvas;
        this.ctx = canvas ? canvas.getContext('2d') : null;
        this.midiToNoteName = midiToNoteName || ((m) => `M${m}`);
        this.onGatePass = onGatePass;
        this.onHit = onHit;
        this.onGameOver = onGameOver;
        this.onRunComplete = onRunComplete;

        this.width = 1280;
        this.height = 720;

        this.running = false;
        this.rafId = null;
        this.lastFrameMs = 0;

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
        this.crashing = false;
        this.crashVy = 0;
        this.crashRot = 0;
        this.invulnUntilMs = 0;
        this.hitFlashUntilMs = 0;
        this.healFlashUntilMs = 0;

        // Live-Pitch
        this.lastPitchMs = 0;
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

        this.sprites = this.buildAudienceSprites();
        this.bindPointerControls();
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
        const makePair = (pose, variant) => {
            const c = document.createElement('canvas');
            c.width = 168;
            c.height = 112;
            const g = c.getContext('2d');
            const archetypes = variant === 0
                ? [
                    { x: 54, skin: '#ecc39b', tunic: '#e9dfc7', trim: '#a67b3c', beard: true, hair: '#9e9589', hairStyle: 'curly', helmet: false },
                    { x: 112, skin: '#e4b388', tunic: '#8b5e34', trim: '#c79a4b', beard: false, hair: '#4a3525', hairStyle: 'short', helmet: false }
                ]
                : (variant === 1
                    ? [
                        { x: 54, skin: '#ecc39b', tunic: '#4b6b8a', trim: '#d4b468', beard: false, hair: '#69625b', hairStyle: 'short', helmet: false },
                        { x: 112, skin: '#e6b88e', tunic: '#b64937', trim: '#d9b55d', beard: true, hair: '#3b281c', hairStyle: 'short', helmet: true }
                    ]
                    : [
                        { x: 54, skin: '#efd0ad', tunic: '#d8cfb8', trim: '#6f5b3e', beard: true, hair: '#c5beb2', hairStyle: 'bald', helmet: false },
                        { x: 112, skin: '#deb084', tunic: '#5d7a52', trim: '#c9a653', beard: false, hair: '#3b2b20', hairStyle: 'curly', helmet: false }
                    ]);

            // Paper-Cutout Umriss-Schatten
            g.save();
            archetypes.forEach(a => this.drawComicSpectator(g, a, pose, true));
            archetypes.forEach(a => this.drawComicSpectator(g, a, pose, false));
            g.restore();
            return c;
        };

        const cache = {
            listening: [makePair('listening', 0), makePair('listening', 1), makePair('listening', 2)],
            applause: [makePair('applause', 0), makePair('applause', 1), makePair('applause', 2)],
            offended: [makePair('offended', 0), makePair('offended', 1), makePair('offended', 2)]
        };
        return cache;
    }

    drawComicSpectator(g, cfg, pose, isOutlinePass) {
        const cx = cfg.x;
        const baseY = 104;
        g.save();

        if (isOutlinePass) {
            g.fillStyle = '#f5eedc';
            g.strokeStyle = '#f5eedc';
            g.lineWidth = 10;
            g.lineJoin = 'round';
            g.lineCap = 'round';
        } else {
            g.strokeStyle = '#1b1713';
            g.lineWidth = 2.2;
            g.lineJoin = 'round';
            g.lineCap = 'round';
        }

        // Sandalen & Beine
        [-8, 8].forEach(dx => {
            g.fillStyle = isOutlinePass ? '#f5eedc' : '#d6aa82';
            g.beginPath();
            g.rect(cx + dx - 4, baseY - 18, 8, 13);
            if (isOutlinePass) g.stroke();
            else { g.fill(); g.stroke(); }

            g.fillStyle = isOutlinePass ? '#f5eedc' : '#6f4827';
            g.beginPath();
            g.ellipse(cx + dx + (dx > 0 ? 2 : -1), baseY - 3, 7, 3.5, 0, 0, Math.PI * 2);
            if (isOutlinePass) g.stroke();
            else { g.fill(); g.stroke(); }
        });

        // Tunika / Körper
        g.fillStyle = isOutlinePass ? '#f5eedc' : cfg.tunic;
        g.beginPath();
        g.moveTo(cx - 17, baseY - 16);
        g.lineTo(cx - 14, baseY - 54);
        g.lineTo(cx + 14, baseY - 54);
        g.lineTo(cx + 17, baseY - 16);
        g.closePath();
        if (isOutlinePass) g.stroke();
        else {
            g.fill();
            g.stroke();
            // Schärpe / Toga-Falte
            g.fillStyle = cfg.trim;
            g.beginPath();
            g.moveTo(cx - 13, baseY - 53);
            g.lineTo(cx + 13, baseY - 26);
            g.lineTo(cx + 15, baseY - 19);
            g.lineTo(cx - 15, baseY - 43);
            g.closePath();
            g.fill();
            g.stroke();
        }

        // Kopf (leicht übergroß im Terry-Gilliam-Stil)
        const headY = baseY - 70;
        const headTilt = pose === 'listening' ? 0.08 : (pose === 'offended' ? -0.07 : 0);
        g.save();
        g.translate(cx, headY);
        g.rotate(headTilt);

        // Übergroße Comic-Ohren
        g.fillStyle = isOutlinePass ? '#f5eedc' : cfg.skin;
        [-16, 16].forEach(ex => {
            g.beginPath();
            g.ellipse(ex, 2, pose === 'listening' ? 7 : 5, pose === 'listening' ? 9 : 6.5, 0, 0, Math.PI * 2);
            if (isOutlinePass) g.stroke();
            else { g.fill(); g.stroke(); }
        });

        // Kopfform
        g.fillStyle = isOutlinePass ? '#f5eedc' : cfg.skin;
        g.beginPath();
        g.ellipse(0, 0, 15, 17, 0, 0, Math.PI * 2);
        if (isOutlinePass) g.stroke();
        else { g.fill(); g.stroke(); }

        if (!isOutlinePass) {
            // Bart (optional)
            if (cfg.beard) {
                g.fillStyle = cfg.hair;
                g.beginPath();
                g.moveTo(-13, 4);
                g.quadraticCurveTo(0, 24, 13, 4);
                g.quadraticCurveTo(0, 11, -13, 4);
                g.closePath();
                g.fill();
                g.stroke();
            }

            // Haare oder Römer-Helm
            if (cfg.helmet) {
                g.fillStyle = '#c89b3c';
                g.beginPath();
                g.arc(0, -5, 16, Math.PI, 0);
                g.lineTo(16, -2);
                g.lineTo(-16, -2);
                g.closePath();
                g.fill();
                g.stroke();
                g.fillStyle = '#b93829';
                g.beginPath();
                g.ellipse(0, -21, 13, 6, 0, Math.PI, 0);
                g.fill();
                g.stroke();
            } else if (cfg.hairStyle !== 'bald') {
                g.fillStyle = cfg.hair;
                g.beginPath();
                g.arc(0, -6, 15, Math.PI * 0.95, Math.PI * 2.05);
                g.fill();
                g.stroke();
            }

            // Expressive Augen
            g.fillStyle = '#ffffff';
            [-5.5, 5.5].forEach(ex => {
                g.beginPath();
                g.ellipse(ex, -3, 4.2, 4.6, 0, 0, Math.PI * 2);
                g.fill();
                g.stroke();
                g.fillStyle = '#141414';
                g.beginPath();
                const py = pose === 'applause' ? -4 : -2.5;
                g.arc(ex, py, 1.8, 0, Math.PI * 2);
                g.fill();
                g.fillStyle = '#ffffff';
            });

            // Große Comic-Nase
            g.fillStyle = '#d99e72';
            g.beginPath();
            g.ellipse(1, 2, 3.3, 4.5, 0.2, 0, Math.PI * 2);
            g.fill();
            g.stroke();

            // Augenbrauen & Mund nach Pose
            g.strokeStyle = '#1b1713';
            g.lineWidth = 2.2;
            if (pose === 'offended') {
                // Wütende V-Brauen + Schmollmund
                g.beginPath();
                g.moveTo(-10, -10); g.lineTo(-2, -7);
                g.moveTo(10, -10); g.lineTo(2, -7);
                g.stroke();
                g.beginPath();
                g.arc(0, 11, 5.5, Math.PI * 1.15, Math.PI * 1.85);
                g.stroke();
            } else if (pose === 'applause') {
                // Freudig strahlender Mund + rosige Wangen
                g.fillStyle = 'rgba(232, 93, 93, 0.45)';
                g.beginPath();
                g.arc(-8, 4, 3, 0, Math.PI * 2);
                g.arc(8, 4, 3, 0, Math.PI * 2);
                g.fill();
                g.fillStyle = '#70201c';
                g.beginPath();
                g.arc(0, 7, 6.5, 0, Math.PI);
                g.closePath();
                g.fill();
                g.stroke();
            } else {
                // Erwartungsfrohes O-Staunen
                g.fillStyle = '#7a332b';
                g.beginPath();
                g.ellipse(0, 9.5, 3.2, 4, 0, 0, Math.PI * 2);
                g.fill();
                g.stroke();
            }
        }
        g.restore();

        // Arme & Hände je Pose
        g.fillStyle = isOutlinePass ? '#f5eedc' : cfg.skin;
        if (pose === 'listening') {
            // Hände erwartungsfreudig hinter beide Ohren gelegt
            [-1, 1].forEach(dir => {
                g.beginPath();
                g.moveTo(cx + dir * 13, baseY - 48);
                g.lineTo(cx + dir * 24, headY - 2);
                g.lineTo(cx + dir * 18, headY - 8);
                g.lineTo(cx + dir * 9, baseY - 43);
                g.closePath();
                if (isOutlinePass) g.stroke();
                else { g.fill(); g.stroke(); }

                g.beginPath();
                g.ellipse(cx + dir * 21, headY - 3, 4.5, 6, dir * 0.25, 0, Math.PI * 2);
                if (isOutlinePass) g.stroke();
                else { g.fill(); g.stroke(); }
            });
        } else if (pose === 'applause') {
            // Hände klatschen hoch vor Gesicht/Brust
            [-1, 1].forEach(dir => {
                g.beginPath();
                g.moveTo(cx + dir * 13, baseY - 47);
                g.lineTo(cx + dir * 6, headY + 12);
                g.lineTo(cx + dir * 2, headY + 8);
                g.lineTo(cx + dir * 10, baseY - 41);
                g.closePath();
                if (isOutlinePass) g.stroke();
                else { g.fill(); g.stroke(); }

                g.beginPath();
                g.ellipse(cx + dir * 4, headY + 10, 4.5, 5.5, dir * -0.25, 0, Math.PI * 2);
                if (isOutlinePass) g.stroke();
                else { g.fill(); g.stroke(); }
            });
        } else {
            // Beleidigt: Arme verschränkt / Faust erhoben
            [-1, 1].forEach(dir => {
                g.beginPath();
                g.moveTo(cx + dir * 13, baseY - 46);
                g.lineTo(cx + dir * 22, baseY - 56);
                g.lineTo(cx + dir * 18, baseY - 62);
                g.lineTo(cx + dir * 10, baseY - 42);
                g.closePath();
                if (isOutlinePass) g.stroke();
                else { g.fill(); g.stroke(); }
                g.beginPath();
                g.arc(cx + dir * 20, baseY - 60, 4.5, 0, Math.PI * 2);
                if (isOutlinePass) g.stroke();
                else { g.fill(); g.stroke(); }
            });
        }

        g.restore();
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
        this.runNumber = 1;
        this.toleranceCents = this.getToleranceForRun(1);
        this.score = 0;
        this.passedTotal = 0;
        this.bestRun = 1;
        this.damageLevel = 0;
        this.crashing = false;
        this.crashVy = 0;
        this.crashRot = 0;
        this.invulnUntilMs = 0;
        this.hitFlashUntilMs = 0;
        this.healFlashUntilMs = 0;
        this.particles = new Array();
        this.floatingTexts = new Array();

        const firstMidi = this.songMidis[0] ?? 48;
        this.birdMidi = firstMidi;
        this.targetBirdMidi = firstMidi;
        this.cameraMidi = firstMidi;
        this.targetCameraMidi = firstMidi;
        this.hasLivePitch = false;
        this.lastPitchMs = 0;
        this.lastDetectedCents = 0;

        this.spawnRunGates(1);
        this.bannerText = `Lauf 1 · Starttoleranz ±${this.toleranceCents} Cent`;
        this.bannerUntilMs = performance.now() + 2600;

        this.startLoop();
    }

    spawnRunGates(run = 1) {
        this.toleranceCents = this.getToleranceForRun(run);
        const startX = this.birdX + 470;
        this.gates = this.songMidis.map((midi, idx) => ({
            id: `${run}_${idx}`,
            index: idx,
            midi,
            label: this.midiToNoteName(midi),
            x: startX + idx * this.gateSpacingPx,
            gapHalf: this.getGapHalfPx(this.toleranceCents),
            variant: idx % 3,
            state: 'listening', // 'listening' | 'passed' | 'hit'
            stateUntilMs: 0,
            quip: HURT_QUIPS[idx % HURT_QUIPS.length]
        }));
    }

    startLoop() {
        this.stopLoop();
        this.running = true;
        this.lastFrameMs = performance.now();
        const tick = (now) => {
            if (!this.running) return;
            const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
            this.lastFrameMs = now;
            this.update(dt, now);
            this.render(now);
            if (this.running) {
                this.rafId = requestAnimationFrame(tick);
            }
        };
        this.rafId = requestAnimationFrame(tick);
    }

    stopLoop() {
        this.running = false;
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
        this.lastDetectedCents = Math.round(Number(res.cents) || 0);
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
            this.birdMidi += (this.targetBirdMidi - this.birdMidi) * Math.min(1, dt * 18);
        } else if (this.hasLivePitch && silentMs < 420) {
            this.birdMidi += (this.targetBirdMidi - this.birdMidi) * Math.min(1, dt * 11.5);
        } else if (silentMs >= 420) {
            // Ganz sanftes Ausgleiten erst nach spürbarer Pause, damit Bogenwechsel fair bleiben
            this.hasLivePitch = false;
            this.birdMidi -= 0.18 * dt;
        }
        this.birdY = Math.max(58, Math.min(this.height - 48, this.midiToY(this.birdMidi)));

        // Tore nach links scrollen (Tempo steigt pro Durchlauf moderat an)
        const speed = this.scrollSpeedPx + Math.min(75, (this.runNumber - 1) * 14);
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
                    this.triggerGateHit(gate, now);
                    break;
                }
            } else if (birdLeft > gateRight) {
                this.triggerGatePass(gate, now);
            }
        }

        this.updateParticles(dt);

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

        const healed = this.damageLevel > 0;
        if (healed) {
            this.damageLevel = Math.max(0, this.damageLevel - 1);
            this.healFlashUntilMs = now + 700;
        }

        const gy = this.midiToY(gate.midi);
        for (let i = 0; i < 16; i++) {
            const ang = (Math.PI * 2 * i) / 16;
            const spd = 65 + Math.random() * 120;
            this.particles.push({
                x: gate.x,
                y: gy,
                vx: Math.cos(ang) * spd - 30,
                vy: Math.sin(ang) * spd,
                life: 0.75 + Math.random() * 0.35,
                maxLife: 1.0,
                color: i % 2 === 0 ? '#10b981' : '#fbbf24',
                size: 3 + Math.random() * 4,
                kind: i % 4 === 0 ? 'note' : 'star'
            });
        }
        this.floatingTexts.push({
            x: gate.x,
            y: gy - 42,
            text: healed ? `👏 +${10 * this.runNumber} · 💚 Geheilt!` : `👏 +${10 * this.runNumber}`,
            color: healed ? '#6ee7b7' : '#fde68a',
            life: 1.25
        });

        if (this.onGatePass) {
            this.onGatePass({ gate, score: this.score, healed, damageLevel: this.damageLevel });
        }
    }

    triggerGateHit(gate, now) {
        gate.state = 'hit';
        gate.stateUntilMs = now + 2000;
        this.damageLevel += 1;
        this.invulnUntilMs = now + 850;
        this.hitFlashUntilMs = now + 520;

        // Crash-Effekt um die Note herum
        for (let i = 0; i < 22; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 90 + Math.random() * 185;
            this.particles.push({
                x: this.birdX,
                y: this.birdY,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                life: 0.55 + Math.random() * 0.35,
                maxLife: 0.9,
                color: i % 3 === 0 ? '#ef4444' : (i % 3 === 1 ? '#f59e0b' : '#ffffff'),
                size: 4 + Math.random() * 5,
                kind: 'crash'
            });
        }

        const labelByHit = {
            1: '🩹 Kleines Pflaster!',
            2: '🩹 Zweites Pflaster!',
            3: '🤕 Verband! Vorsicht!',
            4: '💥 Absturz!'
        };
        this.floatingTexts.push({
            x: this.birdX,
            y: this.birdY - 40,
            text: labelByHit[this.damageLevel] || '💥 Treffer!',
            color: '#fca5a5',
            life: 1.35
        });

        if (this.onHit) {
            this.onHit({ gate, damageLevel: this.damageLevel });
        }

        if (this.damageLevel >= 4) {
            this.crashing = true;
            this.crashVy = -190;
        }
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

        // Bühnen-Hintergrund (tiefes Nachtblau)
        const bgGrad = ctx.createRadialGradient(W * 0.45, H * 0.45, 60, W * 0.5, H * 0.5, W * 0.72);
        bgGrad.addColorStop(0, '#132347');
        bgGrad.addColorStop(0.65, '#0b152c');
        bgGrad.addColorStop(1, '#060c1a');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        // 5 goldene Notenlinien zentriert um das aktive Tor-Fenster
        this.drawStaffLines(ctx, W, H);

        // Tore (antike Säule + Publikum unten, Holzschaukel + Publikum oben)
        for (const gate of this.gates) {
            if (gate.x < -170 || gate.x > W + 170) continue;
            this.drawGate(ctx, gate, now);
        }

        // Partikel & schwebende Texte
        this.drawParticles(ctx);

        // Geflügelte Note ("Spielfigur") inkl. Crash-Effekt / Pflaster / Verband
        this.drawNoteHero(ctx, now);

        // Papier-Cutout Rahmen (Terry-Gilliam-Collage-Rand)
        this.drawParchmentFrame(ctx, W, H);

        // Kompakte HUD-Pille oben (kein Stör-UI)
        this.drawTopHud(ctx, W, now);

        // Laufwechsel-Banner
        if (now < this.bannerUntilMs && this.bannerText) {
            this.drawBanner(ctx, W, H);
        }

        ctx.restore();
    }

    drawStaffLines(ctx, W) {
        const centerY = this.height * 0.52;
        const lineSpacing = 22;
        for (let i = -2; i <= 2; i++) {
            const y = centerY + i * lineSpacing;
            const grad = ctx.createLinearGradient(0, y, W, y);
            grad.addColorStop(0, 'rgba(218, 178, 92, 0.08)');
            grad.addColorStop(0.25, 'rgba(218, 178, 92, 0.34)');
            grad.addColorStop(0.75, 'rgba(218, 178, 92, 0.34)');
            grad.addColorStop(1, 'rgba(218, 178, 92, 0.08)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(W, y);
            ctx.stroke();
        }
    }

    drawGate(ctx, gate, now) {
        const gx = gate.x;
        const { gapTop, gapBottom, centerY: effectiveCenterY } = this.getGateGeometry(gate);

        // Sanftes vertikales Durchflug-Leuchten im Korridor (ohne Kasten-Rahmen!)
        const isPassed = gate.state === 'passed';
        const isHit = gate.state === 'hit';
        const glowGrad = ctx.createRadialGradient(gx, effectiveCenterY, 8, gx, effectiveCenterY, Math.max(55, gate.gapHalf * 1.15));
        if (isPassed) {
            glowGrad.addColorStop(0, 'rgba(16, 185, 129, 0.34)');
            glowGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
        } else if (isHit) {
            glowGrad.addColorStop(0, 'rgba(239, 68, 68, 0.30)');
            glowGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
        } else {
            glowGrad.addColorStop(0, 'rgba(16, 185, 129, 0.22)');
            glowGrad.addColorStop(0.65, 'rgba(245, 198, 92, 0.08)');
            glowGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
        }
        ctx.fillStyle = glowGrad;
        ctx.fillRect(gx - 55, gapTop, 110, Math.max(20, gapBottom - gapTop));

        // Pose bestimmen + leichte Animation beim Klatschen oder Beleidigtsein
        const poseKey = isPassed ? 'applause' : (isHit ? 'offended' : 'listening');
        const sprite = this.sprites[poseKey][gate.variant % 3];
        const cheerBounce = isPassed ? Math.abs(Math.sin(now * 0.015)) * 7 : 0;
        const shakeX = (isHit && now < gate.stateUntilMs) ? Math.sin(now * 0.05) * 4 : 0;

        // --- UNTEN: Antike Marmorsäule + Publikum ---
        const specW = 108;
        const specH = 72;
        const pillarTopY = gapBottom + specH - 8;
        this.drawAntiqueColumn(ctx, gx + shakeX, pillarTopY, this.height);
        ctx.drawImage(sprite, gx - specW / 2 + shakeX, gapBottom - cheerBounce, specW, specH);

        // --- OBEN: Schaukel an Seilen + Publikum ---
        const swingPlankY = gapTop - 6;
        this.drawWoodenSwing(ctx, gx + shakeX, swingPlankY);
        ctx.drawImage(sprite, gx - specW / 2 + shakeX, swingPlankY - specH + 5 - cheerBounce * 0.5, specW, specH);

        // Beleidigte Comic-Sprechblase bei Treffer
        if (isHit) {
            this.drawComicSpeechBubble(ctx, gx + 48, gapBottom + 18, gate.quip || 'Autsch!');
        }

        // Zielton-Medaillon in der Lücke
        ctx.save();
        ctx.beginPath();
        ctx.arc(gx, effectiveCenterY, 23, 0, Math.PI * 2);
        const badgeGrad = ctx.createRadialGradient(gx - 6, effectiveCenterY - 6, 3, gx, effectiveCenterY, 24);
        if (isPassed) {
            badgeGrad.addColorStop(0, '#6ee7b7');
            badgeGrad.addColorStop(1, '#059669');
            ctx.strokeStyle = '#d1fae5';
        } else if (isHit) {
            badgeGrad.addColorStop(0, '#fca5a5');
            badgeGrad.addColorStop(1, '#b91c1c');
            ctx.strokeStyle = '#fee2e2';
        } else {
            badgeGrad.addColorStop(0, '#fde68a');
            badgeGrad.addColorStop(1, '#b7791f');
            ctx.strokeStyle = '#fef3c7';
        }
        ctx.fillStyle = badgeGrad;
        ctx.lineWidth = 2.5;
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isPassed || isHit ? '#ffffff' : '#1b1408';
        ctx.font = '800 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isPassed ? `${gate.label} ✓` : gate.label, gx, effectiveCenterY);
        ctx.restore();
    }

    drawAntiqueColumn(ctx, cx, topY, bottomY) {
        if (topY >= bottomY) return;
        const shaftW = 58;
        const capW = 86;
        const capH = 26;
        ctx.save();

        // Cutout-Rand hinter Säule
        ctx.fillStyle = '#f5eedc';
        ctx.fillRect(cx - capW / 2 - 4, topY - 4, capW + 8, capH + 8);
        ctx.fillRect(cx - shaftW / 2 - 4, topY + capH - 2, shaftW + 8, bottomY - topY + 6);

        // Säulenschaft (Marmor-Verlauf + Kanneluren)
        const sGrad = ctx.createLinearGradient(cx - shaftW / 2, 0, cx + shaftW / 2, 0);
        sGrad.addColorStop(0, '#c6beab');
        sGrad.addColorStop(0.35, '#ebe5d6');
        sGrad.addColorStop(0.75, '#d6cebb');
        sGrad.addColorStop(1, '#a99f8c');
        ctx.fillStyle = sGrad;
        ctx.strokeStyle = '#241e18';
        ctx.lineWidth = 2;
        ctx.fillRect(cx - shaftW / 2, topY + capH, shaftW, bottomY - topY);
        ctx.strokeRect(cx - shaftW / 2, topY + capH, shaftW, bottomY - topY);

        ctx.strokeStyle = 'rgba(72, 62, 48, 0.45)';
        ctx.lineWidth = 1.6;
        for (let dx = -20; dx <= 20; dx += 10) {
            ctx.beginPath();
            ctx.moveTo(cx + dx, topY + capH + 3);
            ctx.lineTo(cx + dx, bottomY);
            ctx.stroke();
        }

        // Ionisches Kapitell mit Schnecken-Voluten
        ctx.fillStyle = '#e6decb';
        ctx.strokeStyle = '#241e18';
        ctx.lineWidth = 2.2;
        roundRectPath(ctx, cx - capW / 2, topY, capW, capH, 5);
        ctx.fill();
        ctx.stroke();

        [-capW / 2 + 10, capW / 2 - 10].forEach(vx => {
            ctx.fillStyle = '#d7ceb8';
            ctx.beginPath();
            ctx.arc(cx + vx, topY + capH / 2 + 1, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx + vx, topY + capH / 2 + 1, 3.2, 0, Math.PI * 1.7);
            ctx.stroke();
        });

        ctx.restore();
    }

    drawWoodenSwing(ctx, cx, plankY) {
        const plankW = 94;
        const plankH = 11;
        const ropeOffset = plankW / 2 - 9;
        ctx.save();

        // Hanfseile bis an den oberen Rand
        ctx.strokeStyle = '#f5eedc';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(cx - ropeOffset, 0); ctx.lineTo(cx - ropeOffset, plankY);
        ctx.moveTo(cx + ropeOffset, 0); ctx.lineTo(cx + ropeOffset, plankY);
        ctx.stroke();

        ctx.strokeStyle = '#b48a52';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(cx - ropeOffset, 0); ctx.lineTo(cx - ropeOffset, plankY);
        ctx.moveTo(cx + ropeOffset, 0); ctx.lineTo(cx + ropeOffset, plankY);
        ctx.stroke();

        // Cutout + Holzbrett
        ctx.fillStyle = '#f5eedc';
        roundRectPath(ctx, cx - plankW / 2 - 3, plankY - plankH - 3, plankW + 6, plankH + 6, 4);
        ctx.fill();

        const wGrad = ctx.createLinearGradient(cx, plankY - plankH, cx, plankY);
        wGrad.addColorStop(0, '#9f6b3a');
        wGrad.addColorStop(1, '#6f4621');
        ctx.fillStyle = wGrad;
        ctx.strokeStyle = '#21160d';
        ctx.lineWidth = 2;
        roundRectPath(ctx, cx - plankW / 2, plankY - plankH, plankW, plankH, 3);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }

    drawComicSpeechBubble(ctx, x, y, text) {
        ctx.save();
        ctx.fillStyle = '#fff8e7';
        ctx.strokeStyle = '#1b1713';
        ctx.lineWidth = 2;
        roundRectPath(ctx, x - 34, y - 15, 68, 26, 9);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#b91c1c';
        ctx.font = '800 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x, y - 2);
        ctx.restore();
    }

    drawNoteHero(ctx, now) {
        const x = this.birdX;
        const y = this.birdY;
        const isHitFlashing = now < this.hitFlashUntilMs;
        const isBlink = now < this.invulnUntilMs && Math.floor(now / 85) % 2 === 1;

        ctx.save();
        ctx.translate(x, y);

        if (this.crashing) {
            ctx.rotate(this.crashRot);
        } else {
            const pitchVelTilt = Math.max(-0.28, Math.min(0.28, (this.birdMidi - this.targetBirdMidi) * 0.25));
            ctx.rotate(pitchVelTilt);
        }

        if (isBlink && !this.crashing) {
            ctx.globalAlpha = 0.65;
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

        // Flügel (schlägt sanft animiert)
        const flap = Math.sin(now * 0.018) * 0.35;
        ctx.save();
        ctx.translate(-10, -4);
        ctx.rotate(-0.35 + flap);
        ctx.fillStyle = '#f5eedc';
        ctx.strokeStyle = '#1b1713';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-24, -18, -28, -4);
        ctx.quadraticCurveTo(-22, 6, -4, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Notenhals + Fähnchen (schwarz-golden im Paper-Cutout-Rand)
        ctx.strokeStyle = '#f5eedc';
        ctx.lineWidth = 8.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(11, -33);
        ctx.quadraticCurveTo(23, -24, 24, -13);
        ctx.stroke();

        ctx.strokeStyle = '#d4a644';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(11, -33);
        ctx.quadraticCurveTo(23, -24, 24, -13);
        ctx.stroke();

        // Mini-Cellobogen neben der Note
        ctx.save();
        ctx.translate(21, -2);
        ctx.rotate(0.28);
        ctx.strokeStyle = '#f5eedc';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 18); ctx.stroke();
        ctx.strokeStyle = '#8b4513';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 18); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(2.2, -16); ctx.lineTo(2.2, 16); ctx.stroke();
        ctx.restore();

        // Notenkopf ("Körper")
        ctx.fillStyle = '#f5eedc';
        ctx.beginPath();
        ctx.ellipse(0, 2, 18, 14, -0.25, 0, Math.PI * 2);
        ctx.fill();

        const headGrad = ctx.createRadialGradient(-4, -2, 2, 0, 2, 16);
        headGrad.addColorStop(0, '#444b57');
        headGrad.addColorStop(1, '#111419');
        ctx.fillStyle = headGrad;
        ctx.strokeStyle = '#d4a644';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 2, 15, 11.5, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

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
        for (const p of this.particles) {
            const alpha = Math.max(0, Math.min(1, p.life / (p.maxLife || 1)));
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            if (p.kind === 'note') {
                ctx.font = 'bold 18px sans-serif';
                ctx.fillText('♪', p.x, p.y);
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

    drawParchmentFrame(ctx, W, H) {
        ctx.save();
        ctx.strokeStyle = '#e8dcc0';
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, W - 10, H - 10);
        ctx.strokeStyle = '#2d2418';
        ctx.lineWidth = 2;
        ctx.strokeRect(10, 10, W - 20, H - 20);
        ctx.restore();
    }

    drawTopHud(ctx, W, now) {
        const nextGate = this.gates.find(g => g.state === 'listening') || this.gates[0];
        const targetLabel = nextGate ? nextGate.label : '–';
        const centStr = (this.hasLivePitch && now - this.lastPitchMs < 500)
            ? `${this.lastDetectedCents >= 0 ? '+' : ''}${this.lastDetectedCents}c`
            : '–';
        const heartsLeft = Math.max(0, 4 - this.damageLevel);
        const statusIcon = this.damageLevel === 0 ? '💚 Fit' : (this.damageLevel === 1 ? '🩹 1. Pflaster' : (this.damageLevel === 2 ? '🩹 2. Pflaster' : (this.damageLevel === 3 ? '🤕 Verband!' : '💥 Absturz')));
        const hudText = `Noten-Flug · Lauf ${this.runNumber} · ±${this.toleranceCents}c · Ziel: ${targetLabel} (${centStr}) · ${statusIcon} (${heartsLeft}/4) · Score: ${this.score}`;

        ctx.save();
        ctx.font = '600 17px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        const textW = ctx.measureText(hudText).width;
        const pillW = Math.min(W - 48, textW + 42);
        const pillX = (W - pillW) / 2;
        const pillY = 18;

        ctx.fillStyle = 'rgba(13, 18, 28, 0.84)';
        ctx.strokeStyle = 'rgba(218, 178, 92, 0.55)';
        ctx.lineWidth = 1.8;
        roundRectPath(ctx, pillX, pillY, pillW, 40, 20);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f0f2f5';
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
}

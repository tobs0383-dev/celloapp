export class FretboardUI {
    constructor(fretCanvas, sheetCanvas, midiHandler, liveHistoryCanvas = null, editorCanvas = null) {
        this.fretCanvas = fretCanvas;
        this.fretCtx = fretCanvas.getContext('2d');
        this.sheetCanvas = sheetCanvas;
        this.sheetCtx = sheetCanvas.getContext('2d');
        this.liveHistoryCanvas = liveHistoryCanvas;
        this.liveHistoryCtx = liveHistoryCanvas ? liveHistoryCanvas.getContext('2d') : null;
        this.editorCanvas = editorCanvas;
        this.editorCtx = editorCanvas ? editorCanvas.getContext('2d') : null;
        this.editorHitboxes = new Array();
        this.midiHandler = midiHandler;

        this.strings = Array.of(
            { name: 'A', openMidi: 57 },
            { name: 'D', openMidi: 50 },
            { name: 'G', openMidi: 43 },
            { name: 'C', openMidi: 36 }
        );
        this.guitarStrings = Array.of(
            { name: 'e', openMidi: 64 },
            { name: 'B', openMidi: 59 },
            { name: 'G', openMidi: 55 },
            { name: 'D', openMidi: 50 },
            { name: 'A', openMidi: 45 },
            { name: 'E', openMidi: 40 }
        );
        this.maxFrets = 12; // Bis zur Oktave (4. Lage gestreckt)
        this.currentPosition = 1;
        this.minFret = 1;
        this.maxFret = 6;
        this.goodCents = 12;
        this.warnCents = 25;
    }

    setCentTolerance(good = 12, warn = 25) {
        this.goodCents = Math.max(5, Number(good) || 12);
        this.warnCents = Math.max(this.goodCents + 5, Number(warn) || 25);
    }

    setPositionContext(posNum = 1, minFret = 1, maxFret = 6) {
        this.currentPosition = posNum;
        this.minFret = minFret;
        this.maxFret = maxFret;
    }

    // Berechnet Saite & Finger passend zur gewählten Lage
    getFingering(midi) {
        // Zuerst prüfen, ob es eine Leersaite ist
        for (let s = 0; s < this.strings.length; s++) {
            if (midi === this.strings[s].openMidi) {
                return { stringIndex: s, fret: 0, finger: '0' };
            }
        }

        // Danach passende Saite im aktiven Lagen-Fenster suchen (von tief nach hoch)
        for (let s = this.strings.length - 1; s >= 0; s--) {
            const diff = midi - this.strings[s].openMidi;
            if (diff >= this.minFret && diff <= this.maxFret) {
                return {
                    stringIndex: s,
                    fret: diff,
                    finger: this.fretToFinger(diff, this.minFret)
                };
            }
        }

        // Fallback für Melodien außerhalb der Standard-Lage
        for (let s = this.strings.length - 1; s >= 0; s--) {
            const diff = midi - this.strings[s].openMidi;
            if (diff > 0 && diff <= this.maxFrets) {
                return { stringIndex: s, fret: diff, finger: '?' };
            }
        }
        return null;
    }

    fretToFinger(fret, baseFret) {
        if (fret === 0) return '0';
        const rel = fret - baseFret;
        if (rel === 0) return '1';
        if (rel === 1) return '1/2';
        if (rel === 2) return '2/3';
        if (rel === 3) return '3/4';
        if (rel === 4) return '4';
        if (rel >= 5) return '4+'; // Gestreckter 4. Finger
        return '';
    }

        drawFretboard({ allowedPool = new Array(), targetMidi = null, nextTargetMidi = null, detectedMidi = null, cents = 0, hitMidi = null, hitProgress = 0, visibleFrets = 12, noteEvaluationMap = null }) {
        const fretCount = Math.max(6, Math.min(this.maxFrets, visibleFrets));
        const targetWidth = fretCount < this.maxFrets ? 430 : 800;
        if (this.fretCanvas.width !== targetWidth) {
            this.fretCanvas.width = targetWidth;
        }

        const ctx = this.fretCtx;
        const w = this.fretCanvas.width;
        const h = this.fretCanvas.height;

        ctx.clearRect(0, 0, w, h);

        const padLeft = 65;
        const padRight = 20;
        const padTop = 38;
        const padBottom = 30;
        const boardW = w - padLeft - padRight;
        const boardH = h - padTop - padBottom;
        const fretStep = boardW / fretCount;
        const stringStep = boardH / (this.strings.length - 1);

        // Griffbrett-Hintergrund
        ctx.fillStyle = '#181a1f';
        ctx.fillRect(padLeft, padTop - 15, boardW, boardH + 30);

        // Aktiven Lagen-Bereich optisch hervorheben
        const zoneStartFret = Math.min(fretCount, Math.max(1, this.minFret));
        const zoneEndFret = Math.min(fretCount, this.maxFret);
        if (zoneEndFret >= zoneStartFret) {
            const zoneX = padLeft + (zoneStartFret - 1) * fretStep;
            const zoneW = (zoneEndFret - zoneStartFret + 1) * fretStep;
            ctx.fillStyle = 'rgba(59, 130, 246, 0.08)';
            ctx.fillRect(zoneX, padTop - 15, zoneW, boardH + 30);
        }

        // Sattel (Nut) links
        ctx.fillStyle = '#d1d5db';
        ctx.fillRect(padLeft - 6, padTop - 15, 6, boardH + 30);

        // Orientierungslinien (Halbtonschritte 1 bis fretCount)
        ctx.strokeStyle = '#2d333b';
        ctx.lineWidth = 1.5;
        ctx.textAlign = 'center';

        for (let f = 1; f <= fretCount; f++) {
            const x = padLeft + f * fretStep;
            ctx.beginPath();
            ctx.moveTo(x, padTop - 15);
            ctx.lineTo(x, padTop + boardH + 15);
            ctx.stroke();

            const isMarker = (f === 2 || f === 5 || f === 7 || f === 12);
            ctx.fillStyle = isMarker ? '#e5e7eb' : '#6e7681';
            ctx.font = isMarker ? 'bold 12px sans-serif' : '11px sans-serif';
            ctx.fillText(`${f}`, x - fretStep / 2, padTop - 20);
        }

        // Saiten zeichnen
        this.strings.forEach((str, idx) => {
            const y = padTop + idx * stringStep;
            ctx.strokeStyle = '#9ca3af';
            ctx.lineWidth = 1.5 + idx * 0.7;
            ctx.beginPath();
            ctx.moveTo(padLeft - 6, y);
            ctx.lineTo(padLeft + boardW, y);
            ctx.stroke();

            ctx.fillStyle = '#f0f2f5';
            ctx.font = 'bold 16px sans-serif';
            ctx.fillText(str.name, 22, y + 6);
        });

        // 1. Erlaubte Töne der gewählten Lage (gestreckte Töne optisch abgeschwächt, oder Durchlauf-Auswertung)
        const uniqueAllowed = Array.from(new Set(allowedPool));
        uniqueAllowed.forEach(midi => {
            const pos = this.getFingering(midi);
            if (!pos || pos.fret > fretCount) return;
            const { x, y } = this.getCoords(pos, padLeft, padTop, fretStep, stringStep);
            const isStretched = (pos.finger === '4+' || pos.finger === '?');
            const hasEval = Boolean(noteEvaluationMap && Object.prototype.hasOwnProperty.call(noteEvaluationMap, midi));
            if (hasEval) {
                const evalColor = this.getIntonationColor(Math.round(noteEvaluationMap[midi]));
                const fill = this.hexToRgba(evalColor, isStretched ? 0.22 : 0.36);
                ctx.save();
                if (isStretched) ctx.setLineDash([3, 3]);
                this.drawDot(
                    ctx,
                    x,
                    y,
                    isStretched ? 12 : 14,
                    fill,
                    evalColor,
                    this.midiHandler.midiToNoteName(midi),
                    10,
                    '#ffffff'
                );
                ctx.restore();
                return;
            }
            if (isStretched) {
                ctx.save();
                ctx.setLineDash([3, 3]);
                this.drawDot(
                    ctx,
                    x,
                    y,
                    11,
                    'rgba(59, 130, 246, 0.08)',
                    'rgba(59, 130, 246, 0.42)',
                    this.midiHandler.midiToNoteName(midi),
                    9,
                    'rgba(255, 255, 255, 0.58)'
                );
                ctx.restore();
            } else {
                this.drawDot(ctx, x, y, 13, 'rgba(59, 130, 246, 0.25)', '#3b82f6', this.midiHandler.midiToNoteName(midi), 10);
            }
        });

        // 2a. Als nächstes erwarteter Ton (Vorschau in weniger intensivem Orange)
        if (nextTargetMidi !== null && nextTargetMidi !== targetMidi) {
            const nextPos = this.getFingering(nextTargetMidi);
            if (nextPos && nextPos.fret <= fretCount) {
                const { x, y } = this.getCoords(nextPos, padLeft, padTop, fretStep, stringStep);
                ctx.save();
                ctx.setLineDash([4, 3]);
                this.drawDot(
                    ctx,
                    x,
                    y,
                    15,
                    'rgba(245, 158, 11, 0.14)',
                    'rgba(245, 158, 11, 0.45)',
                    `→${this.midiHandler.midiToNoteName(nextTargetMidi)}`,
                    10,
                    'rgba(253, 186, 116, 0.72)'
                );
                ctx.restore();
            }
        }

        // 2b. Aktueller Zielton im Melodie-Modus (kräftiges Orange)
        if (targetMidi !== null) {
            const pos = this.getFingering(targetMidi);
            if (pos && pos.fret <= fretCount) {
                const { x, y } = this.getCoords(pos, padLeft, padTop, fretStep, stringStep);
                if (nextTargetMidi !== null && nextTargetMidi === targetMidi) {
                    ctx.save();
                    ctx.setLineDash([4, 3]);
                    ctx.beginPath();
                    ctx.arc(x, y, 21, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(245, 158, 11, 0.48)';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    ctx.restore();
                }
                this.drawDot(ctx, x, y, 17, 'rgba(245, 158, 11, 0.92)', '#ffffff', `${this.midiHandler.midiToNoteName(targetMidi)}`, 11);
            }
        }

        // 3. Treffer-Animation (Grüner Impulsring breitet sich aus)
        if (hitMidi !== null && hitProgress > 0) {
            const pos = this.getFingering(hitMidi);
            if (pos && pos.fret <= fretCount) {
                const { x, y } = this.getCoords(pos, padLeft, padTop, fretStep, stringStep);
                const expand = (1 - hitProgress) * 28;
                ctx.beginPath();
                ctx.arc(x, y, 16 + expand, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(16, 185, 129, ${hitProgress})`;
                ctx.lineWidth = 4 * hitProgress;
                ctx.stroke();
            }
        }

        // 4. Aktuell erkannter Ton: > (zu hoch) / < (zu tief), bei leichter Abweichung abgeschwächt
        if (detectedMidi !== null) {
            const pos = this.getFingering(detectedMidi);
            if (pos && pos.fret <= fretCount) {
                const { x, y } = this.getCoords(pos, padLeft, padTop, fretStep, stringStep);
                this.drawDetectedIndicator(ctx, x, y, fretStep, detectedMidi, cents, targetMidi, allowedPool);
            }
        }
    }

    drawDetectedIndicator(ctx, x, y, fretStep, detectedMidi, cents, targetMidi, allowedPool) {
        const absCents = Math.abs(cents);
        const hasBaseDot = (detectedMidi === targetMidi) || allowedPool.includes(detectedMidi);

        if (absCents <= this.goodCents) {
            // Sauber getroffen: grüner Leuchtring ohne den Zielpunkt zu verdecken
            ctx.save();
            ctx.beginPath();
            ctx.arc(x, y, hasBaseDot ? 19 : 14, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
            ctx.fill();
            ctx.strokeStyle = '#10b981';
            ctx.lineWidth = 2.6;
            ctx.stroke();
            ctx.restore();
            return;
        }

        const isSharp = cents > 0; // > = zu hoch, < = zu tief
        const isSlightlyOff = absCents <= this.warnCents;
        const rawOffset = Math.max(-24, Math.min(24, (cents / 50) * (fretStep * 0.48)));
        const offsetPx = hasBaseDot
            ? (isSharp ? 1 : -1) * Math.max(17, Math.min(26, Math.abs(rawOffset)))
            : rawOffset;

        const cx = x + offsetPx;
        const cy = y;
        const cw = isSlightlyOff ? 6 : 7.5;
        const ch = isSlightlyOff ? 7 : 9;

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        if (isSharp) {
            ctx.moveTo(cx - cw * 0.45, cy - ch);
            ctx.lineTo(cx + cw * 0.55, cy);
            ctx.lineTo(cx - cw * 0.45, cy + ch);
        } else {
            ctx.moveTo(cx + cw * 0.45, cy - ch);
            ctx.lineTo(cx - cw * 0.55, cy);
            ctx.lineTo(cx + cw * 0.45, cy + ch);
        }

        // Dunkle Kontur für Lesbarkeit + abgeschwächte/starke Signalfarbe
        ctx.strokeStyle = isSlightlyOff ? 'rgba(18, 20, 23, 0.55)' : 'rgba(18, 20, 23, 0.90)';
        ctx.lineWidth = isSlightlyOff ? 4.2 : 5.4;
        ctx.stroke();

        ctx.strokeStyle = isSlightlyOff ? 'rgba(251, 191, 36, 0.55)' : 'rgba(239, 68, 68, 0.96)';
        ctx.lineWidth = isSlightlyOff ? 2.4 : 3.2;
        ctx.stroke();

        if (!hasBaseDot) {
            ctx.fillStyle = isSlightlyOff ? 'rgba(253, 230, 138, 0.72)' : 'rgba(252, 165, 165, 0.95)';
            ctx.font = 'bold 9px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(this.midiHandler.midiToNoteName(detectedMidi), cx, cy + ch + 11);
        }
        ctx.restore();
    }


    getCoords(pos, padLeft, padTop, fretStep, stringStep) {
        const y = padTop + pos.stringIndex * stringStep;
        const x = pos.fret === 0
            ? padLeft - 22
            : padLeft + (pos.fret - 0.5) * fretStep;
        return { x, y };
    }

    drawDot(ctx, x, y, radius, fill, stroke, label, fontSize, textColor = '#ffffff') {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = stroke;
        ctx.stroke();

        ctx.fillStyle = textColor;
        ctx.font = `bold ${fontSize}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(label, x, y + 4);
    }

    getNoteStaffPosition(midi, topY, lineGap) {
        const diatonicSteps = new Array(0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6);
        const accidentals = { 1: '♯', 3: '♭', 6: '♯', 8: '♭', 10: '♭' };
        const octave = Math.floor(midi / 12) - 1;
        const pitchClass = midi % 12;
        const totalSteps = octave * 7 + diatonicSteps[pitchClass];
        const f3Steps = 3 * 7 + 3; // F3 im Bassschlüssel
        const stepDiff = totalSteps - f3Steps;
        return {
            noteY: (topY + lineGap) - stepDiff * (lineGap / 2),
            accidental: accidentals[pitchClass] || ''
        };
    }

    staffYToMidi(canvasY, topY, lineGap) {
        const f3Steps = 3 * 7 + 3;
        const stepDiff = Math.round(((topY + lineGap) - canvasY) / (lineGap / 2));
        const totalSteps = f3Steps + stepDiff;
        const octave = Math.floor(totalSteps / 7);
        const stepInOctave = ((totalSteps % 7) + 7) % 7;
        const naturalSemitones = Array.of(0, 2, 4, 5, 7, 9, 11);
        const midi = (octave + 1) * 12 + naturalSemitones[stepInOctave];
        return Math.max(36, Math.min(76, midi));
    }

    drawLedgerLines(ctx, noteX, noteY, topY, lineGap, halfWidth = 12) {
        ctx.strokeStyle = '#9ca3af';
        ctx.lineWidth = 1.5;
        if (noteY >= topY + 5 * lineGap) {
            for (let ly = topY + 5 * lineGap; ly <= noteY; ly += lineGap) {
                ctx.beginPath();
                ctx.moveTo(noteX - halfWidth, ly);
                ctx.lineTo(noteX + halfWidth, ly);
                ctx.stroke();
            }
        } else if (noteY <= topY - lineGap) {
            for (let ly = topY - lineGap; ly >= noteY; ly -= lineGap) {
                ctx.beginPath();
                ctx.moveTo(noteX - halfWidth, ly);
                ctx.lineTo(noteX + halfWidth, ly);
                ctx.stroke();
            }
        }
    }

    drawRestGlyph(ctx, { x, topY, lineGap, beats = 1, color = '#e5e7eb' }) {
        const midY = topY + 2 * lineGap;
        ctx.save();
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (beats >= 3.5) {
            // Ganze Pause: hängt unterhalb der 2. Notenlinie von oben
            const barH = Math.max(5, lineGap * 0.44);
            ctx.fillRect(x - 8, topY + lineGap, 16, barH);
        } else if (beats >= 1.75) {
            // Halbe Pause: liegt auf der 3. Notenlinie (Mitte)
            const barH = Math.max(5, lineGap * 0.44);
            ctx.fillRect(x - 8, midY - barH, 16, barH);
        } else if (beats >= 0.75) {
            // Viertelpause: Zickzack + unterer Bogen
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(x - 3, topY + lineGap * 0.6);
            ctx.lineTo(x + 4, topY + lineGap * 1.45);
            ctx.lineTo(x - 4, topY + lineGap * 2.25);
            ctx.lineTo(x + 3, topY + lineGap * 3.0);
            ctx.quadraticCurveTo(x - 5, topY + lineGap * 3.35, x + 2, topY + lineGap * 3.7);
            ctx.stroke();
        } else {
            // Achtelpause: schräger Strich + oberes Fähnchen-Köpfchen
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x + 4, topY + lineGap * 1.3);
            ctx.lineTo(x - 3, topY + lineGap * 3.25);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x - 2.5, topY + lineGap * 1.65, 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(x - 2, topY + lineGap * 1.75);
            ctx.quadraticCurveTo(x + 1.5, topY + lineGap * 1.9, x + 4, topY + lineGap * 1.3);
            ctx.stroke();
        }

        if (beats === 1.5 || beats === 3.0) {
            ctx.beginPath();
            ctx.arc(x + 12, midY - lineGap * 0.45, 2.2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    drawNoteGlyph(ctx, { x, y, midi, beats = 1, color = '#e5e7eb', showRhythm = true, bgColor = '#1e2229', accidental = '' }) {
        if (accidental) {
            ctx.fillStyle = color;
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(accidental, x - 10, y + 4);
        }

        const isHollow = showRhythm && (beats >= 1.75);
        const hasStem = showRhythm && (beats < 3.5);
        const hasFlag = showRhythm && (beats < 0.75);

        ctx.beginPath();
        ctx.ellipse(x, y, 8, 5.6, -0.2, 0, Math.PI * 2);
        if (isHollow) {
            ctx.fillStyle = bgColor;
            ctx.fill();
            ctx.lineWidth = 2.2;
            ctx.strokeStyle = color;
            ctx.stroke();
        } else {
            ctx.fillStyle = color;
            ctx.fill();
        }

        if (showRhythm && (beats === 1.5 || beats === 3.0)) {
            ctx.beginPath();
            ctx.arc(x + 12, y - 2, 2.2, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
        }

        if (hasStem) {
            const stemDown = (midi >= 50);
            const stemX = stemDown ? (x - 7) : (x + 7);
            const stemEndY = stemDown ? (y + 26) : (y - 26);

            ctx.beginPath();
            ctx.moveTo(stemX, y);
            ctx.lineTo(stemX, stemEndY);
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.8;
            ctx.stroke();

            if (hasFlag) {
                ctx.beginPath();
                ctx.moveTo(stemX, stemEndY);
                if (stemDown) {
                    ctx.quadraticCurveTo(stemX + 8, stemEndY - 6, stemX + 6, stemEndY - 13);
                } else {
                    ctx.quadraticCurveTo(stemX + 8, stemEndY + 6, stemX + 6, stemEndY + 13);
                }
                ctx.stroke();
            }
        }
    }

    hexToRgba(hex, alpha) {
        const clean = String(hex || '').replace('#', '');
        if (clean.length !== 6) return `rgba(59, 130, 246, ${alpha})`;
        const r = parseInt(clean.slice(0, 2), 16);
        const g = parseInt(clean.slice(2, 4), 16);
        const b = parseInt(clean.slice(4, 6), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    getIntonationColor(cents) {
        const g = this.goodCents || 12;
        const w = this.warnCents || 25;
        if (cents < -w) return '#38bdf8';
        if (cents < -g) return '#60a5fa';
        if (cents <= g) return '#10b981';
        if (cents <= w) return '#f59e0b';
        return '#ef4444';
    }

    drawLiveHistorySheet(historyNotes, rows = 1, metronomeRunning = false, beatsPerBar = 4) {
        if (!this.liveHistoryCtx || !this.liveHistoryCanvas) return;
        const ctx = this.liveHistoryCtx;
        const notesPerRow = 8;
        const totalRows = rows === 4 ? 4 : 1;
        const targetHeight = totalRows === 4 ? 450 : 290;
        if (this.liveHistoryCanvas.height !== targetHeight) {
            this.liveHistoryCanvas.height = targetHeight;
        }

        const w = this.liveHistoryCanvas.width;
        const h = this.liveHistoryCanvas.height;
        ctx.clearRect(0, 0, w, h);

        const maxVisible = totalRows * notesPerRow;
        const visibleNotes = historyNotes.slice(-maxVisible);

        ctx.fillStyle = '#8b949e';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'left';
        const rhythmHint = metronomeRunning ? ' · Rhythmus: Metronom' : ' · Freies Spiel';
        ctx.fillText(`Verlauf (${totalRows} ${totalRows === 1 ? 'Zeile' : 'Zeilen'} · ${visibleNotes.length}/${maxVisible})${rhythmHint}`, 14, 18);

        let accumulatedBeats = 0;

        for (let row = 0; row < totalRows; row++) {
            const topY = totalRows === 4 ? (48 + row * 102) : 102;
            const lineGap = totalRows === 4 ? 9.5 : 12;

            ctx.strokeStyle = visibleNotes.length === 0 && row === 0 ? '#374151' : '#4b5563';
            ctx.lineWidth = 1.3;
            for (let i = 0; i < 5; i++) {
                const y = topY + i * lineGap;
                ctx.beginPath();
                ctx.moveTo(16, y);
                ctx.lineTo(w - 16, y);
                ctx.stroke();
            }

            ctx.fillStyle = visibleNotes.length === 0 ? '#6e7681' : '#9ca3af';
            ctx.font = `${totalRows === 4 ? 28 : 36}px serif`;
            ctx.textAlign = 'left';
            ctx.fillText('𝄢', 20, topY + (totalRows === 4 ? 26 : 34));

            if (visibleNotes.length === 0 && row === 0) {
                ctx.font = '13px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('Spiele Töne – Verlauf bleibt auch bei Stille erhalten', w / 2 + 12, topY + 26);
                continue;
            }

            const startX = 72;
            const stepX = (w - startX - 20) / notesPerRow;

            for (let col = 0; col < notesPerRow; col++) {
                const idx = row * notesPerRow + col;
                if (idx >= visibleNotes.length) break;

                const item = visibleNotes[idx];
                const isRest = Boolean(item.isRest || item.midi === null || item.midi === undefined);
                const noteX = startX + col * stepX + stepX * 0.35;
                const avgCents = Math.round(item.avgCents || 0);
                const noteColor = isRest ? '#94a3b8' : this.getIntonationColor(avgCents);

                if (isRest) {
                    this.drawRestGlyph(ctx, {
                        x: noteX,
                        topY,
                        lineGap,
                        beats: item.durationBeats || 1,
                        color: noteColor
                    });
                } else {
                    const { noteY, accidental } = this.getNoteStaffPosition(item.midi, topY, lineGap);
                    this.drawLedgerLines(ctx, noteX, noteY, topY, lineGap, 11);

                    if (item.isLive) {
                        ctx.beginPath();
                        ctx.arc(noteX, noteY, 13, 0, Math.PI * 2);
                        ctx.strokeStyle = noteColor;
                        ctx.lineWidth = 1.5;
                        ctx.stroke();
                    }

                    this.drawNoteGlyph(ctx, {
                        x: noteX,
                        y: noteY,
                        midi: item.midi,
                        beats: item.durationBeats || 1,
                        color: noteColor,
                        showRhythm: Boolean(item.hasMetronomeTiming),
                        bgColor: '#181a1f',
                        accidental
                    });
                }

                const labelY = topY + 4 * lineGap + (totalRows === 4 ? 22 : 30);
                ctx.fillStyle = noteColor;
                ctx.font = 'bold 11px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(isRest ? 'Pause' : this.midiHandler.midiToNoteName(item.midi), noteX, labelY);

                const centsText = isRest ? `${item.durationBeats || 1}T` : (Math.abs(avgCents) <= this.goodCents ? '✓' : `${avgCents > 0 ? '+' : ''}${avgCents}c`);
                ctx.font = '10px sans-serif';
                ctx.fillText(centsText, noteX, labelY + 11);

                if (item.hasMetronomeTiming) {
                    const beats = item.durationBeats || 1;
                    accumulatedBeats += beats;
                    if (accumulatedBeats >= beatsPerBar - 0.01) {
                        accumulatedBeats = accumulatedBeats % beatsPerBar;
                        const barX = noteX + stepX * 0.5;
                        ctx.beginPath();
                        ctx.moveTo(barX, topY);
                        ctx.lineTo(barX, topY + 4 * lineGap);
                        ctx.strokeStyle = '#9ca3af';
                        ctx.lineWidth = 1.5;
                        ctx.stroke();
                    }
                }
            }
        }
    }

        drawMelodySheet(notes, currentIndex, hitProgress = 0, playingIndex = -1, evaluationResults = null) {
        if (this.sheetCanvas.width !== 1000) this.sheetCanvas.width = 1000;
        const ctx = this.sheetCtx;
        const w = this.sheetCanvas.width;

        if (evaluationResults && evaluationResults.length > 0 && playingIndex < 0) {
            const notesPerRow = 14;
            const totalRows = Math.max(1, Math.ceil(notes.length / notesPerRow));
            const rowHeight = 138;
            const targetHeight = totalRows === 1 ? 175 : (totalRows * rowHeight + 24);
            if (this.sheetCanvas.height !== targetHeight) this.sheetCanvas.height = targetHeight;

            const h = this.sheetCanvas.height;
            ctx.clearRect(0, 0, w, h);
            const startX = 108;
            const stepX = (w - startX - 32) / notesPerRow;

            for (let row = 0; row < totalRows; row++) {
                const topY = 44 + row * rowHeight;
                const lineGap = totalRows === 1 ? 14 : 12;

                ctx.strokeStyle = '#4b5563';
                ctx.lineWidth = 1.5;
                for (let i = 0; i < 5; i++) {
                    const y = topY + i * lineGap;
                    ctx.beginPath();
                    ctx.moveTo(28, y);
                    ctx.lineTo(w - 28, y);
                    ctx.stroke();
                }

                ctx.fillStyle = '#9ca3af';
                ctx.font = `${totalRows === 1 ? 44 : 38}px serif`;
                ctx.textAlign = 'left';
                ctx.fillText('𝄢', 38, topY + (totalRows === 1 ? 42 : 36));

                for (let col = 0; col < notesPerRow; col++) {
                    const noteIdx = row * notesPerRow + col;
                    if (noteIdx >= notes.length) break;

                    const midi = notes[noteIdx];
                    const evalItem = evaluationResults[noteIdx];
                    const avgCents = Math.round(evalItem ? evalItem.avgCents : 0);
                    const noteColor = this.getIntonationColor(avgCents);
                    const { noteY, accidental } = this.getNoteStaffPosition(midi, topY, lineGap);
                    const noteX = startX + col * stepX + stepX * 0.35;

                    this.drawLedgerLines(ctx, noteX, noteY, topY, lineGap, 13);

                    if (accidental) {
                        ctx.fillStyle = noteColor;
                        ctx.font = 'bold 13px sans-serif';
                        ctx.textAlign = 'right';
                        ctx.fillText(accidental, noteX - 10, noteY + 5);
                    }

                    ctx.beginPath();
                    ctx.ellipse(noteX, noteY, 9, 6.4, -0.2, 0, Math.PI * 2);
                    ctx.fillStyle = noteColor;
                    ctx.fill();

                    const labelY = topY + 4 * lineGap + (totalRows === 1 ? 30 : 25);
                    ctx.fillStyle = noteColor;
                    ctx.font = 'bold 11px sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText(this.midiHandler.midiToNoteName(midi), noteX, labelY);

                    const centsText = Math.abs(avgCents) <= this.goodCents ? '✓' : `${avgCents > 0 ? '+' : ''}${avgCents}c`;
                    ctx.font = '10px sans-serif';
                    ctx.fillText(centsText, noteX, labelY + 12);
                }
            }
            return;
        }

        if (this.sheetCanvas.height !== 175) this.sheetCanvas.height = 175;
        const h = this.sheetCanvas.height;
        ctx.clearRect(0, 0, w, h);

        const topY = 48;
        const lineGap = 14;
        ctx.strokeStyle = '#4b5563';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 5; i++) {
            const y = topY + i * lineGap;
            ctx.beginPath();
            ctx.moveTo(28, y);
            ctx.lineTo(w - 28, y);
            ctx.stroke();
        }

        ctx.fillStyle = '#9ca3af';
        ctx.font = '44px serif';
        ctx.textAlign = 'left';
        ctx.fillText('𝄢', 38, topY + 42);

        const visibleCount = 12;
        const startIdx = playingIndex >= 0 ? Math.max(0, playingIndex - 2) : currentIndex;
        const startX = 115;
        const stepX = (w - startX - 40) / visibleCount;

        for (let i = 0; i < visibleCount; i++) {
            const noteIdx = startIdx + i;
            if (noteIdx >= notes.length) break;

            const midi = notes[noteIdx];
            const { noteY, accidental } = this.getNoteStaffPosition(midi, topY, lineGap);
            const noteX = startX + i * stepX + stepX * 0.35;
            const isPlayingCursor = (playingIndex >= 0 && noteIdx === playingIndex);
            const isCurrent = (playingIndex < 0 && noteIdx === currentIndex);
            const isNext = (playingIndex < 0 && noteIdx === currentIndex + 1);

            this.drawLedgerLines(ctx, noteX, noteY, topY, lineGap, 14);

            // Grüner Lichtschein bei Treffer
            if (isCurrent && hitProgress > 0) {
                ctx.beginPath();
                ctx.arc(noteX, noteY, 14 + (1 - hitProgress) * 10, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(16, 185, 129, ${hitProgress * 0.45})`;
                ctx.fill();
            }

            if (isNext) {
                ctx.save();
                ctx.setLineDash([3, 3]);
                ctx.beginPath();
                ctx.arc(noteX, noteY, 14, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
                ctx.lineWidth = 1.5;
                ctx.stroke();
                ctx.restore();
            }

            let noteColor = '#e5e7eb';
            if (isPlayingCursor) noteColor = '#f59e0b';
            else if (isCurrent) noteColor = hitProgress > 0 ? '#10b981' : '#f59e0b';
            else if (isNext) noteColor = 'rgba(245, 158, 11, 0.42)';

            if (accidental) {
                ctx.fillStyle = noteColor;
                ctx.font = 'bold 14px sans-serif';
                ctx.textAlign = 'right';
                ctx.fillText(accidental, noteX - 11, noteY + 5);
            }

            ctx.beginPath();
            ctx.ellipse(noteX, noteY, 9.5, 6.8, -0.2, 0, Math.PI * 2);
            ctx.fillStyle = noteColor;
            ctx.fill();

            ctx.fillStyle = isPlayingCursor
                ? '#f59e0b'
                : (isCurrent ? (hitProgress > 0 ? '#10b981' : '#fbbf24') : (isNext ? 'rgba(253, 186, 116, 0.68)' : '#9ca3af'));
            ctx.font = (isCurrent || isPlayingCursor || isNext) ? 'bold 12px sans-serif' : '11px sans-serif';
            ctx.textAlign = 'center';
            const noteName = this.midiHandler.midiToNoteName(midi);
            const label = isCurrent && hitProgress > 0
                ? `✓ ${noteName}`
                : (isNext ? `→ ${noteName}` : noteName);
            ctx.fillText(label, noteX, h - 10);
        }
    }
    // Zeichnet aufgezeichnete Noten inkl. Notenwerten, Taktstrichen & Wiedergabe-Cursor
    drawRecordedSheet(noteObjects, beatsPerBar = 4, playingIndex = -1) {
        if (this.sheetCanvas.width !== 800) this.sheetCanvas.width = 800;
        const ctx = this.sheetCtx;
        const w = this.sheetCanvas.width;
        const notesPerRow = 12;
        const rowHeight = 140;
        const totalRows = Math.max(1, Math.ceil((noteObjects.length + 1) / notesPerRow));

        const targetHeight = totalRows * rowHeight + 20;
        if (this.sheetCanvas.height !== targetHeight) {
            this.sheetCanvas.height = targetHeight;
        }

        ctx.clearRect(0, 0, w, this.sheetCanvas.height);

        const diatonicSteps = new Array(0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6);
        const f3Steps = 3 * 7 + 3; // F3 im Bassschlüssel
        let accumulatedBeats = 0;

        for (let row = 0; row < totalRows; row++) {
            const topY = 42 + row * rowHeight;
            const lineGap = 12;

            // 5 Notenlinien
            ctx.strokeStyle = '#4b5563';
            ctx.lineWidth = 1.5;
            for (let i = 0; i < 5; i++) {
                const y = topY + i * lineGap;
                ctx.beginPath();
                ctx.moveTo(30, y);
                ctx.lineTo(w - 30, y);
                ctx.stroke();
            }

            // Bassschlüssel & Taktart-Anzeige in Zeile 1
            ctx.fillStyle = '#9ca3af';
            ctx.font = '38px serif';
            ctx.textAlign = 'left';
            ctx.fillText('𝄢', 36, topY + 36);

            if (row === 0) {
                ctx.font = 'bold 16px sans-serif';
                ctx.fillText(`${beatsPerBar}`, 74, topY + 20);
                ctx.fillText('4', 74, topY + 42);
            }

            const startX = 112;
            const stepX = (w - startX - 35) / notesPerRow;

            for (let col = 0; col < notesPerRow; col++) {
                const idx = row * notesPerRow + col;
                if (idx >= noteObjects.length) break;

                const item = noteObjects[idx];
                const midi = item.midi;
                const beats = item.durationBeats || 1;
                const isRest = Boolean(item.isRest || midi === null || midi === undefined);
                const noteX = startX + col * stepX;

                const isPlaying = (idx === playingIndex);
                const isLive = Boolean(item.isLive);
                const noteColor = isPlaying ? '#f59e0b' : (isLive ? '#10b981' : (isRest ? '#cbd5e1' : '#e5e7eb'));

                if (isRest) {
                    this.drawRestGlyph(ctx, { x: noteX, topY, lineGap, beats, color: noteColor });
                } else {
                    const octave = Math.floor(midi / 12) - 1;
                    const pitchClass = midi % 12;
                    const totalSteps = octave * 7 + diatonicSteps[pitchClass];
                    const stepDiff = totalSteps - f3Steps;

                    const noteY = (topY + lineGap) - stepDiff * (lineGap / 2);

                    // Hilfslinien
                    ctx.strokeStyle = '#9ca3af';
                    ctx.lineWidth = 1.5;
                    if (noteY >= topY + 5 * lineGap) {
                        for (let ly = topY + 5 * lineGap; ly <= noteY; ly += lineGap) {
                            ctx.beginPath();
                            ctx.moveTo(noteX - 12, ly);
                            ctx.lineTo(noteX + 12, ly);
                            ctx.stroke();
                        }
                    } else if (noteY <= topY - lineGap) {
                        for (let ly = topY - lineGap; ly >= noteY; ly -= lineGap) {
                            ctx.beginPath();
                            ctx.moveTo(noteX - 12, ly);
                            ctx.lineTo(noteX + 12, ly);
                            ctx.stroke();
                        }
                    }

                    // Notenwert bestimmen: >= 3.5 = Ganze, >= 1.75 = Halbe, >= 0.75 = Viertel, < 0.75 = Achtel
                    const isHollow = (beats >= 1.75);
                    const hasStem = (beats < 3.5);
                    const hasFlag = (beats < 0.75);

                    // Notenkopf
                    ctx.beginPath();
                    ctx.ellipse(noteX, noteY, 8, 5.6, -0.2, 0, Math.PI * 2);
                    if (isHollow) {
                        ctx.fillStyle = '#1e2229';
                        ctx.fill();
                        ctx.lineWidth = 2.2;
                        ctx.strokeStyle = noteColor;
                        ctx.stroke();
                    } else {
                        ctx.fillStyle = noteColor;
                        ctx.fill();
                    }

                    // Punktierung bei 1.5 oder 3.0 Beats
                    if (beats === 1.5 || beats === 3.0) {
                        ctx.beginPath();
                        ctx.arc(noteX + 12, noteY - 2, 2.2, 0, Math.PI * 2);
                        ctx.fillStyle = noteColor;
                        ctx.fill();
                    }

                    // Notenhals (ab D3 aufwärts nach unten links, darunter nach oben rechts)
                    if (hasStem) {
                        const stemDown = (midi >= 50);
                        const stemX = stemDown ? (noteX - 7) : (noteX + 7);
                        const stemEndY = stemDown ? (noteY + 28) : (noteY - 28);

                        ctx.beginPath();
                        ctx.moveTo(stemX, noteY);
                        ctx.lineTo(stemX, stemEndY);
                        ctx.strokeStyle = noteColor;
                        ctx.lineWidth = 1.8;
                        ctx.stroke();

                        // Achtel-Fähnchen
                        if (hasFlag) {
                            ctx.beginPath();
                            ctx.moveTo(stemX, stemEndY);
                            if (stemDown) {
                                ctx.quadraticCurveTo(stemX + 8, stemEndY - 6, stemX + 6, stemEndY - 14);
                            } else {
                                ctx.quadraticCurveTo(stemX + 8, stemEndY + 6, stemX + 6, stemEndY + 14);
                            }
                            ctx.stroke();
                        }
                    }
                }

                // Notenname bzw. Pause darunter
                ctx.fillStyle = noteColor;
                ctx.font = isPlaying ? 'bold 12px sans-serif' : '11px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(isRest ? 'Pause' : this.midiHandler.midiToNoteName(midi), noteX, topY + 5 * lineGap + 26);

                // Taktstrich prüfen
                accumulatedBeats += beats;
                if (accumulatedBeats >= beatsPerBar - 0.01) {
                    accumulatedBeats = accumulatedBeats % beatsPerBar;
                    const barX = noteX + stepX * 0.5;
                    ctx.beginPath();
                    ctx.moveTo(barX, topY);
                    ctx.lineTo(barX, topY + 4 * lineGap);
                    ctx.strokeStyle = '#9ca3af';
                    ctx.lineWidth = 1.8;
                    ctx.stroke();
                }
            }
        }
    }

    /**
     * Gemeinsame Zeichenlogik für den Noten-Editor und den PNG-Notenblatt-Export.
     */
    renderEditorSystem({
        ctx,
        canvas,
        notes = new Array(),
        beatsPerBar = 4,
        selectedIndex = -1,
        selectedIndices = null,
        selectionBox = null,
        playingIndex = -1,
        isDragging = false,
        isExport = false,
        title = 'Cello Notenblatt',
        bpm = 80
    }) {
        const notesPerRow = 10;
        const rowHeight = 152;
        const headerHeight = isExport ? 64 : 8;
        const totalRows = Math.max(1, Math.ceil(Math.max(1, notes.length) / notesPerRow));
        const targetWidth = isExport ? 1400 : 1000;
        const targetHeight = Math.max(isExport ? 320 : 340, headerHeight + totalRows * rowHeight + 28);

        if (canvas.width !== targetWidth) canvas.width = targetWidth;
        if (canvas.height !== targetHeight) canvas.height = targetHeight;

        const w = canvas.width;
        const h = canvas.height;
        const bgColor = isExport ? '#ffffff' : '#1e2229';
        const staffColor = isExport ? '#374151' : '#4b5563';
        const clefColor = isExport ? '#111827' : '#9ca3af';
        const defaultNoteColor = isExport ? '#111827' : '#e5e7eb';
        const barlineColor = isExport ? '#6b7280' : '#9ca3af';

        ctx.clearRect(0, 0, w, h);
        if (isExport) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);

            ctx.fillStyle = '#111827';
            ctx.font = 'bold 24px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(title || 'Cello Notenblatt', 42, 36);

            ctx.fillStyle = '#4b5563';
            ctx.font = '14px sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(`♩ = ${bpm || 80} BPM · ${beatsPerBar}/4 Takt · ${notes.length} Noten`, w - 42, 36);
        }

        const hitboxes = new Array();
        let accumulatedBeats = 0;

        for (let row = 0; row < totalRows; row++) {
            const topY = headerHeight + 48 + row * rowHeight;
            const lineGap = 13;

            ctx.strokeStyle = staffColor;
            ctx.lineWidth = 1.6;
            for (let i = 0; i < 5; i++) {
                const y = topY + i * lineGap;
                ctx.beginPath();
                ctx.moveTo(34, y);
                ctx.lineTo(w - 34, y);
                ctx.stroke();
            }

            ctx.fillStyle = clefColor;
            ctx.font = '44px serif';
            ctx.textAlign = 'left';
            ctx.fillText('𝄢', 42, topY + 41);

            if (row === 0) {
                ctx.font = 'bold 16px sans-serif';
                ctx.fillText(`${beatsPerBar}`, 82, topY + 21);
                ctx.fillText('4', 82, topY + 45);
            }

            if (notes.length === 0 && row === 0 && !isExport) {
                ctx.fillStyle = '#8b949e';
                ctx.font = '15px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(
                    'Noch keine Noten – zeichne mit ✏️ Stift, nutze unten ⏺ Aufnahme (Live) oder lade ein Stück',
                    w / 2 + 24,
                    topY + 29
                );
                continue;
            }

            const startX = 126;
            const stepX = (w - startX - 48) / notesPerRow;

            for (let col = 0; col < notesPerRow; col++) {
                const idx = row * notesPerRow + col;
                if (idx >= notes.length) break;

                const item = notes[idx];
                const midi = item.midi;
                const beats = item.durationBeats || 1;
                const isRest = Boolean(item.isRest || midi === null || midi === undefined);
                const staffPos = isRest ? { noteY: topY + 2 * lineGap, accidental: '' } : this.getNoteStaffPosition(midi, topY, lineGap);
                const noteY = staffPos.noteY;
                const accidental = staffPos.accidental;
                const noteX = startX + col * stepX + stepX * 0.42;

                const isInMulti = Boolean(selectedIndices && (selectedIndices instanceof Set ? selectedIndices.has(idx) : selectedIndices.includes(idx)));
                const isSelected = (!isExport && (idx === selectedIndex || isInMulti));
                const isPrimarySelected = (!isExport && idx === selectedIndex && (!selectedIndices || selectedIndices.size <= 1 || selectedIndices.length <= 1));
                const isPlaying = (!isExport && idx === playingIndex);
                const hasAvgCents = (!isRest && typeof item.avgCents === 'number');
                const evalColor = hasAvgCents ? this.getIntonationColor(Math.round(item.avgCents)) : (isRest ? (isExport ? '#374151' : '#94a3b8') : defaultNoteColor);
                const noteColor = isPlaying ? '#f59e0b' : (item.isLive ? '#10b981' : evalColor);

                if (isSelected) {
                    ctx.save();
                    ctx.beginPath();
                    ctx.arc(noteX, noteY, 21, 0, Math.PI * 2);
                    ctx.fillStyle = isDragging ? 'rgba(59, 130, 246, 0.30)' : 'rgba(59, 130, 246, 0.18)';
                    ctx.fill();
                    ctx.setLineDash([4, 3]);
                    ctx.strokeStyle = '#60a5fa';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    ctx.restore();
                }

                if (isPlaying) {
                    ctx.save();
                    ctx.beginPath();
                    ctx.arc(noteX, noteY, 17, 0, Math.PI * 2);
                    ctx.strokeStyle = '#f59e0b';
                    ctx.lineWidth = 2.4;
                    ctx.stroke();
                    ctx.restore();
                }

                if (isRest) {
                    this.drawRestGlyph(ctx, { x: noteX, topY, lineGap, beats, color: noteColor });
                } else {
                    this.drawLedgerLines(ctx, noteX, noteY, topY, lineGap, 14);
                    this.drawNoteGlyph(ctx, {
                        x: noteX,
                        y: noteY,
                        midi,
                        beats,
                        color: noteColor,
                        showRhythm: true,
                        bgColor,
                        accidental
                    });
                }

                const noteName = isRest ? `⏸ ${beats}T` : this.midiHandler.midiToNoteName(midi);
                const labelY = topY + 4 * lineGap + 32;
                ctx.fillStyle = isExport && !hasAvgCents ? '#111827' : noteColor;
                ctx.font = (isSelected || isPlaying) ? 'bold 12px sans-serif' : 'bold 11px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(noteName, noteX, labelY);

                if (hasAvgCents) {
                    const avgCents = Math.round(item.avgCents);
                    const noteScore = Math.round(Math.max(0, Math.min(100, 100 - Math.abs(avgCents) * 2)));
                    const centsText = Math.abs(avgCents) <= this.goodCents
                        ? `✓ ${noteScore}P`
                        : `${avgCents > 0 ? '+' : ''}${avgCents}c (${noteScore}P)`;
                    ctx.font = '10px sans-serif';
                    ctx.fillText(centsText, noteX, labelY + 12);
                }

                // Schwebendes Lösch-Badge (×) & Tonhöhen-Hinweis auf ausgewählter Note
                const deleteX = noteX + 19;
                const deleteY = noteY - 22;
                if (isPrimarySelected && !item.isLive) {
                    ctx.save();
                    ctx.beginPath();
                    ctx.arc(deleteX, deleteY, 9, 0, Math.PI * 2);
                    ctx.fillStyle = '#ef4444';
                    ctx.fill();
                    ctx.strokeStyle = '#121417';
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                    ctx.fillStyle = '#ffffff';
                    ctx.font = 'bold 12px sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText('×', deleteX, deleteY + 4);

                    if (isDragging) {
                        ctx.fillStyle = '#121417';
                        ctx.fillRect(noteX - 22, noteY - 38, 44, 18);
                        ctx.strokeStyle = '#60a5fa';
                        ctx.lineWidth = 1.2;
                        ctx.strokeRect(noteX - 22, noteY - 38, 44, 18);
                        ctx.fillStyle = '#ffffff';
                        ctx.font = 'bold 11px sans-serif';
                        ctx.fillText(noteName, noteX, noteY - 25);
                    }
                    ctx.restore();
                }

                if (!isExport) {
                    hitboxes.push({
                        index: idx,
                        x: noteX,
                        y: noteY,
                        radius: 26,
                        stepX,
                        lineGap,
                        deleteX,
                        deleteY,
                        deleteRadius: 12,
                        isLive: Boolean(item.isLive)
                    });
                }

                accumulatedBeats += beats;
                if (accumulatedBeats >= beatsPerBar - 0.01) {
                    accumulatedBeats = accumulatedBeats % beatsPerBar;
                    const barX = noteX + stepX * 0.5;
                    ctx.beginPath();
                    ctx.moveTo(barX, topY);
                    ctx.lineTo(barX, topY + 4 * lineGap);
                    ctx.strokeStyle = barlineColor;
                    ctx.lineWidth = 1.8;
                    ctx.stroke();
                }
            }
        }

        if (!isExport && selectionBox) {
            const bx = Math.min(selectionBox.x1, selectionBox.x2);
            const by = Math.min(selectionBox.y1, selectionBox.y2);
            const bw = Math.abs(selectionBox.x2 - selectionBox.x1);
            const bh = Math.abs(selectionBox.y2 - selectionBox.y1);
            ctx.save();
            ctx.fillStyle = 'rgba(59, 130, 246, 0.18)';
            ctx.fillRect(bx, by, bw, bh);
            ctx.strokeStyle = '#60a5fa';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([5, 3]);
            ctx.strokeRect(bx, by, bw, bh);
            ctx.restore();
        }

        return hitboxes;
    }

    drawEditorSheet(notes, {
        beatsPerBar = 4,
        selectedIndex = -1,
        selectedIndices = null,
        selectionBox = null,
        playingIndex = -1,
        isDragging = false
    } = {}) {
        if (!this.editorCtx || !this.editorCanvas) return;
        this.editorHitboxes = this.renderEditorSystem({
            ctx: this.editorCtx,
            canvas: this.editorCanvas,
            notes,
            beatsPerBar,
            selectedIndex,
            selectedIndices,
            selectionBox,
            playingIndex,
            isDragging,
            isExport: false
        });
    }

    clientToEditorCanvas(clientX, clientY) {
        if (!this.editorCanvas) return { canvasX: 0, canvasY: 0, valid: false };
        const rect = this.editorCanvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return { canvasX: 0, canvasY: 0, valid: false };
        const scaleX = this.editorCanvas.width / rect.width;
        const scaleY = this.editorCanvas.height / rect.height;
        return {
            canvasX: (clientX - rect.left) * scaleX,
            canvasY: (clientY - rect.top) * scaleY,
            valid: true
        };
    }

    editorCoordsToPlacement(clientX, clientY, notesCount = 0) {
        const { canvasX, canvasY, valid } = this.clientToEditorCanvas(clientX, clientY);
        if (!valid) return { midi: 48, insertIndex: notesCount };
        const notesPerRow = 10;
        const rowHeight = 152;
        const headerHeight = 8;
        const lineGap = 13;
        const totalRows = Math.max(1, Math.ceil(Math.max(1, notesCount) / notesPerRow));
        const row = Math.max(0, Math.min(totalRows - 1, Math.round((canvasY - (headerHeight + 74)) / rowHeight)));
        const topY = headerHeight + 48 + row * rowHeight;
        const midi = this.staffYToMidi(canvasY, topY, lineGap);

        const startX = 126;
        const stepX = (this.editorCanvas.width - startX - 48) / notesPerRow;
        const col = Math.max(0, Math.min(notesPerRow, Math.floor((canvasX - startX) / stepX + 0.35)));
        const slotIdx = row * notesPerRow + col;
        const insertIndex = Math.max(0, Math.min(notesCount, slotIdx));
        return { midi, insertIndex, canvasX, canvasY };
    }

    getEditorIndicesInRect(x1, y1, x2, y2) {
        const minX = Math.min(x1, x2);
        const maxX = Math.max(x1, x2);
        const minY = Math.min(y1, y2);
        const maxY = Math.max(y1, y2);
        const indices = new Array();
        for (const box of this.editorHitboxes) {
            if (box.isLive) continue;
            if ((box.x + 14) >= minX && (box.x - 14) <= maxX && (box.y + 14) >= minY && (box.y - 14) <= maxY) {
                indices.push(box.index);
            }
        }
        return indices.sort((a, b) => a - b);
    }

    hitTestEditorCanvas(clientX, clientY) {
        if (!this.editorCanvas) return { type: 'none' };
        const rect = this.editorCanvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return { type: 'none' };
        const scaleX = this.editorCanvas.width / rect.width;
        const scaleY = this.editorCanvas.height / rect.height;
        const cx = (clientX - rect.left) * scaleX;
        const cy = (clientY - rect.top) * scaleY;

        for (const box of this.editorHitboxes) {
            if (box.isLive) continue;
            const dDel = Math.hypot(cx - box.deleteX, cy - box.deleteY);
            if (dDel <= box.deleteRadius) {
                return { type: 'delete', index: box.index, canvasX: cx, canvasY: cy, box };
            }
        }
        for (const box of this.editorHitboxes) {
            if (box.isLive) continue;
            const dNote = Math.hypot(cx - box.x, cy - box.y);
            if (dNote <= box.radius) {
                return { type: 'note', index: box.index, canvasX: cx, canvasY: cy, box };
            }
        }
        return { type: 'none', canvasX: cx, canvasY: cy };
    }

    exportEditorSheetPng(notes, { beatsPerBar = 4, bpm = 80, title = 'Cello Notenblatt' } = {}) {
        const exportCanvas = document.createElement('canvas');
        const exportCtx = exportCanvas.getContext('2d');
        this.renderEditorSystem({
            ctx: exportCtx,
            canvas: exportCanvas,
            notes,
            beatsPerBar,
            isExport: true,
            title,
            bpm
        });
        return new Promise((resolve) => {
            exportCanvas.toBlob((blob) => resolve(blob), 'image/png');
        });
    }

    // ==================== GITARRE: GRIFFBRETT & TABULATUR ====================

    getGuitarFingering(midi) {
        if (midi === null || midi === undefined) return null;
        let playableMidi = midi;
        let shifted = false;
        while (playableMidi < 40) {
            playableMidi += 12;
            shifted = true;
        }
        const minBox = Number(this.minFret) || 0;
        const maxBox = Math.max(minBox + 4, Number(this.maxFret) || 0);
        if (minBox >= 2) {
            let boxBest = null;
            for (let s = 0; s < this.guitarStrings.length; s++) {
                const fret = playableMidi - this.guitarStrings[s].openMidi;
                if (fret >= minBox && fret <= maxBox) {
                    if (!boxBest || fret < boxBest.fret) {
                        boxBest = { stringIndex: s, fret, playableMidi, shifted };
                    }
                }
            }
            if (boxBest) return boxBest;
        }
        let best = null;
        for (let s = 0; s < this.guitarStrings.length; s++) {
            const fret = playableMidi - this.guitarStrings[s].openMidi;
            if (fret >= 0 && fret <= 15) {
                if (!best || fret < best.fret) {
                    best = { stringIndex: s, fret, playableMidi, shifted };
                }
            }
        }
        return best;
    }

    drawGuitarFretboard({
        allowedPool = new Array(),
        targetMidi = null,
        nextTargetMidi = null,
        detectedMidi = null,
        cents = 0,
        hitMidi = null,
        hitProgress = 0,
        noteEvaluationMap = null
    } = {}) {
        if (this.fretCanvas.width !== 800) this.fretCanvas.width = 800;
        const ctx = this.fretCtx;
        const w = this.fretCanvas.width;
        const h = this.fretCanvas.height;
        ctx.clearRect(0, 0, w, h);

        let maxUsedFret = 12;
        const checkMax = (m) => {
            const p = this.getGuitarFingering(m);
            if (p && p.fret > maxUsedFret) maxUsedFret = Math.min(15, p.fret);
        };
        allowedPool.forEach(checkMax);
        checkMax(targetMidi);
        checkMax(nextTargetMidi);

        const fretCount = maxUsedFret;
        const padLeft = 65;
        const padRight = 20;
        const padTop = 36;
        const padBottom = 26;
        const boardW = w - padLeft - padRight;
        const boardH = h - padTop - padBottom;
        const fretStep = boardW / fretCount;
        const stringStep = boardH / (this.guitarStrings.length - 1);

        ctx.fillStyle = '#181a1f';
        ctx.fillRect(padLeft, padTop - 12, boardW, boardH + 24);

        // Sattel (Nut)
        ctx.fillStyle = '#d1d5db';
        ctx.fillRect(padLeft - 6, padTop - 12, 6, boardH + 24);

        // Bundstäbchen & Bundmarkierungen
        ctx.textAlign = 'center';
        const markers = Array.of(3, 5, 7, 9, 12, 15);
        for (let f = 1; f <= fretCount; f++) {
            const x = padLeft + f * fretStep;
            ctx.strokeStyle = '#2d333b';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x, padTop - 12);
            ctx.lineTo(x, padTop + boardH + 12);
            ctx.stroke();

            const isMarker = markers.includes(f);
            if (isMarker) {
                const centerX = x - fretStep / 2;
                ctx.fillStyle = 'rgba(229, 231, 235, 0.14)';
                if (f === 12) {
                    ctx.beginPath();
                    ctx.arc(centerX, padTop + stringStep * 1.5, 5, 0, Math.PI * 2);
                    ctx.arc(centerX, padTop + stringStep * 3.5, 5, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    ctx.beginPath();
                    ctx.arc(centerX, padTop + boardH / 2, 5, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            ctx.fillStyle = isMarker ? '#e5e7eb' : '#6e7681';
            ctx.font = isMarker ? 'bold 12px sans-serif' : '11px sans-serif';
            ctx.fillText(`${f}`, x - fretStep / 2, padTop - 18);
        }

        // 6 Gitarren-Saiten (dünnes e oben bis tiefes E unten)
        this.guitarStrings.forEach((str, idx) => {
            const y = padTop + idx * stringStep;
            ctx.strokeStyle = '#9ca3af';
            ctx.lineWidth = 1.1 + idx * 0.42;
            ctx.beginPath();
            ctx.moveTo(padLeft - 6, y);
            ctx.lineTo(padLeft + boardW, y);
            ctx.stroke();

            ctx.fillStyle = '#f0f2f5';
            ctx.font = 'bold 15px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(str.name, 22, y + 5);
        });

        const uniqueAllowed = Array.from(new Set(allowedPool));
        uniqueAllowed.forEach(midi => {
            const pos = this.getGuitarFingering(midi);
            if (!pos || pos.fret > fretCount) return;
            const { x, y } = this.getCoords(pos, padLeft, padTop, fretStep, stringStep);
            const hasEval = Boolean(noteEvaluationMap && Object.prototype.hasOwnProperty.call(noteEvaluationMap, midi));
            if (hasEval) {
                const evalColor = this.getIntonationColor(Math.round(noteEvaluationMap[midi]));
                this.drawDot(ctx, x, y, 13, this.hexToRgba(evalColor, 0.36), evalColor, `${pos.fret}`, 10, '#ffffff');
            } else {
                this.drawDot(ctx, x, y, 12, 'rgba(59, 130, 246, 0.24)', '#3b82f6', this.midiHandler.midiToNoteName(midi), 9);
            }
        });

        if (nextTargetMidi !== null && nextTargetMidi !== targetMidi) {
            const nextPos = this.getGuitarFingering(nextTargetMidi);
            if (nextPos && nextPos.fret <= fretCount) {
                const { x, y } = this.getCoords(nextPos, padLeft, padTop, fretStep, stringStep);
                ctx.save();
                ctx.setLineDash([4, 3]);
                this.drawDot(
                    ctx, x, y, 14,
                    'rgba(245, 158, 11, 0.14)', 'rgba(245, 158, 11, 0.45)',
                    `→${nextPos.fret}`, 10, 'rgba(253, 186, 116, 0.72)'
                );
                ctx.restore();
            }
        }

        if (targetMidi !== null) {
            const pos = this.getGuitarFingering(targetMidi);
            if (pos && pos.fret <= fretCount) {
                const { x, y } = this.getCoords(pos, padLeft, padTop, fretStep, stringStep);
                if (nextTargetMidi !== null && nextTargetMidi === targetMidi) {
                    ctx.save();
                    ctx.setLineDash([4, 3]);
                    ctx.beginPath();
                    ctx.arc(x, y, 20, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(245, 158, 11, 0.48)';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    ctx.restore();
                }
                this.drawDot(ctx, x, y, 16, 'rgba(245, 158, 11, 0.92)', '#ffffff', `${pos.fret}`, 11, '#ffffff');
            }
        }

        if (hitMidi !== null && hitProgress > 0) {
            const pos = this.getGuitarFingering(hitMidi);
            if (pos && pos.fret <= fretCount) {
                const { x, y } = this.getCoords(pos, padLeft, padTop, fretStep, stringStep);
                const expand = (1 - hitProgress) * 26;
                ctx.beginPath();
                ctx.arc(x, y, 15 + expand, 0, Math.PI * 2);
                ctx.strokeStyle = `rgba(16, 185, 129, ${hitProgress})`;
                ctx.lineWidth = 4 * hitProgress;
                ctx.stroke();
            }
        }

        if (detectedMidi !== null) {
            const pos = this.getGuitarFingering(detectedMidi);
            if (pos && pos.fret <= fretCount) {
                const { x, y } = this.getCoords(pos, padLeft, padTop, fretStep, stringStep);
                this.drawDetectedIndicator(ctx, x, y, fretStep, detectedMidi, cents, targetMidi, allowedPool);
            }
        }
    }

    drawGuitarTabSheet(notes, currentIndex, hitProgress = 0, playingIndex = -1, evaluationResults = null) {
        if (this.sheetCanvas.width !== 1000) this.sheetCanvas.width = 1000;
        const ctx = this.sheetCtx;
        const w = this.sheetCanvas.width;

        const isEval = Boolean(evaluationResults && evaluationResults.length > 0 && playingIndex < 0);
        const notesPerRow = isEval ? 14 : 12;
        const totalRows = isEval ? Math.max(1, Math.ceil(notes.length / notesPerRow)) : 1;
        const rowHeight = 148;
        const targetHeight = isEval && totalRows > 1 ? (totalRows * rowHeight + 24) : 175;
        if (this.sheetCanvas.height !== targetHeight) this.sheetCanvas.height = targetHeight;

        const h = this.sheetCanvas.height;
        ctx.clearRect(0, 0, w, h);

        const drawTabGrid = (topY, lineGap) => {
            ctx.strokeStyle = '#4b5563';
            ctx.lineWidth = 1.3;
            for (let s = 0; s < 6; s++) {
                const y = topY + s * lineGap;
                ctx.beginPath();
                ctx.moveTo(32, y);
                ctx.lineTo(w - 28, y);
                ctx.stroke();
            }
            ctx.fillStyle = '#9ca3af';
            ctx.font = 'bold 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('T', 46, topY + lineGap * 1.4);
            ctx.fillText('A', 46, topY + lineGap * 2.9);
            ctx.fillText('B', 46, topY + lineGap * 4.4);

            ctx.font = '10px sans-serif';
            ctx.fillStyle = '#6e7681';
            this.guitarStrings.forEach((str, s) => {
                ctx.fillText(str.name, 68, topY + s * lineGap + 3.5);
            });
        };

        const startIdx = isEval ? 0 : (playingIndex >= 0 ? Math.max(0, playingIndex - 2) : currentIndex);
        const startX = 106;
        const stepX = (w - startX - 36) / notesPerRow;

        for (let row = 0; row < totalRows; row++) {
            const topY = isEval && totalRows > 1 ? (24 + row * rowHeight) : 28;
            const lineGap = 17;
            drawTabGrid(topY, lineGap);

            for (let col = 0; col < notesPerRow; col++) {
                const noteIdx = isEval ? (row * notesPerRow + col) : (startIdx + col);
                if (noteIdx >= notes.length) break;

                const midi = notes[noteIdx];
                const pos = this.getGuitarFingering(midi);
                const stringIdx = pos ? pos.stringIndex : 3;
                const fretTxt = pos ? `${pos.fret}` : '?';
                const noteX = startX + col * stepX + stepX * 0.35;
                const noteY = topY + stringIdx * lineGap;

                const evalItem = isEval ? evaluationResults[noteIdx] : null;
                const avgCents = evalItem ? Math.round(evalItem.avgCents) : 0;
                const isPlayingCursor = (!isEval && playingIndex >= 0 && noteIdx === playingIndex);
                const isCurrent = (!isEval && playingIndex < 0 && noteIdx === currentIndex);
                const isNext = (!isEval && playingIndex < 0 && noteIdx === currentIndex + 1);

                let color = '#e5e7eb';
                if (isEval) color = this.getIntonationColor(avgCents);
                else if (isPlayingCursor) color = '#f59e0b';
                else if (isCurrent) color = hitProgress > 0 ? '#10b981' : '#f59e0b';
                else if (isNext) color = 'rgba(245, 158, 11, 0.55)';

                if (!isEval && isCurrent && hitProgress > 0) {
                    ctx.beginPath();
                    ctx.arc(noteX, noteY, 15 + (1 - hitProgress) * 10, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(16, 185, 129, ${hitProgress * 0.40})`;
                    ctx.fill();
                }

                // Tabulatur-Bundzahl-Pille auf der Saitenlinie
                ctx.save();
                ctx.beginPath();
                ctx.arc(noteX, noteY, (isCurrent || isPlayingCursor) ? 12 : 10.5, 0, Math.PI * 2);
                ctx.fillStyle = (isCurrent || isPlayingCursor) ? color : '#1e2229';
                ctx.fill();
                if (isNext) {
                    ctx.setLineDash([3, 3]);
                    ctx.strokeStyle = 'rgba(245, 158, 11, 0.50)';
                    ctx.lineWidth = 1.6;
                    ctx.stroke();
                } else if (!isCurrent && !isPlayingCursor) {
                    ctx.strokeStyle = isEval ? color : '#4b5563';
                    ctx.lineWidth = 1.4;
                    ctx.stroke();
                }
                ctx.restore();

                ctx.fillStyle = (isCurrent || isPlayingCursor) ? '#121417' : color;
                ctx.font = 'bold 12px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(fretTxt, noteX, noteY + 4);

                const labelY = topY + 5 * lineGap + (isEval ? 28 : 34);
                ctx.fillStyle = isEval
                    ? color
                    : (isPlayingCursor ? '#f59e0b' : (isCurrent ? (hitProgress > 0 ? '#10b981' : '#fbbf24') : (isNext ? 'rgba(253, 186, 116, 0.68)' : '#9ca3af')));
                ctx.font = (isCurrent || isPlayingCursor || isNext || isEval) ? 'bold 11px sans-serif' : '10px sans-serif';
                const noteName = this.midiHandler.midiToNoteName(midi);
                const label = isCurrent && hitProgress > 0
                    ? `✓ ${noteName}`
                    : (isNext ? `→ ${noteName}` : noteName);
                ctx.fillText(label, noteX, labelY);

                if (isEval) {
                    const centsText = Math.abs(avgCents) <= this.goodCents ? '✓' : `${avgCents > 0 ? '+' : ''}${avgCents}c`;
                    ctx.font = '10px sans-serif';
                    ctx.fillText(centsText, noteX, labelY + 12);
                }
            }
        }
    }

    // ==================== KLAVIER: TASTATUR & NOTATION ====================

    getPianoKeyRange(allowedPool = new Array(), extraMidis = new Array()) {
        const all = allowedPool.concat(extraMidis).filter(m => typeof m === 'number' && !isNaN(m));
        let minM = all.length > 0 ? Math.min(...all) : 48;
        let maxM = all.length > 0 ? Math.max(...all) : 71;

        let startMidi = Math.floor(minM / 12) * 12;
        let endMidi = Math.ceil((maxM + 1) / 12) * 12 - 1;
        while ((endMidi - startMidi + 1) < 24) {
            if (startMidi >= 36 && (endMidi - minM) <= (maxM - startMidi)) {
                startMidi -= 12;
            } else {
                endMidi += 12;
            }
        }
        if ((endMidi - startMidi + 1) > 36) {
            const center = Math.round((minM + maxM) / 2);
            startMidi = Math.max(36, Math.floor((center - 18) / 12) * 12);
            endMidi = startMidi + 35;
        }
        return { startMidi, endMidi };
    }

    drawPianoKeyboard({
        allowedPool = new Array(),
        targetMidi = null,
        nextTargetMidi = null,
        detectedMidi = null,
        cents = 0,
        hitMidi = null,
        hitProgress = 0,
        noteEvaluationMap = null
    } = {}) {
        if (this.fretCanvas.width !== 800) this.fretCanvas.width = 800;
        const ctx = this.fretCtx;
        const w = this.fretCanvas.width;
        const h = this.fretCanvas.height;
        ctx.clearRect(0, 0, w, h);

        const isBlackPitch = (pc) => (pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10);
        const { startMidi, endMidi } = this.getPianoKeyRange(
            allowedPool,
            Array.of(targetMidi, nextTargetMidi, detectedMidi)
        );

        const whiteMidis = new Array();
        const blackMidis = new Array();
        for (let m = startMidi; m <= endMidi; m++) {
            if (isBlackPitch(m % 12)) blackMidis.push(m);
            else whiteMidis.push(m);
        }

        const padX = 16;
        const topY = 22;
        const whiteH = h - topY - 18;
        const whiteW = (w - padX * 2) / whiteMidis.length;
        const blackW = whiteW * 0.62;
        const blackH = whiteH * 0.60;

        const keyRects = {};
        const allowedSet = new Set(allowedPool);

        // 1. Weiße Tasten
        whiteMidis.forEach((midi, idx) => {
            const x = padX + idx * whiteW;
            const y = topY;
            keyRects[midi] = { x, y, w: whiteW, h: whiteH, isBlack: false };

            const hasEval = Boolean(noteEvaluationMap && Object.prototype.hasOwnProperty.call(noteEvaluationMap, midi));
            const isTarget = (midi === targetMidi);
            const isNext = (midi === nextTargetMidi && midi !== targetMidi);
            const isHit = (midi === hitMidi && hitProgress > 0);

            let fill = '#f3f4f6';
            if (hasEval) fill = this.hexToRgba(this.getIntonationColor(Math.round(noteEvaluationMap[midi])), 0.45);
            else if (isTarget) fill = '#f59e0b';
            else if (isHit) fill = '#10b981';
            else if (isNext) fill = 'rgba(245, 158, 11, 0.34)';

            ctx.fillStyle = fill;
            ctx.fillRect(x, y, whiteW - 1, whiteH);

            ctx.strokeStyle = isTarget ? '#ffffff' : '#374151';
            ctx.lineWidth = isTarget ? 2 : 1;
            ctx.strokeRect(x, y, whiteW - 1, whiteH);

            if (isNext) {
                ctx.save();
                ctx.setLineDash([4, 3]);
                ctx.strokeStyle = 'rgba(245, 158, 11, 0.80)';
                ctx.lineWidth = 2;
                ctx.strokeRect(x + 2, y + 2, whiteW - 5, whiteH - 4);
                ctx.restore();
            }

            if (hasEval) {
                ctx.fillStyle = this.getIntonationColor(Math.round(noteEvaluationMap[midi]));
                ctx.fillRect(x + 2, y + whiteH - 8, whiteW - 5, 6);
            } else if (allowedSet.has(midi) && !isTarget && !isNext) {
                ctx.beginPath();
                ctx.arc(x + whiteW / 2, y + whiteH - 28, 3.5, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(59, 130, 246, 0.55)';
                ctx.fill();
            }

            const noteName = this.midiHandler.midiToNoteName(midi);
            const showLabel = (midi % 12 === 0) || isTarget || isNext || hasEval;
            if (showLabel) {
                ctx.fillStyle = isTarget ? '#ffffff' : (hasEval ? '#111827' : '#4b5563');
                ctx.font = (isTarget || isNext) ? 'bold 11px sans-serif' : '10px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(isNext ? `→${noteName}` : noteName, x + whiteW / 2, y + whiteH - 12);
            }
        });

        // 2. Schwarze Tasten
        let whiteIdxCursor = 0;
        for (let m = startMidi; m <= endMidi; m++) {
            const isBlk = isBlackPitch(m % 12);
            if (!isBlk) {
                whiteIdxCursor++;
                continue;
            }
            const x = padX + whiteIdxCursor * whiteW - blackW / 2;
            const y = topY;
            keyRects[m] = { x, y, w: blackW, h: blackH, isBlack: true };

            const hasEval = Boolean(noteEvaluationMap && Object.prototype.hasOwnProperty.call(noteEvaluationMap, m));
            const isTarget = (m === targetMidi);
            const isNext = (m === nextTargetMidi && m !== targetMidi);
            const isHit = (m === hitMidi && hitProgress > 0);

            let fill = '#181a1f';
            if (hasEval) fill = this.getIntonationColor(Math.round(noteEvaluationMap[m]));
            else if (isTarget) fill = '#f59e0b';
            else if (isHit) fill = '#10b981';
            else if (isNext) fill = '#92400e';

            ctx.fillStyle = fill;
            ctx.fillRect(x, y, blackW, blackH);
            ctx.strokeStyle = isTarget ? '#ffffff' : '#0f1115';
            ctx.lineWidth = isTarget ? 2 : 1.2;
            ctx.strokeRect(x, y, blackW, blackH);

            if (isNext) {
                ctx.save();
                ctx.setLineDash([3, 2]);
                ctx.strokeStyle = 'rgba(245, 158, 11, 0.80)';
                ctx.lineWidth = 1.6;
                ctx.strokeRect(x + 1.5, y + 1.5, blackW - 3, blackH - 3);
                ctx.restore();
            }

            if (allowedSet.has(m) && !isTarget && !isNext && !hasEval) {
                ctx.beginPath();
                ctx.arc(x + blackW / 2, y + blackH - 14, 3, 0, Math.PI * 2);
                ctx.fillStyle = '#60a5fa';
                ctx.fill();
            }

            if (isTarget || isNext) {
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 9px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(this.midiHandler.midiToNoteName(m), x + blackW / 2, y + blackH - 8);
            }
        }

        // 3. Erkannter Ton auf Klaviertaste (grüner Ring bzw. < / >)
        if (detectedMidi !== null && keyRects[detectedMidi]) {
            const kr = keyRects[detectedMidi];
            const cx = kr.x + kr.w / 2;
            const cy = kr.isBlack ? (kr.y + kr.h * 0.45) : (kr.y + kr.h * 0.72);
            const absCents = Math.abs(cents);
            if (absCents <= this.goodCents) {
                ctx.save();
                ctx.beginPath();
                ctx.arc(cx, cy, Math.min(16, kr.w * 0.42), 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(16, 185, 129, 0.30)';
                ctx.fill();
                ctx.strokeStyle = '#10b981';
                ctx.lineWidth = 2.6;
                ctx.stroke();
                ctx.restore();
            } else {
                const isSharp = cents > 0;
                const isSlightlyOff = absCents <= this.warnCents;
                const cw = isSlightlyOff ? 6 : 7.5;
                const ch = isSlightlyOff ? 7 : 9;
                ctx.save();
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.beginPath();
                if (isSharp) {
                    ctx.moveTo(cx - cw * 0.45, cy - ch);
                    ctx.lineTo(cx + cw * 0.55, cy);
                    ctx.lineTo(cx - cw * 0.45, cy + ch);
                } else {
                    ctx.moveTo(cx + cw * 0.45, cy - ch);
                    ctx.lineTo(cx - cw * 0.55, cy);
                    ctx.lineTo(cx + cw * 0.45, cy + ch);
                }
                ctx.strokeStyle = isSlightlyOff ? 'rgba(18, 20, 23, 0.55)' : 'rgba(18, 20, 23, 0.90)';
                ctx.lineWidth = isSlightlyOff ? 4.2 : 5.4;
                ctx.stroke();
                ctx.strokeStyle = isSlightlyOff ? 'rgba(251, 191, 36, 0.55)' : 'rgba(239, 68, 68, 0.96)';
                ctx.lineWidth = isSlightlyOff ? 2.4 : 3.2;
                ctx.stroke();
                ctx.restore();
            }
        }
    }

    getPianoNotePosition(midi, trebleTopY, bassTopY, lineGap) {
        const diatonicSteps = new Array(0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6);
        const accidentals = { 1: '♯', 3: '♭', 6: '♯', 8: '♭', 10: '♭' };
        const octave = Math.floor(midi / 12) - 1;
        const pitchClass = midi % 12;
        const totalSteps = octave * 7 + diatonicSteps[pitchClass];

        if (midi >= 60) {
            const f5Steps = 5 * 7 + 3; // F5 (oberste Linie Violinschlüssel)
            const stepDiff = totalSteps - f5Steps;
            return {
                noteY: trebleTopY - stepDiff * (lineGap / 2),
                staffTopY: trebleTopY,
                accidental: accidentals[pitchClass] || ''
            };
        }
        const f3Steps = 3 * 7 + 3; // F3 (vierte Linie Bassschlüssel)
        const stepDiff = totalSteps - f3Steps;
        return {
            noteY: (bassTopY + lineGap) - stepDiff * (lineGap / 2),
            staffTopY: bassTopY,
            accidental: accidentals[pitchClass] || ''
        };
    }

    drawPianoSheet(notes, currentIndex, hitProgress = 0, playingIndex = -1, evaluationResults = null) {
        if (this.sheetCanvas.width !== 1000) this.sheetCanvas.width = 1000;
        const ctx = this.sheetCtx;
        const w = this.sheetCanvas.width;

        const isEval = Boolean(evaluationResults && evaluationResults.length > 0 && playingIndex < 0);
        const notesPerRow = isEval ? 14 : 12;
        const totalRows = isEval ? Math.max(1, Math.ceil(notes.length / notesPerRow)) : 1;
        const rowHeight = 195;
        const targetHeight = isEval && totalRows > 1 ? (totalRows * rowHeight + 20) : 205;
        if (this.sheetCanvas.height !== targetHeight) this.sheetCanvas.height = targetHeight;

        const h = this.sheetCanvas.height;
        ctx.clearRect(0, 0, w, h);

        const lineGap = 8.5;
        const startIdx = isEval ? 0 : (playingIndex >= 0 ? Math.max(0, playingIndex - 2) : currentIndex);
        const startX = 112;
        const stepX = (w - startX - 36) / notesPerRow;

        for (let row = 0; row < totalRows; row++) {
            const trebleTopY = (isEval && totalRows > 1 ? 26 + row * rowHeight : 28);
            const bassTopY = trebleTopY + 4 * lineGap + 30;

            ctx.strokeStyle = '#4b5563';
            ctx.lineWidth = 1.3;
            for (const staffTop of Array.of(trebleTopY, bassTopY)) {
                for (let i = 0; i < 5; i++) {
                    const y = staffTop + i * lineGap;
                    ctx.beginPath();
                    ctx.moveTo(32, y);
                    ctx.lineTo(w - 28, y);
                    ctx.stroke();
                }
            }

            // Akkoladen-Linie links
            ctx.beginPath();
            ctx.moveTo(32, trebleTopY);
            ctx.lineTo(32, bassTopY + 4 * lineGap);
            ctx.strokeStyle = '#9ca3af';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#9ca3af';
            ctx.textAlign = 'left';
            ctx.font = '34px serif';
            ctx.fillText('𝄞', 38, trebleTopY + 30);
            ctx.font = '30px serif';
            ctx.fillText('𝄢', 40, bassTopY + 26);

            for (let col = 0; col < notesPerRow; col++) {
                const noteIdx = isEval ? (row * notesPerRow + col) : (startIdx + col);
                if (noteIdx >= notes.length) break;

                const midi = notes[noteIdx];
                const { noteY, staffTopY, accidental } = this.getPianoNotePosition(midi, trebleTopY, bassTopY, lineGap);
                const noteX = startX + col * stepX + stepX * 0.35;

                const evalItem = isEval ? evaluationResults[noteIdx] : null;
                const avgCents = evalItem ? Math.round(evalItem.avgCents) : 0;
                const isPlayingCursor = (!isEval && playingIndex >= 0 && noteIdx === playingIndex);
                const isCurrent = (!isEval && playingIndex < 0 && noteIdx === currentIndex);
                const isNext = (!isEval && playingIndex < 0 && noteIdx === currentIndex + 1);

                this.drawLedgerLines(ctx, noteX, noteY, staffTopY, lineGap, 12);

                if (!isEval && isCurrent && hitProgress > 0) {
                    ctx.beginPath();
                    ctx.arc(noteX, noteY, 12 + (1 - hitProgress) * 9, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(16, 185, 129, ${hitProgress * 0.45})`;
                    ctx.fill();
                }

                if (!isEval && isNext) {
                    ctx.save();
                    ctx.setLineDash([3, 3]);
                    ctx.beginPath();
                    ctx.arc(noteX, noteY, 12, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                    ctx.restore();
                }

                let noteColor = '#e5e7eb';
                if (isEval) noteColor = this.getIntonationColor(avgCents);
                else if (isPlayingCursor) noteColor = '#f59e0b';
                else if (isCurrent) noteColor = hitProgress > 0 ? '#10b981' : '#f59e0b';
                else if (isNext) noteColor = 'rgba(245, 158, 11, 0.42)';

                if (accidental) {
                    ctx.fillStyle = noteColor;
                    ctx.font = 'bold 12px sans-serif';
                    ctx.textAlign = 'right';
                    ctx.fillText(accidental, noteX - 9, noteY + 4);
                }

                ctx.beginPath();
                ctx.ellipse(noteX, noteY, 7.6, 5.4, -0.2, 0, Math.PI * 2);
                ctx.fillStyle = noteColor;
                ctx.fill();

                const labelY = bassTopY + 4 * lineGap + (isEval ? 28 : 34);
                ctx.fillStyle = isEval
                    ? noteColor
                    : (isPlayingCursor ? '#f59e0b' : (isCurrent ? (hitProgress > 0 ? '#10b981' : '#fbbf24') : (isNext ? 'rgba(253, 186, 116, 0.68)' : '#9ca3af')));
                ctx.font = (isCurrent || isPlayingCursor || isNext || isEval) ? 'bold 11px sans-serif' : '10px sans-serif';
                ctx.textAlign = 'center';
                const noteName = this.midiHandler.midiToNoteName(midi);
                const label = isCurrent && hitProgress > 0
                    ? `✓ ${noteName}`
                    : (isNext ? `→ ${noteName}` : noteName);
                ctx.fillText(label, noteX, labelY);

                if (isEval) {
                    const centsText = Math.abs(avgCents) <= this.goodCents ? '✓' : `${avgCents > 0 ? '+' : ''}${avgCents}c`;
                    ctx.font = '10px sans-serif';
                    ctx.fillText(centsText, noteX, labelY + 12);
                }
            }
        }
    }
}

export class FretboardUI {
    constructor(fretCanvas, sheetCanvas, midiHandler, liveHistoryCanvas = null) {
        this.fretCanvas = fretCanvas;
        this.fretCtx = fretCanvas.getContext('2d');
        this.sheetCanvas = sheetCanvas;
        this.sheetCtx = sheetCanvas.getContext('2d');
        this.liveHistoryCanvas = liveHistoryCanvas;
        this.liveHistoryCtx = liveHistoryCanvas ? liveHistoryCanvas.getContext('2d') : null;
        this.midiHandler = midiHandler;

        this.strings = Array.of(
            { name: 'A', openMidi: 57 },
            { name: 'D', openMidi: 50 },
            { name: 'G', openMidi: 43 },
            { name: 'C', openMidi: 36 }
        );
        this.maxFrets = 12; // Bis zur Oktave (4. Lage gestreckt)
        this.currentPosition = 1;
        this.minFret = 1;
        this.maxFret = 6;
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

        drawFretboard({ allowedPool = new Array(), targetMidi = null, nextTargetMidi = null, detectedMidi = null, cents = 0, hitMidi = null, hitProgress = 0, visibleFrets = 12 }) {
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

        // 1. Erlaubte Töne der gewählten Lage (gestreckte Töne optisch abgeschwächt)
        const uniqueAllowed = Array.from(new Set(allowedPool));
        uniqueAllowed.forEach(midi => {
            const pos = this.getFingering(midi);
            if (!pos || pos.fret > fretCount) return;
            const { x, y } = this.getCoords(pos, padLeft, padTop, fretStep, stringStep);
            const isStretched = (pos.finger === '4+' || pos.finger === '?');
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

        // 2a. Als nächstes erwarteter Ton (Vorschau in Amber)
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
                    'rgba(245, 158, 11, 0.22)',
                    '#f59e0b',
                    `→${this.midiHandler.midiToNoteName(nextTargetMidi)}`,
                    10,
                    '#fde68a'
                );
                ctx.restore();
            }
        }

        // 2b. Aktueller Zielton im Melodie-Modus
        if (targetMidi !== null) {
            const pos = this.getFingering(targetMidi);
            if (pos && pos.fret <= fretCount) {
                const { x, y } = this.getCoords(pos, padLeft, padTop, fretStep, stringStep);
                if (nextTargetMidi !== null && nextTargetMidi === targetMidi) {
                    ctx.save();
                    ctx.setLineDash([4, 3]);
                    ctx.beginPath();
                    ctx.arc(x, y, 21, 0, Math.PI * 2);
                    ctx.strokeStyle = '#f59e0b';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    ctx.restore();
                }
                this.drawDot(ctx, x, y, 17, 'rgba(59, 130, 246, 0.90)', '#ffffff', `${this.midiHandler.midiToNoteName(targetMidi)}`, 11);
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

        // 4. Aktuell erkannter Ton
        if (detectedMidi !== null) {
            const pos = this.getFingering(detectedMidi);
            if (pos && pos.fret <= fretCount) {
                const { x, y } = this.getCoords(pos, padLeft, padTop, fretStep, stringStep);
                const centOffsetPx = Math.max(-22, Math.min(22, (cents / 50) * (fretStep * 0.45)));
                const isGood = Math.abs(cents) <= 10;
                const fill = isGood ? '#10b981' : (Math.abs(cents) <= 25 ? '#f59e0b' : '#ef4444');

                this.drawDot(ctx, x + centOffsetPx, y, 16, fill, '#ffffff', `${this.midiHandler.midiToNoteName(detectedMidi)}`, 11);
            }
        }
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

    getIntonationColor(cents) {
        if (cents < -25) return '#38bdf8';
        if (cents < -12) return '#60a5fa';
        if (cents <= 12) return '#10b981';
        if (cents <= 25) return '#f59e0b';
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
                const { noteY, accidental } = this.getNoteStaffPosition(item.midi, topY, lineGap);
                const noteX = startX + col * stepX + stepX * 0.35;
                const avgCents = Math.round(item.avgCents || 0);
                const noteColor = this.getIntonationColor(avgCents);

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

                const labelY = topY + 4 * lineGap + (totalRows === 4 ? 22 : 30);
                ctx.fillStyle = noteColor;
                ctx.font = 'bold 11px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(this.midiHandler.midiToNoteName(item.midi), noteX, labelY);

                const centsText = Math.abs(avgCents) <= 12 ? '✓' : `${avgCents > 0 ? '+' : ''}${avgCents}c`;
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

        drawMelodySheet(notes, currentIndex, hitProgress = 0, playingIndex = -1) {
        if (this.sheetCanvas.width !== 1000) this.sheetCanvas.width = 1000;
        if (this.sheetCanvas.height !== 175) this.sheetCanvas.height = 175;
        const ctx = this.sheetCtx;
        const w = this.sheetCanvas.width;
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
                ctx.strokeStyle = '#f59e0b';
                ctx.lineWidth = 1.8;
                ctx.stroke();
                ctx.restore();
            }

            let noteColor = '#e5e7eb';
            if (isPlayingCursor) noteColor = '#f59e0b';
            else if (isCurrent) noteColor = hitProgress > 0 ? '#10b981' : '#3b82f6';
            else if (isNext) noteColor = '#fbbf24';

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

            ctx.fillStyle = isPlayingCursor ? '#f59e0b' : (isCurrent ? (hitProgress > 0 ? '#10b981' : '#60a5fa') : (isNext ? '#fbbf24' : '#9ca3af'));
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

                const octave = Math.floor(midi / 12) - 1;
                const pitchClass = midi % 12;
                const totalSteps = octave * 7 + diatonicSteps[pitchClass];
                const stepDiff = totalSteps - f3Steps;

                const noteY = (topY + lineGap) - stepDiff * (lineGap / 2);
                const noteX = startX + col * stepX;

                const isPlaying = (idx === playingIndex);
                const isLive = Boolean(item.isLive);
                const noteColor = isPlaying ? '#f59e0b' : (isLive ? '#10b981' : '#e5e7eb');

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

                // Notenname & Dauer darunter
                ctx.fillStyle = noteColor;
                ctx.font = isPlaying ? 'bold 12px sans-serif' : '11px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(this.midiHandler.midiToNoteName(midi), noteX, topY + 5 * lineGap + 26);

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
}

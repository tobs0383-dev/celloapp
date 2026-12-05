export class UIController {
    constructor(callbacks) {
        this.cb = callbacks;
        this.bindEvents();
    }

    bindEvents() {
        const btnStart = document.getElementById('btnStartAudio');
        const selectInput = document.getElementById('selectAudioInput');

        btnStart.addEventListener('click', () => this.cb.onToggleAudio(selectInput.value));
        selectInput.addEventListener('change', () => this.cb.onChangeAudioInput(selectInput.value));

        const selectMicMode = document.getElementById('selectMicMode');
        if (selectMicMode) {
            selectMicMode.addEventListener('change', (e) => {
                this.cb.onChangeMicProfile(e.target.value);
            });
        }
        
        const btnBeep = document.getElementById('btnToggleBeep');
        if (btnBeep) {
            btnBeep.addEventListener('click', () => {
                const enabled = this.cb.onToggleBeep();
                btnBeep.textContent = enabled ? '🔔 Piep: AN' : '🔕 Piep: AUS';
                btnBeep.classList.toggle('active', enabled);
            });
        }

        const sliderStability = document.getElementById('sliderStability');
        if (sliderStability) {
            sliderStability.addEventListener('input', (e) => this.cb.onChangeStability(Number(e.target.value)));
        }

        const btnMetronome = document.getElementById('btnMetronome');
        const inputBpm = document.getElementById('inputBpm');
        const selectTimeSig = document.getElementById('selectTimeSig');

        if (btnMetronome) {
            btnMetronome.addEventListener('click', () => {
                const running = this.cb.onToggleMetronome(Number(inputBpm.value), Number(selectTimeSig.value));
                btnMetronome.textContent = running ? '⏹ Stop' : '⏱ Metronom';
                btnMetronome.classList.toggle('active', running);
            });
        }

        if (inputBpm) {
            inputBpm.addEventListener('change', (e) => this.cb.onChangeBpm(Number(e.target.value)));
        }

        if (selectTimeSig) {
            selectTimeSig.addEventListener('change', (e) => {
                const beats = Number(e.target.value);
                this.cb.onChangeTimeSig(beats);
                const dotsContainer = document.getElementById('beatDots');
                dotsContainer.innerHTML = '';
                for (let i = 0; i < beats; i++) {
                    const span = document.createElement('span');
                    span.className = 'dot';
                    dotsContainer.appendChild(span);
                }
            });
        }

        const btnRecToggle = document.getElementById('btnRecToggle');
        if (btnRecToggle) {
            btnRecToggle.addEventListener('click', () => this.cb.onToggleRecord(Number(inputBpm.value)));
        }

        const btnRecPlay = document.getElementById('btnRecPlay');
        if (btnRecPlay) {
            btnRecPlay.addEventListener('click', () => this.cb.onTogglePlayRecord(Number(inputBpm.value)));
        }

        const btnRecClear = document.getElementById('btnRecClear');
        if (btnRecClear) {
            btnRecClear.addEventListener('click', () => this.cb.onClearRecord());
        }

        const btnRecSaveLibrary = document.getElementById('btnRecSaveLibrary');
        if (btnRecSaveLibrary) {
            btnRecSaveLibrary.addEventListener('click', () => this.cb.onSaveRecordToLibrary());
        }

        const btnRecDownload = document.getElementById('btnRecDownload');
        if (btnRecDownload) {
            btnRecDownload.addEventListener('click', () => this.cb.onDownloadRecord());
        }

        const btnToggleAudioRecPanel = document.getElementById('btnToggleAudioRecPanel');
        const audioRecBar = document.getElementById('audioRecBar');
        if (btnToggleAudioRecPanel && audioRecBar) {
            btnToggleAudioRecPanel.addEventListener('click', () => {
                const isOpen = !audioRecBar.classList.toggle('hidden');
                btnToggleAudioRecPanel.classList.toggle('active', isOpen);
            });
        }

        const btnAudioRecToggle = document.getElementById('btnAudioRecToggle');
        if (btnAudioRecToggle) {
            btnAudioRecToggle.addEventListener('click', () => this.cb.onToggleAudioRecord());
        }

        const btnAudioRecDownload = document.getElementById('btnAudioRecDownload');
        if (btnAudioRecDownload) {
            btnAudioRecDownload.addEventListener('click', () => this.cb.onDownloadAudioRecord());
        }

        const btnAudioRecClear = document.getElementById('btnAudioRecClear');
        if (btnAudioRecClear) {
            btnAudioRecClear.addEventListener('click', () => this.cb.onClearAudioRecord());
        }

        document.getElementById('selectRefFreq').addEventListener('change', (e) => {
            this.cb.onChangeRefFreq(Number(e.target.value));
        });

        document.querySelectorAll('input[name="playMode"]').forEach(radio => {
            radio.addEventListener('change', (e) => this.cb.onChangeMode(e.target.value));
        });

        document.getElementById('selectExercise').addEventListener('change', (e) => {
            this.cb.onSelectExercise(Number(e.target.value));
        });

        document.getElementById('midiUpload').addEventListener('change', (e) => {
            if (e.target.files[0]) this.cb.onUploadMidi(e.target.files[0]);
        });
    }

    setAudioButtonState(isRunning) {
        const btnStart = document.getElementById('btnStartAudio');
        btnStart.textContent = isRunning ? '⏹ Mikrofon aktiv' : '🎤 Mikrofon starten';
        btnStart.classList.toggle('active', isRunning);
    }

    setMetronomeButtonState(isRunning) {
        const btnMetronome = document.getElementById('btnMetronome');
        if (!btnMetronome) return;
        btnMetronome.textContent = isRunning ? '⏹ Stop' : '⏱ Metronom';
        btnMetronome.classList.toggle('active', isRunning);
    }

    setRecordState(isRecording, statusText) {
        const btnRec = document.getElementById('btnRecToggle');
        const txt = document.getElementById('recStatusText');
        if (btnRec) {
            btnRec.textContent = isRecording ? '⏹ Aufnahme stoppen' : '⏺ Aufnahme starten';
            btnRec.classList.toggle('recording', isRecording);
        }
        if (txt && statusText) txt.textContent = statusText;
    }

    setPlayRecordState(isPlaying) {
        const btnPlay = document.getElementById('btnRecPlay');
        if (!btnPlay) return;
        btnPlay.textContent = isPlaying ? '⏹ Stop' : '▶ Abspielen';
        btnPlay.classList.toggle('active', isPlaying);
    }

    setAudioRecordState(isRecording, statusText = null, wavUrl = null) {
        const btn = document.getElementById('btnAudioRecToggle');
        const statusEl = document.getElementById('audioRecStatus');
        const player = document.getElementById('audioRecPlayer');
        const btnDownload = document.getElementById('btnAudioRecDownload');
        const btnClear = document.getElementById('btnAudioRecClear');

        if (btn) {
            btn.textContent = isRecording ? '⏹ Aufnahme stoppen' : '⏺ WAV aufnehmen';
            btn.classList.toggle('recording', isRecording);
        }
        if (statusEl && statusText !== null) {
            statusEl.textContent = statusText;
        }
        if (player) {
            if (wavUrl) {
                player.src = wavUrl;
                player.classList.remove('hidden');
            } else if (!isRecording) {
                player.pause();
                player.removeAttribute('src');
                player.load();
                player.classList.add('hidden');
            } else {
                player.pause();
                player.classList.add('hidden');
            }
        }
        if (btnDownload) btnDownload.classList.toggle('hidden', !wavUrl);
        if (btnClear) btnClear.classList.toggle('hidden', !wavUrl);
    }

    setAudioRecordStatus(statusText) {
        const statusEl = document.getElementById('audioRecStatus');
        if (statusEl && statusText) statusEl.textContent = statusText;
    }
    populateAudioDevices(devices) {
        const select = document.getElementById('selectAudioInput');
        const currentVal = select.value;
        select.innerHTML = '';
        devices.forEach((dev, index) => {
            const opt = document.createElement('option');
            opt.value = dev.deviceId;
            opt.textContent = dev.label || `Audio-Eingang ${index + 1}`;
            select.appendChild(opt);
        });
        if (currentVal) select.value = currentVal;
    }

    populateExercises(manifest) {
        const select = document.getElementById('selectExercise');
        select.innerHTML = '';
        const groups = {};
        manifest.forEach((item, idx) => {
            if (!groups[item.category]) {
                const optgroup = document.createElement('optgroup');
                optgroup.label = item.category;
                groups[item.category] = optgroup;
                select.appendChild(optgroup);
            }
            const opt = document.createElement('option');
            opt.value = idx;
            opt.textContent = item.name;
            groups[item.category].appendChild(opt);
        });
    }

    updateModeLayout(mode) {
        const sheetContainer = document.getElementById('sheetContainer');
        const recordBar = document.getElementById('recordBar');
        const radio = document.querySelector(`input[name="playMode"][value="${mode}"]`);
        if (radio) radio.checked = true;

        if (mode === 'melody') {
            sheetContainer.classList.remove('hidden', 'scrollable');
            document.getElementById('sheetCanvas').height = 160;
            recordBar.classList.add('hidden');
        } else if (mode === 'record') {
            sheetContainer.classList.remove('hidden');
            sheetContainer.classList.add('scrollable');
            recordBar.classList.remove('hidden');
        } else {
            sheetContainer.classList.add('hidden');
            recordBar.classList.add('hidden');
        }
    }

    updateTunerDisplay(noteStr, cents, state = 'normal') {
        const tunerDisplay = document.getElementById('tunerDisplay');
        const noteNameEl = document.getElementById('noteName');
        const centsEl = document.getElementById('centsDisplay');
        const arrowLeft = document.getElementById('arrowLeft');
        const arrowRight = document.getElementById('arrowRight');

        if (state === 'silent') {
            tunerDisplay.classList.remove('in-tune');
            arrowLeft.style.color = '#2d333b';
            arrowRight.style.color = '#2d333b';
            arrowLeft.style.transform = 'scale(1)';
            arrowRight.style.transform = 'scale(1)';
            return;
        }

        noteNameEl.textContent = noteStr;

        if (state === 'retrigger') {
            tunerDisplay.classList.remove('in-tune');
            centsEl.textContent = 'Ton absetzen / neu anstreichen...';
            centsEl.style.color = 'var(--accent-blue)';
            arrowLeft.style.color = '#2d333b';
            arrowRight.style.color = '#2d333b';
            return;
        }

        const absCents = Math.abs(cents);
        if (absCents <= 12) {
            tunerDisplay.classList.add('in-tune');
            centsEl.textContent = `Sauber (${cents >= 0 ? '+' : ''}${cents} Cent)`;
            centsEl.style.color = 'var(--color-good)';
            arrowLeft.style.color = 'var(--color-good)';
            arrowRight.style.color = 'var(--color-good)';
            arrowLeft.style.transform = 'scale(1.1)';
            arrowRight.style.transform = 'scale(1.1)';
        } else {
            tunerDisplay.classList.remove('in-tune');
            const color = absCents <= 25 ? 'var(--color-warn)' : 'var(--color-bad)';
            centsEl.style.color = color;

            if (cents < 0) {
                centsEl.textContent = `${cents} Cent (zu tief → höher)`;
                arrowRight.style.color = color;
                arrowRight.style.transform = 'scale(1.35)';
                arrowLeft.style.color = '#2d333b';
                arrowLeft.style.transform = 'scale(0.9)';
            } else {
                centsEl.textContent = `+${cents} Cent (zu hoch ← tiefer)`;
                arrowLeft.style.color = color;
                arrowLeft.style.transform = 'scale(1.35)';
                arrowRight.style.color = '#2d333b';
                arrowRight.style.transform = 'scale(0.9)';
            }
        }
    }

    setTargetHint(text) {
        document.getElementById('targetHint').textContent = text;
    }

    resetDisplay() {
        document.getElementById('noteName').textContent = '--';
        document.getElementById('centsDisplay').textContent = 'Bereit';
        document.getElementById('centsDisplay').style.color = 'var(--text-muted)';
        this.updateTunerDisplay('--', 0, 'silent');
    }

    updateLevelMeter(percent) {
        const bar = document.getElementById('levelBar');
        if (bar) bar.style.width = `${percent}%`;
    }

    updateBeatDots(beat) {
        document.querySelectorAll('#beatDots .dot').forEach((dot, idx) => {
            dot.classList.remove('active', 'active-accent');
            if (idx === beat) dot.classList.add(beat === 0 ? 'active-accent' : 'active');
        });
    }
}

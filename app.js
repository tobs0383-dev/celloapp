import { CelloAudioEngine, ClapDetector } from './audioEngine.js';
import { MidiHandler } from './midihandler.js';
import { FretboardUI } from './fretboardUI.js';
import { Metronome } from './metronome.js';
import { MidiRecorder, LiveNoteHistory } from './midiRecorder.js';
import { RawAudioRecorder, RollingAudioBuffer, WavPlayer } from './audioRecorder.js';
import { FeedbackService } from './feedbackService.js';
import { UIController } from './uicontroller.js';
import { APP_VERSION, VersionChecker } from './versionChecker.js';

class CelloApp {
    constructor() {
        this.midiHandler = new MidiHandler();
        this.fretUI = new FretboardUI(
            document.getElementById('fretboardCanvas'),
            document.getElementById('sheetCanvas'),
            this.midiHandler,
            document.getElementById('liveHistoryCanvas')
        );
        this.metronome = new Metronome((beat) => this.handleMetronomeBeat(beat));
        this.clapDetector = new ClapDetector({
            onDoubleClap: () => this.handleClapToggleMetronome(),
            onQuadClap: (intervals) => this.handleClapQuadStart(intervals),
            onTapTempo: (bpm) => this.handleClapTapTempo(bpm),
            onClapPulse: (count) => {
                if (count >= 1 && count <= 3) {
                    const hint = (this.mode === 'record' && !this.recorder.isRecording && !this.isCountingIn && !this.countInDelayTimer)
                        ? `👏 Klatsch ${count}/4 für Aufnahmestart`
                        : `👏 Klopf-/Klatsch-Impuls erkannt (${count}×)`;
                    this.ui.setTargetHint(hint);
                }
            },
            isQuadClapActive: () => (this.mode === 'record' && !this.recorder.isRecording && !this.isCountingIn && !this.countInDelayTimer),
            isMaskedTime: (audioTimeSec) => this.metronome.isNearClick(audioTimeSec)
        });
        this.audioEngine = new CelloAudioEngine(
            (res) => this.handlePitchResult(res),
            (lvl) => this.ui.updateLevelMeter(lvl),
            (buf, audioTimeSec) => this.clapDetector.processBuffer(buf, performance.now(), audioTimeSec)
        );
        this.recorder = new MidiRecorder();
        this.melodyPlayer = new MidiRecorder();
        this.liveHistory = new LiveNoteHistory(32);
        this.showLiveHistory = true;
        this.historyRows = 1;
        this.metronomeLastSoundMs = 0;
        this.hasHeardSoundSinceMetronome = false;
        this.tempoMode = 'tap'; // 'tap' | 'fix'
        this.isCountingIn = false;
        this.countInRemainingBeats = 0;
        this.countInTotalBeats = 4;
        this.countInBpm = 80;
        this.countInDelayTimer = null;
        this.audioRecorder = new RawAudioRecorder((status) => this.ui.setAudioRecordStatus(status));
        this.feedbackRecorder = new RawAudioRecorder((status) => this.ui.setFeedbackAudioStatus(status));
        this.recordAudioRecorder = new RawAudioRecorder();
        this.rollingAudio = new RollingAudioBuffer(30, (hasAudio) => {
            this.ui.setBufferedAudioState(hasAudio, this.playbackMode === 'buffer');
            this.ui.setFeedbackBufferAvailable(hasAudio);
        });
        this.wavPlayer = new WavPlayer();
        this.playbackMode = null; // null | 'buffer' | 'record'
        this.recordAudioBlob = null;
        this.feedbackAudioBlob = null;
        this.feedbackAudioUrl = null;
        this.feedbackService = new FeedbackService();
        this.versionChecker = new VersionChecker({
            currentVersion: APP_VERSION,
            onStatusChange: (text, state) => this.ui.setVersionInfo(APP_VERSION, text, state)
        });
        this.feedbackPassword = sessionStorage.getItem('cello_feedback_pw') || '';
        this.playingRecordIndex = -1;
        this.playingMelodyIndex = -1;
        this.currentMelodyNoteObjects = new Array();

        this.mode = 'position';
        this.currentNotes = new Array();
        this.melodyIndex = 0;
        this.holdFrames = 0;
        this.requiredHoldFrames = 6;
        this.lastStableMidi = null;

        this.waitingForRetrigger = false;
        this.silenceFrames = 0;
        this.requiredSilenceFrames = 4;

        this.beepEnabled = true;
        this.hitMidi = null;
        this.hitAnimUntil = 0;
        this.lastCelebratedMidi = null;

        this.ui = new UIController({
            onToggleAudio: (devId) => this.toggleAudio(devId),
            onToggleBufferedAudio: () => this.toggleBufferedAudioPlayback(),
            onChangeAudioInput: async (devId) => {
                if (this.audioEngine.isRunning) {
                    if (this.audioRecorder.isRecording) this.stopAudioRecording();
                    if (this.feedbackRecorder.isRecording) this.stopFeedbackRecording();
                    if (this.recordAudioRecorder.isRecording) this.stopSessionAudioRecording();
                    this.rollingAudio.detach();
                    await this.audioEngine.start(devId);
                    this.rollingAudio.attach(this.audioEngine.audioCtx, this.audioEngine.inputMerger);
                }
            },
            onChangeMicProfile: (profile) => this.audioEngine.setInputProfile(profile),
            onToggleBeep: () => (this.beepEnabled = !this.beepEnabled),
            onToggleClapControl: () => {
                this.clapDetector.enabled = !this.clapDetector.enabled;
                this.clapDetector.reset();
                return this.clapDetector.enabled;
            },
            onChangeClapSensitivity: (val) => this.clapDetector.setSensitivity(val),
            onChangeStability: (val) => { this.requiredHoldFrames = val; this.audioEngine.setStabilityLevel(val); },
            onToggleMetronome: (bpm, beats) => this.toggleMetronome(bpm, beats),
            onChangeBpm: (bpm) => this.metronome.setBpm(bpm),
            onToggleTempoMode: () => {
                this.tempoMode = (this.tempoMode === 'tap') ? 'fix' : 'tap';
                this.ui.setTargetHint(this.tempoMode === 'tap' ? '👏 Metronom-Tempo: Tap-Tempo aktiv' : '🔒 Metronom-Tempo: Fester BPM-Wert aktiv');
                return this.tempoMode;
            },
            onChangeTimeSig: (beats) => { this.metronome.setBeatsPerBar(beats); this.renderVisuals(); },
            onToggleRecord: (bpm) => this.toggleRecord(bpm),
            onTogglePlayRecord: (bpm) => this.togglePlayRecord(bpm),
            onTogglePlayRecordAudio: () => this.togglePlayRecordAudio(),
            onClearRecord: () => {
                this.stopAllPlayback();
                this.recorder.clear();
                this.recordAudioRecorder.clear();
                this.recordAudioBlob = null;
                this.playingRecordIndex = -1;
                this.ui.setPlayRecordState(false);
                this.ui.setPlayRecordAudioState(false, false);
                this.ui.setRecordState(this.recorder.isRecording, 'Notenblatt geleert');
                this.renderVisuals();
            },
            onSaveRecordToLibrary: () => this.saveRecordToLibrary(),
            onDownloadRecord: () => this.recorder.downloadMidi('cello_aufnahme.mid'),
            onTogglePlayMelody: (bpm) => this.togglePlayMelody(bpm),
            onRestartMelody: () => this.restartMelody(),
            onToggleAudioRecord: () => this.toggleAudioRecording(),
            onUploadAudioRecord: (note) => this.uploadAudioRecording(note),
            onDownloadAudioRecord: () => this.audioRecorder.downloadWav('cello_ipad_test'),
            onClearAudioRecord: () => {
                this.audioRecorder.clear();
                this.ui.setAudioRecordState(false, 'Bereit · nimmt das rohe Mikrofonsignal als .wav auf', null);
            },
            onOpenFeedback: () => this.openFeedbackModal(),
            onUnlockFeedback: (pw) => this.unlockFeedback(pw),
            onToggleFeedbackAudio: () => this.toggleFeedbackRecording(),
            onUseBufferedAudioInFeedback: () => this.useBufferedAudioInFeedback(),
            onClearFeedbackAudio: () => this.clearFeedbackAudio(),
            onSubmitFeedback: (data) => this.submitFeedback(data),
            onChangeRefFreq: (freq) => this.audioEngine.setReferenceFrequency(freq),
            onChangeMode: (mode) => this.setMode(mode),
            onSelectExercise: (idx) => { if (this.midiHandler.manifest[idx]) this.loadManifestEntry(this.midiHandler.manifest[idx]); },
            onUploadMidi: (file) => this.handleMidiUpload(file),
            onToggleHistoryView: () => this.toggleHistoryView(),
            onChangeHistoryRows: (rows) => this.setHistoryRows(rows),
            onTransferHistoryToRecord: (saveDirectly) => this.transferHistoryToRecorder(saveDirectly),
            onClearHistory: () => {
                this.liveHistory.clear();
                this.renderVisuals();
            },
            onCheckVersion: () => this.versionChecker.checkForUpdates(),
            onApplyUpdate: () => this.versionChecker.applyUpdate(),
            onOpenChangelog: () => this.openChangelogModal()
        });

        this.init();
    }

    async init() {
        this.ui.setVersionInfo(APP_VERSION, 'Prüfe Version …', 'checking');
        this.versionChecker.start();
        try {
            const manifest = await this.midiHandler.loadManifest();
            this.ui.populateExercises(manifest);
            if (manifest.length > 0) await this.loadManifestEntry(manifest[0]);
        } catch (err) {
            alert('Hinweis: Bitte zuerst "python generate_midis.py" im Projektordner ausführen.');
        }
    }

    async openChangelogModal() {
        this.ui.setModalOpen('changelogModal', true);
        try {
            const md = await this.versionChecker.fetchChangelogText();
            this.ui.renderChangelogMarkdown(md, APP_VERSION);
        } catch (err) {
            const body = document.getElementById('changelogBody');
            if (body) body.textContent = 'Changelog konnte gerade nicht geladen werden (offline?).';
        }
    }

    async toggleAudio(deviceId) {
        if (!this.audioEngine.isRunning) {
            try {
                const selectInput = document.getElementById('selectAudioInput');
                if (selectInput.options.length <= 1) {
                    const devices = await this.audioEngine.getAudioInputDevices();
                    this.ui.populateAudioDevices(devices);
                }
                await this.audioEngine.start(selectInput.value || deviceId);
                this.rollingAudio.attach(this.audioEngine.audioCtx, this.audioEngine.inputMerger);
                this.ui.setAudioButtonState(true);
            } catch (err) {
                alert('Mikrofonzugriff fehlgeschlagen: ' + err.message);
            }
        } else {
            if (this.audioRecorder.isRecording) {
                this.stopAudioRecording();
            }
            if (this.feedbackRecorder.isRecording) {
                this.stopFeedbackRecording();
            }
            if (this.recordAudioRecorder.isRecording) {
                this.stopSessionAudioRecording();
            }
            this.rollingAudio.detach();
            this.clapDetector.reset();
            this.audioEngine.stop();
            this.ui.setAudioButtonState(false);
            this.ui.resetDisplay();
            this.renderVisuals();
        }
    }

    stopAllPlayback() {
        this.recorder.stopPlayback();
        this.playingRecordIndex = -1;
        this.ui.setPlayRecordState(false);
        this.melodyPlayer.stopPlayback();
        this.playingMelodyIndex = -1;
        this.ui.setMelodyPlayState(false);
        this.wavPlayer.stop();
        this.playbackMode = null;
        this.ui.setBufferedAudioState(this.rollingAudio.hasAudio(), false);
        this.ui.setPlayRecordAudioState(Boolean(this.recordAudioBlob), false);
    }

    async toggleBufferedAudioPlayback() {
        if (this.playbackMode === 'buffer') {
            this.stopAllPlayback();
            return;
        }
        const wavBlob = this.rollingAudio.exportWavBlob(30);
        if (!wavBlob) return;

        this.stopAllPlayback();
        this.playbackMode = 'buffer';
        this.ui.setBufferedAudioState(true, true);
        try {
            await this.wavPlayer.playBlob(wavBlob, () => {
                this.playbackMode = null;
                this.ui.setBufferedAudioState(this.rollingAudio.hasAudio(), false);
            });
        } catch (err) {
            this.stopAllPlayback();
            alert('Audio-Wiedergabe fehlgeschlagen: ' + err.message);
        }
    }

    async toggleAudioRecording() {
        if (!this.audioRecorder.isRecording) {
            if (this.feedbackRecorder.isRecording) this.stopFeedbackRecording();
            if (!this.audioEngine.isRunning) {
                await this.toggleAudio('');
            }
            if (!this.audioEngine.isRunning || !this.audioEngine.audioCtx || !this.audioEngine.inputMerger) {
                return;
            }
            this.audioRecorder.start(this.audioEngine.audioCtx, this.audioEngine.inputMerger);
            this.ui.setAudioRecordState(true, '🔴 WAV-Aufnahme läuft...', null);
        } else {
            this.stopAudioRecording();
        }
    }

    stopAudioRecording() {
        const result = this.audioRecorder.stop();
        if (result) {
            this.ui.setAudioRecordState(false, null, result.url);
        } else {
            this.ui.setAudioRecordState(false, 'Keine Audiodaten aufgezeichnet', null);
        }
    }

    collectRecordingContextMeta() {
        const micMode = document.getElementById('selectMicMode')?.value || 'acoustic';
        const refFreq = Number(document.getElementById('selectRefFreq')?.value) || 442;
        const exSelect = document.getElementById('selectExercise');
        const exercise = exSelect && exSelect.selectedIndex >= 0 ? exSelect.options[exSelect.selectedIndex].textContent : '';
        return {
            micProfile: micMode,
            refFreq,
            mode: this.mode,
            exercise
        };
    }

    async uploadAudioRecording(note) {
        this.ui.setAudioRecordUploadBusy(true, '⏳ Sende WAV an PC-Server...');
        try {
            const res = await this.audioRecorder.uploadToServer(note, this.collectRecordingContextMeta());
            this.ui.setAudioRecordUploadBusy(false, `✅ Auf PC gespeichert: ${res.file}`);
        } catch (err) {
            this.ui.setAudioRecordUploadBusy(false, `❌ ${err.message}`);
        }
    }

    openFeedbackModal() {
        this.ui.setFeedbackUnlocked(Boolean(this.feedbackPassword));
        this.ui.setFeedbackLockStatus('');
        this.ui.setFeedbackSubmitBusy(false, '');
        this.ui.setFeedbackBufferAvailable(this.rollingAudio.hasAudio());
        this.ui.setFeedbackModalOpen(true);
    }

    async unlockFeedback(password) {
        if (!password) {
            this.ui.setFeedbackLockStatus('Bitte Passwort eingeben.');
            return;
        }
        this.ui.setFeedbackLockStatus('⏳ Prüfe Passwort...', true);
        try {
            await this.feedbackService.verifyPassword(password);
            this.feedbackPassword = password;
            sessionStorage.setItem('cello_feedback_pw', password);
            this.ui.setFeedbackLockStatus('', false);
            this.ui.setFeedbackUnlocked(true);
        } catch (err) {
            this.ui.setFeedbackLockStatus(`❌ ${err.message}`, false);
        }
    }

    async toggleFeedbackRecording() {
        if (!this.feedbackRecorder.isRecording) {
            if (this.audioRecorder.isRecording) this.stopAudioRecording();
            this.clearFeedbackAudio();
            if (!this.audioEngine.isRunning) {
                await this.toggleAudio('');
            }
            if (!this.audioEngine.isRunning || !this.audioEngine.audioCtx || !this.audioEngine.inputMerger) {
                return;
            }
            this.feedbackRecorder.start(this.audioEngine.audioCtx, this.audioEngine.inputMerger, 30, (result) => {
                if (result) {
                    this.feedbackAudioBlob = result.blob;
                    this.ui.setFeedbackAudioState(false, null, result.url);
                }
            });
            this.ui.setFeedbackAudioState(true, '🔴 Audio-Aufnahme läuft (max. 30s)...', null);
        } else {
            this.stopFeedbackRecording();
        }
    }

    stopFeedbackRecording() {
        const result = this.feedbackRecorder.stop();
        if (result) {
            this.feedbackAudioBlob = result.blob;
            this.ui.setFeedbackAudioState(false, null, result.url);
        } else {
            this.ui.setFeedbackAudioState(false, 'Keine Audiodaten aufgezeichnet', null);
        }
    }

    useBufferedAudioInFeedback() {
        if (this.feedbackRecorder.isRecording) this.stopFeedbackRecording();
        const blob = this.rollingAudio.exportWavBlob(30);
        if (!blob) return;

        this.clearFeedbackAudio();
        this.feedbackAudioBlob = blob;
        this.feedbackAudioUrl = URL.createObjectURL(blob);
        const durSec = Math.min(30, this.rollingAudio.getDurationSec()).toFixed(1);
        const sizeKb = Math.round(blob.size / 1024);
        this.ui.setFeedbackAudioState(false, `✅ Gepuffertes Audio übernommen (${durSec}s · ${sizeKb} KB)`, this.feedbackAudioUrl);
    }

    clearFeedbackAudio() {
        this.feedbackRecorder.clear();
        if (this.feedbackAudioUrl) {
            URL.revokeObjectURL(this.feedbackAudioUrl);
            this.feedbackAudioUrl = null;
        }
        this.feedbackAudioBlob = null;
        this.ui.setFeedbackAudioState(false, 'Optional: kurzes Audiobeispiel direkt anhängen', null);
    }

    async submitFeedback({ sender, category, message }) {
        if (this.feedbackRecorder.isRecording) {
            this.stopFeedbackRecording();
        }
        if (!message.trim()) {
            this.ui.setFeedbackSubmitBusy(false, 'Bitte zuerst eine Nachricht eingeben.');
            return;
        }

        this.ui.setFeedbackSubmitBusy(true, '⏳ Sende Feedback...');
        try {
            await this.feedbackService.submitFeedback({
                password: this.feedbackPassword,
                sender,
                category,
                message,
                wavBlob: this.feedbackAudioBlob || this.feedbackRecorder.wavBlob,
                meta: this.collectRecordingContextMeta()
            });

            this.clearFeedbackAudio();
            this.ui.setFeedbackSubmitBusy(false, '✅ Vielen Dank! Feedback wurde gesendet.', true);
        } catch (err) {
            if (err.message.toLowerCase().includes('passwort')) {
                this.feedbackPassword = '';
                sessionStorage.removeItem('cello_feedback_pw');
                this.ui.setFeedbackUnlocked(false);
                this.ui.setFeedbackLockStatus(`❌ ${err.message}`);
            }
            this.ui.setFeedbackSubmitBusy(false, `❌ ${err.message}`);
        }
    }

    handleMetronomeBeat(beat) {
        this.ui.updateBeatDots(beat);
        if (!this.isCountingIn || beat < 0) return;

        if (this.countInRemainingBeats > 0) {
            const currentCount = this.countInTotalBeats - this.countInRemainingBeats + 1;
            this.ui.setRecordState(false, `⏳ Einzählen: ${currentCount} / ${this.countInTotalBeats} (${this.countInBpm} BPM)`);
            this.ui.setTargetHint(`⏳ Einzählen: ${currentCount} / ${this.countInTotalBeats}`);
            this.countInRemainingBeats--;
        } else {
            this.isCountingIn = false;
            this.beginActualRecording(this.countInBpm);
        }
    }

    cancelCountIn() {
        if (this.countInDelayTimer) {
            clearTimeout(this.countInDelayTimer);
            this.countInDelayTimer = null;
        }
        if (!this.isCountingIn) return;
        this.isCountingIn = false;
        this.countInRemainingBeats = 0;
        if (this.metronome.isRunning) {
            this.metronome.stop();
            this.ui.setMetronomeButtonState(false);
        }
        this.ui.setRecordState(false, 'Einzählen abgebrochen');
        this.updateEngineContext();
    }

    toggleMetronome(bpm, beats) {
        if (!this.metronome.isRunning) {
            this.metronome.setBpm(bpm);
            this.metronome.setBeatsPerBar(beats);
            this.metronome.start(this.audioEngine.audioCtx);
            this.metronomeLastSoundMs = performance.now();
            this.hasHeardSoundSinceMetronome = false;
            this.renderVisuals();
            return true;
        }
        this.isCountingIn = false;
        this.metronome.stop();
        this.renderVisuals();
        return false;
    }

    handleClapToggleMetronome() {
        if (this.isCountingIn || this.countInDelayTimer) {
            this.cancelCountIn();
            return;
        }
        if (this.recorder.isRecording) {
            this.stopRecordingSession(`⏹ Aufnahme per Doppel-Klatsch gestoppt (${this.recorder.recordedNotes.length} Noten)`);
            this.ui.setTargetHint('👏 Doppel-Klatsch: Aufnahme & Metronom gestoppt');
            return;
        }
        const bpm = Number(document.getElementById('inputBpm')?.value) || this.metronome.bpm || 80;
        const beats = Number(document.getElementById('selectTimeSig')?.value) || 4;
        const running = this.toggleMetronome(bpm, beats);
        this.ui.setMetronomeButtonState(running);
        this.ui.setTargetHint(running ? `👏 Doppel-Klatsch: Metronom gestartet (${bpm} BPM)` : '👏 Doppel-Klatsch: Metronom gestoppt');
    }

    handleClapQuadStart(intervals) {
        if (this.mode !== 'record' || this.recorder.isRecording || this.isCountingIn || this.countInDelayTimer) return;

        let bpm = Number(document.getElementById('inputBpm')?.value) || this.metronome.bpm || 80;
        if (this.tempoMode === 'tap' && intervals.length === 3) {
            const minGap = Math.min(...intervals);
            const maxGap = Math.max(...intervals);
            if (minGap >= 240 && maxGap <= 1850 && (maxGap / minGap) <= 1.65) {
                const avgMs = (intervals[0] + intervals[1] + intervals[2]) / 3;
                bpm = Math.max(30, Math.min(240, Math.round(60000 / avgMs)));
                this.metronome.setBpm(bpm);
                this.ui.setBpmValue(bpm);
            }
        }

        // Kurzer Bestätigungs-Piep, kurz darauf startet das 1-Takt-Einzählen
        this.audioEngine.playClapConfirmBeep();
        this.ui.setRecordState(false, `🔔 4× Klatschen (${bpm} BPM) – gleich wird eingezählt...`);
        this.ui.setTargetHint(`🔔 Tempo ${bpm} BPM – Einzählen folgt`);

        this.countInDelayTimer = setTimeout(() => {
            this.countInDelayTimer = null;
            this.startRecordingWithCountIn(bpm);
        }, 550);
    }

    handleClapTapTempo(newBpm) {
        if (this.isCountingIn || this.countInDelayTimer || this.tempoMode !== 'tap') return;
        const beats = Number(document.getElementById('selectTimeSig')?.value) || 4;
        this.metronome.setBpm(newBpm);
        this.ui.setBpmValue(newBpm);
        if (!this.metronome.isRunning) {
            this.toggleMetronome(newBpm, beats);
            this.ui.setMetronomeButtonState(true);
        } else {
            this.metronomeLastSoundMs = performance.now();
        }
        this.ui.setTargetHint(`👏 Tap-Tempo erkannt: ${newBpm} BPM`);
    }

    checkMetronomeSilenceAutoStop(nowMs) {
        if (!this.metronome.isRunning || this.isCountingIn) return;
        const beatsPerBar = Number(document.getElementById('selectTimeSig')?.value) || 4;
        const barMs = beatsPerBar * (60000 / this.metronome.bpm);
        const timeoutMs = this.hasHeardSoundSinceMetronome ? barMs * 2 : barMs * 4;

        if ((nowMs - this.metronomeLastSoundMs) < timeoutMs) return;

        if (this.recorder.isRecording) {
            this.stopRecordingSession(`⏹ Aufnahme nach 2 Takten Stille gestoppt (${this.recorder.recordedNotes.length} Noten)`);
        } else {
            if (this.mode === 'position') {
                this.liveHistory.finalizeActive(this.metronome.getCurrentTime(), nowMs);
            }
            this.metronome.stop();
            this.ui.setMetronomeButtonState(false);
        }
        this.ui.setTargetHint('⏸ Metronom & Aufnahme nach Stille automatisch angehalten');
    }

    stopRecordingSession(statusText = null) {
        if (this.recorder.isRecording) {
            this.recorder.stop(this.metronome.getCurrentTime());
        }
        this.stopSessionAudioRecording();
        if (this.metronome.isRunning) {
            this.isCountingIn = false;
            this.metronome.stop();
            this.ui.setMetronomeButtonState(false);
        }
        if (statusText !== null) {
            this.ui.setRecordState(false, statusText);
        }
        this.renderVisuals();
    }

    stopSessionAudioRecording() {
        if (!this.recordAudioRecorder.isRecording) return;
        const res = this.recordAudioRecorder.stop();
        if (res && res.blob) {
            this.recordAudioBlob = res.blob;
        }
        this.ui.setPlayRecordAudioState(Boolean(this.recordAudioBlob), false);
    }

    beginActualRecording(bpm) {
        this.recordAudioBlob = null;
        this.ui.setPlayRecordAudioState(false, false);
        if (this.audioEngine.audioCtx && this.audioEngine.inputMerger) {
            this.recordAudioRecorder.start(this.audioEngine.audioCtx, this.audioEngine.inputMerger);
        }
        this.recorder.start(bpm);
        this.metronomeLastSoundMs = performance.now();
        this.hasHeardSoundSinceMetronome = false;
        this.ui.setRecordState(true, '🔴 Aufnahme läuft (MIDI + Audio)...');
        this.updateEngineContext();
    }

    async startRecordingWithCountIn(bpm) {
        if (this.recorder.isRecording || this.isCountingIn) return;
        this.stopAllPlayback();
        if (!this.audioEngine.isRunning) await this.toggleAudio('');
        if (!this.audioEngine.isRunning) return;

        const beats = Number(document.getElementById('selectTimeSig')?.value) || 4;
        if (this.metronome.isRunning) {
            this.metronome.stop();
        }
        this.isCountingIn = true;
        this.countInTotalBeats = beats;
        this.countInRemainingBeats = beats;
        this.countInBpm = bpm || Number(document.getElementById('inputBpm')?.value) || 80;

        this.toggleMetronome(this.countInBpm, beats);
        this.ui.setMetronomeButtonState(true);
        this.ui.setRecordState(false, `⏳ Einzählen startet (${this.countInBpm} BPM)...`);
    }

    async toggleRecord(bpm) {
        if (this.isCountingIn || this.countInDelayTimer) {
            this.cancelCountIn();
            return;
        }
        if (!this.recorder.isRecording) {
            this.stopAllPlayback();
            if (!this.audioEngine.isRunning) await this.toggleAudio('');
            if (!this.metronome.isRunning) {
                this.toggleMetronome(bpm, Number(document.getElementById('selectTimeSig').value));
                this.ui.setMetronomeButtonState(true);
            }
            this.beginActualRecording(bpm);
        } else {
            this.stopRecordingSession(`Aufnahme gestoppt (${this.recorder.recordedNotes.length} Noten)`);
        }
    }

    togglePlayRecord(bpm) {
        if (this.recorder.isRecording) return;

        if (!this.recorder.isPlaying) {
            this.stopAllPlayback();
            const instrument = document.getElementById('selectMidiInstrument')?.value || 'cello';
            this.ui.setPlayRecordState(true);
            this.recorder.play(
                bpm,
                this.audioEngine.referenceA4,
                (idx) => {
                    this.playingRecordIndex = idx;
                    this.renderVisuals();
                },
                () => {
                    this.playingRecordIndex = -1;
                    this.ui.setPlayRecordState(false);
                    this.renderVisuals();
                },
                instrument
            );
        } else {
            this.stopAllPlayback();
            this.renderVisuals();
        }
    }

    async togglePlayRecordAudio() {
        if (this.recorder.isRecording) return;
        if (this.playbackMode === 'record') {
            this.stopAllPlayback();
            return;
        }
        if (!this.recordAudioBlob) {
            alert('Noch kein aufgenommenes Audio vorhanden.');
            return;
        }
        this.stopAllPlayback();
        this.playbackMode = 'record';
        this.ui.setPlayRecordAudioState(true, true);
        try {
            await this.wavPlayer.playBlob(this.recordAudioBlob, () => {
                this.playbackMode = null;
                this.ui.setPlayRecordAudioState(Boolean(this.recordAudioBlob), false);
            });
        } catch (err) {
            this.stopAllPlayback();
            alert('Audio-Wiedergabe fehlgeschlagen: ' + err.message);
        }
    }
    async saveRecordToLibrary() {
        if (this.recorder.isRecording) {
            this.stopRecordingSession('Aufnahme gestoppt');
        }
        if (this.recorder.recordedNotes.length === 0) {
            alert('Bitte zuerst ein paar Noten aufnehmen.');
            return;
        }

        const title = prompt('Name für die Aufzeichnung (erscheint im Melodie-Modus):', 'Meine Übung 1');
        if (!title) return;

        try {
            await this.recorder.saveToAppLibrary(title, {
                pos: this.fretUI.currentPosition,
                minFret: this.fretUI.minFret,
                maxFret: this.fretUI.maxFret
            });

            const manifest = await this.midiHandler.loadManifest();
            this.ui.populateExercises(manifest);
            this.ui.setRecordState(false, `✅ "${title}" unter Aufzeichnungen gespeichert!`);
        } catch (err) {
            alert(err.message);
        }
    }

    async loadManifestEntry(entry) {
        this.stopAllPlayback();
        const parsed = await this.midiHandler.loadMidiFromUrl(entry.path);
        this.currentNotes = parsed.notes;
        this.currentMelodyNoteObjects = parsed.noteObjects || parsed.notes.map(m => ({ midi: m, durationBeats: 1 }));
        this.resetPlayState();
        this.fretUI.setPositionContext(entry.pos || 1, entry.minFret || 1, entry.maxFret || 6);

        if (this.mode !== 'record') {
            this.setMode(entry.mode || 'position');
        } else {
            this.updateEngineContext();
            this.renderVisuals();
        }
    }

    async handleMidiUpload(file) {
        try {
            this.stopAllPlayback();
            const parsed = await this.midiHandler.parseMidiFile(file);
            this.currentNotes = parsed.notes;
            this.currentMelodyNoteObjects = parsed.noteObjects || parsed.notes.map(m => ({ midi: m, durationBeats: 1 }));
            this.resetPlayState();
            this.updateEngineContext();
            this.renderVisuals();
        } catch (err) {
            alert('Fehler beim Lesen der MIDI-Datei: ' + err.message);
        }
    }

    togglePlayMelody(bpm) {
        if (!this.melodyPlayer.isPlaying) {
            if (!this.currentMelodyNoteObjects || this.currentMelodyNoteObjects.length === 0) return;
            this.stopAllPlayback();
            const instrument = document.getElementById('selectMelodyInstrument')?.value || 'cello';
            const playBpm = bpm || Number(document.getElementById('inputBpm')?.value) || 80;
            this.melodyPlayer.loadFromNotes(this.currentMelodyNoteObjects, playBpm);
            this.ui.setMelodyPlayState(true);
            this.melodyPlayer.play(
                playBpm,
                this.audioEngine.referenceA4,
                (idx) => {
                    this.playingMelodyIndex = idx;
                    this.renderVisuals();
                },
                () => {
                    this.playingMelodyIndex = -1;
                    this.ui.setMelodyPlayState(false);
                    this.renderVisuals();
                },
                instrument
            );
        } else {
            this.stopAllPlayback();
            this.renderVisuals();
        }
    }

    restartMelody() {
        this.stopAllPlayback();
        this.resetPlayState();
        this.updateEngineContext();
        this.renderVisuals();
    }

    resetPlayState() {
        this.melodyIndex = 0;
        this.waitingForRetrigger = false;
        this.silenceFrames = 0;
        this.lastCelebratedMidi = null;
    }

    setMode(newMode) {
        if (newMode !== 'record' && (this.isCountingIn || this.countInDelayTimer)) {
            this.cancelCountIn();
        }
        if (newMode !== 'record' && this.recorder.isRecording) {
            this.stopRecordingSession(`Aufnahme gestoppt (${this.recorder.recordedNotes.length} Noten)`);
        }
        this.mode = newMode;
        this.resetPlayState();
        this.ui.updateModeLayout(newMode);
        this.ui.setHistoryViewState(newMode, this.showLiveHistory, this.historyRows);
        this.updateEngineContext();
        this.renderVisuals();
    }

    toggleHistoryView() {
        this.showLiveHistory = !this.showLiveHistory;
        this.ui.setHistoryViewState(this.mode, this.showLiveHistory, this.historyRows);
        this.renderVisuals();
    }

    setHistoryRows(rows) {
        this.historyRows = (rows === 4) ? 4 : 1;
        this.ui.setHistoryViewState(this.mode, this.showLiveHistory, this.historyRows);
        this.renderVisuals();
    }

    async transferHistoryToRecorder(saveDirectly = false) {
        const historyNotes = this.liveHistory.getNotesForRows(
            this.historyRows,
            this.metronome.getCurrentTime()
        );
        if (historyNotes.length === 0) {
            alert('Noch keine gespielten Töne im Verlauf zum Übernehmen vorhanden.');
            return;
        }
        this.recorder.loadFromNotes(historyNotes, this.metronome.bpm);
        const bufferedBlob = this.rollingAudio.exportWavBlob(30);
        if (bufferedBlob) {
            this.recordAudioBlob = bufferedBlob;
        }
        this.playingRecordIndex = -1;
        this.setMode('record');
        this.ui.setPlayRecordState(false);
        this.ui.setPlayRecordAudioState(Boolean(this.recordAudioBlob), false);
        this.ui.setRecordState(false, `✅ ${historyNotes.length} Noten aus Verlauf übernommen (${this.metronome.bpm} BPM)`);
        this.renderVisuals();

        if (saveDirectly) {
            await this.saveRecordToLibrary();
        }
    }

    triggerHitFeedback(midi) {
        this.hitMidi = midi;
        this.hitAnimUntil = performance.now() + 350;
        if (this.beepEnabled) this.audioEngine.playSuccessBeep();
    }

    updateEngineContext() {
        const targetMidi = (this.mode === 'melody') ? this.currentNotes[this.melodyIndex] : null;
        const filterMode = (this.mode === 'melody') ? 'melody' : 'position';
        this.audioEngine.setFilterContext(filterMode, this.currentNotes, targetMidi);

        if (this.mode === 'melody' && targetMidi !== undefined) {
            const f = this.fretUI.getFingering(targetMidi);
            const fingerText = f ? ` | Saite ${this.fretUI.strings[f.stringIndex].name}, Finger ${f.finger}` : '';
            const retriggerText = this.waitingForRetrigger ? '  ↻ (Neu ansetzen)' : '';
            const nextMidi = this.currentNotes.length > 1
                ? this.currentNotes[(this.melodyIndex + 1) % this.currentNotes.length]
                : null;
            const nextText = nextMidi !== null ? ` · Danach: ${this.midiHandler.midiToNoteName(nextMidi)}` : '';
            this.ui.setTargetHint(`Ziel: ${this.midiHandler.midiToNoteName(targetMidi)}${fingerText}${retriggerText}`);
            this.ui.setMelodyStatus(`Note ${this.melodyIndex + 1} / ${this.currentNotes.length}${nextText}`);
        } else {
            this.ui.setTargetHint(`Lagen-Filter: ${Array.from(new Set(this.currentNotes)).length} Töne aktiv`);
        }
    }

    handlePitchResult(result) {
        const nowMs = performance.now();
        if (!result) {
            this.holdFrames = 0;
            this.lastCelebratedMidi = null;
            this.lastStableMidi = null;

            if (this.mode === 'record' && this.recorder.isRecording) {
                this.recorder.processNote(null, this.metronome.getCurrentTime());
            } else if (this.mode === 'position') {
                this.liveHistory.processSample(
                    null,
                    0,
                    nowMs,
                    this.metronome.getCurrentTime(),
                    this.metronome.isRunning,
                    this.metronome.bpm
                );
            }
            if (this.mode === 'melody' && this.waitingForRetrigger && ++this.silenceFrames >= this.requiredSilenceFrames) {
                this.waitingForRetrigger = false;
                this.silenceFrames = 0;
                this.updateEngineContext();
            }

            this.checkMetronomeSilenceAutoStop(nowMs);
            this.ui.updateTunerDisplay('--', 0, 'silent');
            this.renderVisuals(null, 0);
            return;
        }

        const { midi, cents } = result;
        const noteStr = this.midiHandler.midiToNoteName(midi);
        const isGood = Math.abs(cents) <= 12;

        if (this.metronome.isRunning) {
            this.metronomeLastSoundMs = nowMs;
            this.hasHeardSoundSinceMetronome = true;
        }

        if (this.mode === 'melody' && this.waitingForRetrigger) {
            if (!isGood && ++this.silenceFrames >= this.requiredSilenceFrames) {
                this.waitingForRetrigger = false;
                this.silenceFrames = 0;
                this.updateEngineContext();
            } else if (isGood) {
                this.silenceFrames = 0;
            }
            this.ui.updateTunerDisplay(noteStr, cents, 'retrigger');
            this.renderVisuals(midi, cents);
            return;
        }

        this.ui.updateTunerDisplay(noteStr, cents, 'normal');

        if (this.lastStableMidi === midi) {
            this.holdFrames++;
        } else {
            this.lastStableMidi = midi;
            this.holdFrames = 1;
        }

        if (this.holdFrames >= this.requiredHoldFrames) {
            if (this.mode === 'record' && this.recorder.isRecording) {
                this.recorder.processNote(midi, this.metronome.getCurrentTime());
                this.ui.setRecordState(true, `🔴 Aufnahme läuft (${this.recorder.recordedNotes.length + (this.recorder.activeNote ? 1 : 0)} Noten)`);
            } else if (this.mode === 'melody' && isGood) {
                this.holdFrames = 0;
                const finishedMidi = this.currentNotes[this.melodyIndex];
                this.triggerHitFeedback(finishedMidi);
                this.melodyIndex = (this.melodyIndex + 1) % this.currentNotes.length;
                if (this.currentNotes[this.melodyIndex] === finishedMidi) {
                    this.waitingForRetrigger = true;
                    this.silenceFrames = 0;
                }
                this.updateEngineContext();
            } else if (this.mode === 'position') {
                this.liveHistory.processSample(
                    midi,
                    cents,
                    performance.now(),
                    this.metronome.getCurrentTime(),
                    this.metronome.isRunning,
                    this.metronome.bpm
                );
                if (isGood && this.lastCelebratedMidi !== midi) {
                    this.lastCelebratedMidi = midi;
                    this.triggerHitFeedback(midi);
                }
            }
        }

        this.renderVisuals(midi, cents);
    }

    renderVisuals(detectedMidi = null, cents = 0) {
        const hitProgress = Math.max(0, this.hitAnimUntil - performance.now()) / 350;
        const targetMidi = (this.mode === 'melody')
            ? (this.playingMelodyIndex >= 0 ? this.currentNotes[this.playingMelodyIndex] : this.currentNotes[this.melodyIndex])
            : null;
        const nextTargetMidi = (this.mode === 'melody' && this.playingMelodyIndex < 0 && this.currentNotes.length > 1)
            ? this.currentNotes[(this.melodyIndex + 1) % this.currentNotes.length]
            : null;
        const splitActive = (this.mode === 'position' && this.showLiveHistory);
        const visibleFrets = splitActive ? Math.min(12, Math.max(7, this.fretUI.maxFret + 1)) : 12;

        this.fretUI.drawFretboard({
            allowedPool: this.currentNotes,
            targetMidi,
            nextTargetMidi,
            detectedMidi,
            cents,
            hitMidi: hitProgress > 0 ? this.hitMidi : null,
            hitProgress,
            visibleFrets
        });

        if (splitActive) {
            const historyNotes = this.liveHistory.getNotesForRows(
                this.historyRows,
                this.metronome.getCurrentTime()
            );
            const beatsPerBar = Number(document.getElementById('selectTimeSig').value) || 4;
            this.fretUI.drawLiveHistorySheet(historyNotes, this.historyRows, this.metronome.isRunning, beatsPerBar);
            const panel = document.getElementById('liveHistoryPanel');
            if (panel && this.historyRows === 4) {
                panel.scrollTop = panel.scrollHeight;
            }
        } else if (this.mode === 'melody') {
            this.fretUI.drawMelodySheet(this.currentNotes, this.melodyIndex, hitProgress, this.playingMelodyIndex);
        } else if (this.mode === 'record') {
            const notesWithDur = this.recorder.getNotesWithDurations(this.metronome.getCurrentTime());
            const beatsPerBar = Number(document.getElementById('selectTimeSig').value) || 4;
            this.fretUI.drawRecordedSheet(notesWithDur, beatsPerBar, this.playingRecordIndex);
            const container = document.getElementById('sheetContainer');
            if (container && this.recorder.isRecording) {
                container.scrollTop = container.scrollHeight;
            }
        }
    }
}

window.addEventListener('DOMContentLoaded', () => new CelloApp());

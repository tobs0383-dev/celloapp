import { CelloAudioEngine, ClapDetector } from './audioEngine.js';
import { MidiHandler } from './midihandler.js';
import { FretboardUI } from './fretboardUI.js';
import { Metronome } from './metronome.js';
import { MidiRecorder, LiveNoteHistory, cleanupNoteSequence } from './midiRecorder.js';
import { RawAudioRecorder, RollingAudioBuffer, WavPlayer } from './audioRecorder.js';
import { FeedbackService } from './feedbackService.js';
import { UIController } from './uicontroller.js';
import { APP_VERSION, VersionChecker } from './versionChecker.js';
import { ProfileStore } from './profileStore.js';
import { PitchHistoryCanvas } from './pitchCurve.js';
import { MODE_TUTORIALS, getBeginnerGuideText, pickTutorialExamples } from './tutorials.js';

class CelloApp {
    constructor() {
        this.midiHandler = new MidiHandler();
        this.fretUI = new FretboardUI(
            document.getElementById('fretboardCanvas'),
            document.getElementById('sheetCanvas'),
            this.midiHandler,
            document.getElementById('liveHistoryCanvas'),
            document.getElementById('editorCanvas')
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
            (buf, audioTimeSec) => {
                if (!this.isClapSuppressed()) {
                    this.clapDetector.processBuffer(buf, performance.now(), audioTimeSec);
                }
            }
        );
        this.recorder = new MidiRecorder();
        this.melodyPlayer = new MidiRecorder();
        this.editorRecorder = new MidiRecorder();
        this.editorPlayer = new MidiRecorder();
        this.editorNotes = new Array();
        this.editorBpm = 80;
        this.editorTitle = 'Meine Aufnahme';
        this.selectedEditorIndex = -1;
        this.playingEditorIndex = -1;
        this.editorDrag = null;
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
        this.melodyViewMode = 'cello'; // 'cello' | 'guitar' | 'piano'
        this.currentExerciseKey = '';
        this.melodyLoopEnabled = false;
        this.melodyLoopStart = 1;
        this.melodyLoopEnd = 8;
        this.melodyTempoTrainer = false;
        this.melodyOctaveMatch = false;
        this.tunerTunedStrings = {};
        this.vibratoSmoothing = false;
        this.profileStore = new ProfileStore();
        this.pitchCurve = new PitchHistoryCanvas(document.getElementById('pitchCurveCanvas'));
        this.currentExerciseMeta = null;
        this.progressFilterDiff = 'all';
        this.progressSearchQuery = '';
        this.pendingTutorialMode = null;
        this.currentNotes = new Array();
        this.melodyIndex = 0;
        this.currentNoteSamples = new Array();
        this.melodyRunResults = new Array();
        this.melodyRunFinished = false;
        this.melodySilenceEvalActive = false;
        this.melodySilenceFrames = 0;
        this.melodySilenceEnteredMs = 0;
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
            onChangeNoiseGate: (scale) => {
                this.audioEngine.setNoiseGate(scale);
                this.ui.setSilenceCalibrationState(false, null);
            },
            onCalibrateSilence: () => this.calibrateSilenceThreshold(),
            onToggleVibratoSmooth: () => {
                this.vibratoSmoothing = !this.vibratoSmoothing;
                this.audioEngine.setVibratoSmoothing(this.vibratoSmoothing);
                return this.vibratoSmoothing;
            },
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
            onCleanupRecord: () => this.cleanupRecordedNotes(),
            onSaveRecordToLibrary: () => this.saveRecordToLibrary(),
            onDownloadRecord: () => this.recorder.downloadMidi('cello_aufnahme.mid'),
            onTogglePlayMelody: (bpm) => this.togglePlayMelody(bpm),
            onRestartMelody: () => this.restartMelody(),
            onChangeMelodyView: (viewMode) => this.setMelodyViewMode(viewMode),
            onPlayMelodyTargetTone: () => {
                const target = this.currentNotes[this.melodyIndex];
                if (target !== undefined) this.audioEngine.playReferenceTone(target, 0.9);
            },
            onToggleMelodyLoop: () => this.toggleMelodyLoop(),
            onChangeMelodyLoopRange: (startVal, endVal) => this.setMelodyLoopRange(startVal, endVal),
            onToggleTempoTrainer: () => this.toggleMelodyTempoTrainer(),
            onToggleOctaveMatch: () => this.toggleMelodyOctaveMatch(),
            onPlayReferenceString: (midi) => this.audioEngine.playReferenceTone(midi, 1.0),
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
            onChangeRefFreq: (freq) => {
                this.audioEngine.setReferenceFrequency(freq);
                if (this.mode === 'tuner') {
                    this.ui.updateTunerStringsPanel({ refFreq: freq, tunedMap: this.tunerTunedStrings });
                }
            },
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
            onCleanupHistory: () => this.cleanupLiveHistory(),
            onCheckVersion: () => this.versionChecker.checkForUpdates(),
            onApplyUpdate: () => this.versionChecker.applyUpdate(),
            onOpenChangelog: () => this.openChangelogModal(),
            onTogglePlayEditor: (bpm) => this.togglePlayEditor(bpm),
            onToggleEditorRecord: (bpm) => this.toggleEditorRecord(bpm),
            onLoadEditorEntry: (idx) => this.loadEditorManifestEntry(idx),
            onEditorAdjustPitch: (delta) => this.adjustSelectedEditorPitch(delta),
            onEditorMoveNote: (dir) => this.moveSelectedEditorNote(dir),
            onEditorCycleDuration: () => this.cycleSelectedEditorDuration(),
            onEditorDeleteSelected: () => this.deleteEditorNote(this.selectedEditorIndex),
            onEditorCleanup: () => this.cleanupEditorNotes(),
            onEditorClear: () => this.clearEditorNotes(),
            onEditorSaveLibrary: () => this.saveEditorToLibrary(),
            onEditorDownloadMidi: () => this.downloadEditorMidi(),
            onEditorExportPng: () => this.exportEditorPng(),
            onOpenProfileModal: () => this.openProfileModal(true),
            onCloseProfileModal: () => {
                if (this.profileStore.hasActiveProfile()) {
                    this.ui.setModalOpen('profileModal', false);
                }
            },
            onCreateProfile: (name) => this.selectOrCreateProfile(name),
            onContinueGuestProfile: () => this.selectOrCreateProfile('Gast'),
            onOpenModeTutorial: () => this.openTutorialForMode(this.mode),
            onFinishTutorial: (markSeen) => this.closeTutorialModal(markSeen),
            onClearPitchCurve: () => {
                this.pitchCurve.clear();
                this.pitchCurve.draw((m) => this.midiHandler.midiToNoteName(m));
            },
            onResetTutorials: () => {
                this.profileStore.resetTutorials();
                this.openTutorialForMode(this.mode);
            },
            onChangeProgressFilter: (diff, query) => {
                this.progressFilterDiff = diff || 'all';
                this.progressSearchQuery = query || '';
                this.refreshProgressView();
            }
        });

        this.bindEditorInteractionEvents();
        this.setupAudioLifecycleGuards();
        this.init();
    }

    setupAudioLifecycleGuards() {
        const resumeAll = () => this.ensureAllAudioResumed();
        document.addEventListener('pointerdown', resumeAll, { passive: true });
        document.addEventListener('touchstart', resumeAll, { passive: true });
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                resumeAll();
                if (this.audioEngine.isRunning && !this.audioEngine.isStreamHealthy()) {
                    this.audioEngine.stop();
                    this.rollingAudio.detach();
                    this.ui.setAudioButtonState(false);
                    this.ui.resetDisplay();
                    this.ui.setTargetHint('Mikrofon nach Hintergrundpause getrennt – bitte neu starten');
                }
            }
        });
    }

    ensureAllAudioResumed() {
        this.audioEngine.ensureResumed();
        const contexts = Array.of(
            this.metronome?.audioCtx,
            this.recorder?.playAudioCtx,
            this.melodyPlayer?.playAudioCtx,
            this.editorPlayer?.playAudioCtx,
            this.wavPlayer?.audioCtx
        );
        for (const ctx of contexts) {
            if (ctx && ctx.state === 'suspended') {
                ctx.resume().catch(() => {});
            }
        }
    }

    async calibrateSilenceThreshold() {
        if (!this.audioEngine.isRunning) {
            await this.toggleAudio('');
        }
        if (!this.audioEngine.isRunning) {
            this.ui.setSilenceCalibrationState(false, '❌ Mikrofon nicht aktiv');
            return;
        }
        this.ui.setSilenceCalibrationState(true, '🤫 Bitte 2 Sekunden ruhig bleiben …');
        const res = await this.audioEngine.calibrateNoiseFloor(2000);
        this.ui.setSilenceCalibrationState(false, `✅ Kalibriert (Schwelle: ${res.threshold.toFixed(4)})`, '1.0');
    }

    async init() {
        this.ui.setVersionInfo(APP_VERSION, 'Prüfe Version …', 'checking');
        this.versionChecker.start();
        this.syncClapSuppression();
        this.syncProfileUI();
        try {
            const manifest = await this.midiHandler.loadManifest();
            this.ui.populateExercises(manifest);
            if (manifest.length > 0) await this.loadManifestEntry(manifest[0]);
        } catch (err) {
            alert('Hinweis: Bitte zuerst "python generate_midis.py" im Projektordner ausführen.');
        }
        this.refreshProgressView();
        this.updateBeginnerGuide();
        if (!this.profileStore.hasActiveProfile()) {
            this.openProfileModal(false);
        } else {
            this.maybeShowTutorialForMode(this.mode);
        }
    }

    syncProfileUI() {
        const prof = this.profileStore.getActiveProfile();
        this.ui.setActiveProfileBadge(prof ? prof.name : 'Profil');
        this.ui.setMelodyFeedbackTrend(this.loadMelodyProgress(this.currentExerciseKey));
        this.refreshProgressView();
    }

    openProfileModal(allowClose = true) {
        const profiles = this.profileStore.listProfiles();
        const active = this.profileStore.getActiveProfile();
        this.ui.renderProfileModal(
            profiles,
            active ? active.id : null,
            allowClose,
            (id) => {
                this.profileStore.selectProfile(id);
                this.ui.setModalOpen('profileModal', false);
                this.syncProfileUI();
                this.maybeShowTutorialForMode(this.mode);
            },
            (id, name) => {
                if (confirm(`Profil "${name}" und seine lokalen Fortschritte wirklich löschen?`)) {
                    this.profileStore.deleteProfile(id);
                    this.openProfileModal(this.profileStore.hasActiveProfile());
                    this.syncProfileUI();
                }
            }
        );
        this.ui.setModalOpen('profileModal', true);
    }

    selectOrCreateProfile(rawName) {
        this.profileStore.createOrSelectProfile(rawName);
        this.ui.setModalOpen('profileModal', false);
        this.syncProfileUI();
        this.maybeShowTutorialForMode(this.mode);
    }

    maybeShowTutorialForMode(mode) {
        if (!this.profileStore.hasActiveProfile()) return;
        if (!this.profileStore.isTutorialSeen(mode)) {
            this.openTutorialForMode(mode);
        }
    }

    openTutorialForMode(mode) {
        const tutorial = MODE_TUTORIALS[mode] || MODE_TUTORIALS.position;
        this.pendingTutorialMode = mode;
        const examples = pickTutorialExamples(mode, this.midiHandler.manifest);
        this.ui.renderTutorialModal({
            tutorial,
            examples,
            onSelectExample: (ex) => this.runTutorialExample(ex)
        });
    }

    closeTutorialModal(markSeen = true) {
        this.ui.setModalOpen('tutorialModal', false);
        if (markSeen && this.pendingTutorialMode) {
            this.profileStore.markTutorialSeen(this.pendingTutorialMode);
        }
        this.pendingTutorialMode = null;
    }

    async runTutorialExample(ex) {
        this.closeTutorialModal(true);
        if (!ex) return;
        if (ex.type === 'tone' && ex.midi) {
            this.audioEngine.playReferenceTone(ex.midi, 1.0);
            return;
        }
        const manifest = this.midiHandler.manifest || new Array();
        const idx = manifest.findIndex(m => m.path === ex.path);
        const entry = idx >= 0 ? manifest[idx] : null;
        if (!entry) return;
        const sel = document.getElementById('selectExercise');
        if (sel) sel.value = String(idx);
        if (ex.type === 'editor') {
            this.setMode('editor');
            await this.loadEditorManifestEntry(idx);
        } else {
            await this.loadManifestEntry(entry);
        }
    }

    updateBeginnerGuide() {
        const targetMidi = (this.mode === 'melody' && !this.melodyRunFinished)
            ? this.currentNotes[this.melodyIndex]
            : null;
        const melodyTarget = targetMidi !== null && targetMidi !== undefined
            ? this.midiHandler.midiToNoteName(targetMidi)
            : null;
        const text = getBeginnerGuideText(this.mode, {
            isMicRunning: this.audioEngine.isRunning,
            isRecording: this.recorder.isRecording || this.editorRecorder.isRecording,
            melodyTarget
        });
        this.ui.setBeginnerGuideText(text);
    }

    refreshProgressView() {
        const prof = this.profileStore.getActiveProfile();
        const summary = this.profileStore.getSummary(this.midiHandler.manifest || new Array());
        this.ui.renderProgressView({
            profileName: prof ? prof.name : 'Gast',
            summary,
            filterDiff: this.progressFilterDiff,
            searchQuery: this.progressSearchQuery,
            onPlaySong: async (entry) => {
                if (!entry) return;
                const idx = (this.midiHandler.manifest || new Array()).findIndex(m => m.path === entry.path);
                const sel = document.getElementById('selectExercise');
                if (sel && idx >= 0) sel.value = String(idx);
                await this.loadManifestEntry(entry);
                this.setMode('melody');
            }
        });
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
                this.updateBeginnerGuide();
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
            this.updateBeginnerGuide();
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
        this.editorPlayer.stopPlayback();
        this.playingEditorIndex = -1;
        this.ui.setEditorPlayState(false);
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
            this.syncClapSuppression();
            this.ui.setAudioRecordState(true, '🔴 WAV-Aufnahme läuft...', null);
        } else {
            this.stopAudioRecording();
        }
    }

    stopAudioRecording() {
        const result = this.audioRecorder.stop();
        this.syncClapSuppression();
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
                this.syncClapSuppression();
                if (result) {
                    this.feedbackAudioBlob = result.blob;
                    this.ui.setFeedbackAudioState(false, null, result.url);
                }
            });
            this.syncClapSuppression();
            this.ui.setFeedbackAudioState(true, '🔴 Audio-Aufnahme läuft (max. 30s)...', null);
        } else {
            this.stopFeedbackRecording();
        }
    }

    stopFeedbackRecording() {
        const result = this.feedbackRecorder.stop();
        this.syncClapSuppression();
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

    isClapSuppressed() {
        return (
            this.mode === 'melody' ||
            this.recorder.isRecording ||
            this.editorRecorder.isRecording ||
            this.recordAudioRecorder.isRecording ||
            this.audioRecorder.isRecording ||
            this.feedbackRecorder.isRecording
        );
    }

    syncClapSuppression() {
        const suppressed = this.isClapSuppressed();
        if (suppressed) {
            this.clapDetector.reset();
        }
        this.ui.setTempoModeSuppressed(suppressed, this.tempoMode);
    }

    handleClapToggleMetronome() {
        if (this.isClapSuppressed()) return;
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
        if (this.isClapSuppressed() || this.mode !== 'record' || this.recorder.isRecording || this.isCountingIn || this.countInDelayTimer) return;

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
        if (this.isClapSuppressed() || this.isCountingIn || this.countInDelayTimer || this.tempoMode !== 'tap') return;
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
        } else if (this.editorRecorder.isRecording) {
            this.stopEditorRecording('⏹ Aufnahme nach 2 Takten Stille angefügt');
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
        if (this.recorder.recordedNotes.length > 0) {
            this.syncEditorFromRecorder();
        }
        if (statusText !== null) {
            this.ui.setRecordState(false, statusText);
        }
        this.syncClapSuppression();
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
        this.syncClapSuppression();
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
    cleanupRecordedNotes() {
        if (this.recorder.isRecording) return;
        this.stopAllPlayback();
        const res = this.recorder.cleanup(this.metronome.getCurrentTime());
        if (res.beforeCount === 0) {
            this.ui.setRecordState(false, 'Noch keine Noten zum Bereinigen vorhanden');
        } else if (res.removedCount > 0) {
            this.ui.setRecordState(false, `🧹 Bereinigt: ${res.beforeCount} → ${res.afterCount} Noten (${res.removedCount} zusammengefasst)`);
        } else {
            this.ui.setRecordState(false, `✨ Bereits sauber (${res.afterCount} Noten)`);
        }
        this.renderVisuals();
    }

    cleanupLiveHistory() {
        const res = this.liveHistory.cleanup(this.metronome.getCurrentTime(), performance.now());
        if (res.beforeCount === 0) {
            this.ui.setTargetHint('Noch keine Noten im Verlauf zum Bereinigen vorhanden');
        } else if (res.removedCount > 0) {
            this.ui.setTargetHint(`🧹 Verlauf bereinigt: ${res.beforeCount} → ${res.afterCount} Noten (${res.removedCount} zusammengefasst)`);
        } else {
            this.ui.setTargetHint(`✨ Verlauf bereits sauber (${res.afterCount} Noten)`);
        }
        this.renderVisuals();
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
        this.currentExerciseMeta = entry;
        this.currentExerciseKey = entry.path || entry.name || '';
        this.currentNotes = parsed.notes;
        this.currentMelodyNoteObjects = parsed.noteObjects || parsed.notes.map(m => ({ midi: m, durationBeats: 1 }));
        if (entry.mode === 'melody' && parsed.bpm >= 30 && parsed.bpm <= 240) {
            this.metronome.setBpm(parsed.bpm);
            this.ui.setBpmValue(parsed.bpm);
        }
        this.melodyLoopStart = 1;
        this.melodyLoopEnd = Math.max(1, this.currentNotes.length);
        this.syncMelodyTrainerControls();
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
            this.currentExerciseMeta = { name: file.name, category: 'Import', difficulty: 2, difficultyLabel: 'Mittel' };
            this.currentExerciseKey = `upload:${file.name}`;
            this.currentNotes = parsed.notes;
            this.currentMelodyNoteObjects = parsed.noteObjects || parsed.notes.map(m => ({ midi: m, durationBeats: 1 }));
            this.melodyLoopStart = 1;
            this.melodyLoopEnd = Math.max(1, this.currentNotes.length);
            this.syncMelodyTrainerControls();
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

    setMelodyViewMode(viewMode) {
        if (viewMode !== 'cello' && viewMode !== 'guitar' && viewMode !== 'piano') return;
        this.melodyViewMode = viewMode;
        this.melodyOctaveMatch = (viewMode === 'guitar' || viewMode === 'piano');
        this.audioEngine.setOctaveMatch(this.melodyOctaveMatch);
        this.ui.setMelodyViewState(viewMode);
        this.syncMelodyTrainerControls();
        this.updateEngineContext();
        this.renderVisuals();
    }

    getMelodyRangeIndices() {
        const len = this.currentNotes.length;
        if (len === 0) return { start: 0, end: 0 };
        if (!this.melodyLoopEnabled) return { start: 0, end: len - 1 };
        const start = Math.max(0, Math.min(len - 1, (this.melodyLoopStart || 1) - 1));
        const end = Math.max(start, Math.min(len - 1, (this.melodyLoopEnd || len) - 1));
        return { start, end };
    }

    syncMelodyTrainerControls() {
        this.ui.setMelodyTrainerUI({
            loopEnabled: this.melodyLoopEnabled,
            loopStart: this.melodyLoopStart,
            loopEnd: this.melodyLoopEnd,
            maxNotes: Math.max(1, this.currentNotes.length),
            tempoTrainer: this.melodyTempoTrainer,
            octaveMatch: this.melodyOctaveMatch
        });
    }

    toggleMelodyLoop() {
        this.melodyLoopEnabled = !this.melodyLoopEnabled;
        this.syncMelodyTrainerControls();
        this.resetPlayState();
        this.updateEngineContext();
        this.renderVisuals();
    }

    setMelodyLoopRange(startVal, endVal) {
        const maxLen = Math.max(1, this.currentNotes.length);
        const s = Math.max(1, Math.min(maxLen, Math.round(startVal) || 1));
        const e = Math.max(s, Math.min(maxLen, Math.round(endVal) || maxLen));
        this.melodyLoopStart = s;
        this.melodyLoopEnd = e;
        this.syncMelodyTrainerControls();
        if (this.melodyLoopEnabled) {
            this.resetPlayState();
            this.updateEngineContext();
            this.renderVisuals();
        }
    }

    toggleMelodyTempoTrainer() {
        this.melodyTempoTrainer = !this.melodyTempoTrainer;
        this.syncMelodyTrainerControls();
    }

    toggleMelodyOctaveMatch() {
        this.melodyOctaveMatch = !this.melodyOctaveMatch;
        this.audioEngine.setOctaveMatch(this.melodyOctaveMatch);
        this.syncMelodyTrainerControls();
    }

    loadMelodyProgress(key) {
        return this.profileStore.getSongHistory(key);
    }

    saveMelodyProgress(key, avgPercent, avgAbsCents = avgPercent) {
        const meta = this.currentExerciseMeta || {};
        const updated = this.profileStore.recordRun({
            key,
            name: meta.name || key,
            category: meta.category || 'Melodien',
            difficulty: meta.difficulty || 1,
            difficultyLabel: meta.difficultyLabel || 'Einsteiger',
            avgPercent,
            avgAbsCents
        });
        this.refreshProgressView();
        return updated ? updated.history : new Array();
    }

    resetPlayState() {
        const range = this.getMelodyRangeIndices();
        this.melodyIndex = range.start;
        this.currentNoteSamples = new Array();
        this.melodyRunResults = new Array();
        this.melodyRunFinished = false;
        this.melodySilenceEvalActive = false;
        this.melodySilenceFrames = 0;
        this.melodySilenceEnteredMs = 0;
        this.waitingForRetrigger = false;
        this.silenceFrames = 0;
        this.lastCelebratedMidi = null;
        this.ui.setMelodyRunFeedback({ finished: false });
        this.ui.setMelodyFeedbackTrend(this.loadMelodyProgress(this.currentExerciseKey));
    }

    completeMelodyRun() {
        this.melodyRunFinished = true;
        this.melodySilenceEvalActive = false;
        this.melodySilenceFrames = 0;
        this.waitingForRetrigger = false;

        const range = this.getMelodyRangeIndices();
        const valid = this.melodyRunResults.slice(range.start, range.end + 1).filter(Boolean);
        if (valid.length === 0) {
            this.updateEngineContext();
            return;
        }

        const totalAbs = valid.reduce((sum, item) => sum + item.avgAbsCents, 0);
        const avgAbsCents = totalAbs / valid.length;
        const avgPercent = Number(avgAbsCents.toFixed(1));
        const score = ProfileStore.computeScore(avgAbsCents);
        const stars = ProfileStore.scoreToStars(score);
        const top3 = valid
            .slice()
            .sort((a, b) => b.avgAbsCents - a.avgAbsCents)
            .slice(0, 3);

        this.ui.setMelodyRunFeedback({
            finished: true,
            score,
            stars,
            avgPercent,
            avgAbsCents,
            totalNotes: valid.length,
            top3,
            noteFormatter: (midi) => this.midiHandler.midiToNoteName(midi),
            colorResolver: (cents) => this.fretUI.getIntonationColor(cents)
        });

        if (!this.melodyLoopEnabled && this.currentExerciseKey) {
            const trend = this.saveMelodyProgress(this.currentExerciseKey, avgPercent, avgAbsCents);
            this.ui.setMelodyFeedbackTrend(trend);
        }

        if (this.melodyTempoTrainer) {
            const curBpm = Number(document.getElementById('inputBpm')?.value) || this.metronome.bpm || 80;
            const nextBpm = Math.min(240, curBpm + 5);
            this.metronome.setBpm(nextBpm);
            this.ui.setBpmValue(nextBpm);
        }
        this.updateEngineContext();
    }

    buildMelodyEvaluationMap() {
        const grouped = {};
        for (const item of this.melodyRunResults) {
            if (!item) continue;
            if (!grouped[item.midi]) grouped[item.midi] = { sum: 0, count: 0 };
            grouped[item.midi].sum += item.avgCents;
            grouped[item.midi].count += 1;
        }
        const map = {};
        for (const [midi, stats] of Object.entries(grouped)) {
            map[midi] = stats.sum / stats.count;
        }
        return map;
    }

    setMode(newMode) {
        if (newMode !== 'record' && (this.isCountingIn || this.countInDelayTimer)) {
            this.cancelCountIn();
        }
        if (newMode !== 'record' && this.recorder.isRecording) {
            this.stopRecordingSession(`Aufnahme gestoppt (${this.recorder.recordedNotes.length} Noten)`);
        }
        if (newMode !== 'editor' && this.editorRecorder.isRecording) {
            this.stopEditorRecording();
        }
        this.stopAllPlayback();
        this.mode = newMode;
        if (newMode === 'editor' && this.editorNotes.length === 0 && this.recorder.recordedNotes.length > 0) {
            this.syncEditorFromRecorder();
        }
        if (newMode === 'tuner') {
            this.tunerTunedStrings = {};
            this.ui.updateTunerStringsPanel({
                refFreq: this.audioEngine.referenceA4,
                tunedMap: this.tunerTunedStrings
            });
        }
        if (newMode === 'progress') {
            this.refreshProgressView();
        }
        this.resetPlayState();
        this.syncClapSuppression();
        this.ui.updateModeLayout(newMode);
        this.ui.setHistoryViewState(newMode, this.showLiveHistory, this.historyRows);
        this.updateEditorSelectionUI();
        this.updateEngineContext();
        this.updateBeginnerGuide();
        this.renderVisuals();
        this.maybeShowTutorialForMode(newMode);
    }

    syncEditorFromRecorder() {
        this.editorNotes = this.recorder.recordedNotes.map(n => {
            const copy = { midi: n.midi, durationBeats: n.durationBeats || 1 };
            if (typeof n.avgCents === 'number') copy.avgCents = n.avgCents;
            return copy;
        });
        this.editorBpm = this.recorder.bpm || 80;
        this.editorTitle = 'Letzte Aufnahme';
        this.selectedEditorIndex = -1;
        this.updateEditorSelectionUI();
    }

    updateEditorSelectionUI() {
        const note = (this.selectedEditorIndex >= 0 && this.selectedEditorIndex < this.editorNotes.length)
            ? this.editorNotes[this.selectedEditorIndex]
            : null;
        this.ui.setEditorSelectionUI(note, this.selectedEditorIndex, this.editorNotes.length);
        if (note) {
            const name = this.midiHandler.midiToNoteName(note.midi);
            const centsTxt = typeof note.avgCents === 'number'
                ? ` · ${note.avgCents > 0 ? '+' : ''}${Math.round(note.avgCents)}c`
                : '';
            this.ui.setEditorStatus(`Ausgewählt: ${name} (${note.durationBeats}T${centsTxt})`);
        } else {
            this.ui.setEditorStatus(`${this.editorNotes.length} Noten · antippen/ziehen`);
        }
    }

    bindEditorInteractionEvents() {
        const canvas = document.getElementById('editorCanvas');
        if (!canvas) return;

        // Auf Touch-Geräten nur das Scrollen verhindern, wenn direkt eine Note getroffen wurde
        canvas.addEventListener('touchstart', (e) => {
            if (this.mode !== 'editor' || e.touches.length !== 1) return;
            const touch = e.touches[0];
            const hit = this.fretUI.hitTestEditorCanvas(touch.clientX, touch.clientY);
            if (hit.type === 'note' || hit.type === 'delete') {
                e.preventDefault();
            }
        }, { passive: false });

        canvas.addEventListener('pointerdown', (e) => {
            if (this.mode !== 'editor' || this.editorRecorder.isRecording) return;
            const hit = this.fretUI.hitTestEditorCanvas(e.clientX, e.clientY);
            if (hit.type === 'delete') {
                this.deleteEditorNote(hit.index);
                return;
            }
            if (hit.type === 'note') {
                this.selectedEditorIndex = hit.index;
                const note = this.editorNotes[hit.index];
                this.editorDrag = {
                    pointerId: e.pointerId,
                    index: hit.index,
                    startX: e.clientX,
                    startY: e.clientY,
                    startMidi: note.midi,
                    stepX: hit.box.stepX || 80
                };
                if (canvas.setPointerCapture) {
                    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
                }
                canvas.classList.add('is-dragging');
                this.updateEditorSelectionUI();
                this.renderVisuals();
            } else {
                this.selectedEditorIndex = -1;
                this.updateEditorSelectionUI();
                this.renderVisuals();
            }
        });

        canvas.addEventListener('pointermove', (e) => {
            if (!this.editorDrag || e.pointerId !== this.editorDrag.pointerId) return;
            const drag = this.editorDrag;
            const idx = drag.index;
            if (idx < 0 || idx >= this.editorNotes.length) return;

            const dy = e.clientY - drag.startY;
            const dx = e.clientX - drag.startX;
            const rect = canvas.getBoundingClientRect();
            const scaleY = rect.height ? (canvas.height / rect.height) : 1;
            const scaleX = rect.width ? (canvas.width / rect.width) : 1;

            // Vertikal: Tonhöhe um Halbtonschritte verschieben (1 Halbton pro ~10 Canvas-px)
            const semiDelta = Math.round((-dy * scaleY) / 10);
            const newMidi = Math.max(36, Math.min(76, drag.startMidi + semiDelta));
            let dirty = false;
            if (this.editorNotes[idx].midi !== newMidi) {
                this.editorNotes[idx].midi = newMidi;
                dirty = true;
            }

            // Horizontal: Position innerhalb der Notenfolge verschieben
            const moveThreshold = Math.max(32, (drag.stepX * 0.65) / scaleX);
            if (dx < -moveThreshold && idx > 0) {
                const moved = this.editorNotes.splice(idx, 1)[0];
                this.editorNotes.splice(idx - 1, 0, moved);
                drag.index = idx - 1;
                this.selectedEditorIndex = idx - 1;
                drag.startX = e.clientX;
                dirty = true;
            } else if (dx > moveThreshold && idx < this.editorNotes.length - 1) {
                const moved = this.editorNotes.splice(idx, 1)[0];
                this.editorNotes.splice(idx + 1, 0, moved);
                drag.index = idx + 1;
                this.selectedEditorIndex = idx + 1;
                drag.startX = e.clientX;
                dirty = true;
            }

            if (dirty) {
                this.updateEditorSelectionUI();
                this.renderVisuals();
            }
        });

        const endDrag = (e) => {
            if (!this.editorDrag || e.pointerId !== this.editorDrag.pointerId) return;
            this.editorDrag = null;
            canvas.classList.remove('is-dragging');
            this.renderVisuals();
        };
        canvas.addEventListener('pointerup', endDrag);
        canvas.addEventListener('pointercancel', endDrag);

        document.addEventListener('keydown', (e) => {
            if (this.mode !== 'editor' || this.selectedEditorIndex < 0) return;
            const tag = document.activeElement?.tagName;
            if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

            if (e.key === 'Delete' || e.key === 'Backspace') {
                e.preventDefault();
                this.deleteEditorNote(this.selectedEditorIndex);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                this.adjustSelectedEditorPitch(1);
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                this.adjustSelectedEditorPitch(-1);
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                this.moveSelectedEditorNote(-1);
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                this.moveSelectedEditorNote(1);
            }
        });
    }

    adjustSelectedEditorPitch(delta) {
        if (this.selectedEditorIndex < 0 || this.selectedEditorIndex >= this.editorNotes.length) return;
        const note = this.editorNotes[this.selectedEditorIndex];
        note.midi = Math.max(36, Math.min(76, note.midi + delta));
        this.updateEditorSelectionUI();
        this.renderVisuals();
    }

    moveSelectedEditorNote(dir) {
        const idx = this.selectedEditorIndex;
        const targetIdx = idx + dir;
        if (idx < 0 || targetIdx < 0 || targetIdx >= this.editorNotes.length) return;
        const item = this.editorNotes.splice(idx, 1)[0];
        this.editorNotes.splice(targetIdx, 0, item);
        this.selectedEditorIndex = targetIdx;
        this.updateEditorSelectionUI();
        this.renderVisuals();
    }

    cycleSelectedEditorDuration() {
        if (this.selectedEditorIndex < 0 || this.selectedEditorIndex >= this.editorNotes.length) return;
        const steps = Array.of(0.5, 1, 1.5, 2, 3, 4);
        const note = this.editorNotes[this.selectedEditorIndex];
        const curr = note.durationBeats || 1;
        const idx = steps.findIndex(v => Math.abs(v - curr) < 0.1);
        note.durationBeats = steps[(idx + 1) % steps.length];
        this.updateEditorSelectionUI();
        this.renderVisuals();
    }

    deleteEditorNote(idx) {
        if (idx < 0 || idx >= this.editorNotes.length) return;
        this.editorNotes.splice(idx, 1);
        if (this.selectedEditorIndex >= this.editorNotes.length) {
            this.selectedEditorIndex = this.editorNotes.length - 1;
        }
        this.updateEditorSelectionUI();
        this.renderVisuals();
    }

    cleanupEditorNotes() {
        if (this.editorNotes.length === 0) return;
        const before = this.editorNotes.length;
        this.editorNotes = cleanupNoteSequence(this.editorNotes);
        this.selectedEditorIndex = -1;
        this.updateEditorSelectionUI();
        this.ui.setEditorStatus(`🧹 Bereinigt: ${before} → ${this.editorNotes.length} Noten`);
        this.renderVisuals();
    }

    clearEditorNotes() {
        this.stopAllPlayback();
        if (this.editorRecorder.isRecording) this.stopEditorRecording();
        this.editorNotes = new Array();
        this.selectedEditorIndex = -1;
        this.updateEditorSelectionUI();
        this.renderVisuals();
    }

    togglePlayEditor(bpm) {
        if (this.editorRecorder.isRecording) return;
        if (!this.editorPlayer.isPlaying) {
            if (this.editorNotes.length === 0) {
                alert('Noch keine Noten im Editor vorhanden.');
                return;
            }
            this.stopAllPlayback();
            const instrument = document.getElementById('selectEditorInstrument')?.value || 'cello';
            const playBpm = bpm || this.editorBpm || 80;
            this.editorPlayer.loadFromNotes(this.editorNotes, playBpm);
            this.ui.setEditorPlayState(true);
            this.editorPlayer.play(
                playBpm,
                this.audioEngine.referenceA4,
                (idx) => {
                    this.playingEditorIndex = idx;
                    this.renderVisuals();
                },
                () => {
                    this.playingEditorIndex = -1;
                    this.ui.setEditorPlayState(false);
                    this.renderVisuals();
                },
                instrument
            );
        } else {
            this.stopAllPlayback();
            this.renderVisuals();
        }
    }

    async toggleEditorRecord(bpm) {
        if (!this.editorRecorder.isRecording) {
            this.stopAllPlayback();
            if (!this.audioEngine.isRunning) await this.toggleAudio('');
            if (!this.audioEngine.isRunning) return;
            const useBpm = bpm || this.editorBpm || 80;
            this.editorBpm = useBpm;
            if (!this.metronome.isRunning) {
                this.toggleMetronome(useBpm, Number(document.getElementById('selectTimeSig').value));
                this.ui.setMetronomeButtonState(true);
            }
            this.editorRecorder.clear();
            this.editorRecorder.start(useBpm);
            this.metronomeLastSoundMs = performance.now();
            this.hasHeardSoundSinceMetronome = false;
            this.syncClapSuppression();
            this.ui.setEditorRecordState(true, '🔴 Aufnahme wird angefügt...');
            this.updateEngineContext();
        } else {
            this.stopEditorRecording();
        }
    }

    stopEditorRecording(statusPrefix = null) {
        if (this.editorRecorder.isRecording) {
            this.editorRecorder.stop(this.metronome.getCurrentTime());
            const added = this.editorRecorder.recordedNotes.map(n => {
                const item = { midi: n.midi, durationBeats: n.durationBeats || 1 };
                if (typeof n.avgCents === 'number') item.avgCents = n.avgCents;
                return item;
            });
            this.editorNotes.push(...added);
            this.editorRecorder.clear();
            this.ui.setEditorRecordState(false, statusPrefix ? `${statusPrefix} (${this.editorNotes.length} Noten)` : `➕ ${added.length} Noten angefügt (${this.editorNotes.length} gesamt)`);
        } else {
            this.ui.setEditorRecordState(false);
        }
        if (this.metronome.isRunning) {
            this.metronome.stop();
            this.ui.setMetronomeButtonState(false);
        }
        this.syncClapSuppression();
        this.updateEditorSelectionUI();
        this.renderVisuals();
    }

    async loadEditorManifestEntry(idx) {
        const entry = this.midiHandler.manifest[idx];
        if (!entry) return;
        this.stopAllPlayback();
        if (this.editorRecorder.isRecording) this.stopEditorRecording();
        const parsed = await this.midiHandler.loadMidiFromUrl(entry.path);
        const objs = parsed.noteObjects && parsed.noteObjects.length > 0
            ? parsed.noteObjects
            : parsed.notes.map(m => ({ midi: m, durationBeats: 1 }));
        this.editorNotes = objs.map(n => ({ midi: n.midi, durationBeats: n.durationBeats || 1 }));
        this.editorBpm = parsed.bpm || Number(document.getElementById('inputBpm')?.value) || 80;
        this.editorTitle = entry.name || 'Geladene Aufnahme';
        this.selectedEditorIndex = -1;
        this.updateEditorSelectionUI();
        this.ui.setEditorStatus(`Geladen: ${this.editorTitle} (${this.editorNotes.length} Noten)`);
        this.renderVisuals();
    }

    async saveEditorToLibrary() {
        if (this.editorRecorder.isRecording) this.stopEditorRecording();
        if (this.editorNotes.length === 0) {
            alert('Bitte zuerst Noten im Editor anlegen oder laden.');
            return;
        }
        const defaultName = (this.editorTitle && this.editorTitle !== 'Letzte Aufnahme')
            ? `${this.editorTitle} (bearbeitet)`
            : 'Meine Übung 1';
        const title = prompt('Name für die Aufzeichnung (erscheint unter Aufzeichnungen):', defaultName);
        if (!title) return;

        try {
            const bpm = Number(document.getElementById('inputBpm')?.value) || this.editorBpm || 80;
            this.editorPlayer.loadFromNotes(this.editorNotes, bpm);
            await this.editorPlayer.saveToAppLibrary(title, {
                pos: this.fretUI.currentPosition,
                minFret: this.fretUI.minFret,
                maxFret: this.fretUI.maxFret
            });
            const manifest = await this.midiHandler.loadManifest();
            this.ui.populateExercises(manifest);
            this.editorTitle = title;
            this.ui.setEditorStatus(`✅ "${title}" gespeichert`);
        } catch (err) {
            alert(err.message);
        }
    }

    downloadEditorMidi() {
        if (this.editorNotes.length === 0) {
            alert('Keine Noten zum Exportieren vorhanden.');
            return;
        }
        const bpm = Number(document.getElementById('inputBpm')?.value) || this.editorBpm || 80;
        this.editorPlayer.loadFromNotes(this.editorNotes, bpm);
        this.editorPlayer.downloadMidi('cello_notenblatt.mid');
    }

    async exportEditorPng() {
        if (this.editorNotes.length === 0) {
            alert('Keine Noten zum Exportieren vorhanden.');
            return;
        }
        const beatsPerBar = Number(document.getElementById('selectTimeSig')?.value) || 4;
        const bpm = Number(document.getElementById('inputBpm')?.value) || this.editorBpm || 80;
        const blob = await this.fretUI.exportEditorSheetPng(this.editorNotes, {
            beatsPerBar,
            bpm,
            title: this.editorTitle || 'Cello Notenblatt'
        });
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'cello_notenblatt.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        this.ui.setEditorStatus('🖼 Notenblatt als PNG gespeichert');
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
        this.syncEditorFromRecorder();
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
        if (this.mode === 'tuner') {
            this.audioEngine.setFilterContext('position', Array.of(36, 43, 50, 57), null);
            this.ui.setTargetHint(`Stimmgerät: C2 · G2 · D3 · A3 (Kammerton ${this.audioEngine.referenceA4} Hz)`);
            this.ui.updateTunerStringsPanel({
                refFreq: this.audioEngine.referenceA4,
                tunedMap: this.tunerTunedStrings
            });
            return;
        }

        const range = this.getMelodyRangeIndices();
        const targetMidi = (this.mode === 'melody')
            ? (this.melodyRunFinished ? this.currentNotes[range.start] : this.currentNotes[this.melodyIndex])
            : null;
        const filterMode = (this.mode === 'melody') ? 'melody' : 'position';
        this.audioEngine.setFilterContext(filterMode, this.currentNotes, targetMidi);

        if (this.mode === 'melody' && this.melodyRunFinished) {
            const loopSuffix = this.melodyLoopEnabled ? ` (Loop ${range.start + 1}–${range.end + 1})` : '';
            if (this.melodySilenceEvalActive) {
                this.ui.setTargetHint(`Durchlauf ausgewertet${loopSuffix} – Neu anspielen oder ↺ Neustart`);
                this.ui.setMelodyStatus(`Durchlauf fertig${loopSuffix} · Auswertung aktiv`);
            } else {
                this.ui.setTargetHint('Letzte Note getroffen – kurz absetzen für Auswertung');
                this.ui.setMelodyStatus(`Durchlauf fertig${loopSuffix} · Stille abwarten …`);
            }
            return;
        }

        if (this.mode === 'melody' && targetMidi !== undefined) {
            let posHint = '';
            if (this.melodyViewMode === 'guitar') {
                const gf = this.fretUI.getGuitarFingering(targetMidi);
                posHint = gf
                    ? ` | Saite ${this.fretUI.guitarStrings[gf.stringIndex].name}, Bund ${gf.fret}${gf.shifted ? ' (+Okt)' : ''}`
                    : '';
            } else if (this.melodyViewMode === 'piano') {
                posHint = ` | Taste ${this.midiHandler.midiToNoteName(targetMidi)}`;
            } else {
                const f = this.fretUI.getFingering(targetMidi);
                posHint = f ? ` | Saite ${this.fretUI.strings[f.stringIndex].name}, Finger ${f.finger}` : '';
            }
            const retriggerText = this.waitingForRetrigger ? '  ↻ (Neu ansetzen)' : '';
            const nextMidi = (this.melodyIndex < range.end)
                ? this.currentNotes[this.melodyIndex + 1]
                : null;
            const nextText = nextMidi !== null ? ` · Danach: ${this.midiHandler.midiToNoteName(nextMidi)}` : ' · Letzte Note';
            const loopHint = this.melodyLoopEnabled ? ` [Loop ${range.start + 1}–${range.end + 1}]` : '';
            this.ui.setTargetHint(`Ziel: ${this.midiHandler.midiToNoteName(targetMidi)}${posHint}${retriggerText}`);
            this.ui.setMelodyStatus(`Note ${this.melodyIndex + 1} / ${this.currentNotes.length}${nextText}${loopHint}`);
        } else {
            this.ui.setTargetHint(`Lagen-Filter: ${Array.from(new Set(this.currentNotes)).length} Töne aktiv`);
        }
        this.updateBeginnerGuide();
    }

    handlePitchResult(result) {
        const nowMs = performance.now();
        if (!result) {
            this.holdFrames = 0;
            this.lastCelebratedMidi = null;
            this.lastStableMidi = null;

            if (this.mode === 'record' && this.recorder.isRecording) {
                this.recorder.processNote(null, this.metronome.getCurrentTime());
            } else if (this.mode === 'editor' && this.editorRecorder.isRecording) {
                this.editorRecorder.processNote(null, this.metronome.getCurrentTime());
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
            if (this.mode === 'melody' && this.melodyRunFinished && !this.melodySilenceEvalActive) {
                if (++this.melodySilenceFrames >= this.requiredSilenceFrames) {
                    this.melodySilenceEvalActive = true;
                    this.melodySilenceEnteredMs = nowMs;
                    this.updateEngineContext();
                }
            }

            this.checkMetronomeSilenceAutoStop(nowMs);
            this.ui.updateTunerDisplay('--', 0, 'silent');
            if (this.mode === 'tuner') {
                this.ui.updateTunerStringsPanel({
                    refFreq: this.audioEngine.referenceA4,
                    detectedMidi: null,
                    cents: 0,
                    tunedMap: this.tunerTunedStrings
                });
            }
            if (this.mode === 'position') {
                this.pitchCurve.pushSample(null, 0, nowMs);
            }
            this.renderVisuals(null, 0);
            return;
        }

        const { midi, cents } = result;
        const shownCents = result.displayCents !== undefined ? result.displayCents : cents;
        if (this.mode === 'position') {
            this.pitchCurve.pushSample(midi, shownCents, nowMs);
        }
        const noteStr = this.midiHandler.midiToNoteName(midi);
        const isGood = Math.abs(cents) <= 12;

        if (this.metronome.isRunning) {
            this.metronomeLastSoundMs = nowMs;
            this.hasHeardSoundSinceMetronome = true;
        }

        if (this.mode === 'melody' && this.melodyRunFinished) {
            const range = this.getMelodyRangeIndices();
            const restartMidi = this.currentNotes[range.start];
            if (!this.melodySilenceEvalActive) {
                this.melodySilenceFrames = 0;
                this.ui.updateTunerDisplay(noteStr, shownCents, 'normal');
                this.renderVisuals(midi, shownCents);
                return;
            }
            // Nach 1,2s Auswertungs-Stille startet erneutes sauberes Anspielen des Starttons den nächsten Durchlauf
            if ((nowMs - this.melodySilenceEnteredMs) >= 1200 && midi === restartMidi && isGood) {
                if (this.lastStableMidi === midi) {
                    this.holdFrames++;
                } else {
                    this.lastStableMidi = midi;
                    this.holdFrames = 1;
                    this.currentNoteSamples = new Array();
                }
                this.currentNoteSamples.push(cents);
                this.ui.updateTunerDisplay(noteStr, shownCents, 'normal');
                if (this.holdFrames >= this.requiredHoldFrames) {
                    const samples = this.currentNoteSamples.slice();
                    this.resetPlayState();
                    this.holdFrames = 0;
                    const avgCents = samples.reduce((a, b) => a + b, 0) / samples.length;
                    const avgAbsCents = samples.reduce((a, b) => a + Math.abs(b), 0) / samples.length;
                    this.melodyRunResults[range.start] = { index: range.start, midi, avgCents, avgAbsCents, sampleCount: samples.length };
                    this.triggerHitFeedback(midi);
                    if (range.start >= range.end) {
                        this.completeMelodyRun();
                    } else {
                        this.melodyIndex = range.start + 1;
                        if (this.currentNotes[this.melodyIndex] === midi) {
                            this.waitingForRetrigger = true;
                            this.silenceFrames = 0;
                        }
                        this.updateEngineContext();
                    }
                }
                this.renderVisuals(midi, shownCents);
                return;
            }
            this.holdFrames = 0;
            this.ui.updateTunerDisplay(noteStr, shownCents, 'normal');
            this.renderVisuals(midi, shownCents);
            return;
        }

        if (this.mode === 'melody' && this.waitingForRetrigger) {
            if (!isGood && ++this.silenceFrames >= this.requiredSilenceFrames) {
                this.waitingForRetrigger = false;
                this.silenceFrames = 0;
                this.updateEngineContext();
            } else if (isGood) {
                this.silenceFrames = 0;
            }
            this.ui.updateTunerDisplay(noteStr, shownCents, 'retrigger');
            this.renderVisuals(midi, shownCents);
            return;
        }

        this.ui.updateTunerDisplay(noteStr, shownCents, 'normal');

        if (this.mode === 'melody' && midi === this.currentNotes[this.melodyIndex]) {
            this.currentNoteSamples.push(cents);
        }

        if (this.lastStableMidi === midi) {
            this.holdFrames++;
        } else {
            this.lastStableMidi = midi;
            this.holdFrames = 1;
        }

        if (this.mode === 'tuner') {
            if (this.holdFrames >= this.requiredHoldFrames && isGood && !this.tunerTunedStrings[midi]) {
                this.tunerTunedStrings[midi] = true;
                this.triggerHitFeedback(midi);
            }
            this.ui.updateTunerStringsPanel({
                refFreq: this.audioEngine.referenceA4,
                detectedMidi: midi,
                cents: shownCents,
                tunedMap: this.tunerTunedStrings
            });
            return;
        }

        if (this.holdFrames >= this.requiredHoldFrames) {
            if (this.mode === 'record' && this.recorder.isRecording) {
                this.recorder.processNote(midi, this.metronome.getCurrentTime(), cents);
                this.ui.setRecordState(true, `🔴 Aufnahme läuft (${this.recorder.recordedNotes.length + (this.recorder.activeNote ? 1 : 0)} Noten)`);
            } else if (this.mode === 'editor' && this.editorRecorder.isRecording) {
                this.editorRecorder.processNote(midi, this.metronome.getCurrentTime(), cents);
                this.ui.setEditorStatus(`🔴 Aufnahme läuft (+${this.editorRecorder.recordedNotes.length + (this.editorRecorder.activeNote ? 1 : 0)} Noten)`);
            } else if (this.mode === 'melody' && isGood) {
                this.holdFrames = 0;
                const range = this.getMelodyRangeIndices();
                const finishedMidi = this.currentNotes[this.melodyIndex];
                const samples = this.currentNoteSamples.length > 0 ? this.currentNoteSamples : Array.of(cents);
                const avgCents = samples.reduce((a, b) => a + b, 0) / samples.length;
                const avgAbsCents = samples.reduce((a, b) => a + Math.abs(b), 0) / samples.length;
                this.melodyRunResults[this.melodyIndex] = {
                    index: this.melodyIndex,
                    midi: finishedMidi,
                    avgCents,
                    avgAbsCents,
                    sampleCount: samples.length
                };
                this.currentNoteSamples = new Array();
                this.triggerHitFeedback(finishedMidi);

                if (this.melodyIndex < range.end) {
                    this.melodyIndex++;
                    if (this.currentNotes[this.melodyIndex] === finishedMidi) {
                        this.waitingForRetrigger = true;
                        this.silenceFrames = 0;
                    }
                    this.updateEngineContext();
                } else {
                    this.completeMelodyRun();
                }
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

        this.renderVisuals(midi, shownCents);
    }

    renderVisuals(detectedMidi = null, cents = 0) {
        const hitProgress = Math.max(0, this.hitAnimUntil - performance.now()) / 350;
        const showMelodyEval = (this.mode === 'melody' && this.melodyRunFinished && this.melodySilenceEvalActive && this.playingMelodyIndex < 0);
        const noteEvaluationMap = showMelodyEval ? this.buildMelodyEvaluationMap() : null;
        const targetMidi = (this.mode === 'melody' && !showMelodyEval)
            ? (this.playingMelodyIndex >= 0 ? this.currentNotes[this.playingMelodyIndex] : this.currentNotes[this.melodyIndex])
            : null;
        const nextTargetMidi = (this.mode === 'melody' && !showMelodyEval && this.playingMelodyIndex < 0 && this.melodyIndex + 1 < this.currentNotes.length)
            ? this.currentNotes[this.melodyIndex + 1]
            : null;
        const splitActive = (this.mode === 'position' && this.showLiveHistory);
        const visibleFrets = splitActive ? Math.min(12, Math.max(7, this.fretUI.maxFret + 1)) : 12;

        if (this.mode === 'melody' && this.melodyViewMode === 'guitar') {
            this.fretUI.drawGuitarFretboard({
                allowedPool: this.currentNotes,
                targetMidi,
                nextTargetMidi,
                detectedMidi: showMelodyEval ? null : detectedMidi,
                cents,
                hitMidi: hitProgress > 0 ? this.hitMidi : null,
                hitProgress,
                noteEvaluationMap
            });
            this.fretUI.drawGuitarTabSheet(
                this.currentNotes,
                this.melodyIndex,
                hitProgress,
                this.playingMelodyIndex,
                showMelodyEval ? this.melodyRunResults : null
            );
        } else if (this.mode === 'melody' && this.melodyViewMode === 'piano') {
            this.fretUI.drawPianoKeyboard({
                allowedPool: this.currentNotes,
                targetMidi,
                nextTargetMidi,
                detectedMidi: showMelodyEval ? null : detectedMidi,
                cents,
                hitMidi: hitProgress > 0 ? this.hitMidi : null,
                hitProgress,
                noteEvaluationMap
            });
            this.fretUI.drawPianoSheet(
                this.currentNotes,
                this.melodyIndex,
                hitProgress,
                this.playingMelodyIndex,
                showMelodyEval ? this.melodyRunResults : null
            );
        } else {
            this.fretUI.drawFretboard({
                allowedPool: this.currentNotes,
                targetMidi,
                nextTargetMidi,
                detectedMidi: showMelodyEval ? null : detectedMidi,
                cents,
                hitMidi: hitProgress > 0 ? this.hitMidi : null,
                hitProgress,
                visibleFrets,
                noteEvaluationMap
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
            }
            if (this.mode === 'position') {
                this.pitchCurve.draw((m) => this.midiHandler.midiToNoteName(m));
            } else if (this.mode === 'melody') {
                this.fretUI.drawMelodySheet(
                    this.currentNotes,
                    this.melodyIndex,
                    hitProgress,
                    this.playingMelodyIndex,
                    showMelodyEval ? this.melodyRunResults : null
                );
            } else if (this.mode === 'record') {
                const notesWithDur = this.recorder.getNotesWithDurations(this.metronome.getCurrentTime());
                const beatsPerBar = Number(document.getElementById('selectTimeSig').value) || 4;
                this.fretUI.drawRecordedSheet(notesWithDur, beatsPerBar, this.playingRecordIndex);
                const container = document.getElementById('sheetContainer');
                if (container && this.recorder.isRecording) {
                    container.scrollTop = container.scrollHeight;
                }
            } else if (this.mode === 'editor') {
                const beatsPerBar = Number(document.getElementById('selectTimeSig').value) || 4;
                const liveAppended = this.editorRecorder.isRecording
                    ? this.editorRecorder.getNotesWithDurations(this.metronome.getCurrentTime())
                    : new Array();
                const displayNotes = this.editorNotes.concat(liveAppended);
                this.fretUI.drawEditorSheet(displayNotes, {
                    beatsPerBar,
                    selectedIndex: this.selectedEditorIndex,
                    playingIndex: this.playingEditorIndex,
                    isDragging: Boolean(this.editorDrag)
                });
                const wrapper = document.getElementById('editorSheetWrapper');
                if (wrapper && this.editorRecorder.isRecording) {
                    wrapper.scrollTop = wrapper.scrollHeight;
                }
            }
        }
    }
}

window.addEventListener('DOMContentLoaded', () => new CelloApp());

import { CelloAudioEngine } from './audioEngine.js';
import { MidiHandler } from './midihandler.js';
import { FretboardUI } from './fretboardUI.js';
import { Metronome } from './metronome.js';
import { MidiRecorder, LiveNoteHistory, cleanupNoteSequence } from './midiRecorder.js';
import { RawAudioRecorder, RollingAudioBuffer, WavPlayer } from './audioRecorder.js';
import { FeedbackService } from './feedbackService.js';
import { UIController } from './uicontroller.js';
import { APP_VERSION, VersionChecker } from './versionChecker.js';
import { WHATS_NEW_INTRO, WHATS_NEW_HIGHLIGHTS, hasUnseenWhatsNew, markWhatsNewSeen } from './whatsNew.js';
import { ProfileStore } from './profileStore.js';
import { PitchHistoryCanvas } from './pitchCurve.js';
import { getTutorialForMode, getBeginnerGuideText, pickTutorialExamples, GAME_EVENT_TIPS } from './tutorials.js';
import { MidiOutputEngine } from './midiOut.js';
import { createSubmissionZip, parseSubmissionFile } from './submissionBundle.js';
import { NoteFlightGame } from './noteFlightGame.js';
import { NoteFlightAudioEngine, describeBackingForEntry } from './noteFlightAudio.js';
import { ChordNinjaGame } from './chordNinjaGame.js';
import { FrogLadderGame } from './frogLadderGame.js';

class CelloApp {
    constructor() {
        window.__celloApp = this;
        this.midiHandler = new MidiHandler();
        this.fretUI = new FretboardUI(
            document.getElementById('fretboardCanvas'),
            document.getElementById('sheetCanvas'),
            this.midiHandler,
            document.getElementById('liveHistoryCanvas'),
            document.getElementById('editorCanvas')
        );
        this.metronome = new Metronome((beat) => this.handleMetronomeBeat(beat));
        this.audioEngine = new CelloAudioEngine(
            (res) => this.handlePitchResult(res),
            (lvl) => {
                this.lastMicLevelPercent = lvl;
                this.ui.updateLevelMeter(lvl);
            }
        );
        this.lastMicLevelPercent = 50;
        this.pendingSaveSource = null;
        this.midiOut = new MidiOutputEngine({
            onLogEvent: (ev) => {
                const name = this.midiHandler.midiToNoteName(ev.midi);
                this.ui.appendAudioMidiLog(
                    ev.type === 'noteOn' ? `ON ${name} (${ev.velocity})` : `OFF ${name}`,
                    ev.type === 'noteOn'
                );
            },
            onPortsChanged: (ports) => {
                const status = ports.length > 0
                    ? `🔌 ${ports.length} externer MIDI-Port verfügbar (Web MIDI aktiv)`
                    : '🎹 Interner Synth bereit (kein externer MIDI-Port angeschlossen)';
                this.ui.updateAudioMidiPorts(ports, status);
            },
            onStateChange: ({ midi, velocity }) => {
                if (this.mode !== 'audiomidi') return;
                const name = midi !== null ? this.midiHandler.midiToNoteName(midi) : '--';
                this.ui.updateAudioMidiMonitor({ noteName: name, midi, velocity, hz: 0 });
            }
        });
        this.recorder = new MidiRecorder();
        this.melodyPlayer = new MidiRecorder();
        this.editorRecorder = new MidiRecorder();
        this.editorPlayer = new MidiRecorder();
        this.editorNotes = new Array();
        this.editorTracks = Array.of({ id: 1, name: 'Spur 1 (Cello)', instrument: 'cello', muted: false, notes: this.editorNotes });
        this.activeEditorTrackIndex = 0;
        this.editorMultiTrackExpanded = false;
        this.editorAudioBlob = null;
        this.viewingProgressProfileId = null;
        this.teacherQuickAssignStudentId = null;
        this.deviceMode = 'desktop';
        this.playedInstrument = 'cello';
        this.keepAwakeEnabled = true;
        this.wakeLockSentinel = null;
        this.awaitingInitialDeviceChoice = false;
        this.editorBpm = 80;
        this.editorTitle = 'Meine Aufnahme';
        this.selectedEditorIndex = -1;
        this.selectedEditorIndices = new Set();
        this.editorTool = 'move'; // 'move' | 'pen' | 'rest' | 'eraser' | 'select'
        this.editorClipboard = new Array();
        this.editorMarquee = null;
        this.playingEditorIndex = -1;
        this.editorDrag = null;
        this.liveHistory = new LiveNoteHistory(32);
        this.showLiveHistory = true;
        this.historyRows = 1;
        this.metronomeLastSoundMs = 0;
        this.hasHeardSoundSinceMetronome = false;
        this.isCountingIn = false;
        this.countInRemainingBeats = 0;
        this.countInTotalBeats = 4;
        this.countInBpm = 80;
        this.countInDelayTimer = null;
        this.audioRecorder = new RawAudioRecorder((status) => this.ui.setAudioRecordStatus(status));
        this.feedbackRecorder = new RawAudioRecorder((status) => this.ui.setFeedbackAudioStatus(status));
        this.freeUploadRecorder = new RawAudioRecorder((status) => this.ui.setFreeUploadAudioStatus(status));
        this.recordAudioRecorder = new RawAudioRecorder();
        this.rollingAudio = new RollingAudioBuffer(45, (hasAudio) => {
            this.ui.setBufferedAudioState(hasAudio, this.playbackMode === 'buffer');
            this.ui.setFeedbackBufferAvailable(hasAudio);
        });
        this.lastMelodyRunSnapshot = null;
        this.importedSubmission = null;
        this.importedAudioUrl = null;
        this.wavPlayer = new WavPlayer();
        this.playbackMode = null; // null | 'buffer' | 'record'
        this.recordAudioBlob = null;
        this.feedbackAudioBlob = null;
        this.feedbackAudioUrl = null;
        this.freeUploadBlob = null;
        this.freeUploadUrl = null;
        this.freeUploadMeta = null;
        this.feedbackService = new FeedbackService();
        this.versionChecker = new VersionChecker({
            currentVersion: APP_VERSION,
            onStatusChange: (text, state) => this.ui.setVersionInfo(APP_VERSION, text, state),
            onUpdateAvailable: (remoteVersion) => this.handleUpdateAvailable(remoteVersion)
        });
        this.dismissedUpdateVersion = null;
        this.latestNotifiedVersion = null;
        this.feedbackPassword = sessionStorage.getItem('cello_feedback_pw') || '';
        this.pendingCalibrationSample = null;
        this.completedCalibrationSample = null;
        this.calibAudioUrl = null;
        this.playingRecordIndex = -1;
        this.playingMelodyIndex = -1;
        this.currentMelodyNoteObjects = new Array();

        this.mode = 'position';
        this.previousModeBeforeGame = 'position';
        this.melodyViewMode = 'cello'; // 'cello' | 'guitar' | 'piano'
        this.currentExerciseKey = '';
        this.melodyLoopEnabled = false;
        this.melodyLoopStart = 1;
        this.melodyLoopEnd = 8;
        this.melodyTempoTrainer = false;
        this.melodyOctaveMatch = false;
        this.melodyEarEnabled = false;
        this.melodyEarCompletedRuns = 0;
        this.melodyEarSkippedThisRun = false;
        this.melodyLastRunWasEar = false;
        this.melodyNoteStartMs = 0;
        this.melodyNoteHelpTimer = null;
        this.melodyNoteCueInterval = null;
        this.melodyNoteHelpTriggered = false;
        this.tunerTunedStrings = {};
        this.tunerStringTelemetry = {};
        this.openStringMonitor = this.createEmptyOpenStringMonitor();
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
        this.melodyPrevFinishedMidi = null;
        this.silenceFrames = 0;
        this.requiredSilenceFrames = 4;

        this.beepEnabled = true;
        this.hitMidi = null;
        this.hitAnimUntil = 0;
        this.lastCelebratedMidi = null;
        this.autoGainRunning = false;
        this.autoGainCancelRequested = false;
        this.autoGainAutoCloseTimer = null;
        this.sessionAutoGainShown = (() => {
            try { return sessionStorage.getItem('cello_autogain_session_v1') === '1'; } catch (_) { return false; }
        })();
        this.lastSilentFrameRendered = false;
        this.lastSilentCurveDrawMs = 0;

        this.ui = new UIController({
            onToggleAudio: (devId) => this.toggleAudio(devId),
            onToggleBufferedAudio: () => this.toggleBufferedAudioPlayback(),
            onChangeAudioInput: async (devId) => {
                if (this.audioEngine.isRunning) {
                    if (this.audioRecorder.isRecording) this.stopAudioRecording();
                    if (this.feedbackRecorder.isRecording) this.stopFeedbackRecording();
                    if (this.freeUploadRecorder.isRecording) this.stopFreeUploadRecording();
                    if (this.recordAudioRecorder.isRecording) this.stopSessionAudioRecording();
                    this.rollingAudio.detach();
                    await this.audioEngine.start(devId);
                    this.syncAudioProcessingMode();
                    this.syncRollingAudioAttachment();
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
            onChangeStability: (val) => { this.requiredHoldFrames = val; this.audioEngine.setStabilityLevel(val); },
            onToggleMetronome: (bpm, beats) => this.toggleMetronome(bpm, beats),
            onChangeBpm: (bpm) => this.metronome.setBpm(bpm),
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
            onChangeMelodyTrainerPreset: (preset) => this.setMelodyTrainerPreset(preset),
            onToggleTempoTrainer: () => this.toggleMelodyTempoTrainer(),
            onToggleOctaveMatch: () => this.toggleMelodyOctaveMatch(),
            onToggleEarMode: () => this.toggleMelodyEarMode(),
            onSkipEarRun: () => this.skipMelodyEarRun(),
            onDisableEarMode: () => this.disableMelodyEarMode(),
            onPlayReferenceString: (midi) => this.audioEngine.playReferenceTone(midi, 1.0),
            onToggleAudioRecord: () => this.toggleAudioRecording(),
            onUploadAudioRecord: (note) => this.uploadAudioRecording(note),
            onDownloadAudioRecord: () => this.audioRecorder.downloadWav('cello_ipad_test'),
            onClearAudioRecord: () => {
                this.audioRecorder.clear();
                this.ui.setAudioRecordState(false, 'Bereit · nimmt das Mikrofonsignal direkt als .wav auf', null);
            },
            onOpenFeedback: () => this.openFeedbackModal(),
            onUnlockFeedback: (pw) => this.unlockFeedback(pw),
            onToggleFeedbackAudio: () => this.toggleFeedbackRecording(),
            onUseBufferedAudioInFeedback: () => this.useBufferedAudioInFeedback(),
            onClearFeedbackAudio: () => this.clearFeedbackAudio(),
            onSubmitFeedback: (data) => this.submitFeedback(data),
            onOpenCalibrationModal: () => this.openCalibrationModal(),
            onUnlockCalibration: (pw) => this.unlockCalibration(pw),
            onStartCalibrationRun: (cfg) => this.startCalibrationRun(cfg),
            onCancelCalibrationRun: () => this.cancelCalibrationRun(),
            onDiscardCalibrationSample: () => this.discardCalibrationSample(),
            onRetryCalibrationRun: () => this.retryCalibrationRun(),
            onSubmitCalibrationSample: () => this.submitCalibrationSample(),
            onOpenFreeUploadModal: () => this.openFreeUploadModal(),
            onCloseFreeUploadModal: () => this.closeFreeUploadModal(),
            onUnlockFreeUpload: (pw) => this.unlockFreeUpload(pw),
            onToggleFreeUploadRecord: () => this.toggleFreeUploadRecording(),
            onUseBufferedAudioInFreeUpload: () => this.useBufferedAudioInFreeUpload(),
            onClearFreeUploadAudio: () => this.clearFreeUploadAudio(),
            onSelectFreeUploadFile: (file) => this.handleFreeUploadFile(file),
            onSubmitFreeUpload: (data) => this.submitFreeUpload(data),
            onOpenAboutModal: () => this.openAboutModal(),
            onOpenLegalModal: () => this.openLegalModal(),
            onChangeRefFreq: (freq) => {
                this.audioEngine.setReferenceFrequency(freq);
                if (this.noteFlightAudio) this.noteFlightAudio.setReferenceFrequency(freq);
                if (this.mode === 'tuner') {
                    this.ui.updateTunerStringsPanel({ refFreq: freq, tunedMap: this.tunerTunedStrings });
                }
            },
            onChangeMode: (mode) => {
                if (mode === 'progress') this.viewingProgressProfileId = null;
                this.setMode(mode);
            },
            onSelectExercise: (idx) => {
                if (this.midiHandler.manifest[idx]) {
                    if (this.mode === 'editor') {
                        this.loadEditorManifestEntry(idx);
                    } else {
                        this.loadManifestEntry(this.midiHandler.manifest[idx], { preserveMode: true });
                    }
                }
            },
            onUploadMidi: (file) => this.handleMidiUpload(file),
            onChangeHistoryViewMode: (val) => this.setHistoryViewMode(val),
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
            onOpenWhatsNew: () => this.openWhatsNewModal(),
            onDismissWhatsNew: () => this.dismissWhatsNewModal(),
            onWhatsNewChangelog: () => {
                this.dismissWhatsNewModal();
                this.openChangelogModal();
            },
            onDismissUpdateToast: () => this.dismissUpdateNotification(),
            onTogglePlayEditor: (bpm) => this.togglePlayEditor(bpm),
            onToggleEditorRecord: (bpm) => this.toggleEditorRecord(bpm),
            onLoadEditorEntry: (idx) => this.loadEditorManifestEntry(idx),
            onEditorAdjustPitch: (delta) => this.adjustSelectedEditorPitch(delta),
            onEditorMoveNote: (dir) => this.moveSelectedEditorNote(dir),
            onEditorSetDuration: (beats) => this.setSelectedEditorDuration(beats),
            onEditorCycleDuration: () => this.cycleSelectedEditorDuration(),
            onEditorDeleteSelected: () => this.deleteSelectedEditorNotes(),
            onEditorCopySelected: () => this.copySelectedEditorNotes(),
            onEditorPasteNotes: () => this.pasteEditorNotes(),
            onChangeEditorTool: (tool) => this.setEditorTool(tool),
            onEditorCleanup: () => this.cleanupEditorNotes(),
            onEditorClear: () => this.clearEditorNotes(),
            onEditorSaveLibrary: () => this.saveEditorToLibrary(),
            onEditorDownloadMidi: () => this.downloadEditorMidi(),
            onEditorExportPng: () => this.exportEditorPng(),
            onTogglePlayEditorAudio: () => this.togglePlayEditorAudio(),
            onToggleEditorMultiTrack: () => this.toggleEditorMultiTrack(),
            onAddEditorTrack: (inst) => this.addEditorTrack(inst),
            onChangeActiveTrackInstrument: (inst) => this.setEditorTrackInstrument(this.activeEditorTrackIndex, inst),
            onTeacherCreateEditor: () => this.teacherCreateLesson('editor'),
            onTeacherCreateRecord: () => this.teacherCreateLesson('record'),
            onTeacherOpenTutorial: () => this.openTutorialForMode('teacher'),
            onTeacherExport: () => this.exportTeacherReport(),
            onTeacherAddStudent: () => this.teacherAddStudentPrompt(),
            onSelectDeviceMode: (mode) => this.selectDeviceMode(mode),
            onToggleDeviceMode: () => this.selectDeviceMode(this.deviceMode === 'mobile' ? 'desktop' : 'mobile'),
            onSelectPlayedInstrument: (inst) => this.selectPlayedInstrument(inst),
            onConfirmStartupSetup: (dev, inst, keepAwake) => this.confirmStartupSetup(dev, inst, keepAwake),
            onToggleKeepAwake: () => this.toggleKeepAwake(),
            onOpenProfileModal: () => this.openProfileModal(true),
            onOpenAutoGain: () => this.openAutoGainModal(),
            onCancelAutoGain: () => this.closeAutoGainModal(),
            onSkipAutoGainWait: () => this.audioEngine.skipGainSignalWait(),
            onRunAutoGain: () => this.runAutoGainCalibration(),
            onSelectGainPreset: (val) => this.selectGainPreset(val),
            onCloseProfileModal: () => {
                if (this.profileStore.hasActiveProfile()) {
                    this.ui.setModalOpen('profileModal', false);
                }
            },
            onCreateProfile: (name, role) => this.selectOrCreateProfile(name, role),
            onContinueGuestProfile: (role) => this.selectOrCreateProfile('Gast', role),
            onSetMetronomeStyle: (style) => {
                const next = style === 'drums' ? 'drums' : 'click';
                this.metronome.setSoundStyle(next);
                return next;
            },
            onToggleMetronomeStyle: () => {
                const next = this.metronome.soundStyle === 'drums' ? 'click' : 'drums';
                this.metronome.setSoundStyle(next);
                return next;
            },
            onChangeDrumPattern: (patternId) => this.metronome.setDrumPattern(patternId),
            onStartNextCurriculumItem: () => this.startNextCurriculumTask(),
            onConfirmSaveLesson: (payload) => this.confirmSaveLesson(payload),
            onRefreshMidiPorts: () => this.refreshAudioMidiPorts(),
            onAudioMidiTestNote: () => {
                this.midiOut.playTestNote(48, 1200);
                this.syncAudioMidiStudioUI();
            },
            onMidiPanic: () => {
                this.midiOut.panic();
                this.ui.updateAudioMidiMonitor({ midi: null });
            },
            onToggleAudioMidiArp: () => {
                this.midiOut.setArpEnabled(!this.midiOut.arpEnabled);
                this.syncAudioMidiStudioUI();
            },
            onChangeAudioMidiSetting: (key, val) => this.updateAudioMidiSetting(key, val),
            onOpenModeTutorial: () => this.openTutorialForMode(this.mode),
            onFinishTutorial: (markSeen) => this.closeTutorialModal(markSeen),
            onTutorialGoTuner: () => {
                this.closeTutorialModal(true, { checkWhatsNew: false });
                if (this.playedInstrument !== 'piano') {
                    this.setMode('tuner');
                }
            },
            onOpenCelloTuningTips: ({ fromTutorial = false } = {}) => this.openCelloTuningTips({ fromTutorial }),
            onCloseCelloTuningTips: ({ returnToTutorial = false } = {}) => this.closeCelloTuningTips({ returnToTutorial }),
            onGoToTunerFromCelloTips: () => {
                this.celloTipsFromTutorial = false;
                this.ui.setModalOpen('celloTuningTipsModal', false);
                if (this.pendingTutorialMode) {
                    this.profileStore.markTutorialSeen(this.pendingTutorialMode, this.deviceMode);
                    this.pendingTutorialMode = null;
                }
                if (this.playedInstrument !== 'piano') {
                    this.setMode('tuner');
                }
            },
            onGoToTunerFromRetune: () => this.goToTunerFromRetune(),
            onClearPitchCurve: () => {
                this.pitchCurve.clear();
                this.pitchCurve.draw((m) => this.midiHandler.midiToNoteName(m));
            },
            onResetTutorials: () => {
                this.profileStore.resetTutorials();
                this.resetGameEventTips();
                if (this.isTunableInstrument()) {
                    this.openTutorialForMode('tuning_intro');
                } else {
                    this.openTutorialForMode(this.mode);
                }
            },
            onDismissGameEventTip: () => this.dismissGameEventTip(),
            onOpenSendToTeacher: () => this.openSendToTeacherModal(),
            onExportTeacherSubmission: (preferShare, note) => this.exportTeacherSubmission(preferShare, note),
            onOpenImportSubmissionModal: () => this.openImportSubmissionModal(),
            onImportSubmissionFile: (file) => this.handleImportSubmissionFile(file),
            onOpenImportedInEditor: () => this.openImportedInEditor(),
            onSaveImportedToProgress: () => this.saveImportedToProgress(),
            onChangeProgressFilter: (diff, query) => {
                this.progressFilterDiff = diff || 'all';
                this.progressSearchQuery = query || '';
                this.refreshProgressView();
            },
            onStartNoteFlight: (opts) => this.startNoteFlightSession(opts),
            onQuitNoteFlightToMenu: () => this.openNoteFlightStartPopup(),
            onExitNoteFlightMode: () => this.exitNoteFlightMode(),
            onChangeNoteFlightTheme: (themeId) => this.setNoteFlightTheme(themeId),
            onStartChordNinja: (opts) => this.startChordNinjaSession(opts),
            onQuitChordNinjaToMenu: () => this.openChordNinjaStartPopup(),
            onExitChordNinjaMode: () => this.exitChordNinjaMode(),
            onChangeChordNinjaConfig: (cfg) => this.configureChordNinja(cfg),
            onStartFrogLadder: (opts) => this.startFrogLadderSession(opts),
            onQuitFrogLadderToMenu: () => this.openFrogLadderStartPopup(),
            onExitFrogLadderMode: () => this.exitFrogLadderMode(),
            onChangeFrogLadderConfig: (cfg) => this.configureFrogLadder(cfg),
            onFrogHelpAction: (action) => this.handleFrogHelpAction(action),
            onSaveTunerCalibration: () => this.saveActiveInstrumentCalibration({ auto: false }),
            onResetTunerCalibration: () => this.resetActiveInstrumentCalibration()
        });

        this.lastNoteFlightUsedMic = true;
        this.noteFlightThemeMode = localStorage.getItem('celloCoachNoteFlightThemeMode') || 'random';
        this.seenGameTips = this.loadSeenGameTips();
        this.activePausedTipGame = null;
        this.noteFlightAudio = new NoteFlightAudioEngine();
        this.noteFlightGame = new NoteFlightGame(document.getElementById('noteFlightCanvas'), {
            midiToNoteName: (m) => this.midiHandler.midiToNoteName(m),
            themeId: this.noteFlightThemeMode,
            onTargetMidiChange: (midi) => this.noteFlightAudio?.setTargetMidi(midi),
            onEventTip: (tipId) => this.triggerGameEventTip(tipId),
            onGatePass: () => {
                if (this.beepEnabled) this.audioEngine.playSuccessBeep();
            },
            onRenderFretHelp: (targetMidi, detectedMidi, cents) => {
                const pool = this.noteFlightGame?.songMidis || this.currentNotes;
                if (this.playedInstrument === 'guitar') {
                    this.fretUI.drawGuitarFretboard({ allowedPool: pool, targetMidi, detectedMidi, cents });
                } else if (this.playedInstrument === 'piano') {
                    this.fretUI.drawPianoKeyboard({ allowedPool: pool, targetMidi, detectedMidi, cents });
                } else {
                    this.fretUI.drawFretboard({ allowedPool: pool, targetMidi, detectedMidi, cents, visibleFrets: 12 });
                }
                return this.fretUI.fretCanvas;
            },
            onGameOver: (stats) => {
                if (this.noteFlightAudio) this.noteFlightAudio.stop();
                const retuneWarning = this.evaluateOpenStringTuningPrompt({ showBanner: true, resetAfter: true });
                this.ui.showNoteFlightGameOver({ ...stats, retuneWarning });
            }
        });

        this.lastChordNinjaUsedMic = true;
        this.chordNinjaSetId = localStorage.getItem('celloCoachChordNinjaSet') || 'dur_grund';
        this.chordNinjaSpeed = localStorage.getItem('celloCoachChordNinjaSpeed') || 'normal';
        this.chordNinjaOrder = localStorage.getItem('celloCoachChordNinjaOrder') || 'frei';
        this.chordNinjaGame = new ChordNinjaGame(document.getElementById('chordNinjaCanvas'), {
            fretUI: this.fretUI,
            midiHandler: this.midiHandler,
            onEventTip: (tipId) => this.triggerGameEventTip(tipId),
            onNoteSlice: () => {
                if (this.beepEnabled) this.audioEngine.playSuccessBeep();
            },
            onGameOver: (stats) => {
                const retuneWarning = this.evaluateOpenStringTuningPrompt({ showBanner: true, resetAfter: true });
                this.ui.showChordNinjaGameOver({ ...stats, retuneWarning });
            }
        });

        this.lastFrogLadderUsedMic = true;
        this.frogLadderDifficulty = localStorage.getItem('celloCoachFrogLadderDiff') || 'normal';
        this.frogLadderScaleMode = localStorage.getItem('celloCoachFrogLadderScale') || 'random';
        this.frogLadderInstrument = (this.profileStore?.getPlayedInstrument?.() === 'guitar') ? 'guitar' : 'cello';
        this.frogLadderGame = new FrogLadderGame(document.getElementById('frogLadderCanvas'), {
            midiToNoteName: (m) => this.midiHandler.midiToNoteName(m),
            onLowSfx: (ms) => this.audioEngine?.suppressPitchForMs(ms),
            onEventTip: (tipId) => this.triggerGameEventTip(tipId),
            onGameOver: (stats) => {
                const retuneWarning = this.evaluateOpenStringTuningPrompt({ showBanner: true, resetAfter: true });
                this.ui.showFrogLadderGameOver({
                    ...stats,
                    retuneWarning,
                    renderResult: (canvas, key) => this.frogLadderGame.renderResultFrog(canvas, key)
                });
            }
        });

        window.addEventListener('resize', () => this.syncGameViewportLayouts());
        this.syncGameViewportLayouts();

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
                this.syncWakeLock();
            }
        });
    }

    async syncWakeLock() {
        const shouldHold = Boolean(this.audioEngine.isRunning && this.keepAwakeEnabled);
        if (!shouldHold) {
            if (this.wakeLockSentinel) {
                try { await this.wakeLockSentinel.release(); } catch (_) {}
                this.wakeLockSentinel = null;
            }
            const msg = this.keepAwakeEnabled
                ? 'Bereit – aktiv, sobald Mikrofon läuft'
                : 'Normale Display-Sperre des Geräts aktiv';
            this.ui.updateKeepAwakeUI(this.keepAwakeEnabled, msg);
            return;
        }
        if (typeof navigator !== 'undefined' && navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
            try {
                if (!this.wakeLockSentinel) {
                    this.wakeLockSentinel = await navigator.wakeLock.request('screen');
                    this.wakeLockSentinel.addEventListener('release', () => {
                        this.wakeLockSentinel = null;
                        if (!this.audioEngine.isRunning || !this.keepAwakeEnabled) {
                            this.ui.updateKeepAwakeUI(this.keepAwakeEnabled, 'Display-Sperre wieder freigegeben');
                        }
                    });
                }
                this.ui.updateKeepAwakeUI(true, '🔆 Display-Sperre bei aktivem Mikro deaktiviert');
            } catch (err) {
                this.wakeLockSentinel = null;
                this.ui.updateKeepAwakeUI(true, 'Hinweis: Wake Lock vom System blockiert (z. B. Stromsparmodus)');
            }
        } else {
            this.ui.updateKeepAwakeUI(true, 'Hinweis: Screen Wake Lock benötigt Safari 16.4+ / Chrome');
        }
    }

    async toggleKeepAwake() {
        this.keepAwakeEnabled = this.profileStore.setKeepAwake(!this.keepAwakeEnabled);
        await this.syncWakeLock();
    }

    ensureAllAudioResumed() {
        this.audioEngine.ensureResumed();
        const contexts = Array.of(
            this.metronome?.audioCtx,
            this.recorder?.playAudioCtx,
            this.melodyPlayer?.playAudioCtx,
            this.editorPlayer?.playAudioCtx,
            this.wavPlayer?.audioCtx,
            this.noteFlightAudio?.audioCtx,
            this.frogLadderGame?.soundFx?.audioCtx,
            this.midiOut?.audioCtx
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
        this.deviceMode = this.profileStore.getDeviceMode();
        this.playedInstrument = this.profileStore.getPlayedInstrument();
        this.keepAwakeEnabled = this.profileStore.getKeepAwake();
        await this.syncWakeLock();
        this.applyInstrumentSetup(this.playedInstrument, { skipRoute: true });
        this.applySavedOrInstrumentGain();
        this.ui.updateDeviceModeUI(this.deviceMode, this.mode);
        this.syncProfileUI();
        try {
            const manifest = await this.midiHandler.loadManifest();
            this.ui.populateExercises(manifest);
            await this.selectDefaultExerciseForInstrument(this.playedInstrument, { preserveMode: true });
        } catch (err) {
            alert('Hinweis: Bitte zuerst "python generate_midis.py" im Projektordner ausführen.');
        }

        if (!this.profileStore.hasDeviceMode() || !this.profileStore.hasPlayedInstrument() || !this.profileStore.hasKeepAwakePref()) {
            const devRadio = document.querySelector(`input[name="startupDevice"][value="${this.deviceMode}"]`);
            if (devRadio) devRadio.checked = true;
            const instRadio = document.querySelector(`input[name="startupInstrument"][value="${this.playedInstrument}"]`);
            if (instRadio) instRadio.checked = true;
            const awakeRadio = document.querySelector(`input[name="startupKeepAwake"][value="${this.keepAwakeEnabled ? 'yes' : 'no'}"]`);
            if (awakeRadio) awakeRadio.checked = true;
            this.ui.syncChoiceCards?.();
            this.awaitingInitialDeviceChoice = true;
            this.ui.setModalOpen('deviceModal', true);
            return;
        }
        if (!this.profileStore.hasActiveProfile()) {
            this.openProfileModal(false);
        } else {
            const active = this.profileStore.getActiveProfile();
            this.applyRoleRouting(active ? active.role : 'student');
            this.maybeShowWhatsNew();
        }
    }

    async confirmStartupSetup(deviceMode = 'desktop', playedInstrument = 'cello', keepAwake = true) {
        this.deviceMode = this.profileStore.setDeviceMode(deviceMode);
        this.playedInstrument = this.profileStore.setPlayedInstrument(playedInstrument);
        this.keepAwakeEnabled = this.profileStore.setKeepAwake(keepAwake);
        await this.syncWakeLock();
        this.ui.setModalOpen('deviceModal', false);
        await this.selectDefaultExerciseForInstrument(this.playedInstrument, { preserveMode: true });
        this.applyInstrumentSetup(this.playedInstrument, { skipRoute: true });
        this.ui.updateDeviceModeUI(this.deviceMode, this.mode);
        this.syncGameViewportLayouts();
        this.updateBeginnerGuide(true);
        this.renderVisuals();

        if (this.awaitingInitialDeviceChoice) {
            this.awaitingInitialDeviceChoice = false;
            if (!this.profileStore.hasActiveProfile()) {
                this.openProfileModal(false);
            } else {
                const active = this.profileStore.getActiveProfile();
                this.applyRoleRouting(active ? active.role : 'student');
            }
            return;
        }
        this.maybeShowTutorialForMode(this.mode);
        this.maybeShowWhatsNew();
    }

    selectDeviceMode(mode = 'desktop') {
        const next = this.profileStore.setDeviceMode(mode);
        this.deviceMode = next;
        this.ui.setModalOpen('deviceModal', false);
        this.ui.updateDeviceModeUI(this.deviceMode, this.mode);
        this.syncGameViewportLayouts();
        this.syncInstrumentAndMenuUI();
        this.updateBeginnerGuide(true);
        this.renderVisuals();

        if (this.awaitingInitialDeviceChoice) {
            this.awaitingInitialDeviceChoice = false;
            if (!this.profileStore.hasActiveProfile()) {
                this.openProfileModal(false);
            } else {
                const active = this.profileStore.getActiveProfile();
                this.applyRoleRouting(active ? active.role : 'student');
            }
            return;
        }
        this.maybeShowTutorialForMode(this.mode);
        this.maybeShowWhatsNew();
    }

    async selectDefaultExerciseForInstrument(instrument = 'cello', { preserveMode = true } = {}) {
        const manifest = this.midiHandler.manifest || new Array();
        if (manifest.length === 0) return;

        let targetIdx = -1;
        if (instrument === 'guitar') {
            targetIdx = manifest.findIndex(m => m.path === 'midi/rock/blues_pentatonik_a.mid' || m.name.toLowerCase().includes('blues pentatonik'));
        } else if (instrument === 'piano') {
            targetIdx = manifest.findIndex(m => m.path === 'midi/melodien/fuer_elise.mid' || m.name.toLowerCase().includes('für elise'));
        } else if (!this.currentExerciseMeta || this.currentExerciseKey === 'midi/rock/blues_pentatonik_a.mid' || this.currentExerciseKey === 'midi/melodien/fuer_elise.mid') {
            targetIdx = manifest.findIndex(m => m.path === 'midi/tonleitern/c_dur.mid' || m.name.toLowerCase().includes('c-dur (2 oktaven'));
            if (targetIdx < 0) targetIdx = 0;
        }
        if (targetIdx < 0) {
            if (!this.currentExerciseMeta) {
                targetIdx = manifest.findIndex(m => m.path === 'midi/tonleitern/c_dur.mid' || m.name.toLowerCase().includes('c-dur (2 oktaven'));
                if (targetIdx < 0) targetIdx = 0;
            } else {
                return;
            }
        }
        const sel = document.getElementById('selectExercise');
        if (sel) sel.value = String(targetIdx);
        await this.loadManifestEntry(manifest[targetIdx], { preserveMode });
    }

    async selectPlayedInstrument(instrument = 'cello') {
        const clean = this.profileStore.setPlayedInstrument(instrument);
        await this.selectDefaultExerciseForInstrument(clean, { preserveMode: true });
        this.applyInstrumentSetup(clean, { skipRoute: false });
        if (!this.awaitingInitialDeviceChoice && this.profileStore.hasActiveProfile()) {
            this.maybeShowTutorialForMode(this.mode);
        }
    }

    getEffectiveDefaultGain(instrument = this.playedInstrument) {
        if (instrument === 'piano') {
            return { gain: 5.5, baseRmsThreshold: 0.009 };
        }
        return { gain: 3.0, baseRmsThreshold: 0.0075 };
    }

    applySavedOrInstrumentGain() {
        const hasConfig = this.profileStore.hasGainConfig();
        const cfg = this.profileStore.getGainConfig();
        if (hasConfig && cfg && (cfg.mode === 'fixed' || cfg.calibratedAt)) {
            const gain = Number(cfg.gain) || this.getEffectiveDefaultGain().gain;
            this.audioEngine.setMicGain(gain);
            if (Number.isFinite(cfg.baseRmsThreshold) && cfg.baseRmsThreshold > 0) {
                this.audioEngine.setBaseRmsThreshold(cfg.baseRmsThreshold);
            }
            this.ui.updateGainUI({
                mode: cfg.mode === 'fixed' ? 'fixed' : 'auto',
                gain,
                hasCalibrated: Boolean(cfg.calibratedAt)
            });
            return;
        }
        const def = this.getEffectiveDefaultGain(this.playedInstrument);
        this.audioEngine.setMicGain(def.gain);
        this.audioEngine.setBaseRmsThreshold(def.baseRmsThreshold);
        this.ui.updateGainUI({ mode: 'auto', gain: def.gain, hasCalibrated: false });
    }

    async openAutoGainModal({ autoStart = true } = {}) {
        if (this.autoGainAutoCloseTimer) {
            clearTimeout(this.autoGainAutoCloseTimer);
            this.autoGainAutoCloseTimer = null;
        }
        const hasConfig = this.profileStore.hasGainConfig();
        const cfg = this.profileStore.getGainConfig();
        const def = this.getEffectiveDefaultGain(this.playedInstrument);
        const currentGain = hasConfig && cfg ? cfg.gain : def.gain;
        const formattedGain = (Number(currentGain) || def.gain).toFixed(1).replace('.', ',');
        const instLabel = this.playedInstrument === 'piano'
            ? 'Klavier'
            : (this.playedInstrument === 'guitar' ? 'Gitarre' : 'Cello');

        this.applySavedOrInstrumentGain();
        this.ui.setAutoGainProgress({
            busy: autoStart,
            waiting: false,
            phaseText: autoStart
                ? '🎤 Mikrofon startet … gleich erste Töne spielen!'
                : 'Bereit für Einmessung (wartet auf Töne, dann 4 s Spiel + 2,5 s Stille)',
            progress: 0,
            resultText: hasConfig && cfg?.calibratedAt
                ? `Bisherige Kalibrierung: ${formattedGain}× (${cfg.mode === 'fixed' ? 'Fest' : 'Auto-Gain'})`
                : `Aktueller Standard für ${instLabel}: ${formattedGain}×`,
            canRetry: !autoStart
        });
        this.ui.setModalOpen('autoGainModal', true);
        if (autoStart) {
            await this.runAutoGainCalibration();
        }
    }

    markSessionAutoGainShown() {
        this.sessionAutoGainShown = true;
        try { sessionStorage.setItem('cello_autogain_session_v1', '1'); } catch (_) {}
    }

    closeAutoGainModal() {
        if (this.autoGainAutoCloseTimer) {
            clearTimeout(this.autoGainAutoCloseTimer);
            this.autoGainAutoCloseTimer = null;
        }
        if (this.autoGainRunning) {
            this.autoGainCancelRequested = true;
            this.audioEngine.abortGainSampleCapture();
        }
        if (!this.profileStore.hasGainConfig()) {
            const def = this.getEffectiveDefaultGain(this.playedInstrument);
            this.profileStore.setGainConfig({
                mode: 'auto',
                gain: def.gain,
                baseRmsThreshold: def.baseRmsThreshold,
                calibratedAt: 0
            });
            this.ui.updateGainUI({ mode: 'auto', gain: def.gain, hasCalibrated: false });
        }
        this.ui.setModalOpen('autoGainModal', false);
    }

    async runAutoGainCalibration() {
        if (this.autoGainRunning) return;
        this.autoGainRunning = true;
        this.autoGainCancelRequested = false;

        try {
            if (!this.audioEngine.isRunning) {
                this.ui.setAutoGainProgress({
                    busy: true,
                    phaseText: 'Mikrofon wird gestartet …',
                    progress: 0.05,
                    resultText: '',
                    canRetry: false
                });
                const selectInput = document.getElementById('selectAudioInput');
                await this.audioEngine.start(selectInput ? selectInput.value : undefined);
                this.refreshAudioInputList();
                this.syncAudioProcessingMode();
                this.syncRollingAudioAttachment();
                this.ui.setAudioButtonState(true);
                this.syncWakeLock();
                this.updateBeginnerGuide();
            }

            if (this.autoGainCancelRequested) return;

            const waitResult = await this.audioEngine.waitForAudioSignal({
                settleMs: 350,
                timeoutMs: 45000,
                onTick: ({ levelPercent }) => {
                    if (this.autoGainCancelRequested) return;
                    const lvlHint = levelPercent > 0 ? ` · Pegel: ${levelPercent}%` : '';
                    this.ui.setAutoGainProgress({
                        busy: true,
                        waiting: true,
                        phaseText: '🎶 Warte auf erste Töne … spiele jetzt dein Instrument!',
                        progress: 0.08,
                        resultText: `Die 4-Sekunden-Messung startet automatisch, sobald du Töne spielst${lvlHint}.`,
                        canRetry: false
                    });
                }
            });

            if (this.autoGainCancelRequested || waitResult.aborted) return;

            const playMs = 4000;
            const quietMs = 2500;
            const playRecords = await this.audioEngine.captureAudioSampleWindow(playMs, (elapsed) => {
                if (this.autoGainCancelRequested) return;
                const rem = Math.max(0, Math.ceil((playMs - elapsed) / 1000));
                const frac = Math.min(1, elapsed / playMs) * 0.6;
                this.ui.setAutoGainProgress({
                    busy: true,
                    waiting: false,
                    phaseText: waitResult.detected
                        ? `🎹 Ton erkannt! Bitte weiterspielen … (noch ${rem} s)`
                        : `🎹 Jetzt ein paar Töne spielen! (noch ${rem} s)`,
                    progress: frac,
                    resultText: '',
                    canRetry: false
                });
            }, waitResult.seedRecords);

            if (this.autoGainCancelRequested) return;

            const quietRecords = await this.audioEngine.captureAudioSampleWindow(quietMs, (elapsed) => {
                if (this.autoGainCancelRequested) return;
                const rem = Math.max(0, Math.ceil((quietMs - elapsed) / 1000));
                const frac = 0.6 + Math.min(1, elapsed / quietMs) * 0.4;
                this.ui.setAutoGainProgress({
                    busy: true,
                    phaseText: `🤫 Jetzt kurz ruhig sein – Raumgeräusch wird gemessen (${rem} s)`,
                    progress: frac,
                    resultText: '',
                    canRetry: false
                });
            });

            if (this.autoGainCancelRequested) return;

            const result = this.audioEngine.computeOptimalGain(playRecords, quietRecords);
            this.audioEngine.setMicGain(result.optimalGain);
            this.audioEngine.setBaseRmsThreshold(result.recommendedThreshold);

            const saved = this.profileStore.setGainConfig({
                mode: 'auto',
                gain: result.optimalGain,
                baseRmsThreshold: result.recommendedThreshold,
                calibratedAt: Date.now()
            });
            this.ui.updateGainUI({ mode: 'auto', gain: saved.gain, hasCalibrated: true });

            const fmtGain = result.optimalGain.toFixed(1).replace('.', ',');
            const summaryMsg = result.weakSignal
                ? `✅ Gain auf ${fmtGain}× erhöht (leises Signal – ggf. Gerät etwas näher platzieren oder wiederholen).`
                : `✅ Optimaler Gain gespeichert: ${fmtGain}× – Tonerkennung ist jetzt optimal eingestellt.`;

            this.ui.setAutoGainProgress({
                busy: false,
                phaseText: '✅ Einmessung abgeschlossen!',
                progress: 1,
                resultText: summaryMsg,
                canRetry: true
            });
            this.ui.setTargetHint(`🎯 Auto-Gain gespeichert: ${fmtGain}×`);

            if (this.autoGainAutoCloseTimer) clearTimeout(this.autoGainAutoCloseTimer);
            this.autoGainAutoCloseTimer = setTimeout(() => {
                this.autoGainAutoCloseTimer = null;
                if (!this.autoGainRunning) {
                    this.ui.setModalOpen('autoGainModal', false);
                }
            }, 1300);
        } catch (err) {
            this.ui.setAutoGainProgress({
                busy: false,
                phaseText: '⚠️ Einmessung fehlgeschlagen',
                progress: 0,
                resultText: `Mikrofon konnte nicht eingemessen werden: ${err.message}`,
                canRetry: true
            });
        } finally {
            this.autoGainRunning = false;
            this.autoGainCancelRequested = false;
        }
    }

    selectGainPreset(val) {
        if (this.autoGainRunning) {
            this.autoGainCancelRequested = true;
            this.audioEngine.abortGainSampleCapture();
        }
        if (val === 'auto') {
            const existing = this.profileStore.getGainConfig();
            if (existing && existing.calibratedAt) {
                const gain = Number(existing.gain) || this.getEffectiveDefaultGain().gain;
                this.audioEngine.setMicGain(gain);
                if (Number.isFinite(existing.baseRmsThreshold) && existing.baseRmsThreshold > 0) {
                    this.audioEngine.setBaseRmsThreshold(existing.baseRmsThreshold);
                }
                const saved = this.profileStore.setGainConfig({
                    ...existing,
                    mode: 'auto',
                    gain
                });
                this.ui.updateGainUI({ mode: 'auto', gain: saved.gain, hasCalibrated: true });
                const fmt = saved.gain.toFixed(1).replace('.', ',');
                this.ui.setAutoGainProgress({
                    busy: false,
                    phaseText: `🎯 Auto-Gain aktiv (${fmt}×)`,
                    progress: 1,
                    resultText: `Gespeicherte Einmessung aktiv: ${fmt}×`,
                    canRetry: true
                });
                return;
            }
            const def = this.getEffectiveDefaultGain(this.playedInstrument);
            this.audioEngine.setMicGain(def.gain);
            this.audioEngine.setBaseRmsThreshold(def.baseRmsThreshold);
            this.profileStore.setGainConfig({
                mode: 'auto',
                gain: def.gain,
                baseRmsThreshold: def.baseRmsThreshold,
                calibratedAt: 0
            });
            this.ui.updateGainUI({ mode: 'auto', gain: def.gain, hasCalibrated: false });
            const fmtDef = def.gain.toFixed(1).replace('.', ',');
            this.ui.setAutoGainProgress({
                busy: false,
                phaseText: `🎯 Auto-Standard aktiv (${fmtDef}×)`,
                progress: 0,
                resultText: 'Tippe auf „🔄 Wiederholen“, um neu einzumessen.',
                canRetry: true
            });
            return;
        }

        const numericGain = Math.max(0.5, Math.min(15.0, parseFloat(val) || 3.0));
        const existing = this.profileStore.getGainConfig();
        const threshold = (existing && Number.isFinite(existing.baseRmsThreshold) && existing.baseRmsThreshold > 0)
            ? existing.baseRmsThreshold
            : this.getEffectiveDefaultGain(this.playedInstrument).baseRmsThreshold;

        this.audioEngine.setMicGain(numericGain);
        this.audioEngine.setBaseRmsThreshold(threshold);
        this.profileStore.setGainConfig({
            mode: 'fixed',
            gain: numericGain,
            baseRmsThreshold: threshold,
            calibratedAt: existing?.calibratedAt || 0
        });
        this.ui.updateGainUI({
            mode: 'fixed',
            gain: numericGain,
            hasCalibrated: Boolean(existing?.calibratedAt)
        });
        const fmtFixed = numericGain.toFixed(1).replace('.', ',');
        this.ui.setAutoGainProgress({
            busy: false,
            phaseText: `🎛️ Fester Gain aktiv: ${fmtFixed}×`,
            progress: 1,
            resultText: `Manuelle Verstärkung gewählt: ${fmtFixed}×`,
            canRetry: true
        });
    }

    getToleranceForCurrentContext() {
        if (this.mode === 'tuner') {
            if (this.playedInstrument === 'guitar') {
                return { good: 15, warn: 30, relaxed: false };
            }
            return { good: 12, warn: 25, relaxed: false };
        }
        if (this.playedInstrument === 'piano') {
            return { good: 45, warn: 70, relaxed: true };
        }
        if (this.playedInstrument === 'guitar') {
            return { good: 40, warn: 65, relaxed: true };
        }
        return { good: 12, warn: 25, relaxed: false };
    }

    syncToleranceContext() {
        const tol = this.getToleranceForCurrentContext();
        this.fretUI.setCentTolerance(tol.good, tol.warn);
        this.ui.setCentTolerance(tol);
        return tol;
    }

    applyInstrumentSetup(instrument = 'cello', { skipRoute = false } = {}) {
        this.playedInstrument = instrument;
        this.audioEngine.setInstrumentType(instrument);
        this.requiredHoldFrames = (instrument === 'guitar' || instrument === 'piano') ? 2 : 5;
        this.requiredSilenceFrames = (instrument === 'guitar' || instrument === 'piano') ? 2 : 4;
        this.syncToleranceContext();
        this.tunerTunedStrings = {};
        this.tunerStringTelemetry = {};
        this.resetOpenStringMonitor();
        this.ui.setRetuneReminderBanner(false);
        this.ui.renderTunerStrings(instrument, this.audioEngine.referenceA4);
        this.applySavedInstrumentCalibration(instrument);
        this.melodyViewMode = instrument;
        this.ui.setMelodyViewState(instrument);

        // Passendes MIDI-Wiedergabe- & Synth-Instrument vorauswählen
        this.ui.setPlaybackInstrument(instrument);
        this.midiOut.setInstrument(instrument);
        if (this.editorTracks && this.editorTracks.length > 0 && (this.editorTracks[0].notes.length === 0 || !skipRoute)) {
            const labelMap = { cello: 'Cello', guitar: 'Gitarre', bass: 'Bass', choir: 'Gesang', piano: 'Klavier', violin: 'Violine', organ: 'Orgel', marimba: 'Marimba' };
            this.editorTracks[0].instrument = instrument;
            this.editorTracks[0].name = `Spur 1 (${labelMap[instrument] || instrument})`;
        }

        this.applySavedOrInstrumentGain();
        this.syncInstrumentAndMenuUI();

        if (!skipRoute) {
            if (instrument === 'piano' && (this.mode === 'tuner' || this.mode === 'position')) {
                this.setMode('melody');
                return;
            }
            if (instrument === 'guitar' && this.mode === 'position') {
                this.setMode('tuner');
                return;
            }
            this.updateEngineContext();
            this.updateBeginnerGuide();
            this.renderVisuals();
        }
    }

    syncInstrumentAndMenuUI() {
        const prof = this.profileStore.getActiveProfile();
        this.ui.updateInstrumentAndModeVisibility({
            playedInstrument: this.playedInstrument,
            role: prof ? prof.role : 'student',
            mode: this.mode,
            profileName: prof ? prof.name : 'Profil',
            onSelectMode: (m) => {
                if (m === 'progress') this.viewingProgressProfileId = null;
                this.setMode(m);
            }
        });
    }

    getLandingModeForRole(role = 'student') {
        if (role === 'teacher') return 'teacher';
        if (role === 'songwriter') return 'editor';
        if (this.playedInstrument === 'piano') return 'melody';
        if (this.playedInstrument === 'guitar') return 'tuner';
        return 'position';
    }

    resetEditorWorkspace() {
        this.editorAudioBlob = null;
        this.editorNotes = new Array();
        this.editorTracks = Array.of({ id: 1, name: 'Spur 1 (Cello)', instrument: 'cello', muted: false, notes: this.editorNotes });
        this.activeEditorTrackIndex = 0;
        this.editorTitle = 'Meine Aufnahme';
        this.setEditorSelection(new Array(), -1);
    }

    applyRoleRouting(role = 'student') {
        this.viewingProgressProfileId = null;
        this.editorMultiTrackExpanded = (role === 'songwriter');
        this.setMode(this.getLandingModeForRole(role));
    }

    syncProfileUI() {
        const prof = this.profileStore.getActiveProfile();
        this.ui.setActiveProfileBadge(prof ? prof.name : 'Profil', prof ? prof.role : 'student');
        this.ui.setMelodyFeedbackTrend(this.loadMelodyProgress(this.currentExerciseKey));
        this.ui.renderCurriculumStartBanner(this.profileStore.getCurriculum(), this.mode);
        this.syncInstrumentAndMenuUI();
        this.applySavedInstrumentCalibration(this.playedInstrument);
        if (this.mode === 'progress') {
            this.refreshProgressView();
        } else if (this.mode === 'teacher') {
            this.refreshTeacherDashboard();
        }
        this.updateBeginnerGuide();
    }

    openProfileModal(allowClose = true) {
        const profiles = this.profileStore.listProfiles();
        const active = this.profileStore.getActiveProfile();
        this.ui.renderProfileModal(
            profiles,
            active ? active.id : null,
            allowClose,
            (id) => {
                const prevId = this.profileStore.getActiveProfile()?.id || null;
                const selected = this.profileStore.selectProfile(id);
                if (selected && prevId && prevId !== selected.id) {
                    this.resetEditorWorkspace();
                }
                this.ui.setModalOpen('profileModal', false);
                this.syncProfileUI();
                if (selected) this.applyRoleRouting(selected.role);
                else this.maybeShowTutorialForMode(this.mode);
                this.maybeShowWhatsNew();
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

    selectOrCreateProfile(rawName, role = 'student') {
        const prevId = this.profileStore.getActiveProfile()?.id || null;
        const created = this.profileStore.createOrSelectProfile(rawName, role);
        if (created && prevId && prevId !== created.id) {
            this.resetEditorWorkspace();
        }
        this.ui.setModalOpen('profileModal', false);
        this.syncProfileUI();
        this.applyRoleRouting(created ? created.role : role);
        this.maybeShowWhatsNew();
    }

    maybeShowTutorialForMode(mode) {
        if (this.awaitingInitialDeviceChoice) return;
        if (!this.profileStore.hasActiveProfile()) return;
        if (this.isTunableInstrument() && !this.profileStore.isTutorialSeen('tuning_intro', this.deviceMode)) {
            this.openTutorialForMode('tuning_intro');
            return;
        }
        if (mode === 'notenflug' || mode === 'akkordninja' || mode === 'froschleiter' || mode === 'museumswaechter' || mode === 'bogentaucher' || mode === 'katzenparade' || mode === 'spiele') return;
        if (!this.profileStore.isTutorialSeen(mode, this.deviceMode)) {
            this.openTutorialForMode(mode);
        }
    }

    openTutorialForMode(mode) {
        const role = this.profileStore.getActiveProfile()?.role || 'student';
        const tutorial = getTutorialForMode(mode, role, this.deviceMode, this.playedInstrument);
        this.pendingTutorialMode = mode;
        const examples = pickTutorialExamples(mode, this.midiHandler.manifest);
        const isTuningPage = (mode === 'tuning_intro' || mode === 'tuner');
        this.ui.renderTutorialModal({
            tutorial,
            examples,
            showTunerButton: mode === 'tuning_intro' && this.isTunableInstrument(),
            showCelloTipsBox: isTuningPage && this.playedInstrument === 'cello',
            onSelectExample: (ex) => this.runTutorialExample(ex)
        });
    }

    openCelloTuningTips({ fromTutorial = false } = {}) {
        this.celloTipsFromTutorial = Boolean(fromTutorial);
        this.ui.openCelloTuningTipsModal({
            fromTutorial: this.celloTipsFromTutorial,
            showGoTuner: this.mode !== 'tuner' && this.playedInstrument !== 'piano'
        });
    }

    closeCelloTuningTips({ returnToTutorial = false } = {}) {
        const hadTutorial = this.celloTipsFromTutorial && Boolean(this.pendingTutorialMode);
        this.ui.setModalOpen('celloTuningTipsModal', false);
        if (returnToTutorial && hadTutorial) {
            this.celloTipsFromTutorial = false;
            this.ui.setModalOpen('tutorialModal', true);
            return;
        }
        this.celloTipsFromTutorial = false;
        if (hadTutorial) {
            this.closeTutorialModal(true);
            return;
        }
        this.maybeShowWhatsNew();
    }

    closeTutorialModal(markSeen = true, { checkWhatsNew = true } = {}) {
        this.ui.setModalOpen('tutorialModal', false);
        const finishedMode = this.pendingTutorialMode;
        if (markSeen && finishedMode) {
            this.profileStore.markTutorialSeen(finishedMode, this.deviceMode);
        }
        this.pendingTutorialMode = null;
        if (finishedMode === 'tuning_intro' && markSeen && checkWhatsNew && this.mode !== 'tuner') {
            this.maybeShowTutorialForMode(this.mode);
            if (!document.getElementById('tutorialModal')?.classList.contains('hidden')) {
                return;
            }
        }
        if (checkWhatsNew) this.maybeShowWhatsNew();
    }

    async runTutorialExample(ex) {
        this.closeTutorialModal(true, { checkWhatsNew: false });
        if (!ex) return;
        if (ex.type === 'tone' && ex.midi) {
            this.audioEngine.playReferenceTone(ex.midi, 1.0);
            return;
        }
        if (ex.type === 'midiInst' && ex.inst) {
            this.midiOut.setInstrument(ex.inst);
            const selInst = document.getElementById('selectAudioMidiInst');
            if (selInst) selInst.value = ex.inst;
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
            await this.loadManifestEntry(entry, { preserveMode: true });
        }
    }

    updateBeginnerGuide(showTimed = false) {
        const role = this.profileStore.getActiveProfile()?.role || 'student';
        const targetMidi = (this.mode === 'melody' && !this.melodyRunFinished)
            ? this.currentNotes[this.melodyIndex]
            : null;
        const melodyTarget = targetMidi !== null && targetMidi !== undefined
            ? this.midiHandler.midiToNoteName(targetMidi)
            : null;
        const text = getBeginnerGuideText(this.mode, {
            isMicRunning: this.audioEngine.isRunning,
            isRecording: this.recorder.isRecording || this.editorRecorder.isRecording,
            melodyTarget,
            role,
            deviceMode: this.deviceMode
        });
        this.ui.setBeginnerGuideText(text);
        if (showTimed) {
            this.ui.showBeginnerGuideTimed(10000);
        }
    }

    async playCurriculumEntry(item) {
        if (!item) return;
        const manifest = this.midiHandler.manifest || new Array();
        let idx = manifest.findIndex(m => m.path === item.key || m.name === item.name);
        let entry = idx >= 0 ? manifest[idx] : null;
        if (!entry) {
            const refreshed = await this.midiHandler.loadManifest();
            idx = refreshed.findIndex(m => m.path === item.key || m.name === item.name);
            entry = idx >= 0 ? refreshed[idx] : null;
        }
        if (!entry) {
            alert('Lektion wurde in den Aufzeichnungen nicht gefunden.');
            return;
        }
        const sel = document.getElementById('selectExercise');
        if (sel && idx >= 0) sel.value = String(idx);
        await this.loadManifestEntry(entry);
        this.setMode('melody');
    }

    async startNextCurriculumTask() {
        const openItem = this.profileStore.getCurriculum().find(c => !c.done);
        if (openItem) {
            await this.playCurriculumEntry(openItem);
        }
    }

    refreshProgressView() {
        const activeProf = this.profileStore.getActiveProfile();
        const targetId = this.viewingProgressProfileId || (activeProf ? activeProf.id : null);
        const targetProf = this.profileStore.listProfiles().find(p => p.id === targetId) || activeProf;
        const summary = this.profileStore.getSummary(this.midiHandler.manifest || new Array(), targetId);
        this.ui.renderCurriculumStartBanner(this.profileStore.getCurriculum(), this.mode);
        this.ui.renderProgressView({
            profileName: targetProf ? targetProf.name : 'Gast',
            role: targetProf ? targetProf.role : 'student',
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
            },
            onPlayCurriculum: (item) => this.playCurriculumEntry(item),
            onToggleCurriculumDone: (id) => {
                this.profileStore.toggleCurriculumDone(id, targetId);
                this.refreshProgressView();
                if (this.mode === 'teacher') this.refreshTeacherDashboard();
            },
            onDeleteCurriculum: (id) => {
                this.profileStore.removeCurriculumItem(id, targetId);
                this.refreshProgressView();
                if (this.mode === 'teacher') this.refreshTeacherDashboard();
            }
        });
    }

    refreshTeacherDashboard() {
        const active = this.profileStore.getActiveProfile();
        const manifest = this.midiHandler.manifest || new Array();
        const students = this.profileStore.listStudentProfiles().map(profile => ({
            profile,
            summary: this.profileStore.getSummary(manifest, profile.id)
        }));
        this.ui.renderTeacherDashboard({
            teacherName: active ? active.name : 'Lehrer',
            students,
            onOpenStudentCurriculum: (studentId) => {
                this.viewingProgressProfileId = studentId;
                this.setMode('progress');
            },
            onAssignExercise: (studentId) => {
                this.teacherQuickAssignStudentId = studentId;
                this.setMode('editor');
            }
        });
    }

    teacherCreateLesson(targetMode = 'editor') {
        this.teacherQuickAssignStudentId = '';
        this.setMode(targetMode === 'record' ? 'record' : 'editor');
    }

    teacherAddStudentPrompt() {
        const raw = window.prompt('Name des neuen Schülers / der neuen Schülerin:', '');
        if (!raw || !raw.trim()) return;
        const prevActiveId = this.profileStore.getActiveProfile()?.id || null;
        this.profileStore.createOrSelectProfile(raw.trim(), 'student');
        if (prevActiveId) this.profileStore.selectProfile(prevActiveId);
        this.syncProfileUI();
    }

    exportTeacherReport() {
        const active = this.profileStore.getActiveProfile();
        const manifest = this.midiHandler.manifest || new Array();
        const students = this.profileStore.listStudentProfiles().map(p => {
            const s = this.profileStore.getSummary(manifest, p.id);
            return {
                name: p.name,
                curriculum: this.profileStore.getCurriculum(p.id),
                summary: {
                    playedSongs: s.playedSongs,
                    totalRuns: s.totalRuns,
                    avgScore: s.avgScore,
                    bestScore: s.bestScore,
                    lastImported: s.lastImported
                },
                songStats: p.songStats || {}
            };
        });
        const payload = {
            exportedBy: active ? active.name : 'Lehrer',
            exportedAt: new Date().toISOString(),
            appVersion: APP_VERSION,
            students
        };
        const blob = new Blob(Array.of(JSON.stringify(payload, null, 2)), { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `CelloCoach_Lehrer_Export_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    async refreshAudioMidiPorts() {
        const res = await this.midiOut.initWebMidi();
        if (!res.supported) {
            this.ui.updateAudioMidiPorts(new Array(), res.reason);
        } else {
            const status = res.outputs.length > 0
                ? `🔌 ${res.outputs.length} externer MIDI-Port verfügbar (Web MIDI aktiv)`
                : '🎹 Interner Synth bereit (kein externer MIDI-Port angeschlossen)';
            this.ui.updateAudioMidiPorts(res.outputs, status);
        }
    }

    syncAudioMidiStudioUI() {
        const previewBase = Math.max(24, Math.min(108, 48 + this.midiOut.semitoneShift));
        const previewSeq = this.midiOut.buildArpSequence(previewBase);
        const names = previewSeq.map(m => this.midiHandler.midiToNoteName(m));
        const baseName = this.midiHandler.midiToNoteName(previewBase);
        const arpPreview = `Vorschau (Basis ${baseName}): ${names.join(' → ')}`;
        this.ui.updateAudioMidiStudioUI({
            semitoneShift: this.midiOut.semitoneShift,
            arpEnabled: this.midiOut.arpEnabled,
            arpPreview,
            adsr: {
                attack: this.midiOut.adsrAttackMs,
                decay: this.midiOut.adsrDecayMs,
                sustain: this.midiOut.adsrSustainPct,
                release: this.midiOut.adsrReleaseMs
            }
        });
    }

    updateAudioMidiSetting(key, val) {
        if (key === 'route') this.midiOut.setRouteMode(val);
        else if (key === 'instrument') this.midiOut.setInstrument(val);
        else if (key === 'port') this.midiOut.setExternalPortId(val);
        else if (key === 'channel') this.midiOut.setChannel(val);
        else if (key === 'octave') this.midiOut.setOctaveShift(val);
        else if (key === 'semitones') this.midiOut.setSemitoneShift(val);
        else if (key === 'hold') this.midiOut.setHoldFramesRequired(val);
        else if (key === 'arpBpm') this.midiOut.setArpBpm(val);
        else if (key === 'arpNoteValue') this.midiOut.setArpNoteValue(val);
        else if (key === 'arpSteps') this.midiOut.setArpSteps(val);
        else if (key === 'arpStepSize') this.midiOut.setArpStepSize(val);
        else if (key === 'arpRoot') this.midiOut.setArpRoot(val);
        else if (key === 'arpScale') this.midiOut.setArpScale(val);
        else if (key === 'adsrAttack') this.midiOut.setAdsr({ attack: val });
        else if (key === 'adsrDecay') this.midiOut.setAdsr({ decay: val });
        else if (key === 'adsrSustain') this.midiOut.setAdsr({ sustain: val });
        else if (key === 'adsrRelease') this.midiOut.setAdsr({ release: val });
        this.syncAudioMidiStudioUI();
    }

    openAboutModal() {
        const scrollArea = document.querySelector('#aboutModal .legal-scroll');
        if (scrollArea) scrollArea.scrollTop = 0;
        this.ui.setModalOpen('aboutModal', true);
    }

    openLegalModal() {
        const scrollArea = document.querySelector('#legalModal .legal-scroll');
        if (scrollArea) scrollArea.scrollTop = 0;
        this.ui.setModalOpen('legalModal', true);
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

    maybeShowWhatsNew() {
        if (!hasUnseenWhatsNew()) return;
        if (this.awaitingInitialDeviceChoice || !this.profileStore.hasActiveProfile()) return;
        const blockingIds = ['deviceModal', 'profileModal', 'tutorialModal', 'celloTuningTipsModal', 'calibrationSampleModal', 'freeUploadModal', 'aboutModal', 'legalModal', 'changelogModal', 'feedbackModal', 'settingsModal'];
        const hasBlockingModal = blockingIds.some((id) => {
            const el = document.getElementById(id);
            return el && !el.classList.contains('hidden');
        });
        if (hasBlockingModal) return;
        this.openWhatsNewModal();
    }

    openWhatsNewModal() {
        this.ui.renderWhatsNewModal({
            version: APP_VERSION,
            intro: WHATS_NEW_INTRO,
            items: WHATS_NEW_HIGHLIGHTS,
            onAction: (item) => this.handleWhatsNewAction(item)
        });
    }

    dismissWhatsNewModal() {
        markWhatsNewSeen();
        this.ui.setModalOpen('whatsNewModal', false);
    }

    handleWhatsNewAction(item) {
        this.dismissWhatsNewModal();
        if (!item) return;
        if (item.actionType === 'mode' && item.actionTarget) {
            this.setMode(item.actionTarget);
        } else if (item.actionType === 'calibration') {
            this.openCalibrationModal();
        } else if (item.actionType === 'celloTips') {
            this.openCelloTuningTips({ fromTutorial: false });
        } else if (item.actionType === 'changelog') {
            this.openChangelogModal();
        }
    }

    openSendToTeacherModal(defaultNote = '') {
        const prof = this.profileStore.getActiveProfile();
        const snap = this.lastMelodyRunSnapshot;
        const songName = this.currentExerciseMeta?.name || 'Cello-Übung';
        const wavBlob = (snap && snap.wavBlob) || this.rollingAudio.exportWavBlob(45) || this.recordAudioBlob || null;
        const notesCount = snap ? snap.notes.length : this.currentNotes.length;
        this.ui.openSendTeacherModal({
            studentName: prof ? prof.name : 'Gast',
            songName,
            score: snap ? snap.score : null,
            stars: snap ? snap.stars : '',
            avgAbsCents: snap ? snap.avgAbsCents : 0,
            noteCount: notesCount,
            hasAudio: Boolean(wavBlob),
            appVersion: APP_VERSION,
            defaultNote
        });
    }

    async exportTeacherSubmission(preferShare = true, studentNote = '') {
        const prof = this.profileStore.getActiveProfile();
        const snap = this.lastMelodyRunSnapshot;
        const songName = snap?.songName || this.currentExerciseMeta?.name || 'Cello-Übung';
        const songKey = snap?.songKey || this.currentExerciseKey || songName;
        const bpm = Number(document.getElementById('inputBpm')?.value) || this.metronome.bpm || 80;
        const micProfile = document.getElementById('selectMicMode')?.value || 'acoustic';

        const notesList = (snap && snap.notes && snap.notes.length > 0)
            ? snap.notes
            : this.currentMelodyNoteObjects.map((n, idx) => ({
                index: idx,
                midi: n.midi,
                durationBeats: n.durationBeats || 1,
                avgCents: 0,
                avgAbsCents: 0
            }));

        const wavBlob = (snap && snap.wavBlob) || this.rollingAudio.exportWavBlob(45) || this.recordAudioBlob || null;
        let audioWavBytes = null;
        if (wavBlob) {
            const ab = await wavBlob.arrayBuffer();
            audioWavBytes = new Uint8Array(ab);
        }

        const tempMidiRec = new MidiRecorder();
        tempMidiRec.loadFromNotes(notesList.map(n => ({ midi: n.midi, durationBeats: n.durationBeats || 1 })), bpm);
        const midiBytes = tempMidiRec.buildMidiBytes();

        const nowDate = new Date();
        const studentInfo = {
            studentName: prof ? prof.name : 'Gast',
            role: prof ? prof.role : 'student',
            roleLabel: ProfileStore.roleLabel(prof ? prof.role : 'student'),
            appVersion: APP_VERSION,
            referenceA4: this.audioEngine.referenceA4,
            micProfile,
            deviceInfo: typeof navigator !== 'undefined' ? navigator.userAgent : '',
            exportedAtIso: nowDate.toISOString(),
            exportedAtLocal: nowDate.toLocaleString('de-DE'),
            studentNote: String(studentNote || '').trim()
        };

        const scoreData = {
            songName,
            songKey,
            bpm,
            score: snap ? snap.score : null,
            stars: snap ? snap.stars : '',
            avgAbsCents: snap ? Number(snap.avgAbsCents.toFixed(1)) : null,
            avgPercent: snap ? snap.avgPercent : null,
            fluencyText: snap ? snap.fluencyText : null,
            notes: notesList
        };

        const zipBlob = await createSubmissionZip({
            studentInfo,
            scoreData,
            midiBytes,
            audioWavBytes
        });

        const safeStudent = (studentInfo.studentName || 'Schueler').replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'Schueler';
        const pad2 = (n) => String(n).padStart(2, '0');
        const dateStamp = `${nowDate.getFullYear()}-${pad2(nowDate.getMonth() + 1)}-${pad2(nowDate.getDate())}`;
        const safeSong = songName.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 28) || 'Song';
        const fileName = `CelloAbgabe_${safeStudent}_${dateStamp}_${safeSong}.zip`;
        const shareFile = new File(Array.of(zipBlob), fileName, { type: 'application/zip' });

        let sharedViaNative = false;
        if (preferShare && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
            try {
                if (!navigator.canShare || navigator.canShare({ files: Array.of(shareFile) })) {
                    await navigator.share({
                        title: `Cello-Abgabe: ${songName}`,
                        text: `Abgabe von ${studentInfo.studentName} (${scoreData.score !== null ? `${scoreData.score} Pkt` : 'Aufnahme'})`,
                        files: Array.of(shareFile)
                    });
                    sharedViaNative = true;
                }
            } catch (err) {
                if (err && err.name === 'AbortError') {
                    return;
                }
            }
        }

        if (!sharedViaNative) {
            const url = URL.createObjectURL(zipBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }

        this.ui.setModalOpen('sendTeacherModal', false);
        this.ui.setMelodyStatus(`📤 Abgabe "${fileName}" erstellt!`);
    }

    openImportSubmissionModal() {
        this.ui.openImportSubmissionModal();
    }

    async handleImportSubmissionFile(file) {
        try {
            const parsed = await parseSubmissionFile(file);
            if (this.importedAudioUrl) {
                URL.revokeObjectURL(this.importedAudioUrl);
                this.importedAudioUrl = null;
            }
            if (parsed.audioBlob) {
                this.importedAudioUrl = URL.createObjectURL(parsed.audioBlob);
            }
            this.importedSubmission = parsed;
            this.ui.renderImportedSubmissionReview({
                studentInfo: parsed.studentInfo,
                scoreData: parsed.scoreData,
                audioUrl: this.importedAudioUrl,
                noteFormatter: (m) => this.midiHandler.midiToNoteName(m),
                colorResolver: (c) => this.fretUI.getIntonationColor(c)
            });
        } catch (err) {
            alert('Import fehlgeschlagen: ' + err.message);
        }
    }

    openImportedInEditor() {
        if (!this.importedSubmission || !this.importedSubmission.scoreData) return;
        const { studentInfo, scoreData } = this.importedSubmission;
        const notes = Array.isArray(scoreData.notes) ? scoreData.notes : new Array();
        if (notes.length === 0) {
            alert('Diese Abgabe enthält keine Einzelnoten für den Editor.');
            return;
        }
        this.editorNotes = notes.map(n => {
            const item = { midi: Number(n.midi) || 48, durationBeats: Number(n.durationBeats) || 1 };
            if (typeof n.avgCents === 'number') item.avgCents = n.avgCents;
            if (typeof n.avgAbsCents === 'number') item.avgAbsCents = n.avgAbsCents;
            return item;
        });
        this.editorTracks = Array.of({
            id: 1,
            name: `Abgabe (${studentInfo.studentName || 'Schüler'})`,
            instrument: 'cello',
            muted: false,
            notes: this.editorNotes
        });
        this.activeEditorTrackIndex = 0;
        this.editorMultiTrackExpanded = false;
        this.editorAudioBlob = this.importedSubmission.audioBlob || null;
        this.editorBpm = Number(scoreData.bpm) || 80;
        this.editorTitle = `${studentInfo.studentName || 'Schüler'}: ${scoreData.songName || 'Abgabe'}`;
        this.setEditorSelection(new Array(), -1);
        this.ui.setModalOpen('importSubmissionModal', false);
        this.setMode('editor');
        this.ui.setEditorAudioState(Boolean(this.editorAudioBlob), false);
        const audioNote = this.editorAudioBlob ? ' · 🔊 Audio bereit' : '';
        this.ui.setEditorStatus(`📥 Abgabe "${this.editorTitle}" (${this.editorNotes.length} Noten${audioNote})`);
    }

    async togglePlayEditorAudio() {
        if (this.playbackMode === 'editorAudio') {
            this.stopAllPlayback();
            return;
        }
        if (!this.editorAudioBlob) return;
        this.stopAllPlayback();
        this.playbackMode = 'editorAudio';
        this.ui.setEditorAudioState(true, true);
        try {
            await this.wavPlayer.playBlob(this.editorAudioBlob, () => {
                this.playbackMode = null;
                this.ui.setEditorAudioState(Boolean(this.editorAudioBlob), false);
            });
        } catch (err) {
            this.stopAllPlayback();
            alert('Audio-Wiedergabe fehlgeschlagen: ' + err.message);
        }
    }

    saveImportedToProgress() {
        if (!this.importedSubmission) return;
        const { studentInfo, scoreData } = this.importedSubmission;
        const prevActive = this.profileStore.getActiveProfile()?.id || null;
        const studentName = studentInfo.studentName || 'Schüler';
        const prof = this.profileStore.createOrSelectProfile(studentName, 'student');

        if (scoreData.avgAbsCents !== null && scoreData.avgAbsCents !== undefined) {
            this.profileStore.recordRun({
                key: scoreData.songKey || scoreData.songName || 'abgabe',
                name: scoreData.songName || 'Schüler-Abgabe',
                category: 'Abgaben',
                difficulty: 1,
                difficultyLabel: 'Import',
                avgPercent: Number(scoreData.avgPercent ?? scoreData.avgAbsCents) || 0,
                avgAbsCents: Number(scoreData.avgAbsCents) || 0
            });
        }
        this.profileStore.setLastImportedMeta(prof.id, {
            songName: scoreData.songName || 'Schüler-Abgabe',
            score: Number(scoreData.score) || 0,
            avgAbsCents: Number(scoreData.avgAbsCents) || 0,
            date: studentInfo.exportedAtLocal || ''
        });
        if (prevActive && prevActive !== prof.id) {
            this.profileStore.selectProfile(prevActive);
        }
        this.syncProfileUI();
        this.ui.setModalOpen('importSubmissionModal', false);
        alert(`Fortschritt für "${studentName}" (${scoreData.songName || 'Abgabe'}) gespeichert!`);
    }

    async refreshAudioInputList() {
        try {
            const selectInput = document.getElementById('selectAudioInput');
            if (!selectInput || selectInput.options.length > 1) return;
            if (!navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== 'function') return;
            const devices = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput');
            this.ui.populateAudioDevices(devices);
        } catch (_) {}
    }

    async toggleAudio(deviceId, { deferAutoGain = false } = {}) {
        if (!this.audioEngine.isRunning) {
            try {
                const selectInput = document.getElementById('selectAudioInput');
                await this.audioEngine.start(selectInput ? (selectInput.value || deviceId) : deviceId);
                this.refreshAudioInputList();
                this.syncAudioProcessingMode();
                this.syncRollingAudioAttachment();
                this.ui.setAudioButtonState(true);
                this.lastSilentFrameRendered = false;
                this.syncWakeLock();
                this.updateBeginnerGuide();
                const gainCfg = this.profileStore.getGainConfig();
                const isFixedMode = Boolean(gainCfg && gainCfg.mode === 'fixed');
                if (!deferAutoGain && !this.sessionAutoGainShown && !isFixedMode) {
                    this.markSessionAutoGainShown();
                    await this.openAutoGainModal({ autoStart: true });
                }
                if (this.mode === 'melody' && !this.melodyRunFinished) {
                    this.armEarNoteWaitTimer();
                }
            } catch (err) {
                const name = err?.name || '';
                let hint = err?.message || 'Unbekannter Fehler';
                if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
                    hint = 'Mikrofon-Berechtigung verweigert. Bitte in den Browser-Website-Einstellungen (Chrome, Safari, Firefox, Edge) Mikrofon erlauben und neu versuchen.';
                } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
                    hint = 'Kein Mikrofon gefunden. Bitte Mikrofon anschließen oder in den Audio-Einstellungen ein Eingangsgerät wählen.';
                } else if (name === 'NotReadableError' || name === 'TrackStartError') {
                    hint = 'Mikrofon wird bereits von einer anderen App oder einem anderen Browser-Tab blockiert.';
                } else if (name === 'SecurityError') {
                    hint = 'Mikrofonzugriff erfordert eine sichere HTTPS-Verbindung (oder localhost).';
                }
                alert('Mikrofonzugriff fehlgeschlagen: ' + hint);
            }
        } else {
            if (this.audioRecorder.isRecording) {
                this.stopAudioRecording();
            }
            if (this.feedbackRecorder.isRecording) {
                this.stopFeedbackRecording();
            }
            if (this.freeUploadRecorder.isRecording) {
                this.stopFreeUploadRecording();
            }
            if (this.recordAudioRecorder.isRecording) {
                this.stopSessionAudioRecording();
            }
            this.rollingAudio.detach();
            this.clearEarNoteWaitTimer();
            this.midiOut.panic();
            this.audioEngine.stop();
            this.ui.setAudioButtonState(false);
            this.syncWakeLock();
            this.ui.resetDisplay();
            this.evaluateOpenStringTuningPrompt({ showBanner: true, resetAfter: true });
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
        this.ui.setEditorAudioState(Boolean(this.editorAudioBlob), false);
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

    async verifyFeedbackPasswordShared(password) {
        const pw = String(password || '');
        if (!pw) {
            throw new Error('Bitte Passwort eingeben.');
        }
        await this.feedbackService.verifyPassword(pw);
        this.feedbackPassword = pw;
        sessionStorage.setItem('cello_feedback_pw', pw);
        return pw;
    }

    async unlockFeedback(password) {
        this.ui.setFeedbackLockStatus('⏳ Prüfe Passwort...', true);
        try {
            await this.verifyFeedbackPasswordShared(password);
            this.ui.setFeedbackLockStatus('', false);
            this.ui.setFeedbackUnlocked(true);
        } catch (err) {
            this.ui.setFeedbackLockStatus(`❌ ${err.message}`, false);
        }
    }

    openCalibrationModal() {
        this.ui.setCalibrationLockStatus('', false);
        this.ui.setCalibrationSubmitBusy(false, '');
        if (!this.feedbackPassword) {
            this.ui.openCalibrationModal('lock');
            return;
        }
        if (this.completedCalibrationSample) {
            this.showCalibrationSubmitView();
            return;
        }
        const prof = this.profileStore.getActiveProfile();
        this.ui.openCalibrationModal('setup', {
            defaultSender: prof ? prof.name : '',
            defaultRole: prof?.role === 'teacher' ? 'teacher' : 'advanced'
        });
    }

    async unlockCalibration(password) {
        this.ui.setCalibrationLockStatus('⏳ Prüfe Passwort...', true);
        try {
            await this.verifyFeedbackPasswordShared(password);
            this.ui.setCalibrationLockStatus('', false);
            this.openCalibrationModal();
        } catch (err) {
            this.ui.setCalibrationLockStatus(`❌ ${err.message}`, false);
        }
    }

    async startCalibrationRun(cfg) {
        const isOther = cfg.instrumentId === 'other';
        const customName = String(cfg.customInstrument || '').trim();
        if (isOther && !customName) {
            this.ui.setCalibrationSetupStatus('Bitte gib den Namen deines Instruments ein.');
            return;
        }
        const instrumentLabel = isOther ? customName : String(cfg.optionLabel || cfg.instrumentId).trim();
        const roleLabels = {
            teacher: '👩‍🏫 Lehrer / Sehr sauber (Referenz)',
            advanced: '🎓 Fortgeschritten',
            beginner: '🎵 Einsteiger'
        };

        this.clearCalibrationSampleAudio();
        this.completedCalibrationSample = null;
        this.pendingCalibrationSample = {
            active: true,
            instrumentId: cfg.instrumentId,
            instrumentLabel,
            customInstrument: customName,
            playerRole: cfg.playerRole || 'teacher',
            roleLabel: roleLabels[cfg.playerRole] || 'Referenz',
            signalType: cfg.signalType || 'acoustic',
            signalLabel: String(cfg.signalLabel || 'Akustisch (über Mikrofon)').trim(),
            effectsUsed: cfg.effectsUsed || 'clean',
            effectsLabel: String(cfg.effectsLabel || 'Keine Effekte (Clean / Direkt)').trim(),
            sender: String(cfg.sender || '').trim() || instrumentLabel,
            note: String(cfg.note || '').trim()
        };

        const cDurIdx = this.midiHandler.manifest.findIndex(
            m => (m.path || '').includes('c_dur.mid') || (m.name || '').toLowerCase().includes('c-dur (2 oktaven')
        );
        const targetIdx = cDurIdx >= 0 ? cDurIdx : 0;

        this.ui.setModalOpen('calibrationSampleModal', false);
        this.melodyLoopEnabled = false;
        this.melodyEarEnabled = false;
        this.ui.setMelodyLoopUI?.(false);
        this.ui.setMelodyTrainerUI?.('normal');

        this.setMode('melody');
        const mainSel = document.getElementById('selectExercise');
        if (mainSel) mainSel.value = String(targetIdx);
        if (this.midiHandler.manifest[targetIdx]) {
            await this.loadManifestEntry(this.midiHandler.manifest[targetIdx], { preserveMode: true });
        }

        if (!this.audioEngine.isRunning) {
            await this.toggleAudio('', { deferAutoGain: true });
        }
        if (this.rollingAudio) {
            this.rollingAudio.clear();
        }
        this.ui.setCalibrationRunBanner(
            true,
            `Aufnahme für ${instrumentLabel}: Spiele „C-Dur (2 Oktaven)“ komplett bis zum letzten Ton durch!`
        );
    }

    cancelCalibrationRun() {
        this.pendingCalibrationSample = null;
        this.ui.setCalibrationRunBanner(false);
    }

    clearCalibrationSampleAudio() {
        if (this.calibAudioUrl) {
            URL.revokeObjectURL(this.calibAudioUrl);
            this.calibAudioUrl = null;
        }
    }

    discardCalibrationSample() {
        this.pendingCalibrationSample = null;
        this.completedCalibrationSample = null;
        this.clearCalibrationSampleAudio();
        this.ui.setCalibrationRunBanner(false);
        this.ui.setModalOpen('calibrationSampleModal', false);
    }

    async retryCalibrationRun() {
        const prev = this.completedCalibrationSample || this.pendingCalibrationSample;
        if (!prev) {
            this.openCalibrationModal();
            return;
        }
        await this.startCalibrationRun({
            instrumentId: prev.instrumentId,
            optionLabel: prev.instrumentLabel,
            customInstrument: prev.customInstrument,
            playerRole: prev.playerRole,
            signalType: prev.signalType,
            signalLabel: prev.signalLabel,
            effectsUsed: prev.effectsUsed,
            effectsLabel: prev.effectsLabel,
            sender: prev.sender,
            note: prev.note
        });
    }

    showCalibrationSubmitView() {
        const s = this.completedCalibrationSample;
        if (!s) return;
        this.ui.renderCalibrationSubmitSummary({
            instrumentLabel: s.instrumentLabel,
            roleLabel: s.roleLabel,
            signalLabel: s.signalLabel,
            effectsLabel: s.effectsLabel,
            note: s.note,
            score: s.score,
            stars: s.stars,
            avgAbsCents: s.avgAbsCents,
            noteCount: s.notes.length,
            appVersion: s.appVersion,
            micProfile: s.micProfile,
            refFreq: s.refFreq,
            wavUrl: s.wavUrl
        });
        this.ui.openCalibrationModal('submit');
    }

    async submitCalibrationSample() {
        const s = this.completedCalibrationSample;
        if (!s) return;
        this.ui.setCalibrationSubmitBusy(true, '⏳ Übermittle Referenz-Aufnahme...');
        const noteText = s.note ? `\nBeschreibung: ${s.note}` : '';
        const message = `Instrument-Referenz: ${s.instrumentLabel} (${s.roleLabel})\nBauart: ${s.signalLabel} · Effekte: ${s.effectsLabel}\nÜbung: ${s.songName}\nScore: ${s.score}/100 ${s.stars} · Ø ${s.avgAbsCents.toFixed(1)} Cent (${s.notes.length} Noten)\nApp-Version: ${s.appVersion} · Mikrofon: ${s.micProfile} · A4=${s.refFreq} Hz${noteText}`;

        try {
            await this.feedbackService.submitFeedback({
                password: this.feedbackPassword,
                sender: s.sender,
                category: 'Instrument-Referenz',
                message,
                wavBlob: s.wavBlob || null,
                meta: {
                    ...this.collectRecordingContextMeta(),
                    appVersion: s.appVersion,
                    playedInstrument: s.playedInstrument,
                    deviceMode: s.deviceMode,
                    calibrationSample: {
                        instrumentId: s.instrumentId,
                        instrumentLabel: s.instrumentLabel,
                        customInstrument: s.customInstrument,
                        playerRole: s.playerRole,
                        roleLabel: s.roleLabel,
                        signalType: s.signalType,
                        signalLabel: s.signalLabel,
                        effectsUsed: s.effectsUsed,
                        effectsLabel: s.effectsLabel,
                        description: s.note,
                        songName: s.songName,
                        songKey: s.songKey,
                        score: s.score,
                        stars: s.stars,
                        avgPercent: s.avgPercent,
                        avgAbsCents: s.avgAbsCents,
                        noteCount: s.notes.length,
                        notes: s.notes,
                        appVersion: s.appVersion,
                        micProfile: s.micProfile,
                        refFreq: s.refFreq,
                        capturedAtIso: s.capturedAtIso
                    }
                }
            });
            this.ui.setCalibrationSubmitBusy(false, '✅ Vielen Dank! Referenz-Aufnahme wurde übermittelt.');
            this.clearCalibrationSampleAudio();
            this.completedCalibrationSample = null;
        } catch (err) {
            if ((err.message || '').toLowerCase().includes('passwort')) {
                this.feedbackPassword = '';
                sessionStorage.removeItem('cello_feedback_pw');
                this.ui.openCalibrationModal('lock');
                this.ui.setCalibrationLockStatus(`❌ ${err.message}`, false);
                return;
            }
            this.ui.setCalibrationSubmitBusy(false, `❌ ${err.message}`);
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

    openFreeUploadModal() {
        const prof = this.profileStore.getActiveProfile();
        this.ui.setFreeUploadLockStatus('', false);
        this.ui.setFeedbackBufferAvailable(this.rollingAudio.hasAudio());
        this.ui.setFreeUploadSubmitBusy(false, '', Boolean(this.freeUploadBlob));
        this.ui.openFreeUploadModal({
            unlocked: Boolean(this.feedbackPassword),
            defaultSender: prof ? prof.name : ''
        });
    }

    closeFreeUploadModal() {
        if (this.freeUploadRecorder.isRecording) {
            this.stopFreeUploadRecording();
        }
        this.ui.setModalOpen('freeUploadModal', false);
    }

    async unlockFreeUpload(password) {
        this.ui.setFreeUploadLockStatus('⏳ Prüfe Passwort...', true);
        try {
            await this.verifyFeedbackPasswordShared(password);
            this.ui.setFreeUploadLockStatus('', false);
            this.openFreeUploadModal();
        } catch (err) {
            this.ui.setFreeUploadLockStatus(`❌ ${err.message}`, false);
        }
    }

    async toggleFreeUploadRecording() {
        if (!this.freeUploadRecorder.isRecording) {
            if (this.audioRecorder.isRecording) this.stopAudioRecording();
            if (this.feedbackRecorder.isRecording) this.stopFeedbackRecording();
            this.clearFreeUploadAudio();
            if (!this.audioEngine.isRunning) {
                await this.toggleAudio('', { deferAutoGain: true });
            }
            if (!this.audioEngine.isRunning || !this.audioEngine.audioCtx || !this.audioEngine.inputMerger) {
                return;
            }
            this.freeUploadRecorder.start(this.audioEngine.audioCtx, this.audioEngine.inputMerger, 45, (result) => {
                if (result) {
                    this.freeUploadBlob = result.blob;
                    this.freeUploadUrl = result.url;
                    this.freeUploadMeta = {
                        source: 'live_recording',
                        durationSec: result.durationSec,
                        sampleRate: result.sampleRate,
                        sizeKb: Math.round(result.blob.size / 1024)
                    };
                    this.ui.setFreeUploadAudioState(false, `✅ Aufnahme bereit (${result.durationSec.toFixed(1)}s · ${this.freeUploadMeta.sizeKb} KB)`, result.url);
                }
            });
            this.ui.setFreeUploadAudioState(true, '🔴 Freie Aufnahme läuft (max. 45s)...', null);
        } else {
            this.stopFreeUploadRecording();
        }
    }

    stopFreeUploadRecording() {
        const result = this.freeUploadRecorder.stop();
        if (result && result.blob) {
            this.freeUploadBlob = result.blob;
            this.freeUploadUrl = result.url;
            this.freeUploadMeta = {
                source: 'live_recording',
                durationSec: result.durationSec,
                sampleRate: result.sampleRate,
                sizeKb: Math.round(result.blob.size / 1024)
            };
            this.ui.setFreeUploadAudioState(false, `✅ Aufnahme bereit (${result.durationSec.toFixed(1)}s · ${this.freeUploadMeta.sizeKb} KB)`, result.url);
        } else {
            this.ui.setFreeUploadAudioState(false, 'Keine Audiodaten aufgezeichnet', null);
        }
    }

    useBufferedAudioInFreeUpload() {
        if (this.freeUploadRecorder.isRecording) this.stopFreeUploadRecording();
        const blob = this.rollingAudio.exportWavBlob(35);
        if (!blob) return;

        this.clearFreeUploadAudio();
        this.freeUploadBlob = blob;
        this.freeUploadUrl = URL.createObjectURL(blob);
        const durSec = Number(Math.min(35, this.rollingAudio.getDurationSec()).toFixed(1));
        const sizeKb = Math.round(blob.size / 1024);
        this.freeUploadMeta = {
            source: 'rolling_buffer',
            durationSec: durSec,
            sampleRate: this.rollingAudio.sampleRate || 48000,
            sizeKb
        };
        this.ui.setFreeUploadAudioState(false, `✅ Puffer übernommen (${durSec}s · ${sizeKb} KB)`, this.freeUploadUrl);
    }

    handleFreeUploadFile(file) {
        if (!file) return;
        const maxRawBytes = 5_400_000; // ergibt ~7,2 MB Base64 (< 7,5 MB Worker-Limit)
        if (file.size > maxRawBytes) {
            this.ui.setFreeUploadAudioStatus(`❌ Datei zu groß (${(file.size / 1024 / 1024).toFixed(1)} MB · max. 5,2 MB WAV)`);
            return;
        }
        this.clearFreeUploadAudio();
        this.freeUploadBlob = file;
        this.freeUploadUrl = URL.createObjectURL(file);
        const sizeKb = Math.round(file.size / 1024);
        this.freeUploadMeta = {
            source: 'file_upload',
            fileName: file.name,
            sizeKb
        };
        this.ui.setFreeUploadAudioState(false, `✅ Datei geladen: ${file.name} (${sizeKb} KB)`, this.freeUploadUrl);
    }

    clearFreeUploadAudio() {
        if (this.freeUploadRecorder.isRecording) {
            this.freeUploadRecorder.stop();
        }
        if (this.freeUploadUrl) {
            URL.revokeObjectURL(this.freeUploadUrl);
            this.freeUploadUrl = null;
        }
        this.freeUploadRecorder.clear();
        this.freeUploadBlob = null;
        this.freeUploadMeta = null;
        this.ui.setFreeUploadAudioState(false, 'Noch keine Aufnahme ausgewählt', null);
    }

    async submitFreeUpload({ sender = '', note = '' } = {}) {
        if (this.freeUploadRecorder.isRecording) {
            this.stopFreeUploadRecording();
        }
        if (!this.freeUploadBlob) {
            this.ui.setFreeUploadSubmitBusy(false, 'Bitte zuerst eine Aufnahme starten, Puffer übernehmen oder .wav wählen.', false);
            return;
        }
        const cleanNote = String(note || '').trim();
        const message = cleanNote
            ? `Freier Audio-Upload: ${cleanNote}`
            : 'Freier Audio-Upload (freies Spiel · ohne Übungs-Vorgabe)';

        this.ui.setFreeUploadSubmitBusy(true, '⏳ Sende freie Aufnahme...', true);
        try {
            await this.feedbackService.submitFeedback({
                password: this.feedbackPassword,
                sender: String(sender || '').trim() || 'Gast',
                category: 'Freier-Upload',
                message,
                wavBlob: this.freeUploadBlob,
                meta: {
                    ...this.collectRecordingContextMeta(),
                    appVersion: APP_VERSION,
                    freeUpload: this.freeUploadMeta || { source: 'unknown' }
                }
            });
            this.clearFreeUploadAudio();
            const noteInput = document.getElementById('inputFreeUploadNote');
            if (noteInput) noteInput.value = '';
            this.ui.setFreeUploadSubmitBusy(false, '✅ Vielen Dank! Freie Aufnahme wurde übermittelt.', false);
        } catch (err) {
            if ((err.message || '').toLowerCase().includes('passwort')) {
                this.feedbackPassword = '';
                sessionStorage.removeItem('cello_feedback_pw');
                this.openFreeUploadModal();
                this.ui.setFreeUploadLockStatus(`❌ ${err.message}`, false);
                return;
            }
            this.ui.setFreeUploadSubmitBusy(false, `❌ ${err.message}`, Boolean(this.freeUploadBlob));
        }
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

    handleUpdateAvailable(remoteVersion) {
        if (!remoteVersion || this.dismissedUpdateVersion === remoteVersion) return;
        this.latestNotifiedVersion = remoteVersion;
        this.ui.showUpdateNotification(remoteVersion);
    }

    dismissUpdateNotification() {
        this.dismissedUpdateVersion = this.latestNotifiedVersion || null;
        this.ui.hideUpdateNotification();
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
                this.evaluateOpenStringTuningPrompt({ showBanner: true, resetAfter: true });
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
        this.evaluateOpenStringTuningPrompt({ showBanner: this.mode !== 'tuner', resetAfter: true });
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
        this.pendingSaveSource = 'record';
        const role = this.profileStore.getActiveProfile()?.role || 'student';
        this.ui.openSaveLessonModal('Meine Übung 1', this.profileStore.listStudentProfiles(), role === 'teacher');
    }

    async confirmSaveLesson({ title, targetProfileId = '', targetScore = 75, note = '' }) {
        const cleanTitle = String(title || '').trim();
        if (!cleanTitle) return;
        this.ui.setModalOpen('saveLessonModal', false);
        const source = this.pendingSaveSource;
        this.pendingSaveSource = null;

        try {
            let savedEntry = null;
            const posMeta = {
                pos: this.fretUI.currentPosition,
                minFret: this.fretUI.minFret,
                maxFret: this.fretUI.maxFret
            };
            if (source === 'editor') {
                this.syncActiveTrackNotesRef();
                const bpm = Number(document.getElementById('inputBpm')?.value) || this.editorBpm || 80;
                const nonEmptyTracks = this.editorTracks.filter(t => t.notes && t.notes.length > 0);
                let editorBytes = null;
                if (nonEmptyTracks.length > 1) {
                    editorBytes = this.editorPlayer.buildMultiTrackMidiBytes(nonEmptyTracks, bpm);
                } else {
                    const trackInst = nonEmptyTracks[0]?.instrument || document.getElementById('selectEditorInstrument')?.value || 'cello';
                    this.editorPlayer.loadFromNotes(this.editorNotes, bpm);
                    editorBytes = this.editorPlayer.buildMidiBytes(trackInst);
                }
                savedEntry = await this.editorPlayer.saveToAppLibrary(cleanTitle, posMeta, editorBytes);
                this.editorTitle = cleanTitle;
            } else {
                savedEntry = await this.recorder.saveToAppLibrary(cleanTitle, posMeta);
            }

            const manifest = await this.midiHandler.loadManifest();
            this.ui.populateExercises(manifest);

            let assignText = '';
            if (targetProfileId && savedEntry) {
                const author = this.profileStore.getActiveProfile()?.name || 'Lehrer';
                const assignedCount = this.profileStore.assignCurriculumItem(targetProfileId, {
                    key: savedEntry.path || cleanTitle,
                    name: cleanTitle,
                    category: 'Aufzeichnungen',
                    targetScore,
                    note,
                    assignedBy: author
                });
                if (assignedCount > 0) {
                    assignText = ` + in ${assignedCount} Schüler-Lehrplan eingetragen!`;
                }
            }

            const statusMsg = `✅ "${cleanTitle}" gespeichert${assignText}`;
            if (source === 'editor') this.ui.setEditorStatus(statusMsg);
            else this.ui.setRecordState(false, statusMsg);
            this.syncProfileUI();
        } catch (err) {
            alert(err.message);
        }
    }

    async loadManifestEntry(entry, { preserveMode = true } = {}) {
        this.stopAllPlayback();
        if (this.mode === 'position' && this.currentExerciseKey) {
            this.evaluateOpenStringTuningPrompt({ showBanner: true, resetAfter: true });
        } else {
            this.resetOpenStringMonitor();
        }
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
        this.melodyEarCompletedRuns = 0;
        this.melodyEarSkippedThisRun = false;
        this.syncMelodyTrainerControls();
        this.resetPlayState();
        this.fretUI.setPositionContext(entry.pos || 1, entry.minFret || 1, entry.maxFret || 6);

        if (!preserveMode && this.mode !== 'record') {
            this.setMode(entry.mode || 'position');
        } else {
            this.ui.setMelodyFeedbackTrend(this.loadMelodyProgress(this.currentExerciseKey));
            this.updateEngineContext();
            this.updateBeginnerGuide();
            this.renderVisuals();
            if (this.mode === 'notenflug' && this.noteFlightGame && !this.noteFlightGame.running) {
                this.noteFlightGame.loadSong(this.currentMelodyNoteObjects, entry.name);
                if (entry.preferredTheme) {
                    const t = this.noteFlightGame.setTheme(entry.preferredTheme);
                    this.ui.setNoteFlightThemeUI(this.noteFlightThemeMode, t.id);
                    const previewCanvas = document.getElementById('noteFlightThemePreview');
                    if (previewCanvas) this.noteFlightGame.renderPreview(previewCanvas);
                }
                this.noteFlightGame.render(performance.now());
                const backing = describeBackingForEntry(entry, entry.bpm || 100, this.noteFlightGame.themeId);
                this.ui.setNoteFlightBackingLabel(backing.label);
            }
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
            this.melodyEarCompletedRuns = 0;
            this.melodyEarSkippedThisRun = false;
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
            this.clearEarNoteWaitTimer();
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
                    this.armEarNoteWaitTimer();
                    this.renderVisuals();
                },
                instrument
            );
        } else {
            this.stopAllPlayback();
            this.armEarNoteWaitTimer();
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
            octaveMatch: this.melodyOctaveMatch,
            earEnabled: this.melodyEarEnabled,
            earRunCount: this.melodyEarCompletedRuns
        });
    }

    isEarChallengeActive() {
        return this.mode === 'melody'
            && this.melodyEarEnabled
            && !this.melodyEarSkippedThisRun
            && !this.melodyLoopEnabled
            && this.melodyEarCompletedRuns >= 2
            && (!this.melodyRunFinished || this.melodyLastRunWasEar);
    }

    syncEarModeUI() {
        const active = this.isEarChallengeActive();
        if (!active) {
            this.ui.setEarModeUI(false);
            return;
        }
        if (this.melodyRunFinished) {
            this.ui.setEarModeUI(true, {
                statusText: '✅ 3. Durchlauf ausgewertet – sieh dir unten Flüssigkeit & Übetipps an.',
                cuePercent: 100,
                isPlayingCue: false
            });
            return;
        }
        const status = this.audioEngine.isRunning
            ? 'Höre hin und finde den Ton – nach 1 Sekunde hilft ein sanfter Referenzton.'
            : 'Starte oben 🎤 Mikrofon und finde den Zielton nach Gehör.';
        this.ui.setEarModeUI(true, {
            statusText: status,
            cuePercent: 0,
            isPlayingCue: false
        });
    }

    toggleMelodyEarMode() {
        this.melodyEarEnabled = !this.melodyEarEnabled;
        this.melodyEarCompletedRuns = 0;
        this.melodyEarSkippedThisRun = false;
        this.clearEarNoteWaitTimer();
        this.syncMelodyTrainerControls();
        this.syncEarModeUI();
        this.renderVisuals();
    }

    skipMelodyEarRun() {
        this.melodyEarSkippedThisRun = true;
        this.clearEarNoteWaitTimer();
        this.syncEarModeUI();
        this.renderVisuals();
    }

    disableMelodyEarMode() {
        this.melodyEarEnabled = false;
        this.melodyEarCompletedRuns = 0;
        this.melodyEarSkippedThisRun = false;
        this.clearEarNoteWaitTimer();
        this.syncMelodyTrainerControls();
        this.syncEarModeUI();
        this.renderVisuals();
    }

    clearEarNoteWaitTimer() {
        if (this.melodyNoteHelpTimer) {
            clearTimeout(this.melodyNoteHelpTimer);
            this.melodyNoteHelpTimer = null;
        }
        if (this.melodyNoteCueInterval) {
            clearInterval(this.melodyNoteCueInterval);
            this.melodyNoteCueInterval = null;
        }
        this.melodyNoteHelpTriggered = false;
        this.audioEngine.stopGradualReferenceTone();
    }

    armEarNoteWaitTimer() {
        this.clearEarNoteWaitTimer();
        this.melodyNoteStartMs = performance.now();
        if (!this.isEarChallengeActive() || this.melodyRunFinished || !this.audioEngine.isRunning || this.melodyPlayer.isPlaying) {
            if (this.isEarChallengeActive() && !this.melodyRunFinished) {
                this.ui.setEarModeStatus('Starte oben 🎤 Mikrofon und finde den Zielton nach Gehör.', 0, false);
            }
            return;
        }

        const startMs = this.melodyNoteStartMs;
        this.ui.setEarModeStatus('Warte auf deinen Ton … (Hörhilfe in 1s)', 0, false);

        this.melodyNoteCueInterval = setInterval(() => {
            if (!this.isEarChallengeActive() || this.melodyRunFinished || this.melodyNoteHelpTriggered) {
                if (this.melodyNoteCueInterval) {
                    clearInterval(this.melodyNoteCueInterval);
                    this.melodyNoteCueInterval = null;
                }
                return;
            }
            const pct = Math.min(100, ((performance.now() - startMs) / 1000) * 100);
            this.ui.setEarModeStatus('Warte auf deinen Ton …', pct, false);
        }, 100);

        this.melodyNoteHelpTimer = setTimeout(() => {
            this.melodyNoteHelpTimer = null;
            if (this.melodyNoteCueInterval) {
                clearInterval(this.melodyNoteCueInterval);
                this.melodyNoteCueInterval = null;
            }
            if (!this.isEarChallengeActive() || this.melodyRunFinished || !this.audioEngine.isRunning || this.melodyPlayer.isPlaying) {
                return;
            }
            this.melodyNoteHelpTriggered = true;
            const targetMidi = this.currentNotes[this.melodyIndex];
            if (targetMidi !== undefined) {
                this.audioEngine.startGradualReferenceTone(targetMidi, { fadeInSec: 2.4, maxGain: 0.16, holdSec: 5.0 });
                const noteName = this.midiHandler.midiToNoteName(targetMidi);
                this.ui.setEarModeStatus(`🔊 Referenzton ${noteName} wird langsam lauter eingeblendet …`, 100, true);
            }
        }, 1000);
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

    setMelodyTrainerPreset(preset = 'normal') {
        const clean = String(preset || 'normal');
        const nextTempo = (clean === 'tempo' || clean === 'tempo_octave');
        const nextOctave = (clean === 'octave' || clean === 'tempo_octave');
        const nextEar = (clean === 'ear');

        this.melodyTempoTrainer = nextTempo;
        this.melodyOctaveMatch = nextOctave;
        this.audioEngine.setOctaveMatch(nextOctave);

        if (nextEar !== this.melodyEarEnabled) {
            this.melodyEarEnabled = nextEar;
            this.melodyEarCompletedRuns = 0;
            this.melodyEarSkippedThisRun = false;
            this.clearEarNoteWaitTimer();
        }
        this.syncMelodyTrainerControls();
        this.syncEarModeUI();
        this.renderVisuals();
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
        if (this.mode === 'progress') {
            this.refreshProgressView();
        }
        return updated ? updated.history : new Array();
    }

    resetPlayState() {
        this.clearEarNoteWaitTimer();
        this.melodyEarSkippedThisRun = false;
        this.melodyLastRunWasEar = false;
        const range = this.getMelodyRangeIndices();
        this.melodyIndex = range.start;
        this.currentNoteSamples = new Array();
        this.melodyRunResults = new Array();
        this.melodyRunFinished = false;
        this.melodySilenceEvalActive = false;
        this.melodySilenceFrames = 0;
        this.melodySilenceEnteredMs = 0;
        this.waitingForRetrigger = false;
        this.melodyPrevFinishedMidi = null;
        this.silenceFrames = 0;
        this.lastCelebratedMidi = null;
        this.ui.setMelodyRunFeedback({ finished: false });
        this.ui.setMelodyFeedbackTrend(this.loadMelodyProgress(this.currentExerciseKey));
        this.syncEarModeUI();
        this.armEarNoteWaitTimer();
    }

    completeMelodyRun() {
        this.clearEarNoteWaitTimer();
        const wasEarRun = this.isEarChallengeActive();
        this.melodyLastRunWasEar = wasEarRun;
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
        const tol = this.getToleranceForCurrentContext();
        const effectiveAbsCents = tol.relaxed
            ? Math.max(0, avgAbsCents - Math.round(tol.good * 0.45))
            : avgAbsCents;
        const score = ProfileStore.computeScore(effectiveAbsCents);
        const stars = ProfileStore.scoreToStars(score);

        let fluencyText = null;
        let worstLabel = 'Höchste Abweichung:';
        let workNotes = valid
            .slice()
            .sort((a, b) => b.avgAbsCents - a.avgAbsCents)
            .slice(0, 3);

        if (this.melodyEarEnabled && !this.melodyLoopEnabled && !this.melodyEarSkippedThisRun) {
            this.melodyEarCompletedRuns++;
        }

        if (wasEarRun) {
            const playBpm = Number(document.getElementById('inputBpm')?.value) || this.metronome.bpm || 80;
            let fluencySum = 0;
            let noHintCount = 0;
            let waitSum = 0;

            const scoredNotes = valid.map(item => {
                const durBeats = this.currentMelodyNoteObjects[item.index]?.durationBeats || 1;
                const beatMs = (durBeats * 60000) / Math.max(30, playBpm);
                const idealMs = Math.max(950, beatMs * 1.25);
                const waitMs = Number(item.waitMs) || 0;
                const usedHint = Boolean(item.usedHint);
                waitSum += waitMs;
                if (!usedHint) noHintCount++;

                const over = Math.max(0, waitMs - idealMs);
                const noteFluency = (!usedHint && waitMs <= idealMs)
                    ? 100
                    : Math.max(10, Math.round(100 - (usedHint ? 18 : 0) - over / 45));
                fluencySum += noteFluency;

                const needScore = item.avgAbsCents * 1.6 + (usedHint ? 22 : 0) + Math.max(0, (waitMs - 1000) / 120);
                const signedCents = Math.round(item.avgCents);
                const centText = `${signedCents >= 0 ? '+' : ''}${signedCents}c`;
                const waitSec = (waitMs / 1000).toFixed(1).replace('.', ',');
                const reasonText = usedHint
                    ? `Hörhilfe nach ${waitSec} s · ${centText}`
                    : (waitMs > 1200 ? `gezögert (${waitSec} s) · ${centText}` : centText);

                return Object.assign({}, item, { needScore, reasonText });
            });

            const fluencyPct = Math.round(fluencySum / valid.length);
            const avgWaitSec = (waitSum / valid.length / 1000).toFixed(1).replace('.', ',');
            const fluencyGrade = fluencyPct >= 85 ? 'Sehr flüssig' : (fluencyPct >= 65 ? 'Gut im Fluss' : 'Noch stockend');
            fluencyText = `👂 Gehör-Auswertung (3. Lauf): ${fluencyGrade} (${fluencyPct} % · ${noHintCount}/${valid.length} ohne Hörhilfe · Ø ${avgWaitSec} s/Ton)`;
            worstLabel = 'Daran arbeiten:';
            const needingWork = scoredNotes
                .filter(n => n.usedHint || n.avgAbsCents > 10 || (n.waitMs || 0) > 1200)
                .sort((a, b) => b.needScore - a.needScore);
            workNotes = (needingWork.length > 0 ? needingWork : scoredNotes.slice().sort((a, b) => b.needScore - a.needScore)).slice(0, 3);
        } else if (this.melodyEarEnabled && !this.melodyLoopEnabled) {
            if (this.melodyEarCompletedRuns === 1) {
                fluencyText = '👂 Gehör-Challenge (1/3 geschafft): Noch 1 Durchlauf mit Griffbrett.';
            } else if (this.melodyEarCompletedRuns === 2) {
                fluencyText = '👂 Gehör-Challenge (2/3 geschafft): Ab dem nächsten Durchlauf wird das Griffbrett ausgeblendet!';
            }
        }

        this.ui.setMelodyRunFeedback({
            finished: true,
            score,
            stars,
            avgPercent,
            avgAbsCents,
            totalNotes: valid.length,
            fluencyText,
            worstLabel,
            top3: workNotes,
            noteFormatter: (midi) => this.midiHandler.midiToNoteName(midi),
            colorResolver: (cents) => this.fretUI.getIntonationColor(cents)
        });

        if (!this.melodyLoopEnabled && this.currentExerciseKey) {
            const trend = this.saveMelodyProgress(this.currentExerciseKey, avgPercent, avgAbsCents);
            this.ui.setMelodyFeedbackTrend(trend);
        }

        const wavSnapshot = this.rollingAudio.exportWavBlob(45);
        this.lastMelodyRunSnapshot = {
            songName: this.currentExerciseMeta?.name || 'Melodie',
            songKey: this.currentExerciseKey || '',
            score,
            stars,
            avgPercent,
            avgAbsCents,
            fluencyText,
            wavBlob: wavSnapshot,
            notes: valid.map(v => ({
                index: v.index,
                midi: v.midi,
                noteName: this.midiHandler.midiToNoteName(v.midi),
                durationBeats: this.currentMelodyNoteObjects[v.index]?.durationBeats || 1,
                avgCents: Number(v.avgCents.toFixed(1)),
                avgAbsCents: Number(v.avgAbsCents.toFixed(1)),
                sampleCount: v.sampleCount || 0,
                waitMs: v.waitMs || 0,
                usedHint: Boolean(v.usedHint)
            }))
        };

        if (this.pendingCalibrationSample?.active) {
            const pend = this.pendingCalibrationSample;
            pend.active = false;
            this.ui.setCalibrationRunBanner(false);
            const calibWav = this.rollingAudio.exportWavBlob(35) || wavSnapshot || null;
            this.clearCalibrationSampleAudio();
            this.calibAudioUrl = calibWav ? URL.createObjectURL(calibWav) : null;
            this.completedCalibrationSample = {
                ...pend,
                ...this.lastMelodyRunSnapshot,
                wavBlob: calibWav,
                wavUrl: this.calibAudioUrl,
                appVersion: APP_VERSION,
                micProfile: document.getElementById('selectMicMode')?.value || 'acoustic',
                refFreq: this.audioEngine.referenceA4,
                playedInstrument: this.playedInstrument,
                deviceMode: this.deviceMode,
                capturedAtIso: new Date().toISOString()
            };
            this.showCalibrationSubmitView();
        }

        if (this.melodyTempoTrainer) {
            const curBpm = Number(document.getElementById('inputBpm')?.value) || this.metronome.bpm || 80;
            const nextBpm = Math.min(240, curBpm + 5);
            this.metronome.setBpm(nextBpm);
            this.ui.setBpmValue(nextBpm);
        }
        this.syncMelodyTrainerControls();
        this.syncEarModeUI();
        this.updateEngineContext();
        this.evaluateOpenStringTuningPrompt({ showBanner: true, resetAfter: true });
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
        const leavingMode = this.mode;
        if (leavingMode === 'position' && newMode !== 'tuner' && newMode !== 'position') {
            this.evaluateOpenStringTuningPrompt({ showBanner: true, resetAfter: true });
        }
        if ((newMode === 'notenflug' || newMode === 'akkordninja' || newMode === 'froschleiter' || newMode === 'museumswaechter' || newMode === 'bogentaucher' || newMode === 'katzenparade') && this.mode !== 'notenflug' && this.mode !== 'akkordninja' && this.mode !== 'froschleiter' && this.mode !== 'museumswaechter' && this.mode !== 'bogentaucher' && this.mode !== 'katzenparade') {
            this.previousModeBeforeGame = this.mode || 'position';
        }
        if (newMode !== 'notenflug' && this.noteFlightGame) {
            if (this.noteFlightGame.running && newMode !== 'tuner') {
                this.evaluateOpenStringTuningPrompt({ showBanner: true, resetAfter: true });
            }
            this.noteFlightGame.stopLoop();
        }
        if (newMode !== 'notenflug' && this.noteFlightAudio) {
            this.noteFlightAudio.release();
        }
        if (newMode !== 'akkordninja' && this.chordNinjaGame) {
            if (this.chordNinjaGame.running && newMode !== 'tuner') {
                this.evaluateOpenStringTuningPrompt({ showBanner: true, resetAfter: true });
            }
            this.chordNinjaGame.stopLoop();
        }
        if (newMode !== 'froschleiter' && this.frogLadderGame) {
            if (this.frogLadderGame.running && newMode !== 'tuner') {
                this.evaluateOpenStringTuningPrompt({ showBanner: true, resetAfter: true });
            }
            this.frogLadderGame.stopLoop();
            this.frogLadderGame.soundFx?.release?.();
        }
        if (newMode !== 'museumswaechter' && this.museumGame) {
            this.museumGame.stop();
        }
        if (newMode !== 'bogentaucher' && this.bogenTaucherGame) {
            this.bogenTaucherGame.stop();
        }
        if (newMode !== 'katzenparade' && this.katzenParadeGame) {
            this.katzenParadeGame.stop();
        }
        if (newMode !== 'record' && (this.isCountingIn || this.countInDelayTimer)) {
            this.cancelCountIn();
        }
        if (newMode !== 'record' && this.recorder.isRecording) {
            this.stopRecordingSession(`Aufnahme gestoppt (${this.recorder.recordedNotes.length} Noten)`);
        }
        if (newMode !== 'editor' && this.editorRecorder.isRecording) {
            this.stopEditorRecording();
        }
        if (newMode !== 'melody') {
            this.clearEarNoteWaitTimer();
        }
        if (newMode !== 'audiomidi') {
            this.midiOut.releaseAudio(this.audioEngine.audioCtx);
        }
        this.stopAllPlayback();
        this.mode = newMode;
        this.syncAudioProcessingMode();
        this.syncRollingAudioAttachment();
        if (newMode === 'audiomidi') {
            this.midiOut.setReferenceFrequency(this.audioEngine.referenceA4);
            this.refreshAudioMidiPorts();
            this.syncAudioMidiStudioUI();
            this.ui.updateAudioMidiMonitor({ midi: null });
        }
        if (newMode === 'editor' && this.editorNotes.length === 0 && this.recorder.recordedNotes.length > 0) {
            this.syncEditorFromRecorder();
        }
        if (newMode === 'tuner') {
            this.tunerTunedStrings = {};
            this.tunerStringTelemetry = {};
            this.resetOpenStringMonitor();
            this.ui.setRetuneReminderBanner(false);
            this.ui.updateTunerStringsPanel({
                refFreq: this.audioEngine.referenceA4,
                tunedMap: this.tunerTunedStrings
            });
            this.applySavedInstrumentCalibration(this.playedInstrument);
        }
        if (newMode === 'progress') {
            this.refreshProgressView();
        }
        if (newMode === 'teacher') {
            this.refreshTeacherDashboard();
        }
        this.resetPlayState();
        this.syncToleranceContext();
        this.ui.updateModeLayout(newMode);
        this.ui.updateDeviceModeUI(this.deviceMode, newMode);
        this.syncInstrumentAndMenuUI();
        this.ui.setEditorAudioState(Boolean(this.editorAudioBlob), false);
        this.syncEditorTracksUI();
        this.ui.setHistoryViewState(newMode, this.showLiveHistory, this.historyRows);
        this.ui.renderCurriculumStartBanner(this.profileStore.getCurriculum(), newMode);
        this.updateEditorSelectionUI();
        this.updateEngineContext();
        this.updateBeginnerGuide(true);
        this.renderVisuals();
        if (newMode === 'notenflug') {
            this.openNoteFlightStartPopup();
        } else if (newMode === 'akkordninja') {
            this.openChordNinjaStartPopup();
        } else if (newMode === 'froschleiter') {
            this.openFrogLadderStartPopup();
        } else if (newMode === 'museumswaechter') {
            this.openMuseumStartPopup();
        } else if (newMode === 'bogentaucher') {
            this.openBogenTaucherStartPopup();
        } else if (newMode === 'katzenparade') {
            this.openKatzenParadeStartPopup();
        } else if (newMode === 'spiele') {
            this.openGamesHubModal();
        }
        this.maybeShowTutorialForMode(newMode);
    }

    loadSeenGameTips() {
        try {
            const raw = localStorage.getItem('celloCoachSeenGameTips_v1');
            return raw ? (JSON.parse(raw) || {}) : {};
        } catch (_) {
            return {};
        }
    }

    hasSeenGameTip(tipId) {
        return Boolean(this.seenGameTips && this.seenGameTips[tipId]);
    }

    markGameTipSeen(tipId) {
        if (!tipId) return;
        this.seenGameTips = this.seenGameTips || {};
        this.seenGameTips[tipId] = true;
        try {
            localStorage.setItem('celloCoachSeenGameTips_v1', JSON.stringify(this.seenGameTips));
        } catch (_) {}
    }

    resetGameEventTips() {
        this.seenGameTips = {};
        try {
            localStorage.removeItem('celloCoachSeenGameTips_v1');
        } catch (_) {}
    }

    triggerGameEventTip(tipId) {
        if (!tipId || this.hasSeenGameTip(tipId)) return;
        const tip = GAME_EVENT_TIPS[tipId];
        if (!tip) return;
        this.markGameTipSeen(tipId);
        if (this.mode === 'notenflug' && this.noteFlightGame?.running) {
            this.activePausedTipGame = 'notenflug';
            this.noteFlightGame.setPaused(true);
            this.noteFlightAudio?.setPaused(true);
        } else if (this.mode === 'akkordninja' && this.chordNinjaGame?.running) {
            this.activePausedTipGame = 'akkordninja';
            this.chordNinjaGame.setPaused(true);
        } else if (this.mode === 'froschleiter' && this.frogLadderGame?.running) {
            this.activePausedTipGame = 'froschleiter';
            this.frogLadderGame.setPaused(true);
        } else if (this.mode === 'museumswaechter' && this.museumGame?.running) {
            this.activePausedTipGame = 'museumswaechter';
            this.museumGame.setPaused(true);
        } else if (this.mode === 'bogentaucher' && this.bogenTaucherGame?.running) {
            this.activePausedTipGame = 'bogentaucher';
            this.bogenTaucherGame.setPaused(true);
        } else if (this.mode === 'katzenparade' && this.katzenParadeGame?.running) {
            this.activePausedTipGame = 'katzenparade';
            this.katzenParadeGame.setPaused(true);
        } else {
            return;
        }
        this.ui.openGameEventTip(tip);
    }

    dismissGameEventTip() {
        this.ui.closeGameEventTip();
        const which = this.activePausedTipGame;
        this.activePausedTipGame = null;
        if (which === 'notenflug' && this.noteFlightGame) {
            this.noteFlightGame.setPaused(false);
            this.noteFlightAudio?.setPaused(false);
        } else if (which === 'akkordninja' && this.chordNinjaGame) {
            this.chordNinjaGame.setPaused(false);
        } else if (which === 'froschleiter' && this.frogLadderGame) {
            this.frogLadderGame.setPaused(false);
        } else if (which === 'museumswaechter' && this.museumGame) {
            this.museumGame.setPaused(false);
        } else if (which === 'bogentaucher' && this.bogenTaucherGame) {
            this.bogenTaucherGame.setPaused(false);
        } else if (which === 'katzenparade' && this.katzenParadeGame) {
            this.katzenParadeGame.setPaused(false);
        }
    }

    syncGameViewportLayouts() {
        const compactMobile = this.deviceMode === 'mobile' || (typeof window !== 'undefined' && window.innerWidth <= 760);
        const isPortrait = typeof window !== 'undefined' && window.innerHeight > window.innerWidth;
        this.noteFlightGame?.setViewportLayout?.({ compactMobile, isPortrait });
        this.chordNinjaGame?.setViewportLayout?.({ compactMobile, isPortrait });
        this.frogLadderGame?.setViewportLayout?.({ compactMobile, isPortrait });
    }

    setNoteFlightTheme(themeOrMode = 'random') {
        if (!this.noteFlightGame) return;
        const mode = themeOrMode === 'random' ? 'random' : themeOrMode;
        this.noteFlightThemeMode = mode;
        const theme = this.noteFlightGame.setTheme(mode, { avoidCurrent: true });
        try {
            localStorage.setItem('celloCoachNoteFlightThemeMode', this.noteFlightThemeMode);
        } catch (_) {}
        this.ui.setNoteFlightThemeUI(this.noteFlightThemeMode, theme.id);
        const backing = describeBackingForEntry(this.currentExerciseMeta, this.currentExerciseMeta?.bpm || 100, theme.id);
        this.ui.setNoteFlightBackingLabel(backing.label);
        const previewCanvas = document.getElementById('noteFlightThemePreview');
        if (previewCanvas) {
            this.noteFlightGame.renderPreview(previewCanvas);
        }
    }

    openNoteFlightStartPopup() {
        this.ui.closeGameEventTip?.();
        this.activePausedTipGame = null;
        this.syncGameViewportLayouts();
        if (this.noteFlightAudio) this.noteFlightAudio.stop();
        if (this.noteFlightGame) {
            if (this.noteFlightGame.running) {
                this.evaluateOpenStringTuningPrompt({ showBanner: true, resetAfter: true });
            }
            this.noteFlightGame.stopLoop();
            const title = this.currentExerciseMeta?.name || 'C-Dur';
            this.noteFlightGame.loadSong(this.currentMelodyNoteObjects, title);
            if (this.currentExerciseMeta?.preferredTheme) {
                this.noteFlightGame.setTheme(this.currentExerciseMeta.preferredTheme);
            } else {
                this.noteFlightGame.setTheme(this.noteFlightThemeMode, { avoidCurrent: true });
            }
            this.noteFlightGame.render(performance.now());
        }
        const mainSel = document.getElementById('selectExercise');
        const idx = mainSel ? Number(mainSel.value) : 0;
        const activeThemeId = this.noteFlightGame?.themeId || 'classic';
        const backing = describeBackingForEntry(this.currentExerciseMeta, this.currentExerciseMeta?.bpm || 100, activeThemeId);
        this.ui.openNoteFlightStartPopup({
            isMicRunning: this.audioEngine.isRunning,
            selectedIndex: Number.isFinite(idx) ? idx : 0,
            themeMode: this.noteFlightThemeMode,
            activeThemeId,
            backingLabel: backing.label
        });
        const previewCanvas = document.getElementById('noteFlightThemePreview');
        if (previewCanvas && this.noteFlightGame) {
            this.noteFlightGame.renderPreview(previewCanvas);
        }
    }

    async startNoteFlightSession({ useMic = null } = {}) {
        const wantMic = (useMic === null) ? this.lastNoteFlightUsedMic : Boolean(useMic);
        this.lastNoteFlightUsedMic = wantMic;
        if (wantMic && !this.audioEngine.isRunning) {
            await this.toggleAudio('', { deferAutoGain: true });
            if (!this.audioEngine.isRunning) {
                return;
            }
        }
        const nfSel = document.getElementById('selectNoteFlightExercise');
        const mainSel = document.getElementById('selectExercise');
        if (nfSel && nfSel.value !== '' && mainSel && mainSel.value !== nfSel.value) {
            const idx = Number(nfSel.value);
            if (this.midiHandler.manifest[idx]) {
                mainSel.value = nfSel.value;
                await this.loadManifestEntry(this.midiHandler.manifest[idx], { preserveMode: true });
            }
        }
        this.syncGameViewportLayouts();
        this.ui.closeGameEventTip?.();
        this.activePausedTipGame = null;
        this.ui.setModalOpen('noteFlightStartModal', false);
        this.ui.setModalOpen('noteFlightGameOverModal', false);
        this.ui.setNoteFlightRunningUI(true);
        this.updateEngineContext();
        const title = this.currentExerciseMeta?.name || 'C-Dur';
        const fallbackBpm = Number(this.currentExerciseMeta?.bpm) || Number(document.getElementById('inputBpm')?.value) || 100;
        if (this.currentExerciseMeta?.preferredTheme) {
            this.noteFlightGame.setTheme(this.currentExerciseMeta.preferredTheme);
        } else if (this.noteFlightThemeMode === 'random') {
            this.noteFlightGame.setTheme('random', { excludeIds: [this.noteFlightGame.lastPlayedThemeId, this.noteFlightGame.themeId] });
        }
        const activeThemeId = this.noteFlightGame?.themeId || 'classic';
        if (this.noteFlightAudio) {
            this.noteFlightAudio.setReferenceFrequency(this.audioEngine.referenceA4);
            this.noteFlightAudio.start(this.currentExerciseMeta, fallbackBpm, activeThemeId);
        }
        this.noteFlightGame.startNewGame({
            songNotes: this.currentMelodyNoteObjects,
            songTitle: title
        });
        this.resetOpenStringMonitor();
        this.ui.setRetuneReminderBanner(false);
    }

    exitNoteFlightMode() {
        this.ui.closeGameEventTip?.();
        this.activePausedTipGame = null;
        if (this.noteFlightAudio) this.noteFlightAudio.stop();
        if (this.noteFlightGame) this.noteFlightGame.stopLoop();
        this.ui.setModalOpen('noteFlightStartModal', false);
        this.ui.setModalOpen('noteFlightGameOverModal', false);
        const backMode = (this.previousModeBeforeGame && this.previousModeBeforeGame !== 'notenflug' && this.previousModeBeforeGame !== 'akkordninja')
            ? this.previousModeBeforeGame
            : 'position';
        this.setMode(backMode);
    }

    configureChordNinja({ setId = null, speedId = null, orderMode = null } = {}) {
        if (setId) {
            this.chordNinjaSetId = setId;
            try { localStorage.setItem('celloCoachChordNinjaSet', setId); } catch (_) {}
        }
        if (speedId) {
            this.chordNinjaSpeed = speedId;
            try { localStorage.setItem('celloCoachChordNinjaSpeed', speedId); } catch (_) {}
        }
        if (orderMode) {
            this.chordNinjaOrder = orderMode;
            try { localStorage.setItem('celloCoachChordNinjaOrder', orderMode); } catch (_) {}
        }
        if (this.chordNinjaGame) {
            this.chordNinjaGame.configure({
                setId: this.chordNinjaSetId,
                speedId: this.chordNinjaSpeed,
                orderMode: this.chordNinjaOrder
            });
            const previewCanvas = document.getElementById('chordNinjaPreviewCanvas');
            if (previewCanvas) this.chordNinjaGame.renderPreview(previewCanvas);
        }
    }

    openChordNinjaStartPopup() {
        this.ui.closeGameEventTip?.();
        this.activePausedTipGame = null;
        this.syncGameViewportLayouts();
        if (this.chordNinjaGame) {
            if (this.chordNinjaGame.running) {
                this.evaluateOpenStringTuningPrompt({ showBanner: true, resetAfter: true });
            }
            this.chordNinjaGame.stopLoop();
            this.chordNinjaGame.configure({
                setId: this.chordNinjaSetId,
                speedId: this.chordNinjaSpeed,
                orderMode: this.chordNinjaOrder
            });
            this.chordNinjaGame.render(performance.now());
        }
        this.ui.openChordNinjaStartPopup({
            isMicRunning: this.audioEngine.isRunning,
            setId: this.chordNinjaSetId,
            speedId: this.chordNinjaSpeed,
            orderMode: this.chordNinjaOrder
        });
        const previewCanvas = document.getElementById('chordNinjaPreviewCanvas');
        if (previewCanvas && this.chordNinjaGame) {
            this.chordNinjaGame.renderPreview(previewCanvas);
        }
    }

    async startChordNinjaSession({ useMic = null } = {}) {
        const wantMic = (useMic === null) ? this.lastChordNinjaUsedMic : Boolean(useMic);
        this.lastChordNinjaUsedMic = wantMic;
        if (wantMic && !this.audioEngine.isRunning) {
            await this.toggleAudio('', { deferAutoGain: true });
            if (!this.audioEngine.isRunning) {
                return;
            }
        }
        this.syncGameViewportLayouts();
        this.ui.closeGameEventTip?.();
        this.activePausedTipGame = null;
        this.ui.setModalOpen('chordNinjaStartModal', false);
        this.ui.setModalOpen('chordNinjaGameOverModal', false);
        this.ui.setChordNinjaRunningUI(true);
        this.updateEngineContext();
        this.chordNinjaGame.startNewGame({
            setId: this.chordNinjaSetId,
            speedId: this.chordNinjaSpeed,
            orderMode: this.chordNinjaOrder
        });
        this.resetOpenStringMonitor();
        this.ui.setRetuneReminderBanner(false);
    }

    exitChordNinjaMode() {
        this.ui.closeGameEventTip?.();
        this.activePausedTipGame = null;
        if (this.chordNinjaGame) this.chordNinjaGame.stopLoop();
        this.ui.setModalOpen('chordNinjaStartModal', false);
        this.ui.setModalOpen('chordNinjaGameOverModal', false);
        const backMode = (this.previousModeBeforeGame && this.previousModeBeforeGame !== 'notenflug' && this.previousModeBeforeGame !== 'akkordninja' && this.previousModeBeforeGame !== 'froschleiter')
            ? this.previousModeBeforeGame
            : 'position';
        this.setMode(backMode);
    }

    handleFrogHelpAction(action) {
        if (this.frogLadderGame) this.frogLadderGame.stopLoop();
        this.ui.setModalOpen('frogLadderGameOverModal', false);
        this.ui.setModalOpen('frogLadderStartModal', false);
        if (action === 'tuner') {
            this.setMode('tuner');
            return;
        }
        const backMode = (this.previousModeBeforeGame && this.previousModeBeforeGame !== 'notenflug' && this.previousModeBeforeGame !== 'akkordninja' && this.previousModeBeforeGame !== 'froschleiter')
            ? this.previousModeBeforeGame
            : 'position';
        this.setMode(backMode);
        if (action === 'autogain') {
            this.openAutoGainModal({ autoStart: true });
        } else if (action === 'teacher') {
            this.openSendToTeacherModal('Hallo! Ich hatte in Frosch-Leiter Schwierigkeiten mit der Tonerkennung / Stimmung – kannst du dir meine Aufnahme kurz anhören?');
        } else if (action === 'feedback') {
            this.openFeedbackModal();
        }
    }

    getTunerCalibrationUIContext(instrument = this.playedInstrument) {
        const prof = this.profileStore.getActiveProfile();
        const instLabels = { cello: '🎻 Cello', guitar: '🎸 Gitarre', piano: '🎹 Klavier' };
        const totalStrings = instrument === 'guitar' ? 6 : 4;
        const savedCal = this.profileStore.getInstrumentCalibration(instrument);
        return {
            profileName: prof ? prof.name : 'Gast',
            instrumentLabel: instLabels[instrument] || instrument,
            tunedCount: Object.keys(this.tunerStringTelemetry || {}).length,
            totalStrings,
            savedCal
        };
    }

    applySavedInstrumentCalibration(instrument = this.playedInstrument) {
        const saved = this.profileStore.getInstrumentCalibration(instrument);
        this.audioEngine.applyInstrumentCalibration(saved);
        this.ui.updateTunerCalibrationUI(this.getTunerCalibrationUIContext(instrument));
    }

    saveActiveInstrumentCalibration({ auto = false } = {}) {
        const cal = this.audioEngine.computeStringCalibration(this.tunerStringTelemetry, {
            instrument: this.playedInstrument,
            nominalA4: this.audioEngine.referenceA4
        });
        if (!cal) return;
        const saved = this.profileStore.setInstrumentCalibration(this.playedInstrument, cal);
        this.audioEngine.applyInstrumentCalibration(saved);
        this.ui.updateTunerCalibrationUI(this.getTunerCalibrationUIContext(this.playedInstrument));
        const prof = this.profileStore.getActiveProfile();
        this.ui.setTargetHint(
            auto
                ? `🎯 Alle Saiten gestimmt – Kalibrierung automatisch für ${prof?.name || 'Profil'} gespeichert!`
                : `💾 Saiten-Kalibrierung (${cal.stringsCount} Saiten) für ${prof?.name || 'Profil'} gespeichert!`
        );
    }

    resetActiveInstrumentCalibration() {
        this.profileStore.clearInstrumentCalibration(this.playedInstrument);
        this.tunerStringTelemetry = {};
        this.audioEngine.applyInstrumentCalibration(null);
        this.ui.updateTunerCalibrationUI(this.getTunerCalibrationUIContext(this.playedInstrument));
        this.ui.setTargetHint('↺ Saiten-Kalibrierung für dieses Instrument zurückgesetzt.');
    }

    configureFrogLadder({ instrument = null, difficultyId = null, scaleMode = null } = {}) {
        const instChanged = Boolean(instrument && instrument !== this.frogLadderInstrument);
        if (instrument === 'guitar' || instrument === 'cello') {
            this.frogLadderInstrument = instrument;
        }
        if (difficultyId) {
            this.frogLadderDifficulty = difficultyId;
            try { localStorage.setItem('celloCoachFrogLadderDiff', difficultyId); } catch (_) {}
        }
        if (scaleMode) {
            this.frogLadderScaleMode = scaleMode;
            try { localStorage.setItem('celloCoachFrogLadderScale', scaleMode); } catch (_) {}
        }
        if (this.frogLadderGame) {
            this.frogLadderGame.configure({
                instrument: this.frogLadderInstrument,
                difficultyId: this.frogLadderDifficulty,
                scaleMode: this.frogLadderScaleMode
            });
            if (instChanged) {
                this.ui.populateFrogLadderScales(this.frogLadderGame.getScaleCatalog(this.frogLadderInstrument), this.frogLadderScaleMode);
            }
            const previewCanvas = document.getElementById('frogLadderPreviewCanvas');
            if (previewCanvas) this.frogLadderGame.renderPreview(previewCanvas);
        }
    }

    openFrogLadderStartPopup() {
        this.ui.closeGameEventTip?.();
        this.activePausedTipGame = null;
        this.syncGameViewportLayouts();
        if (this.frogLadderGame) {
            if (this.frogLadderGame.running) {
                this.evaluateOpenStringTuningPrompt({ showBanner: true, resetAfter: true });
            }
            this.frogLadderGame.stopLoop();
            this.frogLadderInstrument = this.playedInstrument === 'guitar' ? 'guitar' : 'cello';
            this.frogLadderGame.configure({
                instrument: this.frogLadderInstrument,
                difficultyId: this.frogLadderDifficulty,
                scaleMode: this.frogLadderScaleMode
            });
            this.frogLadderGame.render(performance.now());
        }
        this.ui.openFrogLadderStartPopup({
            isMicRunning: this.audioEngine.isRunning,
            instrument: this.frogLadderInstrument,
            difficultyId: this.frogLadderDifficulty,
            scaleMode: this.frogLadderScaleMode,
            scaleCatalog: this.frogLadderGame ? this.frogLadderGame.getScaleCatalog(this.frogLadderInstrument) : []
        });
        const previewCanvas = document.getElementById('frogLadderPreviewCanvas');
        if (previewCanvas && this.frogLadderGame) {
            this.frogLadderGame.renderPreview(previewCanvas);
        }
    }

    async startFrogLadderSession({ useMic = null } = {}) {
        const wantMic = (useMic === null) ? this.lastFrogLadderUsedMic : Boolean(useMic);
        this.lastFrogLadderUsedMic = wantMic;
        this.frogLadderGame?.soundFx?.ensureResumed();
        if (wantMic && !this.audioEngine.isRunning) {
            await this.toggleAudio('', { deferAutoGain: true });
            if (!this.audioEngine.isRunning) {
                return;
            }
        }
        this.syncGameViewportLayouts();
        this.ui.closeGameEventTip?.();
        this.activePausedTipGame = null;
        this.ui.setModalOpen('frogLadderStartModal', false);
        this.ui.setModalOpen('frogLadderGameOverModal', false);
        this.ui.setFrogLadderRunningUI(true);
        this.updateEngineContext();
        this.frogLadderGame.startNewGame({
            instrument: this.frogLadderInstrument,
            difficultyId: this.frogLadderDifficulty,
            scaleMode: this.frogLadderScaleMode
        });
        this.resetOpenStringMonitor();
        this.ui.setRetuneReminderBanner(false);
    }

    exitFrogLadderMode() {
        this.ui.closeGameEventTip?.();
        this.activePausedTipGame = null;
        if (this.frogLadderGame) this.frogLadderGame.stopLoop();
        this.ui.setModalOpen('frogLadderStartModal', false);
        this.ui.setModalOpen('frogLadderGameOverModal', false);
        const backMode = (this.previousModeBeforeGame && this.previousModeBeforeGame !== 'notenflug' && this.previousModeBeforeGame !== 'akkordninja' && this.previousModeBeforeGame !== 'froschleiter')
            ? this.previousModeBeforeGame
            : 'position';
        this.setMode(backMode);
    }

    handleFrogHelpAction(action) {
        if (this.frogLadderGame) this.frogLadderGame.stopLoop();
        this.ui.setModalOpen('frogLadderGameOverModal', false);
        this.ui.setModalOpen('frogLadderStartModal', false);
        if (action === 'tuner') {
            this.setMode('tuner');
            return;
        }
        const backMode = (this.previousModeBeforeGame && this.previousModeBeforeGame !== 'notenflug' && this.previousModeBeforeGame !== 'akkordninja' && this.previousModeBeforeGame !== 'froschleiter')
            ? this.previousModeBeforeGame
            : 'position';
        this.setMode(backMode);
        if (action === 'autogain') {
            this.openAutoGainModal({ autoStart: true });
        } else if (action === 'teacher') {
            this.openSendToTeacherModal('Hallo! Ich hatte in Frosch-Leiter Schwierigkeiten mit der Tonerkennung / Stimmung – kannst du dir meine Aufnahme kurz anhören?');
        } else if (action === 'feedback') {
            this.openFeedbackModal();
        }
    }

    getTunerCalibrationUIContext(instrument = this.playedInstrument) {
        const prof = this.profileStore.getActiveProfile();
        const instLabels = { cello: '🎻 Cello', guitar: '🎸 Gitarre', piano: '🎹 Klavier' };
        const totalStrings = instrument === 'guitar' ? 6 : 4;
        const savedCal = this.profileStore.getInstrumentCalibration(instrument);
        return {
            profileName: prof ? prof.name : 'Gast',
            instrumentLabel: instLabels[instrument] || instrument,
            tunedCount: Object.keys(this.tunerStringTelemetry || {}).length,
            totalStrings,
            savedCal
        };
    }

    applySavedInstrumentCalibration(instrument = this.playedInstrument) {
        const saved = this.profileStore.getInstrumentCalibration(instrument);
        this.audioEngine.applyInstrumentCalibration(saved);
        this.ui.updateTunerCalibrationUI(this.getTunerCalibrationUIContext(instrument));
    }

    saveActiveInstrumentCalibration({ auto = false } = {}) {
        const cal = this.audioEngine.computeStringCalibration(this.tunerStringTelemetry, {
            instrument: this.playedInstrument,
            nominalA4: this.audioEngine.referenceA4
        });
        if (!cal) return;
        const saved = this.profileStore.setInstrumentCalibration(this.playedInstrument, cal);
        this.audioEngine.applyInstrumentCalibration(saved);
        this.ui.updateTunerCalibrationUI(this.getTunerCalibrationUIContext(this.playedInstrument));
        const prof = this.profileStore.getActiveProfile();
        this.ui.setTargetHint(
            auto
                ? `🎯 Alle Saiten gestimmt – Kalibrierung automatisch für ${prof?.name || 'Profil'} gespeichert!`
                : `💾 Saiten-Kalibrierung (${cal.stringsCount} Saiten) für ${prof?.name || 'Profil'} gespeichert!`
        );
    }

    resetActiveInstrumentCalibration() {
        this.profileStore.clearInstrumentCalibration(this.playedInstrument);
        this.tunerStringTelemetry = {};
        this.audioEngine.applyInstrumentCalibration(null);
        this.ui.updateTunerCalibrationUI(this.getTunerCalibrationUIContext(this.playedInstrument));
        this.ui.setTargetHint('↺ Saiten-Kalibrierung für dieses Instrument zurückgesetzt.');
    }

    syncEditorFromRecorder() {
        this.editorNotes = this.recorder.recordedNotes.map(n => {
            if (n.isRest || n.midi === null || n.midi === undefined) {
                return { isRest: true, midi: null, durationBeats: n.durationBeats || 1 };
            }
            const copy = { midi: n.midi, durationBeats: n.durationBeats || 1 };
            if (typeof n.avgCents === 'number') copy.avgCents = n.avgCents;
            return copy;
        });
        this.editorAudioBlob = this.recordAudioBlob || null;
        this.syncActiveTrackNotesRef();
        this.editorBpm = this.recorder.bpm || 80;
        this.editorTitle = 'Letzte Aufnahme';
        this.setEditorSelection(new Array(), -1);
        this.ui.setEditorAudioState(Boolean(this.editorAudioBlob), false);
        this.syncEditorTracksUI();
        this.updateEditorSelectionUI();
    }

    syncActiveTrackNotesRef() {
        if (!Array.isArray(this.editorTracks) || this.editorTracks.length === 0) {
            this.editorTracks = Array.of({ id: 1, name: 'Spur 1 (Cello)', instrument: 'cello', muted: false, notes: this.editorNotes });
            this.activeEditorTrackIndex = 0;
        }
        const idx = Math.max(0, Math.min(this.activeEditorTrackIndex, this.editorTracks.length - 1));
        this.activeEditorTrackIndex = idx;
        this.editorTracks[idx].notes = this.editorNotes;
    }

    syncEditorTracksUI() {
        this.syncActiveTrackNotesRef();
        this.ui.renderEditorTracksPanel(
            this.mode === 'editor',
            this.editorMultiTrackExpanded,
            this.editorTracks,
            this.activeEditorTrackIndex,
            {
                onSelectTrack: (idx) => this.selectEditorTrack(idx),
                onChangeInstrument: (idx, inst) => this.setEditorTrackInstrument(idx, inst),
                onToggleMute: (idx) => this.toggleEditorTrackMute(idx),
                onDeleteTrack: (idx) => this.deleteEditorTrack(idx)
            }
        );
    }

    toggleEditorMultiTrack() {
        this.editorMultiTrackExpanded = !this.editorMultiTrackExpanded;
        this.syncEditorTracksUI();
    }

    addEditorTrack(instrument = 'bass') {
        if (this.editorTracks.length >= 4) {
            alert('Es sind maximal 4 gleichzeitige Spuren möglich.');
            return;
        }
        const labelMap = {
            cello: 'Cello',
            guitar: 'Gitarre',
            bass: 'Bass',
            choir: 'Gesang',
            piano: 'Klavier',
            violin: 'Violine',
            organ: 'Orgel',
            marimba: 'Marimba'
        };
        const num = this.editorTracks.length + 1;
        const newNotes = new Array();
        this.editorTracks.push({
            id: Date.now() + num,
            name: `Spur ${num} (${labelMap[instrument] || instrument})`,
            instrument,
            muted: false,
            notes: newNotes
        });
        this.editorMultiTrackExpanded = true;
        this.selectEditorTrack(this.editorTracks.length - 1);
        this.ui.setEditorStatus(`➕ Spur ${num} (${labelMap[instrument] || instrument}) angelegt – jetzt Noten einzeichnen/aufnehmen`);
    }

    selectEditorTrack(idx) {
        if (idx < 0 || idx >= this.editorTracks.length) return;
        this.syncActiveTrackNotesRef();
        this.activeEditorTrackIndex = idx;
        this.editorNotes = this.editorTracks[idx].notes;
        this.setEditorSelection(new Array(), -1);
        this.syncEditorTracksUI();
        this.updateEditorSelectionUI();
        this.renderVisuals();
    }

    setEditorTrackInstrument(idx, instrument) {
        if (idx < 0 || idx >= this.editorTracks.length) return;
        const labelMap = { cello: 'Cello', guitar: 'Gitarre', bass: 'Bass', choir: 'Gesang', piano: 'Klavier', violin: 'Violine', organ: 'Orgel', marimba: 'Marimba' };
        this.editorTracks[idx].instrument = instrument;
        this.editorTracks[idx].name = `Spur ${idx + 1} (${labelMap[instrument] || instrument})`;
        this.syncEditorTracksUI();
    }

    toggleEditorTrackMute(idx) {
        if (idx < 0 || idx >= this.editorTracks.length) return;
        this.editorTracks[idx].muted = !this.editorTracks[idx].muted;
        this.syncEditorTracksUI();
    }

    deleteEditorTrack(idx) {
        if (this.editorTracks.length <= 1 || idx < 0 || idx >= this.editorTracks.length) return;
        this.stopAllPlayback();
        this.editorTracks.splice(idx, 1);
        const nextIdx = Math.max(0, Math.min(this.activeEditorTrackIndex, this.editorTracks.length - 1));
        this.activeEditorTrackIndex = nextIdx;
        this.editorNotes = this.editorTracks[nextIdx].notes;
        this.setEditorSelection(new Array(), -1);
        this.syncEditorTracksUI();
        this.updateEditorSelectionUI();
        this.renderVisuals();
    }

    getActiveEditorSelectionSorted() {
        const len = this.editorNotes.length;
        const fromSet = Array.from(this.selectedEditorIndices || new Set()).filter(i => i >= 0 && i < len);
        if (fromSet.length > 0) return fromSet.sort((a, b) => a - b);
        if (this.selectedEditorIndex >= 0 && this.selectedEditorIndex < len) {
            return Array.of(this.selectedEditorIndex);
        }
        return new Array();
    }

    setEditorSelection(indices = new Array(), primary = -1) {
        const len = this.editorNotes.length;
        const clean = Array.from(new Set(indices)).filter(i => i >= 0 && i < len).sort((a, b) => a - b);
        this.selectedEditorIndices = new Set(clean);
        if (primary >= 0 && this.selectedEditorIndices.has(primary)) {
            this.selectedEditorIndex = primary;
        } else {
            this.selectedEditorIndex = clean.length > 0 ? clean[0] : -1;
        }
    }

    setEditorTool(tool = 'move') {
        if (!Array.of('move', 'pen', 'rest', 'eraser', 'select').includes(tool)) return;
        this.editorTool = tool;
        this.editorMarquee = null;
        this.ui.setEditorToolState(tool);
        this.updateEditorSelectionUI();
        this.renderVisuals();
    }

    updateEditorSelectionUI() {
        const sel = this.getActiveEditorSelectionSorted();
        const note = sel.length > 0 ? this.editorNotes[this.selectedEditorIndex >= 0 ? this.selectedEditorIndex : sel[0]] : null;
        const hasPitchSel = sel.some(i => {
            const it = this.editorNotes[i];
            return Boolean(it && !it.isRest && typeof it.midi === 'number');
        });
        this.ui.setEditorSelectionUI(
            note,
            this.selectedEditorIndex,
            this.editorNotes.length,
            sel.length,
            this.selectedEditorIndices,
            this.editorClipboard.length,
            hasPitchSel
        );
        if (sel.length > 1) {
            this.ui.setEditorStatus(`${sel.length} Elemente ausgewählt (Kopieren / ▲▼ / 🗑)`);
        } else if (note) {
            if (note.isRest || note.midi === null || note.midi === undefined) {
                this.ui.setEditorStatus(`Ausgewählt: ⏸ Pause (${note.durationBeats || 1}T)`);
            } else {
                const name = this.midiHandler.midiToNoteName(note.midi);
                const centsTxt = typeof note.avgCents === 'number'
                    ? ` · ${note.avgCents > 0 ? '+' : ''}${Math.round(note.avgCents)}c`
                    : '';
                this.ui.setEditorStatus(`Ausgewählt: ${name} (${note.durationBeats}T${centsTxt})`);
            }
        } else if (this.editorTool === 'pen') {
            this.ui.setEditorStatus('✏️ Klicken / Tippen zum Einzeichnen neuer Noten');
        } else if (this.editorTool === 'rest') {
            this.ui.setEditorStatus('⏸ Klicken / Tippen zum Einzeichnen einer Pause');
        } else if (this.editorTool === 'eraser') {
            this.ui.setEditorStatus('🧽 Klicken / Überfahren löscht Noten & Pausen sofort');
        } else if (this.editorTool === 'select') {
            this.ui.setEditorStatus('⬚ Rahmen über mehrere Noten ziehen');
        } else {
            this.ui.setEditorStatus(`${this.editorNotes.length} Elemente · antippen/ziehen`);
        }
    }

    bindEditorInteractionEvents() {
        const canvas = document.getElementById('editorCanvas');
        if (!canvas) return;
        this.ui.setEditorToolState(this.editorTool);

        canvas.addEventListener('touchstart', (e) => {
            if (this.mode !== 'editor' || e.touches.length !== 1) return;
            const touch = e.touches[0];
            if (this.editorTool !== 'move') {
                e.preventDefault();
                return;
            }
            const hit = this.fretUI.hitTestEditorCanvas(touch.clientX, touch.clientY);
            if (hit.type === 'note' || hit.type === 'delete') {
                e.preventDefault();
            }
        }, { passive: false });

        canvas.addEventListener('pointerdown', (e) => {
            if (this.mode !== 'editor' || this.editorRecorder.isRecording) return;

            if (this.editorTool === 'pen') {
                const placement = this.fretUI.editorCoordsToPlacement(e.clientX, e.clientY, this.editorNotes.length);
                const newNote = { midi: placement.midi, durationBeats: 1 };
                this.editorNotes.splice(placement.insertIndex, 0, newNote);
                this.setEditorSelection(Array.of(placement.insertIndex), placement.insertIndex);
                this.audioEngine.playReferenceTone(newNote.midi, 0.25);
                this.editorDrag = {
                    mode: 'pen',
                    pointerId: e.pointerId,
                    index: placement.insertIndex,
                    startX: e.clientX,
                    startY: e.clientY,
                    startMidi: newNote.midi
                };
                if (canvas.setPointerCapture) {
                    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
                }
                canvas.classList.add('is-dragging');
                this.updateEditorSelectionUI();
                this.renderVisuals();
                return;
            }

            if (this.editorTool === 'rest') {
                const placement = this.fretUI.editorCoordsToPlacement(e.clientX, e.clientY, this.editorNotes.length);
                const newRest = { isRest: true, midi: null, durationBeats: 1 };
                this.editorNotes.splice(placement.insertIndex, 0, newRest);
                this.setEditorSelection(Array.of(placement.insertIndex), placement.insertIndex);
                this.updateEditorSelectionUI();
                this.renderVisuals();
                return;
            }

            if (this.editorTool === 'eraser') {
                const hit = this.fretUI.hitTestEditorCanvas(e.clientX, e.clientY);
                if (hit.type === 'note' || hit.type === 'delete') {
                    this.deleteEditorNote(hit.index);
                }
                this.editorDrag = { mode: 'eraser', pointerId: e.pointerId };
                if (canvas.setPointerCapture) {
                    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
                }
                return;
            }

            if (this.editorTool === 'select') {
                const { canvasX, canvasY, valid } = this.fretUI.clientToEditorCanvas(e.clientX, e.clientY);
                if (!valid) return;
                this.editorMarquee = { x1: canvasX, y1: canvasY, x2: canvasX, y2: canvasY };
                this.editorDrag = { mode: 'marquee', pointerId: e.pointerId };
                if (canvas.setPointerCapture) {
                    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
                }
                this.setEditorSelection(new Array(), -1);
                this.updateEditorSelectionUI();
                this.renderVisuals();
                return;
            }

            const hit = this.fretUI.hitTestEditorCanvas(e.clientX, e.clientY);
            if (hit.type === 'delete') {
                this.deleteEditorNote(hit.index);
                return;
            }
            if (hit.type === 'note') {
                if (e.shiftKey) {
                    const nextSet = new Set(this.getActiveEditorSelectionSorted());
                    if (nextSet.has(hit.index)) nextSet.delete(hit.index);
                    else nextSet.add(hit.index);
                    this.setEditorSelection(Array.from(nextSet), hit.index);
                    this.updateEditorSelectionUI();
                    this.renderVisuals();
                    return;
                }
                this.setEditorSelection(Array.of(hit.index), hit.index);
                const note = this.editorNotes[hit.index];
                this.editorDrag = {
                    mode: 'move',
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
                this.setEditorSelection(new Array(), -1);
                this.updateEditorSelectionUI();
                this.renderVisuals();
            }
        });

        canvas.addEventListener('pointermove', (e) => {
            if (!this.editorDrag || e.pointerId !== this.editorDrag.pointerId) return;
            const drag = this.editorDrag;

            if (drag.mode === 'eraser') {
                const hit = this.fretUI.hitTestEditorCanvas(e.clientX, e.clientY);
                if (hit.type === 'note' || hit.type === 'delete') {
                    this.deleteEditorNote(hit.index);
                }
                return;
            }

            if (drag.mode === 'marquee') {
                const { canvasX, canvasY, valid } = this.fretUI.clientToEditorCanvas(e.clientX, e.clientY);
                if (!valid || !this.editorMarquee) return;
                this.editorMarquee.x2 = canvasX;
                this.editorMarquee.y2 = canvasY;
                const inside = this.fretUI.getEditorIndicesInRect(
                    this.editorMarquee.x1,
                    this.editorMarquee.y1,
                    this.editorMarquee.x2,
                    this.editorMarquee.y2
                );
                this.setEditorSelection(inside);
                this.updateEditorSelectionUI();
                this.renderVisuals();
                return;
            }

            const idx = drag.index;
            if (idx < 0 || idx >= this.editorNotes.length) return;

            const dy = e.clientY - drag.startY;
            const dx = e.clientX - drag.startX;
            const rect = canvas.getBoundingClientRect();
            const scaleY = rect.height ? (canvas.height / rect.height) : 1;
            const scaleX = rect.width ? (canvas.width / rect.width) : 1;

            let dirty = false;
            const curItem = this.editorNotes[idx];
            if (!curItem.isRest && typeof curItem.midi === 'number' && typeof drag.startMidi === 'number') {
                const semiDelta = Math.round((-dy * scaleY) / 10);
                const newMidi = Math.max(36, Math.min(76, drag.startMidi + semiDelta));
                if (curItem.midi !== newMidi) {
                    curItem.midi = newMidi;
                    dirty = true;
                }
            }

            if (drag.mode === 'move') {
                const moveThreshold = Math.max(32, (drag.stepX * 0.65) / scaleX);
                if (dx < -moveThreshold && idx > 0) {
                    const moved = this.editorNotes.splice(idx, 1)[0];
                    this.editorNotes.splice(idx - 1, 0, moved);
                    drag.index = idx - 1;
                    this.setEditorSelection(Array.of(idx - 1), idx - 1);
                    drag.startX = e.clientX;
                    dirty = true;
                } else if (dx > moveThreshold && idx < this.editorNotes.length - 1) {
                    const moved = this.editorNotes.splice(idx, 1)[0];
                    this.editorNotes.splice(idx + 1, 0, moved);
                    drag.index = idx + 1;
                    this.setEditorSelection(Array.of(idx + 1), idx + 1);
                    drag.startX = e.clientX;
                    dirty = true;
                }
            }

            if (dirty) {
                this.updateEditorSelectionUI();
                this.renderVisuals();
            }
        });

        const endDrag = (e) => {
            if (!this.editorDrag || e.pointerId !== this.editorDrag.pointerId) return;
            this.editorDrag = null;
            this.editorMarquee = null;
            canvas.classList.remove('is-dragging');
            this.renderVisuals();
        };
        canvas.addEventListener('pointerup', endDrag);
        canvas.addEventListener('pointercancel', endDrag);

        document.addEventListener('keydown', (e) => {
            if (this.mode !== 'editor') return;
            const tag = document.activeElement?.tagName;
            if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

            const mod = e.ctrlKey || e.metaKey;
            if (mod && e.key.toLowerCase() === 'c') {
                e.preventDefault();
                this.copySelectedEditorNotes();
                return;
            }
            if (mod && e.key.toLowerCase() === 'v') {
                e.preventDefault();
                this.pasteEditorNotes();
                return;
            }
            if (mod && e.key.toLowerCase() === 'a') {
                e.preventDefault();
                this.setEditorSelection(this.editorNotes.map((_, i) => i));
                this.updateEditorSelectionUI();
                this.renderVisuals();
                return;
            }
            if (e.key === 'Escape') {
                this.setEditorSelection(new Array(), -1);
                this.updateEditorSelectionUI();
                this.renderVisuals();
                return;
            }

            if (this.getActiveEditorSelectionSorted().length === 0) return;

            if (e.key === 'Delete' || e.key === 'Backspace') {
                e.preventDefault();
                this.deleteSelectedEditorNotes();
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
        const sel = this.getActiveEditorSelectionSorted();
        if (sel.length === 0) return;
        for (const idx of sel) {
            const note = this.editorNotes[idx];
            if (note && !note.isRest && typeof note.midi === 'number') {
                note.midi = Math.max(36, Math.min(76, note.midi + delta));
            }
        }
        this.updateEditorSelectionUI();
        this.renderVisuals();
    }

    moveSelectedEditorNote(dir) {
        const sel = this.getActiveEditorSelectionSorted();
        if (sel.length === 0) return;
        if (dir < 0 && sel[0] <= 0) return;
        if (dir > 0 && sel[sel.length - 1] >= this.editorNotes.length - 1) return;

        const nextIndices = new Array();
        if (dir < 0) {
            for (const idx of sel) {
                const item = this.editorNotes.splice(idx, 1)[0];
                this.editorNotes.splice(idx - 1, 0, item);
                nextIndices.push(idx - 1);
            }
        } else {
            for (let i = sel.length - 1; i >= 0; i--) {
                const idx = sel[i];
                const item = this.editorNotes.splice(idx, 1)[0];
                this.editorNotes.splice(idx + 1, 0, item);
                nextIndices.unshift(idx + 1);
            }
        }
        this.setEditorSelection(nextIndices, nextIndices[0]);
        this.updateEditorSelectionUI();
        this.renderVisuals();
    }

    setSelectedEditorDuration(beats) {
        const sel = this.getActiveEditorSelectionSorted();
        if (sel.length === 0) return;
        const clean = Math.max(0.25, Math.min(4, Number(beats) || 1));
        for (const i of sel) {
            if (this.editorNotes[i]) this.editorNotes[i].durationBeats = clean;
        }
        this.updateEditorSelectionUI();
        this.renderVisuals();
    }

    cycleSelectedEditorDuration() {
        const sel = this.getActiveEditorSelectionSorted();
        if (sel.length === 0) return;
        const steps = Array.of(0.5, 1, 1.5, 2, 3, 4);
        const firstNote = this.editorNotes[sel[0]];
        const idx = steps.findIndex(v => Math.abs(v - (firstNote.durationBeats || 1)) < 0.1);
        const nextBeats = steps[(idx + 1) % steps.length];
        for (const i of sel) {
            if (this.editorNotes[i]) this.editorNotes[i].durationBeats = nextBeats;
        }
        this.updateEditorSelectionUI();
        this.renderVisuals();
    }

    deleteEditorNote(idx) {
        if (idx < 0 || idx >= this.editorNotes.length) return;
        this.editorNotes.splice(idx, 1);
        this.setEditorSelection(new Array(), -1);
        this.updateEditorSelectionUI();
        this.renderVisuals();
    }

    deleteSelectedEditorNotes() {
        const sel = this.getActiveEditorSelectionSorted();
        if (sel.length === 0) return;
        for (let i = sel.length - 1; i >= 0; i--) {
            this.editorNotes.splice(sel[i], 1);
        }
        this.setEditorSelection(new Array(), -1);
        this.updateEditorSelectionUI();
        this.renderVisuals();
    }

    copySelectedEditorNotes() {
        const sel = this.getActiveEditorSelectionSorted();
        if (sel.length === 0) return;
        this.editorClipboard = sel.map(i => {
            const n = this.editorNotes[i];
            if (n.isRest || n.midi === null || n.midi === undefined) {
                return { isRest: true, midi: null, durationBeats: n.durationBeats || 1 };
            }
            const copy = { midi: n.midi, durationBeats: n.durationBeats || 1 };
            if (typeof n.avgCents === 'number') copy.avgCents = n.avgCents;
            return copy;
        });
        this.updateEditorSelectionUI();
        this.ui.setEditorStatus(`📋 ${this.editorClipboard.length} Note(n) kopiert`);
    }

    pasteEditorNotes() {
        if (!this.editorClipboard || this.editorClipboard.length === 0) return;
        const sel = this.getActiveEditorSelectionSorted();
        const insertAt = sel.length > 0 ? (sel[sel.length - 1] + 1) : this.editorNotes.length;
        const clones = this.editorClipboard.map(n => Object.assign({}, n));
        this.editorNotes.splice(insertAt, 0, ...clones);
        const newIndices = clones.map((_, offset) => insertAt + offset);
        this.setEditorSelection(newIndices, newIndices[0]);
        this.updateEditorSelectionUI();
        this.ui.setEditorStatus(`📌 ${clones.length} Note(n) eingefügt`);
        this.renderVisuals();
    }

    cleanupEditorNotes() {
        if (this.editorNotes.length === 0) return;
        const before = this.editorNotes.length;
        this.editorNotes = cleanupNoteSequence(this.editorNotes);
        this.syncActiveTrackNotesRef();
        this.setEditorSelection(new Array(), -1);
        this.updateEditorSelectionUI();
        this.syncEditorTracksUI();
        this.ui.setEditorStatus(`🧹 Bereinigt: ${before} → ${this.editorNotes.length} Noten`);
        this.renderVisuals();
    }

    clearEditorNotes() {
        this.stopAllPlayback();
        if (this.editorRecorder.isRecording) this.stopEditorRecording();
        this.editorNotes = new Array();
        this.syncActiveTrackNotesRef();
        this.setEditorSelection(new Array(), -1);
        this.updateEditorSelectionUI();
        this.syncEditorTracksUI();
        this.renderVisuals();
    }

    togglePlayEditor(bpm) {
        if (this.editorRecorder.isRecording) return;
        if (!this.editorPlayer.isPlaying) {
            this.syncActiveTrackNotesRef();
            const activeTracks = this.editorTracks.filter(t => !t.muted && t.notes && t.notes.length > 0);
            const hasMulti = this.editorTracks.length > 1;
            if ((!hasMulti && this.editorNotes.length === 0) || (hasMulti && activeTracks.length === 0)) {
                alert('Noch keine abspielbaren Noten im Editor vorhanden.');
                return;
            }
            this.stopAllPlayback();
            const playBpm = bpm || this.editorBpm || 80;
            this.ui.setEditorPlayState(true);
            if (hasMulti) {
                this.editorPlayer.playMultiTrack(
                    this.editorTracks,
                    playBpm,
                    this.audioEngine.referenceA4,
                    this.activeEditorTrackIndex,
                    (idx) => {
                        this.playingEditorIndex = idx;
                        this.renderVisuals();
                    },
                    () => {
                        this.playingEditorIndex = -1;
                        this.ui.setEditorPlayState(false);
                        this.renderVisuals();
                    }
                );
            } else {
                const instrument = this.editorTracks[0]?.instrument || document.getElementById('selectEditorInstrument')?.value || 'cello';
                this.editorPlayer.loadFromNotes(this.editorNotes, playBpm);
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
            }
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
        this.updateEditorSelectionUI();
        this.evaluateOpenStringTuningPrompt({ showBanner: this.mode !== 'tuner', resetAfter: true });
        this.renderVisuals();
    }

    async loadEditorManifestEntry(idx) {
        const entry = this.midiHandler.manifest[idx];
        if (!entry) return;
        this.stopAllPlayback();
        if (this.editorRecorder.isRecording) this.stopEditorRecording();
        const parsed = await this.midiHandler.loadMidiFromUrl(entry.path);
        const cloneNotes = (list) => (list || new Array()).map(n => (n.isRest || n.midi === null || n.midi === undefined)
            ? { isRest: true, midi: null, durationBeats: n.durationBeats || 1 }
            : { midi: n.midi, durationBeats: n.durationBeats || 1 });

        if (Array.isArray(parsed.tracks) && parsed.tracks.length > 0) {
            this.editorTracks = parsed.tracks.slice(0, 4).map((trk, i) => ({
                id: i + 1,
                name: trk.name || (i === 0 ? 'Melodie' : `Spur ${i + 1}`),
                instrument: trk.instrument || 'cello',
                muted: false,
                notes: cloneNotes(trk.notes)
            }));
        } else {
            const objs = parsed.noteObjects && parsed.noteObjects.length > 0
                ? parsed.noteObjects
                : parsed.notes.map(m => ({ midi: m, durationBeats: 1 }));
            this.editorTracks = Array.of({
                id: 1,
                name: 'Spur 1 (Cello)',
                instrument: 'cello',
                muted: false,
                notes: cloneNotes(objs)
            });
        }

        this.activeEditorTrackIndex = 0;
        this.editorNotes = this.editorTracks[0].notes;
        this.editorAudioBlob = null;
        const role = this.profileStore.getActiveProfile()?.role || 'student';
        this.editorMultiTrackExpanded = this.editorTracks.length > 1 || role === 'songwriter';

        this.currentExerciseMeta = entry;
        this.currentExerciseKey = entry.path || entry.name || '';
        this.currentNotes = parsed.notes;
        this.currentMelodyNoteObjects = parsed.noteObjects || parsed.notes.map(m => ({ midi: m, durationBeats: 1 }));
        this.fretUI.setPositionContext(entry.pos || 1, entry.minFret || 1, entry.maxFret || 6);
        const selExercise = document.getElementById('selectExercise');
        if (selExercise) selExercise.value = String(idx);

        this.editorBpm = (parsed.bpm >= 30 && parsed.bpm <= 240)
            ? parsed.bpm
            : (Number(document.getElementById('inputBpm')?.value) || 80);
        this.metronome.setBpm(this.editorBpm);
        this.ui.setBpmValue(this.editorBpm);
        this.editorTitle = entry.name || 'Geladene Aufnahme';
        this.setEditorSelection(new Array(), -1);
        this.ui.setEditorAudioState(false, false);
        this.syncEditorTracksUI();
        this.updateEditorSelectionUI();
        const totalNotes = this.editorTracks.reduce((sum, trk) => sum + trk.notes.length, 0);
        const trackHint = this.editorTracks.length > 1 ? ` · ${this.editorTracks.length} Spuren (${totalNotes} Ereignisse)` : ` (${this.editorNotes.length} Noten)`;
        this.ui.setEditorStatus(`Geladen: ${this.editorTitle}${trackHint}`);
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
        this.pendingSaveSource = 'editor';
        const role = this.profileStore.getActiveProfile()?.role || 'student';
        const preselect = this.teacherQuickAssignStudentId || '';
        this.teacherQuickAssignStudentId = null;
        this.ui.openSaveLessonModal(defaultName, this.profileStore.listStudentProfiles(), role === 'teacher', preselect);
    }

    downloadEditorMidi() {
        this.syncActiveTrackNotesRef();
        const nonEmptyTracks = this.editorTracks.filter(t => t.notes && t.notes.length > 0);
        if (nonEmptyTracks.length === 0) {
            alert('Keine Noten zum Exportieren vorhanden.');
            return;
        }
        const bpm = Number(document.getElementById('inputBpm')?.value) || this.editorBpm || 80;
        if (nonEmptyTracks.length > 1) {
            const bytes = this.editorPlayer.buildMultiTrackMidiBytes(nonEmptyTracks, bpm);
            const blob = new Blob(Array.of(bytes), { type: 'audio/midi' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'cello_arranger_multitrack.mid';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            return;
        }
        const trackInst = nonEmptyTracks[0]?.instrument || document.getElementById('selectEditorInstrument')?.value || 'cello';
        this.editorPlayer.loadFromNotes(this.editorNotes, bpm);
        this.editorPlayer.downloadMidi('cello_notenblatt.mid', trackInst);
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

    setHistoryViewMode(modeVal) {
        if (modeVal === 'off') {
            this.showLiveHistory = false;
        } else {
            this.showLiveHistory = true;
            this.historyRows = (Number(modeVal) === 4) ? 4 : 1;
        }
        this.ui.setHistoryViewState(this.mode, this.showLiveHistory, this.historyRows);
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
        const isGameMode = this.mode === 'notenflug' || this.mode === 'akkordninja' || this.mode === 'froschleiter' || this.mode === 'museumswaechter' || this.mode === 'bogentaucher' || this.mode === 'katzenparade';
        this.audioEngine.setGameLatencyMode?.(isGameMode);
        this.audioEngine.onPreSteer = isGameMode ? ((hint) => this.handlePreSteerHint(hint)) : null;

        if (this.mode === 'notenflug') {
            const midis = (this.currentNotes && this.currentNotes.length > 0)
                ? this.currentNotes
                : Array.of(36, 48, 60);
            const minM = Math.max(28, Math.min(...midis) - 4);
            const maxM = Math.min(84, Math.max(...midis) + 4);
            const chromePool = new Array();
            for (let m = minM; m <= maxM; m++) chromePool.push(m);
            this.audioEngine.setFilterContext('notenflug', chromePool, null);
            return;
        }
        if (this.mode === 'akkordninja') {
            const chromePool = new Array();
            for (let m = 34; m <= 64; m++) chromePool.push(m);
            this.audioEngine.setFilterContext('notenflug', chromePool, null);
            return;
        }
        if (this.mode === 'museumswaechter' || this.mode === 'bogentaucher' || this.mode === 'katzenparade') {
            const chromePool = new Array();
            for (let m = 34; m <= 64; m++) chromePool.push(m);
            this.audioEngine.setFilterContext(this.mode, chromePool, null);
            return;
        }
        if (this.mode === 'froschleiter') {
            const isGuitar = this.frogLadderInstrument === 'guitar';
            const minM = isGuitar ? 40 : 34;
            const maxM = isGuitar ? 74 : 64;
            const chromePool = new Array();
            for (let m = minM; m <= maxM; m++) chromePool.push(m);
            this.audioEngine.setInstrumentType?.(isGuitar ? 'guitar' : 'cello');
            this.audioEngine.setFilterContext('notenflug', chromePool, null);
            return;
        }
        if (this.mode === 'audiomidi') {
            const chromePool = new Array();
            for (let m = 36; m <= 79; m++) chromePool.push(m);
            this.audioEngine.setFilterContext('position', chromePool, null);
            this.midiOut.setReferenceFrequency(this.audioEngine.referenceA4);
            this.ui.setTargetHint('Audio → MIDI aktiv (chromatisch C2–G5)');
            this.updateBeginnerGuide();
            return;
        }
        if (this.mode === 'tuner') {
            const tunerPool = this.playedInstrument === 'guitar'
                ? Array.of(40, 45, 50, 55, 59, 64)
                : Array.of(36, 43, 50, 57);
            const tunerLabel = this.playedInstrument === 'guitar'
                ? `Gitarren-Tuner: E2 · A2 · D3 · G3 · H3 · E4 (${this.audioEngine.referenceA4} Hz)`
                : `Stimmgerät: C2 · G2 · D3 · A3 (Kammerton ${this.audioEngine.referenceA4} Hz)`;
            this.audioEngine.setFilterContext('position', tunerPool, null);
            this.ui.setTargetHint(tunerLabel);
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
            this.ui.setTargetHint(`Übungs-Töne: ${Array.from(new Set(this.currentNotes)).length} aktiv`);
        }
        this.updateBeginnerGuide();
    }

    isTunableInstrument(instrument = this.playedInstrument) {
        return instrument === 'cello' || instrument === 'guitar';
    }

    getOpenStringDefsForInstrument(instrument = this.playedInstrument) {
        if (instrument === 'guitar') {
            return Array.of(
                { midi: 40, label: 'E2' },
                { midi: 45, label: 'A2' },
                { midi: 50, label: 'D3' },
                { midi: 55, label: 'G3' },
                { midi: 59, label: 'H3' },
                { midi: 64, label: 'e4' }
            );
        }
        if (instrument === 'cello') {
            return Array.of(
                { midi: 36, label: 'C2' },
                { midi: 43, label: 'G2' },
                { midi: 50, label: 'D3' },
                { midi: 57, label: 'A3' }
            );
        }
        return new Array();
    }

    createEmptyOpenStringMonitor() {
        return { totalFrames: 0, offPitchFrames: 0, flatFrames: 0, sharpFrames: 0, byMidi: {} };
    }

    resetOpenStringMonitor() {
        this.openStringMonitor = this.createEmptyOpenStringMonitor();
    }

    recordOpenStringSample(result) {
        if (!result || result.midi === undefined || result.midi === null) return;
        if (!this.isTunableInstrument()) return;
        if (this.mode === 'tuner' || this.mode === 'audiomidi' || this.mode === 'progress' || this.mode === 'teacher') return;
        if (typeof result.yinVal === 'number' && result.yinVal > 0.24) return;
        const cents = Number(result.cents);
        if (!Number.isFinite(cents) || Math.abs(cents) > 45) return;

        const defs = this.getOpenStringDefsForInstrument(this.playedInstrument);
        const def = defs.find(s => s.midi === result.midi);
        if (!def) return;

        if (!this.openStringMonitor) this.openStringMonitor = this.createEmptyOpenStringMonitor();
        const mon = this.openStringMonitor;
        if (!mon.byMidi[def.midi]) {
            mon.byMidi[def.midi] = { label: def.label, frames: 0, offFrames: 0, flatFrames: 0, sharpFrames: 0, sumCents: 0 };
        }
        const entry = mon.byMidi[def.midi];
        mon.totalFrames += 1;
        entry.frames += 1;
        entry.sumCents += cents;

        if (Math.abs(cents) >= 15) {
            mon.offPitchFrames += 1;
            entry.offFrames += 1;
            if (cents < 0) {
                mon.flatFrames += 1;
                entry.flatFrames += 1;
            } else {
                mon.sharpFrames += 1;
                entry.sharpFrames += 1;
            }
        }
    }

    buildOpenStringTuningWarning() {
        if (!this.isTunableInstrument()) return null;
        const mon = this.openStringMonitor;
        if (!mon || mon.totalFrames < 10 || mon.offPitchFrames < 6) return null;

        const offRatio = mon.offPitchFrames / mon.totalFrames;
        const affectedStrings = Object.values(mon.byMidi)
            .filter(s => s.frames >= 5 && (s.offFrames / s.frames) >= 0.45 && Math.abs(s.sumCents / s.frames) >= 12)
            .sort((a, b) => b.offFrames - a.offFrames);

        if (offRatio < 0.45 && affectedStrings.length === 0) return null;

        let dirText = 'verstimmt';
        if (mon.flatFrames > mon.sharpFrames * 1.4) dirText = 'zu tief';
        else if (mon.sharpFrames > mon.flatFrames * 1.4) dirText = 'zu hoch';

        const detailParts = affectedStrings.slice(0, 3).map(s => {
            const avg = Math.round(s.sumCents / s.frames);
            const sign = avg > 0 ? '+' : '';
            return `${s.label} (${sign}${avg} Cent)`;
        });
        const detailSuffix = detailParts.length > 0 ? ` (${detailParts.join(', ')})` : '';
        return {
            dirText,
            message: `Leersaiten wurden häufig ${dirText} erkannt${detailSuffix} – kurzes Nachstimmen verbessert Erkennung & Fingergefühl.`
        };
    }

    evaluateOpenStringTuningPrompt({ showBanner = true, resetAfter = true } = {}) {
        if (!this.isTunableInstrument() || this.mode === 'tuner') {
            if (resetAfter) this.resetOpenStringMonitor();
            return null;
        }
        const warning = this.buildOpenStringTuningWarning();
        if (warning && showBanner) {
            this.ui.setRetuneReminderBanner(true, warning.message);
        }
        if (resetAfter) {
            this.resetOpenStringMonitor();
        }
        return warning ? warning.message : null;
    }

    goToTunerFromRetune() {
        this.ui.setModalOpen('noteFlightGameOverModal', false);
        this.ui.setModalOpen('chordNinjaGameOverModal', false);
        this.ui.setModalOpen('frogLadderGameOverModal', false);
        this.ui.setRetuneReminderBanner(false);
        this.resetOpenStringMonitor();
        if (this.isTunableInstrument()) {
            this.setMode('tuner');
        }
    }

    requiresRollingAudioBuffer(mode = this.mode) {
        return mode === 'position' || mode === 'melody' || mode === 'record' || mode === 'editor';
    }

    syncRollingAudioAttachment() {
        if (!this.rollingAudio) return;
        const shouldAttach = Boolean(
            this.audioEngine.isRunning &&
            this.audioEngine.audioCtx &&
            this.audioEngine.inputMerger &&
            this.requiresRollingAudioBuffer(this.mode)
        );
        if (shouldAttach) {
            if (!this.rollingAudio.processor) {
                this.rollingAudio.attach(this.audioEngine.audioCtx, this.audioEngine.inputMerger);
            }
        } else if (this.rollingAudio.processor) {
            this.rollingAudio.detach();
        }
    }

    syncAudioProcessingMode(mode = this.mode) {
        if (!this.audioEngine) return;
        const shouldPause = (mode === 'progress' || mode === 'teacher');
        this.audioEngine.setProcessingPaused(shouldPause);
    }

    handlePreSteerHint(hint) {
        if (!hint) return;
        if (this.mode === 'notenflug' && this.noteFlightGame?.running) {
            this.noteFlightGame.onPreSteerHint?.(hint);
        } else if (this.mode === 'akkordninja' && this.chordNinjaGame?.running) {
            this.chordNinjaGame.onPreSteerHint?.(hint);
        } else if (this.mode === 'froschleiter' && this.frogLadderGame?.running) {
            this.frogLadderGame.onPreSteerHint?.(hint);
        } else if (this.mode === 'museumswaechter' && this.museumGame?.running) {
            this.museumGame.onPreSteerHint?.(hint?.delta ?? hint);
        }
    }

    handlePitchResult(result) {
        const nowMs = performance.now();
        if (this.mode === 'progress' || this.mode === 'teacher') {
            return;
        }
        if (result) {
            this.recordOpenStringSample(result);
        }
        if (this.mode === 'notenflug') {
            if (this.noteFlightGame && this.noteFlightGame.running) this.noteFlightGame.onPitchSample(result);
            return;
        }
        if (this.mode === 'akkordninja') {
            if (this.chordNinjaGame && this.chordNinjaGame.running) this.chordNinjaGame.onPitchSample(result);
            return;
        }
        if (this.mode === 'froschleiter') {
            if (this.frogLadderGame && this.frogLadderGame.running) this.frogLadderGame.onPitchSample(result);
            return;
        }
        if (this.mode === 'museumswaechter') {
            if (this.museumGame && this.museumGame.running) {
                this.museumGame.onPitchSample(
                    result?.frequency ?? result?.freq,
                    result?.midi,
                    result?.cents,
                    result?.confidence ?? result?.clarity
                );
            }
            return;
        }
        if (this.mode === 'bogentaucher') {
            if (this.bogenTaucherGame && this.bogenTaucherGame.running) {
                this.bogenTaucherGame.onPitchSample(result);
            }
            return;
        }
        if (this.mode === 'katzenparade') {
            if (this.katzenParadeGame && this.katzenParadeGame.running) {
                this.katzenParadeGame.onPitchSample(result);
            }
            return;
        }
        if (!result) {
            this.holdFrames = 0;
            this.lastCelebratedMidi = null;
            this.lastStableMidi = null;
            this.melodyPrevFinishedMidi = null;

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
            if (!this.lastSilentFrameRendered) {
                this.ui.updateTunerDisplay('--', 0, 'silent');
                if (this.mode === 'tuner') {
                    this.ui.updateTunerStringsPanel({
                        refFreq: this.audioEngine.referenceA4,
                        detectedMidi: null,
                        cents: 0,
                        tunedMap: this.tunerTunedStrings
                    });
                }
            }
            if (this.mode === 'audiomidi') {
                const active = this.midiOut.processDetectedPitch(null, 0, this.audioEngine.audioCtx);
                if (active === null && !this.lastSilentFrameRendered) {
                    this.ui.updateAudioMidiMonitor({ midi: null });
                }
            }
            if (this.mode === 'position') {
                this.pitchCurve.pushSample(null, 0, nowMs);
            }
            const posCurveDue = (this.mode === 'position' && (nowMs - this.lastSilentCurveDrawMs) >= 65);
            const needsContinuousSilentRedraw = (
                posCurveDue ||
                nowMs < this.hitAnimUntil ||
                (this.mode === 'record' && this.recorder.isRecording) ||
                (this.mode === 'editor' && this.editorRecorder.isRecording)
            );
            if (!this.lastSilentFrameRendered || needsContinuousSilentRedraw) {
                if (posCurveDue) this.lastSilentCurveDrawMs = nowMs;
                this.renderVisuals(null, 0);
            }
            this.lastSilentFrameRendered = true;
            return;
        }

        this.lastSilentFrameRendered = false;

        const { midi, cents } = result;
        const shownCents = result.displayCents !== undefined ? result.displayCents : cents;
        if (this.mode === 'audiomidi') {
            const active = this.midiOut.processDetectedPitch(result, this.lastMicLevelPercent, this.audioEngine.audioCtx);
            const activeName = active !== null ? this.midiHandler.midiToNoteName(active) : '--';
            const fallbackVel = Math.max(45, Math.min(125, Math.round(45 + (this.lastMicLevelPercent || 50) * 0.8)));
            const vel = this.midiOut.lastVelocity || fallbackVel;
            this.ui.updateAudioMidiMonitor({
                noteName: activeName,
                midi: active,
                velocity: vel,
                hz: result.frequency || 0
            });
            return;
        }
        if (this.mode === 'position') {
            this.pitchCurve.pushSample(midi, shownCents, nowMs);
        }
        const noteStr = this.midiHandler.midiToNoteName(midi);
        const tol = this.getToleranceForCurrentContext();
        const isGood = Math.abs(cents) <= tol.good;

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
                    const hitMs = performance.now();
                    const waitMs = Math.max(0, Math.round(hitMs - (this.melodySilenceEnteredMs || hitMs)));
                    const samples = this.currentNoteSamples.length > 0 ? this.currentNoteSamples : Array.of(cents);
                    this.resetPlayState();
                    this.holdFrames = 0;
                    const avgCents = samples.reduce((a, b) => a + b, 0) / samples.length;
                    const avgAbsCents = samples.reduce((a, b) => a + Math.abs(b), 0) / samples.length;
                    this.melodyRunResults[range.start] = {
                        index: range.start,
                        midi,
                        avgCents,
                        avgAbsCents,
                        sampleCount: samples.length,
                        waitMs,
                        usedHint: false
                    };
                    this.triggerHitFeedback(midi);
                    if (range.start >= range.end) {
                        this.completeMelodyRun();
                    } else {
                        this.melodyIndex = range.start + 1;
                        this.audioEngine.resetPitchHistory();
                        if (this.currentNotes[this.melodyIndex] === midi) {
                            this.waitingForRetrigger = true;
                            this.melodyPrevFinishedMidi = null;
                            this.silenceFrames = 0;
                        } else {
                            this.melodyPrevFinishedMidi = midi;
                        }
                        this.armEarNoteWaitTimer();
                        this.updateEngineContext();
                    }
                    this.renderVisuals(midi, shownCents);
                    return;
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

        if (this.mode === 'melody' && this.melodyPrevFinishedMidi !== null && midi === this.currentNotes[this.melodyIndex]) {
            const targetFreq = result.frequency || this.audioEngine.midiToFreq(midi);
            const prevDist = Math.abs(1200 * Math.log2(targetFreq / this.audioEngine.midiToFreq(this.melodyPrevFinishedMidi)));
            const targetDist = Math.abs(cents);
            if (prevDist <= targetDist || (prevDist <= 42 && targetDist >= 55)) {
                this.holdFrames = 0;
                this.lastStableMidi = null;
                this.ui.updateTunerDisplay(noteStr, shownCents, 'normal');
                this.renderVisuals(midi, shownCents);
                return;
            }
            this.melodyPrevFinishedMidi = null;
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
            if (this.holdFrames >= this.requiredHoldFrames && isGood) {
                const firstTimeTuned = !this.tunerTunedStrings[midi];
                this.tunerTunedStrings[midi] = true;
                this.tunerStringTelemetry[midi] = {
                    midi,
                    freqHz: result.frequency || this.audioEngine.midiToFreq(midi),
                    cents,
                    rawRms: result.rawRms || 0,
                    yinVal: result.yinVal || 0
                };
                const totalNeeded = this.playedInstrument === 'guitar' ? 6 : 4;
                if (firstTimeTuned) {
                    this.triggerHitFeedback(midi);
                    if (Object.keys(this.tunerStringTelemetry).length >= totalNeeded) {
                        this.saveActiveInstrumentCalibration({ auto: true });
                    } else {
                        this.ui.updateTunerCalibrationUI(this.getTunerCalibrationUIContext(this.playedInstrument));
                    }
                }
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
                const usedHint = Boolean(this.melodyNoteHelpTriggered);
                const waitMs = this.melodyNoteStartMs > 0 ? Math.max(0, Math.round(nowMs - this.melodyNoteStartMs)) : 0;
                this.clearEarNoteWaitTimer();
                const samples = this.currentNoteSamples.length > 0 ? this.currentNoteSamples : Array.of(cents);
                const avgCents = samples.reduce((a, b) => a + b, 0) / samples.length;
                const avgAbsCents = samples.reduce((a, b) => a + Math.abs(b), 0) / samples.length;
                this.melodyRunResults[this.melodyIndex] = {
                    index: this.melodyIndex,
                    midi: finishedMidi,
                    avgCents,
                    avgAbsCents,
                    sampleCount: samples.length,
                    waitMs,
                    usedHint
                };
                this.currentNoteSamples = new Array();
                this.triggerHitFeedback(finishedMidi);

                if (this.melodyIndex < range.end) {
                    this.melodyIndex++;
                    this.audioEngine.resetPitchHistory();
                    if (this.currentNotes[this.melodyIndex] === finishedMidi) {
                        this.waitingForRetrigger = true;
                        this.melodyPrevFinishedMidi = null;
                        this.silenceFrames = 0;
                    } else {
                        this.melodyPrevFinishedMidi = finishedMidi;
                    }
                    this.armEarNoteWaitTimer();
                    this.updateEngineContext();
                } else {
                    this.melodyPrevFinishedMidi = null;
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
        if (
            this.mode === 'tuner' ||
            this.mode === 'progress' ||
            this.mode === 'teacher' ||
            this.mode === 'audiomidi' ||
            this.mode === 'notenflug' ||
            this.mode === 'akkordninja' ||
            this.mode === 'froschleiter'
        ) {
            return;
        }

        const hitProgress = Math.max(0, this.hitAnimUntil - performance.now()) / 350;
        const showMelodyEval = (this.mode === 'melody' && this.melodyRunFinished && this.melodySilenceEvalActive && this.playingMelodyIndex < 0);
        const noteEvaluationMap = showMelodyEval ? this.buildMelodyEvaluationMap() : null;
        const targetMidi = (this.mode === 'melody' && !showMelodyEval)
            ? (this.playingMelodyIndex >= 0 ? this.currentNotes[this.playingMelodyIndex] : this.currentNotes[this.melodyIndex])
            : null;
        const nextTargetMidi = (this.mode === 'melody' && !showMelodyEval && this.playingMelodyIndex < 0 && this.melodyIndex + 1 < this.currentNotes.length)
            ? this.currentNotes[this.melodyIndex + 1]
            : null;
        const splitActive = (this.mode === 'position' && this.showLiveHistory && this.deviceMode !== 'mobile');
        const visibleFrets = splitActive ? Math.min(12, Math.max(7, this.fretUI.maxFret + 1)) : 12;
        const earFretHidden = (
            this.mode === 'melody' &&
            this.melodyEarEnabled &&
            this.melodyEarCompletedRuns >= 2 &&
            !this.melodyRunFinished
        );
        const fretboardVisible = (this.mode !== 'editor' && !earFretHidden);

        if (this.mode === 'melody' && this.melodyViewMode === 'guitar') {
            if (fretboardVisible) {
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
            }
            this.fretUI.drawGuitarTabSheet(
                this.currentNotes,
                this.melodyIndex,
                hitProgress,
                this.playingMelodyIndex,
                showMelodyEval ? this.melodyRunResults : null
            );
        } else if (this.mode === 'melody' && this.melodyViewMode === 'piano') {
            if (fretboardVisible) {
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
            }
            this.fretUI.drawPianoSheet(
                this.currentNotes,
                this.melodyIndex,
                hitProgress,
                this.playingMelodyIndex,
                showMelodyEval ? this.melodyRunResults : null
            );
        } else {
            if (fretboardVisible) {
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
            }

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
                    selectedIndices: this.selectedEditorIndices,
                    selectionBox: this.editorMarquee,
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

    _ensureMuseumBindings() {
        if (this._museumBound) return;
        this._museumBound = true;
        const themeSel = document.getElementById('selectMuseumTheme');
        const previewCanvas = document.getElementById('museumPreviewCanvas');
        themeSel?.addEventListener('change', () => {
            if (window.MuseumGame && previewCanvas) {
                window.MuseumGame.renderPreview(previewCanvas, themeSel.value);
            }
        });
        document.getElementById('btnMuseumStart')?.addEventListener('click', () => this.startMuseumGame(false));
        document.getElementById('btnMuseumTestTouch')?.addEventListener('click', () => this.startMuseumGame(true));
        document.getElementById('btnMuseumBack')?.addEventListener('click', () => this.quitMuseumToMenu());
        document.getElementById('btnMuseumBackTop')?.addEventListener('click', () => this.quitMuseumToMenu());
        document.getElementById('btnMuseumQuit')?.addEventListener('click', () => this.quitMuseumToMenu());
    }

    openMuseumStartPopup() {
        this._ensureMuseumBindings();
        document.getElementById('museumStage')?.classList.add('hidden');
        const modal = document.getElementById('museumStartModal');
        modal?.classList.remove('hidden');
        const themeSel = document.getElementById('selectMuseumTheme');
        const previewCanvas = document.getElementById('museumPreviewCanvas');
        if (window.MuseumGame && previewCanvas) {
            window.MuseumGame.renderPreview(previewCanvas, themeSel?.value || 'egypt');
        }
    }

    async startMuseumGame(touchControl = false) {
        this._ensureMuseumBindings();
        const modal = document.getElementById('museumStartModal');
        const stage = document.getElementById('museumStage');
        const canvas = document.getElementById('museumCanvas');
        if (!canvas || !window.MuseumGame) return;

        if (!touchControl && !this.audioEngine.isRunning) {
            try {
                await this.audioEngine.start();
            } catch (err) {
                const statusEl = document.getElementById('museumMicStatus');
                if (statusEl) statusEl.textContent = '⚠️ Mikrofon nicht verfügbar – nutze „👆 Touch/Maus testen“.';
                return;
            }
        }

        if (!this.museumAudio && window.MuseumAudio) {
            this.museumAudio = new window.MuseumAudio({
                onLowSfx: (ms) => this.audioEngine?.suppressPitchForMs?.(ms)
            });
        }
        if (!this.museumGame) {
            this.museumGame = new window.MuseumGame(canvas, {
                audio: this.museumAudio,
                onEvent: (ev) => {
                    if (ev === 'spotlight') this.triggerGameEventTip?.('museum_spotlight');
                    else if (ev === 'shortcircuit') this.triggerGameEventTip?.('museum_shortcircuit');
                    else if (ev === 'arrest') this.triggerGameEventTip?.('museum_arrest');
                }
            });
        }

        const compactMobile = window.innerWidth <= 900;
        const isPortrait = window.innerHeight > window.innerWidth;
        this.museumGame.setViewportLayout({ compactMobile, isPortrait });

        const theme = document.getElementById('selectMuseumTheme')?.value || 'egypt';
        const hintDifficulty = document.getElementById('selectMuseumHintDiff')?.value || 'easy';
        const alarmPauseSec = Number(document.getElementById('selectMuseumAlarmPause')?.value || 4);

        modal?.classList.add('hidden');
        stage?.classList.remove('hidden');
        this.museumGame.start({ theme, hintDifficulty, alarmPauseSec, touchControl });
    }

    quitMuseumToMenu() {
        if (this.museumGame) this.museumGame.stop();
        document.getElementById('museumStage')?.classList.add('hidden');
        document.getElementById('museumStartModal')?.classList.add('hidden');
        this.setMode('spiele');
    }

    _ensureGamesHubBindings() {
        if (this._gamesHubBound) return;
        this._gamesHubBound = true;
        document.getElementById('btnGamesHubClose')?.addEventListener('click', () => {
            document.getElementById('gamesHubModal')?.classList.add('hidden');
            const back = (this.previousModeBeforeGame && this.previousModeBeforeGame !== 'spiele') ? this.previousModeBeforeGame : 'position';
            this.setMode(back);
        });
        document.querySelectorAll('#gamesHubGrid [data-launch-game]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const targetGame = btn.getAttribute('data-launch-game');
                document.getElementById('gamesHubModal')?.classList.add('hidden');
                if (targetGame) this.setMode(targetGame);
            });
        });
    }

    openGamesHubModal() {
        this._ensureGamesHubBindings();
        document.getElementById('gamesHubModal')?.classList.remove('hidden');
    }

    _ensureKatzenParadeBindings() {
        if (this._katzenParadeBound) return;
        this._katzenParadeBound = true;
        document.getElementById('btnKatzenParadeStart')?.addEventListener('click', () => this.startKatzenParadeGame(false));
        document.getElementById('btnKatzenParadeTestTouch')?.addEventListener('click', () => this.startKatzenParadeGame(true));
        document.getElementById('btnKatzenParadeBack')?.addEventListener('click', () => this.quitKatzenParadeToMenu());
        document.getElementById('btnKatzenParadeBackTop')?.addEventListener('click', () => this.quitKatzenParadeToMenu());
        document.getElementById('btnKatzenParadeQuit')?.addEventListener('click', () => this.quitKatzenParadeToMenu());
    }

    openKatzenParadeStartPopup() {
        this._ensureKatzenParadeBindings();
        document.getElementById('katzenParadeStage')?.classList.add('hidden');
        document.getElementById('katzenParadeStartModal')?.classList.remove('hidden');
        const previewCanvas = document.getElementById('katzenParadePreviewCanvas');
        if (window.KatzenParadeGame && previewCanvas) {
            window.KatzenParadeGame.renderPreview(previewCanvas);
        }
    }

    async startKatzenParadeGame(touchControl = false) {
        this._ensureKatzenParadeBindings();
        const modal = document.getElementById('katzenParadeStartModal');
        const stage = document.getElementById('katzenParadeStage');
        const canvas = document.getElementById('katzenParadeCanvas');
        if (!canvas || !window.KatzenParadeGame) return;

        if (!touchControl && !this.audioEngine.isRunning) {
            try {
                await this.audioEngine.start();
            } catch (err) {
                const statusEl = document.getElementById('katzenParadeMicStatus');
                if (statusEl) statusEl.textContent = '⚠️ Mikrofon nicht verfügbar – nutze „👆 Touch/Maus testen“.';
                return;
            }
        }

        if (!this.katzenParadeAudio && window.KatzenParadeAudio) {
            this.katzenParadeAudio = new window.KatzenParadeAudio({
                onLowSfx: (ms) => this.audioEngine?.suppressPitchForMs?.(ms)
            });
        }
        if (!this.katzenParadeGame) {
            this.katzenParadeGame = new window.KatzenParadeGame(canvas, {
                audio: this.katzenParadeAudio,
                onEvent: (ev) => {
                    if (ev === 'pickup') this.triggerGameEventTip?.('katzen_pickup');
                    else if (ev === 'dropoff') this.triggerGameEventTip?.('katzen_dropoff');
                    else if (ev === 'opinion') this.triggerGameEventTip?.('katzen_opinion');
                }
            });
        }

        const difficulty = document.getElementById('selectKatzenParadeDiff')?.value || 'medium';
        const startString = document.getElementById('selectKatzenParadeString')?.value || 'all';
        modal?.classList.add('hidden');
        stage?.classList.remove('hidden');
        this.katzenParadeGame.start({ difficulty, startString, touchControl });
    }

    quitKatzenParadeToMenu() {
        if (this.katzenParadeGame) this.katzenParadeGame.stop();
        document.getElementById('katzenParadeStage')?.classList.add('hidden');
        document.getElementById('katzenParadeStartModal')?.classList.add('hidden');
        this.setMode('spiele');
    }

    _ensureGamesHubBindings() {
        if (this._gamesHubBound) return;
        this._gamesHubBound = true;
        document.getElementById('btnGamesHubClose')?.addEventListener('click', () => {
            document.getElementById('gamesHubModal')?.classList.add('hidden');
            const back = (this.previousModeBeforeGame && this.previousModeBeforeGame !== 'spiele') ? this.previousModeBeforeGame : 'position';
            this.setMode(back);
        });
        document.querySelectorAll('#gamesHubGrid [data-launch-game]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const targetGame = btn.getAttribute('data-launch-game');
                document.getElementById('gamesHubModal')?.classList.add('hidden');
                if (targetGame) this.setMode(targetGame);
            });
        });
    }

    openGamesHubModal() {
        this._ensureGamesHubBindings();
        document.getElementById('gamesHubModal')?.classList.remove('hidden');
    }

    _ensureBogenTaucherBindings() {
        if (this._bogenTaucherBound) return;
        this._bogenTaucherBound = true;
        document.getElementById('btnBogenTaucherStart')?.addEventListener('click', () => this.startBogenTaucherGame(false));
        document.getElementById('btnBogenTaucherTestTouch')?.addEventListener('click', () => this.startBogenTaucherGame(true));
        document.getElementById('btnBogenTaucherBack')?.addEventListener('click', () => this.quitBogenTaucherToMenu());
        document.getElementById('btnBogenTaucherBackTop')?.addEventListener('click', () => this.quitBogenTaucherToMenu());
        document.getElementById('btnBogenTaucherQuit')?.addEventListener('click', () => this.quitBogenTaucherToMenu());
    }

    openBogenTaucherStartPopup() {
        this._ensureBogenTaucherBindings();
        document.getElementById('bogenTaucherStage')?.classList.add('hidden');
        document.getElementById('bogenTaucherStartModal')?.classList.remove('hidden');
        const previewCanvas = document.getElementById('bogenTaucherPreviewCanvas');
        if (window.BogenTaucherGame && previewCanvas) {
            window.BogenTaucherGame.renderPreview(previewCanvas);
        }
    }

    async startBogenTaucherGame(touchControl = false) {
        this._ensureBogenTaucherBindings();
        const modal = document.getElementById('bogenTaucherStartModal');
        const stage = document.getElementById('bogenTaucherStage');
        const canvas = document.getElementById('bogenTaucherCanvas');
        if (!canvas || !window.BogenTaucherGame) return;

        if (!touchControl && !this.audioEngine.isRunning) {
            try {
                await this.audioEngine.start();
            } catch (err) {
                const statusEl = document.getElementById('bogenTaucherMicStatus');
                if (statusEl) statusEl.textContent = '⚠️ Mikrofon nicht verfügbar – nutze „👆 Touch/Maus testen“.';
                return;
            }
        }

        if (!this.bogenTaucherAudio && window.BogenTaucherAudio) {
            this.bogenTaucherAudio = new window.BogenTaucherAudio({
                onLowSfx: (ms) => this.audioEngine?.suppressPitchForMs?.(ms)
            });
        }
        if (!this.bogenTaucherGame) {
            this.bogenTaucherGame = new window.BogenTaucherGame(canvas, {
                audio: this.bogenTaucherAudio,
                onEvent: (ev) => {
                    if (ev === 'dive') this.triggerGameEventTip?.('bogentaucher_dive');
                    else if (ev === 'gluck') this.triggerGameEventTip?.('bogentaucher_gluck');
                    else if (ev === 'podium') this.triggerGameEventTip?.('bogentaucher_podium');
                }
            });
        }

        const compactMobile = window.innerWidth <= 900;
        const isPortrait = window.innerHeight > window.innerWidth;
        this.bogenTaucherGame.setViewportLayout({ compactMobile, isPortrait });

        const difficulty = document.getElementById('selectBogenTaucherDiff')?.value || 'normal';
        modal?.classList.add('hidden');
        stage?.classList.remove('hidden');
        this.bogenTaucherGame.start({ difficulty, touchControl });
    }

    quitBogenTaucherToMenu() {
        if (this.bogenTaucherGame) this.bogenTaucherGame.stop();
        document.getElementById('bogenTaucherStage')?.classList.add('hidden');
        document.getElementById('bogenTaucherStartModal')?.classList.add('hidden');
        this.setMode('spiele');
    }

    _ensureGamesHubBindings() {
        if (this._gamesHubBound) return;
        this._gamesHubBound = true;
        document.getElementById('btnGamesHubClose')?.addEventListener('click', () => {
            document.getElementById('gamesHubModal')?.classList.add('hidden');
            const back = (this.previousModeBeforeGame && this.previousModeBeforeGame !== 'spiele') ? this.previousModeBeforeGame : 'position';
            this.setMode(back);
        });
        document.querySelectorAll('#gamesHubGrid [data-launch-game]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const targetGame = btn.getAttribute('data-launch-game');
                document.getElementById('gamesHubModal')?.classList.add('hidden');
                if (targetGame) this.setMode(targetGame);
            });
        });
    }

    openGamesHubModal() {
        this._ensureGamesHubBindings();
        document.getElementById('gamesHubModal')?.classList.remove('hidden');
    }

    _ensureKatzenParadeBindings() {
        if (this._katzenParadeBound) return;
        this._katzenParadeBound = true;
        document.getElementById('btnKatzenParadeStart')?.addEventListener('click', () => this.startKatzenParadeGame(false));
        document.getElementById('btnKatzenParadeTestTouch')?.addEventListener('click', () => this.startKatzenParadeGame(true));
        document.getElementById('btnKatzenParadeBack')?.addEventListener('click', () => this.quitKatzenParadeToMenu());
        document.getElementById('btnKatzenParadeBackTop')?.addEventListener('click', () => this.quitKatzenParadeToMenu());
        document.getElementById('btnKatzenParadeQuit')?.addEventListener('click', () => this.quitKatzenParadeToMenu());
    }

    openKatzenParadeStartPopup() {
        this._ensureKatzenParadeBindings();
        document.getElementById('katzenParadeStage')?.classList.add('hidden');
        document.getElementById('katzenParadeStartModal')?.classList.remove('hidden');
        const previewCanvas = document.getElementById('katzenParadePreviewCanvas');
        if (window.KatzenParadeGame && previewCanvas) {
            window.KatzenParadeGame.renderPreview(previewCanvas);
        }
    }

    async startKatzenParadeGame(touchControl = false) {
        this._ensureKatzenParadeBindings();
        const modal = document.getElementById('katzenParadeStartModal');
        const stage = document.getElementById('katzenParadeStage');
        const canvas = document.getElementById('katzenParadeCanvas');
        if (!canvas || !window.KatzenParadeGame) return;

        if (!touchControl && !this.audioEngine.isRunning) {
            try {
                await this.audioEngine.start();
            } catch (err) {
                const statusEl = document.getElementById('katzenParadeMicStatus');
                if (statusEl) statusEl.textContent = '⚠️ Mikrofon nicht verfügbar – nutze „👆 Touch/Maus testen“.';
                return;
            }
        }

        if (!this.katzenParadeAudio && window.KatzenParadeAudio) {
            this.katzenParadeAudio = new window.KatzenParadeAudio({
                onLowSfx: (ms) => this.audioEngine?.suppressPitchForMs?.(ms)
            });
        }
        if (!this.katzenParadeGame) {
            this.katzenParadeGame = new window.KatzenParadeGame(canvas, {
                audio: this.katzenParadeAudio,
                onEvent: (ev) => {
                    if (ev === 'pickup') this.triggerGameEventTip?.('katzen_pickup');
                    else if (ev === 'dropoff') this.triggerGameEventTip?.('katzen_dropoff');
                    else if (ev === 'opinion') this.triggerGameEventTip?.('katzen_opinion');
                }
            });
        }

        const difficulty = document.getElementById('selectKatzenParadeDiff')?.value || 'medium';
        const startString = document.getElementById('selectKatzenParadeString')?.value || 'all';
        modal?.classList.add('hidden');
        stage?.classList.remove('hidden');
        this.katzenParadeGame.start({ difficulty, startString, touchControl });
    }

    quitKatzenParadeToMenu() {
        if (this.katzenParadeGame) this.katzenParadeGame.stop();
        document.getElementById('katzenParadeStage')?.classList.add('hidden');
        document.getElementById('katzenParadeStartModal')?.classList.add('hidden');
        this.setMode('spiele');
    }

    _ensureGamesHubBindings() {
        if (this._gamesHubBound) return;
        this._gamesHubBound = true;
        document.getElementById('btnGamesHubClose')?.addEventListener('click', () => {
            document.getElementById('gamesHubModal')?.classList.add('hidden');
            const back = (this.previousModeBeforeGame && this.previousModeBeforeGame !== 'spiele') ? this.previousModeBeforeGame : 'position';
            this.setMode(back);
        });
        document.querySelectorAll('#gamesHubGrid [data-launch-game]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const targetGame = btn.getAttribute('data-launch-game');
                document.getElementById('gamesHubModal')?.classList.add('hidden');
                if (targetGame) this.setMode(targetGame);
            });
        });
    }

    openGamesHubModal() {
        this._ensureGamesHubBindings();
        document.getElementById('gamesHubModal')?.classList.remove('hidden');
    }
}

window.addEventListener('DOMContentLoaded', () => new CelloApp());

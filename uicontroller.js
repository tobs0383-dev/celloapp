import { DRUM_PATTERNS } from './metronome.js';
import { ProfileStore } from './profileStore.js';
import { NOTE_FLIGHT_THEMES, NOTE_FLIGHT_THEME_ORDER, getNoteFlightTheme } from './noteFlightThemes.js';
import { CHORD_NINJA_SETS } from './chordNinjaGame.js';

export class UIController {
    constructor(callbacks) {
        this.cb = callbacks;
        this.goodCents = 12;
        this.warnCents = 25;
        this.relaxedIntonation = false;
        this.bindEvents();
    }

    setCentTolerance({ good = 12, warn = 25, relaxed = false } = {}) {
        this.goodCents = Math.max(5, Number(good) || 12);
        this.warnCents = Math.max(this.goodCents + 5, Number(warn) || 25);
        this.relaxedIntonation = Boolean(relaxed);
    }

    bindEvents() {
        const btnStart = document.getElementById('btnStartAudio');
        const selectInput = document.getElementById('selectAudioInput');

        btnStart.addEventListener('click', () => this.cb.onToggleAudio(selectInput.value));
        selectInput.addEventListener('change', () => this.cb.onChangeAudioInput(selectInput.value));

        const btnPlayBufferedAudio = document.getElementById('btnPlayBufferedAudio');
        if (btnPlayBufferedAudio) {
            btnPlayBufferedAudio.addEventListener('click', () => this.cb.onToggleBufferedAudio());
        }

        const selectMicMode = document.getElementById('selectMicMode');
        if (selectMicMode) {
            selectMicMode.addEventListener('change', (e) => {
                this.cb.onChangeMicProfile(e.target.value);
            });
        }

        const selectNoiseGate = document.getElementById('selectNoiseGate');
        if (selectNoiseGate) {
            selectNoiseGate.addEventListener('change', (e) => {
                this.cb.onChangeNoiseGate(Number(e.target.value));
            });
        }

        const btnCalibrateSilence = document.getElementById('btnCalibrateSilence');
        if (btnCalibrateSilence) {
            btnCalibrateSilence.addEventListener('click', () => this.cb.onCalibrateSilence());
        }

        const btnToggleVibratoSmooth = document.getElementById('btnToggleVibratoSmooth');
        if (btnToggleVibratoSmooth) {
            btnToggleVibratoSmooth.addEventListener('click', () => {
                const enabled = this.cb.onToggleVibratoSmooth();
                this.setVibratoSmoothState(enabled);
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
                this.setMetronomeButtonState(running);
            });
        }

        if (inputBpm) {
            inputBpm.addEventListener('change', (e) => {
                this.cb.onChangeBpm(Number(e.target.value));
                const trigger = document.getElementById('btnMenuMetronomeTrigger');
                if (trigger && trigger.classList.contains('is-metronome-running')) {
                    trigger.textContent = `⏱ ${e.target.value} BPM`;
                }
            });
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

        const btnRecPlayAudio = document.getElementById('btnRecPlayAudio');
        if (btnRecPlayAudio) {
            btnRecPlayAudio.addEventListener('click', () => this.cb.onTogglePlayRecordAudio());
        }

        const btnRecSaveLibrary = document.getElementById('btnRecSaveLibrary');
        if (btnRecSaveLibrary) {
            btnRecSaveLibrary.addEventListener('click', () => this.cb.onSaveRecordToLibrary());
        }

        const selectRecordAction = document.getElementById('selectRecordAction');
        if (selectRecordAction) {
            selectRecordAction.addEventListener('change', (e) => {
                const act = e.target.value;
                e.target.value = '';
                if (act === 'cleanup') this.cb.onCleanupRecord();
                else if (act === 'download') this.cb.onDownloadRecord();
                else if (act === 'clear') this.cb.onClearRecord();
            });
        }

        const btnMelodyPlay = document.getElementById('btnMelodyPlay');
        if (btnMelodyPlay) {
            btnMelodyPlay.addEventListener('click', () => this.cb.onTogglePlayMelody(Number(inputBpm.value)));
        }

        const btnMelodyRestart = document.getElementById('btnMelodyRestart');
        if (btnMelodyRestart) {
            btnMelodyRestart.addEventListener('click', () => this.cb.onRestartMelody());
        }

        const selectMelodyView = document.getElementById('selectMelodyView');
        if (selectMelodyView) {
            selectMelodyView.addEventListener('change', (e) => this.cb.onChangeMelodyView(e.target.value));
        }

        const btnMelodyTargetTone = document.getElementById('btnMelodyTargetTone');
        if (btnMelodyTargetTone) {
            btnMelodyTargetTone.addEventListener('click', () => this.cb.onPlayMelodyTargetTone());
        }

        const btnMelodyLoop = document.getElementById('btnMelodyLoop');
        if (btnMelodyLoop) {
            btnMelodyLoop.addEventListener('click', () => this.cb.onToggleMelodyLoop());
        }

        const inputLoopStart = document.getElementById('inputLoopStart');
        const inputLoopEnd = document.getElementById('inputLoopEnd');
        const onLoopRangeChange = () => {
            if (inputLoopStart && inputLoopEnd) {
                this.cb.onChangeMelodyLoopRange(Number(inputLoopStart.value), Number(inputLoopEnd.value));
            }
        };
        if (inputLoopStart) inputLoopStart.addEventListener('change', onLoopRangeChange);
        if (inputLoopEnd) inputLoopEnd.addEventListener('change', onLoopRangeChange);

        const selectMelodyTrainer = document.getElementById('selectMelodyTrainer');
        if (selectMelodyTrainer) {
            selectMelodyTrainer.addEventListener('change', (e) => {
                if (this.cb.onChangeMelodyTrainerPreset) this.cb.onChangeMelodyTrainerPreset(e.target.value);
            });
        }

        const btnEarSkip = document.getElementById('btnEarSkip');
        if (btnEarSkip) {
            btnEarSkip.addEventListener('click', () => this.cb.onSkipEarRun());
        }

        const btnEarDisable = document.getElementById('btnEarDisable');
        if (btnEarDisable) {
            btnEarDisable.addEventListener('click', () => this.cb.onDisableEarMode());
        }

        const tunerPanel = document.getElementById('tunerStringsPanel');
        if (tunerPanel) {
            tunerPanel.addEventListener('click', (e) => {
                const card = e.target.closest('.tuner-string-card');
                if (!card) return;
                const midi = Number(card.dataset.stringMidi);
                if (midi) this.cb.onPlayReferenceString(midi);
            });
        }

        const selectMidiInst = document.getElementById('selectMidiInstrument');
        const selectMelodyInst = document.getElementById('selectMelodyInstrument');
        const selectEditorInst = document.getElementById('selectEditorInstrument');
        const instSelects = Array.of(selectMidiInst, selectMelodyInst, selectEditorInst).filter(Boolean);
        instSelects.forEach(sel => {
            sel.addEventListener('change', (e) => {
                instSelects.forEach(other => {
                    if (other !== sel) other.value = e.target.value;
                });
            });
        });

        const btnToggleAudioRecPanel = document.getElementById('btnToggleAudioRecPanel');
        const audioRecBar = document.getElementById('audioRecBar');
        if (btnToggleAudioRecPanel && audioRecBar) {
            btnToggleAudioRecPanel.addEventListener('click', () => {
                const isOpen = !audioRecBar.classList.toggle('hidden');
                btnToggleAudioRecPanel.classList.toggle('active', isOpen);
                this.closeAllWinMenus();
            });
        }

        const btnAudioRecToggle = document.getElementById('btnAudioRecToggle');
        if (btnAudioRecToggle) {
            btnAudioRecToggle.addEventListener('click', () => this.cb.onToggleAudioRecord());
        }

        const btnAudioRecUpload = document.getElementById('btnAudioRecUpload');
        const inputAudioRecNote = document.getElementById('inputAudioRecNote');
        if (btnAudioRecUpload) {
            btnAudioRecUpload.addEventListener('click', () => {
                const note = inputAudioRecNote ? inputAudioRecNote.value.trim() : '';
                this.cb.onUploadAudioRecord(note);
            });
        }

        const btnAudioRecDownload = document.getElementById('btnAudioRecDownload');
        if (btnAudioRecDownload) {
            btnAudioRecDownload.addEventListener('click', () => this.cb.onDownloadAudioRecord());
        }

        const btnAudioRecClear = document.getElementById('btnAudioRecClear');
        if (btnAudioRecClear) {
            btnAudioRecClear.addEventListener('click', () => this.cb.onClearAudioRecord());
        }

        const btnCloseFeedback = document.getElementById('btnCloseFeedback');
        const feedbackModal = document.getElementById('feedbackModal');
        if (btnCloseFeedback) {
            btnCloseFeedback.addEventListener('click', () => this.setFeedbackModalOpen(false));
        }
        if (feedbackModal) {
            feedbackModal.addEventListener('click', (e) => {
                if (e.target === feedbackModal) this.setFeedbackModalOpen(false);
            });
        }

        const btnUnlockFeedback = document.getElementById('btnUnlockFeedback');
        const inputFeedbackPassword = document.getElementById('inputFeedbackPassword');
        if (btnUnlockFeedback && inputFeedbackPassword) {
            btnUnlockFeedback.addEventListener('click', () => this.cb.onUnlockFeedback(inputFeedbackPassword.value));
            inputFeedbackPassword.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') this.cb.onUnlockFeedback(inputFeedbackPassword.value);
            });
        }

        const btnFeedbackAudioToggle = document.getElementById('btnFeedbackAudioToggle');
        if (btnFeedbackAudioToggle) {
            btnFeedbackAudioToggle.addEventListener('click', () => this.cb.onToggleFeedbackAudio());
        }

        const btnFeedbackUseBuffer = document.getElementById('btnFeedbackUseBuffer');
        if (btnFeedbackUseBuffer) {
            btnFeedbackUseBuffer.addEventListener('click', () => this.cb.onUseBufferedAudioInFeedback());
        }

        const btnFeedbackAudioClear = document.getElementById('btnFeedbackAudioClear');
        if (btnFeedbackAudioClear) {
            btnFeedbackAudioClear.addEventListener('click', () => this.cb.onClearFeedbackAudio());
        }

        const btnSubmitFeedback = document.getElementById('btnSubmitFeedback');
        if (btnSubmitFeedback) {
            btnSubmitFeedback.addEventListener('click', () => {
                const sender = document.getElementById('inputFeedbackSender')?.value || '';
                const category = document.getElementById('selectFeedbackCategory')?.value || 'Feedback';
                const message = document.getElementById('inputFeedbackMessage')?.value || '';
                this.cb.onSubmitFeedback({ sender, category, message });
            });
        }

        const calibModal = document.getElementById('calibrationSampleModal');
        const btnCloseCalib = document.getElementById('btnCloseCalibModal');
        if (btnCloseCalib) btnCloseCalib.addEventListener('click', () => this.setModalOpen('calibrationSampleModal', false));
        if (calibModal) {
            calibModal.addEventListener('click', (e) => {
                if (e.target === calibModal) this.setModalOpen('calibrationSampleModal', false);
            });
        }

        const btnUnlockCalib = document.getElementById('btnUnlockCalib');
        const inputCalibPw = document.getElementById('inputCalibPassword');
        if (btnUnlockCalib && inputCalibPw) {
            btnUnlockCalib.addEventListener('click', () => this.cb.onUnlockCalibration?.(inputCalibPw.value));
            inputCalibPw.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') this.cb.onUnlockCalibration?.(inputCalibPw.value);
            });
        }

        const selCalibInst = document.getElementById('selectCalibInstrument');
        if (selCalibInst) {
            selCalibInst.addEventListener('change', (e) => {
                const wrap = document.getElementById('calibCustomInstWrap');
                if (wrap) wrap.classList.toggle('hidden', e.target.value !== 'other');
            });
        }

        document.getElementById('selectRefFreq').addEventListener('change', (e) => {
            this.cb.onChangeRefFreq(Number(e.target.value));
        });

        document.getElementById('selectExercise').addEventListener('change', (e) => {
            this.cb.onSelectExercise(Number(e.target.value));
        });

        document.getElementById('midiUpload').addEventListener('change', (e) => {
            if (e.target.files[0]) {
                this.cb.onUploadMidi(e.target.files[0]);
                this.closeAllWinMenus();
                e.target.value = '';
            }
        });

        const btnCloseSettings = document.getElementById('btnCloseSettings');
        const settingsModal = document.getElementById('settingsModal');
        if (btnCloseSettings) {
            btnCloseSettings.addEventListener('click', () => this.setModalOpen('settingsModal', false));
        }
        if (settingsModal) {
            settingsModal.addEventListener('click', (e) => {
                if (e.target === settingsModal) this.setModalOpen('settingsModal', false);
            });
        }

        const btnCloseHelp = document.getElementById('btnCloseHelp');
        const helpModal = document.getElementById('helpModal');
        if (btnCloseHelp) {
            btnCloseHelp.addEventListener('click', () => this.setModalOpen('helpModal', false));
        }
        if (helpModal) {
            helpModal.addEventListener('click', (e) => {
                if (e.target === helpModal) this.setModalOpen('helpModal', false);
            });
        }
        document.querySelectorAll('.help-tab').forEach(tab => {
            tab.addEventListener('click', () => this.setHelpTab(tab.dataset.helpTab));
        });

        const btnApply = document.getElementById('btnApplyUpdate');
        if (btnApply) {
            btnApply.addEventListener('click', () => this.cb.onApplyUpdate());
        }

        const btnToastApply = document.getElementById('btnUpdateToastApply');
        if (btnToastApply) {
            btnToastApply.addEventListener('click', () => this.cb.onApplyUpdate());
        }
        const btnToastChangelog = document.getElementById('btnUpdateToastChangelog');
        if (btnToastChangelog) {
            btnToastChangelog.addEventListener('click', () => this.cb.onOpenChangelog());
        }
        const btnToastDismiss = document.getElementById('btnUpdateToastDismiss');
        if (btnToastDismiss) {
            btnToastDismiss.addEventListener('click', () => this.cb.onDismissUpdateToast?.());
        }

        const btnCloseChangelog = document.getElementById('btnCloseChangelog');
        const changelogModal = document.getElementById('changelogModal');
        if (btnCloseChangelog) {
            btnCloseChangelog.addEventListener('click', () => this.setModalOpen('changelogModal', false));
        }
        if (changelogModal) {
            changelogModal.addEventListener('click', (e) => {
                if (e.target === changelogModal) this.setModalOpen('changelogModal', false);
            });
        }

        const btnCloseWhatsNew = document.getElementById('btnCloseWhatsNew');
        const btnDismissWhatsNew = document.getElementById('btnDismissWhatsNew');
        const btnWhatsNewChangelog = document.getElementById('btnWhatsNewChangelog');
        const whatsNewModal = document.getElementById('whatsNewModal');
        if (btnCloseWhatsNew) {
            btnCloseWhatsNew.addEventListener('click', () => this.cb.onDismissWhatsNew?.());
        }
        if (btnDismissWhatsNew) {
            btnDismissWhatsNew.addEventListener('click', () => this.cb.onDismissWhatsNew?.());
        }
        if (btnWhatsNewChangelog) {
            btnWhatsNewChangelog.addEventListener('click', () => this.cb.onWhatsNewChangelog?.());
        }
        if (whatsNewModal) {
            whatsNewModal.addEventListener('click', (e) => {
                if (e.target === whatsNewModal) this.cb.onDismissWhatsNew?.();
            });
        }

        const btnOpenProfile = document.getElementById('btnOpenProfile');
        if (btnOpenProfile) {
            btnOpenProfile.addEventListener('click', () => {
                this.closeAllWinMenus();
                this.cb.onOpenProfileModal();
            });
        }

        const btnCloseProfile = document.getElementById('btnCloseProfile');
        if (btnCloseProfile) {
            btnCloseProfile.addEventListener('click', () => this.cb.onCloseProfileModal());
        }

        const profileForm = document.getElementById('profileForm');
        if (profileForm) {
            profileForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const name = document.getElementById('inputProfileName')?.value || '';
                const role = document.querySelector('input[name="profileRole"]:checked')?.value || 'student';
                this.cb.onCreateProfile(name, role);
            });
        }

        const btnContinueGuest = document.getElementById('btnContinueGuest');
        if (btnContinueGuest) {
            btnContinueGuest.addEventListener('click', () => {
                const role = document.querySelector('input[name="profileRole"]:checked')?.value || 'student';
                this.cb.onContinueGuestProfile(role);
            });
        }

        const selectMetronomeStyle = document.getElementById('selectMetronomeStyle');
        const selectDrumPattern = document.getElementById('selectDrumPattern');
        if (selectDrumPattern) {
            const byGenre = {};
            DRUM_PATTERNS.forEach(p => {
                if (!byGenre[p.genre]) {
                    const og = document.createElement('optgroup');
                    og.label = p.genre;
                    byGenre[p.genre] = og;
                    selectDrumPattern.appendChild(og);
                }
                const opt = document.createElement('option');
                opt.value = p.id;
                opt.textContent = p.name;
                byGenre[p.genre].appendChild(opt);
            });
            selectDrumPattern.addEventListener('change', (e) => this.cb.onChangeDrumPattern(e.target.value));
        }
        if (selectMetronomeStyle) {
            selectMetronomeStyle.addEventListener('change', (e) => {
                if (this.cb.onSetMetronomeStyle) {
                    const style = this.cb.onSetMetronomeStyle(e.target.value);
                    this.setMetronomeStyleUI(style);
                }
            });
        }

        const bindClick = (id, fn) => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('click', fn);
        };

        bindClick('btnCurriculumNextStart', () => this.cb.onStartNextCurriculumItem());
        bindClick('btnCurriculumOpenAll', () => this.cb.onChangeMode('progress'));
        bindClick('btnAudioMidiTestNote', () => this.cb.onAudioMidiTestNote());
        bindClick('btnRefreshMidiPorts', () => this.cb.onRefreshMidiPorts());
        bindClick('btnMidiPanic', () => this.cb.onMidiPanic());

        const selectMidiRoute = document.getElementById('selectMidiRoute');
        if (selectMidiRoute) selectMidiRoute.addEventListener('change', (e) => this.cb.onChangeAudioMidiSetting('route', e.target.value));
        const selectAudioMidiInst = document.getElementById('selectAudioMidiInst');
        if (selectAudioMidiInst) selectAudioMidiInst.addEventListener('change', (e) => this.cb.onChangeAudioMidiSetting('instrument', e.target.value));
        const selectExternalMidiPort = document.getElementById('selectExternalMidiPort');
        if (selectExternalMidiPort) selectExternalMidiPort.addEventListener('change', (e) => this.cb.onChangeAudioMidiSetting('port', e.target.value));
        const selectMidiChannel = document.getElementById('selectMidiChannel');
        if (selectMidiChannel) selectMidiChannel.addEventListener('change', (e) => this.cb.onChangeAudioMidiSetting('channel', Number(e.target.value)));

        const sliderMidiTranspose = document.getElementById('sliderMidiTranspose');
        if (sliderMidiTranspose) {
            sliderMidiTranspose.addEventListener('input', (e) => this.cb.onChangeAudioMidiSetting('semitones', Number(e.target.value)));
        }
        const selectMidiTransposePreset = document.getElementById('selectMidiTransposePreset');
        if (selectMidiTransposePreset) {
            selectMidiTransposePreset.addEventListener('change', (e) => {
                if (e.target.value === '') return;
                const val = Number(e.target.value);
                e.target.value = '';
                this.cb.onChangeAudioMidiSetting('semitones', val);
            });
        }

        const sliderMidiHold = document.getElementById('sliderMidiHold');
        if (sliderMidiHold) sliderMidiHold.addEventListener('input', (e) => this.cb.onChangeAudioMidiSetting('hold', Number(e.target.value)));

        bindClick('btnToggleArp', () => this.cb.onToggleAudioMidiArp());
        const bindMidiVal = (id, evName, key, parseFn = Number) => {
            const el = document.getElementById(id);
            if (el) el.addEventListener(evName, (e) => this.cb.onChangeAudioMidiSetting(key, parseFn(e.target.value)));
        };
        bindMidiVal('inputArpBpm', 'change', 'arpBpm');
        bindMidiVal('selectArpNoteValue', 'change', 'arpNoteValue', String);
        bindMidiVal('inputArpSteps', 'change', 'arpSteps');
        bindMidiVal('selectArpStepSize', 'change', 'arpStepSize');
        bindMidiVal('selectArpRoot', 'change', 'arpRoot');
        bindMidiVal('selectArpScale', 'change', 'arpScale', String);
        bindMidiVal('sliderAdsrAttack', 'input', 'adsrAttack');
        bindMidiVal('sliderAdsrDecay', 'input', 'adsrDecay');
        bindMidiVal('sliderAdsrSustain', 'input', 'adsrSustain');
        bindMidiVal('sliderAdsrRelease', 'input', 'adsrRelease');

        const saveLessonForm = document.getElementById('saveLessonForm');
        const selectAssignStudent = document.getElementById('selectAssignStudent');
        const saveGoalRow = document.getElementById('saveLessonGoalRow');
        if (selectAssignStudent && saveGoalRow) {
            selectAssignStudent.addEventListener('change', () => {
                saveGoalRow.classList.toggle('hidden', !selectAssignStudent.value);
            });
        }
        if (saveLessonForm) {
            saveLessonForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.cb.onConfirmSaveLesson({
                    title: document.getElementById('inputLessonTitle')?.value || '',
                    targetProfileId: selectAssignStudent?.value || '',
                    targetScore: Number(document.getElementById('inputAssignTargetScore')?.value) || 75,
                    note: document.getElementById('inputAssignNote')?.value || ''
                });
            });
        }
        bindClick('btnCloseSaveLesson', () => this.setModalOpen('saveLessonModal', false));
        bindClick('btnCancelSaveLesson', () => this.setModalOpen('saveLessonModal', false));

        bindClick('btnSendToTeacherMelody', () => this.cb.onOpenSendToTeacher());
        bindClick('btnCloseSendTeacher', () => this.setModalOpen('sendTeacherModal', false));
        bindClick('btnCancelSendTeacher', () => this.setModalOpen('sendTeacherModal', false));
        bindClick('btnConfirmShareTeacher', () => this.cb.onExportTeacherSubmission(true, document.getElementById('inputSendTeacherNote')?.value || ''));
        bindClick('btnConfirmDownloadTeacher', () => this.cb.onExportTeacherSubmission(false, document.getElementById('inputSendTeacherNote')?.value || ''));

        bindClick('btnOpenImportSubmission', () => this.cb.onOpenImportSubmissionModal());
        bindClick('btnCloseImportSubmission', () => this.setModalOpen('importSubmissionModal', false));
        const inputImportSub = document.getElementById('inputImportSubmission');
        if (inputImportSub) {
            inputImportSub.addEventListener('change', (e) => {
                if (e.target.files[0]) {
                    this.cb.onImportSubmissionFile(e.target.files[0]);
                    e.target.value = '';
                }
            });
        }
        bindClick('btnImportToEditor', () => this.cb.onOpenImportedInEditor());
        bindClick('btnSaveImportedToProgress', () => this.cb.onSaveImportedToProgress());

        const btnReplayTutorial = document.getElementById('btnReplayTutorial');
        if (btnReplayTutorial) {
            btnReplayTutorial.addEventListener('click', () => this.cb.onOpenModeTutorial());
        }

        const closeTutorial = () => this.cb.onFinishTutorial(true);
        const btnCloseTutorial = document.getElementById('btnCloseTutorial');
        const btnTutorialDone = document.getElementById('btnTutorialDone');
        const btnTutorialGoTuner = document.getElementById('btnTutorialGoTuner');
        const btnTutorialCelloTips = document.getElementById('btnTutorialCelloTips');
        const btnTunerBarTips = document.getElementById('btnTunerBarTips');
        const btnTutorialLater = document.getElementById('btnTutorialReplayLater');
        const tutorialModal = document.getElementById('tutorialModal');
        if (btnCloseTutorial) btnCloseTutorial.addEventListener('click', () => this.cb.onFinishTutorial(false));
        if (btnTutorialLater) btnTutorialLater.addEventListener('click', () => this.cb.onFinishTutorial(false));
        if (btnTutorialGoTuner) btnTutorialGoTuner.addEventListener('click', () => this.cb.onTutorialGoTuner?.());
        if (btnTutorialCelloTips) btnTutorialCelloTips.addEventListener('click', () => this.cb.onOpenCelloTuningTips?.({ fromTutorial: true }));
        if (btnTunerBarTips) btnTunerBarTips.addEventListener('click', () => this.cb.onOpenCelloTuningTips?.({ fromTutorial: false }));
        if (btnTutorialDone) btnTutorialDone.addEventListener('click', closeTutorial);
        if (tutorialModal) {
            tutorialModal.addEventListener('click', (e) => {
                if (e.target === tutorialModal) this.cb.onFinishTutorial(false);
            });
        }

        const celloTipsModal = document.getElementById('celloTuningTipsModal');
        const btnCloseCelloTips = document.getElementById('btnCloseCelloTips');
        const btnCelloTipsClose = document.getElementById('btnCelloTipsClose');
        const btnCelloTipsBack = document.getElementById('btnCelloTipsBack');
        const btnCelloTipsGoTuner = document.getElementById('btnCelloTipsGoTuner');
        if (btnCloseCelloTips) btnCloseCelloTips.addEventListener('click', () => this.cb.onCloseCelloTuningTips?.({ returnToTutorial: false }));
        if (btnCelloTipsClose) btnCelloTipsClose.addEventListener('click', () => this.cb.onCloseCelloTuningTips?.({ returnToTutorial: false }));
        if (btnCelloTipsBack) btnCelloTipsBack.addEventListener('click', () => this.cb.onCloseCelloTuningTips?.({ returnToTutorial: true }));
        if (btnCelloTipsGoTuner) btnCelloTipsGoTuner.addEventListener('click', () => this.cb.onGoToTunerFromCelloTips?.());
        if (celloTipsModal) {
            celloTipsModal.addEventListener('click', (e) => {
                if (e.target === celloTipsModal) this.cb.onCloseCelloTuningTips?.({ returnToTutorial: false });
            });
        }

        const btnClearPitchCurve = document.getElementById('btnClearPitchCurve');
        if (btnClearPitchCurve) {
            btnClearPitchCurve.addEventListener('click', () => this.cb.onClearPitchCurve());
        }

        const btnResetTutorials = document.getElementById('btnResetTutorials');
        if (btnResetTutorials) {
            btnResetTutorials.addEventListener('click', () => {
                this.closeAllWinMenus();
                this.cb.onResetTutorials();
            });
        }

        const selectProgressFilter = document.getElementById('selectProgressFilter');
        const inputProgressSearch = document.getElementById('inputProgressSearch');
        if (selectProgressFilter) {
            selectProgressFilter.addEventListener('change', (e) => {
                this.cb.onChangeProgressFilter(e.target.value || 'all', inputProgressSearch?.value || '');
            });
        }
        if (inputProgressSearch) {
            inputProgressSearch.addEventListener('input', (e) => {
                const activeDiff = selectProgressFilter?.value || 'all';
                this.cb.onChangeProgressFilter(activeDiff, e.target.value);
            });
        }

        const selectHistoryViewMode = document.getElementById('selectHistoryViewMode');
        if (selectHistoryViewMode) {
            selectHistoryViewMode.addEventListener('change', (e) => {
                if (this.cb.onChangeHistoryViewMode) {
                    this.cb.onChangeHistoryViewMode(e.target.value);
                }
            });
        }

        const selectHistoryAction = document.getElementById('selectHistoryAction');
        if (selectHistoryAction) {
            selectHistoryAction.addEventListener('change', (e) => {
                const act = e.target.value;
                e.target.value = '';
                if (act === 'cleanup') this.cb.onCleanupHistory();
                else if (act === 'toRecord') this.cb.onTransferHistoryToRecord(false);
                else if (act === 'save') this.cb.onTransferHistoryToRecord(true);
                else if (act === 'clear') this.cb.onClearHistory();
            });
        }

        const btnEditorPlay = document.getElementById('btnEditorPlay');
        if (btnEditorPlay) {
            btnEditorPlay.addEventListener('click', () => this.cb.onTogglePlayEditor(Number(inputBpm.value)));
        }

        const btnEditorRecord = document.getElementById('btnEditorRecord');
        if (btnEditorRecord) {
            btnEditorRecord.addEventListener('click', () => this.cb.onToggleEditorRecord(Number(inputBpm.value)));
        }

        const selectEditorLoad = document.getElementById('selectEditorLoad');
        if (selectEditorLoad) {
            selectEditorLoad.addEventListener('change', (e) => {
                if (e.target.value !== '') {
                    this.cb.onLoadEditorEntry(Number(e.target.value));
                    e.target.value = '';
                }
            });
        }

        bindClick('btnEditorPitchUp', () => this.cb.onEditorAdjustPitch(1));
        bindClick('btnEditorPitchDown', () => this.cb.onEditorAdjustPitch(-1));
        bindClick('btnEditorMoveLeft', () => this.cb.onEditorMoveNote(-1));
        bindClick('btnEditorMoveRight', () => this.cb.onEditorMoveNote(1));
        bindClick('btnEditorSaveLibrary', () => this.cb.onEditorSaveLibrary());

        const selectEditorTool = document.getElementById('selectEditorTool');
        if (selectEditorTool) {
            selectEditorTool.addEventListener('change', (e) => this.cb.onChangeEditorTool(e.target.value));
        }

        const selectEditorDuration = document.getElementById('selectEditorDuration');
        if (selectEditorDuration) {
            selectEditorDuration.addEventListener('change', (e) => {
                if (this.cb.onEditorSetDuration) this.cb.onEditorSetDuration(Number(e.target.value));
            });
        }

        const selectEditorNoteAction = document.getElementById('selectEditorNoteAction');
        if (selectEditorNoteAction) {
            selectEditorNoteAction.addEventListener('change', (e) => {
                const act = e.target.value;
                e.target.value = '';
                if (act === 'copy') this.cb.onEditorCopySelected();
                else if (act === 'paste') this.cb.onEditorPasteNotes();
                else if (act === 'delete') this.cb.onEditorDeleteSelected();
            });
        }

        const selectEditorAction = document.getElementById('selectEditorAction');
        if (selectEditorAction) {
            selectEditorAction.addEventListener('change', (e) => {
                const act = e.target.value;
                e.target.value = '';
                if (act === 'cleanup') this.cb.onEditorCleanup();
                else if (act === 'midi') this.cb.onEditorDownloadMidi();
                else if (act === 'png') this.cb.onEditorExportPng();
                else if (act === 'clear') this.cb.onEditorClear();
            });
        }

        bindClick('btnEditorPlayAudio', () => this.cb.onTogglePlayEditorAudio());
        bindClick('btnEditorMultiTrack', () => this.cb.onToggleEditorMultiTrack());
        const selectEditorInstrument = document.getElementById('selectEditorInstrument');
        if (selectEditorInstrument) {
            selectEditorInstrument.addEventListener('change', (e) => {
                if (this.cb.onChangeActiveTrackInstrument) this.cb.onChangeActiveTrackInstrument(e.target.value);
            });
        }
        const selectAddEditorTrack = document.getElementById('selectAddEditorTrack');
        if (selectAddEditorTrack) {
            selectAddEditorTrack.addEventListener('change', (e) => {
                const inst = e.target.value;
                e.target.value = '';
                if (inst && this.cb.onAddEditorTrack) this.cb.onAddEditorTrack(inst);
            });
        }

        bindClick('btnTeacherCreateEditor', () => this.cb.onTeacherCreateEditor());
        bindClick('btnTeacherImportZip', () => this.cb.onOpenImportSubmissionModal());
        const selectTeacherAction = document.getElementById('selectTeacherAction');
        if (selectTeacherAction) {
            selectTeacherAction.addEventListener('change', (e) => {
                const act = e.target.value;
                e.target.value = '';
                if (act === 'record') this.cb.onTeacherCreateRecord();
                else if (act === 'addStudent') this.cb.onTeacherAddStudent();
                else if (act === 'export') this.cb.onTeacherExport();
                else if (act === 'tutorial') this.cb.onTeacherOpenTutorial();
            });
        }
        bindClick('btnTeacherAddStudent', () => this.cb.onTeacherAddStudent());
        bindClick('btnProgressBackToTeacher', () => this.cb.onChangeMode('teacher'));
        bindClick('btnSwitchToDesktopHint', () => this.cb.onSelectDeviceMode('desktop'));
        const selectDeviceMode = document.getElementById('selectDeviceMode');
        if (selectDeviceMode) {
            selectDeviceMode.addEventListener('change', (e) => this.cb.onSelectDeviceMode(e.target.value));
        }

        const selectMenuInstrument = document.getElementById('selectMenuInstrument');
        if (selectMenuInstrument) {
            selectMenuInstrument.addEventListener('change', (e) => this.cb.onSelectPlayedInstrument(e.target.value));
        }

        bindClick('btnConfirmStartupSetup', () => {
            const dev = document.querySelector('input[name="startupDevice"]:checked')?.value || 'desktop';
            const inst = document.querySelector('input[name="startupInstrument"]:checked')?.value || 'cello';
            const keepAwake = (document.querySelector('input[name="startupKeepAwake"]:checked')?.value || 'yes') === 'yes';
            this.cb.onConfirmStartupSetup(dev, inst, keepAwake);
        });
        bindClick('btnMenuKeepAwake', () => this.cb.onToggleKeepAwake());

        this.setupWinMenuBar();

        bindClick('menuFileImportMidi', () => this.closeAllWinMenus());
        bindClick('menuFileImportSubmission', () => {
            this.closeAllWinMenus();
            this.cb.onOpenImportSubmissionModal();
        });
        bindClick('menuFileCheckVersion', () => {
            this.closeAllWinMenus();
            this.cb.onCheckVersion();
        });
        bindClick('menuFileChangelog', () => {
            this.closeAllWinMenus();
            this.cb.onOpenChangelog();
        });

        document.querySelectorAll('[data-mode-item]').forEach(btn => {
            btn.addEventListener('click', () => {
                const targetMode = btn.dataset.modeItem;
                this.closeAllWinMenus();
                if (targetMode) this.cb.onChangeMode(targetMode);
            });
        });

        bindClick('btnMenuOpenSettings', () => {
            this.closeAllWinMenus();
            this.setModalOpen('settingsModal', true);
        });
        bindClick('btnMenuShowTutorial', () => {
            this.closeAllWinMenus();
            this.cb.onOpenModeTutorial();
        });
        bindClick('btnMenuShowWhatsNew', () => {
            this.closeAllWinMenus();
            this.cb.onOpenWhatsNew?.();
        });
        bindClick('btnMenuOpenFeedback', () => {
            this.closeAllWinMenus();
            this.cb.onOpenFeedback();
        });
        bindClick('btnMenuOpenCalibration', () => {
            this.closeAllWinMenus();
            this.cb.onOpenCalibrationModal?.();
        });
        bindClick('btnMenuOpenFreeUpload', () => {
            this.closeAllWinMenus();
            this.cb.onOpenFreeUploadModal?.();
        });
        bindClick('btnMenuOpenAbout', () => {
            this.closeAllWinMenus();
            this.cb.onOpenAboutModal?.();
        });
        bindClick('btnMenuOpenLegal', () => {
            this.closeAllWinMenus();
            this.cb.onOpenLegalModal?.();
        });

        const aboutModal = document.getElementById('aboutModal');
        const closeAbout = () => this.setModalOpen('aboutModal', false);
        bindClick('btnCloseAbout', closeAbout);
        bindClick('btnAboutClose', closeAbout);
        bindClick('btnAboutOpenLegal', () => {
            closeAbout();
            this.cb.onOpenLegalModal?.();
        });
        if (aboutModal) {
            aboutModal.addEventListener('click', (e) => {
                if (e.target === aboutModal) closeAbout();
            });
        }

        const legalModal = document.getElementById('legalModal');
        const closeLegal = () => this.setModalOpen('legalModal', false);
        bindClick('btnCloseLegal', closeLegal);
        bindClick('btnLegalClose', closeLegal);
        bindClick('btnLegalOpenChangelog', () => {
            closeLegal();
            this.cb.onOpenChangelog?.();
        });
        if (legalModal) {
            legalModal.addEventListener('click', (e) => {
                if (e.target === legalModal) closeLegal();
            });
        }

        const freeUploadModal = document.getElementById('freeUploadModal');
        const btnCloseFreeUpload = document.getElementById('btnCloseFreeUpload');
        if (btnCloseFreeUpload) btnCloseFreeUpload.addEventListener('click', () => this.cb.onCloseFreeUploadModal?.());
        if (freeUploadModal) {
            freeUploadModal.addEventListener('click', (e) => {
                if (e.target === freeUploadModal) this.cb.onCloseFreeUploadModal?.();
            });
        }
        const btnUnlockFreeUpload = document.getElementById('btnUnlockFreeUpload');
        const inputFreeUploadPw = document.getElementById('inputFreeUploadPassword');
        if (btnUnlockFreeUpload && inputFreeUploadPw) {
            btnUnlockFreeUpload.addEventListener('click', () => this.cb.onUnlockFreeUpload?.(inputFreeUploadPw.value));
            inputFreeUploadPw.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') this.cb.onUnlockFreeUpload?.(inputFreeUploadPw.value);
            });
        }
        bindClick('btnFreeUploadRecord', () => this.cb.onToggleFreeUploadRecord?.());
        bindClick('btnFreeUploadBuffer', () => this.cb.onUseBufferedAudioInFreeUpload?.());
        bindClick('btnFreeUploadClear', () => this.cb.onClearFreeUploadAudio?.());
        const inputFreeUploadFile = document.getElementById('inputFreeUploadFile');
        if (inputFreeUploadFile) {
            inputFreeUploadFile.addEventListener('change', (e) => {
                const f = e.target.files && e.target.files[0];
                if (f) this.cb.onSelectFreeUploadFile?.(f);
                e.target.value = '';
            });
        }
        bindClick('btnSubmitFreeUpload', () => {
            const sender = document.getElementById('inputFreeUploadSender')?.value || '';
            const note = document.getElementById('inputFreeUploadNote')?.value || '';
            this.cb.onSubmitFreeUpload?.({ sender, note });
        });
        bindClick('btnStartCalibRun', () => {
            const sel = document.getElementById('selectCalibInstrument');
            const instrumentId = sel?.value || 'cello_acoustic';
            const optionLabel = sel && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex].textContent : instrumentId;
            const customInstrument = document.getElementById('inputCalibCustomInstrument')?.value || '';
            const playerRole = document.getElementById('selectCalibPlayerRole')?.value || 'teacher';
            const signalSel = document.getElementById('selectCalibSignalType');
            const signalType = signalSel?.value || 'acoustic';
            const signalLabel = signalSel && signalSel.selectedIndex >= 0 ? signalSel.options[signalSel.selectedIndex].textContent : signalType;
            const fxSel = document.getElementById('selectCalibEffects');
            const effectsUsed = fxSel?.value || 'clean';
            const effectsLabel = fxSel && fxSel.selectedIndex >= 0 ? fxSel.options[fxSel.selectedIndex].textContent : effectsUsed;
            const sender = document.getElementById('inputCalibSender')?.value || '';
            const note = document.getElementById('inputCalibNote')?.value || '';
            this.cb.onStartCalibrationRun?.({
                instrumentId,
                optionLabel,
                customInstrument,
                playerRole,
                signalType,
                signalLabel,
                effectsUsed,
                effectsLabel,
                sender,
                note
            });
        });
        bindClick('btnCancelCalibRun', () => this.cb.onCancelCalibrationRun?.());
        bindClick('btnDiscardCalibSample', () => this.cb.onDiscardCalibrationSample?.());
        bindClick('btnRetryCalibSample', () => this.cb.onRetryCalibrationRun?.());
        bindClick('btnSubmitCalibSample', () => this.cb.onSubmitCalibrationSample?.());
        bindClick('btnMenuOpenHelp', () => {
            this.closeAllWinMenus();
            this.setHelpTab('first-steps');
            this.setModalOpen('helpModal', true);
        });

        // Gain- & Auto-Gain-Steuerung (im Einstellungen-Menü + einmaliges Session-Popup)
        bindClick('btnMenuAutoGain', () => {
            this.closeAllWinMenus();
            this.cb.onOpenAutoGain?.();
        });
        bindClick('btnCloseAutoGain', () => this.cb.onCancelAutoGain?.());
        bindClick('btnAutoGainCancel', () => this.cb.onCancelAutoGain?.());
        bindClick('btnAutoGainSkipWait', () => this.cb.onSkipAutoGainWait?.());
        bindClick('btnAutoGainRetry', () => this.cb.onRunAutoGain?.());

        const autoGainBackdrop = document.getElementById('autoGainModal');
        if (autoGainBackdrop) {
            autoGainBackdrop.addEventListener('click', (e) => {
                if (e.target === autoGainBackdrop) this.cb.onCancelAutoGain?.();
            });
        }

        const selectMenuGain = document.getElementById('selectMenuGainPreset');
        if (selectMenuGain) {
            selectMenuGain.addEventListener('change', (e) => {
                this.cb.onSelectGainPreset?.(e.target.value);
            });
        }

        document.querySelectorAll('.device-choice-card input[type="radio"], .instrument-choice-card input[type="radio"], .role-option-card input[type="radio"]').forEach(radio => {
            radio.addEventListener('change', () => this.syncChoiceCards());
        });
        this.syncChoiceCards();

        bindClick('btnNoteFlightStart', () => this.cb.onStartNoteFlight?.({ useMic: true }));
        bindClick('btnNoteFlightTestTouch', () => this.cb.onStartNoteFlight?.({ useMic: false }));
        bindClick('btnNoteFlightBack', () => this.cb.onExitNoteFlightMode?.());
        bindClick('btnNoteFlightBackTop', () => this.cb.onExitNoteFlightMode?.());
        bindClick('btnNoteFlightQuit', () => this.cb.onQuitNoteFlightToMenu?.());
        bindClick('btnNoteFlightRetry', () => this.cb.onStartNoteFlight?.());
        bindClick('btnNoteFlightChooseSong', () => this.cb.onQuitNoteFlightToMenu?.());
        bindClick('btnNoteFlightLeave', () => this.cb.onExitNoteFlightMode?.());

        const selectNfEx = document.getElementById('selectNoteFlightExercise');
        if (selectNfEx) {
            selectNfEx.addEventListener('change', (e) => {
                const idx = Number(e.target.value);
                const mainSel = document.getElementById('selectExercise');
                if (mainSel) mainSel.value = String(idx);
                this.cb.onSelectExercise?.(idx);
            });
        }

        const selectNfTheme = document.getElementById('selectNoteFlightTheme');
        if (selectNfTheme) {
            selectNfTheme.innerHTML = '';
            const randOpt = document.createElement('option');
            randOpt.value = 'random';
            randOpt.textContent = '🎲 Zufällig (jede Runde neu)';
            selectNfTheme.appendChild(randOpt);
            for (const id of NOTE_FLIGHT_THEME_ORDER) {
                const t = NOTE_FLIGHT_THEMES[id];
                if (!t) continue;
                const opt = document.createElement('option');
                opt.value = t.id;
                opt.textContent = t.dropdownLabel;
                selectNfTheme.appendChild(opt);
            }
            selectNfTheme.addEventListener('change', (e) => {
                this.cb.onChangeNoteFlightTheme?.(e.target.value);
            });
        }

        bindClick('btnChordNinjaStart', () => this.cb.onStartChordNinja?.({ useMic: true }));
        bindClick('btnChordNinjaTestTouch', () => this.cb.onStartChordNinja?.({ useMic: false }));
        bindClick('btnChordNinjaBack', () => this.cb.onExitChordNinjaMode?.());
        bindClick('btnChordNinjaBackTop', () => this.cb.onExitChordNinjaMode?.());
        bindClick('btnChordNinjaQuit', () => this.cb.onQuitChordNinjaToMenu?.());
        bindClick('btnChordNinjaRetry', () => this.cb.onStartChordNinja?.());
        bindClick('btnChordNinjaChooseSet', () => this.cb.onQuitChordNinjaToMenu?.());
        bindClick('btnChordNinjaLeave', () => this.cb.onExitChordNinjaMode?.());

        const selectCnSet = document.getElementById('selectChordNinjaSet');
        if (selectCnSet) {
            selectCnSet.innerHTML = '';
            for (const cfg of Object.values(CHORD_NINJA_SETS)) {
                const opt = document.createElement('option');
                opt.value = cfg.id;
                opt.textContent = cfg.label;
                selectCnSet.appendChild(opt);
            }
            selectCnSet.addEventListener('change', (e) => {
                this.cb.onChangeChordNinjaConfig?.({ setId: e.target.value });
            });
        }
        const selectCnSpeed = document.getElementById('selectChordNinjaSpeed');
        if (selectCnSpeed) {
            selectCnSpeed.addEventListener('change', (e) => {
                this.cb.onChangeChordNinjaConfig?.({ speedId: e.target.value });
            });
        }
        const selectCnOrder = document.getElementById('selectChordNinjaOrder');
        if (selectCnOrder) {
            selectCnOrder.addEventListener('change', (e) => {
                this.cb.onChangeChordNinjaConfig?.({ orderMode: e.target.value });
            });
        }

        bindClick('btnFrogLadderStart', () => this.cb.onStartFrogLadder?.({ useMic: true }));
        bindClick('btnFrogLadderTestTouch', () => this.cb.onStartFrogLadder?.({ useMic: false }));
        bindClick('btnFrogLadderBack', () => this.cb.onExitFrogLadderMode?.());
        bindClick('btnFrogLadderBackTop', () => this.cb.onExitFrogLadderMode?.());
        bindClick('btnFrogLadderQuit', () => this.cb.onQuitFrogLadderToMenu?.());
        bindClick('btnFrogLadderRetry', () => this.cb.onStartFrogLadder?.());
        bindClick('btnFrogLadderChooseScale', () => this.cb.onQuitFrogLadderToMenu?.());
        bindClick('btnFrogLadderLeave', () => this.cb.onExitFrogLadderMode?.());
        bindClick('btnFrogHelpTuner', () => this.cb.onFrogHelpAction?.('tuner'));
        bindClick('btnFrogHelpAutoGain', () => this.cb.onFrogHelpAction?.('autogain'));
        bindClick('btnFrogHelpTeacher', () => this.cb.onFrogHelpAction?.('teacher'));
        bindClick('btnFrogHelpFeedback', () => this.cb.onFrogHelpAction?.('feedback'));
        bindClick('btnSaveTunerCalibration', () => this.cb.onSaveTunerCalibration?.());
        bindClick('btnResetTunerCalibration', () => this.cb.onResetTunerCalibration?.());
        bindClick('btnRetuneBannerGo', () => this.cb.onGoToTunerFromRetune?.());
        bindClick('btnRetuneBannerDismiss', () => this.setRetuneReminderBanner(false));
        bindClick('btnNoteFlightRetune', () => this.cb.onGoToTunerFromRetune?.());
        bindClick('btnChordNinjaRetune', () => this.cb.onGoToTunerFromRetune?.());
        bindClick('btnGameEventTipContinue', () => this.cb.onDismissGameEventTip?.());
        bindClick('btnFrogLadderRetune', () => this.cb.onGoToTunerFromRetune?.());

        const selectFlInst = document.getElementById('selectFrogLadderInstrument');
        if (selectFlInst) {
            selectFlInst.addEventListener('change', (e) => {
                this.cb.onChangeFrogLadderConfig?.({ instrument: e.target.value, scaleMode: 'random' });
            });
        }
        const selectFlDiff = document.getElementById('selectFrogLadderDifficulty');
        if (selectFlDiff) {
            selectFlDiff.addEventListener('change', (e) => {
                this.cb.onChangeFrogLadderConfig?.({ difficultyId: e.target.value });
            });
        }
        const selectFlScale = document.getElementById('selectFrogLadderScale');
        if (selectFlScale) {
            selectFlScale.addEventListener('change', (e) => {
                this.cb.onChangeFrogLadderConfig?.({ scaleMode: e.target.value });
            });
        }
    }

    syncChoiceCards() {
        document.querySelectorAll('.device-choice-card, .instrument-choice-card, .role-option-card').forEach(card => {
            const radio = card.querySelector('input[type="radio"]');
            if (radio) card.classList.toggle('is-selected', Boolean(radio.checked));
        });
    }

    setAudioButtonState(isRunning) {
        const btnStart = document.getElementById('btnStartAudio');
        btnStart.textContent = isRunning ? '⏹ Mikrofon aktiv' : '🎤 Mikrofon starten';
        btnStart.classList.toggle('active', isRunning);
    }

    updateGainUI({ mode = 'auto', gain = 3.0, hasCalibrated = false } = {}) {
        const numGain = Number(gain) || 3.0;
        const formattedGain = numGain.toFixed(1).replace('.', ',');
        const selectVal = mode === 'fixed' ? String(Math.round(numGain)) : 'auto';

        const menuSel = document.getElementById('selectMenuGainPreset');
        if (menuSel) {
            const hasOption = Array.from(menuSel.options).some((opt) => opt.value === selectVal);
            menuSel.value = hasOption ? selectVal : 'auto';
        }

        const menuBadge = document.getElementById('menuGainStatusBadge');
        if (menuBadge) {
            menuBadge.textContent = mode === 'fixed'
                ? `Fest · ${formattedGain}×`
                : (hasCalibrated ? `Auto · ${formattedGain}×` : `Auto-Std · ${formattedGain}×`);
        }
    }

    setAutoGainProgress({ busy = false, waiting = false, phaseText = '', progress = 0, resultText = '', canRetry = false } = {}) {
        const btnRetry = document.getElementById('btnAutoGainRetry');
        const btnSkipWait = document.getElementById('btnAutoGainSkipWait');
        const btnCancel = document.getElementById('btnAutoGainCancel');
        const btnClose = document.getElementById('btnCloseAutoGain');
        const phaseEl = document.getElementById('autoGainPhaseText');
        const barEl = document.getElementById('autoGainProgressBar');
        const resEl = document.getElementById('autoGainResultText');

        if (btnRetry) {
            btnRetry.classList.toggle('hidden', !!busy || !canRetry);
            btnRetry.disabled = !!busy;
        }
        if (btnSkipWait) {
            btnSkipWait.classList.toggle('hidden', !waiting);
            btnSkipWait.disabled = !waiting;
        }
        if (btnCancel) btnCancel.textContent = busy ? 'Abbrechen' : 'Fertig';
        if (btnClose) btnClose.disabled = false;
        if (phaseEl && phaseText !== undefined) phaseEl.textContent = phaseText;
        if (barEl) {
            const pct = Math.max(0, Math.min(100, Math.round((Number(progress) || 0) * 100)));
            barEl.style.width = `${pct}%`;
            barEl.classList.toggle('is-waiting', !!waiting);
        }
        if (resEl && resultText !== undefined) {
            resEl.textContent = resultText;
            resEl.classList.toggle('hidden', !resultText);
        }
    }

    setupWinMenuBar() {
        const bar = document.getElementById('winMenuBar');
        if (!bar) return;
        const items = Array.from(bar.querySelectorAll('.win-menu-item'));
        let lastPointerType = 'mouse';

        bar.addEventListener('pointerdown', (e) => {
            if (e.pointerType) lastPointerType = e.pointerType;
        }, { capture: true });

        items.forEach(item => {
            const btn = item.querySelector('.win-menu-btn');
            if (!btn) return;
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const isOpen = item.classList.contains('is-open');
                if (isOpen && item.dataset.openedByHover === '1') {
                    item.dataset.openedByHover = '0';
                    return;
                }
                this.closeAllWinMenus();
                if (!isOpen) {
                    this.openWinMenuItem(item, false);
                }
            });
            btn.addEventListener('mouseenter', () => {
                if (lastPointerType === 'touch') return;
                const anyOpen = items.some(it => it.classList.contains('is-open'));
                if (anyOpen && !item.classList.contains('is-open')) {
                    this.closeAllWinMenus();
                    this.openWinMenuItem(item, true);
                }
            });
        });

        document.addEventListener('pointerdown', (e) => {
            if (!bar.contains(e.target)) {
                this.closeAllWinMenus();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAllWinMenus();
            }
        });
    }

    openWinMenuItem(item, byHover = false) {
        if (!item) return;
        const btn = item.querySelector('.win-menu-btn');
        const dropdown = item.querySelector('.win-menu-dropdown');
        item.classList.add('is-open');
        item.dataset.openedByHover = byHover ? '1' : '0';
        if (btn) btn.setAttribute('aria-expanded', 'true');
        if (dropdown) {
            dropdown.classList.remove('hidden');
            dropdown.style.left = '';
            dropdown.style.right = '';
            dropdown.style.transform = '';
            const rect = dropdown.getBoundingClientRect();
            const vw = window.innerWidth || document.documentElement.clientWidth || 390;
            if (rect.right > vw - 8) {
                dropdown.style.transform = `translateX(${Math.round(vw - 8 - rect.right)}px)`;
            } else if (rect.left < 8) {
                dropdown.style.transform = `translateX(${Math.round(8 - rect.left)}px)`;
            }
        }
    }

    closeAllWinMenus() {
        const bar = document.getElementById('winMenuBar');
        if (!bar) return;
        bar.querySelectorAll('.win-menu-item').forEach(item => {
            item.classList.remove('is-open');
            item.dataset.openedByHover = '0';
            const btn = item.querySelector('.win-menu-btn');
            const dropdown = item.querySelector('.win-menu-dropdown');
            if (btn) btn.setAttribute('aria-expanded', 'false');
            if (dropdown) {
                dropdown.classList.add('hidden');
                dropdown.style.transform = '';
            }
        });
    }

    setMetronomeButtonState(isRunning) {
        const inputBpm = document.getElementById('inputBpm');
        const bpm = inputBpm ? Number(inputBpm.value) || 80 : 80;
        const btnMetronome = document.getElementById('btnMetronome');
        if (btnMetronome) {
            btnMetronome.textContent = isRunning ? '⏹ Stoppen' : '▶ Starten';
            btnMetronome.classList.toggle('active', isRunning);
        }
        const trigger = document.getElementById('btnMenuMetronomeTrigger');
        if (trigger) {
            trigger.textContent = isRunning ? `⏱ ${bpm} BPM` : '⏱ Metronom';
            trigger.classList.toggle('is-metronome-running', isRunning);
        }
    }

    setBpmValue(bpm) {
        const inputBpm = document.getElementById('inputBpm');
        if (inputBpm) inputBpm.value = bpm;
        const trigger = document.getElementById('btnMenuMetronomeTrigger');
        if (trigger && trigger.classList.contains('is-metronome-running')) {
            trigger.textContent = `⏱ ${bpm} BPM`;
        }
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
        btnPlay.textContent = isPlaying ? '⏹ MIDI stopp' : '🎹 MIDI abspielen';
        btnPlay.classList.toggle('active', isPlaying);
    }

    setMelodyPlayState(isPlaying) {
        const btn = document.getElementById('btnMelodyPlay');
        if (!btn) return;
        btn.textContent = isPlaying ? '⏹ Stopp' : '🎹 Melodie anhören';
        btn.classList.toggle('active', isPlaying);
    }

    setMelodyStatus(text) {
        const el = document.getElementById('melodyStatusText');
        if (el) el.textContent = text;
    }

    setMelodyViewState(viewMode) {
        const sel = document.getElementById('selectMelodyView');
        if (sel) sel.value = viewMode || 'cello';
    }

    setMelodyTrainerUI({
        loopEnabled = false,
        loopStart = 1,
        loopEnd = 8,
        maxNotes = 1,
        tempoTrainer = false,
        octaveMatch = false,
        earEnabled = false
    } = {}) {
        const btnLoop = document.getElementById('btnMelodyLoop');
        if (btnLoop) {
            btnLoop.textContent = loopEnabled ? '🔁 Loop: AN' : '🔁 Loop: AUS';
            btnLoop.classList.toggle('active', loopEnabled);
        }
        const inStart = document.getElementById('inputLoopStart');
        const inEnd = document.getElementById('inputLoopEnd');
        if (inStart) {
            inStart.max = Math.max(1, maxNotes);
            inStart.value = loopStart;
        }
        if (inEnd) {
            inEnd.max = Math.max(1, maxNotes);
            inEnd.value = loopEnd;
        }

        const selTrainer = document.getElementById('selectMelodyTrainer');
        if (selTrainer) {
            if (earEnabled) selTrainer.value = 'ear';
            else if (tempoTrainer && octaveMatch) selTrainer.value = 'tempo_octave';
            else if (tempoTrainer) selTrainer.value = 'tempo';
            else if (octaveMatch) selTrainer.value = 'octave';
            else selTrainer.value = 'normal';
        }
    }

    setEarModeUI(isActive, { statusText = null, cuePercent = 0, isPlayingCue = false } = {}) {
        const appContainer = document.getElementById('appContainer');
        const panel = document.getElementById('earModePanel');
        if (appContainer) appContainer.classList.toggle('ear-active', Boolean(isActive));
        if (panel) {
            panel.classList.toggle('hidden', !isActive);
            panel.classList.toggle('is-cue-playing', Boolean(isPlayingCue));
        }
        if (statusText !== null) {
            this.setEarModeStatus(statusText, cuePercent, isPlayingCue);
        }
    }

    setEarModeStatus(statusText, cuePercent = 0, isPlayingCue = false) {
        const panel = document.getElementById('earModePanel');
        const txtEl = document.getElementById('earModeStatusText');
        const barEl = document.getElementById('earModeCueBar');
        if (panel) panel.classList.toggle('is-cue-playing', Boolean(isPlayingCue));
        if (txtEl && statusText) txtEl.textContent = statusText;
        if (barEl) barEl.style.width = `${Math.max(0, Math.min(100, cuePercent))}%`;
    }

    setMelodyFeedbackTrend(history = new Array()) {
        const el = document.getElementById('melodyFeedbackTrend');
        if (!el) return;
        if (!history || history.length === 0) {
            el.classList.add('hidden');
            el.textContent = '';
            return;
        }
        const vals = history.map(h => {
            if (typeof h.score === 'number') return `${h.score} Pkt`;
            return `${Number(h.avgPercent).toFixed(1).replace('.', ',')} %`;
        });
        const scores = history.map(h => typeof h.score === 'number' ? h.score : Math.round(Math.max(0, 100 - (Number(h.avgPercent) || 0) * 2)));
        const bestScore = Math.max(...scores);
        el.textContent = history.length > 1
            ? `Verlauf: ${vals.join(' → ')} (Bestleistung: ${bestScore} Pkt)`
            : `Erster Durchlauf gespeichert (${vals[0]})`;
        el.classList.remove('hidden');
    }

    setSilenceCalibrationState(isBusy, statusText = null, resetSelectValue = null) {
        const btn = document.getElementById('btnCalibrateSilence');
        const el = document.getElementById('silenceCalibStatus');
        const sel = document.getElementById('selectNoiseGate');
        if (btn) {
            btn.disabled = isBusy;
            btn.textContent = isBusy ? '⏳ Messe Stille (2s)...' : '🎙 2s Stille messen';
        }
        if (sel && resetSelectValue !== null) {
            sel.value = String(resetSelectValue);
        }
        if (el) {
            if (statusText) {
                el.textContent = statusText;
                el.classList.remove('hidden');
            } else {
                el.classList.add('hidden');
                el.textContent = '';
            }
        }
    }

    setPlaybackInstrument(inst = 'cello') {
        const ids = Array.of('selectMidiInstrument', 'selectMelodyInstrument', 'selectEditorInstrument', 'selectAudioMidiInst');
        ids.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = inst;
        });
    }

    setVibratoSmoothState(enabled) {
        const btn = document.getElementById('btnToggleVibratoSmooth');
        if (!btn) return;
        btn.textContent = enabled ? '〰️ Vibrato-Glättung: AN' : '〰️ Vibrato-Glättung: AUS';
        btn.classList.toggle('active', enabled);
    }

    updateKeepAwakeUI(enabled, statusText = null) {
        const btnMenu = document.getElementById('btnMenuKeepAwake');
        const label = enabled ? '🔆 Display an: AN' : '🔒 Display an: AUS';
        if (btnMenu) {
            btnMenu.textContent = label;
            btnMenu.classList.toggle('active', Boolean(enabled));
            if (statusText) btnMenu.title = statusText;
        }
    }

    renderTunerStrings(playedInstrument = 'cello', refFreq = 442) {
        const panel = document.getElementById('tunerStringsPanel');
        if (!panel) return;
        const specs = playedInstrument === 'guitar'
            ? Array.of(
                { name: 'E2 · Tiefe E', midi: 40 },
                { name: 'A2 · A-Saite', midi: 45 },
                { name: 'D3 · D-Saite', midi: 50 },
                { name: 'G3 · G-Saite', midi: 55 },
                { name: 'H3 · H-Saite', midi: 59 },
                { name: 'E4 · Hohe e', midi: 64 }
            )
            : (playedInstrument === 'piano'
                ? new Array()
                : Array.of(
                    { name: 'C-Saite · C2', midi: 36 },
                    { name: 'G-Saite · G2', midi: 43 },
                    { name: 'D-Saite · D3', midi: 50 },
                    { name: 'A-Saite · A3', midi: 57 }
                ));

        this.activeTunerMidis = specs.map(s => s.midi);
        panel.classList.toggle('is-guitar-tuner', playedInstrument === 'guitar');
        panel.replaceChildren();

        specs.forEach(sp => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'tuner-string-card';
            btn.dataset.stringMidi = String(sp.midi);
            btn.title = `Klicken für Referenzton ${sp.name}`;

            const head = document.createElement('div');
            head.className = 'tuner-string-head';
            const nm = document.createElement('span');
            nm.className = 'tuner-string-name';
            nm.textContent = sp.name;
            const hz = document.createElement('span');
            hz.className = 'tuner-string-hz';
            hz.dataset.stringHz = String(sp.midi);
            const freqVal = (refFreq * Math.pow(2, (sp.midi - 69) / 12)).toFixed(1).replace('.', ',');
            hz.textContent = `${freqVal} Hz`;
            head.appendChild(nm);
            head.appendChild(hz);

            const meter = document.createElement('div');
            meter.className = 'tuner-string-meter';
            const mark = document.createElement('div');
            mark.className = 'tuner-string-center-mark';
            const ind = document.createElement('div');
            ind.className = 'tuner-string-indicator';
            ind.dataset.stringIndicator = String(sp.midi);
            meter.appendChild(mark);
            meter.appendChild(ind);

            const st = document.createElement('div');
            st.className = 'tuner-string-status';
            st.dataset.stringStatus = String(sp.midi);
            st.textContent = 'Tippen = Referenzton';

            btn.appendChild(head);
            btn.appendChild(meter);
            btn.appendChild(st);
            panel.appendChild(btn);
        });
    }

    updateTunerStringsPanel({ refFreq = 442, detectedMidi = null, cents = 0, tunedMap = {} } = {}) {
        const stringMidis = this.activeTunerMidis && this.activeTunerMidis.length > 0
            ? this.activeTunerMidis
            : Array.of(36, 43, 50, 57);
        for (const m of stringMidis) {
            const hzEl = document.querySelector(`[data-string-hz="${m}"]`);
            if (hzEl) {
                const hz = (refFreq * Math.pow(2, (m - 69) / 12)).toFixed(1).replace('.', ',');
                hzEl.textContent = `${hz} Hz`;
            }

            const card = document.querySelector(`.tuner-string-card[data-string-midi="${m}"]`);
            const indicator = document.querySelector(`[data-string-indicator="${m}"]`);
            const statusEl = document.querySelector(`[data-string-status="${m}"]`);
            const isActive = (detectedMidi === m);
            const isTunedNow = isActive && Math.abs(cents) <= (this.goodCents || 12);
            const isEverTuned = Boolean(tunedMap[m]);

            if (card) {
                card.classList.toggle('is-active', isActive && !isTunedNow);
                card.classList.toggle('is-tuned', isTunedNow || (!isActive && isEverTuned));
            }
            if (indicator) {
                indicator.classList.toggle('visible', isActive);
                if (isActive) {
                    const clamped = Math.max(-50, Math.min(50, cents));
                    indicator.style.left = `${50 + clamped}%`;
                    indicator.style.backgroundColor = isTunedNow ? '#10b981' : (Math.abs(cents) <= (this.warnCents || 25) ? '#f59e0b' : '#ef4444');
                }
            }
            if (statusEl) {
                if (isActive) {
                    statusEl.textContent = isTunedNow ? `✓ Sauber (${cents >= 0 ? '+' : ''}${cents}c)` : `${cents >= 0 ? '+' : ''}${cents} Cent`;
                    statusEl.style.color = isTunedNow ? 'var(--color-good)' : 'var(--text-main)';
                } else if (isEverTuned) {
                    statusEl.textContent = '✓ Gestimmt (Tippen = Ton)';
                    statusEl.style.color = 'var(--color-good)';
                } else {
                    statusEl.textContent = 'Tippen = Referenzton';
                    statusEl.style.color = 'var(--text-muted)';
                }
            }
        }
    }

    setPlayRecordAudioState(hasAudio, isPlaying) {
        const btn = document.getElementById('btnRecPlayAudio');
        if (!btn) return;
        btn.disabled = !hasAudio && !isPlaying;
        btn.textContent = isPlaying ? '⏹ Audio stopp' : '🔊 Audio abspielen';
        btn.classList.toggle('active', isPlaying);
    }

    setBufferedAudioState(hasAudio, isPlaying) {
        const btn = document.getElementById('btnPlayBufferedAudio');
        if (btn) {
            btn.disabled = !hasAudio && !isPlaying;
            btn.textContent = isPlaying ? '⏹ Stopp' : '🔊 Anhören';
            btn.classList.toggle('active', isPlaying);
        }
    }

    setFeedbackBufferAvailable(hasAudio) {
        const btn = document.getElementById('btnFeedbackUseBuffer');
        if (btn) btn.classList.toggle('hidden', !hasAudio);
        const freeBtn = document.getElementById('btnFreeUploadBuffer');
        if (freeBtn) freeBtn.classList.toggle('hidden', !hasAudio);
    }

    openFreeUploadModal({ unlocked = false, defaultSender = '' } = {}) {
        const lockView = document.getElementById('freeUploadLockView');
        const mainView = document.getElementById('freeUploadMainView');
        if (lockView) lockView.classList.toggle('hidden', unlocked);
        if (mainView) mainView.classList.toggle('hidden', !unlocked);
        if (unlocked && defaultSender) {
            const senderEl = document.getElementById('inputFreeUploadSender');
            if (senderEl && !senderEl.value) senderEl.value = defaultSender;
        }
        this.setModalOpen('freeUploadModal', true);
    }

    setFreeUploadLockStatus(text = '', isBusy = false) {
        const el = document.getElementById('freeUploadLockStatus');
        const btn = document.getElementById('btnUnlockFreeUpload');
        if (el) el.textContent = text;
        if (btn) btn.disabled = isBusy;
    }

    setFreeUploadAudioState(isRecording, statusText = null, wavUrl = null) {
        const btn = document.getElementById('btnFreeUploadRecord');
        const statusEl = document.getElementById('freeUploadAudioStatus');
        const player = document.getElementById('freeUploadAudioPlayer');
        const btnClear = document.getElementById('btnFreeUploadClear');
        const btnSubmit = document.getElementById('btnSubmitFreeUpload');

        if (btn) {
            btn.textContent = isRecording ? '⏹ Aufnahme stoppen' : '⏺ Frei aufnehmen (max. 45s)';
            btn.classList.toggle('recording', isRecording);
        }
        if (statusEl && statusText !== null) statusEl.textContent = statusText;
        if (player) {
            if (wavUrl) {
                player.src = wavUrl;
                player.classList.remove('hidden');
            } else {
                player.pause();
                player.removeAttribute('src');
                player.load();
                player.classList.add('hidden');
            }
        }
        if (btnClear) btnClear.classList.toggle('hidden', !wavUrl);
        if (btnSubmit) btnSubmit.disabled = !wavUrl || isRecording;
    }

    setFreeUploadAudioStatus(text) {
        const el = document.getElementById('freeUploadAudioStatus');
        if (el && text) el.textContent = text;
    }

    setFreeUploadSubmitBusy(isBusy, statusText = null, hasAudio = true) {
        const btn = document.getElementById('btnSubmitFreeUpload');
        const statusEl = document.getElementById('freeUploadSubmitStatus');
        if (btn) {
            btn.disabled = isBusy || !hasAudio;
            btn.textContent = isBusy ? '⏳ Sende Aufnahme...' : '📤 Freie Aufnahme senden';
        }
        if (statusEl && statusText !== null) statusEl.textContent = statusText;
    }

    setAudioRecordState(isRecording, statusText = null, wavUrl = null) {
        const btn = document.getElementById('btnAudioRecToggle');
        const statusEl = document.getElementById('audioRecStatus');
        const player = document.getElementById('audioRecPlayer');
        const noteInput = document.getElementById('inputAudioRecNote');
        const btnUpload = document.getElementById('btnAudioRecUpload');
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
        if (noteInput) noteInput.classList.toggle('hidden', !wavUrl);
        if (btnUpload) btnUpload.classList.toggle('hidden', !wavUrl);
        if (btnDownload) btnDownload.classList.toggle('hidden', !wavUrl);
        if (btnClear) btnClear.classList.toggle('hidden', !wavUrl);
    }

    setAudioRecordUploadBusy(isBusy, statusText = null) {
        const btnUpload = document.getElementById('btnAudioRecUpload');
        if (btnUpload) {
            btnUpload.disabled = isBusy;
            btnUpload.textContent = isBusy ? '⏳ Sende...' : '📤 An PC senden';
        }
        if (statusText) this.setAudioRecordStatus(statusText);
    }

    setAudioRecordStatus(statusText) {
        const statusEl = document.getElementById('audioRecStatus');
        if (statusEl && statusText) statusEl.textContent = statusText;
    }

    setModalOpen(modalId, isOpen) {
        const modal = document.getElementById(modalId);
        if (modal) modal.classList.toggle('hidden', !isOpen);
    }

    setFeedbackModalOpen(isOpen) {
        this.setModalOpen('feedbackModal', isOpen);
    }

    setHelpTab(tabName = 'first-steps') {
        document.querySelectorAll('.help-tab').forEach(tab => {
            const isActive = tab.dataset.helpTab === tabName;
            tab.classList.toggle('active', isActive);
            tab.setAttribute('aria-selected', String(isActive));
        });
        document.querySelectorAll('.help-panel').forEach(panel => {
            panel.classList.toggle('hidden', panel.dataset.helpPanel !== tabName);
        });
    }

    setHistoryViewState(mode, showHistory, historyRows) {
        const toolbar = document.getElementById('fretboardToolbar');
        const container = document.getElementById('fretboardContainer');
        const historyPanel = document.getElementById('liveHistoryPanel');
        const selView = document.getElementById('selectHistoryViewMode');
        const selAction = document.getElementById('selectHistoryAction');

        const isPositionMode = (mode === 'position');
        const splitActive = isPositionMode && showHistory;

        if (toolbar) toolbar.classList.toggle('hidden', !isPositionMode);
        if (selAction) selAction.classList.toggle('hidden', !splitActive);
        if (historyPanel) historyPanel.classList.toggle('hidden', !splitActive);
        if (container) container.classList.toggle('split-view', splitActive);

        if (selView) {
            selView.value = showHistory ? (historyRows === 4 ? '4' : '1') : 'off';
        }
    }

    setFeedbackUnlocked(unlocked) {
        const lockView = document.getElementById('feedbackLockView');
        const formView = document.getElementById('feedbackFormView');
        if (lockView) lockView.classList.toggle('hidden', unlocked);
        if (formView) formView.classList.toggle('hidden', !unlocked);
    }

    setFeedbackLockStatus(text, isBusy = false) {
        const el = document.getElementById('feedbackLockStatus');
        const btn = document.getElementById('btnUnlockFeedback');
        if (el && text !== null) el.textContent = text;
        if (btn) btn.disabled = isBusy;
    }

    setFeedbackAudioState(isRecording, statusText = null, wavUrl = null) {
        const btn = document.getElementById('btnFeedbackAudioToggle');
        const statusEl = document.getElementById('feedbackAudioStatus');
        const player = document.getElementById('feedbackAudioPlayer');
        const btnClear = document.getElementById('btnFeedbackAudioClear');

        if (btn) {
            btn.textContent = isRecording ? '⏹ Aufnahme stoppen' : '⏺ Audio aufnehmen (max. 30s)';
            btn.classList.toggle('recording', isRecording);
        }
        if (statusEl && statusText !== null) statusEl.textContent = statusText;
        if (player) {
            if (wavUrl) {
                player.src = wavUrl;
                player.classList.remove('hidden');
            } else {
                player.pause();
                player.removeAttribute('src');
                player.load();
                player.classList.add('hidden');
            }
        }
        if (btnClear) btnClear.classList.toggle('hidden', !wavUrl);
    }

    setFeedbackAudioStatus(text) {
        const el = document.getElementById('feedbackAudioStatus');
        if (el && text) el.textContent = text;
    }

    setFeedbackSubmitBusy(isBusy, statusText = null, clearMessage = false) {
        const btn = document.getElementById('btnSubmitFeedback');
        const statusEl = document.getElementById('feedbackSubmitStatus');
        if (btn) {
            btn.disabled = isBusy;
            btn.textContent = isBusy ? '⏳ Sende...' : '📨 Feedback absenden';
        }
        if (statusEl && statusText !== null) statusEl.textContent = statusText;
        if (clearMessage) {
            const msgEl = document.getElementById('inputFeedbackMessage');
            if (msgEl) msgEl.value = '';
        }
    }

    openCalibrationModal(view = 'lock', { defaultSender = '', defaultRole = 'teacher' } = {}) {
        const lockView = document.getElementById('calibLockView');
        const setupView = document.getElementById('calibSetupView');
        const submitView = document.getElementById('calibSubmitView');
        if (lockView) lockView.classList.toggle('hidden', view !== 'lock');
        if (setupView) setupView.classList.toggle('hidden', view !== 'setup');
        if (submitView) submitView.classList.toggle('hidden', view !== 'submit');

        if (view === 'setup') {
            const senderInput = document.getElementById('inputCalibSender');
            if (senderInput && !senderInput.value && defaultSender) senderInput.value = defaultSender;
            const roleSel = document.getElementById('selectCalibPlayerRole');
            if (roleSel && defaultRole) roleSel.value = defaultRole;
            const statusEl = document.getElementById('calibSetupStatus');
            if (statusEl) statusEl.textContent = '';
        }
        this.setModalOpen('calibrationSampleModal', true);
    }

    setCalibrationLockStatus(text = '', isBusy = false) {
        const el = document.getElementById('calibLockStatus');
        const btn = document.getElementById('btnUnlockCalib');
        if (el) el.textContent = text;
        if (btn) btn.disabled = isBusy;
    }

    setCalibrationSetupStatus(text = '') {
        const el = document.getElementById('calibSetupStatus');
        if (el) el.textContent = text;
    }

    setCalibrationRunBanner(active = false, text = '') {
        const banner = document.getElementById('calibrationRunBanner');
        const label = document.getElementById('calibrationRunBannerText');
        if (banner) banner.classList.toggle('hidden', !active);
        if (label && text) label.textContent = text;
    }

    renderCalibrationSubmitSummary({ instrumentLabel = '', roleLabel = '', signalLabel = '', effectsLabel = '', note = '', score = 0, stars = '', avgAbsCents = 0, noteCount = 0, appVersion = '', micProfile = '', refFreq = 442, wavUrl = null } = {}) {
        const box = document.getElementById('calibSummaryBox');
        if (box) {
            box.innerHTML = '';
            const rows = [
                ['Instrument', instrumentLabel],
                ['Bauart & Effekte', `${signalLabel}${effectsLabel ? ` · ${effectsLabel}` : ''}`],
                ['Eingespielt von', roleLabel],
                ...(note ? [['Beschreibung', note]] : []),
                ['Ergebnis', `${score} / 100 ${stars} (Ø ${avgAbsCents.toFixed(1).replace('.', ',')} Cent · ${noteCount} Noten)`],
                ['Technik & App', `Version ${appVersion} · ${micProfile} · A4 = ${refFreq} Hz`]
            ];
            for (const [k, v] of rows) {
                const row = document.createElement('div');
                row.className = 'submission-summary-row';
                const strong = document.createElement('strong');
                strong.textContent = `${k}: `;
                const span = document.createElement('span');
                span.textContent = v;
                row.appendChild(strong);
                row.appendChild(span);
                box.appendChild(row);
            }
        }
        const player = document.getElementById('calibAudioPlayer');
        if (player) {
            if (wavUrl) {
                player.src = wavUrl;
                player.classList.remove('hidden');
            } else {
                player.pause();
                player.removeAttribute('src');
                player.classList.add('hidden');
            }
        }
    }

    setCalibrationSubmitBusy(isBusy, statusText = null) {
        const btn = document.getElementById('btnSubmitCalibSample');
        const statusEl = document.getElementById('calibSubmitStatus');
        if (btn) {
            btn.disabled = isBusy;
            btn.textContent = isBusy ? '⏳ Sende...' : '📨 Referenz absenden';
        }
        if (statusEl && statusText !== null) statusEl.textContent = statusText;
    }

    renderWhatsNewModal({ version = '', intro = '', items = [], onAction = null } = {}) {
        const badge = document.getElementById('whatsNewVersionBadge');
        if (badge && version) badge.textContent = `Version ${version}`;
        const introEl = document.getElementById('whatsNewIntro');
        if (introEl) introEl.textContent = intro || '';

        const listEl = document.getElementById('whatsNewList');
        if (listEl) {
            listEl.replaceChildren();
            for (const item of items) {
                const card = document.createElement('div');
                card.className = 'whatsnew-card';

                const iconEl = document.createElement('div');
                iconEl.className = 'whatsnew-icon';
                iconEl.textContent = item.icon || '✨';
                card.appendChild(iconEl);

                const content = document.createElement('div');
                content.className = 'whatsnew-content';

                const head = document.createElement('div');
                head.className = 'whatsnew-card-head';
                const title = document.createElement('span');
                title.className = 'whatsnew-card-title';
                title.textContent = item.title || '';
                head.appendChild(title);
                if (item.badge) {
                    const b = document.createElement('span');
                    b.className = 'whatsnew-badge';
                    b.textContent = item.badge;
                    head.appendChild(b);
                }
                content.appendChild(head);

                if (item.description) {
                    const desc = document.createElement('p');
                    desc.className = 'whatsnew-desc';
                    desc.textContent = item.description;
                    content.appendChild(desc);
                }

                if (item.actionLabel && typeof onAction === 'function') {
                    const actions = document.createElement('div');
                    actions.className = 'whatsnew-card-actions';
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'btn-secondary btn-compact';
                    btn.textContent = item.actionLabel;
                    btn.addEventListener('click', () => onAction(item));
                    actions.appendChild(btn);
                    content.appendChild(actions);
                }

                card.appendChild(content);
                listEl.appendChild(card);
            }
        }
        this.setModalOpen('whatsNewModal', true);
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
        const diffDot = (diff) => {
            if (diff === 1) return '🟢 ';
            if (diff === 2) return '🟡 ';
            if (diff === 3) return '🔴 ';
            return '';
        };
        const fillSelect = (select, includePlaceholder, prioritizeNoteFlight = false) => {
            if (!select) return;
            select.innerHTML = '';
            if (includePlaceholder) {
                const placeholder = document.createElement('option');
                placeholder.value = '';
                placeholder.textContent = '📂 Song / Aufnahme laden…';
                select.appendChild(placeholder);
            }
            const indexed = manifest.map((item, idx) => ({ item, idx }));
            if (prioritizeNoteFlight) {
                const rank = (cat) => {
                    if (cat === '🚀 Noten-Flug (Mit Thema-Musik)') return 0;
                    if (cat === 'Tonleitern') return 1;
                    return 2;
                };
                indexed.sort((a, b) => rank(a.item.category) - rank(b.item.category) || a.idx - b.idx);
            }
            const groups = {};
            indexed.forEach(({ item, idx }) => {
                if (!groups[item.category]) {
                    const optgroup = document.createElement('optgroup');
                    optgroup.label = item.category;
                    groups[item.category] = optgroup;
                    select.appendChild(optgroup);
                }
                const opt = document.createElement('option');
                opt.value = idx;
                const badge = diffDot(item.difficulty);
                opt.textContent = `${badge}${item.name}`;
                groups[item.category].appendChild(opt);
            });
        };

        fillSelect(document.getElementById('selectExercise'), false, false);
        fillSelect(document.getElementById('selectEditorLoad'), true, false);
        fillSelect(document.getElementById('selectNoteFlightExercise'), false, true);
    }

    updateModeLayout(mode) {
        const appContainer = document.getElementById('appContainer');
        const sheetContainer = document.getElementById('sheetContainer');
        const recordBar = document.getElementById('recordBar');
        const melodyBar = document.getElementById('melodyBar');
        const melodyFeedbackBox = document.getElementById('melodyFeedbackBox');
        const tunerStringsPanel = document.getElementById('tunerStringsPanel');
        const tunerCalibBar = document.getElementById('tunerCalibrationBar');
        const pitchCurvePanel = document.getElementById('pitchCurvePanel');
        const editorSheetWrapper = document.getElementById('editorSheetWrapper');
        const editorBar = document.getElementById('editorBar');
        const progressPanel = document.getElementById('progressPanel');
        const audioMidiPanel = document.getElementById('audioMidiPanel');
        const teacherPanel = document.getElementById('teacherPanel');
        const editorTracksPanel = document.getElementById('editorTracksPanel');
        const noteFlightStage = document.getElementById('noteFlightStage');
        const chordNinjaStage = document.getElementById('chordNinjaStage');
        const frogLadderStage = document.getElementById('frogLadderStage');
        document.body.classList.toggle('mode-editor-active', mode === 'editor');
        document.body.classList.toggle('mode-notenflug-active', mode === 'notenflug');
        document.body.classList.toggle('mode-akkordninja-active', mode === 'akkordninja');
        document.body.classList.toggle('mode-froschleiter-active', mode === 'froschleiter' || mode === 'museumswaechter' || mode === 'bogentaucher' || mode === 'katzenparade');
        this.syncActiveModeMenuUI(mode);
        if (appContainer) {
            appContainer.classList.toggle('mode-position', mode === 'position');
            appContainer.classList.toggle('mode-record', mode === 'record');
            appContainer.classList.toggle('mode-melody', mode === 'melody');
            appContainer.classList.toggle('mode-editor', mode === 'editor');
            appContainer.classList.toggle('mode-tuner', mode === 'tuner');
            appContainer.classList.toggle('mode-progress', mode === 'progress');
            appContainer.classList.toggle('mode-audiomidi', mode === 'audiomidi');
            appContainer.classList.toggle('mode-teacher', mode === 'teacher');
            appContainer.classList.toggle('mode-notenflug', mode === 'notenflug');
            appContainer.classList.toggle('mode-akkordninja', mode === 'akkordninja');
            appContainer.classList.toggle('mode-froschleiter', mode === 'froschleiter' || mode === 'museumswaechter' || mode === 'bogentaucher' || mode === 'katzenparade');
        }

        if (tunerStringsPanel) tunerStringsPanel.classList.toggle('hidden', mode !== 'tuner');
        if (tunerCalibBar) tunerCalibBar.classList.toggle('hidden', mode !== 'tuner');
        if (pitchCurvePanel) pitchCurvePanel.classList.toggle('hidden', mode !== 'position');
        if (editorSheetWrapper) editorSheetWrapper.classList.toggle('hidden', mode !== 'editor');
        if (editorBar) editorBar.classList.toggle('hidden', mode !== 'editor');
        if (editorTracksPanel && mode !== 'editor') editorTracksPanel.classList.add('hidden');
        if (progressPanel) progressPanel.classList.toggle('hidden', mode !== 'progress');
        if (audioMidiPanel) audioMidiPanel.classList.toggle('hidden', mode !== 'audiomidi');
        if (teacherPanel) teacherPanel.classList.toggle('hidden', mode !== 'teacher');
        if (noteFlightStage) noteFlightStage.classList.toggle('hidden', mode !== 'notenflug');
        if (chordNinjaStage) chordNinjaStage.classList.toggle('hidden', mode !== 'akkordninja');
        if (frogLadderStage) frogLadderStage.classList.toggle('hidden', mode !== 'froschleiter');
        const museumStage = document.getElementById('museumStage');
        if (museumStage) museumStage.classList.toggle('hidden', mode !== 'museumswaechter');
        const bogenTaucherStage = document.getElementById('bogenTaucherStage');
        if (bogenTaucherStage) bogenTaucherStage.classList.toggle('hidden', mode !== 'bogentaucher');
        const katzenParadeStage = document.getElementById('katzenParadeStage');
        if (katzenParadeStage) katzenParadeStage.classList.toggle('hidden', mode !== 'katzenparade');
        if (mode !== 'notenflug') {
            this.setModalOpen('noteFlightStartModal', false);
            this.setModalOpen('noteFlightGameOverModal', false);
        }
        if (mode !== 'akkordninja') {
            this.setModalOpen('chordNinjaStartModal', false);
            this.setModalOpen('chordNinjaGameOverModal', false);
        }
        if (mode !== 'froschleiter') {
            this.setModalOpen('frogLadderStartModal', false);
            this.setModalOpen('frogLadderGameOverModal', false);
        }
        if (mode !== 'melody') this.setEarModeUI(false);

        if (mode === 'melody') {
            sheetContainer.classList.remove('hidden', 'scrollable');
            document.getElementById('sheetCanvas').width = 1000;
            document.getElementById('sheetCanvas').height = 175;
            recordBar.classList.add('hidden');
            if (melodyBar) melodyBar.classList.remove('hidden');
            if (melodyFeedbackBox) melodyFeedbackBox.classList.remove('hidden');
        } else if (mode === 'record') {
            sheetContainer.classList.remove('hidden');
            sheetContainer.classList.add('scrollable');
            document.getElementById('sheetCanvas').width = 800;
            recordBar.classList.remove('hidden');
            if (melodyBar) melodyBar.classList.add('hidden');
            if (melodyFeedbackBox) melodyFeedbackBox.classList.add('hidden');
        } else {
            sheetContainer.classList.add('hidden');
            recordBar.classList.add('hidden');
            if (melodyBar) melodyBar.classList.add('hidden');
            if (melodyFeedbackBox) melodyFeedbackBox.classList.add('hidden');
        }
    }

    updateDeviceModeUI(deviceMode = 'desktop', mode = 'tuner') {
        const isMobile = (deviceMode === 'mobile');
        const isEssential = Array.of('tuner', 'position', 'melody').includes(mode);
        document.body.classList.toggle('device-mobile', isMobile);
        document.body.classList.toggle('mobile-essential-mode', isMobile && isEssential);
        document.body.classList.toggle('mode-tuner-active', mode === 'tuner');
        document.body.classList.toggle('mode-position-active', mode === 'position');
        document.body.classList.toggle('mode-melody-active', mode === 'melody');
        document.body.classList.toggle('mode-record-active', mode === 'record');
        document.body.classList.toggle('mode-audiomidi-active', mode === 'audiomidi');
        document.body.classList.toggle('mode-progress-active', mode === 'progress');
        document.body.classList.toggle('mode-teacher-active', mode === 'teacher');
        document.body.classList.toggle('mode-notenflug-active', mode === 'notenflug');

        const sel = document.getElementById('selectDeviceMode');
        if (sel) sel.value = isMobile ? 'mobile' : 'desktop';

        const notice = document.getElementById('mobileDesktopNotice');
        if (notice) {
            notice.classList.toggle('hidden', !(isMobile && !isEssential));
        }
    }

    setEditorPlayState(isPlaying) {
        const btn = document.getElementById('btnEditorPlay');
        if (!btn) return;
        btn.textContent = isPlaying ? '⏹ Stopp' : '▶ Abspielen';
        btn.classList.toggle('active', isPlaying);
    }

    setEditorAudioState(hasAudio, isPlaying = false) {
        const btn = document.getElementById('btnEditorPlayAudio');
        if (!btn) return;
        btn.classList.toggle('hidden', !hasAudio);
        btn.textContent = isPlaying ? '⏹ Audio Stopp' : '🔊 Audio';
        btn.classList.toggle('active', isPlaying);
    }

    renderEditorTracksPanel(isModeEditor, expanded, tracks = new Array(), activeTrackIndex = 0, { onSelectTrack = null, onChangeInstrument = null, onToggleMute = null, onDeleteTrack = null } = {}) {
        const toggleBtn = document.getElementById('btnEditorMultiTrack');
        if (toggleBtn) {
            toggleBtn.textContent = `🎛 Spuren: ${tracks.length}/4`;
            toggleBtn.classList.toggle('active', Boolean(expanded || tracks.length > 1));
        }

        const panel = document.getElementById('editorTracksPanel');
        const list = document.getElementById('editorTracksList');
        const activeInstSel = document.getElementById('selectEditorInstrument');
        const activeTrack = tracks[activeTrackIndex];
        if (activeInstSel && activeTrack && activeTrack.instrument) {
            activeInstSel.value = activeTrack.instrument;
        }

        const addSel = document.getElementById('selectAddEditorTrack');
        if (addSel) addSel.disabled = tracks.length >= 4;

        if (!panel || !list) return;
        panel.classList.toggle('hidden', !(isModeEditor && expanded));
        if (!(isModeEditor && expanded)) return;

        list.replaceChildren();
        const instLabels = {
            cello: '🎻 Cello',
            guitar: '🎸 Gitarre',
            bass: '🎸 Bass',
            choir: '🎶 Gesang',
            piano: '🎹 Klavier',
            violin: '🎻 Violine',
            organ: '⛪ Orgel',
            marimba: '🪘 Marimba'
        };

        tracks.forEach((tr, idx) => {
            const row = document.createElement('div');
            row.className = `editor-track-row${idx === activeTrackIndex ? ' is-active' : ''}`;
            row.addEventListener('click', (e) => {
                if (e.target.tagName === 'SELECT' || e.target.tagName === 'BUTTON') return;
                if (onSelectTrack) onSelectTrack(idx);
            });

            const nameEl = document.createElement('span');
            nameEl.className = 'editor-track-name';
            nameEl.textContent = tr.name || `Spur ${idx + 1}`;

            const countEl = document.createElement('span');
            countEl.className = 'editor-track-count';
            countEl.textContent = `${(tr.notes || new Array()).length} Noten`;

            const sel = document.createElement('select');
            sel.className = 'editor-track-inst-select';
            sel.title = 'Klangfarbe dieser Spur';
            Object.entries(instLabels).forEach(([val, label]) => {
                const opt = document.createElement('option');
                opt.value = val;
                opt.textContent = label;
                if ((tr.instrument || 'cello') === val) opt.selected = true;
                sel.appendChild(opt);
            });
            sel.addEventListener('change', (e) => {
                if (onChangeInstrument) onChangeInstrument(idx, e.target.value);
            });

            const muteBtn = document.createElement('button');
            muteBtn.type = 'button';
            muteBtn.className = `btn-secondary btn-compact${tr.muted ? ' active' : ''}`;
            muteBtn.textContent = tr.muted ? '🔇' : '🔊';
            muteBtn.title = tr.muted ? 'Stummschaltung aufheben' : 'Spur stummschalten';
            muteBtn.addEventListener('click', () => {
                if (onToggleMute) onToggleMute(idx);
            });

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'btn-secondary btn-compact';
            delBtn.textContent = '🗑';
            delBtn.title = 'Spur entfernen';
            delBtn.disabled = tracks.length <= 1;
            delBtn.addEventListener('click', () => {
                if (onDeleteTrack) onDeleteTrack(idx);
            });

            row.appendChild(nameEl);
            row.appendChild(countEl);
            row.appendChild(sel);
            row.appendChild(muteBtn);
            row.appendChild(delBtn);
            list.appendChild(row);
        });
    }

    setEditorRecordState(isRecording, statusText = null) {
        const btn = document.getElementById('btnEditorRecord');
        if (btn) {
            btn.textContent = isRecording ? '⏹ Stopp' : '⏺ Aufnahme';
            btn.classList.toggle('recording', isRecording);
        }
        if (statusText !== null) {
            this.setEditorStatus(statusText);
        }
    }

    setEditorStatus(text) {
        const el = document.getElementById('editorSelectedLabel');
        if (el) el.textContent = text;
    }

    setEditorSelectionUI(selectedNote, selectedIndex, totalNotes, selectedCount = 0, selectedIndices = new Set(), clipboardCount = 0, hasPitchSelection = null) {
        const effCount = selectedCount > 0 ? selectedCount : (selectedNote && selectedIndex >= 0 && selectedIndex < totalNotes ? 1 : 0);
        const hasSel = effCount > 0;
        const allowPitch = hasPitchSelection !== null
            ? Boolean(hasPitchSelection)
            : Boolean(hasSel && (!selectedNote || (!selectedNote.isRest && selectedNote.midi !== null && selectedNote.midi !== undefined)));

        ['btnEditorPitchUp', 'btnEditorPitchDown'].forEach(id => {
            const btn = document.getElementById(id);
            if (btn) btn.disabled = !hasSel || !allowPitch;
        });

        const sortedSel = Array.from(selectedIndices).filter(i => i >= 0 && i < totalNotes).sort((a, b) => a - b);
        const minSel = sortedSel.length > 0 ? sortedSel[0] : selectedIndex;
        const maxSel = sortedSel.length > 0 ? sortedSel[sortedSel.length - 1] : selectedIndex;
        const btnLeft = document.getElementById('btnEditorMoveLeft');
        const btnRight = document.getElementById('btnEditorMoveRight');
        if (btnLeft) btnLeft.disabled = !hasSel || minSel <= 0;
        if (btnRight) btnRight.disabled = !hasSel || maxSel >= totalNotes - 1;

        const selDuration = document.getElementById('selectEditorDuration');
        if (selDuration) {
            selDuration.disabled = !hasSel;
            if (selectedNote && selectedNote.durationBeats) {
                const dur = Number(selectedNote.durationBeats);
                const opts = Array.from(selDuration.options).map(o => Number(o.value));
                const nearest = opts.reduce((a, b) => (Math.abs(b - dur) < Math.abs(a - dur) ? b : a), 1);
                selDuration.value = String(nearest);
            }
        }

        const selNoteAction = document.getElementById('selectEditorNoteAction');
        if (selNoteAction) {
            selNoteAction.disabled = !hasSel && clipboardCount <= 0;
            Array.from(selNoteAction.options).forEach(opt => {
                if (opt.value === 'copy' || opt.value === 'delete') opt.disabled = !hasSel;
                if (opt.value === 'paste') opt.disabled = clipboardCount <= 0;
            });
        }
    }

    setEditorToolState(tool = 'move') {
        const selTool = document.getElementById('selectEditorTool');
        if (selTool) selTool.value = tool;
        const canvas = document.getElementById('editorCanvas');
        if (canvas) {
            canvas.classList.remove('tool-move', 'tool-pen', 'tool-rest', 'tool-eraser', 'tool-select');
            canvas.classList.add(`tool-${tool}`);
        }
    }

    setMelodyRunFeedback({
        finished = false,
        score = null,
        stars = '',
        avgPercent = 0,
        avgAbsCents = 0,
        totalNotes = 0,
        fluencyText = null,
        worstLabel = 'Höchste Abweichung:',
        top3 = new Array(),
        noteFormatter = null,
        colorResolver = null
    } = {}) {
        const avgEl = document.getElementById('melodyFeedbackAvg');
        const fluencyEl = document.getElementById('melodyFeedbackFluency');
        const worstEl = document.getElementById('melodyFeedbackWorst');
        if (!avgEl || !worstEl) return;

        if (!finished) {
            avgEl.textContent = 'Noch kein Durchlauf abgeschlossen – spiele die Melodie einmal komplett durch.';
            avgEl.style.color = 'var(--text-main)';
            if (fluencyEl) {
                fluencyEl.classList.add('hidden');
                fluencyEl.textContent = '';
            }
            worstEl.classList.add('hidden');
            worstEl.replaceChildren();
            return;
        }

        const pctStr = avgPercent.toFixed(1).replace('.', ',');
        const centStr = avgAbsCents.toFixed(1).replace('.', ',');
        const scorePart = (score !== null && score !== undefined)
            ? `Punktzahl: ${score} / 100 ${stars} · `
            : '';
        avgEl.textContent = `${scorePart}Ø Abweichung: ${pctStr} % (${centStr} Cent · ${totalNotes} Noten)`;
        avgEl.style.color = colorResolver ? colorResolver(avgAbsCents) : 'var(--color-good)';

        if (fluencyEl) {
            if (fluencyText) {
                fluencyEl.textContent = fluencyText;
                fluencyEl.classList.remove('hidden');
            } else {
                fluencyEl.classList.add('hidden');
                fluencyEl.textContent = '';
            }
        }

        worstEl.replaceChildren();
        if (top3.length > 0) {
            const label = document.createElement('span');
            label.className = 'melody-worst-label';
            label.textContent = worstLabel;
            worstEl.appendChild(label);

            top3.forEach((item, rank) => {
                const chip = document.createElement('span');
                chip.className = 'melody-worst-chip';
                const color = colorResolver ? colorResolver(item.avgCents) : '#f59e0b';
                chip.style.borderColor = color;

                const dot = document.createElement('span');
                dot.className = 'melody-worst-dot';
                dot.style.backgroundColor = color;

                const noteName = noteFormatter ? noteFormatter(item.midi) : `MIDI ${item.midi}`;
                const signedCents = Math.round(item.avgCents);
                const absPct = item.avgAbsCents.toFixed(1).replace('.', ',');
                const mainTxt = document.createElement('span');
                mainTxt.textContent = `${rank + 1}. ${noteName}`;

                const metaTxt = document.createElement('span');
                metaTxt.className = 'melody-worst-meta';
                metaTxt.textContent = item.reasonText
                    ? `(#${item.index + 1}: ${item.reasonText})`
                    : `(#${item.index + 1}: ${signedCents >= 0 ? '+' : ''}${signedCents}c / ${absPct} %)`;

                chip.appendChild(dot);
                chip.appendChild(mainTxt);
                chip.appendChild(metaTxt);
                worstEl.appendChild(chip);
            });
            worstEl.classList.remove('hidden');
        } else {
            worstEl.classList.add('hidden');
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
        if (absCents <= this.goodCents) {
            tunerDisplay.classList.add('in-tune');
            centsEl.textContent = this.relaxedIntonation
                ? '✓ Ton getroffen'
                : `Sauber (${cents >= 0 ? '+' : ''}${cents} Cent)`;
            centsEl.style.color = 'var(--color-good)';
            arrowLeft.style.color = 'var(--color-good)';
            arrowRight.style.color = 'var(--color-good)';
            arrowLeft.style.transform = 'scale(1.1)';
            arrowRight.style.transform = 'scale(1.1)';
        } else {
            tunerDisplay.classList.remove('in-tune');
            const color = absCents <= this.warnCents ? 'var(--color-warn)' : 'var(--color-bad)';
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

    setVersionInfo(version, statusText, state = 'current') {
        const badge = document.getElementById('appVersionBadge');
        if (badge) badge.textContent = `Version ${version}`;

        const statusEl = document.getElementById('versionCheckStatus');
        if (statusEl) {
            statusEl.textContent = statusText;
            statusEl.classList.remove('is-current', 'is-outdated', 'is-offline');
            if (state === 'current') statusEl.classList.add('is-current');
            else if (state === 'outdated') statusEl.classList.add('is-outdated');
            else if (state === 'offline') statusEl.classList.add('is-offline');
        }

        const btnApply = document.getElementById('btnApplyUpdate');
        if (btnApply) {
            btnApply.classList.toggle('hidden', state !== 'outdated');
        }
        if (state === 'current') {
            this.hideUpdateNotification();
        }
    }

    showUpdateNotification(remoteVersion) {
        const toast = document.getElementById('updateToast');
        const textEl = document.getElementById('updateToastText');
        if (textEl) textEl.textContent = `🆕 Neue App-Version v${remoteVersion} verfügbar!`;
        if (toast) toast.classList.remove('hidden');
    }

    hideUpdateNotification() {
        const toast = document.getElementById('updateToast');
        if (toast) toast.classList.add('hidden');
    }

    appendFormattedInline(parent, text) {
        const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
        let lastIndex = 0;
        let match;
        while ((match = pattern.exec(text)) !== null) {
            if (match.index > lastIndex) {
                parent.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
            }
            const token = match[0];
            let el;
            if (token.startsWith('**')) {
                el = document.createElement('strong');
                el.textContent = token.slice(2, -2);
            } else if (token.startsWith('`')) {
                el = document.createElement('code');
                el.textContent = token.slice(1, -1);
            } else {
                el = document.createElement('em');
                el.textContent = token.slice(1, -1);
            }
            parent.appendChild(el);
            lastIndex = pattern.lastIndex;
        }
        if (lastIndex < text.length) {
            parent.appendChild(document.createTextNode(text.slice(lastIndex)));
        }
    }

    renderChangelogMarkdown(markdownText, currentVersion) {
        const titleEl = document.getElementById('changelogModalTitle');
        if (titleEl && currentVersion) {
            titleEl.textContent = `📋 Changelog (Version ${currentVersion})`;
        }

        const body = document.getElementById('changelogBody');
        if (!body) return;
        body.replaceChildren();

        const lines = String(markdownText || '').split(/\r?\n/);
        let currentSection = null;
        let currentList = null;

        for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line || line.startsWith('# ')) continue;

            if (line.startsWith('## ')) {
                currentSection = document.createElement('div');
                currentSection.className = 'changelog-release';
                const h3 = document.createElement('h3');
                h3.textContent = line.slice(3).trim();
                currentSection.appendChild(h3);
                body.appendChild(currentSection);
                currentList = null;
            } else if (line.startsWith('### ')) {
                if (!currentSection) {
                    currentSection = document.createElement('div');
                    currentSection.className = 'changelog-release';
                    body.appendChild(currentSection);
                }
                const h4 = document.createElement('h4');
                h4.textContent = line.slice(4).trim();
                currentSection.appendChild(h4);
                currentList = null;
            } else if (line.startsWith('- ')) {
                if (!currentSection) {
                    currentSection = document.createElement('div');
                    currentSection.className = 'changelog-release';
                    body.appendChild(currentSection);
                }
                if (!currentList) {
                    currentList = document.createElement('ul');
                    currentSection.appendChild(currentList);
                }
                const li = document.createElement('li');
                this.appendFormattedInline(li, line.slice(2).trim());
                currentList.appendChild(li);
            } else {
                if (!currentSection) {
                    const p = document.createElement('p');
                    p.className = 'feedback-hint';
                    this.appendFormattedInline(p, line);
                    body.appendChild(p);
                }
            }
        }
    }

    setBeginnerGuideText(htmlText) {
        const el = document.getElementById('beginnerGuideText');
        if (el) el.innerHTML = htmlText;
    }

    clearBeginnerGuideTimers() {
        if (this.beginnerGuideHideTimer) {
            clearTimeout(this.beginnerGuideHideTimer);
            this.beginnerGuideHideTimer = null;
        }
        if (this.beginnerGuideFadeTimer) {
            clearTimeout(this.beginnerGuideFadeTimer);
            this.beginnerGuideFadeTimer = null;
        }
    }

    showBeginnerGuideTimed(durationMs = 10000) {
        const bar = document.getElementById('beginnerGuideBar');
        if (!bar) return;
        this.clearBeginnerGuideTimers();
        bar.classList.remove('hidden', 'is-hiding');
        this.beginnerGuideHideTimer = setTimeout(() => {
            this.beginnerGuideHideTimer = null;
            bar.classList.add('is-hiding');
            this.beginnerGuideFadeTimer = setTimeout(() => {
                this.beginnerGuideFadeTimer = null;
                bar.classList.add('hidden');
                bar.classList.remove('is-hiding');
            }, 350);
        }, Math.max(1000, durationMs));
    }

    setActiveProfileBadge(name, role = 'student') {
        const badge = ProfileStore.roleBadge(role);
        const el = document.getElementById('activeProfileBadge');
        if (el) {
            el.textContent = name || 'User';
        }
        const headerEl = document.getElementById('winMenuUserHeader');
        if (headerEl) {
            headerEl.textContent = name
                ? `${badge} ${name} (${ProfileStore.roleLabel(role)})`
                : '👤 Aktives Profil';
        }
        const isTeacher = (role === 'teacher');
        const teacherMenuItem = document.getElementById('menuUserTeacher');
        if (teacherMenuItem) {
            teacherMenuItem.classList.toggle('hidden', !isTeacher);
        }
        const backBtn = document.getElementById('btnProgressBackToTeacher');
        if (backBtn) {
            backBtn.classList.toggle('hidden', !isTeacher);
        }
    }

    setMetronomeStyleUI(style = 'click') {
        const selStyle = document.getElementById('selectMetronomeStyle');
        const selDrum = document.getElementById('selectDrumPattern');
        const isDrums = (style === 'drums');
        if (selStyle) selStyle.value = isDrums ? 'drums' : 'click';
        if (selDrum) selDrum.classList.toggle('hidden', !isDrums);
    }

    syncActiveModeMenuUI(mode = 'position', playedInstrument = null) {
        const inst = playedInstrument || document.getElementById('selectMenuInstrument')?.value || 'cello';
        const labels = {
            position: '🎯 Intonation',
            tuner: inst === 'guitar' ? '🎸 Gitarren-Tuner' : '🎚 Stimmgerät',
            melody: '🎵 Melodie',
            record: '⏺ Aufnahme',
            editor: '✏️ Editor',
            audiomidi: '🎛 Audio → MIDI',
            notenflug: '🎮 Noten-Flug',
            akkordninja: '⚔️ Akkord-Ninja',
            froschleiter: '🐸 Frosch-Leiter',
            museumswaechter: '🚨 Museums-Wächter',
            bogentaucher: '🏊‍♂️ Bogen-Taucher',
            katzenparade: '🐱 Katzen-Parade',
            spiele: '🎮 Spiele',
            progress: '📊 Fortschrittsübersicht',
            teacher: '👩‍🏫 Lehrer-Bereich'
        };
        const isUserSection = (mode === 'progress' || mode === 'teacher');
        const btnMode = document.getElementById('btnMenuMode');
        const btnUser = document.getElementById('btnMenuUserTrigger');
        if (btnMode) btnMode.classList.toggle('has-active-view', !isUserSection);
        if (btnUser) btnUser.classList.toggle('has-active-view', isUserSection);

        const statusPill = document.getElementById('winToolbarModeStatus');
        if (statusPill) {
            statusPill.textContent = labels[mode] || '🎯 Intonation';
        }

        document.querySelectorAll('[data-mode-item]').forEach(btn => {
            const isMatch = btn.dataset.modeItem === mode;
            btn.classList.toggle('is-active', isMatch);
            btn.setAttribute('aria-checked', String(isMatch));
        });
    }

    updateInstrumentAndModeVisibility({ playedInstrument = 'cello', role = 'student', mode = 'position', profileName = 'Profil' } = {}) {
        const selInst = document.getElementById('selectMenuInstrument');
        if (selInst) selInst.value = playedInstrument;

        const isTeacher = (role === 'teacher');
        const setModeItemVisible = (val, show) => {
            const btn = document.querySelector(`[data-mode-item="${val}"]`);
            if (!btn) return;
            btn.classList.toggle('hidden', !show);
        };
        setModeItemVisible('tuner', playedInstrument !== 'piano');
        setModeItemVisible('position', playedInstrument === 'cello');
        setModeItemVisible('teacher', isTeacher);

        const tunerItem = document.querySelector('[data-mode-item="tuner"]');
        if (tunerItem) {
            tunerItem.textContent = playedInstrument === 'guitar' ? '🎸 Gitarren-Tuner' : '🎚 Stimmgerät';
        }
        const tunerTipsBtn = document.getElementById('btnTunerBarTips');
        if (tunerTipsBtn) {
            tunerTipsBtn.classList.toggle('hidden', playedInstrument !== 'cello');
        }

        this.syncActiveModeMenuUI(mode, playedInstrument);

        const userHdr = document.getElementById('winMenuUserHeader');
        if (userHdr) {
            const badge = ProfileStore.roleBadge(role);
            userHdr.textContent = `${badge} ${profileName} (${ProfileStore.roleLabel(role)})`;
        }
    }

    setNoteFlightRunningUI(isFlying) {
        const quitBtn = document.getElementById('btnNoteFlightQuit');
        if (quitBtn) quitBtn.classList.toggle('hidden', !isFlying);
    }

    setNoteFlightBackingLabel(text = '') {
        const el = document.getElementById('noteFlightBackingBadge');
        if (el && text) el.textContent = text;
    }

    setNoteFlightThemeUI(themeMode = 'random', activeThemeId = 'classic') {
        const theme = getNoteFlightTheme(activeThemeId);
        const sel = document.getElementById('selectNoteFlightTheme');
        if (sel) sel.value = themeMode === 'random' ? 'random' : theme.id;
        const desc = document.getElementById('noteFlightThemeDesc');
        if (desc) {
            desc.textContent = themeMode === 'random'
                ? `🎲 Zufällig: Jede neue Runde wählt eine Welt (Vorschau: ${theme.emoji} ${theme.name}).`
                : `${theme.emoji} ${theme.name}: ${theme.description}`;
        }
    }

    openNoteFlightStartPopup({ isMicRunning = false, selectedIndex = 0, themeMode = 'random', activeThemeId = 'classic', backingLabel = '' } = {}) {
        this.setNoteFlightRunningUI(false);
        this.setModalOpen('noteFlightGameOverModal', false);

        this.setNoteFlightThemeUI(themeMode, activeThemeId);

        const nfSel = document.getElementById('selectNoteFlightExercise');
        if (nfSel && selectedIndex >= 0) nfSel.value = String(selectedIndex);

        if (backingLabel) this.setNoteFlightBackingLabel(backingLabel);

        const micStatus = document.getElementById('noteFlightMicStatus');
        const startBtn = document.getElementById('btnNoteFlightStart');
        const touchTestBtn = document.getElementById('btnNoteFlightTestTouch');
        if (micStatus) {
            micStatus.textContent = isMicRunning
                ? '✅ Mikrofon ist aktiv (du kannst jederzeit zusätzlich per Touch/Maus steuern)'
                : '🎤 Mikrofon wird beim Start aktiviert – oder direkt per Touch/Maus testen';
        }
        if (startBtn) {
            startBtn.textContent = isMicRunning
                ? '🚀 Jetzt losfliegen!'
                : '🎤 Mikrofon starten & Losfliegen';
        }
        if (touchTestBtn) {
            touchTestBtn.classList.toggle('hidden', Boolean(isMicRunning));
        }
        this.setModalOpen('noteFlightStartModal', true);
    }

    showNoteFlightGameOver({ score = 0, runNumber = 1, bestRun = 1, passedTotal = 0, toleranceCents = 40, retuneWarning = null } = {}) {
        this.setNoteFlightRunningUI(false);
        const stats = document.getElementById('noteFlightGameOverStats');
        if (stats) {
            stats.textContent = `Erreichter Score: ${score} Punkte · ${passedTotal} Tore gemeistert · Lauf ${runNumber} (Toleranz ±${toleranceCents} Cent, Best-Lauf: ${bestRun}).`;
        }
        this.setInlineRetuneHint('noteFlightRetuneHint', 'noteFlightRetuneText', retuneWarning);
        this.setModalOpen('noteFlightGameOverModal', true);
    }

    setChordNinjaRunningUI(isPlaying) {
        const quitBtn = document.getElementById('btnChordNinjaQuit');
        if (quitBtn) quitBtn.classList.toggle('hidden', !isPlaying);
    }

    openChordNinjaStartPopup({ isMicRunning = false, setId = 'dur_grund', speedId = 'normal', orderMode = 'frei' } = {}) {
        this.setChordNinjaRunningUI(false);
        this.setModalOpen('chordNinjaGameOverModal', false);

        const selSet = document.getElementById('selectChordNinjaSet');
        if (selSet) selSet.value = setId;
        const selSpd = document.getElementById('selectChordNinjaSpeed');
        if (selSpd) selSpd.value = speedId;
        const selOrd = document.getElementById('selectChordNinjaOrder');
        if (selOrd) selOrd.value = orderMode;

        const micStatus = document.getElementById('chordNinjaMicStatus');
        const startBtn = document.getElementById('btnChordNinjaStart');
        const touchTestBtn = document.getElementById('btnChordNinjaTestTouch');
        if (micStatus) {
            micStatus.textContent = isMicRunning
                ? '✅ Mikrofon ist aktiv (du kannst jederzeit zusätzlich per Touch/Maus wischen)'
                : '🎤 Mikrofon wird beim Start aktiviert – oder direkt per Touch/Maus testen';
        }
        if (startBtn) {
            startBtn.textContent = isMicRunning ? '⚔️ Jetzt loslegen!' : '🎤 Mikrofon starten & Loslegen';
        }
        if (touchTestBtn) {
            touchTestBtn.classList.toggle('hidden', Boolean(isMicRunning));
        }
        this.setModalOpen('chordNinjaStartModal', true);
    }

    showChordNinjaGameOver({ score = 0, chordsCleared = 0, bestCombo = 0, waveNumber = 1, retuneWarning = null } = {}) {
        this.setChordNinjaRunningUI(false);
        const stats = document.getElementById('chordNinjaGameOverStats');
        if (stats) {
            stats.textContent = `Erreichter Score: ${score} Punkte · ${chordsCleared} Akkorde gemeistert · Welle ${waveNumber} (Beste Combo: x${bestCombo}).`;
        }
        this.setInlineRetuneHint('chordNinjaRetuneHint', 'chordNinjaRetuneText', retuneWarning);
        this.setModalOpen('chordNinjaGameOverModal', true);
    }

    setFrogLadderRunningUI(isPlaying) {
        const quitBtn = document.getElementById('btnFrogLadderQuit');
        if (quitBtn) quitBtn.classList.toggle('hidden', !isPlaying);
    }

    openGameEventTip({ icon = '⏸', title = 'Hinweis', body = '' } = {}) {
        const titleEl = document.getElementById('gameEventTipTitle');
        const bodyEl = document.getElementById('gameEventTipBody');
        if (titleEl) titleEl.textContent = `⏸ ${icon} ${title}`;
        if (bodyEl) bodyEl.textContent = body;
        this.setModalOpen('gameEventTipModal', true);
    }

    closeGameEventTip() {
        this.setModalOpen('gameEventTipModal', false);
    }

    populateFrogLadderScales(catalog = [], selectedMode = 'random') {
        const selScale = document.getElementById('selectFrogLadderScale');
        if (!selScale) return;
        selScale.innerHTML = '';
        const randOpt = document.createElement('option');
        randOpt.value = 'random';
        randOpt.textContent = '🎲 Zufällige Tonleiter';
        selScale.appendChild(randOpt);
        for (const s of catalog) {
            const opt = document.createElement('option');
            opt.value = s.id;
            opt.textContent = `🎼 ${s.label}`;
            selScale.appendChild(opt);
        }
        selScale.value = selectedMode || 'random';
    }

    openFrogLadderStartPopup({ isMicRunning = false, instrument = 'cello', difficultyId = 'normal', scaleMode = 'random', scaleCatalog = [] } = {}) {
        this.setFrogLadderRunningUI(false);
        this.setModalOpen('frogLadderGameOverModal', false);

        const selInst = document.getElementById('selectFrogLadderInstrument');
        if (selInst) selInst.value = instrument;
        const selDiff = document.getElementById('selectFrogLadderDifficulty');
        if (selDiff) selDiff.value = difficultyId;
        this.populateFrogLadderScales(scaleCatalog, scaleMode);

        const micStatus = document.getElementById('frogLadderMicStatus');
        const startBtn = document.getElementById('btnFrogLadderStart');
        const touchBtn = document.getElementById('btnFrogLadderTestTouch');
        if (micStatus) {
            micStatus.textContent = isMicRunning
                ? '✅ Mikrofon ist aktiv (zusätzlich auch per Touch/Maus testbar)'
                : '🎤 Mikrofon wird beim Start aktiviert – oder direkt per Touch/Maus testen';
        }
        if (startBtn) {
            startBtn.textContent = isMicRunning ? '🐸 Jetzt füttern!' : '🎤 Mikrofon starten & Füttern!';
        }
        if (touchBtn) {
            touchBtn.classList.toggle('hidden', Boolean(isMicRunning));
        }
        this.setModalOpen('frogLadderStartModal', true);
    }

    showFrogLadderGameOver({ score = 0, fliesCaught = 0, fliesEscaped = 0, totalFlies = 0, catchRatePct = 0, bestStreak = 0, scaleLabel = '', tier = null, renderResult = null, retuneWarning = null } = {}) {
        this.setFrogLadderRunningUI(false);
        const titleEl = document.getElementById('frogLadderGameOverTitle');
        const statsEl = document.getElementById('frogLadderGameOverStats');
        const helpBox = document.getElementById('frogLadderHelpBox');
        const resCanvas = document.getElementById('frogLadderResultCanvas');
        const t = tier || { key: 'hungrig', emoji: '🐸', title: 'Runde vorbei!', subtitle: '' };
        const total = totalFlies || (fliesCaught + fliesEscaped);
        const rate = Number.isFinite(catchRatePct) ? catchRatePct : (total > 0 ? Math.round((fliesCaught / total) * 100) : 0);
        if (titleEl) titleEl.textContent = `${t.emoji} ${t.title}`;
        if (statsEl) {
            statsEl.textContent = `${t.subtitle} · Fang-Quote: ${rate}% (${fliesCaught}/${total} Fliegen) · Score: ${score} Punkte · Beste Serie: ${bestStreak} · Tonleiter: ${scaleLabel}.`;
        }
        this.setInlineRetuneHint('frogLadderRetuneHint', 'frogLadderRetuneText', retuneWarning);
        if (helpBox) {
            const isLowRate = rate <= 40 || t.key === 'verhungernd' || t.key === 'hungrig';
            helpBox.classList.toggle('hidden', !isLowRate);
        }
        if (resCanvas && typeof renderResult === 'function') {
            renderResult(resCanvas, t.key);
        }
        this.setModalOpen('frogLadderGameOverModal', true);
    }

    setInlineRetuneHint(boxId, textId, message = null) {
        const box = document.getElementById(boxId);
        const txt = document.getElementById(textId);
        if (!box) return;
        const show = Boolean(message);
        box.classList.toggle('hidden', !show);
        if (txt) txt.textContent = message || '';
    }

    setRetuneReminderBanner(visible, text = '') {
        const banner = document.getElementById('retuneReminderBanner');
        const txt = document.getElementById('retuneReminderBannerText');
        if (!banner) return;
        banner.classList.toggle('hidden', !visible);
        if (txt && text) txt.textContent = text;
    }

    updateTunerCalibrationUI({ profileName = 'Profil', instrumentLabel = 'Cello', tunedCount = 0, totalStrings = 4, savedCal = null } = {}) {
        const badge = document.getElementById('tunerCalibBadge');
        const statusEl = document.getElementById('tunerCalibStatus');
        const btnSave = document.getElementById('btnSaveTunerCalibration');
        const btnReset = document.getElementById('btnResetTunerCalibration');

        if (badge) {
            badge.classList.toggle('is-calibrated', Boolean(savedCal));
            badge.textContent = savedCal
                ? `✅ ${profileName} · ${instrumentLabel} eingemessen`
                : `🎯 ${profileName} · ${instrumentLabel}`;
        }
        if (statusEl) {
            if (savedCal) {
                const a4Txt = savedCal.estimatedA4Hz ? `~${String(savedCal.estimatedA4Hz).replace('.', ',')} Hz` : '–';
                const yinTxt = savedCal.yinThreshold !== undefined ? String(savedCal.yinThreshold).replace('.', ',') : '0,28';
                const boostTxt = savedCal.lowShelfBoostDelta > 0 ? ` · Bass +${String(savedCal.lowShelfBoostDelta).replace('.', ',')} dB` : '';
                statusEl.textContent = `Aktiv (${savedCal.stringsCount} Saiten · A4 ${a4Txt} · YIN ${yinTxt}${boostTxt}). Neue Messung (${tunedCount}/${totalStrings}) jederzeit speicherbar.`;
            } else if (tunedCount >= 2) {
                statusEl.textContent = `${tunedCount}/${totalStrings} leere Saiten erfasst – jetzt als individuelle Instrumenten-Kalibrierung speicherbar!`;
            } else {
                statusEl.textContent = `Stimme mindestens 2 leere Saiten sauber (${tunedCount}/${totalStrings}), um Erkennung & Bass-Balance individuell für ${instrumentLabel} zu speichern.`;
            }
        }
        if (btnSave) {
            btnSave.disabled = tunedCount < 2;
        }
        if (btnReset) {
            btnReset.classList.toggle('hidden', !savedCal);
        }
    }

    renderProfileModal(profiles = new Array(), activeId = null, allowClose = true, onSelectProfile = null, onDeleteProfile = null) {
        const btnClose = document.getElementById('btnCloseProfile');
        if (btnClose) btnClose.classList.toggle('hidden', !allowClose);

        const activeProf = profiles.find(p => p.id === activeId);
        const roleVal = activeProf?.role || 'student';
        const roleRadio = document.querySelector(`input[name="profileRole"][value="${roleVal}"]`);
        if (roleRadio) roleRadio.checked = true;
        this.syncChoiceCards();

        const input = document.getElementById('inputProfileName');
        if (input) input.value = '';

        const box = document.getElementById('existingProfilesBox');
        const list = document.getElementById('existingProfilesList');
        if (!box || !list) return;

        list.replaceChildren();
        if (!profiles || profiles.length === 0) {
            box.classList.add('hidden');
            return;
        }

        box.classList.remove('hidden');
        profiles.forEach(prof => {
            const chip = document.createElement('div');
            chip.className = `profile-chip${prof.id === activeId ? ' is-active' : ''}`;

            const selectBtn = document.createElement('button');
            selectBtn.type = 'button';
            selectBtn.className = 'btn-secondary btn-compact';
            selectBtn.style.border = 'none';
            selectBtn.style.background = 'transparent';
            selectBtn.style.padding = '2px 4px';
            const badge = ProfileStore.roleBadge(prof.role);
            selectBtn.textContent = prof.id === activeId ? `✓ ${badge} ${prof.name}` : `${badge} ${prof.name}`;
            selectBtn.addEventListener('click', () => {
                if (onSelectProfile) onSelectProfile(prof.id);
            });
            chip.appendChild(selectBtn);

            if (profiles.length > 1) {
                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'profile-chip-del';
                delBtn.title = 'Profil entfernen';
                delBtn.textContent = '✕';
                delBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (onDeleteProfile) onDeleteProfile(prof.id, prof.name);
                });
                chip.appendChild(delBtn);
            }

            list.appendChild(chip);
        });
    }

    renderTutorialModal({ tutorial, examples = new Array(), onSelectExample = null, showTunerButton = false, showCelloTipsBox = false } = {}) {
        if (!tutorial) return;
        const titleEl = document.getElementById('tutorialModalTitle');
        const subEl = document.getElementById('tutorialSubtitle');
        const svgEl = document.getElementById('tutorialSvgContainer');
        const stepsEl = document.getElementById('tutorialStepsList');
        const exBox = document.getElementById('tutorialExamplesBox');
        const exList = document.getElementById('tutorialExamplesList');
        const btnGoTuner = document.getElementById('btnTutorialGoTuner');
        const tipsBox = document.getElementById('tutorialCelloTipsBox');

        if (titleEl) titleEl.textContent = tutorial.title;
        if (subEl) subEl.textContent = tutorial.subtitle || '';
        if (svgEl) svgEl.innerHTML = tutorial.svg || '';
        if (btnGoTuner) btnGoTuner.classList.toggle('hidden', !showTunerButton);
        if (tipsBox) tipsBox.classList.toggle('hidden', !showCelloTipsBox);
        if (stepsEl) {
            stepsEl.replaceChildren();
            (tutorial.steps || new Array()).forEach(stepHtml => {
                const li = document.createElement('li');
                li.innerHTML = stepHtml;
                stepsEl.appendChild(li);
            });
        }

        if (exBox && exList) {
            exList.replaceChildren();
            if (examples.length === 0) {
                exBox.classList.add('hidden');
            } else {
                exBox.classList.remove('hidden');
                examples.forEach(ex => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'tutorial-example-btn';

                    const nameEl = document.createElement('span');
                    nameEl.className = 'tutorial-example-name';
                    nameEl.textContent = ex.label;

                    const metaEl = document.createElement('span');
                    metaEl.className = 'tutorial-example-meta';
                    metaEl.textContent = ex.badge;

                    btn.appendChild(nameEl);
                    btn.appendChild(metaEl);
                    btn.addEventListener('click', () => {
                        if (onSelectExample) onSelectExample(ex);
                    });
                    exList.appendChild(btn);
                });
            }
        }
        this.setModalOpen('tutorialModal', true);
    }

    openCelloTuningTipsModal({ fromTutorial = false, showGoTuner = true } = {}) {
        const backBtn = document.getElementById('btnCelloTipsBack');
        const tunerBtn = document.getElementById('btnCelloTipsGoTuner');
        if (backBtn) backBtn.classList.toggle('hidden', !fromTutorial);
        if (tunerBtn) tunerBtn.classList.toggle('hidden', !showGoTuner);
        if (fromTutorial) {
            this.setModalOpen('tutorialModal', false);
        }
        const scrollArea = document.querySelector('#celloTuningTipsModal .cello-tips-scroll');
        if (scrollArea) scrollArea.scrollTop = 0;
        this.setModalOpen('celloTuningTipsModal', true);
    }

    renderProgressView({ profileName = 'Gast', role = 'student', summary, filterDiff = 'all', searchQuery = '', onPlaySong = null, onPlayCurriculum = null, onToggleCurriculumDone = null, onDeleteCurriculum = null }) {
        const nameEl = document.getElementById('progressProfileName');
        if (nameEl) nameEl.textContent = `${ProfileStore.roleBadge(role)} ${profileName} (${ProfileStore.roleLabel(role)})`;

        if (!summary) return;
        const curCard = document.getElementById('progressCurriculumCard');
        const curList = document.getElementById('progressCurriculumList');
        const curSum = document.getElementById('progressCurriculumSummary');
        const curItems = summary.curriculum || new Array();
        if (curCard && curList) {
            curList.replaceChildren();
            if (curItems.length === 0) {
                curCard.classList.add('hidden');
            } else {
                curCard.classList.remove('hidden');
                const openCount = curItems.filter(c => !c.done).length;
                if (curSum) {
                    curSum.textContent = openCount > 0
                        ? `${openCount} offen · ${curItems.length - openCount} erledigt`
                        : `Alle ${curItems.length} Aufgaben erledigt ✅`;
                }
                curItems.forEach(item => {
                    const row = document.createElement('div');
                    row.className = `curriculum-todo-row${item.done ? ' is-done' : ''}`;

                    const chk = document.createElement('button');
                    chk.type = 'button';
                    chk.className = `curriculum-todo-check${item.done ? ' is-done' : ''}`;
                    chk.textContent = item.done ? '✓' : '';
                    chk.title = item.done ? 'Als offen markieren' : 'Als erledigt markieren';
                    chk.addEventListener('click', () => {
                        if (onToggleCurriculumDone) onToggleCurriculumDone(item.id);
                    });

                    const main = document.createElement('div');
                    main.className = 'progress-song-main';
                    const t = document.createElement('span');
                    t.className = 'progress-song-title';
                    t.textContent = item.name;
                    const meta = document.createElement('span');
                    meta.className = 'progress-song-meta';
                    meta.textContent = `Von ${item.assignedBy || 'Lehrer'} · Ziel: ${item.targetScore || 75} Pkt · Bisher: ${item.attempts > 0 ? `${item.bestScore} Pkt` : 'noch nicht gespielt'}`;
                    main.appendChild(t);
                    main.appendChild(meta);
                    if (item.note) {
                        const nEl = document.createElement('span');
                        nEl.className = 'curriculum-todo-note';
                        nEl.textContent = `💬 ${item.note}`;
                        main.appendChild(nEl);
                    }

                    const playBtn = document.createElement('button');
                    playBtn.type = 'button';
                    playBtn.className = 'btn-primary btn-compact';
                    playBtn.textContent = '▶ Üben';
                    playBtn.addEventListener('click', () => {
                        if (onPlayCurriculum) onPlayCurriculum(item);
                    });

                    const delBtn = document.createElement('button');
                    delBtn.type = 'button';
                    delBtn.className = 'btn-secondary btn-compact';
                    delBtn.textContent = '🗑';
                    delBtn.title = 'Aus Lehrplan entfernen';
                    delBtn.addEventListener('click', () => {
                        if (onDeleteCurriculum) onDeleteCurriculum(item.id);
                    });

                    row.appendChild(chk);
                    row.appendChild(main);
                    row.appendChild(playBtn);
                    row.appendChild(delBtn);
                    curList.appendChild(row);
                });
            }
        }
        const setTxt = (id, txt) => {
            const el = document.getElementById(id);
            if (el) el.textContent = txt;
        };
        setTxt('statPlayedCount', `${summary.playedSongs} / ${summary.totalSongs}`);
        setTxt('statTotalRuns', String(summary.totalRuns));
        setTxt('statAvgScore', summary.playedSongs > 0 ? `${summary.avgScore} Pkt` : '–');
        setTxt('statBestScore', summary.playedSongs > 0 ? `${summary.bestScore} Pkt` : '–');

        const recList = document.getElementById('progressRecommendations');
        if (recList) {
            recList.replaceChildren();
            (summary.recommendations || new Array()).forEach(row => {
                const item = document.createElement('div');
                item.className = 'progress-rec-item';

                const info = document.createElement('div');
                info.className = 'progress-song-main';
                const t = document.createElement('span');
                t.className = 'progress-song-title';
                t.textContent = row.name;
                const m = document.createElement('span');
                m.className = 'progress-song-meta';
                m.textContent = `${row.difficultyLabel} · ${row.bpm} BPM · ${row.played ? `Bisher: ${row.bestScore} Pkt` : 'Noch ungespielt'}`;
                info.appendChild(t);
                info.appendChild(m);

                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'btn-primary btn-compact';
                btn.textContent = '▶ Üben';
                btn.addEventListener('click', () => {
                    if (onPlaySong) onPlaySong(row.entry);
                });

                item.appendChild(info);
                item.appendChild(btn);
                recList.appendChild(item);
            });
        }

        const listEl = document.getElementById('progressSongList');
        if (!listEl) return;
        listEl.replaceChildren();

        const query = String(searchQuery || '').trim().toLowerCase();
        const filtered = (summary.rows || new Array()).filter(r => {
            if (filterDiff === 'played' && !r.played) return false;
            if ((filterDiff === '1' || filterDiff === '2' || filterDiff === '3') && String(r.difficulty) !== filterDiff) return false;
            if (query && !r.name.toLowerCase().includes(query) && !r.category.toLowerCase().includes(query)) return false;
            return true;
        });

        if (filtered.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'feedback-hint';
            empty.textContent = 'Keine passenden Lieder gefunden.';
            listEl.appendChild(empty);
            return;
        }

        filtered.forEach(row => {
            const card = document.createElement('div');
            card.className = 'progress-song-row';

            const main = document.createElement('div');
            main.className = 'progress-song-main';

            const title = document.createElement('span');
            title.className = 'progress-song-title';
            title.textContent = row.name;

            const meta = document.createElement('div');
            meta.className = 'progress-song-meta';
            const badge = document.createElement('span');
            badge.className = `diff-badge diff-${row.difficulty}`;
            badge.textContent = row.difficulty === 1 ? '🟢 Einsteiger' : (row.difficulty === 2 ? '🟡 Mittel' : '🔴 Fortgeschritten');
            const detail = document.createElement('span');
            detail.textContent = `${row.category} · ${row.bpm} BPM · ${row.uniqueNotes} Töne · ${row.stringsUsed} Saiten`;
            meta.appendChild(badge);
            meta.appendChild(detail);

            main.appendChild(title);
            main.appendChild(meta);

            const scoreCol = document.createElement('div');
            scoreCol.className = 'progress-song-score-col';
            const top = document.createElement('div');
            top.className = 'progress-score-top';
            const leftTxt = document.createElement('span');
            leftTxt.textContent = row.played
                ? `Bestwert: ${row.bestScore} Pkt (Letzter: ${row.lastScore})`
                : 'Noch nicht gespielt';
            const rightTxt = document.createElement('span');
            rightTxt.textContent = row.played ? `${row.attempts}×` : '';
            top.appendChild(leftTxt);
            top.appendChild(rightTxt);

            const track = document.createElement('div');
            track.className = 'progress-score-track';
            const fill = document.createElement('div');
            fill.className = 'progress-score-fill';
            fill.style.width = `${row.played ? row.bestScore : 0}%`;
            if (row.bestScore < 60) fill.style.backgroundColor = 'var(--color-bad)';
            else if (row.bestScore < 85) fill.style.backgroundColor = 'var(--color-warn)';
            track.appendChild(fill);

            scoreCol.appendChild(top);
            scoreCol.appendChild(track);

            const playBtn = document.createElement('button');
            playBtn.type = 'button';
            playBtn.className = 'btn-secondary btn-compact';
            playBtn.textContent = '▶ Üben';
            playBtn.addEventListener('click', () => {
                if (onPlaySong) onPlaySong(row.entry);
            });

            card.appendChild(main);
            card.appendChild(scoreCol);
            card.appendChild(playBtn);
            listEl.appendChild(card);
        });
    }

    renderCurriculumStartBanner(curriculum = new Array(), mode = 'position') {
        const banner = document.getElementById('curriculumStartBanner');
        const txt = document.getElementById('curriculumBannerText');
        const btnStart = document.getElementById('btnCurriculumNextStart');
        if (!banner || !txt) return;
        const openItems = (curriculum || new Array()).filter(c => !c.done);
        if (openItems.length === 0 || mode === 'progress' || mode === 'teacher') {
            banner.classList.add('hidden');
            return;
        }
        const next = openItems[0];
        const notePart = next.note ? ` · „${next.note}“` : '';
        txt.textContent = `${openItems.length} offene Aufgabe(n) – Nächste: „${next.name}“ (Ziel: ${next.targetScore || 75} Pkt${notePart})`;
        if (btnStart) btnStart.textContent = `▶ ${next.name.slice(0, 22)}`;
        banner.classList.remove('hidden');
    }

    openSaveLessonModal(defaultTitle = 'Meine Übung 1', studentProfiles = new Array(), defaultAssignToAll = false, preselectStudentId = '') {
        const titleInput = document.getElementById('inputLessonTitle');
        const selStudent = document.getElementById('selectAssignStudent');
        const goalRow = document.getElementById('saveLessonGoalRow');
        const noteInput = document.getElementById('inputAssignNote');
        if (titleInput) titleInput.value = defaultTitle;
        if (noteInput) noteInput.value = '';
        if (selStudent) {
            selStudent.replaceChildren();
            const optNone = document.createElement('option');
            optNone.value = '';
            optNone.textContent = 'Nur in App-Bibliothek (Aufzeichnungen) speichern';
            selStudent.appendChild(optNone);

            if (studentProfiles.length > 0) {
                const optAll = document.createElement('option');
                optAll.value = '__all_students__';
                optAll.textContent = `👨‍🎓 Alle Schüler (${studentProfiles.length}) · in Lehrplan`;
                selStudent.appendChild(optAll);

                studentProfiles.forEach(sp => {
                    const opt = document.createElement('option');
                    opt.value = sp.id;
                    opt.textContent = `🎓 Schüler: ${sp.name} (Lehrplan)`;
                    selStudent.appendChild(opt);
                });
                if (preselectStudentId && studentProfiles.some(sp => sp.id === preselectStudentId)) {
                    selStudent.value = preselectStudentId;
                } else if (defaultAssignToAll) {
                    selStudent.value = studentProfiles.length === 1 ? studentProfiles[0].id : '__all_students__';
                }
            }
            if (goalRow) goalRow.classList.toggle('hidden', !selStudent.value);
        }
        this.setModalOpen('saveLessonModal', true);
        if (titleInput) setTimeout(() => titleInput.focus(), 40);
    }

    updateAudioMidiPorts(outputs = new Array(), statusText = null) {
        const statusEl = document.getElementById('audioMidiWebMidiStatus');
        const sel = document.getElementById('selectExternalMidiPort');
        if (statusEl && statusText) statusEl.textContent = statusText;
        if (sel) {
            const prev = sel.value;
            sel.replaceChildren();
            if (outputs.length === 0) {
                const opt = document.createElement('option');
                opt.value = '';
                opt.textContent = 'Kein externer MIDI-Port gefunden';
                sel.appendChild(opt);
            } else {
                outputs.forEach(o => {
                    const opt = document.createElement('option');
                    opt.value = o.id;
                    opt.textContent = o.manufacturer ? `${o.name} (${o.manufacturer})` : o.name;
                    sel.appendChild(opt);
                });
                if (prev && outputs.some(o => o.id === prev)) sel.value = prev;
            }
        }
    }

    updateAudioMidiMonitor({ noteName = '--', midi = null, velocity = 0, hz = 0 } = {}) {
        const noteEl = document.getElementById('audioMidiActiveNote');
        const metaEl = document.getElementById('audioMidiActiveMeta');
        const velBadge = document.getElementById('audioMidiVelocityBadge');
        if (noteEl) noteEl.textContent = midi !== null ? `${noteName}` : '--';
        if (metaEl) {
            metaEl.textContent = midi !== null
                ? `MIDI ${midi} · Velocity ${velocity} · ${hz ? `${hz.toFixed(1)} Hz` : 'Live/Synth'}`
                : 'Stille – spiele einen klaren Ton auf dem Cello';
        }
        if (velBadge) {
            velBadge.textContent = midi !== null ? `Vel: ${velocity} / 127` : 'Vel: – / 127';
        }
    }

    updateAudioMidiStudioUI({ semitoneShift = 0, arpEnabled = false, arpPreview = '', adsr = { attack: 40, decay: 220, sustain: 75, release: 180 } } = {}) {
        const sliderT = document.getElementById('sliderMidiTranspose');
        const valT = document.getElementById('audioMidiTransposeVal');
        if (sliderT) sliderT.value = String(semitoneShift);
        if (valT) {
            if (semitoneShift === 0) valT.textContent = '0 HT (Original)';
            else if (semitoneShift % 12 === 0) {
                const okts = semitoneShift / 12;
                valT.textContent = `${semitoneShift > 0 ? '+' : ''}${semitoneShift} HT (${okts > 0 ? '+' : ''}${okts} Okt.)`;
            } else {
                valT.textContent = `${semitoneShift > 0 ? '+' : ''}${semitoneShift} HT`;
            }
        }

        const btnArp = document.getElementById('btnToggleArp');
        if (btnArp) {
            btnArp.textContent = arpEnabled ? 'Arpeggiator: AN' : 'Arpeggiator: AUS';
            btnArp.classList.toggle('active', Boolean(arpEnabled));
        }
        const prevEl = document.getElementById('audioMidiArpPreview');
        if (prevEl && arpPreview) prevEl.textContent = arpPreview;

        const setTxt = (id, txt) => {
            const el = document.getElementById(id);
            if (el) el.textContent = txt;
        };
        setTxt('valAdsrAttack', `${adsr.attack} ms`);
        setTxt('valAdsrDecay', `${adsr.decay} ms`);
        setTxt('valAdsrSustain', `${adsr.sustain} %`);
        setTxt('valAdsrRelease', `${adsr.release} ms`);

        const poly = document.getElementById('adsrPreviewLine');
        if (poly) {
            const x0 = 8;
            const yBottom = 50;
            const yTop = 8;
            const ax = x0 + Math.max(4, (adsr.attack / 1000) * 62);
            const dx = ax + Math.max(8, (adsr.decay / 1500) * 68);
            const sy = yTop + (yBottom - yTop) * (1 - adsr.sustain / 100);
            const sx = dx + 45;
            const rx = Math.min(252, sx + Math.max(8, (adsr.release / 1500) * 68));
            poly.setAttribute('points', `${x0},${yBottom} ${ax.toFixed(1)},${yTop} ${dx.toFixed(1)},${sy.toFixed(1)} ${sx.toFixed(1)},${sy.toFixed(1)} ${rx.toFixed(1)},${yBottom}`);
        }
    }

    appendAudioMidiLog(text, isOn = true) {
        const log = document.getElementById('audioMidiEventLog');
        if (!log) return;
        const chip = document.createElement('span');
        chip.className = `midi-log-chip${isOn ? ' is-on' : ''}`;
        chip.textContent = text;
        log.prepend(chip);
        while (log.children.length > 18) {
            log.removeChild(log.lastChild);
        }
    }

    openSendTeacherModal({ studentName, songName, score, stars, avgAbsCents, noteCount, hasAudio, appVersion, defaultNote = '' }) {
        const box = document.getElementById('sendTeacherSummary');
        const noteInput = document.getElementById('inputSendTeacherNote');
        if (noteInput) noteInput.value = defaultNote || '';
        if (box) {
            box.replaceChildren();
            const addLine = (txt) => {
                const div = document.createElement('div');
                div.textContent = txt;
                box.appendChild(div);
            };
            addLine(`👤 Schüler: ${studentName} (App v${appVersion})`);
            addLine(`🎵 Stück: ${songName} (${noteCount} Noten)`);
            addLine(score !== null && score !== undefined
                ? `📊 Ergebnis: ${score} / 100 Pkt ${stars} · Ø ${Number(avgAbsCents || 0).toFixed(1).replace('.', ',')} Cent`
                : '📊 Enthält alle gespielten Noten & Intonations-Daten');
            addLine(hasAudio ? '🔊 Audio-Aufnahme (.wav): Enthalten' : '🔇 Audio-Aufnahme: Nicht vorhanden (Mikrofon war aus)');
        }
        this.setModalOpen('sendTeacherModal', true);
    }

    openImportSubmissionModal() {
        const rev = document.getElementById('importedSubmissionReview');
        const st = document.getElementById('importSubmissionStatus');
        const aud = document.getElementById('importSubmissionAudio');
        const wrap = document.getElementById('importedAudioWrap');
        if (rev) rev.classList.add('hidden');
        if (wrap) wrap.classList.add('hidden');
        if (aud) {
            aud.pause();
            aud.removeAttribute('src');
        }
        if (st) st.textContent = 'Enthält Punktzahl, Intonation, Audio & Schüler-Infos';
        this.setModalOpen('importSubmissionModal', true);
    }

    renderImportedSubmissionReview({ studentInfo, scoreData, audioUrl, noteFormatter, colorResolver }) {
        const rev = document.getElementById('importedSubmissionReview');
        const grid = document.getElementById('importedMetaGrid');
        const wrap = document.getElementById('importedAudioWrap');
        const aud = document.getElementById('importSubmissionAudio');
        const notesList = document.getElementById('importSubmissionNotesList');
        const statusEl = document.getElementById('importSubmissionStatus');
        if (!rev || !grid || !notesList) return;

        if (statusEl) statusEl.textContent = `✅ Abgabe von ${studentInfo.studentName || 'Schüler'} geladen`;

        grid.replaceChildren();
        const addCard = (label, val) => {
            const c = document.createElement('div');
            c.className = 'imported-meta-item';
            const s = document.createElement('span');
            s.textContent = label;
            const st = document.createElement('strong');
            st.textContent = String(val ?? '–');
            c.appendChild(s);
            c.appendChild(st);
            grid.appendChild(c);
        };

        addCard('Schüler', `${studentInfo.studentName || 'Unbekannt'} (${studentInfo.roleLabel || 'Schüler'})`);
        addCard('Stück', scoreData.songName || '–');
        addCard('Punktzahl', scoreData.score !== null && scoreData.score !== undefined ? `${scoreData.score} / 100 ${scoreData.stars || ''}` : '–');
        addCard('Ø Abweichung', scoreData.avgAbsCents !== undefined ? `${scoreData.avgAbsCents} Cent` : '–');
        addCard('App-Version', `v${studentInfo.appVersion || '?'} · A4=${studentInfo.referenceA4 || 442} Hz`);
        addCard('Datum / Mikrofon', `${studentInfo.exportedAtLocal || ''} · ${studentInfo.micProfile || 'acoustic'}`);
        if (scoreData.fluencyText) addCard('Gehör-Auswertung', scoreData.fluencyText);
        if (studentInfo.studentNote) addCard('Nachricht vom Schüler', studentInfo.studentNote);

        if (wrap && aud) {
            if (audioUrl) {
                aud.src = audioUrl;
                wrap.classList.remove('hidden');
            } else {
                aud.pause();
                aud.removeAttribute('src');
                wrap.classList.add('hidden');
            }
        }

        notesList.replaceChildren();
        const notes = Array.isArray(scoreData.notes) ? scoreData.notes : new Array();
        if (notes.length === 0) {
            const p = document.createElement('span');
            p.className = 'feedback-hint';
            p.textContent = 'Keine Einzelnoten im Score.';
            notesList.appendChild(p);
        } else {
            notes.forEach((n, idx) => {
                const chip = document.createElement('span');
                chip.className = 'imported-note-chip';
                const c = typeof n.avgCents === 'number' ? Math.round(n.avgCents) : 0;
                const col = colorResolver ? colorResolver(c) : '#10b981';
                chip.style.borderColor = col;
                const nm = noteFormatter ? noteFormatter(n.midi) : `M${n.midi}`;
                chip.textContent = `#${idx + 1} ${nm} (${c >= 0 ? '+' : ''}${c}c)`;
                notesList.appendChild(chip);
            });
        }
        rev.classList.remove('hidden');
    }

    renderTeacherDashboard({ teacherName = 'Lehrer', students = new Array(), onOpenStudentCurriculum = null, onAssignExercise = null } = {}) {
        const nameEl = document.getElementById('teacherProfileName');
        if (nameEl) nameEl.textContent = teacherName;

        const list = document.getElementById('teacherStudentsList');
        if (!list) return;
        list.replaceChildren();

        if (!students || students.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'feedback-hint';
            empty.textContent = 'Noch keine Schüler angelegt. Klicke auf „➕ Schüler anlegen“ oder importiere eine Schüler-Abgabe (.zip).';
            list.appendChild(empty);
            return;
        }

        students.forEach(({ profile, summary }) => {
            const card = document.createElement('div');
            card.className = 'teacher-student-card';

            const top = document.createElement('div');
            top.className = 'teacher-student-top';
            const nEl = document.createElement('span');
            nEl.className = 'teacher-student-name';
            nEl.textContent = `🎓 ${profile.name}`;
            const curItems = summary.curriculum || new Array();
            const openCur = curItems.filter(c => !c.done).length;
            const bEl = document.createElement('span');
            bEl.className = 'teacher-student-badge';
            bEl.textContent = `${curItems.length} im Lehrplan${openCur > 0 ? ` (${openCur} offen)` : ''}`;
            top.appendChild(nEl);
            top.appendChild(bEl);
            card.appendChild(top);

            if (summary.playedSongs > 0 || summary.lastImported) {
                const pBox = document.createElement('div');
                pBox.className = 'teacher-student-progress-box';
                const pct = Math.max(0, Math.min(100, summary.avgScore || summary.lastImported?.score || 0));
                const txt = document.createElement('div');
                const impTxt = summary.lastImported
                    ? ` · Letzte Abgabe: „${summary.lastImported.songName}“ (${summary.lastImported.score} Pkt)`
                    : '';
                txt.textContent = `📊 Fortschritt: Ø ${summary.avgScore} Pkt · Best: ${summary.bestScore} Pkt (${summary.totalRuns} Durchläufe)${impTxt}`;

                const barBg = document.createElement('div');
                barBg.className = 'teacher-progress-bar-bg';
                const barFill = document.createElement('div');
                barFill.className = 'teacher-progress-bar-fill';
                barFill.style.width = `${pct}%`;
                barBg.appendChild(barFill);

                pBox.appendChild(txt);
                pBox.appendChild(barBg);
                card.appendChild(pBox);
            } else {
                const pEmpty = document.createElement('div');
                pEmpty.className = 'teacher-student-curriculum';
                pEmpty.textContent = '📊 Noch keine gespielten Durchläufe oder importierte .zip-Daten.';
                card.appendChild(pEmpty);
            }

            const curDiv = document.createElement('div');
            curDiv.className = 'teacher-student-curriculum';
            if (curItems.length > 0) {
                const preview = curItems.slice(0, 3).map(c => `${c.done ? '☑' : '☐'} ${c.name}`).join(' · ');
                curDiv.textContent = `📋 Lehrplan: ${preview}${curItems.length > 3 ? ` (+${curItems.length - 3})` : ''}`;
            } else {
                curDiv.textContent = '📋 Lehrplan noch leer.';
            }
            card.appendChild(curDiv);

            const actions = document.createElement('div');
            actions.className = 'teacher-student-actions';

            const linkBtn = document.createElement('button');
            linkBtn.type = 'button';
            linkBtn.className = 'btn-primary btn-compact';
            linkBtn.textContent = '📋 Zum Lehrplan & Fortschritt';
            linkBtn.addEventListener('click', () => {
                if (onOpenStudentCurriculum) onOpenStudentCurriculum(profile.id);
            });

            const addExBtn = document.createElement('button');
            addExBtn.type = 'button';
            addExBtn.className = 'btn-secondary btn-compact';
            addExBtn.textContent = '➕ Übung zuweisen';
            addExBtn.addEventListener('click', () => {
                if (onAssignExercise) onAssignExercise(profile.id);
            });

            actions.appendChild(linkBtn);
            actions.appendChild(addExBtn);
            card.appendChild(actions);
            list.appendChild(card);
        });
    }
}

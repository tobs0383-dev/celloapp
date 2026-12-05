import { CelloAudioEngine } from './audioEngine.js';
import { MidiHandler } from './midihandler.js';
import { FretboardUI } from './fretboardUI.js';
import { Metronome } from './metronome.js';
import { MidiRecorder } from './midiRecorder.js';
import { RawAudioRecorder } from './audioRecorder.js';
import { UIController } from './uicontroller.js';

class CelloApp {
    constructor() {
        this.midiHandler = new MidiHandler();
        this.fretUI = new FretboardUI(
            document.getElementById('fretboardCanvas'),
            document.getElementById('sheetCanvas'),
            this.midiHandler
        );
        this.audioEngine = new CelloAudioEngine(
            (res) => this.handlePitchResult(res),
            (lvl) => this.ui.updateLevelMeter(lvl)
        );
        this.metronome = new Metronome((beat) => this.ui.updateBeatDots(beat));
        this.recorder = new MidiRecorder();
        this.audioRecorder = new RawAudioRecorder((status) => this.ui.setAudioRecordStatus(status));
        this.playingRecordIndex = -1;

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
            onChangeAudioInput: async (devId) => {
                if (this.audioEngine.isRunning) {
                    if (this.audioRecorder.isRecording) this.stopAudioRecording();
                    await this.audioEngine.start(devId);
                }
            },
            onChangeMicProfile: (profile) => this.audioEngine.setInputProfile(profile),
            onToggleBeep: () => (this.beepEnabled = !this.beepEnabled),
            onChangeStability: (val) => { this.requiredHoldFrames = val; this.audioEngine.setStabilityLevel(val); },
            onToggleMetronome: (bpm, beats) => this.toggleMetronome(bpm, beats),
            onChangeBpm: (bpm) => this.metronome.setBpm(bpm),
            onChangeTimeSig: (beats) => this.metronome.setBeatsPerBar(beats),
            onToggleRecord: (bpm) => this.toggleRecord(bpm),
            onTogglePlayRecord: (bpm) => this.togglePlayRecord(bpm),
            onClearRecord: () => {
                this.recorder.clear();
                this.playingRecordIndex = -1;
                this.ui.setPlayRecordState(false);
                this.ui.setRecordState(this.recorder.isRecording, 'Notenblatt geleert');
                this.renderVisuals();
            },
            onSaveRecordToLibrary: () => this.saveRecordToLibrary(),
            onDownloadRecord: () => this.recorder.downloadMidi('cello_aufnahme.mid'),
            onToggleAudioRecord: () => this.toggleAudioRecording(),
            onDownloadAudioRecord: () => this.audioRecorder.downloadWav('cello_ipad_test'),
            onClearAudioRecord: () => {
                this.audioRecorder.clear();
                this.ui.setAudioRecordState(false, 'Bereit · nimmt das rohe Mikrofonsignal als .wav auf', null);
            },
            onChangeRefFreq: (freq) => this.audioEngine.setReferenceFrequency(freq),
            onChangeMode: (mode) => this.setMode(mode),
            onSelectExercise: (idx) => { if (this.midiHandler.manifest[idx]) this.loadManifestEntry(this.midiHandler.manifest[idx]); },
            onUploadMidi: (file) => this.handleMidiUpload(file)
        });

        this.init();
    }

    async init() {
        try {
            const manifest = await this.midiHandler.loadManifest();
            this.ui.populateExercises(manifest);
            if (manifest.length > 0) await this.loadManifestEntry(manifest[0]);
        } catch (err) {
            alert('Hinweis: Bitte zuerst "python generate_midis.py" im Projektordner ausführen.');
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
                this.ui.setAudioButtonState(true);
            } catch (err) {
                alert('Mikrofonzugriff fehlgeschlagen: ' + err.message);
            }
        } else {
            if (this.audioRecorder.isRecording) {
                this.stopAudioRecording();
            }
            this.audioEngine.stop();
            this.ui.setAudioButtonState(false);
            this.ui.resetDisplay();
            this.renderVisuals();
        }
    }

    async toggleAudioRecording() {
        if (!this.audioRecorder.isRecording) {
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

    toggleMetronome(bpm, beats) {
        if (!this.metronome.isRunning) {
            this.metronome.setBpm(bpm);
            this.metronome.setBeatsPerBar(beats);
            this.metronome.start(this.audioEngine.audioCtx);
            return true;
        }
        this.metronome.stop();
        return false;
    }

    async toggleRecord(bpm) {
        if (!this.recorder.isRecording) {
            if (this.recorder.isPlaying) {
                this.recorder.stopPlayback();
                this.playingRecordIndex = -1;
                this.ui.setPlayRecordState(false);
            }
            if (!this.audioEngine.isRunning) await this.toggleAudio('');
            if (!this.metronome.isRunning) {
                this.toggleMetronome(bpm, Number(document.getElementById('selectTimeSig').value));
                this.ui.setMetronomeButtonState(true);
            }
            this.recorder.start(bpm);
            this.ui.setRecordState(true, '🔴 Aufnahme läuft...');
        } else {
            this.recorder.stop(this.metronome.getCurrentTime());
            this.ui.setRecordState(false, `Aufnahme pausiert (${this.recorder.recordedNotes.length} Noten)`);
            this.renderVisuals();
        }
    }

    togglePlayRecord(bpm) {
        if (this.recorder.isRecording) return;

        if (!this.recorder.isPlaying) {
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
                }
            );
        } else {
            this.recorder.stopPlayback();
            this.playingRecordIndex = -1;
            this.ui.setPlayRecordState(false);
            this.renderVisuals();
        }
    }
    async saveRecordToLibrary() {
        if (this.recorder.isRecording) {
            this.recorder.stop(this.metronome.getCurrentTime());
            this.ui.setRecordState(false, 'Aufnahme gestoppt');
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
        const parsed = await this.midiHandler.loadMidiFromUrl(entry.path);
        this.currentNotes = parsed.notes;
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
            const parsed = await this.midiHandler.parseMidiFile(file);
            this.currentNotes = parsed.notes;
            this.resetPlayState();
            this.updateEngineContext();
            this.renderVisuals();
        } catch (err) {
            alert('Fehler beim Lesen der MIDI-Datei: ' + err.message);
        }
    }

    resetPlayState() {
        this.melodyIndex = 0;
        this.waitingForRetrigger = false;
        this.silenceFrames = 0;
        this.lastCelebratedMidi = null;
    }

    setMode(newMode) {
        this.mode = newMode;
        this.resetPlayState();
        this.ui.updateModeLayout(newMode);
        this.updateEngineContext();
        this.renderVisuals();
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
            this.ui.setTargetHint(`Ziel: ${this.midiHandler.midiToNoteName(targetMidi)}${fingerText}${retriggerText}`);
        } else {
            this.ui.setTargetHint(`Lagen-Filter: ${Array.from(new Set(this.currentNotes)).length} Töne aktiv`);
        }
    }

    handlePitchResult(result) {
        if (!result) {
            this.holdFrames = 0;
            this.lastCelebratedMidi = null;
            this.lastStableMidi = null;

            if (this.mode === 'record' && this.recorder.isRecording) {
                this.recorder.processNote(null, this.metronome.getCurrentTime());
            }
            if (this.mode === 'melody' && this.waitingForRetrigger && ++this.silenceFrames >= this.requiredSilenceFrames) {
                this.waitingForRetrigger = false;
                this.silenceFrames = 0;
                this.updateEngineContext();
            }

            this.ui.updateTunerDisplay('--', 0, 'silent');
            this.renderVisuals(null, 0);
            return;
        }

        const { midi, cents } = result;
        const noteStr = this.midiHandler.midiToNoteName(midi);
        const isGood = Math.abs(cents) <= 12;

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
            } else if (this.mode === 'position' && isGood && this.lastCelebratedMidi !== midi) {
                this.lastCelebratedMidi = midi;
                this.triggerHitFeedback(midi);
            }
        }

        this.renderVisuals(midi, cents);
    }

    renderVisuals(detectedMidi = null, cents = 0) {
        const hitProgress = Math.max(0, this.hitAnimUntil - performance.now()) / 350;
        const targetMidi = (this.mode === 'melody') ? this.currentNotes[this.melodyIndex] : null;

        this.fretUI.drawFretboard({
            allowedPool: this.currentNotes,
            targetMidi,
            detectedMidi,
            cents,
            hitMidi: hitProgress > 0 ? this.hitMidi : null,
            hitProgress
        });

        if (this.mode === 'melody') {
            this.fretUI.drawMelodySheet(this.currentNotes, this.melodyIndex, hitProgress);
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

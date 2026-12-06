const STORAGE_KEY = 'cello_profiles_v1';
const LEGACY_PROGRESS_KEY = 'cello_melody_progress_v1';
const DEVICE_MODE_KEY = 'cello_device_mode_v1';
const INSTRUMENT_KEY = 'cello_played_instrument_v1';
const KEEP_AWAKE_KEY = 'cello_keep_awake_v1';
const GAIN_CONFIG_KEY = 'cello_gain_config_v1';

export class ProfileStore {
    constructor() {
        this.state = this.loadState();
    }

    hasDeviceMode() {
        try {
            const val = localStorage.getItem(DEVICE_MODE_KEY);
            return val === 'mobile' || val === 'desktop';
        } catch (_) {
            return false;
        }
    }

    getDeviceMode() {
        try {
            const val = localStorage.getItem(DEVICE_MODE_KEY);
            if (val === 'mobile' || val === 'desktop') return val;
        } catch (_) {}
        return 'desktop';
    }

    setDeviceMode(mode) {
        const clean = mode === 'mobile' ? 'mobile' : 'desktop';
        try {
            localStorage.setItem(DEVICE_MODE_KEY, clean);
        } catch (_) {}
        return clean;
    }

    hasPlayedInstrument() {
        try {
            const val = localStorage.getItem(INSTRUMENT_KEY);
            return val === 'cello' || val === 'guitar' || val === 'piano';
        } catch (_) {
            return false;
        }
    }

    getPlayedInstrument() {
        try {
            const val = localStorage.getItem(INSTRUMENT_KEY);
            if (val === 'cello' || val === 'guitar' || val === 'piano') return val;
        } catch (_) {}
        return 'cello';
    }

    setPlayedInstrument(inst) {
        const clean = (inst === 'guitar' || inst === 'piano') ? inst : 'cello';
        try {
            localStorage.setItem(INSTRUMENT_KEY, clean);
        } catch (_) {}
        return clean;
    }

    hasKeepAwakePref() {
        try {
            const val = localStorage.getItem(KEEP_AWAKE_KEY);
            return val === '1' || val === '0';
        } catch (_) {
            return false;
        }
    }

    getKeepAwake() {
        try {
            const val = localStorage.getItem(KEEP_AWAKE_KEY);
            if (val === '0') return false;
            if (val === '1') return true;
        } catch (_) {}
        return true;
    }

    setKeepAwake(enabled) {
        const val = enabled ? '1' : '0';
        try {
            localStorage.setItem(KEEP_AWAKE_KEY, val);
        } catch (_) {}
        return Boolean(enabled);
    }

    hasGainConfig() {
        try {
            return Boolean(localStorage.getItem(GAIN_CONFIG_KEY));
        } catch (_) {
            return false;
        }
    }

    getGainConfig() {
        try {
            const raw = localStorage.getItem(GAIN_CONFIG_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    return {
                        mode: parsed.mode === 'fixed' ? 'fixed' : 'auto',
                        gain: Math.max(0.5, Math.min(15.0, Number(parsed.gain) || 3.0)),
                        baseRmsThreshold: parsed.baseRmsThreshold ? Number(parsed.baseRmsThreshold) : null,
                        calibratedAt: Number(parsed.calibratedAt) || 0
                    };
                }
            }
        } catch (_) {}
        return null;
    }

    setGainConfig({ mode = 'auto', gain = 3.0, baseRmsThreshold = null, calibratedAt = Date.now() } = {}) {
        const cfg = {
            mode: mode === 'fixed' ? 'fixed' : 'auto',
            gain: Math.max(0.5, Math.min(15.0, Number(gain) || 3.0)),
            baseRmsThreshold: baseRmsThreshold ? Number(baseRmsThreshold) : null,
            calibratedAt
        };
        try {
            localStorage.setItem(GAIN_CONFIG_KEY, JSON.stringify(cfg));
        } catch (_) {}
        return cfg;
    }

    loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object' && parsed.profiles && typeof parsed.profiles === 'object') {
                    return {
                        activeProfileId: parsed.activeProfileId || null,
                        profiles: parsed.profiles
                    };
                }
            }
        } catch (_) {
            // Ignorieren, sauber neu initialisieren
        }
        return { activeProfileId: null, profiles: {} };
    }

    saveState() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
        } catch (_) {
            // Speicher voll oder blockiert
        }
    }

    static normalizeRole(role) {
        if (role === 'teacher' || role === 'songwriter' || role === 'student') return role;
        return 'student';
    }

    static roleBadge(role) {
        if (role === 'teacher') return '👩‍🏫';
        if (role === 'songwriter') return '🎸';
        return '🎓';
    }

    static roleLabel(role) {
        if (role === 'teacher') return 'Lehrer';
        if (role === 'songwriter') return 'Songwriter';
        return 'Schüler';
    }

    static computeScore(avgAbsCents) {
        const val = Number(avgAbsCents);
        if (!Number.isFinite(val)) return 0;
        return Math.round(Math.max(0, Math.min(100, 100 - val * 2.0)));
    }

    static scoreToStars(score) {
        if (score >= 90) return '⭐⭐⭐';
        if (score >= 75) return '⭐⭐';
        if (score >= 50) return '⭐';
        return '—';
    }

    hasActiveProfile() {
        return Boolean(this.state.activeProfileId && this.state.profiles[this.state.activeProfileId]);
    }

    getActiveProfile() {
        if (!this.hasActiveProfile()) return null;
        const prof = this.state.profiles[this.state.activeProfileId];
        if (!prof.role) prof.role = 'student';
        if (!Array.isArray(prof.curriculum)) prof.curriculum = new Array();
        if (!prof.instrumentCalibrations || typeof prof.instrumentCalibrations !== 'object') {
            prof.instrumentCalibrations = {};
        }
        return prof;
    }

    listProfiles() {
        return Object.values(this.state.profiles)
            .map(p => {
                if (!p.role) p.role = 'student';
                if (!Array.isArray(p.curriculum)) p.curriculum = new Array();
                if (!p.instrumentCalibrations || typeof p.instrumentCalibrations !== 'object') {
                    p.instrumentCalibrations = {};
                }
                return p;
            })
            .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    }

    listStudentProfiles() {
        return this.listProfiles().filter(p => p.role === 'student');
    }

    createOrSelectProfile(rawName, role = null) {
        const cleanName = String(rawName || '').trim().slice(0, 32) || 'Gast';
        const normRole = role ? ProfileStore.normalizeRole(role) : null;
        const existing = Object.values(this.state.profiles).find(
            p => p.name.toLowerCase() === cleanName.toLowerCase()
        );
        if (existing) {
            this.state.activeProfileId = existing.id;
            if (normRole) existing.role = normRole;
            else if (!existing.role) existing.role = 'student';
            if (!Array.isArray(existing.curriculum)) existing.curriculum = new Array();
            existing.updatedAt = Date.now();
            this.saveState();
            return existing;
        }

        const id = `prof_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const isFirstProfile = Object.keys(this.state.profiles).length === 0;
        const profile = {
            id,
            name: cleanName,
            role: normRole || 'student',
            createdAt: Date.now(),
            updatedAt: Date.now(),
            tutorialsSeen: {},
            curriculum: new Array(),
            instrumentCalibrations: {},
            songStats: isFirstProfile ? this.migrateLegacySongStats() : {}
        };
        this.state.profiles[id] = profile;
        this.state.activeProfileId = id;
        this.saveState();
        return profile;
    }

    normalizeInstrumentKey(inst = 'cello') {
        const clean = String(inst || 'cello').trim().toLowerCase();
        return clean || 'cello';
    }

    getInstrumentCalibration(instrument = 'cello', profileId = null) {
        const prof = profileId ? this.state.profiles[profileId] : this.getActiveProfile();
        if (!prof || !prof.instrumentCalibrations) return null;
        const key = this.normalizeInstrumentKey(instrument);
        return prof.instrumentCalibrations[key] || null;
    }

    setInstrumentCalibration(instrument = 'cello', calData = {}, profileId = null) {
        const prof = profileId ? this.state.profiles[profileId] : this.getActiveProfile();
        if (!prof) return null;
        if (!prof.instrumentCalibrations || typeof prof.instrumentCalibrations !== 'object') {
            prof.instrumentCalibrations = {};
        }
        const key = this.normalizeInstrumentKey(instrument);
        const saved = {
            ...calData,
            instrument: key,
            calibratedAt: Number(calData.calibratedAt) || Date.now()
        };
        prof.instrumentCalibrations[key] = saved;
        prof.updatedAt = Date.now();
        this.saveState();
        return saved;
    }

    clearInstrumentCalibration(instrument = 'cello', profileId = null) {
        const prof = profileId ? this.state.profiles[profileId] : this.getActiveProfile();
        if (!prof || !prof.instrumentCalibrations) return false;
        const key = this.normalizeInstrumentKey(instrument);
        delete prof.instrumentCalibrations[key];
        prof.updatedAt = Date.now();
        this.saveState();
        return true;
    }

    setActiveProfileRole(role) {
        const prof = this.getActiveProfile();
        if (!prof) return null;
        prof.role = ProfileStore.normalizeRole(role);
        prof.updatedAt = Date.now();
        this.saveState();
        return prof;
    }

    migrateLegacySongStats() {
        try {
            const raw = localStorage.getItem(LEGACY_PROGRESS_KEY);
            if (!raw) return {};
            const legacy = JSON.parse(raw);
            if (!legacy || typeof legacy !== 'object') return {};
            const stats = {};
            for (const [key, runs] of Object.entries(legacy)) {
                if (!Array.isArray(runs) || runs.length === 0) continue;
                const mapped = runs.map(r => {
                    const avgAbs = Number(r.avgPercent) || 0;
                    return {
                        score: ProfileStore.computeScore(avgAbs),
                        avgPercent: avgAbs,
                        avgAbsCents: avgAbs,
                        ts: r.ts || Date.now()
                    };
                });
                const scores = mapped.map(m => m.score);
                stats[key] = {
                    key,
                    name: key.split('/').pop().replace('.mid', ''),
                    category: 'Melodien',
                    difficulty: 1,
                    difficultyLabel: 'Einsteiger',
                    bestScore: Math.max(...scores),
                    lastScore: scores[scores.length - 1],
                    avgScore: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
                    attempts: mapped.length,
                    lastPlayedAt: mapped[mapped.length - 1].ts,
                    history: mapped.slice(-5)
                };
            }
            return stats;
        } catch (_) {
            return {};
        }
    }

    selectProfile(profileId) {
        if (!this.state.profiles[profileId]) return null;
        this.state.activeProfileId = profileId;
        this.state.profiles[profileId].updatedAt = Date.now();
        this.saveState();
        return this.getActiveProfile();
    }

    deleteProfile(profileId) {
        if (!this.state.profiles[profileId]) return false;
        delete this.state.profiles[profileId];
        if (this.state.activeProfileId === profileId) {
            const remaining = this.listProfiles();
            this.state.activeProfileId = remaining.length > 0 ? remaining[0].id : null;
        }
        this.saveState();
        return true;
    }

    isTutorialSeen(mode, deviceMode = 'desktop') {
        const prof = this.getActiveProfile();
        if (!prof || !prof.tutorialsSeen) return false;
        const prefix = deviceMode === 'mobile' ? 'mobile:' : '';
        const roleKey = `${prefix}${prof.role || 'student'}:${mode}`;
        return Boolean(prof.tutorialsSeen[roleKey]);
    }

    markTutorialSeen(mode, deviceMode = 'desktop') {
        const prof = this.getActiveProfile();
        if (!prof) return;
        if (!prof.tutorialsSeen) prof.tutorialsSeen = {};
        const prefix = deviceMode === 'mobile' ? 'mobile:' : '';
        const roleKey = `${prefix}${prof.role || 'student'}:${mode}`;
        prof.tutorialsSeen[roleKey] = true;
        prof.updatedAt = Date.now();
        this.saveState();
    }

    resetTutorials() {
        const prof = this.getActiveProfile();
        if (!prof) return;
        prof.tutorialsSeen = {};
        prof.updatedAt = Date.now();
        this.saveState();
    }

    assignCurriculumItem(targetId, { key, name, category = 'Aufzeichnungen', targetScore = 75, note = '', assignedBy = 'Lehrer' }) {
        if (!key || !name) return 0;
        const targets = targetId === '__all_students__'
            ? this.listStudentProfiles()
            : (this.state.profiles[targetId] ? Array.of(this.state.profiles[targetId]) : new Array());

        let count = 0;
        const now = Date.now();
        for (const prof of targets) {
            if (!Array.isArray(prof.curriculum)) prof.curriculum = new Array();
            const existing = prof.curriculum.find(item => item.key === key);
            if (existing) {
                existing.name = name;
                existing.category = category;
                existing.targetScore = Math.max(40, Math.min(100, Number(targetScore) || 75));
                existing.note = String(note || '').trim();
                existing.assignedBy = assignedBy;
                existing.done = false;
                existing.assignedAt = now;
            } else {
                prof.curriculum.unshift({
                    id: `cur_${now}_${Math.random().toString(36).slice(2, 6)}`,
                    key,
                    name,
                    category,
                    targetScore: Math.max(40, Math.min(100, Number(targetScore) || 75)),
                    note: String(note || '').trim(),
                    assignedBy,
                    done: false,
                    assignedAt: now,
                    completedAt: 0
                });
            }
            prof.updatedAt = now;
            count++;
        }
        if (count > 0) this.saveState();
        return count;
    }

    getCurriculum(profileId = null) {
        const prof = profileId ? this.state.profiles[profileId] : this.getActiveProfile();
        if (!prof || !Array.isArray(prof.curriculum)) return new Array();
        const stats = prof.songStats || {};
        return prof.curriculum.map(item => {
            const st = stats[item.key] || null;
            const bestScore = st ? (st.bestScore || 0) : 0;
            const target = item.targetScore || 75;
            const done = Boolean(item.done || bestScore >= target);
            return Object.assign({}, item, {
                bestScore,
                lastScore: st ? (st.lastScore || 0) : 0,
                attempts: st ? (st.attempts || 0) : 0,
                done
            });
        });
    }

    toggleCurriculumDone(itemId, profileId = null) {
        const prof = profileId ? this.state.profiles[profileId] : this.getActiveProfile();
        if (!prof || !Array.isArray(prof.curriculum)) return false;
        const found = prof.curriculum.find(c => c.id === itemId);
        if (!found) return false;
        found.done = !found.done;
        found.completedAt = found.done ? Date.now() : 0;
        prof.updatedAt = Date.now();
        this.saveState();
        return found.done;
    }

    removeCurriculumItem(itemId, profileId = null) {
        const prof = profileId ? this.state.profiles[profileId] : this.getActiveProfile();
        if (!prof || !Array.isArray(prof.curriculum)) return false;
        const before = prof.curriculum.length;
        prof.curriculum = prof.curriculum.filter(c => c.id !== itemId);
        if (prof.curriculum.length !== before) {
            prof.updatedAt = Date.now();
            this.saveState();
            return true;
        }
        return false;
    }

    recordRun({ key, name = '', category = '', difficulty = 1, difficultyLabel = 'Einsteiger', avgPercent = 0, avgAbsCents = 0 }) {
        if (!key) return null;
        if (!this.hasActiveProfile()) {
            this.createOrSelectProfile('Gast', 'student');
        }
        const prof = this.getActiveProfile();
        if (!prof.songStats) prof.songStats = {};

        const score = ProfileStore.computeScore(avgAbsCents);
        const now = Date.now();
        const prev = prof.songStats[key] || {
            key,
            name: name || key,
            category: category || 'Sonstige',
            difficulty: difficulty || 1,
            difficultyLabel: difficultyLabel || 'Einsteiger',
            bestScore: 0,
            lastScore: 0,
            avgScore: 0,
            attempts: 0,
            lastPlayedAt: now,
            history: new Array()
        };

        const runEntry = {
            score,
            avgPercent: Number(avgPercent.toFixed(1)),
            avgAbsCents: Number(avgAbsCents.toFixed(1)),
            ts: now
        };
        const prevTotalScore = (prev.avgScore || 0) * (prev.attempts || 0);
        const nextAttempts = (prev.attempts || 0) + 1;
        const nextHistory = (Array.isArray(prev.history) ? prev.history : new Array()).concat(runEntry).slice(-5);

        const updated = {
            key,
            name: name || prev.name || key,
            category: category || prev.category || 'Sonstige',
            difficulty: difficulty || prev.difficulty || 1,
            difficultyLabel: difficultyLabel || prev.difficultyLabel || 'Einsteiger',
            bestScore: Math.max(prev.bestScore || 0, score),
            lastScore: score,
            avgScore: Math.round((prevTotalScore + score) / nextAttempts),
            attempts: nextAttempts,
            lastPlayedAt: now,
            history: nextHistory
        };

        prof.songStats[key] = updated;
        if (Array.isArray(prof.curriculum)) {
            for (const cItem of prof.curriculum) {
                if (cItem.key === key && score >= (cItem.targetScore || 75)) {
                    cItem.done = true;
                    if (!cItem.completedAt) cItem.completedAt = now;
                }
            }
        }
        prof.updatedAt = now;
        this.saveState();
        return updated;
    }

    getSongHistory(key) {
        const prof = this.getActiveProfile();
        if (!prof || !prof.songStats || !prof.songStats[key]) return new Array();
        return prof.songStats[key].history || new Array();
    }

    getSongStats(key) {
        const prof = this.getActiveProfile();
        if (!prof || !prof.songStats) return null;
        return prof.songStats[key] || null;
    }

    getProgressRows(manifest = new Array(), profileId = null) {
        const prof = profileId ? this.state.profiles[profileId] : this.getActiveProfile();
        const statsMap = (prof && prof.songStats) ? prof.songStats : {};
        const melodyEntries = manifest.filter(m => m && m.mode === 'melody');
        const rows = melodyEntries.map(entry => {
            const key = entry.path || entry.name;
            const st = statsMap[key] || null;
            return {
                key,
                entry,
                name: entry.name,
                category: entry.category || 'Melodien',
                difficulty: entry.difficulty || 2,
                difficultyLabel: entry.difficultyLabel || 'Mittel',
                difficultyScore: entry.difficultyScore || 50,
                bpm: entry.bpm || 100,
                uniqueNotes: entry.uniqueNotes || 0,
                stringsUsed: entry.stringsUsed || 1,
                played: Boolean(st && st.attempts > 0),
                bestScore: st ? st.bestScore : 0,
                lastScore: st ? st.lastScore : 0,
                avgScore: st ? st.avgScore : 0,
                attempts: st ? st.attempts : 0,
                lastPlayedAt: st ? st.lastPlayedAt : 0,
                history: st ? (st.history || new Array()) : new Array()
            };
        });

        rows.sort((a, b) => (a.difficultyScore - b.difficultyScore) || (a.bpm - b.bpm) || a.name.localeCompare(b.name, 'de'));
        return rows;
    }

    getSummary(manifest = new Array(), profileId = null) {
        const rows = this.getProgressRows(manifest, profileId);
        const playedRows = rows.filter(r => r.played);
        const totalRuns = playedRows.reduce((sum, r) => sum + r.attempts, 0);
        const avgBest = playedRows.length > 0
            ? Math.round(playedRows.reduce((sum, r) => sum + r.bestScore, 0) / playedRows.length)
            : 0;
        const maxBest = playedRows.length > 0
            ? Math.max(...playedRows.map(r => r.bestScore))
            : 0;

        // Auch manuell importierte Songs berücksichtigen (falls nicht im Melodie-Manifest)
        const prof = profileId ? this.state.profiles[profileId] : this.getActiveProfile();
        const allStats = Object.values((prof && prof.songStats) || {});
        const importedCount = allStats.filter(s => s && s.attempts > 0).length;
        const importedAvg = importedCount > 0
            ? Math.round(allStats.reduce((sum, s) => sum + (s.bestScore || 0), 0) / importedCount)
            : 0;
        const importedMax = importedCount > 0
            ? Math.max(...allStats.map(s => s.bestScore || 0))
            : 0;

        const unplayed = rows.filter(r => !r.played).slice(0, 3);
        const needsPractice = playedRows
            .filter(r => r.bestScore < 90)
            .sort((a, b) => a.bestScore - b.bestScore)
            .slice(0, 3);
        const recommendations = unplayed.length >= 2
            ? unplayed.slice(0, 3)
            : unplayed.concat(needsPractice).slice(0, 3);

        return {
            totalSongs: rows.length,
            playedSongs: Math.max(playedRows.length, importedCount),
            totalRuns: Math.max(totalRuns, allStats.reduce((s, x) => s + (x.attempts || 0), 0)),
            avgScore: playedRows.length > 0 ? avgBest : importedAvg,
            bestScore: Math.max(maxBest, importedMax),
            lastImported: prof ? (prof.lastImported || null) : null,
            recommendations,
            curriculum: this.getCurriculum(profileId),
            rows
        };
    }

    setLastImportedMeta(profileId, meta) {
        const prof = this.state.profiles[profileId];
        if (!prof) return;
        prof.lastImported = meta;
        prof.updatedAt = Date.now();
        this.saveState();
    }
}

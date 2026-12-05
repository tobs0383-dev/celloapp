const STORAGE_KEY = 'cello_profiles_v1';
const LEGACY_PROGRESS_KEY = 'cello_melody_progress_v1';

export class ProfileStore {
    constructor() {
        this.state = this.loadState();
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
        return this.state.profiles[this.state.activeProfileId];
    }

    listProfiles() {
        return Object.values(this.state.profiles).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    }

    createOrSelectProfile(rawName) {
        const cleanName = String(rawName || '').trim().slice(0, 32) || 'Gast';
        const existing = Object.values(this.state.profiles).find(
            p => p.name.toLowerCase() === cleanName.toLowerCase()
        );
        if (existing) {
            this.state.activeProfileId = existing.id;
            existing.updatedAt = Date.now();
            this.saveState();
            return existing;
        }

        const id = `prof_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const isFirstProfile = Object.keys(this.state.profiles).length === 0;
        const profile = {
            id,
            name: cleanName,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            tutorialsSeen: {},
            songStats: isFirstProfile ? this.migrateLegacySongStats() : {}
        };
        this.state.profiles[id] = profile;
        this.state.activeProfileId = id;
        this.saveState();
        return profile;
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
        return this.state.profiles[profileId];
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

    isTutorialSeen(mode) {
        const prof = this.getActiveProfile();
        if (!prof || !prof.tutorialsSeen) return false;
        return Boolean(prof.tutorialsSeen[mode]);
    }

    markTutorialSeen(mode) {
        const prof = this.getActiveProfile();
        if (!prof) return;
        if (!prof.tutorialsSeen) prof.tutorialsSeen = {};
        prof.tutorialsSeen[mode] = true;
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

    recordRun({ key, name = '', category = '', difficulty = 1, difficultyLabel = 'Einsteiger', avgPercent = 0, avgAbsCents = 0 }) {
        if (!key) return null;
        if (!this.hasActiveProfile()) {
            this.createOrSelectProfile('Gast');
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

    getProgressRows(manifest = new Array()) {
        const prof = this.getActiveProfile();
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

    getSummary(manifest = new Array()) {
        const rows = this.getProgressRows(manifest);
        const playedRows = rows.filter(r => r.played);
        const totalRuns = playedRows.reduce((sum, r) => sum + r.attempts, 0);
        const avgBest = playedRows.length > 0
            ? Math.round(playedRows.reduce((sum, r) => sum + r.bestScore, 0) / playedRows.length)
            : 0;
        const maxBest = playedRows.length > 0
            ? Math.max(...playedRows.map(r => r.bestScore))
            : 0;

        // 2-3 nächste Empfehlungen: zuerst ungespielte Einsteiger-Stücke, dann niedrigste Punkte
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
            playedSongs: playedRows.length,
            totalRuns,
            avgScore: avgBest,
            bestScore: maxBest,
            recommendations,
            rows
        };
    }
}

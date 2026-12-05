import os
import json
import struct

def write_varlen(val):
    bytes_list = [val & 0x7F]
    val >>= 7
    while val > 0:
        bytes_list.insert(0, (val & 0x7F) | 0x80)
        val >>= 7
    return bytes(bytes_list)

def create_midi_file(filepath, notes, bpm=100, default_beats=1.0, tpq=480):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    track_data = bytearray()

    us_per_quarter = max(250000, min(2000000, int(round(60_000_000 / max(30, min(240, bpm))))))
    track_data.extend(b'\x00\xFF\x51\x03' + us_per_quarter.to_bytes(3, 'big'))

    for item in notes:
        if isinstance(item, tuple):
            midi, beats = item
        else:
            midi, beats = item, default_beats
        duration_ticks = max(60, int(round(beats * tpq)))
        # Note On (Delta 0, Channel 0, Note, Velocity 84)
        track_data.extend(write_varlen(0))
        track_data.extend(bytes([0x90, midi, 84]))
        # Note Off
        track_data.extend(write_varlen(duration_ticks))
        track_data.extend(bytes([0x80, midi, 0]))

    # End of Track
    track_data.extend(b'\x00\xFF\x2F\x00')

    # MThd Header (Format 0, 1 Track, TPQ)
    header = b'MThd' + struct.pack('>IHHH', 6, 0, 1, tpq)
    track = b'MTrk' + struct.pack('>I', len(track_data)) + bytes(track_data)

    with open(filepath, 'wb') as f:
        f.write(header + track)

def build_pos_notes(min_fret, max_fret):
    open_strings = [36, 43, 50, 57]
    notes = set()
    for o in open_strings:
        notes.add(o)
        for f in range(min_fret, max_fret + 1):
            notes.add(o + f)
    return sorted(list(notes))

exercises = [
    # LAGEN
    {"category": "Lagen", "name": "1. Lage (inkl. Streckung)", "path": "midi/lagen/01_lage.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 6, "notes": build_pos_notes(1, 6)},
    {"category": "Lagen", "name": "2. Lage (inkl. Streckung)", "path": "midi/lagen/02_lage.mid", "mode": "position", "pos": 2, "minFret": 3, "maxFret": 8, "notes": build_pos_notes(3, 8)},
    {"category": "Lagen", "name": "3. Lage (inkl. Streckung)", "path": "midi/lagen/03_lage.mid", "mode": "position", "pos": 3, "minFret": 5, "maxFret": 10, "notes": build_pos_notes(5, 10)},
    {"category": "Lagen", "name": "4. Lage (inkl. Streckung)", "path": "midi/lagen/04_lage.mid", "mode": "position", "pos": 4, "minFret": 7, "maxFret": 12, "notes": build_pos_notes(7, 12)},

    # TONLEITERN
    {"category": "Tonleitern", "name": "C-Dur (2 Oktaven, 1. Lage)", "path": "midi/tonleitern/c_dur.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 6, "notes": [36, 38, 40, 41, 43, 45, 47, 48, 50, 52, 53, 55, 57, 59, 60]},
    {"category": "Tonleitern", "name": "D-Dur (2 Oktaven, 1. Lage)", "path": "midi/tonleitern/d_dur.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 5, "notes": [38, 40, 42, 43, 45, 47, 49, 50, 52, 54, 55, 57, 59, 61, 62]},
    {"category": "Tonleitern", "name": "G-Dur (2 Oktaven)", "path": "midi/tonleitern/g_dur.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 10, "notes": [43, 45, 47, 48, 50, 52, 54, 55, 57, 59, 60, 62, 64, 66, 67]},
    {"category": "Tonleitern", "name": "F-Dur (2 Oktaven)", "path": "midi/tonleitern/f_dur.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 8, "notes": [41, 43, 45, 46, 48, 50, 52, 53, 55, 57, 58, 60, 62, 64, 65]},
    {"category": "Tonleitern", "name": "A-Dur (2 Oktaven)", "path": "midi/tonleitern/a_dur.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 12, "notes": [45, 47, 49, 50, 52, 54, 56, 57, 59, 61, 62, 64, 66, 68, 69]},
    {"category": "Tonleitern", "name": "A-Moll (natürlich)", "path": "midi/tonleitern/a_moll.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 12, "notes": [45, 47, 48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69]},
    {"category": "Tonleitern", "name": "C-Moll (harmonisch, 1. Lage)", "path": "midi/tonleitern/c_moll_harm.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 5, "notes": [36, 38, 39, 41, 43, 44, 47, 48, 50, 51, 53, 55, 56, 59, 60]},
    {"category": "Tonleitern", "name": "D-Moll (harmonisch, 1. Lage)", "path": "midi/tonleitern/d_moll_harm.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 5, "notes": [38, 40, 41, 43, 45, 46, 49, 50, 52, 53, 55, 57, 58, 61, 62]},
    {"category": "Tonleitern", "name": "G-Moll (natürlich)", "path": "midi/tonleitern/g_moll.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 10, "notes": [43, 45, 46, 48, 50, 51, 53, 55, 57, 58, 60, 62, 63, 65, 67]},
    {"category": "Tonleitern", "name": "A-Moll Blues-Tonleiter", "path": "midi/tonleitern/a_moll_blues.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 12, "notes": [45, 48, 50, 51, 52, 55, 57, 60, 62, 63, 64, 67, 69]},
    {"category": "Tonleitern", "name": "Chromatisch (1. Lage · C2–D4)", "path": "midi/tonleitern/chromatisch_1_lage.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 5, "notes": list(range(36, 63))},

    # ARPEGGIOS
    {"category": "Arpeggios", "name": "C-Dur Dreiklang (2 Oktaven)", "path": "midi/arpeggios/c_dur_arpeggio.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 6, "notes": [36, 40, 43, 48, 52, 55, 60, 55, 52, 48, 43, 40, 36]},
    {"category": "Arpeggios", "name": "D-Dur Dreiklang (2 Oktaven, 1. Lage)", "path": "midi/arpeggios/d_dur_arpeggio.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 5, "notes": [38, 42, 45, 50, 54, 57, 62, 57, 54, 50, 45, 42, 38]},
    {"category": "Arpeggios", "name": "F-Dur Dreiklang (2 Oktaven)", "path": "midi/arpeggios/f_dur_arpeggio.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 8, "notes": [41, 45, 48, 53, 57, 60, 65, 60, 57, 53, 48, 45, 41]},
    {"category": "Arpeggios", "name": "G-Dur Dreiklang (2 Oktaven)", "path": "midi/arpeggios/g_dur_arpeggio.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 10, "notes": [43, 47, 50, 55, 59, 62, 67, 62, 59, 55, 50, 47, 43]},
    {"category": "Arpeggios", "name": "C-Moll Dreiklang (2 Oktaven, 1. Lage)", "path": "midi/arpeggios/c_moll_arpeggio.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 5, "notes": [36, 39, 43, 48, 51, 55, 60, 55, 51, 48, 43, 39, 36]},
    {"category": "Arpeggios", "name": "D-Moll Dreiklang (2 Oktaven, 1. Lage)", "path": "midi/arpeggios/d_moll_arpeggio.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 5, "notes": [38, 41, 45, 50, 53, 57, 62, 57, 53, 50, 45, 41, 38]},
    {"category": "Arpeggios", "name": "A-Moll Dreiklang (2 Oktaven)", "path": "midi/arpeggios/a_moll_arpeggio.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 12, "notes": [45, 48, 52, 57, 60, 64, 69, 64, 60, 57, 52, 48, 45]},
    {"category": "Arpeggios", "name": "D7 Dominantseptakkord (1. Lage)", "path": "midi/arpeggios/d7_arpeggio.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 5, "notes": [38, 42, 45, 48, 50, 54, 57, 60, 62, 60, 57, 54, 50, 48, 45, 42, 38]},
    {"category": "Arpeggios", "name": "G7 Dominantseptakkord (2 Oktaven)", "path": "midi/arpeggios/g7_arpeggio.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 10, "notes": [43, 47, 50, 53, 55, 59, 62, 65, 67, 65, 62, 59, 55, 53, 50, 47, 43]},

    # MELODIEN (KLASSIK / TRADITIONAL)
    {"category": "Melodien", "name": "Alle meine Entchen", "path": "midi/melodien/alle_meine_entchen.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 100, "notes": [48, 50, 52, 53, 55, 55, 57, 57, 57, 57, 55, 57, 57, 57, 57, 55, 53, 53, 53, 53, 52, 52, 55, 55, 55, 55, 48]},
    {"category": "Melodien", "name": "Ode an die Freude (Beethoven)", "path": "midi/melodien/ode_an_die_freude.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 100, "notes": [52, 52, 53, 55, 55, 53, 52, 50, 48, 48, 50, 52, 52, 50, 50, 52, 52, 53, 55, 55, 53, 52, 50, 48, 48, 50, 52, 50, 48, 48]},
    {
        "category": "Melodien",
        "name": "Für Elise (Beethoven · Public Domain)",
        "path": "midi/melodien/fuer_elise.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 116,
        "notes": [
            (76, 0.5), (75, 0.5), (76, 0.5), (75, 0.5), (76, 0.5), (71, 0.5), (74, 0.5), (72, 0.5), (69, 1.5),
            (60, 0.5), (64, 0.5), (69, 0.5), (71, 1.5),
            (64, 0.5), (68, 0.5), (71, 0.5), (72, 1.5),
            (64, 0.5), (76, 0.5), (75, 0.5), (76, 0.5), (75, 0.5), (76, 0.5), (71, 0.5), (74, 0.5), (72, 0.5), (69, 1.5),
            (60, 0.5), (64, 0.5), (69, 0.5), (71, 1.5),
            (64, 0.5), (72, 0.5), (71, 0.5), (69, 2.0)
        ]
    },

    # POP (Rechtefrei / Public Domain)
    {
        "category": "Pop",
        "name": "Kanon in D (Pop-Akkordfolge · Public Domain)",
        "path": "midi/pop/kanon_in_d.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 84,
        "notes": [
            (54, 2), (52, 2), (50, 2), (49, 2), (47, 2), (45, 2), (47, 2), (49, 2),
            (50, 1), (54, 1), (57, 1), (55, 1), (54, 1), (50, 1), (54, 1), (52, 1),
            (50, 1), (47, 1), (50, 1), (57, 1), (55, 1), (59, 1), (57, 1), (55, 1), (54, 2)
        ]
    },
    {
        "category": "Pop",
        "name": "4-Akkord Pop-Hook (C–G–Am–F · Frei)",
        "path": "midi/pop/pop_hook_c_dur.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 108,
        "notes": [
            (52, 1), (55, 1), (57, 1), (55, 1),
            (50, 1), (55, 1), (59, 1), (55, 1),
            (48, 1), (52, 1), (57, 1), (52, 1),
            (53, 1), (52, 1), (50, 1), (48, 2)
        ]
    },

    # ROCK (Rechtefreie Stil-Riffs)
    {
        "category": "Rock",
        "name": "Blues Pentatonik in A",
        "path": "midi/rock/blues_pentatonik_a.mid",
        "mode": "melody", "pos": 5, "minFret": 5, "maxFret": 8, "bpm": 96,
        "notes": [45, 48, 50, 51, 52, 55, 57, 60, 62, 63, 64, 67, 69]
    },
    {
        "category": "Rock",
        "name": "Blues-Rock Riff (A-Moll Pentatonik · Frei)",
        "path": "midi/rock/blues_rock_riff.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 112,
        "notes": [
            (45, 1), (45, 0.5), (48, 0.5), (50, 1), (51, 0.5), (50, 0.5), (48, 1), (45, 1),
            (43, 0.5), (45, 0.5), (48, 1), (50, 1), (48, 1), (45, 2)
        ]
    },
    {
        "category": "Rock",
        "name": "Power-Quint Rock-Anthem (E-Moll · Frei)",
        "path": "midi/rock/power_rock_em.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 120,
        "notes": [
            (40, 1), (40, 0.5), (43, 0.5), (45, 1), (40, 1),
            (40, 1), (43, 0.5), (45, 0.5), (47, 1.5), (45, 0.5), (43, 1), (40, 2)
        ]
    },

    # TECHNO (Rechtefreie Basslines & Arps)
    {
        "category": "Techno",
        "name": "Acid Bassline 135 BPM (A-Moll · Frei)",
        "path": "midi/techno/acid_bassline.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 135,
        "notes": [
            (45, 0.5), (45, 0.5), (57, 0.5), (45, 0.5), (43, 0.5), (45, 0.5), (48, 0.5), (45, 0.5),
            (45, 0.5), (45, 0.5), (57, 0.5), (45, 0.5), (50, 0.5), (48, 0.5), (43, 0.5), (45, 1)
        ]
    },
    {
        "category": "Techno",
        "name": "Trance Gate Arpeggio (E-Moll · Frei)",
        "path": "midi/techno/trance_arpeggio.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 7, "bpm": 132,
        "notes": [
            (52, 0.5), (55, 0.5), (59, 0.5), (64, 0.5), (59, 0.5), (55, 0.5), (52, 1),
            (48, 0.5), (52, 0.5), (55, 0.5), (60, 0.5), (55, 0.5), (52, 0.5), (48, 1),
            (50, 0.5), (54, 0.5), (57, 0.5), (62, 0.5), (57, 0.5), (54, 0.5), (47, 2)
        ]
    },

    # FILMMUSIK (Public Domain Klassiker)
    {
        "category": "Filmmusik",
        "name": "Also sprach Zarathustra (R. Strauss · Public Domain)",
        "path": "midi/filmmusik/zarathustra.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 76,
        "notes": [
            (36, 2), (43, 2), (48, 3), (52, 0.5), (51, 3.5),
            (36, 2), (43, 2), (48, 3), (51, 0.5), (52, 3.5)
        ]
    },
    {
        "category": "Filmmusik",
        "name": "In der Halle des Bergkönigs (Grieg · Public Domain)",
        "path": "midi/filmmusik/bergkoenig.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 116,
        "notes": [
            (45, 0.5), (47, 0.5), (48, 0.5), (50, 0.5), (52, 0.5), (48, 0.5), (52, 1),
            (51, 0.5), (47, 0.5), (51, 1), (50, 0.5), (46, 0.5), (50, 1),
            (45, 0.5), (47, 0.5), (48, 0.5), (50, 0.5), (52, 0.5), (48, 0.5), (52, 0.5), (57, 0.5),
            (55, 0.5), (52, 0.5), (48, 0.5), (52, 0.5), (55, 2)
        ]
    },
    {
        "category": "Filmmusik",
        "name": "Dies Irae (Trailer-Motiv · Public Domain)",
        "path": "midi/filmmusik/dies_irae.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 80,
        "notes": [
            (53, 1), (52, 1), (53, 1), (50, 1), (52, 1), (48, 1), (50, 2),
            (53, 1), (53, 1), (55, 1), (53, 1), (52, 1), (50, 1), (52, 1), (50, 2)
        ]
    },
    {
        "category": "Filmmusik",
        "name": "Mars, der Kriegsbringer (Holst · Die Planeten)",
        "path": "midi/filmmusik/holst_mars.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 138,
        "notes": [
            (43, 0.5), (43, 0.5), (43, 0.5), (43, 1), (50, 0.5), (49, 0.5), (43, 1),
            (43, 0.5), (43, 0.5), (43, 0.5), (43, 1), (44, 0.5), (43, 0.5), (43, 1),
            (43, 0.5), (43, 0.5), (43, 0.5), (50, 1), (49, 1), (43, 2)
        ]
    },
    {
        "category": "Filmmusik",
        "name": "Walkürenritt (Richard Wagner · Public Domain)",
        "path": "midi/filmmusik/walkuerenritt.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 126,
        "notes": [
            (42, 0.5), (47, 0.5), (42, 0.5), (50, 1.5), (47, 1.5),
            (50, 0.5), (47, 0.5), (50, 0.5), (54, 1.5), (50, 1.5),
            (54, 0.5), (50, 0.5), (54, 0.5), (57, 1.5), (45, 1.5),
            (49, 0.5), (45, 0.5), (49, 0.5), (52, 1.5), (49, 1.5)
        ]
    },
    {
        "category": "Filmmusik",
        "name": "Nimrod (Elgar · Enigma-Variationen)",
        "path": "midi/filmmusik/elgar_nimrod.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 54,
        "notes": [
            (40, 1.5), (50, 1), (48, 1),
            (45, 1.5), (55, 1), (53, 1),
            (52, 1.5), (50, 1), (52, 1),
            (48, 1.5), (47, 1), (48, 2)
        ]
    },
    {
        "category": "Filmmusik",
        "name": "7. Sinfonie · Allegretto (Beethoven)",
        "path": "midi/filmmusik/beethoven_7_allegretto.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 72,
        "notes": [
            (52, 2), (52, 1), (52, 1), (52, 2), (53, 1), (52, 1),
            (50, 2), (52, 1), (53, 1), (52, 2),
            (55, 2), (55, 1), (55, 1), (55, 2), (57, 1), (55, 1),
            (53, 2), (52, 1), (50, 1), (52, 2)
        ]
    },
    {
        "category": "Filmmusik",
        "name": "Clair de Lune (Claude Debussy)",
        "path": "midi/filmmusik/clair_de_lune.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 58,
        "notes": [
            (57, 1.5), (54, 1.5), (52, 1), (54, 0.5), (52, 0.5), (50, 1),
            (52, 0.5), (50, 0.5), (49, 1), (50, 0.5), (49, 0.5),
            (47, 1.5), (49, 0.5), (47, 0.5), (45, 2)
        ]
    },
    {
        "category": "Filmmusik",
        "name": "Gymnopédie Nr. 1 (Erik Satie)",
        "path": "midi/filmmusik/gymnopedie_1.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 76,
        "notes": [
            (54, 1), (57, 1), (55, 1), (54, 1), (49, 1), (47, 1), (49, 1), (50, 1), (45, 3),
            (54, 1), (57, 1), (55, 1), (54, 1), (49, 1), (47, 1), (49, 1), (50, 1), (52, 3)
        ]
    },
    {
        "category": "Filmmusik",
        "name": "Lacrimosa (Mozart · Requiem)",
        "path": "midi/filmmusik/mozart_lacrimosa.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 60,
        "notes": [
            (45, 1), (46, 0.5), (45, 1), (49, 0.5), (50, 1), (52, 0.5), (53, 1.5),
            (52, 1), (55, 1), (53, 1.5), (57, 1), (56, 0.5), (58, 1), (57, 1.5),
            (55, 0.5), (53, 1), (52, 2)
        ]
    },
    {
        "category": "Filmmusik",
        "name": "Cavalleria Rusticana · Intermezzo (Mascagni)",
        "path": "midi/filmmusik/cavalleria_intermezzo.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 64,
        "notes": [
            (48, 1), (57, 1.5), (55, 0.5), (53, 1), (55, 1), (52, 1),
            (53, 1.5), (50, 0.5), (48, 2), (46, 1), (43, 1.5), (41, 0.5),
            (40, 1), (41, 1), (43, 1), (45, 2)
        ]
    },

    # MEMES (Public Domain Internet-Klassiker)
    {
        "category": "Memes",
        "name": "Einzug der Gladiatoren (Clown-Meme · Public Domain)",
        "path": "midi/memes/gladiatoren_meme.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 132,
        "notes": [
            (52, 0.5), (51, 0.5), (50, 0.5), (49, 0.5), (48, 1), (47, 0.5), (46, 0.5),
            (45, 1), (43, 0.5), (42, 0.5), (43, 1), (48, 1),
            (52, 0.5), (51, 0.5), (50, 0.5), (49, 0.5), (48, 1), (45, 0.5), (43, 0.5), (48, 2)
        ]
    },
    {
        "category": "Memes",
        "name": "Can-Can Hektik-Meme (Offenbach · Public Domain)",
        "path": "midi/memes/cancan_meme.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 138,
        "notes": [
            (50, 1), (50, 1), (52, 0.5), (55, 0.5), (54, 0.5), (52, 0.5),
            (57, 1), (57, 1), (57, 0.5), (59, 0.5), (54, 0.5), (55, 0.5),
            (52, 1), (52, 1), (52, 0.5), (55, 0.5), (54, 0.5), (52, 0.5),
            (50, 0.5), (57, 0.5), (55, 0.5), (54, 0.5), (52, 0.5), (50, 2)
        ]
    },
    {
        "category": "Memes",
        "name": "Wilhelm Tell Galopp-Meme (Rossini · Public Domain)",
        "path": "midi/memes/wilhelm_tell_meme.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 144,
        "notes": [
            (43, 0.5), (43, 0.5), (43, 1), (43, 0.5), (43, 0.5), (43, 1),
            (43, 0.5), (43, 0.5), (48, 1), (50, 1), (52, 1),
            (43, 0.5), (43, 0.5), (43, 1), (48, 0.5), (50, 0.5), (52, 1),
            (55, 1), (52, 1), (50, 1), (48, 2)
        ]
    },
    {
        "category": "Memes",
        "name": "Trauermarsch Fail-Meme (Chopin · Public Domain)",
        "path": "midi/memes/trauermarsch_meme.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 68,
        "notes": [
            (45, 1.5), (45, 0.5), (45, 1), (45, 1.5), (48, 0.5),
            (47, 0.5), (47, 0.5), (45, 0.5), (45, 0.5), (44, 0.5), (45, 2)
        ]
    },

    # GEMEINFREIE GAME-MUSIK
    {
        "category": "Game-Musik",
        "name": "Korobeiniki (Traditionell · Russisches Volkslied)",
        "path": "midi/game/korobeiniki.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 132,
        "notes": [
            (52, 1), (47, 0.5), (48, 0.5), (50, 1), (48, 0.5), (47, 0.5),
            (45, 1), (45, 0.5), (48, 0.5), (52, 1), (50, 0.5), (48, 0.5),
            (47, 1.5), (48, 0.5), (50, 1), (52, 1), (48, 1), (45, 1), (45, 2)
        ]
    },
    {
        "category": "Game-Musik",
        "name": "Tanz der Zuckerfee (Tschaikowski)",
        "path": "midi/game/zuckerfee.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 104,
        "notes": [
            (55, 0.5), (52, 0.5), (55, 1), (54, 1), (51, 1), (52, 1),
            (50, 0.5), (50, 0.5), (50, 1), (49, 0.5), (49, 0.5), (49, 1),
            (48, 0.5), (48, 0.5), (48, 1), (47, 0.5), (52, 0.5), (48, 0.5), (52, 0.5), (47, 2)
        ]
    },
    {
        "category": "Game-Musik",
        "name": "Toreador-Marsch (Carmen · Bizet)",
        "path": "midi/game/toreador.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 116,
        "notes": [
            (55, 1.5), (57, 0.5), (53, 1), (55, 1),
            (55, 1.5), (55, 0.5), (57, 0.5), (58, 0.5), (55, 1),
            (57, 1.5), (53, 0.5), (50, 1), (55, 1), (52, 2), (48, 2)
        ]
    },
    {
        "category": "Game-Musik",
        "name": "Mondscheinsonate (1. Satz · Beethoven)",
        "path": "midi/game/mondscheinsonate.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 60,
        "notes": [
            (44, 0.5), (49, 0.5), (52, 0.5), (44, 0.5), (49, 0.5), (52, 0.5),
            (44, 0.5), (49, 0.5), (52, 0.5), (44, 0.5), (49, 0.5), (52, 0.5),
            (45, 0.5), (49, 0.5), (52, 0.5), (45, 0.5), (50, 0.5), (54, 0.5),
            (44, 0.5), (49, 0.5), (52, 0.5), (56, 1.5), (56, 0.5), (56, 2)
        ]
    },
    {
        "category": "Game-Musik",
        "name": "Eine Nacht auf dem kahlen Berge (Mussorgski)",
        "path": "midi/game/kahler_berg.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 124,
        "notes": [
            (38, 1), (41, 1), (40, 1), (38, 1),
            (45, 2), (46, 1), (45, 1),
            (43, 1.5), (41, 0.5), (40, 1), (38, 2)
        ]
    },
    {
        "category": "Game-Musik",
        "name": "Toccata und Fuge in d-Moll (J. S. Bach)",
        "path": "midi/game/toccata_dm.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 76,
        "notes": [
            (57, 0.5), (55, 0.5), (57, 2), (55, 0.5), (53, 0.5), (52, 0.5), (50, 0.5), (49, 1), (50, 2),
            (45, 0.5), (43, 0.5), (45, 1.5), (40, 0.5), (41, 0.5), (37, 0.5), (38, 2)
        ]
    },
    {
        "category": "Game-Musik",
        "name": "Csikós Post (Hermann Necke)",
        "path": "midi/game/csikos_post.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 140,
        "notes": [
            (55, 0.5), (52, 0.5), (55, 0.5), (52, 0.5), (55, 0.5), (52, 0.5), (48, 1),
            (57, 0.5), (55, 0.5), (53, 0.5), (52, 0.5), (50, 2),
            (53, 0.5), (50, 0.5), (53, 0.5), (50, 0.5), (53, 0.5), (50, 0.5), (47, 1),
            (55, 0.5), (53, 0.5), (52, 0.5), (50, 0.5), (48, 2)
        ]
    },
    {
        "category": "Game-Musik",
        "name": "Can-Can (Orpheus in der Unterwelt · Offenbach)",
        "path": "midi/game/cancan.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 138,
        "notes": [
            (50, 1), (50, 1), (52, 0.5), (55, 0.5), (54, 0.5), (52, 0.5),
            (57, 1), (57, 1), (57, 0.5), (59, 0.5), (54, 0.5), (55, 0.5),
            (52, 1), (52, 1), (52, 0.5), (55, 0.5), (54, 0.5), (52, 0.5),
            (50, 0.5), (57, 0.5), (55, 0.5), (54, 0.5), (52, 0.5), (50, 2)
        ]
    },

    # GEMEINFREIE KLASSIK FÜR CELLO-ANFÄNGER
    {
        "category": "Klassik (Cello)",
        "name": "Präludium (Cello-Suite Nr. 1, BWV 1007 · Bach)",
        "path": "midi/klassik/cello_suite_1_praeludium.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 76,
        "notes": [
            (43, 0.5), (50, 0.5), (59, 0.5), (57, 0.5), (59, 0.5), (50, 0.5), (59, 0.5), (50, 0.5),
            (43, 0.5), (50, 0.5), (59, 0.5), (57, 0.5), (59, 0.5), (50, 0.5), (59, 0.5), (50, 0.5),
            (43, 0.5), (52, 0.5), (60, 0.5), (59, 0.5), (60, 0.5), (52, 0.5), (60, 0.5), (52, 0.5),
            (43, 0.5), (54, 0.5), (60, 0.5), (59, 0.5), (60, 0.5), (54, 0.5), (60, 0.5), (55, 1)
        ]
    },
    {
        "category": "Klassik (Cello)",
        "name": "Menuett in G (Anna Magdalena Bach / Petzold)",
        "path": "midi/klassik/menuett_g_dur.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 108,
        "notes": [
            (50, 1), (43, 0.5), (45, 0.5), (47, 0.5), (48, 0.5), (50, 1), (43, 1), (43, 1),
            (52, 1), (48, 0.5), (50, 0.5), (52, 0.5), (54, 0.5), (55, 1), (43, 1), (43, 1),
            (48, 1), (50, 0.5), (48, 0.5), (47, 0.5), (45, 0.5), (47, 1), (48, 0.5), (47, 0.5),
            (45, 0.5), (43, 0.5), (42, 1), (43, 0.5), (45, 0.5), (47, 0.5), (43, 0.5), (45, 2)
        ]
    },
    {
        "category": "Klassik (Cello)",
        "name": "Der Schwan (Karneval der Tiere · Saint-Saëns)",
        "path": "midi/klassik/der_schwan.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 64,
        "notes": [
            (55, 2), (54, 1), (47, 1), (52, 1), (50, 1), (43, 2),
            (48, 1), (47, 0.5), (45, 0.5), (47, 1), (43, 1), (40, 2),
            (43, 1), (45, 1), (47, 1), (48, 1), (50, 2)
        ]
    },
    {
        "category": "Klassik (Cello)",
        "name": "Largo (Aus der Neuen Welt · Dvořák)",
        "path": "midi/klassik/largo_neue_welt.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 68,
        "notes": [
            (52, 1.5), (55, 0.5), (55, 2), (52, 1.5), (50, 0.5), (48, 2),
            (50, 1), (52, 1), (55, 1), (52, 1), (50, 3),
            (52, 1.5), (55, 0.5), (55, 2), (52, 1.5), (50, 0.5), (48, 2),
            (50, 1), (52, 1), (50, 1.5), (48, 0.5), (48, 3)
        ]
    },
    {
        "category": "Klassik (Cello)",
        "name": "Barcarolle (Hoffmanns Erzählungen · Offenbach)",
        "path": "midi/klassik/barcarolle.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 78,
        "notes": [
            (54, 1.5), (54, 0.5), (54, 1), (52, 1), (50, 1), (52, 1),
            (54, 1.5), (54, 0.5), (54, 1), (52, 1), (50, 1), (45, 1),
            (55, 1.5), (54, 0.5), (52, 1), (54, 1), (52, 1), (50, 2)
        ]
    },
    {
        "category": "Klassik (Cello)",
        "name": "Bourrée (Wassermusik · Händel)",
        "path": "midi/klassik/wassermusik_bourree.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 112,
        "notes": [
            (47, 0.5), (48, 0.5), (50, 1), (55, 1), (50, 1), (47, 1),
            (48, 0.5), (50, 0.5), (52, 1), (50, 1), (48, 1),
            (47, 0.5), (48, 0.5), (50, 1), (47, 1), (45, 1), (43, 2)
        ]
    },
    {
        "category": "Klassik (Cello)",
        "name": "Morgen kommt der Weihnachtsmann (Traditionell)",
        "path": "midi/klassik/morgen_kommt_weihnachtsmann.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 96,
        "notes": [
            (48, 1), (48, 1), (55, 1), (55, 1), (57, 1), (57, 1), (55, 2),
            (53, 1), (53, 1), (52, 1), (52, 1), (50, 1), (50, 1), (48, 2)
        ]
    },
    {
        "category": "Klassik (Cello)",
        "name": "Bruder Jakob (Traditionell)",
        "path": "midi/klassik/bruder_jakob.mid",
        "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 104,
        "notes": [
            (48, 1), (50, 1), (52, 1), (48, 1),
            (48, 1), (50, 1), (52, 1), (48, 1),
            (52, 1), (53, 1), (55, 2),
            (52, 1), (53, 1), (55, 2),
            (55, 0.5), (57, 0.5), (55, 0.5), (53, 0.5), (52, 1), (48, 1),
            (48, 1), (43, 1), (48, 2)
        ]
    }
]

existing_recordings = []
manifest_path = "midi/manifest.json"
if os.path.exists(manifest_path):
    try:
        with open(manifest_path, "r", encoding="utf-8") as f:
            old_manifest = json.load(f)
            existing_recordings = [m for m in old_manifest if m.get("category") == "Aufzeichnungen"]
    except Exception:
        existing_recordings = []

def analyze_difficulty(ex):
    notes = ex.get("notes", [])
    midis = [n[0] if isinstance(n, tuple) else int(n) for n in notes]
    durs = [float(n[1]) if isinstance(n, tuple) else 1.0 for n in notes]
    bpm = int(ex.get("bpm", 100))
    pos = int(ex.get("pos", 1))
    min_fret = int(ex.get("minFret", 1))
    max_fret = int(ex.get("maxFret", 6))

    unique_notes = len(set(midis))
    # Cello-Saite grob je Tonlage bestimmen (C2=36..42, G2=43..49, D3=50..56, A3=57+)
    strings = set()
    for m in midis:
        if m < 43:
            strings.add("C")
        elif m < 50:
            strings.add("G")
        elif m < 57:
            strings.add("D")
        else:
            strings.add("A")
    strings_used = max(1, len(strings))

    has_fast_notes = any(d <= 0.5 for d in durs)
    eff_bpm = bpm * (1.15 if has_fast_notes and ex.get("mode") == "melody" else 1.0)

    if ex.get("category") == "Lagen":
        score = int(round(12 + (pos - 1) * 24))
    else:
        tempo_pts = max(0.0, (eff_bpm - 55.0) * 0.40)
        tone_pts = unique_notes * 2.6
        string_pts = (strings_used - 1) * 9.5
        pos_pts = max(0, pos - 1) * 14 + max(0, max_fret - 7) * 1.5
        score = int(round(tempo_pts + tone_pts + string_pts + pos_pts))

    if score <= 45:
        level, label = 1, "Einsteiger"
    elif score <= 68:
        level, label = 2, "Mittel"
    else:
        level, label = 3, "Fortgeschritten"

    return {
        "difficulty": level,
        "difficultyLabel": label,
        "difficultyScore": score,
        "bpm": bpm,
        "uniqueNotes": unique_notes,
        "stringsUsed": strings_used,
        "noteCount": len(midis),
    }

category_order = []
by_category = {}
for ex in exercises:
    cat = ex.get("category", "Sonstige")
    if cat not in by_category:
        by_category[cat] = []
        category_order.append(cat)
    meta = analyze_difficulty(ex)
    ex_with_meta = dict(ex)
    ex_with_meta.update(meta)
    by_category[cat].append(ex_with_meta)

manifest = []
for cat in category_order:
    items = by_category[cat]
    if cat != "Lagen":
        items.sort(key=lambda item: (item["difficultyScore"], item["bpm"], item["uniqueNotes"], item["name"]))
    for ex in items:
        create_midi_file(ex["path"], ex["notes"], bpm=ex.get("bpm", 100))
        entry = {k: v for k, v in ex.items() if k != "notes"}
        manifest.append(entry)

manifest.extend(existing_recordings)

with open(manifest_path, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2, ensure_ascii=False)

counts = {1: 0, 2: 0, 3: 0}
for m in manifest:
    if m.get("difficulty") in counts:
        counts[m["difficulty"]] += 1

print(f"Fertig! {len(manifest) - len(existing_recordings)} Übungen (Einsteiger={counts[1]}, Mittel={counts[2]}, Fortgeschritten={counts[3]}) + {len(existing_recordings)} Aufzeichnungen in {manifest_path} gespeichert.")

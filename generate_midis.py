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

def create_midi_file(filepath, notes, duration_ticks=480):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    track_data = bytearray()
    
    # Tempo: 100 BPM (600,000 Mikrosekunden pro Viertelnote)
    track_data.extend(b'\x00\xFF\x51\x03\x09\x27\xC0')
    
    for note in notes:
        # Note On (Delta 0, Channel 0, Note, Velocity 80)
        track_data.extend(write_varlen(0))
        track_data.extend(bytes([0x90, note, 80]))
        # Note Off (Delta duration_ticks, Channel 0, Note, Velocity 0)
        track_data.extend(write_varlen(duration_ticks))
        track_data.extend(bytes([0x80, note, 0]))
        
    # End of Track
    track_data.extend(b'\x00\xFF\x2F\x00')
    
    # MThd Header (Format 0, 1 Track, 480 Ticks per Quarter)
    header = b'MThd' + struct.pack('>IHHH', 6, 0, 1, 480)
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
    {"category": "Tonleitern", "name": "G-Dur (2 Oktaven)", "path": "midi/tonleitern/g_dur.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 7, "notes": [43, 45, 47, 48, 50, 52, 54, 55, 57, 59, 60, 62, 64, 66, 67]},
    {"category": "Tonleitern", "name": "A-Moll (natürlich)", "path": "midi/tonleitern/a_moll.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 7, "notes": [45, 47, 48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69]},
    
    # ARPEGGIOS
    {"category": "Arpeggios", "name": "C-Dur Dreiklang (2 Oktaven)", "path": "midi/arpeggios/c_dur_arpeggio.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 6, "notes": [36, 40, 43, 48, 52, 55, 60, 55, 52, 48, 43, 40, 36]},
    {"category": "Arpeggios", "name": "G-Dur Dreiklang (2 Oktaven)", "path": "midi/arpeggios/g_dur_arpeggio.mid", "mode": "position", "pos": 1, "minFret": 1, "maxFret": 7, "notes": [43, 47, 50, 55, 59, 62, 67, 62, 59, 55, 50, 47, 43]},
    
    # MELODIEN
    {"category": "Melodien", "name": "Alle meine Entchen", "path": "midi/melodien/alle_meine_entchen.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "notes": [48, 50, 52, 53, 55, 55, 57, 57, 57, 57, 55, 57, 57, 57, 57, 55, 53, 53, 53, 53, 52, 52, 55, 55, 55, 55, 48]},
    {"category": "Melodien", "name": "Ode an die Freude (Beethoven)", "path": "midi/melodien/ode_an_die_freude.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "notes": list((52, 52, 53, 55, 55, 53, 52, 50, 48, 48, 50, 52, 52, 50, 50, 52, 52, 53, 55, 55, 53, 52, 50, 48, 48, 50, 52, 50, 48, 48))}

]

manifest = []
for ex in exercises:
    create_midi_file(ex["path"], ex["notes"])
    entry = {k: v for k, v in ex.items() if k != "notes"}
    manifest.append(entry)

with open("midi/manifest.json", "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2, ensure_ascii=False)

print("Fertig! Alle Unterordner, .mid-Dateien und midi/manifest.json wurden erstellt.")

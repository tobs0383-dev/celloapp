import os
import json
import struct

INSTRUMENT_PROGRAMS = {
    "cello": 42,
    "violin": 40,
    "guitar": 24,
    "bass": 32,
    "choir": 52,
    "piano": 0,
    "organ": 19,
    "marimba": 12,
}

def write_varlen(val):
    val = max(0, int(val))
    bytes_list = [val & 0x7F]
    val >>= 7
    while val > 0:
        bytes_list.insert(0, (val & 0x7F) | 0x80)
        val >>= 7
    return bytes(bytes_list)

def note_duration_beats(item, default_beats=1.0):
    if isinstance(item, tuple):
        return float(item[1])
    return float(default_beats)

def build_track_chunk(notes, channel=0, instrument="cello", track_name="Melodie", bpm=None, default_beats=1.0, tpq=480):
    track_data = bytearray()
    if bpm is not None:
        us_per_quarter = max(250000, min(2000000, int(round(60_000_000 / max(30, min(240, bpm))))))
        track_data.extend(b'\x00\xFF\x51\x03' + us_per_quarter.to_bytes(3, 'big'))

    name_bytes = str(track_name or "Spur").encode("utf-8")
    track_data.extend(b'\x00\xFF\x03' + write_varlen(len(name_bytes)) + name_bytes)

    program = INSTRUMENT_PROGRAMS.get(instrument, 42)
    track_data.extend(bytes([0x00, 0xC0 | (channel & 0x0F), program & 0x7F]))

    pending_rest_ticks = 0
    for item in notes:
        if isinstance(item, tuple):
            midi, beats = item
        else:
            midi, beats = item, default_beats
        duration_ticks = max(60, int(round(beats * tpq)))
        if midi is None:
            pending_rest_ticks += duration_ticks
            continue
        midi_val = max(0, min(127, int(midi)))
        track_data.extend(write_varlen(pending_rest_ticks))
        track_data.extend(bytes([0x90 | (channel & 0x0F), midi_val, 84]))
        pending_rest_ticks = 0
        track_data.extend(write_varlen(duration_ticks))
        track_data.extend(bytes([0x80 | (channel & 0x0F), midi_val, 0]))

    track_data.extend(write_varlen(pending_rest_ticks))
    track_data.extend(b'\xFF\x2F\x00')
    return b'MTrk' + struct.pack('>I', len(track_data)) + bytes(track_data)

def create_midi_file(filepath, notes_or_tracks, bpm=100, default_beats=1.0, tpq=480):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    if isinstance(notes_or_tracks, list) and len(notes_or_tracks) > 0 and isinstance(notes_or_tracks[0], dict):
        tracks = notes_or_tracks
        midi_format = 1 if len(tracks) > 1 else 0
        chunks = []
        for idx, track in enumerate(tracks):
            chunks.append(
                build_track_chunk(
                    track["notes"],
                    channel=idx % 16,
                    instrument=track.get("instrument", "cello"),
                    track_name=track.get("name", f"Spur {idx + 1}"),
                    bpm=bpm if idx == 0 else None,
                    default_beats=default_beats,
                    tpq=tpq,
                )
            )
        header = b'MThd' + struct.pack('>IHHH', 6, midi_format, len(chunks), tpq)
        payload = header + b''.join(chunks)
    else:
        track = build_track_chunk(
            notes_or_tracks,
            channel=0,
            instrument="cello",
            track_name="Melodie",
            bpm=bpm,
            default_beats=default_beats,
            tpq=tpq,
        )
        header = b'MThd' + struct.pack('>IHHH', 6, 0, 1, tpq)
        payload = header + track

    with open(filepath, 'wb') as f:
        f.write(payload)

def build_pos_notes(min_fret, max_fret):
    open_strings = [36, 43, 50, 57]
    notes = set()
    for o in open_strings:
        notes.add(o)
        for f in range(min_fret, max_fret + 1):
            notes.add(o + f)
    return sorted(list(notes))

def tr(notes, semis):
    return [(None if m is None else m + semis, d) for m, d in notes]

def arp(root, third, fifth, beats=4.0, step=0.5):
    pattern = [root, fifth, third, fifth]
    res = []
    t = 0.0
    i = 0
    while t + step <= beats + 1e-6:
        res.append((pattern[i % len(pattern)], step))
        t += step
        i += 1
    return res

def build_group_1():
    # 1. Alle meine Entchen (20 -> 40 beats, 2.0x)
    entchen_s = [
        (48, 0.5), (50, 0.5), (52, 0.5), (53, 0.5), (55, 1), (55, 1),
        (57, 0.5), (57, 0.5), (57, 0.5), (57, 0.5), (55, 1.5), (None, 0.5),
        (57, 0.5), (57, 0.5), (57, 0.5), (57, 0.5), (55, 1.5), (None, 0.5),
        (53, 0.5), (53, 0.5), (53, 0.5), (53, 0.5), (52, 1), (52, 1),
        (55, 0.5), (55, 0.5), (55, 0.5), (55, 0.5), (48, 2),
    ]
    entchen_p = (
        arp(48, 52, 55, 4)
        + arp(41, 45, 48, 2) + arp(48, 52, 55, 2)
        + arp(41, 45, 48, 2) + arp(48, 52, 55, 2)
        + arp(43, 47, 50, 2) + arp(48, 52, 55, 2)
        + arp(43, 47, 50, 2) + [(48, 2)]
    )
    entchen_b = [(36, 2), (36, 2), (41, 2), (36, 2), (41, 2), (36, 2), (43, 2), (36, 2), (43, 2), (36, 2)]

    # 2. Ode an die Freude (32 -> 64 beats, 2.0x: vollständiges A1-A2-B-A2 Thema)
    ode_head = [
        (52, 1), (52, 1), (53, 1), (55, 1),
        (55, 1), (53, 1), (52, 1), (50, 1),
        (48, 1), (48, 1), (50, 1), (52, 1),
    ]
    ode_a1 = ode_head + [(52, 1.5), (50, 0.5), (50, 1.5), (None, 0.5)]
    ode_a2 = ode_head + [(50, 1.5), (48, 0.5), (48, 1.5), (None, 0.5)]
    ode_a2_end = ode_head + [(50, 1.5), (48, 0.5), (48, 2)]
    ode_b = [
        (50, 1), (50, 1), (52, 1), (48, 1),
        (50, 1), (52, 0.5), (53, 0.5), (52, 1), (48, 1),
        (50, 1), (52, 0.5), (53, 0.5), (52, 1), (50, 1),
        (48, 1), (50, 1), (43, 1.5), (None, 0.5),
    ]
    ode_c_head = [
        (55, 1), (55, 1), (57, 1), (59, 1),
        (59, 1), (57, 1), (55, 1), (53, 1),
        (52, 1), (52, 1), (53, 1), (55, 1),
    ]
    ode_ca2 = ode_c_head + [(53, 1.5), (52, 0.5), (52, 2)]
    ode_cb = [
        (55, 1), (55, 1), (55, 1), (52, 1),
        (55, 1), (55, 1), (55, 1), (52, 1),
        (55, 1), (55, 1), (55, 1), (53, 1),
        (52, 1), (50, 1), (55, 1.5), (None, 0.5),
    ]
    ode_b1 = [(36, 2), (43, 2), (36, 2), (43, 2), (36, 2), (41, 1), (40, 1), (43, 2), (43, 1.5), (None, 0.5)]
    ode_b2 = [(36, 2), (43, 2), (36, 2), (43, 2), (36, 2), (41, 1), (40, 1), (43, 2), (36, 2)]
    ode_bb = [(43, 2), (43, 2), (43, 2), (36, 2), (43, 2), (41, 1), (40, 1), (43, 2), (43, 2)]

    # 3. Für Elise (25 -> 74 beats, 2.96x: A + F-Dur B-Teil + Da Capo A)
    elise_a = [
        (76, 0.5), (75, 0.5), (76, 0.5), (75, 0.5), (76, 0.5), (71, 0.5), (74, 0.5), (72, 0.5), (69, 1.5),
        (None, 0.5), (60, 0.5), (64, 0.5), (69, 0.5), (71, 1.0),
        (None, 0.5), (64, 0.5), (68, 0.5), (71, 0.5), (72, 1.0),
        (None, 0.5), (64, 0.5), (76, 0.5), (75, 0.5), (76, 0.5), (75, 0.5), (76, 0.5), (71, 0.5), (74, 0.5), (72, 0.5), (69, 1.5),
        (None, 0.5), (60, 0.5), (64, 0.5), (69, 0.5), (71, 1.0),
        (None, 0.5), (64, 0.5), (72, 0.5), (71, 0.5), (69, 2.0),
    ]
    elise_b = [
        (None, 0.5), (60, 0.5), (65, 0.5), (67, 1.0), (65, 0.5),
        (64, 1.5), (60, 0.5), (72, 0.5), (67, 0.5),
        (67, 0.5), (65, 0.5), (64, 0.5), (62, 1.5),
        (64, 0.5), (60, 0.5), (69, 0.5), (67, 0.5), (65, 0.5), (64, 0.5),
        (65, 1.0), (64, 0.5), (67, 1.0), (65, 0.5),
        (64, 1.5), (60, 0.5), (64, 0.5), (67, 0.5),
        (71, 1.0), (69, 0.5), (68, 1.0), (64, 0.5),
        (64, 1.5), (None, 1.5),
    ]
    elise_lh_a = [
        (None, 4.0), (45, 0.5), (52, 0.5), (57, 0.5),
        (None, 2.0), (40, 0.5), (52, 0.5), (56, 0.5),
        (None, 1.5), (45, 0.5), (52, 0.5), (57, 0.5),
        (None, 4.5), (45, 0.5), (52, 0.5), (57, 0.5),
        (None, 2.0), (40, 0.5), (52, 0.5), (56, 0.5),
        (None, 1.5), (45, 0.5), (52, 0.5), (57, 1.0),
    ]
    elise_lh_b = (
        arp(41, 45, 48, 3) + arp(48, 52, 55, 3) + arp(43, 47, 50, 3) + arp(48, 52, 55, 3)
        + arp(41, 45, 48, 3) + arp(48, 52, 55, 3) + arp(40, 44, 47, 3) + [(40, 1.5), (None, 1.5)]
    )

    # 4. Kanon in D (36 -> 72 beats, 2.0x)
    kanon_m1 = [
        (54, 2), (52, 2), (50, 2), (49, 2), (47, 2), (45, 2), (47, 2), (49, 2),
        (50, 1.5), (54, 0.5), (57, 1), (55, 1), (54, 1.5), (50, 0.5), (54, 1), (52, 1),
        (50, 1), (47, 1), (50, 1.5), (57, 0.5), (55, 1), (59, 1), (57, 1), (55, 1), (54, 4),
    ]
    kanon_m2 = [
        (50, 0.5), (54, 0.5), (57, 0.5), (54, 0.5), (52, 0.5), (55, 0.5), (57, 0.5), (52, 0.5),
        (50, 0.5), (54, 0.5), (59, 0.5), (54, 0.5), (49, 0.5), (52, 0.5), (57, 0.5), (52, 0.5),
        (47, 0.5), (50, 0.5), (55, 0.5), (50, 0.5), (45, 0.5), (50, 0.5), (54, 0.5), (50, 0.5),
        (47, 0.5), (50, 0.5), (55, 0.5), (50, 0.5), (49, 1), (52, 1),
        (54, 1), (57, 1), (55, 1), (54, 1), (52, 1), (50, 1), (49, 1), (45, 1),
        (47, 1), (50, 1), (54, 1), (50, 1), (47, 1), (55, 1), (52, 2),
        (50, 4),
    ]
    kanon_v1 = [
        (None, 4), (None, 4),
        (66, 2), (64, 2), (62, 2), (61, 2), (59, 2), (57, 2), (59, 2), (61, 2),
        (62, 1.5), (66, 0.5), (69, 1), (67, 1), (66, 1.5), (62, 0.5), (66, 1), (64, 1),
        (62, 4),
    ]
    kanon_v2 = [
        (66, 2), (64, 2), (62, 2), (61, 2),
        (59, 1.5), (62, 0.5), (66, 1), (64, 1), (62, 1), (67, 1), (64, 1), (61, 1),
        (62, 1.5), (66, 0.5), (69, 1), (67, 1), (66, 1), (62, 1), (64, 1), (61, 1),
        (59, 1.5), (62, 0.5), (67, 1), (66, 1), (64, 2), (61, 2),
        (62, 4),
    ]
    kanon_b16 = [(38, 2), (33, 2), (35, 2), (30, 2), (31, 2), (38, 2), (31, 2), (33, 2)]

    # 5. 4-Akkord Pop-Hook (16 -> 64 beats, 4.0x)
    pop_a = [
        (52, 1.5), (55, 0.5), (57, 1), (55, 1),
        (50, 1.5), (55, 0.5), (59, 1.5), (55, 0.5),
        (48, 1.5), (52, 0.5), (57, 1.5), (None, 0.5),
        (53, 0.5), (52, 0.5), (50, 1), (48, 2),
    ]
    pop_b = [
        (55, 1.5), (57, 0.5), (60, 1), (57, 1),
        (55, 1.5), (59, 0.5), (57, 1), (55, 1),
        (57, 1.5), (60, 0.5), (57, 1.5), (None, 0.5),
        (53, 1), (55, 1), (52, 2),
    ]
    pop_g = [
        (48, 0.5), (52, 0.5), (55, 0.5), (52, 0.5), (60, 0.5), (55, 0.5), (52, 1),
        (43, 0.5), (47, 0.5), (50, 0.5), (47, 0.5), (55, 0.5), (50, 0.5), (47, 1),
        (45, 0.5), (48, 0.5), (52, 0.5), (48, 0.5), (57, 0.5), (52, 0.5), (48, 1),
        (41, 0.5), (45, 0.5), (48, 0.5), (45, 0.5), (48, 2),
    ]
    pop_ba = [
        (36, 1.5), (36, 0.5), (36, 1), (40, 1),
        (43, 1.5), (43, 0.5), (43, 1), (38, 1),
        (45, 1.5), (45, 0.5), (45, 1), (40, 1),
        (41, 1), (41, 1), (36, 2),
    ]

    # 6. Blues Pentatonik in A (16 -> 48 beats, 3.0x: vollständiger 12-Takt Blues)
    blues_i = [
        (45, 1.5), (48, 0.5), (50, 1), (51, 0.5), (52, 0.5),
        (55, 1.5), (57, 0.5), (None, 0.5), (60, 0.5), (62, 0.5), (63, 0.5),
        (64, 1), (67, 1), (69, 2),
        (67, 0.5), (64, 0.5), (60, 1), (57, 2),
    ]
    blues_iv = [
        (50, 1.5), (53, 0.5), (55, 1), (56, 0.5), (57, 0.5),
        (60, 1.5), (57, 0.5), (55, 1), (50, 1),
        (45, 1.5), (48, 0.5), (52, 1), (55, 1),
        (57, 1.5), (55, 0.5), (52, 1), (45, 1),
    ]
    blues_turn = [
        (52, 1.5), (55, 0.5), (57, 1), (59, 1),
        (50, 1.5), (53, 0.5), (55, 1), (57, 1),
        (45, 1.5), (48, 0.5), (50, 0.5), (51, 0.5), (52, 1),
        (55, 1), (52, 1), (45, 2),
    ]
    blues_gi = [
        (52, 1.5), (55, 0.5), (57, 1), (None, 1),
        (55, 1.5), (57, 0.5), (59, 1), (None, 1),
        (57, 1.5), (55, 0.5), (52, 2),
        (55, 1), (52, 1), (45, 2),
    ]
    blues_giv = [
        (57, 1.5), (60, 0.5), (62, 1), (None, 1),
        (57, 1.5), (60, 0.5), (62, 1), (None, 1),
        (52, 1.5), (55, 0.5), (57, 2),
        (55, 1), (52, 1), (45, 2),
    ]
    blues_gt = [
        (59, 1.5), (62, 0.5), (64, 1), (None, 1),
        (57, 1.5), (60, 0.5), (62, 1), (None, 1),
        (52, 1.5), (55, 0.5), (57, 2),
        (59, 1), (56, 1), (52, 2),
    ]
    blues_bi = [
        (33, 1.5), (40, 0.5), (42, 1), (40, 1),
        (38, 1.5), (45, 0.5), (47, 1), (45, 1),
        (33, 1.5), (40, 0.5), (42, 1), (40, 1),
        (40, 1), (38, 1), (33, 2),
    ]
    blues_biv = [
        (38, 1.5), (45, 0.5), (47, 1), (45, 1),
        (38, 1.5), (45, 0.5), (47, 1), (45, 1),
        (33, 1.5), (40, 0.5), (42, 1), (40, 1),
        (33, 1.5), (40, 0.5), (42, 1), (40, 1),
    ]
    blues_bt = [
        (40, 1.5), (47, 0.5), (49, 1), (47, 1),
        (38, 1.5), (45, 0.5), (47, 1), (45, 1),
        (33, 1.5), (40, 0.5), (42, 1), (40, 1),
        (40, 1), (38, 1), (33, 2),
    ]

    # 7. Blues-Rock Riff (16 -> 48 beats, 3.0x)
    br_a = [
        (45, 1), (45, 0.5), (48, 0.5), (50, 1), (51, 0.5), (50, 0.5),
        (48, 1), (45, 1), (None, 0.5), (43, 0.5), (45, 1),
        (48, 1), (50, 1.5), (48, 0.5), (45, 1),
        (43, 0.5), (45, 0.5), (48, 1), (45, 2),
    ]
    br_b = [
        (50, 1), (50, 0.5), (53, 0.5), (55, 1), (56, 0.5), (55, 0.5),
        (53, 1), (50, 1), (None, 0.5), (48, 0.5), (50, 1),
        (52, 1), (52, 0.5), (55, 0.5), (57, 1.5), (55, 0.5),
        (52, 1), (50, 1), (48, 1), (45, 1),
    ]
    br_ba = [
        (33, 0.5), (33, 0.5), (None, 0.5), (33, 0.5), (36, 1), (38, 1),
        (33, 0.5), (33, 0.5), (None, 0.5), (31, 0.5), (33, 1), (36, 1),
        (38, 1), (38, 1), (36, 1), (33, 1),
        (31, 1), (33, 1), (33, 2),
    ]
    br_bb = [
        (38, 1), (38, 1), (41, 1), (43, 1),
        (38, 1), (41, 1), (43, 1), (38, 1),
        (40, 1), (40, 1), (43, 1), (45, 1),
        (40, 1), (38, 1), (36, 1), (33, 1),
    ]

    # 8. Power-Quint Rock-Anthem (16 -> 64 beats, 4.0x)
    pr_a = [
        (40, 1), (40, 0.5), (43, 0.5), (45, 1), (40, 0.5), (None, 0.5),
        (40, 1), (43, 0.5), (45, 0.5), (47, 1.5), (45, 0.5),
        (43, 1), (45, 1), (47, 1), (43, 1),
        (45, 1), (43, 1), (40, 2),
    ]
    pr_c = [
        (48, 1), (48, 0.5), (50, 0.5), (52, 1.5), (50, 0.5),
        (50, 1), (50, 0.5), (54, 0.5), (57, 1.5), (55, 0.5),
        (55, 1), (54, 1), (52, 1), (50, 1),
        (47, 1.5), (45, 0.5), (43, 1), (40, 1),
    ]
    pr_ba = [
        (40, 0.5), (40, 0.5), (40, 0.5), (43, 0.5), (45, 1), (40, 1),
        (40, 0.5), (40, 0.5), (43, 0.5), (45, 0.5), (47, 1.5), (45, 0.5),
        (43, 1), (45, 1), (47, 1), (43, 1),
        (45, 1), (43, 1), (40, 2),
    ]
    pr_bc = [
        (36, 1), (36, 1), (36, 1), (36, 1),
        (38, 1), (38, 1), (38, 1), (38, 1),
        (40, 1), (40, 1), (43, 1), (40, 1),
        (35, 1), (35, 1), (40, 2),
    ]

    # 9. Acid Bassline 135 BPM (16 -> 64 beats, 4.0x)
    acid_16 = [
        (45, 0.5), (45, 0.5), (57, 0.5), (None, 0.25), (45, 0.25), (43, 0.5), (45, 0.5), (48, 0.5), (45, 0.5),
        (45, 0.5), (45, 0.5), (57, 0.5), (None, 0.25), (45, 0.25), (50, 0.5), (48, 0.5), (43, 0.5), (45, 0.5),
        (45, 0.5), (45, 0.5), (57, 0.5), (None, 0.25), (45, 0.25), (43, 0.5), (45, 0.5), (52, 0.5), (48, 0.5),
        (45, 0.5), (50, 0.5), (52, 0.5), (48, 0.5), (45, 1.5), (None, 0.5),
    ]
    acid_break = [
        (57, 2), (60, 2), (59, 2), (55, 2),
        (57, 1.5), (60, 0.5), (64, 2), (59, 2), (57, 1.5), (None, 0.5),
    ]
    acid_arp = (
        arp(57, 60, 64, 4) + arp(55, 59, 62, 2) + arp(57, 60, 64, 2)
        + arp(57, 60, 64, 4) + arp(55, 59, 62, 2) + [(57, 1.5), (None, 0.5)]
    )
    acid_sub = [
        (33, 1), (33, 1), (33, 1), (33, 1),
        (33, 1), (33, 1), (31, 1), (33, 1),
        (33, 1), (33, 1), (33, 1), (33, 1),
        (38, 1), (36, 1), (33, 1.5), (None, 0.5),
    ]

    # 10. Trance Gate Arpeggio (16 -> 64 beats, 4.0x)
    trance_a = [
        (52, 0.5), (55, 0.5), (59, 0.5), (64, 0.5), (59, 0.5), (55, 0.5), (52, 1),
        (48, 0.5), (52, 0.5), (55, 0.5), (60, 0.5), (55, 0.5), (52, 0.5), (48, 1),
        (50, 0.5), (54, 0.5), (57, 0.5), (62, 0.5), (57, 0.5), (54, 0.5), (50, 1),
        (47, 0.5), (52, 0.5), (55, 0.5), (59, 0.5), (55, 0.5), (None, 0.5), (52, 1),
    ]
    trance_gate = [
        (64, 0.5), (None, 0.5), (64, 0.5), (None, 0.5), (64, 0.5), (None, 0.5), (64, 0.5), (None, 0.5),
        (60, 0.5), (None, 0.5), (60, 0.5), (None, 0.5), (60, 0.5), (None, 0.5), (60, 0.5), (None, 0.5),
        (62, 0.5), (None, 0.5), (62, 0.5), (None, 0.5), (62, 0.5), (None, 0.5), (62, 0.5), (None, 0.5),
        (59, 0.5), (None, 0.5), (59, 0.5), (None, 0.5), (59, 1), (None, 1),
    ]
    trance_sub = [(40, 1)] * 4 + [(36, 1)] * 4 + [(38, 1)] * 4 + [(35, 1), (35, 1), (40, 2)]
    trance_pad = [(67, 4), (64, 4), (66, 4), (64, 4)]

    return [
        {
            "category": "Melodien", "name": "Alle meine Entchen",
            "path": "midi/melodien/alle_meine_entchen.mid",
            "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 104,
            "tracks": [
                {"name": "Cello (Melodie)", "instrument": "cello", "notes": entchen_s + entchen_s},
                {"name": "Klavier (Begleitung)", "instrument": "piano", "notes": entchen_p + entchen_p},
                {"name": "Violine (2. Strophe)", "instrument": "violin", "notes": [(None, 20)] + tr(entchen_s, 12)},
                {"name": "Bass (Fundament)", "instrument": "bass", "notes": entchen_b + entchen_b},
            ],
        },
        {
            "category": "Melodien", "name": "Ode an die Freude (Beethoven)",
            "path": "midi/melodien/ode_an_die_freude.mid",
            "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 104,
            "tracks": [
                {"name": "Cello (Melodie)", "instrument": "cello", "notes": ode_a1 + ode_a2 + ode_b + ode_a2_end},
                {"name": "Chor (Oberstimme)", "instrument": "choir", "notes": [(None, 16)] + ode_ca2 + ode_cb + ode_ca2},
                {"name": "Bass (Fundament)", "instrument": "bass", "notes": ode_b1 + ode_b2 + ode_bb + ode_b2},
            ],
        },
        {
            "category": "Melodien", "name": "Für Elise (Beethoven · Public Domain)",
            "path": "midi/melodien/fuer_elise.mid",
            "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 116,
            "tracks": [
                {"name": "Klavier (Melodie)", "instrument": "piano", "notes": elise_a + elise_b + elise_a},
                {"name": "Klavier (Linke Hand)", "instrument": "piano", "notes": elise_lh_a + elise_lh_b + elise_lh_a},
            ],
        },
        {
            "category": "Pop", "name": "Kanon in D (Pop-Akkordfolge · Public Domain)",
            "path": "midi/pop/kanon_in_d.mid",
            "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 84,
            "tracks": [
                {"name": "Cello (Melodie)", "instrument": "cello", "notes": kanon_m1 + kanon_m2},
                {"name": "Violine (Kanon-Stimme)", "instrument": "violin", "notes": kanon_v1 + kanon_v2},
                {"name": "Bass (Basso Ostinato)", "instrument": "bass", "notes": kanon_b16 + kanon_b16 + [(38, 4)] + kanon_b16 + kanon_b16 + [(38, 4)]},
            ],
        },
        {
            "category": "Pop", "name": "4-Akkord Pop-Hook (C–G–Am–F · Frei)",
            "path": "midi/pop/pop_hook_c_dur.mid",
            "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 108,
            "tracks": [
                {"name": "Cello (Lead-Hook)", "instrument": "cello", "notes": pop_a + pop_b + pop_a + pop_a},
                {"name": "Gitarre (Pop-Arpeggio)", "instrument": "guitar", "notes": pop_g * 4},
                {"name": "Bass (Pop-Groove)", "instrument": "bass", "notes": pop_ba * 4},
                {"name": "Chor (Fläche)", "instrument": "choir", "notes": [(None, 16)] + [(60, 4), (59, 4), (57, 4), (53, 2), (52, 2)] * 3},
            ],
        },
        {
            "category": "Rock", "name": "Blues Pentatonik in A",
            "path": "midi/rock/blues_pentatonik_a.mid",
            "mode": "melody", "pos": 5, "minFret": 5, "maxFret": 8, "bpm": 96,
            "tracks": [
                {"name": "Cello (Blues-Solo)", "instrument": "cello", "notes": blues_i + blues_iv + blues_turn},
                {"name": "Gitarre (Blues-Comping)", "instrument": "guitar", "notes": blues_gi + blues_giv + blues_gt},
                {"name": "Bass (Walking Shuffle)", "instrument": "bass", "notes": blues_bi + blues_biv + blues_bt},
            ],
        },
        {
            "category": "Rock", "name": "Blues-Rock Riff (A-Moll Pentatonik · Frei)",
            "path": "midi/rock/blues_rock_riff.mid",
            "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 112,
            "tracks": [
                {"name": "Cello (Lead-Riff)", "instrument": "cello", "notes": br_a + br_b + br_a},
                {"name": "Gitarre (Power-Riff)", "instrument": "guitar", "notes": tr(br_a, 12) + tr(br_b, 12) + tr(br_a, 12)},
                {"name": "Bass (A-Moll Riff)", "instrument": "bass", "notes": br_ba + br_bb + br_ba},
            ],
        },
        {
            "category": "Rock", "name": "Power-Quint Rock-Anthem (E-Moll · Frei)",
            "path": "midi/rock/power_rock_em.mid",
            "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 120,
            "tracks": [
                {"name": "Cello (Melodie)", "instrument": "cello", "notes": pr_a + pr_a + pr_c + pr_a},
                {"name": "Gitarre (Power-Quinte)", "instrument": "guitar", "notes": tr(pr_a, 7) + tr(pr_a, 7) + tr(pr_c, 7) + tr(pr_a, 7)},
                {"name": "Bass (Achtel-Antrieb)", "instrument": "bass", "notes": pr_ba + pr_ba + pr_bc + pr_ba},
            ],
        },
        {
            "category": "Techno", "name": "Acid Bassline 135 BPM (A-Moll · Frei)",
            "path": "midi/techno/acid_bassline.mid",
            "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 135,
            "tracks": [
                {"name": "Cello (Acid-Lead)", "instrument": "cello", "notes": acid_16 + acid_16 + acid_break + acid_16},
                {"name": "Marimba (Synth-Arp)", "instrument": "marimba", "notes": [(None, 16)] + acid_arp + [(None, 16)] + acid_arp},
                {"name": "Bass (Sub-Pulse)", "instrument": "bass", "notes": acid_sub * 4},
                {"name": "Chor (Rave-Pad)", "instrument": "choir", "notes": [(None, 16)] + [(64, 4), (62, 4), (64, 4), (60, 2), (57, 2)] * 3},
            ],
        },
        {
            "category": "Techno", "name": "Trance Gate Arpeggio (E-Moll · Frei)",
            "path": "midi/techno/trance_arpeggio.mid",
            "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 7, "bpm": 132,
            "tracks": [
                {"name": "Cello (Trance-Arp)", "instrument": "cello", "notes": trance_a + trance_a + tr(trance_a, 12) + trance_a},
                {"name": "Klavier (Gate-Chords)", "instrument": "piano", "notes": [(None, 16)] + trance_gate * 3},
                {"name": "Bass (Offbeat-Bass)", "instrument": "bass", "notes": trance_sub * 4},
                {"name": "Chor (Gate-Pad)", "instrument": "choir", "notes": [(None, 16)] + trance_pad * 3},
            ],
        },
    ]

def build_group_2():
    # 11. Zarathustra (24 -> 48 beats, 2.0x)
    z_a = [(36, 2), (43, 2), (48, 3), (52, 0.5), (51, 3.5), (None, 1.0), (36, 2), (43, 2), (48, 3), (51, 0.5), (52, 3.5), (None, 1.0)]
    z_c = [(36, 2), (43, 2), (48, 2), (52, 0.5), (53, 0.5), (55, 1), (57, 1), (59, 1), (60, 2), (60, 2), (55, 1), (52, 1), (48, 3), (None, 1), (48, 4)]
    z_oa = [(36, 4), (48, 3), (55, 0.5), (55, 3.5), (None, 1.0), (36, 4), (48, 3), (55, 0.5), (60, 3.5), (None, 1.0)]
    z_oc = [(36, 4), (48, 4), (55, 2), (60, 2), (60, 4), (55, 4), (48, 4)]
    z_ba = [(36, 2), (36, 2), (36, 0.5), (36, 0.5), (36, 2), (43, 2), (36, 2), (None, 1.0), (36, 2), (36, 2), (36, 0.5), (36, 0.5), (36, 2), (43, 2), (36, 3)]
    z_bc = [(36, 1), (36, 1), (36, 1), (36, 1), (43, 2), (43, 2), (36, 2), (43, 2), (36, 2), (43, 2), (36, 2), (43, 2), (36, 4)]

    # 12. Bergkönig (16 -> 64 beats, 4.0x)
    bk_a = [
        (45, 0.5), (47, 0.5), (48, 0.5), (50, 0.5), (52, 0.5), (48, 0.5), (52, 1),
        (51, 0.5), (47, 0.5), (51, 1), (50, 0.5), (46, 0.5), (50, 1),
        (45, 0.5), (47, 0.5), (48, 0.5), (50, 0.5), (52, 0.5), (48, 0.5), (52, 0.5), (57, 0.5),
        (55, 0.5), (52, 0.5), (48, 0.5), (52, 0.5), (55, 1.5), (None, 0.5),
    ]
    bk_b = [
        (52, 0.5), (54, 0.5), (55, 0.5), (57, 0.5), (59, 0.5), (55, 0.5), (59, 1),
        (58, 0.5), (54, 0.5), (58, 1), (57, 0.5), (53, 0.5), (57, 1),
        (52, 0.5), (54, 0.5), (55, 0.5), (57, 0.5), (59, 0.5), (55, 0.5), (59, 0.5), (64, 0.5),
        (62, 0.5), (59, 0.5), (55, 0.5), (59, 0.5), (52, 1.5), (None, 0.5),
    ]
    bk_coda = [
        (45, 0.5), (47, 0.5), (48, 0.5), (50, 0.5), (52, 0.5), (48, 0.5), (52, 1),
        (57, 0.5), (55, 0.5), (52, 0.5), (48, 0.5), (45, 1), (None, 1),
        (45, 1), (None, 1), (52, 1), (None, 1), (45, 3), (None, 1),
    ]
    bk_bass_16 = [
        (33, 0.5), (None, 0.5), (40, 0.5), (None, 0.5), (33, 0.5), (None, 0.5), (40, 0.5), (None, 0.5),
        (39, 0.5), (None, 0.5), (40, 0.5), (None, 0.5), (38, 0.5), (None, 0.5), (40, 0.5), (None, 0.5),
        (33, 0.5), (None, 0.5), (40, 0.5), (None, 0.5), (33, 0.5), (None, 0.5), (40, 0.5), (None, 0.5),
        (36, 0.5), (None, 0.5), (40, 0.5), (None, 0.5), (33, 1.5), (None, 0.5),
    ]

    # 13. Dies Irae (16 -> 48 beats, 3.0x)
    di_a = [
        (53, 1.5), (52, 0.5), (53, 1), (50, 1), (52, 1), (48, 1), (50, 1.5), (None, 0.5),
        (53, 1.5), (53, 0.5), (55, 1), (53, 1), (52, 1), (50, 1), (52, 0.5), (50, 1.5),
    ]
    di_b = [
        (57, 1.5), (55, 0.5), (57, 1), (53, 1), (55, 1), (52, 1), (53, 1.5), (None, 0.5),
        (58, 1.5), (57, 0.5), (55, 1), (53, 1), (52, 1), (50, 1), (49, 1.5), (None, 0.5),
    ]
    di_ca = [(65, 2), (64, 2), (62, 2), (62, 1.5), (None, 0.5), (65, 2), (67, 2), (64, 2), (62, 2)]
    di_cb = [(69, 2), (67, 2), (65, 2), (65, 1.5), (None, 0.5), (70, 2), (67, 2), (64, 2), (61, 2)]
    di_org = [(38, 4), (36, 2), (38, 2), (41, 4), (33, 2), (38, 2)]
    di_bas = [(38, 2), (None, 2), (36, 2), (38, 2), (41, 2), (None, 2), (33, 2), (38, 2)]

    # 14. Mars (15 -> 45 beats, 3.0x)
    mars_a = [
        (43, 0.5), (43, 0.25), (43, 0.25), (43, 1), (50, 1), (49, 0.5), (43, 0.5), (43, 1),
        (43, 0.5), (43, 0.25), (43, 0.25), (43, 1), (44, 1), (43, 0.5), (43, 0.5), (43, 1),
        (43, 0.5), (43, 0.25), (43, 0.25), (50, 1.5), (49, 1), (43, 1.5),
    ]
    mars_b = [
        (43, 0.5), (43, 0.25), (43, 0.25), (50, 1), (51, 1), (50, 1), (49, 1),
        (43, 0.5), (43, 0.25), (43, 0.25), (55, 1), (54, 1), (51, 1), (50, 1),
        (49, 1), (48, 1), (44, 1), (43, 2),
    ]
    mars_oa = [(31, 2), (38, 1), (37, 1), (31, 1), (31, 2), (32, 1), (31, 1), (31, 1), (31, 1), (38, 1.5), (37, 1), (31, 1.5)]
    mars_ob = [(31, 2), (38, 2), (37, 1), (31, 2), (43, 2), (38, 1), (37, 2), (32, 1), (31, 2)]
    mars_ba = [(31, 1)] * 5 + [(31, 1), (31, 1), (32, 1), (31, 1), (31, 1), (31, 1), (38, 1.5), (37, 1), (31, 1.5)]

    # 15. Walkürenritt (18 -> 54 beats, 3.0x)
    walk_a = [
        (42, 0.5), (47, 0.5), (42, 0.5), (50, 1.5), (47, 1.5),
        (50, 0.5), (47, 0.5), (50, 0.5), (54, 1.5), (50, 1.5),
        (54, 0.5), (50, 0.5), (54, 0.5), (57, 1.5), (45, 1.5),
        (49, 0.5), (45, 0.5), (49, 0.5), (52, 1.5), (49, 1.5),
    ]
    walk_c = [
        (47, 0.5), (54, 0.5), (47, 0.5), (59, 1.5), (54, 1.5),
        (54, 0.5), (50, 0.5), (54, 0.5), (59, 1.5), (54, 1.5),
        (54, 0.5), (57, 0.5), (59, 0.5), (62, 1.5), (59, 1.5),
        (54, 1.5), (50, 1.5), (47, 1.5),
    ]
    walk_va = [
        (47, 0.5), (50, 0.5), (54, 0.5), (59, 1.5), (54, 1.5),
        (50, 0.5), (54, 0.5), (57, 0.5), (62, 1.5), (57, 1.5),
        (54, 0.5), (57, 0.5), (61, 0.5), (66, 1.5), (61, 1.5),
        (57, 0.5), (61, 0.5), (64, 0.5), (69, 1.5), (64, 1.5),
    ]
    walk_ba = [(35, 1.5), (42, 1.5), (35, 1.5), (38, 1.5), (45, 1.5), (38, 1.5), (42, 1.5), (49, 1.5), (42, 1.5), (45, 1.5), (40, 1.5), (37, 1.5)]
    walk_bc = [(35, 1.5), (42, 1.5), (35, 1.5), (38, 1.5), (45, 1.5), (38, 1.5), (42, 1.5), (47, 1.5), (42, 1.5), (35, 3.0), (35, 1.5)]

    # 16. Nimrod (15 -> 45 beats, 3.0x)
    nim_a = [(40, 1.5), (50, 0.5), (48, 1), (45, 1.5), (55, 0.5), (53, 1), (52, 1.5), (50, 0.5), (52, 1), (48, 1.5), (47, 0.5), (48, 1), (48, 2.0), (None, 1.0)]
    nim_b = [(52, 1.5), (57, 0.5), (55, 1), (53, 1.5), (60, 0.5), (59, 1), (57, 1.5), (55, 0.5), (53, 1), (52, 1.5), (50, 0.5), (48, 1), (47, 2.0), (None, 1.0)]
    nim_ca = [(52, 2), (55, 1), (57, 2), (60, 1), (59, 2), (60, 1), (55, 2), (55, 1), (52, 2), (None, 1.0)]
    nim_cb = [(60, 2), (60, 1), (60, 2), (62, 1), (60, 2), (57, 1), (55, 2), (55, 1), (55, 2), (None, 1.0)]
    nim_ba = [(40, 3), (45, 3), (43, 3), (36, 3), (36, 2), (None, 1.0)]
    nim_bb = [(48, 3), (41, 3), (45, 3), (43, 3), (43, 2), (None, 1.0)]

    # 17. Beethoven 7. Sinfonie Allegretto (32 -> 64 beats, 2.0x)
    b7_a = [
        (52, 2), (52, 1), (52, 1), (52, 2), (53, 1), (52, 1), (50, 2), (52, 1), (53, 1), (52, 2), (None, 2),
        (55, 2), (55, 1), (55, 1), (55, 2), (57, 1), (55, 1), (53, 2), (52, 1), (50, 1), (52, 2), (None, 2),
    ]
    b7_b = [(57, 2), (59, 1), (60, 1), (59, 2), (57, 1), (55, 1), (53, 2), (52, 1), (50, 1), (52, 2), (None, 2)]
    b7_c = [(52, 2), (52, 1), (52, 1), (52, 2), (53, 1), (52, 1), (50, 2), (48, 1), (47, 1), (45, 4)]
    b7_va = [(None, 8), (59, 2), (59, 1), (59, 1), (60, 2), (59, 2), (64, 2), (64, 1), (64, 1), (64, 2), (65, 1), (64, 1), (62, 2), (60, 1), (59, 1), (57, 2), (None, 2)]
    b7_vb = [(64, 2), (64, 1), (64, 1), (64, 2), (62, 1), (60, 1), (59, 2), (60, 1), (59, 1), (57, 2), (None, 2)]
    b7_vc = [(57, 2), (57, 1), (57, 1), (57, 2), (56, 1), (57, 1), (59, 2), (57, 1), (56, 1), (57, 4)]
    b7_ba = [(45, 2), (45, 1), (45, 1), (45, 2), (44, 1), (45, 1), (40, 2), (40, 1), (40, 1), (45, 2), (None, 2), (48, 2), (48, 1), (48, 1), (48, 2), (47, 1), (48, 1), (43, 2), (40, 1), (40, 1), (45, 2), (None, 2)]
    b7_bb = [(45, 2), (43, 1), (41, 1), (40, 2), (40, 1), (40, 1), (38, 2), (40, 1), (41, 1), (40, 2), (None, 2)]
    b7_bc = [(45, 2), (45, 1), (45, 1), (45, 2), (44, 1), (45, 1), (40, 2), (40, 1), (40, 1), (33, 4)]

    # 18. Clair de Lune (15 -> 45 beats, 3.0x)
    cdl_a = [(57, 1.5), (54, 1.5), (52, 1), (54, 0.5), (52, 0.5), (50, 1), (52, 0.5), (50, 0.5), (49, 1), (50, 0.5), (49, 0.5), (47, 1.5), (49, 0.5), (47, 0.5), (45, 2.5), (None, 1.0)]
    cdl_b = [(62, 1.5), (59, 1.5), (57, 1), (59, 0.5), (57, 0.5), (55, 1), (57, 0.5), (55, 0.5), (54, 1), (55, 0.5), (54, 0.5), (52, 1.5), (50, 0.5), (49, 0.5), (50, 2.5), (None, 1.0)]
    cdl_pa = [
        (50, 0.5), (57, 0.5), (62, 0.5), (54, 0.5), (57, 0.5), (62, 0.5),
        (49, 0.5), (55, 0.5), (61, 0.5), (50, 0.5), (54, 0.5), (57, 0.5),
        (45, 0.5), (52, 0.5), (57, 0.5), (49, 0.5), (52, 0.5), (57, 0.5),
        (47, 0.5), (54, 0.5), (59, 0.5), (45, 0.5), (52, 0.5), (57, 0.5),
        (50, 1.5), (45, 1.5),
    ]
    cdl_ca = [(62, 3), (61, 3), (57, 3), (59, 3), (57, 3)]
    cdl_cc = [(62, 3), (61, 3), (57, 3), (59, 3), (62, 3)]

    # 19. Gymnopédie Nr. 1 (24 -> 48 beats, 2.0x)
    gym_a = [(None, 1), (54, 1), (57, 1), (55, 1), (54, 1), (49, 1), (47, 1), (49, 1), (50, 1), (45, 3), (None, 1), (54, 1), (57, 1), (55, 1), (54, 1), (49, 1), (47, 1), (49, 1), (50, 1), (52, 3)]
    gym_b = [(None, 1), (54, 1), (57, 1), (55, 1), (54, 1), (49, 1), (47, 1), (49, 1), (50, 1), (45, 2), (47, 1), (48, 1), (50, 1), (52, 1), (47, 1), (49, 1), (50, 1), (45, 3), (50, 3)]
    gym_p = [(None, 1), (50, 2), (None, 1), (49, 2)] * 4
    gym_b24 = [(43, 3), (38, 3)] * 4

    # 20. Lacrimosa (18 -> 54 beats, 3.0x)
    lac_a = [(45, 1), (46, 0.5), (45, 1), (49, 0.5), (50, 1), (52, 0.5), (53, 1.5), (52, 1), (55, 1), (53, 1.5), (57, 1), (56, 0.5), (58, 1), (57, 1.5), (55, 0.5), (53, 1), (52, 2), (None, 1.0)]
    lac_b = [(50, 1), (52, 0.5), (53, 1), (55, 0.5), (57, 1.5), (58, 1.5), (60, 1.5), (58, 1), (57, 0.5), (55, 1.5), (53, 1), (52, 0.5), (53, 1.5), (52, 0.5), (50, 1), (49, 2.0), (None, 1.0)]
    lac_c = lac_a[:-2] + [(52, 1), (50, 2)]
    lac_ca = [(57, 1.5), (57, 1.5), (62, 1.5), (65, 1.5), (64, 1.5), (65, 1.5), (69, 1.5), (70, 1.5), (69, 1.5), (67, 1.5), (65, 1.5), (64, 1.5)]
    lac_cc = [(57, 1.5), (57, 1.5), (62, 1.5), (65, 1.5), (64, 1.5), (65, 1.5), (69, 1.5), (70, 1.5), (69, 1.5), (67, 1.5), (64, 1.5), (62, 1.5)]
    lac_ba = [(38, 1), (45, 0.5), (38, 1), (45, 0.5), (38, 1), (45, 0.5), (38, 1), (45, 0.5), (33, 1), (40, 0.5), (38, 1), (45, 0.5), (37, 1), (45, 0.5), (38, 1), (46, 0.5), (43, 1), (41, 0.5), (40, 1.5), (33, 2), (None, 1.0)]
    lac_bc = lac_ba[:-2] + [(33, 1), (38, 2)]

    # 21. Cavalleria Rusticana (18 -> 54 beats, 3.0x)
    cav_a = [(48, 1), (57, 1.5), (55, 0.5), (53, 1), (55, 1), (52, 1), (53, 1.5), (50, 0.5), (48, 2), (46, 1), (43, 1.5), (41, 0.5), (40, 1), (41, 1), (43, 1), (45, 2)]
    cav_b = [(53, 1), (60, 1.5), (58, 0.5), (57, 1), (55, 1), (53, 1), (55, 1.5), (53, 0.5), (52, 2), (50, 1), (48, 1.5), (46, 0.5), (45, 1), (48, 1), (52, 1), (53, 2)]
    cav_va = [(52, 1), (60, 1.5), (59, 0.5), (57, 1), (59, 1), (55, 1), (57, 1.5), (53, 0.5), (52, 2), (50, 1), (48, 1.5), (45, 0.5), (43, 1), (45, 1), (48, 1), (48, 2)]
    cav_vb = [(57, 1), (65, 1.5), (62, 0.5), (60, 1), (58, 1), (57, 1), (58, 1.5), (57, 0.5), (55, 2), (53, 1), (52, 1.5), (50, 0.5), (48, 1), (52, 1), (55, 1), (57, 2)]
    cav_o = [(41, 3), (48, 3), (46, 3), (41, 3), (43, 3), (41, 3)]

    return [
        {
            "category": "Filmmusik", "name": "Also sprach Zarathustra (R. Strauss · Public Domain)",
            "path": "midi/filmmusik/zarathustra.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 76,
            "tracks": [
                {"name": "Cello (Fanfare)", "instrument": "cello", "notes": z_a + z_c},
                {"name": "Orgel (Vollakkord)", "instrument": "organ", "notes": z_oa + z_oc},
                {"name": "Bass (Pauken-Puls)", "instrument": "bass", "notes": z_ba + z_bc},
            ],
        },
        {
            "category": "Filmmusik", "name": "In der Halle des Bergkönigs (Grieg · Public Domain)",
            "path": "midi/filmmusik/bergkoenig.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 116,
            "tracks": [
                {"name": "Cello (Melodie)", "instrument": "cello", "notes": bk_a + bk_b + bk_a + bk_coda},
                {"name": "Violine (Steigerung)", "instrument": "violin", "notes": [(None, 16)] + tr(bk_b, 12) + tr(bk_a, 12) + tr(bk_coda, 12)},
                {"name": "Bass (Pizzicato-Marsch)", "instrument": "bass", "notes": bk_bass_16 * 4},
            ],
        },
        {
            "category": "Filmmusik", "name": "Dies Irae (Trailer-Motiv · Public Domain)",
            "path": "midi/filmmusik/dies_irae.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 80,
            "tracks": [
                {"name": "Cello (Motiv)", "instrument": "cello", "notes": di_a + di_b + di_a},
                {"name": "Chor (Trauerchor)", "instrument": "choir", "notes": di_ca + di_cb + di_ca},
                {"name": "Orgel (Kathedrale)", "instrument": "organ", "notes": di_org * 3},
                {"name": "Bass (Trailer-Hits)", "instrument": "bass", "notes": di_bas * 3},
            ],
        },
        {
            "category": "Filmmusik", "name": "Mars, der Kriegsbringer (Holst · Die Planeten)",
            "path": "midi/filmmusik/holst_mars.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 138,
            "tracks": [
                {"name": "Cello (5/4 Ostinato)", "instrument": "cello", "notes": mars_a + mars_b + mars_a},
                {"name": "Orgel (Blechbläser)", "instrument": "organ", "notes": mars_oa + mars_ob + mars_oa},
                {"name": "Bass (Timpani 5/4)", "instrument": "bass", "notes": mars_ba * 3},
            ],
        },
        {
            "category": "Filmmusik", "name": "Walkürenritt (Richard Wagner · Public Domain)",
            "path": "midi/filmmusik/walkuerenritt.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 126,
            "tracks": [
                {"name": "Cello (Thema)", "instrument": "cello", "notes": walk_a + tr(walk_a, 2) + walk_c},
                {"name": "Violine (Sturm)", "instrument": "violin", "notes": walk_va + tr(walk_va, 2) + tr(walk_c, 12)},
                {"name": "Bass (Galopp)", "instrument": "bass", "notes": walk_ba + tr(walk_ba, 2) + walk_bc},
            ],
        },
        {
            "category": "Filmmusik", "name": "Nimrod (Elgar · Enigma-Variationen)",
            "path": "midi/filmmusik/elgar_nimrod.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 54,
            "tracks": [
                {"name": "Cello (Adagio)", "instrument": "cello", "notes": nim_a + nim_b + nim_a},
                {"name": "Chor (Streicher-Satz)", "instrument": "choir", "notes": nim_ca + nim_cb + nim_ca},
                {"name": "Bass (Fundament)", "instrument": "bass", "notes": nim_ba + nim_bb + nim_ba},
            ],
        },
        {
            "category": "Filmmusik", "name": "7. Sinfonie · Allegretto (Beethoven)",
            "path": "midi/filmmusik/beethoven_7_allegretto.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 72,
            "tracks": [
                {"name": "Cello (Thema)", "instrument": "cello", "notes": b7_a + b7_b + b7_c},
                {"name": "Violine (Gegenstimme)", "instrument": "violin", "notes": b7_va + b7_vb + b7_vc},
                {"name": "Bass (Marsch-Puls)", "instrument": "bass", "notes": b7_ba + b7_bb + b7_bc},
            ],
        },
        {
            "category": "Filmmusik", "name": "Clair de Lune (Claude Debussy)",
            "path": "midi/filmmusik/clair_de_lune.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 58,
            "tracks": [
                {"name": "Cello (Melodie)", "instrument": "cello", "notes": cdl_a + cdl_b + cdl_a[:-2] + [(50, 3.5)]},
                {"name": "Klavier (Mondlicht-Arp)", "instrument": "piano", "notes": cdl_pa * 3},
                {"name": "Chor (Klangschleier)", "instrument": "choir", "notes": cdl_ca + cdl_ca + cdl_cc},
            ],
        },
        {
            "category": "Filmmusik", "name": "Gymnopédie Nr. 1 (Erik Satie)",
            "path": "midi/filmmusik/gymnopedie_1.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 76,
            "tracks": [
                {"name": "Cello (Melodie)", "instrument": "cello", "notes": gym_a + gym_b},
                {"name": "Klavier (3/4 Pendelakkorde)", "instrument": "piano", "notes": gym_p + gym_p},
                {"name": "Bass (Tiefe Pendel)", "instrument": "bass", "notes": gym_b24 + gym_b24},
            ],
        },
        {
            "category": "Filmmusik", "name": "Lacrimosa (Mozart · Requiem)",
            "path": "midi/filmmusik/mozart_lacrimosa.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 60,
            "tracks": [
                {"name": "Cello (Klagegesang)", "instrument": "cello", "notes": lac_a + lac_b + lac_c},
                {"name": "Chor (Requiem-Satz)", "instrument": "choir", "notes": lac_ca + tr(lac_ca, 5) + lac_cc},
                {"name": "Bass (Seufzer-Begleitung)", "instrument": "bass", "notes": lac_ba * 2 + lac_bc},
            ],
        },
        {
            "category": "Filmmusik", "name": "Cavalleria Rusticana · Intermezzo (Mascagni)",
            "path": "midi/filmmusik/cavalleria_intermezzo.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 64,
            "tracks": [
                {"name": "Cello (Cantabile)", "instrument": "cello", "notes": cav_a + cav_b + cav_a},
                {"name": "Violine (Duett)", "instrument": "violin", "notes": cav_va + cav_vb + cav_va},
                {"name": "Orgel (Kirchenorgel)", "instrument": "organ", "notes": cav_o * 3},
            ],
        },
    ]

def build_group_3():
    # 22. Gladiatoren (16 -> 64 beats, 4.0x)
    gl_a = [
        (52, 0.5), (51, 0.5), (50, 0.5), (49, 0.5), (48, 1), (47, 0.5), (46, 0.5),
        (45, 1), (43, 0.5), (42, 0.5), (43, 1), (48, 1),
        (52, 0.5), (51, 0.5), (50, 0.5), (49, 0.5), (48, 1), (45, 0.5), (43, 0.5),
        (48, 1.5), (None, 0.5), (52, 0.5), (55, 0.5), (48, 1),
    ]
    gl_b = [
        (53, 1), (55, 1), (57, 1), (53, 1), (52, 1), (55, 1), (48, 1.5), (None, 0.5),
        (50, 1), (52, 1), (53, 1), (50, 1), (55, 1), (53, 0.5), (52, 0.5), (50, 1.5), (None, 0.5),
    ]
    gl_ba = [(36, 1), (43, 1), (36, 1), (43, 1), (41, 1), (36, 1), (43, 1), (36, 1), (36, 1), (43, 1), (36, 1), (41, 1), (36, 1), (43, 1), (36, 2)]
    gl_bb = [(41, 1), (36, 1), (41, 1), (36, 1), (36, 1), (43, 1), (36, 2), (38, 1), (45, 1), (43, 1), (38, 1), (43, 1), (38, 1), (43, 2)]

    # 23 & 33. Can-Can (16 -> 48 beats, 3.0x)
    cc_a = [
        (50, 1), (50, 1), (52, 0.5), (55, 0.5), (54, 0.5), (52, 0.5),
        (57, 1), (57, 1), (57, 0.5), (59, 0.5), (54, 0.5), (55, 0.5),
        (52, 1), (52, 1), (52, 0.5), (55, 0.5), (54, 0.5), (52, 0.5),
        (50, 0.5), (57, 0.5), (55, 0.5), (54, 0.5), (50, 2),
    ]
    cc_b = [
        (57, 0.5), (55, 0.5), (54, 0.5), (52, 0.5), (50, 1), (50, 1),
        (55, 0.5), (54, 0.5), (52, 0.5), (50, 0.5), (57, 1), (57, 1),
        (59, 0.5), (57, 0.5), (55, 0.5), (54, 0.5), (52, 1), (55, 1),
        (54, 1), (57, 1), (50, 1.5), (None, 0.5),
    ]
    cc_ba = [(38, 1), (45, 1), (38, 1), (43, 1), (45, 1), (38, 1), (45, 1), (43, 1), (40, 1), (45, 1), (38, 1), (45, 1), (38, 1), (45, 1), (38, 2)]
    cc_bb = [(38, 1), (45, 1), (38, 1), (45, 1), (40, 1), (47, 1), (45, 1), (38, 1), (43, 1), (38, 1), (40, 1), (45, 1), (45, 1), (43, 1), (38, 2)]

    # 24. Wilhelm Tell (16 -> 48 beats, 3.0x)
    wt_a = [
        (43, 0.5), (43, 0.5), (43, 1), (43, 0.5), (43, 0.5), (43, 1),
        (43, 0.5), (43, 0.5), (48, 1), (50, 1), (52, 1),
        (43, 0.5), (43, 0.5), (43, 1), (48, 0.5), (50, 0.5), (52, 1),
        (55, 0.5), (52, 0.5), (50, 1), (48, 1.5), (None, 0.5),
    ]
    wt_b = [
        (52, 0.5), (52, 0.5), (52, 1), (52, 0.5), (52, 0.5), (52, 1),
        (52, 0.5), (52, 0.5), (57, 1), (55, 1), (52, 1),
        (50, 0.5), (50, 0.5), (50, 1), (55, 0.5), (53, 0.5), (52, 1),
        (50, 1), (47, 1), (48, 1.5), (None, 0.5),
    ]
    wt_va = [(None, 4), (55, 0.5), (55, 0.5), (60, 1), (62, 1), (64, 1), (55, 0.5), (55, 0.5), (55, 1), (60, 0.5), (62, 0.5), (64, 1), (67, 0.5), (64, 0.5), (62, 1), (60, 1.5), (None, 0.5)]
    wt_ba = [(36, 0.5), (None, 0.5), (36, 1), (36, 0.5), (None, 0.5), (36, 1), (36, 1), (40, 1), (43, 1), (36, 1), (43, 1), (36, 1), (40, 1), (43, 1), (43, 1), (43, 1), (36, 1.5), (None, 0.5)]
    wt_bb = [(40, 1), (47, 1), (40, 1), (47, 1), (45, 1), (40, 1), (36, 2), (43, 1), (38, 1), (43, 1), (36, 1), (43, 1), (38, 1), (36, 1.5), (None, 0.5)]

    # 25. Trauermarsch (12 -> 48 beats, 4.0x)
    tm_a = [(45, 1), (45, 1.5), (45, 0.5), (45, 1), (48, 1.5), (47, 0.5), (47, 0.5), (45, 0.5), (45, 0.5), (44, 0.5), (45, 2), (None, 2)]
    tm_b = [(52, 1.5), (55, 0.5), (55, 1), (53, 1), (52, 1.5), (50, 0.5), (48, 2), (50, 1), (47, 1), (45, 2)]
    tm_oa = [(52, 2), (53, 1), (52, 1), (52, 2), (50, 1), (52, 1), (52, 2), (None, 2)]
    tm_ob = [(55, 2), (55, 1), (53, 1), (52, 2), (50, 2), (48, 2), (None, 2)]
    tm_ba = [(33, 2), (38, 1), (33, 1), (33, 2), (40, 2), (33, 2), (None, 2)]
    tm_bb = [(36, 2), (43, 2), (36, 2), (41, 2), (36, 2), (33, 2)]

    # 26. Korobeiniki (16 -> 64 beats, 4.0x: vollständiges A-A-B-A)
    kr_a = [
        (52, 1), (47, 0.5), (48, 0.5), (50, 1), (48, 0.5), (47, 0.5),
        (45, 1), (45, 0.5), (48, 0.5), (52, 1), (50, 0.5), (48, 0.5),
        (47, 1.5), (48, 0.5), (50, 1), (52, 1),
        (48, 1), (45, 1), (45, 1.5), (None, 0.5),
    ]
    kr_b = [(52, 2), (48, 2), (50, 2), (47, 2), (48, 2), (45, 2), (44, 2), (47, 1.5), (None, 0.5)]
    kr_ga = (
        arp(52, 56, 59, 4) + arp(45, 52, 57, 4)
        + arp(47, 52, 56, 2) + arp(50, 55, 59, 2)
        + arp(48, 52, 57, 2) + [(45, 1.5), (None, 0.5)]
    )
    kr_gb = arp(52, 56, 59, 2) + arp(48, 52, 57, 2) + arp(50, 55, 59, 2) + arp(47, 52, 56, 2) + arp(48, 52, 57, 2) + arp(45, 52, 57, 2) + arp(44, 47, 52, 2) + [(47, 1.5), (None, 0.5)]
    kr_ba = [(40, 1), (47, 1), (40, 1), (47, 1), (33, 1), (40, 1), (33, 1), (40, 1), (40, 1), (47, 1), (43, 1), (47, 1), (33, 1), (40, 1), (33, 1.5), (None, 0.5)]
    kr_bb = [(40, 2), (33, 2), (43, 2), (40, 2), (33, 2), (33, 2), (40, 2), (40, 1.5), (None, 0.5)]

    # 27. Tanz der Zuckerfee (16 -> 48 beats, 3.0x)
    zf_a = [
        (55, 0.5), (52, 0.5), (55, 1), (54, 1), (51, 1),
        (52, 1), (None, 1), (50, 0.5), (50, 0.5), (50, 1),
        (49, 0.5), (49, 0.5), (49, 1), (48, 0.5), (48, 0.5), (48, 1),
        (47, 0.5), (52, 0.5), (48, 0.5), (52, 0.5), (47, 1.5), (None, 0.5),
    ]
    zf_b = [
        (59, 0.5), (57, 0.5), (55, 0.5), (54, 0.5), (52, 1), (55, 1),
        (57, 0.5), (55, 0.5), (54, 0.5), (52, 0.5), (50, 1.5), (None, 0.5),
        (55, 0.5), (54, 0.5), (52, 0.5), (51, 0.5), (48, 0.5), (47, 0.5), (45, 0.5), (47, 0.5),
        (48, 1), (51, 1), (52, 1.5), (None, 0.5),
    ]
    zf_pa = [
        (40, 0.5), (None, 0.5), (47, 0.5), (None, 0.5), (47, 0.5), (None, 0.5), (45, 0.5), (None, 0.5),
        (40, 0.5), (None, 0.5), (47, 0.5), (None, 0.5), (43, 0.5), (None, 0.5), (43, 0.5), (None, 0.5),
        (42, 0.5), (None, 0.5), (42, 0.5), (None, 0.5), (41, 0.5), (None, 0.5), (41, 0.5), (None, 0.5),
        (40, 0.5), (None, 0.5), (47, 0.5), (None, 0.5), (40, 1.5), (None, 0.5),
    ]
    zf_va = [(None, 4), (64, 1), (None, 1), (62, 1), (None, 1), (61, 1), (None, 1), (60, 1), (None, 1), (59, 2), (59, 1.5), (None, 0.5)]
    zf_vb = [(67, 1), (None, 1), (64, 1), (None, 1), (66, 1), (None, 1), (62, 1), (None, 1), (64, 1), (None, 1), (60, 1), (None, 1), (59, 2), (64, 1.5), (None, 0.5)]

    # 28. Toreador-Marsch (16 -> 48 beats, 3.0x)
    tr_a = [(55, 1.5), (57, 0.5), (53, 1), (55, 1), (55, 1.5), (55, 0.5), (57, 0.5), (58, 0.5), (55, 1), (57, 1.5), (53, 0.5), (50, 1), (55, 1), (52, 2), (48, 2)]
    tr_b = [(60, 1.5), (59, 0.5), (57, 1), (55, 1), (53, 1.5), (52, 0.5), (50, 1), (55, 1), (52, 1.5), (53, 0.5), (55, 1), (57, 1), (55, 2), (None, 2)]
    tr_va = [(60, 1.5), (62, 0.5), (58, 1), (60, 1), (60, 1.5), (60, 0.5), (62, 0.5), (64, 0.5), (60, 1), (62, 1.5), (58, 0.5), (55, 1), (60, 1), (57, 2), (55, 2)]
    tr_vb = [(64, 1.5), (62, 0.5), (60, 1), (59, 1), (57, 1.5), (55, 0.5), (53, 1), (59, 1), (55, 1.5), (57, 0.5), (59, 1), (60, 1), (59, 2), (None, 2)]
    tr_ba = [(36, 1), (43, 1), (36, 1), (43, 1), (36, 1), (43, 1), (36, 1), (43, 1), (38, 1), (43, 1), (38, 1), (43, 1), (36, 2), (36, 2)]
    tr_bb = [(36, 1), (40, 1), (43, 1), (36, 1), (41, 1), (38, 1), (43, 1), (38, 1), (36, 1), (41, 1), (43, 1), (36, 1), (43, 2), (None, 2)]

    # 29. Mondscheinsonate (18 -> 54 beats, 3.0x)
    def trip(a, b, c, reps=2):
        return [(a, 0.5), (b, 0.5), (c, 0.5)] * reps

    ms_p1 = trip(44, 49, 52, 4) + trip(45, 49, 52, 1) + trip(45, 50, 54, 1) + trip(44, 49, 52, 2) + trip(44, 49, 52, 1) + [(44, 0.5), (56, 0.5), (56, 0.5), (56, 2.5), (None, 0.5)]
    ms_p2 = trip(44, 51, 56, 2) + trip(45, 52, 57, 2) + trip(45, 50, 54, 2) + trip(44, 51, 54, 2) + trip(44, 49, 52, 2) + trip(42, 49, 51, 2)
    ms_p3 = trip(44, 49, 52, 2) + trip(44, 50, 56, 2) + trip(45, 49, 52, 2) + trip(44, 48, 54, 2) + trip(44, 49, 52, 2) + [(37, 3.0)]
    ms_c1 = [(None, 9.0), (56, 1.5), (None, 1.5), (56, 1.5), (56, 0.5), (56, 3.0), (None, 1.0)]
    ms_c2 = [(56, 2.5), (57, 0.5), (57, 2.5), (54, 0.5), (54, 2.5), (56, 0.5), (54, 2.5), (52, 0.5), (52, 2.5), (51, 0.5), (51, 2.5), (None, 0.5)]
    ms_c3 = [(52, 2.5), (56, 0.5), (56, 2.5), (57, 0.5), (54, 2.5), (52, 0.5), (51, 2.5), (52, 0.5), (49, 3.0), (49, 3.0)]
    ms_b1 = [(37, 6), (35, 3), (33, 1.5), (30, 1.5), (37, 3), (37, 3)]
    ms_b2 = [(40, 3), (45, 3), (38, 3), (32, 3), (37, 3), (42, 3)]
    ms_b3 = [(37, 3), (35, 3), (33, 3), (32, 3), (37, 6)]

    # 30. Kahler Berg (12 -> 48 beats, 4.0x)
    kb_a = [(38, 1), (41, 1), (40, 1), (38, 1), (45, 2), (46, 1), (45, 1), (43, 1.5), (41, 0.5), (40, 0.5), (38, 1.0), (None, 0.5)]
    kb_b = [(50, 1), (53, 1), (52, 1), (50, 1), (57, 2), (58, 1), (57, 1), (55, 1.5), (53, 0.5), (52, 0.5), (50, 1.0), (None, 0.5)]
    kb_c = [(46, 1), (45, 1), (43, 1), (41, 1), (40, 1.5), (41, 0.5), (43, 1), (45, 1), (46, 1.5), (45, 0.5), (43, 1), (41, 1)]
    kb_oa = [(50, 4), (57, 2), (58, 2), (55, 2), (50, 1.5), (None, 0.5)]
    kb_oc = [(46, 4), (52, 4), (58, 2), (57, 2)]
    kb_ba = [(38, 0.5), (38, 0.5), (38, 1), (38, 2), (45, 2), (46, 1), (45, 1), (43, 2), (38, 1.5), (None, 0.5)]
    kb_bc = [(34, 2), (46, 2), (40, 2), (45, 2), (34, 2), (41, 2)]

    # 31. Toccata dm (16 -> 48 beats, 3.0x)
    toc_a = [(57, 0.5), (55, 0.5), (57, 2), (55, 0.5), (53, 0.5), (52, 0.5), (50, 0.5), (49, 1), (50, 1.5), (None, 0.5), (45, 0.5), (43, 0.5), (45, 1.5), (40, 0.5), (41, 0.5), (37, 0.5), (38, 3.0), (None, 1.0)]
    toc_b = [
        (58, 0.5), (57, 0.5), (55, 0.5), (53, 0.5), (52, 0.5), (50, 0.5), (49, 0.5), (46, 0.5),
        (45, 0.5), (43, 0.5), (41, 0.5), (40, 0.5), (38, 2.0),
        (57, 0.5), (55, 0.5), (53, 0.5), (52, 0.5), (50, 0.5), (49, 0.5), (50, 1.0), (53, 1.0), (57, 2.5), (None, 0.5),
    ]
    toc_c = [(57, 0.5), (55, 0.5), (57, 1.5), (53, 0.5), (52, 0.5), (50, 0.5), (49, 1.5), (45, 0.5), (50, 1.5), (53, 0.5), (57, 1.5), (55, 0.5), (53, 1), (52, 1), (50, 4)]
    toc_pa = [(None, 6.0), (38, 1.5), (None, 0.5), (None, 3.5), (33, 0.5), (38, 3.0), (None, 1.0)]
    toc_pb = [(38, 4), (38, 2), (33, 2), (38, 4), (33, 2), (38, 2)]
    toc_pc = [(38, 4), (33, 4), (34, 2), (33, 2), (38, 4)]

    # 32. Csikós Post (16 -> 64 beats, 4.0x)
    cs_a = [
        (55, 0.5), (52, 0.5), (55, 0.5), (52, 0.5), (55, 0.5), (52, 0.5), (48, 1),
        (57, 0.5), (55, 0.5), (53, 0.5), (52, 0.5), (50, 1.5), (None, 0.5),
        (53, 0.5), (50, 0.5), (53, 0.5), (50, 0.5), (53, 0.5), (50, 0.5), (47, 1),
        (55, 0.5), (53, 0.5), (52, 0.5), (50, 0.5), (48, 1.5), (None, 0.5),
    ]
    cs_b = [
        (53, 0.5), (57, 0.5), (60, 0.5), (57, 0.5), (53, 0.5), (57, 0.5), (60, 1),
        (55, 0.5), (53, 0.5), (52, 0.5), (50, 0.5), (52, 1.5), (None, 0.5),
        (53, 0.5), (57, 0.5), (60, 0.5), (57, 0.5), (55, 0.5), (53, 0.5), (52, 1),
        (50, 0.5), (52, 0.5), (53, 0.5), (55, 0.5), (52, 1.5), (None, 0.5),
    ]
    cs_ba = [(36, 1), (43, 1), (36, 1), (43, 1), (41, 1), (36, 1), (43, 1.5), (None, 0.5), (43, 1), (38, 1), (43, 1), (38, 1), (43, 1), (38, 1), (36, 1.5), (None, 0.5)]
    cs_bb = [(41, 1), (36, 1), (41, 1), (36, 1), (36, 1), (43, 1), (36, 1.5), (None, 0.5), (41, 1), (36, 1), (43, 1), (38, 1), (43, 1), (38, 1), (36, 1.5), (None, 0.5)]

    return [
        {
            "category": "Memes", "name": "Einzug der Gladiatoren (Clown-Meme · Public Domain)",
            "path": "midi/memes/gladiatoren_meme.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 132,
            "tracks": [
                {"name": "Cello (Melodie)", "instrument": "cello", "notes": gl_a + gl_a + gl_b + gl_a},
                {"name": "Violine (Zirkus-Spitze)", "instrument": "violin", "notes": tr(gl_a, 12) * 2 + tr(gl_b, 12) + tr(gl_a, 12)},
                {"name": "Bass (Zirkus-Marsch)", "instrument": "bass", "notes": gl_ba * 2 + gl_bb + gl_ba},
            ],
        },
        {
            "category": "Memes", "name": "Can-Can Hektik-Meme (Offenbach · Public Domain)",
            "path": "midi/memes/cancan_meme.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 138,
            "tracks": [
                {"name": "Cello (Melodie)", "instrument": "cello", "notes": cc_a + cc_b + cc_a},
                {"name": "Violine (Hektik-Oberstimme)", "instrument": "violin", "notes": tr(cc_a, 12) + tr(cc_b, 12) + tr(cc_a, 12)},
                {"name": "Bass (Galopp-Begleitung)", "instrument": "bass", "notes": cc_ba + cc_bb + cc_ba},
            ],
        },
        {
            "category": "Memes", "name": "Wilhelm Tell Galopp-Meme (Rossini · Public Domain)",
            "path": "midi/memes/wilhelm_tell_meme.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 144,
            "tracks": [
                {"name": "Cello (Galopp)", "instrument": "cello", "notes": wt_a + wt_b + wt_a},
                {"name": "Violine (Fanfare)", "instrument": "violin", "notes": wt_va + tr(wt_b, 12) + wt_va},
                {"name": "Bass (Kavallerie)", "instrument": "bass", "notes": wt_ba + wt_bb + wt_ba},
            ],
        },
        {
            "category": "Memes", "name": "Trauermarsch Fail-Meme (Chopin · Public Domain)",
            "path": "midi/memes/trauermarsch_meme.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 68,
            "tracks": [
                {"name": "Cello (Thema)", "instrument": "cello", "notes": tm_a + tm_a + tm_b + tm_a},
                {"name": "Orgel (Moll-Akkorde)", "instrument": "organ", "notes": tm_oa * 2 + tm_ob + tm_oa},
                {"name": "Bass (Trauerschlag)", "instrument": "bass", "notes": tm_ba * 2 + tm_bb + tm_ba},
            ],
        },
        {
            "category": "Game-Musik", "name": "Korobeiniki (Traditionell · Russisches Volkslied)",
            "path": "midi/game/korobeiniki.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 132,
            "tracks": [
                {"name": "Cello (Lead-Melodie)", "instrument": "cello", "notes": kr_a + kr_a + kr_b + kr_a},
                {"name": "Gitarre (Balalaika-Arp)", "instrument": "guitar", "notes": kr_ga + kr_ga + kr_gb + kr_ga},
                {"name": "Bass (Oom-Pah)", "instrument": "bass", "notes": kr_ba + kr_ba + kr_bb + kr_ba},
            ],
        },
        {
            "category": "Game-Musik", "name": "Tanz der Zuckerfee (Tschaikowski)",
            "path": "midi/game/zuckerfee.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 104,
            "tracks": [
                {"name": "Marimba (Celesta)", "instrument": "marimba", "notes": zf_a + zf_b + zf_a},
                {"name": "Cello (Pizzicato)", "instrument": "cello", "notes": zf_pa * 3},
                {"name": "Violine (Glitzern)", "instrument": "violin", "notes": zf_va + zf_vb + zf_va},
            ],
        },
        {
            "category": "Game-Musik", "name": "Toreador-Marsch (Carmen · Bizet)",
            "path": "midi/game/toreador.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 116,
            "tracks": [
                {"name": "Cello (Marsch-Thema)", "instrument": "cello", "notes": tr_a + tr_b + tr_a},
                {"name": "Violine (Bläser-Antwort)", "instrument": "violin", "notes": tr_va + tr_vb + tr_va},
                {"name": "Bass (Marsch-Bass)", "instrument": "bass", "notes": tr_ba + tr_bb + tr_ba},
            ],
        },
        {
            "category": "Game-Musik", "name": "Mondscheinsonate (1. Satz · Beethoven)",
            "path": "midi/game/mondscheinsonate.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 60,
            "tracks": [
                {"name": "Klavier (Arpeggio)", "instrument": "piano", "notes": ms_p1 + ms_p2 + ms_p3},
                {"name": "Cello (Melodie)", "instrument": "cello", "notes": ms_c1 + ms_c2 + ms_c3},
                {"name": "Bass (Oktav-Pedal)", "instrument": "bass", "notes": ms_b1 + ms_b2 + ms_b3},
            ],
        },
        {
            "category": "Game-Musik", "name": "Eine Nacht auf dem kahlen Berge (Mussorgski)",
            "path": "midi/game/kahler_berg.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 124,
            "tracks": [
                {"name": "Cello (Schrecken)", "instrument": "cello", "notes": kb_a + kb_b + kb_c + kb_a},
                {"name": "Orgel (Dämonen-Akkord)", "instrument": "organ", "notes": kb_oa + kb_oa + kb_oc + kb_oa},
                {"name": "Bass (Donner)", "instrument": "bass", "notes": kb_ba + tr(kb_ba, 12) + kb_bc + kb_ba},
            ],
        },
        {
            "category": "Game-Musik", "name": "Toccata und Fuge in d-Moll (J. S. Bach)",
            "path": "midi/game/toccata_dm.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 76,
            "tracks": [
                {"name": "Orgel (Toccata)", "instrument": "organ", "notes": toc_a + toc_b + toc_c},
                {"name": "Bass (Orgel-Pedal)", "instrument": "bass", "notes": toc_pa + toc_pb + toc_pc},
            ],
        },
        {
            "category": "Game-Musik", "name": "Csikós Post (Hermann Necke)",
            "path": "midi/game/csikos_post.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 140,
            "tracks": [
                {"name": "Cello (Galopp)", "instrument": "cello", "notes": cs_a + cs_a + cs_b + cs_a},
                {"name": "Violine (Oberstimme)", "instrument": "violin", "notes": tr(cs_a, 12) * 2 + tr(cs_b, 12) + tr(cs_a, 12)},
                {"name": "Bass (Polka-Bass)", "instrument": "bass", "notes": cs_ba * 2 + cs_bb + cs_ba},
            ],
        },
        {
            "category": "Game-Musik", "name": "Can-Can (Orpheus in der Unterwelt · Offenbach)",
            "path": "midi/game/cancan.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 138,
            "tracks": [
                {"name": "Cello (Melodie)", "instrument": "cello", "notes": cc_a + cc_b + cc_a},
                {"name": "Marimba (Xylophon-Glanz)", "instrument": "marimba", "notes": tr(cc_a, 12) + tr(cc_b, 12) + tr(cc_a, 12)},
                {"name": "Bass (Galopp-Bass)", "instrument": "bass", "notes": cc_ba + cc_bb + cc_ba},
            ],
        },
    ]

def build_group_4():
    # 34. Bach Cello-Suite Nr. 1 Präludium (16 -> 48 beats, 3.0x: komplette Takte 1-12 bis G-Kadenz)
    def suite_bar(root, a, b, c):
        return [(root, 0.5), (a, 0.5), (b, 0.5), (c, 0.5), (b, 0.5), (a, 0.5), (b, 0.5), (a, 0.5)]

    bwv_a = suite_bar(43, 50, 59, 57) + suite_bar(43, 50, 59, 57) + suite_bar(43, 52, 60, 59) + suite_bar(43, 54, 60, 59)
    bwv_b = suite_bar(43, 50, 59, 57) + suite_bar(43, 52, 57, 55) + suite_bar(43, 54, 57, 55) + suite_bar(43, 50, 59, 57)
    bwv_c = suite_bar(40, 52, 60, 59) + suite_bar(42, 54, 60, 59) + suite_bar(43, 50, 59, 57) + [(43, 0.5), (50, 0.5), (55, 0.5), (59, 0.5), (43, 2.0)]

    # 35. Menuett in G (24 -> 72 beats, 3.0x: Teil 1 + Teil 2 + Da Capo bis G)
    men_a = [
        (50, 1), (43, 0.5), (45, 0.5), (47, 0.5), (48, 0.5), (50, 1), (43, 1), (43, 1),
        (52, 1), (48, 0.5), (50, 0.5), (52, 0.5), (54, 0.5), (55, 1), (43, 1), (43, 1),
        (48, 1), (50, 0.5), (48, 0.5), (47, 0.5), (45, 0.5), (47, 1), (48, 0.5), (47, 0.5),
        (45, 0.5), (43, 0.5), (42, 1), (43, 0.5), (45, 0.5), (47, 0.5), (43, 0.5), (45, 2), (None, 1),
    ]
    men_a_dc = men_a[:-7] + [(42, 1), (43, 0.5), (45, 0.5), (47, 1), (43, 3)]
    men_b = [
        (59, 1), (55, 0.5), (57, 0.5), (59, 0.5), (55, 0.5), (57, 1), (50, 0.5), (52, 0.5), (54, 0.5), (50, 0.5),
        (55, 1), (52, 0.5), (54, 0.5), (55, 0.5), (50, 0.5), (54, 1), (50, 1), (45, 1),
        (47, 0.5), (50, 0.5), (52, 0.5), (54, 0.5), (55, 1), (50, 1), (48, 1), (47, 1),
        (45, 1), (43, 1), (42, 1), (43, 3),
    ]
    men_pa = [(59, 2), (57, 1), (59, 3), (60, 2), (57, 1), (59, 3), (60, 3), (59, 3), (57, 2), (55, 1), (54, 2), (None, 1)]
    men_pa_dc = men_pa[:-2] + [(54, 1), (55, 2)]
    men_pb = [(62, 3), (61, 3), (59, 3), (57, 3), (59, 2), (60, 1), (59, 3), (57, 2), (54, 1), (55, 3)]
    men_ba = [(43, 2), (42, 1), (43, 3), (48, 2), (50, 1), (43, 3), (48, 3), (43, 3), (45, 2), (47, 1), (38, 2), (None, 1)]
    men_ba_dc = men_ba[:-2] + [(38, 1), (43, 2)]
    men_bb = [(43, 3), (42, 3), (40, 3), (38, 3), (43, 2), (48, 1), (43, 3), (38, 3), (43, 3)]

    # 36. Der Schwan (20 -> 40 beats, 2.0x: vollständiger Satzbogen bis G)
    sw_a = [(55, 2), (54, 1), (47, 1), (52, 1), (50, 1), (43, 2), (48, 1), (47, 0.5), (45, 0.5), (47, 1), (43, 1), (40, 2), (43, 1), (45, 1), (47, 1), (48, 1), (50, 2)]
    sw_b = [(55, 2), (54, 1), (47, 1), (52, 1), (50, 1), (47, 2), (50, 1), (52, 0.5), (55, 0.5), (57, 1), (55, 1), (52, 1.5), (50, 0.5), (48, 1), (47, 1), (45, 1), (43, 3)]
    sw_pa = [
        (43, 0.5), (47, 0.5), (50, 0.5), (55, 0.5), (50, 0.5), (47, 0.5), (54, 0.5), (50, 0.5),
        (40, 0.5), (43, 0.5), (47, 0.5), (52, 0.5), (43, 0.5), (47, 0.5), (50, 0.5), (47, 0.5),
        (48, 0.5), (52, 0.5), (55, 0.5), (52, 0.5), (43, 0.5), (47, 0.5), (50, 0.5), (47, 0.5),
        (40, 0.5), (43, 0.5), (47, 0.5), (52, 0.5), (45, 0.5), (48, 0.5), (52, 0.5), (48, 0.5),
        (43, 0.5), (47, 0.5), (50, 0.5), (55, 0.5), (50, 2),
    ]
    sw_pb = sw_pa[:-1] + [(43, 2)]

    # 37. Largo Neue Welt (32 -> 64 beats, 2.0x: A + B + Da Capo bis C)
    lg_a1 = [(52, 1.5), (55, 0.5), (55, 2), (52, 1.5), (50, 0.5), (48, 2), (50, 1), (52, 1), (55, 1), (52, 1), (50, 3), (None, 1)]
    lg_a2 = [(52, 1.5), (55, 0.5), (55, 2), (52, 1.5), (50, 0.5), (48, 2), (50, 1), (52, 1), (50, 1.5), (48, 0.5), (48, 3), (None, 1)]
    lg_b = [(57, 1.5), (55, 0.5), (52, 2), (50, 1.5), (52, 0.5), (55, 2), (57, 1.5), (55, 0.5), (52, 1), (50, 1), (48, 3), (None, 1)]
    lg_ca1 = [(55, 4), (55, 2), (52, 2), (55, 4), (55, 3), (None, 1)]
    lg_ca2 = [(55, 4), (55, 2), (52, 2), (53, 2), (55, 2), (52, 3), (None, 1)]
    lg_cb = [(60, 4), (59, 4), (60, 2), (55, 2), (52, 3), (None, 1)]
    lg_ba1 = [(36, 4), (40, 2), (36, 2), (43, 4), (43, 3), (None, 1)]
    lg_ba2 = [(36, 4), (40, 2), (36, 2), (41, 2), (43, 2), (36, 3), (None, 1)]
    lg_bb = [(45, 4), (43, 4), (41, 2), (43, 2), (36, 3), (None, 1)]

    # 38. Barcarolle (18 -> 54 beats, 3.0x: A + B + Da Capo)
    bc_a = [(54, 1.5), (54, 0.5), (54, 1), (52, 1), (50, 1), (52, 1), (54, 1.5), (54, 0.5), (54, 1), (52, 1), (50, 1), (45, 1), (55, 1.5), (54, 0.5), (52, 1), (54, 1), (52, 1), (50, 1)]
    bc_b = [(55, 1.5), (54, 0.5), (52, 1), (55, 1.5), (54, 0.5), (52, 1), (54, 1.5), (52, 0.5), (50, 1), (49, 1), (47, 1), (45, 1), (50, 1.5), (52, 0.5), (54, 1), (52, 1), (49, 1), (50, 1)]
    bc_va = [(57, 1.5), (57, 0.5), (57, 1), (55, 1), (54, 1), (55, 1), (57, 1.5), (57, 0.5), (57, 1), (55, 1), (54, 1), (50, 1), (59, 1.5), (57, 0.5), (55, 1), (57, 1), (55, 1), (54, 1)]
    bc_vb = [(59, 1.5), (57, 0.5), (55, 1), (59, 1.5), (57, 0.5), (55, 1), (57, 1.5), (55, 0.5), (54, 1), (52, 1), (50, 1), (49, 1), (54, 1.5), (55, 0.5), (57, 1), (55, 1), (52, 1), (54, 1)]
    bc_p = [(38, 1), (50, 1), (54, 1), (38, 1), (50, 1), (54, 1), (38, 1), (50, 1), (54, 1), (38, 1), (49, 1), (52, 1), (43, 1), (55, 1), (45, 1), (55, 1), (38, 2)]

    # 39. Bourrée Wassermusik (16 -> 48 beats, 3.0x: A + B + Da Capo bis G)
    bo_a = [(47, 0.5), (48, 0.5), (50, 1), (55, 1), (50, 1), (47, 1), (48, 0.5), (50, 0.5), (52, 1), (50, 1), (48, 1), (47, 0.5), (48, 0.5), (50, 1), (47, 1), (45, 1), (43, 2), (None, 1)]
    bo_b = [(50, 0.5), (52, 0.5), (54, 1), (55, 1), (54, 1), (50, 1), (52, 0.5), (54, 0.5), (55, 1), (54, 1), (52, 1), (50, 0.5), (48, 0.5), (47, 1), (45, 1), (47, 1), (43, 2), (None, 1)]
    bo_va = [(None, 1), (59, 1), (62, 1), (59, 1), (55, 1), (60, 1), (64, 1), (62, 1), (60, 1), (59, 1), (62, 1), (59, 1), (57, 1), (55, 2), (None, 1)]
    bo_vb = [(None, 1), (62, 1), (67, 1), (66, 1), (62, 1), (64, 1), (67, 1), (66, 1), (64, 1), (62, 1), (59, 1), (57, 1), (59, 1), (55, 2), (None, 1)]
    bo_ba = [(None, 1), (43, 1), (35, 1), (43, 1), (47, 1), (48, 1), (40, 1), (47, 1), (48, 1), (43, 1), (35, 1), (43, 1), (38, 1), (43, 2), (None, 1)]
    bo_bb = [(None, 1), (38, 1), (43, 1), (42, 1), (38, 1), (40, 1), (43, 1), (42, 1), (40, 1), (38, 1), (43, 1), (38, 1), (43, 1), (43, 2), (None, 1)]

    # 40. Morgen kommt der Weihnachtsmann (16 -> 48 beats, 3.0x: vollständiges A-B-A mit Mittelteil)
    mk_a = [(48, 1), (48, 1), (55, 1), (55, 1), (57, 1), (57, 1), (55, 1.5), (None, 0.5), (53, 1), (53, 1), (52, 1), (52, 1), (50, 1), (50, 1), (48, 1.5), (None, 0.5)]
    mk_a_end = mk_a[:-2] + [(48, 2.0)]
    mk_b = [(55, 1), (55, 1), (53, 1), (53, 1), (52, 1), (52, 1), (50, 1.5), (None, 0.5), (55, 1), (55, 1), (53, 1), (53, 1), (52, 1), (52, 1), (50, 1.5), (None, 0.5)]
    mk_pa = [(52, 0.5), (55, 0.5)] * 4 + [(53, 0.5), (57, 0.5)] * 2 + [(52, 0.5), (55, 0.5), (52, 0.5), (None, 0.5)] + [(53, 0.5), (57, 0.5)] * 2 + [(52, 0.5), (55, 0.5)] * 2 + [(50, 0.5), (55, 0.5)] * 2 + [(52, 2.0)]
    mk_pb = [(55, 0.5), (59, 0.5)] * 2 + [(53, 0.5), (57, 0.5)] * 2 + [(52, 0.5), (55, 0.5)] * 2 + [(50, 0.5), (55, 0.5), (50, 0.5), (None, 0.5)] + [(55, 0.5), (59, 0.5)] * 2 + [(53, 0.5), (57, 0.5)] * 2 + [(52, 0.5), (55, 0.5)] * 2 + [(50, 1.5), (None, 0.5)]
    mk_ba = [(36, 2), (36, 2), (41, 2), (36, 1.5), (None, 0.5), (41, 2), (36, 2), (43, 2), (36, 2)]
    mk_bb = [(43, 2), (41, 2), (36, 2), (43, 1.5), (None, 0.5), (43, 2), (41, 2), (36, 2), (43, 1.5), (None, 0.5)]

    # 41. Bruder Jakob (32 -> 64 beats, 2.0x: vollständiger 3-stimmiger Kanon-Schluss)
    bj_p1 = [(48, 1), (50, 1), (52, 1), (48, 1)] * 2
    bj_p2 = [(52, 1), (53, 1), (55, 1.5), (None, 0.5)] * 2
    bj_p3 = [(55, 0.5), (57, 0.5), (55, 0.5), (53, 0.5), (52, 1), (48, 1)] * 2
    bj_p4 = [(48, 1), (43, 1), (48, 1.5), (None, 0.5), (48, 1), (43, 1), (48, 2)]
    bj_round = bj_p1 + bj_p2 + bj_p3 + bj_p4
    bj_v2 = [(None, 8)] + tr(bj_round, 12) + tr(bj_p1 + bj_p2 + [(48, 1), (43, 1), (48, 2)] + [(48, 4)], 12)
    bj_v3 = [(None, 16)] + tr(bj_round, -12) + tr(bj_p1 + [(48, 1), (43, 1), (48, 2)] + [(48, 4)], -12)

    return [
        {
            "category": "Klassik (Cello)", "name": "Präludium (Cello-Suite Nr. 1, BWV 1007 · Bach)",
            "path": "midi/klassik/cello_suite_1_praeludium.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 76,
            "tracks": [
                {"name": "Cello (Solo-Suite)", "instrument": "cello", "notes": bwv_a + bwv_b + bwv_c},
                {"name": "Bass (Orgelpunkt G)", "instrument": "bass", "notes": [(43, 4)] * 4 + [(40, 4), (45, 4), (38, 4), (43, 4)] + [(36, 4), (38, 4), (43, 4), (43, 4)]},
            ],
        },
        {
            "category": "Klassik (Cello)", "name": "Menuett in G (Anna Magdalena Bach / Petzold)",
            "path": "midi/klassik/menuett_g_dur.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 108,
            "tracks": [
                {"name": "Cello (Melodie)", "instrument": "cello", "notes": men_a + men_b + men_a_dc},
                {"name": "Klavier (Cembalo-Stil)", "instrument": "piano", "notes": men_pa + men_pb + men_pa_dc},
                {"name": "Bass (Basso Continuo)", "instrument": "bass", "notes": men_ba + men_bb + men_ba_dc},
            ],
        },
        {
            "category": "Klassik (Cello)", "name": "Der Schwan (Karneval der Tiere · Saint-Saëns)",
            "path": "midi/klassik/der_schwan.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 64,
            "tracks": [
                {"name": "Cello (Solo)", "instrument": "cello", "notes": sw_a + sw_b},
                {"name": "Klavier (Wellen-Arp)", "instrument": "piano", "notes": sw_pa + sw_pb},
            ],
        },
        {
            "category": "Klassik (Cello)", "name": "Largo (Aus der Neuen Welt · Dvořák)",
            "path": "midi/klassik/largo_neue_welt.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 68,
            "tracks": [
                {"name": "Cello (Melodie)", "instrument": "cello", "notes": lg_a1 + lg_a2 + lg_b + lg_a2},
                {"name": "Chor (Streicher-Choral)", "instrument": "choir", "notes": lg_ca1 + lg_ca2 + lg_cb + lg_ca2},
                {"name": "Bass (Fundament)", "instrument": "bass", "notes": lg_ba1 + lg_ba2 + lg_bb + lg_ba2},
            ],
        },
        {
            "category": "Klassik (Cello)", "name": "Barcarolle (Hoffmanns Erzählungen · Offenbach)",
            "path": "midi/klassik/barcarolle.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 78,
            "tracks": [
                {"name": "Cello (Gesang 1)", "instrument": "cello", "notes": bc_a + bc_b + bc_a},
                {"name": "Violine (Gesang 2)", "instrument": "violin", "notes": bc_va + bc_vb + bc_va},
                {"name": "Klavier (Gondel-Wiegen)", "instrument": "piano", "notes": bc_p * 3},
            ],
        },
        {
            "category": "Klassik (Cello)", "name": "Bourrée (Wassermusik · Händel)",
            "path": "midi/klassik/wassermusik_bourree.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 112,
            "tracks": [
                {"name": "Cello (Melodie)", "instrument": "cello", "notes": bo_a + bo_b + bo_a},
                {"name": "Violine (Festlich)", "instrument": "violin", "notes": bo_va + bo_vb + bo_va},
                {"name": "Bass (Generalbass)", "instrument": "bass", "notes": bo_ba + bo_bb + bo_ba},
            ],
        },
        {
            "category": "Klassik (Cello)", "name": "Morgen kommt der Weihnachtsmann (Traditionell)",
            "path": "midi/klassik/morgen_kommt_weihnachtsmann.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 96,
            "tracks": [
                {"name": "Cello (Melodie)", "instrument": "cello", "notes": mk_a + mk_b + mk_a_end},
                {"name": "Klavier (Begleitung)", "instrument": "piano", "notes": mk_pa + mk_pb + mk_pa},
                {"name": "Bass (Fundament)", "instrument": "bass", "notes": mk_ba + mk_bb + mk_ba},
            ],
        },
        {
            "category": "Klassik (Cello)", "name": "Bruder Jakob (3-stimmiger Kanon · Traditionell)",
            "path": "midi/klassik/bruder_jakob.mid", "mode": "melody", "pos": 1, "minFret": 1, "maxFret": 6, "bpm": 104,
            "tracks": [
                {"name": "Cello (Kanon-Stimme 1)", "instrument": "cello", "notes": bj_round + bj_round},
                {"name": "Violine (Kanon-Stimme 2)", "instrument": "violin", "notes": bj_v2},
                {"name": "Bass (Kanon-Stimme 3)", "instrument": "bass", "notes": bj_v3},
            ],
        },
    ]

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

    *build_group_1(),
    *build_group_2(),
    *build_group_3(),
    *build_group_4(),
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
    if "tracks" in ex and ex["tracks"]:
        notes = ex["tracks"][0].get("notes", [])
    else:
        notes = ex.get("notes", [])
    midis = [int(n[0]) if isinstance(n, tuple) else int(n) for n in notes if not (isinstance(n, tuple) and n[0] is None)]
    durs = [float(n[1]) if isinstance(n, tuple) else 1.0 for n in notes if not (isinstance(n, tuple) and n[0] is None)]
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
        source_data = ex.get("tracks") if ex.get("tracks") else ex.get("notes", [])
        if ex.get("tracks"):
            lead_beats = sum(note_duration_beats(n) for n in ex["tracks"][0]["notes"])
            for t_idx, trk in enumerate(ex["tracks"]):
                t_beats = sum(note_duration_beats(n) for n in trk["notes"])
                if abs(t_beats - lead_beats) > 0.01:
                    raise ValueError(f"{ex['path']} track {t_idx} ({trk['name']}): {t_beats} beats != lead {lead_beats} beats")
        create_midi_file(ex["path"], source_data, bpm=ex.get("bpm", 100))
        entry = {k: v for k, v in ex.items() if k not in ("notes", "tracks")}
        entry["trackCount"] = len(ex["tracks"]) if ex.get("tracks") else 1
        if ex.get("tracks"):
            entry["instruments"] = [t.get("instrument", "cello") for t in ex["tracks"]]
        manifest.append(entry)

manifest.extend(existing_recordings)

with open(manifest_path, "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2, ensure_ascii=False)

counts = {1: 0, 2: 0, 3: 0}
for m in manifest:
    if m.get("difficulty") in counts:
        counts[m["difficulty"]] += 1

print(f"Fertig! {len(manifest) - len(existing_recordings)} Übungen (Einsteiger={counts[1]}, Mittel={counts[2]}, Fortgeschritten={counts[3]}) + {len(existing_recordings)} Aufzeichnungen in {manifest_path} gespeichert.")

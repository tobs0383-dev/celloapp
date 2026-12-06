const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) {
            c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        }
        table[i] = c >>> 0;
    }
    return table;
})();

function crc32(bytes) {
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) {
        crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
}

function dosTimeDate(date = new Date()) {
    const year = Math.max(1980, date.getFullYear());
    const dosTime = ((date.getHours() & 0x1F) << 11)
        | ((date.getMinutes() & 0x3F) << 5)
        | ((date.getSeconds() >> 1) & 0x1F);
    const dosDate = (((year - 1980) & 0x7F) << 9)
        | (((date.getMonth() + 1) & 0x0F) << 5)
        | (date.getDate() & 0x1F);
    return { dosTime, dosDate };
}

export function buildZipBlob(entries = new Array()) {
    const encoder = new TextEncoder();
    const { dosTime, dosDate } = dosTimeDate(new Date());

    const localParts = new Array();
    const centralParts = new Array();
    let offset = 0;

    for (const entry of entries) {
        const nameBytes = encoder.encode(entry.name);
        const dataBytes = entry.data instanceof Uint8Array
            ? entry.data
            : encoder.encode(typeof entry.data === 'string' ? entry.data : JSON.stringify(entry.data, null, 2));
        const crc = crc32(dataBytes);
        const size = dataBytes.length;

        // Local File Header (30 bytes + nameLen)
        const lh = new Uint8Array(30 + nameBytes.length);
        const ldv = new DataView(lh.buffer);
        ldv.setUint32(0, 0x04034B50, true);
        ldv.setUint16(4, 20, true);
        ldv.setUint16(6, 0x0800, true); // UTF-8 flag
        ldv.setUint16(8, 0, true); // STORE (uncompressed)
        ldv.setUint16(10, dosTime, true);
        ldv.setUint16(12, dosDate, true);
        ldv.setUint32(14, crc, true);
        ldv.setUint32(18, size, true);
        ldv.setUint32(22, size, true);
        ldv.setUint16(26, nameBytes.length, true);
        ldv.setUint16(28, 0, true);
        lh.set(nameBytes, 30);

        localParts.push(lh, dataBytes);

        // Central Directory Header (46 bytes + nameLen)
        const ch = new Uint8Array(46 + nameBytes.length);
        const cdv = new DataView(ch.buffer);
        cdv.setUint32(0, 0x02014B50, true);
        cdv.setUint16(4, 20, true);
        cdv.setUint16(6, 20, true);
        cdv.setUint16(8, 0x0800, true);
        cdv.setUint16(10, 0, true);
        cdv.setUint16(12, dosTime, true);
        cdv.setUint16(14, dosDate, true);
        cdv.setUint32(16, crc, true);
        cdv.setUint32(20, size, true);
        cdv.setUint32(24, size, true);
        cdv.setUint16(28, nameBytes.length, true);
        cdv.setUint16(30, 0, true);
        cdv.setUint16(32, 0, true);
        cdv.setUint16(34, 0, true);
        cdv.setUint16(36, 0, true);
        cdv.setUint32(38, 0, true);
        cdv.setUint32(42, offset, true);
        ch.set(nameBytes, 46);

        centralParts.push(ch);
        offset += lh.length + size;
    }

    const centralOffset = offset;
    let centralSize = 0;
    for (const part of centralParts) centralSize += part.length;

    const eocd = new Uint8Array(22);
    const edv = new DataView(eocd.buffer);
    edv.setUint32(0, 0x06054B50, true);
    edv.setUint16(4, 0, true);
    edv.setUint16(6, 0, true);
    edv.setUint16(8, entries.length, true);
    edv.setUint16(10, entries.length, true);
    edv.setUint32(12, centralSize, true);
    edv.setUint32(16, centralOffset, true);
    edv.setUint16(20, 0, true);

    return new Blob(localParts.concat(centralParts, Array.of(eocd)), { type: 'application/zip' });
}

export async function readZipEntries(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const decoder = new TextDecoder('utf-8');

    // End of Central Directory suchen
    let eocdIdx = -1;
    const minSearch = Math.max(0, bytes.length - 65558);
    for (let i = bytes.length - 22; i >= minSearch; i--) {
        if (dv.getUint32(i, true) === 0x06054B50) {
            eocdIdx = i;
            break;
        }
    }
    if (eocdIdx < 0) {
        throw new Error('Ungültige ZIP-Datei (EOCD nicht gefunden).');
    }

    const totalEntries = dv.getUint16(eocdIdx + 10, true);
    const cdOffset = dv.getUint32(eocdIdx + 16, true);
    const result = {};

    let cursor = cdOffset;
    for (let n = 0; n < totalEntries; n++) {
        if (cursor + 46 > bytes.length || dv.getUint32(cursor, true) !== 0x02014B50) {
            throw new Error('ZIP-Verzeichnis beschädigt.');
        }
        const method = dv.getUint16(cursor + 10, true);
        const compSize = dv.getUint32(cursor + 20, true);
        const nameLen = dv.getUint16(cursor + 28, true);
        const extraLen = dv.getUint16(cursor + 30, true);
        const commentLen = dv.getUint16(cursor + 32, true);
        const localOffset = dv.getUint32(cursor + 42, true);

        const name = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLen));
        cursor += 46 + nameLen + extraLen + commentLen;

        if (localOffset + 30 > bytes.length || dv.getUint32(localOffset, true) !== 0x04034B50) {
            continue;
        }
        const lhNameLen = dv.getUint16(localOffset + 26, true);
        const lhExtraLen = dv.getUint16(localOffset + 28, true);
        const dataStart = localOffset + 30 + lhNameLen + lhExtraLen;
        const slice = bytes.subarray(dataStart, dataStart + compSize);

        let uncompressed = slice;
        if (method === 8) {
            if (typeof DecompressionStream === 'undefined') {
                throw new Error('Komprimierte Deflate-ZIPs benötigen Chrome 80+, Edge 80+, Firefox 113+ oder Safari 16.4+ (App-ZIPs sind unkomprimiert und funktionieren überall).');
            }
            const ds = new DecompressionStream('deflate-raw');
            const writer = ds.writable.getWriter();
            writer.write(slice);
            writer.close();
            const buf = await new Response(ds.readable).arrayBuffer();
            uncompressed = new Uint8Array(buf);
        } else if (method !== 0) {
            continue;
        }
        result[name] = uncompressed;
    }

    return result;
}

export async function createSubmissionZip({
    studentInfo,
    scoreData,
    midiBytes = null,
    audioWavBytes = null
}) {
    const entries = new Array();
    entries.push({
        name: 'schueler_info.json',
        data: JSON.stringify(studentInfo, null, 2)
    });
    entries.push({
        name: 'score_bewertung.json',
        data: JSON.stringify(scoreData, null, 2)
    });
    if (midiBytes && midiBytes.length > 0) {
        entries.push({
            name: 'noten.mid',
            data: midiBytes instanceof Uint8Array ? midiBytes : new Uint8Array(midiBytes)
        });
    }
    if (audioWavBytes && audioWavBytes.length > 0) {
        entries.push({
            name: 'aufnahme.wav',
            data: audioWavBytes instanceof Uint8Array ? audioWavBytes : new Uint8Array(audioWavBytes)
        });
    }

    const lines = Array.of(
        'Cello Intonation Coach – Schüler-Abgabe',
        '========================================',
        `Schüler: ${studentInfo.studentName || 'Unbekannt'} (${studentInfo.roleLabel || 'Schüler'})`,
        `Datum: ${studentInfo.exportedAtIso || ''}`,
        `App-Version: ${studentInfo.appVersion || ''}`,
        `Stück: ${scoreData.songName || ''}`,
        `Punktzahl: ${scoreData.score ?? '-'} / 100 (${scoreData.stars || '-'})`,
        `Ø Abweichung: ${scoreData.avgAbsCents ?? '-'} Cent`,
        scoreData.fluencyText ? `Gehör-Auswertung: ${scoreData.fluencyText}` : '',
        studentInfo.studentNote ? `Nachricht: ${studentInfo.studentNote}` : ''
    ).filter(Boolean);

    entries.push({
        name: 'README.txt',
        data: lines.join('\r\n')
    });

    return buildZipBlob(entries);
}

export async function parseSubmissionFile(file) {
    if (!file) throw new Error('Keine Datei gewählt.');
    const buf = await file.arrayBuffer();
    const decoder = new TextDecoder('utf-8');
    const entries = await readZipEntries(buf);

    if (!entries['score_bewertung.json'] || !entries['schueler_info.json']) {
        throw new Error('Keine gültige Cello-Abgabe (schueler_info.json / score_bewertung.json fehlt).');
    }

    const studentInfo = JSON.parse(decoder.decode(entries['schueler_info.json']));
    const scoreData = JSON.parse(decoder.decode(entries['score_bewertung.json']));
    const audioBlob = entries['aufnahme.wav']
        ? new Blob(Array.of(entries['aufnahme.wav']), { type: 'audio/wav' })
        : null;
    const midiBytes = entries['noten.mid'] || null;

    return {
        studentInfo,
        scoreData,
        audioBlob,
        midiBytes
    };
}

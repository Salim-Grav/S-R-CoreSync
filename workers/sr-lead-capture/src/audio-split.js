/**
 * ==============================================================================
 * S&R CoreSync Intelligent Solutions - Connected Systems - Sovereign Platform
 * PROPRIETARY & CONFIDENTIAL INTELLECTUAL PROPERTY
 *
 * Copyright (c) 2026 S&R CoreSync. All Rights Reserved.
 * Unauthorized copying, decompilation, redistribution, or external model training
 * of this file, via any medium, is strictly prohibited.
 * ==============================================================================
 */

/**
 * Cutting a long meeting into pieces one speech call can take.
 *
 * A one-hour interview leaves Zoom at about 56 MB, while the transcription model
 * takes a few megabytes per request. A Worker has no encoder and no ffmpeg, so
 * every format is cut without touching its audio:
 *
 *   m4a / mp4  samples located through stbl (stsz, stsc, stco) and re-wrapped in
 *              a fresh, small moov. The audio bytes are copied verbatim, so the
 *              pieces stay AAC — nothing is re-encoded and nothing is lost.
 *   video/mp4  the same walk, but the track chosen is the one declared soun, so a
 *              Zoom file loses its picture without touching its sound.
 *   mp3        cut on frame boundaries found by their sync word, so every piece
 *              starts on a real frame instead of mid-frame noise.
 *   wav        PCM cut on block alignment with a patched RIFF header per piece.
 *   webm       cut at Cluster boundaries, and when the file carries a picture the
 *              video track and its blocks are dropped, not carried along.
 *
 * ogg and bare aac are refused on purpose: their containers index pages, and a
 * byte cut yields silence, not a shorter recording. Saying so is better than
 * returning three minutes of nothing.
 */

const MAX_CHUNKS = 60;
const MAX_MOOV_BYTES = 4 * 1024 * 1024;

export function tagOf(bytes, at) {
    return String.fromCharCode(bytes[at], bytes[at + 1], bytes[at + 2], bytes[at + 3]);
}

export function readU32(bytes, at) {
    return ((bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]) >>> 0;
}

export function readU64(bytes, at) {
    return readU32(bytes, at) * 4294967296 + readU32(bytes, at + 4);
}

// RIFF is little-endian while MP4 is big-endian; mixing the two silently turns a
// 16-byte chunk header into a 256 MB one.
export function readU32LE(bytes, at) {
    return (bytes[at] | (bytes[at + 1] << 8) | (bytes[at + 2] << 16) | (bytes[at + 3] << 24)) >>> 0;
}

function u32le(value) {
    return new Uint8Array([value & 255, (value >>> 8) & 255, (value >>> 16) & 255, (value >>> 24) & 255]);
}

function u32(value) {
    return new Uint8Array([(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255]);
}

function u16(value) {
    return new Uint8Array([(value >>> 8) & 255, value & 255]);
}

export function join(parts) {
    let total = 0;
    for (const part of parts) total += part.length;
    const out = new Uint8Array(total);
    let at = 0;
    for (const part of parts) {
        out.set(part, at);
        at += part.length;
    }
    return out;
}

export function box(type, parts) {
    const body = join(parts.filter(Boolean));
    const out = new Uint8Array(8 + body.length);
    out.set(u32(out.length), 0);
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(body, 8);
    return out;
}

function fullBox(type, version, flags, parts) {
    const head = new Uint8Array([version, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255]);
    return box(type, [head].concat(parts));
}

// Rows of the transformation matrix every player expects to find on a track.
const MATRIX = join([
    u32(0x00010000), u32(0), u32(0),
    u32(0), u32(0x00010000), u32(0),
    u32(0), u32(0), u32(0x40000000)
]);

export function findBox(bytes, start, end, type) {
    let at = start;
    while (at + 8 <= end) {
        let size = readU32(bytes, at);
        let head = 8;
        if (size === 1) {
            if (at + 16 > end) return null;
            size = readU64(bytes, at + 8);
            head = 16;
        } else if (size === 0) {
            size = end - at;
        }
        if (size < head || at + size > end) return null;
        if (tagOf(bytes, at + 4) === type) {
            return { start: at, body: at + head, end: at + size };
        }
        at += size;
    }
    return null;
}

// Every track of a movie is a trak box, and an audio track is the one whose
// handler says soun. In a Zoom recording the picture comes first, so "the first
// trak" is the wrong answer the moment the file has a video stream.
function listBoxes(bytes, start, end, type) {
    const out = [];
    let at = start;
    while (at + 8 <= end) {
        let size = readU32(bytes, at);
        let head = 8;
        if (size === 1) {
            if (at + 16 > end) break;
            size = readU64(bytes, at + 8);
            head = 16;
        } else if (size === 0) {
            size = end - at;
        }
        if (size < head || at + size > end) break;
        if (tagOf(bytes, at + 4) === type) out.push({ start: at, body: at + head, end: at + size });
        at += size;
    }
    return out;
}

function handlerOf(bytes, trak) {
    const mdia = findBox(bytes, trak.body, trak.end, 'mdia');
    if (!mdia) return '';
    const hdlr = findBox(bytes, mdia.body, mdia.end, 'hdlr');
    // hdlr: version+flags (4), pre_defined (4), handler_type (4)
    if (!hdlr || hdlr.body + 12 > hdlr.end) return '';
    return tagOf(bytes, hdlr.body + 8);
}

function parseTrakTable(moov, trak) {
    const mdia = findBox(moov, trak.body, trak.end, 'mdia');
    if (!mdia) return null;
    const mdhd = findBox(moov, mdia.body, mdia.end, 'mdhd');
    const minf = findBox(moov, mdia.body, mdia.end, 'minf');
    if (!mdhd || !minf) return null;
    const stbl = findBox(moov, minf.body, minf.end, 'stbl');
    if (!stbl) return null;

    const version = moov[mdhd.body];
    const timescale = readU32(moov, mdhd.body + 4 + (version === 1 ? 16 : 8));

    const stsd = findBox(moov, stbl.body, stbl.end, 'stsd');
    const stts = findBox(moov, stbl.body, stbl.end, 'stts');
    const stsc = findBox(moov, stbl.body, stbl.end, 'stsc');
    const stsz = findBox(moov, stbl.body, stbl.end, 'stsz');
    const stco = findBox(moov, stbl.body, stbl.end, 'stco')
        || findBox(moov, stbl.body, stbl.end, 'co64');
    if (!stsd || !stts || !stsc || !stsz || !stco) return null;

    const constantSize = readU32(moov, stsz.body + 4);
    const sampleCount = readU32(moov, stsz.body + 8);
    const sizes = new Uint32Array(sampleCount);
    if (constantSize) {
        sizes.fill(constantSize);
    } else {
        for (let i = 0; i < sampleCount; i++) sizes[i] = readU32(moov, stsz.body + 12 + i * 4);
    }

    // stts is a run-length table. Reading only its first entry gives the wrong
    // duration whenever the sample rate changes, so the whole table is expanded
    // and each piece reports the time it actually holds.
    const sttsCount = readU32(moov, stts.body + 4);
    const deltas = new Uint32Array(sampleCount);
    let filled = 0;
    let lastDelta = 1024;
    for (let i = 0; i < sttsCount && filled < sampleCount; i++) {
        const at = stts.body + 8 + i * 8;
        const count = readU32(moov, at);
        const delta = readU32(moov, at + 4);
        if (delta) lastDelta = delta;
        for (let k = 0; k < count && filled < sampleCount; k++) deltas[filled++] = delta;
    }
    while (filled < sampleCount) deltas[filled++] = lastDelta;

    const stscCount = readU32(moov, stsc.body + 4);
    const stscRows = [];
    for (let i = 0; i < stscCount; i++) {
        const at = stsc.body + 8 + i * 12;
        stscRows.push({ firstChunk: readU32(moov, at), samplesPerChunk: readU32(moov, at + 4) });
    }

    const is64 = tagOf(moov, stco.start + 4) === 'co64';
    const chunkCount = readU32(moov, stco.body + 4);
    const chunkOffsets = [];
    for (let i = 0; i < chunkCount; i++) {
        chunkOffsets.push(is64
            ? readU64(moov, stco.body + 8 + i * 8)
            : readU32(moov, stco.body + 8 + i * 4));
    }

    // stsd is copied byte for byte: it carries the codec configuration (esds) that
    // makes the pieces playable without any re-encoding.
    return {
        timescale,
        deltas,
        sizes,
        stscRows,
        chunkOffsets,
        stsdBytes: moov.slice(stsd.start, stsd.end)
    };
}

// Sample -> absolute file offset, by walking the chunk map in order.
function sampleOffsets(table) {
    const out = [];
    const rows = table.stscRows;
    for (let chunk = 0; chunk < table.chunkOffsets.length; chunk++) {
        const first = chunk + 1;
        let perChunk = rows.length ? rows[0].samplesPerChunk : table.sizes.length;
        for (let r = 0; r < rows.length; r++) {
            if (rows[r].firstChunk <= first) perChunk = rows[r].samplesPerChunk;
        }
        let at = table.chunkOffsets[chunk];
        for (let k = 0; k < perChunk && out.length < table.sizes.length; k++) {
            const size = table.sizes[out.length];
            out.push({ offset: at, size: size });
            at += size;
        }
    }
    return out;
}

// A piece's sample timing goes back into stts as runs. When every sample lasts
// the same, this collapses to the single entry a recorder would have written.
function sttsFor(deltas) {
    const runs = [];
    let duration = 0;
    for (let i = 0; i < deltas.length; i++) {
        duration += deltas[i];
        const last = runs[runs.length - 1];
        if (last && last.delta === deltas[i]) last.count++;
        else runs.push({ count: 1, delta: deltas[i] });
    }
    if (runs.length > 2048) {
        // A table that changes on every sample is not worth copying.
        const average = Math.max(1, Math.round(duration / Math.max(1, deltas.length)));
        return { box: fullBox('stts', 0, 0, [u32(1), u32(deltas.length), u32(average)]), duration: duration };
    }
    const parts = [u32(runs.length)];
    for (const run of runs) parts.push(u32(run.count), u32(run.delta));
    return { box: fullBox('stts', 0, 0, parts), duration: duration };
}

function buildMoov(table, piece, payloadOffset) {
    const sampleCount = piece.sizes.length;
    const timing = sttsFor(piece.deltas);
    const duration = timing.duration;
    const movieTimescale = 1000;
    const movieDuration = table.timescale
        ? Math.round(duration * movieTimescale / table.timescale)
        : 0;

    const mvhd = fullBox('mvhd', 0, 0, [
        u32(0), u32(0), u32(movieTimescale), u32(movieDuration),
        u32(0x00010000), u16(0x0100), u16(0), u32(0), u32(0),
        MATRIX, new Uint8Array(24), u32(2)
    ]);

    const tkhd = fullBox('tkhd', 0, 7, [
        u32(0), u32(0), u32(1), u32(0), u32(movieDuration),
        new Uint8Array(8), u16(0), u16(0), u16(0x0100), u16(0),
        MATRIX, u32(0), u32(0)
    ]);

    const mdhd = fullBox('mdhd', 0, 0, [
        u32(0), u32(0), u32(table.timescale), u32(duration), u16(0x55c4), u16(0)
    ]);

    const hdlr = fullBox('hdlr', 0, 0, [
        u32(0), new Uint8Array([0x73, 0x6f, 0x75, 0x6e]), new Uint8Array(12),
        new Uint8Array([83, 111, 117, 110, 100, 72, 97, 110, 100, 108, 101, 114, 0])
    ]);

    const smhd = fullBox('smhd', 0, 0, [u16(0), u16(0)]);
    const dref = fullBox('dref', 0, 0, [u32(1), fullBox('url ', 0, 1, [])]);
    const dinf = box('dinf', [dref]);

    const stsc = fullBox('stsc', 0, 0, [u32(1), u32(1), u32(sampleCount), u32(1)]);
    const sizesBytes = new Uint8Array(sampleCount * 4);
    for (let i = 0; i < sampleCount; i++) sizesBytes.set(u32(piece.sizes[i]), i * 4);
    const stsz = fullBox('stsz', 0, 0, [u32(0), u32(sampleCount), sizesBytes]);
    const stco = fullBox('stco', 0, 0, [u32(1), u32(payloadOffset)]);

    const minf = box('minf', [smhd, dinf, box('stbl', [table.stsdBytes, timing.box, stsc, stsz, stco])]);
    const mdia = box('mdia', [mdhd, hdlr, minf]);
    return box('moov', [mvhd, box('trak', [tkhd, mdia])]);
}

async function mp4Chunks(read, size, limit, fail, options) {
    const audioOnly = !!(options && options.audioOnly);
    const take = Number((options && options.take) || 0);
    const from = Math.max(0, Number((options && options.from) || 0));
    // Top-level boxes are found by their size fields, so a moov at the end of the
    // file (what most recorders write) costs three small reads, not a full load.
    let at = 0;
    let ftyp = null;
    let moovRange = null;
    let fragmented = false;
    while (at + 8 <= size) {
        const head = await read(at, 16);
        if (!head || head.length < 8) break;
        let boxSize = readU32(head, 0);
        let headerLen = 8;
        if (boxSize === 1) {
            boxSize = readU64(head, 8);
            headerLen = 16;
        } else if (boxSize === 0) {
            boxSize = size - at;
        }
        if (boxSize < headerLen) break;
        const type = tagOf(head, 4);
        if (type === 'ftyp') ftyp = await read(at, boxSize);
        if (type === 'moov') moovRange = { offset: at, size: boxSize };
        if (type === 'moof') fragmented = true;
        at += boxSize;
    }
    if (fragmented) {
        // A fragmented file keeps its samples in moof/mdat pairs and leaves stbl
        // empty; the sample table we need is simply not there.
        fail('audio-unparsed',
            'هذا الملف mp4 مقسّم إلى أجزاء (fragmented)، وفهرسه لا يحمل جدول عينات. '
            + 'أعد حفظه بـffmpeg مرة واحدة (ffmpeg -i in.mp4 -c copy out.mp4) ثم ارفعه، أو استخرج الصوت إلى mp3.');
        return null;
    }
    if (!ftyp || !moovRange) {
        fail('audio-unparsed', 'تعذر قراءة بنية ملف mp4 (لا يوجد moov). أعد تسجيله أو حوّله إلى mp3.');
        return null;
    }
    if (moovRange.size > MAX_MOOV_BYTES) {
        fail('audio-unparsed', 'فهرس الملف أكبر من أن يُقرأ في الذاكرة.');
        return null;
    }

    const moov = await read(moovRange.offset, moovRange.size);
    const moovHead = readU32(moov, 0) === 1 ? 16 : 8;
    const traks = listBoxes(moov, moovHead, moov.length, 'trak');
    let chosen = null;
    for (const trak of traks) {
        if (handlerOf(moov, trak) === 'soun') { chosen = trak; break; }
    }
    if (!chosen && !audioOnly && traks.length) chosen = traks[0];
    if (!chosen) {
        fail('audio-unparsed', audioOnly
            ? 'هذا الفيديو لا يحمل مساراً صوتياً (لا يوجد track بصوت)، فلا شيء يُفرَّغ. '
                + 'إن كان الصوت مسجلاً على جهاز آخر فارفع ملف الصوت نفسه.'
            : 'الملف لا يحمل مساراً صوتياً، فلا شيء يُفرَّغ.');
        return null;
    }

    const table = parseTrakTable(moov, chosen);
    if (!table || !table.sizes.length) {
        fail('audio-unparsed', 'فهرس عينات الصوت غير مفهوم. حوّل التسجيل إلى mp3 أو wav.');
        return null;
    }

    const samples = sampleOffsets(table);
    if (samples.length !== table.sizes.length) {
        fail('audio-unparsed', 'جدول عينات الصوت غير مكتمل.');
        return null;
    }

    const chunks = [];
    // A resumed step starts at the first sample at or after the stored offset.
    let start = 0;
    while (start < samples.length && samples[start].offset < from) start++;
    let nextOffset = size;
    while (start < samples.length) {
        let bytes = 0;
        let end = start;
        while (end < samples.length && (end === start || bytes + samples[end].size <= limit)) {
            bytes += samples[end].size;
            end++;
        }
        const group = samples.slice(start, end);
        const payload = await readRuns(read, group);
        const piece = {
            sizes: group.map(function (s) { return s.size; }),
            deltas: table.deltas.slice(start, end)
        };
        const probe = buildMoov(table, piece, 0);
        const payloadOffset = ftyp.length + probe.length + 8;
        const moovBytes = buildMoov(table, piece, payloadOffset);
        chunks.push(join([ftyp, moovBytes, box('mdat', [payload])]));
        start = end;
        if (take && chunks.length >= take) {
            nextOffset = start < samples.length ? samples[start].offset : size;
            break;
        }
        if (chunks.length > MAX_CHUNKS) break;
    }
    return { format: 'mp4', chunks, nextOffset: nextOffset, done: nextOffset >= size || chunks.length === 0 };
}

// Consecutive samples are contiguous, so a group is one read per run of neighbours.
async function readRuns(read, group) {
    const parts = [];
    let at = 0;
    while (at < group.length) {
        let end = at;
        let length = 0;
        while (end < group.length && (end === at || group[end].offset === group[end - 1].offset + group[end - 1].size)) {
            length += group[end].size;
            end++;
        }
        const bytes = await read(group[at].offset, length);
        parts.push(bytes);
        at = end;
    }
    return join(parts);
}

const MP3_BITRATE_V1_L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const MP3_BITRATE_V2_L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
const MP3_RATES = {
    3: [44100, 48000, 32000],
    2: [22050, 24000, 16000],
    0: [11025, 12000, 8000]
};

function mp3FrameLength(bytes, at) {
    if (bytes[at] !== 0xff || (bytes[at + 1] & 0xe0) !== 0xe0) return 0;
    const version = (bytes[at + 1] >> 3) & 3;
    const layer = (bytes[at + 1] >> 1) & 3;
    if (version === 1 || layer !== 1) return 0;      // layer III only
    const bitrateIndex = (bytes[at + 2] >> 4) & 15;
    const rateIndex = (bytes[at + 2] >> 2) & 3;
    if (bitrateIndex === 0 || bitrateIndex === 15 || rateIndex === 3) return 0;
    const padding = (bytes[at + 2] >> 1) & 1;
    const bitrate = (version === 3 ? MP3_BITRATE_V1_L3 : MP3_BITRATE_V2_L3)[bitrateIndex] * 1000;
    const rate = MP3_RATES[version][rateIndex];
    const coef = version === 3 ? 144 : 72;
    const length = Math.floor(coef * bitrate / rate) + padding;
    return length > 4 ? length : 0;
}

function mp3Start(bytes) {
    if (bytes.length > 10 && tagOf(bytes, 0) === 'ID3') {
        const size = ((bytes[6] & 0x7f) << 21) | ((bytes[7] & 0x7f) << 14)
            | ((bytes[8] & 0x7f) << 7) | (bytes[9] & 0x7f);
        return 10 + size;
    }
    return 0;
}

async function mp3Chunks(read, size, limit, fail, options) {
    const from = Math.max(0, Number((options && options.from) || 0));
    const take = Number((options && options.take) || 0);
    let pos = 0;
    let first = true;
    const chunks = [];
    let nextOffset = size;
    let done = false;
    while (pos < size) {
        const window = Math.min(size - pos, limit + 16384);
        const bytes = await read(pos, window);
        if (first) {
            pos += mp3Start(bytes);
            first = false;
            continue;
        }
        if (from > pos) {
            // Resume: walk to the nearest frame boundary at or after `from`, so a
            // later step does not re-send audio that was already transcribed.
            let seek = 0;
            while (seek + 4 <= bytes.length && pos + seek < from) seek++;
            while (seek + 4 <= bytes.length && !mp3FrameLength(bytes, seek)) seek++;
            pos += seek;
            continue;
        }
        let at = 0;
        let frames = 0;
        while (at + 4 <= bytes.length) {
            const length = mp3FrameLength(bytes, at);
            if (!length) { at++; continue; }
            if (at + length > bytes.length) break;
            at += length;
            frames++;
            if (at >= limit) break;
        }
        if (!frames) {
            fail('audio-unparsed', 'تعذر العثور على إطارات mp3 صالحة في هذا التسجيل.');
            return null;
        }
        chunks.push(bytes.slice(0, at));
        pos += at;
        if (take && chunks.length >= take) { nextOffset = pos; break; }
        if (chunks.length > MAX_CHUNKS) break;
    }
    done = nextOffset >= size || chunks.length === 0;
    return { format: 'mp3', chunks, nextOffset: nextOffset, done: done };
}

async function wavChunks(read, size, limit, fail, options) {
    const head = await read(0, Math.min(size, 65536));
    if (head.length < 44 || tagOf(head, 0) !== 'RIFF' || tagOf(head, 8) !== 'WAVE') {
        fail('audio-unparsed', 'ملف wav لا يبدأ بترويسة RIFF/WAVE.');
        return null;
    }
    let at = 12;
    let dataOffset = -1;
    let dataSize = 0;
    let blockAlign = 0;
    while (at + 8 <= head.length) {
        const chunkSize = readU32LE(head, at + 4);
        const type = tagOf(head, at);
        if (type === 'fmt ' && chunkSize >= 16) blockAlign = head[at + 8 + 12] | (head[at + 8 + 13] << 8);
        if (type === 'data') {
            dataOffset = at + 8;
            dataSize = Math.min(chunkSize, size - dataOffset);
            break;
        }
        at += 8 + chunkSize + (chunkSize % 2);
    }
    if (dataOffset < 0 || !blockAlign) {
        fail('audio-unparsed', 'ملف wav بلا كتلة بيانات صوتية مفهومة.');
        return null;
    }
    const header = head.slice(0, dataOffset);
    const step = Math.max(blockAlign, Math.floor(limit / blockAlign) * blockAlign);
    const take = Number((options && options.take) || 0);
    const from = Math.max(0, Number((options && options.from) || 0));
    // PCM is fixed-width, so resuming needs only to land on a block boundary.
    let cursor = 0;
    if (from > dataOffset) cursor = Math.floor((from - dataOffset) / blockAlign) * blockAlign;
    const chunks = [];
    let nextOffset = size;
    for (let pos = cursor; pos < dataSize; pos += step) {
        const length = Math.min(step, dataSize - pos);
        const payload = await read(dataOffset + pos, length);
        const piece = header.slice(0);
        piece.set(u32le(dataOffset + length - 8), 4);
        piece.set(u32le(length), dataOffset - 4);
        chunks.push(length % 2 ? join([piece, payload, new Uint8Array(1)]) : join([piece, payload]));
        if (take && chunks.length >= take) {
            nextOffset = dataOffset + pos + step < size ? dataOffset + pos + step : size;
            break;
        }
        if (chunks.length > MAX_CHUNKS) break;
    }
    return { format: 'wav', chunks, nextOffset: nextOffset, done: nextOffset >= size || chunks.length === 0 };
}

// ---------------------------------------------------------------------------
// WebM / Matroska. A Cluster is the smallest independently decodable group, so a
// piece is the file header plus every element that precedes the clusters (Info,
// Tracks) plus a run of whole clusters. Cutting inside a cluster yields silence
// and a broken timeline, which is why the refusal below exists.
const WEBM_EBML = 0x1a45dfa3;
const WEBM_SEGMENT = 0x18538067;
const WEBM_INFO = 0x1549a966;
const WEBM_TRACKS = 0x1654ae6b;
const WEBM_CLUSTER = 0x1f43b675;

function webmId(bytes, at) {
    const first = bytes[at];
    if (!first) return null;
    let length = 1;
    while (length <= 4 && !(first & (0x80 >> (length - 1)))) length++;
    if (length > 4 || at + length > bytes.length) return null;
    let value = 0;
    for (let i = 0; i < length; i++) value = value * 256 + bytes[at + i];
    return { value: value, length: length };
}

function webmSize(bytes, at) {
    const first = bytes[at];
    if (!first) return null;
    let length = 1;
    let mask = 0x80;
    while (length <= 8 && !(first & mask)) { mask >>= 1; length++; }
    if (length > 8 || at + length > bytes.length) return null;
    let value = first & (mask - 1);
    let allOnes = value === (mask - 1);
    for (let i = 1; i < length; i++) {
        value = value * 256 + bytes[at + i];
        if (bytes[at + i] !== 0xff) allOnes = false;
    }
    return { value: value, length: length, unknown: allOnes };
}

// An 8-byte variable-length integer: the widest form, so any size fits.
function webmVint(value) {
    const out = new Uint8Array(8);
    let rest = value;
    for (let i = 7; i >= 1; i--) {
        out[i] = rest % 256;
        rest = Math.floor(rest / 256);
    }
    out[0] = 0x01;
    return out;
}

function webmCursor(read, end) {
    let base = -1;
    let buffer = new Uint8Array(0);
    const window = 256 * 1024;
    return async function bytes(at, length) {
        if (base < 0 || at < base || at + length > base + buffer.length) {
            const span = Math.min(Math.max(length, window), Math.max(0, end - at));
            buffer = await read(at, span);
            base = at;
        }
        const offset = at - base;
        return buffer.slice(offset, offset + length);
    };
}

function webmInfoDuration(infoBytes) {
    const id = webmId(infoBytes, 0);
    const size = id ? webmSize(infoBytes, id.length) : null;
    if (!id || !size || size.unknown) return NaN;
    const bodyStart = id.length + size.length;
    const bodyEnd = Math.min(infoBytes.length, bodyStart + size.value);
    let at = bodyStart;
    while (at < bodyEnd) {
        const childId = webmId(infoBytes, at);
        const childSize = childId ? webmSize(infoBytes, at + childId.length) : null;
        if (!childId || !childSize || childSize.unknown) break;
        const total = childId.length + childSize.length + childSize.value;
        if (childId.value === 0x4489 && (childSize.value === 4 || childSize.value === 8)) {
            const view = new DataView(infoBytes.buffer, infoBytes.byteOffset + at + childId.length + childSize.length, childSize.value);
            return childSize.value === 4 ? view.getFloat32(0) : view.getFloat64(0);
        }
        at += total;
    }
    return NaN;
}

// Info carries the duration of the whole file. Copied into every piece it would
// claim twenty minutes of content in a five-minute chunk, so the Duration element
// is dropped and each piece reports what it actually holds.
function webmInfoWithDuration(infoBytes, ticks) {
    const id = webmId(infoBytes, 0);
    const size = id ? webmSize(infoBytes, id.length) : null;
    if (!id || !size || size.unknown) return infoBytes;
    const bodyStart = id.length + size.length;
    const bodyEnd = bodyStart + size.value;
    const kept = [];
    let at = bodyStart;
    while (at < bodyEnd) {
        const childId = webmId(infoBytes, at);
        const childSize = childId ? webmSize(infoBytes, at + childId.length) : null;
        if (!childId || !childSize || childSize.unknown) break;
        const total = childId.length + childSize.length + childSize.value;
        if (childId.value !== 0x4489) kept.push(infoBytes.slice(at, at + total));
        at += total;
    }
    if (isFinite(ticks) && ticks > 0) {
        const value = new Uint8Array(8);
        new DataView(value.buffer).setFloat64(0, ticks);
        kept.push(join([new Uint8Array([0x44, 0x89]), webmVint(8), value]));
    }
    const body = join(kept);
    return join([infoBytes.slice(0, id.length), webmVint(body.length), body]);
}

// A cluster opens with its Timestamp; without it a piece cannot say where it
// starts, and the player would guess.
async function webmClusterTime(bytesAt, at, length) {
    const slice = await bytesAt(at, Math.min(length, 32));
    let cursor = 0;
    while (cursor < slice.length) {
        const id = webmId(slice, cursor);
        const size = id ? webmSize(slice, cursor + id.length) : null;
        if (!id || !size || size.unknown) return null;
        const total = id.length + size.length + size.value;
        if (id.value === 0xe7) {
            let value = 0;
            for (let i = 0; i < size.value; i++) value = value * 256 + slice[cursor + id.length + size.length + i];
            return value;
        }
        cursor += total;
    }
    return null;
}

// ---- Dropping a picture from a webm --------------------------------------
// A webm interview has a video track that dwarfs the audio and means nothing to
// Whisper. Keeping whole clusters would ship the picture anyway, so the blocks of
// the non-audio tracks are skipped and each cluster is rebuilt without them.
const WEBM_TRACK_ENTRY = 0xae;
const WEBM_TRACK_NUMBER = 0xd7;
const WEBM_TRACK_TYPE = 0x83;
const WEBM_SIMPLE_BLOCK = 0xa3;
const WEBM_BLOCK_GROUP = 0xa0;
const WEBM_BLOCK = 0xa1;
const WEBM_POSITION = 0xa7;
const WEBM_PREV_SIZE = 0xab;
const WEBM_TRACK_TYPE_AUDIO = 2;

function webmChildren(bytes, start, end) {
    const out = [];
    let at = start;
    while (at < end) {
        const id = webmId(bytes, at);
        if (!id) break;
        const size = webmSize(bytes, at + id.length);
        // An unknown size inside a container that must be walked ends the walk;
        // the caller treats an empty result as "cannot parse".
        if (!size || size.unknown) break;
        const total = id.length + size.length + size.value;
        if (at + total > end) break;
        out.push({ id: id.value, start: at, body: at + id.length + size.length, end: at + total });
        at += total;
    }
    return out;
}

function webmUint(bytes, at, end) {
    let value = 0;
    for (let i = at; i < end; i++) value = value * 256 + bytes[i];
    return value;
}

// The track a block belongs to is its first byte as a variable-length integer.
function webmBlockTrack(bytes, at) {
    const value = webmSize(bytes, at);
    return value ? value.value : null;
}

function webmAudioTrackEntry(tracksBytes) {
    const id = webmId(tracksBytes, 0);
    const size = id ? webmSize(tracksBytes, id.length) : null;
    if (!id || id.value !== WEBM_TRACKS || !size || size.unknown) return null;
    const bodyStart = id.length + size.length;
    const bodyEnd = Math.min(tracksBytes.length, bodyStart + size.value);
    for (const entry of webmChildren(tracksBytes, bodyStart, bodyEnd)) {
        if (entry.id !== WEBM_TRACK_ENTRY) continue;
        let number = null;
        let type = null;
        for (const child of webmChildren(tracksBytes, entry.body, entry.end)) {
            if (child.id === WEBM_TRACK_NUMBER) number = webmUint(tracksBytes, child.body, child.end);
            if (child.id === WEBM_TRACK_TYPE) type = webmUint(tracksBytes, child.body, child.end);
        }
        if (type === WEBM_TRACK_TYPE_AUDIO && number) return { number: number, entry: entry };
    }
    return null;
}

// Tracks keeps only the audio entry. Track numbers need not be contiguous, so a
// file whose audio was number 2 stays valid with only number 2 in it.
function webmTracksAudioOnly(tracksBytes, entry) {
    const id = webmId(tracksBytes, 0);
    if (!id) return null;
    const body = tracksBytes.slice(entry.start, entry.end);
    return join([tracksBytes.slice(0, id.length), webmVint(body.length), body]);
}

function webmClusterAudioOnly(clusterBytes, trackNumber) {
    const id = webmId(clusterBytes, 0);
    const size = id ? webmSize(clusterBytes, id.length) : null;
    if (!id || !size || size.unknown) return null;
    const bodyStart = id.length + size.length;
    const bodyEnd = Math.min(clusterBytes.length, bodyStart + size.value);
    const kept = [];
    for (const child of webmChildren(clusterBytes, bodyStart, bodyEnd)) {
        if (child.id === WEBM_SIMPLE_BLOCK) {
            if (webmBlockTrack(clusterBytes, child.body) === trackNumber) {
                kept.push(clusterBytes.slice(child.start, child.end));
            }
        } else if (child.id === WEBM_BLOCK_GROUP) {
            const block = webmChildren(clusterBytes, child.body, child.end)
                .filter(function (inner) { return inner.id === WEBM_BLOCK; })[0];
            if (block && webmBlockTrack(clusterBytes, block.body) === trackNumber) {
                kept.push(clusterBytes.slice(child.start, child.end));
            }
        } else if (child.id === WEBM_POSITION || child.id === WEBM_PREV_SIZE) {
            // Both point at offsets in the original file, which no longer exist.
        } else {
            kept.push(clusterBytes.slice(child.start, child.end));
        }
    }
    if (!kept.length) return null;
    const bodyBytes = join(kept);
    return join([clusterBytes.slice(0, id.length), webmVint(bodyBytes.length), bodyBytes]);
}

async function webmChunks(read, size, limit, fail, options) {
    const audioOnly = !!(options && options.audioOnly);
    const take = Number((options && options.take) || 0);
    const from = Math.max(0, Number((options && options.from) || 0));
    const headBytes = await read(0, Math.min(size, 64 * 1024));
    const ebmlId = webmId(headBytes, 0);
    const ebmlSize = ebmlId ? webmSize(headBytes, ebmlId.length) : null;
    if (!ebmlId || ebmlId.value !== WEBM_EBML || !ebmlSize) {
        fail('audio-unparsed', 'ملف webm بلا ترويسة EBML مفهومة.');
        return null;
    }
    const ebmlTotal = ebmlId.length + ebmlSize.length + ebmlSize.value;
    const ebmlHeader = headBytes.slice(0, ebmlTotal);

    const segId = webmId(headBytes, ebmlTotal);
    const segSize = segId ? webmSize(headBytes, ebmlTotal + segId.length) : null;
    if (!segId || segId.value !== WEBM_SEGMENT || !segSize) {
        fail('audio-unparsed', 'ملف webm بلا Segment مفهوم.');
        return null;
    }
    const segmentStart = ebmlTotal + segId.length + segSize.length;
    const segmentEnd = segSize.unknown ? size : Math.min(size, segmentStart + segSize.value);
    const bytesAt = webmCursor(read, size);

    const preamble = [];
    const chunks = [];
    let infoRaw = null;
    let audioTrack = null;
    let clusterBytes = [];
    let clusterTotal = 0;
    let firstTime = null;
    let lastTime = null;
    let totalTicks = NaN;

    const emit = function (endTime) {
        if (!clusterBytes.length) return;
        const head = preamble.map(function (part) {
            if (infoRaw && part === infoRaw) {
                return webmInfoWithDuration(infoRaw, firstTime !== null && endTime !== null ? endTime - firstTime : NaN);
            }
            return part;
        });
        const body = join(head.concat(clusterBytes));
        chunks.push(join([ebmlHeader, new Uint8Array([0x18, 0x53, 0x80, 0x67]), webmVint(body.length), body]));
        clusterBytes = [];
        clusterTotal = 0;
        firstTime = null;
        lastTime = null;
    };

    let at = segmentStart;
    let nextOffset = size;
    while (at < segmentEnd) {
        const header = await bytesAt(at, 12);
        if (!header || header.length < 2) break;
        const id = webmId(header, 0);
        const sizeField = id ? webmSize(header, id.length) : null;
        if (!id || !sizeField) break;
        if (sizeField.unknown) {
            fail('audio-unparsed',
                'تسجيل webm هذا يكتب مقاطع غير محددة الحجم (شائع في تسجيل المتصفح). '
                + 'أعد حفظه بـffmpeg أو سجّل mp3/m4a — القص الأعمى يُنتج صمتاً.');
            return null;
        }
        const total = id.length + sizeField.length + sizeField.value;
        if (id.value === WEBM_INFO) {
            infoRaw = await bytesAt(at, total);
            totalTicks = webmInfoDuration(infoRaw);
            preamble.push(infoRaw);
        } else if (id.value === WEBM_TRACKS) {
            const tracksRaw = await bytesAt(at, total);
            if (audioOnly) {
                const audio = webmAudioTrackEntry(tracksRaw);
                if (!audio) {
                    fail('audio-unparsed',
                        'هذا الفيديو لا يحمل مساراً صوتياً في ترويسته (Tracks)، فلا شيء يُفرَّغ. '
                        + 'إن كان الصوت مسجلاً على جهاز آخر فارفع ملف الصوت نفسه.');
                    return null;
                }
                audioTrack = audio.number;
                preamble.push(webmTracksAudioOnly(tracksRaw, audio.entry));
            } else {
                preamble.push(tracksRaw);
            }
        } else if (id.value === WEBM_CLUSTER) {
            // A resumed step hops straight to the stored cluster instead of walking
            // every header from the top of a file that may be an hour long.
            if (from > at) { at = from; continue; }
            const start = at + id.length + sizeField.length;
            const time = await webmClusterTime(bytesAt, start, sizeField.value);
            let raw = await bytesAt(at, total);
            if (audioOnly) {
                if (!audioTrack) {
                    fail('audio-unparsed', 'ترويسة Tracks لم تُقرأ قبل المقاطع في ملف webm هذا.');
                    return null;
                }
                raw = webmClusterAudioOnly(raw, audioTrack);
                // A cluster that holds only picture is dropped whole, so the piece
                // never carries a video block it cannot describe.
                if (!raw) { at += total; continue; }
            }
            if (clusterBytes.length && clusterTotal + raw.length > limit) {
                emit(time);
                if (take && chunks.length >= take) { nextOffset = at; break; }
            }
            clusterBytes.push(raw);
            clusterTotal += raw.length;
            if (firstTime === null) firstTime = time;
            if (time !== null) lastTime = time;
        }
        at += total;
    }
    emit(Number.isFinite(totalTicks) ? totalTicks : null);
    if (!chunks.length) {
        fail('audio-unparsed', 'لم يُعثر على مقاطع (clusters) في ملف webm.');
        return null;
    }
    return { format: 'webm', chunks: chunks, nextOffset: nextOffset, done: nextOffset >= size };
}

/**
 * @param {{read: (offset: number, length: number) => Promise<Uint8Array>,
 *          size: number, mediaType: string, limit: number,
 *          from?: number, take?: number}} input
 *   `from` is a stored byte offset to resume at; `take` caps how many pieces one
 *   call builds, so an hour-long file never has to fit in memory at once.
 */
export async function planAudioChunks(input) {
    const { read, size, mediaType, limit } = input;
    const window = { from: Number(input.from || 0), take: Number(input.take || 0) };
    const fail = (code, detail) => {
        const error = new Error(detail);
        error.code = code;
        error.detail = detail;
        throw error;
    };
    const safeLimit = Math.max(32 * 1024, limit);
    if (mediaType === 'audio/mp4' || mediaType === 'audio/x-m4a' || mediaType === 'video/mp4') {
        return await mp4Chunks(read, size, safeLimit, fail,
            { audioOnly: mediaType === 'video/mp4', from: window.from, take: window.take });
    }
    if (mediaType === 'audio/mpeg' || mediaType === 'audio/mp3') {
        return await mp3Chunks(read, size, safeLimit, fail, window);
    }
    if (mediaType === 'audio/wav' || mediaType === 'audio/x-wav') {
        return await wavChunks(read, size, safeLimit, fail, window);
    }
    if (mediaType === 'audio/webm' || mediaType === 'video/webm') {
        return await webmChunks(read, size, safeLimit, fail,
            { audioOnly: mediaType === 'video/webm', from: window.from, take: window.take });
    }
    fail('chunking-unsupported',
        'هذه الصيغة لا تُقسَّم آلياً (ogg/aac/quicktime). حوّل التسجيل إلى mp3 أو wav أو m4a أو webm أو mp4، أو الصق النص يدوياً.');
    return null;
}

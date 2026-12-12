'use strict';
/* Pocket Retro — in-browser ROM patcher (IPS / BPS / UPS).
   Original implementation written for this arcade; no third-party code.
   Everything runs locally on Uint8Arrays: the base ROM and the patch are
   supplied by the player, stay in tab memory, and are never uploaded,
   stored, or offered back as a download. Format is detected by magic
   bytes, not by file extension. */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function readU32LE(bytes, offset) {
  return (bytes[offset] | (bytes[offset + 1] << 8) |
    (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24)) >>> 0;
}

export function detectPatchFormat(bytes) {
  if (!bytes || bytes.length < 4) return null;
  const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (magic === 'BPS1') return 'bps';
  if (magic === 'UPS1') return 'ups';
  if (bytes.length >= 5 &&
      String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3], bytes[4]) === 'PATCH') {
    return 'ips';
  }
  return null;
}

class PatchError extends Error {}

/* ---------- IPS ---------- */
function applyIps(rom, patch) {
  let pos = 5; /* skip "PATCH" */
  let out = rom.slice();
  let truncateTo = null;
  const ensure = (end) => {
    if (end <= out.length) return;
    const grown = new Uint8Array(end);
    grown.set(out);
    out = grown;
  };
  while (true) {
    if (pos + 3 > patch.length) {
      throw new PatchError('This IPS patch is truncated or corrupt — it ends before its EOF marker.');
    }
    if (patch[pos] === 0x45 && patch[pos + 1] === 0x4f && patch[pos + 2] === 0x46) { /* "EOF" */
      pos += 3;
      if (pos + 3 <= patch.length) {
        truncateTo = (patch[pos] << 16) | (patch[pos + 1] << 8) | patch[pos + 2];
      }
      break;
    }
    const offset = (patch[pos] << 16) | (patch[pos + 1] << 8) | patch[pos + 2];
    pos += 3;
    if (pos + 2 > patch.length) throw new PatchError('This IPS patch is truncated or corrupt.');
    const size = (patch[pos] << 8) | patch[pos + 1];
    pos += 2;
    if (size === 0) { /* RLE record */
      if (pos + 3 > patch.length) throw new PatchError('This IPS patch is truncated or corrupt.');
      const rleSize = (patch[pos] << 8) | patch[pos + 1];
      const value = patch[pos + 2];
      pos += 3;
      ensure(offset + rleSize);
      out.fill(value, offset, offset + rleSize);
    } else {
      if (pos + size > patch.length) throw new PatchError('This IPS patch is truncated or corrupt.');
      ensure(offset + size);
      out.set(patch.subarray(pos, pos + size), offset);
      pos += size;
    }
  }
  if (truncateTo !== null && truncateTo < out.length) out = out.slice(0, truncateTo);
  return out;
}

/* ---------- BPS ---------- */
function bpsVarint(patch, state) {
  let result = 0;
  let shift = 1;
  while (true) {
    if (state.pos >= patch.length) throw new PatchError('This BPS patch is truncated or corrupt.');
    const byte = patch[state.pos++];
    result += (byte & 0x7f) * shift;
    if (byte & 0x80) break;
    shift <<= 7;
    result += shift;
  }
  return result;
}
function bpsSigned(patch, state) {
  const data = bpsVarint(patch, state);
  return (data & 1 ? -1 : 1) * Math.floor(data / 2);
}
function applyBps(rom, patch) {
  if (patch.length < 4 + 12) throw new PatchError('This BPS patch is too small to be valid.');
  const footer = patch.length - 12;
  const sourceCrc = readU32LE(patch, footer);
  const targetCrc = readU32LE(patch, footer + 4);
  const patchCrc = readU32LE(patch, footer + 8);
  if (crc32(patch.subarray(0, patch.length - 4)) !== patchCrc) {
    throw new PatchError('This BPS patch file is corrupt — its own checksum does not match. Try downloading the patch again.');
  }
  const state = { pos: 4 };
  const sourceSize = bpsVarint(patch, state);
  const targetSize = bpsVarint(patch, state);
  const metadataSize = bpsVarint(patch, state);
  state.pos += metadataSize;
  if (state.pos > footer) throw new PatchError('This BPS patch is truncated or corrupt.');
  if (rom.length !== sourceSize) {
    throw new PatchError('Wrong base ROM for this BPS patch: it expects a ' + sourceSize +
      '-byte original, but the file you dropped is ' + rom.length +
      ' bytes. Fan patches are made for one exact version of a game — check you have the right base ROM (and that it is unpatched).');
  }
  if (crc32(rom) !== sourceCrc) {
    throw new PatchError('Wrong base ROM for this BPS patch: its checksum does not match the original the patch was made for. ' +
      'Check you have the exact version/region the patch asks for, unpatched and unzipped.');
  }
  const out = new Uint8Array(targetSize);
  let outPos = 0;
  let sourceRel = 0;
  let targetRel = 0;
  while (state.pos < footer) {
    const command = bpsVarint(patch, state);
    const action = command & 3;
    const length = Math.floor(command / 4) + 1;
    if (outPos + length > targetSize) throw new PatchError('This BPS patch is corrupt — it writes past the end of the game.');
    if (action === 0) { /* SourceRead */
      for (let i = 0; i < length; i++) {
        out[outPos] = outPos < rom.length ? rom[outPos] : 0;
        outPos++;
      }
    } else if (action === 1) { /* TargetRead */
      if (state.pos + length > footer) throw new PatchError('This BPS patch is truncated or corrupt.');
      out.set(patch.subarray(state.pos, state.pos + length), outPos);
      state.pos += length;
      outPos += length;
    } else if (action === 2) { /* SourceCopy */
      sourceRel += bpsSigned(patch, state);
      for (let i = 0; i < length; i++) {
        out[outPos++] = sourceRel >= 0 && sourceRel < rom.length ? rom[sourceRel] : 0;
        sourceRel++;
      }
    } else { /* TargetCopy */
      targetRel += bpsSigned(patch, state);
      for (let i = 0; i < length; i++) {
        const value = targetRel >= 0 && targetRel < outPos ? out[targetRel] : 0;
        out[outPos++] = value;
        targetRel++;
      }
    }
  }
  if (outPos !== targetSize) throw new PatchError('This BPS patch is corrupt — it did not produce a complete game.');
  if (crc32(out) !== targetCrc) {
    throw new PatchError('Patching finished but the result failed its checksum, so I have not loaded it. The base ROM may be a different revision than the patch expects.');
  }
  return out;
}

/* ---------- UPS ---------- */
function upsVarint(patch, state) {
  let result = 0;
  let shift = 0;
  while (true) {
    if (state.pos >= patch.length) throw new PatchError('This UPS patch is truncated or corrupt.');
    const byte = patch[state.pos++];
    result += (byte & 0x7f) << shift;
    if (byte & 0x80) break;
    shift += 7;
    result += 1 << shift;
  }
  return result;
}
function applyUps(rom, patch) {
  if (patch.length < 4 + 12) throw new PatchError('This UPS patch is too small to be valid.');
  const footer = patch.length - 12;
  const inputCrc = readU32LE(patch, footer);
  const outputCrc = readU32LE(patch, footer + 4);
  const patchCrc = readU32LE(patch, footer + 8);
  if (crc32(patch.subarray(0, patch.length - 4)) !== patchCrc) {
    throw new PatchError('This UPS patch file is corrupt — its own checksum does not match. Try downloading the patch again.');
  }
  const state = { pos: 4 };
  const inputSize = upsVarint(patch, state);
  const outputSize = upsVarint(patch, state);
  if (rom.length !== inputSize) {
    throw new PatchError('Wrong base ROM for this UPS patch: it expects a ' + inputSize +
      '-byte original, but the file you dropped is ' + rom.length +
      ' bytes. Fan patches are made for one exact version of a game — check you have the right base ROM (and that it is unpatched).');
  }
  if (crc32(rom) !== inputCrc) {
    throw new PatchError('Wrong base ROM for this UPS patch: its checksum does not match the original the patch was made for. ' +
      'Check you have the exact version/region the patch asks for, unpatched and unzipped.');
  }
  const out = new Uint8Array(outputSize);
  out.set(rom.subarray(0, Math.min(rom.length, outputSize)));
  let outPos = 0;
  while (state.pos < footer) {
    outPos += upsVarint(patch, state);
    while (true) {
      if (state.pos >= footer) throw new PatchError('This UPS patch is truncated or corrupt.');
      const byte = patch[state.pos++];
      if (byte === 0) { outPos++; break; }
      if (outPos >= outputSize) throw new PatchError('This UPS patch is corrupt — it writes past the end of the game.');
      out[outPos] ^= byte;
      outPos++;
    }
  }
  if (crc32(out) !== outputCrc) {
    throw new PatchError('Patching finished but the result failed its checksum, so I have not loaded it. The base ROM may be a different revision than the patch expects.');
  }
  return out;
}

/* Apply a patch to a ROM. Returns { bytes, format }.
   Throws an Error with a player-readable message on any problem. */
export function applyPatch(romBytes, patchBytes) {
  const format = detectPatchFormat(patchBytes);
  if (!format) {
    throw new PatchError('That patch file is not a valid IPS, BPS, or UPS patch (its header does not match). ' +
      'If it came in a .zip, unzip it first.');
  }
  if (format === 'ips') return { bytes: applyIps(romBytes, patchBytes), format };
  if (format === 'bps') return { bytes: applyBps(romBytes, patchBytes), format };
  return { bytes: applyUps(romBytes, patchBytes), format };
}

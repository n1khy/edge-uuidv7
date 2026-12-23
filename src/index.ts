const byteToHex: string[] = [];
for (let i = 0; i < 256; ++i) {
  byteToHex[i] = (i + 0x100).toString(16).substring(1);
}

const defaultBuffer = new Uint8Array(16);
const randBuffer = new Uint8Array(10);

let lastTimestamp = -1;
let seqA = 0;
let seqB = 0n;

const UUID_V7_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const _crypto: Crypto | undefined = typeof crypto !== 'undefined' ? crypto : undefined;

export function uuidv7Buffer(buffer?: Uint8Array): Uint8Array {
  if (!_crypto || typeof _crypto.getRandomValues !== 'function') {
    throw new Error('A Web Crypto implementation is required');
  }
  if (buffer && buffer.length < 16) throw new RangeError('UUID buffer must contain at least 16 bytes');
  let ts = Date.now();
  if (!Number.isSafeInteger(ts) || ts < 0 || ts > 0xffffffffffff) throw new RangeError('Timestamp is outside the UUIDv7 range');
  
  if (ts > lastTimestamp) {
    lastTimestamp = ts;
    // Generate new random sequence
    _crypto.getRandomValues(randBuffer);
    seqA = ((randBuffer[0] << 8) | randBuffer[1]) & 0x0fff; // 12 bits
    seqB = (BigInt(randBuffer[2] & 0x3f) << 56n) | // 6 bits
           (BigInt(randBuffer[3]) << 48n) |
           (BigInt(randBuffer[4]) << 40n) |
           (BigInt(randBuffer[5]) << 32n) |
           (BigInt(randBuffer[6]) << 24n) |
           (BigInt(randBuffer[7]) << 16n) |
           (BigInt(randBuffer[8]) << 8n) |
           (BigInt(randBuffer[9])); // 8 bits
  } else {
    // Preserve the logical timestamp if the wall clock moves backwards.
    ts = lastTimestamp;
    // Increment monotonic counter
    seqB++;
    if (seqB >= (1n << 62n)) {
      seqB = 0n;
      seqA++;
      if (seqA >= (1 << 12)) {
        if (lastTimestamp === 0xffffffffffff) throw new RangeError('UUIDv7 sequence exhausted');
        seqA = 0;
        lastTimestamp++;
        ts = lastTimestamp;
      }
    }
  }

  const buf = buffer || new Uint8Array(16);
  const tsMsb = Math.floor(ts / 4294967296); // ts / 2^32 (16 bits)
  const tsLsb = ts >>> 0; // ts & 0xFFFFFFFF (32 bits)

  buf[0] = tsMsb >>> 8;
  buf[1] = tsMsb & 0xff;
  buf[2] = tsLsb >>> 24;
  buf[3] = (tsLsb >>> 16) & 0xff;
  buf[4] = (tsLsb >>> 8) & 0xff;
  buf[5] = tsLsb & 0xff;

  buf[6] = 0x70 | ((seqA >>> 8) & 0x0f);
  buf[7] = seqA & 0xff;

  buf[8] = 0x80 | Number((seqB >> 56n) & 0x3fn);
  buf[9] = Number((seqB >> 48n) & 0xffn);
  buf[10] = Number((seqB >> 40n) & 0xffn);
  buf[11] = Number((seqB >> 32n) & 0xffn);
  buf[12] = Number((seqB >> 24n) & 0xffn);
  buf[13] = Number((seqB >> 16n) & 0xffn);
  buf[14] = Number((seqB >> 8n) & 0xffn);
  buf[15] = Number(seqB & 0xffn);

  return buf;
}

export function uuidv7(): string {
  const buffer = uuidv7Buffer(defaultBuffer);
  return (
    byteToHex[buffer[0]] +
    byteToHex[buffer[1]] +
    byteToHex[buffer[2]] +
    byteToHex[buffer[3]] +
    '-' +
    byteToHex[buffer[4]] +
    byteToHex[buffer[5]] +
    '-' +
    byteToHex[buffer[6]] +
    byteToHex[buffer[7]] +
    '-' +
    byteToHex[buffer[8]] +
    byteToHex[buffer[9]] +
    '-' +
    byteToHex[buffer[10]] +
    byteToHex[buffer[11]] +
    byteToHex[buffer[12]] +
    byteToHex[buffer[13]] +
    byteToHex[buffer[14]] +
    byteToHex[buffer[15]]
  );
}

/**
 * Extracts Unix epoch timestamp in milliseconds embedded in a UUIDv7 string.
 */
export function extractTimestamp(uuid: string): number {
  if (!isValidUUIDv7(uuid)) throw new Error('Invalid UUIDv7 string');
  const clean = uuid.replace(/-/g, '');
  const hex = clean.substring(0, 12);
  return parseInt(hex, 16);
}

/**
 * Validates whether a UUID string conforms to standard RFC 9562 UUIDv7 format.
 */
export function isValidUUIDv7(uuid: string): boolean {
  return UUID_V7_REGEX.test(uuid);
}

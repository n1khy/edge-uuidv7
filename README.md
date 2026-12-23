# edge-uuidv7

Zero-dependency RFC 9562 UUIDv7 generator for edge runtimes, browsers, and Node.js.

## Install

```bash
npm install edge-uuidv7
```

## Usage

```ts
import { uuidv7, uuidv7Buffer, extractTimestamp, isValidUUIDv7 } from 'edge-uuidv7';

// Generate a monotonic UUIDv7 string
const id = uuidv7();
// => "01941234-5678-7abc-8def-0123456789ab"

// Validate format and extract the embedded Unix epoch timestamp (ms)
isValidUUIDv7(id);    // => true
extractTimestamp(id); // => 1735472100984

// Write directly into an existing buffer (>= 16 bytes) to avoid allocating the output buffer
const bytes = new Uint8Array(16);
uuidv7Buffer(bytes);
```

## API

- `uuidv7(): string` — Returns a lowercase 36-character RFC 9562 UUIDv7 string.
- `uuidv7Buffer(buffer?: Uint8Array): Uint8Array` — Writes a 16-byte UUIDv7 into `buffer` (or a new `Uint8Array(16)` if omitted) and returns it. Throws `RangeError` if `buffer.length < 16`.
- `extractTimestamp(uuid: string): number` — Returns the embedded 48-bit Unix epoch timestamp in milliseconds. Throws if `uuid` is not a valid UUIDv7 string.
- `isValidUUIDv7(uuid: string): boolean` — Returns `true` if `uuid` matches RFC 9562 UUIDv7 format (case-insensitive).

## Guarantees & Limits

- **Runtime requirement:** Requires Web Crypto (`crypto.getRandomValues`). Works in Node.js >= 20, Cloudflare Workers, Deno, Bun, and modern browsers.
- **Monotonicity:** Within a single loaded module instance, generated IDs are strictly ordered across calls, including when `Date.now()` moves backwards (the embedded logical timestamp stays at the high-water mark until wall time catches up).
- **No cross-isolate coordination:** Separate processes, workers, or module instances do not share sequence state, so global cross-node ordering is not guaranteed.
- **Not a secret:** UUIDv7 embeds a timestamp and is not a replacement for cryptographic tokens or authorization.
- **Buffer reuse:** Passing a `Uint8Array` of at least 16 bytes to `uuidv7Buffer` avoids allocating the output buffer; string generation and internal BigInt sequence state still involve small allocations.

## Development

```bash
npm install
npm test
npm run build
```

## License

[Apache-2.0](LICENSE) — © 2026 Lunar Paradox (n1khy)

import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';

/** Creates a noisy PNG large enough to pass validation — for tests only. */
export function createValidationFixturePng(width = 512, height = 640): Buffer {
  const pixels = Buffer.alloc(width * height * 3);
  const seed = createHash('sha256').update(`fixture-${width}x${height}`).digest();

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 3;
      const noise = (seed[offset % seed.length]! + x * 13 + y * 29) % 255;
      pixels[offset] = noise;
      pixels[offset + 1] = (noise + seed[(offset + 1) % seed.length]!) % 255;
      pixels[offset + 2] = (noise + seed[(offset + 2) % seed.length]!) % 255;
    }
  }

  return encodeRgbPng(pixels, width, height);
}

function encodeRgbPng(rgb: Buffer, width: number, height: number): Buffer {
  const stride = width * 3;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    rgb.copy(raw, rowStart + 1, y * stride, y * stride + stride);
  }

  const compressed = deflateSync(raw);
  return buildPng(width, height, compressed);
}

function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i]!;
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([length, typeBuf, data, crc]);
}

function buildPng(width: number, height: number, idat: Buffer): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');

// Standard CRC32 table
const crcTable = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = ((c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1));
  }
  crcTable[i] = c >>> 0;
}

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = data.length;
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(len, 0);

  const toCrc = Buffer.concat([typeBuf, data]);
  const crcVal = crc32(toCrc);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crcVal, 0);

  return Buffer.concat([lenBuf, toCrc, crcBuf]);
}

function createPng(width, height, drawFn) {
  // 8-byte PNG signature
  const signature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData.writeUInt8(8, 8); // 8 bits per channel
  ihdrData.writeUInt8(6, 9); // RGBA
  ihdrData.writeUInt8(0, 10); // deflate
  ihdrData.writeUInt8(0, 11); // filter 0
  ihdrData.writeUInt8(0, 12); // no interlace
  const ihdrChunk = makeChunk('IHDR', ihdrData);

  // Uncompressed scanlines: each row = 1 byte filter type (0) + width * 4 bytes RGBA
  const rawData = Buffer.alloc((1 + width * 4) * height);
  
  for (let y = 0; y < height; y++) {
    const rowOffset = y * (1 + width * 4);
    rawData.writeUInt8(0, rowOffset); // Filter type: None
    for (let x = 0; x < width; x++) {
      const pixelOffset = rowOffset + 1 + x * 4;
      const [r, g, b, a] = drawFn(x, y, width, height);
      rawData.writeUInt8(r, pixelOffset);
      rawData.writeUInt8(g, pixelOffset + 1);
      rawData.writeUInt8(b, pixelOffset + 2);
      rawData.writeUInt8(a, pixelOffset + 3);
    }
  }

  const compressedData = zlib.deflateSync(rawData, { level: 9 });
  const idatChunk = makeChunk('IDAT', compressedData);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// Icon drawing function: Zinc-950 dark background (#09090b), rounded square / subtle glow, neon green athlete (#39FF14), cyan accent (#06B6D4)
function drawHandstandBadge(x, y, width, height) {
  const nx = x / width;
  const ny = y / height;
  const cx = 0.5;
  const cy = 0.5;
  const distCenter = Math.hypot(nx - cx, ny - cy);

  // Background color: Zinc-950 (#09090b) = [9, 9, 11]
  let r = 9, g = 9, b = 11, a = 255;

  // Outer border ring at radius ~0.42
  if (distCenter >= 0.41 && distCenter <= 0.44) {
    // Neon arc on top and cyan on bottom
    if (ny < 0.5) {
      return [57, 255, 20, 255]; // Neon green
    } else {
      return [6, 182, 212, 255]; // Cyan
    }
  }

  // Soft ambient glow inside ring
  if (distCenter < 0.41) {
    const glow = Math.max(0, 1 - distCenter / 0.41);
    r = Math.min(255, r + Math.floor(glow * 15));
    g = Math.min(255, g + Math.floor(glow * 40));
    b = Math.min(255, b + Math.floor(glow * 25));
  }

  // Floor bar: cyan (#06B6D4) at ny ~0.76 to 0.79, nx from 0.36 to 0.64
  if (ny >= 0.76 && ny <= 0.79 && nx >= 0.36 && nx <= 0.64) {
    return [6, 182, 212, 255];
  }

  // Hands & Arms: two vertical lines going up from floor (0.76) to shoulders (0.56)
  // Left arm around nx = 0.44, Right arm around nx = 0.56
  const armThickness = 0.022;
  const isLeftArm = Math.abs(nx - 0.44) <= armThickness && ny >= 0.56 && ny <= 0.76;
  const isRightArm = Math.abs(nx - 0.56) <= armThickness && ny >= 0.56 && ny <= 0.76;
  if (isLeftArm || isRightArm) {
    return [57, 255, 20, 255];
  }

  // Head: circle at (0.50, 0.64) with cyan accent
  const headDist = Math.hypot(nx - 0.50, ny - 0.64);
  if (headDist <= 0.04) {
    return [6, 182, 212, 255];
  }

  // Torso: from ny 0.38 to 0.56, tapering from 0.42-0.58 down to 0.45-0.55
  if (ny >= 0.38 && ny <= 0.56) {
    const t = (ny - 0.38) / (0.56 - 0.38);
    const halfWidth = 0.05 + 0.03 * t;
    if (Math.abs(nx - 0.50) <= halfWidth) {
      return [57, 255, 20, 255];
    }
  }

  // Legs: together straight up from ny 0.20 to 0.38
  if (ny >= 0.20 && ny <= 0.38) {
    if (Math.abs(nx - 0.50) <= 0.045) {
      return [57, 255, 20, 255];
    }
  }

  // Pointed toes / crown accent at ny 0.15 to 0.20
  if (ny >= 0.15 && ny < 0.20) {
    const toeWidth = (ny - 0.15) * 0.7;
    if (Math.abs(nx - 0.50) <= toeWidth) {
      return [57, 255, 20, 255];
    }
  }

  return [r, g, b, a];
}

if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

console.log('Generating PWA icons...');
const icon192 = createPng(192, 192, drawHandstandBadge);
fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), icon192);
console.log('✔ Generated public/pwa-192x192.png');

const icon512 = createPng(512, 512, drawHandstandBadge);
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), icon512);
console.log('✔ Generated public/pwa-512x512.png');

const appleIcon = createPng(180, 180, drawHandstandBadge);
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), appleIcon);
console.log('✔ Generated public/apple-touch-icon.png');
console.log('Done!');

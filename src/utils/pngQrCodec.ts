import jsQR from 'jsqr';
import LZString from 'lz-string';
import QRCode from 'qrcode';
import type { CircuitProject } from '../engine/types';
import { parseProjectJson } from './storage';

// Từ khóa chunk metadata PNG chuẩn tEXt (ASCII-only theo đặc tả PNG)
export const PNG_META_KEYWORD = 'MachKyCircuit';
// Tiền tố định danh dữ liệu nén Base64 (tương thích ASCII trong QR & PNG tEXt)
export const QR_PAYLOAD_PREFIX = 'MK1:';
// Giới hạn dung lượng tối đa an toàn cho 1 mã QR đơn (Version 40, mức ECC L = 2953 bytes nhị phân)
export const QR_MAX_BYTES = 2953;

// Bảng tra CRC32 chuẩn ISO 3309 để ghi chunk PNG hợp lệ
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeUint32BE(arr: Uint8Array, offset: number, val: number): void {
  arr[offset] = (val >>> 24) & 0xff;
  arr[offset + 1] = (val >>> 16) & 0xff;
  arr[offset + 2] = (val >>> 8) & 0xff;
  arr[offset + 3] = val & 0xff;
}

function readUint32BE(arr: Uint8Array, offset: number): number {
  return (
    ((arr[offset] << 24) |
      (arr[offset + 1] << 16) |
      (arr[offset + 2] << 8) |
      arr[offset + 3]) >>>
    0
  );
}

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

function isValidPng(bytes: Uint8Array): boolean {
  if (bytes.length < 33) return false;
  for (let i = 0; i < PNG_SIGNATURE.length; i++) {
    if (bytes[i] !== PNG_SIGNATURE[i]) return false;
  }
  return true;
}

function encodeAscii(str: string): Uint8Array {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    out[i] = str.charCodeAt(i) & 0x7f;
  }
  return out;
}

/**
 * Nén JSON dự án mạch thành chuỗi ASCII gọn nhẹ dùng LZString Base64.
 */
export function compressCircuitPayload(project: CircuitProject): {
  payload: string;
  byteLength: number;
  qrSupported: boolean;
} {
  const json = JSON.stringify(project);
  const compressed = LZString.compressToBase64(json);
  const payload = `${QR_PAYLOAD_PREFIX}${compressed}`;
  const byteLength = payload.length; // Base64 + prefix hoàn toàn là ASCII
  return {
    payload,
    byteLength,
    qrSupported: byteLength <= QR_MAX_BYTES,
  };
}

/**
 * Giải nén chuỗi MK1:... hoặc JSON thuần thành CircuitProject hợp lệ.
 */
export function decodeCircuitPayload(raw: string): CircuitProject | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith(QR_PAYLOAD_PREFIX)) {
    const b64 = trimmed.slice(QR_PAYLOAD_PREFIX.length);
    const json = LZString.decompressFromBase64(b64);
    if (!json) return null;
    return parseProjectJson(json);
  }
  if (trimmed.startsWith('{')) {
    return parseProjectJson(trimmed);
  }
  // Thử giải nén trực tiếp LZString phòng trường hợp thiếu tiền tố
  const fallbackJson = LZString.decompressFromBase64(trimmed);
  if (fallbackJson) {
    return parseProjectJson(fallbackJson);
  }
  return null;
}

/**
 * Tạo chunk tEXt chuẩn PNG để nhúng dữ liệu mạch không mất mát ngay trong file ảnh.
 */
export function buildPngTextChunk(keyword: string, text: string): Uint8Array {
  const typeBytes = encodeAscii('tEXt');
  const keyBytes = encodeAscii(keyword);
  const valBytes = encodeAscii(text);
  const dataLen = keyBytes.length + 1 + valBytes.length;

  const chunk = new Uint8Array(4 + 4 + dataLen + 4);
  writeUint32BE(chunk, 0, dataLen);
  chunk.set(typeBytes, 4);
  chunk.set(keyBytes, 8);
  chunk[8 + keyBytes.length] = 0; // Byte NULL phân tách keyword và value
  chunk.set(valBytes, 8 + keyBytes.length + 1);

  const crcData = chunk.subarray(4, 8 + dataLen);
  writeUint32BE(chunk, 8 + dataLen, crc32(crcData));
  return chunk;
}

/**
 * Chèn chunk tEXt chứa dữ liệu mạch ngay trước chunk IEND của file PNG.
 */
export function injectPngMetadata(
  pngBytes: Uint8Array,
  keyword: string,
  text: string
): Uint8Array {
  if (!isValidPng(pngBytes)) return pngBytes;
  const textChunk = buildPngTextChunk(keyword, text);

  // Tìm vị trí chunk IEND để chèn ngay phía trước
  let offset = 8;
  let insertAt = pngBytes.length;
  while (offset + 8 <= pngBytes.length) {
    const length = readUint32BE(pngBytes, offset);
    const type = String.fromCharCode(
      pngBytes[offset + 4],
      pngBytes[offset + 5],
      pngBytes[offset + 6],
      pngBytes[offset + 7]
    );
    if (type === 'IEND') {
      insertAt = offset;
      break;
    }
    const next = offset + 12 + length;
    if (next <= offset || next > pngBytes.length) break;
    offset = next;
  }

  const out = new Uint8Array(pngBytes.length + textChunk.length);
  out.set(pngBytes.subarray(0, insertAt), 0);
  out.set(textChunk, insertAt);
  out.set(pngBytes.subarray(insertAt), insertAt + textChunk.length);
  return out;
}

/**
 * Đọc metadata mạch từ chunk tEXt hoặc iTXt của file PNG.
 */
export function readPngMetadata(pngBytes: Uint8Array, keyword: string): string | null {
  if (!isValidPng(pngBytes)) return null;
  const decoder = new TextDecoder('utf-8');
  let offset = 8;
  while (offset + 12 <= pngBytes.length) {
    const length = readUint32BE(pngBytes, offset);
    const type = String.fromCharCode(
      pngBytes[offset + 4],
      pngBytes[offset + 5],
      pngBytes[offset + 6],
      pngBytes[offset + 7]
    );
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd > pngBytes.length) break;

    if (type === 'tEXt') {
      const data = pngBytes.subarray(dataStart, dataEnd);
      const nulIdx = data.indexOf(0);
      if (nulIdx > 0) {
        const key = decoder.decode(data.subarray(0, nulIdx));
        if (key === keyword) {
          return decoder.decode(data.subarray(nulIdx + 1));
        }
      }
    } else if (type === 'iTXt') {
      const data = pngBytes.subarray(dataStart, dataEnd);
      const nulIdx = data.indexOf(0);
      if (nulIdx > 0) {
        const key = decoder.decode(data.subarray(0, nulIdx));
        if (key === keyword) {
          const compressionFlag = data[nulIdx + 1] ?? 0;
          if (compressionFlag === 0) {
            // Bỏ qua compressionFlag, compressionMethod, languageTag\0, translatedKeyword\0
            let pos = nulIdx + 3;
            const langEnd = data.indexOf(0, pos);
            if (langEnd >= 0) {
              pos = langEnd + 1;
              const transEnd = data.indexOf(0, pos);
              if (transEnd >= 0) {
                return decoder.decode(data.subarray(transEnd + 1));
              }
            }
          }
        }
      }
    } else if (type === 'IEND') {
      break;
    }

    offset = dataEnd + 4;
  }
  return null;
}

/**
 * Tạo canvas chứa mã QR rõ nét để dán vào góc dưới bên phải ảnh PNG xuất ra.
 */
export async function renderQrCanvas(payload: string, targetSize = 180): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  await QRCode.toCanvas(canvas, payload, {
    width: targetSize,
    margin: 2,
    errorCorrectionLevel: 'L',
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
  return canvas;
}

/**
 * Giải mã QR trên ảnh HTMLImageElement bằng jsQR (ưu tiên quét góc dưới bên phải trước).
 */
function decodeQrFromImage(img: HTMLImageElement): CircuitProject | null {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w < 16 || h < 16) return null;

  const tryRegion = (sx: number, sy: number, sw: number, sh: number, outScale = 1): CircuitProject | null => {
    const cw = Math.max(1, Math.round(sw * outScale));
    const ch = Math.max(1, Math.round(sh * outScale));
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
    const imgData = ctx.getImageData(0, 0, cw, ch);
    const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
      inversionAttempts: 'attemptBoth',
    });
    if (decoded?.data) {
      return decodeCircuitPayload(decoded.data);
    }
    return null;
  };

  // 1) Quét vùng góc dưới bên phải (nơi Mạch Ký đặt mã QR) với nhiều kích thước cửa sổ
  const crops = [
    Math.min(w, h, 480),
    Math.min(w, h, 640),
    Math.round(Math.min(w, h) * 0.45),
  ];
  for (const cropSize of crops) {
    if (cropSize < 40) continue;
    const sx = Math.max(0, w - cropSize);
    const sy = Math.max(0, h - cropSize);
    const found =
      tryRegion(sx, sy, cropSize, cropSize, 1) ??
      tryRegion(sx, sy, cropSize, cropSize, 2);
    if (found) return found;
  }

  // 2) Dự phòng: quét toàn bộ ảnh (nếu người dùng chụp/cắt sát mã QR)
  const maxDim = 1280;
  const fullScale = Math.max(w, h) > maxDim ? maxDim / Math.max(w, h) : 1;
  return tryRegion(0, 0, w, h, fullScale) ?? (fullScale < 1 ? tryRegion(0, 0, w, h, 1) : null);
}

/**
 * Đọc file ảnh PNG và dựng lại dữ liệu mạch:
 * - Ưu tiên 1: metadata chuẩn PNG `tEXt`/`iTXt` (đảm bảo không mất dữ liệu với mạch lớn)
 * - Ưu tiên 2: giải mã trực tiếp mã QR trong ảnh bằng `jsQR` (hoạt động cả khi bị nén/strip metadata)
 */
export async function extractCircuitFromPngFile(file: File): Promise<{
  project: CircuitProject | null;
  source: 'metadata' | 'qr' | null;
}> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  const meta = readPngMetadata(bytes, PNG_META_KEYWORD);
  if (meta) {
    const project = decodeCircuitPayload(meta);
    if (project) {
      return { project, source: 'metadata' };
    }
  }

  // Fallback giải mã trực tiếp từ mã QR trên ảnh
  const blobUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Không thể đọc ảnh PNG'));
      img.src = blobUrl;
    });
    const project = decodeQrFromImage(img);
    if (project) {
      return { project, source: 'qr' };
    }
  } catch {
    // Bỏ qua lỗi giải mã ảnh
  } finally {
    URL.revokeObjectURL(blobUrl);
  }

  return { project: null, source: null };
}

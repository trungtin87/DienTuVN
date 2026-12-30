// Bộ lưu trữ tệp âm thanh cục bộ bằng IndexedDB (fallback in-memory khi chạy môi trường không có DOM)
// và các hàm thuần xử lý ảnh bitmap 32x16 + cắt dòng văn bản cho màn hình OLED SSD1306.

const DB_NAME = 'dientuvn_sd_media_v1';
const STORE_NAME = 'audio_blobs';
const memoryFallback = new Map<string, Blob>();

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveAudioBlob(id: string, blob: Blob): Promise<void> {
  memoryFallback.set(id, blob);
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadAudioBlob(id: string): Promise<Blob | null> {
  const mem = memoryFallback.get(id);
  if (mem) return mem;
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function deleteAudioBlob(id: string): Promise<void> {
  memoryFallback.delete(id);
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export const OLED_BITMAP_W = 32;
export const OLED_BITMAP_H = 16;

/**
 * Chuyển mảng pixel RGBA thành chuỗi bitmap đơn sắc 32x16 ('0'/'1') để hiển thị trực tiếp lên OLED SSD1306.
 */
export function imageDataToBitmap32x16(
  rgba: Uint8ClampedArray | number[],
  width: number,
  height: number,
  threshold = 128
): string {
  if (width <= 0 || height <= 0) {
    return '0'.repeat(OLED_BITMAP_W * OLED_BITMAP_H);
  }
  const bits: string[] = [];
  for (let oy = 0; oy < OLED_BITMAP_H; oy++) {
    const sy = Math.min(height - 1, Math.floor((oy / OLED_BITMAP_H) * height));
    for (let ox = 0; ox < OLED_BITMAP_W; ox++) {
      const sx = Math.min(width - 1, Math.floor((ox / OLED_BITMAP_W) * width));
      const idx = (sy * width + sx) * 4;
      const r = rgba[idx] ?? 0;
      const g = rgba[idx + 1] ?? 0;
      const b = rgba[idx + 2] ?? 0;
      const a = rgba[idx + 3] ?? 255;
      const luma = (0.299 * r + 0.587 * g + 0.114 * b) * (a / 255);
      bits.push(luma >= threshold ? '1' : '0');
    }
  }
  return bits.join('');
}

/**
 * Đọc tệp ảnh từ máy người dùng và nén thành bitmap 32x16 + thumbnail nhỏ gọn.
 */
export function convertImageFileToOledMedia(
  file: File
): Promise<{ bitmap32x16: string; previewDataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Định dạng ảnh không được trình duyệt hỗ trợ.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = OLED_BITMAP_W;
        canvas.height = OLED_BITMAP_H;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Không khởi tạo được canvas xử lý ảnh.'));
          return;
        }
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, OLED_BITMAP_W, OLED_BITMAP_H);
        const scale = Math.min(OLED_BITMAP_W / img.width, OLED_BITMAP_H / img.height);
        const drawW = Math.max(1, Math.round(img.width * scale));
        const drawH = Math.max(1, Math.round(img.height * scale));
        const dx = Math.floor((OLED_BITMAP_W - drawW) / 2);
        const dy = Math.floor((OLED_BITMAP_H - drawH) / 2);
        ctx.drawImage(img, dx, dy, drawW, drawH);
        const data = ctx.getImageData(0, 0, OLED_BITMAP_W, OLED_BITMAP_H);
        const bitmap32x16 = imageDataToBitmap32x16(
          data.data,
          OLED_BITMAP_W,
          OLED_BITMAP_H,
          120
        );

        // Tạo ảnh xem trước nhỏ (96x48) để hiện trong bảng thuộc tính
        const prev = document.createElement('canvas');
        prev.width = 96;
        prev.height = 48;
        const pctx = prev.getContext('2d');
        if (pctx) {
          pctx.imageSmoothingEnabled = false;
          pctx.fillStyle = '#020617';
          pctx.fillRect(0, 0, 96, 48);
          pctx.fillStyle = '#38bdf8';
          for (let y = 0; y < OLED_BITMAP_H; y++) {
            for (let x = 0; x < OLED_BITMAP_W; x++) {
              if (bitmap32x16[y * OLED_BITMAP_W + x] === '1') {
                pctx.fillRect(x * 3, y * 3, 2.6, 2.6);
              }
            }
          }
        }
        resolve({
          bitmap32x16,
          previewDataUrl: prev.toDataURL('image/png'),
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Ngắt văn bản thành các dòng ngắn vừa khít màn hình OLED SSD1306 (mặc định 16 ký tự / dòng, 4 dòng / khung).
 */
export function sliceTextLinesForOled(
  text: string,
  scrollLine = 0,
  linesPerScreen = 4,
  maxCharsPerLine = 16
): { allLines: string[]; visibleLines: string[]; clampedScroll: number } {
  const rawLines = text.replace(/\r\n/g, '\n').split('\n');
  const allLines: string[] = [];
  for (const raw of rawLines) {
    if (!raw.length) {
      allLines.push('');
      continue;
    }
    let idx = 0;
    while (idx < raw.length) {
      allLines.push(raw.slice(idx, idx + maxCharsPerLine));
      idx += maxCharsPerLine;
    }
  }
  const maxScroll = Math.max(0, allLines.length - linesPerScreen);
  const clampedScroll = Math.max(0, Math.min(maxScroll, Math.floor(scrollLine)));
  return {
    allLines,
    visibleLines: allLines.slice(clampedScroll, clampedScroll + linesPerScreen),
    clampedScroll,
  };
}

export function formatSdFileSize(bytes = 0): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

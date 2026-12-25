import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ensureComponentDesignators,
  generateNextDesignator,
  getDesignatorPrefix,
} from '../utils/designator';
import {
  compressCircuitPayload,
  decodeCircuitPayload,
  injectPngMetadata,
  PNG_META_KEYWORD,
  QR_MAX_BYTES,
  readPngMetadata,
} from '../utils/pngQrCodec';
import { parseProjectJson } from '../utils/storage';
import type { CircuitComponent, CircuitProject } from './types';

function makeMinimalPngBytes(): Uint8Array {
  // PNG 1x1 tối giản hợp lệ (signature + IHDR + IDAT + IEND)
  return new Uint8Array([
    137, 80, 78, 71, 13, 10, 26, 10,
    0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0, 144, 119, 83, 222,
    0, 0, 0, 12, 73, 68, 65, 84, 8, 153, 99, 248, 255, 255, 63, 0, 5, 254, 2, 254, 167, 53, 129, 132,
    0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
  ]);
}

test('designator tự động gán tiền tố chuẩn PCB và tăng số không trùng', () => {
  assert.equal(getDesignatorPrefix('resistor'), 'R');
  assert.equal(getDesignatorPrefix('capacitor'), 'C');
  assert.equal(getDesignatorPrefix('led'), 'D');
  assert.equal(getDesignatorPrefix('arduino_uno'), 'U');
  assert.equal(getDesignatorPrefix('switch'), 'SW');

  const comps: CircuitComponent[] = [
    { id: 'r_1', type: 'resistor', x: 0, y: 0, rotation: 0, properties: { designator: 'R1' } },
    { id: 'r_2', type: 'resistor', x: 100, y: 0, rotation: 0, properties: {} },
    { id: 'sw_1', type: 'switch', x: 200, y: 0, rotation: 0, properties: {} },
    { id: 'j_1', type: 'wire_junction', x: 50, y: 0, rotation: 0, properties: {} },
  ];

  assert.equal(generateNextDesignator('resistor', comps), 'R2');
  const normalized = ensureComponentDesignators(comps);
  assert.equal(normalized[0].properties.designator, 'R1');
  assert.equal(normalized[1].properties.designator, 'R2');
  assert.equal(normalized[2].properties.designator, 'SW1');
  assert.equal(normalized[3].properties.designator, undefined);
});

test('storage parseProjectJson giữ nguyên thuộc tính chữ Illustrator, màu tùy chỉnh và nhãn PCB', () => {
  const sample: CircuitProject = {
    project_name: 'mach_test_upgrade',
    version: '1.0',
    components: [
      {
        id: 'led_1',
        type: 'led',
        x: 100,
        y: 120,
        rotation: 0,
        properties: {
          color: 'red',
          customColor: '#a855f7',
          designator: 'D7',
          designatorOffsetX: -20,
          designatorOffsetY: -36,
          designatorColor: '#dc2626',
          designatorSize: 14,
          designatorVisible: true,
        },
      },
      {
        id: 'res_1',
        type: 'resistor',
        x: 200,
        y: 120,
        rotation: 0,
        properties: { resistance: 470 },
      },
    ],
    wires: [
      {
        id: 'w_1',
        from: { componentId: 'res_1', pin: 'p2' },
        to: { componentId: 'led_1', pin: 'anode' },
        color: '#0ea5e9',
      },
    ],
    canvasTexts: [
      {
        id: 'text_1',
        text: 'Nguồn 5V',
        x: 80,
        y: 60,
        fontSize: 22,
        color: '#111827',
        fontFamily: 'serif',
        bold: true,
        italic: true,
        rotation: -15,
        bgColor: '#fef3c7',
        borderColor: '#f59e0b',
      },
    ],
    blocklyState: null,
  };

  const parsed = parseProjectJson(JSON.stringify(sample));
  assert.ok(parsed);
  assert.equal(parsed.components[0].properties.customColor, '#a855f7');
  assert.equal(parsed.components[0].properties.designator, 'D7');
  assert.equal(parsed.components[0].properties.designatorSize, 14);
  assert.equal(parsed.components[1].properties.designator, 'R1');
  assert.equal(parsed.canvasTexts?.[0].fontFamily, 'serif');
  assert.equal(parsed.canvasTexts?.[0].bold, true);
  assert.equal(parsed.canvasTexts?.[0].italic, true);
  assert.equal(parsed.canvasTexts?.[0].rotation, -15);
  assert.equal(parsed.canvasTexts?.[0].bgColor, '#fef3c7');
  assert.equal(parsed.canvasTexts?.[0].borderColor, '#f59e0b');
});

test('pngQrCodec nén/giải nén LZString, nhúng/đọc chunk tEXt và phát hiện vượt dung lượng 1 QR', () => {
  const smallProject: CircuitProject = {
    project_name: 'mach_led_qr',
    version: '1.0',
    components: [
      { id: 'bat_1', type: 'battery_9v', x: 100, y: 100, rotation: 0, properties: { voltage: 9, designator: 'BT1' } },
      { id: 'res_1', type: 'resistor', x: 220, y: 100, rotation: 0, properties: { resistance: 330, designator: 'R1' } },
      { id: 'led_1', type: 'led', x: 340, y: 100, rotation: 0, properties: { color: 'green', designator: 'D1' } },
    ],
    wires: [
      { id: 'w1', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'res_1', pin: 'p1' }, color: '#ef4444' },
    ],
    blocklyState: null,
  };

  const packed = compressCircuitPayload(smallProject);
  assert.equal(packed.qrSupported, true);
  assert.ok(packed.byteLength < QR_MAX_BYTES);

  // Ghi & đọc lại metadata PNG
  const pngWithMeta = injectPngMetadata(makeMinimalPngBytes(), PNG_META_KEYWORD, packed.payload);
  const extractedMeta = readPngMetadata(pngWithMeta, PNG_META_KEYWORD);
  assert.equal(extractedMeta, packed.payload);

  const restored = decodeCircuitPayload(extractedMeta ?? '');
  assert.ok(restored);
  assert.equal(restored.project_name, 'mach_led_qr');
  assert.equal(restored.components.length, 3);
  assert.equal(restored.components[1].properties.designator, 'R1');

  // Kiểm tra trường hợp mạch rất lớn vượt giới hạn 1 QR
  const manyComps: CircuitComponent[] = Array.from({ length: 160 }, (_, idx) => ({
    id: `res_${idx}`,
    type: 'resistor',
    x: (idx * 73) % 1973,
    y: (idx * 127) % 1511,
    rotation: (idx * 90) % 360,
    properties: {
      resistance: 100 + idx * 17,
      label: `Điện trở đặc biệt số ${idx} dùng để thử tải nén dữ liệu`,
      designator: `R${idx + 1}`,
      customColor: `#${((idx * 2654435761) >>> 0).toString(16).slice(0, 6).padStart(6, '0')}`,
    },
  }));
  const largeProject: CircuitProject = {
    project_name: 'mach_qua_lon_qr',
    version: '1.0',
    components: manyComps,
    wires: [],
    blocklyState: null,
  };
  const largePacked = compressCircuitPayload(largeProject);
  assert.equal(largePacked.qrSupported, false);
  const largePng = injectPngMetadata(makeMinimalPngBytes(), PNG_META_KEYWORD, largePacked.payload);
  const restoredLarge = decodeCircuitPayload(readPngMetadata(largePng, PNG_META_KEYWORD) ?? '');
  assert.ok(restoredLarge);
  assert.equal(restoredLarge.components.length, 160);
});

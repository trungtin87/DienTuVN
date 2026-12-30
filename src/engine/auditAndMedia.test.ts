import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COMPONENT_DEFS,
  PALETTE_GROUPS,
  searchComponents,
} from './componentMeta';
import { solveCircuit } from './solver';
import type { CircuitComponent, Wire } from './types';
import { getDesignatorPrefix } from '../utils/designator';
import { imageDataToBitmap32x16, sliceTextLinesForOled } from '../utils/mediaStorage';
import { moveOrthogonalSegment } from '../utils/wireGeometry';

test('kéo lệch đoạn dây từ snapshot originPoints dịch chuyển cả cạnh mượt mà, không nhảy điểm', () => {
  // Đường dây chữ Z: (100,100) -> (200,100) -> (200,200) -> (300,200)
  const originPoints = [
    { x: 100, y: 100 },
    { x: 200, y: 100 },
    { x: 200, y: 200 },
    { x: 300, y: 200 },
  ];
  // Kéo cạnh dọc giữa (segIndex=1) sang x=240 rồi tiếp tục kéo sang x=280 từ cùng originPoints
  const step1 = moveOrthogonalSegment(originPoints, 1, 240, 150, 10);
  const step2 = moveOrthogonalSegment(originPoints, 1, 280, 160, 10);
  assert.deepEqual(step1, [
    { x: 240, y: 100 },
    { x: 240, y: 200 },
  ]);
  assert.deepEqual(step2, [
    { x: 280, y: 100 },
    { x: 280, y: 200 },
  ]);

  // Kéo cạnh ngang duy nhất (2 điểm thẳng): trả về cả hai đầu mút dịch chuyển song song
  const straight = [
    { x: 100, y: 100 },
    { x: 300, y: 100 },
  ];
  const movedStraight = moveOrthogonalSegment(straight, 0, 200, 160, 10);
  assert.deepEqual(movedStraight, [
    { x: 100, y: 160 },
    { x: 300, y: 160 },
  ]);
});

test('mọi chip & cảm biến chủ động không được cấp nguồn đều phải tắt / xuất 0V', () => {
  const unpoweredComponents: CircuitComponent[] = [
    { id: 'ic555', type: 'ic_555', x: 0, y: 0, rotation: 0, properties: {} },
    { id: 'rfrx', type: 'rf_rx', x: 200, y: 0, rotation: 0, properties: { channel: 1, signalProtocol: 'rf' } },
    { id: 'rftx', type: 'rf_tx', x: 400, y: 0, rotation: 0, properties: { channel: 1, signalProtocol: 'rf' } },
    { id: 'us', type: 'ultrasonic', x: 600, y: 0, rotation: 0, properties: { distanceCm: 100 } },
    { id: 'plc', type: 'plc_unit', x: 0, y: 200, rotation: 0, properties: { plcRunning: true } },
    { id: 'dht', type: 'dht22', x: 200, y: 200, rotation: 0, properties: { temperatureC: 35, humidityPct: 80 } },
    { id: 'mic', type: 'microphone', x: 400, y: 200, rotation: 0, properties: { micLevel: 0.9 } },
    { id: 'oled', type: 'oled_ssd1306', x: 600, y: 200, rotation: 0, properties: { displayText: 'TEST' } },
    { id: 'esp', type: 'esp32', x: 800, y: 200, rotation: 0, properties: {} },
  ];

  const res = solveCircuit(unpoweredComponents, []);
  assert.equal(res.components.ic555.pinVoltages.out ?? 0, 0, 'ic_555 không nguồn phải xuất 0V');
  assert.equal(res.components.rfrx.pinVoltages.out ?? 0, 0, 'rf_rx không nguồn phải xuất 0V');
  assert.equal(res.components.us.pinVoltages.echo ?? 0, 0, 'ultrasonic không nguồn phải xuất 0V');
  assert.equal(res.components.plc.status, 'off', 'plc_unit không nguồn 24V phải status=off');
  assert.equal(res.components.plc.brightness, 0, 'plc_unit không nguồn không được sáng đèn');
  assert.equal(res.components.plc.pinVoltages.qx0 ?? 0, 0, 'plc_unit không nguồn phải xuất qx0=0V');
  assert.equal(res.components.dht.pinVoltages.data ?? 0, 0, 'dht22 không nguồn phải xuất 0V');
  assert.equal(res.components.mic.pinVoltages.out ?? 0, 0, 'microphone không nguồn phải xuất 0V');
  assert.notEqual(res.components.oled.status, 'on', 'oled_ssd1306 không nguồn không được bật');
  assert.notEqual(res.components.esp.status, 'on', 'esp32 không nguồn không được bật');

  // Kiểm tra khi cấp nguồn: Micro xuất áp tỷ lệ micLevel * 3.3V và ESP32/OLED sáng
  const poweredComponents: CircuitComponent[] = [
    { id: 'bat', type: 'power_supply', x: 0, y: 0, rotation: 0, properties: { voltage: 5 } },
    { id: 'mic', type: 'microphone', x: 160, y: 0, rotation: 0, properties: { micLevel: 0.5 } },
    { id: 'oled', type: 'oled_ssd1306', x: 320, y: 0, rotation: 0, properties: { displayText: 'HI' } },
    { id: 'esp', type: 'esp32', x: 480, y: 0, rotation: 0, properties: { usbPowered: true } },
  ];
  const poweredWires: Wire[] = [
    { id: 'w1', from: { componentId: 'bat', pin: 'pos' }, to: { componentId: 'mic', pin: 'vcc' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'bat', pin: 'neg' }, to: { componentId: 'mic', pin: 'gnd' }, color: '#334155' },
    { id: 'w3', from: { componentId: 'bat', pin: 'pos' }, to: { componentId: 'oled', pin: 'vcc' }, color: '#ef4444' },
    { id: 'w4', from: { componentId: 'bat', pin: 'neg' }, to: { componentId: 'oled', pin: 'gnd' }, color: '#334155' },
  ];
  const pRes = solveCircuit(poweredComponents, poweredWires);
  assert.equal(pRes.components.mic.status, 'on');
  assert.ok(Math.abs((pRes.components.mic.pinVoltages.out ?? 0) - 1.65) < 0.15, 'Micro 50% phải xuất ~1.65V');
  assert.equal(pRes.components.oled.status, 'on');
  assert.equal(pRes.components.esp.status, 'on');
});

test('imageDataToBitmap32x16 và sliceTextLinesForOled xử lý ảnh/văn bản thẻ SD chuẩn', () => {
  // Tạo ảnh RGBA 32x16: nửa trái sáng (255), nửa phải tối (0)
  const w = 32;
  const h = 16;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const val = x < 16 ? 255 : 0;
      rgba[idx] = val;
      rgba[idx + 1] = val;
      rgba[idx + 2] = val;
      rgba[idx + 3] = 255;
    }
  }
  const bmp = imageDataToBitmap32x16(rgba, w, h, 128);
  assert.equal(bmp.length, 512);
  assert.equal(bmp[0], '1');
  assert.equal(bmp[15], '1');
  assert.equal(bmp[16], '0');
  assert.equal(bmp[31], '0');

  const text = 'Dong 1\nDong 2\nDong 3\nDong 4\nDong 5\nDong 6';
  const top = sliceTextLinesForOled(text, 0, 4, 18);
  assert.deepEqual(top.visibleLines, ['Dong 1', 'Dong 2', 'Dong 3', 'Dong 4']);
  const scrolled = sliceTextLinesForOled(text, 99, 4, 18);
  assert.equal(scrolled.clampedScroll, 2);
  assert.deepEqual(scrolled.visibleLines, ['Dong 3', 'Dong 4', 'Dong 5', 'Dong 6']);
});

test('microphone và sd_card có mặt đầy đủ trong thư viện, PCB prefix và tìm kiếm không dấu', () => {
  const paletteSet = new Set(PALETTE_GROUPS.flatMap((g) => g.items));
  assert.ok(COMPONENT_DEFS.microphone);
  assert.ok(COMPONENT_DEFS.sd_card);
  assert.ok(paletteSet.has('microphone'));
  assert.ok(paletteSet.has('sd_card'));
  assert.equal(getDesignatorPrefix('microphone'), 'MIC');
  assert.equal(getDesignatorPrefix('sd_card'), 'SD');

  assert.ok(searchComponents('micro').some((d) => d.type === 'microphone'));
  assert.ok(searchComponents('thu am').some((d) => d.type === 'microphone'));
  assert.ok(searchComponents('the nho').some((d) => d.type === 'sd_card'));
  assert.ok(searchComponents('sd card').some((d) => d.type === 'sd_card'));
});

test('mạch mẫu esp32_media_hub vận hành đúng cả 3 công tắc Mở Nhạc, Mở Micro, Mở Text OLED', async () => {
  const { CIRCUIT_PRESETS } = await import('./presets');
  const preset = CIRCUIT_PRESETS.find((p) => p.id === 'esp32_media_hub');
  assert.ok(preset, 'Phải có preset esp32_media_hub');

  // Kiểm tra dữ liệu mẫu sẵn trên thẻ nhớ SD
  const sdComp = preset.project.components.find((c) => c.id === 'sd_1');
  assert.ok(sdComp);
  const items = sdComp.properties.sdMediaItems ?? [];
  assert.ok(items.some((it) => it.kind === 'text' && (it.textContent?.split('\n').length ?? 0) >= 6));
  assert.ok(items.some((it) => it.kind === 'image' && it.bitmap32x16?.length === 512));

  // Trạng thái mặc định: Nhạc TẮT (không gây ồn), Micro BẬT, OLED Text BẬT, ESP32 & SD có điện 5V
  const defRes = solveCircuit(preset.project.components, preset.project.wires);
  assert.equal(defRes.components.esp_1.status, 'on');
  assert.equal(defRes.components.sd_1.status, 'on');
  assert.equal(defRes.components.oled_1.status, 'on');
  assert.equal(defRes.components.mic_1.status, 'on');
  assert.ok((defRes.components.mic_1.pinVoltages.out ?? 0) > 1.0, 'Micro 40% khi bật phải xuất > 1V');
  assert.equal(defRes.components.spk_1.status, 'off', 'Mặc định sw_nhac mở -> loa phải tắt');

  // Mọi dây nhánh nguồn và hồi mass GND của ESP32/SD/OLED/Micro đều phải mang dòng thực cân bằng KCL và active=true
  const approxMa = (wireId: string, expectedMa: number) => {
    const wr = defRes.wires[wireId];
    assert.ok(wr, `Thiếu kết quả dây ${wireId}`);
    assert.equal(wr.active, true, `Dây ${wireId} phải có active=true để chạy hạt điện tích`);
    assert.ok(
      Math.abs(wr.current * 1000 - expectedMa) < 0.05,
      `Dây ${wireId} kỳ vọng ${expectedMa}mA nhưng nhận ${(wr.current * 1000).toFixed(2)}mA`
    );
  };
  approxMa('w_vcc_main', 23.75);
  approxMa('w_vcc_esp', 5.0);
  approxMa('w_vcc_sd', 6.25);
  approxMa('w_vcc_mic', 6.25);
  approxMa('w_mic_pwr', 6.25);
  approxMa('w_vcc_text', 6.25);
  approxMa('w_text_oled', 6.25);
  approxMa('w_gnd_esp', -5.0);
  approxMa('w_gnd_sd', -6.25);
  approxMa('w_gnd_mic', -6.25);
  approxMa('w_gnd_oled', -6.25);
  approxMa('w_gnd_main', -23.75);

  // Đóng công tắc Mở Nhạc, mở công tắc Micro & Text -> Loa phát 523Hz, Micro & OLED tắt đúng vật lý
  const toggled = preset.project.components.map((c) => {
    if (c.id === 'sw_nhac') return { ...c, properties: { ...c.properties, closed: true } };
    if (c.id === 'sw_mic') return { ...c, properties: { ...c.properties, closed: false } };
    if (c.id === 'sw_text') return { ...c, properties: { ...c.properties, closed: false } };
    return c;
  });
  const onMusicRes = solveCircuit(toggled, preset.project.wires);
  assert.equal(onMusicRes.components.spk_1.status, 'on', 'Bật sw_nhac thì loa phải phát');
  assert.equal(onMusicRes.components.spk_1.speakerFreq, 523);
  assert.equal(onMusicRes.wires.w_vcc_nhac.active, true);
  assert.equal(onMusicRes.wires.w_nhac_spk.active, true);
  assert.equal(onMusicRes.wires.w_gnd_spk.active, true);
  assert.equal(onMusicRes.components.mic_1.pinVoltages.out ?? 0, 0, 'Tắt sw_mic thì Micro OUT = 0V');
  assert.notEqual(onMusicRes.components.oled_1.status, 'on', 'Tắt sw_text thì OLED phải tắt');
});

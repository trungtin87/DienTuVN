import { CATALOG_COMPONENT_DEFS } from './componentMetaCatalog';
import { CONNECTOR_COMPONENT_DEFS } from './componentMetaConnectors';
import { EXTENDED_COMPONENT_DEFS } from './componentMetaExtensions';
import { EXTRA_COMPONENT_DEFS } from './componentMetaExtra';
import { getComponentPins } from './pinoutCatalog';
import type {
  CircuitComponent,
  CircuitComponentProperties,
  ComponentType,
  LedColor,
  PinDefinition,
} from './types';

export type PaletteCategory =
  | 'basic'
  | 'input'
  | 'output'
  | 'power'
  | 'breadboards'
  | 'mcu'
  | 'instruments'
  | 'semi'
  | 'logic'
  | 'ac_power'
  | 'ac_loads'
  | 'wireless'
  | 'hydraulics'
  | 'connectors'
  | 'tools';

export interface ComponentDefinition {
  type: ComponentType;
  name: string;
  shortName: string;
  description: string;
  /** Nhiệm vụ & nguyên lý hoạt động ngắn gọn cho thẻ Wiki */
  function: string;
  /** Ứng dụng thực tế */
  application: string;
  /** Lưu ý an toàn điện (đặc biệt với nguồn 220V / 380V AC) */
  safetyNote?: string;
  /** Từ khóa tìm kiếm nhanh (Shift + Space) */
  keywords: string[];
  category: PaletteCategory;
  width: number;
  height: number;
  pins: PinDefinition[];
  defaultProperties: CircuitComponentProperties;
  idPrefix: string;
}

export const LED_COLOR_MAP: Record<
  LedColor,
  { name: string; hex: string; glow: string; forwardVoltage: number }
> = {
  red: { name: 'Đỏ', hex: '#ef4444', glow: '#f87171', forwardVoltage: 2.0 },
  yellow: { name: 'Vàng', hex: '#eab308', glow: '#facc15', forwardVoltage: 2.1 },
  green: { name: 'Xanh lá', hex: '#10b981', glow: '#34d399', forwardVoltage: 2.2 },
  blue: { name: 'Xanh dương', hex: '#3b82f6', glow: '#60a5fa', forwardVoltage: 3.0 },
};

export const WIRE_COLORS = [
  { name: 'Đỏ (+ / L1)', value: '#ef4444' },
  { name: 'Vàng (L2)', value: '#eab308' },
  { name: 'Xanh dương (L3)', value: '#0284c7' },
  { name: 'Đen (- / N)', value: '#334155' },
  { name: 'Xanh lá', value: '#10b981' },
  { name: 'Cam', value: '#f97316' },
];

export const BREADBOARD_COLS = 8;
export const BREADBOARD_COL_PITCH = 20;
export const BREADBOARD_ROW_PITCH = 20;

function createBreadboardPins(): PinDefinition[] {
  const pins: PinDefinition[] = [];
  const startX = -((BREADBOARD_COLS - 1) * 20) / 2;

  for (let c = 0; c < BREADBOARD_COLS; c++) {
    const x = startX + c * 20;
    pins.push({ id: `tp_${c}`, label: `+${c + 1}`, x, y: -112, dirX: 0, dirY: -1 });
    pins.push({ id: `tn_${c}`, label: `-${c + 1}`, x, y: -96, dirX: 0, dirY: -1 });
  }

  const upperYs = [-72, -56, -40, -24, -8];
  const upperRows = ['a', 'b', 'c', 'd', 'e'];
  for (let c = 0; c < BREADBOARD_COLS; c++) {
    const x = startX + c * 20;
    for (let r = 0; r < 5; r++) {
      pins.push({
        id: `${upperRows[r]}${c + 1}`,
        label: `${upperRows[r].toUpperCase()}${c + 1}`,
        x,
        y: upperYs[r],
        dirX: 0,
        dirY: -1,
      });
    }
  }

  const lowerYs = [16, 32, 48, 64, 80];
  const lowerRows = ['f', 'g', 'h', 'i', 'j'];
  for (let c = 0; c < BREADBOARD_COLS; c++) {
    const x = startX + c * 20;
    for (let r = 0; r < 5; r++) {
      pins.push({
        id: `${lowerRows[r]}${c + 1}`,
        label: `${lowerRows[r].toUpperCase()}${c + 1}`,
        x,
        y: lowerYs[r],
        dirX: 0,
        dirY: 1,
      });
    }
  }

  for (let c = 0; c < BREADBOARD_COLS; c++) {
    const x = startX + c * 20;
    pins.push({ id: `bp_${c}`, label: `+${c + 1}`, x, y: 104, dirX: 0, dirY: 1 });
    pins.push({ id: `bn_${c}`, label: `-${c + 1}`, x, y: 120, dirX: 0, dirY: 1 });
  }

  return pins;
}

export const BREADBOARD_PINS = createBreadboardPins();

export function getBreadboardInternalGroups(): string[][] {
  const groups: string[][] = [];
  groups.push(Array.from({ length: BREADBOARD_COLS }, (_, c) => `tp_${c}`));
  groups.push(Array.from({ length: BREADBOARD_COLS }, (_, c) => `tn_${c}`));
  groups.push(Array.from({ length: BREADBOARD_COLS }, (_, c) => `bp_${c}`));
  groups.push(Array.from({ length: BREADBOARD_COLS }, (_, c) => `bn_${c}`));

  for (let c = 0; c < BREADBOARD_COLS; c++) {
    groups.push(['a', 'b', 'c', 'd', 'e'].map((r) => `${r}${c + 1}`));
    groups.push(['f', 'g', 'h', 'i', 'j'].map((r) => `${r}${c + 1}`));
  }

  return groups;
}

export const COMPONENT_DEFS: Record<ComponentType, ComponentDefinition> = {
  ...EXTRA_COMPONENT_DEFS,
  ...CATALOG_COMPONENT_DEFS,
  ...EXTENDED_COMPONENT_DEFS,
  ...CONNECTOR_COMPONENT_DEFS,
  // ===== CƠ BẢN & NGUỒN DC =====
  battery_9v: {
    type: 'battery_9v',
    name: 'Pin 9V',
    shortName: 'Pin 9V',
    description: 'Nguồn điện áp một chiều 9V cố định hoặc tùy chỉnh.',
    function: 'Cung cấp hiệu điện thế một chiều (DC) ổn định giữa hai cực dương (+) và âm (-).',
    application: 'Nguồn cấp cho mạch thực hành LED, cảm biến, mạch báo trộm, đồng hồ đo.',
    keywords: ['pin', '9v', 'battery', 'nguon dc', 'dien mot chieu'],
    category: 'basic',
    width: 80,
    height: 100,
    pins: [
      { id: 'pos', label: '+', x: -20, y: -60, dirX: 0, dirY: -1 },
      { id: 'neg', label: '-', x: 20, y: -60, dirX: 0, dirY: -1 },
    ],
    defaultProperties: { voltage: 9 },
    idPrefix: 'bat',
  },
  battery_aa: {
    type: 'battery_aa',
    name: 'Pin AA / Nguồn DC',
    shortName: 'Nguồn DC',
    description: 'Nguồn điện áp DC tùy chỉnh (0.5V – 48V).',
    function: 'Tạo nguồn một chiều điều chỉnh linh hoạt (3V, 5V, 12V, 24V) phục vụ mạch điện tử và điều khiển cuộn hút rơ-le.',
    application: 'Bộ nguồn adapter, mạch điều khiển Relay 12V/24V, cấp nguồn cảm biến công nghiệp.',
    keywords: ['pin aa', 'nguon dc', 'power supply', '12v', '24v', '5v', 'adapter'],
    category: 'basic',
    width: 120,
    height: 60,
    pins: [
      { id: 'pos', label: '+', x: 60, y: 0, dirX: 1, dirY: 0 },
      { id: 'neg', label: '-', x: -60, y: 0, dirX: -1, dirY: 0 },
    ],
    defaultProperties: { voltage: 5 },
    idPrefix: 'pwr',
  },
  resistor: {
    type: 'resistor',
    name: 'Điện trở',
    shortName: 'Điện trở',
    description: 'Hạn chế dòng điện theo định luật Ohm (I = U / R).',
    function: 'Cản trở dòng điện, phân áp và bảo vệ linh kiện bán dẫn như LED, chân Base transistor khỏi quá dòng.',
    application: 'Hạn dòng cho đèn LED (220Ω–470Ω), cầu phân áp cảm biến, điện trở kéo lên/xuống.',
    keywords: ['dien tro', 'resistor', 'ohm', 'han dong', 'r'],
    category: 'basic',
    width: 120,
    height: 44,
    pins: [
      { id: 'p1', label: '1', x: -60, y: 0, dirX: -1, dirY: 0 },
      { id: 'p2', label: '2', x: 60, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { resistance: 330 },
    idPrefix: 'res',
  },
  led: {
    type: 'led',
    name: 'Đèn LED',
    shortName: 'Đèn LED',
    description: 'Phát sáng khi phân cực thuận (V_f ≈ 2.0V – 3.0V).',
    function: 'Đi-ốt phát quang chỉ cho dòng điện đi từ Anode (+) sang Cathode (-). Cần điện trở hạn dòng mắc nối tiếp.',
    application: 'Đèn báo nguồn, tín hiệu trạng thái mạch số, chiếu sáng tiết kiệm điện.',
    safetyNote: 'Luôn mắc nối tiếp điện trở hạn dòng để tránh dòng vượt quá 20–30mA làm cháy LED.',
    keywords: ['led', 'den led', 'phat quang', 'diode phat quang'],
    category: 'basic',
    width: 80,
    height: 80,
    pins: [
      { id: 'anode', label: 'A (+)', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'cathode', label: 'K (-)', x: 20, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { color: 'red', forwardVoltage: 2.0, maxCurrent: 0.03 },
    idPrefix: 'led',
  },
  switch: {
    type: 'switch',
    name: 'Công tắc',
    shortName: 'Công tắc',
    description: 'Nhấn trực tiếp để đóng / ngắt mạch điện giữ trạng thái.',
    function: 'Đóng kín hoặc hở đường dẫn điện bằng cơ khí. Khi đóng điện trở ≈ 0Ω, khi mở cách điện hoàn toàn.',
    application: 'Công tắc bật/tắt đèn, khóa nguồn mạch điều khiển.',
    keywords: ['cong tac', 'switch', 'bat tat', 'dong cat'],
    category: 'basic',
    width: 100,
    height: 50,
    pins: [
      { id: 'p1', label: '1', x: -60, y: 0, dirX: -1, dirY: 0 },
      { id: 'p2', label: '2', x: 60, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { closed: true },
    idPrefix: 'sw',
  },
  push_button: {
    type: 'push_button',
    name: 'Nút nhấn',
    shortName: 'Nút nhấn',
    description: 'Nhấn giữ để đóng mạch tạm thời, thả ra tự ngắt.',
    function: 'Tiếp điểm thường mở (NO) tạm thời dẫn điện khi tác động lực.',
    application: 'Nút khởi động (Start), chuông cửa, tín hiệu đầu vào cho vi điều khiển.',
    keywords: ['nut nhan', 'push button', 'button', 'start'],
    category: 'basic',
    width: 80,
    height: 60,
    pins: [
      { id: 'p1', label: '1', x: -60, y: 0, dirX: -1, dirY: 0 },
      { id: 'p2', label: '2', x: 60, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { closed: false },
    idPrefix: 'btn',
  },
  potentiometer: {
    type: 'potentiometer',
    name: 'Biến trở',
    shortName: 'Biến trở',
    description: 'Chiết áp 3 chân điều chỉnh điện trở và phân áp liên tục.',
    function: 'Thay đổi tỷ lệ điện trở giữa chân giữa (W) với hai đầu (1, 2) để tạo điện áp biến thiên từ 0 đến Vcc.',
    application: 'Núm chỉnh âm lượng, độ sáng đèn, giả lập cảm biến Analog cho chân A0 của MCU.',
    keywords: ['bien tro', 'chiet ap', 'potentiometer', 'vr'],
    category: 'basic',
    width: 120,
    height: 80,
    pins: [
      { id: 'p1', label: '1', x: -40, y: 40, dirX: 0, dirY: 1 },
      { id: 'wiper', label: 'W', x: 0, y: 40, dirX: 0, dirY: 1 },
      { id: 'p2', label: '2', x: 40, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { resistance: 1000, position: 0.5 },
    idPrefix: 'pot',
  },
  ldr: {
    type: 'ldr',
    name: 'Quang trở (LDR)',
    shortName: 'Quang trở',
    description: 'Điện trở giảm khi cường độ ánh sáng tăng (0–100%).',
    function: 'Cảm biến ánh sáng bán dẫn: trời tối điện trở rất lớn (~100kΩ), trời sáng điện trở giảm mạnh (~100Ω).',
    application: 'Mạch đèn đường tự bật khi trời tối, rèm cửa tự động, cảm biến sáng nhà thông minh.',
    keywords: ['quang tro', 'ldr', 'cam bien anh sang', 'photoresistor'],
    category: 'basic',
    width: 100,
    height: 60,
    pins: [
      { id: 'p1', label: '1', x: -60, y: 0, dirX: -1, dirY: 0 },
      { id: 'p2', label: '2', x: 60, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { lightLevel: 50 },
    idPrefix: 'ldr',
  },
  capacitor: {
    type: 'capacitor',
    name: 'Tụ điện DC',
    shortName: 'Tụ điện',
    description: 'Tích trữ năng lượng điện trường và lọc phẳng điện áp DC.',
    function: 'Nạp điện khi có nguồn và xả điện qua tải khi ngắt nguồn theo hằng số thời gian τ = R × C.',
    application: 'Lọc nguồn sau cầu diode chỉnh lưu, mạch trễ thời gian (RC), chống nhiễu nguồn.',
    safetyNote: 'Tụ hóa có cực (+) và (-); đấu ngược cực ở điện áp cao có thể gây phù hoặc nổ tụ.',
    keywords: ['tu dien', 'capacitor', 'tu hoa', 'loc nguon', 'uf'],
    category: 'basic',
    width: 80,
    height: 76,
    pins: [
      { id: 'p1', label: '+', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'p2', label: '-', x: 20, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { capacitance: 100 },
    idPrefix: 'cap',
  },

  // ===== BÁN DẪN =====
  diode: {
    type: 'diode',
    name: 'Diode 1N4007',
    shortName: 'Diode',
    description: 'Chỉ dẫn dòng một chiều (A → K), sụt áp thuận ~0.7V.',
    function: 'Cho phép dòng điện đi qua khi Anode cao hơn Cathode khoảng 0.7V và chặn dòng ngược lại.',
    application: 'Chỉnh lưu AC thành DC (nguồn tổ ong, sạc), diode dập xung ngược bảo vệ cuộn hút Relay.',
    keywords: ['diode', '1n4007', 'chinh luu', 'van ban dan'],
    category: 'semi',
    width: 120,
    height: 44,
    pins: [
      { id: 'anode', label: 'A', x: -60, y: 0, dirX: -1, dirY: 0 },
      { id: 'cathode', label: 'K', x: 60, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { forwardVoltage: 0.7 },
    idPrefix: 'dio',
  },
  npn: {
    type: 'npn',
    name: 'Transistor NPN',
    shortName: 'NPN BJT',
    description: 'Công tắc điện tử / khuếch đại dòng (C, B, E).',
    function: 'Dòng nhỏ đi vào chân B (Base) sẽ mở khóa cho dòng lớn gấp β lần chạy từ C (Collector) về E (Emitter).',
    application: 'Kích cuộn hút rơ-le từ chân vi điều khiển, mạch đèn cảm ứng ánh sáng LDR.',
    keywords: ['transistor', 'npn', 'bjt', 'khuech dai', '2n2222', 'c1815'],
    category: 'semi',
    width: 80,
    height: 88,
    pins: [
      { id: 'collector', label: 'C', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'base', label: 'B', x: 0, y: 40, dirX: 0, dirY: 1 },
      { id: 'emitter', label: 'E', x: 20, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { beta: 100 },
    idPrefix: 'q',
  },

  // ===== SỐ & VI ĐIỀU KHIỂN =====
  mcu: {
    type: 'mcu',
    name: 'MCU Mini',
    shortName: 'MCU Mini',
    description: 'Vi điều khiển chạy khối lệnh Blockly (D2–D5, A0, LCD).',
    function: 'Đọc cảm biến Analog (0–1023 tại A0), xuất tín hiệu số 5V/0V (D2–D5) và gửi dữ liệu hiển thị ra màn hình LCD 16x2.',
    application: 'Hệ thống tưới cây tự động, nhà thông minh, điều khiển đóng cắt tải AC an toàn qua Relay.',
    keywords: ['mcu', 'vi dieu khien', 'arduino', 'blockly', 'code', 'lap trinh'],
    category: 'logic',
    width: 140,
    height: 150,
    pins: [
      { id: 'v5', label: '5V', x: -80, y: -40, dirX: -1, dirY: 0 },
      { id: 'gnd', label: 'GND', x: -80, y: 0, dirX: -1, dirY: 0 },
      { id: 'a0', label: 'A0', x: -80, y: 40, dirX: -1, dirY: 0 },
      { id: 'd2', label: 'D2', x: 80, y: -60, dirX: 1, dirY: 0 },
      { id: 'd3', label: 'D3', x: 80, y: -20, dirX: 1, dirY: 0 },
      { id: 'd4', label: 'D4', x: 80, y: 20, dirX: 1, dirY: 0 },
      { id: 'd5', label: 'D5', x: 80, y: 60, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { label: 'MCU Mini' },
    idPrefix: 'mcu',
  },
  logic_and: {
    type: 'logic_and',
    name: 'Cổng AND',
    shortName: 'AND',
    description: 'Ngõ ra 5V khi cả hai ngõ vào đều mức CAO (>2.5V).',
    function: 'Thực hiện phép nhân logic (Q = A · B). Chỉ xuất tín hiệu khi đồng thời thỏa mãn 2 điều kiện.',
    application: 'Mạch khóa liên động an toàn (đủ cửa đóng VÀ bấm nút Start thì máy chạy).',
    keywords: ['and', 'cong and', 'logic', 'ic so'],
    category: 'logic',
    width: 120,
    height: 68,
    pins: [
      { id: 'in1', label: 'A', x: -60, y: -20, dirX: -1, dirY: 0 },
      { id: 'in2', label: 'B', x: -60, y: 20, dirX: -1, dirY: 0 },
      { id: 'out', label: 'Q', x: 60, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: {},
    idPrefix: 'and',
  },
  logic_or: {
    type: 'logic_or',
    name: 'Cổng OR',
    shortName: 'OR',
    description: 'Ngõ ra 5V khi ít nhất một ngõ vào mức CAO (>2.5V).',
    function: 'Thực hiện phép cộng logic (Q = A + B). Kích hoạt khi có bất kỳ đầu vào nào bật.',
    application: 'Mạch báo động kích từ nhiều cảm biến cửa/chuyển động khác nhau.',
    keywords: ['or', 'cong or', 'logic', 'ic so'],
    category: 'logic',
    width: 120,
    height: 68,
    pins: [
      { id: 'in1', label: 'A', x: -60, y: -20, dirX: -1, dirY: 0 },
      { id: 'in2', label: 'B', x: -60, y: 20, dirX: -1, dirY: 0 },
      { id: 'out', label: 'Q', x: 60, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: {},
    idPrefix: 'or',
  },
  logic_not: {
    type: 'logic_not',
    name: 'Cổng NOT',
    shortName: 'NOT',
    description: 'Đảo mức logic: vào CAO → ra 0V, vào THẤP → ra 5V.',
    function: 'Cổng đảo (Inverter) tạo tín hiệu đối nghịch với đầu vào.',
    application: 'Đảo trạng thái đèn báo (chạy/dừng), mạch tạo xung đơn giản.',
    keywords: ['not', 'cong not', 'dao', 'inverter', 'logic'],
    category: 'logic',
    width: 120,
    height: 60,
    pins: [
      { id: 'in1', label: 'A', x: -60, y: 0, dirX: -1, dirY: 0 },
      { id: 'out', label: 'Q', x: 60, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: {},
    idPrefix: 'not',
  },

  // ===== HIỂN THỊ OUTPUT =====
  led_rgb: {
    type: 'led_rgb',
    name: 'LED RGB (4 chân)',
    shortName: 'LED RGB',
    description: 'Pha trộn màu Đỏ – Xanh lá – Xanh dương trực quan.',
    function: 'Tích hợp 3 chip LED màu độc lập (R, G, B) dùng chung một chân COM (Cathode chung hoặc Anode chung).',
    application: 'Đèn báo đa trạng thái, chiếu sáng trang trí, hiển thị mức nhiệt độ/độ ẩm bằng màu.',
    keywords: ['led rgb', 'rgb', '4 chan', 'pha mau', 'led mau'],
    category: 'output',
    width: 100,
    height: 92,
    pins: [
      { id: 'r', label: 'R', x: -40, y: 40, dirX: 0, dirY: 1 },
      { id: 'com', label: 'C', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'g', label: 'G', x: 20, y: 40, dirX: 0, dirY: 1 },
      { id: 'b', label: 'B', x: 40, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { commonType: 'cathode', label: 'LED RGB' },
    idPrefix: 'rgb',
  },
  led_7seg: {
    type: 'led_7seg',
    name: 'LED 7 đoạn',
    shortName: 'LED 7 đoạn',
    description: 'Hiển thị chữ số từ 0–9 bằng 7 thanh LED (a–g).',
    function: 'Gồm 7 thanh LED bố trí hình số 8 nối chung chân COM (Cathode hoặc Anode). Cấp điện thanh nào thanh đó sáng.',
    application: 'Đồng hồ số, bộ đếm sản phẩm công nghiệp, hiển thị nhiệt độ lò sấy.',
    keywords: ['led 7 doan', 'led 7', '7 segment', '7seg', 'so'],
    category: 'output',
    width: 100,
    height: 120,
    pins: [
      { id: 'a', label: 'a', x: -40, y: -60, dirX: 0, dirY: -1 },
      { id: 'b', label: 'b', x: -20, y: -60, dirX: 0, dirY: -1 },
      { id: 'com', label: 'C', x: 0, y: -60, dirX: 0, dirY: -1 },
      { id: 'f', label: 'f', x: 20, y: -60, dirX: 0, dirY: -1 },
      { id: 'g', label: 'g', x: 40, y: -60, dirX: 0, dirY: -1 },
      { id: 'e', label: 'e', x: -40, y: 60, dirX: 0, dirY: 1 },
      { id: 'd', label: 'd', x: -20, y: 60, dirX: 0, dirY: 1 },
      { id: 'c', label: 'c', x: 20, y: 60, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { commonType: 'cathode', label: '7-SEG' },
    idPrefix: 'seg',
  },
  led_matrix_custom: {
    type: 'led_matrix_custom',
    name: 'Ma trận LED tùy chỉnh',
    shortName: 'Ma trận LED',
    description: 'Ma trận LED dot quang báo với kích thước hàng/cột tùy chỉnh.',
    function: 'Hiển thị ký tự, biểu tượng và thông báo bằng ma trận ô LED có thể cấu hình.',
    application: 'Bảng quang báo, bảng điểm, hiển thị trạng thái và biển thông tin.',
    keywords: ['led matrix', 'ma tran led', 'quang bao', 'dot matrix', 'bang led'],
    category: 'output',
    width: 200,
    height: 140,
    pins: [
      { id: 'vcc', label: 'VCC', x: -40, y: 70, dirX: 0, dirY: 1 },
      { id: 'gnd', label: 'GND', x: -20, y: 70, dirX: 0, dirY: 1 },
      { id: 'din', label: 'DIN', x: 20, y: 70, dirX: 0, dirY: 1 },
      { id: 'clk', label: 'CLK', x: 40, y: 70, dirX: 0, dirY: 1 },
    ],
    defaultProperties: {
      matrixCols: 8,
      matrixRows: 8,
      matrixPattern: '11111111\n11111111\n11111111\n11111111\n11111111\n11111111\n11111111\n11111111',
      matrixColor: '#ef4444',
      label: 'LED MATRIX',
    },
    idPrefix: 'mx',
  },
  lcd_16x2: {
    type: 'lcd_16x2',
    name: 'Màn hình LCD 16x2',
    shortName: 'LCD 16x2',
    description: 'Hiển thị 2 dòng × 16 ký tự từ khối lệnh Blockly MCU.',
    function: 'Màn hình tinh thể lỏng giao tiếp I2C (VCC, GND, SDA, SCL) nhận nội dung chữ trực tiếp từ khối lệnh "In chữ ra LCD".',
    application: 'Hiển thị giá trị cảm biến ánh sáng, nhiệt độ, trạng thái relay/động cơ trong tủ điện.',
    keywords: ['lcd', 'lcd 16x2', 'man hinh', 'display', 'i2c', 'in chu'],
    category: 'output',
    width: 180,
    height: 100,
    pins: [
      { id: 'vcc', label: '5V', x: -100, y: -20, dirX: -1, dirY: 0 },
      { id: 'gnd', label: 'GND', x: -100, y: 20, dirX: -1, dirY: 0 },
      { id: 'sda', label: 'SDA', x: 100, y: -20, dirX: 1, dirY: 0 },
      { id: 'scl', label: 'SCL', x: 100, y: 20, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { label: 'LCD 16x2' },
    idPrefix: 'lcd',
  },

  // ===== NGUỒN & BẢO VỆ AC =====
  ac_source_1p: {
    type: 'ac_source_1p',
    name: 'Nguồn AC 1 pha 220V',
    shortName: 'AC 220V',
    description: 'Nguồn điện xoay chiều dân dụng 220V RMS – 50Hz (L, N).',
    function: 'Cấp điện áp xoay chiều hình sin 50Hz giữa dây pha nóng (L) và dây trung tính (N).',
    application: 'Lưới điện gia đình Việt Nam cấp cho đèn chiếu sáng, quạt, máy bơm, bộ nguồn tổ ong.',
    safetyNote: 'CẢNH GIÁC: 220V AC gây nguy hiểm tính mạng! Thực tế luôn phải ngắt CB trước khi đấu nối và dùng Relay/Contactor cách ly với mạch MCU 5V.',
    keywords: ['ac', '220v', '1 pha', 'nguon ac', 'xoay chieu', 'l n'],
    category: 'ac_power',
    width: 100,
    height: 88,
    pins: [
      { id: 'l', label: 'L', x: 60, y: -20, dirX: 1, dirY: 0 },
      { id: 'n', label: 'N', x: 60, y: 20, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { voltage: 220, frequency: 50, label: 'AC 220V' },
    idPrefix: 'ac1',
  },
  ac_source_3p: {
    type: 'ac_source_3p',
    name: 'Nguồn AC 3 pha 380V',
    shortName: 'AC 380V',
    description: 'Nguồn điện công nghiệp 3 pha (L1, L2, L3, N) – 50Hz.',
    function: 'Cấp 3 dây pha lệch nhau 120° (áp dây 380V, áp pha 220V so với dây trung tính N).',
    application: 'Cấp nguồn động cơ 3 pha, máy nén khí, băng tải và tủ điện công nghiệp.',
    safetyNote: 'NGUY HIỂM CAO: Điện áp dây 380V AC có thể gây bỏng hồ quang và điện giật tử vong. Chỉ thao tác qua thiết bị bảo vệ CB 3P & Contactor.',
    keywords: ['ac', '380v', '3 pha', 'cong nghiep', 'l1 l2 l3', 'xoay chieu'],
    category: 'ac_power',
    width: 112,
    height: 120,
    pins: [
      { id: 'l1', label: 'L1', x: 60, y: -40, dirX: 1, dirY: 0 },
      { id: 'l2', label: 'L2', x: 60, y: -20, dirX: 1, dirY: 0 },
      { id: 'l3', label: 'L3', x: 60, y: 20, dirX: 1, dirY: 0 },
      { id: 'n', label: 'N', x: 60, y: 40, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { voltage: 380, frequency: 50, label: '3P 380V' },
    idPrefix: 'ac3',
  },
  cb_1p: {
    type: 'cb_1p',
    name: 'CB / Aptomat 1 pha',
    shortName: 'CB 1P',
    description: 'Đóng cắt & tự nhảy (Trip) khi quá tải hoặc ngắn mạch.',
    function: 'Cầu dao tự động 1P+N bảo vệ đường dây AC 220V. Nhấn trực tiếp để gạt BẬT/TẮT; tự động ngắt khi dòng vượt định mức (mặc định 16A).',
    application: 'Tủ điện gia đình, bảo vệ nhánh đèn chiếu sáng, ổ cắm và nguồn vào mạch Relay.',
    safetyNote: 'Luôn kiểm tra và khắc phục nguyên nhân ngắn mạch trước khi gạt lại cần CB.',
    keywords: ['cb', 'aptomat', 'mcb', '1 pha', 'cau dao', 'bao ve', 'trip'],
    category: 'ac_power',
    width: 88,
    height: 100,
    pins: [
      { id: 'l_in', label: 'L in', x: -20, y: -60, dirX: 0, dirY: -1 },
      { id: 'n_in', label: 'N in', x: 20, y: -60, dirX: 0, dirY: -1 },
      { id: 'l_out', label: 'L out', x: -20, y: 60, dirX: 0, dirY: 1 },
      { id: 'n_out', label: 'N out', x: 20, y: 60, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { closed: true, tripCurrent: 16, tripped: false, label: 'CB 16A' },
    idPrefix: 'cb1',
  },
  cb_3p: {
    type: 'cb_3p',
    name: 'CB / Aptomat 3 pha',
    shortName: 'CB 3P',
    description: 'Bảo vệ quá tải & ngắn mạch cho lưới điện 3 pha 380V.',
    function: 'Cầu dao tự động 3 cực cắt đồng thời cả 3 pha L1-L2-L3 khi xảy ra sự cố quá dòng hoặc chập pha.',
    application: 'Aptomat tổng tủ điện công nghiệp, bảo vệ nhánh động cơ 3 pha trước khởi động từ.',
    safetyNote: 'Cắt CB 3P đồng thời ngắt toàn bộ 3 pha, tránh tình trạng chạy mất pha làm cháy động cơ.',
    keywords: ['cb', 'aptomat', 'mcb', 'mccb', '3 pha', 'cau dao', '3p'],
    category: 'ac_power',
    width: 112,
    height: 100,
    pins: [
      { id: 'l1_in', label: 'L1', x: -40, y: -60, dirX: 0, dirY: -1 },
      { id: 'l2_in', label: 'L2', x: 0, y: -60, dirX: 0, dirY: -1 },
      { id: 'l3_in', label: 'L3', x: 40, y: -60, dirX: 0, dirY: -1 },
      { id: 'l1_out', label: 'T1', x: -40, y: 60, dirX: 0, dirY: 1 },
      { id: 'l2_out', label: 'T2', x: 0, y: 60, dirX: 0, dirY: 1 },
      { id: 'l3_out', label: 'T3', x: 40, y: 60, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { closed: true, tripCurrent: 25, tripped: false, label: 'CB 3P' },
    idPrefix: 'cb3',
  },
  relay: {
    type: 'relay',
    name: 'Rơ-le trung gian (Relay)',
    shortName: 'Relay',
    description: 'Cuộn hút DC (5V/12V/24V) cách ly đóng cắt tiếp điểm AC.',
    function: 'Khi cấp đủ áp vào cuộn hút (A1–A2), lực từ hút tiếp điểm chuyển mạch COM→NO (thường mở) và nhả COM→NC (thường đóng).',
    application: 'Dùng tín hiệu 5V yếu từ MCU Mini đóng cắt an toàn bóng đèn 220V AC hoặc quạt điện.',
    safetyNote: 'Cách ly hoàn toàn giữa mạch điều khiển DC (A1–A2) và mạch động lực AC (COM–NO–NC).',
    keywords: ['relay', 'ro le', 'role', 'trung gian', '5v', '12v', '24v', 'cach ly', 'no nc'],
    category: 'ac_power',
    width: 120,
    height: 100,
    pins: [
      { id: 'a1', label: 'A1', x: -60, y: -20, dirX: -1, dirY: 0 },
      { id: 'a2', label: 'A2', x: -60, y: 20, dirX: -1, dirY: 0 },
      { id: 'com', label: 'COM', x: 60, y: 0, dirX: 1, dirY: 0 },
      { id: 'no', label: 'NO', x: 60, y: -40, dirX: 1, dirY: 0 },
      { id: 'nc', label: 'NC', x: 60, y: 40, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { coilVoltage: 5, label: 'Relay 5V' },
    idPrefix: 'ry',
  },
  contactor: {
    type: 'contactor',
    name: 'Khởi động từ (Contactor)',
    shortName: 'Contactor',
    description: 'Đóng cắt đồng thời 3 pha động lực AC bằng cuộn hút.',
    function: 'Tương tự rơ-le nhưng chịu dòng lớn: cấp điện cho cuộn hút (A1–A2) sẽ đóng đồng thời 3 tiếp điểm động lực L1-T1, L2-T2, L3-T3.',
    application: 'Khởi động/dừng động cơ 3 pha 380V, hệ thống bơm nước, thang máy, điều khiển công suất lớn.',
    safetyNote: 'Luôn dùng CB 3 pha đặt phía trước Contactor để bảo vệ ngắn mạch và quá tải.',
    keywords: ['contactor', 'khoi dong tu', 'km', '3 pha', 'dong co', 'cuon hut'],
    category: 'ac_power',
    width: 132,
    height: 112,
    pins: [
      { id: 'a1', label: 'A1', x: -80, y: -20, dirX: -1, dirY: 0 },
      { id: 'a2', label: 'A2', x: -80, y: 20, dirX: -1, dirY: 0 },
      { id: 'l1_in', label: 'L1', x: -40, y: -60, dirX: 0, dirY: -1 },
      { id: 'l2_in', label: 'L2', x: 0, y: -60, dirX: 0, dirY: -1 },
      { id: 'l3_in', label: 'L3', x: 40, y: -60, dirX: 0, dirY: -1 },
      { id: 'l1_out', label: 'T1', x: -40, y: 60, dirX: 0, dirY: 1 },
      { id: 'l2_out', label: 'T2', x: 0, y: 60, dirX: 0, dirY: 1 },
      { id: 'l3_out', label: 'T3', x: 40, y: 60, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { coilVoltage: 24, label: 'KM1' },
    idPrefix: 'km',
  },

  // ===== BIẾN ÁP, THỤ ĐỘNG & TẢI AC =====
  transformer: {
    type: 'transformer',
    name: 'Máy biến áp',
    shortName: 'Biến áp',
    description: 'Hạ áp cách ly từ 220V AC xuống 12V / 24V AC.',
    function: 'Biến đổi điện áp xoay chiều nhờ cảm ứng điện từ giữa cuộn sơ cấp (P1-P2) và cuộn thứ cấp (S1-S2).',
    application: 'Nguồn hạ áp an toàn cho mạch chỉnh lưu Diode + Tụ lọc tạo nguồn DC 12V/24V.',
    safetyNote: 'Phía sơ cấp (P1-P2) nối điện lưới 220V AC nguy hiểm; phía thứ cấp đã được cách ly điện từ.',
    keywords: ['bien ap', 'may bien ap', 'transformer', 'ha ap', '220v', '12v', '24v'],
    category: 'ac_loads',
    width: 120,
    height: 92,
    pins: [
      { id: 'p1', label: 'P1', x: -60, y: -20, dirX: -1, dirY: 0 },
      { id: 'p2', label: 'P2', x: -60, y: 20, dirX: -1, dirY: 0 },
      { id: 's1', label: 'S1', x: 60, y: -20, dirX: 1, dirY: 0 },
      { id: 's2', label: 'S2', x: 60, y: 20, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { voltage: 220, secondaryVoltage: 12, label: 'BA 220/12V' },
    idPrefix: 'tr',
  },
  inductor: {
    type: 'inductor',
    name: 'Cuộn cảm (Inductor)',
    shortName: 'Cuộn cảm',
    description: 'Chống biến thiên dòng điện, cảm kháng X_L = 2πfL.',
    function: 'Dẫn tốt dòng DC (điện trở thuần thấp) nhưng cản trở dòng xoay chiều AC tỷ lệ với độ tự cảm L (mH).',
    application: 'Cuộn lọc nguồn, chấn lưu đèn huỳnh quang, mạch cộng hưởng LC.',
    keywords: ['cuon cam', 'inductor', 'cuon day', 'coil', 'mh', 'xl'],
    category: 'ac_loads',
    width: 120,
    height: 52,
    pins: [
      { id: 'p1', label: '1', x: -60, y: 0, dirX: -1, dirY: 0 },
      { id: 'p2', label: '2', x: 60, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { inductance: 100, label: 'L1' },
    idPrefix: 'ind',
  },
  ac_capacitor: {
    type: 'ac_capacitor',
    name: 'Tụ điện AC / Tụ bù',
    shortName: 'Tụ AC',
    description: 'Tụ không phân cực cho AC, dung kháng X_C = 1/(2πfC).',
    function: 'Chặn dòng DC, dẫn dòng AC theo điện dung (µF) giúp lệch pha khởi động động cơ hoặc bù hệ số công suất cosφ.',
    application: 'Tụ đề quạt/động cơ 1 pha, tủ tụ bù công suất phản kháng công nghiệp.',
    safetyNote: 'Tụ AC tích điện áp đỉnh (~310V khi nối 220V). Phải xả điện trước khi chạm vào hai đầu tụ.',
    keywords: ['tu ac', 'tu bu', 'tu de', 'capacitor ac', 'khong phan cuc'],
    category: 'ac_loads',
    width: 100,
    height: 56,
    pins: [
      { id: 'p1', label: '1', x: -60, y: 0, dirX: -1, dirY: 0 },
      { id: 'p2', label: '2', x: 60, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { capacitance: 20, label: 'C_AC' },
    idPrefix: 'cac',
  },
  ac_lamp: {
    type: 'ac_lamp',
    name: 'Bóng đèn AC 220V',
    shortName: 'Đèn AC',
    description: 'Tải chiếu sáng xoay chiều công suất W (220V RMS).',
    function: 'Chuyển đổi điện năng xoay chiều thành quang năng (độ sáng tỷ lệ công suất và điện áp cấp vào).',
    application: 'Chiếu sáng dân dụng, nhà xưởng, đóng cắt qua công tắc hoặc rơ-le từ MCU.',
    safetyNote: 'Không chạm trực tiếp vào đui đèn khi CB đang bật nguồn 220V AC.',
    keywords: ['den ac', 'bong den', 'lamp', '220v', 'chieu sang'],
    category: 'ac_loads',
    width: 80,
    height: 88,
    pins: [
      { id: 'p1', label: 'L', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'p2', label: 'N', x: 20, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { ratedPower: 60, label: 'Đèn 220V' },
    idPrefix: 'lamp',
  },
  motor_1p: {
    type: 'motor_1p',
    name: 'Động cơ AC 1 pha',
    shortName: 'Motor 1P',
    description: 'Quay rotor khi cấp điện AC 220V giữa hai chân L – N.',
    function: 'Biến đổi điện năng AC 1 pha thành cơ năng quay trục.',
    application: 'Quạt công nghiệp, máy bơm nước gia đình, máy xay sinh tố.',
    safetyNote: 'Đảm bảo vỏ động cơ được nối đất bảo vệ (PE) khi vận hành thực tế.',
    keywords: ['dong co', 'motor', '1 pha', 'quat', 'may bom', '220v'],
    category: 'ac_loads',
    width: 96,
    height: 96,
    pins: [
      { id: 'l', label: 'L', x: -20, y: 60, dirX: 0, dirY: 1 },
      { id: 'n', label: 'N', x: 20, y: 60, dirX: 0, dirY: 1 },
      { id: 'p_in', label: 'IN', x: 48, y: 40, dirX: 0, dirY: 1 },
      { id: 'p_out', label: 'OUT', x: 64, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { ratedPower: 750, motorHead: 'none', label: 'Motor 1P' },
    idPrefix: 'm1p',
  },
  motor_3p: {
    type: 'motor_3p',
    name: 'Động cơ AC 3 pha',
    shortName: 'Motor 3P',
    description: 'Động cơ công nghiệp 3 pha 380V (U, V, W). Cảnh báo mất pha.',
    function: 'Tạo từ trường quay từ 3 pha lệch nhau 120° giúp sinh mô-men quay mạnh, hiệu suất cao và phát hiện mất pha.',
    application: 'Băng chuyền nhà máy, máy tiện, máy nén khí, bơm chữa cháy công suất lớn.',
    safetyNote: 'Tuyệt đối tránh chạy mất 1 pha (lệch pha quá lớn sẽ cháy cuộn dây). Luôn bảo vệ qua CB 3P & Contactor.',
    keywords: ['dong co', 'motor', '3 pha', '380v', 'cong nghiep', 'uvw', 'may bom'],
    category: 'ac_loads',
    width: 112,
    height: 112,
    pins: [
      { id: 'u', label: 'U', x: -40, y: -60, dirX: 0, dirY: -1 },
      { id: 'v', label: 'V', x: 0, y: -60, dirX: 0, dirY: -1 },
      { id: 'w', label: 'W', x: 40, y: -60, dirX: 0, dirY: -1 },
      { id: 'p_in', label: 'IN', x: 52, y: 44, dirX: 0, dirY: 1 },
      { id: 'p_out', label: 'OUT', x: 72, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { ratedPower: 1500, motorHead: 'none', label: 'Motor 3P' },
    idPrefix: 'm3p',
  },

  // ===== PHỤ TRỢ & ĐO LƯỜNG =====
  breadboard: {
    type: 'breadboard',
    name: 'Testboard mini',
    shortName: 'Testboard',
    description: 'Tự động nối thông 5 lỗ dọc và 2 thanh nguồn (+, -).',
    function: 'Bảng thử mạch không cần hàn: 5 lỗ cùng cột (A–E hoặc F–J) được nối thông ngầm bên dưới.',
    application: 'Lắp ráp nhanh các mạch thực hành vi điều khiển và cảm biến.',
    keywords: ['breadboard', 'testboard', 'bang cam', 'thu mach'],
    category: 'tools',
    width: 196,
    height: 268,
    pins: BREADBOARD_PINS,
    defaultProperties: { label: 'Breadboard' },
    idPrefix: 'bb',
  },
  multimeter: {
    type: 'multimeter',
    name: 'Đồng hồ vạn năng',
    shortName: 'Đồng hồ',
    description: 'Đo điện áp (V) song song hoặc dòng điện (mA) nối tiếp.',
    function: 'Hỗ trợ đo cả điện áp một chiều (DC) lẫn điện áp hiệu dụng xoay chiều (AC RMS) và cường độ dòng điện.',
    application: 'Kiểm tra nguồn, đo sụt áp linh kiện, chẩn đoán sự cố hở/chập mạch.',
    safetyNote: 'Để thang đo dòng (mA) khi mắc song song vào nguồn sẽ gây ngắn mạch ngay lập tức!',
    keywords: ['dong ho', 'multimeter', 'von ke', 'ampe ke', 'do ap', 'do dong', 'vom'],
    category: 'tools',
    width: 100,
    height: 120,
    pins: [
      { id: 'pos', label: '+', x: -20, y: 60, dirX: 0, dirY: 1 },
      { id: 'neg', label: '-', x: 20, y: 60, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { mode: 'voltage' },
    idPrefix: 'mm',
  },

  // ===== CẢM BIẾN, CƠ CẤU CHẤP HÀNH & TRUYỀN SÓNG KHÔNG DÂY =====
  rf_tx: {
    type: 'rf_tx',
    name: 'Bộ phát sóng RF / IR',
    shortName: 'Phát RF/IR',
    description: 'Phát tín hiệu vô tuyến 433MHz (RF) hoặc tia hồng ngoại (IR) theo kênh.',
    function: 'Khi cấp nguồn VCC–GND (≥ 3V) và chân DATA ở mức CAO (≥ 2.2V), mạch phát sóng mang kèm mã lệnh (0–15) sang bộ thu cùng kênh & giao thức.',
    application: 'Remote điều khiển cửa cuốn, công tắc không dây, truyền lệnh giữa 2 mạch tách biệt hoàn toàn.',
    safetyNote: 'Sóng RF phủ 360° xuyên vật cản nhẹ; tia IR có hướng theo mũi tên xoay của linh kiện.',
    keywords: ['rf', 'ir', 'phat song', 'tx', 'transmitter', 'hong ngoai', 'remote', 'khong day', 'wireless'],
    category: 'wireless',
    width: 100,
    height: 84,
    pins: [
      { id: 'vcc', label: 'VCC', x: -60, y: -20, dirX: -1, dirY: 0 },
      { id: 'data', label: 'DATA', x: -60, y: 0, dirX: -1, dirY: 0 },
      { id: 'gnd', label: 'GND', x: -60, y: 20, dirX: -1, dirY: 0 },
    ],
    defaultProperties: { channel: 1, signalProtocol: 'rf', dataCode: 1, wirelessRange: 560, label: 'TX CH1' },
    idPrefix: 'rftx',
  },
  rf_rx: {
    type: 'rf_rx',
    name: 'Bộ thu & giải mã RF / IR',
    shortName: 'Thu RF/IR',
    description: 'Thu sóng RF/IR cùng kênh, giải mã và xuất tín hiệu 5V ra chân OUT.',
    function: 'Khi cấp nguồn VCC–GND (≥ 3V) và nhận đúng sóng từ bộ phát cùng kênh & giao thức, mạch giải mã mã lệnh và đẩy chân OUT lên mức CAO (5V).',
    application: 'Mạch nhận lệnh bật đèn/động cơ từ xa, cảnh báo chống trộm không dây.',
    keywords: ['rf', 'ir', 'thu song', 'rx', 'receiver', 'giai ma', 'decoder', 'hong ngoai', 'khong day', 'wireless'],
    category: 'wireless',
    width: 100,
    height: 84,
    pins: [
      { id: 'vcc', label: 'VCC', x: -60, y: -20, dirX: -1, dirY: 0 },
      { id: 'gnd', label: 'GND', x: -60, y: 20, dirX: -1, dirY: 0 },
      { id: 'out', label: 'OUT', x: 60, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { channel: 1, signalProtocol: 'rf', label: 'RX CH1' },
    idPrefix: 'rfrx',
  },
  motor_dc: {
    type: 'motor_dc',
    name: 'Động cơ DC',
    shortName: 'Motor DC',
    description: 'Động cơ một chiều quay thuận/nghịch tùy theo chiều cấp cực (+) và (-).',
    function: 'Tốc độ quay tỷ lệ điện áp đặt vào hai chân; đảo cực (+) và (-) sẽ đảo chiều quay rotor.',
    application: 'Xe robot, quạt mini USB, cơ cấu mở cửa tự động.',
    keywords: ['motor dc', 'dong co dc', 'mot chieu', 'quay thuan nghich', 'xe robot'],
    category: 'wireless',
    width: 88,
    height: 88,
    pins: [
      { id: 'pos', label: '+', x: -20, y: 60, dirX: 0, dirY: 1 },
      { id: 'neg', label: '-', x: 20, y: 60, dirX: 0, dirY: 1 },
      { id: 'p_in', label: 'IN', x: 42, y: 36, dirX: 0, dirY: 1 },
      { id: 'p_out', label: 'OUT', x: 56, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { voltage: 9, motorHead: 'none', label: 'Motor DC' },
    idPrefix: 'mdc',
  },
  buzzer: {
    type: 'buzzer',
    name: 'Còi báo Piezo',
    shortName: 'Còi báo',
    description: 'Phát âm thanh cảnh báo (Web Audio) khi cấp áp ≥ 1.5V.',
    function: 'Chuyển đổi tín hiệu điện thành sóng âm ở tần số tùy chỉnh (200–4000 Hz). Có nút tắt tiếng trong Thuộc tính.',
    application: 'Báo động chống trộm, còi cảm biến lùi xe, tín hiệu xác nhận nút nhấn.',
    keywords: ['buzzer', 'coi', 'coi bao', 'piezo', 'am thanh', 'bao dong'],
    category: 'wireless',
    width: 76,
    height: 76,
    pins: [
      { id: 'pos', label: '+', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'neg', label: '-', x: 20, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { frequencyHz: 1200, label: 'Buzzer' },
    idPrefix: 'bz',
  },
  speaker: {
    type: 'speaker',
    name: 'Loa (Bass / Mid / Treble)',
    shortName: 'Loa',
    description: 'Loa điện động chọn được dải tần Bass, Mid hoặc Treble (Web Audio offline).',
    function: 'Phát âm thanh theo dải tần chọn trong Thuộc tính (Bass 95Hz, Mid 850Hz, Treble 4.2kHz) khi cấp áp ≥ 0.8V. Mô phỏng trở kháng 4Ω/8Ω và công suất định mức.',
    application: 'Mạch khuếch đại âm thanh, mạch phân tần loa 3 đường tiếng, báo hiệu âm sắc.',
    keywords: ['loa', 'speaker', 'bass', 'mid', 'treble', 'treb', 'am thanh', 'audio', 'phan tan'],
    category: 'wireless',
    width: 92,
    height: 92,
    pins: [
      { id: 'pos', label: '+', x: -20, y: 60, dirX: 0, dirY: 1 },
      { id: 'neg', label: '-', x: 20, y: 60, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { speakerBand: 'mid', impedance: 8, ratedPower: 10, label: 'Loa' },
    idPrefix: 'spk',
  },
  servo: {
    type: 'servo',
    name: 'Động cơ Servo SG90',
    shortName: 'Servo',
    description: 'Xoay cánh tay góc chính xác từ 0° đến 180° theo điện áp chân SIG (0–5V).',
    function: 'Khi cấp nguồn VCC–GND (≥ 3V), điện áp tại chân SIG (từ biến trở, siêu âm hoặc MCU) được ánh xạ tuyến tính thành góc quay 0°–180°.',
    application: 'Cánh tay robot, barie tự động, khóa cửa thông minh, cơ cấu lái.',
    keywords: ['servo', 'sg90', 'goc quay', 'robot', 'barie', 'canh tay'],
    category: 'wireless',
    width: 96,
    height: 84,
    pins: [
      { id: 'vcc', label: 'VCC', x: -20, y: 60, dirX: 0, dirY: 1 },
      { id: 'sig', label: 'SIG', x: 0, y: 60, dirX: 0, dirY: 1 },
      { id: 'gnd', label: 'GND', x: 20, y: 60, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { servoAngle: 90, label: 'Servo' },
    idPrefix: 'srv',
  },
  ultrasonic: {
    type: 'ultrasonic',
    name: 'Cảm biến siêu âm HC-SR04',
    shortName: 'Siêu âm',
    description: 'Đo khoảng cách vật cản (2–400 cm) và xuất điện áp tỷ lệ ở chân ECHO.',
    function: 'Điều chỉnh thanh trượt khoảng cách trong Thuộc tính; khi cấp nguồn 5V, chân ECHO xuất áp tỷ lệ (0V gần nhất → 5V xa nhất) để đưa vào MCU A0 hoặc Servo.',
    application: 'Robot tránh vật cản, đo mực nước bồn chứa, cảm biến đỗ xe.',
    keywords: ['sieu am', 'ultrasonic', 'hc-sr04', 'hcsr04', 'khoang cach', 'vat can'],
    category: 'wireless',
    width: 116,
    height: 76,
    pins: [
      { id: 'vcc', label: 'VCC', x: -40, y: 40, dirX: 0, dirY: 1 },
      { id: 'trig', label: 'TRIG', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'echo', label: 'ECHO', x: 20, y: 40, dirX: 0, dirY: 1 },
      { id: 'gnd', label: 'GND', x: 40, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { distanceCm: 120, label: 'HC-SR04' },
    idPrefix: 'us',
  },
  water_tank: {
    type: 'water_tank',
    name: 'Bồn chứa nước',
    shortName: 'Bồn nước',
    description: 'Bồn chứa tự động tính kích thước (dài × rộng × cao), độ dày thành và áp suất thủy tĩnh.',
    function: 'Chỉnh thể tích (L) và độ cao đặt bồn (m); nối ống từ bơm vào cổng IN và từ cổng OUT ra van/péc tưới.',
    application: 'Hệ thống bơm nước sinh hoạt, tưới tiêu tự động, tháp nước công nghiệp.',
    keywords: ['bon nuoc', 'tank', 'chua nuoc', 'thuy luc', 'the tich', 'bom'],
    category: 'hydraulics',
    width: 112,
    height: 116,
    pins: [
      { id: 'in', label: 'IN', x: -64, y: -32, dirX: -1, dirY: 0 },
      { id: 'out', label: 'OUT', x: 64, y: 36, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { tankVolumeLiters: 1000, tankElevationM: 4, waterLevelPct: 70, label: 'Bồn 1000L' },
    idPrefix: 'tk',
  },
  underground_tank: {
    type: 'underground_tank',
    name: 'Bể nước ngầm',
    shortName: 'Bể ngầm',
    description: 'Nguồn nước ngầm âm nền vô cực (∞), chỉ có 1 cổng ra OUT để cấp cho cổng hút IN của máy bơm. Áp trọng lực đầu ra = 0 bar.',
    function: 'Mặc định là nguồn nước vô cực (không bao giờ cạn). Nối ống từ cổng OUT của bể ngầm vào cổng IN của máy bơm để bơm hút được nước; có thể tắt chế độ vô cực để thử kịch bản cạn bể.',
    application: 'Mạch nước ngầm, giếng khoan, bể chứa cấp nước liên tục cho hệ thống bơm và tưới tiêu.',
    keywords: ['be ngam', 'be nuoc ngam', 'sump', 'cistern', 'am nen', 'nuoc nguon', 'vo cuc', 'gieng', 'hut bom', 'out'],
    category: 'hydraulics',
    width: 120,
    height: 100,
    pins: [
      { id: 'out', label: 'OUT', x: 64, y: 12, dirX: 1, dirY: 0 },
    ],
    defaultProperties: {
      infiniteSource: true,
      tankVolumeLiters: 2000,
      tankElevationM: -1.5,
      waterLevelPct: 100,
      label: 'Bể ngầm ∞',
    },
    idPrefix: 'bn',
  },
  solenoid_valve: {
    type: 'solenoid_valve',
    name: 'Van điện từ (Solenoid Valve)',
    shortName: 'Van điện từ',
    description: 'Đóng/mở dòng nước tự động bằng cuộn hút điện (24V DC hoặc 220V AC).',
    function: 'Nối dây điện vào 2 chân cuộn hút A1–A2; nối đường ống nước vào IN–OUT. Khi có điện áp định mức, van mở cho nước qua.',
    application: 'Tưới tự động hẹn giờ/PLC, máy lọc nước, cấp nước máy giặt.',
    keywords: ['van dien tu', 'solenoid', 'valve', 'tuoi', 'nuoc', 'ong'],
    category: 'hydraulics',
    width: 96,
    height: 82,
    pins: [
      { id: 'a1', label: 'A1', x: -16, y: -56, dirX: 0, dirY: -1 },
      { id: 'a2', label: 'A2', x: 16, y: -56, dirX: 0, dirY: -1 },
      { id: 'in', label: 'IN', x: -56, y: 12, dirX: -1, dirY: 0 },
      { id: 'out', label: 'OUT', x: 56, y: 12, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { coilVoltage: 24, valveOrificeMm: 15, maxPressureBar: 10, label: 'Van ĐT' },
    idPrefix: 'sv',
  },
  sprinkler_valve: {
    type: 'sprinkler_valve',
    name: 'Van cơ & Péc tưới phun',
    shortName: 'Péc tưới',
    description: 'Chỉnh độ mở van cơ (%), đường kính lỗ péc (mm) và số đầu phun để tính lưu lượng L/h.',
    function: 'Tự tính lưu lượng phun (Q = Cd·A·√(2·ΔP/ρ)) theo áp suất nước cấp từ bồn cao hoặc máy bơm.',
    application: 'Tưới nhỏ giọt, béc phun sương, phun mưa sân vườn và nông nghiệp.',
    keywords: ['pec tuoi', 'bec phun', 'van co', 'sprinkler', 'tuoi cay', 'luu luong'],
    category: 'hydraulics',
    width: 92,
    height: 84,
    pins: [
      { id: 'in', label: 'IN', x: -56, y: 16, dirX: -1, dirY: 0 },
    ],
    defaultProperties: { valveOpenPct: 100, nozzleOrificeMm: 2.5, nozzleCount: 1, maxPressureBar: 6, label: 'Péc tưới' },
    idPrefix: 'pr',
  },
  float_switch: {
    type: 'float_switch',
    name: 'Phao điện chống tràn / chống cạn',
    shortName: 'Phao điện',
    description: 'Công tắc phao tự động đóng/ngắt tiếp điểm COM–NO/NC theo mực nước bồn có độ trễ (hysteresis).',
    function: 'Chế độ Chống tràn: đóng COM–NO khi mực ≤ ngưỡng thấp (bật bơm) và ngắt khi ≥ ngưỡng cao (dừng bơm). Chế độ Chống cạn: bảo vệ bơm chạy khô khi bể hút cạn.',
    application: 'Tự động bơm nước bồn mái, chống tràn bồn inox, bảo vệ máy bơm giếng/bể ngầm.',
    keywords: ['phao dien', 'float switch', 'chong tran', 'chong can', 'tu dong bom', 'muc nuoc', 'radar', 'st70ab'],
    category: 'hydraulics',
    width: 96,
    height: 92,
    pins: [
      { id: 'com', label: 'COM', x: -52, y: -16, dirX: -1, dirY: 0 },
      { id: 'no', label: 'NO', x: 52, y: -26, dirX: 1, dirY: 0 },
      { id: 'nc', label: 'NC', x: 52, y: -2, dirX: 1, dirY: 0 },
    ],
    defaultProperties: {
      floatMode: 'fill',
      floatLowPct: 30,
      floatHighPct: 90,
      waterLevelPct: 50,
      label: 'Phao điện',
    },
    idPrefix: 'fs',
  },
  ground_pe: {
    type: 'ground_pe',
    name: 'Nối đất / Tiếp địa bảo vệ (PE)',
    shortName: 'Nối đất PE',
    description: 'Cọc tiếp địa bảo vệ vỏ thiết bị (PE), mass tín hiệu (GND) hoặc trung tính nối đất (PEN).',
    function: 'Chỉnh điện trở nối đất Rđ (Ω) và kiểu tiếp địa. Hiển thị trạng thái tiếp địa trực tiếp trên sơ đồ điện.',
    application: 'An toàn vỏ động cơ, bơm nước, tủ điện công nghiệp, chống giật kết hợp RCCB.',
    safetyNote: 'Chuẩn tiếp địa dân dụng ≤ 4Ω, công nghiệp thường ≤ 1Ω–4Ω.',
    keywords: ['noi dat', 'tiep dia', 'ground', 'earth', 'pe', 'gnd', 'pen', 'an toan', 'coc tiep dia'],
    category: 'ac_power',
    width: 68,
    height: 76,
    pins: [
      { id: 'pe', label: 'PE', x: 0, y: -40, dirX: 0, dirY: -1 },
    ],
    defaultProperties: {
      groundResistanceOhm: 4,
      groundType: 'pe',
      label: 'PE ≤4Ω',
    },
    idPrefix: 'pe',
  },
  plc_unit: {
    type: 'plc_unit',
    name: 'Bộ điều khiển PLC Compact (4DI / 4DO)',
    shortName: 'PLC Mini',
    description: 'PLC công nghiệp 24V DC gồm 4 ngõ vào %IX0.0–0.3 và 4 ngõ ra %QX0.0–0.3 đồng bộ trực tiếp tab lập trình PLC.',
    function: 'Chạy chương trình IEC 61131-3 (ST / Ladder / Blockly PLC) hiện hành của dự án, sáng đèn báo trạng thái I/O theo thời gian thực.',
    application: 'Điều khiển bơm nước, van điện từ, dây chuyền tự động, mạch tự giữ Start/Stop.',
    keywords: ['plc', 'bo dieu khien', 'tu dong hoa', 'iec 61131', 'ladder', 'st', 'ix', 'qx'],
    category: 'mcu',
    width: 148,
    height: 156,
    pins: [
      { id: 'v24', label: '24V+', x: -80, y: -60, dirX: -1, dirY: 0 },
      { id: 'gnd', label: '0V', x: -80, y: -40, dirX: -1, dirY: 0 },
      { id: 'ix0', label: 'I0.0', x: -80, y: -10, dirX: -1, dirY: 0 },
      { id: 'ix1', label: 'I0.1', x: -80, y: 10, dirX: -1, dirY: 0 },
      { id: 'ix2', label: 'I0.2', x: -80, y: 30, dirX: -1, dirY: 0 },
      { id: 'ix3', label: 'I0.3', x: -80, y: 50, dirX: -1, dirY: 0 },
      { id: 'qx0', label: 'Q0.0', x: 80, y: -30, dirX: 1, dirY: 0 },
      { id: 'qx1', label: 'Q0.1', x: 80, y: -10, dirX: 1, dirY: 0 },
      { id: 'qx2', label: 'Q0.2', x: 80, y: 10, dirX: 1, dirY: 0 },
      { id: 'qx3', label: 'Q0.3', x: 80, y: 30, dirX: 1, dirY: 0 },
    ],
    defaultProperties: {
      plcRunning: true,
      label: 'PLC 4DI/4DO',
    },
    idPrefix: 'plc',
  },
} as Record<ComponentType, ComponentDefinition>;

export const PALETTE_GROUPS: Array<{
  id: PaletteCategory;
  title: string;
  items: ComponentType[];
}> = [
  {
    id: 'basic',
    title: '1. Linh kiện cơ bản',
    items: [
      'resistor',
      'capacitor_nonpol',
      'capacitor',
      'diode',
      'diode_zener',
      'diode_schottky',
      'inductor',
      'crystal',
      'varistor_mov',
      'wire_junction',
    ],
  },
  {
    id: 'input',
    title: '2. Đầu vào & Cảm biến',
    items: [
      'push_button',
      'switch',
      'slideswitch',
      'dip_switch_4',
      'potentiometer',
      'limit_switch',
      'ldr',
      'photodiode',
      'flex_sensor',
      'force_sensor',
      'tilt_sensor',
      'pir_sensor',
      'soil_moisture_sensor',
      'tmp36',
      'ntc',
      'dht22',
      'microphone',
      'ultrasonic',
    ],
  },
  {
    id: 'output',
    title: '3. Đầu ra & Hiển thị',
    items: [
      'led',
      'led_rgb',
      'light_bulb',
      'neopixel',
      'neopixel_ring_12',
      'neopixel_strip_8',
      'motor_dc',
      'servo',
      'buzzer',
      'speaker',
      'led_7seg',
      'led_matrix_custom',
      'lcd_16x2',
      'oled_ssd1306',
    ],
  },
  {
    id: 'power',
    title: '4. Nguồn điện DC',
    items: [
      'battery_9v',
      'battery_aa',
      'battery_1v5',
      'battery_coin_3v',
      'solar_cell',
      'power_supply',
    ],
  },
  {
    id: 'breadboards',
    title: '5. Bo mạch thử nghiệm',
    items: [
      'breadboard',
      'breadboard_large',
    ],
  },
  {
    id: 'mcu',
    title: '6. Vi điều khiển & Thiết bị đo',
    items: [
      'mcu',
      'arduino_uno',
      'esp32',
      'sd_card',
      'plc_unit',
      'multimeter',
      'oscilloscope',
    ],
  },
  {
    id: 'semi',
    title: '7. Bán dẫn, IC & Ổn áp',
    items: [
      'npn',
      'pnp',
      'mosfet_n',
      'mosfet_p',
      'optocoupler',
      'bridge_rectifier',
      'scr',
      'triac',
      'reg_78xx',
      'reg_3v3',
      'ic_555',
      'opamp_lm358',
      'comparator_lm393',
      'driver_l298n',
    ],
  },
  {
    id: 'logic',
    title: '8. Cổng logic cơ bản',
    items: [
      'logic_and',
      'logic_or',
      'logic_not',
      'logic_nand',
      'logic_nor',
      'logic_xor',
      'ic_74hc595',
      'ic_cd4017',
      'ic_cd4511',
    ],
  },
  {
    id: 'ac_power',
    title: '9. Công nghiệp AC & Không dây',
    items: [
      'ac_source_1p',
      'ac_source_3p',
      'cb_1p',
      'cb_3p',
      'fuse',
      'rccb',
      'overload_relay',
      'relay',
      'contactor',
      'ssr',
      'timer_relay',
      'transformer',
      'ac_capacitor',
      'ac_lamp',
      'motor_1p',
      'motor_3p',
      'estop_button',
      'pilot_lamp',
      'vfd_drive',
      'rf_tx',
      'rf_rx',
      'ground_pe',
    ],
  },
  {
    id: 'hydraulics',
    title: '10. Cấp thoát nước',
    items: [
      'water_tank',
      'underground_tank',
      'solenoid_valve',
      'sprinkler_valve',
      'float_switch',
      'submersible_pump_dc',
    ],
  },
  {
    id: 'connectors',
    title: '11. Cổng kết nối & Ổ cắm AC',
    items: [
      'jack_audio_35',
      'jack_dc_barrel',
      'usb_20',
      'usb_30',
      'usb_mini',
      'usb_micro',
      'usb_type_c',
      'lightning_port',
      'pin_header',
      'terminal_block',
      'rj11_jack',
      'rj45_jack',
      'ac_plug_1p',
      'ac_socket_1p',
      'ac_plug_3p',
      'ac_socket_3p',
    ],
  },
];

export const COMPONENT_PALETTE_ORDER: ComponentType[] = PALETTE_GROUPS.flatMap(
  (g) => g.items
);

/**
 * Normalizes Vietnamese text (strips diacritics and maps đ->d) for accent-insensitive Quick Finder search.
 */
export function normalizeVietnameseSearch(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function searchComponents(query: string): ComponentDefinition[] {
  const norm = normalizeVietnameseSearch(query);
  const all = COMPONENT_PALETTE_ORDER.map((t) => COMPONENT_DEFS[t]);
  if (!norm) return all;

  const tokens = norm.split(/\s+/).filter(Boolean);
  const scored: Array<{ def: ComponentDefinition; score: number; index: number }> = [];

  for (let index = 0; index < all.length; index++) {
    const def = all[index];
    const nameNorm = normalizeVietnameseSearch(`${def.name} ${def.shortName}`);
    const shortNorm = normalizeVietnameseSearch(def.shortName);
    const fullNameNorm = normalizeVietnameseSearch(def.name);
    const keywordsNorm = normalizeVietnameseSearch(def.keywords.join(' '));
    const haystack = normalizeVietnameseSearch(
      [def.name, def.shortName, def.description, def.function, def.keywords.join(' ')].join(' ')
    );

    if (!tokens.every((tok) => haystack.includes(tok))) continue;

    let score = 10;
    const exactKeyword = def.keywords.some((k) => normalizeVietnameseSearch(k) === norm);
    if (fullNameNorm === norm || shortNorm === norm) {
      score = 1000;
    } else if (exactKeyword) {
      score = 800;
    } else if (shortNorm.startsWith(norm) || fullNameNorm.startsWith(norm)) {
      score = 600;
    } else if (fullNameNorm.includes(norm) || shortNorm.includes(norm)) {
      score = 500;
    } else if (tokens.every((tok) => nameNorm.includes(tok))) {
      score = 300;
    } else if (keywordsNorm.includes(norm)) {
      score = 220;
    } else if (tokens.every((tok) => keywordsNorm.includes(tok))) {
      score = 140;
    } else {
      score = tokens.reduce(
        (acc, tok) => acc + (nameNorm.includes(tok) ? 30 : keywordsNorm.includes(tok) ? 15 : 0),
        10
      );
    }

    scored.push({ def, score, index });
  }

  scored.sort(
    (a, b) => b.score - a.score || a.def.name.length - b.def.name.length || a.index - b.index
  );
  return scored.map((entry) => entry.def);
}

export function getLdrResistance(lightLevel: number): number {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(lightLevel) ? lightLevel : 50));
  return Math.round(Math.pow(10, 5 - 3 * (clamped / 100)));
}

export function getPinKey(componentId: string, pinId: string): string {
  return `${componentId}:${pinId}`;
}

export function getPinWorldPosition(
  component: CircuitComponent,
  pinId: string
): { x: number; y: number; dirX: number; dirY: number } | null {
  const def = COMPONENT_DEFS[component.type];
  if (!def) return null;
  const activePins = getComponentPins(component, def.pins);
  const pin = activePins.find((p) => p.id === pinId);
  if (!pin) return null;

  const rad = ((component.rotation % 360) * Math.PI) / 180;
  const cos = Math.round(Math.cos(rad));
  const sin = Math.round(Math.sin(rad));

  const scale = component.scale ?? 1;
  const rx = (pin.x * cos - pin.y * sin) * scale;
  const ry = (pin.x * sin + pin.y * cos) * scale;
  const rdx = pin.dirX * cos - pin.dirY * sin;
  const rdy = pin.dirX * sin + pin.dirY * cos;

  return {
    x: component.x + rx,
    y: component.y + ry,
    dirX: rdx,
    dirY: rdy,
  };
}

export function formatResistance(ohms: number): string {
  if (!Number.isFinite(ohms)) return '∞ Ω';
  if (ohms >= 1_000_000) return `${trimNumber(ohms / 1_000_000)} MΩ`;
  if (ohms >= 1_000) return `${trimNumber(ohms / 1_000)} kΩ`;
  return `${trimNumber(ohms)} Ω`;
}

export function formatCurrent(amps: number): string {
  if (!Number.isFinite(amps)) return '0.0 mA';
  const abs = Math.abs(amps);
  if (abs < 1e-6) return '0.0 mA';
  if (abs >= 1) {
    const rounded = Math.abs(Number(amps.toFixed(2))) < 1e-9 ? 0 : amps;
    return `${rounded.toFixed(2)} A`;
  }
  const mA = amps * 1000;
  const absMa = Math.abs(mA);
  if (absMa >= 0.1) {
    const rounded = Math.abs(Number(mA.toFixed(1))) < 1e-9 ? 0 : mA;
    return `${rounded.toFixed(1)} mA`;
  }
  if (absMa >= 0.01) {
    const rounded = Math.abs(Number(mA.toFixed(2))) < 1e-9 ? 0 : mA;
    return `${rounded.toFixed(2)} mA`;
  }
  const uA = amps * 1_000_000;
  const roundedUa = Math.abs(Number(uA.toFixed(1))) < 1e-9 ? 0 : uA;
  return `${roundedUa.toFixed(1)} µA`;
}

export function formatVoltage(volts: number): string {
  if (Math.abs(volts) < 0.005) return '0.00 V';
  if (Math.abs(volts) >= 100) return `${volts.toFixed(1)} V`;
  return `${volts.toFixed(2)} V`;
}

export function formatCapacitance(microFarads: number): string {
  if (microFarads >= 1000) return `${trimNumber(microFarads / 1000)} mF`;
  return `${trimNumber(microFarads)} µF`;
}

function trimNumber(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return parseFloat(n.toFixed(2)).toString();
}

const BAND_COLORS = [
  '#111827',
  '#78350f',
  '#dc2626',
  '#ea580c',
  '#eab308',
  '#16a34a',
  '#2563eb',
  '#7c3aed',
  '#6b7280',
  '#f8fafc',
];

export function getResistorColorBands(ohms: number): [string, string, string, string] {
  const safe = Math.max(1, Math.min(99_000_000, Math.round(ohms)));
  let multiplier = 0;
  let value = safe;
  while (value >= 100) {
    value /= 10;
    multiplier++;
  }
  while (value < 10 && multiplier > -1) {
    value *= 10;
    multiplier--;
  }
  const rounded = Math.round(value);
  const d1 = Math.min(9, Math.max(0, Math.floor(rounded / 10)));
  const d2 = Math.min(9, Math.max(0, rounded % 10));
  const multColor =
    multiplier === -1
      ? '#d4af37'
      : BAND_COLORS[Math.min(9, Math.max(0, multiplier))];
  return [BAND_COLORS[d1], BAND_COLORS[d2], multColor, '#d4af37'];
}

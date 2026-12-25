import type { ComponentDefinition } from './componentMeta';
import type { ComponentType, PinDefinition } from './types';

export function createBreadboardPinsForCols(cols: number): PinDefinition[] {
  const pins: PinDefinition[] = [];
  const startX = -((cols - 1) * 20) / 2;
  for (let c = 0; c < cols; c++) {
    const x = startX + c * 20;
    pins.push({ id: `tp_${c}`, label: `+${c + 1}`, x, y: -120, dirX: 0, dirY: -1 });
    pins.push({ id: `tn_${c}`, label: `-${c + 1}`, x, y: -100, dirX: 0, dirY: -1 });
  }
  const upperYs = [-80, -60, -40, -20, 0];
  const upperRows = ['a', 'b', 'c', 'd', 'e'];
  for (let c = 0; c < cols; c++) {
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
  const lowerYs = [20, 40, 60, 80, 100];
  const lowerRows = ['f', 'g', 'h', 'i', 'j'];
  for (let c = 0; c < cols; c++) {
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
  for (let c = 0; c < cols; c++) {
    const x = startX + c * 20;
    pins.push({ id: `bp_${c}`, label: `+${c + 1}`, x, y: 120, dirX: 0, dirY: 1 });
    pins.push({ id: `bn_${c}`, label: `-${c + 1}`, x, y: 140, dirX: 0, dirY: 1 });
  }
  return pins;
}

export function getBreadboardInternalGroupsForCols(cols: number): string[][] {
  const groups: string[][] = [];
  groups.push(Array.from({ length: cols }, (_, c) => `tp_${c}`));
  groups.push(Array.from({ length: cols }, (_, c) => `tn_${c}`));
  groups.push(Array.from({ length: cols }, (_, c) => `bp_${c}`));
  groups.push(Array.from({ length: cols }, (_, c) => `bn_${c}`));
  for (let c = 0; c < cols; c++) {
    groups.push(['a', 'b', 'c', 'd', 'e'].map((r) => `${r}${c + 1}`));
    groups.push(['f', 'g', 'h', 'i', 'j'].map((r) => `${r}${c + 1}`));
  }
  return groups;
}

export const BREADBOARD_LARGE_COLS = 16;

// Chỉ giữ lại các linh kiện catalog có giá trị thực tế và đầy đủ logic mô phỏng/tương tác
export const CATALOG_COMPONENT_DEFS: Partial<Record<ComponentType, ComponentDefinition>> = {
  // ===== NÚT NỐI DÂY =====
  wire_junction: {
    type: 'wire_junction',
    name: 'Nút nối dây (Chấm nối T)',
    shortName: 'Nút nối',
    description: 'Điểm nối điện (solder dot) cho phép nhiều dây nhánh chụm chung vào cùng một nút.',
    function: 'Kết nối điện đẳng thế cho mọi dây dẫn cắm vào chấm nối này. Bạn cũng có thể nhấn trực tiếp lên bất kỳ đoạn dây nào khi đang kéo dây để tự động tạo nút nối.',
    application: 'Chia nguồn 5V/GND, tạo nhánh T-junction, sắp xếp sơ đồ gọn gàng.',
    keywords: ['nut noi', 'cham noi', 'junction', 'node', 'diem noi', 'noi day', 't junction'],
    category: 'basic',
    width: 24,
    height: 24,
    pins: [{ id: 'p', label: 'J', x: 0, y: 0, dirX: 0, dirY: 0 }],
    defaultProperties: { label: 'J' },
    idPrefix: 'jnc',
  },

  // ===== TỤ GỐM KHÔNG PHÂN CỰC =====
  capacitor_nonpol: {
    type: 'capacitor_nonpol',
    name: 'Tụ điện không phân cực',
    shortName: 'Tụ gốm',
    description: 'Tụ gốm / tụ phim không phân cực hai chân tương đương nhau.',
    function: 'Lọc nhiễu tần số cao (decoupling), ghép tín hiệu AC và chặn thành phần DC mà không cần quan tâm chiều cực.',
    application: 'Tụ lọc 100nF (104) gần chân nguồn IC, tụ dao động thạch anh, mạch lọc âm thanh.',
    keywords: ['capacitor', 'tu dien', 'tu khong phan cuc', 'tu gom', '104', 'ceramic', 'film'],
    category: 'basic',
    width: 80,
    height: 60,
    pins: [
      { id: 'p1', label: '1', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'p2', label: '2', x: 20, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { capacitance: 10, label: 'C' },
    idPrefix: 'cnp',
  },

  // ===== ĐẦU VÀO & CẢM BIẾN =====
  slideswitch: {
    type: 'slideswitch',
    name: 'Công tắc trượt (Slideswitch)',
    shortName: 'Gạt trượt',
    description: 'Công tắc trượt 3 chân SPDT: nhấn để gạt chân giữa (COM) sang T1 hoặc T2.',
    function: 'Chuyển mạch 1 cực 2 ngả (SPDT), luôn nối thông COM với một trong hai đầu T1 hoặc T2.',
    application: 'Chọn chế độ hoạt động (Auto/Manual), công tắc nguồn đồ chơi, chọn điện áp.',
    keywords: ['slideswitch', 'slide switch', 'cong tac truot', 'spdt', 'gat truot'],
    category: 'input',
    width: 96,
    height: 60,
    pins: [
      { id: 't1', label: 'T1', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'com', label: 'COM', x: 0, y: 40, dirX: 0, dirY: 1 },
      { id: 't2', label: 'T2', x: 20, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { switchPos: 0, label: 'SW-S' },
    idPrefix: 'ssw',
  },
  photodiode: {
    type: 'photodiode',
    name: 'Đi-ốt quang (Photodiode)',
    shortName: 'Photodiode',
    description: 'Đi-ốt cảm biến ánh sáng: độ dẫn tăng mạnh theo cường độ sáng chiếu vào.',
    function: 'Chuyển đổi quang năng thành tín hiệu điện tử nhanh, phản hồi nhạy hơn quang trở LDR.',
    application: 'Cảm biến vạch robot, mạch thu tia hồng ngoại tốc độ cao, đo cường độ ánh sáng.',
    keywords: ['photodiode', 'di ot quang', 'diode quang', 'anh sang', 'light sensor'],
    category: 'input',
    width: 100,
    height: 52,
    pins: [
      { id: 'anode', label: 'A', x: -60, y: 0, dirX: -1, dirY: 0 },
      { id: 'cathode', label: 'K', x: 60, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { lightLevel: 50, label: 'PD1' },
    idPrefix: 'phd',
  },
  flex_sensor: {
    type: 'flex_sensor',
    name: 'Cảm biến uốn cong (Flex Sensor)',
    shortName: 'Flex Sensor',
    description: 'Điện trở thay đổi khi uốn cong dải cảm biến (0° thẳng ~10kΩ → 180° cong ~100kΩ).',
    function: 'Dùng trong cầu phân áp để chuyển góc uốn cơ học thành điện áp Analog.',
    application: 'Găng tay điều khiển robot, cảm biến tư thế ngón tay, đo biến dạng.',
    keywords: ['flex sensor', 'cam bien uon cong', 'uon cong', 'bend'],
    category: 'input',
    width: 120,
    height: 44,
    pins: [
      { id: 'p1', label: '1', x: -60, y: 0, dirX: -1, dirY: 0 },
      { id: 'p2', label: '2', x: 60, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { bendAngle: 0, label: 'FLEX' },
    idPrefix: 'flx',
  },
  force_sensor: {
    type: 'force_sensor',
    name: 'Cảm biến lực (Force Sensor / FSR)',
    shortName: 'Force FSR',
    description: 'Điện trở nhạy lực: càng ấn mạnh (0–10N), điện trở càng giảm mạnh.',
    function: 'Không ấn (~100kΩ hở mạch); ấn tối đa 10N giảm xuống ~250Ω.',
    application: 'Phát hiện người ngồi ghế, cân điện tử đơn giản, nút bấm cảm ứng lực.',
    keywords: ['force sensor', 'fsr', 'cam bien luc', 'ap luc', 'force'],
    category: 'input',
    width: 84,
    height: 76,
    pins: [
      { id: 'p1', label: '1', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'p2', label: '2', x: 20, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { forceN: 0, label: 'FSR' },
    idPrefix: 'fsr',
  },
  pir_sensor: {
    type: 'pir_sensor',
    name: 'Cảm biến chuyển động PIR',
    shortName: 'PIR',
    description: 'Cảm biến hồng ngoại thụ động phát hiện chuyển động người (HC-SR501).',
    function: 'Khi cấp nguồn VCC–GND và bật phát hiện chuyển động (hoặc nhấn trực tiếp), chân SIG xuất điện áp 3.3V.',
    application: 'Đèn hành lang tự bật khi có người đi qua, chuông báo trộm gia đình.',
    keywords: ['pir', 'pir sensor', 'cam bien chuyen dong', 'hc-sr501', 'chuyen dong'],
    category: 'input',
    width: 96,
    height: 84,
    pins: [
      { id: 'sig', label: 'SIG', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'vcc', label: 'VCC', x: 0, y: 40, dirX: 0, dirY: 1 },
      { id: 'gnd', label: 'GND', x: 20, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { motionDetected: false, label: 'PIR' },
    idPrefix: 'pir',
  },
  soil_moisture_sensor: {
    type: 'soil_moisture_sensor',
    name: 'Cảm biến độ ẩm đất',
    shortName: 'Độ ẩm đất',
    description: 'Đo độ ẩm đất (0–100%) và xuất điện áp Analog tại chân SIG.',
    function: 'Khi cấp nguồn VCC–GND, chân SIG xuất áp tỷ lệ độ ẩm (0% khô = 4.2V → 100% ướt = 1.2V).',
    application: 'Hệ thống tưới cây tự động cho nông nghiệp thông minh và vườn ban công.',
    keywords: ['soil moisture', 'do am dat', 'cam bien do am dat', 'tuoi cay', 'moisture'],
    category: 'input',
    width: 84,
    height: 92,
    pins: [
      { id: 'vcc', label: 'VCC', x: -20, y: -40, dirX: 0, dirY: -1 },
      { id: 'gnd', label: 'GND', x: 0, y: -40, dirX: 0, dirY: -1 },
      { id: 'sig', label: 'SIG', x: 20, y: -40, dirX: 0, dirY: -1 },
    ],
    defaultProperties: { soilMoisture: 45, label: 'SOIL' },
    idPrefix: 'soil',
  },
  tilt_sensor: {
    type: 'tilt_sensor',
    name: 'Cảm biến nghiêng (Tilt Sensor)',
    shortName: 'Tilt',
    description: 'Công tắc bi nghiêng 2 chân: thẳng đứng đóng mạch, nghiêng hở mạch.',
    function: 'Chứa viên bi kim loại bên trong; nhấn trực tiếp để chuyển đổi trạng thái Thẳng / Nghiêng.',
    application: 'Báo lật xe, báo nghiêng trụ/cột, phát hiện rung lắc đồ vật.',
    keywords: ['tilt sensor', 'cam bien nghieng', 'sw-520d', 'nghieng', 'tilt'],
    category: 'input',
    width: 80,
    height: 76,
    pins: [
      { id: 'p1', label: '1', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'p2', label: '2', x: 20, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { tilted: false, closed: true, label: 'TILT' },
    idPrefix: 'tlt',
  },
  tmp36: {
    type: 'tmp36',
    name: 'Cảm biến nhiệt độ [TMP36]',
    shortName: 'TMP36',
    description: 'Cảm biến nhiệt độ tuyến tính 10mV/°C, Vout = 0.5V + 0.01V × T(°C).',
    function: 'Đo từ -40°C đến 125°C. Khi cấp nguồn VCC–GND, chân Vout xuất 0.75V ở 25°C.',
    application: 'Nhiệt kế số, cảnh báo nhiệt độ máy móc, điều khiển quạt làm mát.',
    keywords: ['tmp36', 'temperature sensor', 'cam bien nhiet do', 'nhiet do', 'lm35'],
    category: 'input',
    width: 76,
    height: 72,
    pins: [
      { id: 'vcc', label: 'VCC', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'vout', label: 'VOUT', x: 0, y: 40, dirX: 0, dirY: 1 },
      { id: 'gnd', label: 'GND', x: 20, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { temperatureC: 25, label: 'TMP36' },
    idPrefix: 'tmp',
  },
  dip_switch_4: {
    type: 'dip_switch_4',
    name: 'Công tắc gạt DIP SPST x 4',
    shortName: 'DIP x 4',
    description: 'Dãy 4 công tắc gạt SPST độc lập (4 bit nhị phân).',
    function: 'Tạo đầu vào số 4-bit (0000–1111) trực tiếp cho mạch logic, bộ cộng hoặc LED 7 đoạn.',
    application: 'Thiết lập mã nhị phân, địa chỉ I2C, thử nghiệm cổng logic.',
    keywords: ['dip switch', 'spst x 4', '4 kenh', 'cong tac gat 4', 'dip 4', 'dip'],
    category: 'input',
    width: 108,
    height: 68,
    pins: [
      { id: 'a1', label: '1', x: -40, y: -40, dirX: 0, dirY: -1 },
      { id: 'a2', label: '2', x: -20, y: -40, dirX: 0, dirY: -1 },
      { id: 'a3', label: '3', x: 20, y: -40, dirX: 0, dirY: -1 },
      { id: 'a4', label: '4', x: 40, y: -40, dirX: 0, dirY: -1 },
      { id: 'b1', label: "1'", x: -40, y: 40, dirX: 0, dirY: 1 },
      { id: 'b2', label: "2'", x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'b3', label: "3'", x: 20, y: 40, dirX: 0, dirY: 1 },
      { id: 'b4', label: "4'", x: 40, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { dipStates: [false, false, false, false], label: 'DIP-4' },
    idPrefix: 'dip4',
  },

  // ===== ĐẦU RA & HIỂN THỊ =====
  light_bulb: {
    type: 'light_bulb',
    name: 'Bóng đèn sợi đốt (Light bulb)',
    shortName: 'Bóng đèn',
    description: 'Bóng đèn sợi đốt DC điện áp thấp (không phân cực, ~48Ω).',
    function: 'Chuyển đổi điện năng thành ánh sáng vàng ấm; sáng mạnh khi điện áp tăng (định mức 3V–12V).',
    application: 'Thí nghiệm mạch nối tiếp/song song cơ bản, đèn pin mini.',
    keywords: ['light bulb', 'bong den soi dot', 'bong den', 'den dc', 'soi dot'],
    category: 'output',
    width: 80,
    height: 88,
    pins: [
      { id: 'p1', label: '1', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'p2', label: '2', x: 20, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { resistance: 48, ratedPower: 3, label: 'Bulb' },
    idPrefix: 'bulb',
  },
  neopixel: {
    type: 'neopixel',
    name: 'Đèn LED NeoPixel đơn',
    shortName: 'NeoPixel',
    description: 'LED RGB địa chỉ WS2812B đơn lẻ điều khiển màu qua chân DIN.',
    function: 'Cấp nguồn 5V–GND để phát sáng màu RGB tùy chỉnh trong bảng Thuộc tính.',
    application: 'Đèn báo đa sắc sắc nét, ghép chuỗi nhiều LED nối tiếp.',
    keywords: ['neopixel', 'ws2812', 'led dia chi', 'rgb don'],
    category: 'output',
    width: 72,
    height: 60,
    pins: [
      { id: 'vcc', label: '5V', x: -40, y: -20, dirX: -1, dirY: 0 },
      { id: 'din', label: 'DIN', x: -40, y: 0, dirX: -1, dirY: 0 },
      { id: 'gnd', label: 'GND', x: -40, y: 20, dirX: -1, dirY: 0 },
      { id: 'dout', label: 'DOUT', x: 40, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { pixelColor: '#22c55e', label: 'NP-1' },
    idPrefix: 'np',
  },
  neopixel_ring_12: {
    type: 'neopixel_ring_12',
    name: 'Vòng LED NeoPixel 12 bóng',
    shortName: 'NeoRing 12',
    description: 'Vòng LED tròn địa chỉ WS2812B gồm 12 bóng RGB lập trình được.',
    function: 'Cấp nguồn 5V–GND để phát sáng toàn bộ vòng LED theo màu tùy chọn.',
    application: 'Đồng hồ LED tròn, đèn trạng thái robot, hiệu ứng ánh sáng mini.',
    keywords: ['neopixel', 'ring', 'vong led', 'ws2812', 'ring 12', '12 bong'],
    category: 'output',
    width: 96,
    height: 96,
    pins: [
      { id: 'vcc', label: '5V', x: -40, y: 60, dirX: 0, dirY: 1 },
      { id: 'gnd', label: 'GND', x: -20, y: 60, dirX: 0, dirY: 1 },
      { id: 'din', label: 'DIN', x: 20, y: 60, dirX: 0, dirY: 1 },
      { id: 'dout', label: 'DOUT', x: 40, y: 60, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { pixelColor: '#a855f7', label: 'NP-R12' },
    idPrefix: 'npr12',
  },
  neopixel_strip_8: {
    type: 'neopixel_strip_8',
    name: 'Dải LED NeoPixel 8 bóng',
    shortName: 'NeoStrip 8',
    description: 'Dải LED địa chỉ WS2812B gồm 8 bóng RGB điều khiển nối tiếp.',
    function: 'Nhận nguồn 5V–GND để hiển thị màu RGB tùy chỉnh trên toàn dải LED.',
    application: 'Trang trí LED đuổi màu, thanh báo mức tín hiệu, đèn viền bàn phím.',
    keywords: ['neopixel', 'strip', 'ws2812', 'dai led', 'strip 8', '8 bong', 'rgb'],
    category: 'output',
    width: 168,
    height: 48,
    pins: [
      { id: 'vcc', label: '5V', x: -80, y: -20, dirX: -1, dirY: 0 },
      { id: 'din', label: 'DIN', x: -80, y: 0, dirX: -1, dirY: 0 },
      { id: 'gnd', label: 'GND', x: -80, y: 20, dirX: -1, dirY: 0 },
      { id: 'dout', label: 'DOUT', x: 80, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { pixelColor: '#38bdf8', label: 'NP-S8' },
    idPrefix: 'nps8',
  },

  // ===== NGUỒN ĐIỆN =====
  battery_1v5: {
    type: 'battery_1v5',
    name: 'Pin 1.5V (AA / AAA)',
    shortName: 'Pin 1.5V',
    description: 'Viên pin tiểu 1.5V DC thông dụng.',
    function: 'Cung cấp nguồn một chiều 1.5V; có thể ghép nối tiếp để tạo 3V, 4.5V, 6V.',
    application: 'Đồng hồ treo tường, remote, đèn pin, mạch thực hành LED điện áp thấp.',
    keywords: ['1.5v battery', 'pin 1.5v', 'pin aa', 'pin tieu', 'battery'],
    category: 'power',
    width: 120,
    height: 52,
    pins: [
      { id: 'neg', label: '-', x: -60, y: 0, dirX: -1, dirY: 0 },
      { id: 'pos', label: '+', x: 60, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { voltage: 1.5, label: '1.5V' },
    idPrefix: 'bat15',
  },
  battery_coin_3v: {
    type: 'battery_coin_3v',
    name: 'Pin cúc áo 3V (CR2032)',
    shortName: 'Pin 3V',
    description: 'Pin nút áo Lithium CR2032 điện áp 3V nhỏ gọn.',
    function: 'Cấp nguồn DC 3V ổn định, dòng xả nhỏ, tuổi thọ lâu.',
    application: 'Thẻ LED phát sáng, cảm biến không dây nhỏ gọn, đồng hồ RTC.',
    keywords: ['coin cell 3v', 'pin cuc ao', 'cr2032', 'pin 3v', 'nut ao'],
    category: 'power',
    width: 76,
    height: 76,
    pins: [
      { id: 'pos', label: '+', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'neg', label: '-', x: 20, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { voltage: 3, label: 'CR2032' },
    idPrefix: 'coin',
  },
  solar_cell: {
    type: 'solar_cell',
    name: 'Pin năng lượng mặt trời (Solar Cell)',
    shortName: 'Solar Cell',
    description: 'Tấm pin quang điện sinh áp DC tỷ lệ với cường độ ánh sáng (0–100%).',
    function: 'Khi trời sáng 100% tạo tối đa ~6V (có thể tùy chỉnh). Khi trời tối 0% điện áp về 0V.',
    application: 'Sạc pin năng lượng mặt trời, đèn sân vườn tự động, trạm thời tiết ngoài trời.',
    keywords: ['solar cell', 'pin nang luong mat troi', 'pin mat troi', 'quang dien', 'solar'],
    category: 'power',
    width: 112,
    height: 76,
    pins: [
      { id: 'pos', label: '+', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'neg', label: '-', x: 20, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { voltage: 6, lightLevel: 80, label: 'SOLAR' },
    idPrefix: 'sol',
  },

  // ===== BO MẠCH THỬ NGHIỆM =====
  breadboard_large: {
    type: 'breadboard_large',
    name: 'Breadboard cỡ lớn (16 cột)',
    shortName: 'Testboard lớn',
    description: 'Bo mạch thử nghiệm cỡ lớn 16 cột cho mạch nhiều IC & linh kiện.',
    function: 'Tự động nối thông 5 lỗ dọc mỗi cột và toàn bộ chiều ngang thanh nguồn (+/-).',
    application: 'Lắp mạch số phức tạp, hệ thống vi điều khiển đa cảm biến.',
    keywords: ['breadboard large', 'breadboard lon', 'testboard lon', 'bo mach'],
    category: 'breadboards',
    width: BREADBOARD_LARGE_COLS * 20 + 28,
    height: 292,
    pins: createBreadboardPinsForCols(BREADBOARD_LARGE_COLS),
    defaultProperties: { label: 'BB Large' },
    idPrefix: 'bbl',
  },

  // ===== VI ĐIỀU KHIỂN =====
  arduino_uno: {
    type: 'arduino_uno',
    name: 'Arduino Uno R3',
    shortName: 'Uno R3',
    description: 'Bo mạch vi điều khiển ATmega328P kinh điển (5V, 3.3V, GND, A0–A3, D2–D13).',
    function: 'Chạy chương trình Blockly trên D2–D5, đọc cảm biến A0 và cấp nguồn 5V / 3.3V chuẩn.',
    application: 'Học tập lập trình nhúng, robot, nhà thông minh IoT, tự động hóa.',
    keywords: ['arduino', 'arduino uno', 'uno r3', 'atmega328p', 'vi dieu khien'],
    category: 'mcu',
    width: 180,
    height: 180,
    pins: [
      { id: 'v5', label: '5V', x: -100, y: -60, dirX: -1, dirY: 0 },
      { id: 'v33', label: '3.3V', x: -100, y: -40, dirX: -1, dirY: 0 },
      { id: 'gnd', label: 'GND', x: -100, y: -20, dirX: -1, dirY: 0 },
      { id: 'a0', label: 'A0', x: -100, y: 0, dirX: -1, dirY: 0 },
      { id: 'a1', label: 'A1', x: -100, y: 20, dirX: -1, dirY: 0 },
      { id: 'a2', label: 'A2', x: -100, y: 40, dirX: -1, dirY: 0 },
      { id: 'a3', label: 'A3', x: -100, y: 60, dirX: -1, dirY: 0 },
      { id: 'd2', label: 'D2', x: 100, y: -60, dirX: 1, dirY: 0 },
      { id: 'd3', label: 'D3', x: 100, y: -40, dirX: 1, dirY: 0 },
      { id: 'd4', label: 'D4', x: 100, y: -20, dirX: 1, dirY: 0 },
      { id: 'd5', label: 'D5', x: 100, y: 0, dirX: 1, dirY: 0 },
      { id: 'd6', label: 'D6', x: 100, y: 20, dirX: 1, dirY: 0 },
      { id: 'd7', label: 'D7', x: 100, y: 40, dirX: 1, dirY: 0 },
      { id: 'd13', label: 'D13', x: 100, y: 60, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { label: 'Uno R3' },
    idPrefix: 'uno',
  },

  // ===== THIẾT BỊ ĐO & NGUỒN =====
  power_supply: {
    type: 'power_supply',
    name: 'Bộ cấp nguồn DC (Power Supply)',
    shortName: 'Power PSU',
    description: 'Bộ nguồn thí nghiệm chỉnh áp DC từ 0V đến 30V.',
    function: 'Cung cấp điện áp một chiều tùy chỉnh ổn định cùng màn hình hiển thị V/A.',
    application: 'Cấp nguồn kiểm tra mạch điện tử, sạc pin thử nghiệm, cấp tải động cơ.',
    keywords: ['power supply', 'bo cap nguon', 'nguon thi nghiem', 'psu', '30v'],
    category: 'instruments',
    width: 132,
    height: 92,
    pins: [
      { id: 'pos', label: '+', x: -20, y: 60, dirX: 0, dirY: 1 },
      { id: 'neg', label: '-', x: 20, y: 60, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { voltage: 12, label: 'PSU 12V' },
    idPrefix: 'psu',
  },
  oscilloscope: {
    type: 'oscilloscope',
    name: 'Máy hiện sóng (Oscilloscope)',
    shortName: 'Scope',
    description: 'Quan sát dạng sóng và biên độ điện áp trực tiếp giữa hai đầu que đo (+, -).',
    function: 'Đo trở kháng cao song song với điểm cần kiểm tra (không làm ảnh hưởng mạch).',
    application: 'Quan sát xung PWM, sóng AC sau chỉnh lưu, đầu ra NE555.',
    keywords: ['oscilloscope', 'may hien song', 'hien song', 'dao dong ky', 'scope'],
    category: 'instruments',
    width: 140,
    height: 96,
    pins: [
      { id: 'pos', label: '+', x: -20, y: 60, dirX: 0, dirY: 1 },
      { id: 'neg', label: '-', x: 20, y: 60, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { label: 'SCOPE' },
    idPrefix: 'osc',
  },

  // ===== BÁN DẪN & ỔN ÁP =====
  mosfet_p: {
    type: 'mosfet_p',
    name: 'MOSFET kênh P công suất (IRF9540)',
    shortName: 'MOSFET P',
    description: 'MOSFET công suất kênh P dẫn dòng lớn khi kéo Gate thấp hơn Source ≥ |Vgs(th)|.',
    function: 'Chịu dòng cao, thường dùng đóng cắt phía nguồn dương (+Vcc).',
    application: 'Bảo vệ chống ngược cực pin, công tắc nguồn dòng cao cho động cơ/đèn.',
    keywords: ['pmos transistor', 'mosfet p', 'irf9540', 'kenh p'],
    category: 'semi',
    width: 92,
    height: 80,
    pins: [
      { id: 'g', label: 'G', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'd', label: 'D', x: 0, y: 40, dirX: 0, dirY: 1 },
      { id: 's', label: 'S', x: 20, y: 40, dirX: 0, dirY: 1 },
    ],
    defaultProperties: { vgsThreshold: 2.5, ratedPower: 40, label: 'IRF9540' },
    idPrefix: 'mp',
  },
  reg_3v3: {
    type: 'reg_3v3',
    name: 'IC Ổn áp 3.3V [LD1117V33]',
    shortName: 'LD1117-3.3',
    description: 'IC ổn áp tuyến tính cố định 3.3V DC (IN, GND, OUT).',
    function: 'Hạ áp từ nguồn 4.5V–12V xuống 3.3V ổn định để nuôi cảm biến và module 3.3V.',
    application: 'Cấp nguồn module WiFi, thẻ nhớ SD, màn hình OLED 3.3V.',
    keywords: ['3.3v regulator', 'ld1117v33', 'ld1117', 'ams1117', 'on ap 3.3v'],
    category: 'semi',
    width: 100,
    height: 80,
    pins: [
      { id: 'in', label: 'IN', x: -60, y: 0, dirX: -1, dirY: 0 },
      { id: 'gnd', label: 'GND', x: 0, y: 40, dirX: 0, dirY: 1 },
      { id: 'out', label: 'OUT', x: 60, y: 0, dirX: 1, dirY: 0 },
    ],
    defaultProperties: { outputVoltage: 3.3, ratedPower: 10, label: '3.3V Reg' },
    idPrefix: 'r33',
  },
};

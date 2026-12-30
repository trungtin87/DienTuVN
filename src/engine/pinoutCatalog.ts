import type {
  CircuitComponent,
  ComponentType,
  PinDefinition,
  PinoutMode,
  PinRole,
} from './types';

export interface PinSpec {
  id: string;
  label: string;
  role: PinRole;
  aliases?: string[];
}

export interface FullPinoutSpec {
  /** Chieu rong than ky hieu (px SVG) */
  width: number;
  /** Chieu cao than ky hieu (px SVG) */
  height: number;
  /** Chieu rong hop bao gom chan (px SVG) */
  frameWidth: number;
  /** Chieu cao hop bao gom chan (px SVG) */
  frameHeight: number;
  /** Danh sach chan o che do du chan thuc te */
  pins: PinDefinition[];
  /** Ghi chu ngan bang tieng Viet */
  note: string;
  /** true neu dung bo cuc 2 cot trai/phai tu gian khung */
  twoColumn?: boolean;
  /** Khoang cach giua cac chan theo truc Y (px) */
  pitchY?: number;
}

/**
 * Xay dung bo cuc chan 2 cot trai/phai voi toa do doi xung, dam bao khong bao gio trung nhau.
 * Moi chan nam o bien +/- pinOffsetX va cach deu nhau theo pitchY.
 */
export function buildTwoColumnPins(
  leftSpecs: PinSpec[],
  rightSpecs: PinSpec[],
  options?: {
    bodyWidth?: number;
    leadLength?: number;
    pitchY?: number;
    padY?: number;
  }
): {
  width: number;
  height: number;
  frameWidth: number;
  frameHeight: number;
  pins: PinDefinition[];
  pitchY: number;
} {
  const pitchY = options?.pitchY ?? 20;
  const bodyWidth = options?.bodyWidth ?? 136;
  const leadLength = options?.leadLength ?? 12;
  const padY = options?.padY ?? 24;

  const maxRows = Math.max(leftSpecs.length, rightSpecs.length, 1);
  const spanY = (maxRows - 1) * pitchY;
  const height = Math.max(76, spanY + padY * 2);
  const pinOffsetX = bodyWidth / 2 + leadLength;

  const pins: PinDefinition[] = [];
  const leftStartY = -((leftSpecs.length - 1) * pitchY) / 2;
  leftSpecs.forEach((spec, idx) => {
    pins.push({
      id: spec.id,
      label: spec.label,
      x: -pinOffsetX,
      y: leftStartY + idx * pitchY,
      dirX: -1,
      dirY: 0,
      role: spec.role,
      ...(spec.aliases ? { aliases: spec.aliases } : {}),
    });
  });

  const rightStartY = -((rightSpecs.length - 1) * pitchY) / 2;
  rightSpecs.forEach((spec, idx) => {
    pins.push({
      id: spec.id,
      label: spec.label,
      x: pinOffsetX,
      y: rightStartY + idx * pitchY,
      dirX: 1,
      dirY: 0,
      role: spec.role,
      ...(spec.aliases ? { aliases: spec.aliases } : {}),
    });
  });

  return {
    width: bodyWidth,
    height,
    frameWidth: bodyWidth + leadLength * 2,
    frameHeight: height,
    pins,
    pitchY,
  };
}

/**
 * Xây dựng bố cục 1 cột bên trái (ví dụ header 2–8 chân, cọc domino 2–12 cực, cổng USB/RJ).
 */
function buildLeftColumnPins(
  leftSpecs: PinSpec[],
  options?: {
    bodyWidth?: number;
    leadLength?: number;
    pitchY?: number;
    padY?: number;
    minHeight?: number;
  }
): {
  width: number;
  height: number;
  frameWidth: number;
  frameHeight: number;
  pins: PinDefinition[];
  pitchY: number;
} {
  const pitchY = options?.pitchY ?? 20;
  const bodyWidth = options?.bodyWidth ?? 108;
  const leadLength = options?.leadLength ?? 12;
  const padY = options?.padY ?? 22;
  const spanY = Math.max(0, (leftSpecs.length - 1) * pitchY);
  const height = Math.max(options?.minHeight ?? 68, spanY + padY * 2);
  const pinOffsetX = bodyWidth / 2 + leadLength;
  const startY = -spanY / 2;

  const pins: PinDefinition[] = leftSpecs.map((spec, idx) => ({
    id: spec.id,
    label: spec.label,
    x: -pinOffsetX,
    y: startY + idx * pitchY,
    dirX: -1,
    dirY: 0,
    role: spec.role,
    ...(spec.aliases ? { aliases: spec.aliases } : {}),
  }));

  return {
    width: bodyWidth,
    height,
    frameWidth: bodyWidth + leadLength * 2,
    frameHeight: height,
    pins,
    pitchY,
  };
}

/**
 * Xay dung bo cuc hang ngang (vi du module OLED SSD1306 7 chan SPI/I2C).
 */
function buildTopRowPins(
  topSpecs: PinSpec[],
  options?: { bodyWidth?: number; bodyHeight?: number; leadLength?: number; pitchX?: number }
): {
  width: number;
  height: number;
  frameWidth: number;
  frameHeight: number;
  pins: PinDefinition[];
} {
  const pitchX = options?.pitchX ?? 20;
  const bodyWidth = Math.max(options?.bodyWidth ?? 120, (topSpecs.length - 1) * pitchX + 36);
  const bodyHeight = options?.bodyHeight ?? 84;
  const leadLength = options?.leadLength ?? 10;
  const pinY = -(bodyHeight / 2 + leadLength);
  const startX = -((topSpecs.length - 1) * pitchX) / 2;

  const pins: PinDefinition[] = topSpecs.map((spec, idx) => ({
    id: spec.id,
    label: spec.label,
    x: startX + idx * pitchX,
    y: pinY,
    dirX: 0,
    dirY: -1,
    role: spec.role,
    ...(spec.aliases ? { aliases: spec.aliases } : {}),
  }));

  return {
    width: bodyWidth,
    height: bodyHeight,
    frameWidth: bodyWidth,
    frameHeight: bodyHeight + leadLength * 2,
    pins,
  };
}

/**
 * Them 2 chan nguon tuy chon VCC/GND cho cong logic o che do du chan.
 * Giu nguyen toa do chan tin hieu in1/in2/out de khong lam hong day cu.
 */
function buildLogicFullPins(isNot: boolean): FullPinoutSpec {
  const pins: PinDefinition[] = isNot
    ? [
        { id: 'in1', label: 'A', x: -60, y: 0, dirX: -1, dirY: 0, role: 'signal' },
        { id: 'out', label: 'Q', x: 60, y: 0, dirX: 1, dirY: 0, role: 'signal' },
      ]
    : [
        { id: 'in1', label: 'A', x: -60, y: -20, dirX: -1, dirY: 0, role: 'signal' },
        { id: 'in2', label: 'B', x: -60, y: 20, dirX: -1, dirY: 0, role: 'signal' },
        { id: 'out', label: 'Y', x: 60, y: 0, dirX: 1, dirY: 0, role: 'signal' },
      ];
  pins.push(
    { id: 'vcc', label: 'VCC', x: 0, y: -44, dirX: 0, dirY: -1, role: 'power' },
    { id: 'gnd', label: 'GND', x: 0, y: 44, dirX: 0, dirY: 1, role: 'gnd' }
  );
  return {
    width: 104,
    height: 76,
    frameWidth: 120,
    frameHeight: 88,
    pins,
    note: 'Them chan nguon VCC/GND tuy chon (khong dau day van chay logic ly tuong).',
  };
}

// ==================== BANG PINOUT DAY DU CHUAN THUC TE ====================

const ESP32_DEVKIT_30 = buildTwoColumnPins(
  [
    { id: 'en', label: 'EN', role: 'signal' },
    { id: 'vp', label: 'VP', role: 'signal' },
    { id: 'vn', label: 'VN', role: 'signal' },
    { id: 'g34', label: 'G34', role: 'signal' },
    { id: 'g35', label: 'G35', role: 'signal' },
    { id: 'g32', label: 'G32', role: 'signal' },
    { id: 'g33', label: 'G33', role: 'signal' },
    { id: 'g25', label: 'G25', role: 'signal' },
    { id: 'g26', label: 'G26', role: 'signal' },
    { id: 'g27', label: 'G27', role: 'signal' },
    { id: 'd14', label: 'G14', role: 'signal' },
    { id: 'd12', label: 'G12', role: 'signal' },
    { id: 'd13', label: 'G13', role: 'signal' },
    { id: 'gnd', label: 'GND', role: 'gnd' },
    { id: 'vin', label: 'VIN', role: 'power' },
  ],
  [
    { id: 'g23', label: 'G23', role: 'signal' },
    { id: 'scl', label: 'SCL', role: 'signal' },
    { id: 'tx0', label: 'TX0', role: 'signal' },
    { id: 'rx0', label: 'RX0', role: 'signal' },
    { id: 'sda', label: 'SDA', role: 'signal' },
    { id: 'g19', label: 'G19', role: 'signal' },
    { id: 'g18', label: 'G18', role: 'signal' },
    { id: 'd5', label: 'G5', role: 'signal' },
    { id: 'tx2', label: 'TX2', role: 'signal' },
    { id: 'rx2', label: 'RX2', role: 'signal' },
    { id: 'd4', label: 'G4', role: 'signal' },
    { id: 'd2', label: 'G2', role: 'signal' },
    { id: 'g15', label: 'G15', role: 'signal' },
    { id: 'gnd2', label: 'GND', role: 'gnd', aliases: ['gnd'] },
    { id: 'v3v3', label: '3V3', role: 'power' },
  ],
  { bodyWidth: 148, leadLength: 14, pitchY: 20, padY: 32 }
);

const ARDUINO_UNO_28 = buildTwoColumnPins(
  [
    { id: 'ioref', label: 'IOREF', role: 'power' },
    { id: 'reset', label: 'RST', role: 'signal' },
    { id: 'v33', label: '3.3V', role: 'power' },
    { id: 'v5', label: '5V', role: 'power' },
    { id: 'gnd', label: 'GND', role: 'gnd' },
    { id: 'gnd2', label: 'GND', role: 'gnd', aliases: ['gnd'] },
    { id: 'vin', label: 'VIN', role: 'power' },
    { id: 'a0', label: 'A0', role: 'signal' },
    { id: 'a1', label: 'A1', role: 'signal' },
    { id: 'a2', label: 'A2', role: 'signal' },
    { id: 'a3', label: 'A3', role: 'signal' },
    { id: 'a4', label: 'A4', role: 'signal' },
    { id: 'a5', label: 'A5', role: 'signal' },
    { id: 'aref', label: 'AREF', role: 'nc' },
  ],
  [
    { id: 'd0', label: 'D0', role: 'signal' },
    { id: 'd1', label: 'D1', role: 'signal' },
    { id: 'd2', label: 'D2', role: 'signal' },
    { id: 'd3', label: 'D3', role: 'signal' },
    { id: 'd4', label: 'D4', role: 'signal' },
    { id: 'd5', label: 'D5', role: 'signal' },
    { id: 'd6', label: 'D6', role: 'signal' },
    { id: 'd7', label: 'D7', role: 'signal' },
    { id: 'd8', label: 'D8', role: 'signal' },
    { id: 'd9', label: 'D9', role: 'signal' },
    { id: 'd10', label: 'D10', role: 'signal' },
    { id: 'd11', label: 'D11', role: 'signal' },
    { id: 'd12', label: 'D12', role: 'signal' },
    { id: 'd13', label: 'D13', role: 'signal' },
  ],
  { bodyWidth: 168, leadLength: 14, pitchY: 20, padY: 32 }
);

const OLED_SSD1306_7 = buildTopRowPins(
  [
    { id: 'gnd', label: 'GND', role: 'gnd' },
    { id: 'vcc', label: 'VCC', role: 'power' },
    { id: 'scl', label: 'SCL', role: 'signal' },
    { id: 'sda', label: 'SDA', role: 'signal' },
    { id: 'res', label: 'RES', role: 'signal' },
    { id: 'dc', label: 'DC', role: 'signal' },
    { id: 'cs', label: 'CS', role: 'signal' },
  ],
  { bodyWidth: 156, bodyHeight: 88, leadLength: 10, pitchX: 20 }
);

const SD_CARD_8 = buildTwoColumnPins(
  [
    { id: 'vcc', label: 'VCC', role: 'power' },
    { id: 'v3v3', label: '3V3', role: 'power' },
    { id: 'gnd', label: 'GND', role: 'gnd' },
    { id: 'cs', label: 'CS', role: 'signal' },
  ],
  [
    { id: 'sck', label: 'SCK', role: 'signal' },
    { id: 'mosi', label: 'MOSI', role: 'signal' },
    { id: 'miso', label: 'MISO', role: 'signal' },
    { id: 'cd', label: 'CD', role: 'nc' },
  ],
  { bodyWidth: 120, leadLength: 12, pitchY: 22, padY: 22 }
);

const MICROPHONE_4 = buildTwoColumnPins(
  [
    { id: 'vcc', label: 'VCC', role: 'power' },
    { id: 'gnd', label: 'GND', role: 'gnd' },
  ],
  [
    { id: 'out', label: 'AO', role: 'signal' },
    { id: 'do', label: 'DO', role: 'signal' },
  ],
  { bodyWidth: 108, leadLength: 12, pitchY: 26, padY: 28 }
);

const IC_555_DIP8 = buildTwoColumnPins(
  [
    { id: 'gnd', label: '1 GND', role: 'gnd' },
    { id: 'trg', label: '2 TRG', role: 'signal' },
    { id: 'out', label: '3 OUT', role: 'signal' },
    { id: 'rst', label: '4 RST', role: 'signal' },
  ],
  [
    { id: 'vcc', label: '8 VCC', role: 'power' },
    { id: 'dis', label: '7 DIS', role: 'signal' },
    { id: 'thr', label: '6 THR', role: 'signal' },
    { id: 'ctrl', label: '5 CTRL', role: 'signal' },
  ],
  { bodyWidth: 128, leadLength: 14, pitchY: 22, padY: 24 }
);

const DRIVER_L298N_13 = buildTwoColumnPins(
  [
    { id: 'vs', label: '12V', role: 'power' },
    { id: 'gnd', label: 'GND', role: 'gnd' },
    { id: 'v5', label: '5V', role: 'power' },
    { id: 'ena', label: 'ENA', role: 'signal' },
    { id: 'in1', label: 'IN1', role: 'signal' },
    { id: 'in2', label: 'IN2', role: 'signal' },
    { id: 'in3', label: 'IN3', role: 'signal' },
  ],
  [
    { id: 'out1', label: 'OUT1', role: 'signal' },
    { id: 'out2', label: 'OUT2', role: 'signal' },
    { id: 'out3', label: 'OUT3', role: 'signal' },
    { id: 'out4', label: 'OUT4', role: 'signal' },
    { id: 'in4', label: 'IN4', role: 'signal' },
    { id: 'enb', label: 'ENB', role: 'signal' },
  ],
  { bodyWidth: 136, leadLength: 14, pitchY: 22, padY: 24 }
);

const PLC_UNIT_20 = buildTwoColumnPins(
  [
    { id: 'v24', label: '24V+', role: 'power' },
    { id: 'gnd', label: '0V', role: 'gnd' },
    { id: 'pe', label: 'PE', role: 'gnd' },
    { id: 'ix0', label: 'I0.0', role: 'signal' },
    { id: 'ix1', label: 'I0.1', role: 'signal' },
    { id: 'ix2', label: 'I0.2', role: 'signal' },
    { id: 'ix3', label: 'I0.3', role: 'signal' },
    { id: 'ix4', label: 'I0.4', role: 'signal' },
    { id: 'ix5', label: 'I0.5', role: 'signal' },
    { id: 'ai0', label: 'AI0', role: 'signal' },
  ],
  [
    { id: 'com1', label: '1L+', role: 'power' },
    { id: 'qx0', label: 'Q0.0', role: 'signal' },
    { id: 'qx1', label: 'Q0.1', role: 'signal' },
    { id: 'qx2', label: 'Q0.2', role: 'signal' },
    { id: 'qx3', label: 'Q0.3', role: 'signal' },
    { id: 'qx4', label: 'Q0.4', role: 'signal' },
    { id: 'qx5', label: 'Q0.5', role: 'signal' },
    { id: 'aq0', label: 'AQ0', role: 'signal' },
    { id: 'com2', label: '1M', role: 'gnd' },
    { id: 'nc', label: 'NC', role: 'nc' },
  ],
  { bodyWidth: 164, leadLength: 14, pitchY: 20, padY: 32 }
);

const OPAMP_LM358_DIP8 = buildTwoColumnPins(
  [
    { id: 'out', label: '1 OUT1', role: 'signal' },
    { id: 'in_neg', label: '2 IN1-', role: 'signal' },
    { id: 'in_pos', label: '3 IN1+', role: 'signal' },
    { id: 'gnd', label: '4 GND', role: 'gnd' },
  ],
  [
    { id: 'vcc', label: '8 VCC', role: 'power' },
    { id: 'out2', label: '7 OUT2', role: 'signal' },
    { id: 'in2_neg', label: '6 IN2-', role: 'signal' },
    { id: 'in2_pos', label: '5 IN2+', role: 'signal' },
  ],
  { bodyWidth: 132, leadLength: 14, pitchY: 22, padY: 24 }
);

const COMPARATOR_LM393_DIP8 = buildTwoColumnPins(
  [
    { id: 'out', label: '1 OUT1', role: 'signal' },
    { id: 'in_neg', label: '2 IN1-', role: 'signal' },
    { id: 'in_pos', label: '3 IN1+', role: 'signal' },
    { id: 'gnd', label: '4 GND', role: 'gnd' },
  ],
  [
    { id: 'vcc', label: '8 VCC', role: 'power' },
    { id: 'out2', label: '7 OUT2', role: 'signal' },
    { id: 'in2_neg', label: '6 IN2-', role: 'signal' },
    { id: 'in2_pos', label: '5 IN2+', role: 'signal' },
  ],
  { bodyWidth: 132, leadLength: 14, pitchY: 22, padY: 24 }
);

const IC_74HC595_DIP16 = buildTwoColumnPins(
  [
    { id: 'q1', label: '1 Q1', role: 'signal' },
    { id: 'q2', label: '2 Q2', role: 'signal' },
    { id: 'q3', label: '3 Q3', role: 'signal' },
    { id: 'q4', label: '4 Q4', role: 'signal' },
    { id: 'q5', label: '5 Q5', role: 'signal' },
    { id: 'q6', label: '6 Q6', role: 'signal' },
    { id: 'q7', label: '7 Q7', role: 'signal' },
    { id: 'gnd', label: '8 GND', role: 'gnd' },
  ],
  [
    { id: 'vcc', label: '16 VCC', role: 'power' },
    { id: 'q0', label: '15 Q0', role: 'signal' },
    { id: 'ds', label: '14 DS', role: 'signal' },
    { id: 'oe', label: '13 OE#', role: 'signal' },
    { id: 'stcp', label: '12 STCP', role: 'signal' },
    { id: 'shcp', label: '11 SHCP', role: 'signal' },
    { id: 'mr', label: '10 MR#', role: 'signal' },
    { id: 'q7s', label: "9 Q7'", role: 'signal' },
  ],
  { bodyWidth: 148, leadLength: 14, pitchY: 20, padY: 26 }
);

const IC_CD4017_DIP16 = buildTwoColumnPins(
  [
    { id: 'q5', label: '1 Q5', role: 'signal' },
    { id: 'q1', label: '2 Q1', role: 'signal' },
    { id: 'q0', label: '3 Q0', role: 'signal' },
    { id: 'q2', label: '4 Q2', role: 'signal' },
    { id: 'q6', label: '5 Q6', role: 'signal' },
    { id: 'q7', label: '6 Q7', role: 'signal' },
    { id: 'q3', label: '7 Q3', role: 'signal' },
    { id: 'gnd', label: '8 VSS', role: 'gnd' },
  ],
  [
    { id: 'vcc', label: '16 VDD', role: 'power' },
    { id: 'rst', label: '15 RST', role: 'signal' },
    { id: 'clk', label: '14 CLK', role: 'signal' },
    { id: 'en', label: '13 EN#', role: 'signal' },
    { id: 'co', label: '12 CO', role: 'signal' },
    { id: 'q9', label: '11 Q9', role: 'signal' },
    { id: 'q4', label: '10 Q4', role: 'signal' },
    { id: 'q8', label: '9 Q8', role: 'signal' },
  ],
  { bodyWidth: 148, leadLength: 14, pitchY: 20, padY: 26 }
);

const IC_CD4511_DIP16 = buildTwoColumnPins(
  [
    { id: 'b_in', label: '1 B', role: 'signal' },
    { id: 'c_in', label: '2 C', role: 'signal' },
    { id: 'lt', label: '3 LT#', role: 'signal' },
    { id: 'bl', label: '4 BL#', role: 'signal' },
    { id: 'le', label: '5 LE', role: 'signal' },
    { id: 'd_in', label: '6 D', role: 'signal' },
    { id: 'a_in', label: '7 A', role: 'signal' },
    { id: 'gnd', label: '8 VSS', role: 'gnd' },
  ],
  [
    { id: 'vcc', label: '16 VDD', role: 'power' },
    { id: 'sf', label: '15 f', role: 'signal' },
    { id: 'sg', label: '14 g', role: 'signal' },
    { id: 'sa', label: '13 a', role: 'signal' },
    { id: 'sb', label: '12 b', role: 'signal' },
    { id: 'sc', label: '11 c', role: 'signal' },
    { id: 'sd', label: '10 d', role: 'signal' },
    { id: 'se', label: '9 e', role: 'signal' },
  ],
  { bodyWidth: 144, leadLength: 14, pitchY: 20, padY: 26 }
);

const OPTO_PC817_DIP4 = buildTwoColumnPins(
  [
    { id: 'a', label: '1 A', role: 'signal' },
    { id: 'k', label: '2 K', role: 'gnd' },
  ],
  [
    { id: 'c', label: '4 C', role: 'signal' },
    { id: 'e', label: '3 E', role: 'signal' },
  ],
  { bodyWidth: 112, leadLength: 14, pitchY: 32, padY: 28 }
);

const REG_78XX_TO220 = buildTwoColumnPins(
  [
    { id: 'in', label: '1 IN', role: 'power' },
    { id: 'gnd', label: '2 GND', role: 'gnd' },
  ],
  [
    { id: 'out', label: '3 OUT', role: 'power' },
    { id: 'tab', label: 'TAB(GND)', role: 'gnd', aliases: ['gnd'] },
  ],
  { bodyWidth: 124, leadLength: 14, pitchY: 28, padY: 28 }
);

const REG_3V3_SOT223 = buildTwoColumnPins(
  [
    { id: 'gnd', label: '1 GND', role: 'gnd' },
    { id: 'in', label: '3 IN', role: 'power' },
  ],
  [
    { id: 'out', label: '2 OUT', role: 'power' },
    { id: 'tab', label: '4 TAB(OUT)', role: 'power', aliases: ['out'] },
  ],
  { bodyWidth: 132, leadLength: 14, pitchY: 28, padY: 28 }
);

const MCU_MINI_16 = buildTwoColumnPins(
  [
    { id: 'v5', label: '5V', role: 'power' },
    { id: 'v33', label: '3.3V', role: 'power' },
    { id: 'gnd', label: 'GND', role: 'gnd' },
    { id: 'rst', label: 'RST', role: 'signal' },
    { id: 'a0', label: 'A0', role: 'signal' },
    { id: 'a1', label: 'A1', role: 'signal' },
    { id: 'a2', label: 'A2', role: 'signal' },
    { id: 'a3', label: 'A3', role: 'signal' },
  ],
  [
    { id: 'd2', label: 'D2', role: 'signal' },
    { id: 'd3', label: 'D3', role: 'signal' },
    { id: 'd4', label: 'D4', role: 'signal' },
    { id: 'd5', label: 'D5', role: 'signal' },
    { id: 'd6', label: 'D6', role: 'signal' },
    { id: 'd7', label: 'D7', role: 'signal' },
    { id: 'sda', label: 'SDA', role: 'signal' },
    { id: 'scl', label: 'SCL', role: 'signal' },
  ],
  { bodyWidth: 144, leadLength: 14, pitchY: 20, padY: 28 }
);

const LCD_16X2_FULL18 = buildTwoColumnPins(
  [
    { id: 'gnd', label: '1 VSS', role: 'gnd' },
    { id: 'vcc', label: '2 VDD', role: 'power' },
    { id: 'v0', label: '3 V0', role: 'signal' },
    { id: 'rs', label: '4 RS', role: 'signal' },
    { id: 'rw', label: '5 RW', role: 'signal' },
    { id: 'e', label: '6 E', role: 'signal' },
    { id: 'd0', label: '7 D0', role: 'signal' },
    { id: 'd1', label: '8 D1', role: 'signal' },
    { id: 'd2', label: '9 D2', role: 'signal' },
    { id: 'd3', label: '10 D3', role: 'signal' },
  ],
  [
    { id: 'd4', label: '11 D4', role: 'signal' },
    { id: 'd5', label: '12 D5', role: 'signal' },
    { id: 'd6', label: '13 D6', role: 'signal' },
    { id: 'd7', label: '14 D7', role: 'signal' },
    { id: 'bla', label: '15 A(BL+)', role: 'power' },
    { id: 'blk', label: '16 K(BL-)', role: 'gnd' },
    { id: 'sda', label: 'I2C SDA', role: 'signal' },
    { id: 'scl', label: 'I2C SCL', role: 'signal' },
  ],
  { bodyWidth: 196, leadLength: 14, pitchY: 20, padY: 28 }
);

export const FULL_PINOUT_CATALOG: Partial<Record<ComponentType, FullPinoutSpec>> = {
  esp32: {
    ...ESP32_DEVKIT_30,
    twoColumn: true,
    note: 'ESP32 DevKit V1 — 30 chân chuẩn (15 trái / 15 phải).',
  },
  arduino_uno: {
    ...ARDUINO_UNO_28,
    twoColumn: true,
    note: 'Arduino Uno R3 — 28 chân (Nguồn/Analog trái, Digital phải).',
  },
  mcu: {
    ...MCU_MINI_16,
    twoColumn: true,
    note: 'MCU Mini — 16 chân (5V, 3.3V, GND, RST, A0–A3, D2–D7, I2C SDA/SCL).',
  },
  oled_ssd1306: {
    ...OLED_SSD1306_7,
    twoColumn: false,
    note: 'OLED 0.96" SSD1306 — 7 chân đầy đủ I2C/SPI.',
  },
  lcd_16x2: {
    ...LCD_16X2_FULL18,
    twoColumn: true,
    note: 'LCD 16x2 — 16 chân chuẩn HD44780 kèm 2 chân module I2C (SDA/SCL).',
  },
  sd_card: {
    ...SD_CARD_8,
    twoColumn: true,
    note: 'Module microSD — 8 chân nguồn kép 5V/3V3, SPI và phát hiện thẻ (CD).',
  },
  microphone: {
    ...MICROPHONE_4,
    twoColumn: true,
    note: 'Module Micro âm thanh 4 chân (VCC, GND, AO analog, DO số).',
  },
  ic_555: {
    ...IC_555_DIP8,
    twoColumn: true,
    note: 'IC NE555 dạng DIP-8 chuẩn thực tế (chân 1..8).',
  },
  opamp_lm358: {
    ...OPAMP_LM358_DIP8,
    twoColumn: true,
    note: 'Op-Amp kép LM358 dạng DIP-8 chuẩn (2 kênh khuếch đại).',
  },
  comparator_lm393: {
    ...COMPARATOR_LM393_DIP8,
    twoColumn: true,
    note: 'IC so sánh kép LM393 dạng DIP-8 chuẩn (2 bộ so sánh).',
  },
  ic_74hc595: {
    ...IC_74HC595_DIP16,
    twoColumn: true,
    note: 'Thanh ghi dịch 8-bit 74HC595 dạng DIP-16 chuẩn (chân 1..16).',
  },
  ic_cd4017: {
    ...IC_CD4017_DIP16,
    twoColumn: true,
    note: 'Bộ đếm thập phân CD4017 dạng DIP-16 chuẩn (Q0..Q9, CO, EN#, RST, CLK).',
  },
  ic_cd4511: {
    ...IC_CD4511_DIP16,
    twoColumn: true,
    note: 'IC giải mã LED 7 đoạn CD4511 dạng DIP-16 chuẩn (BCD, LT#, BL#, LE, a..g).',
  },
  optocoupler: {
    ...OPTO_PC817_DIP4,
    twoColumn: true,
    note: 'Optocoupler cách ly quang PC817 dạng DIP-4 chuẩn (1 A, 2 K, 3 E, 4 C).',
  },
  reg_78xx: {
    ...REG_78XX_TO220,
    twoColumn: true,
    note: 'IC ổn áp LM78xx vỏ TO-220 gồm IN, GND, OUT và TAB tản nhiệt nối GND.',
  },
  reg_3v3: {
    ...REG_3V3_SOT223,
    twoColumn: true,
    note: 'IC ổn áp LD1117-3.3 / AMS1117 gồm GND, OUT, IN và TAB nối chung OUT.',
  },
  driver_l298n: {
    ...DRIVER_L298N_13,
    twoColumn: true,
    note: 'Mạch cầu H kép L298N — 13 chân nguồn & 2 kênh động cơ A/B.',
  },
  plc_unit: {
    ...PLC_UNIT_20,
    twoColumn: true,
    note: 'PLC công nghiệp mở rộng — 20 chân (6 DI, 6 DO, AI0, AQ0, 24V/0V/PE/COM/NC).',
  },
  logic_and: buildLogicFullPins(false),
  logic_or: buildLogicFullPins(false),
  logic_not: buildLogicFullPins(true),
  logic_nand: buildLogicFullPins(false),
  logic_nor: buildLogicFullPins(false),
  logic_xor: buildLogicFullPins(false),

  // ===== CỔNG KẾT NỐI TIÊU CHUẨN =====
  jack_audio_35: {
    ...buildLeftColumnPins(
      [
        { id: 'tip', label: 'TIP(L)', role: 'signal' },
        { id: 'ring1', label: 'R1(R)', role: 'signal' },
        { id: 'ring2', label: 'R2(MIC)', role: 'signal' },
        { id: 'sleeve', label: 'SLV(GND)', role: 'gnd' },
        { id: 'sw', label: 'SW(DET)', role: 'signal' },
      ],
      { bodyWidth: 112, leadLength: 12, pitchY: 20, padY: 20 }
    ),
    twoColumn: false,
    note: 'Jack 3.5mm TRRS 5 chân đầy đủ (L, R, MIC, GND và tiếp điểm phát hiện cắm jack).',
  },
  usb_20: {
    ...buildLeftColumnPins(
      [
        { id: 'vbus', label: '1 VBUS', role: 'power' },
        { id: 'dm', label: '2 D-', role: 'signal' },
        { id: 'dp', label: '3 D+', role: 'signal' },
        { id: 'gnd', label: '4 GND', role: 'gnd' },
        { id: 'shd', label: 'SHIELD', role: 'gnd' },
      ],
      { bodyWidth: 116, leadLength: 12, pitchY: 20, padY: 20 }
    ),
    twoColumn: false,
    note: 'USB 2.0 Type-A đầy đủ 5 chân (VBUS 5V, D-, D+, GND và vỏ Shield chống nhiễu).',
  },
  usb_30: {
    ...buildTwoColumnPins(
      [
        { id: 'vbus', label: '1 VBUS', role: 'power' },
        { id: 'dm', label: '2 D-', role: 'signal' },
        { id: 'dp', label: '3 D+', role: 'signal' },
        { id: 'gnd', label: '4 GND', role: 'gnd' },
        { id: 'shd', label: 'SHIELD', role: 'gnd' },
      ],
      [
        { id: 'ssrx_n', label: '5 RX-', role: 'signal' },
        { id: 'ssrx_p', label: '6 RX+', role: 'signal' },
        { id: 'gnd_d', label: '7 GND_D', role: 'gnd' },
        { id: 'sstx_n', label: '8 TX-', role: 'signal' },
        { id: 'sstx_p', label: '9 TX+', role: 'signal' },
      ],
      { bodyWidth: 140, leadLength: 12, pitchY: 20, padY: 24 }
    ),
    twoColumn: true,
    note: 'USB 3.0 SuperSpeed 10 chân (4 chân USB 2.0 + cặp RX/TX + GND_D + Shield).',
  },
  usb_mini: {
    ...buildLeftColumnPins(
      [
        { id: 'vbus', label: '1 VBUS', role: 'power' },
        { id: 'dm', label: '2 D-', role: 'signal' },
        { id: 'dp', label: '3 D+', role: 'signal' },
        { id: 'id', label: '4 ID', role: 'signal' },
        { id: 'gnd', label: '5 GND', role: 'gnd' },
        { id: 'shd', label: 'SHIELD', role: 'gnd' },
      ],
      { bodyWidth: 112, leadLength: 12, pitchY: 20, padY: 20 }
    ),
    twoColumn: false,
    note: 'Mini-USB 5 chân dữ liệu/OTG kèm vỏ kim loại Shield chống nhiễu.',
  },
  usb_micro: {
    ...buildLeftColumnPins(
      [
        { id: 'vbus', label: '1 VBUS', role: 'power' },
        { id: 'dm', label: '2 D-', role: 'signal' },
        { id: 'dp', label: '3 D+', role: 'signal' },
        { id: 'id', label: '4 ID', role: 'signal' },
        { id: 'gnd', label: '5 GND', role: 'gnd' },
        { id: 'shd', label: 'SHIELD', role: 'gnd' },
      ],
      { bodyWidth: 112, leadLength: 12, pitchY: 20, padY: 20 }
    ),
    twoColumn: false,
    note: 'Micro-USB 5 chân dữ liệu/OTG kèm vỏ kim loại Shield chống nhiễu.',
  },
  usb_type_c: {
    ...buildTwoColumnPins(
      [
        { id: 'gnd', label: 'A1 GND', role: 'gnd' },
        { id: 'tx1p', label: 'A2 TX1+', role: 'signal' },
        { id: 'tx1n', label: 'A3 TX1-', role: 'signal' },
        { id: 'vbus', label: 'A4 VBUS', role: 'power' },
        { id: 'cc1', label: 'A5 CC1', role: 'signal' },
        { id: 'dp', label: 'A6 D+', role: 'signal' },
        { id: 'dm', label: 'A7 D-', role: 'signal' },
        { id: 'sbu1', label: 'A8 SBU1', role: 'signal' },
      ],
      [
        { id: 'gnd2', label: 'B1 GND', role: 'gnd', aliases: ['gnd'] },
        { id: 'rx1p', label: 'B2 RX1+', role: 'signal' },
        { id: 'rx1n', label: 'B3 RX1-', role: 'signal' },
        { id: 'vbus2', label: 'B4 VBUS', role: 'power', aliases: ['vbus'] },
        { id: 'cc2', label: 'B5 CC2', role: 'signal' },
        { id: 'sbu2', label: 'B8 SBU2', role: 'signal' },
        { id: 'shd', label: 'SHIELD', role: 'gnd' },
      ],
      { bodyWidth: 148, leadLength: 14, pitchY: 20, padY: 24 }
    ),
    twoColumn: true,
    note: 'USB Type-C 15 chân thực tế (2 cặp VBUS/GND nối chung nội bộ, CC1/CC2, D+/D-, SBU, TX/RX và Shield).',
  },
  lightning_port: {
    ...buildTwoColumnPins(
      [
        { id: 'gnd', label: '1 GND', role: 'gnd' },
        { id: 'l0p', label: '2 L0p', role: 'signal' },
        { id: 'l0n', label: '3 L0n', role: 'signal' },
        { id: 'id0', label: '4 ID0', role: 'signal' },
      ],
      [
        { id: 'vbus', label: '5 PWR', role: 'power' },
        { id: 'l1n', label: '6 L1n', role: 'signal' },
        { id: 'l1p', label: '7 L1p', role: 'signal' },
        { id: 'id1', label: '8 ID1', role: 'signal' },
      ],
      { bodyWidth: 132, leadLength: 12, pitchY: 22, padY: 24 }
    ),
    twoColumn: true,
    note: 'Cổng Lightning 8 chân tiêu chuẩn (GND, PWR, cặp vi sai L0/L1, ID0/ID1).',
  },
  rj11_jack: {
    ...buildLeftColumnPins(
      [
        { id: 'p1', label: '1', role: 'signal' },
        { id: 'p2', label: '2', role: 'signal' },
        { id: 'p3', label: '3', role: 'signal' },
        { id: 'p4', label: '4', role: 'signal' },
        { id: 'p5', label: '5', role: 'signal' },
        { id: 'p6', label: '6', role: 'signal' },
      ],
      { bodyWidth: 108, leadLength: 12, pitchY: 20, padY: 20 }
    ),
    twoColumn: false,
    note: 'Cổng RJ11 6P6C đầy đủ 6 chân.',
  },
  rj45_jack: {
    ...buildTwoColumnPins(
      [
        { id: 'p1', label: '1 TX+', role: 'signal' },
        { id: 'p2', label: '2 TX-', role: 'signal' },
        { id: 'p3', label: '3 RX+', role: 'signal' },
        { id: 'p4', label: '4 BI4+', role: 'signal' },
        { id: 'p5', label: '5 BI4-', role: 'signal' },
        { id: 'p6', label: '6 RX-', role: 'signal' },
        { id: 'p7', label: '7 BI7+', role: 'signal' },
        { id: 'p8', label: '8 BI7-', role: 'signal' },
      ],
      [
        { id: 'shd', label: 'SHIELD', role: 'gnd' },
        { id: 'led_g', label: 'LED-G', role: 'signal' },
        { id: 'led_y', label: 'LED-Y', role: 'signal' },
      ],
      { bodyWidth: 140, leadLength: 12, pitchY: 20, padY: 22 }
    ),
    twoColumn: true,
    note: 'Cổng Ethernet RJ45 chuẩn T568B đầy đủ 11 chân (8 chân mạng + Shield + LED xanh/vàng).',
  },
};

export const FULL_PINOUT_TYPES: ComponentType[] = Object.keys(
  FULL_PINOUT_CATALOG
) as ComponentType[];

export function hasFullPinout(type: ComponentType): boolean {
  return Boolean(FULL_PINOUT_CATALOG[type]);
}

export function getFullPinoutSpec(type: ComponentType): FullPinoutSpec | undefined {
  return FULL_PINOUT_CATALOG[type];
}

export function getComponentPinMode(component: Pick<CircuitComponent, 'type' | 'properties'>): PinoutMode {
  if (component.properties?.pinMode === 'full' && hasFullPinout(component.type)) {
    return 'full';
  }
  return 'compact';
}

/**
 * Chuẩn hóa số chân động cho jack/header (2–24) và cọc domino (2–12).
 */
export function clampDynamicPinCount(type: ComponentType, raw?: number): number {
  const n = Math.round(raw ?? 4);
  if (type === 'terminal_block') return Math.max(2, Math.min(12, n));
  return Math.max(2, Math.min(24, n));
}

export function isDynamicPinConnector(type: ComponentType): boolean {
  return type === 'pin_header' || type === 'terminal_block';
}

export function getDynamicConnectorSpec(
  component: Pick<CircuitComponent, 'type' | 'properties'>
): FullPinoutSpec | undefined {
  if (component.type === 'pin_header') {
    const count = clampDynamicPinCount('pin_header', component.properties?.pinCount);
    if (count <= 8) {
      const specs: PinSpec[] = Array.from({ length: count }, (_, i) => ({
        id: `p${i + 1}`,
        label: `${i + 1}`,
        role: 'signal',
      }));
      return {
        ...buildLeftColumnPins(specs, {
          bodyWidth: 72,
          leadLength: 12,
          pitchY: 20,
          padY: 22,
          minHeight: 68,
        }),
        twoColumn: false,
        note: `Header đơn hàng ${count} chân (${component.properties?.gender === 'female' ? 'Cái' : 'Đực'}).`,
      };
    }
    const leftCount = Math.ceil(count / 2);
    const leftSpecs: PinSpec[] = Array.from({ length: leftCount }, (_, i) => ({
      id: `p${i + 1}`,
      label: `${i + 1}`,
      role: 'signal',
    }));
    const rightSpecs: PinSpec[] = Array.from({ length: count - leftCount }, (_, i) => ({
      id: `p${leftCount + i + 1}`,
      label: `${leftCount + i + 1}`,
      role: 'signal',
    }));
    return {
      ...buildTwoColumnPins(leftSpecs, rightSpecs, {
        bodyWidth: 96,
        leadLength: 12,
        pitchY: 20,
        padY: 22,
      }),
      twoColumn: true,
      note: `Header đôi ${count} chân (${component.properties?.gender === 'female' ? 'Cái' : 'Đực'}).`,
    };
  }

  if (component.type === 'terminal_block') {
    const count = clampDynamicPinCount('terminal_block', component.properties?.pinCount);
    const specs: PinSpec[] = Array.from({ length: count }, (_, i) => ({
      id: `p${i + 1}`,
      label: `${i + 1}`,
      role: 'signal',
    }));
    return {
      ...buildLeftColumnPins(specs, {
        bodyWidth: 78,
        leadLength: 12,
        pitchY: 20,
        padY: 24,
        minHeight: 68,
      }),
      twoColumn: false,
      note: `Cọc đấu dây domino ${count} cực.`,
    };
  }

  return undefined;
}

/**
 * Tra ve danh sach chan dang hieu luc cua linh kien theo che do Rut gon / Du chan.
 */
export function getComponentPins(
  component: Pick<CircuitComponent, 'type' | 'properties'>,
  compactPins: PinDefinition[]
): PinDefinition[] {
  const dynSpec = getDynamicConnectorSpec(component);
  if (dynSpec) return dynSpec.pins;
  if (getComponentPinMode(component) === 'full') {
    const spec = FULL_PINOUT_CATALOG[component.type];
    if (spec) return spec.pins;
  }
  return compactPins;
}

/**
 * Tra ve kich thuoc khung (width, height) cua linh kien, tu dong gian theo che do du chan.
 */
export function getComponentFrameSize(
  component: Pick<CircuitComponent, 'type' | 'properties'>,
  def: { width: number; height: number }
): { width: number; height: number; bodyWidth: number; bodyHeight: number } {
  const dynSpec = getDynamicConnectorSpec(component);
  if (dynSpec) {
    return {
      width: dynSpec.frameWidth,
      height: dynSpec.frameHeight,
      bodyWidth: dynSpec.width,
      bodyHeight: dynSpec.height,
    };
  }
  if (getComponentPinMode(component) === 'full') {
    const spec = FULL_PINOUT_CATALOG[component.type];
    if (spec) {
      return {
        width: spec.frameWidth,
        height: spec.frameHeight,
        bodyWidth: spec.width,
        bodyHeight: spec.height,
      };
    }
  }
  return {
    width: def.width,
    height: def.height,
    bodyWidth: def.width,
    bodyHeight: def.height,
  };
}

/**
 * Phan loai vai tro chan (power / gnd / signal / nc) de to mau va xu ly trong bo giai.
 */
export function resolvePinRole(pin: PinDefinition): PinRole {
  if (pin.role) return pin.role;
  const id = pin.id.toLowerCase();
  const lbl = pin.label.toLowerCase();
  if (id === 'nc' || id === 'aref' || id === 'cd' || lbl === 'nc') return 'nc';
  if (
    id === 'gnd' ||
    id === 'gnd2' ||
    id === 'gnd_d' ||
    id === 'shd' ||
    id === 'sleeve' ||
    id === 'vss' ||
    id === 'pe' ||
    id === 'n' ||
    id === 'neg' ||
    id === 'com2' ||
    lbl === 'gnd' ||
    lbl === '0v' ||
    lbl === 'pe'
  ) {
    return 'gnd';
  }
  if (
    id === 'vcc' ||
    id === 'vdd' ||
    id === 'vbus' ||
    id === 'vbus2' ||
    id === 'pwr' ||
    id === 'l' ||
    id === 'l1' ||
    id === 'l2' ||
    id === 'l3' ||
    id === 'v5' ||
    id === '5v' ||
    id === 'v3v3' ||
    id === 'v33' ||
    id === '3v3' ||
    id === 'vin' ||
    id === 'vs' ||
    id === 'v24' ||
    id === 'ioref' ||
    id === 'pos' ||
    id === 'com1' ||
    lbl === 'vcc' ||
    lbl === '5v' ||
    lbl === '3.3v' ||
    lbl === '3v3' ||
    lbl === 'vin' ||
    lbl === '24v+'
  ) {
    return 'power';
  }
  return 'signal';
}

export function getComponentPowerPins(pins: PinDefinition[]): PinDefinition[] {
  return pins.filter((p) => resolvePinRole(p) === 'power');
}

export function getComponentGndPins(pins: PinDefinition[]): PinDefinition[] {
  return pins.filter((p) => resolvePinRole(p) === 'gnd');
}

/**
 * Tra ve cac ID chan GND phu (vi du gnd2, tab) de gop chung nut mass voi gnd chinh tren cung mot linh kien.
 */
export function getSecondaryGndPinIds(
  component: Pick<CircuitComponent, 'type' | 'properties'>,
  compactPins: PinDefinition[]
): string[] {
  if (getComponentPinMode(component) !== 'full') return [];
  const pins = getComponentPins(component, compactPins);
  return pins
    .filter((p) => resolvePinRole(p) === 'gnd' && p.aliases && p.aliases.includes('gnd'))
    .map((p) => p.id);
}

/**
 * Tra ve cac cap [chanPhu, chanChinh] can gop noi bo trong graph.ts (vi du gnd2->gnd, tab->gnd, tab->out).
 */
export function getInternalAliasPairs(
  component: Pick<CircuitComponent, 'type' | 'properties'>,
  compactPins: PinDefinition[]
): Array<[string, string]> {
  if (getComponentPinMode(component) !== 'full') return [];
  const pins = getComponentPins(component, compactPins);
  const pairs: Array<[string, string]> = [];
  for (const p of pins) {
    if (!p.aliases) continue;
    for (const targetId of p.aliases) {
      if (targetId !== p.id) {
        pairs.push([p.id, targetId]);
      }
    }
  }
  return pairs;
}

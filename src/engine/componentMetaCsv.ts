import type { ComponentDefinition, PaletteCategory } from './componentMeta';
import { CSV_CATALOG_ROWS, type CsvCategoryId } from './componentMetaCsvData';
import type { ComponentType, PinDefinition } from './types';

function makeShortName(name: string): string {
  const cleaned = name.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  if (cleaned.length <= 18) return cleaned;
  const firstPart = cleaned.split(',')[0].trim();
  if (firstPart.length <= 18 && firstPart.length >= 3) return firstPart;
  return `${cleaned.slice(0, 16).trim()}…`;
}

function inferPins(name: string, desc: string, cat: CsvCategoryId): { pins: PinDefinition[]; width: number; height: number } {
  const n = name.toLowerCase();
  const s = `${name} ${desc}`.toLowerCase();

  // Power rail & GND
  if (n === 'công suất' || n === 'power' || n === 'vcc') {
    return {
      width: 64,
      height: 52,
      pins: [{ id: 'pos', label: '+V', x: 0, y: 20, dirX: 0, dirY: 1 }],
    };
  }
  if (n === 'gnd' || n === 'ground') {
    return {
      width: 64,
      height: 52,
      pins: [{ id: 'neg', label: 'GND', x: 0, y: -20, dirX: 0, dirY: -1 }],
    };
  }

  // MCU / Dev boards -> dual-side header
  if (cat === 'csv_mcu') {
    const leftLabels = ['3V3', '5V', 'GND', 'A0', 'A1', 'SDA'];
    const rightLabels = ['D2', 'D3', 'D4', 'D5', 'TX', 'RX'];
    const pins: PinDefinition[] = [];
    leftLabels.forEach((lbl, i) => {
      pins.push({ id: lbl.toLowerCase(), label: lbl, x: -80, y: -60 + i * 20, dirX: -1, dirY: 0 });
    });
    rightLabels.forEach((lbl, i) => {
      pins.push({ id: lbl.toLowerCase(), label: lbl, x: 80, y: -60 + i * 20, dirX: 1, dirY: 0 });
    });
    return { width: 144, height: 148, pins };
  }

  // I2C modules
  if (/\bi2c\b|smbus|0x[0-9a-f]{2}|pcf8574|ssd1306|sh1106|bh1750|aht20|mlx906|max3010|mpr121|apds|ht16k33/.test(s)) {
    return {
      width: 116,
      height: 76,
      pins: [
        { id: 'vcc', label: 'VCC', x: -40, y: 40, dirX: 0, dirY: 1 },
        { id: 'gnd', label: 'GND', x: -20, y: 40, dirX: 0, dirY: 1 },
        { id: 'sda', label: 'SDA', x: 20, y: 40, dirX: 0, dirY: 1 },
        { id: 'scl', label: 'SCL', x: 40, y: 40, dirX: 0, dirY: 1 },
      ],
    };
  }

  // SPI modules
  if (/\bspi\b|st7735|st7789|ili9341|ili9488|gc9a01|max7219|max7221|sd card|microsd|rc522|w5500|nrf24|mcp2515/.test(s)) {
    return {
      width: 132,
      height: 84,
      pins: [
        { id: 'vcc', label: 'VCC', x: -60, y: 40, dirX: 0, dirY: 1 },
        { id: 'gnd', label: 'GND', x: -40, y: 40, dirX: 0, dirY: 1 },
        { id: 'sck', label: 'SCK', x: -20, y: 40, dirX: 0, dirY: 1 },
        { id: 'mosi', label: 'MOSI', x: 0, y: 40, dirX: 0, dirY: 1 },
        { id: 'miso', label: 'MISO', x: 20, y: 40, dirX: 0, dirY: 1 },
        { id: 'cs', label: 'CS', x: 40, y: 40, dirX: 0, dirY: 1 },
      ],
    };
  }

  // UART / Serial modules
  if (/\buart\b|serial|baud|gps|sim800|hc-05|hc-06|nextion|dwin|rs-485|rs485|max485|fingerprint/.test(s)) {
    return {
      width: 112,
      height: 76,
      pins: [
        { id: 'vcc', label: 'VCC', x: -40, y: 40, dirX: 0, dirY: 1 },
        { id: 'gnd', label: 'GND', x: -20, y: 40, dirX: 0, dirY: 1 },
        { id: 'tx', label: 'TX', x: 20, y: 40, dirX: 0, dirY: 1 },
        { id: 'rx', label: 'RX', x: 40, y: 40, dirX: 0, dirY: 1 },
      ],
    };
  }

  // Simple 2-pin switches / passives / strips / buttons
  if (
    cat === 'csv_controls' &&
    /\b(button|switch|reed|pedal|handbrake)\b/.test(s) &&
    !/joystick|gamepad|keypad|keyboard|encoder|dial|1p12t/.test(s)
  ) {
    return {
      width: 100,
      height: 52,
      pins: [
        { id: 'p1', label: '1', x: -60, y: 0, dirX: -1, dirY: 0 },
        { id: 'p2', label: '2', x: 60, y: 0, dirX: 1, dirY: 0 },
      ],
    };
  }

  // Addressable LED strips / displays (3-4 pins)
  if (cat === 'csv_displays') {
    return {
      width: 132,
      height: 80,
      pins: [
        { id: 'vcc', label: 'VCC', x: -40, y: 40, dirX: 0, dirY: 1 },
        { id: 'gnd', label: 'GND', x: -20, y: 40, dirX: 0, dirY: 1 },
        { id: 'din', label: 'DIN', x: 20, y: 40, dirX: 0, dirY: 1 },
        { id: 'clk', label: 'CLK', x: 40, y: 40, dirX: 0, dirY: 1 },
      ],
    };
  }

  // Motor drivers / H-bridges
  if (cat === 'csv_drivers') {
    return {
      width: 120,
      height: 92,
      pins: [
        { id: 'vcc', label: 'VCC', x: -60, y: -20, dirX: -1, dirY: 0 },
        { id: 'gnd', label: 'GND', x: -60, y: 0, dirX: -1, dirY: 0 },
        { id: 'in1', label: 'IN1', x: -60, y: 20, dirX: -1, dirY: 0 },
        { id: 'out1', label: 'OUT1', x: 60, y: -20, dirX: 1, dirY: 0 },
        { id: 'out2', label: 'OUT2', x: 60, y: 0, dirX: 1, dirY: 0 },
        { id: 'in2', label: 'IN2', x: 60, y: 20, dirX: 1, dirY: 0 },
      ],
    };
  }

  // ICs -> 8-pin DIP layout
  if (cat === 'csv_ic') {
    return {
      width: 108,
      height: 96,
      pins: [
        { id: 'l1', label: '1', x: -60, y: -20, dirX: -1, dirY: 0 },
        { id: 'l2', label: '2', x: -60, y: 0, dirX: -1, dirY: 0 },
        { id: 'l3', label: '3', x: -60, y: 20, dirX: -1, dirY: 0 },
        { id: 'gnd', label: 'GND', x: -60, y: 40, dirX: -1, dirY: 0 },
        { id: 'vcc', label: 'VCC', x: 60, y: -20, dirX: 1, dirY: 0 },
        { id: 'r2', label: '6', x: 60, y: 0, dirX: 1, dirY: 0 },
        { id: 'r3', label: '5', x: 60, y: 20, dirX: 1, dirY: 0 },
        { id: 'r4', label: '4', x: 60, y: 40, dirX: 1, dirY: 0 },
      ],
    };
  }

  // Power converters / batteries
  if (cat === 'csv_power') {
    return {
      width: 108,
      height: 68,
      pins: [
        { id: 'pos', label: '+', x: -20, y: 40, dirX: 0, dirY: 1 },
        { id: 'neg', label: '-', x: 20, y: 40, dirX: 0, dirY: 1 },
      ],
    };
  }

  // Default 3-pin sensor / module (VCC, GND, SIG)
  return {
    width: 104,
    height: 76,
    pins: [
      { id: 'vcc', label: 'VCC', x: -20, y: 40, dirX: 0, dirY: 1 },
      { id: 'gnd', label: 'GND', x: 0, y: 40, dirX: 0, dirY: 1 },
      { id: 'sig', label: 'SIG', x: 20, y: 40, dirX: 0, dirY: 1 },
    ],
  };
}

export const CSV_CATEGORY_TITLES: Record<CsvCategoryId, string> = {
  csv_mcu: 'Mở rộng — Vi điều khiển & SBC',
  csv_displays: 'Mở rộng — Màn hình & LED địa chỉ',
  csv_sensors: 'Mở rộng — Cảm biến chuyên dụng',
  csv_controls: 'Mở rộng — Điều khiển & Giao tiếp người',
  csv_drivers: 'Mở rộng — Driver & Động cơ',
  csv_comm: 'Mở rộng — Truyền thông & Lưu trữ',
  csv_audio: 'Mở rộng — Âm thanh & Micro',
  csv_power: 'Mở rộng — Nguồn & Đường nguồn',
  csv_ic: 'Mở rộng — IC & Chuyển mức',
  csv_misc: 'Mở rộng — Module & Kit khác',
};

const CSV_DEF_MAP: Record<string, ComponentDefinition> = {};
const CSV_GROUP_ITEMS: Record<CsvCategoryId, ComponentType[]> = {
  csv_mcu: [],
  csv_displays: [],
  csv_sensors: [],
  csv_controls: [],
  csv_drivers: [],
  csv_comm: [],
  csv_audio: [],
  csv_power: [],
  csv_ic: [],
  csv_misc: [],
};

for (const [id, name, desc, cat] of CSV_CATALOG_ROWS) {
  const { pins, width, height } = inferPins(name, desc, cat);
  const shortName = makeShortName(name);
  const tokens = name
    .toLowerCase()
    .split(/[\s,()/\-_]+/)
    .filter((t) => t.length >= 2);
  const defaultProps =
    name.trim().toLowerCase() === 'công suất'
      ? { voltage: 5, label: '+5V' }
      : name.trim().toLowerCase() === 'gnd'
        ? { voltage: 0, label: 'GND' }
        : cat === 'csv_power'
          ? { voltage: 5, label: shortName }
          : { label: shortName };

  CSV_DEF_MAP[id] = {
    type: id as ComponentType,
    name,
    shortName,
    description: desc || name,
    function: desc || `Module ${name} dùng cho thiết kế và mô phỏng mạch điện tử.`,
    application: 'Tích hợp trong dự án Arduino, ESP32, Raspberry Pi, STM32 và mạch điện tử tổng hợp.',
    keywords: [name, shortName, cat.replace('csv_', ''), ...tokens],
    category: cat as PaletteCategory,
    width,
    height,
    pins,
    defaultProperties: defaultProps,
    idPrefix: id.replace(/^csv_/, '').slice(0, 6) || 'mod',
  };
  CSV_GROUP_ITEMS[cat].push(id as ComponentType);
}

export const CSV_COMPONENT_DEFS: Record<string, ComponentDefinition> = CSV_DEF_MAP;

export const CSV_PALETTE_GROUPS: Array<{
  id: CsvCategoryId;
  title: string;
  items: ComponentType[];
}> = (Object.keys(CSV_CATEGORY_TITLES) as CsvCategoryId[])
  .filter((id) => CSV_GROUP_ITEMS[id].length > 0)
  .map((id) => ({
    id,
    title: CSV_CATEGORY_TITLES[id],
    items: CSV_GROUP_ITEMS[id],
  }));

export function getCsvCategoryOf(type: string): CsvCategoryId | null {
  const row = CSV_DEF_MAP[type];
  if (!row) return null;
  return row.category as CsvCategoryId;
}

export function isCsvComponentType(type: string): boolean {
  return type.startsWith('csv_') && type in CSV_DEF_MAP;
}

import type { CircuitComponent, ComponentType } from '../engine/types';

// Bảng tiền tố ký hiệu chuẩn mạch in PCB cho từng loại linh kiện
const PCB_PREFIX_MAP: Partial<Record<ComponentType, string>> = {
  resistor: 'R',
  potentiometer: 'RV',
  ldr: 'LDR',
  ntc: 'RT',
  flex_sensor: 'FLX',
  force_sensor: 'FSR',
  photodiode: 'PD',
  capacitor: 'C',
  capacitor_nonpol: 'C',
  ac_capacitor: 'C',
  inductor: 'L',
  diode: 'D',
  diode_zener: 'DZ',
  diode_schottky: 'DS',
  bridge_rectifier: 'BR',
  led: 'D',
  led_rgb: 'D',
  neopixel: 'D',
  neopixel_ring_12: 'D',
  neopixel_strip_8: 'D',
  light_bulb: 'LP',
  ac_lamp: 'LP',
  npn: 'Q',
  pnp: 'Q',
  mosfet_n: 'Q',
  mosfet_p: 'Q',
  scr: 'Q',
  triac: 'TR',
  optocoupler: 'U',
  mcu: 'U',
  arduino_uno: 'U',
  reg_78xx: 'U',
  reg_3v3: 'U',
  ic_555: 'U',
  logic_and: 'U',
  logic_or: 'U',
  logic_not: 'U',
  logic_nand: 'U',
  logic_nor: 'U',
  logic_xor: 'U',
  switch: 'SW',
  push_button: 'SW',
  slideswitch: 'SW',
  dip_switch_4: 'SW',
  limit_switch: 'LS',
  tilt_sensor: 'SW',
  cb_1p: 'CB',
  cb_3p: 'CB',
  rccb: 'RC',
  fuse: 'F',
  overload_relay: 'OL',
  relay: 'K',
  contactor: 'KM',
  ssr: 'SSR',
  timer_relay: 'KT',
  transformer: 'T',
  battery_9v: 'BT',
  battery_aa: 'BT',
  battery_1v5: 'BT',
  battery_coin_3v: 'BT',
  solar_cell: 'PV',
  power_supply: 'PS',
  ac_source_1p: 'AC',
  ac_source_3p: 'AC',
  motor_dc: 'M',
  motor_1p: 'M',
  motor_3p: 'M',
  servo: 'SV',
  buzzer: 'BZ',
  speaker: 'SPK',
  water_tank: 'TK',
  underground_tank: 'BN',
  solenoid_valve: 'YV',
  sprinkler_valve: 'NZ',
  float_switch: 'FS',
  ultrasonic: 'SN',
  pir_sensor: 'SN',
  soil_moisture_sensor: 'SN',
  tmp36: 'U',
  led_7seg: 'DS',
  led_matrix_custom: 'DM',
  lcd_16x2: 'LCD',
  rf_tx: 'TX',
  rf_rx: 'RX',
  multimeter: 'MM',
  oscilloscope: 'OS',
  breadboard: 'BB',
  breadboard_large: 'BB',
  wire_junction: 'J',
  ground_pe: 'PE',
  plc_unit: 'PLC',
  esp32: 'U',
  oled_ssd1306: 'OLED',
  opamp_lm358: 'U',
  comparator_lm393: 'U',
  ic_74hc595: 'U',
  ic_cd4017: 'U',
  ic_cd4511: 'U',
  driver_l298n: 'U',
  dht22: 'SN',
  crystal: 'Y',
  varistor_mov: 'MOV',
  estop_button: 'ES',
  pilot_lamp: 'HL',
  vfd_drive: 'VFD',
  submersible_pump_dc: 'P',
  microphone: 'MIC',
  sd_card: 'SD',
  jack_audio_35: 'J',
  jack_dc_barrel: 'DC',
  usb_20: 'USB',
  usb_30: 'USB',
  usb_mini: 'USB',
  usb_micro: 'USB',
  usb_type_c: 'USBC',
  lightning_port: 'LTG',
  pin_header: 'CN',
  terminal_block: 'TB',
  rj11_jack: 'RJ',
  rj45_jack: 'RJ',
  ac_plug_1p: 'XP',
  ac_socket_1p: 'XS',
  ac_plug_3p: 'XP',
  ac_socket_3p: 'XS',
};

export function getDesignatorPrefix(type: ComponentType): string {
  return PCB_PREFIX_MAP[type] ?? 'X';
}

/**
 * Tự động sinh nhãn ký hiệu linh kiện kế tiếp (ví dụ: R1, R2, D1, U1, SW1...)
 * dựa trên tập linh kiện hiện có trên vùng vẽ.
 */
export function generateNextDesignator(
  type: ComponentType,
  existingComponents: CircuitComponent[]
): string {
  const prefix = getDesignatorPrefix(type);
  const usedNumbers = new Set<number>();
  const re = new RegExp(`^${prefix}(\\d+)$`, 'i');

  for (const c of existingComponents) {
    const des = c.properties.designator?.trim();
    if (!des) continue;
    const match = des.match(re);
    if (match) {
      usedNumbers.add(parseInt(match[1], 10));
    }
  }

  let n = 1;
  while (usedNumbers.has(n)) n += 1;
  return `${prefix}${n}`;
}

/**
 * Vị trí mặc định của nhãn ký hiệu PCB lệch nhẹ lên trên bên trái thân linh kiện.
 */
export function getDefaultDesignatorOffset(type: ComponentType): { x: number; y: number } {
  switch (type) {
    case 'battery_9v':
      return { x: -42, y: -50 };
    case 'arduino_uno':
      return { x: -82, y: -98 };
    case 'mcu':
      return { x: -66, y: -82 };
    case 'multimeter':
      return { x: -50, y: -68 };
    case 'oscilloscope':
      return { x: -68, y: -56 };
    case 'power_supply':
      return { x: -64, y: -54 };
    case 'transformer':
      return { x: -58, y: -54 };
    case 'motor_1p':
      return { x: -46, y: -56 };
    case 'motor_3p':
      return { x: -54, y: -64 };
    case 'water_tank':
      return { x: -56, y: -66 };
    case 'underground_tank':
      return { x: -58, y: -62 };
    case 'solenoid_valve':
      return { x: -48, y: -48 };
    case 'sprinkler_valve':
      return { x: -42, y: -48 };
    case 'float_switch':
      return { x: -46, y: -56 };
    case 'ground_pe':
      return { x: -24, y: -48 };
    case 'plc_unit':
      return { x: -72, y: -82 };
    case 'speaker':
      return { x: -44, y: -52 };
    case 'lcd_16x2':
      return { x: -88, y: -58 };
    case 'switch':
      return { x: -42, y: -32 };
    case 'resistor':
    case 'diode':
    case 'diode_zener':
    case 'diode_schottky':
    case 'inductor':
    case 'fuse':
      return { x: -38, y: -24 };
    case 'led':
    case 'capacitor':
    case 'capacitor_nonpol':
      return { x: -30, y: -32 };
    case 'breadboard':
    case 'breadboard_large':
      return { x: -80, y: -138 };
    case 'wire_junction':
      return { x: 10, y: -10 };
    default:
      return { x: -32, y: -34 };
  }
}

/**
 * Đảm bảo mọi linh kiện trong mạch (kể cả mạch mẫu cũ) đều có nhãn ký hiệu PCB hợp lệ.
 */
export function ensureComponentDesignators(components: CircuitComponent[]): CircuitComponent[] {
  const acc: CircuitComponent[] = [];
  for (const comp of components) {
    if (comp.type === 'wire_junction') {
      acc.push(comp);
      continue;
    }
    if (comp.properties.designator && comp.properties.designator.trim()) {
      acc.push(comp);
      continue;
    }
    const nextDes = generateNextDesignator(comp.type, acc);
    acc.push({
      ...comp,
      properties: {
        ...comp.properties,
        designator: nextDes,
      },
    });
  }
  return acc;
}

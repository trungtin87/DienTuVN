import { COMPONENT_DEFS, getLdrResistance, getPinKey } from './componentMeta';
import type { CircuitGraph } from './graph';
import type { CircuitComponent, ComponentSimulationResult, ComponentStatus } from './types';

const R_ON = 0.01;
const R_OFF = 1e9;
const R_HIGHZ = 1e7;

export interface CatalogVoltageSource {
  compId: string;
  nPos: number;
  nNeg: number;
  voltage: number;
  rInt: number;
}

const BATTERY_TYPES = new Set([
  'battery_1v5',
  'battery_coin_3v',
  'solar_cell',
  'potato_battery',
  'lemon_battery',
  'power_supply',
  'function_generator',
  'usb_a',
]);

export function getCatalogBatteryVoltage(comp: CircuitComponent): number {
  switch (comp.type) {
    case 'battery_1v5':
      return comp.properties.voltage ?? 1.5;
    case 'battery_coin_3v':
      return comp.properties.voltage ?? 3.0;
    case 'solar_cell': {
      const base = comp.properties.voltage ?? 6.0;
      const light = Math.max(0, Math.min(100, comp.properties.lightLevel ?? 80));
      return Number((base * (light / 100)).toFixed(2));
    }
    case 'potato_battery':
      return comp.properties.voltage ?? 0.9;
    case 'lemon_battery':
      return comp.properties.voltage ?? 1.0;
    case 'power_supply':
      return comp.properties.voltage ?? 12;
    case 'function_generator':
      return comp.properties.voltage ?? 5;
    case 'usb_a':
      return 5.0;
    default:
      return 0;
  }
}

export function getCatalogBatteryPins(comp: CircuitComponent): [string, string] | null {
  if (!BATTERY_TYPES.has(comp.type)) return null;
  if (comp.type === 'usb_a') return ['vcc', 'gnd'];
  return ['pos', 'neg'];
}

export function isCatalogBattery(comp: CircuitComponent): boolean {
  return BATTERY_TYPES.has(comp.type);
}

export function getCatalogTwoPinResistance(comp: CircuitComponent): number | null {
  switch (comp.type) {
    case 'graphite':
      return comp.properties.resistance ?? 100;
    case 'pencil':
      return comp.properties.resistance ?? 500;
    case 'eraser':
      return comp.properties.resistance ?? 1_000_000_000;
    case 'paperclip':
      return comp.properties.resistance ?? 0.05;
    case 'banana':
      return comp.properties.resistance ?? 10_000;
    case 'light_bulb':
      return comp.properties.resistance ?? 48;
    case 'capacitor_nonpol':
      return R_HIGHZ;
    case 'photodiode':
    case 'ambient_light_sensor':
      return getLdrResistance(comp.properties.lightLevel ?? 50);
    case 'flex_sensor': {
      const deg = Math.max(0, Math.min(180, comp.properties.bendAngle ?? 0));
      return Math.round(10_000 + (deg / 180) * 90_000);
    }
    case 'force_sensor': {
      const n = Math.max(0, Math.min(10, comp.properties.forceN ?? 0));
      if (n <= 0.05) return 100_000;
      return Math.round(Math.max(250, 100_000 / (1 + n * 40)));
    }
    case 'tilt_sensor':
      return comp.properties.tilted ? R_OFF : R_ON;
    case 'vibration_motor':
      return 30;
    case 'hobby_gearmotor':
      return 45;
    case 'motor_dc_encoder':
      return 40;
    case 'oscilloscope':
      return 1e8;
    default:
      return null;
  }
}

export function getCatalogTwoPinIds(comp: CircuitComponent): [string, string] | null {
  switch (comp.type) {
    case 'photodiode':
      return ['anode', 'cathode'];
    case 'vibration_motor':
    case 'hobby_gearmotor':
    case 'motor_dc_encoder':
    case 'oscilloscope':
      return ['pos', 'neg'];
    case 'graphite':
    case 'pencil':
    case 'eraser':
    case 'paperclip':
    case 'banana':
    case 'light_bulb':
    case 'capacitor_nonpol':
    case 'ambient_light_sensor':
    case 'flex_sensor':
    case 'force_sensor':
    case 'tilt_sensor':
      return ['p1', 'p2'];
    default:
      return null;
  }
}

export function stampCatalogComponent(
  comp: CircuitComponent,
  graph: CircuitGraph,
  stampConductance: (nA: number | undefined, nB: number | undefined, g: number) => void
): boolean {
  const twoPins = getCatalogTwoPinIds(comp);
  const r2 = getCatalogTwoPinResistance(comp);
  if (twoPins && r2 !== null) {
    const n1 = graph.pinToNode[getPinKey(comp.id, twoPins[0])];
    const n2 = graph.pinToNode[getPinKey(comp.id, twoPins[1])];
    stampConductance(n1, n2, 1 / r2);
    return true;
  }

  switch (comp.type) {
    case 'slideswitch': {
      const pos = comp.properties.switchPos ?? 0;
      const nCom = graph.pinToNode[getPinKey(comp.id, 'com')];
      const nT1 = graph.pinToNode[getPinKey(comp.id, 't1')];
      const nT2 = graph.pinToNode[getPinKey(comp.id, 't2')];
      stampConductance(nCom, nT1, 1 / (pos === 0 ? R_ON : R_OFF));
      stampConductance(nCom, nT2, 1 / (pos === 1 ? R_ON : R_OFF));
      return true;
    }
    case 'dip_switch_dpst':
    case 'dip_switch_4':
    case 'dip_switch_6': {
      const count = comp.type === 'dip_switch_dpst' ? 2 : comp.type === 'dip_switch_4' ? 4 : 6;
      const states = comp.properties.dipStates ?? [];
      for (let i = 1; i <= count; i++) {
        const closed = Boolean(states[i - 1] ?? (count === 2 ? comp.properties.closed : false));
        stampConductance(
          graph.pinToNode[getPinKey(comp.id, `a${i}`)],
          graph.pinToNode[getPinKey(comp.id, `b${i}`)],
          1 / (closed ? R_ON : R_OFF)
        );
      }
      return true;
    }
    case 'neopixel':
    case 'neopixel_ring_12':
    case 'neopixel_ring_16':
    case 'neopixel_ring_24':
    case 'neopixel_strip_4':
    case 'neopixel_strip_6':
    case 'neopixel_strip_8':
    case 'neopixel_strip_10':
    case 'neopixel_strip_12':
    case 'neopixel_strip_16':
    case 'neopixel_strip_20':
    case 'clock_display_7seg':
    case 'tmp36':
    case 'gas_sensor':
    case 'pir_sensor':
    case 'soil_moisture_sensor':
    case 'ultrasonic_3pin':
    case 'ir_sensor':
    case 'ir_remote': {
      const nVcc = graph.pinToNode[getPinKey(comp.id, 'vcc')];
      const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
      stampConductance(nVcc, nGnd, 1 / 500);
      return true;
    }
    case 'lcd_16x2_parallel': {
      const nVdd = graph.pinToNode[getPinKey(comp.id, 'vdd')];
      const nVss = graph.pinToNode[getPinKey(comp.id, 'vss')];
      stampConductance(nVdd, nVss, 1 / 500);
      return true;
    }
    case 'reg_3v3': {
      const nIn = graph.pinToNode[getPinKey(comp.id, 'in')];
      const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
      stampConductance(nIn, nGnd, 1 / 2000);
      return true;
    }
    case 'nmos_small':
    case 'pmos_small':
    case 'mosfet_p':
    case 'tip120': {
      const p1 = comp.type === 'tip120' ? 'collector' : 'd';
      const p2 = comp.type === 'tip120' ? 'emitter' : 's';
      const n1 = graph.pinToNode[getPinKey(comp.id, p1)];
      const n2 = graph.pinToNode[getPinKey(comp.id, p2)];
      stampConductance(n1, n2, 1 / R_HIGHZ);
      return true;
    }
    case 'relay_dpdt': {
      const nA1 = graph.pinToNode[getPinKey(comp.id, 'a1')];
      const nA2 = graph.pinToNode[getPinKey(comp.id, 'a2')];
      stampConductance(nA1, nA2, 1 / 70);
      return true;
    }
    case 'wire_junction':
    case 'header_8pin':
    case 'breadboard_small':
    case 'breadboard_large':
    case 'keypad_4x4':
    case 'arduino_uno':
    case 'microbit':
    case 'microbit_breakout':
    case 'attiny':
    case 'ic_556':
    case 'opamp_741':
    case 'ic_lm339':
    case 'ic_lm393':
    case 'l293d':
    case 'ic_7400':
    case 'ic_7402':
    case 'ic_7408':
    case 'ic_7432':
    case 'ic_7486':
    case 'ic_7404':
    case 'ic_7414':
    case 'ic_74132':
    case 'ic_7410':
    case 'ic_7411':
    case 'ic_7427':
    case 'ic_7420':
    case 'ic_7421':
    case 'ic_7473':
    case 'ic_7474':
    case 'ic_7475':
    case 'ic_7493':
    case 'ic_7483':
    case 'ic_74595':
    case 'ic_cd4017':
    case 'ic_cd4511':
    case 'ic_pcf8574': {
      // Đảm bảo không bị suy biến ma trận cho linh kiện catalog
      const def = COMPONENT_DEFS[comp.type];
      if (def && def.pins.length > 0 && graph.groundNode >= 0) {
        const vccPin = def.pins.find((p) => p.label === 'VCC' || p.id === 'vcc' || p.id === 'v5');
        const gndPin = def.pins.find((p) => p.label === 'GND' || p.id === 'gnd');
        if (vccPin && gndPin) {
          stampConductance(
            graph.pinToNode[getPinKey(comp.id, vccPin.id)],
            graph.pinToNode[getPinKey(comp.id, gndPin.id)],
            1 / 2000
          );
        }
      }
      return true;
    }
    default:
      if (comp.type.startsWith('csv_')) {
        const def = COMPONENT_DEFS[comp.type];
        if (def) {
          const vccPin = def.pins.find((p) => p.id === 'vcc' || p.id === '5v' || p.id === '3v3' || p.id === 'pos');
          const gndPin = def.pins.find((p) => p.id === 'gnd' || p.id === 'neg');
          if (vccPin && gndPin) {
            stampConductance(
              graph.pinToNode[getPinKey(comp.id, vccPin.id)],
              graph.pinToNode[getPinKey(comp.id, gndPin.id)],
              1 / 1000
            );
          } else if (def.pins.length === 2) {
            stampConductance(
              graph.pinToNode[getPinKey(comp.id, def.pins[0].id)],
              graph.pinToNode[getPinKey(comp.id, def.pins[1].id)],
              1 / 1000
            );
          }
        }
        return true;
      }
      return false;
  }
}

export function extractCatalogResult(
  comp: CircuitComponent,
  pinVoltages: Record<string, number>,
  sourceCurrents: Record<string, number>,
  addInjection: (pinKey: string, amps: number) => void
): { result: ComponentSimulationResult; addedSourceCurrent: number } | null {
  const def = COMPONENT_DEFS[comp.type];
  if (!def) return null;
  const resPins: Record<string, number> = {};
  for (const p of def.pins) {
    resPins[p.id] = pinVoltages[getPinKey(comp.id, p.id)] ?? 0;
  }

  const batPins = getCatalogBatteryPins(comp);
  if (batPins) {
    const kPos = getPinKey(comp.id, batPins[0]);
    const kNeg = getPinKey(comp.id, batPins[1]);
    const vPos = resPins[batPins[0]] ?? 0;
    const vNeg = resPins[batPins[1]] ?? 0;
    const current = sourceCurrents[comp.id] ?? 0;
    addInjection(kPos, current);
    addInjection(kNeg, -current);
    const voltageDrop = Math.abs(vPos - vNeg);
    const status: ComponentStatus =
      Math.abs(current) >= 2.0 ? 'short_circuit' : Math.abs(current) < 1e-5 ? 'open' : 'ok';
    return {
      addedSourceCurrent: Math.max(0, current),
      result: {
        id: comp.id,
        pinVoltages: resPins,
        current,
        voltageDrop,
        power: Math.abs(current * voltageDrop),
        brightness: 0,
        status,
      },
    };
  }

  const twoPins = getCatalogTwoPinIds(comp);
  const r2 = getCatalogTwoPinResistance(comp);
  if (twoPins && r2 !== null) {
    const k1 = getPinKey(comp.id, twoPins[0]);
    const k2 = getPinKey(comp.id, twoPins[1]);
    const v1 = resPins[twoPins[0]] ?? 0;
    const v2 = resPins[twoPins[1]] ?? 0;
    const current = (v1 - v2) / r2;
    const voltageDrop = Math.abs(v1 - v2);
    if (comp.type !== 'oscilloscope') {
      addInjection(k1, -current);
      addInjection(k2, current);
    }
    const brightness =
      comp.type === 'light_bulb' ? Math.max(0, Math.min(1, voltageDrop / 6)) : 0;
    const isRunning =
      (comp.type === 'vibration_motor' ||
        comp.type === 'hobby_gearmotor' ||
        comp.type === 'motor_dc_encoder') &&
      voltageDrop >= 1.0;
    return {
      addedSourceCurrent: 0,
      result: {
        id: comp.id,
        pinVoltages: resPins,
        current,
        voltageDrop,
        power: Math.abs(current * voltageDrop),
        brightness: isRunning ? 1 : brightness,
        status: isRunning
          ? 'running'
          : comp.type === 'light_bulb' && brightness > 0.05
            ? 'on'
            : Math.abs(current) >= 1e-5
              ? 'ok'
              : 'open',
        ...(comp.type === 'oscilloscope' ? { meterValue: v1 - v2 } : {}),
        effectiveResistance: r2,
      },
    };
  }

  const vccPin = def.pins.find((p) => p.id === 'vcc' || p.id === 'vdd' || p.id === 'v5' || p.label === 'VCC');
  const gndPin = def.pins.find((p) => p.id === 'gnd' || p.id === 'vss' || p.label === 'GND');
  const vDiff =
    vccPin && gndPin ? Math.abs((resPins[vccPin.id] ?? 0) - (resPins[gndPin.id] ?? 0)) : 0;
  const powered = vDiff >= 2.0;

  return {
    addedSourceCurrent: 0,
    result: {
      id: comp.id,
      pinVoltages: resPins,
      current: powered ? vDiff / 500 : 0,
      voltageDrop: vDiff,
      power: powered ? (vDiff * vDiff) / 500 : 0,
      brightness: powered ? 1 : 0,
      status: comp.type === 'wire_junction' ? 'ok' : powered ? 'on' : 'open',
    },
  };
}

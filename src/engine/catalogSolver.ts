import { COMPONENT_DEFS, getLdrResistance, getPinKey } from './componentMeta';
import type { CircuitGraph } from './graph';
import type { CircuitComponent, ComponentSimulationResult, ComponentStatus } from './types';

const R_ON = 0.01;
const R_OFF = 1e9;
const R_HIGHZ = 1e7;

const BATTERY_TYPES = new Set([
  'battery_1v5',
  'battery_coin_3v',
  'solar_cell',
  'power_supply',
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
    case 'power_supply':
      return comp.properties.voltage ?? 12;
    default:
      return 0;
  }
}

export function getCatalogBatteryPins(comp: CircuitComponent): [string, string] | null {
  if (!BATTERY_TYPES.has(comp.type)) return null;
  return ['pos', 'neg'];
}

export function isCatalogBattery(comp: CircuitComponent): boolean {
  return BATTERY_TYPES.has(comp.type);
}

/** Tính điện áp ngõ ra mong muốn cho các cảm biến chủ động khi đã được cấp nguồn VCC–GND */
export function getCatalogSensorOutputSpec(
  comp: CircuitComponent
): { outPin: string; voltage: number; rOut: number } | null {
  switch (comp.type) {
    case 'tmp36': {
      const tempC = Math.max(-40, Math.min(125, comp.properties.temperatureC ?? 25));
      const vOut = Math.max(0.1, Math.min(1.75, 0.5 + 0.01 * tempC));
      return { outPin: 'vout', voltage: vOut, rOut: 50 };
    }
    case 'pir_sensor': {
      const vOut = comp.properties.motionDetected ? 3.3 : 0;
      return { outPin: 'sig', voltage: vOut, rOut: 100 };
    }
    case 'soil_moisture_sensor': {
      const pct = Math.max(0, Math.min(100, comp.properties.soilMoisture ?? 45));
      // Đất khô (0%) ~4.2V, đất ướt bão hòa (100%) ~1.2V
      const vOut = 4.2 - 3.0 * (pct / 100);
      return { outPin: 'sig', voltage: vOut, rOut: 100 };
    }
    default:
      return null;
  }
}

export function getCatalogTwoPinResistance(comp: CircuitComponent): number | null {
  switch (comp.type) {
    case 'light_bulb':
      return comp.properties.resistance ?? 48;
    case 'capacitor_nonpol':
      return R_HIGHZ;
    case 'photodiode':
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
    case 'oscilloscope':
      return ['pos', 'neg'];
    case 'light_bulb':
    case 'capacitor_nonpol':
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
    case 'dip_switch_4': {
      const states = comp.properties.dipStates ?? [];
      for (let i = 1; i <= 4; i++) {
        const closed = Boolean(states[i - 1]);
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
    case 'neopixel_strip_8':
    case 'led_matrix_custom':
    case 'tmp36':
    case 'pir_sensor':
    case 'soil_moisture_sensor': {
      const nVcc = graph.pinToNode[getPinKey(comp.id, 'vcc')];
      const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
      stampConductance(nVcc, nGnd, 1 / 500);
      return true;
    }
    case 'wire_junction':
    case 'breadboard_large':
    case 'arduino_uno': {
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
    return {
      addedSourceCurrent: 0,
      result: {
        id: comp.id,
        pinVoltages: resPins,
        current,
        voltageDrop,
        power: Math.abs(current * voltageDrop),
        brightness,
        status:
          comp.type === 'light_bulb' && brightness > 0.05
            ? 'on'
            : comp.type === 'tilt_sensor'
              ? comp.properties.tilted
                ? 'open'
                : 'closed'
              : Math.abs(current) >= 1e-5
                ? 'ok'
                : 'open',
        ...(comp.type === 'oscilloscope' ? { meterValue: v1 - v2 } : {}),
        effectiveResistance: r2,
      },
    };
  }

  if (comp.type === 'slideswitch') {
    const pos = comp.properties.switchPos ?? 0;
    const targetPin = pos === 0 ? 't1' : 't2';
    const vCom = resPins.com ?? 0;
    const vT = resPins[targetPin] ?? 0;
    const current = (vCom - vT) / R_ON;
    addInjection(getPinKey(comp.id, 'com'), -current);
    addInjection(getPinKey(comp.id, targetPin), current);
    return {
      addedSourceCurrent: 0,
      result: {
        id: comp.id,
        pinVoltages: resPins,
        current,
        voltageDrop: Math.abs(vCom - vT),
        power: 0,
        brightness: 0,
        status: 'closed',
      },
    };
  }

  if (comp.type === 'dip_switch_4') {
    const states = comp.properties.dipStates ?? [false, false, false, false];
    let totalI = 0;
    for (let i = 1; i <= 4; i++) {
      if (states[i - 1]) {
        const va = resPins[`a${i}`] ?? 0;
        const vb = resPins[`b${i}`] ?? 0;
        const ic = (va - vb) / R_ON;
        addInjection(getPinKey(comp.id, `a${i}`), -ic);
        addInjection(getPinKey(comp.id, `b${i}`), ic);
        totalI += Math.abs(ic);
      }
    }
    const anyOn = states.some(Boolean);
    return {
      addedSourceCurrent: 0,
      result: {
        id: comp.id,
        pinVoltages: resPins,
        current: totalI,
        voltageDrop: 0,
        power: 0,
        brightness: anyOn ? 1 : 0,
        status: anyOn ? 'closed' : 'open',
      },
    };
  }

  const vccPin = def.pins.find((p) => p.id === 'vcc' || p.id === 'v5' || p.label === 'VCC');
  const gndPin = def.pins.find((p) => p.id === 'gnd' || p.label === 'GND');
  const vDiff =
    vccPin && gndPin ? Math.abs((resPins[vccPin.id] ?? 0) - (resPins[gndPin.id] ?? 0)) : 0;
  const powered = vDiff >= 2.0;

  // Sensor active output injection
  const sensorSpec = getCatalogSensorOutputSpec(comp);
  if (sensorSpec) {
    const iVcc = powered ? vDiff / 500 : 0;
    if (vccPin && gndPin) {
      addInjection(getPinKey(comp.id, vccPin.id), -iVcc);
      addInjection(getPinKey(comp.id, gndPin.id), iVcc);
    }
    const isHigh = powered && (resPins[sensorSpec.outPin] ?? 0) >= 2.0;
    return {
      addedSourceCurrent: 0,
      result: {
        id: comp.id,
        pinVoltages: resPins,
        current: iVcc,
        voltageDrop: vDiff,
        power: powered ? vDiff * iVcc : 0,
        brightness: powered ? 1 : 0,
        status: comp.type === 'pir_sensor' ? (powered ? (isHigh ? 'high' : 'low') : 'off') : powered ? 'on' : 'off',
        meterValue: powered ? resPins[sensorSpec.outPin] ?? 0 : 0,
      },
    };
  }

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

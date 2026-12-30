import { COMPONENT_DEFS, getLdrResistance, getPinKey } from './componentMeta';
import type { CircuitGraph } from './graph';
import {
  getComponentGndPins,
  getComponentPinMode,
  getComponentPins,
  getComponentPowerPins,
  resolvePinRole,
} from './pinoutCatalog';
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
    case 'dht22': {
      const tempC = Math.max(-40, Math.min(80, comp.properties.temperatureC ?? 28));
      const hum = Math.max(0, Math.min(100, comp.properties.humidityPct ?? 65));
      // Tín hiệu đại diện 0..3.3V kết hợp nhiệt độ & độ ẩm để mạch cảm biến có phản hồi rõ
      const vOut = Math.max(0.2, Math.min(3.3, 0.5 + (hum / 100) * 1.8 + ((tempC + 20) / 100) * 0.8));
      return { outPin: 'data', voltage: vOut, rOut: 120 };
    }
    case 'microphone': {
      const level = Math.max(0, Math.min(1, comp.properties.micLevel ?? 0));
      return { outPin: 'out', voltage: Number((level * 3.3).toFixed(3)), rOut: 120 };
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
    case 'estop_button':
      return comp.properties.estopLatched || comp.properties.closed === false ? R_OFF : R_ON;
    case 'crystal':
      return R_HIGHZ;
    case 'varistor_mov':
      return 1e7;
    case 'pilot_lamp':
      return Math.max(20, comp.properties.resistance ?? 2400);
    case 'submersible_pump_dc': {
      const v = comp.properties.ratedVoltage ?? 12;
      const p = Math.max(2, comp.properties.ratedPower ?? 18);
      return Math.max(1, (v * v) / p);
    }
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
    case 'pilot_lamp':
      return ['x1', 'x2'];
    case 'submersible_pump_dc':
      return ['pos', 'neg'];
    case 'light_bulb':
    case 'capacitor_nonpol':
    case 'flex_sensor':
    case 'force_sensor':
    case 'tilt_sensor':
    case 'crystal':
    case 'varistor_mov':
    case 'estop_button':
      return ['p1', 'p2'];
    default:
      return null;
  }
}

export interface CatalogSupplyBranch {
  posPin: string;
  negPin: string;
  resistance: number;
}

/** Nguồn chân lý duy nhất cho các nhánh nguồn nội bộ của linh kiện danh mục (đảm bảo đóng dấu MNA và KCL addInjection khớp tuyệt đối) */
export function getCatalogSupplyBranches(comp: CircuitComponent): CatalogSupplyBranch[] {
  switch (comp.type) {
    case 'neopixel':
    case 'neopixel_ring_12':
    case 'neopixel_strip_8':
    case 'led_matrix_custom':
    case 'tmp36':
    case 'pir_sensor':
    case 'soil_moisture_sensor':
      return [{ posPin: 'vcc', negPin: 'gnd', resistance: 500 }];
    case 'dht22':
    case 'microphone':
    case 'sd_card':
    case 'oled_ssd1306':
    case 'opamp_lm358':
    case 'comparator_lm393':
    case 'ic_74hc595':
    case 'ic_cd4017':
    case 'ic_cd4511':
      return [{ posPin: 'vcc', negPin: 'gnd', resistance: 800 }];
    case 'driver_l298n': {
      const branches: CatalogSupplyBranch[] = [{ posPin: 'vs', negPin: 'gnd', resistance: 500 }];
      if (getComponentPinMode(comp) === 'full') {
        branches.push({ posPin: 'v5', negPin: 'gnd', resistance: 1200 });
      }
      return branches;
    }
    case 'esp32':
      return [
        { posPin: 'vin', negPin: 'gnd', resistance: 1000 },
        { posPin: 'v3v3', negPin: 'gnd', resistance: 1000 },
      ];
    case 'vfd_drive':
      return [{ posPin: 'l', negPin: 'n', resistance: 400 }];
    case 'breadboard_large':
    case 'arduino_uno': {
      const def = COMPONENT_DEFS[comp.type];
      if (!def || def.pins.length === 0) return [];
      const activePins = getComponentPins(comp, def.pins);
      const vccPin = activePins.find((p) => p.label === 'VCC' || p.id === 'vcc' || p.id === 'v5');
      const gndPin = activePins.find((p) => p.label === 'GND' || p.id === 'gnd');
      if (vccPin && gndPin) {
        const branches: CatalogSupplyBranch[] = [
          { posPin: vccPin.id, negPin: gndPin.id, resistance: 2000 },
        ];
        if (comp.type === 'arduino_uno' && getComponentPinMode(comp) === 'full') {
          branches.push({ posPin: 'vin', negPin: gndPin.id, resistance: 2000 });
        }
        return branches;
      }
      return [];
    }
    default:
      return [];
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
    case 'wire_junction':
      return true;
    default: {
      const supplyBranches = getCatalogSupplyBranches(comp);
      if (supplyBranches.length === 0) return false;
      for (const br of supplyBranches) {
        stampConductance(
          graph.pinToNode[getPinKey(comp.id, br.posPin)],
          graph.pinToNode[getPinKey(comp.id, br.negPin)],
          1 / br.resistance
        );
      }
      return true;
    }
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
  const activePins = getComponentPins(comp, def.pins);
  const resPins: Record<string, number> = {};
  for (const p of activePins) {
    resPins[p.id] = resolvePinRole(p) === 'nc' ? 0 : (pinVoltages[getPinKey(comp.id, p.id)] ?? 0);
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
    const isPumpRunning = comp.type === 'submersible_pump_dc' && voltageDrop >= 4.0;
    const isPilotLit = comp.type === 'pilot_lamp' && voltageDrop >= 5.0;
    const brightness =
      comp.type === 'light_bulb'
        ? Math.max(0, Math.min(1, voltageDrop / 6))
        : isPilotLit
          ? Math.max(0.25, Math.min(1, voltageDrop / (comp.properties.ratedVoltage ?? 220)))
          : isPumpRunning
            ? Math.max(0.3, Math.min(1, voltageDrop / (comp.properties.ratedVoltage ?? 12)))
            : 0;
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
          comp.type === 'submersible_pump_dc'
            ? isPumpRunning
              ? 'running'
              : 'open'
            : comp.type === 'estop_button'
              ? comp.properties.estopLatched || comp.properties.closed === false
                ? 'open'
                : 'closed'
              : (comp.type === 'light_bulb' || comp.type === 'pilot_lamp') && brightness > 0.05
                ? 'on'
                : comp.type === 'tilt_sensor'
                  ? comp.properties.tilted
                    ? 'open'
                    : 'closed'
                  : Math.abs(current) >= 1e-6
                    ? 'ok'
                    : 'open',
        ...(isPumpRunning ? { actualRpm: Math.round(2800 * Math.min(1.2, voltageDrop / (comp.properties.ratedVoltage ?? 12))), ratedRpm: 2800 } : {}),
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

  const powerPins = getComponentPowerPins(activePins);
  const gndPins = getComponentGndPins(activePins);
  const vDiff = gndPins.length > 0
    ? powerPins.reduce(
        (maxV, p) =>
          gndPins.reduce(
            (innerMax, g) =>
              Math.max(innerMax, Math.abs((resPins[p.id] ?? 0) - (resPins[g.id] ?? 0))),
            maxV
          ),
        0
      )
    : 0;
  const powered = (comp.type === 'esp32' && Boolean(comp.properties.usbPowered)) || vDiff >= 2.0;

  const supplyBranches = getCatalogSupplyBranches(comp);
  let totalSupplyCurrent = 0;
  let totalSupplyPower = 0;
  for (const br of supplyBranches) {
    const vPos = resPins[br.posPin] ?? 0;
    const vNeg = resPins[br.negPin] ?? 0;
    const iBr = (vPos - vNeg) / br.resistance;
    if (Math.abs(iBr) > 1e-12) {
      addInjection(getPinKey(comp.id, br.posPin), -iBr);
      addInjection(getPinKey(comp.id, br.negPin), iBr);
    }
    totalSupplyCurrent += Math.abs(iBr);
    totalSupplyPower += Math.abs(iBr * (vPos - vNeg));
  }

  // Sensor active output injection
  const sensorSpec = getCatalogSensorOutputSpec(comp);
  if (sensorSpec) {
    const isHigh = powered && (resPins[sensorSpec.outPin] ?? 0) >= 2.0;
    return {
      addedSourceCurrent: 0,
      result: {
        id: comp.id,
        pinVoltages: resPins,
        current: totalSupplyCurrent,
        voltageDrop: vDiff,
        power: totalSupplyPower,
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
      current: totalSupplyCurrent,
      voltageDrop: vDiff,
      power: totalSupplyPower,
      brightness: def.category === 'connectors' ? 0 : powered ? 1 : 0,
      status:
        comp.type === 'wire_junction' || def.category === 'connectors'
          ? 'ok'
          : powered
            ? 'on'
            : 'open',
    },
  };
}

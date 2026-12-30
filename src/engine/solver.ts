import { cAbs, solveAcDomain } from './acSolver';
import {
  extractCatalogResult,
  getCatalogBatteryPins,
  getCatalogBatteryVoltage,
  getCatalogSensorOutputSpec,
  isCatalogBattery,
  stampCatalogComponent,
} from './catalogSolver';
import { COMPONENT_DEFS, getLdrResistance, getPinKey, LED_COLOR_MAP } from './componentMeta';
import {
  computeOpticalLinks,
  computeWirelessLinks,
  type WirelessRxState,
} from './coupling';
import { buildCircuitGraph, type CircuitGraph } from './graph';
import { getComponentPinMode } from './pinoutCatalog';
import {
  computeActualMotorRpm,
  computeComponentSteadyTemp,
  computeMotorSpecs,
  computeWireSteadyTemp,
  evaluateComponentThermal,
  evaluateWireThermal,
  getNtcResistance,
  SPEAKER_BAND_SPECS,
} from './physics';
import { evaluateFloatSwitches, solveHydraulics } from './hydraulics';
import type {
  CircuitComponent,
  ComponentSimulationResult,
  ComponentStatus,
  McuDigitalPin,
  McuRuntimeState,
  SimulationResult,
  SimulationWarning,
  TransientState,
  Wire,
  WireJunction,
  WireSimulationResult,
} from './types';

const G_MIN = 1e-11; // Leakage conductance keeps floating islands non-singular
const R_SWITCH_ON = 0.01;
const R_SWITCH_OFF = 1e9;
const R_AMMETER = 0.01;
const R_VOLTMETER = 1e8;
const R_BATTERY_INT = 0.01;
const R_LED_ON = 0.1;
const R_LED_OFF = 1e8;
const R_DIODE_ON = 0.05;
const R_DIODE_OFF = 1e8;
const R_BJT_BE_ON = 10;
const R_BJT_CE_SAT = 1.5;
const R_BJT_OFF = 1e8;
const R_LOGIC_OUT = 15;
const R_MCU_IO_OUT = 15;
const R_INPUT_HIGHZ = 1e7;
const LOGIC_THRESHOLD_V = 2.5;
const V_LOGIC_HIGH = 5.0;
const V_BJT_BE_ON = 0.65;
const V_BJT_CE_SAT = 0.2;
const CURRENT_DISPLAY_EPS = 1e-5;
const WIRE_ANIM_EPS = 1e-7;
const SHORT_CIRCUIT_AMPS = 2.0;

const MCU_DIGITAL_PINS: McuDigitalPin[] = ['d2', 'd3', 'd4', 'd5'];
const RGB_PINS: Array<'r' | 'g' | 'b'> = ['r', 'g', 'b'];
const SEG_PINS: Array<'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g'> = [
  'a',
  'b',
  'c',
  'd',
  'e',
  'f',
  'g',
];

function getDcCoilResistance(coilVoltage: number): number {
  if (coilVoltage <= 6) return 70;
  if (coilVoltage <= 14) return 240;
  return 600;
}

export interface SolveOptions {
  /** Transient time step in seconds (e.g. 0.05). Omit or 0 for pure DC steady-state. */
  dt?: number;
  /** Previous transient state (capacitor voltages, MCU pin levels). */
  transient?: TransientState;
  /** Explicit wire-to-wire electrical junctions */
  junctions?: WireJunction[];
  /** Timer Relay IDs whose ON-Delay countdown has completed */
  timerActiveIds?: Record<string, boolean>;
  /** NE555 IDs currently in HIGH square-wave phase */
  oscPhaseHighIds?: Record<string, boolean>;
  /** Current water tank fill percentages (0..100) keyed by tank component ID */
  tankLevels?: Record<string, number>;
  /** Previous float switch contact states (COM-NO closed) for hysteresis continuity */
  floatSwitchStates?: Record<string, boolean>;
}

/**
 * Solves A * x = b using Gaussian elimination with partial pivoting.
 */
export function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  if (n === 0) return [];

  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let row = col + 1; row < n; row++) {
      const val = Math.abs(M[row][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = row;
      }
    }

    if (maxAbs < 1e-15 || !Number.isFinite(maxAbs)) {
      return null;
    }

    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }

    const pivot = M[col][col];
    for (let row = col + 1; row < n; row++) {
      const factor = M[row][col] / pivot;
      if (factor === 0) continue;
      for (let k = col; k <= n; k++) {
        M[row][k] -= factor * M[col][k];
      }
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let row = n - 1; row >= 0; row--) {
    let sum = M[row][n];
    for (let col = row + 1; col < n; col++) {
      sum -= M[row][col] * x[col];
    }
    const diag = M[row][row];
    if (Math.abs(diag) < 1e-15 || !Number.isFinite(diag)) {
      return null;
    }
    x[row] = sum / diag;
    if (!Number.isFinite(x[row])) return null;
  }

  return x;
}

interface DiodeState {
  on: boolean;
  forwardVoltage: number;
  maxCurrent: number;
  rOn: number;
  rOff: number;
}

type BjtMode = 'cutoff' | 'active' | 'saturated';

interface BjtState {
  mode: BjtMode;
  beta: number;
  icInject: number; // Damped collector current for active mode
}

interface ExternalCoupling {
  ldrAddedLight: Record<string, number>;
  rxStates: Record<string, WirelessRxState>;
  bridgeAcVoltages?: Record<string, number>;
}

interface SolvedTopology {
  nodeVoltages: number[];
  sourceCurrents: Record<string, number>;
  diodeBranchCurrents: Record<string, number>;
  bjtBeCurrents: Record<string, number>;
  bjtCeSatCurrents: Record<string, number>;
  logicOutCurrents: Record<string, number>;
  mcuPinCurrents: Record<string, Record<string, number>>;
  rfRxOutCurrents: Record<string, number>;
  usEchoCurrents: Record<string, number>;
  regOutCurrents: Record<string, number>;
  ic555OutCurrents: Record<string, number>;
  bridgeDcCurrents: Record<string, number>;
}

function computeWireCurrents(
  graph: CircuitGraph,
  wires: Wire[],
  pinInjections: Record<string, number>,
  nodeVoltages: number[]
): Record<string, WireSimulationResult> {
  const results: Record<string, WireSimulationResult> = {};
  for (const wire of wires) {
    const fromKey = getPinKey(wire.from.componentId, wire.from.pin);
    const nodeIdx = graph.pinToNode[fromKey];
    const voltage = nodeIdx !== undefined ? nodeVoltages[nodeIdx] ?? 0 : 0;
    results[wire.id] = {
      id: wire.id,
      current: 0,
      voltage,
      active: false,
    };
  }

  const visited = new Set<string>();

  for (let nodeIdx = 0; nodeIdx < graph.nodeCount; nodeIdx++) {
    const pins = graph.nodeToPins[nodeIdx];
    if (!pins || pins.length === 0) continue;

    const dfs = (pin: string): number => {
      visited.add(pin);
      let netSubtreeCurrent = pinInjections[pin] ?? 0;
      const neighbors = graph.wireAdj[pin] ?? [];
      for (const edge of neighbors) {
        if (visited.has(edge.toPin)) continue;
        const childFlowIntoPin = dfs(edge.toPin);
        if (results[edge.wireId]) {
          results[edge.wireId].current =
            edge.direction === 1 ? -childFlowIntoPin : childFlowIntoPin;
        }
        netSubtreeCurrent += childFlowIntoPin;
      }
      return netSubtreeCurrent;
    };

    for (const pin of pins) {
      if (!visited.has(pin)) {
        dfs(pin);
      }
    }
  }

  for (const wire of wires) {
    const wr = results[wire.id];
    if (wr) {
      wr.active = Math.abs(wr.current) >= WIRE_ANIM_EPS;
    }
  }

  return results;
}

function getResistorValue(comp: CircuitComponent): number {
  const r = comp.properties.resistance ?? 330;
  return Math.max(0.01, Number.isFinite(r) ? r : 330);
}

function getPotentiometerParts(comp: CircuitComponent): { r1: number; r2: number } {
  const total = Math.max(
    1,
    Number.isFinite(comp.properties.resistance ?? 1000)
      ? comp.properties.resistance ?? 1000
      : 1000
  );
  const pos = Math.min(1, Math.max(0, comp.properties.position ?? 0.5));
  const r1 = Math.max(0.05, total * pos);
  const r2 = Math.max(0.05, total * (1 - pos));
  return { r1, r2 };
}

function getLedParams(comp: CircuitComponent): { vf: number; maxCurrent: number } {
  const color = comp.properties.color ?? 'red';
  const defaultVf = LED_COLOR_MAP[color]?.forwardVoltage ?? 2.0;
  const vf = Math.max(0.5, comp.properties.forwardVoltage ?? defaultVf);
  const maxCurrent = Math.max(0.005, comp.properties.maxCurrent ?? 0.03);
  return { vf, maxCurrent };
}

function getDefaultMcuState(): McuRuntimeState {
  return {
    digitalOut: { d2: false, d3: false, d4: false, d5: false },
    lcdLines: ['', ''],
  };
}

function isProgrammableChip(comp: CircuitComponent): boolean {
  return comp.type === 'mcu' || comp.type === 'arduino_uno';
}

function solveFixedTopology(
  components: CircuitComponent[],
  graph: CircuitGraph,
  diodeStates: Record<string, DiodeState>,
  bjtStates: Record<string, BjtState>,
  logicStates: Record<string, boolean>,
  mcuStates: Record<string, McuRuntimeState>,
  capVoltages: Record<string, number>,
  dt: number,
  coupling: ExternalCoupling,
  mosfetOnStates: Record<string, boolean>,
  optoOnStates: Record<string, boolean>,
  scrOnStates: Record<string, boolean>,
  triacGateStates: Record<string, boolean>,
  regOutVoltages: Record<string, number>,
  oscPhaseHighIds: Record<string, boolean>,
  timerActiveIds: Record<string, boolean>,
  regEffectiveR: Record<string, number> = {},
  floatSwitchStates: Record<string, boolean> = {}
): SolvedTopology | null {
  const ground = graph.groundNode;
  if (graph.nodeCount <= 0 || ground < 0) {
    return {
      nodeVoltages: [],
      sourceCurrents: {},
      diodeBranchCurrents: {},
      bjtBeCurrents: {},
      bjtCeSatCurrents: {},
      logicOutCurrents: {},
      mcuPinCurrents: {},
      rfRxOutCurrents: {},
      usEchoCurrents: {},
      regOutCurrents: {},
      ic555OutCurrents: {},
      bridgeDcCurrents: {},
    };
  }

  const nodeVarIndex = new Array<number>(graph.nodeCount).fill(-1);
  let numNodeVars = 0;
  for (let i = 0; i < graph.nodeCount; i++) {
    if (i === ground) continue;
    nodeVarIndex[i] = numNodeVars++;
  }

  type VsEntry = {
    compId: string;
    nPos: number;
    nNeg: number;
    voltage: number;
    rInt: number;
    varIdx: number;
    kind:
      | 'battery'
      | 'diode'
      | 'bjt_be'
      | 'bjt_ce'
      | 'logic'
      | 'mcu_v5'
      | 'mcu_dio'
      | 'rf_rx_out'
      | 'us_echo'
      | 'reg_out'
      | 'ic555_out'
      | 'bridge_dc';
    pin?: string;
  };
  const voltageSources: VsEntry[] = [];
  let nextVar = numNodeVars;

  const pushVs = (entry: Omit<VsEntry, 'varIdx'>) => {
    if (entry.nPos === undefined || entry.nNeg === undefined) return;
    // Ngăn nguồn áp nội bộ của IC tự ngắn mạch trên cùng 1 nút (ví dụ 5V / 0.1Ω = 50.00A giả)
    if (entry.nPos === entry.nNeg && entry.kind !== 'battery') return;
    voltageSources.push({ ...entry, varIdx: nextVar++ });
  };

  for (const comp of components) {
    if (comp.type === 'battery_9v' || comp.type === 'battery_aa') {
      const nPos = graph.pinToNode[getPinKey(comp.id, 'pos')];
      const nNeg = graph.pinToNode[getPinKey(comp.id, 'neg')];
      if (nPos !== undefined && nNeg !== undefined) {
        pushVs({
          compId: comp.id,
          nPos,
          nNeg,
          voltage: comp.properties.voltage ?? (comp.type === 'battery_9v' ? 9 : 5),
          rInt: R_BATTERY_INT,
          kind: 'battery',
        });
      }
    } else if (isCatalogBattery(comp)) {
      const batPins = getCatalogBatteryPins(comp);
      if (batPins) {
        const nPos = graph.pinToNode[getPinKey(comp.id, batPins[0])];
        const nNeg = graph.pinToNode[getPinKey(comp.id, batPins[1])];
        if (nPos !== undefined && nNeg !== undefined) {
          pushVs({
            compId: comp.id,
            nPos,
            nNeg,
            voltage: getCatalogBatteryVoltage(comp),
            rInt: R_BATTERY_INT,
            kind: 'battery',
          });
        }
      }
    } else if (
      (comp.type === 'led' || comp.type === 'diode' || comp.type === 'diode_schottky') &&
      diodeStates[comp.id]?.on
    ) {
      const nA = graph.pinToNode[getPinKey(comp.id, 'anode')];
      const nK = graph.pinToNode[getPinKey(comp.id, 'cathode')];
      if (nA !== undefined && nK !== undefined) {
        pushVs({
          compId: comp.id,
          nPos: nA,
          nNeg: nK,
          voltage: diodeStates[comp.id].forwardVoltage,
          rInt: diodeStates[comp.id].rOn,
          kind: 'diode',
        });
      }
    } else if (comp.type === 'diode_zener') {
      const nA = graph.pinToNode[getPinKey(comp.id, 'anode')];
      const nK = graph.pinToNode[getPinKey(comp.id, 'cathode')];
      if (nA !== undefined && nK !== undefined) {
        if (diodeStates[comp.id]?.on) {
          pushVs({
            compId: comp.id,
            nPos: nA,
            nNeg: nK,
            voltage: diodeStates[comp.id].forwardVoltage,
            rInt: diodeStates[comp.id].rOn,
            kind: 'diode',
          });
        } else if (diodeStates[`${comp.id}:z`]?.on) {
          pushVs({
            compId: `${comp.id}:z`,
            nPos: nK,
            nNeg: nA,
            voltage: diodeStates[`${comp.id}:z`].forwardVoltage,
            rInt: diodeStates[`${comp.id}:z`].rOn,
            kind: 'diode',
          });
        }
      }
    } else if (comp.type === 'optocoupler' && diodeStates[comp.id]?.on) {
      const nA = graph.pinToNode[getPinKey(comp.id, 'a')];
      const nK = graph.pinToNode[getPinKey(comp.id, 'k')];
      if (nA !== undefined && nK !== undefined) {
        pushVs({
          compId: comp.id,
          nPos: nA,
          nNeg: nK,
          voltage: diodeStates[comp.id].forwardVoltage,
          rInt: diodeStates[comp.id].rOn,
          kind: 'diode',
        });
      }
    } else if (comp.type === 'scr' && scrOnStates[comp.id] && !comp.properties.burned) {
      const nA = graph.pinToNode[getPinKey(comp.id, 'a')];
      const nK = graph.pinToNode[getPinKey(comp.id, 'k')];
      if (nA !== undefined && nK !== undefined) {
        pushVs({
          compId: comp.id,
          nPos: nA,
          nNeg: nK,
          voltage: Math.max(0.5, comp.properties.forwardVoltage ?? 1.0),
          rInt: 0.2,
          kind: 'diode',
        });
      }
    } else if (comp.type === 'bridge_rectifier' && !comp.properties.burned) {
      const vAc = coupling.bridgeAcVoltages?.[comp.id] ?? 0;
      const vDrop = comp.properties.forwardVoltage ?? 1.4;
      const vDc = Math.max(0, vAc * Math.SQRT2 - vDrop);
      const nPos = graph.pinToNode[getPinKey(comp.id, 'pos')];
      const nNeg = graph.pinToNode[getPinKey(comp.id, 'neg')];
      if (vDc > 0.2 && nPos !== undefined && nNeg !== undefined) {
        pushVs({
          compId: comp.id,
          nPos,
          nNeg,
          voltage: vDc,
          rInt: 0.5,
          kind: 'bridge_dc',
        });
      }
    } else if ((comp.type === 'reg_78xx' || comp.type === 'reg_3v3') && !comp.properties.burned) {
      const vOut = regOutVoltages[comp.id] ?? 0;
      const nOut = graph.pinToNode[getPinKey(comp.id, 'out')];
      const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
      // Không cấp nguồn ảo nếu chân OUT và GND đã bị chập trực tiếp vào cùng một nút
      if (vOut > 0.1 && nOut !== undefined && nGnd !== undefined && nOut !== nGnd) {
        pushVs({
          compId: comp.id,
          nPos: nOut,
          nNeg: nGnd,
          voltage: vOut,
          rInt: Math.max(0.2, regEffectiveR[comp.id] ?? 0.2),
          kind: 'reg_out',
        });
      }
    } else if (
      (comp.type === 'tmp36' ||
        comp.type === 'pir_sensor' ||
        comp.type === 'soil_moisture_sensor' ||
        comp.type === 'dht22' ||
        comp.type === 'microphone') &&
      !comp.properties.burned &&
      logicStates[comp.id]
    ) {
      const spec = getCatalogSensorOutputSpec(comp);
      const nOut = spec ? graph.pinToNode[getPinKey(comp.id, spec.outPin)] : undefined;
      const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
      if (spec && nOut !== undefined && nGnd !== undefined) {
        pushVs({
          compId: `${comp.id}:sens`,
          nPos: nOut,
          nNeg: nGnd,
          voltage: spec.voltage,
          rInt: spec.rOut,
          kind: 'logic',
        });
      }
    } else if (comp.type === 'ic_555' && !comp.properties.burned && logicStates[comp.id]) {
      const nOut = graph.pinToNode[getPinKey(comp.id, 'out')];
      const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
      if (nOut !== undefined && nGnd !== undefined) {
        const high = Boolean(oscPhaseHighIds[comp.id]);
        pushVs({
          compId: comp.id,
          nPos: nOut,
          nNeg: nGnd,
          voltage: high ? 5.0 : 0.0,
          rInt: 15,
          kind: 'ic555_out',
        });
      }
    } else if (comp.type === 'led_rgb') {
      const commonAnode = comp.properties.commonType === 'anode';
      const nCom = graph.pinToNode[getPinKey(comp.id, 'com')];
      for (const ch of RGB_PINS) {
        const key = `${comp.id}:${ch}`;
        const nCh = graph.pinToNode[getPinKey(comp.id, ch)];
        if (diodeStates[key]?.on && nCh !== undefined && nCom !== undefined) {
          pushVs({
            compId: key,
            nPos: commonAnode ? nCom : nCh,
            nNeg: commonAnode ? nCh : nCom,
            voltage: diodeStates[key].forwardVoltage,
            rInt: diodeStates[key].rOn,
            kind: 'diode',
          });
        }
      }
    } else if (comp.type === 'led_7seg') {
      const commonAnode = comp.properties.commonType === 'anode';
      const nCom = graph.pinToNode[getPinKey(comp.id, 'com')];
      for (const seg of SEG_PINS) {
        const key = `${comp.id}:${seg}`;
        const nSeg = graph.pinToNode[getPinKey(comp.id, seg)];
        if (diodeStates[key]?.on && nSeg !== undefined && nCom !== undefined) {
          pushVs({
            compId: key,
            nPos: commonAnode ? nCom : nSeg,
            nNeg: commonAnode ? nSeg : nCom,
            voltage: diodeStates[key].forwardVoltage,
            rInt: diodeStates[key].rOn,
            kind: 'diode',
          });
        }
      }
    } else if (comp.type === 'npn') {
      const st = bjtStates[comp.id];
      const nC = graph.pinToNode[getPinKey(comp.id, 'collector')];
      const nB = graph.pinToNode[getPinKey(comp.id, 'base')];
      const nE = graph.pinToNode[getPinKey(comp.id, 'emitter')];
      if (st && st.mode !== 'cutoff' && nB !== undefined && nE !== undefined) {
        pushVs({
          compId: comp.id,
          nPos: nB,
          nNeg: nE,
          voltage: V_BJT_BE_ON,
          rInt: R_BJT_BE_ON,
          kind: 'bjt_be',
        });
        if (st.mode === 'saturated' && nC !== undefined) {
          pushVs({
            compId: comp.id,
            nPos: nC,
            nNeg: nE,
            voltage: V_BJT_CE_SAT,
            rInt: R_BJT_CE_SAT,
            kind: 'bjt_ce',
          });
        }
      }
    } else if (comp.type === 'pnp') {
      const st = bjtStates[comp.id];
      const nC = graph.pinToNode[getPinKey(comp.id, 'c')];
      const nB = graph.pinToNode[getPinKey(comp.id, 'b')];
      const nE = graph.pinToNode[getPinKey(comp.id, 'e')];
      if (st && st.mode !== 'cutoff' && nB !== undefined && nE !== undefined) {
        pushVs({
          compId: comp.id,
          nPos: nE,
          nNeg: nB,
          voltage: V_BJT_BE_ON,
          rInt: R_BJT_BE_ON,
          kind: 'bjt_be',
        });
        if (st.mode === 'saturated' && nC !== undefined) {
          pushVs({
            compId: comp.id,
            nPos: nE,
            nNeg: nC,
            voltage: V_BJT_CE_SAT,
            rInt: R_BJT_CE_SAT,
            kind: 'bjt_ce',
          });
        }
      }
    } else if (
      comp.type === 'logic_and' ||
      comp.type === 'logic_or' ||
      comp.type === 'logic_not' ||
      comp.type === 'logic_nand' ||
      comp.type === 'logic_nor' ||
      comp.type === 'logic_xor'
    ) {
      const nOut = graph.pinToNode[getPinKey(comp.id, 'out')];
      if (nOut !== undefined) {
        pushVs({
          compId: comp.id,
          nPos: nOut,
          nNeg: ground,
          voltage: logicStates[comp.id] ? V_LOGIC_HIGH : 0,
          rInt: R_LOGIC_OUT,
          kind: 'logic',
        });
      }
    } else if (isProgrammableChip(comp) && !comp.properties.burned) {
      const n5 =
        graph.pinToNode[getPinKey(comp.id, 'v5')] ??
        graph.pinToNode[getPinKey(comp.id, '5v')] ??
        graph.pinToNode[getPinKey(comp.id, 'v33')] ??
        graph.pinToNode[getPinKey(comp.id, 'v3v3')] ??
        graph.pinToNode[getPinKey(comp.id, '3v3')] ??
        graph.pinToNode[getPinKey(comp.id, 'vin')];
      const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
      const isUsb = Boolean(comp.properties.usbPowered);
      const isPowered = isUsb || Boolean(logicStates[comp.id]);
      if (n5 !== undefined && nGnd !== undefined && isPowered) {
        if (isUsb) {
          pushVs({
            compId: comp.id,
            nPos: n5,
            nNeg: nGnd,
            voltage: 5.0,
            rInt: R_BATTERY_INT,
            kind: 'mcu_v5',
          });
        }
        const mcuSt = mcuStates[comp.id] ?? getDefaultMcuState();
        for (const pin of MCU_DIGITAL_PINS) {
          const nPin = graph.pinToNode[getPinKey(comp.id, pin)];
          if (nPin === undefined) continue;
          pushVs({
            compId: comp.id,
            nPos: nPin,
            nNeg: nGnd,
            voltage: mcuSt.digitalOut[pin] ? 5.0 : 0.0,
            rInt: R_MCU_IO_OUT,
            kind: 'mcu_dio',
            pin,
          });
        }
      }
    } else if (comp.type === 'rf_rx' && !comp.properties.burned && logicStates[comp.id]) {
      const nOut = graph.pinToNode[getPinKey(comp.id, 'out')];
      const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
      if (nOut !== undefined && nGnd !== undefined) {
        const active = Boolean(coupling.rxStates[comp.id]?.active);
        pushVs({
          compId: comp.id,
          nPos: nOut,
          nNeg: nGnd,
          voltage: active ? 5.0 : 0.0,
          rInt: R_MCU_IO_OUT,
          kind: 'rf_rx_out',
        });
      }
    } else if (comp.type === 'ultrasonic' && !comp.properties.burned && logicStates[comp.id]) {
      const nEcho = graph.pinToNode[getPinKey(comp.id, 'echo')];
      const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
      if (nEcho !== undefined && nGnd !== undefined) {
        const distCm = Math.min(400, Math.max(2, comp.properties.distanceCm ?? 120));
        const vEcho = 5.0 * ((distCm - 2) / 398);
        pushVs({
          compId: comp.id,
          nPos: nEcho,
          nNeg: nGnd,
          voltage: vEcho,
          rInt: R_MCU_IO_OUT,
          kind: 'us_echo',
        });
      }
    }
  }

  const size = nextVar;
  if (size === 0) {
    return {
      nodeVoltages: new Array<number>(graph.nodeCount).fill(0),
      sourceCurrents: {},
      diodeBranchCurrents: {},
      bjtBeCurrents: {},
      bjtCeSatCurrents: {},
      logicOutCurrents: {},
      mcuPinCurrents: {},
      rfRxOutCurrents: {},
      usEchoCurrents: {},
      regOutCurrents: {},
      ic555OutCurrents: {},
      bridgeDcCurrents: {},
    };
  }

  const A = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  const b = new Array<number>(size).fill(0);

  const stampConductance = (n1: number | undefined, n2: number | undefined, g: number) => {
    if (n1 === undefined || n2 === undefined || n1 === n2) return;
    const i1 = nodeVarIndex[n1];
    const i2 = nodeVarIndex[n2];
    if (i1 >= 0) A[i1][i1] += g;
    if (i2 >= 0) A[i2][i2] += g;
    if (i1 >= 0 && i2 >= 0) {
      A[i1][i2] -= g;
      A[i2][i1] -= g;
    }
  };

  // Current flowing FROM nFrom TO nTo injected into RHS
  const stampCurrentSource = (nFrom: number | undefined, nTo: number | undefined, amps: number) => {
    if (nFrom === undefined || nTo === undefined || nFrom === nTo) return;
    const iFrom = nodeVarIndex[nFrom];
    const iTo = nodeVarIndex[nTo];
    if (iFrom >= 0) b[iFrom] -= amps;
    if (iTo >= 0) b[iTo] += amps;
  };

  for (let i = 0; i < numNodeVars; i++) {
    A[i][i] += G_MIN;
  }

  for (const comp of components) {
    if (comp.properties.burned) continue;
    switch (comp.type) {
      case 'resistor': {
        const n1 = graph.pinToNode[getPinKey(comp.id, 'p1')];
        const n2 = graph.pinToNode[getPinKey(comp.id, 'p2')];
        stampConductance(n1, n2, 1 / getResistorValue(comp));
        break;
      }
      case 'ldr': {
        const n1 = graph.pinToNode[getPinKey(comp.id, 'p1')];
        const n2 = graph.pinToNode[getPinKey(comp.id, 'p2')];
        const effLight = Math.min(
          100,
          (comp.properties.lightLevel ?? 50) + (coupling.ldrAddedLight[comp.id] ?? 0)
        );
        stampConductance(n1, n2, 1 / getLdrResistance(effLight));
        break;
      }
      case 'switch':
      case 'push_button': {
        const n1 = graph.pinToNode[getPinKey(comp.id, 'p1')];
        const n2 = graph.pinToNode[getPinKey(comp.id, 'p2')];
        stampConductance(n1, n2, 1 / (comp.properties.closed ? R_SWITCH_ON : R_SWITCH_OFF));
        break;
      }
      case 'potentiometer': {
        const n1 = graph.pinToNode[getPinKey(comp.id, 'p1')];
        const nw = graph.pinToNode[getPinKey(comp.id, 'wiper')];
        const n2 = graph.pinToNode[getPinKey(comp.id, 'p2')];
        const { r1, r2 } = getPotentiometerParts(comp);
        stampConductance(n1, nw, 1 / r1);
        stampConductance(nw, n2, 1 / r2);
        break;
      }
      case 'capacitor': {
        const n1 = graph.pinToNode[getPinKey(comp.id, 'p1')];
        const n2 = graph.pinToNode[getPinKey(comp.id, 'p2')];
        if (dt > 0) {
          const capF = Math.max(1e-9, (comp.properties.capacitance ?? 100) * 1e-6);
          const gEq = capF / dt;
          const vPrev = capVoltages[comp.id] ?? 0;
          stampConductance(n1, n2, gEq);
          // Companion current source keeps voltage at vPrev if zero net current enters p1
          stampCurrentSource(n2, n1, gEq * vPrev);
        } else {
          stampConductance(n1, n2, 1 / R_SWITCH_OFF);
        }
        break;
      }
      case 'multimeter': {
        const n1 = graph.pinToNode[getPinKey(comp.id, 'pos')];
        const n2 = graph.pinToNode[getPinKey(comp.id, 'neg')];
        const r = comp.properties.mode === 'current' ? R_AMMETER : R_VOLTMETER;
        stampConductance(n1, n2, 1 / r);
        break;
      }
      case 'led':
      case 'diode':
      case 'diode_schottky': {
        if (!diodeStates[comp.id]?.on) {
          const nA = graph.pinToNode[getPinKey(comp.id, 'anode')];
          const nK = graph.pinToNode[getPinKey(comp.id, 'cathode')];
          stampConductance(nA, nK, 1 / (diodeStates[comp.id]?.rOff ?? R_LED_OFF));
        }
        break;
      }
      case 'diode_zener': {
        if (!diodeStates[comp.id]?.on && !diodeStates[`${comp.id}:z`]?.on) {
          const nA = graph.pinToNode[getPinKey(comp.id, 'anode')];
          const nK = graph.pinToNode[getPinKey(comp.id, 'cathode')];
          stampConductance(nA, nK, 1 / R_DIODE_OFF);
        }
        break;
      }
      case 'npn': {
        const st = bjtStates[comp.id];
        const nC = graph.pinToNode[getPinKey(comp.id, 'collector')];
        const nB = graph.pinToNode[getPinKey(comp.id, 'base')];
        const nE = graph.pinToNode[getPinKey(comp.id, 'emitter')];
        if (!st || st.mode === 'cutoff') {
          stampConductance(nB, nE, 1 / R_BJT_OFF);
          stampConductance(nC, nE, 1 / R_BJT_OFF);
        } else if (st.mode === 'active') {
          stampConductance(nC, nE, 1 / 1e5); // small Early conductance
          stampCurrentSource(nC, nE, Math.max(0, st.icInject));
        }
        break;
      }
      case 'pnp': {
        const st = bjtStates[comp.id];
        const nC = graph.pinToNode[getPinKey(comp.id, 'c')];
        const nB = graph.pinToNode[getPinKey(comp.id, 'b')];
        const nE = graph.pinToNode[getPinKey(comp.id, 'e')];
        if (!st || st.mode === 'cutoff') {
          stampConductance(nE, nB, 1 / R_BJT_OFF);
          stampConductance(nE, nC, 1 / R_BJT_OFF);
        } else if (st.mode === 'active') {
          stampConductance(nE, nC, 1 / 1e5);
          stampCurrentSource(nE, nC, Math.max(0, st.icInject));
        }
        break;
      }
      case 'mosfet_n':
      case 'mosfet_p': {
        const nG = graph.pinToNode[getPinKey(comp.id, 'g')];
        const nD = graph.pinToNode[getPinKey(comp.id, 'd')];
        const nS = graph.pinToNode[getPinKey(comp.id, 's')];
        stampConductance(nG, nS, 1 / 1e8);
        stampConductance(nD, nS, 1 / (mosfetOnStates[comp.id] ? 0.08 : 1e8));
        break;
      }
      case 'optocoupler': {
        const nA = graph.pinToNode[getPinKey(comp.id, 'a')];
        const nK = graph.pinToNode[getPinKey(comp.id, 'k')];
        const nC = graph.pinToNode[getPinKey(comp.id, 'c')];
        const nE = graph.pinToNode[getPinKey(comp.id, 'e')];
        if (!diodeStates[comp.id]?.on) {
          stampConductance(nA, nK, 1 / R_LED_OFF);
        }
        stampConductance(nC, nE, 1 / (optoOnStates[comp.id] ? 20 : 1e8));
        break;
      }
      case 'scr': {
        const nA = graph.pinToNode[getPinKey(comp.id, 'a')];
        const nK = graph.pinToNode[getPinKey(comp.id, 'k')];
        const nG = graph.pinToNode[getPinKey(comp.id, 'g')];
        stampConductance(nG, nK, 1 / 1e4);
        if (!scrOnStates[comp.id]) {
          stampConductance(nA, nK, 1 / 1e8);
        }
        break;
      }
      case 'triac': {
        const n1 = graph.pinToNode[getPinKey(comp.id, 'mt1')];
        const n2 = graph.pinToNode[getPinKey(comp.id, 'mt2')];
        const nG = graph.pinToNode[getPinKey(comp.id, 'g')];
        stampConductance(nG, n1, 1 / 1e4);
        stampConductance(n1, n2, 1 / (triacGateStates[comp.id] ? 0.5 : 1e8));
        break;
      }
      case 'reg_78xx':
      case 'reg_3v3': {
        const nIn = graph.pinToNode[getPinKey(comp.id, 'in')];
        const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
        stampConductance(nIn, nGnd, 1 / 1000);
        break;
      }
      case 'ic_555': {
        const nVcc = graph.pinToNode[getPinKey(comp.id, 'vcc')];
        const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
        const nTrg = graph.pinToNode[getPinKey(comp.id, 'trg')];
        stampConductance(nVcc, nGnd, 1 / 2000);
        stampConductance(nTrg, nGnd, 1 / R_INPUT_HIGHZ);
        break;
      }
      case 'fuse': {
        const n1 = graph.pinToNode[getPinKey(comp.id, 'p1')];
        const n2 = graph.pinToNode[getPinKey(comp.id, 'p2')];
        const open = Boolean(comp.properties.blown || comp.properties.burned);
        stampConductance(n1, n2, 1 / (open ? R_SWITCH_OFF : 0.05));
        break;
      }
      case 'rccb': {
        const on = Boolean(comp.properties.closed) && !comp.properties.tripped;
        const r = on ? R_SWITCH_ON : R_SWITCH_OFF;
        stampConductance(
          graph.pinToNode[getPinKey(comp.id, 'l_in')],
          graph.pinToNode[getPinKey(comp.id, 'l_out')],
          1 / r
        );
        stampConductance(
          graph.pinToNode[getPinKey(comp.id, 'n_in')],
          graph.pinToNode[getPinKey(comp.id, 'n_out')],
          1 / r
        );
        break;
      }
      case 'overload_relay': {
        stampConductance(
          graph.pinToNode[getPinKey(comp.id, 'l_in')],
          graph.pinToNode[getPinKey(comp.id, 'l_out')],
          1 / 0.05
        );
        const ncClosed = !comp.properties.tripped;
        stampConductance(
          graph.pinToNode[getPinKey(comp.id, 'nc1')],
          graph.pinToNode[getPinKey(comp.id, 'nc2')],
          1 / (ncClosed ? R_SWITCH_ON : R_SWITCH_OFF)
        );
        break;
      }
      case 'ssr': {
        stampConductance(
          graph.pinToNode[getPinKey(comp.id, 'in_p')],
          graph.pinToNode[getPinKey(comp.id, 'in_n')],
          1 / 1000
        );
        break;
      }
      case 'timer_relay': {
        const coilV = comp.properties.coilVoltage ?? 24;
        if (coilV < 110) {
          stampConductance(
            graph.pinToNode[getPinKey(comp.id, 'a1')],
            graph.pinToNode[getPinKey(comp.id, 'a2')],
            1 / getDcCoilResistance(coilV)
          );
        }
        const closed = Boolean(timerActiveIds[comp.id]);
        stampConductance(
          graph.pinToNode[getPinKey(comp.id, 'com')],
          graph.pinToNode[getPinKey(comp.id, 'no')],
          1 / (closed ? R_SWITCH_ON : R_SWITCH_OFF)
        );
        break;
      }
      case 'limit_switch': {
        const actuated = Boolean(comp.properties.closed);
        stampConductance(
          graph.pinToNode[getPinKey(comp.id, 'com')],
          graph.pinToNode[getPinKey(comp.id, 'no')],
          1 / (actuated ? R_SWITCH_ON : R_SWITCH_OFF)
        );
        stampConductance(
          graph.pinToNode[getPinKey(comp.id, 'com')],
          graph.pinToNode[getPinKey(comp.id, 'nc')],
          1 / (actuated ? R_SWITCH_OFF : R_SWITCH_ON)
        );
        break;
      }
      case 'float_switch': {
        const actuated = Boolean(floatSwitchStates[comp.id]);
        stampConductance(
          graph.pinToNode[getPinKey(comp.id, 'com')],
          graph.pinToNode[getPinKey(comp.id, 'no')],
          1 / (actuated ? R_SWITCH_ON : R_SWITCH_OFF)
        );
        stampConductance(
          graph.pinToNode[getPinKey(comp.id, 'com')],
          graph.pinToNode[getPinKey(comp.id, 'nc')],
          1 / (actuated ? R_SWITCH_OFF : R_SWITCH_ON)
        );
        break;
      }
      case 'ntc': {
        const n1 = graph.pinToNode[getPinKey(comp.id, 'p1')];
        const n2 = graph.pinToNode[getPinKey(comp.id, 'p2')];
        stampConductance(n1, n2, 1 / getNtcResistance(comp.properties.temperatureC ?? 25));
        break;
      }
      case 'logic_and':
      case 'logic_or':
      case 'logic_nand':
      case 'logic_nor':
      case 'logic_xor': {
        const n1 = graph.pinToNode[getPinKey(comp.id, 'in1')];
        const n2 = graph.pinToNode[getPinKey(comp.id, 'in2')];
        stampConductance(n1, ground, 1 / R_INPUT_HIGHZ);
        stampConductance(n2, ground, 1 / R_INPUT_HIGHZ);
        if (getComponentPinMode(comp) === 'full') {
          const nVcc = graph.pinToNode[getPinKey(comp.id, 'vcc')];
          const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
          if (nVcc !== undefined && nGnd !== undefined && nVcc !== nGnd) {
            stampConductance(nVcc, nGnd, 1 / 1000);
          }
        }
        break;
      }
      case 'logic_not': {
        const n1 = graph.pinToNode[getPinKey(comp.id, 'in1')];
        stampConductance(n1, ground, 1 / R_INPUT_HIGHZ);
        if (getComponentPinMode(comp) === 'full') {
          const nVcc = graph.pinToNode[getPinKey(comp.id, 'vcc')];
          const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
          if (nVcc !== undefined && nGnd !== undefined && nVcc !== nGnd) {
            stampConductance(nVcc, nGnd, 1 / 1000);
          }
        }
        break;
      }
      case 'mcu': {
        const nA0 = graph.pinToNode[getPinKey(comp.id, 'a0')];
        const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
        stampConductance(nA0, nGnd, 1 / R_INPUT_HIGHZ);
        break;
      }
      case 'lcd_16x2': {
        const nVcc = graph.pinToNode[getPinKey(comp.id, 'vcc')];
        const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
        const nSda = graph.pinToNode[getPinKey(comp.id, 'sda')];
        const nScl = graph.pinToNode[getPinKey(comp.id, 'scl')];
        stampConductance(nVcc, nGnd, 1 / 5000);
        stampConductance(nSda, nGnd, 1 / R_INPUT_HIGHZ);
        stampConductance(nScl, nGnd, 1 / R_INPUT_HIGHZ);
        break;
      }
      case 'led_rgb': {
        const nCom = graph.pinToNode[getPinKey(comp.id, 'com')];
        for (const ch of RGB_PINS) {
          const key = `${comp.id}:${ch}`;
          if (!diodeStates[key]?.on) {
            const nCh = graph.pinToNode[getPinKey(comp.id, ch)];
            stampConductance(nCh, nCom, 1 / R_LED_OFF);
          }
        }
        break;
      }
      case 'led_7seg': {
        const nCom = graph.pinToNode[getPinKey(comp.id, 'com')];
        for (const seg of SEG_PINS) {
          const key = `${comp.id}:${seg}`;
          if (!diodeStates[key]?.on) {
            const nSeg = graph.pinToNode[getPinKey(comp.id, seg)];
            stampConductance(nSeg, nCom, 1 / R_LED_OFF);
          }
        }
        break;
      }
      case 'relay':
      case 'contactor':
      case 'solenoid_valve': {
        const coilV = comp.properties.coilVoltage ?? (comp.type === 'relay' ? 5 : 24);
        if (coilV < 110) {
          const na1 = graph.pinToNode[getPinKey(comp.id, 'a1')];
          const na2 = graph.pinToNode[getPinKey(comp.id, 'a2')];
          stampConductance(na1, na2, 1 / getDcCoilResistance(coilV));
        }
        break;
      }
      case 'inductor': {
        const n1 = graph.pinToNode[getPinKey(comp.id, 'p1')];
        const n2 = graph.pinToNode[getPinKey(comp.id, 'p2')];
        stampConductance(n1, n2, 1 / 0.5); // DC resistance of coil wire
        break;
      }
      case 'cb_1p': {
        const on = Boolean(comp.properties.closed) && !comp.properties.tripped;
        const r = on ? R_SWITCH_ON : R_SWITCH_OFF;
        stampConductance(
          graph.pinToNode[getPinKey(comp.id, 'l_in')],
          graph.pinToNode[getPinKey(comp.id, 'l_out')],
          1 / r
        );
        stampConductance(
          graph.pinToNode[getPinKey(comp.id, 'n_in')],
          graph.pinToNode[getPinKey(comp.id, 'n_out')],
          1 / r
        );
        break;
      }
      case 'cb_3p': {
        const on = Boolean(comp.properties.closed) && !comp.properties.tripped;
        const r = on ? R_SWITCH_ON : R_SWITCH_OFF;
        stampConductance(
          graph.pinToNode[getPinKey(comp.id, 'l1_in')],
          graph.pinToNode[getPinKey(comp.id, 'l1_out')],
          1 / r
        );
        stampConductance(
          graph.pinToNode[getPinKey(comp.id, 'l2_in')],
          graph.pinToNode[getPinKey(comp.id, 'l2_out')],
          1 / r
        );
        stampConductance(
          graph.pinToNode[getPinKey(comp.id, 'l3_in')],
          graph.pinToNode[getPinKey(comp.id, 'l3_out')],
          1 / r
        );
        break;
      }
      case 'rf_tx': {
        const nVcc = graph.pinToNode[getPinKey(comp.id, 'vcc')];
        const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
        const nData = graph.pinToNode[getPinKey(comp.id, 'data')];
        stampConductance(nVcc, nGnd, 1 / 1000);
        stampConductance(nData, nGnd, 1 / R_INPUT_HIGHZ);
        break;
      }
      case 'rf_rx': {
        const nVcc = graph.pinToNode[getPinKey(comp.id, 'vcc')];
        const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
        stampConductance(nVcc, nGnd, 1 / 1000);
        break;
      }
      case 'motor_dc': {
        const nPos = graph.pinToNode[getPinKey(comp.id, 'pos')];
        const nNeg = graph.pinToNode[getPinKey(comp.id, 'neg')];
        const rDc = comp.properties.lockedRotor ? 3.5 : 15;
        stampConductance(nPos, nNeg, 1 / rDc);
        break;
      }
      case 'buzzer': {
        const nPos = graph.pinToNode[getPinKey(comp.id, 'pos')];
        const nNeg = graph.pinToNode[getPinKey(comp.id, 'neg')];
        stampConductance(nPos, nNeg, 1 / 120);
        break;
      }
      case 'speaker': {
        const nPos = graph.pinToNode[getPinKey(comp.id, 'pos')];
        const nNeg = graph.pinToNode[getPinKey(comp.id, 'neg')];
        const z = Math.max(2, Math.min(32, comp.properties.impedance ?? 8));
        stampConductance(nPos, nNeg, 1 / z);
        break;
      }
      case 'servo': {
        const nVcc = graph.pinToNode[getPinKey(comp.id, 'vcc')];
        const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
        const nSig = graph.pinToNode[getPinKey(comp.id, 'sig')];
        stampConductance(nVcc, nGnd, 1 / 500);
        stampConductance(nSig, nGnd, 1 / R_INPUT_HIGHZ);
        break;
      }
      case 'ultrasonic': {
        const nVcc = graph.pinToNode[getPinKey(comp.id, 'vcc')];
        const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
        const nTrig = graph.pinToNode[getPinKey(comp.id, 'trig')];
        stampConductance(nVcc, nGnd, 1 / 1000);
        stampConductance(nTrig, nGnd, 1 / R_INPUT_HIGHZ);
        break;
      }
      default:
        stampCatalogComponent(comp, graph, stampConductance);
        break;
    }
  }

  for (const vs of voltageSources) {
    const iPos = nodeVarIndex[vs.nPos];
    const iNeg = nodeVarIndex[vs.nNeg];
    const k = vs.varIdx;
    if (iPos >= 0) {
      A[iPos][k] += 1;
      A[k][iPos] += 1;
    }
    if (iNeg >= 0) {
      A[iNeg][k] -= 1;
      A[k][iNeg] -= 1;
    }
    A[k][k] -= vs.rInt;
    b[k] = vs.voltage;
  }

  const sol = solveLinearSystem(A, b);
  if (!sol) return null;

  const nodeVoltages = new Array<number>(graph.nodeCount).fill(0);
  for (let i = 0; i < graph.nodeCount; i++) {
    nodeVoltages[i] = i === ground ? 0 : sol[nodeVarIndex[i]];
  }

  const sourceCurrents: Record<string, number> = {};
  const diodeBranchCurrents: Record<string, number> = {};
  const bjtBeCurrents: Record<string, number> = {};
  const bjtCeSatCurrents: Record<string, number> = {};
  const logicOutCurrents: Record<string, number> = {};
  const mcuPinCurrents: Record<string, Record<string, number>> = {};
  const rfRxOutCurrents: Record<string, number> = {};
  const usEchoCurrents: Record<string, number> = {};
  const regOutCurrents: Record<string, number> = {};
  const ic555OutCurrents: Record<string, number> = {};
  const bridgeDcCurrents: Record<string, number> = {};

  for (const vs of voltageSources) {
    const iIntoPos = sol[vs.varIdx];
    switch (vs.kind) {
      case 'battery':
        sourceCurrents[vs.compId] = -iIntoPos;
        break;
      case 'diode':
        diodeBranchCurrents[vs.compId] = iIntoPos;
        break;
      case 'bjt_be':
        bjtBeCurrents[vs.compId] = iIntoPos;
        break;
      case 'bjt_ce':
        bjtCeSatCurrents[vs.compId] = iIntoPos;
        break;
      case 'logic':
        logicOutCurrents[vs.compId] = -iIntoPos; // current leaving output pin
        break;
      case 'mcu_v5':
        mcuPinCurrents[vs.compId] = mcuPinCurrents[vs.compId] ?? {};
        mcuPinCurrents[vs.compId].v5 = -iIntoPos;
        break;
      case 'mcu_dio':
        mcuPinCurrents[vs.compId] = mcuPinCurrents[vs.compId] ?? {};
        if (vs.pin) mcuPinCurrents[vs.compId][vs.pin] = -iIntoPos;
        break;
      case 'rf_rx_out':
        rfRxOutCurrents[vs.compId] = -iIntoPos;
        break;
      case 'us_echo':
        usEchoCurrents[vs.compId] = -iIntoPos;
        break;
      case 'reg_out':
        regOutCurrents[vs.compId] = -iIntoPos;
        break;
      case 'ic555_out':
        ic555OutCurrents[vs.compId] = -iIntoPos;
        break;
      case 'bridge_dc':
        bridgeDcCurrents[vs.compId] = -iIntoPos;
        break;
    }
  }

  return {
    nodeVoltages,
    sourceCurrents,
    diodeBranchCurrents,
    bjtBeCurrents,
    bjtCeSatCurrents,
    logicOutCurrents,
    mcuPinCurrents,
    rfRxOutCurrents,
    usEchoCurrents,
    regOutCurrents,
    ic555OutCurrents,
    bridgeDcCurrents,
  };
}

/**
 * Full DC + Transient MNA solver with iterative Newton-Raphson convergence for
 * nonlinear elements (LED, Diode 1N4007, NPN BJT), logic gates, capacitors, and MCU pins.
 */
export function solveCircuitSinglePass(
  components: CircuitComponent[],
  wires: Wire[],
  options: SolveOptions = {},
  coupling: ExternalCoupling = { ldrAddedLight: {}, rxStates: {} }
): SimulationResult {
  const dt = options.dt ?? 0;
  const prevCapVoltages = options.transient?.capacitorVoltages ?? {};
  const mcuStates = options.transient?.mcuStates ?? {};

  const graph = buildCircuitGraph(components, wires, options.junctions ?? []);
  const warnings: SimulationWarning[] = [];

  if (components.length === 0) {
    return {
      ok: true,
      pinVoltages: {},
      components: {},
      wires: {},
      totalCurrent: 0,
      totalAcCurrent: 0,
      warnings: [],
      nodeCount: 0,
      nextCapacitorVoltages: {},
      trippedCbIds: [],
      opticalLinks: [],
      wirelessLinks: [],
      iterations: 0,
    };
  }

  const diodeStates: Record<string, DiodeState> = {};
  const bjtStates: Record<string, BjtState> = {};
  const logicStates: Record<string, boolean> = {};
  const mosfetOnStates: Record<string, boolean> = {};
  const optoOnStates: Record<string, boolean> = {};
  const scrOnStates: Record<string, boolean> = {};
  const triacGateStates: Record<string, boolean> = {};
  const regOutVoltages: Record<string, number> = {};
  const regEffectiveR: Record<string, number> = {};
  const regShortedIds = new Set<string>();
  const oscPhaseHighIds: Record<string, boolean> = { ...(options.oscPhaseHighIds ?? {}) };
  const timerActiveIds: Record<string, boolean> = { ...(options.timerActiveIds ?? {}) };
  const floatSwitchStates: Record<string, boolean> = { ...(options.floatSwitchStates ?? {}) };

  for (const comp of components) {
    if (comp.type === 'led') {
      const { vf, maxCurrent } = getLedParams(comp);
      diodeStates[comp.id] = {
        on: false,
        forwardVoltage: vf,
        maxCurrent,
        rOn: R_LED_ON,
        rOff: R_LED_OFF,
      };
    } else if (comp.type === 'diode') {
      diodeStates[comp.id] = {
        on: false,
        forwardVoltage: Math.max(0.2, comp.properties.forwardVoltage ?? 0.7),
        maxCurrent: 1.0, // 1N4007 rated 1A
        rOn: R_DIODE_ON,
        rOff: R_DIODE_OFF,
      };
    } else if (comp.type === 'diode_schottky') {
      diodeStates[comp.id] = {
        on: false,
        forwardVoltage: Math.max(0.15, comp.properties.forwardVoltage ?? 0.25),
        maxCurrent: 1.0,
        rOn: R_DIODE_ON,
        rOff: R_DIODE_OFF,
      };
    } else if (comp.type === 'diode_zener') {
      diodeStates[comp.id] = {
        on: false,
        forwardVoltage: Math.max(0.4, comp.properties.forwardVoltage ?? 0.7),
        maxCurrent: 0.5,
        rOn: R_DIODE_ON,
        rOff: R_DIODE_OFF,
      };
      diodeStates[`${comp.id}:z`] = {
        on: false,
        forwardVoltage: Math.max(1.8, comp.properties.zenerVoltage ?? 5.1),
        maxCurrent: 0.5,
        rOn: 0.5,
        rOff: R_DIODE_OFF,
      };
    } else if (comp.type === 'optocoupler') {
      diodeStates[comp.id] = {
        on: false,
        forwardVoltage: Math.max(0.9, comp.properties.forwardVoltage ?? 1.2),
        maxCurrent: 0.05,
        rOn: 10,
        rOff: R_LED_OFF,
      };
      optoOnStates[comp.id] = false;
    } else if (comp.type === 'mosfet_n' || comp.type === 'mosfet_p') {
      mosfetOnStates[comp.id] = false;
    } else if (comp.type === 'scr') {
      scrOnStates[comp.id] = Boolean(comp.properties.latched);
    } else if (comp.type === 'triac') {
      triacGateStates[comp.id] = false;
    } else if (comp.type === 'reg_78xx' || comp.type === 'reg_3v3') {
      regOutVoltages[comp.id] = 0;
      regEffectiveR[comp.id] = 0.2;
    } else if (
      comp.type === 'tmp36' ||
      comp.type === 'pir_sensor' ||
      comp.type === 'soil_moisture_sensor' ||
      comp.type === 'dht22' ||
      comp.type === 'microphone' ||
      comp.type === 'ic_555' ||
      comp.type === 'rf_rx' ||
      comp.type === 'ultrasonic' ||
      isProgrammableChip(comp)
    ) {
      logicStates[comp.id] = isProgrammableChip(comp) && Boolean(comp.properties.usbPowered);
    } else if (comp.type === 'led_rgb') {
      const vf = 2.0;
      for (const ch of RGB_PINS) {
        diodeStates[`${comp.id}:${ch}`] = {
          on: false,
          forwardVoltage: ch === 'b' ? 2.8 : vf,
          maxCurrent: 0.03,
          rOn: 10,
          rOff: R_LED_OFF,
        };
      }
    } else if (comp.type === 'led_7seg') {
      for (const seg of SEG_PINS) {
        diodeStates[`${comp.id}:${seg}`] = {
          on: false,
          forwardVoltage: 1.9,
          maxCurrent: 0.03,
          rOn: 10,
          rOff: R_LED_OFF,
        };
      }
    } else if (comp.type === 'npn' || comp.type === 'pnp') {
      bjtStates[comp.id] = {
        mode: 'cutoff',
        beta: Math.max(10, Math.min(500, comp.properties.beta ?? 100)),
        icInject: 0,
      };
    } else if (
      comp.type === 'logic_and' ||
      comp.type === 'logic_or' ||
      comp.type === 'logic_not' ||
      comp.type === 'logic_nand' ||
      comp.type === 'logic_nor' ||
      comp.type === 'logic_xor'
    ) {
      logicStates[comp.id] = false;
    }
  }

  let solved = solveFixedTopology(
    components,
    graph,
    diodeStates,
    bjtStates,
    logicStates,
    mcuStates,
    prevCapVoltages,
    dt,
    coupling,
    mosfetOnStates,
    optoOnStates,
    scrOnStates,
    triacGateStates,
    regOutVoltages,
    oscPhaseHighIds,
    timerActiveIds,
    regEffectiveR,
    floatSwitchStates
  );
  if (!solved) {
    warnings.push({
      code: 'singular',
      message: 'Không thể giải mạch hiện tại. Vui lòng kiểm tra lại các đường nối.',
    });
    return {
      ok: false,
      pinVoltages: {},
      components: {},
      wires: {},
      totalCurrent: 0,
      totalAcCurrent: 0,
      warnings,
      nodeCount: graph.nodeCount,
      nextCapacitorVoltages: { ...prevCapVoltages },
      trippedCbIds: [],
      opticalLinks: [],
      wirelessLinks: [],
      iterations: 0,
    };
  }

  const maxIter = 24;
  let iterations = 1;

  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false;

    for (const comp of components) {
      if (comp.properties.burned) continue;
      if (comp.type === 'led' || comp.type === 'diode' || comp.type === 'diode_schottky') {
        const st = diodeStates[comp.id];
        const nA = graph.pinToNode[getPinKey(comp.id, 'anode')];
        const nK = graph.pinToNode[getPinKey(comp.id, 'cathode')];
        if (nA === undefined || nK === undefined || nA === nK) {
          if (st.on) {
            st.on = false;
            changed = true;
          }
          continue;
        }
        if (!st.on) {
          const vDrop = solved.nodeVoltages[nA] - solved.nodeVoltages[nK];
          if (vDrop > st.forwardVoltage + 1e-4) {
            st.on = true;
            changed = true;
          }
        } else {
          const iD = solved.diodeBranchCurrents[comp.id] ?? 0;
          if (iD < -1e-6) {
            st.on = false;
            changed = true;
          }
        }
      } else if (comp.type === 'diode_zener') {
        const stF = diodeStates[comp.id];
        const stZ = diodeStates[`${comp.id}:z`];
        const nA = graph.pinToNode[getPinKey(comp.id, 'anode')];
        const nK = graph.pinToNode[getPinKey(comp.id, 'cathode')];
        if (nA === undefined || nK === undefined || nA === nK) {
          if (stF.on || stZ.on) {
            stF.on = false;
            stZ.on = false;
            changed = true;
          }
          continue;
        }
        const vAK = solved.nodeVoltages[nA] - solved.nodeVoltages[nK];
        if (!stF.on && !stZ.on) {
          if (vAK > stF.forwardVoltage + 1e-4) {
            stF.on = true;
            changed = true;
          } else if (-vAK > stZ.forwardVoltage + 1e-4) {
            stZ.on = true;
            changed = true;
          }
        } else if (stF.on) {
          if ((solved.diodeBranchCurrents[comp.id] ?? 0) < -1e-6) {
            stF.on = false;
            changed = true;
          }
        } else if (stZ.on) {
          if ((solved.diodeBranchCurrents[`${comp.id}:z`] ?? 0) < -1e-6) {
            stZ.on = false;
            changed = true;
          }
        }
      } else if (comp.type === 'optocoupler') {
        const st = diodeStates[comp.id];
        const nA = graph.pinToNode[getPinKey(comp.id, 'a')];
        const nK = graph.pinToNode[getPinKey(comp.id, 'k')];
        if (nA === undefined || nK === undefined || nA === nK) {
          if (st.on) {
            st.on = false;
            changed = true;
          }
          if (optoOnStates[comp.id]) {
            optoOnStates[comp.id] = false;
            changed = true;
          }
          continue;
        }
        if (!st.on) {
          const vDrop = solved.nodeVoltages[nA] - solved.nodeVoltages[nK];
          if (vDrop > st.forwardVoltage + 1e-4) {
            st.on = true;
            changed = true;
          }
        } else {
          const iLed = solved.diodeBranchCurrents[comp.id] ?? 0;
          if (iLed < -1e-6) {
            st.on = false;
            changed = true;
          }
          const nextOpto = iLed >= 0.002;
          if (optoOnStates[comp.id] !== nextOpto) {
            optoOnStates[comp.id] = nextOpto;
            changed = true;
          }
        }
      } else if (comp.type === 'mosfet_n') {
        const nG = graph.pinToNode[getPinKey(comp.id, 'g')];
        const nS = graph.pinToNode[getPinKey(comp.id, 's')];
        if (nG === undefined || nS === undefined) continue;
        const vgs = (solved.nodeVoltages[nG] ?? 0) - (solved.nodeVoltages[nS] ?? 0);
        const vth = comp.properties.vgsThreshold ?? 2.0;
        const nextOn = vgs >= vth;
        if (mosfetOnStates[comp.id] !== nextOn) {
          mosfetOnStates[comp.id] = nextOn;
          changed = true;
        }
      } else if (comp.type === 'mosfet_p') {
        const nG = graph.pinToNode[getPinKey(comp.id, 'g')];
        const nS = graph.pinToNode[getPinKey(comp.id, 's')];
        if (nG === undefined || nS === undefined) continue;
        const vgs = (solved.nodeVoltages[nG] ?? 0) - (solved.nodeVoltages[nS] ?? 0);
        const vth = Math.abs(comp.properties.vgsThreshold ?? 2.5);
        const nextOn = vgs <= -vth;
        if (mosfetOnStates[comp.id] !== nextOn) {
          mosfetOnStates[comp.id] = nextOn;
          changed = true;
        }
      } else if (comp.type === 'scr') {
        if (!scrOnStates[comp.id]) {
          const nA = graph.pinToNode[getPinKey(comp.id, 'a')];
          const nK = graph.pinToNode[getPinKey(comp.id, 'k')];
          const nG = graph.pinToNode[getPinKey(comp.id, 'g')];
          if (nA !== undefined && nK !== undefined && nG !== undefined) {
            const vAK = (solved.nodeVoltages[nA] ?? 0) - (solved.nodeVoltages[nK] ?? 0);
            const vGK = (solved.nodeVoltages[nG] ?? 0) - (solved.nodeVoltages[nK] ?? 0);
            if (vAK >= 1.0 && vGK >= 0.7) {
              scrOnStates[comp.id] = true;
              changed = true;
            }
          }
        }
      } else if (comp.type === 'triac') {
        const n1 = graph.pinToNode[getPinKey(comp.id, 'mt1')];
        const nG = graph.pinToNode[getPinKey(comp.id, 'g')];
        if (n1 !== undefined && nG !== undefined) {
          const vG = Math.abs((solved.nodeVoltages[nG] ?? 0) - (solved.nodeVoltages[n1] ?? 0));
          const nextOn = vG >= 1.2;
          if (triacGateStates[comp.id] !== nextOn) {
            triacGateStates[comp.id] = nextOn;
            changed = true;
          }
        }
      } else if (comp.type === 'reg_78xx' || comp.type === 'reg_3v3') {
        const nIn = graph.pinToNode[getPinKey(comp.id, 'in')];
        const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
        const nOut = graph.pinToNode[getPinKey(comp.id, 'out')];
        const vIn = nIn !== undefined && nGnd !== undefined
          ? (solved.nodeVoltages[nIn] ?? 0) - (solved.nodeVoltages[nGnd] ?? 0)
          : 0;
        const is3v3 = comp.type === 'reg_3v3';
        const target = is3v3 ? 3.3 : comp.properties.outputVoltage === 12 ? 12 : 5;
        const dropout = is3v3 ? 1.0 : 1.5;
        const iLimit = is3v3 ? 0.8 : 1.5;
        const isOutShortedSameNode =
          nOut !== undefined && nGnd !== undefined && nOut === nGnd && vIn > dropout;
        const nextVout =
          isOutShortedSameNode
            ? 0
            : vIn >= target + dropout
              ? target
              : vIn > dropout
                ? Math.max(0, vIn - dropout)
                : 0;

        if (isOutShortedSameNode) {
          regShortedIds.add(comp.id);
        } else {
          regShortedIds.delete(comp.id);
        }

        if (Math.abs((regOutVoltages[comp.id] ?? 0) - nextVout) > 0.05) {
          regOutVoltages[comp.id] = nextVout;
          changed = true;
        }

        // Giới hạn dòng ngắn mạch thực tế cho IC ổn áp tuyến tính (không bao giờ phát sinh 50A ảo)
        const prevR = Math.max(0.2, regEffectiveR[comp.id] ?? 0.2);
        const absIout = Math.abs(solved.regOutCurrents[comp.id] ?? 0);
        if (nextVout > 0.1 && absIout > iLimit * 1.02) {
          const rTotal = nextVout / absIout;
          const rLoad = Math.max(0, rTotal - prevR);
          const nextR = Math.max(prevR + 0.05, nextVout / iLimit - rLoad);
          if (Math.abs(nextR - prevR) > 0.02) {
            regEffectiveR[comp.id] = Math.min(1000, nextR);
            regShortedIds.add(comp.id);
            changed = true;
          }
        } else if (nextVout <= 0.1 && prevR > 0.2) {
          regEffectiveR[comp.id] = 0.2;
          changed = true;
        }
      } else if (
        comp.type === 'tmp36' ||
        comp.type === 'pir_sensor' ||
        comp.type === 'soil_moisture_sensor' ||
        comp.type === 'dht22' ||
        comp.type === 'microphone' ||
        comp.type === 'ic_555' ||
        comp.type === 'rf_rx' ||
        comp.type === 'ultrasonic' ||
        isProgrammableChip(comp)
      ) {
        const nVcc = isProgrammableChip(comp)
          ? graph.pinToNode[getPinKey(comp.id, 'v5')] ??
            graph.pinToNode[getPinKey(comp.id, '5v')] ??
            graph.pinToNode[getPinKey(comp.id, 'v33')] ??
            graph.pinToNode[getPinKey(comp.id, 'v3v3')] ??
            graph.pinToNode[getPinKey(comp.id, '3v3')] ??
            graph.pinToNode[getPinKey(comp.id, 'vin')]
          : graph.pinToNode[getPinKey(comp.id, 'vcc')];
        const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
        const vDiff = nVcc !== undefined && nGnd !== undefined
          ? Math.abs((solved.nodeVoltages[nVcc] ?? 0) - (solved.nodeVoltages[nGnd] ?? 0))
          : 0;
        const minV = comp.type === 'ic_555' ? 3.5 : isProgrammableChip(comp) ? 3.0 : 2.0;
        const nextPowered =
          !comp.properties.burned &&
          ((isProgrammableChip(comp) && Boolean(comp.properties.usbPowered)) || vDiff >= minV);
        if (Boolean(logicStates[comp.id]) !== nextPowered) {
          logicStates[comp.id] = nextPowered;
          changed = true;
        }
      } else if (comp.type === 'led_rgb' || comp.type === 'led_7seg') {
        const pins = comp.type === 'led_rgb' ? RGB_PINS : SEG_PINS;
        const commonAnode = comp.properties.commonType === 'anode';
        const nCom = graph.pinToNode[getPinKey(comp.id, 'com')];
        for (const p of pins) {
          const key = `${comp.id}:${p}`;
          const st = diodeStates[key];
          const nP = graph.pinToNode[getPinKey(comp.id, p)];
          if (!st || nP === undefined || nCom === undefined || nP === nCom) {
            if (st?.on) {
              st.on = false;
              changed = true;
            }
            continue;
          }
          const nA = commonAnode ? nCom : nP;
          const nK = commonAnode ? nP : nCom;
          if (!st.on) {
            const vDrop = solved.nodeVoltages[nA] - solved.nodeVoltages[nK];
            if (vDrop > st.forwardVoltage + 1e-4) {
              st.on = true;
              changed = true;
            }
          } else {
            const iD = solved.diodeBranchCurrents[key] ?? 0;
            if (iD < -1e-6) {
              st.on = false;
              changed = true;
            }
          }
        }
      } else if (comp.type === 'npn') {
        const st = bjtStates[comp.id];
        const nC = graph.pinToNode[getPinKey(comp.id, 'collector')];
        const nB = graph.pinToNode[getPinKey(comp.id, 'base')];
        const nE = graph.pinToNode[getPinKey(comp.id, 'emitter')];
        if (nC === undefined || nB === undefined || nE === undefined) continue;

        const vB = solved.nodeVoltages[nB] ?? 0;
        const vE = solved.nodeVoltages[nE] ?? 0;
        const vC = solved.nodeVoltages[nC] ?? 0;
        const vbe = vB - vE;
        const vce = vC - vE;

        if (st.mode === 'cutoff') {
          if (vbe > V_BJT_BE_ON + 1e-3) {
            st.mode = 'saturated';
            st.icInject = 0;
            changed = true;
          }
        } else if (st.mode === 'saturated') {
          const ib = solved.bjtBeCurrents[comp.id] ?? 0;
          const ic = solved.bjtCeSatCurrents[comp.id] ?? 0;
          if (ib < -1e-6 || (ib < 1e-7 && vbe < V_BJT_BE_ON - 0.02)) {
            st.mode = 'cutoff';
            st.icInject = 0;
            changed = true;
          } else if (ic > st.beta * Math.max(0, ib) * 1.15 && ic > 5e-5) {
            st.mode = 'active';
            st.icInject = st.beta * Math.max(0, ib);
            changed = true;
          }
        } else if (st.mode === 'active') {
          const ib = solved.bjtBeCurrents[comp.id] ?? 0;
          if (ib < 1e-7) {
            st.mode = 'cutoff';
            st.icInject = 0;
            changed = true;
          } else if (vce < V_BJT_CE_SAT + 0.05) {
            st.mode = 'saturated';
            st.icInject = 0;
            changed = true;
          } else {
            const targetIc = st.beta * ib;
            if (Math.abs(targetIc - st.icInject) > 1e-5) {
              st.icInject = 0.5 * st.icInject + 0.5 * targetIc;
              changed = true;
            }
          }
        }
      } else if (comp.type === 'pnp') {
        const st = bjtStates[comp.id];
        const nC = graph.pinToNode[getPinKey(comp.id, 'c')];
        const nB = graph.pinToNode[getPinKey(comp.id, 'b')];
        const nE = graph.pinToNode[getPinKey(comp.id, 'e')];
        if (nC === undefined || nB === undefined || nE === undefined) continue;

        const vB = solved.nodeVoltages[nB] ?? 0;
        const vE = solved.nodeVoltages[nE] ?? 0;
        const vC = solved.nodeVoltages[nC] ?? 0;
        const veb = vE - vB;
        const vec = vE - vC;

        if (st.mode === 'cutoff') {
          if (veb > V_BJT_BE_ON + 1e-3) {
            st.mode = 'saturated';
            st.icInject = 0;
            changed = true;
          }
        } else if (st.mode === 'saturated') {
          const ib = solved.bjtBeCurrents[comp.id] ?? 0;
          const ic = solved.bjtCeSatCurrents[comp.id] ?? 0;
          if (ib < -1e-6 || (ib < 1e-7 && veb < V_BJT_BE_ON - 0.02)) {
            st.mode = 'cutoff';
            st.icInject = 0;
            changed = true;
          } else if (ic > st.beta * Math.max(0, ib) * 1.15 && ic > 5e-5) {
            st.mode = 'active';
            st.icInject = st.beta * Math.max(0, ib);
            changed = true;
          }
        } else if (st.mode === 'active') {
          const ib = solved.bjtBeCurrents[comp.id] ?? 0;
          if (ib < 1e-7) {
            st.mode = 'cutoff';
            st.icInject = 0;
            changed = true;
          } else if (vec < V_BJT_CE_SAT + 0.05) {
            st.mode = 'saturated';
            st.icInject = 0;
            changed = true;
          } else {
            const targetIc = st.beta * ib;
            if (Math.abs(targetIc - st.icInject) > 1e-5) {
              st.icInject = 0.5 * st.icInject + 0.5 * targetIc;
              changed = true;
            }
          }
        }
      } else if (
        comp.type === 'logic_and' ||
        comp.type === 'logic_or' ||
        comp.type === 'logic_not' ||
        comp.type === 'logic_nand' ||
        comp.type === 'logic_nor' ||
        comp.type === 'logic_xor'
      ) {
        // Neu cong logic o che do du chan va da dau ca VCC & GND vao mach thi kiem tra nguon cap
        let gatePowered = true;
        if (getComponentPinMode(comp) === 'full') {
          const nVcc = graph.pinToNode[getPinKey(comp.id, 'vcc')];
          const nGnd = graph.pinToNode[getPinKey(comp.id, 'gnd')];
          const vccWired = nVcc !== undefined && (graph.nodeToPins[nVcc]?.length ?? 0) > 1;
          const gndWired = nGnd !== undefined && (graph.nodeToPins[nGnd]?.length ?? 0) > 1;
          if (vccWired || gndWired) {
            const vDiff =
              nVcc !== undefined && nGnd !== undefined
                ? Math.abs((solved.nodeVoltages[nVcc] ?? 0) - (solved.nodeVoltages[nGnd] ?? 0))
                : 0;
            gatePowered = vDiff >= 2.0;
          }
        }
        const n1 = graph.pinToNode[getPinKey(comp.id, 'in1')];
        const v1 = n1 !== undefined ? solved.nodeVoltages[n1] ?? 0 : 0;
        const a = v1 > LOGIC_THRESHOLD_V;
        let nextOut = false;
        if (!gatePowered) {
          nextOut = false;
        } else if (comp.type === 'logic_not') {
          nextOut = !a;
        } else {
          const n2 = graph.pinToNode[getPinKey(comp.id, 'in2')];
          const v2 = n2 !== undefined ? solved.nodeVoltages[n2] ?? 0 : 0;
          const bIn = v2 > LOGIC_THRESHOLD_V;
          if (comp.type === 'logic_and') nextOut = a && bIn;
          else if (comp.type === 'logic_or') nextOut = a || bIn;
          else if (comp.type === 'logic_nand') nextOut = !(a && bIn);
          else if (comp.type === 'logic_nor') nextOut = !(a || bIn);
          else if (comp.type === 'logic_xor') nextOut = a !== bIn;
        }
        if (logicStates[comp.id] !== nextOut) {
          logicStates[comp.id] = nextOut;
          changed = true;
        }
      }
    }

    if (!changed) break;

    const nextSolved = solveFixedTopology(
      components,
      graph,
      diodeStates,
      bjtStates,
      logicStates,
      mcuStates,
      prevCapVoltages,
      dt,
      coupling,
      mosfetOnStates,
      optoOnStates,
      scrOnStates,
      triacGateStates,
      regOutVoltages,
      oscPhaseHighIds,
      timerActiveIds,
      regEffectiveR,
      floatSwitchStates
    );
    if (!nextSolved) break;
    solved = nextSolved;
    iterations++;
  }

  const pinVoltages: Record<string, number> = {};
  const pinInjections: Record<string, number> = {};
  const addInjection = (pinKey: string, amps: number) => {
    pinInjections[pinKey] = (pinInjections[pinKey] ?? 0) + amps;
  };

  for (const [pinKey, nodeIdx] of Object.entries(graph.pinToNode)) {
    pinVoltages[pinKey] = solved.nodeVoltages[nodeIdx] ?? 0;
  }

  const componentResults: Record<string, ComponentSimulationResult> = {};
  const nextCapacitorVoltages: Record<string, number> = {};
  let totalCurrent = 0;

  for (const comp of components) {
    const resPins: Record<string, number> = {};

    if (comp.type === 'battery_9v' || comp.type === 'battery_aa') {
      const kPos = getPinKey(comp.id, 'pos');
      const kNeg = getPinKey(comp.id, 'neg');
      const vPos = pinVoltages[kPos] ?? 0;
      const vNeg = pinVoltages[kNeg] ?? 0;
      resPins.pos = vPos;
      resPins.neg = vNeg;
      const current = solved.sourceCurrents[comp.id] ?? 0;
      const voltageDrop = Math.abs(vPos - vNeg);
      const power = Math.abs(current * (comp.properties.voltage ?? voltageDrop));
      totalCurrent += Math.max(0, current);

      addInjection(kPos, current);
      addInjection(kNeg, -current);

      let status: ComponentStatus = 'ok';
      if (Math.abs(current) >= SHORT_CIRCUIT_AMPS) {
        status = 'short_circuit';
        warnings.push({
          componentId: comp.id,
          code: 'short_circuit',
          message: `Ngắn mạch tại ${comp.properties.label || comp.id}! Dòng điện quá lớn (${current.toFixed(2)} A).`,
        });
      } else if (Math.abs(current) < CURRENT_DISPLAY_EPS) {
        status = 'open';
      }

      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current,
        voltageDrop,
        power,
        brightness: 0,
        status,
      };
    } else if (comp.type === 'resistor') {
      const k1 = getPinKey(comp.id, 'p1');
      const k2 = getPinKey(comp.id, 'p2');
      const v1 = pinVoltages[k1] ?? 0;
      const v2 = pinVoltages[k2] ?? 0;
      resPins.p1 = v1;
      resPins.p2 = v2;
      const r = getResistorValue(comp);
      const current = (v1 - v2) / r;
      addInjection(k1, -current);
      addInjection(k2, current);

      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current,
        voltageDrop: Math.abs(v1 - v2),
        power: current * current * r,
        brightness: 0,
        status: Math.abs(current) >= CURRENT_DISPLAY_EPS ? 'ok' : 'open',
      };
    } else if (comp.type === 'ldr') {
      const k1 = getPinKey(comp.id, 'p1');
      const k2 = getPinKey(comp.id, 'p2');
      const v1 = pinVoltages[k1] ?? 0;
      const v2 = pinVoltages[k2] ?? 0;
      resPins.p1 = v1;
      resPins.p2 = v2;
      const ambient = comp.properties.lightLevel ?? 50;
      const coupled = coupling.ldrAddedLight[comp.id] ?? 0;
      const effLight = Math.min(100, ambient + coupled);
      const r = getLdrResistance(effLight);
      const current = (v1 - v2) / r;
      addInjection(k1, -current);
      addInjection(k2, current);

      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current,
        voltageDrop: Math.abs(v1 - v2),
        power: current * current * r,
        brightness: 0,
        status: Math.abs(current) >= CURRENT_DISPLAY_EPS ? 'ok' : 'open',
        effectiveResistance: r,
        coupledLight: coupled,
        effectiveLight: effLight,
      };
    } else if (comp.type === 'capacitor') {
      const k1 = getPinKey(comp.id, 'p1');
      const k2 = getPinKey(comp.id, 'p2');
      const v1 = pinVoltages[k1] ?? 0;
      const v2 = pinVoltages[k2] ?? 0;
      resPins.p1 = v1;
      resPins.p2 = v2;
      const vNow = v1 - v2;
      const vPrev = prevCapVoltages[comp.id] ?? 0;
      const capF = Math.max(1e-9, (comp.properties.capacitance ?? 100) * 1e-6);
      const current = dt > 0 ? (capF / dt) * (vNow - vPrev) : 0;
      nextCapacitorVoltages[comp.id] = dt > 0 ? vNow : vPrev;

      addInjection(k1, -current);
      addInjection(k2, current);

      let status: ComponentStatus = 'ok';
      if (current > CURRENT_DISPLAY_EPS) status = 'charging';
      else if (current < -CURRENT_DISPLAY_EPS) status = 'discharging';

      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current,
        voltageDrop: Math.abs(vNow),
        power: Math.abs(current * vNow),
        brightness: 0,
        status,
        capacitorVoltage: nextCapacitorVoltages[comp.id],
      };
    } else if (comp.type === 'switch' || comp.type === 'push_button') {
      const k1 = getPinKey(comp.id, 'p1');
      const k2 = getPinKey(comp.id, 'p2');
      const v1 = pinVoltages[k1] ?? 0;
      const v2 = pinVoltages[k2] ?? 0;
      resPins.p1 = v1;
      resPins.p2 = v2;
      const closed = Boolean(comp.properties.closed);
      const r = closed ? R_SWITCH_ON : R_SWITCH_OFF;
      const current = closed ? (v1 - v2) / r : 0;
      addInjection(k1, -current);
      addInjection(k2, current);

      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current,
        voltageDrop: Math.abs(v1 - v2),
        power: current * current * r,
        brightness: 0,
        status: closed ? 'closed' : 'open',
      };
    } else if (comp.type === 'potentiometer') {
      const k1 = getPinKey(comp.id, 'p1');
      const kw = getPinKey(comp.id, 'wiper');
      const k2 = getPinKey(comp.id, 'p2');
      const v1 = pinVoltages[k1] ?? 0;
      const vw = pinVoltages[kw] ?? 0;
      const v2 = pinVoltages[k2] ?? 0;
      resPins.p1 = v1;
      resPins.wiper = vw;
      resPins.p2 = v2;
      const { r1, r2 } = getPotentiometerParts(comp);
      const i1 = (v1 - vw) / r1;
      const i2 = (vw - v2) / r2;
      addInjection(k1, -i1);
      addInjection(kw, i1 - i2);
      addInjection(k2, i2);

      const mainCurrent = Math.max(Math.abs(i1), Math.abs(i2));
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current: i1,
        voltageDrop: Math.abs(v1 - v2),
        power: i1 * i1 * r1 + i2 * i2 * r2,
        brightness: 0,
        status: mainCurrent >= CURRENT_DISPLAY_EPS ? 'ok' : 'open',
        wiperCurrents: { p1ToWiper: i1, wiperToP2: i2 },
      };
    } else if (comp.type === 'led' || comp.type === 'diode') {
      const kA = getPinKey(comp.id, 'anode');
      const kK = getPinKey(comp.id, 'cathode');
      const vA = pinVoltages[kA] ?? 0;
      const vK = pinVoltages[kK] ?? 0;
      resPins.anode = vA;
      resPins.cathode = vK;
      const st = diodeStates[comp.id];
      const vDrop = vA - vK;
      const current = st?.on
        ? Math.max(0, solved.diodeBranchCurrents[comp.id] ?? 0)
        : vDrop / (st?.rOff ?? R_LED_OFF);
      addInjection(kA, -current);
      addInjection(kK, current);

      let status: ComponentStatus = 'off';
      let brightness = 0;

      if (st?.on && current > CURRENT_DISPLAY_EPS) {
        if (comp.type === 'led' && current > st.maxCurrent * 1.05) {
          status = 'overcurrent';
          brightness = 1;
          warnings.push({
            componentId: comp.id,
            code: 'overcurrent',
            message: `Đèn LED ${comp.properties.label || comp.id} bị quá dòng (${(current * 1000).toFixed(1)} mA > ${(st.maxCurrent * 1000).toFixed(0)} mA)! Hãy tăng điện trở hạn dòng.`,
          });
        } else {
          status = 'on';
          brightness = comp.type === 'led' ? Math.min(1, Math.max(0.15, current / 0.02)) : 0;
        }
      } else if (vDrop < -0.5) {
        status = 'reverse_biased';
        if (comp.type === 'led') {
          warnings.push({
            componentId: comp.id,
            code: 'reverse_led',
            message: `Đèn LED ${comp.properties.label || comp.id} đang mắc ngược cực (Anode âm hơn Cathode).`,
          });
        }
      }

      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current,
        voltageDrop: Math.abs(vDrop),
        power: Math.max(0, current * vDrop),
        brightness,
        status,
      };
    } else if (comp.type === 'npn') {
      const kC = getPinKey(comp.id, 'collector');
      const kB = getPinKey(comp.id, 'base');
      const kE = getPinKey(comp.id, 'emitter');
      const vC = pinVoltages[kC] ?? 0;
      const vB = pinVoltages[kB] ?? 0;
      const vE = pinVoltages[kE] ?? 0;
      resPins.collector = vC;
      resPins.base = vB;
      resPins.emitter = vE;
      const st = bjtStates[comp.id];

      let ib = 0;
      let ic = 0;
      if (st?.mode === 'active') {
        ib = Math.max(0, solved.bjtBeCurrents[comp.id] ?? 0);
        ic = Math.max(0, st.icInject);
      } else if (st?.mode === 'saturated') {
        ib = Math.max(0, solved.bjtBeCurrents[comp.id] ?? 0);
        ic = Math.max(0, solved.bjtCeSatCurrents[comp.id] ?? 0);
      }
      const ie = ib + ic;

      addInjection(kB, -ib);
      addInjection(kC, -ic);
      addInjection(kE, ie);

      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current: ic,
        voltageDrop: Math.abs(vC - vE),
        power: Math.max(0, ic * Math.abs(vC - vE) + ib * Math.abs(vB - vE)),
        brightness: 0,
        status: st?.mode ?? 'cutoff',
        bjtCurrents: { ib, ic, ie },
      };
    } else if (
      comp.type === 'logic_and' ||
      comp.type === 'logic_or' ||
      comp.type === 'logic_not'
    ) {
      const k1 = getPinKey(comp.id, 'in1');
      const kOut = getPinKey(comp.id, 'out');
      resPins.in1 = pinVoltages[k1] ?? 0;
      if (comp.type !== 'logic_not') {
        resPins.in2 = pinVoltages[getPinKey(comp.id, 'in2')] ?? 0;
      }
      resPins.out = pinVoltages[kOut] ?? 0;
      const iOut = solved.logicOutCurrents[comp.id] ?? 0;
      addInjection(kOut, iOut);

      const isHigh = Boolean(logicStates[comp.id]);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current: iOut,
        voltageDrop: Math.abs(resPins.out),
        power: Math.abs(iOut * resPins.out),
        brightness: 0,
        status: isHigh ? 'high' : 'low',
        logicOutput: isHigh,
      };
    } else if (isProgrammableChip(comp)) {
      const k5 = getPinKey(comp.id, 'v5');
      const k5Alt = getPinKey(comp.id, '5v');
      const kGnd = getPinKey(comp.id, 'gnd');
      const kA0 = getPinKey(comp.id, 'a0');
      const v5 = pinVoltages[k5] ?? pinVoltages[k5Alt] ?? pinVoltages[getPinKey(comp.id, '3v3')] ?? 0;
      const vGnd = pinVoltages[kGnd] ?? 0;
      const vA0 = pinVoltages[kA0] ?? 0;
      resPins.v5 = v5;
      resPins.gnd = vGnd;
      resPins.a0 = vA0;

      const pinI = solved.mcuPinCurrents[comp.id] ?? {};
      const i5 = pinI.v5 ?? 0;
      addInjection(k5, i5);
      let gndReturn = i5;
      let mcuTotalOut = Math.max(0, i5);

      for (const pin of MCU_DIGITAL_PINS) {
        const kp = getPinKey(comp.id, pin);
        resPins[pin] = pinVoltages[kp] ?? 0;
        const ip = pinI[pin] ?? 0;
        addInjection(kp, ip);
        gndReturn += ip;
        mcuTotalOut += Math.max(0, ip);
      }
      addInjection(kGnd, -gndReturn);
      totalCurrent += mcuTotalOut;

      const toAdc = (vPin: number) =>
        Math.round(Math.max(0, Math.min(1023, ((vPin - vGnd) / 5.0) * 1023)));
      const vA1 = pinVoltages[getPinKey(comp.id, 'a1')] ?? vGnd;
      const vA2 = pinVoltages[getPinKey(comp.id, 'a2')] ?? vGnd;
      const vA3 = pinVoltages[getPinKey(comp.id, 'a3')] ?? vGnd;
      resPins.a1 = vA1;
      resPins.a2 = vA2;
      resPins.a3 = vA3;
      const analogReadA0 = toAdc(vA0);
      const analogReads = {
        a0: analogReadA0,
        a1: toAdc(vA1),
        a2: toAdc(vA2),
        a3: toAdc(vA3),
      };

      const isPowered =
        !comp.properties.burned &&
        (Boolean(comp.properties.usbPowered) || Math.abs(v5 - vGnd) >= 3.0);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current: isPowered ? mcuTotalOut : 0,
        voltageDrop: Math.abs(v5 - vGnd),
        power: isPowered ? Math.abs(mcuTotalOut * 5) : 0,
        brightness: isPowered ? 1 : 0,
        status: isPowered ? 'ok' : 'off',
        analogReadA0: isPowered ? analogReadA0 : 0,
        analogReads: isPowered ? analogReads : { a0: 0, a1: 0, a2: 0, a3: 0 },
      };
    } else if (comp.type === 'led_rgb') {
      const commonAnode = comp.properties.commonType === 'anode';
      const kCom = getPinKey(comp.id, 'com');
      const vCom = pinVoltages[kCom] ?? 0;
      resPins.com = vCom;
      const rgbChannels = { r: 0, g: 0, b: 0 };
      let sumI = 0;
      let sumP = 0;
      for (const ch of RGB_PINS) {
        const kCh = getPinKey(comp.id, ch);
        const vCh = pinVoltages[kCh] ?? 0;
        resPins[ch] = vCh;
        const key = `${comp.id}:${ch}`;
        const st = diodeStates[key];
        const vDrop = commonAnode ? vCom - vCh : vCh - vCom;
        const iCh = st?.on ? Math.max(0, solved.diodeBranchCurrents[key] ?? 0) : 0;
        if (commonAnode) {
          addInjection(kCom, -iCh);
          addInjection(kCh, iCh);
        } else {
          addInjection(kCh, -iCh);
          addInjection(kCom, iCh);
        }
        sumI += iCh;
        sumP += Math.max(0, iCh * vDrop);
        rgbChannels[ch] = iCh > CURRENT_DISPLAY_EPS ? Math.min(1, Math.max(0.2, iCh / 0.015)) : 0;
      }
      const anyOn = rgbChannels.r > 0 || rgbChannels.g > 0 || rgbChannels.b > 0;
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current: sumI,
        voltageDrop: Math.abs(vCom),
        power: sumP,
        brightness: Math.max(rgbChannels.r, rgbChannels.g, rgbChannels.b),
        status: anyOn ? 'on' : 'off',
        rgbChannels,
      };
    } else if (comp.type === 'led_7seg') {
      const commonAnode = comp.properties.commonType === 'anode';
      const kCom = getPinKey(comp.id, 'com');
      const vCom = pinVoltages[kCom] ?? 0;
      resPins.com = vCom;
      const segments: Record<'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g', boolean> = {
        a: false,
        b: false,
        c: false,
        d: false,
        e: false,
        f: false,
        g: false,
      };
      let sumI = 0;
      let anyOn = false;
      for (const seg of SEG_PINS) {
        const kSeg = getPinKey(comp.id, seg);
        const vSeg = pinVoltages[kSeg] ?? 0;
        resPins[seg] = vSeg;
        const key = `${comp.id}:${seg}`;
        const st = diodeStates[key];
        const iSeg = st?.on ? Math.max(0, solved.diodeBranchCurrents[key] ?? 0) : 0;
        if (commonAnode) {
          addInjection(kCom, -iSeg);
          addInjection(kSeg, iSeg);
        } else {
          addInjection(kSeg, -iSeg);
          addInjection(kCom, iSeg);
        }
        sumI += iSeg;
        if (iSeg > CURRENT_DISPLAY_EPS) {
          segments[seg] = true;
          anyOn = true;
        }
      }
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current: sumI,
        voltageDrop: anyOn ? 1.9 : 0,
        power: sumI * 1.9,
        brightness: anyOn ? 1 : 0,
        status: anyOn ? 'on' : 'off',
        segments,
      };
    } else if (comp.type === 'lcd_16x2') {
      const kVcc = getPinKey(comp.id, 'vcc');
      const kGnd = getPinKey(comp.id, 'gnd');
      const kSda = getPinKey(comp.id, 'sda');
      const kScl = getPinKey(comp.id, 'scl');
      const vVcc = pinVoltages[kVcc] ?? 0;
      const vGnd = pinVoltages[kGnd] ?? 0;
      resPins.vcc = vVcc;
      resPins.gnd = vGnd;
      resPins.sda = pinVoltages[kSda] ?? 0;
      resPins.scl = pinVoltages[kScl] ?? 0;
      const vSupply = Math.abs(vVcc - vGnd);
      const iSupply = vSupply / 5000;
      addInjection(kVcc, -iSupply);
      addInjection(kGnd, iSupply);
      const powered = vSupply >= 3.0;
      let lcdLines: [string, string] = ['', ''];
      if (powered) {
        const poweredMcu = components.find(
          (c) =>
            isProgrammableChip(c) &&
            !c.properties.burned &&
            (Boolean(c.properties.usbPowered) || Boolean(logicStates[c.id]))
        );
        const mcuState = poweredMcu ? mcuStates[poweredMcu.id] : undefined;
        if (mcuState?.lcdLines) {
          lcdLines = [mcuState.lcdLines[0] ?? '', mcuState.lcdLines[1] ?? ''];
        }
      }
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current: iSupply,
        voltageDrop: vSupply,
        power: iSupply * vSupply,
        brightness: powered ? 1 : 0,
        status: powered ? 'on' : 'off',
        lcdLines,
      };
    } else if (comp.type === 'relay' || comp.type === 'contactor') {
      const kA1 = getPinKey(comp.id, 'a1');
      const kA2 = getPinKey(comp.id, 'a2');
      const vA1 = pinVoltages[kA1] ?? 0;
      const vA2 = pinVoltages[kA2] ?? 0;
      resPins.a1 = vA1;
      resPins.a2 = vA2;
      const coilV = comp.properties.coilVoltage ?? (comp.type === 'relay' ? 5 : 24);
      const vDrop = Math.abs(vA1 - vA2);
      const isDcCoil = coilV < 110;
      const rCoil = getDcCoilResistance(coilV);
      const iCoil = isDcCoil ? (vA1 - vA2) / rCoil : 0;
      if (isDcCoil) {
        addInjection(kA1, -iCoil);
        addInjection(kA2, iCoil);
      }
      const isEnergized = isDcCoil && vDrop >= 0.65 * coilV;
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current: Math.abs(iCoil),
        voltageDrop: vDrop,
        power: Math.abs(iCoil * vDrop),
        brightness: 0,
        status: isEnergized ? 'energized' : 'off',
        coilEnergized: isEnergized,
      };
    } else if (comp.type === 'inductor') {
      const k1 = getPinKey(comp.id, 'p1');
      const k2 = getPinKey(comp.id, 'p2');
      const v1 = pinVoltages[k1] ?? 0;
      const v2 = pinVoltages[k2] ?? 0;
      resPins.p1 = v1;
      resPins.p2 = v2;
      const i = (v1 - v2) / 0.5;
      addInjection(k1, -i);
      addInjection(k2, i);
      const xl = 2 * Math.PI * 50 * Math.max(1e-6, (comp.properties.inductance ?? 100) * 1e-3);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current: i,
        voltageDrop: Math.abs(v1 - v2),
        power: i * i * 0.5,
        brightness: 0,
        status: Math.abs(i) >= CURRENT_DISPLAY_EPS ? 'ok' : 'open',
        reactance: xl,
      };
    } else if (comp.type === 'ac_capacitor') {
      const xc = 1 / (2 * Math.PI * 50 * Math.max(1e-9, (comp.properties.capacitance ?? 20) * 1e-6));
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: {
          p1: pinVoltages[getPinKey(comp.id, 'p1')] ?? 0,
          p2: pinVoltages[getPinKey(comp.id, 'p2')] ?? 0,
        },
        current: 0,
        voltageDrop: 0,
        power: 0,
        brightness: 0,
        status: 'open',
        reactance: xc,
      };
    } else if (comp.type === 'cb_1p' || comp.type === 'cb_3p') {
      const closed = Boolean(comp.properties.closed) && !comp.properties.tripped;
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: {},
        current: 0,
        voltageDrop: 0,
        power: 0,
        brightness: 0,
        status: comp.properties.tripped ? 'tripped' : closed ? 'closed' : 'open',
      };
    } else if (comp.type === 'diode_schottky') {
      const kA = getPinKey(comp.id, 'anode');
      const kK = getPinKey(comp.id, 'cathode');
      const vA = pinVoltages[kA] ?? 0;
      const vK = pinVoltages[kK] ?? 0;
      const st = diodeStates[comp.id];
      const vDrop = vA - vK;
      const current = st?.on
        ? Math.max(0, solved.diodeBranchCurrents[comp.id] ?? 0)
        : vDrop / (st?.rOff ?? R_DIODE_OFF);
      addInjection(kA, -current);
      addInjection(kK, current);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { anode: vA, cathode: vK },
        current,
        voltageDrop: Math.abs(vDrop),
        power: Math.max(0, current * vDrop),
        brightness: 0,
        status: st?.on ? 'on' : vDrop < -0.5 ? 'reverse_biased' : 'off',
      };
    } else if (comp.type === 'diode_zener') {
      const kA = getPinKey(comp.id, 'anode');
      const kK = getPinKey(comp.id, 'cathode');
      const vA = pinVoltages[kA] ?? 0;
      const vK = pinVoltages[kK] ?? 0;
      const stF = diodeStates[comp.id];
      const stZ = diodeStates[`${comp.id}:z`];
      const vDrop = vA - vK;
      const current = stF?.on
        ? Math.max(0, solved.diodeBranchCurrents[comp.id] ?? 0)
        : stZ?.on
        ? -Math.max(0, solved.diodeBranchCurrents[`${comp.id}:z`] ?? 0)
        : vDrop / R_DIODE_OFF;
      addInjection(kA, -current);
      addInjection(kK, current);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { anode: vA, cathode: vK },
        current: Math.abs(current),
        voltageDrop: Math.abs(vDrop),
        power: Math.abs(current * vDrop),
        brightness: 0,
        status: stF?.on || stZ?.on ? 'on' : 'off',
      };
    } else if (comp.type === 'bridge_rectifier') {
      const kPos = getPinKey(comp.id, 'pos');
      const kNeg = getPinKey(comp.id, 'neg');
      const vPos = pinVoltages[kPos] ?? 0;
      const vNeg = pinVoltages[kNeg] ?? 0;
      const iOut = solved.bridgeDcCurrents[comp.id] ?? 0;
      addInjection(kPos, iOut);
      addInjection(kNeg, -iOut);
      const vAc = coupling.bridgeAcVoltages?.[comp.id] ?? 0;
      const vDc = Math.max(0, vPos - vNeg);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { pos: vPos, neg: vNeg },
        current: Math.abs(iOut),
        voltageDrop: vDc > 0.1 ? vDc : vAc,
        power: Math.abs(iOut * vDc),
        brightness: 0,
        status: vAc > 1.8 || vDc > 0.5 ? 'ok' : 'off',
      };
    } else if (comp.type === 'pnp') {
      const kC = getPinKey(comp.id, 'c');
      const kB = getPinKey(comp.id, 'b');
      const kE = getPinKey(comp.id, 'e');
      const vC = pinVoltages[kC] ?? 0;
      const vB = pinVoltages[kB] ?? 0;
      const vE = pinVoltages[kE] ?? 0;
      const st = bjtStates[comp.id];
      let ib = 0;
      let ic = 0;
      if (st?.mode === 'active') {
        ib = Math.max(0, solved.bjtBeCurrents[comp.id] ?? 0);
        ic = Math.max(0, st.icInject);
      } else if (st?.mode === 'saturated') {
        ib = Math.max(0, solved.bjtBeCurrents[comp.id] ?? 0);
        ic = Math.max(0, solved.bjtCeSatCurrents[comp.id] ?? 0);
      }
      const ie = ib + ic;
      addInjection(kE, -ie);
      addInjection(kB, ib);
      addInjection(kC, ic);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { e: vE, b: vB, c: vC },
        current: ic,
        voltageDrop: Math.abs(vE - vC),
        power: Math.max(0, ic * Math.abs(vE - vC) + ib * Math.abs(vE - vB)),
        brightness: 0,
        status: st?.mode ?? 'cutoff',
        bjtCurrents: { ib, ic, ie },
      };
    } else if (comp.type === 'mosfet_n' || comp.type === 'mosfet_p') {
      const kG = getPinKey(comp.id, 'g');
      const kD = getPinKey(comp.id, 'd');
      const kS = getPinKey(comp.id, 's');
      const vG = pinVoltages[kG] ?? 0;
      const vD = pinVoltages[kD] ?? 0;
      const vS = pinVoltages[kS] ?? 0;
      const isOn = Boolean(mosfetOnStates[comp.id]);
      const iDs = (vD - vS) / (isOn ? 0.08 : 1e8);
      addInjection(kD, -iDs);
      addInjection(kS, iDs);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { g: vG, d: vD, s: vS },
        current: Math.abs(iDs),
        voltageDrop: Math.abs(vD - vS),
        power: Math.abs(iDs * (vD - vS)),
        brightness: isOn ? 1 : 0,
        status: isOn ? 'on' : 'cutoff',
      };
    } else if (comp.type === 'optocoupler') {
      const kA = getPinKey(comp.id, 'a');
      const kK = getPinKey(comp.id, 'k');
      const kC = getPinKey(comp.id, 'c');
      const kE = getPinKey(comp.id, 'e');
      const vA = pinVoltages[kA] ?? 0;
      const vK = pinVoltages[kK] ?? 0;
      const vC = pinVoltages[kC] ?? 0;
      const vE = pinVoltages[kE] ?? 0;
      const st = diodeStates[comp.id];
      const iLed = st?.on ? Math.max(0, solved.diodeBranchCurrents[comp.id] ?? 0) : 0;
      const isOn = Boolean(optoOnStates[comp.id]);
      const iOut = (vC - vE) / (isOn ? 20 : 1e8);
      addInjection(kA, -iLed);
      addInjection(kK, iLed);
      addInjection(kC, -iOut);
      addInjection(kE, iOut);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { a: vA, k: vK, c: vC, e: vE },
        current: Math.max(iLed, Math.abs(iOut)),
        voltageDrop: Math.abs(vA - vK),
        power: Math.abs(iLed * (vA - vK) + iOut * (vC - vE)),
        brightness: isOn ? 1 : 0,
        status: isOn ? 'on' : 'off',
      };
    } else if (comp.type === 'scr') {
      const kA = getPinKey(comp.id, 'a');
      const kK = getPinKey(comp.id, 'k');
      const kG = getPinKey(comp.id, 'g');
      const vA = pinVoltages[kA] ?? 0;
      const vK = pinVoltages[kK] ?? 0;
      const vG = pinVoltages[kG] ?? 0;
      const isOn = Boolean(scrOnStates[comp.id]);
      const iAk = isOn ? Math.max(0, solved.diodeBranchCurrents[comp.id] ?? 0) : 0;
      addInjection(kA, -iAk);
      addInjection(kK, iAk);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { a: vA, k: vK, g: vG },
        current: iAk,
        voltageDrop: Math.abs(vA - vK),
        power: Math.abs(iAk * (vA - vK)),
        brightness: isOn ? 1 : 0,
        status: isOn ? 'on' : 'off',
      };
    } else if (comp.type === 'triac') {
      const k1 = getPinKey(comp.id, 'mt1');
      const k2 = getPinKey(comp.id, 'mt2');
      const kG = getPinKey(comp.id, 'g');
      const v1 = pinVoltages[k1] ?? 0;
      const v2 = pinVoltages[k2] ?? 0;
      const vG = pinVoltages[kG] ?? 0;
      const on = Boolean(triacGateStates[comp.id]);
      const i = (v1 - v2) / (on ? 0.5 : 1e8);
      addInjection(k1, -i);
      addInjection(k2, i);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { mt1: v1, mt2: v2, g: vG },
        current: Math.abs(i),
        voltageDrop: Math.abs(v1 - v2),
        power: Math.abs(i * (v1 - v2)),
        brightness: on ? 1 : 0,
        status: on ? 'on' : 'off',
      };
    } else if (comp.type === 'reg_78xx' || comp.type === 'reg_3v3') {
      const kIn = getPinKey(comp.id, 'in');
      const kGnd = getPinKey(comp.id, 'gnd');
      const kOut = getPinKey(comp.id, 'out');
      const vIn = pinVoltages[kIn] ?? 0;
      const vGnd = pinVoltages[kGnd] ?? 0;
      const vOut = pinVoltages[kOut] ?? 0;
      const vInDiff = vIn - vGnd;
      const iQ = vInDiff / 1000;
      const iOut = solved.regOutCurrents[comp.id] ?? 0;
      // Cân bằng KCL đúng theo từng nút MNA: dòng tĩnh từ IN -> GND, dòng tải từ nguồn OUT -> GND
      addInjection(kIn, -iQ);
      addInjection(kOut, iOut);
      addInjection(kGnd, iQ - iOut);
      const drop = Math.max(0, vInDiff - (vOut - vGnd));
      const minOk = comp.type === 'reg_3v3' ? 2.8 : 4.0;
      const isOutShorted = regShortedIds.has(comp.id) && vInDiff > (comp.type === 'reg_3v3' ? 1.0 : 1.5);
      const nOut = graph.pinToNode[kOut];
      const nGnd = graph.pinToNode[kGnd];
      const isSameNodeShort = nOut !== undefined && nGnd !== undefined && nOut === nGnd && vInDiff > 1.5;
      if (isOutShorted || isSameNodeShort) {
        const iLimit = comp.type === 'reg_3v3' ? 0.8 : 1.5;
        warnings.push({
          componentId: comp.id,
          code: 'short_circuit',
          message: isSameNodeShort
            ? `IC ổn áp ${comp.properties.label || comp.id} bị chập trực tiếp chân OUT với GND (tự bảo vệ ngắt/giới hạn ~${iLimit.toFixed(1)}A)!`
            : `IC ổn áp ${comp.properties.label || comp.id} đang quá tải / chập ngõ ra (giới hạn dòng ~${Math.abs(iOut).toFixed(2)}A / ${iLimit.toFixed(1)}A)!`,
        });
      }
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { in: vIn, gnd: vGnd, out: vOut },
        current: Math.abs(iOut) > CURRENT_DISPLAY_EPS ? Math.abs(iOut) : Math.abs(iQ),
        voltageDrop: Math.abs(vOut - vGnd),
        power: Math.abs(iOut * drop) + Math.abs(iQ * vInDiff),
        brightness: !isOutShorted && vOut - vGnd >= minOk ? 1 : 0,
        status: isOutShorted || isSameNodeShort ? 'short_circuit' : vOut - vGnd >= minOk ? 'ok' : 'off',
      };
    } else if (comp.type === 'ic_555') {
      const kVcc = getPinKey(comp.id, 'vcc');
      const kGnd = getPinKey(comp.id, 'gnd');
      const kOut = getPinKey(comp.id, 'out');
      const kTrg = getPinKey(comp.id, 'trg');
      const vVcc = pinVoltages[kVcc] ?? 0;
      const vGnd = pinVoltages[kGnd] ?? 0;
      const vOut = pinVoltages[kOut] ?? 0;
      const iOut = solved.ic555OutCurrents[comp.id] ?? 0;
      const powered = vVcc - vGnd >= 3.5;
      addInjection(kOut, iOut);
      addInjection(kGnd, -iOut);
      const isHigh = powered && Boolean(oscPhaseHighIds[comp.id]);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { vcc: vVcc, gnd: vGnd, out: vOut, trg: pinVoltages[kTrg] ?? 0 },
        current: Math.abs(iOut),
        voltageDrop: Math.abs(vOut - vGnd),
        power: Math.abs(iOut * (vOut - vGnd)),
        brightness: isHigh ? 1 : 0,
        status: isHigh ? 'high' : powered ? 'low' : 'off',
        logicOutput: isHigh,
      };
    } else if (
      comp.type === 'logic_nand' ||
      comp.type === 'logic_nor' ||
      comp.type === 'logic_xor'
    ) {
      const k1 = getPinKey(comp.id, 'in1');
      const k2 = getPinKey(comp.id, 'in2');
      const kOut = getPinKey(comp.id, 'out');
      const vOut = pinVoltages[kOut] ?? 0;
      const iOut = solved.logicOutCurrents[comp.id] ?? 0;
      addInjection(kOut, iOut);
      const isHigh = Boolean(logicStates[comp.id]);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { in1: pinVoltages[k1] ?? 0, in2: pinVoltages[k2] ?? 0, out: vOut },
        current: iOut,
        voltageDrop: Math.abs(vOut),
        power: Math.abs(iOut * vOut),
        brightness: 0,
        status: isHigh ? 'high' : 'low',
        logicOutput: isHigh,
      };
    } else if (comp.type === 'fuse') {
      const k1 = getPinKey(comp.id, 'p1');
      const k2 = getPinKey(comp.id, 'p2');
      const v1 = pinVoltages[k1] ?? 0;
      const v2 = pinVoltages[k2] ?? 0;
      const blown = Boolean(comp.properties.blown || comp.properties.burned);
      const i = blown ? 0 : (v1 - v2) / 0.05;
      addInjection(k1, -i);
      addInjection(k2, i);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { p1: v1, p2: v2 },
        current: Math.abs(i),
        voltageDrop: Math.abs(v1 - v2),
        power: i * i * 0.05,
        brightness: 0,
        status: blown ? 'burned' : 'closed',
      };
    } else if (comp.type === 'rccb') {
      const closed = Boolean(comp.properties.closed) && !comp.properties.tripped;
      const leakMa = comp.properties.simulatedLeakageMa ?? 0;
      const threshMa = comp.properties.leakageThresholdMa ?? 30;
      const shouldTrip = closed && leakMa >= threshMa;
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: {},
        current: 0,
        voltageDrop: 0,
        power: 0,
        brightness: 0,
        status: comp.properties.tripped || shouldTrip ? 'tripped' : closed ? 'closed' : 'open',
        shouldTrip,
      };
    } else if (comp.type === 'overload_relay') {
      const k1 = getPinKey(comp.id, 'l_in');
      const k2 = getPinKey(comp.id, 'l_out');
      const v1 = pinVoltages[k1] ?? 0;
      const v2 = pinVoltages[k2] ?? 0;
      const i = (v1 - v2) / 0.05;
      addInjection(k1, -i);
      addInjection(k2, i);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { l_in: v1, l_out: v2 },
        current: Math.abs(i),
        voltageDrop: Math.abs(v1 - v2),
        power: i * i * 0.05,
        brightness: 0,
        status: comp.properties.tripped ? 'tripped' : 'closed',
      };
    } else if (comp.type === 'ssr') {
      const kP = getPinKey(comp.id, 'in_p');
      const kN = getPinKey(comp.id, 'in_n');
      const vP = pinVoltages[kP] ?? 0;
      const vN = pinVoltages[kN] ?? 0;
      const vDrop = vP - vN;
      const iCtrl = vDrop / 1000;
      addInjection(kP, -iCtrl);
      addInjection(kN, iCtrl);
      const on = vDrop >= 3.0;
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { in_p: vP, in_n: vN },
        current: Math.abs(iCtrl),
        voltageDrop: Math.abs(vDrop),
        power: Math.abs(iCtrl * vDrop),
        brightness: on ? 1 : 0,
        status: on ? 'energized' : 'off',
        coilEnergized: on,
      };
    } else if (comp.type === 'timer_relay') {
      const kA1 = getPinKey(comp.id, 'a1');
      const kA2 = getPinKey(comp.id, 'a2');
      const vA1 = pinVoltages[kA1] ?? 0;
      const vA2 = pinVoltages[kA2] ?? 0;
      const coilV = comp.properties.coilVoltage ?? 24;
      const isDcCoil = coilV < 110;
      const vDrop = Math.abs(vA1 - vA2);
      const iCoil = isDcCoil ? (vA1 - vA2) / getDcCoilResistance(coilV) : 0;
      if (isDcCoil) {
        addInjection(kA1, -iCoil);
        addInjection(kA2, iCoil);
      }
      const isEnergized = isDcCoil && vDrop >= 0.65 * coilV;
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { a1: vA1, a2: vA2 },
        current: Math.abs(iCoil),
        voltageDrop: vDrop,
        power: Math.abs(iCoil * vDrop),
        brightness: timerActiveIds[comp.id] ? 1 : 0,
        status: timerActiveIds[comp.id] ? 'closed' : isEnergized ? 'energized' : 'off',
        coilEnergized: isEnergized,
      };
    } else if (comp.type === 'limit_switch') {
      const actuated = Boolean(comp.properties.closed);
      const kC = getPinKey(comp.id, 'com');
      const kNo = getPinKey(comp.id, 'no');
      const kNc = getPinKey(comp.id, 'nc');
      const vC = pinVoltages[kC] ?? 0;
      const vNo = pinVoltages[kNo] ?? 0;
      const vNc = pinVoltages[kNc] ?? 0;
      const iActive = actuated ? (vC - vNo) / R_SWITCH_ON : (vC - vNc) / R_SWITCH_ON;
      addInjection(kC, -iActive);
      addInjection(actuated ? kNo : kNc, iActive);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { com: vC, no: vNo, nc: vNc },
        current: Math.abs(iActive),
        voltageDrop: Math.abs(actuated ? vC - vNo : vC - vNc),
        power: 0,
        brightness: actuated ? 1 : 0,
        status: actuated ? 'closed' : 'open',
      };
    } else if (comp.type === 'float_switch') {
      const actuated = Boolean(floatSwitchStates[comp.id]);
      const kC = getPinKey(comp.id, 'com');
      const kNo = getPinKey(comp.id, 'no');
      const kNc = getPinKey(comp.id, 'nc');
      const vC = pinVoltages[kC] ?? 0;
      const vNo = pinVoltages[kNo] ?? 0;
      const vNc = pinVoltages[kNc] ?? 0;
      const iActive = actuated ? (vC - vNo) / R_SWITCH_ON : (vC - vNc) / R_SWITCH_ON;
      addInjection(kC, -iActive);
      addInjection(actuated ? kNo : kNc, iActive);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { com: vC, no: vNo, nc: vNc },
        current: Math.abs(iActive),
        voltageDrop: Math.abs(actuated ? vC - vNo : vC - vNc),
        power: 0,
        brightness: actuated ? 1 : 0,
        status: actuated ? 'closed' : 'open',
      };
    } else if (comp.type === 'ntc') {
      const k1 = getPinKey(comp.id, 'p1');
      const k2 = getPinKey(comp.id, 'p2');
      const v1 = pinVoltages[k1] ?? 0;
      const v2 = pinVoltages[k2] ?? 0;
      const ambTemp = comp.properties.temperatureC ?? 25;
      const r = getNtcResistance(ambTemp);
      const i = (v1 - v2) / r;
      const power = i * i * r;
      // Tự nung nhẹ do dòng điện chạy qua NTC (tối đa +65°C)
      const effectiveTempC = Math.min(200, Math.round((ambTemp + Math.min(65, power * 120)) * 10) / 10);
      addInjection(k1, -i);
      addInjection(k2, i);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: { p1: v1, p2: v2 },
        current: Math.abs(i),
        voltageDrop: Math.abs(v1 - v2),
        power,
        brightness: 0,
        status: Math.abs(i) >= CURRENT_DISPLAY_EPS ? 'ok' : 'open',
        effectiveResistance: r,
        temperatureC: effectiveTempC,
      };
    } else if (
      comp.type === 'ac_source_1p' ||
      comp.type === 'ac_source_3p' ||
      comp.type === 'transformer' ||
      comp.type === 'ac_lamp' ||
      comp.type === 'motor_1p' ||
      comp.type === 'motor_3p'
    ) {
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: {},
        current: 0,
        voltageDrop: 0,
        power: 0,
        brightness: 0,
        status: 'off',
        isAc: true,
      };
    } else if (comp.type === 'breadboard') {
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: {},
        current: 0,
        voltageDrop: 0,
        power: 0,
        brightness: 0,
        status: 'ok',
      };
    } else if (comp.type === 'multimeter') {
      const kPos = getPinKey(comp.id, 'pos');
      const kNeg = getPinKey(comp.id, 'neg');
      const vPos = pinVoltages[kPos] ?? 0;
      const vNeg = pinVoltages[kNeg] ?? 0;
      resPins.pos = vPos;
      resPins.neg = vNeg;
      const mode = comp.properties.mode ?? 'voltage';
      const r = mode === 'current' ? R_AMMETER : R_VOLTMETER;
      const current = (vPos - vNeg) / r;
      const signedVoltage = vPos - vNeg;
      addInjection(kPos, -current);
      addInjection(kNeg, current);

      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current,
        voltageDrop: Math.abs(signedVoltage),
        power: Math.abs(current * signedVoltage),
        brightness: 0,
        status: 'ok',
        meterValue: mode === 'current' ? current * 1000 : signedVoltage,
      };
    } else if (comp.type === 'rf_tx') {
      const kVcc = getPinKey(comp.id, 'vcc');
      const kGnd = getPinKey(comp.id, 'gnd');
      const kData = getPinKey(comp.id, 'data');
      const vVcc = pinVoltages[kVcc] ?? 0;
      const vGnd = pinVoltages[kGnd] ?? 0;
      const vData = pinVoltages[kData] ?? 0;
      resPins.vcc = vVcc;
      resPins.gnd = vGnd;
      resPins.data = vData;
      const iSup = (vVcc - vGnd) / 1000;
      addInjection(kVcc, -iSup);
      addInjection(kGnd, iSup);
      const powered = vVcc - vGnd >= 3.0;
      const txActive = powered && vData - vGnd >= 2.2;
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current: iSup,
        voltageDrop: Math.abs(vVcc - vGnd),
        power: Math.abs(iSup * (vVcc - vGnd)),
        brightness: txActive ? 1 : 0,
        status: txActive ? 'transmitting' : powered ? 'ok' : 'off',
        wirelessActive: txActive,
      };
    } else if (comp.type === 'rf_rx') {
      const kVcc = getPinKey(comp.id, 'vcc');
      const kGnd = getPinKey(comp.id, 'gnd');
      const kOut = getPinKey(comp.id, 'out');
      const vVcc = pinVoltages[kVcc] ?? 0;
      const vGnd = pinVoltages[kGnd] ?? 0;
      const vOut = pinVoltages[kOut] ?? 0;
      resPins.vcc = vVcc;
      resPins.gnd = vGnd;
      resPins.out = vOut;
      const iSup = (vVcc - vGnd) / 1000;
      const iOut = solved.rfRxOutCurrents[comp.id] ?? 0;
      addInjection(kVcc, -iSup);
      addInjection(kGnd, iSup - iOut);
      addInjection(kOut, iOut);
      const rxInfo = coupling.rxStates[comp.id];
      const receiving = vVcc - vGnd >= 3.0 && Boolean(rxInfo?.active);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current: Math.max(Math.abs(iSup), Math.abs(iOut)),
        voltageDrop: Math.abs(vVcc - vGnd),
        power: Math.abs(iSup * (vVcc - vGnd)),
        brightness: receiving ? 1 : 0,
        status: receiving ? 'receiving' : vVcc - vGnd >= 3.0 ? 'ok' : 'off',
        wirelessActive: receiving,
        receivedCode: receiving ? rxInfo?.code : undefined,
      };
    } else if (comp.type === 'motor_dc') {
      const kPos = getPinKey(comp.id, 'pos');
      const kNeg = getPinKey(comp.id, 'neg');
      const vPos = pinVoltages[kPos] ?? 0;
      const vNeg = pinVoltages[kNeg] ?? 0;
      resPins.pos = vPos;
      resPins.neg = vNeg;
      const diff = vPos - vNeg;
      const burned = Boolean(comp.properties.burned);
      const rDc = comp.properties.lockedRotor ? 3.5 : 15;
      const current = burned ? 0 : diff / rDc;
      addInjection(kPos, -current);
      addInjection(kNeg, current);
      const specs = computeMotorSpecs(
        'motor_dc',
        comp.properties.ratedPower,
        comp.properties.ratedVoltage ?? comp.properties.voltage ?? 9,
        2,
        0
      );
      const running = !burned && Math.abs(diff) >= 0.8 && !comp.properties.lockedRotor;
      const actualRpm = computeActualMotorRpm(
        specs.ratedRpm,
        Math.abs(diff),
        specs.ratedVoltage,
        false,
        Boolean(comp.properties.lockedRotor),
        burned
      );
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current,
        voltageDrop: Math.abs(diff),
        power: Math.abs(current * diff),
        brightness: running ? 1 : 0,
        status: burned ? 'burned' : running ? 'running' : 'off',
        motorSpeed: specs.ratedRpm > 0 ? actualRpm / specs.ratedRpm : 0,
        actualRpm,
        ratedRpm: specs.ratedRpm,
        motorDirection: !running ? 'stop' : diff > 0 ? 'cw' : 'ccw',
      };
    } else if (comp.type === 'buzzer') {
      const kPos = getPinKey(comp.id, 'pos');
      const kNeg = getPinKey(comp.id, 'neg');
      const vPos = pinVoltages[kPos] ?? 0;
      const vNeg = pinVoltages[kNeg] ?? 0;
      resPins.pos = vPos;
      resPins.neg = vNeg;
      const diff = vPos - vNeg;
      const current = diff / 120;
      addInjection(kPos, -current);
      addInjection(kNeg, current);
      const sounding = Math.abs(diff) >= 1.5;
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current,
        voltageDrop: Math.abs(diff),
        power: Math.abs(current * diff),
        brightness: sounding ? 1 : 0,
        status: sounding ? 'on' : 'off',
        buzzerFreq: sounding ? Math.min(4000, Math.max(200, comp.properties.frequencyHz ?? 1200)) : undefined,
      };
    } else if (comp.type === 'ground_pe') {
      const kPe = getPinKey(comp.id, 'pe');
      const vPe = pinVoltages[kPe] ?? 0;
      resPins.pe = vPe;
      const rOhm = Math.max(0.1, comp.properties.groundResistanceOhm ?? 4);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current: 0,
        voltageDrop: 0,
        power: 0,
        brightness: 0,
        status: rOhm <= 4 ? 'ok' : 'open',
        peGrounded: true,
      };
    } else if (comp.type === 'plc_unit') {
      const isFull = getComponentPinMode(comp) === 'full';
      const k24 = getPinKey(comp.id, 'v24');
      const kGnd = getPinKey(comp.id, 'gnd');
      const v24 = pinVoltages[k24] ?? 0;
      const vGnd = pinVoltages[kGnd] ?? 0;
      resPins.v24 = v24;
      resPins.gnd = vGnd;
      if (isFull) {
        resPins.pe = pinVoltages[getPinKey(comp.id, 'pe')] ?? 0;
        resPins.com1 = pinVoltages[getPinKey(comp.id, 'com1')] ?? 0;
        resPins.com2 = pinVoltages[getPinKey(comp.id, 'com2')] ?? 0;
        resPins.ai0 = pinVoltages[getPinKey(comp.id, 'ai0')] ?? 0;
        resPins.aq0 = 0;
        resPins.nc = 0;
      }
      const powered = Math.abs(v24 - vGnd) >= 12;
      const running = comp.properties.plcRunning !== false;
      const ioCount = isFull ? 6 : 4;
      const ixVals: boolean[] = [];
      for (let i = 0; i < ioCount; i++) {
        const ki = getPinKey(comp.id, `ix${i}`);
        const vi = pinVoltages[ki] ?? 0;
        resPins[`ix${i}`] = vi;
        ixVals.push(vi >= 10);
      }
      const plcOutputs: Record<string, boolean> = {};
      for (let i = 0; i < ioCount; i++) {
        const outHi = powered && running && (ixVals[i] || i === 0);
        plcOutputs[`%QX0.${i}`] = outHi;
        resPins[`qx${i}`] = outHi ? 24 : 0;
      }
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current: powered ? 0.08 : 0,
        voltageDrop: Math.abs(v24 - vGnd),
        power: powered ? Math.abs(v24 - vGnd) * 0.08 : 0,
        brightness: powered && running ? 1 : 0,
        status: powered ? (running ? 'on' : 'ok') : 'off',
        plcOutputs,
      };
    } else if (comp.type === 'speaker') {
      const kPos = getPinKey(comp.id, 'pos');
      const kNeg = getPinKey(comp.id, 'neg');
      const vPos = pinVoltages[kPos] ?? 0;
      const vNeg = pinVoltages[kNeg] ?? 0;
      resPins.pos = vPos;
      resPins.neg = vNeg;
      const diff = vPos - vNeg;
      const z = Math.max(2, Math.min(32, comp.properties.impedance ?? 8));
      const burned = Boolean(comp.properties.burned);
      const current = burned ? 0 : diff / z;
      const power = Math.abs(current * diff);
      const rated = Math.max(0.5, comp.properties.ratedPower ?? 10);
      const band = comp.properties.speakerBand ?? 'mid';
      const spec = SPEAKER_BAND_SPECS[band];
      const sounding = !burned && Math.abs(diff) >= 0.8;
      const volume = sounding ? Math.min(1, Math.max(0.18, Math.sqrt(power / rated))) : 0;
      addInjection(kPos, -current);
      addInjection(kNeg, current);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current,
        voltageDrop: Math.abs(diff),
        power,
        brightness: volume,
        status: burned ? 'burned' : sounding ? 'on' : 'off',
        speakerBand: band,
        speakerFreq: sounding ? (comp.properties.frequencyHz ?? spec.centerFreqHz) : undefined,
        speakerVolume: volume,
      };
    } else if (comp.type === 'servo') {
      const kVcc = getPinKey(comp.id, 'vcc');
      const kSig = getPinKey(comp.id, 'sig');
      const kGnd = getPinKey(comp.id, 'gnd');
      const vVcc = pinVoltages[kVcc] ?? 0;
      const vSig = pinVoltages[kSig] ?? 0;
      const vGnd = pinVoltages[kGnd] ?? 0;
      resPins.vcc = vVcc;
      resPins.sig = vSig;
      resPins.gnd = vGnd;
      const iSup = (vVcc - vGnd) / 500;
      addInjection(kVcc, -iSup);
      addInjection(kGnd, iSup);
      const powered = vVcc - vGnd >= 3.0;
      const sigDiff = vSig - vGnd;
      const angle = powered
        ? Math.round(Math.min(180, Math.max(0, (sigDiff / 5.0) * 180)))
        : Math.round(comp.properties.servoAngle ?? 90);
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current: iSup,
        voltageDrop: Math.abs(vVcc - vGnd),
        power: Math.abs(iSup * (vVcc - vGnd)),
        brightness: powered ? 1 : 0,
        status: powered ? 'running' : 'off',
        servoAngle: angle,
      };
    } else if (comp.type === 'ultrasonic') {
      const kVcc = getPinKey(comp.id, 'vcc');
      const kTrig = getPinKey(comp.id, 'trig');
      const kEcho = getPinKey(comp.id, 'echo');
      const kGnd = getPinKey(comp.id, 'gnd');
      const vVcc = pinVoltages[kVcc] ?? 0;
      const vTrig = pinVoltages[kTrig] ?? 0;
      const vEcho = pinVoltages[kEcho] ?? 0;
      const vGnd = pinVoltages[kGnd] ?? 0;
      resPins.vcc = vVcc;
      resPins.trig = vTrig;
      resPins.echo = vEcho;
      resPins.gnd = vGnd;
      const iSup = (vVcc - vGnd) / 1000;
      const iEcho = solved.usEchoCurrents[comp.id] ?? 0;
      addInjection(kVcc, -iSup);
      addInjection(kGnd, iSup - iEcho);
      addInjection(kEcho, iEcho);
      const powered = vVcc - vGnd >= 3.0;
      const distCm = Math.min(400, Math.max(2, comp.properties.distanceCm ?? 120));
      componentResults[comp.id] = {
        id: comp.id,
        pinVoltages: resPins,
        current: Math.abs(iSup),
        voltageDrop: Math.abs(vVcc - vGnd),
        power: Math.abs(iSup * (vVcc - vGnd)),
        brightness: powered ? 1 : 0,
        status: powered ? 'ok' : 'off',
        distanceCm: distCm,
      };
    } else {
      const cat = extractCatalogResult(comp, pinVoltages, solved.sourceCurrents, addInjection);
      if (cat) {
        componentResults[comp.id] = cat.result;
        totalCurrent += cat.addedSourceCurrent;
      }
    }
  }

  const wireResults = computeWireCurrents(graph, wires, pinInjections, solved.nodeVoltages);

  // Collect DC-energized relay/contactor/ssr/timer coils for galvanically isolated AC domain
  const dcCoilEnergized: Record<string, boolean> = {};
  for (const comp of components) {
    if (
      comp.type === 'relay' ||
      comp.type === 'contactor' ||
      comp.type === 'ssr' ||
      comp.type === 'timer_relay'
    ) {
      dcCoilEnergized[comp.id] = Boolean(componentResults[comp.id]?.coilEnergized);
    }
  }

  // Solve AC 50Hz RMS phasor domain cleanly in parallel
  const ac = solveAcDomain(
    components,
    wires,
    graph,
    dcCoilEnergized,
    timerActiveIds,
    triacGateStates,
    floatSwitchStates,
    options.junctions ?? []
  );
  let totalAcCurrent = 0;

  const trippedSet = new Set<string>(ac.trippedCbIds);
  const blownSet = new Set<string>(ac.blownFuseIds);

  // Check DC fuse blowout & RCCB leakage trip
  for (const comp of components) {
    if (comp.type === 'fuse' && !comp.properties.blown && !comp.properties.burned) {
      const iAbs = Math.max(
        Math.abs(componentResults[comp.id]?.current ?? 0),
        ac.componentCurrents[comp.id] ?? 0
      );
      const limit = comp.properties.tripCurrent ?? 1;
      if (iAbs > limit * 1.05) {
        blownSet.add(comp.id);
      }
    } else if (comp.type === 'rccb' && comp.properties.closed && !comp.properties.tripped) {
      const leakMa = comp.properties.simulatedLeakageMa ?? 0;
      const threshMa = comp.properties.leakageThresholdMa ?? 30;
      if (leakMa >= threshMa) {
        trippedSet.add(comp.id);
      }
    }
  }

  if (ac.hasAcSources) {
    for (const [pk, vRms] of Object.entries(ac.pinRmsVoltages)) {
      if (vRms > 0.05 && Math.abs(pinVoltages[pk] ?? 0) < 0.05) {
        pinVoltages[pk] = vRms;
      }
    }

    for (const comp of components) {
      const iAc = ac.componentCurrents[comp.id] ?? 0;
      const vAc = ac.componentVoltageDrops[comp.id] ?? 0;
      const pAc = ac.componentPowers[comp.id] ?? 0;

      if (comp.type === 'ac_source_1p' || comp.type === 'ac_source_3p') {
        totalAcCurrent += iAc;
        componentResults[comp.id] = {
          id: comp.id,
          pinVoltages: {},
          current: iAc,
          voltageDrop: vAc,
          power: pAc,
          brightness: 0,
          status: iAc > 0.005 ? 'ok' : 'open',
          isAc: true,
        };
      } else if (comp.type === 'cb_1p' || comp.type === 'cb_3p' || comp.type === 'rccb') {
        const shouldTrip = trippedSet.has(comp.id);
        const closed = Boolean(comp.properties.closed) && !comp.properties.tripped;
        if (shouldTrip) {
          warnings.push({
            componentId: comp.id,
            code: 'cb_tripped',
            message:
              comp.type === 'rccb' &&
              (comp.properties.simulatedLeakageMa ?? 0) >= (comp.properties.leakageThresholdMa ?? 30)
                ? `${comp.properties.label || comp.id} đã nhảy chống giật do dòng rò (${comp.properties.simulatedLeakageMa} mA)!`
                : `${comp.properties.label || comp.id} đã tự nhảy (Trip) do quá dòng/ngắn mạch (${iAc.toFixed(1)} A)!`,
          });
        }
        componentResults[comp.id] = {
          id: comp.id,
          pinVoltages: {},
          current: iAc,
          voltageDrop: vAc,
          power: 0,
          brightness: 0,
          status: comp.properties.tripped || shouldTrip ? 'tripped' : closed ? 'closed' : 'open',
          isAc: true,
          shouldTrip,
        };
      } else if (comp.type === 'fuse') {
        const blown = Boolean(comp.properties.blown) || blownSet.has(comp.id);
        const prev = componentResults[comp.id];
        if (blownSet.has(comp.id)) {
          warnings.push({
            componentId: comp.id,
            code: 'burned',
            message: `Cầu chì ${comp.properties.label || comp.id} đã ĐỨT do quá dòng (${Math.max(iAc, prev?.current ?? 0).toFixed(2)} A > ${comp.properties.tripCurrent ?? 1} A)!`,
          });
        }
        componentResults[comp.id] = {
          ...prev,
          current: blown ? 0 : Math.max(prev?.current ?? 0, iAc),
          voltageDrop: Math.max(prev?.voltageDrop ?? 0, vAc),
          status: blown ? 'burned' : 'closed',
          isAc: iAc > 0.005 || vAc > 1,
        };
      } else if (comp.type === 'overload_relay') {
        const prev = componentResults[comp.id];
        const iMax = Math.max(prev?.current ?? 0, iAc);
        const shouldTrip = trippedSet.has(comp.id);
        componentResults[comp.id] = {
          ...prev,
          current: iMax,
          voltageDrop: Math.max(prev?.voltageDrop ?? 0, vAc),
          status: comp.properties.tripped || shouldTrip ? 'tripped' : 'closed',
          isAc: iAc > 0.005,
          shouldTrip,
        };
      } else if (comp.type === 'ssr') {
        const prev = componentResults[comp.id];
        const on = Boolean(dcCoilEnergized[comp.id]);
        componentResults[comp.id] = {
          ...prev,
          current: Math.max(prev?.current ?? 0, iAc),
          status: on ? 'energized' : 'off',
          coilEnergized: on,
          isAc: iAc > 0.005 || vAc > 5,
        };
      } else if (comp.type === 'timer_relay') {
        const coilV = comp.properties.coilVoltage ?? 24;
        const isEnergized =
          coilV >= 110
            ? Boolean(ac.acCoilEnergized[comp.id])
            : Boolean(dcCoilEnergized[comp.id]);
        const prev = componentResults[comp.id];
        componentResults[comp.id] = {
          ...prev,
          status: timerActiveIds[comp.id] ? 'closed' : isEnergized ? 'energized' : 'off',
          coilEnergized: isEnergized,
          current: Math.max(prev?.current ?? 0, iAc),
          isAc: iAc > 0.005 || coilV >= 110,
        };
      } else if (comp.type === 'triac') {
        const prev = componentResults[comp.id];
        const on = Boolean(triacGateStates[comp.id]);
        componentResults[comp.id] = {
          ...prev,
          current: Math.max(prev?.current ?? 0, iAc),
          voltageDrop: Math.max(prev?.voltageDrop ?? 0, vAc),
          status: on ? 'on' : 'off',
          isAc: iAc > 0.005 || vAc > 5,
        };
      } else if (comp.type === 'bridge_rectifier') {
        const vBridgeAc = ac.bridgeAcVoltages[comp.id] ?? 0;
        const prev = componentResults[comp.id];
        componentResults[comp.id] = {
          ...prev,
          voltageDrop: Math.max(prev?.voltageDrop ?? 0, vBridgeAc),
          status: vBridgeAc > 1.8 || (prev?.voltageDrop ?? 0) > 0.5 ? 'ok' : 'off',
          isAc: vBridgeAc > 1.8,
        };
      } else if (comp.type === 'relay' || comp.type === 'contactor') {
        const coilV = comp.properties.coilVoltage ?? (comp.type === 'relay' ? 5 : 24);
        const isEnergized =
          coilV >= 110
            ? Boolean(ac.acCoilEnergized[comp.id])
            : Boolean(dcCoilEnergized[comp.id]);
        const prev = componentResults[comp.id];
        componentResults[comp.id] = {
          ...prev,
          status: isEnergized ? 'energized' : 'off',
          coilEnergized: isEnergized,
          current: Math.max(prev?.current ?? 0, iAc),
          isAc: iAc > 0.005 || coilV >= 110,
        };
      } else if (comp.type === 'ac_lamp') {
        const ratedV = 220;
        const bright = vAc >= 40 ? Math.min(1, Math.max(0.18, (vAc / ratedV) ** 1.4)) : 0;
        componentResults[comp.id] = {
          id: comp.id,
          pinVoltages: {
            p1: ac.pinRmsVoltages[getPinKey(comp.id, 'p1')] ?? 0,
            p2: ac.pinRmsVoltages[getPinKey(comp.id, 'p2')] ?? 0,
          },
          current: iAc,
          voltageDrop: vAc,
          power: pAc,
          brightness: bright,
          status: bright > 0 ? 'on' : 'off',
          isAc: true,
        };
      } else if (comp.type === 'motor_1p') {
        const running = vAc >= 110;
        componentResults[comp.id] = {
          id: comp.id,
          pinVoltages: {
            l: ac.pinRmsVoltages[getPinKey(comp.id, 'l')] ?? 0,
            n: ac.pinRmsVoltages[getPinKey(comp.id, 'n')] ?? 0,
          },
          current: iAc,
          voltageDrop: vAc,
          power: pAc,
          brightness: running ? 1 : 0,
          status: running ? 'running' : 'off',
          motorSpeed: running ? Math.min(1, vAc / 220) : 0,
          isAc: true,
        };
      } else if (comp.type === 'motor_3p') {
        const st = ac.motor3pStates[comp.id] ?? 'off';
        if (st === 'phase_loss') {
          warnings.push({
            componentId: comp.id,
            code: 'phase_loss',
            message: `Động cơ ${comp.properties.label || comp.id} bị MẤT PHA! Kiểm tra lại dây L1-L2-L3 và tiếp điểm Contactor.`,
          });
        }
        componentResults[comp.id] = {
          id: comp.id,
          pinVoltages: {
            u: ac.pinRmsVoltages[getPinKey(comp.id, 'u')] ?? 0,
            v: ac.pinRmsVoltages[getPinKey(comp.id, 'v')] ?? 0,
            w: ac.pinRmsVoltages[getPinKey(comp.id, 'w')] ?? 0,
          },
          current: iAc,
          voltageDrop: vAc,
          power: pAc,
          brightness: st === 'running' ? 1 : 0,
          status: st === 'running' ? 'running' : st === 'phase_loss' ? 'phase_loss' : 'off',
          motorSpeed: st === 'running' ? Math.min(1, vAc / 380) : 0,
          isAc: true,
        };
      } else if (comp.type === 'transformer') {
        const vSec = ac.transformerSecVoltages[comp.id] ?? 0;
        componentResults[comp.id] = {
          id: comp.id,
          pinVoltages: {
            p1: ac.pinRmsVoltages[getPinKey(comp.id, 'p1')] ?? 0,
            p2: ac.pinRmsVoltages[getPinKey(comp.id, 'p2')] ?? 0,
            s1: ac.pinRmsVoltages[getPinKey(comp.id, 's1')] ?? 0,
            s2: ac.pinRmsVoltages[getPinKey(comp.id, 's2')] ?? 0,
          },
          current: iAc,
          voltageDrop: vAc,
          power: pAc,
          brightness: 0,
          status: vSec > 1 ? 'energized' : 'off',
          secondaryVoltage: vSec,
          isAc: true,
        };
      } else if (comp.type === 'inductor' || comp.type === 'ac_capacitor') {
        const prev = componentResults[comp.id];
        if (iAc > 0.002 || vAc > 0.5) {
          componentResults[comp.id] = {
            ...prev,
            current: Math.max(Math.abs(prev?.current ?? 0), iAc),
            voltageDrop: Math.max(prev?.voltageDrop ?? 0, vAc),
            reactance: ac.reactances[comp.id] ?? prev?.reactance,
            status: iAc > 0.002 ? 'ok' : prev?.status ?? 'open',
            isAc: true,
          };
        }
      } else if (comp.type === 'multimeter') {
        const kp = getPinKey(comp.id, 'pos');
        const kn = getPinKey(comp.id, 'neg');
        const phP = ac.pinPhasors[kp] ?? { re: 0, im: 0 };
        const phN = ac.pinPhasors[kn] ?? { re: 0, im: 0 };
        const vRmsDiff = cAbs({ re: phP.re - phN.re, im: phP.im - phN.im });
        const prev = componentResults[comp.id];
        if (vRmsDiff > 0.5 && Math.abs(prev?.voltageDrop ?? 0) < 0.1) {
          const mode = comp.properties.mode ?? 'voltage';
          const iRms = mode === 'current' ? vRmsDiff / 0.05 : vRmsDiff / 1e8;
          componentResults[comp.id] = {
            ...prev,
            current: iRms,
            voltageDrop: vRmsDiff,
            meterValue: mode === 'current' ? iRms * 1000 : vRmsDiff,
            isAc: true,
          };
        }
      }
    }

    for (const w of wires) {
      if (ac.wireIsAc[w.id] && !w.burned) {
        const existing = wireResults[w.id];
        const iAc = ac.wireCurrents[w.id] ?? 0;
        const kFrom = getPinKey(w.from.componentId, w.from.pin);
        if (existing) {
          existing.isAc = true;
          if (iAc >= WIRE_ANIM_EPS) {
            existing.current = iAc;
            existing.active = true;
            existing.voltage = ac.pinRmsVoltages[kFrom] ?? existing.voltage;
          }
          if (ac.wireResistances[w.id] !== undefined) {
            existing.lengthM = w.lengthM;
            existing.resistanceOhm = ac.wireResistances[w.id];
            existing.voltageDropV = ac.wireVoltageDrops[w.id] ?? 0;
            existing.powerLossW = ac.wirePowerLosses[w.id] ?? 0;
          }
        }
      }
    }
  }

  // Hậu xử lý nhiệt, công suất thực tế và tốc độ động cơ cho tất cả linh kiện
  for (const comp of components) {
    const res = componentResults[comp.id];
    if (!res) continue;

    if (comp.type === 'motor_1p' || comp.type === 'motor_3p') {
      const specs = computeMotorSpecs(
        comp.type,
        comp.properties.ratedPower,
        comp.properties.ratedVoltage,
        comp.properties.poles,
        comp.properties.frequency ?? 50
      );
      const isPhaseLoss = res.status === 'phase_loss';
      const actualRpm = computeActualMotorRpm(
        specs.ratedRpm,
        res.voltageDrop,
        specs.ratedVoltage,
        isPhaseLoss,
        Boolean(comp.properties.lockedRotor),
        Boolean(comp.properties.burned)
      );
      res.ratedRpm = specs.ratedRpm;
      res.actualRpm = actualRpm;
      res.motorSpeed = specs.ratedRpm > 0 ? actualRpm / specs.ratedRpm : 0;
    }

    const thermal = evaluateComponentThermal(
      comp,
      res.power,
      res.voltageDrop,
      res.current,
      res.status === 'phase_loss'
    );
    res.ratedPowerLimit = thermal.ratedPowerLimit ?? undefined;
    res.powerRatio = thermal.powerRatio;
    res.thermalState = thermal.thermalState;
    res.burnReason = thermal.burnReason;
    if (res.temperatureC === undefined) {
      res.temperatureC = computeComponentSteadyTemp(comp, res.power, undefined, res.current);
    }

    if (thermal.thermalState === 'burned') {
      res.status = 'burned';
      res.brightness = 0;
      res.motorSpeed = 0;
      res.actualRpm = 0;
      res.current = 0;
      warnings.push({
        componentId: comp.id,
        code: 'burned',
        message: thermal.burnReason ?? `${comp.properties.label || comp.id} đã cháy / hở mạch!`,
      });
    } else if (thermal.thermalState === 'overheated') {
      const isMotor =
        comp.type === 'motor_1p' || comp.type === 'motor_3p' || comp.type === 'motor_dc';
      warnings.push({
        componentId: comp.id,
        code: isMotor ? 'motor_overheat' : 'overpower',
        message: thermal.burnReason ?? `Quá tải nhiệt tại ${comp.properties.label || comp.id}!`,
      });
    }
  }

  // Hậu xử lý nhiệt và giới hạn chịu dòng (ampacity) cho từng dây dẫn
  for (const w of wires) {
    const wr = wireResults[w.id] ?? {
      id: w.id,
      current: 0,
      voltage: 0,
      active: false,
    };
    const ev = evaluateWireThermal(w.burned ? 0 : wr.current, w.gaugeMm2, Boolean(w.burned));
    wr.gaugeMm2 = ev.gaugeMm2;
    wr.ampacity = ev.ampacity;
    wr.loadRatio = ev.loadRatio;
    wr.thermalState = ev.thermalState;
    wr.temperatureC = w.burned ? 25 : computeWireSteadyTemp(wr.current, ev.gaugeMm2);
    if (w.burned) {
      wr.active = false;
      wr.current = 0;
      warnings.push({
        wireId: w.id,
        code: 'wire_burned',
        message: w.burnReason ?? `Dây ${ev.gaugeMm2} mm² đã cháy đứt do quá dòng!`,
      });
    } else if (ev.thermalState === 'overheated' || ev.thermalState === 'warm') {
      const pct = Math.round(ev.loadRatio * 100);
      warnings.push({
        wireId: w.id,
        code: 'wire_hot',
        message: `Dây ${ev.gaugeMm2} mm² đang nóng (${Math.abs(wr.current).toFixed(2)}A / ${ev.ampacity}A — ${pct}%).`,
      });
    }
    if (!w.burned && wr.isAc && (wr.voltageDropV ?? 0) >= 10) {
      warnings.push({
        wireId: w.id,
        code: 'wire_voltage_drop',
        message: `Sụt áp cao (-${(wr.voltageDropV ?? 0).toFixed(1)}V) trên dây AC dài ${wr.lengthM ?? w.lengthM}m (${ev.gaugeMm2} mm²) — tăng tiết diện hoặc rút ngắn dây.`,
      });
    }
    wireResults[w.id] = wr;
  }

  return {
    ok: true,
    pinVoltages,
    components: componentResults,
    wires: wireResults,
    totalCurrent,
    totalAcCurrent,
    warnings,
    nodeCount: graph.nodeCount,
    nextCapacitorVoltages,
    trippedCbIds: Array.from(trippedSet),
    blownFuseIds: Array.from(blownSet),
    opticalLinks: [],
    wirelessLinks: [],
    iterations,
  };
}

/**
 * Full DC + AC RMS + Spatial Optical/Wireless coupled circuit solver.
 * Automatically runs multiple passes when lit lamps/LEDs can illuminate LDRs
 * or RF/IR transmitters can activate receivers.
 */
export function solveCircuit(
  components: CircuitComponent[],
  wires: Wire[],
  options: SolveOptions = {}
): SimulationResult {
  const hasOpticalPair =
    components.some((c) => c.type === 'ldr' && c.properties.opticalCoupling !== false) &&
    components.some((c) => c.type === 'led' || c.type === 'led_rgb' || c.type === 'ac_lamp');
  const hasWirelessPair =
    components.some((c) => c.type === 'rf_tx') &&
    components.some((c) => c.type === 'rf_rx');

  const hasBridgeAc =
    components.some((c) => c.type === 'bridge_rectifier') &&
    components.some((c) => c.type === 'ac_source_1p' || c.type === 'ac_source_3p');

  // Đánh giá trạng thái tiếp điểm phao điện trước khi giải mạch điện (có độ trễ hysteresis)
  const preFloatEval = evaluateFloatSwitches(
    components,
    options.tankLevels ?? {},
    options.floatSwitchStates ?? {}
  );
  const effectiveOptions: SolveOptions = {
    ...options,
    floatSwitchStates: preFloatEval.states,
  };

  let bridgeAcVoltages: Record<string, number> = {};
  if (hasBridgeAc) {
    const preGraph = buildCircuitGraph(components, wires, options.junctions ?? []);
    const preAc = solveAcDomain(
      components,
      wires,
      preGraph,
      {},
      options.timerActiveIds ?? {},
      {},
      preFloatEval.states,
      options.junctions ?? []
    );
    bridgeAcVoltages = { ...preAc.bridgeAcVoltages };
  }

  const finalizeHydraulicsAndFloats = (target: SimulationResult): SimulationResult => {
    const hyd = solveHydraulics(
      components,
      wires,
      target.components,
      target.wires,
      options.tankLevels ?? {},
      options.dt ?? 0
    );
    if (hyd.warnings.length > 0) {
      target.warnings = [...target.warnings, ...hyd.warnings];
    }
    const postFloatEval = evaluateFloatSwitches(components, hyd.tankLevels, preFloatEval.states);
    for (const c of components) {
      if (c.type !== 'float_switch') continue;
      const r = target.components[c.id];
      if (r) {
        r.waterLevelPct = postFloatEval.levels[c.id];
        r.status = preFloatEval.states[c.id] ? 'closed' : 'open';
        r.brightness = preFloatEval.states[c.id] ? 1 : 0;
      }
    }
    target.nextTankLevels = hyd.tankLevels;
    target.nextFloatSwitchStates = postFloatEval.states;
    return target;
  };

  if (!hasOpticalPair && !hasWirelessPair) {
    const single = solveCircuitSinglePass(components, wires, effectiveOptions, {
      ldrAddedLight: {},
      rxStates: {},
      bridgeAcVoltages,
    });
    return finalizeHydraulicsAndFloats(single);
  }

  let ldrAddedLight: Record<string, number> = {};
  let rxStates: Record<string, WirelessRxState> = {};
  let result = solveCircuitSinglePass(components, wires, effectiveOptions, {
    ldrAddedLight,
    rxStates,
    bridgeAcVoltages,
  });
  let opticalLinks = result.opticalLinks;
  let wirelessLinks = result.wirelessLinks;

  const MAX_COUPLING_PASSES = 4;
  for (let pass = 0; pass < MAX_COUPLING_PASSES; pass++) {
    const opt = hasOpticalPair
      ? computeOpticalLinks(components, result.components)
      : { opticalLinks: [], ldrAddedLight: {} };
    const wr = hasWirelessPair
      ? computeWirelessLinks(components, result.components)
      : { wirelessLinks: [], rxStates: {} };

    opticalLinks = opt.opticalLinks;
    wirelessLinks = wr.wirelessLinks;

    let changed = false;
    const nextLdr: Record<string, number> = {};
    const ldrIds = new Set([...Object.keys(ldrAddedLight), ...Object.keys(opt.ldrAddedLight)]);
    for (const id of ldrIds) {
      const prev = ldrAddedLight[id] ?? 0;
      const target = opt.ldrAddedLight[id] ?? 0;
      // Gentle damping prevents self-oscillation on optical feedback loops
      const blended = Math.abs(target - prev) < 1 ? target : Math.round(prev * 0.25 + target * 0.75);
      if (Math.abs(blended - prev) >= 1) changed = true;
      if (blended > 0) nextLdr[id] = blended;
    }

    const rxIds = new Set([...Object.keys(rxStates), ...Object.keys(wr.rxStates)]);
    for (const id of rxIds) {
      const prev = rxStates[id];
      const next = wr.rxStates[id];
      if (
        Boolean(prev?.active) !== Boolean(next?.active) ||
        prev?.code !== next?.code ||
        prev?.channel !== next?.channel
      ) {
        changed = true;
      }
    }

    if (!changed) break;

    ldrAddedLight = nextLdr;
    rxStates = wr.rxStates;
    result = solveCircuitSinglePass(components, wires, options, {
      ldrAddedLight,
      rxStates,
      bridgeAcVoltages,
    });
  }

  return finalizeHydraulicsAndFloats({
    ...result,
    opticalLinks,
    wirelessLinks,
  });
}

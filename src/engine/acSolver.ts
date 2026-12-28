import { getPinKey } from './componentMeta';
import { buildCircuitGraph, type CircuitGraph } from './graph';
import { computeWireResistanceOhm, getNtcResistance } from './physics';
import type { CircuitComponent, Wire, WireJunction } from './types';

export interface Complex {
  re: number;
  im: number;
}

const cAdd = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im });
const cSub = (a: Complex, b: Complex): Complex => ({ re: a.re - b.re, im: a.im - b.im });
const cMul = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
const cDiv = (a: Complex, b: Complex): Complex => {
  const denom = b.re * b.re + b.im * b.im;
  if (denom < 1e-24) return { re: 0, im: 0 };
  return {
    re: (a.re * b.re + a.im * b.im) / denom,
    im: (a.im * b.re - a.re * b.im) / denom,
  };
};
export const cAbs = (a: Complex): number => Math.hypot(a.re, a.im);

function solveComplexLinearSystem(A: Complex[][], b: Complex[]): Complex[] | null {
  const n = b.length;
  if (n === 0) return [];
  const M: Complex[][] = A.map((row, i) => [...row.map((v) => ({ ...v })), { ...b[i] }]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = cAbs(M[col][col]);
    for (let row = col + 1; row < n; row++) {
      const val = cAbs(M[row][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = row;
      }
    }
    if (maxAbs < 1e-14 || !Number.isFinite(maxAbs)) return null;
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }
    const pivot = M[col][col];
    for (let row = col + 1; row < n; row++) {
      const factor = cDiv(M[row][col], pivot);
      if (cAbs(factor) === 0) continue;
      for (let k = col; k <= n; k++) {
        M[row][k] = cSub(M[row][k], cMul(factor, M[col][k]));
      }
    }
  }

  const x: Complex[] = new Array<Complex>(n).fill({ re: 0, im: 0 });
  for (let row = n - 1; row >= 0; row--) {
    let sum: Complex = { ...M[row][n] };
    for (let col = row + 1; col < n; col++) {
      sum = cSub(sum, cMul(M[row][col], x[col]));
    }
    const diag = M[row][row];
    if (cAbs(diag) < 1e-14) return null;
    const val = cDiv(sum, diag);
    if (!Number.isFinite(val.re) || !Number.isFinite(val.im)) return null;
    x[row] = val;
  }
  return x;
}

export interface AcDomainResult {
  hasAcSources: boolean;
  /** Pin key -> AC RMS voltage magnitude */
  pinRmsVoltages: Record<string, number>;
  /** Pin key -> AC complex phasor voltage */
  pinPhasors: Record<string, Complex>;
  /** Component ID -> RMS current (primary) */
  componentCurrents: Record<string, number>;
  /** Component ID -> RMS voltage drop */
  componentVoltageDrops: Record<string, number>;
  /** Component ID -> active power in Watts */
  componentPowers: Record<string, number>;
  /** Component ID -> reactance in Ohms (Inductor / AC Cap) */
  reactances: Record<string, number>;
  /** Transformer secondary RMS voltages */
  transformerSecVoltages: Record<string, number>;
  /** AC coil energized states (for 220V Relay/Contactor coils) */
  acCoilEnergized: Record<string, boolean>;
  /** CBs / RCCBs / Overload relays that exceeded trip threshold or leakage */
  trippedCbIds: string[];
  /** Fuses that exceeded rated current and blew open */
  blownFuseIds: string[];
  /** Bridge rectifier input AC RMS voltage keyed by component ID */
  bridgeAcVoltages: Record<string, number>;
  /** Wire ID -> AC RMS current magnitude & whether energized by AC */
  wireCurrents: Record<string, number>;
  wireIsAc: Record<string, boolean>;
  /** Wire ID -> copper wire resistance (Ohm) when lengthM > 0 */
  wireResistances: Record<string, number>;
  /** Wire ID -> voltage drop (V RMS) across resistive wire */
  wireVoltageDrops: Record<string, number>;
  /** Wire ID -> resistive power loss (W) = I² * R */
  wirePowerLosses: Record<string, number>;
  /** Motor 3P phase status */
  motor3pStates: Record<string, 'off' | 'running' | 'phase_loss'>;
}

const G_MIN_AC = 1e-10;
const R_CONTACT_ON = 0.02;
const R_CONTACT_OFF = 1e9;
const R_AC_SOURCE_INT = 0.15;

export function solveAcDomain(
  components: CircuitComponent[],
  wires: Wire[],
  graph: CircuitGraph,
  dcCoilEnergized: Record<string, boolean>,
  timerActiveIds: Record<string, boolean> = {},
  triacGateActiveIds: Record<string, boolean> = {},
  floatSwitchStates: Record<string, boolean> = {},
  junctions: WireJunction[] = []
): AcDomainResult {
  const empty: AcDomainResult = {
    hasAcSources: false,
    pinRmsVoltages: {},
    pinPhasors: {},
    componentCurrents: {},
    componentVoltageDrops: {},
    componentPowers: {},
    reactances: {},
    transformerSecVoltages: {},
    acCoilEnergized: {},
    trippedCbIds: [],
    blownFuseIds: [],
    bridgeAcVoltages: {},
    wireCurrents: {},
    wireIsAc: {},
    wireResistances: {},
    wireVoltageDrops: {},
    wirePowerLosses: {},
    motor3pStates: {},
  };

  const hasAcSource = components.some(
    (c) => c.type === 'ac_source_1p' || c.type === 'ac_source_3p'
  );
  if (!hasAcSource || graph.nodeCount === 0) return empty;

  // Chỉ tách nút điện AC khi thực sự có dây điện đặt chiều dài > 0 (giữ nguyên tốc độ & độ chính xác mặc định)
  const resistiveAcWires = wires.filter(
    (w) => w.kind !== 'pipe' && !w.burned && (w.lengthM ?? 0) > 0
  );
  const resistiveWireIds = new Set(resistiveAcWires.map((w) => w.id));
  const activeGraph =
    resistiveAcWires.length > 0
      ? buildCircuitGraph(
          components,
          wires.filter((w) => !resistiveWireIds.has(w.id)),
          junctions
        )
      : graph;

  const acFreq = 50;
  const omega = 2 * Math.PI * acFreq;

  // Identify AC neutral reference node (prefer first ac_source_1p/3p `n` pin)
  let acRefNode = -1;
  const firstAc = components.find(
    (c) => c.type === 'ac_source_1p' || c.type === 'ac_source_3p'
  );
  if (firstAc) {
    acRefNode = activeGraph.pinToNode[getPinKey(firstAc.id, 'n')] ?? -1;
  }
  if (acRefNode < 0) acRefNode = 0;

  // Track coil states (combining DC energized + AC energized via 2-pass convergence)
  const energized: Record<string, boolean> = { ...dcCoilEnergized };
  const transformerVsec: Record<string, Complex> = {};

  // Build complex MNA helper
  const runAcPass = (): {
    nodePhasors: Complex[];
    vsCurrents: Record<string, Record<string, Complex>>;
  } | null => {
    // Allow extra internal star-neutral nodes for 3-phase motors
    const motor3pStarNodes: Record<string, number> = {};
    let totalNodes = activeGraph.nodeCount;
    for (const c of components) {
      if (c.type === 'motor_3p') {
        motor3pStarNodes[c.id] = totalNodes++;
      }
    }

    const nodeVarIdx = new Array<number>(totalNodes).fill(-1);
    let numNodeVars = 0;
    for (let i = 0; i < totalNodes; i++) {
      if (i === acRefNode) continue;
      nodeVarIdx[i] = numNodeVars++;
    }

    type AcVs = {
      compId: string;
      tag: string;
      nPos: number;
      nNeg: number;
      voltage: Complex;
      rInt: number;
      varIdx: number;
    };
    const sources: AcVs[] = [];
    let nextVar = numNodeVars;

    const addVs = (
      compId: string,
      tag: string,
      nPos: number | undefined,
      nNeg: number | undefined,
      voltage: Complex,
      rInt = R_AC_SOURCE_INT
    ) => {
      if (nPos === undefined || nNeg === undefined || nPos === nNeg) return;
      sources.push({ compId, tag, nPos, nNeg, voltage, rInt, varIdx: nextVar++ });
    };

    for (const c of components) {
      if (c.type === 'ac_source_1p') {
        const vRms = Math.max(1, c.properties.voltage ?? 220);
        const nL = activeGraph.pinToNode[getPinKey(c.id, 'l')];
        const nN = activeGraph.pinToNode[getPinKey(c.id, 'n')];
        addVs(c.id, 'l', nL, nN, { re: vRms, im: 0 });
      } else if (c.type === 'ac_source_3p') {
        const vLine = Math.max(1, c.properties.voltage ?? 380);
        const vPhase = vLine / Math.sqrt(3);
        const n1 = activeGraph.pinToNode[getPinKey(c.id, 'l1')];
        const n2 = activeGraph.pinToNode[getPinKey(c.id, 'l2')];
        const n3 = activeGraph.pinToNode[getPinKey(c.id, 'l3')];
        const nN = activeGraph.pinToNode[getPinKey(c.id, 'n')];
        const ang2 = (-2 * Math.PI) / 3;
        const ang3 = (2 * Math.PI) / 3;
        addVs(c.id, 'l1', n1, nN, { re: vPhase, im: 0 });
        addVs(c.id, 'l2', n2, nN, { re: vPhase * Math.cos(ang2), im: vPhase * Math.sin(ang2) });
        addVs(c.id, 'l3', n3, nN, { re: vPhase * Math.cos(ang3), im: vPhase * Math.sin(ang3) });
      } else if (c.type === 'transformer') {
        const vSec = transformerVsec[c.id];
        if (vSec && cAbs(vSec) > 0.1) {
          const ns1 = activeGraph.pinToNode[getPinKey(c.id, 's1')];
          const ns2 = activeGraph.pinToNode[getPinKey(c.id, 's2')];
          addVs(c.id, 'sec', ns1, ns2, vSec, 0.5);
        }
      }
    }

    if (sources.length === 0) return null;

    const size = nextVar;
    const A: Complex[][] = Array.from({ length: size }, () =>
      Array.from({ length: size }, () => ({ re: 0, im: 0 }))
    );
    const b: Complex[] = Array.from({ length: size }, () => ({ re: 0, im: 0 }));

    const stampY = (n1: number | undefined, n2: number | undefined, y: Complex) => {
      if (n1 === undefined || n2 === undefined || n1 === n2) return;
      const i1 = nodeVarIdx[n1];
      const i2 = nodeVarIdx[n2];
      if (i1 >= 0) A[i1][i1] = cAdd(A[i1][i1], y);
      if (i2 >= 0) A[i2][i2] = cAdd(A[i2][i2], y);
      if (i1 >= 0 && i2 >= 0) {
        A[i1][i2] = cSub(A[i1][i2], y);
        A[i2][i1] = cSub(A[i2][i1], y);
      }
    };

    const stampR = (n1: number | undefined, n2: number | undefined, r: number) => {
      stampY(n1, n2, { re: 1 / Math.max(1e-4, r), im: 0 });
    };

    for (let i = 0; i < numNodeVars; i++) {
      A[i][i] = cAdd(A[i][i], { re: G_MIN_AC, im: 0 });
    }

    // Stamp components in AC domain
    for (const c of components) {
      // Bỏ qua linh kiện đã cháy (mở mạch hoàn toàn)
      if (c.properties.burned) continue;
      switch (c.type) {
        case 'cb_1p': {
          const on = Boolean(c.properties.closed) && !c.properties.tripped;
          const r = on ? R_CONTACT_ON : R_CONTACT_OFF;
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'l_in')], activeGraph.pinToNode[getPinKey(c.id, 'l_out')], r);
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'n_in')], activeGraph.pinToNode[getPinKey(c.id, 'n_out')], r);
          break;
        }
        case 'cb_3p': {
          const on = Boolean(c.properties.closed) && !c.properties.tripped;
          const r = on ? R_CONTACT_ON : R_CONTACT_OFF;
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'l1_in')], activeGraph.pinToNode[getPinKey(c.id, 'l1_out')], r);
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'l2_in')], activeGraph.pinToNode[getPinKey(c.id, 'l2_out')], r);
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'l3_in')], activeGraph.pinToNode[getPinKey(c.id, 'l3_out')], r);
          break;
        }
        case 'relay': {
          const isOn = Boolean(energized[c.id]);
          const nCom = activeGraph.pinToNode[getPinKey(c.id, 'com')];
          const nNo = activeGraph.pinToNode[getPinKey(c.id, 'no')];
          const nNc = activeGraph.pinToNode[getPinKey(c.id, 'nc')];
          stampR(nCom, nNo, isOn ? R_CONTACT_ON : R_CONTACT_OFF);
          stampR(nCom, nNc, isOn ? R_CONTACT_OFF : R_CONTACT_ON);
          if ((c.properties.coilVoltage ?? 5) >= 110) {
            stampR(activeGraph.pinToNode[getPinKey(c.id, 'a1')], activeGraph.pinToNode[getPinKey(c.id, 'a2')], 1800);
          }
          break;
        }
        case 'contactor': {
          const isOn = Boolean(energized[c.id]);
          const r = isOn ? R_CONTACT_ON : R_CONTACT_OFF;
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'l1_in')], activeGraph.pinToNode[getPinKey(c.id, 'l1_out')], r);
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'l2_in')], activeGraph.pinToNode[getPinKey(c.id, 'l2_out')], r);
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'l3_in')], activeGraph.pinToNode[getPinKey(c.id, 'l3_out')], r);
          if ((c.properties.coilVoltage ?? 24) >= 110) {
            stampR(activeGraph.pinToNode[getPinKey(c.id, 'a1')], activeGraph.pinToNode[getPinKey(c.id, 'a2')], 1500);
          }
          break;
        }
        case 'fuse': {
          const on = !c.properties.blown && !c.properties.burned;
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'p1')], activeGraph.pinToNode[getPinKey(c.id, 'p2')], on ? R_CONTACT_ON : R_CONTACT_OFF);
          break;
        }
        case 'rccb': {
          const on = Boolean(c.properties.closed) && !c.properties.tripped;
          const r = on ? R_CONTACT_ON : R_CONTACT_OFF;
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'l_in')], activeGraph.pinToNode[getPinKey(c.id, 'l_out')], r);
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'n_in')], activeGraph.pinToNode[getPinKey(c.id, 'n_out')], r);
          break;
        }
        case 'overload_relay': {
          const tripped = Boolean(c.properties.tripped);
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'l_in')], activeGraph.pinToNode[getPinKey(c.id, 'l_out')], R_CONTACT_ON);
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'nc1')], activeGraph.pinToNode[getPinKey(c.id, 'nc2')], tripped ? R_CONTACT_OFF : R_CONTACT_ON);
          break;
        }
        case 'ssr': {
          const isOn = Boolean(energized[c.id]);
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'ac1')], activeGraph.pinToNode[getPinKey(c.id, 'ac2')], isOn ? 0.15 : R_CONTACT_OFF);
          break;
        }
        case 'timer_relay': {
          const contactClosed = Boolean(timerActiveIds[c.id]);
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'com')], activeGraph.pinToNode[getPinKey(c.id, 'no')], contactClosed ? R_CONTACT_ON : R_CONTACT_OFF);
          if ((c.properties.coilVoltage ?? 24) >= 110) {
            stampR(activeGraph.pinToNode[getPinKey(c.id, 'a1')], activeGraph.pinToNode[getPinKey(c.id, 'a2')], 1800);
          }
          break;
        }
        case 'limit_switch': {
          const act = Boolean(c.properties.closed);
          const nCom = activeGraph.pinToNode[getPinKey(c.id, 'com')];
          stampR(nCom, activeGraph.pinToNode[getPinKey(c.id, 'no')], act ? R_CONTACT_ON : R_CONTACT_OFF);
          stampR(nCom, activeGraph.pinToNode[getPinKey(c.id, 'nc')], act ? R_CONTACT_OFF : R_CONTACT_ON);
          break;
        }
        case 'float_switch': {
          const act = Boolean(floatSwitchStates[c.id]);
          const nCom = activeGraph.pinToNode[getPinKey(c.id, 'com')];
          stampR(nCom, activeGraph.pinToNode[getPinKey(c.id, 'no')], act ? R_CONTACT_ON : R_CONTACT_OFF);
          stampR(nCom, activeGraph.pinToNode[getPinKey(c.id, 'nc')], act ? R_CONTACT_OFF : R_CONTACT_ON);
          break;
        }
        case 'ntc': {
          stampR(
            activeGraph.pinToNode[getPinKey(c.id, 'p1')],
            activeGraph.pinToNode[getPinKey(c.id, 'p2')],
            getNtcResistance(c.properties.temperatureC ?? 25)
          );
          break;
        }
        case 'triac': {
          const on = Boolean(triacGateActiveIds[c.id]) || Boolean(c.properties.closed);
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'mt1')], activeGraph.pinToNode[getPinKey(c.id, 'mt2')], on ? 0.4 : R_CONTACT_OFF);
          break;
        }
        case 'bridge_rectifier': {
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'ac1')], activeGraph.pinToNode[getPinKey(c.id, 'ac2')], 680);
          break;
        }
        case 'switch':
        case 'push_button': {
          const on = Boolean(c.properties.closed);
          stampR(
            activeGraph.pinToNode[getPinKey(c.id, 'p1')],
            activeGraph.pinToNode[getPinKey(c.id, 'p2')],
            on ? R_CONTACT_ON : R_CONTACT_OFF
          );
          break;
        }
        case 'ac_lamp': {
          const p = Math.max(5, c.properties.ratedPower ?? 60);
          const vRated = Math.max(12, c.properties.ratedVoltage ?? 220);
          const rLamp = (vRated * vRated) / p;
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'p1')], activeGraph.pinToNode[getPinKey(c.id, 'p2')], rLamp);
          break;
        }
        case 'motor_1p': {
          const p = Math.max(50, c.properties.ratedPower ?? 750);
          const vRated = Math.max(24, c.properties.ratedVoltage ?? 220);
          const lockFactor = c.properties.lockedRotor ? 0.28 : 1;
          const rMotor = ((vRated * vRated) / p) * lockFactor;
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'l')], activeGraph.pinToNode[getPinKey(c.id, 'n')], rMotor);
          break;
        }
        case 'motor_3p': {
          const p = Math.max(100, c.properties.ratedPower ?? 1500);
          const vRated = Math.max(24, c.properties.ratedVoltage ?? 380);
          const lockFactor = c.properties.lockedRotor ? 0.28 : 1;
          // Balanced star-connected phase resistance: P_total = 3 * (V_phase^2 / R_ph) = V_line^2 / R_ph
          const rPhase = ((vRated * vRated) / p) * lockFactor;
          const nStar = motor3pStarNodes[c.id];
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'u')], nStar, rPhase);
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'v')], nStar, rPhase);
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'w')], nStar, rPhase);
          // Tiny leakage to prevent floating star if all 3 phases are disconnected
          stampR(nStar, acRefNode, 1e8);
          break;
        }
        case 'transformer': {
          // Primary magnetizing + load reflection resistance
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'p1')], activeGraph.pinToNode[getPinKey(c.id, 'p2')], 480);
          break;
        }
        case 'inductor': {
          const lH = Math.max(1e-6, (c.properties.inductance ?? 100) * 1e-3);
          const xl = omega * lH;
          const z: Complex = { re: 0.5, im: xl };
          stampY(activeGraph.pinToNode[getPinKey(c.id, 'p1')], activeGraph.pinToNode[getPinKey(c.id, 'p2')], cDiv({ re: 1, im: 0 }, z));
          break;
        }
        case 'ac_capacitor': {
          const cF = Math.max(1e-9, (c.properties.capacitance ?? 20) * 1e-6);
          const xc = 1 / (omega * cF);
          const y: Complex = { re: 1e-8, im: 1 / Math.max(0.1, xc) };
          stampY(activeGraph.pinToNode[getPinKey(c.id, 'p1')], activeGraph.pinToNode[getPinKey(c.id, 'p2')], y);
          break;
        }
        case 'resistor': {
          stampR(
            activeGraph.pinToNode[getPinKey(c.id, 'p1')],
            activeGraph.pinToNode[getPinKey(c.id, 'p2')],
            Math.max(1, c.properties.resistance ?? 330)
          );
          break;
        }
        case 'multimeter': {
          const r = c.properties.mode === 'current' ? 0.05 : 1e8;
          stampR(activeGraph.pinToNode[getPinKey(c.id, 'pos')], activeGraph.pinToNode[getPinKey(c.id, 'neg')], r);
          break;
        }
        default:
          break;
      }
    }

    // Gán điện trở dây đồng thực tế cho các dây AC có đặt chiều dài > 0
    for (const w of resistiveAcWires) {
      const rWire = computeWireResistanceOhm(w.lengthM, w.gaugeMm2);
      if (rWire <= 0) continue;
      stampR(
        activeGraph.pinToNode[getPinKey(w.from.componentId, w.from.pin)],
        activeGraph.pinToNode[getPinKey(w.to.componentId, w.to.pin)],
        rWire
      );
    }

    for (const s of sources) {
      const iP = nodeVarIdx[s.nPos];
      const iN = nodeVarIdx[s.nNeg];
      const k = s.varIdx;
      if (iP >= 0) {
        A[iP][k] = cAdd(A[iP][k], { re: 1, im: 0 });
        A[k][iP] = cAdd(A[k][iP], { re: 1, im: 0 });
      }
      if (iN >= 0) {
        A[iN][k] = cSub(A[iN][k], { re: 1, im: 0 });
        A[k][iN] = cSub(A[k][iN], { re: 1, im: 0 });
      }
      A[k][k] = cSub(A[k][k], { re: s.rInt, im: 0 });
      b[k] = s.voltage;
    }

    const sol = solveComplexLinearSystem(A, b);
    if (!sol) return null;

    const nodePhasors: Complex[] = new Array<Complex>(totalNodes);
    for (let i = 0; i < totalNodes; i++) {
      nodePhasors[i] = i === acRefNode ? { re: 0, im: 0 } : sol[nodeVarIdx[i]];
    }

    const vsCurrents: Record<string, Record<string, Complex>> = {};
    for (const s of sources) {
      vsCurrents[s.compId] = vsCurrents[s.compId] ?? {};
      vsCurrents[s.compId][s.tag] = { re: -sol[s.varIdx].re, im: -sol[s.varIdx].im };
    }

    return { nodePhasors, vsCurrents };
  };

  // Up to 3 passes so transformer secondary & AC relay/contactor coils settle cleanly
  let pass = runAcPass();
  if (!pass) return empty;

  for (let iter = 0; iter < 3; iter++) {
    let changed = false;

    for (const c of components) {
      if (c.type === 'transformer') {
        const np1 = activeGraph.pinToNode[getPinKey(c.id, 'p1')];
        const np2 = activeGraph.pinToNode[getPinKey(c.id, 'p2')];
        const vPri = cSub(pass.nodePhasors[np1] ?? { re: 0, im: 0 }, pass.nodePhasors[np2] ?? { re: 0, im: 0 });
        const priRated = Math.max(1, c.properties.voltage ?? 220);
        const secRated = Math.max(1, c.properties.secondaryVoltage ?? 12);
        const ratio = secRated / priRated;
        const target: Complex = { re: vPri.re * ratio, im: vPri.im * ratio };
        const prev = transformerVsec[c.id] ?? { re: 0, im: 0 };
        if (cAbs(cSub(target, prev)) > 0.2) {
          transformerVsec[c.id] = target;
          changed = true;
        }
      } else if (
        (c.type === 'relay' || c.type === 'contactor' || c.type === 'timer_relay') &&
        (c.properties.coilVoltage ?? 0) >= 110
      ) {
        const na1 = activeGraph.pinToNode[getPinKey(c.id, 'a1')];
        const na2 = activeGraph.pinToNode[getPinKey(c.id, 'a2')];
        const vCoil = cAbs(
          cSub(pass.nodePhasors[na1] ?? { re: 0, im: 0 }, pass.nodePhasors[na2] ?? { re: 0, im: 0 })
        );
        const isOn = vCoil >= 0.65 * (c.properties.coilVoltage ?? 220);
        if (Boolean(energized[c.id]) !== isOn) {
          energized[c.id] = isOn;
          empty.acCoilEnergized[c.id] = isOn;
          changed = true;
        }
      }
    }

    if (!changed) break;
    const next = runAcPass();
    if (!next) break;
    pass = next;
  }

  empty.hasAcSources = true;

  // Populate pin voltages & phasors
  const acActiveNodes = new Set<number>();
  for (const [pinKey, nodeIdx] of Object.entries(activeGraph.pinToNode)) {
    const ph = pass.nodePhasors[nodeIdx] ?? { re: 0, im: 0 };
    const mag = cAbs(ph);
    empty.pinPhasors[pinKey] = ph;
    empty.pinRmsVoltages[pinKey] = mag;
    if (mag >= 2.0) acActiveNodes.add(nodeIdx);
  }

  // Helper to get phasor voltage across 2 pins
  const getVdiff = (compId: string, p1: string, p2: string): number => {
    const ph1 = empty.pinPhasors[getPinKey(compId, p1)] ?? { re: 0, im: 0 };
    const ph2 = empty.pinPhasors[getPinKey(compId, p2)] ?? { re: 0, im: 0 };
    return cAbs(cSub(ph1, ph2));
  };

  // Compute component currents, powers, motor states & CB trips
  for (const c of components) {
    if (c.type === 'ac_source_1p') {
      const i = cAbs(pass.vsCurrents[c.id]?.l ?? { re: 0, im: 0 });
      empty.componentCurrents[c.id] = i;
      empty.componentVoltageDrops[c.id] = c.properties.voltage ?? 220;
      empty.componentPowers[c.id] = i * (c.properties.voltage ?? 220);
    } else if (c.type === 'ac_source_3p') {
      const i1 = cAbs(pass.vsCurrents[c.id]?.l1 ?? { re: 0, im: 0 });
      const i2 = cAbs(pass.vsCurrents[c.id]?.l2 ?? { re: 0, im: 0 });
      const i3 = cAbs(pass.vsCurrents[c.id]?.l3 ?? { re: 0, im: 0 });
      const iMax = Math.max(i1, i2, i3);
      empty.componentCurrents[c.id] = iMax;
      empty.componentVoltageDrops[c.id] = c.properties.voltage ?? 380;
      empty.componentPowers[c.id] = (i1 + i2 + i3) * ((c.properties.voltage ?? 380) / Math.sqrt(3));
    } else if (c.type === 'cb_1p') {
      const on = Boolean(c.properties.closed) && !c.properties.tripped;
      const iL = on ? getVdiff(c.id, 'l_in', 'l_out') / R_CONTACT_ON : 0;
      const iN = on ? getVdiff(c.id, 'n_in', 'n_out') / R_CONTACT_ON : 0;
      const i = Math.max(iL, iN);
      empty.componentCurrents[c.id] = i;
      empty.componentVoltageDrops[c.id] = getVdiff(c.id, 'l_in', 'l_out');
      const tripI = Math.max(1, c.properties.tripCurrent ?? 16);
      if (on && i > tripI * 1.1) {
        empty.trippedCbIds.push(c.id);
      }
    } else if (c.type === 'cb_3p') {
      const on = Boolean(c.properties.closed) && !c.properties.tripped;
      const i1 = on ? getVdiff(c.id, 'l1_in', 'l1_out') / R_CONTACT_ON : 0;
      const i2 = on ? getVdiff(c.id, 'l2_in', 'l2_out') / R_CONTACT_ON : 0;
      const i3 = on ? getVdiff(c.id, 'l3_in', 'l3_out') / R_CONTACT_ON : 0;
      const i = Math.max(i1, i2, i3);
      empty.componentCurrents[c.id] = i;
      empty.componentVoltageDrops[c.id] = getVdiff(c.id, 'l1_in', 'l1_out');
      const tripI = Math.max(1, c.properties.tripCurrent ?? 25);
      if (on && i > tripI * 1.1) {
        empty.trippedCbIds.push(c.id);
      }
    } else if (c.type === 'relay') {
      const isOn = Boolean(energized[c.id]);
      const iNo = isOn ? getVdiff(c.id, 'com', 'no') / R_CONTACT_ON : 0;
      const iNc = !isOn ? getVdiff(c.id, 'com', 'nc') / R_CONTACT_ON : 0;
      empty.componentCurrents[c.id] = Math.max(iNo, iNc);
      empty.componentVoltageDrops[c.id] = isOn ? getVdiff(c.id, 'com', 'no') : getVdiff(c.id, 'com', 'nc');
      if ((c.properties.coilVoltage ?? 5) >= 110) {
        empty.acCoilEnergized[c.id] = isOn;
      }
    } else if (c.type === 'contactor') {
      const isOn = Boolean(energized[c.id]);
      const i1 = isOn ? getVdiff(c.id, 'l1_in', 'l1_out') / R_CONTACT_ON : 0;
      const i2 = isOn ? getVdiff(c.id, 'l2_in', 'l2_out') / R_CONTACT_ON : 0;
      const i3 = isOn ? getVdiff(c.id, 'l3_in', 'l3_out') / R_CONTACT_ON : 0;
      empty.componentCurrents[c.id] = Math.max(i1, i2, i3);
      empty.componentVoltageDrops[c.id] = getVdiff(c.id, 'l1_in', 'l1_out');
      if ((c.properties.coilVoltage ?? 24) >= 110) {
        empty.acCoilEnergized[c.id] = isOn;
      }
    } else if (c.type === 'ac_lamp') {
      if (c.properties.burned) {
        empty.componentCurrents[c.id] = 0;
        empty.componentVoltageDrops[c.id] = getVdiff(c.id, 'p1', 'p2');
        empty.componentPowers[c.id] = 0;
        continue;
      }
      const p = Math.max(5, c.properties.ratedPower ?? 60);
      const vRated = Math.max(12, c.properties.ratedVoltage ?? 220);
      const rLamp = (vRated * vRated) / p;
      const v = getVdiff(c.id, 'p1', 'p2');
      const i = v / rLamp;
      empty.componentCurrents[c.id] = i;
      empty.componentVoltageDrops[c.id] = v;
      empty.componentPowers[c.id] = i * v;
    } else if (c.type === 'motor_1p') {
      if (c.properties.burned) {
        empty.componentCurrents[c.id] = 0;
        empty.componentVoltageDrops[c.id] = getVdiff(c.id, 'l', 'n');
        empty.componentPowers[c.id] = 0;
        continue;
      }
      const p = Math.max(50, c.properties.ratedPower ?? 750);
      const vRated = Math.max(24, c.properties.ratedVoltage ?? 220);
      const lockFactor = c.properties.lockedRotor ? 0.28 : 1;
      const rMotor = ((vRated * vRated) / p) * lockFactor;
      const v = getVdiff(c.id, 'l', 'n');
      const i = v / rMotor;
      empty.componentCurrents[c.id] = i;
      empty.componentVoltageDrops[c.id] = v;
      empty.componentPowers[c.id] = i * v;
    } else if (c.type === 'motor_3p') {
      if (c.properties.burned) {
        empty.motor3pStates[c.id] = 'off';
        empty.componentCurrents[c.id] = 0;
        empty.componentVoltageDrops[c.id] = Math.max(
          getVdiff(c.id, 'u', 'v'),
          getVdiff(c.id, 'v', 'w'),
          getVdiff(c.id, 'w', 'u')
        );
        empty.componentPowers[c.id] = 0;
        continue;
      }
      const vuv = getVdiff(c.id, 'u', 'v');
      const vvw = getVdiff(c.id, 'v', 'w');
      const vwu = getVdiff(c.id, 'w', 'u');
      const maxV = Math.max(vuv, vvw, vwu);
      const minV = Math.min(vuv, vvw, vwu);
      const p = Math.max(100, c.properties.ratedPower ?? 1500);
      const vRated = Math.max(24, c.properties.ratedVoltage ?? 380);
      const lockFactor = c.properties.lockedRotor ? 0.28 : 1;
      const rPhase = ((vRated * vRated) / p) * lockFactor;
      const iAvg = maxV / (Math.sqrt(3) * rPhase);
      empty.componentVoltageDrops[c.id] = maxV;
      if (maxV >= vRated * 0.45 && minV >= maxV * 0.78) {
        empty.motor3pStates[c.id] = 'running';
        empty.componentCurrents[c.id] = iAvg;
        empty.componentPowers[c.id] = (maxV * maxV) / rPhase;
      } else if (maxV >= vRated * 0.3) {
        empty.motor3pStates[c.id] = 'phase_loss';
        empty.componentCurrents[c.id] = iAvg * 0.6;
        empty.componentPowers[c.id] = ((maxV * maxV) / rPhase) * 0.4;
      } else {
        empty.motor3pStates[c.id] = 'off';
        empty.componentCurrents[c.id] = 0;
        empty.componentPowers[c.id] = 0;
      }
    } else if (c.type === 'transformer') {
      const vPri = getVdiff(c.id, 'p1', 'p2');
      const vSec = cAbs(transformerVsec[c.id] ?? { re: 0, im: 0 });
      empty.componentVoltageDrops[c.id] = vPri;
      empty.transformerSecVoltages[c.id] = vSec;
      empty.componentCurrents[c.id] = cAbs(pass.vsCurrents[c.id]?.sec ?? { re: 0, im: 0 });
      empty.componentPowers[c.id] = empty.componentCurrents[c.id] * vSec;
    } else if (c.type === 'inductor') {
      const lH = Math.max(1e-6, (c.properties.inductance ?? 100) * 1e-3);
      const xl = omega * lH;
      const v = getVdiff(c.id, 'p1', 'p2');
      empty.reactances[c.id] = xl;
      empty.componentVoltageDrops[c.id] = v;
      empty.componentCurrents[c.id] = v / Math.hypot(0.5, xl);
    } else if (c.type === 'fuse') {
      const on = !c.properties.blown && !c.properties.burned;
      const i = on ? getVdiff(c.id, 'p1', 'p2') / R_CONTACT_ON : 0;
      empty.componentCurrents[c.id] = i;
      empty.componentVoltageDrops[c.id] = getVdiff(c.id, 'p1', 'p2');
      const rating = Math.max(0.1, c.properties.tripCurrent ?? 1);
      if (on && i > rating * 1.15) {
        empty.blownFuseIds.push(c.id);
      }
    } else if (c.type === 'rccb') {
      const on = Boolean(c.properties.closed) && !c.properties.tripped;
      const iL = on ? getVdiff(c.id, 'l_in', 'l_out') / R_CONTACT_ON : 0;
      const iN = on ? getVdiff(c.id, 'n_in', 'n_out') / R_CONTACT_ON : 0;
      const i = Math.max(iL, iN);
      empty.componentCurrents[c.id] = i;
      empty.componentVoltageDrops[c.id] = getVdiff(c.id, 'l_in', 'l_out');
      const tripI = Math.max(1, c.properties.tripCurrent ?? 25);
      const leak = c.properties.simulatedLeakageMa ?? 0;
      const leakMax = c.properties.leakageThresholdMa ?? 30;
      if (on && (i > tripI * 1.1 || leak >= leakMax)) {
        empty.trippedCbIds.push(c.id);
      }
    } else if (c.type === 'overload_relay') {
      const i = getVdiff(c.id, 'l_in', 'l_out') / R_CONTACT_ON;
      empty.componentCurrents[c.id] = i;
      empty.componentVoltageDrops[c.id] = getVdiff(c.id, 'l_in', 'l_out');
    } else if (c.type === 'ssr') {
      const isOn = Boolean(energized[c.id]);
      const i = isOn ? getVdiff(c.id, 'ac1', 'ac2') / 0.15 : 0;
      empty.componentCurrents[c.id] = i;
      empty.componentVoltageDrops[c.id] = getVdiff(c.id, 'ac1', 'ac2');
    } else if (c.type === 'timer_relay') {
      const contactClosed = Boolean(timerActiveIds[c.id]);
      const i = contactClosed ? getVdiff(c.id, 'com', 'no') / R_CONTACT_ON : 0;
      empty.componentCurrents[c.id] = i;
      empty.componentVoltageDrops[c.id] = getVdiff(c.id, 'com', 'no');
      if ((c.properties.coilVoltage ?? 24) >= 110) {
        empty.acCoilEnergized[c.id] = Boolean(energized[c.id]);
      }
    } else if (c.type === 'triac') {
      const on = Boolean(triacGateActiveIds[c.id]) || Boolean(c.properties.closed);
      const i = on ? getVdiff(c.id, 'mt1', 'mt2') / 0.4 : 0;
      empty.componentCurrents[c.id] = i;
      empty.componentVoltageDrops[c.id] = getVdiff(c.id, 'mt1', 'mt2');
    } else if (c.type === 'bridge_rectifier') {
      const vAcIn = getVdiff(c.id, 'ac1', 'ac2');
      empty.bridgeAcVoltages[c.id] = vAcIn;
      empty.componentVoltageDrops[c.id] = vAcIn;
      empty.componentCurrents[c.id] = vAcIn / 680;
    } else if (c.type === 'ac_capacitor') {
      const cF = Math.max(1e-9, (c.properties.capacitance ?? 20) * 1e-6);
      const xc = 1 / (omega * cF);
      const v = getVdiff(c.id, 'p1', 'p2');
      empty.reactances[c.id] = xc;
      empty.componentVoltageDrops[c.id] = v;
      empty.componentCurrents[c.id] = v / Math.max(0.1, xc);
    }
  }

  // Mark AC wires accurately based on node phasors & adjacent active AC components
  for (const w of wires) {
    if (w.burned) continue;
    const kFrom = getPinKey(w.from.componentId, w.from.pin);
    const nFrom = activeGraph.pinToNode[kFrom];
    const fromComp = components.find((c) => c.id === w.from.componentId);
    const toComp = components.find((c) => c.id === w.to.componentId);
    const checkAcEnd = (comp: CircuitComponent | undefined, pin: string) =>
      Boolean(
        comp &&
          (comp.type.startsWith('ac_') ||
            comp.type.startsWith('cb_') ||
            comp.type.startsWith('motor_') ||
            comp.type === 'transformer' ||
            comp.type === 'rccb' ||
            comp.type === 'fuse' ||
            (comp.type === 'overload_relay' && ['l_in', 'l_out'].includes(pin)) ||
            (comp.type === 'ssr' && ['ac1', 'ac2'].includes(pin)) ||
            (comp.type === 'timer_relay' && ['com', 'no'].includes(pin)) ||
            (comp.type === 'triac' && ['mt1', 'mt2'].includes(pin)) ||
            (comp.type === 'bridge_rectifier' && ['ac1', 'ac2'].includes(pin)) ||
            (comp.type === 'relay' && ['com', 'no', 'nc'].includes(pin)) ||
            comp.type === 'float_switch' ||
            (comp.type === 'contactor' && !['a1', 'a2'].includes(pin)))
      );
    const isAcEndpoint = checkAcEnd(fromComp, w.from.pin) || checkAcEnd(toComp, w.to.pin);

    if (isAcEndpoint) {
      empty.wireIsAc[w.id] = true;
      if (resistiveWireIds.has(w.id)) {
        const rWire = computeWireResistanceOhm(w.lengthM, w.gaugeMm2);
        const kTo = getPinKey(w.to.componentId, w.to.pin);
        const phFrom = empty.pinPhasors[kFrom] ?? { re: 0, im: 0 };
        const phTo = empty.pinPhasors[kTo] ?? { re: 0, im: 0 };
        const vDrop = cAbs(cSub(phFrom, phTo));
        const iWire = rWire > 0 ? vDrop / rWire : 0;
        const pLoss = iWire * iWire * rWire;
        empty.wireResistances[w.id] = rWire;
        empty.wireVoltageDrops[w.id] = Math.round(vDrop * 100) / 100;
        empty.wirePowerLosses[w.id] = Math.round(pLoss * 100) / 100;
        empty.wireCurrents[w.id] = iWire > 0.005 ? iWire : 0;
      } else {
        const iApprox = Math.max(
          empty.componentCurrents[w.from.componentId] ?? 0,
          empty.componentCurrents[w.to.componentId] ?? 0
        );
        // Only show flowing current when voltage is actually energized or a closed loop is active
        const hasFlow =
          iApprox > 0.005 &&
          (acActiveNodes.has(nFrom) ||
            fromComp?.type === 'ac_source_1p' ||
            fromComp?.type === 'ac_source_3p' ||
            toComp?.type === 'ac_source_1p' ||
            toComp?.type === 'ac_source_3p');
        empty.wireCurrents[w.id] = hasFlow ? iApprox : 0;
      }
    }
  }

  return empty;
}

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeActualMotorRpm,
  computeMotorSpecs,
  evaluateComponentThermal,
  evaluateWireThermal,
  getWireAmpacity,
} from './physics';
import {
  buildSvgPathWithBridges,
  computeSmartSnap,
  findSegmentCrossings,
  moveOrthogonalSegment,
} from '../utils/wireGeometry';
import { buildCircuitGraph } from './graph';
import type { CircuitComponent, Wire } from './types';

describe('physics: motor specs & voltage-dependent RPM', () => {
  it('computes ~2800 RPM and ~0.55–0.65 mm² copper winding for 750W 220V 1P 2-pole motor', () => {
    const specs = computeMotorSpecs('motor_1p', 750, 220, 2, 50);
    assert.equal(specs.syncRpm, 3000);
    assert.ok(specs.ratedRpm >= 2780 && specs.ratedRpm <= 2840, `ratedRpm=${specs.ratedRpm}`);
    assert.ok(
      specs.coilWireGaugeMm2 >= 0.55 && specs.coilWireGaugeMm2 <= 0.68,
      `coilWireGaugeMm2=${specs.coilWireGaugeMm2}`
    );
  });

  it('computes higher copper gauge for 2000W 1P motor and ~1440 RPM for 4-pole 50Hz motor', () => {
    const m750 = computeMotorSpecs('motor_1p', 750, 220, 2, 50);
    const m2000 = computeMotorSpecs('motor_1p', 2000, 220, 2, 50);
    assert.ok(m2000.coilWireGaugeMm2 > m750.coilWireGaugeMm2);

    const m4p = computeMotorSpecs('motor_3p', 1500, 380, 4, 50);
    assert.ok(m4p.ratedRpm >= 1420 && m4p.ratedRpm <= 1460, `m4p.ratedRpm=${m4p.ratedRpm}`);
  });

  it('scales motor RPM with applied voltage and stops on locked rotor or burnout', () => {
    const nominal = computeActualMotorRpm(2800, 220, 220);
    const low = computeActualMotorRpm(2800, 150, 220);
    const high = computeActualMotorRpm(2800, 270, 220);
    assert.equal(nominal, 2800);
    assert.ok(low < nominal && low > 1500);
    assert.ok(high > nominal);
    assert.equal(computeActualMotorRpm(2800, 220, 220, false, true, false), 0);
    assert.equal(computeActualMotorRpm(2800, 220, 220, false, false, true), 0);
  });
});

describe('physics: wire ampacity & thermal states', () => {
  it('classifies normal, warm (80%-100%), overheated (>120%), and burned wires accurately', () => {
    assert.equal(getWireAmpacity(1.5), 14.0);
    assert.equal(evaluateWireThermal(2, 1.5).thermalState, 'normal');
    assert.equal(evaluateWireThermal(12, 1.5).thermalState, 'warm'); // ~85.7%
    assert.equal(evaluateWireThermal(18, 1.5).thermalState, 'overheated'); // ~128%
    assert.equal(evaluateWireThermal(0, 1.5, true).thermalState, 'burned');
  });

  it('detects resistor overpower burnout and locked motor overheat with Vietnamese reasons', () => {
    const r: CircuitComponent = {
      id: 'r1',
      type: 'resistor',
      x: 0,
      y: 0,
      rotation: 0,
      properties: { resistance: 10, ratedPower: 0.25 },
    };
    const resEval = evaluateComponentThermal(r, 1.2, 3.4, 0.34);
    assert.equal(resEval.thermalState, 'overheated');
    assert.ok(resEval.burnReason?.includes('1.20W'));
    assert.ok(resEval.burnReason?.includes('0.25W'));

    const m: CircuitComponent = {
      id: 'm1',
      type: 'motor_1p',
      x: 0,
      y: 0,
      rotation: 0,
      properties: { ratedPower: 750, ratedVoltage: 220, poles: 2, lockedRotor: true },
    };
    const mEval = evaluateComponentThermal(m, 900, 220, 12);
    assert.equal(mEval.thermalState, 'overheated');
    assert.ok(mEval.burnReason?.includes('Kẹt rotor'));
  });
});

describe('wireGeometry & graph: bridges, junctions, segment drag, and smart snap', () => {
  it('creates a jump bridge when wires cross without junction, and omits it when junction exists', () => {
    const wires = [
      { id: 'w1', points: [{ x: 0, y: 100 }, { x: 200, y: 100 }] },
      { id: 'w2', points: [{ x: 100, y: 0 }, { x: 100, y: 200 }] },
    ];
    const noJunction = findSegmentCrossings(wires, []);
    assert.equal(noJunction.bridgesByWireId.w2?.length, 1);
    assert.equal(noJunction.bridgesByWireId.w2[0].x, 100);
    assert.equal(noJunction.bridgesByWireId.w2[0].y, 100);

    const path = buildSvgPathWithBridges(wires[1].points, noJunction.bridgesByWireId.w2);
    assert.ok(path.includes(' A 6 6 '));

    const withJunction = findSegmentCrossings(wires, [
      { id: 'j1', x: 100, y: 100, wireIds: ['w1', 'w2'] },
    ]);
    assert.equal(withJunction.bridgesByWireId.w2, undefined);
  });

  it('excludes burned wires and unions wires connected by a junction in buildCircuitGraph', () => {
    const comps: CircuitComponent[] = [
      { id: 'b1', type: 'battery_9v', x: 0, y: 0, rotation: 0, properties: { voltage: 9 } },
      { id: 'r1', type: 'resistor', x: 100, y: 0, rotation: 0, properties: { resistance: 100 } },
      { id: 'r2', type: 'resistor', x: 100, y: 100, rotation: 0, properties: { resistance: 100 } },
    ];
    const wires: Wire[] = [
      { id: 'w1', from: { componentId: 'b1', pin: 'pos' }, to: { componentId: 'r1', pin: 'p1' }, color: '#ef4444' },
      { id: 'w2', from: { componentId: 'r1', pin: 'p2' }, to: { componentId: 'r2', pin: 'p1' }, color: '#334155', burned: true },
      { id: 'w3', from: { componentId: 'b1', pin: 'neg' }, to: { componentId: 'r2', pin: 'p2' }, color: '#111827' },
    ];
    const gBurned = buildCircuitGraph(comps, wires, []);
    assert.notEqual(gBurned.pinToNode['r1:p2'], gBurned.pinToNode['r2:p1']);

    const wActive: Wire[] = [
      wires[0],
      { ...wires[1], burned: false },
      wires[2],
    ];
    const gJunction = buildCircuitGraph(comps, wActive, [
      { id: 'j1', x: 50, y: 50, wireIds: ['w1', 'w3'] },
    ]);
    assert.equal(gJunction.pinToNode['b1:pos'], gJunction.pinToNode['b1:neg']);
  });

  it('shifts horizontal segment vertically and emits smart alignment guides', () => {
    const pts = [
      { x: 0, y: 0 },
      { x: 0, y: 50 },
      { x: 100, y: 50 },
      { x: 100, y: 100 },
    ];
    const moved = moveOrthogonalSegment(pts, 1, 50, 80, 10);
    assert.deepEqual(moved, [
      { x: 0, y: 80 },
      { x: 100, y: 80 },
    ]);

    const snap = computeSmartSnap({ x: 103, y: 48 }, [{ x: 100, y: 200 }, { x: 20, y: 50 }], 10, 10);
    assert.deepEqual(snap.point, { x: 100, y: 50 });
    assert.equal(snap.guides.length, 2);
  });
});

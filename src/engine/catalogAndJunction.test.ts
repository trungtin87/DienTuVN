import assert from 'node:assert/strict';
import test from 'node:test';
import { COMPONENT_DEFS, COMPONENT_PALETTE_ORDER, searchComponents } from './componentMeta';
import { buildCircuitGraph } from './graph';
import { solveCircuit } from './solver';
import type { CircuitComponent, Wire } from './types';
import { projectPointToPolyline, splitPolylineWaypoints } from '../utils/wireGeometry';

test('Every component in PALETTE_GROUPS has a valid definition and non-empty pins', () => {
  for (const type of COMPONENT_PALETTE_ORDER) {
    const def = COMPONENT_DEFS[type];
    assert.ok(def, `Missing definition for ${type}`);
    assert.ok(def.pins.length > 0, `${type} must have at least one pin`);
  }
});

test('Quick Finder finds kept catalog components cleanly without CSV noise', () => {
  assert.equal(searchComponents('lcd')[0]?.type, 'lcd_16x2');
  assert.ok(searchComponents('neopixel ring 12').some((d) => d.type === 'neopixel_ring_12'));
  assert.ok(searchComponents('neopixel strip 8').some((d) => d.type === 'neopixel_strip_8'));
  assert.ok(searchComponents('arduino uno').some((d) => d.type === 'arduino_uno'));
  assert.ok(searchComponents('tmp36').some((d) => d.type === 'tmp36'));
  assert.ok(searchComponents('pir').some((d) => d.type === 'pir_sensor'));
  assert.ok(searchComponents('do am dat').some((d) => d.type === 'soil_moisture_sensor'));
  assert.ok(searchComponents('oscilloscope').some((d) => d.type === 'oscilloscope'));
  assert.ok(searchComponents('mosfet p').some((d) => d.type === 'mosfet_p'));
  assert.ok(searchComponents('3.3v').some((d) => d.type === 'reg_3v3'));
});

test('projectPointToPolyline snaps cleanly onto orthogonal wire segments and splits waypoints', () => {
  const poly = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 80 },
  ];
  const proj = projectPointToPolyline({ x: 52, y: 6 }, poly, 10);
  assert.ok(proj);
  assert.deepEqual(proj.point, { x: 50, y: 0 });
  assert.equal(proj.segmentIndex, 0);

  const split = splitPolylineWaypoints(poly, proj.segmentIndex, proj.point);
  assert.deepEqual(split.before, []);
  assert.deepEqual(split.after, [{ x: 100, y: 0 }]);
});

test('wire_junction merges three branches into one electrical node and satisfies Ohm law', () => {
  const components: CircuitComponent[] = [
    { id: 'bat_1', type: 'battery_9v', x: 0, y: 0, rotation: 0, properties: { voltage: 9 } },
    { id: 'jnc_1', type: 'wire_junction', x: 100, y: 0, rotation: 0, properties: { label: 'J' } },
    { id: 'r1', type: 'resistor', x: 200, y: -40, rotation: 0, properties: { resistance: 900 } },
    { id: 'r2', type: 'resistor', x: 200, y: 40, rotation: 0, properties: { resistance: 900 } },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'jnc_1', pin: 'p' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'jnc_1', pin: 'p' }, to: { componentId: 'r1', pin: 'p1' }, color: '#ef4444' },
    { id: 'w3', from: { componentId: 'jnc_1', pin: 'p' }, to: { componentId: 'r2', pin: 'p1' }, color: '#ef4444' },
    { id: 'w4', from: { componentId: 'r1', pin: 'p2' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
    { id: 'w5', from: { componentId: 'r2', pin: 'p2' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
  ];

  const graph = buildCircuitGraph(components, wires);
  assert.equal(graph.pinToNode['bat_1:pos'], graph.pinToNode['jnc_1:p']);
  assert.equal(graph.pinToNode['r1:p1'], graph.pinToNode['r2:p1']);

  const res = solveCircuit(components, wires);
  assert.ok(Math.abs(res.components.r1.current - 0.01) < 1e-4);
  assert.ok(Math.abs(res.components.r2.current - 0.01) < 1e-4);
  assert.ok(Math.abs(res.totalCurrent - 0.02) < 1e-3);
});

test('Kept catalog sensors (TMP36, PIR, Soil Moisture), reg_3v3, mosfet_p, and breadboard_large simulate real physics', () => {
  const components: CircuitComponent[] = [
    { id: 'bat_1', type: 'battery_9v', x: 0, y: 0, rotation: 0, properties: { voltage: 9 } },
    { id: 'reg_1', type: 'reg_3v3', x: 100, y: 0, rotation: 0, properties: {} },
    { id: 'r_load', type: 'resistor', x: 220, y: 0, rotation: 0, properties: { resistance: 330 } },
    { id: 'tmp_1', type: 'tmp36', x: 0, y: 120, rotation: 0, properties: { temperatureC: 25 } },
    { id: 'pir_1', type: 'pir_sensor', x: 120, y: 120, rotation: 0, properties: { motionDetected: true } },
    { id: 'soil_1', type: 'soil_moisture_sensor', x: 240, y: 120, rotation: 0, properties: { soilMoisture: 50 } },
    { id: 'bb_l', type: 'breadboard_large', x: 0, y: 260, rotation: 0, properties: {} },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'reg_1', pin: 'in' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'reg_1', pin: 'gnd' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
    { id: 'w3', from: { componentId: 'reg_1', pin: 'out' }, to: { componentId: 'r_load', pin: 'p1' }, color: '#0284c7' },
    { id: 'w4', from: { componentId: 'r_load', pin: 'p2' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
    { id: 'w5', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'tmp_1', pin: 'vcc' }, color: '#ef4444' },
    { id: 'w6', from: { componentId: 'tmp_1', pin: 'gnd' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
    { id: 'w7', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'pir_1', pin: 'vcc' }, color: '#ef4444' },
    { id: 'w8', from: { componentId: 'pir_1', pin: 'gnd' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
    { id: 'w9', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'soil_1', pin: 'vcc' }, color: '#ef4444' },
    { id: 'w10', from: { componentId: 'soil_1', pin: 'gnd' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
  ];
  const res = solveCircuit(components, wires);
  assert.ok(Math.abs((res.components.reg_1.pinVoltages.out ?? 0) - 3.3) < 0.15);
  assert.ok(Math.abs((res.components.tmp_1.pinVoltages.vout ?? 0) - 0.75) < 0.1);
  assert.ok(Math.abs((res.components.pir_1.pinVoltages.sig ?? 0) - 3.3) < 0.15);
  assert.ok(Math.abs((res.components.soil_1.pinVoltages.sig ?? 0) - 2.7) < 0.15);

  const graph = buildCircuitGraph(components, wires);
  assert.equal(graph.pinToNode['bb_l:tp_0'], graph.pinToNode['bb_l:tp_15']);
  assert.equal(graph.pinToNode['bb_l:a1'], graph.pinToNode['bb_l:e1']);
});

test('mosfet_p conducts when gate is pulled below source by at least |Vgs(th)|', () => {
  const build = (gateToGnd: boolean) => {
    const components: CircuitComponent[] = [
      { id: 'bat', type: 'battery_9v', x: 0, y: 0, rotation: 0, properties: { voltage: 9 } },
      { id: 'mp', type: 'mosfet_p', x: 100, y: 0, rotation: 0, properties: { vgsThreshold: 2.5 } },
      { id: 'r', type: 'resistor', x: 200, y: 0, rotation: 0, properties: { resistance: 90 } },
    ];
    const wires: Wire[] = [
      { id: 'w1', from: { componentId: 'bat', pin: 'pos' }, to: { componentId: 'mp', pin: 's' }, color: '#ef4444' },
      { id: 'w2', from: { componentId: 'mp', pin: 'd' }, to: { componentId: 'r', pin: 'p1' }, color: '#ef4444' },
      { id: 'w3', from: { componentId: 'r', pin: 'p2' }, to: { componentId: 'bat', pin: 'neg' }, color: '#334155' },
      {
        id: 'w4',
        from: { componentId: 'mp', pin: 'g' },
        to: { componentId: 'bat', pin: gateToGnd ? 'neg' : 'pos' },
        color: '#0284c7',
      },
    ];
    return solveCircuit(components, wires);
  };

  const onRes = build(true);
  assert.equal(onRes.components.mp.status, 'on');
  assert.ok(onRes.components.r.current > 0.09);

  const offRes = build(false);
  assert.equal(offRes.components.mp.status, 'cutoff');
  assert.ok(offRes.components.r.current < 1e-4);
});

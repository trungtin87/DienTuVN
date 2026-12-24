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

test('Quick Finder finds newly added catalog components including NeoPixel, Everyday Objects, Microcontrollers, Logic ICs', () => {
  assert.ok(searchComponents('neopixel ring 24').some((d) => d.type === 'neopixel_ring_24'));
  assert.ok(searchComponents('neopixel strip 20').some((d) => d.type === 'neopixel_strip_20'));
  assert.ok(searchComponents('khoai tay').some((d) => d.type === 'potato_battery'));
  assert.ok(searchComponents('arduino uno').some((d) => d.type === 'arduino_uno'));
  assert.ok(searchComponents('micro:bit').some((d) => d.type === 'microbit'));
  assert.ok(searchComponents('74hc595').some((d) => d.type === 'ic_74595'));
  assert.ok(searchComponents('cd4017').some((d) => d.type === 'ic_cd4017'));
  assert.ok(searchComponents('l293d').some((d) => d.type === 'l293d'));
  assert.ok(searchComponents('tmp36').some((d) => d.type === 'tmp36'));
  assert.ok(searchComponents('oscilloscope').some((d) => d.type === 'oscilloscope'));
  assert.ok(searchComponents('usb').some((d) => d.type === 'usb_a'));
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

test('Everyday objects and new breadboards simulate accurately', () => {
  const components: CircuitComponent[] = [
    { id: 'bat_1', type: 'battery_1v5', x: 0, y: 0, rotation: 0, properties: { voltage: 1.5 } },
    { id: 'clip', type: 'paperclip', x: 100, y: 0, rotation: 0, properties: { resistance: 0.05 } },
    { id: 'bulb', type: 'light_bulb', x: 200, y: 0, rotation: 0, properties: { resistance: 15 } },
    { id: 'bb_l', type: 'breadboard_large', x: 0, y: 200, rotation: 0, properties: {} },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'clip', pin: 'p1' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'clip', pin: 'p2' }, to: { componentId: 'bulb', pin: 'p1' }, color: '#ef4444' },
    { id: 'w3', from: { componentId: 'bulb', pin: 'p2' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
  ];
  const res = solveCircuit(components, wires);
  assert.ok(res.components.bulb.current > 0.09 && res.components.bulb.current < 0.11);

  const graph = buildCircuitGraph(components, wires);
  assert.equal(graph.pinToNode['bb_l:tp_0'], graph.pinToNode['bb_l:tp_15']);
  assert.equal(graph.pinToNode['bb_l:a1'], graph.pinToNode['bb_l:e1']);
});

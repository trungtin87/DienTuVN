import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCircuitGraph } from './graph';
import type { CircuitComponent, Wire } from './types';

test('merges connected pins across multi-hop wires into one node', () => {
  const components: CircuitComponent[] = [
    { id: 'bat_1', type: 'battery_9v', x: 0, y: 0, rotation: 0, properties: { voltage: 9 } },
    { id: 'res_1', type: 'resistor', x: 100, y: 0, rotation: 0, properties: { resistance: 330 } },
    { id: 'led_1', type: 'led', x: 200, y: 0, rotation: 0, properties: { color: 'red', forwardVoltage: 2.0 } },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'res_1', pin: 'p1' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'res_1', pin: 'p2' }, to: { componentId: 'led_1', pin: 'anode' }, color: '#ef4444' },
    { id: 'w3', from: { componentId: 'led_1', pin: 'cathode' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
  ];

  const graph = buildCircuitGraph(components, wires);
  assert.equal(graph.nodeCount, 3);
  assert.equal(graph.pinToNode['bat_1:pos'], graph.pinToNode['res_1:p1']);
  assert.equal(graph.pinToNode['res_1:p2'], graph.pinToNode['led_1:anode']);
  assert.equal(graph.pinToNode['led_1:cathode'], graph.pinToNode['bat_1:neg']);
  assert.equal(graph.groundNode, graph.pinToNode['bat_1:neg']);
});

test('keeps disconnected components in separate nodes', () => {
  const components: CircuitComponent[] = [
    { id: 'r1', type: 'resistor', x: 0, y: 0, rotation: 0, properties: { resistance: 100 } },
    { id: 'r2', type: 'resistor', x: 100, y: 100, rotation: 0, properties: { resistance: 200 } },
  ];
  const graph = buildCircuitGraph(components, []);
  assert.equal(graph.nodeCount, 4);
  assert.notEqual(graph.pinToNode['r1:p1'], graph.pinToNode['r2:p1']);
});

test('merges breadboard vertical 5-hole strips and horizontal power rails internally', () => {
  const components: CircuitComponent[] = [
    { id: 'bb_1', type: 'breadboard', x: 0, y: 0, rotation: 0, properties: {} },
  ];
  const graph = buildCircuitGraph(components, []);
  // Top power rails shorted horizontally
  assert.equal(graph.pinToNode['bb_1:tp_0'], graph.pinToNode['bb_1:tp_7']);
  assert.equal(graph.pinToNode['bb_1:tn_0'], graph.pinToNode['bb_1:tn_7']);
  assert.notEqual(graph.pinToNode['bb_1:tp_0'], graph.pinToNode['bb_1:tn_0']);
  // Upper bank 5-hole vertical strip connected (a1..e1), isolated from f1 and a2
  assert.equal(graph.pinToNode['bb_1:a1'], graph.pinToNode['bb_1:e1']);
  assert.notEqual(graph.pinToNode['bb_1:e1'], graph.pinToNode['bb_1:f1']);
  assert.notEqual(graph.pinToNode['bb_1:a1'], graph.pinToNode['bb_1:a2']);
  // Lower bank 5-hole vertical strip connected (f3..j3)
  assert.equal(graph.pinToNode['bb_1:f3'], graph.pinToNode['bb_1:j3']);
});

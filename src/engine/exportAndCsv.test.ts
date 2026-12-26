import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCircuitBom, formatBomCsv, formatBomMarkdown } from '../utils/exportCircuit';
import type { CircuitProject } from './types';

test('buildCircuitBom groups parts, excludes wire_junction from real part count, and formats CSV/Markdown cleanly', () => {
  const project: CircuitProject = {
    project_name: 'Mạch LED thử nghiệm',
    version: '1.0',
    components: [
      { id: 'bat_1', type: 'battery_9v', x: 0, y: 0, rotation: 0, properties: { voltage: 9 } },
      { id: 'res_1', type: 'resistor', x: 100, y: 0, rotation: 0, properties: { resistance: 330 } },
      { id: 'res_2', type: 'resistor', x: 200, y: 0, rotation: 0, properties: { resistance: 330 } },
      { id: 'res_3', type: 'resistor', x: 300, y: 0, rotation: 0, properties: { resistance: 1000 } },
      { id: 'uno_1', type: 'arduino_uno', x: 400, y: 0, rotation: 0, properties: { label: 'Uno R3' } },
      { id: 'jnc_1', type: 'wire_junction', x: 150, y: 0, rotation: 0, properties: {} },
    ],
    wires: [
      { id: 'w1', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'res_1', pin: 'p1' }, color: '#ef4444' },
      { id: 'w2', from: { componentId: 'res_1', pin: 'p2' }, to: { componentId: 'jnc_1', pin: 'p' }, color: '#ef4444' },
    ],
    junctions: [],
  };

  const report = buildCircuitBom(project);
  assert.equal(report.totalParts, 5);
  assert.equal(report.uniqueTypes, 4);
  assert.equal(report.totalWires, 2);
  assert.equal(report.junctionCount, 1);

  const r330 = report.items.find((i) => i.type === 'resistor' && i.spec === '330 Ω');
  assert.equal(r330?.quantity, 2);
  const uno = report.items.find((i) => i.type === 'arduino_uno');
  assert.equal(uno?.name, 'Arduino Uno R3');
  assert.equal(uno?.quantity, 1);

  const csv = formatBomCsv(report);
  assert.ok(csv.startsWith('\uFEFF'), 'CSV must start with UTF-8 BOM for Excel');
  assert.ok(csv.includes('330 Ω'));
  assert.ok(csv.includes('res_1 res_2'));

  const md = formatBomMarkdown(report);
  assert.ok(md.includes('Mạch LED thử nghiệm'));
  assert.ok(md.includes('`bat_1:pos` ↔ `res_1:p1`'));
});

import { computeExportBounds } from '../utils/exportCircuit';

test('computeExportBounds covers components, wires, PCB designators, and Illustrator text with padding', () => {
  const project: CircuitProject = {
    project_name: 'Bounds check',
    version: '1.0',
    components: [
      { id: 'bat_1', type: 'battery_9v', x: 100, y: 200, rotation: 0, properties: { voltage: 9, designator: 'BT1' } },
      { id: 'led_1', type: 'led', x: 400, y: 200, rotation: 0, properties: { color: 'red', designator: 'D1' } },
    ],
    wires: [
      {
        id: 'w1',
        from: { componentId: 'bat_1', pin: 'pos' },
        to: { componentId: 'led_1', pin: 'anode' },
        color: '#ef4444',
        waypoints: [{ x: 250, y: 80 }],
      },
    ],
    junctions: [],
    canvasTexts: [
      { id: 't1', x: 520, y: 310, text: 'Sơ đồ thử nghiệm', fontSize: 18, color: '#0f172a', rotation: 0 },
    ],
  };

  const bounds = computeExportBounds(project, 32, true);
  assert.ok(bounds.minX < 100 - 32, 'must include left edge of battery + padding');
  assert.ok(bounds.minY < 80 - 20, 'must include top wire waypoint + padding');
  assert.ok(bounds.minX + bounds.width > 520 + 80, 'must include Illustrator text width + padding');
  assert.ok(bounds.minY + bounds.height > 310, 'must include Illustrator text bottom + padding');
});


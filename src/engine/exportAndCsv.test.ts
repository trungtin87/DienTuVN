import assert from 'node:assert/strict';
import test from 'node:test';
import { COMPONENT_DEFS, searchComponents } from './componentMeta';
import { CSV_PALETTE_GROUPS } from './componentMetaCsv';
import { buildCircuitBom, formatBomCsv, formatBomMarkdown } from '../utils/exportCircuit';
import type { CircuitProject } from './types';

test('CSV catalog loads 1,000+ deduplicated parts with valid pin definitions and searchability', () => {
  const totalCsv = CSV_PALETTE_GROUPS.reduce((sum, g) => sum + g.items.length, 0);
  assert.ok(totalCsv >= 1000, `Expected >=1000 CSV parts, got ${totalCsv}`);
  for (const g of CSV_PALETTE_GROUPS) {
    for (const type of g.items) {
      const def = COMPONENT_DEFS[type];
      assert.ok(def, `Missing def for ${type}`);
      assert.ok(def.pins.length > 0, `${type} must have pins`);
    }
  }
  assert.ok(searchComponents('esp32 c3').some((d) => d.name.includes('ESP32-C3')));
  assert.ok(searchComponents('raspberry pi pico').some((d) => d.name.includes('Raspberry Pi Pico')));
  assert.ok(searchComponents('oled 128x64').some((d) => d.name.includes('OLED')));
  assert.ok(searchComponents('mq-135').some((d) => d.name.includes('MQ-135')));
});

test('buildCircuitBom groups parts, excludes wire_junction from real part count, and formats CSV/Markdown cleanly', () => {
  const project: CircuitProject = {
    project_name: 'Mạch LED thử nghiệm',
    version: '1.0',
    components: [
      { id: 'bat_1', type: 'battery_9v', x: 0, y: 0, rotation: 0, properties: { voltage: 9 } },
      { id: 'res_1', type: 'resistor', x: 100, y: 0, rotation: 0, properties: { resistance: 330 } },
      { id: 'res_2', type: 'resistor', x: 200, y: 0, rotation: 0, properties: { resistance: 330 } },
      { id: 'res_3', type: 'resistor', x: 300, y: 0, rotation: 0, properties: { resistance: 1000 } },
      { id: 'csv_1', type: 'csv_esp32_c3_devkitm_1', x: 400, y: 0, rotation: 0, properties: { label: 'ESP32-C3' } },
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
  const csvEsp32 = report.items.find((i) => i.type === 'csv_esp32_c3_devkitm_1');
  assert.equal(csvEsp32?.name, 'ESP32-C3-DevKitM-1');
  assert.equal(csvEsp32?.quantity, 1);

  const csv = formatBomCsv(report);
  assert.ok(csv.startsWith('\uFEFF'), 'CSV must start with UTF-8 BOM for Excel');
  assert.ok(csv.includes('330 Ω'));
  assert.ok(csv.includes('res_1 res_2'));

  const md = formatBomMarkdown(report);
  assert.ok(md.includes('Mạch LED thử nghiệm'));
  assert.ok(md.includes('`bat_1:pos` ↔ `res_1:p1`'));
});

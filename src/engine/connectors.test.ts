import assert from 'node:assert/strict';
import test from 'node:test';
import { getDesignatorPrefix } from '../utils/designator';
import {
  COMPONENT_DEFS,
  PALETTE_GROUPS,
  getPinWorldPosition,
  searchComponents,
} from './componentMeta';
import {
  getComponentFrameSize,
  getComponentPins,
} from './pinoutCatalog';
import { solveCircuit } from './solver';
import type { CircuitComponent, ComponentType, Wire } from './types';

const ALL_CONNECTOR_TYPES: ComponentType[] = [
  'jack_audio_35',
  'jack_dc_barrel',
  'usb_20',
  'usb_30',
  'usb_mini',
  'usb_micro',
  'usb_type_c',
  'lightning_port',
  'pin_header',
  'terminal_block',
  'rj11_jack',
  'rj45_jack',
  'ac_plug_1p',
  'ac_socket_1p',
  'ac_plug_3p',
  'ac_socket_3p',
];

test('Tat ca 16 cong ket noi & phich/o cam AC co dinh nghia, nhom palette va tien to PCB day du', () => {
  const group = PALETTE_GROUPS.find((g) => g.id === 'connectors');
  assert.ok(group, 'Phai co nhom palette connectors');
  assert.equal(group.items.length, 16);

  for (const type of ALL_CONNECTOR_TYPES) {
    const def = COMPONENT_DEFS[type];
    assert.ok(def, `Thieu COMPONENT_DEFS cho ${type}`);
    assert.equal(def.category, 'connectors');
    assert.ok(group.items.includes(type), `Thieu ${type} trong PALETTE_GROUPS.connectors`);
    assert.notEqual(getDesignatorPrefix(type), 'X', `Chua gan tien to PCB cho ${type}`);
  }
});

test('Khong trung ID va toa do chan tren ca 16 cong ket noi (compact & full) va header 2-24P / domino 2-12P', () => {
  for (const type of ALL_CONNECTOR_TYPES) {
    const def = COMPONENT_DEFS[type];
    for (const pinMode of ['compact', 'full'] as const) {
      const comp: CircuitComponent = {
        id: `test_${type}_${pinMode}`,
        type,
        x: 300,
        y: 250,
        rotation: 0,
        properties: { pinMode },
      };
      const pins = getComponentPins(comp, def.pins);
      const ids = new Set<string>();
      const coords = new Set<string>();
      for (const p of pins) {
        assert.ok(!ids.has(p.id), `Trung ID ${p.id} tren ${type} (${pinMode})`);
        ids.add(p.id);
        const key = `${p.x},${p.y}`;
        assert.ok(!coords.has(key), `Trung toa do (${key}) tren ${type} (${pinMode})`);
        coords.add(key);
        const wp = getPinWorldPosition(comp, p.id);
        assert.ok(wp, `Khong tinh duoc toa do the gioi cho ${type}:${p.id}`);
      }
    }
  }

  // Kiểm tra mọi số chân động của pin_header (2..24)
  for (let count = 2; count <= 24; count++) {
    const comp: CircuitComponent = {
      id: `cn_${count}`,
      type: 'pin_header',
      x: 200,
      y: 200,
      rotation: 0,
      properties: { pinCount: count, gender: count % 2 === 0 ? 'male' : 'female' },
    };
    const pins = getComponentPins(comp, COMPONENT_DEFS.pin_header.pins);
    assert.equal(pins.length, count, `pin_header phai co dung ${count} chan`);
    const ids = new Set(pins.map((p) => p.id));
    const coords = new Set(pins.map((p) => `${p.x},${p.y}`));
    assert.equal(ids.size, count);
    assert.equal(coords.size, count);
    const frame = getComponentFrameSize(comp, COMPONENT_DEFS.pin_header);
    assert.ok(frame.height >= 68 && frame.width >= 72);
  }

  // Kiểm tra mọi số cực động của terminal_block (2..12)
  for (let count = 2; count <= 12; count++) {
    const comp: CircuitComponent = {
      id: `tb_${count}`,
      type: 'terminal_block',
      x: 200,
      y: 200,
      rotation: 0,
      properties: { pinCount: count },
    };
    const pins = getComponentPins(comp, COMPONENT_DEFS.terminal_block.pins);
    assert.equal(pins.length, count, `terminal_block phai co dung ${count} cuc`);
    const ids = new Set(pins.map((p) => p.id));
    const coords = new Set(pins.map((p) => `${p.x},${p.y}`));
    assert.equal(ids.size, count);
    assert.equal(coords.size, count);
  }
});

test('Tim kiem Quick Finder tieng Viet khong dau thay duoc tat ca cong ket noi', () => {
  const cases: Array<[string, ComponentType]> = [
    ['jack 3.5', 'jack_audio_35'],
    ['usb 2.0', 'usb_20'],
    ['usb 3.0', 'usb_30'],
    ['mini usb', 'usb_mini'],
    ['micro usb', 'usb_micro'],
    ['type c', 'usb_type_c'],
    ['lightning', 'lightning_port'],
    ['rj11', 'rj11_jack'],
    ['rj45', 'rj45_jack'],
    ['header', 'pin_header'],
    ['domino', 'terminal_block'],
    ['phich cam', 'ac_plug_1p'],
    ['o cam', 'ac_socket_1p'],
    ['o cam 3 pha', 'ac_socket_3p'],
  ];
  for (const [query, expected] of cases) {
    const results = searchComponents(query);
    assert.ok(
      results.some((d) => d.type === expected),
      `Truy van "${query}" phai tim thay ${expected}`
    );
  }
});

test('Mo phong mach nguon USB Type-C du chan (noi chung noi bo vbus2/gnd2) va phich/o cam AC 1 pha khong NaN', () => {
  const components: CircuitComponent[] = [
    {
      id: 'ps1',
      type: 'power_supply',
      x: 100,
      y: 200,
      rotation: 0,
      properties: { voltage: 5 },
    },
    {
      id: 'usbc1',
      type: 'usb_type_c',
      x: 320,
      y: 200,
      rotation: 0,
      properties: { pinMode: 'full', gender: 'female' },
    },
    {
      id: 'r1',
      type: 'resistor',
      x: 520,
      y: 200,
      rotation: 0,
      properties: { resistance: 100 },
    },
    {
      id: 'ac1',
      type: 'ac_source_1p',
      x: 100,
      y: 440,
      rotation: 0,
      properties: { voltage: 220, frequency: 50 },
    },
    {
      id: 'xs1',
      type: 'ac_socket_1p',
      x: 320,
      y: 440,
      rotation: 0,
      properties: {},
    },
    {
      id: 'xp1',
      type: 'ac_plug_1p',
      x: 500,
      y: 440,
      rotation: 0,
      properties: {},
    },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'ps1', pin: 'pos' }, to: { componentId: 'usbc1', pin: 'vbus' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'ps1', pin: 'neg' }, to: { componentId: 'usbc1', pin: 'gnd' }, color: '#334155' },
    // Noi tai tu chan B4 VBUS2 -> R1 -> B1 GND2 de kiem tra alias noi bo cua USB Type-C
    { id: 'w3', from: { componentId: 'usbc1', pin: 'vbus2' }, to: { componentId: 'r1', pin: 'p1' }, color: '#ef4444' },
    { id: 'w4', from: { componentId: 'r1', pin: 'p2' }, to: { componentId: 'usbc1', pin: 'gnd2' }, color: '#334155' },
    // Mach AC qua o cam & phich cam 1 pha
    { id: 'w5', from: { componentId: 'ac1', pin: 'l' }, to: { componentId: 'xs1', pin: 'l' }, color: '#ef4444' },
    { id: 'w6', from: { componentId: 'ac1', pin: 'n' }, to: { componentId: 'xs1', pin: 'n' }, color: '#334155' },
    { id: 'w7', from: { componentId: 'xs1', pin: 'l' }, to: { componentId: 'xp1', pin: 'l' }, color: '#ef4444' },
    { id: 'w8', from: { componentId: 'xs1', pin: 'n' }, to: { componentId: 'xp1', pin: 'n' }, color: '#334155' },
  ];

  const sim = solveCircuit(components, wires);
  const usbcRes = sim.components.usbc1;
  const r1Res = sim.components.r1;
  const xs1Res = sim.components.xs1;
  const xp1Res = sim.components.xp1;

  assert.ok(usbcRes && r1Res && xs1Res && xp1Res);
  assert.equal(usbcRes.status, 'ok');
  assert.equal(xs1Res.status, 'ok');
  assert.equal(xp1Res.status, 'ok');
  assert.ok(Number.isFinite(r1Res.current) && Math.abs(Math.abs(r1Res.current) - 0.05) < 0.005);
  assert.ok(Math.abs((usbcRes.pinVoltages.vbus2 ?? 0) - 5) < 0.05);
  assert.ok(Number.isFinite(xp1Res.pinVoltages.l ?? NaN));
});

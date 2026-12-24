import test from 'node:test';
import assert from 'node:assert/strict';
import { searchComponents } from './componentMeta';
import { CIRCUIT_PRESETS } from './presets';
import { solveCircuit } from './solver';
import type { CircuitComponent, Wire } from './types';

test('AC 1-phase 220V lamp glows at rated power and marks wires as AC', () => {
  const components: CircuitComponent[] = [
    { id: 'ac1', type: 'ac_source_1p', x: 0, y: 0, rotation: 0, properties: { voltage: 220 } },
    { id: 'cb1', type: 'cb_1p', x: 100, y: 0, rotation: 0, properties: { closed: true, tripCurrent: 16 } },
    { id: 'lamp', type: 'ac_lamp', x: 200, y: 0, rotation: 0, properties: { ratedPower: 110 } },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'ac1', pin: 'l' }, to: { componentId: 'cb1', pin: 'l_in' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'ac1', pin: 'n' }, to: { componentId: 'cb1', pin: 'n_in' }, color: '#334155' },
    { id: 'w3', from: { componentId: 'cb1', pin: 'l_out' }, to: { componentId: 'lamp', pin: 'p1' }, color: '#ef4444' },
    { id: 'w4', from: { componentId: 'cb1', pin: 'n_out' }, to: { componentId: 'lamp', pin: 'p2' }, color: '#334155' },
  ];

  const res = solveCircuit(components, wires);
  assert.equal(res.ok, true);
  assert.equal(res.components.lamp.status, 'on');
  assert.ok(Math.abs(res.components.lamp.current - 0.5) < 0.05, `expected ~0.5A, got ${res.components.lamp.current}`);
  assert.equal(res.wires.w3.isAc, true);
  assert.equal(res.wires.w3.active, true);
  assert.equal(res.trippedCbIds.length, 0);
});

test('CB 1P auto-trips when AC output is short-circuited', () => {
  const components: CircuitComponent[] = [
    { id: 'ac1', type: 'ac_source_1p', x: 0, y: 0, rotation: 0, properties: { voltage: 220 } },
    { id: 'cb1', type: 'cb_1p', x: 100, y: 0, rotation: 0, properties: { closed: true, tripCurrent: 16 } },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'ac1', pin: 'l' }, to: { componentId: 'cb1', pin: 'l_in' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'ac1', pin: 'n' }, to: { componentId: 'cb1', pin: 'n_in' }, color: '#334155' },
    { id: 'w3', from: { componentId: 'cb1', pin: 'l_out' }, to: { componentId: 'cb1', pin: 'n_out' }, color: '#ef4444' },
  ];

  const res = solveCircuit(components, wires);
  assert.ok(res.trippedCbIds.includes('cb1'));
  assert.equal(res.components.cb1.status, 'tripped');
  assert.ok(res.warnings.some((w) => w.code === 'cb_tripped'));
});

test('3-phase contactor preset runs motor cleanly and detects phase loss when one wire drops', () => {
  const preset = CIRCUIT_PRESETS.find((p) => p.id === 'contactor_motor_3p');
  assert.ok(preset, 'contactor_motor_3p preset must exist');

  const fullRes = solveCircuit(preset.project.components, preset.project.wires);
  assert.equal(fullRes.components.km_1.coilEnergized, true);
  assert.equal(fullRes.components.m3p_1.status, 'running');
  assert.equal(fullRes.trippedCbIds.length, 0);

  // Disconnect L3 to simulate phase loss
  const twoPhaseWires = preset.project.wires.filter((w) => w.id !== 'w12');
  const lossRes = solveCircuit(preset.project.components, twoPhaseWires);
  assert.equal(lossRes.components.m3p_1.status, 'phase_loss');
  assert.ok(lossRes.warnings.some((w) => w.code === 'phase_loss'));
});

test('MCU + Relay preset energizes AC 220V lamp when D2 is HIGH and turns off when LOW', () => {
  const preset = CIRCUIT_PRESETS.find((p) => p.id === 'mcu_relay_ac_lamp');
  assert.ok(preset, 'mcu_relay_ac_lamp preset must exist');

  const onRes = solveCircuit(preset.project.components, preset.project.wires, {
    dt: 0.05,
    transient: {
      capacitorVoltages: {},
      mcuStates: {
        mcu_1: { digitalOut: { d2: true, d3: false, d4: false, d5: false }, lcdLines: ['Mach Ky AC 220V', 'Den AC: BAT'] },
      },
    },
  });
  assert.equal(onRes.components.ry_1.coilEnergized, true);
  assert.equal(onRes.components.lamp_1.status, 'on');
  assert.equal(onRes.components.lcd_1.lcdLines?.[1], 'Den AC: BAT');

  const offRes = solveCircuit(preset.project.components, preset.project.wires, {
    dt: 0.05,
    transient: {
      capacitorVoltages: {},
      mcuStates: {
        mcu_1: { digitalOut: { d2: false, d3: false, d4: false, d5: false }, lcdLines: ['Mach Ky AC 220V', 'Den AC: TAT'] },
      },
    },
  });
  assert.equal(offRes.components.ry_1.coilEnergized, false);
  assert.equal(offRes.components.lamp_1.status, 'off');
});

test('Transformer steps 220V AC down to ~12V AC and Inductor/AC Cap compute reactances', () => {
  const components: CircuitComponent[] = [
    { id: 'ac1', type: 'ac_source_1p', x: 0, y: 0, rotation: 0, properties: { voltage: 220 } },
    { id: 'tr1', type: 'transformer', x: 100, y: 0, rotation: 0, properties: { voltage: 220, secondaryVoltage: 12 } },
    { id: 'l1', type: 'inductor', x: 200, y: 0, rotation: 0, properties: { inductance: 100 } },
    { id: 'c1', type: 'ac_capacitor', x: 300, y: 0, rotation: 0, properties: { capacitance: 20 } },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'ac1', pin: 'l' }, to: { componentId: 'tr1', pin: 'p1' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'ac1', pin: 'n' }, to: { componentId: 'tr1', pin: 'p2' }, color: '#334155' },
    { id: 'w3', from: { componentId: 'tr1', pin: 's1' }, to: { componentId: 'l1', pin: 'p1' }, color: '#f97316' },
    { id: 'w4', from: { componentId: 'l1', pin: 'p2' }, to: { componentId: 'c1', pin: 'p1' }, color: '#0284c7' },
    { id: 'w5', from: { componentId: 'c1', pin: 'p2' }, to: { componentId: 'tr1', pin: 's2' }, color: '#334155' },
  ];

  const res = solveCircuit(components, wires);
  assert.ok(Math.abs((res.components.tr1.secondaryVoltage ?? 0) - 12) < 0.8);
  assert.ok((res.components.l1.reactance ?? 0) > 30); // 2*pi*50*0.1 ~= 31.4 Ohms
  assert.ok((res.components.c1.reactance ?? 0) > 150); // 1/(2*pi*50*20e-6) ~= 159.1 Ohms
});

test('RGB LED and 7-segment display light active channels in common cathode mode', () => {
  const components: CircuitComponent[] = [
    { id: 'bat', type: 'battery_9v', x: 0, y: 0, rotation: 0, properties: { voltage: 5 } },
    { id: 'r1', type: 'resistor', x: 60, y: 0, rotation: 0, properties: { resistance: 220 } },
    { id: 'r2', type: 'resistor', x: 60, y: 80, rotation: 0, properties: { resistance: 220 } },
    { id: 'rgb', type: 'led_rgb', x: 120, y: 0, rotation: 0, properties: { commonType: 'cathode' } },
    { id: 'seg', type: 'led_7seg', x: 240, y: 0, rotation: 0, properties: { commonType: 'cathode' } },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'bat', pin: 'pos' }, to: { componentId: 'r1', pin: 'p1' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'r1', pin: 'p2' }, to: { componentId: 'rgb', pin: 'r' }, color: '#ef4444' },
    { id: 'w3', from: { componentId: 'rgb', pin: 'com' }, to: { componentId: 'bat', pin: 'neg' }, color: '#334155' },
    { id: 'w4', from: { componentId: 'bat', pin: 'pos' }, to: { componentId: 'r2', pin: 'p1' }, color: '#ef4444' },
    { id: 'w5', from: { componentId: 'r2', pin: 'p2' }, to: { componentId: 'seg', pin: 'a' }, color: '#ef4444' },
    { id: 'w6', from: { componentId: 'seg', pin: 'com' }, to: { componentId: 'bat', pin: 'neg' }, color: '#334155' },
  ];

  const res = solveCircuit(components, wires);
  assert.ok((res.components.rgb.rgbChannels?.r ?? 0) > 0.2);
  assert.equal(res.components.rgb.rgbChannels?.g, 0);
  assert.equal(res.components.seg.segments?.a, true);
  assert.equal(res.components.seg.segments?.b, false);
});

test('Quick Finder Vietnamese accent-insensitive search matches new components', () => {
  assert.equal(searchComponents('bien ap')[0]?.type, 'transformer');
  assert.equal(searchComponents('dong co 3 pha')[0]?.type, 'motor_3p');
  assert.equal(searchComponents('ro le')[0]?.type, 'relay');
  assert.ok(searchComponents('cb').some((d) => d.type === 'cb_1p'));
  assert.equal(searchComponents('lcd')[0]?.type, 'lcd_16x2');
});

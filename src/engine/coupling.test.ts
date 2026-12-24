import assert from 'node:assert/strict';
import test from 'node:test';
import { searchComponents } from './componentMeta';
import { CIRCUIT_PRESETS } from './presets';
import { solveCircuit } from './solver';
import type { CircuitComponent, Wire } from './types';

function byId<T extends { id: string }>(list: T[], id: string): T {
  const found = list.find((item) => item.id === id);
  assert.ok(found, `Missing id ${id}`);
  return found;
}

test('optical coupling boosts nearby LDR and ignores disabled or out-of-range LDR', () => {
  const comps: CircuitComponent[] = [
    { id: 'bat', type: 'battery_9v', x: 0, y: 0, rotation: 0, properties: { voltage: 9 } },
    { id: 'res', type: 'resistor', x: 80, y: 0, rotation: 0, properties: { resistance: 330 } },
    { id: 'led', type: 'led', x: 200, y: 200, rotation: 0, properties: { color: 'yellow', forwardVoltage: 2.0, maxCurrent: 0.03 } },
    { id: 'ldr_near', type: 'ldr', x: 320, y: 200, rotation: 0, properties: { lightLevel: 0, opticalCoupling: true } },
    { id: 'ldr_off', type: 'ldr', x: 300, y: 200, rotation: 0, properties: { lightLevel: 0, opticalCoupling: false } },
    { id: 'ldr_far', type: 'ldr', x: 700, y: 200, rotation: 0, properties: { lightLevel: 0, opticalCoupling: true } },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'bat', pin: 'pos' }, to: { componentId: 'res', pin: 'p1' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'res', pin: 'p2' }, to: { componentId: 'led', pin: 'anode' }, color: '#f97316' },
    { id: 'w3', from: { componentId: 'led', pin: 'cathode' }, to: { componentId: 'bat', pin: 'neg' }, color: '#334155' },
  ];

  const sim = solveCircuit(comps, wires);
  assert.ok(sim.opticalLinks.some((l) => l.sourceId === 'led' && l.targetId === 'ldr_near'));
  assert.ok(!sim.opticalLinks.some((l) => l.targetId === 'ldr_off'));
  assert.ok(!sim.opticalLinks.some((l) => l.targetId === 'ldr_far'));
  assert.ok((sim.components.ldr_near.coupledLight ?? 0) > 25);
  assert.equal(sim.components.ldr_off.coupledLight ?? 0, 0);
  assert.equal(sim.components.ldr_far.coupledLight ?? 0, 0);
});

test('wireless RF and IR coupling respect channel, protocol, power, and IR direction cone', () => {
  const baseComps: CircuitComponent[] = [
    { id: 'b1', type: 'battery_aa', x: 0, y: 0, rotation: 0, properties: { voltage: 5 } },
    { id: 'b2', type: 'battery_aa', x: 400, y: 0, rotation: 0, properties: { voltage: 5 } },
    {
      id: 'tx',
      type: 'rf_tx',
      x: 100,
      y: 200,
      rotation: 0,
      properties: { channel: 2, signalProtocol: 'ir', dataCode: 7, wirelessRange: 320 },
    },
    {
      id: 'rx_front',
      type: 'rf_rx',
      x: 320,
      y: 200,
      rotation: 0,
      properties: { channel: 2, signalProtocol: 'ir' },
    },
    {
      id: 'rx_ch_mismatch',
      type: 'rf_rx',
      x: 300,
      y: 160,
      rotation: 0,
      properties: { channel: 1, signalProtocol: 'ir' },
    },
    {
      id: 'rx_behind',
      type: 'rf_rx',
      x: -40,
      y: 200,
      rotation: 0,
      properties: { channel: 2, signalProtocol: 'ir' },
    },
  ];
  const wires: Wire[] = [
    { id: 'wt1', from: { componentId: 'b1', pin: 'pos' }, to: { componentId: 'tx', pin: 'vcc' }, color: '#ef4444' },
    { id: 'wt2', from: { componentId: 'b1', pin: 'pos' }, to: { componentId: 'tx', pin: 'data' }, color: '#f97316' },
    { id: 'wt3', from: { componentId: 'b1', pin: 'neg' }, to: { componentId: 'tx', pin: 'gnd' }, color: '#334155' },
    { id: 'wr1', from: { componentId: 'b2', pin: 'pos' }, to: { componentId: 'rx_front', pin: 'vcc' }, color: '#ef4444' },
    { id: 'wr2', from: { componentId: 'b2', pin: 'neg' }, to: { componentId: 'rx_front', pin: 'gnd' }, color: '#334155' },
    { id: 'wr3', from: { componentId: 'b2', pin: 'pos' }, to: { componentId: 'rx_ch_mismatch', pin: 'vcc' }, color: '#ef4444' },
    { id: 'wr4', from: { componentId: 'b2', pin: 'neg' }, to: { componentId: 'rx_ch_mismatch', pin: 'gnd' }, color: '#334155' },
    { id: 'wr5', from: { componentId: 'b2', pin: 'pos' }, to: { componentId: 'rx_behind', pin: 'vcc' }, color: '#ef4444' },
    { id: 'wr6', from: { componentId: 'b2', pin: 'neg' }, to: { componentId: 'rx_behind', pin: 'gnd' }, color: '#334155' },
  ];

  const sim = solveCircuit(baseComps, wires);
  assert.equal(sim.components.tx.status, 'transmitting');
  assert.equal(sim.components.rx_front.status, 'receiving');
  assert.equal(sim.components.rx_front.receivedCode, 7);
  const rxFrontOutDiff = (sim.components.rx_front.pinVoltages.out ?? 0) - (sim.components.rx_front.pinVoltages.gnd ?? 0);
  assert.ok(rxFrontOutDiff > 4.5, `Expected rx_front OUT-GND > 4.5V, got ${rxFrontOutDiff}`);
  assert.equal(sim.components.rx_ch_mismatch.wirelessActive, false);
  assert.equal(sim.components.rx_behind.wirelessActive, false);
});

test('motor_dc polarity, buzzer audio trigger, servo angle, and ultrasonic echo voltage', () => {
  const comps: CircuitComponent[] = [
    { id: 'b5', type: 'battery_aa', x: 0, y: 0, rotation: 0, properties: { voltage: 5 } },
    { id: 'mdc_cw', type: 'motor_dc', x: 100, y: 0, rotation: 0, properties: { voltage: 5 } },
    { id: 'mdc_ccw', type: 'motor_dc', x: 100, y: 120, rotation: 0, properties: { voltage: 5 } },
    { id: 'bz', type: 'buzzer', x: 240, y: 0, rotation: 0, properties: { frequencyHz: 1500 } },
    { id: 'us', type: 'ultrasonic', x: 380, y: 0, rotation: 0, properties: { distanceCm: 400 } },
    { id: 'srv', type: 'servo', x: 520, y: 0, rotation: 0, properties: { servoAngle: 90 } },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'b5', pin: 'pos' }, to: { componentId: 'mdc_cw', pin: 'pos' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'b5', pin: 'neg' }, to: { componentId: 'mdc_cw', pin: 'neg' }, color: '#334155' },
    { id: 'w3', from: { componentId: 'b5', pin: 'pos' }, to: { componentId: 'mdc_ccw', pin: 'neg' }, color: '#ef4444' },
    { id: 'w4', from: { componentId: 'b5', pin: 'neg' }, to: { componentId: 'mdc_ccw', pin: 'pos' }, color: '#334155' },
    { id: 'w5', from: { componentId: 'b5', pin: 'pos' }, to: { componentId: 'bz', pin: 'pos' }, color: '#ef4444' },
    { id: 'w6', from: { componentId: 'b5', pin: 'neg' }, to: { componentId: 'bz', pin: 'neg' }, color: '#334155' },
    { id: 'w7', from: { componentId: 'b5', pin: 'pos' }, to: { componentId: 'us', pin: 'vcc' }, color: '#ef4444' },
    { id: 'w8', from: { componentId: 'b5', pin: 'neg' }, to: { componentId: 'us', pin: 'gnd' }, color: '#334155' },
    { id: 'w9', from: { componentId: 'b5', pin: 'pos' }, to: { componentId: 'srv', pin: 'vcc' }, color: '#ef4444' },
    { id: 'w10', from: { componentId: 'b5', pin: 'neg' }, to: { componentId: 'srv', pin: 'gnd' }, color: '#334155' },
    { id: 'w11', from: { componentId: 'us', pin: 'echo' }, to: { componentId: 'srv', pin: 'sig' }, color: '#0284c7' },
  ];

  const sim = solveCircuit(comps, wires);
  assert.equal(sim.components.mdc_cw.motorDirection, 'cw');
  assert.equal(sim.components.mdc_ccw.motorDirection, 'ccw');
  assert.equal(sim.components.bz.buzzerFreq, 1500);
  assert.ok((sim.components.us.pinVoltages.echo ?? 0) > 4.8);
  assert.ok((sim.components.srv.servoAngle ?? 0) >= 175);
});

test('preset optical_coupling_lamp_ldr toggles right LED and buzzer with zero cross-wires', () => {
  const preset = byId(CIRCUIT_PRESETS, 'optical_coupling_lamp_ldr');
  const onSim = solveCircuit(preset.project.components, preset.project.wires);
  assert.ok(onSim.opticalLinks.length >= 1, 'Expected optical link when emitter LED is ON');
  assert.equal(onSim.components.led_tx.status, 'on');
  assert.equal(onSim.components.led_rx.status, 'on');
  assert.equal(onSim.components.bz_rx.status, 'on');

  const offComps = preset.project.components.map((c) =>
    c.id === 'sw_tx' ? { ...c, properties: { ...c.properties, closed: false } } : c
  );
  const offSim = solveCircuit(offComps, preset.project.wires);
  assert.equal(offSim.opticalLinks.length, 0);
  assert.equal(offSim.components.led_tx.status, 'off');
  assert.equal(offSim.components.led_rx.status, 'off');
  assert.equal(offSim.components.bz_rx.status, 'off');
});

test('preset rf_wireless_remote toggles right DC motor via RF link with zero cross-wires', () => {
  const preset = byId(CIRCUIT_PRESETS, 'rf_wireless_remote');
  const onSim = solveCircuit(preset.project.components, preset.project.wires);
  assert.equal(onSim.wirelessLinks.length, 1);
  assert.equal(onSim.components.tx_1.status, 'transmitting');
  assert.equal(onSim.components.rx_1.status, 'receiving');
  assert.equal(onSim.components.mdc_1.motorDirection, 'cw');

  const offComps = preset.project.components.map((c) =>
    c.id === 'sw_tx' ? { ...c, properties: { ...c.properties, closed: false } } : c
  );
  const offSim = solveCircuit(offComps, preset.project.wires);
  assert.equal(offSim.wirelessLinks.length, 0);
  assert.equal(offSim.components.rx_1.wirelessActive, false);
  assert.equal(offSim.components.mdc_1.motorDirection, 'stop');
});

test('Quick Finder finds new Tinkercad-parity parts without Vietnamese accents', () => {
  assert.equal(searchComponents('sieu am')[0]?.type, 'ultrasonic');
  assert.equal(searchComponents('servo')[0]?.type, 'servo');
  assert.equal(searchComponents('coi bao')[0]?.type, 'buzzer');
  assert.equal(searchComponents('phat rf')[0]?.type, 'rf_tx');
});

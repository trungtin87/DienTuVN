import test from 'node:test';
import assert from 'node:assert/strict';
import { solveCircuit, solveLinearSystem } from './solver';
import type { CircuitComponent, Wire } from './types';

function approx(actual: number, expected: number, tol = 1e-3, msg?: string) {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${msg ? msg + ': ' : ''}expected ${actual} to be within ${tol} of ${expected}`
  );
}

test('Gaussian elimination solves 2x2 and 3x3 linear systems accurately', () => {
  const x = solveLinearSystem(
    [
      [2, 1],
      [1, -1],
    ],
    [5, 1]
  );
  assert.ok(x);
  approx(x[0], 2);
  approx(x[1], 1);

  assert.equal(
    solveLinearSystem(
      [
        [1, 2],
        [2, 4],
      ],
      [3, 6]
    ),
    null
  );
});

test('Battery + Resistor + LED forward bias matches Ohm law (9V - 2V) / 330Ω', () => {
  const components: CircuitComponent[] = [
    { id: 'bat_1', type: 'battery_9v', x: 0, y: 0, rotation: 0, properties: { voltage: 9 } },
    { id: 'res_1', type: 'resistor', x: 100, y: 0, rotation: 0, properties: { resistance: 330 } },
    { id: 'led_1', type: 'led', x: 200, y: 0, rotation: 0, properties: { color: 'red', forwardVoltage: 2.0, maxCurrent: 0.03 } },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'res_1', pin: 'p1' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'res_1', pin: 'p2' }, to: { componentId: 'led_1', pin: 'anode' }, color: '#ef4444' },
    { id: 'w3', from: { componentId: 'led_1', pin: 'cathode' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
  ];

  const result = solveCircuit(components, wires);
  assert.equal(result.ok, true);
  const expectedCurrent = (9 - 2) / 330;
  approx(result.components.res_1.current, expectedCurrent, 5e-4, 'resistor current');
  approx(result.components.led_1.current, expectedCurrent, 5e-4, 'led current');
  assert.equal(result.components.led_1.status, 'on');
});

test('Diode 1N4007 conducts forward (~0.7V drop) and blocks reverse bias', () => {
  const components: CircuitComponent[] = [
    { id: 'bat_1', type: 'battery_aa', x: 0, y: 0, rotation: 0, properties: { voltage: 5 } },
    { id: 'dio_1', type: 'diode', x: 100, y: 0, rotation: 0, properties: { forwardVoltage: 0.7 } },
    { id: 'res_1', type: 'resistor', x: 200, y: 0, rotation: 0, properties: { resistance: 1000 } },
  ];
  const fwdWires: Wire[] = [
    { id: 'w1', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'dio_1', pin: 'anode' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'dio_1', pin: 'cathode' }, to: { componentId: 'res_1', pin: 'p1' }, color: '#ef4444' },
    { id: 'w3', from: { componentId: 'res_1', pin: 'p2' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
  ];
  const fwd = solveCircuit(components, fwdWires);
  assert.equal(fwd.components.dio_1.status, 'on');
  approx(fwd.components.dio_1.current, (5 - 0.7) / 1000, 1e-4, 'diode forward current');
  approx(fwd.components.dio_1.voltageDrop, 0.7, 0.05, 'diode forward voltage');

  const revWires: Wire[] = [
    { id: 'w1', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'dio_1', pin: 'cathode' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'dio_1', pin: 'anode' }, to: { componentId: 'res_1', pin: 'p1' }, color: '#ef4444' },
    { id: 'w3', from: { componentId: 'res_1', pin: 'p2' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
  ];
  const rev = solveCircuit(components, revWires);
  assert.equal(rev.components.dio_1.status, 'reverse_biased');
  approx(rev.components.dio_1.current, 0, 1e-5);
});

test('LDR + NPN transistor turns LED ON in darkness and OFF in bright light', () => {
  const makeCircuit = (lightLevel: number): CircuitComponent[] => [
    { id: 'bat_1', type: 'battery_9v', x: 0, y: 0, rotation: 0, properties: { voltage: 9 } },
    { id: 'rb', type: 'resistor', x: 100, y: 0, rotation: 0, properties: { resistance: 10000 } },
    { id: 'ldr_1', type: 'ldr', x: 100, y: 100, rotation: 0, properties: { lightLevel } },
    { id: 'q_1', type: 'npn', x: 200, y: 100, rotation: 0, properties: { beta: 100 } },
    { id: 'rc', type: 'resistor', x: 200, y: 0, rotation: 0, properties: { resistance: 330 } },
    { id: 'led_1', type: 'led', x: 200, y: 50, rotation: 0, properties: { color: 'yellow', forwardVoltage: 2.0, maxCurrent: 0.03 } },
  ];
  const wires: Wire[] = [
    // Voltage divider Rb (top) + LDR (bottom) -> base
    { id: 'w1', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'rb', pin: 'p1' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'rb', pin: 'p2' }, to: { componentId: 'ldr_1', pin: 'p1' }, color: '#f97316' },
    { id: 'w3', from: { componentId: 'rb', pin: 'p2' }, to: { componentId: 'q_1', pin: 'base' }, color: '#f97316' },
    { id: 'w4', from: { componentId: 'ldr_1', pin: 'p2' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
    // LED + Rc -> collector, emitter -> GND
    { id: 'w5', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'rc', pin: 'p1' }, color: '#ef4444' },
    { id: 'w6', from: { componentId: 'rc', pin: 'p2' }, to: { componentId: 'led_1', pin: 'anode' }, color: '#ef4444' },
    { id: 'w7', from: { componentId: 'led_1', pin: 'cathode' }, to: { componentId: 'q_1', pin: 'collector' }, color: '#0284c7' },
    { id: 'w8', from: { componentId: 'q_1', pin: 'emitter' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
  ];

  // Dark (0% light -> LDR = 100kΩ -> V_base pulls high -> transistor saturated -> LED ON!)
  const darkRes = solveCircuit(makeCircuit(0), wires);
  assert.equal(darkRes.components.led_1.status, 'on');
  assert.ok(darkRes.components.q_1.status === 'saturated' || darkRes.components.q_1.status === 'active');
  assert.ok(darkRes.components.led_1.current > 0.015, 'LED should glow brightly in darkness');

  // Bright (100% light -> LDR = 100Ω -> V_base ~ 0.09V -> transistor cutoff -> LED OFF!)
  const brightRes = solveCircuit(makeCircuit(100), wires);
  assert.equal(brightRes.components.q_1.status, 'cutoff');
  assert.equal(brightRes.components.led_1.status, 'off');
  assert.ok(brightRes.components.led_1.current < 1e-4);
});

test('Capacitor charges exponentially across transient steps (RC circuit)', () => {
  // 5V, R = 1kΩ, C = 100µF -> tau = 0.1s; after dt = 0.1s (10 steps of 0.01s) -> ~63.2% of 5V (~3.16V)
  const components: CircuitComponent[] = [
    { id: 'bat_1', type: 'battery_aa', x: 0, y: 0, rotation: 0, properties: { voltage: 5 } },
    { id: 'res_1', type: 'resistor', x: 100, y: 0, rotation: 0, properties: { resistance: 1000 } },
    { id: 'cap_1', type: 'capacitor', x: 200, y: 0, rotation: 0, properties: { capacitance: 100 } },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'res_1', pin: 'p1' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'res_1', pin: 'p2' }, to: { componentId: 'cap_1', pin: 'p1' }, color: '#ef4444' },
    { id: 'w3', from: { componentId: 'cap_1', pin: 'p2' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
  ];

  let capVoltages: Record<string, number> = { cap_1: 0 };
  for (let i = 0; i < 10; i++) {
    const res = solveCircuit(components, wires, {
      dt: 0.01,
      transient: { capacitorVoltages: capVoltages, mcuStates: {} },
    });
    assert.equal(res.components.cap_1.status, 'charging');
    capVoltages = res.nextCapacitorVoltages;
  }
  // Expected ~ 5 * (1 - e^-1) ≈ 3.16V (Backward Euler slightly lower ~3.07V)
  approx(capVoltages.cap_1, 3.07, 0.15, 'capacitor voltage after 1 tau');
});

test('Logic gates AND, OR, NOT drive 5V/0V output accurately', () => {
  const components: CircuitComponent[] = [
    { id: 'pwr', type: 'battery_aa', x: 0, y: 0, rotation: 0, properties: { voltage: 5 } },
    { id: 'sw1', type: 'switch', x: 50, y: 0, rotation: 0, properties: { closed: true } },
    { id: 'sw2', type: 'switch', x: 50, y: 50, rotation: 0, properties: { closed: false } },
    { id: 'g_and', type: 'logic_and', x: 150, y: 0, rotation: 0, properties: {} },
    { id: 'g_or', type: 'logic_or', x: 150, y: 60, rotation: 0, properties: {} },
    { id: 'g_not', type: 'logic_not', x: 250, y: 0, rotation: 0, properties: {} },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'pwr', pin: 'pos' }, to: { componentId: 'sw1', pin: 'p1' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'pwr', pin: 'pos' }, to: { componentId: 'sw2', pin: 'p1' }, color: '#ef4444' },
    { id: 'w3', from: { componentId: 'sw1', pin: 'p2' }, to: { componentId: 'g_and', pin: 'in1' }, color: '#0284c7' },
    { id: 'w4', from: { componentId: 'sw2', pin: 'p2' }, to: { componentId: 'g_and', pin: 'in2' }, color: '#0284c7' },
    { id: 'w5', from: { componentId: 'sw1', pin: 'p2' }, to: { componentId: 'g_or', pin: 'in1' }, color: '#10b981' },
    { id: 'w6', from: { componentId: 'sw2', pin: 'p2' }, to: { componentId: 'g_or', pin: 'in2' }, color: '#10b981' },
    { id: 'w7', from: { componentId: 'g_and', pin: 'out' }, to: { componentId: 'g_not', pin: 'in1' }, color: '#f97316' },
  ];

  const res = solveCircuit(components, wires);
  assert.equal(res.components.g_and.logicOutput, false);
  assert.equal(res.components.g_or.logicOutput, true);
  assert.equal(res.components.g_not.logicOutput, true);
  approx(res.components.g_or.pinVoltages.out, 5.0, 0.05);
  approx(res.components.g_not.pinVoltages.out, 5.0, 0.05);
});

test('MCU chỉ chạy D2 và đọc A0 khi được cấp nguồn (USB hoặc nguồn ngoài)', () => {
  const baseComponents: CircuitComponent[] = [
    { id: 'mcu_1', type: 'mcu', x: 0, y: 0, rotation: 0, properties: {} },
    { id: 'res_1', type: 'resistor', x: 100, y: 0, rotation: 0, properties: { resistance: 220 } },
    { id: 'led_1', type: 'led', x: 200, y: 0, rotation: 0, properties: { color: 'green', forwardVoltage: 2.0, maxCurrent: 0.03 } },
    { id: 'pot_1', type: 'potentiometer', x: 0, y: 120, rotation: 0, properties: { resistance: 1000, position: 0.5 } },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'mcu_1', pin: 'd2' }, to: { componentId: 'res_1', pin: 'p1' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'res_1', pin: 'p2' }, to: { componentId: 'led_1', pin: 'anode' }, color: '#ef4444' },
    { id: 'w3', from: { componentId: 'led_1', pin: 'cathode' }, to: { componentId: 'mcu_1', pin: 'gnd' }, color: '#334155' },
    { id: 'w4', from: { componentId: 'mcu_1', pin: 'v5' }, to: { componentId: 'pot_1', pin: 'p1' }, color: '#ef4444' },
    { id: 'w5', from: { componentId: 'pot_1', pin: 'p2' }, to: { componentId: 'mcu_1', pin: 'gnd' }, color: '#334155' },
    { id: 'w6', from: { componentId: 'pot_1', pin: 'wiper' }, to: { componentId: 'mcu_1', pin: 'a0' }, color: '#0284c7' },
  ];

  // Khi CHƯA cấp nguồn USB và không có nguồn ngoài: MCU phải tắt, D2 = 0V, LED không sáng
  const unpoweredRes = solveCircuit(baseComponents, wires, {
    transient: {
      capacitorVoltages: {},
      mcuStates: { mcu_1: { digitalOut: { d2: true, d3: false, d4: false, d5: false }, lcdLines: ['', ''] } },
    },
  });
  assert.equal(unpoweredRes.components.mcu_1.status, 'off');
  assert.equal(unpoweredRes.components.led_1.status, 'off');
  approx(unpoweredRes.components.mcu_1.pinVoltages.d2 ?? 0, 0, 0.05, 'unpowered MCU D2 must be 0V');

  // Khi BẬT cấp nguồn USB 5V: MCU chạy D2=5V, LED sáng và đọc đúng A0 giữa dải
  const poweredComponents: CircuitComponent[] = baseComponents.map((c) =>
    c.id === 'mcu_1' ? { ...c, properties: { usbPowered: true } } : c
  );

  const onRes = solveCircuit(poweredComponents, wires, {
    transient: {
      capacitorVoltages: {},
      mcuStates: { mcu_1: { digitalOut: { d2: true, d3: false, d4: false, d5: false }, lcdLines: ['', ''] } },
    },
  });
  assert.equal(onRes.components.led_1.status, 'on');
  approx(onRes.components.led_1.current, (5 - 2) / (220 + 15), 1e-3, 'MCU D2 LED current');
  assert.ok(Math.abs((onRes.components.mcu_1.analogReadA0 ?? 0) - 512) <= 5, 'A0 mid-scale analog read');

  const offRes = solveCircuit(poweredComponents, wires, {
    transient: {
      capacitorVoltages: {},
      mcuStates: { mcu_1: { digitalOut: { d2: false, d3: false, d4: false, d5: false }, lcdLines: ['', ''] } },
    },
  });
  assert.equal(offRes.components.led_1.status, 'off');
});

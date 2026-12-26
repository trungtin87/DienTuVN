import assert from 'node:assert/strict';
import test from 'node:test';
import { getPinWorldPosition, searchComponents } from './componentMeta';
import { getNtcResistance } from './physics';
import { solveCircuit } from './solver';
import type { CircuitComponent, Wire } from './types';

function makeComp(
  id: string,
  type: CircuitComponent['type'],
  properties: CircuitComponent['properties'] = {},
  extra: Partial<CircuitComponent> = {}
): CircuitComponent {
  return { id, type, x: 0, y: 0, rotation: 0, properties, ...extra };
}

function makeWire(
  id: string,
  fromComp: string,
  fromPin: string,
  toComp: string,
  toPin: string
): Wire {
  return {
    id,
    from: { componentId: fromComp, pin: fromPin },
    to: { componentId: toComp, pin: toPin },
    color: '#ef4444',
  };
}

test('Diode Schottky có sụt áp thuận thấp (~0.25V)', () => {
  const comps = [
    makeComp('b1', 'battery_9v', { voltage: 5 }),
    makeComp('r1', 'resistor', { resistance: 100 }),
    makeComp('d1', 'diode_schottky'),
  ];
  const wires = [
    makeWire('w1', 'b1', 'pos', 'd1', 'anode'),
    makeWire('w2', 'd1', 'cathode', 'r1', 'p1'),
    makeWire('w3', 'r1', 'p2', 'b1', 'neg'),
  ];
  const res = solveCircuit(comps, wires);
  const d = res.components.d1;
  assert.ok(d, 'Cần kết quả cho Schottky');
  assert.ok(d.voltageDrop > 0.15 && d.voltageDrop < 0.45, `Vf=${d.voltageDrop}V phải ~0.25V`);
  assert.ok(d.current > 0.04 && d.current < 0.055, `I=${d.current}A phải ~47.5mA`);
});

test('Diode Zener ghim áp ngược gần Vz (5.1V)', () => {
  const comps = [
    makeComp('b1', 'battery_9v', { voltage: 12 }),
    makeComp('r1', 'resistor', { resistance: 1000 }),
    makeComp('z1', 'diode_zener', { zenerVoltage: 5.1 }),
  ];
  // Mắc ngược: + vào cathode, - vào anode
  const wires = [
    makeWire('w1', 'b1', 'pos', 'r1', 'p1'),
    makeWire('w2', 'r1', 'p2', 'z1', 'cathode'),
    makeWire('w3', 'z1', 'anode', 'b1', 'neg'),
  ];
  const res = solveCircuit(comps, wires);
  const z = res.components.z1;
  assert.ok(z, 'Cần kết quả cho Zener');
  assert.ok(z.voltageDrop >= 4.5 && z.voltageDrop <= 5.8, `Áp Zener=${z.voltageDrop}V phải gần 5.1V`);
  assert.ok(z.current > 0.004, 'Zener phân cực ngược vượt ngưỡng phải có dòng dẫn');
});

test('Cầu Diode chỉnh lưu AC từ máy biến áp sang DC', () => {
  const comps = [
    makeComp('ac1', 'ac_source_1p', { voltage: 220, frequency: 50 }),
    makeComp('t1', 'transformer', { secondaryVoltage: 12 }),
    makeComp('br1', 'bridge_rectifier'),
    makeComp('r1', 'resistor', { resistance: 100 }),
  ];
  const wires = [
    makeWire('w1', 'ac1', 'l', 't1', 'p1'),
    makeWire('w2', 'ac1', 'n', 't1', 'p2'),
    makeWire('w3', 't1', 's1', 'br1', 'ac1'),
    makeWire('w4', 't1', 's2', 'br1', 'ac2'),
    makeWire('w5', 'br1', 'pos', 'r1', 'p1'),
    makeWire('w6', 'r1', 'p2', 'br1', 'neg'),
  ];
  const res = solveCircuit(comps, wires);
  const r = res.components.r1;
  assert.ok(r, 'Cần kết quả tải DC sau cầu diode');
  assert.ok(r.voltageDrop > 6, `Áp DC sau cầu diode=${r.voltageDrop}V phải > 6V`);
  assert.ok(r.current > 0.05, `Dòng qua tải DC=${r.current}A phải > 50mA`);
});

test('Transistor PNP dẫn khi cực B thấp hơn cực E', () => {
  const comps = [
    makeComp('b1', 'battery_9v', { voltage: 9 }),
    makeComp('rb', 'resistor', { resistance: 10000 }),
    makeComp('rl', 'resistor', { resistance: 330 }),
    makeComp('q1', 'pnp'),
  ];
  const wires = [
    makeWire('w1', 'b1', 'pos', 'q1', 'e'),
    makeWire('w2', 'q1', 'b', 'rb', 'p1'),
    makeWire('w3', 'rb', 'p2', 'b1', 'neg'),
    makeWire('w4', 'q1', 'c', 'rl', 'p1'),
    makeWire('w5', 'rl', 'p2', 'b1', 'neg'),
  ];
  const res = solveCircuit(comps, wires);
  const rl = res.components.rl;
  assert.ok(rl && rl.current > 0.01, `PNP phải dẫn qua tải: I=${rl?.current}`);
});

test('MOSFET kênh N mở bằng điện áp Vgs', () => {
  const comps = [
    makeComp('b1', 'battery_9v', { voltage: 12 }),
    makeComp('bg', 'battery_aa', { voltage: 5 }),
    makeComp('rl', 'resistor', { resistance: 12 }),
    makeComp('m1', 'mosfet_n', { vgsThreshold: 2.0 }),
  ];
  const wires = [
    makeWire('w1', 'b1', 'pos', 'rl', 'p1'),
    makeWire('w2', 'rl', 'p2', 'm1', 'd'),
    makeWire('w3', 'm1', 's', 'b1', 'neg'),
    makeWire('w4', 'bg', 'pos', 'm1', 'g'),
    makeWire('w5', 'bg', 'neg', 'm1', 's'),
  ];
  const resOn = solveCircuit(comps, wires);
  assert.ok(resOn.components.rl.current > 0.5, `MOSFET mở phải dẫn mạnh: I=${resOn.components.rl.current}`);

  // Giảm Vgs xuống dưới ngưỡng 2V -> ngắt
  const compsOff = comps.map((c) => (c.id === 'bg' ? { ...c, properties: { voltage: 1.0 } } : c));
  const resOff = solveCircuit(compsOff, wires);
  assert.ok(resOff.components.rl.current < 0.05, `MOSFET phải ngắt khi Vgs < Vth: I=${resOff.components.rl.current}`);
});

test('Optocoupler PC817 cách ly quang giữa mạch vào và mạch ra', () => {
  const comps = [
    makeComp('bin', 'battery_9v', { voltage: 5 }),
    makeComp('rin', 'resistor', { resistance: 330 }),
    makeComp('op1', 'optocoupler'),
    makeComp('bout', 'battery_9v', { voltage: 9 }),
    makeComp('rout', 'resistor', { resistance: 1000 }),
  ];
  const wires = [
    makeWire('w1', 'bin', 'pos', 'rin', 'p1'),
    makeWire('w2', 'rin', 'p2', 'op1', 'a'),
    makeWire('w3', 'op1', 'k', 'bin', 'neg'),
    makeWire('w4', 'bout', 'pos', 'rout', 'p1'),
    makeWire('w5', 'rout', 'p2', 'op1', 'c'),
    makeWire('w6', 'op1', 'e', 'bout', 'neg'),
  ];
  const res = solveCircuit(comps, wires);
  assert.ok(res.components.rout.current > 0.005, `Đầu ra Optocoupler phải dẫn: I=${res.components.rout.current}`);
});

test('SCR chốt ON sau khi được kích cổng G', () => {
  const comps = [
    makeComp('b1', 'battery_9v', { voltage: 12 }),
    makeComp('rl', 'resistor', { resistance: 120 }),
    makeComp('s1', 'scr', { latched: true }),
  ];
  const wires = [
    makeWire('w1', 'b1', 'pos', 'rl', 'p1'),
    makeWire('w2', 'rl', 'p2', 's1', 'a'),
    makeWire('w3', 's1', 'k', 'b1', 'neg'),
  ];
  const resLatched = solveCircuit(comps, wires);
  assert.ok(resLatched.components.rl.current > 0.05, 'SCR đang chốt phải dẫn dòng');

  const resOff = solveCircuit(
    comps.map((c) => (c.id === 's1' ? { ...c, properties: { latched: false } } : c)),
    wires
  );
  assert.ok(resOff.components.rl.current < 0.005, 'SCR chưa kích phải ngắt dòng');
});

test('IC ổn áp LM7805 / LM7812 giữ điện áp đầu ra ổn định', () => {
  for (const target of [5, 12] as const) {
    const comps = [
      makeComp('b1', 'battery_9v', { voltage: 15 }),
      makeComp('reg1', 'reg_78xx', { outputVoltage: target }),
      makeComp('r1', 'resistor', { resistance: 500 }),
    ];
    const wires = [
      makeWire('w1', 'b1', 'pos', 'reg1', 'in'),
      makeWire('w2', 'b1', 'neg', 'reg1', 'gnd'),
      makeWire('w3', 'reg1', 'out', 'r1', 'p1'),
      makeWire('w4', 'r1', 'p2', 'reg1', 'gnd'),
    ];
    const res = solveCircuit(comps, wires);
    const vOut = res.components.r1.voltageDrop;
    assert.ok(Math.abs(vOut - target) < 0.8, `LM78${target === 5 ? '05' : '12'} phải ra ~${target}V, thực tế ${vOut}V`);
  }
});

test('IC NE555 đảo ngõ ra theo cờ oscPhaseHighIds', () => {
  const comps = [
    makeComp('b1', 'battery_9v', { voltage: 9 }),
    makeComp('t1', 'ic_555', { oscFreqHz: 2 }),
    makeComp('r1', 'resistor', { resistance: 1000 }),
  ];
  const wires = [
    makeWire('w1', 'b1', 'pos', 't1', 'vcc'),
    makeWire('w2', 'b1', 'neg', 't1', 'gnd'),
    makeWire('w3', 't1', 'out', 'r1', 'p1'),
    makeWire('w4', 'r1', 'p2', 't1', 'gnd'),
  ];
  const high = solveCircuit(comps, wires, { oscPhaseHighIds: { t1: true } });
  const low = solveCircuit(comps, wires, { oscPhaseHighIds: { t1: false } });
  assert.ok(high.components.r1.voltageDrop > 3.5, `Xung cao phải >3.5V: ${high.components.r1.voltageDrop}`);
  assert.ok(low.components.r1.voltageDrop < 0.5, `Xung thấp phải <0.5V: ${low.components.r1.voltageDrop}`);
});

test('Cổng logic NAND, NOR, XOR đúng bảng chân trị', () => {
  const check = (type: 'logic_nand' | 'logic_nor' | 'logic_xor', aHigh: boolean, bHigh: boolean, expected: boolean) => {
    const comps: CircuitComponent[] = [
      makeComp('pwr', 'battery_9v', { voltage: 5 }),
      makeComp('swa', 'switch', { closed: aHigh }),
      makeComp('swb', 'switch', { closed: bHigh }),
      makeComp('g', type),
    ];
    const wires: Wire[] = [
      makeWire('w1', 'pwr', 'pos', 'swa', 'p1'),
      makeWire('w2', 'pwr', 'pos', 'swb', 'p1'),
      makeWire('w3', 'swa', 'p2', 'g', 'in1'),
      makeWire('w4', 'swb', 'p2', 'g', 'in2'),
    ];
    const res = solveCircuit(comps, wires);
    assert.equal(Boolean(res.components.g.logicOutput), expected, `${type}(${aHigh},${bHigh})`);
  };
  check('logic_nand', false, false, true);
  check('logic_nand', true, true, false);
  check('logic_nor', false, false, true);
  check('logic_nor', true, false, false);
  check('logic_xor', true, false, true);
  check('logic_xor', true, true, false);
});

test('Cầu chì Fuse đứt khi quá dòng và RCCB nhảy khi rò điện', () => {
  const fuseComps = [
    makeComp('b1', 'battery_9v', { voltage: 12 }),
    makeComp('f1', 'fuse', { tripCurrent: 0.5, blown: false }),
    makeComp('r1', 'resistor', { resistance: 4 }),
  ];
  const fuseWires = [
    makeWire('w1', 'b1', 'pos', 'f1', 'p1'),
    makeWire('w2', 'f1', 'p2', 'r1', 'p1'),
    makeWire('w3', 'r1', 'p2', 'b1', 'neg'),
  ];
  const fuseRes = solveCircuit(fuseComps, fuseWires);
  assert.ok(fuseRes.blownFuseIds?.includes('f1'), 'Cầu chì 0.5A chịu dòng 3A phải nằm trong blownFuseIds');

  const rccbComps = [
    makeComp('ac1', 'ac_source_1p', { voltage: 220, frequency: 50 }),
    makeComp('rc1', 'rccb', { closed: true, tripped: false, leakageThresholdMa: 30, simulatedLeakageMa: 40 }),
    makeComp('l1', 'ac_lamp', { ratedVoltage: 220, ratedPower: 60 }),
  ];
  const rccbWires = [
    makeWire('w1', 'ac1', 'l', 'rc1', 'l_in'),
    makeWire('w2', 'ac1', 'n', 'rc1', 'n_in'),
    makeWire('w3', 'rc1', 'l_out', 'l1', 'p1'),
    makeWire('w4', 'rc1', 'n_out', 'l1', 'p2'),
  ];
  const rccbRes = solveCircuit(rccbComps, rccbWires);
  assert.ok(rccbRes.trippedCbIds.includes('rc1'), 'RCCB có dòng rò 40mA >= 30mA phải nhảy');
});

test('Đường cong điện trở nhiệt NTC giảm khi nhiệt độ tăng', () => {
  const rCold = getNtcResistance(0);
  const rRoom = getNtcResistance(25);
  const rHot = getNtcResistance(100);
  assert.ok(rCold > rRoom && rRoom > rHot, `NTC phải giảm theo nhiệt: ${rCold} > ${rRoom} > ${rHot}`);
  assert.ok(Math.abs(rRoom - 10000) < 50, `NTC 25°C phải gần 10kΩ, thực tế ${rRoom}Ω`);
});

test('Công tắc hành trình NO/NC và Rơ-le nhiệt Overload Relay', () => {
  const lsComps = [
    makeComp('b1', 'battery_9v', { voltage: 9 }),
    makeComp('ls1', 'limit_switch', { closed: false }),
    makeComp('rno', 'resistor', { resistance: 100 }),
    makeComp('rnc', 'resistor', { resistance: 100 }),
  ];
  const lsWires = [
    makeWire('w1', 'b1', 'pos', 'ls1', 'com'),
    makeWire('w2', 'ls1', 'nc', 'rnc', 'p1'),
    makeWire('w3', 'rnc', 'p2', 'b1', 'neg'),
    makeWire('w4', 'ls1', 'no', 'rno', 'p1'),
    makeWire('w5', 'rno', 'p2', 'b1', 'neg'),
  ];
  const normal = solveCircuit(lsComps, lsWires);
  assert.ok(normal.components.rnc.current > 0.05 && normal.components.rno.current < 0.005);
  const pressed = solveCircuit(
    lsComps.map((c) => (c.id === 'ls1' ? { ...c, properties: { closed: true } } : c)),
    lsWires
  );
  assert.ok(pressed.components.rno.current > 0.05 && pressed.components.rnc.current < 0.005);
});

test('Phóng to/thu nhỏ scale cập nhật chính xác tọa độ chân getPinWorldPosition', () => {
  const baseComp = makeComp('r1', 'resistor', {}, { x: 100, y: 100, scale: 1 });
  const scaledComp = makeComp('r1', 'resistor', {}, { x: 100, y: 100, scale: 1.5 });
  const p1Base = getPinWorldPosition(baseComp, 'p1');
  const p1Scaled = getPinWorldPosition(scaledComp, 'p1');
  assert.ok(p1Base && p1Scaled);
  const dBase = Math.hypot(p1Base.x - 100, p1Base.y - 100);
  const dScaled = Math.hypot(p1Scaled.x - 100, p1Scaled.y - 100);
  assert.ok(Math.abs(dScaled - dBase * 1.5) < 0.01, `Khoảng cách chân phải nhân 1.5: ${dScaled} vs ${dBase * 1.5}`);
});

test('Tìm kiếm Quick Finder không dấu cho các linh kiện mới', () => {
  assert.ok(searchComponents('zener').some((c) => c.type === 'diode_zener'));
  assert.ok(searchComponents('cau chi').some((c) => c.type === 'fuse'));
  assert.ok(searchComponents('chong giat').some((c) => c.type === 'rccb'));
  assert.ok(searchComponents('on ap').some((c) => c.type === 'reg_78xx'));
  assert.ok(searchComponents('555').some((c) => c.type === 'ic_555'));
  assert.ok(searchComponents('hanh trinh').some((c) => c.type === 'limit_switch'));
  assert.ok(searchComponents('nhiet dien tro').some((c) => c.type === 'ntc'));
});

test('LM7805 với nguồn 24V và SW1 mở chỉ mang dòng tĩnh ~24mA, không báo cháy dây', () => {
  const comps = [
    makeComp('bt1', 'battery_9v', { voltage: 24, label: 'BT1' }),
    makeComp('reg1', 'reg_78xx', { outputVoltage: 5, label: 'LM7805' }),
    makeComp('jnc1', 'wire_junction', {}),
    makeComp('sw1', 'switch', { closed: false, label: 'SW1' }),
    makeComp('r1', 'resistor', { resistance: 330, label: 'R1' }),
  ];
  const wires = [
    makeWire('w1', 'bt1', 'pos', 'reg1', 'in'),
    makeWire('w2', 'bt1', 'neg', 'jnc1', 'p'),
    makeWire('w3', 'jnc1', 'p', 'reg1', 'gnd'),
    makeWire('w4', 'reg1', 'out', 'sw1', 'p1'),
    makeWire('w5', 'sw1', 'p2', 'r1', 'p1'),
    makeWire('w6', 'r1', 'p2', 'jnc1', 'p'),
  ];
  const res = solveCircuit(comps, wires);
  assert.ok(Math.abs(res.totalCurrent - 0.024) < 0.002, `Dòng tổng phải ~24mA: ${res.totalCurrent}`);
  assert.ok(Math.abs(res.wires.w1.current - 0.024) < 0.002, `Dây IN phải ~24mA: ${res.wires.w1.current}`);
  assert.ok(Math.abs(res.wires.w4.current) < 0.001, `Dây OUT khi SW1 mở phải ~0A: ${res.wires.w4.current}`);
  assert.equal(res.warnings.length, 0, `Không được có cảnh báo giả: ${JSON.stringify(res.warnings)}`);
});

test('LM7805 chập chân OUT với GND qua nút nối T hoặc công tắc không bao giờ sinh dòng giả 50A', () => {
  const compsSame = [
    makeComp('bt1', 'battery_9v', { voltage: 24, label: 'BT1' }),
    makeComp('reg1', 'reg_78xx', { outputVoltage: 5, label: 'LM7805' }),
    makeComp('jnc1', 'wire_junction', {}),
  ];
  const wiresSame = [
    makeWire('w1', 'bt1', 'pos', 'reg1', 'in'),
    makeWire('w2', 'bt1', 'neg', 'jnc1', 'p'),
    makeWire('w3', 'jnc1', 'p', 'reg1', 'gnd'),
    makeWire('w4', 'reg1', 'out', 'jnc1', 'p'),
  ];
  const resSame = solveCircuit(compsSame, wiresSame);
  for (const w of Object.values(resSame.wires)) {
    assert.ok(Math.abs(w.current) < 2.0, `Dây ${w.id} không được quá dòng giả: ${w.current}A`);
  }
  assert.ok(
    resSame.warnings.every((w) => w.code !== 'wire_hot' && w.code !== 'wire_burned'),
    `Không được báo cháy dây 50A giả: ${JSON.stringify(resSame.warnings)}`
  );
  assert.ok(
    resSame.warnings.some((w) => w.componentId === 'reg1' && w.code === 'short_circuit'),
    'Phải cảnh báo chập trực tiếp trên IC LM7805'
  );

  // Chập qua công tắc đóng (điện trở rất nhỏ 0.01 Ohm) vẫn được giới hạn dòng ~1.5A
  const compsSw = [
    makeComp('bt1', 'battery_9v', { voltage: 24, label: 'BT1' }),
    makeComp('reg1', 'reg_78xx', { outputVoltage: 5, label: 'LM7805' }),
    makeComp('sw1', 'switch', { closed: true, label: 'SW1' }),
  ];
  const wiresSw = [
    makeWire('w1', 'bt1', 'pos', 'reg1', 'in'),
    makeWire('w2', 'bt1', 'neg', 'reg1', 'gnd'),
    makeWire('w3', 'reg1', 'out', 'sw1', 'p1'),
    makeWire('w4', 'sw1', 'p2', 'reg1', 'gnd'),
  ];
  const resSw = solveCircuit(compsSw, wiresSw);
  assert.ok(resSw.components.reg1.current <= 1.65, `LM7805 phải giới hạn dòng ~1.5A: ${resSw.components.reg1.current}A`);
  assert.ok(Math.abs(resSw.wires.w3.current) <= 1.65, `Dây OUT phải <= 1.65A: ${resSw.wires.w3.current}A`);
  assert.ok(
    resSw.warnings.every((w) => w.code !== 'wire_hot' && w.code !== 'wire_burned'),
    `Dây 1.5mm2 không được báo nóng/cháy khi LM7805 tự giới hạn dòng: ${JSON.stringify(resSw.warnings)}`
  );
});


import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCircuitGraph } from './graph';
import {
  computeLinkRatio,
  computeMotorTorqueNm,
  computeRotorInertiaKgM2,
} from './mechanics';
import { solveCircuit } from './solver';
import type { CircuitComponent, Wire } from './types';

function makeComp(
  id: string,
  type: CircuitComponent['type'],
  x: number,
  y: number,
  properties: CircuitComponent['properties'] = {}
): CircuitComponent {
  return { id, type, x, y, rotation: 0, properties };
}

test('Tỷ số truyền cơ khí: puly, bánh răng (theo số răng) và trục cứng', () => {
  const m = makeComp('m1', 'motor_1p', 100, 100, { mechDiameterMm: 40 });
  const pBig = makeComp('p1', 'mech_rotor', 260, 100, { mechKind: 'pulley', mechDiameterMm: 120 });
  assert.ok(Math.abs(computeLinkRatio(m, pBig, 'belt') - 1 / 3) < 0.001, 'Puly 40 -> 120 phải giảm tốc 3 lần');
  assert.equal(computeLinkRatio(m, pBig, 'shaft_link'), 1, 'Trục nối cứng luôn có tỷ số 1:1');

  const g1 = makeComp('g1', 'mech_rotor', 100, 260, { mechKind: 'gear', mechTeeth: 12 });
  const g2 = makeComp('g2', 'mech_rotor', 260, 260, { mechKind: 'gear', mechTeeth: 36 });
  assert.ok(Math.abs(computeLinkRatio(g1, g2, 'gear_mesh') - 1 / 3) < 0.001, 'Bánh răng 12Z -> 36Z phải giảm tốc 3 lần');
});

test('Mô-men động cơ và quán tính bánh đà tăng theo kích thước', () => {
  assert.equal(computeMotorTorqueNm(750, 0, false), 0);
  const t = computeMotorTorqueNm(750, 1450, true);
  assert.ok(t > 4 && t < 6, `Mô-men 750W @ 1450RPM ~4.9 Nm, nhận ${t}`);

  const flySmall = makeComp('f1', 'mech_rotor', 0, 0, { mechKind: 'flywheel', mechDiameterMm: 80 });
  const flyBig = makeComp('f2', 'mech_rotor', 0, 0, { mechKind: 'flywheel', mechDiameterMm: 200 });
  assert.ok(computeRotorInertiaKgM2(flyBig) > computeRotorInertiaKgM2(flySmall) * 10, 'Quán tính bánh đà tăng mạnh theo R^4');
});

test('Dây truyền động cơ khí (kind="belt") không bao giờ gây ngắn mạch điện', () => {
  const components: CircuitComponent[] = [
    makeComp('bt1', 'battery_9v', 100, 100, { voltage: 12 }),
    makeComp('m1', 'motor_dc', 260, 100, { voltage: 12, mechDiameterMm: 40 }),
    makeComp('r1', 'mech_rotor', 440, 100, { mechKind: 'pulley', mechDiameterMm: 120 }),
  ];
  const wires: Wire[] = [
    {
      id: 'b1',
      kind: 'belt',
      beltType: 'belt',
      from: { componentId: 'm1', pin: 'mech' },
      to: { componentId: 'r1', pin: 'mech' },
      color: '#334155',
    },
  ];
  const graph = buildCircuitGraph(components, wires);
  assert.notEqual(graph.pinToNode['m1:mech'], graph.pinToNode['r1:mech'], 'Dây đai cơ khí không được gộp chung nút điện');
});

test('Chuỗi truyền động động cơ DC -> puly giảm tốc (đai chéo) -> bánh đà -> quạt gió', () => {
  const components: CircuitComponent[] = [
    makeComp('bt1', 'battery_9v', 80, 120, { voltage: 12 }),
    makeComp('m1', 'motor_dc', 240, 120, { voltage: 12, mechDiameterMm: 40, ratedPower: 40 }),
    makeComp('gr1', 'mech_rotor', 420, 120, { mechKind: 'pulley', mechDiameterMm: 80, mechLoadNm: 0.1 }),
    makeComp('gr2', 'mech_rotor', 600, 120, { mechKind: 'flywheel', mechDiameterMm: 160, mechLoadNm: 0.1 }),
    makeComp('gr3', 'mech_rotor', 780, 120, { mechKind: 'fan', mechDiameterMm: 160, mechLoadNm: 0.2 }),
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'bt1', pin: 'pos' }, to: { componentId: 'm1', pin: 'pos' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'm1', pin: 'neg' }, to: { componentId: 'bt1', pin: 'neg' }, color: '#334155' },
    { id: 'b1', kind: 'belt', beltType: 'belt', beltCrossed: true, from: { componentId: 'm1', pin: 'mech' }, to: { componentId: 'gr1', pin: 'mech' }, color: '#334155' },
    { id: 'b2', kind: 'belt', beltType: 'chain', from: { componentId: 'gr1', pin: 'mech_out' }, to: { componentId: 'gr2', pin: 'mech' }, color: '#b45309' },
    { id: 'b3', kind: 'belt', beltType: 'gear_mesh', from: { componentId: 'gr2', pin: 'mech_out' }, to: { componentId: 'gr3', pin: 'mech' }, color: '#d97706' },
  ];

  const res = solveCircuit(components, wires);
  const mRpm = res.components.m1.actualRpm ?? 0;
  const pRpm = res.components.gr1.actualRpm ?? 0;
  assert.ok(mRpm > 500, `Động cơ DC phải đang quay, nhận ${mRpm}`);
  assert.ok(Math.abs(pRpm / mRpm - 0.5) < 0.08, `Puly Ø40->Ø80 phải giảm tốc còn ~50%, nhận ${pRpm}/${mRpm}`);
  assert.notEqual(res.components.gr1.motorDirection, res.components.m1.motorDirection, 'Đai bắt chéo phải đảo chiều quay');
  assert.equal(res.components.gr2.motorDirection, res.components.gr1.motorDirection, 'Xích tải phải quay cùng chiều');
  assert.notEqual(res.components.gr3.motorDirection, res.components.gr2.motorDirection, 'Ăn khớp bánh răng phải đảo chiều quay');
  assert.ok((res.components.gr2.kineticEnergyJ ?? 0) > 0, 'Bánh đà quay phải tích trữ năng lượng J > 0');
  assert.ok((res.components.gr3.airflowM3h ?? 0) > 0, 'Quạt gió quay phải tạo lưu lượng gió > 0');
});

test('Cảnh báo quá tải mô-men mech_overload khi tải cản lớn hơn khả năng động cơ', () => {
  const components: CircuitComponent[] = [
    makeComp('bt1', 'battery_9v', 80, 120, { voltage: 9 }),
    makeComp('m1', 'motor_dc', 240, 120, { voltage: 9, mechDiameterMm: 40, ratedPower: 12 }),
    makeComp('gr1', 'mech_rotor', 420, 120, { mechKind: 'pulley', mechDiameterMm: 40, mechLoadNm: 35 }),
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'bt1', pin: 'pos' }, to: { componentId: 'm1', pin: 'pos' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'm1', pin: 'neg' }, to: { componentId: 'bt1', pin: 'neg' }, color: '#334155' },
    { id: 'b1', kind: 'belt', beltType: 'belt', from: { componentId: 'm1', pin: 'mech' }, to: { componentId: 'gr1', pin: 'mech' }, color: '#334155' },
  ];
  const res = solveCircuit(components, wires);
  assert.ok(
    res.warnings.some((w) => w.code === 'mech_overload' && w.componentId === 'gr1'),
    'Phải phát cảnh báo mech_overload cho gr1 khi tải 35 Nm vượt mô-men motor'
  );
  assert.equal(res.components.gr1.status, 'overheated');
});

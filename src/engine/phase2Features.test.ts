import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCircuitGraph } from './graph';
import {
  computeMotorHeadOutput,
  computeNozzleFlowLph,
  computePipeRatedPressureBar,
  computeTankDimensions,
  computeTankStaticPressureBar,
} from './hydraulics';
import {
  DEFAULT_PLC_START_STOP_STATE,
  generatePlcLadderText,
  generatePlcStructuredText,
  PLC_AUTO_PUMP_VALVE_STATE,
} from './plcBlockly';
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

test('PLC Blockly: sinh mã IEC 61131-3 ST và Ladder hợp lệ cho cả 2 mẫu', () => {
  const stLatch = generatePlcStructuredText(DEFAULT_PLC_START_STOP_STATE);
  assert.match(stLatch, /PROGRAM \w+/);
  assert.match(stLatch, /END_PROGRAM/);
  assert.match(stLatch, /%IX0\.0/);
  assert.match(stLatch, /%QX0\.0/);

  const ldLatch = generatePlcLadderText(DEFAULT_PLC_START_STOP_STATE);
  assert.match(ldLatch, /R1: ---/);
  assert.match(ldLatch, /QX0\.0|Q0\.0/);

  const stTimer = generatePlcStructuredText(PLC_AUTO_PUMP_VALVE_STATE);
  assert.match(stTimer, /TON/);
  assert.match(stTimer, /%QX0\.1|Q0\.1/);

  const ldTimer = generatePlcLadderText(PLC_AUTO_PUMP_VALVE_STATE);
  assert.match(ldTimer, /TON/);
});

test('Bồn chứa nước: tự tính kích thước, độ dày thành và áp thủy tĩnh theo thể tích & độ cao', () => {
  const d500 = computeTankDimensions(500);
  const d2000 = computeTankDimensions(2000);
  assert.ok(d2000.widthCm > d500.widthCm, 'Bồn 2000L phải rộng hơn bồn 500L');
  assert.ok(d2000.heightCm > d2000.widthCm, 'Tỷ lệ chiều cao chuẩn phải lớn hơn chiều rộng');
  assert.ok(d2000.wallMm > d500.wallMm, 'Thành bồn lớn hơn phải dày hơn');

  const pLow = computeTankStaticPressureBar(2, d500.heightCm, 50);
  const pHigh = computeTankStaticPressureBar(10, d500.heightCm, 100);
  assert.ok(pHigh > pLow, 'Bồn đặt cao hơn và đầy nước phải có áp suất lớn hơn');
  assert.ok(pHigh > 1.0 && pHigh < 1.3, `Áp suất ở 10m + đầy bồn ~1.1 bar, nhận ${pHigh}`);
});

test('Đường ống nước (Barlow): áp chịu lực tăng theo độ dày, vật liệu và giảm theo đường kính', () => {
  const pvcThin = computePipeRatedPressureBar(50, 1.5, 'pvc');
  const pvcThick = computePipeRatedPressureBar(50, 3.6, 'pvc');
  const pvcSmall = computePipeRatedPressureBar(20, 2.0, 'pvc');
  const pvcLarge = computePipeRatedPressureBar(63, 2.0, 'pvc');
  const steel = computePipeRatedPressureBar(50, 3.6, 'steel');

  assert.ok(pvcThick > pvcThin, 'Thành ống dày hơn phải chịu áp cao hơn');
  assert.ok(pvcSmall > pvcLarge, 'Ống nhỏ cùng độ dày phải chịu áp cao hơn ống lớn');
  assert.ok(steel > pvcThick, 'Ống thép phải chịu áp cao hơn PVC');
});

test('Péc tưới phun: lưu lượng L/h tỉ lệ thuận với căn bậc 2 áp suất, bình phương lỗ péc và độ mở van', () => {
  const qClosed = computeNozzleFlowLph(2.5, 2.0, 0, 2);
  const qHalf = computeNozzleFlowLph(2.5, 2.0, 50, 2);
  const qFull = computeNozzleFlowLph(2.5, 2.0, 100, 2);
  const qBigOrifice = computeNozzleFlowLph(5.0, 2.0, 100, 2);
  const qHighPressure = computeNozzleFlowLph(2.5, 8.0, 100, 2);

  assert.equal(qClosed, 0);
  assert.ok(Math.abs(qHalf - qFull / 2) < 0.2, 'Độ mở 50% phải cho lưu lượng bằng 1/2');
  assert.ok(Math.abs(qBigOrifice / qFull - 4) < 0.15, 'Lỗ péc x2 đường kính phải cho lưu lượng x4');
  assert.ok(Math.abs(qHighPressure / qFull - 2) < 0.15, 'Áp suất x4 phải cho lưu lượng x2');
});

test('Động cơ gắn đầu máy bơm nước: dừng thì áp = 0, chạy thì sinh áp & lưu lượng', () => {
  const stopped = computeMotorHeadOutput('motor_1p', 'pump', 0, 1450, 750, false);
  assert.equal(stopped.pressureBar, 0);
  assert.equal(stopped.flowRateLph, 0);

  const pump = computeMotorHeadOutput('motor_1p', 'pump', 1450, 1450, 750, true);
  assert.equal(pump.headType, 'pump');
  assert.ok(pump.pressureBar > 2, 'Đầu bơm chạy định mức phải sinh áp > 2 bar');
  assert.ok(pump.flowRateLph > 1000, 'Đầu bơm chạy định mức phải có lưu lượng > 1000 L/h');

  const pump3p = computeMotorHeadOutput('motor_3p', 'pump', 1450, 1450, 1500, true);
  assert.equal(pump3p.headType, 'pump');
  assert.ok(pump3p.pressureBar > pump.pressureBar, 'Bơm 3 pha phải cho áp cao hơn bơm 1 pha');
});

test('Tách bạch đồ thị điện & thủy lực: đường ống nước không bao giờ gây ngắn mạch điện', () => {
  const components: CircuitComponent[] = [
    makeComp('bt1', 'battery_9v', 100, 100, { voltage: 24 }),
    makeComp('tk1', 'water_tank', 100, 260, { tankVolumeLiters: 1000, tankElevationM: 8, waterLevelPct: 80 }),
    makeComp('sv1', 'solenoid_valve', 280, 260, { coilVoltage: 24 }),
  ];
  const wires: Wire[] = [
    {
      id: 'p1',
      kind: 'pipe',
      from: { componentId: 'tk1', pin: 'out' },
      to: { componentId: 'sv1', pin: 'in' },
      color: '#0284c7',
      pipeDiameterMm: 25,
      pipeWallMm: 2.0,
      pipeMaterial: 'pvc',
    },
  ];
  const graph = buildCircuitGraph(components, wires);
  const tkOutNode = graph.pinToNode['tk1:out'];
  const svInNode = graph.pinToNode['sv1:in'];
  assert.notEqual(tkOutNode, svInNode, 'Đường ống kind="pipe" không được gộp chung nút điện');
});

test('Chuỗi thủy lực hoàn chỉnh: Bồn cao → Van điện từ → Péc tưới (đóng/mở bằng điện 24V)', () => {
  const baseComponents: CircuitComponent[] = [
    makeComp('bt1', 'battery_9v', 100, 80, { voltage: 24 }),
    makeComp('sw1', 'switch', 220, 80, { closed: false }),
    makeComp('sv1', 'solenoid_valve', 340, 200, { coilVoltage: 24, valveOrificeMm: 15 }),
    makeComp('tk1', 'water_tank', 120, 220, { tankVolumeLiters: 1000, tankElevationM: 6, waterLevelPct: 80 }),
    makeComp('nz1', 'sprinkler_valve', 520, 220, { valveOpenPct: 100, nozzleOrificeMm: 3.0, nozzleCount: 2 }),
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'bt1', pin: 'pos' }, to: { componentId: 'sw1', pin: 'p1' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'sw1', pin: 'p2' }, to: { componentId: 'sv1', pin: 'a1' }, color: '#ef4444' },
    { id: 'w3', from: { componentId: 'sv1', pin: 'a2' }, to: { componentId: 'bt1', pin: 'neg' }, color: '#334155' },
    {
      id: 'p1',
      kind: 'pipe',
      from: { componentId: 'tk1', pin: 'out' },
      to: { componentId: 'sv1', pin: 'in' },
      color: '#0284c7',
      pipeDiameterMm: 25,
      pipeWallMm: 2.0,
      pipeMaterial: 'pvc',
    },
    {
      id: 'p2',
      kind: 'pipe',
      from: { componentId: 'sv1', pin: 'out' },
      to: { componentId: 'nz1', pin: 'in' },
      color: '#0284c7',
      pipeDiameterMm: 25,
      pipeWallMm: 2.0,
      pipeMaterial: 'pvc',
    },
  ];

  const closedRes = solveCircuit(baseComponents, wires);
  assert.equal(closedRes.components.sv1.valveOpen, false, 'Công tắc hở thì van điện từ phải đóng');
  assert.equal(closedRes.components.nz1.flowRateLph, 0, 'Van đóng thì péc tưới không được có nước');

  const openComponents = baseComponents.map((c) =>
    c.id === 'sw1' ? { ...c, properties: { ...c.properties, closed: true } } : c
  );
  const openRes = solveCircuit(openComponents, wires);
  assert.equal(openRes.components.sv1.valveOpen, true, 'Cấp đủ 24V thì van điện từ phải mở');
  assert.ok((openRes.components.nz1.flowRateLph ?? 0) > 100, `Péc phải phun > 100 L/h, nhận ${openRes.components.nz1.flowRateLph}`);
  assert.equal(openRes.wires.p2.active, true, 'Đường ống sau van mở phải có nước chảy');
});

test('Cảnh báo quá áp đường ống khi bơm áp cao cấp vào ống PVC mỏng chịu áp thấp', () => {
  const components: CircuitComponent[] = [
    makeComp('bt1', 'battery_9v', 100, 100, { voltage: 12 }),
    makeComp('bn1', 'underground_tank', 180, 260, { tankVolumeLiters: 2000, tankElevationM: -1.5, waterLevelPct: 80 }),
    makeComp('m1', 'motor_dc', 280, 120, { voltage: 12, motorHead: 'pump' }),
    makeComp('tk1', 'water_tank', 480, 120, { tankVolumeLiters: 1000, tankElevationM: 2, waterLevelPct: 40 }),
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'bt1', pin: 'pos' }, to: { componentId: 'm1', pin: 'pos' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'm1', pin: 'neg' }, to: { componentId: 'bt1', pin: 'neg' }, color: '#334155' },
    {
      id: 'p_in_1',
      kind: 'pipe',
      from: { componentId: 'bn1', pin: 'out' },
      to: { componentId: 'm1', pin: 'p_in' },
      color: '#0369a1',
      pipeDiameterMm: 32,
      pipeWallMm: 3.0,
      pipeMaterial: 'hdpe',
    },
    {
      id: 'p1',
      kind: 'pipe',
      from: { componentId: 'm1', pin: 'p_out' },
      to: { componentId: 'tk1', pin: 'in' },
      color: '#0284c7',
      pipeDiameterMm: 63,
      pipeWallMm: 1.5,
      pipeMaterial: 'hdpe',
      pipeMaxPressureBar: 1.5,
    },
  ];
  const res = solveCircuit(components, wires);
  assert.equal(res.wires.p1.pipeBurst, true, 'Ống áp giới hạn 1.5 bar nối bơm > 2 bar phải báo quá áp');
  assert.ok(
    res.warnings.some((w) => w.code === 'pipe_overpressure' && w.wireId === 'p1'),
    'Phải có cảnh báo pipe_overpressure trỏ đúng ống p1'
  );
});

test('Bơm nước không nối cổng hút IN vào bể nước thì không có áp suất và cảnh báo pump_dry_run', () => {
  const components: CircuitComponent[] = [
    makeComp('bt1', 'battery_9v', 100, 100, { voltage: 12 }),
    makeComp('m1', 'motor_dc', 280, 120, { voltage: 12, motorHead: 'pump' }),
    makeComp('tk1', 'water_tank', 480, 120, { tankVolumeLiters: 1000, tankElevationM: 2, waterLevelPct: 0 }),
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'bt1', pin: 'pos' }, to: { componentId: 'm1', pin: 'pos' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'm1', pin: 'neg' }, to: { componentId: 'bt1', pin: 'neg' }, color: '#334155' },
  ];
  const res = solveCircuit(components, wires);
  assert.equal(res.components.m1.pressureBar, 0, 'Bơm không có cổng IN nối nguồn thì áp phải = 0');
  assert.equal(res.components.m1.flowRateLph, 0, 'Bơm không có cổng IN nối nguồn thì lưu lượng phải = 0');
  assert.ok(
    res.warnings.some((w) => w.code === 'pump_dry_run' && w.componentId === 'm1'),
    'Phải cảnh báo pump_dry_run khi bơm chưa nối cổng hút IN'
  );
});

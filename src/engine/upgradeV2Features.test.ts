import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COMPONENT_DEFS,
  PALETTE_GROUPS,
  formatCurrent,
  searchComponents,
} from './componentMeta';
import { CIRCUIT_PRESETS } from './presets';
import { solveCircuit } from './solver';
import type { CircuitComponent, ComponentType, Wire } from './types';
import { getDesignatorPrefix } from '../utils/designator';
import { syncOutdatedPresetGroups } from '../utils/storage';
import { computeAllWirePolylines, routeWireManhattan } from '../utils/wireGeometry';

test('auto-routing OFF khóa hoàn toàn tọa độ waypoints thủ công, ON né vật cản gọn đẹp', () => {
  const comps: Record<string, CircuitComponent> = {
    b1: { id: 'b1', type: 'battery_9v', x: 100, y: 200, rotation: 90, properties: { voltage: 9 } },
    r1: { id: 'r1', type: 'resistor', x: 260, y: 200, rotation: 0, properties: { resistance: 330 } },
    l1: { id: 'l1', type: 'led', x: 420, y: 200, rotation: 0, properties: { color: 'red' } },
  };
  const manualWaypoints = [
    { x: 180, y: 120 },
    { x: 340, y: 120 },
  ];
  const wires: Wire[] = [
    {
      id: 'w_manual',
      from: { componentId: 'b1', pin: 'pos' },
      to: { componentId: 'l1', pin: 'anode' },
      color: '#ef4444',
      waypoints: manualWaypoints,
    },
    {
      id: 'w_auto',
      from: { componentId: 'b1', pin: 'pos' },
      to: { componentId: 'l1', pin: 'cathode' },
      color: '#0284c7',
    },
  ];

  // Khi TẮT auto-routing: điểm uốn thủ công giữ nguyên 100%
  const locked = computeAllWirePolylines(wires, comps, false);
  const manualPts = locked.w_manual;
  assert.ok(manualPts.some((p) => p.x === 180 && p.y === 120));
  assert.ok(manualPts.some((p) => p.x === 340 && p.y === 120));

  // Khi BẬT auto-routing: dây tự động vẫn né thân điện trở r1 ở giữa (x=260, y=200)
  const routed = routeWireManhattan(
    { x: 140, y: 200, dirX: 1, dirY: 0 },
    { x: 380, y: 200, dirX: -1, dirY: 0 },
    [{ id: 'r1', minX: 215, maxX: 305, minY: 165, maxY: 235 }],
    []
  );
  assert.ok(routed.length >= 4, 'Dây tự động phải bẻ góc vòng qua vật cản thay vì xuyên thẳng');
  const cutsThroughCenter = routed.slice(0, -1).some((a, i) => {
    const b = routed[i + 1];
    return Math.abs(a.y - 200) < 2 && Math.abs(b.y - 200) < 2 && Math.min(a.x, b.x) < 260 && Math.max(a.x, b.x) > 260;
  });
  assert.equal(cutsThroughCenter, false, 'Đường dây Manhattan A* không được xuyên tâm linh kiện r1');
});

test('auto-routing kieu Tinkercad: toan bo 13 mach mau va bo cuc bom/van deu vuong goc 90 do, khong co doan xeo/moc cau', () => {
  // 1. Mọi dây của toàn bộ preset khi bật autoRoute đều tuyệt đối trực giao
  for (const preset of CIRCUIT_PRESETS) {
    const comps: Record<string, CircuitComponent> = {};
    for (const c of preset.project.components) comps[c.id] = c;
    const polylines = computeAllWirePolylines(preset.project.wires, comps, true);
    for (const w of preset.project.wires) {
      const pts = polylines[w.id];
      if (!pts || pts.length < 2) continue;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const isHoriz = Math.abs(a.y - b.y) < 0.5;
        const isVert = Math.abs(a.x - b.x) < 0.5;
        assert.ok(
          isHoriz || isVert,
          `Dây ${w.id} trong ${preset.id} bị xéo: (${a.x},${a.y}) -> (${b.x},${b.y})`
        );
      }
    }
  }

  // 2. Bố cục kéo thả giống ảnh thực tế: BN1 dưới trái M1, SW1 -> YV1, PS1 -> YV1, TK1 -> YV1
  const layout: Record<string, CircuitComponent> = {
    cb1: { id: 'cb1', type: 'cb_1p', x: 160, y: 260, rotation: 0, properties: {} },
    m1: { id: 'm1', type: 'motor_1p', x: 160, y: 420, rotation: 0, properties: { motorHead: 'pump' } },
    ps1: { id: 'ps1', type: 'power_supply', x: 520, y: 120, rotation: 0, properties: {} },
    sw1: { id: 'sw1', type: 'switch', x: 380, y: 310, rotation: 0, properties: {} },
    yv1: { id: 'yv1', type: 'solenoid_valve', x: 600, y: 400, rotation: 0, properties: {} },
    bn1: { id: 'bn1', type: 'underground_tank', x: 120, y: 660, rotation: 0, properties: {} },
    tk1: { id: 'tk1', type: 'water_tank', x: 400, y: 580, rotation: 0, properties: {} },
  };
  const wires: Wire[] = [
    { id: 'cb_l', from: { componentId: 'cb1', pin: 'l_out' }, to: { componentId: 'm1', pin: 'l' }, color: '#ef4444' },
    { id: 'cb_n', from: { componentId: 'cb1', pin: 'n_out' }, to: { componentId: 'm1', pin: 'n' }, color: '#94a3b8' },
    { id: 'ps_sw', from: { componentId: 'ps1', pin: 'pos' }, to: { componentId: 'sw1', pin: 'p1' }, color: '#f97316' },
    { id: 'sw_yv', from: { componentId: 'sw1', pin: 'p2' }, to: { componentId: 'yv1', pin: 'a1' }, color: '#f97316' },
    { id: 'ps_yv', from: { componentId: 'ps1', pin: 'neg' }, to: { componentId: 'yv1', pin: 'a2' }, color: '#94a3b8' },
    { id: 'bn_m1', kind: 'pipe', from: { componentId: 'bn1', pin: 'out' }, to: { componentId: 'm1', pin: 'p_in' }, color: '#0284c7' },
    { id: 'm1_tk', kind: 'pipe', from: { componentId: 'm1', pin: 'p_out' }, to: { componentId: 'tk1', pin: 'in' }, color: '#0ea5e9' },
    { id: 'tk_yv', kind: 'pipe', from: { componentId: 'tk1', pin: 'out' }, to: { componentId: 'yv1', pin: 'in' }, color: '#06b6d4' },
  ];
  const poly = computeAllWirePolylines(wires, layout, true);
  // Kiểm tra ống hút BN1 -> M1 chỉ cần 1 góc L sạch sẽ (không giật bậc 6px)
  assert.equal(poly.bn_m1.length, 3, `bn_m1 phải đi chữ L 1 góc gọn đẹp, thực tế: ${JSON.stringify(poly.bn_m1)}`);
  // SW1 -> YV1 chỉ cần 1 góc L sạch sẽ
  assert.equal(poly.sw_yv.length, 3, `sw_yv phải đi chữ L 1 góc gọn đẹp, thực tế: ${JSON.stringify(poly.sw_yv)}`);
  // Mọi đoạn đều vuông góc 90 độ tuyệt đối
  for (const w of wires) {
    const pts = poly[w.id];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      assert.ok(
        Math.abs(a.x - b.x) < 0.5 || Math.abs(a.y - b.y) < 0.5,
        `Dây ${w.id} không vuông góc: (${a.x},${a.y}) -> (${b.x},${b.y})`
      );
    }
  }
});

test('di chuyển và xóa wire_junction cập nhật đầu dây và dọn tham chiếu an toàn', async () => {
  const { useCircuitStore } = await import('../store/useCircuitStore');
  const store = useCircuitStore.getState();
  store.clearAll();

  const bId = store.addComponent('battery_9v', 100, 200);
  const rId = store.addComponent('resistor', 400, 200);
  store.addWire(
    { componentId: bId, pin: 'pos' },
    { componentId: rId, pin: 'p1' }
  );
  const origWire = useCircuitStore.getState().wires[0];
  assert.ok(origWire);

  const juncId = useCircuitStore.getState().insertJunctionOnWire(origWire.id, 240, 200, false);
  assert.ok(juncId, 'Phải tạo được Nút nối trên dây');

  // Chọn và di chuyển Nút nối
  useCircuitStore.getState().moveComponent(juncId, 260, 140, true);
  const moved = useCircuitStore.getState().components.find((c) => c.id === juncId);
  assert.ok(moved);
  assert.equal(moved.x, 260);
  assert.equal(moved.y, 140);

  // Kiểm tra dây nối vào nút vẫn hợp lệ và bám đúng tọa độ nút mới
  const connected = useCircuitStore.getState().wires.filter(
    (w) => w.from.componentId === juncId || w.to.componentId === juncId
  );
  assert.equal(connected.length, 2);
  const compsRec: Record<string, CircuitComponent> = {};
  for (const c of useCircuitStore.getState().components) compsRec[c.id] = c;
  const polyMap = computeAllWirePolylines(useCircuitStore.getState().wires, compsRec, false);
  assert.ok(polyMap[connected[0].id].some((pt) => pt.x === 260 && pt.y === 140));

  // Xóa Nút nối -> dọn sạch dây dính tới nút nối
  useCircuitStore.getState().deleteComponent(juncId);
  assert.equal(useCircuitStore.getState().components.some((c) => c.id === juncId), false);
  assert.equal(
    useCircuitStore.getState().wires.some(
      (w) => w.from.componentId === juncId || w.to.componentId === juncId
    ),
    false
  );
});

test('formatCurrent không in -0.0 mA giả và hiển thị chính xác dòng nhỏ µA/mA', () => {
  assert.equal(formatCurrent(-0.0000002), '0.0 mA');
  assert.equal(formatCurrent(-0.0), '0.0 mA');
  assert.equal(formatCurrent(-0.00002), '-0.02 mA');
  assert.equal(formatCurrent(0.000023), '0.02 mA');
  assert.equal(formatCurrent(0.0000045), '4.5 µA');
  assert.ok(!formatCurrent(-0.0000015).startsWith('-0.0'));
});

test('mạch LDR + NPN hiển thị dòng chảy ở nhánh dòng nhỏ và D1 tách khỏi nhãn Q1', () => {
  const preset = CIRCUIT_PRESETS.find((p) => p.id === 'ldr_npn_auto_light');
  assert.ok(preset, 'Phải có preset ldr_npn_auto_light');

  const d1 = preset.project.components.find((c) => c.id === 'led_1');
  const q1 = preset.project.components.find((c) => c.id === 'q_1');
  assert.ok(d1 && q1);
  assert.ok(q1.y - d1.y >= 240, 'Đèn D1 phải cách Q1 đủ thoáng để không đè nhãn C/B/E/A/K');

  const sim = solveCircuit(preset.project.components, preset.project.wires);
  const wLdr = sim.wires['w3'];
  assert.ok(wLdr, 'Phải có kết quả dây w3 (nhánh LDR/Base)');
  assert.ok(Math.abs(wLdr.current) >= 1e-6, 'Nhánh LDR phải có dòng điện thực >= 1 µA');
  assert.equal(wLdr.active, true, 'Dây nhánh dòng nhỏ phải có active = true để hiển thị hạt dòng chảy');
});

test('syncOutdatedPresetGroups tự nâng cấp bản lưu cũ mach_den_tu_dong_ldr_npn (3 LK · 0 dây)', () => {
  const oldStub = {
    id: 'grp_old',
    name: 'mach_den_tu_dong_ldr_npn',
    createdAt: 1,
    components: [
      { id: 'a', type: 'battery_9v' as const, x: 0, y: 0, rotation: 0, properties: {} },
      { id: 'b', type: 'resistor' as const, x: 80, y: 0, rotation: 0, properties: {} },
      { id: 'c', type: 'led' as const, x: 160, y: 0, rotation: 0, properties: {} },
    ],
    wires: [],
  };
  const synced = syncOutdatedPresetGroups([oldStub], CIRCUIT_PRESETS);
  assert.equal(synced.changed, true);
  assert.equal(synced.groups[0].components.length, 6);
  assert.equal(synced.groups[0].wires.length, 8);
});

test('đủ 15 linh kiện mở rộng V2 trong COMPONENT_DEFS, PALETTE_GROUPS, PCB_PREFIX_MAP và tìm kiếm được', () => {
  const newTypes: ComponentType[] = [
    'esp32',
    'oled_ssd1306',
    'opamp_lm358',
    'comparator_lm393',
    'ic_74hc595',
    'ic_cd4017',
    'ic_cd4511',
    'driver_l298n',
    'dht22',
    'crystal',
    'varistor_mov',
    'estop_button',
    'pilot_lamp',
    'vfd_drive',
    'submersible_pump_dc',
  ];
  const paletteSet = new Set(PALETTE_GROUPS.flatMap((g) => g.items));
  for (const t of newTypes) {
    assert.ok(COMPONENT_DEFS[t], `Thiếu định nghĩa COMPONENT_DEFS.${t}`);
    assert.ok(paletteSet.has(t), `Thiếu ${t} trong PALETTE_GROUPS`);
    assert.notEqual(getDesignatorPrefix(t), 'X', `Thiếu tiền tố PCB cho ${t}`);
  }
  assert.ok(searchComponents('may bom').some((d) => d.type === 'submersible_pump_dc'));
  assert.ok(searchComponents('esp8266').some((d) => d.type === 'esp32'));
  assert.ok(searchComponents('bien tan').some((d) => d.type === 'vfd_drive'));
  assert.ok(searchComponents('7447').some((d) => d.type === 'ic_cd4511'));
  assert.ok(searchComponents('l293d').some((d) => d.type === 'driver_l298n'));
  assert.ok(searchComponents('dht11').some((d) => d.type === 'dht22'));
  assert.ok(searchComponents('e-stop').some((d) => d.type === 'estop_button'));

  // Mô phỏng nhanh máy bơm chìm DC 12V hút từ bể ngầm và cấp nguồn trực tiếp
  const sim = solveCircuit(
    [
      { id: 'bat', type: 'power_supply', x: 0, y: 0, rotation: 0, properties: { voltage: 12 } },
      { id: 'pump', type: 'submersible_pump_dc', x: 160, y: 0, rotation: 0, properties: { ratedVoltage: 12, ratedPower: 18 } },
      { id: 'tank', type: 'underground_tank', x: 160, y: 160, rotation: 0, properties: { infiniteSource: true } },
    ],
    [
      { id: 'w1', from: { componentId: 'bat', pin: 'pos' }, to: { componentId: 'pump', pin: 'pos' }, color: '#ef4444' },
      { id: 'w2', from: { componentId: 'bat', pin: 'neg' }, to: { componentId: 'pump', pin: 'neg' }, color: '#334155' },
      { id: 'p1', kind: 'pipe', from: { componentId: 'tank', pin: 'out' }, to: { componentId: 'pump', pin: 'p_in' }, color: '#0284c7' },
    ]
  );
  assert.equal(sim.components.pump.status, 'running');
  assert.ok((sim.components.pump.pressureBar ?? 0) > 0.5);
});

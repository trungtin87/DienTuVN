import assert from 'node:assert/strict';
import test from 'node:test';
import { CIRCUIT_PRESETS, MCU_CALCULATOR_BLOCKLY_STATE } from './presets';
import { solveCircuit } from './solver';
import { compileBlocklyWorkspace, McuBlocklyRunner } from './blocklyRuntime';
import { generateArduinoCppFromBlockly } from './arduinoBlockly';
import { generatePlcLadderText, generatePlcStructuredText } from './plcBlockly';
import { buildCircuitBom, resolveTitleBlock } from '../utils/exportCircuit';
import { parseProjectJson } from '../utils/storage';

test('Mạch mẫu tổng hợp PLC + Bể ngầm, Bơm nước & Van péc hoạt động đầy đủ và không lỗi chập', () => {
  const preset = CIRCUIT_PRESETS.find((p) => p.id === 'plc_hydraulic_mech_combo');
  assert.ok(preset, 'Phải có preset plc_hydraulic_mech_combo');

  const res = solveCircuit(preset.project.components, preset.project.wires);

  // Động cơ bơm 1 pha quay & sinh áp suất thủy lực
  assert.ok((res.components.m1p_pump.motorSpeed ?? 0) > 0.1, 'Bơm M1 phải quay khi đóng CB');
  assert.ok((res.components.m1p_pump.pressureBar ?? 0) > 0.5, 'Bơm M1 phải tạo áp suất nước');

  // Van điện từ 24V mở & péc tưới phun nước
  assert.equal(res.components.sv_1.valveOpen, true, 'Van điện từ 24V phải mở');
  assert.ok((res.components.pr_1.flowRateLph ?? 0) > 10, 'Péc tưới phải có lưu lượng phun > 10 L/h');

  // Không còn linh kiện hay dây đai cơ khí trong mạch mẫu
  assert.ok(!preset.project.components.some((c) => c.id.startsWith('mr_')));
  assert.equal(preset.project.components.find((c) => c.id === 'tk_sump')?.type, 'underground_tank');

  // Kiểm tra chương trình PLC đi kèm
  assert.ok(preset.project.plcBlocklyState, 'Phải kèm plcBlocklyState');
  const st = generatePlcStructuredText(preset.project.plcBlocklyState ?? null);
  const ld = generatePlcLadderText(preset.project.plcBlocklyState ?? null);
  assert.match(st, /PROGRAM TuoiTuDong/);
  assert.match(st, /TON/);
  assert.match(ld, /R1:/);

  // Không có cảnh báo quá áp ống, cháy linh kiện hoặc bơm chạy khô
  const critical = res.warnings.filter(
    (w) =>
      w.code === 'pipe_overpressure' ||
      w.code === 'wire_burned' ||
      w.code === 'pump_dry_run'
  );
  assert.equal(critical.length, 0, `Không được có lỗi nghiêm trọng: ${JSON.stringify(critical)}`);

  // Kiểm tra bể nước ngầm có áp tĩnh đầu ra = 0 bar, chỉ có 1 cổng OUT và ống hút có lưu lượng đúng chiều
  assert.equal(res.components.tk_sump.pressureBar, 0, 'Bể nước ngầm không tự sinh áp trọng lực đầu ra');
  assert.ok((res.wires.wp_suction?.flowRateLph ?? 0) > 100, 'Ống hút nối bể ngầm vào cổng IN phải có lưu lượng');
  assert.equal(res.wires.wp_suction?.reverseFlow, false, 'Ống hút nối tk_sump:out -> m1p_pump:p_in phải chảy thuận (reverseFlow=false)');
  assert.ok((res.wires.wp2?.flowRateLph ?? 0) > 100, 'Ống trung gian wp2 (tk_1:out -> sv_1:in) phải có lưu lượng khi van mở');
  assert.equal(res.wires.wp2?.reverseFlow, false, 'wp2 chảy thuận từ bồn ra van điện từ');
  assert.equal(
    res.components.sv_1.flowRateLph,
    res.components.pr_1.flowRateLph,
    'Lưu lượng qua van điện từ phải khớp lưu lượng péc tưới phía sau'
  );

  // Nếu người dùng vẽ ngược ống hút từ m1p_pump:p_in -> tk_sump:out, engine phải đánh dấu reverseFlow = true
  const reversedSuctionWires = preset.project.wires.map((w) =>
    w.id === 'wp_suction'
      ? { ...w, from: w.to, to: w.from }
      : w
  );
  const revRes = solveCircuit(preset.project.components, reversedSuctionWires);
  assert.equal(
    revRes.wires.wp_suction?.reverseFlow,
    true,
    'Ống hút vẽ ngược (p_in -> out) phải được đánh dấu reverseFlow=true để nước vẫn chảy từ bể ngầm vào bơm'
  );

  // Khi đóng van điện từ (mở công tắc sw_vlv), wp2 giữ áp tĩnh nhưng lưu lượng = 0
  const closedValveComps = preset.project.components.map((c) =>
    c.id === 'sw_vlv' ? { ...c, properties: { ...c.properties, closed: false } } : c
  );
  const closedValveRes = solveCircuit(closedValveComps, preset.project.wires);
  assert.equal(closedValveRes.components.sv_1.valveOpen, false, 'Van điện từ phải đóng khi ngắt công tắc');
  assert.equal(closedValveRes.wires.wp2.flowRateLph, 0, 'wp2 không có dòng chảy khi van đóng');
  assert.equal(closedValveRes.components.sv_1.flowRateLph, 0, 'Lưu lượng qua van đóng phải bằng 0');
  assert.ok(closedValveRes.wires.wp2.pressureBar! > 0.2, 'wp2 vẫn giữ áp suất thủy tĩnh từ bồn TK1');

  // Chạy mô phỏng theo thời gian thực (dt = 2s x 5 bước): bể ngầm vô cực ∞ luôn giữ 100%, bồn TK1 phải TĂNG mực nước
  let levels: Record<string, number> = { tk_sump: 100, tk_1: 75 };
  let steppedRes = res;
  for (let i = 0; i < 5; i++) {
    steppedRes = solveCircuit(preset.project.components, preset.project.wires, {
      dt: 2,
      tankLevels: levels,
    });
    assert.ok(steppedRes.nextTankLevels, 'solveCircuit phải trả về nextTankLevels');
    levels = { ...steppedRes.nextTankLevels };
  }
  assert.equal(steppedRes.components.tk_sump.waterLevelPct, 100, 'Bể ngầm vô cực không bao giờ tụt mực nước');
  assert.ok(
    (steppedRes.components.tk_1.waterLevelPct ?? 0) > 80,
    `Bơm chạy (lưu lượng vào > ra) phải làm bồn TK1 tăng từ 75% lên > 80% (nhận ${steppedRes.components.tk_1.waterLevelPct}%)`
  );

  // Tắt bơm (mở CB) và giữ van péc tưới mở: bồn TK1 phải TỤT mực nước xuống dưới 75%
  const pumpOffComps = preset.project.components.map((c) =>
    c.id === 'cb1_1' ? { ...c, properties: { ...c.properties, closed: false } } : c
  );
  let drainLevels: Record<string, number> = { tk_sump: 100, tk_1: 75 };
  let drainRes = steppedRes;
  for (let i = 0; i < 5; i++) {
    drainRes = solveCircuit(pumpOffComps, preset.project.wires, {
      dt: 2,
      tankLevels: drainLevels,
    });
    drainLevels = { ...(drainRes.nextTankLevels ?? drainLevels) };
  }
  assert.ok(
    (drainRes.components.tk_1.waterLevelPct ?? 100) < 72,
    `Khi tắt bơm và mở péc tưới, bồn TK1 phải tụt từ 75% xuống < 72% (nhận ${drainRes.components.tk_1.waterLevelPct}%)`
  );

  // Khi bồn TK1 cạn sạch (0%), péc tưới phải ngừng phun
  const emptyTankRes = solveCircuit(pumpOffComps, preset.project.wires, {
    dt: 0,
    tankLevels: { tk_sump: 100, tk_1: 0 },
  });
  assert.equal(emptyTankRes.components.pr_1.flowRateLph, 0, 'Bồn cạn 0% thì péc tưới phải ngừng phun');

  // Tăng công suất bơm M1 từ 750W lên 3000W (vẫn dưới dòng cắt CB 16A) -> vỡ ống HDPE Ø32 t=2.0mm (6.3 bar) & tụt áp hạ lưu
  const highPowerComps = preset.project.components.map((c) =>
    c.id === 'm1p_pump' ? { ...c, properties: { ...c.properties, ratedPower: 3000 } } : c
  );
  const burstRes = solveCircuit(highPowerComps, preset.project.wires);
  assert.equal(burstRes.trippedCbIds.length, 0, 'Ở 3000W (~13.5A) CB 16A chưa nhảy để thấy rõ vỡ ống');
  assert.ok(
    (burstRes.components.m1p_pump.pressureBar ?? 0) > (res.components.m1p_pump.pressureBar ?? 0) * 1.7,
    'Tăng công suất bơm lên 3000W phải tăng áp suất mạnh'
  );
  assert.ok(
    (burstRes.components.m1p_pump.headM ?? 0) > 65,
    'Cột nước đầu bơm 3000W phải > 65m'
  );
  assert.equal(burstRes.wires.wp1.pipeBurst, true, 'Ống HDPE Ø32 t=2.0mm (6.3 bar) phải vỡ khi bơm 3000W');
  assert.ok(
    burstRes.warnings.some((w) => w.code === 'pipe_overpressure' && w.wireId === 'wp1'),
    'Phải có cảnh báo pipe_overpressure trỏ đúng ống wp1 bị vỡ'
  );
  assert.ok(
    (burstRes.wires.wp1.frictionLossBar ?? 0) > 0,
    'Phải tính tổn hao ma sát Darcy-Weisbach trên đường ống'
  );

  // Kiểm tra cô lập sự cố vỡ ống: một nhánh ống khác bị vỡ không được làm giảm lưu lượng bồn TK1
  const twoBranchComps = [
    ...preset.project.components,
    {
      id: 'tk_extra',
      type: 'water_tank' as const,
      x: 1300,
      y: 220,
      rotation: 0,
      properties: { tankVolumeLiters: 500, tankElevationM: 4, waterLevelPct: 80, label: 'Bồn phụ' },
    },
    {
      id: 'sv_extra',
      type: 'solenoid_valve' as const,
      x: 1450,
      y: 220,
      rotation: 0,
      properties: { coilVoltage: 24, valveOrificeMm: 15, maxPressureBar: 10, label: 'Van phụ' },
    },
  ];
  const twoBranchWires = [
    ...preset.project.wires,
    {
      id: 'wp_extra_burst',
      kind: 'pipe' as const,
      pipeMaterial: 'hdpe' as const,
      pipeDiameterMm: 63,
      pipeWallMm: 1.5, // chịu áp rất thấp (< 2 bar)
      pipeMaxPressureBar: 0.1,
      from: { componentId: 'tk_extra', pin: 'out' },
      to: { componentId: 'sv_extra', pin: 'in' },
      color: '#0284c7',
    },
  ];
  const isolatedRes = solveCircuit(twoBranchComps, twoBranchWires, {
    dt: 0,
    tankLevels: { tk_sump: 100, tk_1: 75, tk_extra: 80 },
  });
  assert.equal(isolatedRes.wires.wp_extra_burst.pipeBurst, true, 'Ống nhánh phụ phải vỡ');
  assert.equal(
    isolatedRes.components.tk_1.flowRateLph,
    res.components.tk_1.flowRateLph,
    'Sự cố vỡ ống ở nhánh khác không được làm tụt lưu lượng vào bồn TK1'
  );

  // Khi tắt chế độ vô cực và bể ngầm cạn (0%), bơm M1 phải ngừng tạo áp và cảnh báo chạy khô
  const emptySumpComps = preset.project.components.map((c) =>
    c.id === 'tk_sump'
      ? { ...c, properties: { ...c.properties, infiniteSource: false, waterLevelPct: 0 } }
      : c
  );
  const dryRes = solveCircuit(emptySumpComps, preset.project.wires);
  assert.equal(dryRes.components.m1p_pump.pressureBar, 0, 'Bơm không được tạo áp khi bể ngầm cạn');
  assert.ok(
    dryRes.warnings.some((w) => w.code === 'pump_dry_run' && w.componentId === 'm1p_pump'),
    'Phải cảnh báo pump_dry_run khi bể nước ngầm cạn'
  );

  // Khi ngắt ống hút IN khỏi bể ngầm, bơm M1 cũng không có nước đầu ra
  const noSuctionWires = preset.project.wires.filter((w) => w.id !== 'wp_suction');
  const noInRes = solveCircuit(preset.project.components, noSuctionWires);
  assert.equal(noInRes.components.m1p_pump.pressureBar, 0, 'Bơm tháo ống IN phải có áp = 0');
  assert.equal(noInRes.components.m1p_pump.flowRateLph, 0, 'Bơm tháo ống IN phải có lưu lượng = 0');
  assert.ok(
    noInRes.warnings.some((w) => w.code === 'pump_dry_run' && w.componentId === 'm1p_pump'),
    'Phải cảnh báo pump_dry_run khi tháo ống hút IN'
  );
});

test('Mạch mẫu MCU Máy tính bỏ túi tính đúng +, -, x, / và báo lỗi chia cho 0 trên LCD', () => {
  const preset = CIRCUIT_PRESETS.find((p) => p.id === 'mcu_pocket_calculator_lcd');
  assert.ok(preset, 'Phải có preset mcu_pocket_calculator_lcd');

  const runner = new McuBlocklyRunner(compileBlocklyWorkspace(MCU_CALCULATOR_BLOCKLY_STATE));

  // Kiểm tra ADC A0/A1/A2 từ solver
  const sim = solveCircuit(preset.project.components, preset.project.wires, {
    transient: { capacitorVoltages: {}, mcuStates: { uno_1: runner.state } },
  });
  assert.equal(sim.components.lcd_1.status, 'on', 'LCD 16x2 phải được cấp nguồn 5V');
  const a0 = sim.components.uno_1.analogReads?.a0 ?? 0;
  const a1 = sim.components.uno_1.analogReads?.a1 ?? 0;
  const a2 = sim.components.uno_1.analogReads?.a2 ?? 0;
  assert.ok(a0 > 350 && a0 < 500, `A0 phải xấp xỉ 42% (nhận ${a0})`);
  assert.ok(a1 > 130 && a1 < 240, `A1 phải xấp xỉ 18% (nhận ${a1})`);
  assert.ok(a2 < 200, `A2 phải ở vùng phép cộng (nhận ${a2})`);

  // Phép cộng: 41 + 17 = 58
  runner.step(0.1, a0, { a1, a2: 100 });
  const expectedA = Math.trunc((a0 * 99) / 1023);
  const expectedB = Math.trunc((a1 * 99) / 1023);
  assert.equal(runner.state.lcdLines[0], `TINH: ${expectedA}+${expectedB}`);
  assert.equal(runner.state.lcdLines[1], `= ${expectedA + expectedB}`);
  assert.equal(runner.state.digitalOut.d2, false, 'Không báo lỗi khi cộng');

  // Phép trừ: 50 - 20 = 30
  runner.step(0.1, 520, { a1: 210, a2: 350 });
  const aSub = Math.trunc((520 * 99) / 1023);
  const bSub = Math.trunc((210 * 99) / 1023);
  assert.equal(runner.state.lcdLines[0], `TINH: ${aSub}-${bSub}`);
  assert.equal(runner.state.lcdLines[1], `= ${aSub - bSub}`);

  // Phép nhân: 12 * 10 = 120
  runner.step(0.1, 130, { a1: 110, a2: 600 });
  const aMul = Math.trunc((130 * 99) / 1023);
  const bMul = Math.trunc((110 * 99) / 1023);
  assert.equal(runner.state.lcdLines[0], `TINH: ${aMul}x${bMul}`);
  assert.equal(runner.state.lcdLines[1], `= ${aMul * bMul}`);

  // Phép chia hợp lệ
  runner.step(0.1, 104, { a1: 31, a2: 900 });
  const aDiv = Math.trunc((104 * 99) / 1023);
  const bDiv = Math.trunc((31 * 99) / 1023);
  assert.equal(runner.state.lcdLines[0], `TINH: ${aDiv}/${bDiv}`);
  assert.equal(runner.state.lcdLines[1], `= ${Math.round((aDiv / bDiv) * 100) / 100}`);
  assert.equal(runner.state.digitalOut.d2, false);

  // Phép chia cho 0 -> bật LED đỏ D2 và báo lỗi LCD
  runner.step(0.1, 500, { a1: 0, a2: 950 });
  assert.equal(runner.state.lcdLines[1], '= Loi chia 0!');
  assert.equal(runner.state.digitalOut.d2, true, 'Phải bật LED đỏ D2 khi chia cho 0');

  // Mã Arduino C++ sinh ra sạch & chứa thư viện LCD + analogRead
  const cpp = generateArduinoCppFromBlockly(MCU_CALCULATOR_BLOCKLY_STATE);
  assert.match(cpp, /#include <LiquidCrystal\.h>/);
  assert.match(cpp, /analogRead\(A0\)/);
  assert.match(cpp, /analogRead\(A1\)/);
  assert.match(cpp, /analogRead\(A2\)/);
});

test('Phao điện chống tràn / chống cạn tự động đóng cắt máy bơm AC 220V theo độ trễ (hysteresis)', () => {
  const baseComps = [
    { id: 'ac1', type: 'ac_source_1p' as const, x: 100, y: 180, rotation: 0, properties: { voltage: 220, frequency: 50 } },
    {
      id: 'fs1',
      type: 'float_switch' as const,
      x: 280,
      y: 180,
      rotation: 0,
      properties: { floatMode: 'fill' as const, targetTankId: 'tk1', floatLowPct: 30, floatHighPct: 90 },
    },
    {
      id: 'm1',
      type: 'motor_1p' as const,
      x: 460,
      y: 180,
      rotation: 0,
      properties: { ratedPower: 750, motorHead: 'pump' as const },
    },
    {
      id: 'bn1',
      type: 'underground_tank' as const,
      x: 460,
      y: 360,
      rotation: 0,
      properties: { infiniteSource: true, waterLevelPct: 100 },
    },
    {
      id: 'tk1',
      type: 'water_tank' as const,
      x: 680,
      y: 180,
      rotation: 0,
      properties: { tankVolumeLiters: 1000, tankElevationM: 4, waterLevelPct: 25 },
    },
  ];
  const baseWires = [
    { id: 'we1', from: { componentId: 'ac1', pin: 'l' }, to: { componentId: 'fs1', pin: 'com' }, color: '#ef4444' },
    { id: 'we2', from: { componentId: 'fs1', pin: 'no' }, to: { componentId: 'm1', pin: 'l' }, color: '#ef4444' },
    { id: 'we3', from: { componentId: 'ac1', pin: 'n' }, to: { componentId: 'm1', pin: 'n' }, color: '#334155' },
    { id: 'wp1', kind: 'pipe' as const, from: { componentId: 'bn1', pin: 'out' }, to: { componentId: 'm1', pin: 'p_in' }, color: '#0369a1' },
    { id: 'wp2', kind: 'pipe' as const, from: { componentId: 'm1', pin: 'p_out' }, to: { componentId: 'tk1', pin: 'in' }, color: '#0284c7' },
  ];

  // Bồn đang cạn (25% <= 30%): phao ĐÓNG -> bơm chạy
  const rLow = solveCircuit(baseComps, baseWires, { dt: 0, tankLevels: { bn1: 100, tk1: 25 }, floatSwitchStates: {} });
  assert.equal(rLow.components.fs1.status, 'closed', 'Dưới 30%, phao chống tràn phải đóng COM-NO');
  assert.ok((rLow.components.m1.pressureBar ?? 0) > 1, 'Bơm phải chạy khi phao đóng');

  // Mực dâng lên giữa khoảng trễ (60%): giữ nguyên trạng thái ĐÓNG
  const rMidRise = solveCircuit(baseComps, baseWires, { dt: 0, tankLevels: { bn1: 100, tk1: 60 }, floatSwitchStates: rLow.nextFloatSwitchStates });
  assert.equal(rMidRise.components.fs1.status, 'closed', 'Ở 60% khi đang bơm lên, phao giữ đóng (hysteresis)');
  assert.ok((rMidRise.components.m1.pressureBar ?? 0) > 1, 'Bơm tiếp tục chạy');

  // Đạt ngưỡng đầy (92% >= 90%): phao NGẮT -> bơm dừng
  const rFull = solveCircuit(baseComps, baseWires, { dt: 0, tankLevels: { bn1: 100, tk1: 92 }, floatSwitchStates: rMidRise.nextFloatSwitchStates });
  assert.equal(rFull.nextFloatSwitchStates?.fs1, false, 'Đạt >=90%, nextFloatSwitchStates phải ngắt');
  const rAfterFull = solveCircuit(baseComps, baseWires, { dt: 0, tankLevels: { bn1: 100, tk1: 92 }, floatSwitchStates: rFull.nextFloatSwitchStates });
  assert.equal(rAfterFull.components.fs1.status, 'open', 'Đầy bồn thì tiếp điểm COM-NO phải mở');
  assert.equal(rAfterFull.components.m1.pressureBar, 0, 'Bơm phải dừng hẳn khi phao ngắt chống tràn');

  // Mực rút về giữa khoảng trễ (60%): vẫn GIỮ NGẮT cho tới khi <=30%
  const rMidDrop = solveCircuit(baseComps, baseWires, { dt: 0, tankLevels: { bn1: 100, tk1: 60 }, floatSwitchStates: rAfterFull.nextFloatSwitchStates });
  assert.equal(rMidDrop.components.fs1.status, 'open', 'Ở 60% khi đang rút nước, phao giữ ngắt (chống nhấp nhả)');
  assert.equal(rMidDrop.components.m1.pressureBar, 0, 'Bơm chưa được bật lại ở 60%');

  // Chế độ chống cạn (drain): bể ngầm hết nước (<=30%) thì ngắt bơm
  const drainComps = baseComps.map((c) => {
    if (c.id === 'bn1') return { ...c, properties: { ...c.properties, infiniteSource: false, waterLevelPct: 10 } };
    if (c.id === 'fs1') return { ...c, properties: { floatMode: 'drain' as const, targetTankId: 'bn1', floatLowPct: 20, floatHighPct: 60 } };
    return c;
  });
  const rDrainCut = solveCircuit(drainComps, baseWires, { dt: 0, tankLevels: { bn1: 10, tk1: 50 }, floatSwitchStates: { fs1: true } });
  assert.equal(rDrainCut.components.fs1.status, 'open', 'Chế độ chống cạn: bể ngầm 10% <= 20% phải ngắt bơm');
  assert.equal(rDrainCut.components.m1.pressureBar, 0, 'Bơm bị ngắt bảo vệ chạy khô');
});

test('Preset ac_pump_float_switch_auto + nhiệt nguồn AC thực tế + suy hao dây AC & ống nước theo chiều dài', () => {
  const preset = CIRCUIT_PRESETS.find((p) => p.id === 'ac_pump_float_switch_auto');
  assert.ok(preset, 'Phải có preset ac_pump_float_switch_auto');

  const shortRes = solveCircuit(preset.project.components, preset.project.wires, {
    dt: 0,
    tankLevels: { tk_sump: 100, tk_high: 25 },
  });
  // Nguồn AC cấp bơm 750W (~3.4A) phải có nhiệt độ thực tế quanh nhiệt độ phòng, KHÔNG vọt lên 140°C
  const acTemp = shortRes.components.ac_1.temperatureC ?? 999;
  assert.ok(acTemp >= 25 && acTemp < 45, `Nhiệt độ nguồn AC phải thực tế (< 45°C), nhận ${acTemp}°C`);
  assert.equal(shortRes.components.fs_1.status, 'closed', 'Mực 25% <= 30% thì phao FS1 đóng cấp bơm');
  assert.ok((shortRes.components.m_pump.pressureBar ?? 0) > 1.5, 'Bơm M1 phải tạo áp tốt');

  // Kéo dài dây AC (200m, 0.5mm²) -> sụt áp lớn, giảm điện áp, tốc độ và áp suất bơm
  const longAcWires = preset.project.wires.map((w) =>
    w.id === 'w_fs_out' || w.id === 'w_n2'
      ? { ...w, gaugeMm2: 0.5 as const, lengthM: 200 }
      : w
  );
  const longAcRes = solveCircuit(preset.project.components, longAcWires, {
    dt: 0,
    tankLevels: { tk_sump: 100, tk_high: 25 },
  });
  assert.ok((longAcRes.wires.w_fs_out.resistanceOhm ?? 0) > 6, 'Dây Cu 200m 0.5mm² phải có điện trở ~7Ω');
  assert.ok((longAcRes.wires.w_fs_out.voltageDropV ?? 0) > 15, 'Dây AC 200m phải sụt áp > 15V');
  assert.ok((longAcRes.wires.w_fs_out.powerLossW ?? 0) > 30, 'Phải tính tổn hao I²*R trên dây AC');
  assert.ok(
    longAcRes.components.m_pump.voltageDrop < shortRes.components.m_pump.voltageDrop - 25,
    'Điện áp đặt vào bơm phải tụt mạnh khi kéo dây dài'
  );
  assert.ok(
    (longAcRes.components.m_pump.pressureBar ?? 0) < (shortRes.components.m_pump.pressureBar ?? 0),
    'Sụt áp dây AC làm bơm yếu hơn và giảm áp lực nước'
  );

  // Kéo dài đường ống đẩy (150m PVC Ø25 dày 2.0mm) -> tăng tổn hao ma sát và giảm áp vào bồn/péc
  const longPipeWires = preset.project.wires.map((w) =>
    w.id === 'wp_discharge'
      ? { ...w, pipeMaterial: 'pvc' as const, pipeDiameterMm: 25, pipeWallMm: 2.0, lengthM: 150 }
      : w
  );
  const longPipeRes = solveCircuit(preset.project.components, longPipeWires, {
    dt: 0,
    tankLevels: { tk_sump: 100, tk_high: 25 },
  });
  assert.ok(
    (longPipeRes.wires.wp_discharge.frictionLossBar ?? 0) >
      (shortRes.wires.wp_discharge.frictionLossBar ?? 0) + 1.0,
    'Ống dài 150m Ø25 phải suy hao ma sát lớn hơn hẳn ống mặc định'
  );

  // Đặt chiều dài ống = 0 -> bỏ qua ma sát (0 bar)
  const zeroPipeWires = preset.project.wires.map((w) =>
    w.id === 'wp_discharge' ? { ...w, lengthM: 0 } : w
  );
  const zeroPipeRes = solveCircuit(preset.project.components, zeroPipeWires, {
    dt: 0,
    tankLevels: { tk_sump: 100, tk_high: 25 },
  });
  assert.equal(zeroPipeRes.wires.wp_discharge.frictionLossBar, 0, 'lengthM = 0 phải có sụt áp ma sát = 0');
  assert.ok(
    longAcRes.warnings.some((w) => w.code === 'wire_voltage_drop' && w.wireId === 'w_fs_out'),
    'Phải phát cảnh báo wire_voltage_drop khi sụt áp dây AC >= 10V'
  );
  assert.ok(
    longPipeRes.warnings.some((w) => w.code === 'pipe_high_loss' && w.wireId === 'wp_discharge'),
    'Phải phát cảnh báo pipe_high_loss khi tổn thất ma sát ống >= 0.6 bar'
  );
});

test('BOM tách riêng dây dẫn điện và đường ống nước, mặc định khung bản vẽ DIENTUVN / Bùi Trung Tín', () => {
  const preset = CIRCUIT_PRESETS.find((p) => p.id === 'ac_pump_float_switch_auto');
  assert.ok(preset, 'Phải có preset ac_pump_float_switch_auto');

  const tb = resolveTitleBlock(preset.project);
  assert.equal(tb.organization, 'DIENTUVN');
  assert.equal(tb.author, 'Bùi Trung Tín (f5tc5t87)');

  const customized = {
    ...preset.project,
    plcBlocklyState: { blocks: { languageVersion: 0, blocks: [] } },
    plcStCode: 'Q0 := I0;',
    titleBlock: {
      organization: 'DIENTUVN',
      drawingTitle: 'Trạm bơm tự động A1',
      drawingCode: 'DVN-108',
      revision: '2.1',
      author: 'Bùi Trung Tín (f5tc5t87)',
      designer: 'Nhóm kỹ thuật',
    },
    wires: preset.project.wires.map((w) => {
      if (w.id === 'w_fs_out') return { ...w, lengthM: 40 };
      if (w.id === 'wp_discharge') return { ...w, lengthM: 25 };
      return w;
    }),
  };

  const bom = buildCircuitBom(customized);
  assert.ok(bom.totalWires > 0, 'Phải có dây dẫn điện');
  assert.ok(bom.totalPipes > 0, 'Phải có đường ống nước');
  assert.equal(bom.totalWireLengthM, 40, 'Tổng chiều dài dây điện phải là 40m');
  assert.equal(bom.totalPipeLengthM, 25, 'Tổng chiều dài ống nước phải là 25m');
  assert.equal(bom.titleBlock.drawingCode, 'DVN-108');

  const reparsed = parseProjectJson(JSON.stringify(customized));
  assert.ok(reparsed, 'Phải parse lại được JSON dự án');
  assert.equal(reparsed.plcStCode, 'Q0 := I0;');
  assert.ok(reparsed.plcBlocklyState, 'Phải giữ nguyên plcBlocklyState');
  assert.equal(reparsed.titleBlock?.drawingCode, 'DVN-108');
  assert.equal(reparsed.titleBlock?.designer, 'Nhóm kỹ thuật');
});




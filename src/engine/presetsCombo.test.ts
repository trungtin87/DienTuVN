import assert from 'node:assert/strict';
import test from 'node:test';
import { CIRCUIT_PRESETS, MCU_CALCULATOR_BLOCKLY_STATE } from './presets';
import { solveCircuit } from './solver';
import { compileBlocklyWorkspace, McuBlocklyRunner } from './blocklyRuntime';
import { generateArduinoCppFromBlockly } from './arduinoBlockly';
import { generatePlcLadderText, generatePlcStructuredText } from './plcBlockly';

test('Mạch mẫu tổng hợp PLC + Thủy lực + Cơ khí hoạt động đầy đủ và không lỗi chập', () => {
  const preset = CIRCUIT_PRESETS.find((p) => p.id === 'plc_hydraulic_mech_combo');
  assert.ok(preset, 'Phải có preset plc_hydraulic_mech_combo');

  const res = solveCircuit(preset.project.components, preset.project.wires);

  // Động cơ bơm 1 pha quay & sinh áp suất thủy lực
  assert.ok((res.components.m1p_pump.motorSpeed ?? 0) > 0.1, 'Bơm M1 phải quay khi đóng CB');
  assert.ok((res.components.m1p_pump.pressureBar ?? 0) > 0.5, 'Bơm M1 phải tạo áp suất nước');

  // Van điện từ 24V mở & péc tưới phun nước
  assert.equal(res.components.sv_1.valveOpen, true, 'Van điện từ 24V phải mở');
  assert.ok((res.components.pr_1.flowRateLph ?? 0) > 10, 'Péc tưới phải có lưu lượng phun > 10 L/h');

  // Truyền động cơ khí puly -> bánh răng -> cánh quạt gió
  assert.ok((res.components.mr_pulley.actualRpm ?? 0) > 0, 'Puly phải quay');
  assert.ok((res.components.mr_gear.actualRpm ?? 0) > 0, 'Bánh răng phải quay');
  assert.ok((res.components.mr_fan.actualRpm ?? 0) > 0, 'Quạt gió phải quay');
  assert.ok((res.components.mr_fan.airflowM3h ?? 0) > 0, 'Quạt gió phải tạo lưu lượng gió');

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
      w.code === 'mech_overload' ||
      w.code === 'pump_dry_run'
  );
  assert.equal(critical.length, 0, `Không được có lỗi nghiêm trọng: ${JSON.stringify(critical)}`);

  // Kiểm tra bể nước ngầm (tankElevationM < 0) có áp tĩnh đầu ra = 0 bar
  assert.equal(res.components.tk_sump.pressureBar, 0, 'Bể nước ngầm không tự sinh áp trọng lực đầu ra');
  assert.ok((res.wires.wp_suction?.flowRateLph ?? 0) > 100, 'Ống hút nối bể ngầm vào cổng IN phải có lưu lượng');

  // Khi bể nước ngầm cạn (0%), bơm M1 phải ngừng tạo áp và cảnh báo chạy khô
  const emptySumpComps = preset.project.components.map((c) =>
    c.id === 'tk_sump' ? { ...c, properties: { ...c.properties, waterLevelPct: 0 } } : c
  );
  const dryRes = solveCircuit(emptySumpComps, preset.project.wires);
  assert.equal(dryRes.components.m1p_pump.pressureBar, 0, 'Bơm không được tạo áp khi bể ngầm cạn');
  assert.ok(
    dryRes.warnings.some((w) => w.code === 'pump_dry_run' && w.componentId === 'm1p_pump'),
    'Phải cảnh báo pump_dry_run khi bể nước ngầm cạn'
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

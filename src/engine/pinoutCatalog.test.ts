import assert from 'node:assert/strict';
import test from 'node:test';
import { COMPONENT_DEFS, getPinKey, getPinWorldPosition } from './componentMeta';
import { buildCircuitGraph } from './graph';
import {
  FULL_PINOUT_CATALOG,
  FULL_PINOUT_TYPES,
  getComponentFrameSize,
  getComponentPins,
  resolvePinRole,
} from './pinoutCatalog';
import { CIRCUIT_PRESETS } from './presets';
import { solveCircuit } from './solver';
import type { CircuitComponent, Wire } from './types';

test('Tat ca linh kien trong FULL_PINOUT_CATALOG khong trung ID, khong trung toa do va bao toan ID chan rut gon', () => {
  for (const type of FULL_PINOUT_TYPES) {
    const def = COMPONENT_DEFS[type];
    const spec = FULL_PINOUT_CATALOG[type];
    assert.ok(def, `Thieu COMPONENT_DEFS cho ${type}`);
    assert.ok(spec, `Thieu FULL_PINOUT_CATALOG cho ${type}`);

    const seenIds = new Set<string>();
    const seenCoords = new Set<string>();
    for (const pin of spec.pins) {
      assert.ok(!seenIds.has(pin.id), `Trung ID chan "${pin.id}" tren ${type}`);
      seenIds.add(pin.id);

      const coordKey = `${pin.x},${pin.y}`;
      assert.ok(!seenCoords.has(coordKey), `Trung toa do chan (${coordKey}) tren ${type} (${pin.id})`);
      seenCoords.add(coordKey);

      const role = resolvePinRole(pin);
      assert.ok(
        role === 'power' || role === 'gnd' || role === 'signal' || role === 'nc',
        `Vai tro chan khong hop le "${role}" tren ${type}:${pin.id}`
      );
    }

    // Bao toan toan bo ID chan goc de tuong thich nguoc voi mach mau cu
    for (const compactPin of def.pins) {
      assert.ok(
        seenIds.has(compactPin.id),
        `Thieu chan goc "${compactPin.id}" trong che do du chan cua ${type}`
      );
    }

    // Xac minh ham lay vi tri toa do the gioi doc dung chan o che do full
    const comp: CircuitComponent = {
      id: `test_${type}`,
      type,
      x: 400,
      y: 300,
      rotation: 0,
      properties: { pinMode: 'full' },
    };
    const activePins = getComponentPins(comp, def.pins);
    assert.equal(activePins.length, spec.pins.length);
    for (const pin of activePins) {
      const wp = getPinWorldPosition(comp, pin.id);
      assert.ok(wp, `Khong tinh duoc toa do the gioi cho ${type}:${pin.id}`);
      assert.equal(wp.x, comp.x + pin.x);
      assert.equal(wp.y, comp.y + pin.y);
    }
  }
});

test('So luong chan chuan thuc te va khung tu gian dung cho khoi nhieu chan', () => {
  assert.equal(FULL_PINOUT_CATALOG.esp32?.pins.length, 30);
  assert.equal(FULL_PINOUT_CATALOG.arduino_uno?.pins.length, 28);
  assert.equal(FULL_PINOUT_CATALOG.mcu?.pins.length, 16);
  assert.equal(FULL_PINOUT_CATALOG.oled_ssd1306?.pins.length, 7);
  assert.equal(FULL_PINOUT_CATALOG.lcd_16x2?.pins.length, 18);
  assert.equal(FULL_PINOUT_CATALOG.sd_card?.pins.length, 8);
  assert.equal(FULL_PINOUT_CATALOG.microphone?.pins.length, 4);
  assert.equal(FULL_PINOUT_CATALOG.ic_555?.pins.length, 8);
  assert.equal(FULL_PINOUT_CATALOG.opamp_lm358?.pins.length, 8);
  assert.equal(FULL_PINOUT_CATALOG.comparator_lm393?.pins.length, 8);
  assert.equal(FULL_PINOUT_CATALOG.ic_74hc595?.pins.length, 16);
  assert.equal(FULL_PINOUT_CATALOG.ic_cd4017?.pins.length, 16);
  assert.equal(FULL_PINOUT_CATALOG.ic_cd4511?.pins.length, 16);
  assert.equal(FULL_PINOUT_CATALOG.optocoupler?.pins.length, 4);
  assert.equal(FULL_PINOUT_CATALOG.reg_78xx?.pins.length, 4);
  assert.equal(FULL_PINOUT_CATALOG.reg_3v3?.pins.length, 4);
  assert.equal(FULL_PINOUT_CATALOG.driver_l298n?.pins.length, 13);
  assert.equal(FULL_PINOUT_CATALOG.plc_unit?.pins.length, 20);
  assert.equal(FULL_PINOUT_TYPES.length, 33);

  // Cac cong logic co them VCC/GND tuy chon
  for (const gateType of [
    'logic_and',
    'logic_or',
    'logic_not',
    'logic_nand',
    'logic_nor',
    'logic_xor',
  ] as const) {
    const spec = FULL_PINOUT_CATALOG[gateType];
    assert.ok(spec, `Thieu spec cho ${gateType}`);
    assert.ok(spec.pins.some((p) => p.id === 'vcc' && resolvePinRole(p) === 'power'));
    assert.ok(spec.pins.some((p) => p.id === 'gnd' && resolvePinRole(p) === 'gnd'));
  }

  // Khung ESP32 tu dong gian cao hon so voi ban rut gon
  const espCompactSize = getComponentFrameSize(
    { type: 'esp32', properties: { pinMode: 'compact' } },
    COMPONENT_DEFS.esp32
  );
  const espFullSize = getComponentFrameSize(
    { type: 'esp32', properties: { pinMode: 'full' } },
    COMPONENT_DEFS.esp32
  );
  assert.ok(espFullSize.height > espCompactSize.height);
  assert.ok(espFullSize.width > espCompactSize.width);
});

test('Mach esp32_media_hub van chay du dong va dung KCL o ca che do Rut gon lan Du chan thuc te', () => {
  const preset = CIRCUIT_PRESETS.find((p) => p.id === 'esp32_media_hub');
  assert.ok(preset, 'Phai co mach mau esp32_media_hub');

  // Chay voi che do mac dinh (compact)
  const resCompact = solveCircuit(preset.project.components, preset.project.wires);
  assert.equal(resCompact.ok, true);

  // Chuyen tat ca linh kien ho tro full pinout sang che do 'full'
  const fullComponents = preset.project.components.map((c) =>
    FULL_PINOUT_CATALOG[c.type]
      ? { ...c, properties: { ...c.properties, pinMode: 'full' as const } }
      : c
  );
  const resFull = solveCircuit(fullComponents, preset.project.wires);
  assert.equal(resFull.ok, true);

  // Xac minh cac linh kien chinh deu o trang thai bat va dong tren day nguon khop nhau
  for (const id of ['esp_1', 'oled_1', 'sd_1', 'mic_1']) {
    assert.equal(resCompact.components[id]?.status, 'on', `${id} compact phai ON`);
    assert.equal(resFull.components[id]?.status, 'on', `${id} full phai ON`);
    assert.ok(
      Number.isFinite(resFull.components[id]?.current ?? NaN),
      `Dong cua ${id} khong duoc NaN`
    );
  }

  for (const wId of ['w_vcc_main', 'w_vcc_esp', 'w_vcc_sd', 'w_vcc_mic', 'w_text_oled', 'w_gnd_esp', 'w_gnd_sd']) {
    const wc = resCompact.wires[wId];
    const wf = resFull.wires[wId];
    assert.ok(wc && wf, `Thieu ket qua day ${wId}`);
    assert.equal(wc.active, true, `${wId} compact phai active`);
    assert.equal(wf.active, true, `${wId} full phai active`);
    assert.ok(
      Math.abs(Math.abs(wc.current) - Math.abs(wf.current)) < 1e-4,
      `Dong tren ${wId} phai khop giua 2 che do (${wc.current} vs ${wf.current})`
    );
  }
});

test('Gop noi bo GND phu (gnd2) va xu ly an toan chan NC tren PLC / Arduino / SD', () => {
  const components: CircuitComponent[] = [
    {
      id: 'esp_t',
      type: 'esp32',
      x: 300,
      y: 300,
      rotation: 0,
      properties: { pinMode: 'full' },
    },
    {
      id: 'plc_t',
      type: 'plc_unit',
      x: 640,
      y: 300,
      rotation: 0,
      properties: { pinMode: 'full', plcRunning: true },
    },
    {
      id: 'psu_t',
      type: 'power_supply',
      x: 120,
      y: 300,
      rotation: 0,
      properties: { voltage: 24 },
    },
  ];
  const wires: Wire[] = [
    { id: 'w1', from: { componentId: 'psu_t', pin: 'pos' }, to: { componentId: 'plc_t', pin: 'v24' }, color: '#ef4444' },
    { id: 'w2', from: { componentId: 'psu_t', pin: 'neg' }, to: { componentId: 'plc_t', pin: 'gnd' }, color: '#334155' },
  ];

  const graph = buildCircuitGraph(components, wires);
  assert.equal(
    graph.pinToNode[getPinKey('esp_t', 'gnd')],
    graph.pinToNode[getPinKey('esp_t', 'gnd2')],
    'ESP32 gnd va gnd2 phai thong nhau o che do full'
  );

  const sim = solveCircuit(components, wires);
  assert.equal(sim.ok, true);
  assert.equal(sim.components.plc_t?.status, 'on');
  assert.equal(sim.components.plc_t?.pinVoltages.nc, 0);
  assert.equal(sim.components.plc_t?.plcOutputs?.['%QX0.0'], true);
  assert.equal(sim.components.plc_t?.plcOutputs?.['%QX0.5'], false);
});

test('Cong logic che do du chan van hoat dong khi bo trong VCC/GND va tat khi dau nguon chua cap ap', () => {
  const bat5v: CircuitComponent = {
    id: 'b5',
    type: 'power_supply',
    x: 100,
    y: 200,
    rotation: 0,
    properties: { voltage: 5 },
  };
  const gateIdeal: CircuitComponent = {
    id: 'and1',
    type: 'logic_and',
    x: 340,
    y: 200,
    rotation: 0,
    properties: { pinMode: 'full' },
  };
  const wiresIdeal: Wire[] = [
    { id: 'wa', from: { componentId: 'b5', pin: 'pos' }, to: { componentId: 'and1', pin: 'in1' }, color: '#22c55e' },
    { id: 'wb', from: { componentId: 'b5', pin: 'pos' }, to: { componentId: 'and1', pin: 'in2' }, color: '#22c55e' },
  ];
  const simIdeal = solveCircuit([bat5v, gateIdeal], wiresIdeal);
  assert.equal(simIdeal.components.and1?.logicOutput, true, 'Khong dau VCC/GND van chay logic ly tuong');

  // Dau rieng chan gnd nhung khong cap VCC -> tat
  const wiresUnpowered: Wire[] = [
    ...wiresIdeal,
    { id: 'wg', from: { componentId: 'b5', pin: 'neg' }, to: { componentId: 'and1', pin: 'gnd' }, color: '#334155' },
  ];
  const simUnpowered = solveCircuit([bat5v, gateIdeal], wiresUnpowered);
  assert.equal(simUnpowered.components.and1?.logicOutput, false, 'Dau GND ma thieu VCC thi cong phai tat');

  // Cap du 5V VCC & GND -> bat lai binh thuong
  const wiresPowered: Wire[] = [
    ...wiresUnpowered,
    { id: 'wv', from: { componentId: 'b5', pin: 'pos' }, to: { componentId: 'and1', pin: 'vcc' }, color: '#ef4444' },
  ];
  const simPowered = solveCircuit([bat5v, gateIdeal], wiresPowered);
  assert.equal(simPowered.components.and1?.logicOutput, true, 'Cap du VCC & GND thi cong AND phai bat');
});

test('Gop noi bo chan TAB tren IC on ap LM78xx (TAB->GND) va LD1117-3.3 (TAB->OUT)', () => {
  const reg5: CircuitComponent = {
    id: 'u7805',
    type: 'reg_78xx',
    x: 300,
    y: 260,
    rotation: 0,
    properties: { outputVoltage: 5, pinMode: 'full' },
  };
  const reg33: CircuitComponent = {
    id: 'u1117',
    type: 'reg_3v3',
    x: 520,
    y: 260,
    rotation: 0,
    properties: { outputVoltage: 3.3, pinMode: 'full' },
  };
  const g = buildCircuitGraph([reg5, reg33], []);
  assert.equal(
    g.pinToNode[getPinKey('u7805', 'tab')],
    g.pinToNode[getPinKey('u7805', 'gnd')],
    'LM78xx TAB phai noi chung voi GND'
  );
  assert.equal(
    g.pinToNode[getPinKey('u1117', 'tab')],
    g.pinToNode[getPinKey('u1117', 'out')],
    'LD1117-3.3 TAB phai noi chung voi OUT'
  );
});

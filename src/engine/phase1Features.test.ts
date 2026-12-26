import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AMBIENT_TEMP_C,
  computeComponentSteadyTemp,
  computeWireSteadyTemp,
  getTemperatureColor,
  SPEAKER_BAND_SPECS,
  stepTemperatureC,
} from './physics';
import { solveCircuit } from './solver';
import { useCircuitStore } from '../store/useCircuitStore';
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

test('Loa (speaker): dòng điện theo trở kháng 8Ω và 4Ω đúng định luật Ohm', () => {
  const mkCircuit = (impedance: number, speakerBand: 'bass' | 'mid' | 'treble') => {
    const components: CircuitComponent[] = [
      makeComp('bt1', 'battery_9v', 100, 200, { voltage: 8 }),
      makeComp('spk1', 'speaker', 280, 200, { speakerBand, impedance, ratedPower: 20 }),
    ];
    const wires: Wire[] = [
      { id: 'w1', from: { componentId: 'bt1', pin: 'pos' }, to: { componentId: 'spk1', pin: 'pos' }, color: '#ef4444' },
      { id: 'w2', from: { componentId: 'spk1', pin: 'neg' }, to: { componentId: 'bt1', pin: 'neg' }, color: '#334155' },
    ];
    return solveCircuit(components, wires);
  };

  const res8 = mkCircuit(8, 'bass');
  const spk8 = res8.components.spk1;
  assert.ok(spk8, 'Phải có kết quả mô phỏng cho spk1 (8Ω)');
  assert.ok(Math.abs(spk8.current - 1.0) < 0.08, `Dòng 8V/8Ω phải ~1A, nhận ${spk8.current}`);
  assert.equal(spk8.speakerBand, 'bass');
  assert.equal(spk8.speakerFreq, SPEAKER_BAND_SPECS.bass.centerFreqHz);
  assert.ok((spk8.speakerVolume ?? 0) > 0.1, 'Loa đang có điện phải có âm lượng > 0.1');

  const res4 = mkCircuit(4, 'treble');
  const spk4 = res4.components.spk1;
  assert.ok(spk4, 'Phải có kết quả mô phỏng cho spk1 (4Ω)');
  assert.ok(Math.abs(spk4.current - 2.0) < 0.15, `Dòng 8V/4Ω phải ~2A, nhận ${spk4.current}`);
  assert.equal(spk4.speakerBand, 'treble');
  assert.equal(spk4.speakerFreq, SPEAKER_BAND_SPECS.treble.centerFreqHz);
});

test('NTC tự nóng lên khi cấp nguồn và về nhiệt độ môi trường khi hở mạch', () => {
  const amb = 30;
  const powered = solveCircuit(
    [
      makeComp('bt1', 'battery_9v', 100, 200, { voltage: 12 }),
      makeComp('ntc1', 'ntc', 280, 200, { temperatureC: amb }),
    ],
    [
      { id: 'w1', from: { componentId: 'bt1', pin: 'pos' }, to: { componentId: 'ntc1', pin: 'p1' }, color: '#ef4444' },
      { id: 'w2', from: { componentId: 'ntc1', pin: 'p2' }, to: { componentId: 'bt1', pin: 'neg' }, color: '#334155' },
    ]
  );
  const ntcOn = powered.components.ntc1;
  assert.ok(ntcOn.temperatureC !== undefined);
  assert.ok(ntcOn.temperatureC > amb, `NTC có dòng phải nóng hơn môi trường ${amb}°C, nhận ${ntcOn.temperatureC}`);

  const unpowered = solveCircuit(
    [
      makeComp('bt1', 'battery_9v', 100, 200, { voltage: 12 }),
      makeComp('ntc1', 'ntc', 280, 200, { temperatureC: amb }),
    ],
    []
  );
  assert.equal(unpowered.components.ntc1.temperatureC, amb);
});

test('Mô hình nhiệt RC bậc 1 hội tụ đơn điệu về nhiệt độ ổn định', () => {
  const rComp = makeComp('r1', 'resistor', 0, 0, { resistance: 100, ratedPower: 0.25 });
  const target = computeComponentSteadyTemp(rComp, 0.25);
  assert.ok(target > AMBIENT_TEMP_C + 20, `Điện trở chạy 100% công suất phải nóng lên đáng kể, nhận ${target}`);

  let cur = AMBIENT_TEMP_C;
  for (let i = 0; i < 40; i++) {
    const next = stepTemperatureC(cur, target, 0.25, 2.0);
    assert.ok(next >= cur && next <= target + 0.001, `Nhiệt độ phải tăng đơn điệu: ${cur} -> ${next}`);
    cur = next;
  }
  assert.ok(Math.abs(cur - target) < 2, `Sau 10s phải tiệm cận nhiệt độ đích ${target}, nhận ${cur}`);

  const wireCool = computeWireSteadyTemp(1, 1.5);
  const wireHot = computeWireSteadyTemp(12, 1.5);
  assert.ok(wireHot > wireCool + 20, 'Dây mang tải cao phải nóng hơn dây mang tải nhẹ');
  assert.notEqual(getTemperatureColor(25), getTemperatureColor(95));
});

test('scaleGroup phóng to / thu nhỏ quanh tâm nhóm, kẹp 0.5..2.0 và co giãn waypoint dây nội bộ', () => {
  const store = useCircuitStore.getState();
  const prevState = {
    components: store.components,
    wires: store.wires,
    junctions: store.junctions,
  };

  try {
    useCircuitStore.setState({
      components: [
        { ...makeComp('a', 'resistor', 100, 100, { resistance: 100 }), groupId: 'g1', groupName: 'G1', scale: 1 },
        { ...makeComp('b', 'led', 200, 100, { color: 'red' }), groupId: 'g1', groupName: 'G1', scale: 1 },
      ],
      wires: [
        {
          id: 'w1',
          from: { componentId: 'a', pin: 'b' },
          to: { componentId: 'b', pin: 'a' },
          color: '#ef4444',
          waypoints: [{ x: 150, y: 120 }],
        },
      ],
      junctions: [],
    });

    useCircuitStore.getState().scaleGroup('g1', 1.5, false);
    const s1 = useCircuitStore.getState();
    const a1 = s1.components.find((c) => c.id === 'a')!;
    const b1 = s1.components.find((c) => c.id === 'b')!;
    const w1 = s1.wires.find((w) => w.id === 'w1')!;
    assert.equal(a1.scale, 1.5);
    assert.equal(b1.scale, 1.5);
    assert.ok(b1.x - a1.x > 100, `Khoảng cách hai linh kiện phải dãn rộng: ${b1.x - a1.x}`);
    assert.ok((w1.waypoints?.[0].y ?? 0) > 120, `Waypoint nội bộ phải scale quanh tâm: ${w1.waypoints?.[0].y}`);

    useCircuitStore.getState().scaleGroup('g1', 5.0, false);
    const aMax = useCircuitStore.getState().components.find((c) => c.id === 'a')!;
    assert.equal(aMax.scale, 2.0, 'Scale nhóm phải bị kẹp trần 2.0');

    useCircuitStore.getState().scaleGroup('g1', 0.1, false);
    const aMin = useCircuitStore.getState().components.find((c) => c.id === 'a')!;
    assert.equal(aMin.scale, 0.5, 'Scale nhóm phải bị kẹp sàn 0.5');
  } finally {
    useCircuitStore.setState(prevState);
  }
});

import type {
  BeltType,
  CircuitComponent,
  ComponentSimulationResult,
  MechKind,
  SimulationWarning,
  Wire,
  WireSimulationResult,
} from './types';

export const MECH_KIND_SPECS: Record<
  MechKind,
  {
    label: string;
    shortLabel: string;
    description: string;
    defaultDiameterMm: number;
    defaultTeeth: number;
    defaultLoadNm: number;
    thicknessM: number;
    densityKgM3: number;
  }
> = {
  shaft: {
    label: 'Trục / Khớp nối',
    shortLabel: 'Trục',
    description: 'Truyền chuyển động trực tiếp đồng trục (tỷ số 1:1).',
    defaultDiameterMm: 40,
    defaultTeeth: 0,
    defaultLoadNm: 0.2,
    thicknessM: 0.08,
    densityKgM3: 7850,
  },
  pulley: {
    label: 'Puly dây đai',
    shortLabel: 'Puly',
    description: 'Thay đổi tốc độ & mô-men bằng đường kính puly qua dây curoa/xích.',
    defaultDiameterMm: 80,
    defaultTeeth: 0,
    defaultLoadNm: 0.5,
    thicknessM: 0.03,
    densityKgM3: 2700,
  },
  gear: {
    label: 'Bánh răng',
    shortLabel: 'B.Răng',
    description: 'Truyền lực chính xác theo tỷ số răng; ăn khớp trực tiếp đảo chiều quay.',
    defaultDiameterMm: 80,
    defaultTeeth: 24,
    defaultLoadNm: 0.6,
    thicknessM: 0.025,
    densityKgM3: 7850,
  },
  flywheel: {
    label: 'Bánh đà quán tính',
    shortLabel: 'B.Đà',
    description: 'Tích trữ năng lượng quay E = ½·J·ω² giúp ổn định tốc độ trục.',
    defaultDiameterMm: 140,
    defaultTeeth: 0,
    defaultLoadNm: 0.4,
    thicknessM: 0.055,
    densityKgM3: 7200,
  },
  fan: {
    label: 'Cánh quạt gió',
    shortLabel: 'Quạt',
    description: 'Biến chuyển động tròn thành lưu lượng gió làm mát (m³/h).',
    defaultDiameterMm: 160,
    defaultTeeth: 0,
    defaultLoadNm: 1.2,
    thicknessM: 0.015,
    densityKgM3: 1200,
  },
};

export const BELT_TYPE_SPECS: Record<
  BeltType,
  { label: string; efficiency: number; color: string; reverses: boolean }
> = {
  belt: { label: 'Dây đai (Curoa)', efficiency: 0.95, color: '#334155', reverses: false },
  chain: { label: 'Xích tải', efficiency: 0.97, color: '#b45309', reverses: false },
  gear_mesh: { label: 'Ăn khớp bánh răng', efficiency: 0.96, color: '#d97706', reverses: true },
  shaft_link: { label: 'Trục nối cứng', efficiency: 0.99, color: '#64748b', reverses: false },
};

/** Kiểm tra xem 1 chân linh kiện có phải là cổng cơ khí truyền động tròn không */
export function isMechPin(compType: CircuitComponent['type'], pinId: string): boolean {
  if (compType === 'mech_rotor') return pinId === 'mech' || pinId === 'mech_out';
  if (
    compType === 'motor_dc' ||
    compType === 'motor_1p' ||
    compType === 'motor_3p'
  ) {
    return pinId === 'mech';
  }
  return false;
}

/** Kiểm tra 1 liên kết có phải dây đai / xích / trục cơ khí không */
export function isBeltEdge(
  wire: Wire,
  compsById: Map<string, CircuitComponent>
): boolean {
  if (wire.kind === 'belt') return true;
  if (wire.kind === 'pipe' || wire.kind === 'wire') return false;
  const a = compsById.get(wire.from.componentId);
  const b = compsById.get(wire.to.componentId);
  return Boolean(
    (a && isMechPin(a.type, wire.from.pin)) ||
      (b && isMechPin(b.type, wire.to.pin))
  );
}

/** Tính đường kính hiệu dụng (mm) của phần tử cơ khí hoặc trục động cơ */
export function getMechEffectiveDiameterMm(comp: CircuitComponent): number {
  if (comp.type === 'mech_rotor') {
    const kind: MechKind = comp.properties.mechKind ?? 'pulley';
    const raw = comp.properties.mechDiameterMm ?? MECH_KIND_SPECS[kind].defaultDiameterMm;
    return Math.max(20, Math.min(240, Number.isFinite(raw) ? raw : 80));
  }
  // Đường kính trục / puly gắn trực tiếp trên động cơ
  const raw = comp.properties.mechDiameterMm ?? (comp.type === 'motor_3p' ? 60 : 40);
  return Math.max(20, Math.min(180, Number.isFinite(raw) ? raw : 40));
}

/** Tính số răng hiệu dụng (chỉ dùng cho bánh răng) */
export function getMechTeeth(comp: CircuitComponent): number {
  if (comp.type === 'mech_rotor' && comp.properties.mechKind === 'gear') {
    const raw = comp.properties.mechTeeth ?? 24;
    return Math.max(8, Math.min(60, Math.round(Number.isFinite(raw) ? raw : 24)));
  }
  return 0;
}

/** Tính mô-men xoắn động cơ (Nm) theo công suất cơ và tốc độ quay (RPM) */
export function computeMotorTorqueNm(
  ratedPowerW: number,
  rpm: number,
  isRunning: boolean
): number {
  if (!isRunning || rpm <= 5) return 0;
  // T = P / omega = (P * 60) / (2 * pi * RPM) = 9.5493 * P / RPM
  const power = Math.max(1, ratedPowerW || 12);
  const torque = (power * 9.5493) / Math.max(60, rpm);
  return Math.round(torque * 100) / 100;
}

/** Tính mô-men quán tính J (kg·m²) cho đĩa/bánh đà đặc */
export function computeRotorInertiaKgM2(comp: CircuitComponent): number {
  const kind: MechKind = comp.properties.mechKind ?? 'pulley';
  const spec = MECH_KIND_SPECS[kind];
  const rM = getMechEffectiveDiameterMm(comp) / 2000;
  const volM3 = Math.PI * rM * rM * spec.thicknessM;
  const massKg = volM3 * spec.densityKgM3;
  // Bánh đà tập trung khối lượng ở vành (~0.72), các bộ phận khác đĩa đặc (~0.5)
  const k = kind === 'flywheel' ? 0.72 : 0.5;
  return Math.round(k * massKg * rM * rM * 10000) / 10000;
}

/** Tính tỷ số truyền giữa phần tử chủ động A và bị động B */
export function computeLinkRatio(
  driver: CircuitComponent,
  driven: CircuitComponent,
  beltType: BeltType
): number {
  if (beltType === 'shaft_link') return 1;
  const zA = getMechTeeth(driver);
  const zB = getMechTeeth(driven);
  if (beltType === 'gear_mesh' && zA > 0 && zB > 0) {
    return zA / zB;
  }
  const dA = getMechEffectiveDiameterMm(driver);
  const dB = getMechEffectiveDiameterMm(driven);
  return dA / Math.max(10, dB);
}

/**
 * Bộ giải truyền động cơ khí tròn (động cơ -> dây đai / xích / bánh răng / trục nối -> mech_rotor).
 * Hoàn toàn tách biệt khỏi ma trận điện MNA.
 */
export function solveMechanics(
  components: CircuitComponent[],
  wires: Wire[],
  compResults: Record<string, ComponentSimulationResult>,
  wireResults: Record<string, WireSimulationResult>
): { warnings: SimulationWarning[] } {
  const warnings: SimulationWarning[] = [];
  const compsById = new Map<string, CircuitComponent>();
  for (const c of components) compsById.set(c.id, c);

  // Khởi tạo giá trị mặc định cho toàn bộ mech_rotor
  for (const comp of components) {
    const res = compResults[comp.id];
    if (!res) continue;

    if (comp.type === 'mech_rotor') {
      res.actualRpm = 0;
      res.motorSpeed = 0;
      res.motorDirection = 'stop';
      res.torqueNm = 0;
      res.mechRatio = 1;
      res.inertiaKgM2 = computeRotorInertiaKgM2(comp);
      res.kineticEnergyJ = 0;
      res.airflowM3h = 0;
      res.status = 'off';
    } else if (
      comp.type === 'motor_dc' ||
      comp.type === 'motor_1p' ||
      comp.type === 'motor_3p'
    ) {
      const pW = comp.properties.ratedPower ?? (comp.type === 'motor_dc' ? 12 : comp.type === 'motor_3p' ? 1500 : 750);
      res.torqueNm = computeMotorTorqueNm(pW, res.actualRpm ?? 0, res.status === 'running');
    }
  }

  const belts = wires.filter((w) => isBeltEdge(w, compsById));
  if (belts.length === 0) return { warnings };

  // Xây dựng đồ thị kề cơ khí theo componentId
  const adj = new Map<string, Array<{ toId: string; belt: Wire }>>();
  for (const belt of belts) {
    const aId = belt.from.componentId;
    const bId = belt.to.componentId;
    if (!compsById.has(aId) || !compsById.has(bId) || aId === bId) continue;
    const listA = adj.get(aId) ?? [];
    listA.push({ toId: bId, belt });
    adj.set(aId, listA);
    const listB = adj.get(bId) ?? [];
    listB.push({ toId: aId, belt });
    adj.set(bId, listB);
  }

  // BFS lan truyền chuyển động từ các động cơ đang quay
  const visited = new Set<string>();
  const queue: Array<{
    compId: string;
    rpm: number;
    dir: 'cw' | 'ccw';
    torqueNm: number;
    totalRatio: number;
  }> = [];

  for (const comp of components) {
    if (
      comp.type === 'motor_dc' ||
      comp.type === 'motor_1p' ||
      comp.type === 'motor_3p'
    ) {
      const res = compResults[comp.id];
      if (!res || res.status !== 'running' || (res.actualRpm ?? 0) <= 5) continue;
      const dir: 'cw' | 'ccw' = res.motorDirection === 'ccw' ? 'ccw' : 'cw';
      visited.add(comp.id);
      queue.push({
        compId: comp.id,
        rpm: res.actualRpm ?? 0,
        dir,
        torqueNm: res.torqueNm ?? 0,
        totalRatio: 1,
      });
    }
  }

  let head = 0;
  while (head < queue.length && head < 400) {
    const cur = queue[head++];
    const driver = compsById.get(cur.compId);
    if (!driver) continue;

    for (const edge of adj.get(cur.compId) ?? []) {
      const driven = compsById.get(edge.toId);
      if (!driven) continue;

      const beltType: BeltType = edge.belt.beltType ?? 'belt';
      const spec = BELT_TYPE_SPECS[beltType] ?? BELT_TYPE_SPECS.belt;
      const reverses = spec.reverses || (beltType === 'belt' && Boolean(edge.belt.beltCrossed));
      const ratio = computeLinkRatio(driver, driven, beltType);
      const nextRpm = Math.round(cur.rpm * ratio);
      const nextTorque = Math.round((cur.torqueNm / Math.max(0.05, ratio)) * spec.efficiency * 100) / 100;
      const nextDir: 'cw' | 'ccw' = reverses ? (cur.dir === 'cw' ? 'ccw' : 'cw') : cur.dir;

      wireResults[edge.belt.id] = {
        id: edge.belt.id,
        current: 0,
        voltage: 0,
        active: nextRpm > 5,
        mechRatio: Math.round(ratio * 100) / 100,
        mechRpm: nextRpm,
        mechTorqueNm: nextTorque,
        mechReversed: reverses,
      };

      if (visited.has(driven.id)) continue;
      visited.add(driven.id);

      const res = compResults[driven.id];
      if (res && driven.type === 'mech_rotor') {
        const kind: MechKind = driven.properties.mechKind ?? 'pulley';
        const loadNm = driven.properties.mechLoadNm ?? MECH_KIND_SPECS[kind].defaultLoadNm;
        // Sụt tốc nhẹ nếu tải cản gần bằng mô-men khả dụng
        const loadRatio = nextTorque > 0 ? loadNm / nextTorque : 0;
        const speedDrop = loadRatio > 0.25 ? Math.max(0.35, 1 - (loadRatio - 0.25) * 0.45) : 1;
        const effRpm = Math.round(nextRpm * speedDrop);
        const omega = (effRpm * 2 * Math.PI) / 60;
        const inertia = computeRotorInertiaKgM2(driven);

        res.actualRpm = effRpm;
        res.motorSpeed = Math.min(2.5, Math.max(0.05, effRpm / 1450));
        res.motorDirection = effRpm > 5 ? nextDir : 'stop';
        res.torqueNm = nextTorque;
        res.mechRatio = Math.round(cur.totalRatio * ratio * 100) / 100;
        res.inertiaKgM2 = inertia;
        res.kineticEnergyJ = Math.round(0.5 * inertia * omega * omega * 10) / 10;
        if (kind === 'fan') {
          const dM = getMechEffectiveDiameterMm(driven) / 1000;
          // Q gió tỉ lệ thuận RPM * D^3
          res.airflowM3h = Math.round(effRpm * dM * dM * dM * 180);
        }
        res.status = loadRatio > 1.05 ? 'overheated' : effRpm > 5 ? 'running' : 'off';

        if (loadRatio > 1.05) {
          warnings.push({
            componentId: driven.id,
            code: 'mech_overload',
            message: `${MECH_KIND_SPECS[kind].shortLabel} "${driven.properties.designator ?? driven.id}" quá tải mô-men (${loadNm.toFixed(1)} / ${nextTorque.toFixed(1)} Nm) — cần giảm tốc tăng lực!`,
          });
        }

        queue.push({
          compId: driven.id,
          rpm: effRpm,
          dir: nextDir,
          torqueNm: Math.max(0.05, nextTorque - loadNm * 0.3),
          totalRatio: cur.totalRatio * ratio,
        });
      }
    }
  }

  // Đảm bảo các dây đai không có nguồn quay được gán active = false
  for (const belt of belts) {
    if (!wireResults[belt.id]) {
      wireResults[belt.id] = {
        id: belt.id,
        current: 0,
        voltage: 0,
        active: false,
        mechRatio: 1,
        mechRpm: 0,
        mechTorqueNm: 0,
        mechReversed: Boolean(belt.beltType === 'gear_mesh' || (belt.beltType === 'belt' && belt.beltCrossed)),
      };
    }
  }

  return { warnings };
}

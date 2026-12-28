import type {
  CircuitComponent,
  ComponentSimulationResult,
  MotorHeadType,
  PipeMaterial,
  SimulationWarning,
  Wire,
  WireSimulationResult,
} from './types';

export const PIPE_DIAMETER_OPTIONS = [16, 20, 25, 32, 40, 50, 63] as const;
export const PIPE_WALL_OPTIONS = [1.5, 2.0, 2.8, 3.6, 4.5] as const;

export const PIPE_MATERIAL_SPECS: Record<
  PipeMaterial,
  { label: string; designStressMpa: number; color: string; roughness: number }
> = {
  pvc: { label: 'PVC cứng', designStressMpa: 10.0, color: '#0284c7', roughness: 0.0015 },
  hdpe: { label: 'HDPE dẻo', designStressMpa: 6.3, color: '#0f172a', roughness: 0.007 },
  steel: { label: 'Thép mạ kẽm', designStressMpa: 120.0, color: '#64748b', roughness: 0.15 },
};

export interface TankDimensions {
  widthCm: number;
  depthCm: number;
  heightCm: number;
  wallMm: number;
}

/**
 * Tự động tính toán kích thước bồn chứa (dài x rộng x cao) và độ dày thành bồn
 * từ thể tích danh định (lít), giữ tỷ lệ chuẩn 1 : 1 : 1.25.
 */
export function computeTankDimensions(volumeLiters: number): TankDimensions {
  const volL = Math.max(50, Math.min(50000, Number.isFinite(volumeLiters) ? volumeLiters : 1000));
  const volM3 = volL / 1000;
  // V = W * W * (1.25 * W) = 1.25 * W^3
  const widthM = Math.cbrt(volM3 / 1.25);
  const heightM = widthM * 1.25;
  const widthCm = Math.round(widthM * 100);
  const depthCm = widthCm;
  const heightCm = Math.round(heightM * 100);
  // Độ dày thành bồn tăng theo thể tích để chịu áp thủy tĩnh đáy bồn
  const wallMm = Math.round((2.5 + Math.cbrt(volL) * 0.42) * 10) / 10;
  return { widthCm, depthCm, heightCm, wallMm };
}

/**
 * Tính áp suất chịu lực danh định của đường ống theo công thức Barlow (bar).
 * P = 2 * S_allow * t / (OD - t) * 10 (1 MPa = 10 bar)
 */
export function computePipeRatedPressureBar(
  diameterMm: number,
  wallMm: number,
  material: PipeMaterial = 'pvc'
): number {
  const od = Math.max(8, Number.isFinite(diameterMm) ? diameterMm : 25);
  const t = Math.max(0.8, Math.min(od * 0.45, Number.isFinite(wallMm) ? wallMm : 2.0));
  const spec = PIPE_MATERIAL_SPECS[material] ?? PIPE_MATERIAL_SPECS.pvc;
  const pressureMpa = (2 * spec.designStressMpa * t) / Math.max(1, od - t);
  const safetyFactor = material === 'steel' ? 0.35 : 0.75;
  const bar = pressureMpa * 10 * safetyFactor;
  return Math.round(Math.min(120, Math.max(1.5, bar)) * 10) / 10;
}

/** Tính áp suất thủy tĩnh (bar) do cột nước trong bồn + độ cao đặt bồn */
export function computeTankStaticPressureBar(
  elevationM: number,
  tankHeightCm: number,
  levelPct: number
): number {
  const elev = Number.isFinite(elevationM) ? elevationM : 0;
  // Bể nước ngầm nằm dưới mặt đất nên không tự sinh áp suất trọng lực đầu ra
  if (elev < 0) return 0;
  const clampedPct = Math.max(0, Math.min(100, Number.isFinite(levelPct) ? levelPct : 0));
  const waterDepthM = (Math.max(10, tankHeightCm) / 100) * (clampedPct / 100);
  const totalHeadM = elev + waterDepthM;
  // P = rho * g * h / 1e5 = 0.0980665 * h (bar)
  return Math.round(totalHeadM * 0.0981 * 100) / 100;
}

/**
 * Tính lưu lượng phun của péc tưới (L/h) theo phương trình lỗ tiết lưu:
 * Q = Cd * N * A * sqrt(2 * dP / rho) * 3.6e6
 */
export function computeNozzleFlowLph(
  orificeMm: number,
  pressureBar: number,
  openPct = 100,
  nozzleCount = 1
): number {
  if (pressureBar <= 0.02 || openPct <= 0.5) return 0;
  const dM = Math.max(0.5, Math.min(12, Number.isFinite(orificeMm) ? orificeMm : 2.5)) / 1000;
  const areaM2 = Math.PI * (dM / 2) ** 2;
  const cd = 0.65;
  const deltaPa = pressureBar * 1e5;
  const rho = 1000;
  const count = Math.max(1, Math.min(16, Math.round(nozzleCount)));
  const valveFactor = Math.max(0, Math.min(1, openPct / 100));
  const qM3PerS = cd * count * areaM2 * Math.sqrt((2 * deltaPa) / rho) * valveFactor;
  const qLph = qM3PerS * 3_600_000;
  return Math.round(qLph * 10) / 10;
}

export interface MotorHeadOutput {
  headType: MotorHeadType;
  pressureBar: number;
  flowRateLph: number;
  headM: number;
  hydraulicPowerW: number;
}

/**
 * Tính áp suất, cột nước, lưu lượng và công suất thủy lực đầu máy bơm nước.
 * Cả áp suất lẫn lưu lượng đều tăng theo công suất định mức (W) và tốc độ quay thực tế (RPM).
 */
export function computeMotorHeadOutput(
  motorType: CircuitComponent['type'],
  headType: MotorHeadType | undefined,
  actualRpm: number,
  ratedRpm: number,
  ratedPowerW: number,
  isRunning: boolean
): MotorHeadOutput {
  const effectiveHead: MotorHeadType = headType === 'pump' ? 'pump' : 'none';
  if (effectiveHead !== 'pump' || !isRunning || actualRpm <= 5) {
    return { headType: effectiveHead, pressureBar: 0, flowRateLph: 0, headM: 0, hydraulicPowerW: 0 };
  }
  const safeRatedRpm = Math.max(100, ratedRpm || (motorType === 'motor_dc' ? 3000 : 1450));
  const speedRatio = Math.min(1.5, Math.max(0.1, actualRpm / safeRatedRpm));
  const refPower = motorType === 'motor_dc' ? 12 : motorType === 'motor_3p' ? 1500 : 370;
  const powerFactor = Math.max(0.35, Math.min(6.0, Math.sqrt((ratedPowerW || refPower) / refPower)));

  const baseBar = motorType === 'motor_dc' ? 1.8 : motorType === 'motor_3p' ? 5.0 : 2.8;
  const baseLph = motorType === 'motor_dc' ? 380 : motorType === 'motor_3p' ? 4200 : 1800;
  const pressureBar =
    Math.round(baseBar * speedRatio * speedRatio * Math.pow(powerFactor, 0.92) * 100) / 100;
  const flowRateLph = Math.round(baseLph * speedRatio * powerFactor);
  // 1 bar ≈ 10.197 m cột nước
  const headM = Math.round(pressureBar * 10.197 * 10) / 10;
  // Công suất thủy lực P_h = Q (m³/s) * dP (Pa)
  const hydraulicPowerW =
    Math.round(pressureBar * 1e5 * (flowRateLph / 3_600_000) * 10) / 10;

  return {
    headType: 'pump',
    pressureBar,
    flowRateLph,
    headM,
    hydraulicPowerW,
  };
}

/**
 * Ước tính sụt áp ma sát đường ống (bar) theo Darcy-Weisbach rút gọn.
 */
export function computePipeFrictionLossBar(
  flowLph: number,
  diameterMm: number,
  wallMm: number,
  material: PipeMaterial = 'pvc',
  lengthM = 6
): number {
  const od = Math.max(8, Number.isFinite(diameterMm) ? diameterMm : 25);
  const t = Math.max(0.8, Math.min(od * 0.45, Number.isFinite(wallMm) ? wallMm : 2.0));
  const innerD = Math.max(0.004, (od - 2 * t) / 1000);
  if (flowLph <= 1) {
    return Math.round(Math.max(0.01, (0.025 / innerD) * 0.02) * 100) / 100;
  }
  const spec = PIPE_MATERIAL_SPECS[material] ?? PIPE_MATERIAL_SPECS.pvc;
  const areaM2 = Math.PI * (innerD / 2) ** 2;
  const velocity = flowLph / 3_600_000 / areaM2;
  const relRough = spec.roughness / 1000 / innerD;
  const frictionFactor = 0.02 + Math.min(0.06, Math.max(0, relRough) * 4);
  const deltaPa = frictionFactor * (lengthM / innerD) * ((1000 * velocity * velocity) / 2);
  const bar = deltaPa / 1e5;
  return Math.round(Math.min(2.5, Math.max(0.01, bar)) * 100) / 100;
}

/** Kiểm tra linh kiện có phải là bồn/bể chứa nước hay không */
export function isTankComponent(compType: CircuitComponent['type']): boolean {
  return compType === 'water_tank' || compType === 'underground_tank';
}

/** Kiểm tra bể nước ngầm có đang ở chế độ nguồn nước vô cực (mặc định true) hay không */
export function isInfiniteUndergroundTank(comp: CircuitComponent): boolean {
  return comp.type === 'underground_tank' && comp.properties.infiniteSource !== false;
}

/** Kiểm tra xem 1 chân của linh kiện có phải là cổng đường ống thủy lực không */
export function isFluidPin(compType: CircuitComponent['type'], pinId: string): boolean {
  if (compType === 'underground_tank') return pinId === 'out';
  if (compType === 'water_tank') return pinId === 'in' || pinId === 'out';
  if (compType === 'solenoid_valve') return pinId === 'in' || pinId === 'out';
  if (compType === 'sprinkler_valve') return pinId === 'in';
  if (
    compType === 'motor_dc' ||
    compType === 'motor_1p' ||
    compType === 'motor_3p'
  ) {
    return pinId === 'p_in' || pinId === 'p_out';
  }
  return false;
}

/** Kiểm tra 1 đoạn nối là dây điện hay đường ống nước */
export function isPipeEdge(
  wire: Wire,
  compsById: Map<string, CircuitComponent>
): boolean {
  if (wire.kind === 'pipe') return true;
  if (wire.kind === 'wire') return false;
  const a = compsById.get(wire.from.componentId);
  const b = compsById.get(wire.to.componentId);
  return Boolean(
    (a && isFluidPin(a.type, wire.from.pin)) ||
      (b && isFluidPin(b.type, wire.to.pin))
  );
}

export interface HydraulicSolveResult {
  tankLevels: Record<string, number>;
  warnings: SimulationWarning[];
}

/**
 * Bộ giải mạng thủy lực (bồn nước trên cao, bể nước ngầm vô cực, đầu bơm, đường ống, van điện từ, van cơ péc tưới).
 * Chạy tách biệt hoàn toàn sau bộ giải mạch điện MNA để không ảnh hưởng sai số điện.
 */
export function solveHydraulics(
  components: CircuitComponent[],
  wires: Wire[],
  compResults: Record<string, ComponentSimulationResult>,
  wireResults: Record<string, WireSimulationResult>,
  prevTankLevels: Record<string, number> = {},
  dt = 0
): HydraulicSolveResult {
  const compsById = new Map<string, CircuitComponent>();
  for (const c of components) compsById.set(c.id, c);

  const nextTankLevels: Record<string, number> = { ...prevTankLevels };
  const warnings: SimulationWarning[] = [];

  // 1. Khởi tạo thông số đầu bơm trên động cơ + kích thước & áp tĩnh bồn/bể nước
  const motorPumpPressure = new Map<string, number>();
  const motorPumpFlow = new Map<string, number>();
  const tankPressure = new Map<string, number>();

  for (const comp of components) {
    const res = compResults[comp.id];
    if (!res) continue;

    if (
      comp.type === 'motor_dc' ||
      comp.type === 'motor_1p' ||
      comp.type === 'motor_3p'
    ) {
      const headOut = computeMotorHeadOutput(
        comp.type,
        comp.properties.motorHead,
        res.actualRpm ?? 0,
        res.ratedRpm ?? 1450,
        comp.properties.ratedPower ?? (comp.type === 'motor_dc' ? 12 : 370),
        res.status === 'running'
      );
      res.headType = headOut.headType;
      res.pressureBar = headOut.pressureBar;
      res.flowRateLph = headOut.flowRateLph;
      res.headM = headOut.headM;
      res.hydraulicPowerW = headOut.hydraulicPowerW;
      if (headOut.headType === 'pump' && headOut.pressureBar > 0) {
        motorPumpPressure.set(comp.id, headOut.pressureBar);
        motorPumpFlow.set(comp.id, headOut.flowRateLph);
      }
    }

    if (isTankComponent(comp.type)) {
      const isUnderground = comp.type === 'underground_tank';
      const isInfinite = isInfiniteUndergroundTank(comp);
      const vol = comp.properties.tankVolumeLiters ?? (isUnderground ? 2000 : 1000);
      const rawElev = comp.properties.tankElevationM ?? (isUnderground ? -1.5 : 4);
      const elev = isUnderground ? Math.min(-0.5, rawElev) : rawElev;
      const dims = computeTankDimensions(vol);
      const defaultLevel = isUnderground ? 100 : 70;
      const level = isInfinite
        ? 100
        : (nextTankLevels[comp.id] ?? comp.properties.waterLevelPct ?? defaultLevel);
      nextTankLevels[comp.id] = Math.max(0, Math.min(100, level));
      const pStatic = computeTankStaticPressureBar(elev, dims.heightCm, nextTankLevels[comp.id]);
      res.tankDims = dims;
      res.waterLevelPct = Math.round(nextTankLevels[comp.id] * 10) / 10;
      res.pressureBar = pStatic;
      res.flowRateLph = 0;
      if (nextTankLevels[comp.id] > 0.5 && pStatic > 0) {
        tankPressure.set(comp.id, pStatic);
      }
    }

    if (comp.type === 'solenoid_valve') {
      const vCoil = comp.properties.coilVoltage ?? 24;
      const vA1 = res.pinVoltages.a1 ?? 0;
      const vA2 = res.pinVoltages.a2 ?? 0;
      const vDrop = Math.abs(vA1 - vA2);
      const isOpen = vDrop >= vCoil * 0.65 && !comp.properties.burned;
      res.valveOpen = isOpen;
      res.coilEnergized = isOpen;
      res.pressureBar = 0;
      res.flowRateLph = 0;
    }

    if (comp.type === 'sprinkler_valve') {
      const openPct = comp.properties.valveOpenPct ?? 100;
      res.valveOpen = openPct > 0.5;
      res.pressureBar = 0;
      res.flowRateLph = 0;
    }
  }

  // 2. Gom danh sách đường ống (edges thủy lực)
  const pipes = wires.filter((w) => isPipeEdge(w, compsById));

  // Xây dựng đồ thị kề theo (compId:pin) với liên kết xuyên qua van đang mở
  const adj = new Map<string, Array<{ toKey: string; pipe?: Wire; comp?: CircuitComponent }>>();
  const addEdge = (a: string, b: string, pipe?: Wire, comp?: CircuitComponent) => {
    const listA = adj.get(a) ?? [];
    listA.push({ toKey: b, pipe, comp });
    adj.set(a, listA);
    const listB = adj.get(b) ?? [];
    listB.push({ toKey: a, pipe, comp });
    adj.set(b, listB);
  };

  for (const pipe of pipes) {
    const aKey = `${pipe.from.componentId}:${pipe.from.pin}`;
    const bKey = `${pipe.to.componentId}:${pipe.to.pin}`;
    addEdge(aKey, bKey, pipe);
  }

  // Liên kết nội bộ của van điện từ khi đang mở
  for (const comp of components) {
    if (comp.type === 'solenoid_valve' && compResults[comp.id]?.valveOpen) {
      addEdge(`${comp.id}:in`, `${comp.id}:out`, undefined, comp);
    }
  }

  // Kiểm tra cổng hút IN (p_in) của bơm: BẮT BUỘC phải nối tới bồn/bể nước có nước (> 0.5%) hoặc bể ngầm vô cực
  const pumpSuctionTank = new Map<string, string>();
  const dryRunPumps = new Set<string>();
  for (const mId of [...motorPumpPressure.keys()]) {
    const inKey = `${mId}:p_in`;
    const inNeighbors = adj.get(inKey);
    let foundTankId: string | null = null;
    if (inNeighbors && inNeighbors.length > 0) {
      const visited = new Set<string>([inKey]);
      const bfs = [inKey];
      let bi = 0;
      while (bi < bfs.length && bi < 200) {
        const k = bfs[bi++];
        for (const edge of adj.get(k) ?? []) {
          const nk = edge.toKey;
          if (visited.has(nk)) continue;
          visited.add(nk);
          const [cid] = nk.split(':');
          const c = compsById.get(cid);
          if (c && isTankComponent(c.type)) {
            if (isInfiniteUndergroundTank(c) || (nextTankLevels[cid] ?? c.properties.waterLevelPct ?? 0) > 0.5) {
              foundTankId = cid;
              break;
            }
            continue;
          }
          bfs.push(nk);
        }
        if (foundTankId) break;
      }
    }
    if (foundTankId) {
      pumpSuctionTank.set(mId, foundTankId);
    } else {
      dryRunPumps.add(mId);
      motorPumpPressure.delete(mId);
      motorPumpFlow.delete(mId);
      const mRes = compResults[mId];
      if (mRes) {
        mRes.pressureBar = 0;
        mRes.flowRateLph = 0;
        mRes.headM = 0;
        mRes.hydraulicPowerW = 0;
      }
    }
  }

  // 3. Lan truyền áp suất có xét tổn hao ma sát Darcy-Weisbach và sụt áp mạnh (~80%) sau đoạn ống bị vỡ
  const runPressurePropagation = (burstPipeIds: Set<string>) => {
    const pressureAtNode = new Map<string, number>();
    const sourceAtNode = new Map<string, { type: 'pump' | 'tank'; id: string }>();
    const queue: string[] = [];

    for (const [mId, pBar] of motorPumpPressure.entries()) {
      const key = `${mId}:p_out`;
      pressureAtNode.set(key, pBar);
      sourceAtNode.set(key, { type: 'pump', id: mId });
      queue.push(key);
    }
    for (const [tId, pBar] of tankPressure.entries()) {
      const key = `${tId}:out`;
      if (pBar > (pressureAtNode.get(key) ?? 0)) {
        pressureAtNode.set(key, pBar);
        sourceAtNode.set(key, { type: 'tank', id: tId });
        queue.push(key);
      }
    }

    let head = 0;
    while (head < queue.length && head < 500) {
      const curKey = queue[head++];
      const curP = pressureAtNode.get(curKey) ?? 0;
      const curSrc = sourceAtNode.get(curKey);
      const neighbors = adj.get(curKey) ?? [];
      for (const edge of neighbors) {
        const pipe = edge.pipe;
        let nextP: number;
        if (pipe) {
          const estFlow = curSrc?.type === 'pump' ? (motorPumpFlow.get(curSrc.id) ?? 0) : 600;
          const loss = computePipeFrictionLossBar(
            estFlow,
            pipe.pipeDiameterMm ?? 25,
            pipe.pipeWallMm ?? 2.0,
            pipe.pipeMaterial ?? 'pvc'
          );
          nextP = Math.max(0, curP - loss);
          // Khi đường ống bị nứt vỡ, thất thoát ~80% áp suất về phía hạ lưu
          if (burstPipeIds.has(pipe.id)) {
            nextP = Math.round(nextP * 0.2 * 100) / 100;
          }
        } else {
          nextP = Math.max(0, curP - 0.08);
        }

        if (nextP > (pressureAtNode.get(edge.toKey) ?? 0) + 0.005) {
          pressureAtNode.set(edge.toKey, nextP);
          if (curSrc) sourceAtNode.set(edge.toKey, curSrc);
          queue.push(edge.toKey);
        }
      }
    }

    return { pressureAtNode, sourceAtNode };
  };

  // Lượt 1: xác định áp suất gốc để phát hiện các ống quá áp bị vỡ
  const preBurst = runPressurePropagation(new Set());
  const burstPipeIds = new Set<string>();
  const burstPeakPressure = new Map<string, number>();

  for (const pipe of pipes) {
    const aKey = `${pipe.from.componentId}:${pipe.from.pin}`;
    const bKey = `${pipe.to.componentId}:${pipe.to.pin}`;
    const peakP = Math.max(
      preBurst.pressureAtNode.get(aKey) ?? 0,
      preBurst.pressureAtNode.get(bKey) ?? 0
    );
    const diaMm = pipe.pipeDiameterMm ?? 25;
    const wallMm = pipe.pipeWallMm ?? 2.0;
    const mat: PipeMaterial = pipe.pipeMaterial ?? 'pvc';
    const maxP = pipe.pipeMaxPressureBar ?? computePipeRatedPressureBar(diaMm, wallMm, mat);
    if (peakP > maxP) {
      burstPipeIds.add(pipe.id);
      burstPeakPressure.set(pipe.id, peakP);
    }
  }

  // Lượt 2: tính lại áp suất hạ lưu thực tế sau khi các đoạn ống vỡ bị mất áp
  const { pressureAtNode, sourceAtNode } =
    burstPipeIds.size > 0 ? runPressurePropagation(burstPipeIds) : preBurst;

  // 4. Tính lưu lượng phun péc tưới & tổng lưu lượng cấp vào/ra bồn
  const tankOutflowLph = new Map<string, number>();
  const tankInflowLph = new Map<string, number>();
  const activeFlowByPipe = new Map<string, number>();

  for (const [mId, srcTankId] of pumpSuctionTank.entries()) {
    const pFlow = motorPumpFlow.get(mId) ?? 0;
    if (pFlow > 0) {
      const srcTank = compsById.get(srcTankId);
      if (srcTank && !isInfiniteUndergroundTank(srcTank)) {
        tankOutflowLph.set(srcTankId, (tankOutflowLph.get(srcTankId) ?? 0) + pFlow);
      }
      for (const p of pipes) {
        if (
          (p.from.componentId === mId && p.from.pin === 'p_in') ||
          (p.to.componentId === mId && p.to.pin === 'p_in')
        ) {
          activeFlowByPipe.set(p.id, (activeFlowByPipe.get(p.id) ?? 0) + pFlow);
        }
      }
    }
  }
  for (const mId of dryRunPumps) {
    const comp = compsById.get(mId);
    warnings.push({
      componentId: mId,
      code: 'pump_dry_run',
      message: `Bơm "${comp?.properties.label ?? mId}" không có nước — hãy nối cổng hút (IN) vào bể nước ngầm hoặc bồn còn nước!`,
    });
  }

  for (const comp of components) {
    const res = compResults[comp.id];
    if (!res) continue;

    if (comp.type === 'sprinkler_valve') {
      const inKey = `${comp.id}:in`;
      const pBar = pressureAtNode.get(inKey) ?? 0;
      const openPct = comp.properties.valveOpenPct ?? 100;
      const orifice = comp.properties.nozzleOrificeMm ?? 2.5;
      const count = comp.properties.nozzleCount ?? 1;
      const maxBar = comp.properties.maxPressureBar ?? 6;
      const flowLph = computeNozzleFlowLph(orifice, pBar, openPct, count);
      res.pressureBar = Math.round(pBar * 100) / 100;
      res.flowRateLph = flowLph;
      res.status = flowLph > 1 ? 'running' : 'off';

      if (pBar > maxBar) {
        warnings.push({
          componentId: comp.id,
          code: 'pipe_overpressure',
          message: `Péc tưới "${comp.properties.label ?? comp.id}" quá áp (${pBar.toFixed(1)} / ${maxBar.toFixed(1)} bar) — nguy cơ bung đầu phun!`,
        });
      }

      const src = sourceAtNode.get(inKey);
      if (flowLph > 0 && src?.type === 'tank') {
        tankOutflowLph.set(src.id, (tankOutflowLph.get(src.id) ?? 0) + flowLph);
      }
      if (flowLph > 0) {
        for (const p of pipes) {
          if (
            (p.from.componentId === comp.id && p.from.pin === 'in') ||
            (p.to.componentId === comp.id && p.to.pin === 'in')
          ) {
            activeFlowByPipe.set(p.id, (activeFlowByPipe.get(p.id) ?? 0) + flowLph);
          }
        }
      }
    }

    if (comp.type === 'solenoid_valve') {
      const inP = pressureAtNode.get(`${comp.id}:in`) ?? 0;
      const outP = pressureAtNode.get(`${comp.id}:out`) ?? 0;
      const maxP = Math.max(inP, outP);
      const ratedP = comp.properties.maxPressureBar ?? 10;
      res.pressureBar = Math.round(maxP * 100) / 100;
      if (res.valveOpen && maxP > 0.05) {
        const orifice = comp.properties.valveOrificeMm ?? 15;
        res.flowRateLph = computeNozzleFlowLph(orifice, maxP, 100, 1);
      }
      if (maxP > ratedP) {
        warnings.push({
          componentId: comp.id,
          code: 'pipe_overpressure',
          message: `Van điện từ "${comp.properties.label ?? comp.id}" quá áp (${maxP.toFixed(1)} / ${ratedP.toFixed(1)} bar) — nguy cơ rò rỉ gioăng!`,
        });
      }
    }

    if (comp.type === 'water_tank') {
      const inKey = `${comp.id}:in`;
      const src = sourceAtNode.get(inKey);
      const inP = pressureAtNode.get(inKey) ?? 0;
      if (src?.type === 'pump' && inP > 0.1) {
        const pumpFlow = motorPumpFlow.get(src.id) ?? 0;
        // Nếu ống cấp bị vỡ trước bồn, chỉ còn ~25% lưu lượng tới được bồn
        const hasBurstUpstream = [...burstPipeIds].some(
          (id) => preBurst.sourceAtNode.get(`${id}`)?.id === src.id || burstPipeIds.size > 0
        );
        tankInflowLph.set(
          comp.id,
          (tankInflowLph.get(comp.id) ?? 0) + (hasBurstUpstream ? pumpFlow * 0.25 : pumpFlow)
        );
      }
    }
  }

  // 5. Cập nhật trạng thái đường ống (áp suất, sụt áp ma sát, vận tốc, cảnh báo vỡ ống)
  for (const pipe of pipes) {
    const aKey = `${pipe.from.componentId}:${pipe.from.pin}`;
    const bKey = `${pipe.to.componentId}:${pipe.to.pin}`;
    const burst = burstPipeIds.has(pipe.id);
    const pBar = burst
      ? (burstPeakPressure.get(pipe.id) ?? Math.max(pressureAtNode.get(aKey) ?? 0, pressureAtNode.get(bKey) ?? 0))
      : Math.max(pressureAtNode.get(aKey) ?? 0, pressureAtNode.get(bKey) ?? 0);
    const diaMm = pipe.pipeDiameterMm ?? 25;
    const wallMm = pipe.pipeWallMm ?? 2.0;
    const mat: PipeMaterial = pipe.pipeMaterial ?? 'pvc';
    const maxP = pipe.pipeMaxPressureBar ?? computePipeRatedPressureBar(diaMm, wallMm, mat);

    let flowLph = activeFlowByPipe.get(pipe.id) ?? 0;
    if (flowLph === 0 && pBar > 0.05) {
      const aComp = compsById.get(pipe.from.componentId);
      const bComp = compsById.get(pipe.to.componentId);
      const pumpId =
        aComp && motorPumpFlow.has(aComp.id)
          ? aComp.id
          : bComp && motorPumpFlow.has(bComp.id)
            ? bComp.id
            : null;
      if (pumpId) flowLph = motorPumpFlow.get(pumpId) ?? 0;
    }

    const innerD = Math.max(4, diaMm - 2 * wallMm) / 1000;
    const areaM2 = Math.PI * (innerD / 2) ** 2;
    const velocityMs = flowLph > 0 ? Math.round((flowLph / 3_600_000 / areaM2) * 100) / 100 : 0;
    const frictionLossBar = computePipeFrictionLossBar(flowLph, diaMm, wallMm, mat);

    wireResults[pipe.id] = {
      id: pipe.id,
      current: 0,
      voltage: 0,
      active: flowLph > 1 || pBar > 0.1,
      flowRateLph: Math.round(flowLph * 10) / 10,
      pressureBar: Math.round(pBar * 100) / 100,
      velocityMs,
      frictionLossBar,
      pipeBurst: burst,
    };

    if (burst) {
      warnings.push({
        wireId: pipe.id,
        code: 'pipe_overpressure',
        message: `VỠ ỐNG ${PIPE_MATERIAL_SPECS[mat].label} Ø${diaMm}mm! Áp ${pBar.toFixed(1)} bar > giới hạn ${maxP.toFixed(1)} bar — tụt áp 80% phía sau điểm vỡ.`,
      });
    }
  }

  // 6. Tích phân mực nước bồn theo thời gian dt (bỏ qua bể ngầm vô cực ∞)
  if (dt > 0) {
    for (const comp of components) {
      if (!isTankComponent(comp.type)) continue;
      if (isInfiniteUndergroundTank(comp)) {
        nextTankLevels[comp.id] = 100;
        const res = compResults[comp.id];
        if (res) {
          res.waterLevelPct = 100;
          res.flowRateLph = 0;
        }
        continue;
      }
      const isUnderground = comp.type === 'underground_tank';
      const volL = Math.max(50, comp.properties.tankVolumeLiters ?? (isUnderground ? 2000 : 1000));
      const inflow = tankInflowLph.get(comp.id) ?? 0;
      const outflow = tankOutflowLph.get(comp.id) ?? 0;
      // Nhân hệ số tua nhanh thời gian 30x để người dùng thấy mực nước lên/xuống trực quan
      const netLiters = ((inflow - outflow) / 3600) * dt * 30;
      const curL = ((nextTankLevels[comp.id] ?? (isUnderground ? 100 : 70)) / 100) * volL;
      const nextPct = Math.max(0, Math.min(100, ((curL + netLiters) / volL) * 100));
      nextTankLevels[comp.id] = nextPct;
      const res = compResults[comp.id];
      if (res) {
        res.waterLevelPct = Math.round(nextPct * 10) / 10;
        res.flowRateLph = Math.round((inflow - outflow) * 10) / 10;
      }
    }
  }

  return { tankLevels: nextTankLevels, warnings };
}

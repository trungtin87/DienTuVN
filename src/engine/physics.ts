import type {
  CircuitComponent,
  MotorPoles,
  SpeakerBand,
  ThermalState,
  WireGauge,
} from './types';

export const AMBIENT_TEMP_C = 25;

export interface SpeakerBandSpec {
  id: SpeakerBand;
  label: string;
  shortLabel: string;
  centerFreqHz: number;
  filterType: 'lowpass' | 'bandpass' | 'highpass';
  filterFreqHz: number;
  q: number;
  waveform: OscillatorType;
  accentColor: string;
}

export const SPEAKER_BAND_SPECS: Record<SpeakerBand, SpeakerBandSpec> = {
  bass: {
    id: 'bass',
    label: 'Bass (Trầm)',
    shortLabel: 'BASS',
    centerFreqHz: 95,
    filterType: 'lowpass',
    filterFreqHz: 220,
    q: 1.5,
    waveform: 'triangle',
    accentColor: '#0284c7',
  },
  mid: {
    id: 'mid',
    label: 'Mid (Trung)',
    shortLabel: 'MID',
    centerFreqHz: 850,
    filterType: 'bandpass',
    filterFreqHz: 900,
    q: 1.3,
    waveform: 'sawtooth',
    accentColor: '#10b981',
  },
  treble: {
    id: 'treble',
    label: 'Treble (Cao)',
    shortLabel: 'TREB',
    centerFreqHz: 4200,
    filterType: 'highpass',
    filterFreqHz: 2500,
    q: 1.0,
    waveform: 'sine',
    accentColor: '#f59e0b',
  },
};

export const WIRE_GAUGE_OPTIONS: WireGauge[] = [
  0.25, 0.5, 0.75, 1.0, 1.5, 2.5, 4.0, 6.0,
];

export const DEFAULT_WIRE_GAUGE: WireGauge = 1.5;

/** Bảng giới hạn dòng chịu tải định danh (Ampacity - A) theo tiết diện dây đồng (mm²) */
export const WIRE_AMPACITY_TABLE: Record<WireGauge, number> = {
  0.25: 2.0,
  0.5: 4.5,
  0.75: 6.0,
  1.0: 10.0,
  1.5: 14.0,
  2.5: 20.0,
  4.0: 27.0,
  6.0: 36.0,
};

/** Công suất định mức chuẩn cho điện trở (W) */
export const RESISTOR_POWER_OPTIONS = [0.25, 0.5, 1, 2, 5, 10];

/** Linh kiện hỗ trợ chuyển đổi kiểu chân THT (xuyên lỗ) <-> SMD (dán bề mặt) */
export const SMD_SUPPORTED_TYPES = new Set([
  'led',
  'resistor',
  'capacitor',
  'diode',
  'diode_zener',
  'diode_schottky',
  'bridge_rectifier',
  'npn',
  'pnp',
  'mosfet_n',
  'optocoupler',
  'scr',
  'triac',
  'ntc',
]);

/** Tùy chọn điện áp Zener phổ biến (V) */
export const ZENER_VOLTAGE_OPTIONS = [3.3, 5.1, 9.1, 12];

/** Tùy chọn dòng định danh cầu chì ống (A) */
export const FUSE_CURRENT_OPTIONS = [0.5, 1, 5, 10];

/** Công thức điện trở nhiệt NTC (10kΩ tại 25°C, B = 3950K) */
export function getNtcResistance(temperatureC: number, r25 = 10000, beta = 3950): number {
  const tC = Math.max(-20, Math.min(150, Number.isFinite(temperatureC) ? temperatureC : 25));
  const tK = tC + 273.15;
  const t0K = 298.15;
  const ohms = r25 * Math.exp(beta * (1 / tK - 1 / t0K));
  return Math.max(50, Math.round(ohms));
}

export function getWireAmpacity(gaugeMm2?: number): number {
  const g = (gaugeMm2 ?? DEFAULT_WIRE_GAUGE) as WireGauge;
  if (WIRE_AMPACITY_TABLE[g] !== undefined) {
    return WIRE_AMPACITY_TABLE[g];
  }
  // Nội suy an toàn cho tiết diện tùy biến
  const clamped = Math.max(0.1, gaugeMm2 ?? DEFAULT_WIRE_GAUGE);
  return Math.round(clamped * 8.5 * 10) / 10;
}

/** Điện trở suất dây đồng ở ~20°C (Ω·mm²/m) */
export const COPPER_RESISTIVITY_OHM_MM2_PER_M = 0.0175;

/** Tính điện trở dây dẫn đồng (Ω) theo chiều dài (m) và tiết diện (mm²). Mặc định 0 khi không áp dụng. */
export function computeWireResistanceOhm(lengthM?: number, gaugeMm2?: number): number {
  const len = Number.isFinite(lengthM) ? (lengthM ?? 0) : 0;
  if (len <= 0) return 0;
  const area = Math.max(0.1, Number.isFinite(gaugeMm2) ? (gaugeMm2 ?? DEFAULT_WIRE_GAUGE) : DEFAULT_WIRE_GAUGE);
  return Math.round(((COPPER_RESISTIVITY_OHM_MM2_PER_M * len) / area) * 10000) / 10000;
}

export interface WireLossEval {
  lengthM: number;
  resistanceOhm: number;
  voltageDropV: number;
  powerLossW: number;
}

/** Đánh giá suy hao điện áp và tổn hao nhiệt trên dây dẫn theo chiều dài thực tế */
export function evaluateWireLoss(
  currentA: number,
  lengthM?: number,
  gaugeMm2?: number
): WireLossEval {
  const len = Number.isFinite(lengthM) && (lengthM ?? 0) > 0 ? (lengthM ?? 0) : 0;
  const resistanceOhm = computeWireResistanceOhm(len, gaugeMm2);
  if (len <= 0 || resistanceOhm <= 0) {
    return { lengthM: 0, resistanceOhm: 0, voltageDropV: 0, powerLossW: 0 };
  }
  const absI = Math.abs(currentA);
  const voltageDropV = Math.round(absI * resistanceOhm * 100) / 100;
  const powerLossW = Math.round(absI * absI * resistanceOhm * 100) / 100;
  return { lengthM: len, resistanceOhm, voltageDropV, powerLossW };
}

export interface WireThermalEval {
  gaugeMm2: number;
  ampacity: number;
  loadRatio: number;
  thermalState: ThermalState;
  colorOverride: string | null;
}

/** Đánh giá mức nhiệt của dây dẫn dựa trên dòng thực tế so với dòng định danh */
export function evaluateWireThermal(
  currentA: number,
  gaugeMm2?: number,
  burned = false
): WireThermalEval {
  const gauge = gaugeMm2 ?? DEFAULT_WIRE_GAUGE;
  const ampacity = getWireAmpacity(gauge);
  const absI = Math.abs(currentA);
  const loadRatio = ampacity > 0 ? absI / ampacity : 0;

  if (burned) {
    return {
      gaugeMm2: gauge,
      ampacity,
      loadRatio,
      thermalState: 'burned',
      colorOverride: '#334155',
    };
  }
  if (loadRatio >= 1.2) {
    return {
      gaugeMm2: gauge,
      ampacity,
      loadRatio,
      thermalState: 'overheated',
      colorOverride: '#dc2626',
    };
  }
  if (loadRatio >= 0.8) {
    return {
      gaugeMm2: gauge,
      ampacity,
      loadRatio,
      thermalState: 'warm',
      colorOverride: loadRatio >= 1.0 ? '#ef4444' : '#f97316',
    };
  }
  return {
    gaugeMm2: gauge,
    ampacity,
    loadRatio,
    thermalState: 'normal',
    colorOverride: null,
  };
}

export interface MotorSpecs {
  poles: MotorPoles;
  frequencyHz: number;
  ratedVoltage: number;
  ratedPowerW: number;
  syncRpm: number;
  slip: number;
  ratedRpm: number;
  ratedCurrentA: number;
  coilWireGaugeMm2: number;
}

/**
 * Tính thông số kỹ thuật thực tế cho động cơ AC 1 pha, 3 pha và DC.
 * Công thức tốc độ: n = (120 * f / P) * (1 - s).
 * Ví dụ 750W 220V 1 pha 2 cực 50Hz -> ~2800 RPM, dây đồng ~0.63 mm².
 */
export function computeMotorSpecs(
  type: 'motor_1p' | 'motor_3p' | 'motor_dc',
  ratedPowerW?: number,
  ratedVoltage?: number,
  poles?: MotorPoles,
  frequencyHz = 50
): MotorSpecs {
  if (type === 'motor_dc') {
    const p = ratedPowerW ?? 18;
    const v = ratedVoltage ?? 12;
    const iRated = v > 0 ? Math.round((p / v) * 100) / 100 : 1.5;
    const coilGauge = Math.max(0.15, Math.round((iRated / 6.0) * 100) / 100);
    return {
      poles: 2,
      frequencyHz: 0,
      ratedVoltage: v,
      ratedPowerW: p,
      syncRpm: 3000,
      slip: 0,
      ratedRpm: Math.round(2400 + Math.min(1200, p * 4)),
      ratedCurrentA: iRated,
      coilWireGaugeMm2: coilGauge,
    };
  }

  const is3p = type === 'motor_3p';
  const p = ratedPowerW ?? (is3p ? 1500 : 750);
  const v = ratedVoltage ?? (is3p ? 380 : 220);
  const poleCount: MotorPoles = poles === 2 || poles === 4 || poles === 6 ? poles : is3p ? 4 : 2;
  const f = frequencyHz > 0 ? frequencyHz : 50;
  const syncRpm = (120 * f) / poleCount;
  // Hệ số trượt thực tế của động cơ không đồng bộ lồng sóc
  const slip = poleCount === 2 ? 0.066 : poleCount === 4 ? 0.04 : 0.04;
  const ratedRpm = Math.round(syncRpm * (1 - slip));

  const cosPhiEff = is3p ? 0.72 : 0.72;
  const ratedCurrentA =
    Math.round(
      (is3p ? p / (Math.sqrt(3) * v * cosPhiEff) : p / (v * cosPhiEff)) * 100
    ) / 100;

  // Mật độ dòng cuộn dây đồng ~7.5 A/mm² -> 750W 1 pha ~0.63 mm², 2000W 1 pha ~1.68 mm²
  const coilWireGaugeMm2 = Math.max(
    0.2,
    Math.round((ratedCurrentA / 7.5) * 100) / 100
  );

  return {
    poles: poleCount,
    frequencyHz: f,
    ratedVoltage: v,
    ratedPowerW: p,
    syncRpm,
    slip,
    ratedRpm,
    ratedCurrentA,
    coilWireGaugeMm2,
  };
}

/** Tính tốc độ quay thực tế theo điện áp cấp, mất pha và kẹt rotor */
export function computeActualMotorRpm(
  ratedRpm: number,
  appliedVoltage: number,
  ratedVoltage: number,
  isPhaseLoss = false,
  lockedRotor = false,
  burned = false
): number {
  if (burned || lockedRotor || appliedVoltage < ratedVoltage * 0.12) {
    return 0;
  }
  const vRatio = ratedVoltage > 0 ? appliedVoltage / ratedVoltage : 1;
  // Quá áp làm động cơ tăng tốc nhẹ nhưng nóng nhanh; sụt áp làm quay chậm rõ rệt
  const speedFactor = vRatio <= 1 ? Math.pow(vRatio, 0.85) : 1 + (vRatio - 1) * 0.45;
  const phaseFactor = isPhaseLoss ? 0.25 : 1;
  return Math.max(0, Math.round(ratedRpm * Math.min(1.8, speedFactor) * phaseFactor));
}

/** Lấy giới hạn công suất chịu tải mặc định (W) cho từng loại linh kiện */
export function getDefaultRatedPower(comp: CircuitComponent): number | null {
  const custom = comp.properties.ratedPower;
  switch (comp.type) {
    case 'resistor':
      return custom ?? 0.25;
    case 'led':
      return custom ?? 0.15;
    case 'led_rgb':
      return custom ?? 0.35;
    case 'ac_lamp':
      return custom ?? 60;
    case 'motor_1p':
      return custom ?? 750;
    case 'motor_3p':
      return custom ?? 1500;
    case 'motor_dc':
      return custom ?? 18;
    case 'transformer':
      return custom ?? 100;
    case 'inductor':
      return custom ?? 20;
    case 'diode':
    case 'diode_schottky':
      return custom ?? 1.0;
    case 'diode_zener':
      return custom ?? 0.5;
    case 'bridge_rectifier':
      return custom ?? 4.0;
    case 'npn':
    case 'pnp':
      return custom ?? 0.625;
    case 'mosfet_n':
      return custom ?? 50;
    case 'scr':
    case 'triac':
      return custom ?? 15;
    case 'reg_78xx':
      return custom ?? 15;
    case 'speaker':
      return custom ?? 10;
    case 'ssr':
      return custom ?? 2200;
    case 'cb_1p':
    case 'cb_3p':
    case 'rccb':
      return custom ?? (comp.properties.tripCurrent ?? 16) * 230;
    case 'overload_relay':
      return custom ?? (comp.properties.tripCurrent ?? 4) * 380;
    case 'relay':
    case 'contactor':
    case 'timer_relay':
      return custom ?? 5;
    default:
      return null;
  }
}

export interface ComponentThermalEval {
  ratedPowerLimit: number | null;
  powerRatio: number;
  thermalState: ThermalState;
  burnReason?: string;
}

/** Đánh giá công suất tiêu tán và nguy cơ quá nhiệt / cháy cho từng linh kiện */
export function evaluateComponentThermal(
  comp: CircuitComponent,
  actualPowerW: number,
  appliedVoltage = 0,
  currentA = 0,
  isPhaseLoss = false
): ComponentThermalEval {
  const ratedLimit = getDefaultRatedPower(comp);

  if (comp.properties.burned) {
    return {
      ratedPowerLimit: ratedLimit,
      powerRatio: Math.max(1.5, ratedLimit ? actualPowerW / ratedLimit : 2),
      thermalState: 'burned',
      burnReason: comp.properties.burnReason ?? 'Linh kiện đã cháy / hở mạch',
    };
  }

  // Trường hợp động cơ AC / DC: kiểm tra quá áp, mất pha, kẹt rotor
  if (
    comp.type === 'motor_1p' ||
    comp.type === 'motor_3p' ||
    comp.type === 'motor_dc'
  ) {
    const specs = computeMotorSpecs(
      comp.type,
      comp.properties.ratedPower,
      comp.properties.ratedVoltage,
      comp.properties.poles,
      comp.properties.frequency ?? 50
    );
    const vRatio = specs.ratedVoltage > 0 ? appliedVoltage / specs.ratedVoltage : 0;
    const locked = Boolean(comp.properties.lockedRotor) && appliedVoltage >= specs.ratedVoltage * 0.2;
    const iRatio = specs.ratedCurrentA > 0 ? Math.abs(currentA) / specs.ratedCurrentA : 0;

    if (locked) {
      return {
        ratedPowerLimit: specs.ratedPowerW,
        powerRatio: Math.max(2.2, iRatio),
        thermalState: 'overheated',
        burnReason: `Kẹt rotor động cơ (${specs.ratedPowerW}W) — dòng tăng vọt gây cháy cuộn dây`,
      };
    }
    if (isPhaseLoss && appliedVoltage > 10) {
      return {
        ratedPowerLimit: specs.ratedPowerW,
        powerRatio: 1.65,
        thermalState: 'overheated',
        burnReason: 'Động cơ 3 pha mất pha — cuộn dây quá nhiệt cục bộ',
      };
    }
    if (vRatio >= 1.25) {
      return {
        ratedPowerLimit: specs.ratedPowerW,
        powerRatio: vRatio * vRatio,
        thermalState: 'overheated',
        burnReason: `Động cơ quá áp: ${Math.round(appliedVoltage)}V / ${specs.ratedVoltage}V định mức`,
      };
    }
    if (vRatio >= 1.12 || iRatio >= 1.05) {
      return {
        ratedPowerLimit: specs.ratedPowerW,
        powerRatio: Math.max(vRatio, iRatio),
        thermalState: 'warm',
      };
    }
    return {
      ratedPowerLimit: specs.ratedPowerW,
      powerRatio: Math.min(1, Math.max(vRatio * 0.85, iRatio)),
      thermalState: 'normal',
    };
  }

  // Trường hợp bóng đèn AC quá áp
  if (comp.type === 'ac_lamp') {
    const vRated = comp.properties.ratedVoltage ?? 220;
    const ratio = vRated > 0 ? appliedVoltage / vRated : 0;
    if (ratio >= 1.25) {
      return {
        ratedPowerLimit: ratedLimit,
        powerRatio: ratio * ratio,
        thermalState: 'overheated',
        burnReason: `Đèn AC quá áp: ${Math.round(appliedVoltage)}V / ${vRated}V định mức`,
      };
    }
    if (ratio >= 1.1) {
      return { ratedPowerLimit: ratedLimit, powerRatio: ratio, thermalState: 'warm' };
    }
    return { ratedPowerLimit: ratedLimit, powerRatio: ratio, thermalState: 'normal' };
  }

  // Trường hợp cuộn hút Relay / Contactor cấp quá áp
  if (comp.type === 'relay' || comp.type === 'contactor') {
    const vCoil = comp.properties.coilVoltage ?? (comp.type === 'relay' ? 5 : 24);
    const ratio = vCoil > 0 ? appliedVoltage / vCoil : 0;
    if (ratio >= 1.45) {
      return {
        ratedPowerLimit: ratedLimit,
        powerRatio: ratio * ratio,
        thermalState: 'overheated',
        burnReason: `Cuộn hút quá áp: ${appliedVoltage.toFixed(1)}V / ${vCoil}V`,
      };
    }
    return { ratedPowerLimit: ratedLimit, powerRatio: ratio, thermalState: 'normal' };
  }

  if (ratedLimit === null || ratedLimit <= 0) {
    return { ratedPowerLimit: null, powerRatio: 0, thermalState: 'normal' };
  }

  const ratio = Math.abs(actualPowerW) / ratedLimit;
  if (ratio > 1.25) {
    const fmtAct = actualPowerW < 10 ? actualPowerW.toFixed(2) : actualPowerW.toFixed(1);
    const fmtLim = ratedLimit < 1 ? ratedLimit.toFixed(2) : ratedLimit.toFixed(1);
    const labelMap: Partial<Record<CircuitComponent['type'], string>> = {
      resistor: 'Điện trở',
      led: 'Đèn LED',
      led_rgb: 'LED RGB',
      diode: 'Diode',
      diode_zener: 'Diode Zener',
      diode_schottky: 'Diode Schottky',
      bridge_rectifier: 'Cầu Diode',
      npn: 'Transistor NPN',
      pnp: 'Transistor PNP',
      mosfet_n: 'MOSFET kênh N',
      scr: 'Thyristor (SCR)',
      triac: 'Triac',
      reg_78xx: 'IC ổn áp 78xx',
      transformer: 'Biến áp',
      inductor: 'Cuộn cảm',
    };
    const name = labelMap[comp.type] ?? 'Linh kiện';
    return {
      ratedPowerLimit: ratedLimit,
      powerRatio: ratio,
      thermalState: 'overheated',
      burnReason: `${name} quá công suất: ${fmtAct}W / ${fmtLim}W`,
    };
  }
  if (ratio >= 0.85) {
    return {
      ratedPowerLimit: ratedLimit,
      powerRatio: ratio,
      thermalState: 'warm',
    };
  }
  return {
    ratedPowerLimit: ratedLimit,
    powerRatio: ratio,
    thermalState: 'normal',
  };
}

export interface ThermalModelParams {
  /** Nhiệt trở °C/W ước lượng */
  rThCPerW: number;
  /** Hằng số thời gian tăng nhiệt τ (giây) để phản hồi mượt trong mô phỏng */
  tauSec: number;
}

export function getComponentThermalParams(type: CircuitComponent['type']): ThermalModelParams {
  switch (type) {
    case 'resistor':
      return { rThCPerW: 160, tauSec: 1.4 };
    case 'ntc':
      return { rThCPerW: 120, tauSec: 1.8 };
    case 'led':
    case 'led_rgb':
      return { rThCPerW: 220, tauSec: 1.2 };
    case 'diode':
    case 'diode_zener':
    case 'diode_schottky':
    case 'bridge_rectifier':
      return { rThCPerW: 85, tauSec: 1.6 };
    case 'npn':
    case 'pnp':
    case 'mosfet_n':
    case 'mosfet_p':
    case 'scr':
    case 'triac':
      return { rThCPerW: 48, tauSec: 1.6 };
    case 'reg_78xx':
    case 'reg_3v3':
      return { rThCPerW: 14, tauSec: 2.2 };
    case 'speaker':
    case 'buzzer':
      return { rThCPerW: 8, tauSec: 2.0 };
    case 'ac_source_1p':
    case 'ac_source_3p':
      // Ổ cắm / nguồn lưới chỉ nóng nhẹ do tổn hao tiếp xúc nội bộ, không phải tải tiêu thụ
      return { rThCPerW: 0.45, tauSec: 4.0 };
    case 'battery_9v':
    case 'battery_aa':
    case 'battery_1v5':
    case 'battery_coin_3v':
    case 'solar_cell':
    case 'power_supply':
      return { rThCPerW: 1.8, tauSec: 3.5 };
    case 'motor_dc':
    case 'motor_1p':
    case 'motor_3p':
    case 'transformer':
    case 'ac_lamp':
      return { rThCPerW: 0.9, tauSec: 2.8 };
    default:
      return { rThCPerW: 30, tauSec: 2.0 };
  }
}

/** Tính nội trở điển hình (Ω) của các khối nguồn để quy đổi nhiệt nội sinh P_int = I² * R_int */
function getPowerSourceInternalOhm(type: CircuitComponent['type']): number | null {
  switch (type) {
    case 'ac_source_1p':
    case 'ac_source_3p':
      return 0.15;
    case 'battery_9v':
    case 'battery_aa':
    case 'battery_1v5':
    case 'battery_coin_3v':
    case 'solar_cell':
      return 0.25;
    case 'power_supply':
      return 0.1;
    default:
      return null;
  }
}

/** Tính nhiệt độ xác lập của linh kiện dựa trên công suất tiêu tán thực tế */
export function computeComponentSteadyTemp(
  comp: CircuitComponent,
  actualPowerW: number,
  ambientC = AMBIENT_TEMP_C,
  currentA = 0
): number {
  const baseAmbient = comp.type === 'ntc' ? (comp.properties.temperatureC ?? ambientC) : ambientC;
  const params = getComponentThermalParams(comp.type);
  const ratedLimit = getDefaultRatedPower(comp);
  const rInt = getPowerSourceInternalOhm(comp.type);

  let deltaT = 0;
  if (rInt !== null) {
    // Khối nguồn chỉ phát nhiệt theo tổn hao nội trở I²·R_int, tuyệt đối không lấy công suất cấp tải V·I
    const iAbs = Math.max(0, Number.isFinite(currentA) ? Math.abs(currentA) : 0);
    const pLossInternal = iAbs * iAbs * rInt;
    deltaT = Math.min(85, pLossInternal * params.rThCPerW);
  } else {
    const absP = Math.max(0, Number.isFinite(actualPowerW) ? actualPowerW : 0);
    if (ratedLimit && ratedLimit > 0) {
      // Chuẩn hóa theo tỷ lệ tải công suất để cả linh kiện 0.25W lẫn 750W đều có dải nhiệt thực tế
      const ratio = absP / ratedLimit;
      deltaT = ratio <= 1 ? ratio * 55 : 55 + Math.min(180, (ratio - 1) * 95);
    } else {
      deltaT = Math.min(180, absP * params.rThCPerW);
    }
  }

  return Math.max(-20, Math.min(260, Math.round((baseAmbient + deltaT) * 10) / 10));
}

/** Tính nhiệt độ xác lập của dây dẫn theo dòng điện và tiết diện */
export function computeWireSteadyTemp(
  currentA: number,
  gaugeMm2?: number,
  ambientC = AMBIENT_TEMP_C
): number {
  const ampacity = getWireAmpacity(gaugeMm2);
  const ratio = ampacity > 0 ? Math.abs(currentA) / ampacity : 0;
  const deltaT = Math.min(165, ratio * ratio * 48);
  return Math.max(ambientC, Math.min(220, Math.round((ambientC + deltaT) * 10) / 10));
}

/** Bước tích phân nhiệt độ bậc 1: T(t+dt) = T(t) + (T_target - T(t)) * (1 - exp(-dt/tau)) */
export function stepTemperatureC(
  currentTempC: number,
  targetTempC: number,
  dt: number,
  tauSec: number
): number {
  if (!Number.isFinite(dt) || dt <= 0 || !Number.isFinite(tauSec) || tauSec <= 0) {
    return targetTempC;
  }
  const alpha = 1 - Math.exp(-dt / tauSec);
  const next = currentTempC + (targetTempC - currentTempC) * alpha;
  return Math.round(next * 10) / 10;
}

/** Ánh xạ nhiệt độ (°C) sang màu hiển thị trực quan cho lớp nhiệt độ */
export function getTemperatureColor(tempC: number): string {
  if (tempC >= 95) return '#dc2626';
  if (tempC >= 70) return '#ea580c';
  if (tempC >= 48) return '#d97706';
  if (tempC >= 34) return '#0d9488';
  return '#0284c7';
}


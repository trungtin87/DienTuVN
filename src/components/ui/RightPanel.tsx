import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Code2,
  Copy,
  Download,
  Info,
  Layers,
  Maximize2,
  PanelRightClose,
  RefreshCw,
  RotateCw,
  Save,
  Search,
  ShieldAlert,
  Trash2,
  Unlink,
  Upload,
  Volume2,
  VolumeX,
  Waypoints,
  X,
} from 'lucide-react';
import {
  COMPONENT_DEFS,
  formatCapacitance,
  formatCurrent,
  formatResistance,
  formatVoltage,
  getLdrResistance,
  getResistorColorBands,
  LED_COLOR_MAP,
  PALETTE_GROUPS,
  searchComponents,
  WIRE_COLORS,
} from '../../engine/componentMeta';
import {
  getCategoryTitle,
  getComponentShortName,
  getUiText,
} from '../../i18n/translations';
import { getComponentWikiGuide } from '../../i18n/wikiGuides';
import {
  loadWikiFontSizeFromStorage,
  saveWikiFontSizeToStorage,
} from '../../utils/storage';
import {
  computeMotorSpecs,
  computeWireResistanceOhm,
  DEFAULT_WIRE_GAUGE,
  FUSE_CURRENT_OPTIONS,
  getDefaultRatedPower,
  getNtcResistance,
  getTemperatureColor,
  getWireAmpacity,
  RESISTOR_POWER_OPTIONS,
  SMD_SUPPORTED_TYPES,
  SPEAKER_BAND_SPECS,
  WIRE_GAUGE_OPTIONS,
  ZENER_VOLTAGE_OPTIONS,
} from '../../engine/physics';
import {
  computePipeRatedPressureBar,
  computeTankDimensions,
  PIPE_DIAMETER_OPTIONS,
  PIPE_MATERIAL_SPECS,
  PIPE_WALL_OPTIONS,
} from '../../engine/hydraulics';
import { CIRCUIT_PRESETS } from '../../engine/presets';
import { PresetThumbnail } from './PresetThumbnail';
import type {
  ComponentType,
  LedColor,
  McuDigitalPin,
  MotorHeadType,
  MotorPoles,
  MountStyle,
  PipeMaterial,
  SpeakerBand,
  WireGauge,
  WirelessProtocol,
} from '../../engine/types';
import {
  clampDynamicPinCount,
  getComponentPinMode,
  getFullPinoutSpec,
  hasFullPinout,
  isDynamicPinConnector,
} from '../../engine/pinoutCatalog';
import { useCircuitStore } from '../../store/useCircuitStore';
import { exportGroupToFile } from '../../utils/storage';
import { getDefaultDesignatorOffset } from '../../utils/designator';
import { getWirePolylinePoints } from '../../utils/wireGeometry';
import { ExtraMiniPartIcon } from '../parts/ExtraPartSymbol';
import { ColorPickerControl } from './ColorPickerControl';
import { MediaInspectorPanel } from './MediaInspectorPanel';
import { RangeNumberInput } from './RangeNumberInput';
import { SignalScope } from './SignalScope';

const COMPONENT_COLOR_PRESETS = [
  { name: 'Xanh dương', value: '#0284c7' },
  { name: 'Xanh lá', value: '#059669' },
  { name: 'Vàng cam', value: '#d97706' },
  { name: 'Đỏ', value: '#dc2626' },
];

const DESIGNATOR_COLOR_PRESETS = [
  { name: 'Xanh PCB', value: '#0369a1' },
  { name: 'Đen xám', value: '#1e293b' },
  { name: 'Trắng', value: '#f8fafc' },
  { name: 'Vàng silk', value: '#d97706' },
];

const STATUS_LABELS: Record<string, { text: string; className: string }> = {
  on: { text: 'Đang sáng / Dẫn', className: 'text-emerald-700 dark:text-emerald-400' },
  off: { text: 'Đang tắt / Ngắt', className: 'text-slate-500 dark:text-slate-400' },
  open: { text: 'Mạch hở', className: 'text-slate-500 dark:text-slate-400' },
  closed: { text: 'Đóng mạch', className: 'text-emerald-700 dark:text-emerald-400' },
  ok: { text: 'Hoạt động bình thường', className: 'text-sky-700 dark:text-sky-400' },
  reverse_biased: { text: 'Phân cực ngược', className: 'text-amber-700 dark:text-amber-400' },
  overcurrent: { text: 'Quá dòng / nguy cơ cháy', className: 'text-red-700 dark:text-red-400' },
  short_circuit: { text: 'Ngắn mạch nguy hiểm', className: 'text-red-700 dark:text-red-400' },
  floating: { text: 'Chưa nối kín mạch', className: 'text-slate-500 dark:text-slate-400' },
  cutoff: { text: 'Ngắt (Cutoff)', className: 'text-slate-500 dark:text-slate-400' },
  active: { text: 'Khuếch đại (Active)', className: 'text-sky-700 dark:text-sky-400' },
  saturated: { text: 'Bão hòa (ON)', className: 'text-emerald-700 dark:text-emerald-400' },
  charging: { text: 'Đang nạp điện', className: 'text-sky-700 dark:text-sky-400' },
  discharging: { text: 'Đang xả điện', className: 'text-amber-700 dark:text-amber-400' },
  high: { text: 'Mức CAO (5V)', className: 'text-emerald-700 dark:text-emerald-400' },
  low: { text: 'Mức THẤP (0V)', className: 'text-slate-500 dark:text-slate-400' },
  tripped: { text: 'CB ĐÃ NHẢY (Trip)', className: 'text-red-700 dark:text-red-400' },
  energized: { text: 'Đã cấp điện (HÚT)', className: 'text-emerald-700 dark:text-emerald-400' },
  running: { text: 'Đang quay / Chạy', className: 'text-emerald-700 dark:text-emerald-400' },
  phase_loss: { text: 'Cảnh báo MẤT PHA', className: 'text-amber-700 dark:text-amber-400' },
  transmitting: { text: 'Đang phát sóng', className: 'text-sky-700 dark:text-sky-400' },
  receiving: { text: 'Đã nhận & giải mã', className: 'text-emerald-700 dark:text-emerald-400' },
  overheated: { text: 'Quá nhiệt / Quá công suất!', className: 'text-orange-700 dark:text-orange-400' },
  burned: { text: 'Đã cháy / Hở mạch', className: 'text-red-700 dark:text-red-400' },
};

const MiniPartIcon: React.FC<{ type: ComponentType }> = ({ type }) => {
  switch (type) {
    case 'battery_9v':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="10" y="11" width="20" height="23" rx="3" className="fill-slate-800 stroke-slate-600" strokeWidth="1.5" />
          <rect x="11" y="12" width="18" height="7" rx="2" fill="#d97706" />
          <line x1="15" y1="6" x2="15" y2="11" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="25" y1="6" x2="25" y2="11" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
          <text x="20" y="29" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="700">9V</text>
        </svg>
      );
    case 'battery_aa':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <line x1="3" y1="20" x2="9" y2="20" stroke="#64748b" strokeWidth="2.5" />
          <line x1="31" y1="20" x2="37" y2="20" stroke="#64748b" strokeWidth="2.5" />
          <rect x="8" y="12" width="23" height="16" rx="3" className="fill-slate-800 stroke-slate-600" strokeWidth="1.5" />
          <rect x="23" y="13" width="7" height="14" rx="2" fill="#0284c7" />
        </svg>
      );
    case 'resistor':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <line x1="3" y1="20" x2="9" y2="20" stroke="#64748b" strokeWidth="2.5" />
          <line x1="31" y1="20" x2="37" y2="20" stroke="#64748b" strokeWidth="2.5" />
          <rect x="9" y="13" width="22" height="14" rx="5" fill="#e7d3ad" stroke="#927a52" strokeWidth="1.5" />
          <rect x="13" y="14" width="2.5" height="12" fill="#ea580c" />
          <rect x="18" y="14" width="2.5" height="12" fill="#ea580c" />
          <rect x="23" y="14" width="2.5" height="12" fill="#78350f" />
        </svg>
      );
    case 'ldr':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <line x1="3" y1="20" x2="10" y2="20" stroke="#64748b" strokeWidth="2.5" />
          <line x1="30" y1="20" x2="37" y2="20" stroke="#64748b" strokeWidth="2.5" />
          <circle cx="20" cy="20" r="10" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
          <path d="M13 20l4-4 3 8 4-8 3 4" fill="none" stroke="#b45309" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'capacitor':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <line x1="15" y1="26" x2="15" y2="35" stroke="#64748b" strokeWidth="2.5" />
          <line x1="25" y1="26" x2="25" y2="35" stroke="#64748b" strokeWidth="2.5" />
          <rect x="10" y="7" width="20" height="20" rx="3" fill="#0c4a6e" stroke="#0369a1" strokeWidth="1.5" />
          <rect x="24" y="8" width="5" height="18" rx="1" fill="#e2e8f0" />
        </svg>
      );
    case 'diode':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <line x1="3" y1="20" x2="10" y2="20" stroke="#64748b" strokeWidth="2.5" />
          <line x1="30" y1="20" x2="37" y2="20" stroke="#64748b" strokeWidth="2.5" />
          <rect x="10" y="13" width="20" height="14" rx="2" fill="#0f172a" stroke="#475569" strokeWidth="1.5" />
          <rect x="23" y="13.5" width="4" height="13" fill="#e2e8f0" />
        </svg>
      );
    case 'npn':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <line x1="13" y1="25" x2="13" y2="34" stroke="#64748b" strokeWidth="2" />
          <line x1="20" y1="25" x2="20" y2="34" stroke="#64748b" strokeWidth="2" />
          <line x1="27" y1="25" x2="27" y2="34" stroke="#64748b" strokeWidth="2" />
          <path d="M10 26V16a10 9 0 0 1 20 0v10z" fill="#0f172a" stroke="#475569" strokeWidth="1.5" />
        </svg>
      );
    case 'led':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <line x1="15" y1="24" x2="15" y2="34" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="25" y1="24" x2="25" y2="34" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M12 24V15a8 8 0 0 1 16 0v9z" fill="#ef4444" fillOpacity="0.85" stroke="#dc2626" strokeWidth="1.5" />
          <rect x="10" y="22" width="20" height="4" rx="1.5" fill="#dc2626" />
        </svg>
      );
    case 'switch':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <line x1="3" y1="22" x2="12" y2="22" stroke="#64748b" strokeWidth="2.5" />
          <line x1="28" y1="22" x2="37" y2="22" stroke="#64748b" strokeWidth="2.5" />
          <circle cx="12" cy="22" r="3" className="fill-slate-700 dark:fill-slate-300" />
          <circle cx="28" cy="22" r="3" className="fill-slate-700 dark:fill-slate-300" />
          <line x1="12" y1="22" x2="26" y2="12" stroke="#059669" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'push_button':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <line x1="3" y1="20" x2="9" y2="20" stroke="#64748b" strokeWidth="2.5" />
          <line x1="31" y1="20" x2="37" y2="20" stroke="#64748b" strokeWidth="2.5" />
          <rect x="9" y="9" width="22" height="22" rx="4" className="fill-slate-200 stroke-slate-400" strokeWidth="1.5" />
          <circle cx="20" cy="20" r="6" fill="#ef4444" />
        </svg>
      );
    case 'potentiometer':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <line x1="12" y1="27" x2="12" y2="34" stroke="#64748b" strokeWidth="2" />
          <line x1="20" y1="27" x2="20" y2="34" stroke="#64748b" strokeWidth="2" />
          <line x1="28" y1="27" x2="28" y2="34" stroke="#64748b" strokeWidth="2" />
          <rect x="8" y="8" width="24" height="19" rx="4" fill="#0c4a6e" stroke="#0369a1" strokeWidth="1.5" />
          <circle cx="20" cy="17" r="6" fill="#e2e8f0" />
          <line x1="20" y1="17" x2="24" y2="13" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'logic_and':
    case 'logic_or':
    case 'logic_not': {
      const txt = type === 'logic_and' ? '&' : type === 'logic_or' ? '≥1' : '!1';
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="8" y="10" width="24" height="20" rx="4" fill="#0f172a" stroke="#475569" strokeWidth="1.5" />
          <text x="20" y="24" textAnchor="middle" fill="#34d399" fontSize="11" fontWeight="700" fontFamily="monospace">
            {txt}
          </text>
        </svg>
      );
    }
    case 'mcu':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="8" y="5" width="24" height="30" rx="4" fill="#115e59" stroke="#0d9488" strokeWidth="1.5" />
          <rect x="14" y="12" width="12" height="15" rx="2" fill="#0f172a" />
          <circle cx="20" cy="8.5" r="1.5" fill="#34d399" />
        </svg>
      );
    case 'breadboard':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="6" y="7" width="28" height="26" rx="3" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.5" />
          <line x1="8" y1="11" x2="32" y2="11" stroke="#dc2626" strokeWidth="1.2" />
          <line x1="8" y1="29" x2="32" y2="29" stroke="#2563eb" strokeWidth="1.2" />
          <line x1="6" y1="20" x2="34" y2="20" stroke="#94a3b8" strokeWidth="2" />
        </svg>
      );
    case 'multimeter':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="9" y="5" width="22" height="28" rx="4" fill="#fbbf24" stroke="#d97706" strokeWidth="1.5" />
          <rect x="12" y="9" width="16" height="9" rx="1.5" fill="#cbd5c0" />
          <circle cx="20" cy="24" r="5" fill="#1e293b" />
          <line x1="15" y1="33" x2="15" y2="38" stroke="#ef4444" strokeWidth="2" />
          <line x1="25" y1="33" x2="25" y2="38" stroke="#334155" strokeWidth="2" />
        </svg>
      );
    case 'led_rgb':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <line x1="11" y1="24" x2="11" y2="34" stroke="#ef4444" strokeWidth="2" />
          <line x1="17" y1="24" x2="17" y2="34" stroke="#475569" strokeWidth="2" />
          <line x1="23" y1="24" x2="23" y2="34" stroke="#10b981" strokeWidth="2" />
          <line x1="29" y1="24" x2="29" y2="34" stroke="#3b82f6" strokeWidth="2" />
          <path d="M11 23V15a9 9 0 0 1 18 0v8z" fill="#a855f7" fillOpacity="0.85" stroke="#7e22ce" strokeWidth="1.4" />
        </svg>
      );
    case 'led_7seg':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="9" y="5" width="22" height="30" rx="3" fill="#0f172a" stroke="#475569" strokeWidth="1.5" />
          <rect x="14" y="10" width="12" height="2.5" rx="1" fill="#ef4444" />
          <rect x="24" y="12" width="2.5" height="7" rx="1" fill="#ef4444" />
          <rect x="14" y="18.5" width="12" height="2.5" rx="1" fill="#ef4444" />
          <rect x="24" y="21" width="2.5" height="7" rx="1" fill="#ef4444" />
          <rect x="14" y="27.5" width="12" height="2.5" rx="1" fill="#ef4444" />
        </svg>
      );
    case 'lcd_16x2':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="4" y="10" width="32" height="20" rx="3" fill="#14532d" stroke="#166534" strokeWidth="1.5" />
          <rect x="8" y="14" width="24" height="12" rx="1.5" fill="#84cc16" />
          <line x1="10" y1="18" x2="26" y2="18" stroke="#14532d" strokeWidth="1.5" />
          <line x1="10" y1="22" x2="22" y2="22" stroke="#14532d" strokeWidth="1.5" />
        </svg>
      );
    case 'ac_source_1p':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="6" y="8" width="28" height="24" rx="5" fill="#0f172a" stroke="#f97316" strokeWidth="1.5" />
          <path d="M12 20q4-7 8 0t8 0" fill="none" stroke="#fdba74" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'ac_source_3p':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="5" y="7" width="30" height="26" rx="5" fill="#0f172a" stroke="#ef4444" strokeWidth="1.5" />
          <text x="20" y="19" textAnchor="middle" fill="#fca5a5" fontSize="8" fontWeight="700">3P~</text>
          <text x="20" y="28" textAnchor="middle" fill="#fbbf24" fontSize="7" fontWeight="700">380V</text>
        </svg>
      );
    case 'cb_1p':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="10" y="6" width="20" height="28" rx="3" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
          <rect x="10" y="6" width="20" height="6" rx="2" fill="#059669" />
          <rect x="14" y="18" width="12" height="6" rx="1.5" fill="#059669" />
        </svg>
      );
    case 'cb_3p':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="6" y="6" width="28" height="28" rx="3" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.5" />
          <rect x="6" y="6" width="28" height="6" rx="2" fill="#059669" />
          <rect x="10" y="18" width="20" height="6" rx="1.5" fill="#059669" />
        </svg>
      );
    case 'relay':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="6" y="8" width="28" height="24" rx="4" fill="#0c4a6e" stroke="#0284c7" strokeWidth="1.5" />
          <rect x="10" y="14" width="7" height="12" rx="1" fill="#38bdf8" />
          <line x1="22" y1="20" x2="30" y2="14" stroke="#34d399" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'contactor':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="5" y="7" width="30" height="26" rx="4" fill="#1e293b" stroke="#64748b" strokeWidth="1.5" />
          <rect x="5" y="7" width="30" height="6" rx="2" fill="#059669" />
          <line x1="12" y1="16" x2="12" y2="28" stroke="#34d399" strokeWidth="2" />
          <line x1="20" y1="16" x2="20" y2="28" stroke="#34d399" strokeWidth="2" />
          <line x1="28" y1="16" x2="28" y2="28" stroke="#34d399" strokeWidth="2" />
        </svg>
      );
    case 'transformer':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="6" y="8" width="28" height="24" rx="4" fill="#f1f5f9" stroke="#64748b" strokeWidth="1.5" />
          <line x1="19" y1="12" x2="19" y2="28" stroke="#475569" strokeWidth="1.8" />
          <line x1="21" y1="12" x2="21" y2="28" stroke="#475569" strokeWidth="1.8" />
          <path d="M12 12a3 3 0 0 1 0 6 3 3 0 0 1 0 6 3 3 0 0 1 0 4" fill="none" stroke="#d97706" strokeWidth="2" />
          <path d="M28 12a3 3 0 0 0 0 6 3 3 0 0 0 0 6 3 3 0 0 0 0 4" fill="none" stroke="#0284c7" strokeWidth="2" />
        </svg>
      );
    case 'inductor':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <path d="M5 22a4 4 0 0 1 8 0 4 4 0 0 1 8 0 4 4 0 0 1 8 0 4 4 0 0 1 6 0" fill="none" stroke="#d97706" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="6" y1="14" x2="34" y2="14" stroke="#475569" strokeWidth="1.8" />
        </svg>
      );
    case 'ac_capacitor':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <line x1="4" y1="20" x2="16" y2="20" stroke="#64748b" strokeWidth="2.5" />
          <line x1="24" y1="20" x2="36" y2="20" stroke="#64748b" strokeWidth="2.5" />
          <line x1="16" y1="10" x2="16" y2="30" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />
          <line x1="24" y1="10" x2="24" y2="30" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'ac_lamp':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <circle cx="20" cy="17" r="10" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
          <rect x="15" y="26" width="10" height="7" rx="2" fill="#64748b" />
        </svg>
      );
    case 'motor_1p':
    case 'motor_3p':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="6" y="6" width="28" height="28" rx="6" fill="#334155" stroke="#64748b" strokeWidth="1.5" />
          <circle cx="20" cy="20" r="10" fill="#064e3b" stroke="#10b981" strokeWidth="1.5" />
          <text x="20" y="23" textAnchor="middle" fill="#f8fafc" fontSize="8" fontWeight="700">
            {type === 'motor_3p' ? '3~' : '1~'}
          </text>
        </svg>
      );
    case 'rf_tx':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="6" y="10" width="24" height="20" rx="4" fill="#0c4a6e" stroke="#0284c7" strokeWidth="1.5" />
          <path d="M31 15a7 7 0 0 1 0 10M34 12a11 11 0 0 1 0 16" fill="none" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
          <text x="18" y="23" textAnchor="middle" fill="#e0f2fe" fontSize="8" fontWeight="700">TX</text>
        </svg>
      );
    case 'rf_rx':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="10" y="10" width="24" height="20" rx="4" fill="#134e4a" stroke="#14b8a6" strokeWidth="1.5" />
          <path d="M9 15a7 7 0 0 0 0 10M6 12a11 11 0 0 0 0 16" fill="none" stroke="#2dd4bf" strokeWidth="1.8" strokeLinecap="round" />
          <text x="22" y="23" textAnchor="middle" fill="#ccfbf1" fontSize="8" fontWeight="700">RX</text>
        </svg>
      );
    case 'motor_dc':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <circle cx="20" cy="18" r="12" fill="#475569" stroke="#334155" strokeWidth="1.5" />
          <circle cx="20" cy="18" r="4" fill="#e2e8f0" />
          <line x1="15" y1="29" x2="15" y2="36" stroke="#ef4444" strokeWidth="2.2" />
          <line x1="25" y1="29" x2="25" y2="36" stroke="#334155" strokeWidth="2.2" />
        </svg>
      );
    case 'buzzer':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <circle cx="20" cy="19" r="12" fill="#0f172a" stroke="#475569" strokeWidth="1.5" />
          <circle cx="20" cy="19" r="4" fill="#94a3b8" />
          <line x1="15" y1="31" x2="15" y2="36" stroke="#64748b" strokeWidth="2" />
          <line x1="25" y1="31" x2="25" y2="36" stroke="#64748b" strokeWidth="2" />
        </svg>
      );
    case 'speaker':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="8" y="6" width="24" height="27" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
          <circle cx="20" cy="19" r="8.5" fill="#334155" stroke="#94a3b8" strokeWidth="1.2" />
          <circle cx="20" cy="19" r="3.2" fill="#0f172a" />
          <line x1="15" y1="33" x2="15" y2="37" stroke="#ef4444" strokeWidth="2" />
          <line x1="25" y1="33" x2="25" y2="37" stroke="#64748b" strokeWidth="2" />
        </svg>
      );
    case 'servo':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="7" y="13" width="26" height="18" rx="3" fill="#0284c7" stroke="#0369a1" strokeWidth="1.5" />
          <circle cx="17" cy="18" r="4" fill="#f8fafc" />
          <line x1="17" y1="18" x2="29" y2="8" stroke="#f8fafc" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'ultrasonic':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="4" y="11" width="32" height="18" rx="3" fill="#0369a1" stroke="#075985" strokeWidth="1.5" />
          <circle cx="13" cy="20" r="6" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />
          <circle cx="27" cy="20" r="6" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />
        </svg>
      );
    case 'water_tank':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="9" y="8" width="22" height="26" rx="3" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.8" />
          <rect x="10.5" y="18" width="19" height="14.5" rx="1.5" fill="#0284c7" fillOpacity="0.82" />
          <line x1="9" y1="18" x2="31" y2="18" stroke="#bae6fd" strokeWidth="1.2" />
          <line x1="4" y1="13" x2="9" y2="13" stroke="#0284c7" strokeWidth="2.4" />
          <line x1="31" y1="29" x2="36" y2="29" stroke="#0284c7" strokeWidth="2.4" />
        </svg>
      );
    case 'underground_tank':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <line x1="3" y1="12" x2="37" y2="12" stroke="#92400e" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="6" y="12" width="27" height="22" rx="2.5" fill="#cbd5e1" stroke="#78350f" strokeWidth="1.8" />
          <rect x="8" y="16" width="23" height="16" rx="1.2" fill="#0369a1" fillOpacity="0.88" />
          <path d="M8 18 Q13 16 19.5 18 T31 18" fill="none" stroke="#7dd3fc" strokeWidth="1.2" />
          <text x="19.5" y="27.5" textAnchor="middle" fill="#e0f2fe" fontSize="11" fontWeight="700" fontFamily="monospace">∞</text>
          <line x1="33" y1="24" x2="38" y2="24" stroke="#0369a1" strokeWidth="2.4" />
        </svg>
      );
    case 'solenoid_valve':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="13" y="7" width="14" height="9" rx="1.5" fill="#0f172a" stroke="#475569" strokeWidth="1.3" />
          <line x1="20" y1="16" x2="20" y2="24" stroke="#64748b" strokeWidth="2" />
          <polygon points="9,18 20,24 9,30" fill="#0284c7" stroke="#075985" strokeWidth="1.4" />
          <polygon points="31,18 20,24 31,30" fill="#0284c7" stroke="#075985" strokeWidth="1.4" />
          <line x1="4" y1="24" x2="9" y2="24" stroke="#0284c7" strokeWidth="2.2" />
          <line x1="31" y1="24" x2="36" y2="24" stroke="#0284c7" strokeWidth="2.2" />
        </svg>
      );
    case 'sprinkler_valve':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <line x1="6" y1="28" x2="22" y2="28" stroke="#0284c7" strokeWidth="2.6" />
          <line x1="22" y1="28" x2="22" y2="16" stroke="#475569" strokeWidth="3.2" strokeLinecap="round" />
          <rect x="16" y="21" width="12" height="4" rx="1.5" fill="#dc2626" />
          <path d="M22 15 L31 8 M22 15 L34 15 M22 15 L31 22" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'float_switch':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="8" y="6" width="24" height="12" rx="2.5" fill="#0f172a" stroke="#10b981" strokeWidth="1.6" />
          <line x1="12" y1="12" x2="26" y2="10" stroke="#34d399" strokeWidth="2" strokeLinecap="round" />
          <line x1="20" y1="18" x2="20" y2="27" stroke="#334155" strokeWidth="1.8" />
          <circle cx="20" cy="29" r="5.5" fill="#f97316" stroke="#9a3412" strokeWidth="1.4" />
          <path d="M8 31 Q14 28 20 31 T32 31" fill="none" stroke="#0284c7" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'ground_pe':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <line x1="20" y1="6" x2="20" y2="20" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" />
          <line x1="20" y1="8" x2="20" y2="18" stroke="#facc15" strokeWidth="1.4" strokeDasharray="3 3" />
          <line x1="9" y1="21" x2="31" y2="21" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" />
          <line x1="13" y1="27" x2="27" y2="27" stroke="#16a34a" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="17" y1="33" x2="23" y2="33" stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'plc_unit':
      return (
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <rect x="8" y="6" width="24" height="28" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1.8" />
          <rect x="11" y="9" width="18" height="6" rx="1.5" fill="#312e81" />
          <circle cx="13" cy="19" r="1.8" fill="#22c55e" />
          <circle cx="13" cy="24" r="1.8" fill="#38bdf8" />
          <circle cx="13" cy="29" r="1.8" fill="#64748b" />
          <circle cx="27" cy="19" r="1.8" fill="#f59e0b" />
          <circle cx="27" cy="24" r="1.8" fill="#64748b" />
          <circle cx="27" cy="29" r="1.8" fill="#f59e0b" />
        </svg>
      );
    default:
      return <ExtraMiniPartIcon type={type} />;
  }
};

interface RightPanelProps {
  desktopOpen: boolean;
  desktopWidth: number;
  onDesktopWidthChange: (width: number, persistNow?: boolean) => void;
  onToggleDesktop: () => void;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
  onOpenFinder: () => void;
}

export const RightPanel: React.FC<RightPanelProps> = ({
  desktopOpen,
  desktopWidth,
  onDesktopWidthChange,
  onToggleDesktop,
  mobileOpen,
  onMobileOpenChange,
  onOpenFinder,
}) => {
  const {
    components,
    wires,
    selection,
    selectionSource,
    selectedComponentIds,
    savedGroups,
    projectName,
    activeWireColor,
    isSimulating,
    simulationResult,
    mcuPinSnapshot,
    showPinLabels,
    addComponent,
    rotateComponent,
    duplicateComponent,
    setComponentScale,
    groupSelectedComponents,
    ungroupComponents,
    scaleGroup,
    saveGroupTemplate,
    saveProjectToLibrary,
    insertGroupTemplate,
    deleteGroupTemplate,
    importGroupTemplate,
    updateComponentProperties,
    toggleSwitch,
    deleteSelected,
    deleteComponent,
    setPendingWireFrom,
    updateWireColor,
    updateWireGauge,
    updateWireLength,
    updatePipeProps,
    updateWireWaypoints,
    insertJunctionOnWire,
    replaceComponent,
    replaceFuse,
    resetOverloadRelay,
    testRccb,
    resetScrLatch,
    replaceWire,
    buzzerMuted,
    toggleBuzzerMute,
    setActiveWireColor,
    toggleShowPinLabels,
    setCodeDrawerOpen,
    openPlcDrawer,
    loadProject,
    language,
    showToast,
  } = useCircuitStore();
  const t = getUiText(language).rightPanel;

  const [tab, setTab] = useState<'palette' | 'inspector'>('palette');
  const [wikiOpen, setWikiOpen] = useState(true);
  const [wikiFontSize, setWikiFontSize] = useState<number>(() => loadWikiFontSizeFromStorage());
  const adjustWikiFontSize = (delta: number) => {
    setWikiFontSize((prev) => {
      const next = Math.min(18, Math.max(11, prev + delta));
      saveWikiFontSizeToStorage(next);
      return next;
    });
  };
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [paletteQuery, setPaletteQuery] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [desktopResizing, setDesktopResizing] = useState(false);
  const [mobileSheetVh, setMobileSheetVh] = useState(54);
  const groupFileInputRef = useRef<HTMLInputElement | null>(null);

  const startDesktopResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = desktopWidth;
    setDesktopResizing(true);
    let latestW = startW;

    const onMove = (ev: PointerEvent) => {
      latestW = Math.min(520, Math.max(240, Math.round(startW + (startX - ev.clientX))));
      onDesktopWidthChange(latestW, false);
    };
    const onUp = () => {
      setDesktopResizing(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      onDesktopWidthChange(latestW, true);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startMobileSheetResize = (e: React.PointerEvent<HTMLButtonElement>) => {
    const startY = e.clientY;
    const startVh = mobileSheetVh;
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      const dy = startY - ev.clientY;
      if (Math.abs(dy) > 4) moved = true;
      const nextVh = Math.min(
        82,
        Math.max(28, Math.round(startVh + (dy / window.innerHeight) * 100))
      );
      setMobileSheetVh(nextVh);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (!moved) onMobileOpenChange(false);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  useEffect(() => {
    if (selection && selectionSource === 'canvas') setTab('inspector');
    else if (!selection && tab === 'inspector') setTab('palette');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection, selectionSource]);

  const selectedComp =
    selection?.kind === 'component'
      ? components.find((c) => c.id === selection.id) ?? null
      : null;
  const selectedWire =
    selection?.kind === 'wire' ? wires.find((w) => w.id === selection.id) ?? null : null;

  const simComp = selectedComp ? simulationResult?.components[selectedComp.id] : undefined;
  const simWire = selectedWire ? simulationResult?.wires[selectedWire.id] : undefined;

  const handleQuickAdd = (type: ComponentType) => {
    const offset = (components.length % 5) * 40;
    addComponent(type, 460 + offset, 280 + offset);
    const label = getComponentShortName(type, COMPONENT_DEFS[type].shortName, language);
    showToast(
      language === 'en' ? `Added ${label} to canvas.` : `Đã thêm ${label} vào vùng vẽ.`,
      'info'
    );
  };

  const handleImportGroupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importGroupTemplate(String(reader.result ?? ''));
      if (!ok) showToast('Tệp JSON nhóm linh kiện không hợp lệ.', 'error');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const renderPalette = () => {
    const trimmed = paletteQuery.trim();
    const filteredDefs = trimmed ? searchComponents(trimmed) : [];
    const shownDefs = filteredDefs.slice(0, 60);
    return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1 min-w-0">
          <input
            type="text"
            value={paletteQuery}
            onChange={(e) => setPaletteQuery(e.target.value)}
            placeholder={t.filterPlaceholder}
            aria-label={t.filterAria}
            className="w-full min-h-[36px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 pr-10 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          {trimmed && (
            <button
              type="button"
              onClick={() => setPaletteQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-medium text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              {t.clearFilter}
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onOpenFinder}
          className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
          title="Shift+Space"
          aria-label={t.filterAria}
        >
          <Search className="h-4 w-4" />
        </button>
      </div>

      {trimmed ? (
        <div className="space-y-2">
          <p className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
            {t.foundCount(filteredDefs.length)}
            {filteredDefs.length > 60 ? t.firstSixtyNote : ''}
          </p>
          {shownDefs.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              {t.noMatch}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              {shownDefs.map((def) => {
                const displayName = getComponentShortName(def.type, def.shortName, language);
                return (
                <button
                  key={def.type}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/machky-component', def.type);
                    e.dataTransfer.effectAllowed = 'copy';
                  }}
                  onClick={() => handleQuickAdd(def.type)}
                  className="flex flex-col items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-2.5 text-center transition-colors hover:border-sky-400 hover:bg-sky-50/70 dark:border-slate-700/80 dark:bg-slate-900/70 dark:hover:border-sky-600 dark:hover:bg-sky-950/40 cursor-pointer"
                  aria-label={t.addAria(displayName)}
                  title={def.name}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-50 dark:bg-slate-800/80">
                    <MiniPartIcon type={def.type} />
                  </span>
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-200 leading-tight line-clamp-2">
                    {displayName}
                  </span>
                </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
      <>
      {PALETTE_GROUPS.map((group) => {
        const isCollapsed = Boolean(collapsedGroups[group.id]);
        return (
          <div
            key={group.id}
            className="rounded-lg border border-slate-200/80 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-800/20 overflow-hidden"
          >
            <button
              type="button"
              onClick={() =>
                setCollapsedGroups((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
              }
              aria-expanded={!isCollapsed}
              className="flex w-full items-center justify-between px-2.5 py-2 text-left hover:bg-slate-100/70 dark:hover:bg-slate-800/60 cursor-pointer"
            >
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                {isCollapsed ? (
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                )}
                {getCategoryTitle(group.id, group.title, language)}
              </span>
              <span className="font-mono text-[10px] font-medium text-slate-400">
                {group.items.length}
              </span>
            </button>
            {!isCollapsed && (
              <div className="grid grid-cols-2 gap-1.5 p-2 pt-0.5">
                {group.items.map((type) => {
                  const def = COMPONENT_DEFS[type];
                  const displayName = getComponentShortName(type, def.shortName, language);
                  return (
                    <button
                      key={type}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('application/machky-component', type);
                        e.dataTransfer.effectAllowed = 'copy';
                      }}
                      onClick={() => handleQuickAdd(type)}
                      className="flex flex-col items-center gap-1.5 rounded-lg border border-slate-200 bg-white p-2.5 text-center transition-colors hover:border-sky-400 hover:bg-sky-50/70 dark:border-slate-700/80 dark:bg-slate-900/70 dark:hover:border-sky-600 dark:hover:bg-sky-950/40 cursor-pointer"
                      aria-label={t.addAria(displayName)}
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-50 dark:bg-slate-800/80">
                        <MiniPartIcon type={type} />
                      </span>
                      <span className="text-xs font-medium text-slate-800 dark:text-slate-200 leading-tight">
                        {displayName}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      </>
      )}

      {/* Thư viện nhóm & dự án đã lưu cục bộ */}
      <div className="border-t border-slate-200 pt-3 dark:border-slate-800 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
            <Layers className="h-3.5 w-3.5 text-indigo-500" />
            {t.localLibrary} ({savedGroups.length})
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => saveProjectToLibrary(projectName)}
              disabled={components.length === 0}
              className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-[10.5px] font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-40 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
              title={t.saveProjectTitle}
            >
              <Save className="h-3 w-3" />
              <span>{t.saveProject}</span>
            </button>
            <button
              type="button"
              onClick={() => groupFileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[10.5px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              title={t.importGroupTitle}
            >
              <Upload className="h-3 w-3" />
              <span>{language === 'en' ? 'Import' : 'Nhập'}</span>
            </button>
          </div>
          <input
            ref={groupFileInputRef}
            type="file"
            accept=".json"
            onChange={handleImportGroupFile}
            className="hidden"
          />
        </div>
        {savedGroups.length === 0 ? (
          <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
            Quét chọn nhiều linh kiện để gom nhóm, hoặc bấm Lưu dự án để kéo thả toàn bộ mạch lại như một nhóm.
          </p>
        ) : (
          <div className="space-y-1.5">
            {savedGroups.map((grp) => (
              <div
                key={grp.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/machky-group', grp.id);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                className="flex items-center justify-between gap-1.5 rounded-lg border border-indigo-200/70 bg-indigo-50/40 px-2.5 py-1.5 cursor-grab active:cursor-grabbing dark:border-indigo-900/60 dark:bg-indigo-950/30"
                title="Kéo vào vùng vẽ hoặc nhấp để chèn như một nhóm (có thể rã nhóm)"
              >
                <button
                  type="button"
                  onClick={() => insertGroupTemplate(grp.id, 420, 260)}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <p className="truncate text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                    {grp.name}
                  </p>
                  <p className="font-mono text-[10px] text-indigo-600/80 dark:text-indigo-400">
                    {grp.components.length} LK · {grp.wires.length} dây · Kéo để chèn
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => exportGroupToFile(grp)}
                  className="rounded p-1 text-slate-500 hover:bg-white hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                  aria-label={`Xuất JSON nhóm ${grp.name}`}
                  title="Xuất tệp JSON"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteGroupTemplate(grp.id)}
                  className="rounded p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                  aria-label={`Xóa nhóm ${grp.name}`}
                  title="Xóa khỏi thư viện"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Default wire color */}
      <div className="border-t border-slate-200 pt-3.5 dark:border-slate-800">
        <ColorPickerControl
          label="Màu dây mặc định"
          value={activeWireColor}
          presets={WIRE_COLORS}
          onChange={setActiveWireColor}
          ariaLabel="Chọn màu dây mặc định tùy chỉnh"
        />
      </div>

      {/* Quick canvas toggle */}
      <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
        <label className="flex cursor-pointer items-center justify-between text-xs text-slate-700 dark:text-slate-300">
          <span>Hiện ký hiệu chân nối</span>
          <input
            type="checkbox"
            checked={showPinLabels}
            onChange={toggleShowPinLabels}
            className="h-4 w-4 rounded accent-sky-600"
          />
        </label>
      </div>

      {/* Mobile-accessible Presets list */}
      <div className="border-t border-slate-200 pt-3.5 dark:border-slate-800 md:hidden">
        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
          Mạch mẫu nhanh
        </p>
        <div className="mt-2 space-y-1.5">
          {CIRCUIT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                loadProject(preset.project);
                onMobileOpenChange(false);
                showToast(`Đã tải mẫu "${preset.name}".`, 'success');
              }}
              className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 p-1.5 text-left text-xs hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
            >
              <PresetThumbnail
                project={preset.project}
                className="h-12 w-16 shrink-0"
              />
              <span className="line-clamp-2 font-medium leading-snug text-slate-800 dark:text-slate-200">
                {preset.name}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
    );
  };

  const renderInspector = () => {
    if (!selectedComp && !selectedWire) {
      return (
        <div className="py-8 text-center">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Chưa chọn linh kiện hoặc dây nối
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Nhấn vào một phần tử trên vùng vẽ để chỉnh thông số.
          </p>
        </div>
      );
    }

    if (selectedWire) {
      if (selectedWire.kind === 'pipe') {
        const mat: PipeMaterial = selectedWire.pipeMaterial ?? 'pvc';
        const diaMm = selectedWire.pipeDiameterMm ?? 25;
        const wallMm = selectedWire.pipeWallMm ?? 2.0;
        const maxBar =
          selectedWire.pipeMaxPressureBar ??
          computePipeRatedPressureBar(diaMm, wallMm, mat);
        const curBar = simWire?.pressureBar ?? 0;
        const curFlow = simWire?.flowRateLph ?? 0;
        const curVel = simWire?.velocityMs ?? 0;
        const pressurePct = Math.min(200, Math.round((curBar / Math.max(0.5, maxBar)) * 100));
        const isBurst = Boolean(simWire?.pipeBurst);

        return (
          <div className="space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-semibold text-sky-800 dark:text-sky-300">
                  Đường ống nước
                </h3>
                <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {selectedWire.from.componentId}:{selectedWire.from.pin} → {selectedWire.to.componentId}:{selectedWire.to.pin}
                </p>
              </div>
              <button
                type="button"
                onClick={deleteSelected}
                className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50 cursor-pointer"
                aria-label="Xóa đường ống"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            {isBurst && (
              <div className="rounded-lg border border-red-300 bg-red-50 p-2.5 text-xs text-red-800 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-200 space-y-2">
                <p className="font-semibold">Cảnh báo quá áp — vỡ ống (tụt áp 80%)!</p>
                <p className="text-[11px] leading-snug">
                  Áp suất thực tế {curBar.toFixed(1)} bar vượt quá giới hạn chịu lực {maxBar.toFixed(1)} bar. Tăng độ dày thành, giảm công suất bơm hoặc đổi sang ống Thép chịu áp.
                </p>
                <button
                  type="button"
                  onClick={() => updatePipeProps(selectedWire.id, { pipeMaterial: 'steel', pipeWallMm: 3.6 })}
                  className="w-full rounded-md border border-red-400 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-100 dark:border-red-700 dark:bg-red-950 dark:text-red-200 dark:hover:bg-red-900/60 cursor-pointer"
                >
                  Đổi sang ống Thép chịu áp
                </button>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">Vật liệu ống</p>
              <div className="grid grid-cols-3 gap-1">
                {(['pvc', 'hdpe', 'steel'] as PipeMaterial[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => updatePipeProps(selectedWire.id, { pipeMaterial: m })}
                    className={`rounded-md border py-1.5 text-[11px] font-semibold cursor-pointer ${
                      mat === m
                        ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {m === 'pvc' ? 'PVC' : m === 'hdpe' ? 'HDPE' : 'Thép'}
                  </button>
                ))}
              </div>
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                {PIPE_MATERIAL_SPECS[mat].label}
              </p>
            </div>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">Đường kính ngoài (Ø)</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  Ø{diaMm} mm
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {PIPE_DIAMETER_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => updatePipeProps(selectedWire.id, { pipeDiameterMm: d })}
                    className={`rounded-md border py-1 font-mono text-[10.5px] font-medium cursor-pointer ${
                      diaMm === d
                        ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">Độ dày thành ống</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {wallMm.toFixed(1)} mm
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {PIPE_WALL_OPTIONS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => updatePipeProps(selectedWire.id, { pipeWallMm: t })}
                    className={`rounded-md border py-1 font-mono text-[10.5px] font-medium cursor-pointer ${
                      wallMm === t
                        ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800 space-y-2">
              <RangeNumberInput
                id="insp-pipe-length"
                label="Chiều dài ống"
                min={0}
                max={300}
                step={5}
                unit="m"
                valueBadge={
                  selectedWire.lengthM === undefined
                    ? '(MĐ ~6m)'
                    : selectedWire.lengthM === 0
                      ? '(tắt)'
                      : undefined
                }
                value={selectedWire.lengthM ?? 0}
                onChange={(val) => updatePipeProps(selectedWire.id, { lengthM: val })}
              />
              <div className="grid grid-cols-5 gap-1">
                {[
                  { label: 'MĐ', val: undefined },
                  { label: '0m', val: 0 },
                  { label: '20m', val: 20 },
                  { label: '60m', val: 60 },
                  { label: '150m', val: 150 },
                ].map((opt) => {
                  const active = selectedWire.lengthM === opt.val;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => updatePipeProps(selectedWire.id, { lengthM: opt.val })}
                      className={`rounded-md border py-1 font-mono text-[10.5px] font-medium cursor-pointer ${
                        active
                          ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-2.5 font-mono text-[11px] tabular-nums space-y-1.5 dark:border-sky-900/60 dark:bg-sky-950/30">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Áp chịu lực (Barlow):</span>
                <span className="font-semibold text-sky-800 dark:text-sky-300">
                  {maxBar.toFixed(1)} bar
                </span>
              </div>
              {isSimulating && simWire && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Áp suất hiện tại:</span>
                    <span className={`font-semibold ${isBurst ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-white'}`}>
                      {curBar.toFixed(2)} bar ({pressurePct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full transition-all ${
                        isBurst ? 'bg-red-600' : pressurePct > 75 ? 'bg-amber-500' : 'bg-sky-500'
                      }`}
                      style={{ width: `${Math.min(100, pressurePct)}%` }}
                    />
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Lưu lượng:</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {curFlow.toFixed(1)} L/h
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Vận tốc dòng:</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {curVel.toFixed(2)} m/s
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Sụt áp ma sát:</span>
                    <span
                      className={`font-semibold ${
                        (simWire.frictionLossBar ?? 0) >= 0.6
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {(simWire.frictionLossBar ?? 0).toFixed(2)} bar
                    </span>
                  </div>
                  {(simWire.frictionLossBar ?? 0) >= 0.6 && (
                    <p className="text-[10px] font-sans leading-snug text-amber-700 dark:text-amber-300">
                      Sụt áp cao trên đường ống dài — tăng Ø ống hoặc giảm chiều dài để giữ áp.
                    </p>
                  )}
                </>
              )}
            </div>

            <div>
              <ColorPickerControl
                label="Màu ống"
                value={selectedWire.color}
                presets={[
                  { name: 'Xanh PVC', value: '#0284c7' },
                  { name: 'Đen HDPE', value: '#0f172a' },
                  { name: 'Xám thép', value: '#64748b' },
                  { name: 'Xanh ngọc', value: '#0d9488' },
                ]}
                onChange={(hex) => updateWireColor(selectedWire.id, hex)}
                ariaLabel="Chọn màu ống nước tùy chỉnh"
              />
            </div>

            {selectedWire.waypoints && selectedWire.waypoints.length > 0 && (
              <button
                type="button"
                onClick={() => updateWireWaypoints(selectedWire.id, undefined, true)}
                className="w-full rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                Tự động xếp ống
              </button>
            )}
          </div>
        );
      }

      const currentGauge = (selectedWire.gaugeMm2 ?? DEFAULT_WIRE_GAUGE) as WireGauge;
      const ampacity = getWireAmpacity(currentGauge);
      const loadPct = simWire ? Math.min(200, Math.round((simWire.loadRatio ?? 0) * 100)) : 0;
      return (
        <div className="space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Dây dẫn
              </h3>
              <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {selectedWire.from.componentId}:{selectedWire.from.pin} → {selectedWire.to.componentId}:{selectedWire.to.pin}
              </p>
            </div>
            <button
              type="button"
              onClick={deleteSelected}
              className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
              aria-label="Xóa dây dẫn"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          {selectedWire.burned && (
            <div className="rounded-lg border border-red-300 bg-red-50 p-2.5 text-xs text-red-800 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-200 space-y-2">
              <p className="font-semibold">Dây đã cháy / đứt mạch</p>
              <p className="text-[11px] leading-snug">
                {selectedWire.burnReason ?? `Dòng vượt quá chịu tải dây ${currentGauge} mm² (${ampacity}A).`}
              </p>
              <button
                type="button"
                onClick={() => replaceWire(selectedWire.id)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-red-600 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Thay dây mới</span>
              </button>
            </div>
          )}

          <div>
            <ColorPickerControl
              label="Màu dây"
              value={selectedWire.color}
              presets={WIRE_COLORS}
              onChange={(hex) => updateWireColor(selectedWire.id, hex)}
              ariaLabel="Chọn màu dây tùy chỉnh"
            />
          </div>

          <div className="border-t border-slate-200 pt-3 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="insp-wire-gauge" className="font-medium text-slate-700 dark:text-slate-300">
                Tiết diện dây (mm²)
              </label>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {currentGauge} mm² · ~{ampacity}A
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {WIRE_GAUGE_OPTIONS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => updateWireGauge(selectedWire.id, g)}
                  className={`rounded-md border py-1 font-mono text-[10.5px] font-medium cursor-pointer ${
                    currentGauge === g
                      ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
            {isSimulating && simWire && !selectedWire.burned && (
              <div className="pt-1 space-y-1">
                <div className="flex justify-between font-mono text-[10.5px] tabular-nums">
                  <span className="text-slate-500">Mức mang tải:</span>
                  <span
                    className={
                      simWire.thermalState === 'overheated'
                        ? 'font-semibold text-red-600 dark:text-red-400'
                        : simWire.thermalState === 'warm'
                          ? 'font-semibold text-amber-600 dark:text-amber-400'
                          : 'text-slate-700 dark:text-slate-300'
                    }
                  >
                    {loadPct}% ({Math.abs(simWire.current).toFixed(2)}A / {ampacity}A)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full transition-all ${
                      simWire.thermalState === 'overheated'
                        ? 'bg-red-600'
                        : simWire.thermalState === 'warm'
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, loadPct)}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {(() => {
            const fromComp = components.find((c) => c.id === selectedWire.from.componentId);
            const toComp = components.find((c) => c.id === selectedWire.to.componentId);
            const isAcCapable =
              Boolean(simWire?.isAc) ||
              [fromComp, toComp].some(
                (c) =>
                  c &&
                  (c.type.startsWith('ac_') ||
                    c.type.startsWith('cb_') ||
                    c.type === 'motor_1p' ||
                    c.type === 'motor_3p' ||
                    c.type === 'transformer' ||
                    c.type === 'rccb' ||
                    c.type === 'contactor' ||
                    c.type === 'ssr' ||
                    c.type === 'float_switch' ||
                    c.type === 'overload_relay')
              );
            const lenVal = selectedWire.lengthM ?? 0;
            const rWire = computeWireResistanceOhm(lenVal, currentGauge);
            return (
              <div className="border-t border-slate-200 pt-3 dark:border-slate-800 space-y-2">
                {isAcCapable ? (
                  <>
                    <RangeNumberInput
                      id="insp-wire-length"
                      label="Chiều dài dây"
                      min={0}
                      max={300}
                      step={5}
                      unit="m"
                      valueBadge={lenVal > 0 ? `(${rWire.toFixed(2)} Ω)` : '(tắt)'}
                      value={lenVal}
                      onChange={(v) => updateWireLength(selectedWire.id, v > 0 ? v : undefined)}
                    />
                    <div className="grid grid-cols-5 gap-1">
                      {[
                        { label: 'Tắt', val: undefined },
                        { label: '20m', val: 20 },
                        { label: '50m', val: 50 },
                        { label: '100m', val: 100 },
                        { label: '200m', val: 200 },
                      ].map((opt) => {
                        const active = (opt.val === undefined && lenVal <= 0) || opt.val === lenVal;
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => updateWireLength(selectedWire.id, opt.val)}
                            className={`rounded-md border py-1 font-mono text-[10.5px] font-medium cursor-pointer ${
                              active
                                ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                    {isSimulating && simWire && lenVal > 0 && (
                      <div className="rounded-md border border-slate-200 bg-slate-50 p-2 font-mono text-[10.5px] tabular-nums space-y-1 dark:border-slate-800 dark:bg-slate-900/60">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Điện trở dây (Cu):</span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {(simWire.resistanceOhm ?? rWire).toFixed(3)} Ω
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Sụt áp ΔV:</span>
                          <span
                            className={`font-semibold ${
                              (simWire.voltageDropV ?? 0) >= 10
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {(simWire.voltageDropV ?? 0).toFixed(2)} V
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Tổn hao I²·R:</span>
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {(simWire.powerLossW ?? 0).toFixed(2)} W
                          </span>
                        </div>
                        {(simWire.voltageDropV ?? 0) >= 10 && (
                          <p className="text-[10px] font-sans leading-snug text-amber-700 dark:text-amber-300">
                            Sụt áp lớn trên dây AC dài — tăng tiết diện (mm²) hoặc giảm chiều dài dây.
                          </p>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                    Mặc định không áp dụng suy hao chiều dài cho dây DC ngắn. Chiều dài được mô phỏng cho đường dây AC và đường ống nước.
                  </p>
                )}
              </div>
            );
          })()}

          <div className="border-t border-slate-200 pt-3 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                <Waypoints className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                Số điểm bẻ góc: {selectedWire.waypoints?.length ?? 0}
              </span>
            </div>
            {selectedWire.waypoints && selectedWire.waypoints.length > 0 && (
              <button
                type="button"
                onClick={() => updateWireWaypoints(selectedWire.id, undefined, true)}
                className="w-full rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                Tự động xếp dây
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const compsById: Record<string, (typeof components)[number]> = {};
                for (const c of components) compsById[c.id] = c;
                const poly = getWirePolylinePoints(selectedWire, compsById);
                if (poly.length >= 2) {
                  const midIdx = Math.floor((poly.length - 1) / 2);
                  const mx = (poly[midIdx].x + poly[midIdx + 1].x) / 2;
                  const my = (poly[midIdx].y + poly[midIdx + 1].y) / 2;
                  insertJunctionOnWire(selectedWire.id, mx, my, false);
                  showToast('Đã tạo nút nối giữa dây!', 'success');
                }
              }}
              className="w-full rounded-lg border border-sky-200 bg-sky-50 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300 dark:hover:bg-sky-900/60 cursor-pointer"
            >
              + Tạo nút nối trên dây
            </button>
            <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
              Khi đang kéo dây, nhấn trực tiếp lên dây khác để nối nhánh T. Nhấn đúp vào dây để đặt nút nối mới. Kéo thẳng đoạn dây để dời ngang/dọc.
            </p>
          </div>
          {isSimulating && simWire && (
            <div className="border-t border-slate-200 pt-3 dark:border-slate-800 space-y-1.5 text-xs font-mono tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-500">Dòng điện:</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {formatCurrent(Math.abs(simWire.current))}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Điện thế nút:</span>
                <span className="font-medium text-slate-900 dark:text-white">
                  {formatVoltage(simWire.voltage)}
                </span>
              </div>
              {simWire.temperatureC !== undefined && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Nhiệt độ dây:</span>
                  <span
                    className="font-semibold"
                    style={{ color: getTemperatureColor(simWire.temperatureC) }}
                  >
                    {simWire.temperatureC.toFixed(1)} °C
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    if (!selectedComp) return null;
    const def = COMPONENT_DEFS[selectedComp.type];
    const props = selectedComp.properties;
    const statusInfo = simComp ? STATUS_LABELS[simComp.status] : null;
    const mcuState = selectedComp.type === 'mcu' ? mcuPinSnapshot[selectedComp.id] : undefined;

    return (
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {language === 'en' ? getComponentShortName(selectedComp.type, def.name, 'en') : def.name}
              </h3>
              <button
                type="button"
                onClick={() => setWikiOpen((v) => !v)}
                className={`rounded-full p-0.5 transition-colors cursor-pointer ${
                  wikiOpen
                    ? 'text-sky-600 dark:text-sky-400'
                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
                aria-expanded={wikiOpen}
                aria-label={language === 'en' ? 'Component guide & Wiki' : 'Thông tin & Wiki linh kiện'}
                title={language === 'en' ? 'Toggle component Wiki guide' : 'Xem/ẩn thông tin Wiki linh kiện'}
              >
                <Info className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {selectedComp.id} · {language === 'en' ? 'Angle' : 'Góc'} {selectedComp.rotation}°
            </p>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => rotateComponent(selectedComp.id)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label={language === 'en' ? 'Rotate 90 degrees' : 'Xoay 90 độ'}
              title={language === 'en' ? 'Rotate 90° (R)' : 'Xoay 90° (R)'}
            >
              <RotateCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => duplicateComponent(selectedComp.id)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label={language === 'en' ? 'Duplicate component' : 'Nhân bản linh kiện'}
              title={language === 'en' ? 'Duplicate' : 'Nhân bản'}
            >
              <Copy className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={deleteSelected}
              className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
              aria-label={language === 'en' ? 'Delete component' : 'Xóa linh kiện'}
              title={language === 'en' ? 'Delete' : 'Xóa (Delete)'}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Burned / Overheat alert + Replace button */}
        {(props.burned || simComp?.thermalState === 'overheated') && (
          <div className="rounded-lg border border-red-300 bg-red-50 p-2.5 text-xs text-red-800 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-200 space-y-2">
            <p className="font-semibold">
              {props.burned
                ? language === 'en' ? 'Component burned / open circuit' : 'Linh kiện đã cháy / hở mạch'
                : language === 'en' ? 'Overheat warning!' : 'Cảnh báo quá tải nhiệt!'}
            </p>
            <p className="text-[11px] leading-snug">
              {props.burnReason ?? simComp?.burnReason ?? (language === 'en' ? 'Power or voltage exceeded rating.' : 'Công suất hoặc điện áp vượt giới hạn định mức.')}
            </p>
            {props.burned && (
              <button
                type="button"
                onClick={() => replaceComponent(selectedComp.id)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-red-600 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{language === 'en' ? 'Replace part' : 'Thay linh kiện mới'}</span>
              </button>
            )}
          </div>
        )}

        {/* THT <-> SMD dual footprint switch */}
        {SMD_SUPPORTED_TYPES.has(selectedComp.type) && (
          <div>
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {language === 'en' ? 'Footprint style' : 'Kiểu chân hiển thị'}
            </p>
            <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {(
                [
                  { id: 'tht', label: language === 'en' ? 'THT / Standard' : 'THT / Thường' },
                  { id: 'smd', label: language === 'en' ? 'SMD / Surface' : 'SMD / Dán' },
                ] as Array<{ id: MountStyle; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    updateComponentProperties(selectedComp.id, { mountStyle: opt.id })
                  }
                  className={`rounded-md py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                    (props.mountStyle ?? 'tht') === opt.id
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Integrated Beginner-Friendly Component Wiki Card with Font Size Control */}
        {wikiOpen && (() => {
          const wiki = getComponentWikiGuide(def, language);
          const isEn = language === 'en';
          return (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-800/50 space-y-2">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-1.5 dark:border-slate-700/70">
                <span className="text-[11px] font-bold uppercase tracking-wide text-sky-700 dark:text-sky-300">
                  {isEn ? 'Beginner Guide (Wiki)' : 'Cẩm nang người mới (Wiki)'}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => adjustWikiFontSize(-1)}
                    disabled={wikiFontSize <= 11}
                    className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                    title={isEn ? 'Decrease Wiki font size' : 'Giảm cỡ chữ Wiki'}
                    aria-label={isEn ? 'Decrease Wiki font size' : 'Giảm cỡ chữ Wiki'}
                  >
                    A-
                  </button>
                  <span className="min-w-[26px] text-center font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    {wikiFontSize}px
                  </span>
                  <button
                    type="button"
                    onClick={() => adjustWikiFontSize(1)}
                    disabled={wikiFontSize >= 18}
                    className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                    title={isEn ? 'Increase Wiki font size' : 'Tăng cỡ chữ Wiki'}
                    aria-label={isEn ? 'Increase Wiki font size' : 'Tăng cỡ chữ Wiki'}
                  >
                    A+
                  </button>
                </div>
              </div>

              <div
                style={{ fontSize: `${wikiFontSize}px`, lineHeight: 1.55 }}
                className="space-y-2 text-slate-700 dark:text-slate-200"
              >
                <div className="rounded-md bg-sky-50/90 p-2 text-sky-950 border border-sky-200/70 dark:bg-sky-950/40 dark:text-sky-100 dark:border-sky-800/60">
                  <span className="font-semibold">
                    {isEn ? 'Think of it like: ' : 'Hiểu nôm na: '}
                  </span>
                  {wiki.analogy}
                </div>

                <p>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {isEn ? 'What it does: ' : 'Nhiệm vụ: '}
                  </span>
                  {wiki.summary}
                </p>

                <p className="text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {isEn ? 'How it works: ' : 'Nguyên lý dễ hiểu: '}
                  </span>
                  {wiki.howItWorks}
                </p>

                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {isEn ? 'How to wire (step by step):' : 'Cách đấu nối từng bước:'}
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-700 dark:text-slate-300">
                    {wiki.wiringSteps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="font-semibold text-amber-800 dark:text-amber-300">
                    {isEn ? 'Common beginner mistakes:' : 'Lỗi người mới hay gặp:'}
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-300">
                    {wiki.commonMistakes.map((mistake, idx) => (
                      <li key={idx}>{mistake}</li>
                    ))}
                  </ul>
                </div>

                <p className="text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {isEn ? 'Common uses: ' : 'Ứng dụng thực tế: '}
                  </span>
                  {wiki.application}
                </p>

                {wiki.safetyNote && (
                  <div className="mt-1 flex items-start gap-1.5 rounded-md border border-amber-300/80 bg-amber-50 p-2 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    <span>{wiki.safetyNote}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* Custom label */}
        <div>
          <label htmlFor="insp-label" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            {language === 'en' ? 'Display label' : 'Nhãn hiển thị'}
          </label>
          <input
            id="insp-label"
            type="text"
            value={props.label ?? ''}
            onChange={(e) =>
              updateComponentProperties(selectedComp.id, { label: e.target.value }, false)
            }
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        {/* Điều khiển nhanh cho Nút nối dây (wire_junction) */}
        {selectedComp.type === 'wire_junction' && (
          <div className="rounded-lg border border-sky-200 bg-sky-50/60 p-2.5 dark:border-sky-900/60 dark:bg-sky-950/30 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-slate-800 dark:text-slate-100">Tọa độ nút nối</span>
              <span className="font-mono tabular-nums">
                ({Math.round(selectedComp.x)}, {Math.round(selectedComp.y)})
              </span>
            </div>
            <p className="text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
              Kéo thả trực tiếp trên bản vẽ để dời nút nối. Các đoạn dây nối vào sẽ cập nhật mượt mà theo nút.
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPendingWireFrom({ componentId: selectedComp.id, pin: 'p' })}
                className="flex-1 rounded-md border border-sky-500 bg-sky-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-sky-700 cursor-pointer"
              >
                Nối dây từ nút này
              </button>
              <button
                type="button"
                onClick={() => deleteComponent(selectedComp.id)}
                className="rounded-md border border-red-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-50 dark:border-red-800 dark:bg-slate-900 dark:text-red-400 cursor-pointer"
              >
                Xóa nút nối
              </button>
            </div>
          </div>
        )}

        {/* Điều khiển cho cảm biến nhiệt ẩm DHT11/DHT22 */}
        {selectedComp.type === 'dht22' && (
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/40 space-y-2">
            <div>
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-700 dark:text-slate-200">
                <span>Nhiệt độ môi trường</span>
                <span className="font-mono tabular-nums">{Math.round(props.temperatureC ?? 28)} °C</span>
              </div>
              <input
                type="range"
                min={-10}
                max={80}
                step={1}
                value={props.temperatureC ?? 28}
                onChange={(e) =>
                  updateComponentProperties(selectedComp.id, { temperatureC: Number(e.target.value) }, false)
                }
                className="mt-1 w-full accent-sky-600"
                aria-label="Nhiệt độ DHT22"
              />
            </div>
            <div>
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-700 dark:text-slate-200">
                <span>Độ ẩm không khí</span>
                <span className="font-mono tabular-nums">{Math.round(props.humidityPct ?? 65)} %</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={props.humidityPct ?? 65}
                onChange={(e) =>
                  updateComponentProperties(selectedComp.id, { humidityPct: Number(e.target.value) }, false)
                }
                className="mt-1 w-full accent-cyan-600"
                aria-label="Độ ẩm DHT22"
              />
            </div>
          </div>
        )}

        {/* Điều khiển thu âm Micro, Thẻ nhớ microSD và nội dung màn hình OLED */}
        {(selectedComp.type === 'microphone' ||
          selectedComp.type === 'sd_card' ||
          selectedComp.type === 'oled_ssd1306') && (
          <MediaInspectorPanel
            component={selectedComp}
            allComponents={components}
            isSimulating={isSimulating}
            updateProps={updateComponentProperties}
            onNotify={showToast}
          />
        )}

        {/* Chọn chế độ chân linh kiện: Rút gọn (tương thích mạch cũ) / Đủ chân thực tế */}
        {hasFullPinout(selectedComp.type) && (() => {
          const pinMode = getComponentPinMode(selectedComp);
          const fullSpec = getFullPinoutSpec(selectedComp.type);
          const compactCount = def.pins.length;
          const fullCount = fullSpec?.pins.length ?? compactCount;
          return (
            <div className="rounded-lg border border-sky-200 bg-sky-50/50 p-2.5 dark:border-sky-900/60 dark:bg-sky-950/30 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-semibold text-slate-800 dark:text-slate-100">
                  {t.pinMode}
                </span>
                <span className="rounded bg-sky-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-700 dark:bg-sky-900/70 dark:text-sky-200">
                  {t.pinCountBadge(pinMode === 'full' ? fullCount : compactCount)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateComponentProperties(selectedComp.id, { pinMode: 'compact' })
                  }
                  className={`rounded-md border px-2 py-1.5 text-[11px] font-semibold transition ${
                    pinMode === 'compact'
                      ? 'border-sky-600 bg-sky-600 text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  {t.compactMode(compactCount)}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateComponentProperties(selectedComp.id, { pinMode: 'full' })
                  }
                  className={`rounded-md border px-2 py-1.5 text-[11px] font-semibold transition ${
                    pinMode === 'full'
                      ? 'border-sky-600 bg-sky-600 text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  {t.fullMode(fullCount)}
                </button>
              </div>
              {fullSpec?.note && (
                <p className="text-[10px] leading-snug text-slate-600 dark:text-slate-400">
                  {fullSpec.note}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[9.5px] font-medium text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full border border-red-500 bg-red-100" />
                  {t.rolePower}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full border border-slate-600 bg-slate-300" />
                  {t.roleGnd}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full border border-sky-600 bg-white" />
                  {t.roleSignal}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full border border-dashed border-slate-400 bg-slate-100" />
                  {t.roleNc}
                </span>
              </div>
            </div>
          );
        })()}

        {/* Tùy chỉnh số chân động cho Jack/Header (2–24P) và Cọc domino (2–12P) */}
        {isDynamicPinConnector(selectedComp.type) && (() => {
          const isDomino = selectedComp.type === 'terminal_block';
          const minPins = 2;
          const maxPins = isDomino ? 12 : 24;
          const currentPins = clampDynamicPinCount(
            selectedComp.type,
            selectedComp.properties.pinCount
          );
          const presets = isDomino
            ? [2, 3, 4, 6, 8, 10, 12]
            : [2, 3, 4, 6, 8, 10, 12, 16, 20, 24];
          return (
            <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-2.5 dark:border-amber-900/60 dark:bg-amber-950/30 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-semibold text-slate-800 dark:text-slate-100">
                  {isDomino ? t.terminalPoleCount : t.headerPinCount}
                </span>
                <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-800 dark:bg-amber-900/70 dark:text-amber-200">
                  {t.pinCountBadge(currentPins)}
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {presets.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() =>
                      updateComponentProperties(selectedComp.id, { pinCount: n })
                    }
                    className={`rounded border px-2 py-1 font-mono text-[10.5px] font-semibold transition ${
                      currentPins === n
                        ? 'border-amber-600 bg-amber-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    {n}P
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="text-[10.5px] text-slate-600 dark:text-slate-400">
                  {t.customRange(minPins, maxPins)}
                </label>
                <input
                  type="number"
                  min={minPins}
                  max={maxPins}
                  value={currentPins}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (!Number.isFinite(v)) return;
                    const clamped = clampDynamicPinCount(selectedComp.type, v);
                    updateComponentProperties(selectedComp.id, { pinCount: clamped });
                  }}
                  className="w-16 rounded border border-slate-300 bg-white px-2 py-0.5 text-center font-mono text-[11px] font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          );
        })()}

        {/* Chọn kiểu đầu nối Đực (Male) / Cái (Female) cho cổng tín hiệu & jack kết nối */}
        {[
          'jack_audio_35',
          'jack_dc_barrel',
          'usb_20',
          'usb_30',
          'usb_mini',
          'usb_micro',
          'usb_type_c',
          'lightning_port',
          'pin_header',
          'rj11_jack',
          'rj45_jack',
        ].includes(selectedComp.type) && (() => {
          const gender = selectedComp.properties.gender === 'male' ? 'male' : 'female';
          return (
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-900/50 space-y-1.5">
              <span className="block text-[11.5px] font-semibold text-slate-800 dark:text-slate-100">
                {t.connectorGender}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateComponentProperties(selectedComp.id, { gender: 'male' })
                  }
                  className={`rounded-md border px-2 py-1.5 text-[11px] font-semibold transition ${
                    gender === 'male'
                      ? 'border-amber-600 bg-amber-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  {t.male}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateComponentProperties(selectedComp.id, { gender: 'female' })
                  }
                  className={`rounded-md border px-2 py-1.5 text-[11px] font-semibold transition ${
                    gender === 'female'
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  {t.female}
                </button>
              </div>
            </div>
          );
        })()}

        {/* Công tắc nguồn USB 5V cho các bo vi điều khiển */}
        {(selectedComp.type === 'mcu' ||
          selectedComp.type === 'arduino_uno' ||
          selectedComp.type === 'esp32') && (
          <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-2.5 dark:border-teal-900/60 dark:bg-teal-950/30 space-y-1.5">
            <label className="flex cursor-pointer items-center justify-between text-[11.5px] font-semibold text-slate-800 dark:text-slate-100">
              <span>Cấp nguồn USB ({selectedComp.type === 'esp32' ? '3.3V' : '5V'})</span>
              <input
                type="checkbox"
                checked={Boolean(props.usbPowered)}
                onChange={(e) =>
                  updateComponentProperties(selectedComp.id, { usbPowered: e.target.checked })
                }
                className="h-4 w-4 rounded accent-teal-600"
              />
            </label>
            <p className="text-[10px] leading-snug text-slate-600 dark:text-slate-400">
              {props.usbPowered
                ? 'Đang bật nguồn USB: chip có thể chạy chương trình Blockly ngay.'
                : 'Đang tắt USB: chip chỉ chạy khi được cấp nguồn ngoài vào chân nguồn & GND.'}
            </p>
          </div>
        )}

        {/* Điều khiển màu đèn báo pha tủ điện */}
        {selectedComp.type === 'pilot_lamp' && (
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/40 space-y-1.5">
            <span className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
              Màu đèn báo
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {([
                { id: 'red', label: 'Đỏ', cls: 'bg-red-500' },
                { id: 'yellow', label: 'Vàng', cls: 'bg-amber-400' },
                { id: 'green', label: 'Xanh', cls: 'bg-emerald-500' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateComponentProperties(selectedComp.id, { pilotColor: opt.id })}
                  className={`flex items-center justify-center gap-1.5 rounded-md border py-1.5 text-[11px] font-medium cursor-pointer ${
                    (props.pilotColor ?? 'green') === opt.id
                      ? 'border-sky-500 bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'border-slate-200 bg-transparent text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${opt.cls}`} />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Điều khiển tần số biến tần VFD */}
        {selectedComp.type === 'vfd_drive' && (
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/40 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-700 dark:text-slate-200">
              <span>Tần số ngõ ra VFD</span>
              <span className="font-mono tabular-nums">{(props.vfdFreqHz ?? 50).toFixed(1)} Hz</span>
            </div>
            <input
              type="range"
              min={0}
              max={60}
              step={0.5}
              value={props.vfdFreqHz ?? 50}
              onChange={(e) =>
                updateComponentProperties(selectedComp.id, { vfdFreqHz: Number(e.target.value) }, false)
              }
              className="w-full accent-emerald-600"
              aria-label="Tần số ngõ ra VFD"
            />
          </div>
        )}

        {/* Điều khiển chốt nhấn giữ nút dừng khẩn cấp E-Stop */}
        {selectedComp.type === 'estop_button' && (
          <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-2.5 dark:border-amber-900/60 dark:bg-amber-950/30">
            <button
              type="button"
              onClick={() => toggleSwitch(selectedComp.id)}
              className={`w-full rounded-md px-3 py-2 text-xs font-semibold text-white cursor-pointer ${
                props.estopLatched || props.closed === false
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-red-600 hover:bg-red-700'
              }`}
            >
              {props.estopLatched || props.closed === false
                ? 'Nhả khóa E-Stop (Đóng mạch NC)'
                : 'Nhấn dừng khẩn cấp (Ngắt mạch NC)'}
            </button>
          </div>
        )}

        {/* Điều khiển công suất máy bơm chìm mini DC */}
        {selectedComp.type === 'submersible_pump_dc' && (
          <div className="rounded-lg border border-cyan-200 bg-cyan-50/60 p-2.5 dark:border-cyan-900/60 dark:bg-cyan-950/30 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-700 dark:text-slate-200">
              <span>Công suất bơm chìm</span>
              <span className="font-mono tabular-nums">{Math.round(props.ratedPower ?? 18)} W</span>
            </div>
            <input
              type="range"
              min={5}
              max={120}
              step={1}
              value={props.ratedPower ?? 18}
              onChange={(e) =>
                updateComponentProperties(selectedComp.id, { ratedPower: Number(e.target.value) }, false)
              }
              className="w-full accent-cyan-600"
              aria-label="Công suất bơm chìm mini DC"
            />
          </div>
        )}

        {/* PCB Reference Designator controls */}
        {selectedComp.type !== 'wire_junction' && (
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/60 p-2.5 dark:border-slate-800 dark:bg-slate-800/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Ký hiệu PCB
              </span>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={props.designatorVisible !== false}
                  onChange={(e) =>
                    updateComponentProperties(selectedComp.id, {
                      designatorVisible: e.target.checked,
                    })
                  }
                  className="h-3.5 w-3.5 rounded accent-sky-600"
                />
                <span>Hiện</span>
              </label>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={props.designator ?? ''}
                onChange={(e) =>
                  updateComponentProperties(selectedComp.id, { designator: e.target.value }, false)
                }
                placeholder="VD: R1, U1, D2..."
                aria-label="Ký hiệu PCB linh kiện"
                className="min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs font-semibold text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => {
                  const off = getDefaultDesignatorOffset(selectedComp.type);
                  updateComponentProperties(selectedComp.id, {
                    designatorOffsetX: off.x,
                    designatorOffsetY: off.y,
                  });
                }}
                className="shrink-0 rounded-md border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                title="Đưa nhãn về vị trí mặc định cạnh linh kiện"
              >
                Đặt lại vị trí
              </button>
            </div>
            <ColorPickerControl
              value={props.designatorColor ?? '#0369a1'}
              presets={DESIGNATOR_COLOR_PRESETS}
              onChange={(hex) =>
                updateComponentProperties(selectedComp.id, { designatorColor: hex }, false)
              }
              ariaLabel="Màu nhãn ký hiệu PCB"
            />
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
              <span>Cỡ chữ nhãn</span>
              <input
                type="range"
                min={8}
                max={20}
                step={1}
                value={props.designatorSize ?? 11}
                onChange={(e) =>
                  updateComponentProperties(
                    selectedComp.id,
                    { designatorSize: Number(e.target.value) },
                    false
                  )
                }
                className="w-28 accent-sky-600"
                aria-label="Cỡ chữ nhãn ký hiệu PCB"
              />
              <span className="font-mono w-7 text-right tabular-nums">
                {props.designatorSize ?? 11}px
              </span>
            </div>
          </div>
        )}

        {/* Custom component body/accent color picker */}
        {selectedComp.type !== 'breadboard' &&
          selectedComp.type !== 'breadboard_large' &&
          selectedComp.type !== 'wire_junction' &&
          selectedComp.type !== 'led' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Màu vỏ / điểm nhấn
                </span>
                {props.customColor && (
                  <button
                    type="button"
                    onClick={() =>
                      updateComponentProperties(selectedComp.id, { customColor: undefined })
                    }
                    className="text-[10.5px] font-medium text-sky-600 hover:underline dark:text-sky-400 cursor-pointer"
                  >
                    Màu gốc
                  </button>
                )}
              </div>
              <ColorPickerControl
                value={props.customColor ?? '#0284c7'}
                presets={COMPONENT_COLOR_PRESETS}
                onChange={(hex) =>
                  updateComponentProperties(selectedComp.id, { customColor: hex }, false)
                }
                ariaLabel="Chọn màu tùy chỉnh linh kiện"
              />
            </div>
          )}

        {(selectedComp.type === 'battery_9v' || selectedComp.type === 'battery_aa') && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="insp-voltage" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Điện áp nguồn (V)
              </label>
              <span className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
                {props.voltage ?? 9} V
              </span>
            </div>
            <input
              id="insp-voltage"
              type="number"
              min={0.5}
              max={48}
              step={0.5}
              value={props.voltage ?? 9}
              onChange={(e) =>
                updateComponentProperties(
                  selectedComp.id,
                  { voltage: Math.max(0.5, Math.min(48, Number(e.target.value) || 0.5)) },
                  false
                )
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <div className="flex gap-1.5">
              {[3, 5, 9, 12].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateComponentProperties(selectedComp.id, { voltage: preset })}
                  className={`flex-1 rounded-md border py-1 font-mono text-xs font-medium cursor-pointer ${
                    props.voltage === preset
                      ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {preset}V
                </button>
              ))}
            </div>
          </div>
        )}

        {selectedComp.type === 'resistor' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label htmlFor="insp-res" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Điện trở (Ω)
              </label>
              <span className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
                {formatResistance(props.resistance ?? 330)}
              </span>
            </div>
            <input
              id="insp-res"
              type="number"
              min={1}
              max={1000000}
              step={10}
              value={props.resistance ?? 330}
              onChange={(e) =>
                updateComponentProperties(
                  selectedComp.id,
                  { resistance: Math.max(1, Math.min(1_000_000, Number(e.target.value) || 1)) },
                  false
                )
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <div className="grid grid-cols-4 gap-1">
              {[100, 220, 330, 470, 1000, 2200, 4700, 10000].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => updateComponentProperties(selectedComp.id, { resistance: val })}
                  className={`rounded-md border py-1 font-mono text-[10px] font-medium cursor-pointer ${
                    props.resistance === val
                      ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {val >= 1000 ? `${val / 1000}k` : val}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[11px] text-slate-500">Vạch màu:</span>
              <div className="flex items-center gap-1 rounded bg-[#e7d3ad] px-2 py-1 border border-[#927a52]/40">
                {getResistorColorBands(props.resistance ?? 330).map((hex, i) => (
                  <span key={i} className="h-3.5 w-2 rounded-[1px]" style={{ backgroundColor: hex }} />
                ))}
              </div>
            </div>
            <div className="pt-1 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Công suất định mức (W)
                </span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {props.ratedPower ?? 0.25} W
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {RESISTOR_POWER_OPTIONS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => updateComponentProperties(selectedComp.id, { ratedPower: w })}
                    className={`rounded-md border py-1 font-mono text-[10px] font-medium cursor-pointer ${
                      (props.ratedPower ?? 0.25) === w
                        ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {w < 1 ? `${w}` : `${w}W`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {selectedComp.type === 'ldr' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="insp-ldr" className="font-medium text-slate-700 dark:text-slate-300">
                Ánh sáng nền môi trường
              </label>
              <span className="font-mono font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                {props.lightLevel ?? 50}%
              </span>
            </div>
            <input
              id="insp-ldr"
              type="range"
              min={0}
              max={100}
              value={props.lightLevel ?? 50}
              onChange={(e) =>
                updateComponentProperties(
                  selectedComp.id,
                  { lightLevel: Number(e.target.value) },
                  false
                )
              }
              className="w-full accent-amber-500"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500">
              <span>Tối (100kΩ)</span>
              <span>
                {formatResistance(
                  getLdrResistance(
                    isSimulating && simComp?.effectiveLight !== undefined
                      ? simComp.effectiveLight
                      : props.lightLevel ?? 50
                  )
                )}
              </span>
              <span>Sáng (100Ω)</span>
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300">
              <span>Nhận ánh sáng từ đèn/LED lân cận</span>
              <input
                type="checkbox"
                checked={props.opticalCoupling !== false}
                onChange={(e) =>
                  updateComponentProperties(selectedComp.id, {
                    opticalCoupling: e.target.checked,
                  })
                }
                className="h-4 w-4 rounded accent-amber-500"
              />
            </label>
            {isSimulating && simComp && (simComp.coupledLight ?? 0) > 0 && (
              <div className="rounded-md bg-amber-50 px-2.5 py-1.5 font-mono text-[11px] text-amber-900 dark:bg-amber-950/40 dark:text-amber-200 space-y-0.5 tabular-nums">
                <div className="flex justify-between">
                  <span>Ánh sáng nền:</span>
                  <span>{props.lightLevel ?? 50}%</span>
                </div>
                <div className="flex justify-between">
                  <span>Từ đèn lân cận:</span>
                  <span className="font-semibold">+{Math.round(simComp.coupledLight ?? 0)}%</span>
                </div>
                <div className="flex justify-between border-t border-amber-200/80 pt-0.5 dark:border-amber-800/60">
                  <span>Tổng hiệu dụng:</span>
                  <span className="font-semibold">{Math.round(simComp.effectiveLight ?? 0)}%</span>
                </div>
              </div>
            )}
          </div>
        )}

        {selectedComp.type === 'capacitor' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label htmlFor="insp-cap" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Điện dung (µF)
              </label>
              <span className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
                {formatCapacitance(props.capacitance ?? 100)}
              </span>
            </div>
            <input
              id="insp-cap"
              type="number"
              min={1}
              max={10000}
              step={10}
              value={props.capacitance ?? 100}
              onChange={(e) =>
                updateComponentProperties(
                  selectedComp.id,
                  { capacitance: Math.max(1, Math.min(10000, Number(e.target.value) || 100)) },
                  false
                )
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <div className="flex gap-1.5">
              {[10, 100, 470, 1000].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => updateComponentProperties(selectedComp.id, { capacitance: val })}
                  className={`flex-1 rounded-md border py-1 font-mono text-[10px] font-medium cursor-pointer ${
                    props.capacitance === val
                      ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {val}µF
                </button>
              ))}
            </div>
          </div>
        )}

        {selectedComp.type === 'diode' && (
          <div>
            <label htmlFor="insp-dio-vf" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Sụt áp thuận Vf (V)
            </label>
            <input
              id="insp-dio-vf"
              type="number"
              min={0.2}
              max={2.0}
              step={0.1}
              value={props.forwardVoltage ?? 0.7}
              onChange={(e) =>
                updateComponentProperties(
                  selectedComp.id,
                  { forwardVoltage: Math.max(0.2, Number(e.target.value) || 0.7) },
                  false
                )
              }
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        )}

        {selectedComp.type === 'npn' && (
          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="insp-beta" className="font-medium text-slate-700 dark:text-slate-300">
                Hệ số khuếch đại β (hFE)
              </label>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {props.beta ?? 100}
              </span>
            </div>
            <input
              id="insp-beta"
              type="range"
              min={20}
              max={300}
              step={10}
              value={props.beta ?? 100}
              onChange={(e) =>
                updateComponentProperties(
                  selectedComp.id,
                  { beta: Number(e.target.value) },
                  false
                )
              }
              className="mt-1.5 w-full accent-sky-600"
            />
          </div>
        )}

        {selectedComp.type === 'led_matrix_custom' && (() => {
          const cols = Math.min(32, Math.max(2, props.matrixCols ?? 8));
          const rows = Math.min(32, Math.max(2, props.matrixRows ?? 8));
          const rawLines = (props.matrixPattern ?? '').split('\n');
          const gridRows = Array.from({ length: rows }, (_, y) =>
            Array.from({ length: cols }, (_, x) => rawLines[y]?.[x] === '1')
          );
          const serialize = (g: boolean[][]) => g.map((r) => r.map((v) => (v ? '1' : '0')).join('')).join('\n');
          const canDrawGrid = cols <= 16 && rows <= 16;
          return (
            <div className="space-y-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">Cấu hình ma trận LED</p>
                <span className="font-mono text-[10px] text-slate-500">{cols}×{rows}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-slate-600 dark:text-slate-300">
                  Số cột
                  <input
                    type="number"
                    min={2}
                    max={32}
                    value={cols}
                    onChange={(e) => {
                      const nextCols = Math.min(32, Math.max(2, Number(e.target.value) || 2));
                      const resized = Array.from({ length: rows }, (_, y) =>
                        Array.from({ length: nextCols }, (_, x) => rawLines[y]?.[x] === '1')
                      );
                      updateComponentProperties(selectedComp.id, { matrixCols: nextCols, matrixPattern: serialize(resized) }, false);
                    }}
                    className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </label>
                <label className="text-[11px] text-slate-600 dark:text-slate-300">
                  Số hàng
                  <input
                    type="number"
                    min={2}
                    max={32}
                    value={rows}
                    onChange={(e) => {
                      const nextRows = Math.min(32, Math.max(2, Number(e.target.value) || 2));
                      const resized = Array.from({ length: nextRows }, (_, y) =>
                        Array.from({ length: cols }, (_, x) => rawLines[y]?.[x] === '1')
                      );
                      updateComponentProperties(selectedComp.id, { matrixRows: nextRows, matrixPattern: serialize(resized) }, false);
                    }}
                    className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </label>
              </div>
              {canDrawGrid && (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => updateComponentProperties(selectedComp.id, { matrixPattern: serialize(gridRows.map((r) => r.map(() => true))) }, false)}
                      className="rounded border border-slate-300 px-2 py-0.5 text-[10px] font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      Bật hết
                    </button>
                    <button
                      type="button"
                      onClick={() => updateComponentProperties(selectedComp.id, { matrixPattern: serialize(gridRows.map((r) => r.map(() => false))) }, false)}
                      className="rounded border border-slate-300 px-2 py-0.5 text-[10px] font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      Tắt hết
                    </button>
                    <button
                      type="button"
                      onClick={() => updateComponentProperties(selectedComp.id, { matrixPattern: serialize(gridRows.map((r) => r.map((v) => !v))) }, false)}
                      className="rounded border border-slate-300 px-2 py-0.5 text-[10px] font-medium hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      Đảo bit
                    </button>
                  </div>
                  <div
                    className="grid gap-0.5 rounded-md bg-slate-900 p-2"
                    style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                  >
                    {gridRows.map((row, y) =>
                      row.map((on, x) => (
                        <button
                          key={`${x}-${y}`}
                          type="button"
                          aria-label={`Ô ${y + 1},${x + 1}`}
                          onClick={() => {
                            const next = gridRows.map((r, ry) =>
                              ry === y ? r.map((v, rx) => (rx === x ? !v : v)) : r
                            );
                            updateComponentProperties(selectedComp.id, { matrixPattern: serialize(next) }, false);
                          }}
                          className="aspect-square rounded-full transition-transform hover:scale-110"
                          style={{ backgroundColor: on ? (props.matrixColor ?? '#ef4444') : '#334155' }}
                        />
                      ))
                    )}
                  </div>
                </div>
              )}
              <label className="block text-[11px] text-slate-600 dark:text-slate-300">
                Mã nhị phân (1 sáng, 0 tắt)
                <textarea
                  value={props.matrixPattern ?? ''}
                  onChange={(e) => updateComponentProperties(selectedComp.id, { matrixPattern: e.target.value.replace(/[^01\n]/g, '') }, false)}
                  rows={Math.min(6, rows)}
                  className="mt-1 w-full resize-y rounded-md border border-slate-300 px-2 py-1.5 font-mono text-[11px] leading-4 dark:border-slate-700 dark:bg-slate-900"
                />
              </label>
              <label className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                Màu LED
                <input
                  type="color"
                  value={props.matrixColor ?? '#ef4444'}
                  onChange={(e) => updateComponentProperties(selectedComp.id, { matrixColor: e.target.value }, false)}
                  className="h-8 w-12 cursor-pointer rounded border-0 bg-transparent p-0"
                />
              </label>
            </div>
          );
        })()}

        {selectedComp.type === 'slideswitch' && (
          <div className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">Vị trí công tắc trượt (SPDT)</p>
            <div className="grid grid-cols-2 gap-1.5">
              {([0, 1] as const).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => updateComponentProperties(selectedComp.id, { switchPos: pos }, false)}
                  className={`rounded-md border px-2 py-1.5 text-xs font-semibold ${
                    (props.switchPos ?? 0) === pos
                      ? 'border-sky-600 bg-sky-600 text-white'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {pos === 0 ? 'COM → T1' : 'COM → T2'}
                </button>
              ))}
            </div>
          </div>
        )}

        {selectedComp.type === 'dip_switch_4' && (
          <div className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">Công tắc DIP 4 kênh</p>
            <div className="grid grid-cols-4 gap-1.5">
              {[0, 1, 2, 3].map((idx) => {
                const states = props.dipStates ?? [false, false, false, false];
                const on = Boolean(states[idx]);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      const next = [0, 1, 2, 3].map((i) => (i === idx ? !states[i] : Boolean(states[i])));
                      updateComponentProperties(selectedComp.id, { dipStates: next }, false);
                    }}
                    className={`rounded-md border py-2 text-xs font-mono font-bold ${
                      on
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                    }`}
                  >
                    SW{idx + 1}
                    <div className="text-[10px] font-normal">{on ? 'ON' : 'OFF'}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {selectedComp.type === 'photodiode' && (
          <RangeNumberInput
            id="insp-pd-light"
            label="Cường độ sáng chiếu vào"
            min={0}
            max={100}
            step={1}
            unit="%"
            accentClassName="accent-amber-500"
            value={props.lightLevel ?? 50}
            onChange={(val) => updateComponentProperties(selectedComp.id, { lightLevel: val }, false)}
          />
        )}

        {selectedComp.type === 'flex_sensor' && (
          <div className="space-y-1.5">
            <RangeNumberInput
              id="insp-flex-angle"
              label="Góc uốn cong"
              min={0}
              max={180}
              step={1}
              unit="°"
              accentClassName="accent-amber-500"
              value={props.bendAngle ?? 0}
              onChange={(val) => updateComponentProperties(selectedComp.id, { bendAngle: val }, false)}
            />
            <p className="font-mono text-[11px] text-slate-500">
              R ≈ {formatResistance(Math.round(10000 + ((props.bendAngle ?? 0) / 180) * 90000))}
            </p>
          </div>
        )}

        {selectedComp.type === 'force_sensor' && (
          <RangeNumberInput
            id="insp-force-n"
            label="Lực nhấn tác dụng"
            min={0}
            max={10}
            step={0.5}
            unit="N"
            accentClassName="accent-orange-500"
            value={props.forceN ?? 0}
            onChange={(val) => updateComponentProperties(selectedComp.id, { forceN: val }, false)}
          />
        )}

        {selectedComp.type === 'tilt_sensor' && (
          <button
            type="button"
            onClick={() => toggleSwitch(selectedComp.id)}
            className={`w-full rounded-lg border px-3 py-2 text-xs font-semibold ${
              props.tilted
                ? 'border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                : 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
            }`}
          >
            {props.tilted ? 'Trạng thái: Đang nghiêng (Hở mạch)' : 'Trạng thái: Thẳng đứng (Đóng mạch)'}
          </button>
        )}

        {selectedComp.type === 'tmp36' && (
          <div className="space-y-1.5">
            <RangeNumberInput
              id="insp-tmp36-temp"
              label="Nhiệt độ môi trường"
              min={-40}
              max={125}
              step={1}
              unit="°C"
              value={props.temperatureC ?? 25}
              onChange={(val) => updateComponentProperties(selectedComp.id, { temperatureC: val }, false)}
            />
            <p className="font-mono text-[11px] text-slate-500">
              Vout = {(0.5 + 0.01 * (props.temperatureC ?? 25)).toFixed(2)} V (khi cấp nguồn VCC–GND)
            </p>
          </div>
        )}

        {selectedComp.type === 'pir_sensor' && (
          <button
            type="button"
            onClick={() => toggleSwitch(selectedComp.id)}
            className={`w-full rounded-lg border px-3 py-2 text-xs font-semibold ${
              props.motionDetected
                ? 'border-amber-500 bg-amber-500 text-white'
                : 'border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            {props.motionDetected ? 'Phát hiện chuyển động (SIG = 3.3V)' : 'Không có chuyển động (SIG = 0V)'}
          </button>
        )}

        {selectedComp.type === 'soil_moisture_sensor' && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300">Độ ẩm đất</span>
              <span className="font-mono font-semibold text-sky-600">{props.soilMoisture ?? 45}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={props.soilMoisture ?? 45}
              onChange={(e) => updateComponentProperties(selectedComp.id, { soilMoisture: Number(e.target.value) }, false)}
              className="w-full accent-sky-600"
            />
            <p className="font-mono text-[11px] text-slate-500">
              SIG ≈ {(4.2 - 3.0 * ((props.soilMoisture ?? 45) / 100)).toFixed(2)} V (khô cao, ướt thấp)
            </p>
          </div>
        )}

        {selectedComp.type === 'solar_cell' && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-300">Ánh sáng mặt trời</span>
              <span className="font-mono font-semibold text-amber-600">{props.lightLevel ?? 80}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={props.lightLevel ?? 80}
              onChange={(e) => updateComponentProperties(selectedComp.id, { lightLevel: Number(e.target.value) }, false)}
              className="w-full accent-amber-500"
            />
            <label className="block text-[11px] text-slate-600 dark:text-slate-300">
              Điện áp tối đa (V)
              <input
                type="number"
                min={1}
                max={24}
                step={0.5}
                value={props.voltage ?? 6}
                onChange={(e) => updateComponentProperties(selectedComp.id, { voltage: Math.max(0.5, Number(e.target.value) || 6) }, false)}
                className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
            </label>
            <p className="font-mono text-[11px] text-slate-500">
              Áp phát thực tế: {(((props.voltage ?? 6) * (props.lightLevel ?? 80)) / 100).toFixed(2)} V
            </p>
          </div>
        )}

        {(selectedComp.type === 'battery_1v5' ||
          selectedComp.type === 'battery_coin_3v' ||
          selectedComp.type === 'power_supply') && (
          <label className="block text-xs text-slate-600 dark:text-slate-300">
            Điện áp DC (V)
            <input
              type="number"
              min={0}
              max={30}
              step={0.5}
              value={props.voltage ?? (selectedComp.type === 'battery_1v5' ? 1.5 : selectedComp.type === 'battery_coin_3v' ? 3 : 12)}
              onChange={(e) => updateComponentProperties(selectedComp.id, { voltage: Math.max(0, Math.min(30, Number(e.target.value) || 0)) }, false)}
              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
        )}

        {(selectedComp.type === 'neopixel' ||
          selectedComp.type === 'neopixel_ring_12' ||
          selectedComp.type === 'neopixel_strip_8') && (
          <label className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
            Màu phát sáng NeoPixel
            <input
              type="color"
              value={props.pixelColor ?? '#38bdf8'}
              onChange={(e) => updateComponentProperties(selectedComp.id, { pixelColor: e.target.value }, false)}
              className="h-8 w-12 cursor-pointer rounded border-0 bg-transparent p-0"
            />
          </label>
        )}

        {selectedComp.type === 'light_bulb' && (
          <label className="block text-xs text-slate-600 dark:text-slate-300">
            Điện trở dây tóc (Ω)
            <input
              type="number"
              min={1}
              max={1000}
              value={props.resistance ?? 48}
              onChange={(e) => updateComponentProperties(selectedComp.id, { resistance: Math.max(1, Number(e.target.value) || 48) }, false)}
              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
        )}

        {selectedComp.type === 'capacitor_nonpol' && (
          <label className="block text-xs text-slate-600 dark:text-slate-300">
            Điện dung (µF)
            <input
              type="number"
              min={0.01}
              max={10000}
              step={1}
              value={props.capacitance ?? 10}
              onChange={(e) => updateComponentProperties(selectedComp.id, { capacitance: Math.max(0.01, Number(e.target.value) || 10) }, false)}
              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
        )}

        {selectedComp.type === 'mosfet_p' && (
          <label className="block text-xs text-slate-600 dark:text-slate-300">
            Ngưỡng kích |Vgs(th)| (V)
            <input
              type="number"
              min={0.5}
              max={10}
              step={0.5}
              value={props.vgsThreshold ?? 2.5}
              onChange={(e) => updateComponentProperties(selectedComp.id, { vgsThreshold: Math.max(0.5, Number(e.target.value) || 2.5) }, false)}
              className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
        )}

        {selectedComp.type === 'arduino_uno' && (
          <button
            type="button"
            onClick={() => setCodeDrawerOpen(true)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Mở lập trình khối Blockly</span>
          </button>
        )}

        {selectedComp.type === 'oscilloscope' && (
          <div className="rounded-lg border border-emerald-300/60 bg-slate-950 p-3 font-mono text-xs text-emerald-400">
            <div className="flex justify-between">
              <span className="text-emerald-200/80">Điện áp đo (+ / −):</span>
              <span className="font-bold">{isSimulating ? `${(simComp?.meterValue ?? 0).toFixed(2)} V` : '—'}</span>
            </div>
          </div>
        )}

        {selectedComp.type === 'mcu' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setCodeDrawerOpen(true)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Mở lập trình khối Blockly</span>
            </button>
            {isSimulating && (
              <div className="space-y-1.5 border-t border-slate-200 pt-2.5 dark:border-slate-800 font-mono text-[11px] tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-500">Đọc Analog A0:</span>
                  <span className="font-semibold text-sky-700 dark:text-sky-400">
                    {simComp?.analogReadA0 ?? 0} / 1023
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 pt-1">
                  {(['d2', 'd3', 'd4', 'd5'] as McuDigitalPin[]).map((p) => {
                    const high = Boolean(mcuState?.digitalOut[p]);
                    return (
                      <div key={p} className="flex items-center justify-between rounded bg-slate-100 px-2 py-1 dark:bg-slate-800">
                        <span className="uppercase">{p}</span>
                        <span className={high ? 'font-semibold text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}>
                          {high ? 'CAO' : 'THẤP'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {selectedComp.type === 'led' && (
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">Màu đèn LED</p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {(Object.keys(LED_COLOR_MAP) as LedColor[]).map((cKey) => {
                  const meta = LED_COLOR_MAP[cKey];
                  const active = !props.customColor && (props.color ?? 'red') === cKey;
                  return (
                    <button
                      key={cKey}
                      type="button"
                      onClick={() =>
                        updateComponentProperties(selectedComp.id, {
                          color: cKey,
                          customColor: undefined,
                          forwardVoltage: meta.forwardVoltage,
                        })
                      }
                      className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                        active
                          ? 'border-sky-600 bg-sky-50 text-sky-900 dark:border-sky-500 dark:bg-sky-950/50 dark:text-sky-100'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: meta.hex }} />
                      <span>{meta.name}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2">
                <ColorPickerControl
                  label="Hoặc chọn màu bất kỳ (Hex)"
                  value={props.customColor ?? LED_COLOR_MAP[props.color ?? 'red']?.hex ?? '#ef4444'}
                  presets={(Object.keys(LED_COLOR_MAP) as LedColor[]).map((k) => ({
                    name: LED_COLOR_MAP[k].name,
                    value: LED_COLOR_MAP[k].hex,
                  }))}
                  onChange={(hex) =>
                    updateComponentProperties(selectedComp.id, { customColor: hex }, false)
                  }
                  ariaLabel="Chọn màu LED tùy chỉnh"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="insp-vf" className="block text-[11px] text-slate-600 dark:text-slate-400">
                  Áp ngưỡng Vf (V)
                </label>
                <input
                  id="insp-vf"
                  type="number"
                  min={1}
                  max={5}
                  step={0.1}
                  value={props.forwardVoltage ?? 2.0}
                  onChange={(e) =>
                    updateComponentProperties(
                      selectedComp.id,
                      { forwardVoltage: Math.max(0.5, Number(e.target.value) || 2.0) },
                      false
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="insp-imax" className="block text-[11px] text-slate-600 dark:text-slate-400">
                  I tối đa (mA)
                </label>
                <input
                  id="insp-imax"
                  type="number"
                  min={5}
                  max={100}
                  step={5}
                  value={Math.round((props.maxCurrent ?? 0.03) * 1000)}
                  onChange={(e) =>
                    updateComponentProperties(
                      selectedComp.id,
                      { maxCurrent: Math.max(0.005, (Number(e.target.value) || 30) / 1000) },
                      false
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          </div>
        )}

        {(selectedComp.type === 'switch' || selectedComp.type === 'push_button') && (
          <button
            type="button"
            onClick={() => updateComponentProperties(selectedComp.id, { closed: !props.closed })}
            className={`w-full rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
              props.closed
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
            }`}
          >
            {props.closed ? 'Trạng thái: ĐÓNG (nhấn để mở)' : 'Trạng thái: MỞ (nhấn để đóng)'}
          </button>
        )}

        {selectedComp.type === 'potentiometer' && (
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="insp-pot-pos" className="font-medium text-slate-700 dark:text-slate-300">
                  Vị trí núm xoay
                </label>
                <span className="font-mono font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                  {Math.round((props.position ?? 0.5) * 100)}%
                </span>
              </div>
              <input
                id="insp-pot-pos"
                type="range"
                min={0}
                max={100}
                value={Math.round((props.position ?? 0.5) * 100)}
                onChange={(e) =>
                  updateComponentProperties(
                    selectedComp.id,
                    { position: Number(e.target.value) / 100 },
                    false
                  )
                }
                className="mt-1.5 w-full accent-sky-600"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500 tabular-nums">
                <span>1–W: {formatResistance((props.resistance ?? 1000) * (props.position ?? 0.5))}</span>
                <span>W–2: {formatResistance((props.resistance ?? 1000) * (1 - (props.position ?? 0.5)))}</span>
              </div>
            </div>
            <div>
              <label htmlFor="insp-pot-r" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Tổng điện trở (Ω)
              </label>
              <input
                id="insp-pot-r"
                type="number"
                min={10}
                max={1000000}
                step={100}
                value={props.resistance ?? 1000}
                onChange={(e) =>
                  updateComponentProperties(
                    selectedComp.id,
                    { resistance: Math.max(10, Number(e.target.value) || 1000) },
                    false
                  )
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>
        )}

        {(selectedComp.type === 'led_rgb' || selectedComp.type === 'led_7seg') && (
          <div>
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">Chân chung (COM)</p>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {(['cathode', 'anode'] as const).map((ct) => (
                <button
                  key={ct}
                  type="button"
                  onClick={() => updateComponentProperties(selectedComp.id, { commonType: ct })}
                  className={`rounded-md py-1.5 text-[11px] font-medium cursor-pointer ${
                    (props.commonType ?? 'cathode') === ct
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {ct === 'cathode' ? 'Cathode chung (-)' : 'Anode chung (+)'}
                </button>
              ))}
            </div>
          </div>
        )}

        {selectedComp.type === 'lcd_16x2' && (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setCodeDrawerOpen(true)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-cyan-700 py-2 text-xs font-semibold text-white hover:bg-cyan-800 cursor-pointer"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Lập trình khối &ldquo;In chữ ra LCD&rdquo;</span>
            </button>
            {isSimulating && simComp?.lcdLines && (
              <div className="rounded-md border border-lime-700/40 bg-lime-200 px-2.5 py-2 font-mono text-[11px] font-semibold text-lime-950">
                <div>{simComp.lcdLines[0] || '\u00A0'}</div>
                <div>{simComp.lcdLines[1] || '\u00A0'}</div>
              </div>
            )}
          </div>
        )}

        {(selectedComp.type === 'ac_source_1p' || selectedComp.type === 'ac_source_3p') && (
          <div className="space-y-2.5">
            <RangeNumberInput
              id="insp-ac-v"
              label="Điện áp RMS (50Hz)"
              min={selectedComp.type === 'ac_source_3p' ? 180 : 90}
              max={selectedComp.type === 'ac_source_3p' ? 500 : 300}
              step={5}
              unit="V~"
              accentClassName="accent-orange-500"
              value={props.voltage ?? (selectedComp.type === 'ac_source_3p' ? 380 : 220)}
              onChange={(val) => updateComponentProperties(selectedComp.id, { voltage: val }, false)}
            />
            <div className="flex gap-1.5">
              {(selectedComp.type === 'ac_source_3p' ? [220, 380, 460] : [110, 220, 280]).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => updateComponentProperties(selectedComp.id, { voltage: v })}
                  className={`flex-1 rounded-md border py-1 font-mono text-xs font-medium cursor-pointer ${
                    props.voltage === v
                      ? 'border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {v}V
                </button>
              ))}
            </div>
          </div>
        )}

        {(selectedComp.type === 'cb_1p' || selectedComp.type === 'cb_3p') && (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() =>
                updateComponentProperties(selectedComp.id, {
                  tripped: false,
                  closed: props.tripped ? true : !props.closed,
                })
              }
              className={`w-full rounded-lg py-2 text-xs font-semibold cursor-pointer ${
                props.tripped
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : props.closed
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
              }`}
            >
              {props.tripped
                ? 'CB đã nhảy! Nhấn để gạt lại ON'
                : props.closed
                  ? 'Trạng thái: BẬT (I) — nhấn để tắt'
                  : 'Trạng thái: TẮT (O) — nhấn để bật'}
            </button>
            <div>
              <label htmlFor="insp-trip-i" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Dòng ngắt bảo vệ (A)
              </label>
              <input
                id="insp-trip-i"
                type="number"
                min={2}
                max={100}
                value={props.tripCurrent ?? (selectedComp.type === 'cb_3p' ? 25 : 16)}
                onChange={(e) =>
                  updateComponentProperties(
                    selectedComp.id,
                    { tripCurrent: Math.max(2, Number(e.target.value) || 16) },
                    false
                  )
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>
        )}

        {(selectedComp.type === 'relay' || selectedComp.type === 'contactor') && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Điện áp cuộn hút (A1–A2)
            </p>
            <div className="grid grid-cols-4 gap-1">
              {[5, 12, 24, 220].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => updateComponentProperties(selectedComp.id, { coilVoltage: v })}
                  className={`rounded-md border py-1 font-mono text-[10px] font-medium cursor-pointer ${
                    props.coilVoltage === v
                      ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {v}V
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              {(props.coilVoltage ?? 5) >= 110 ? 'Cuộn hút AC 220V.' : 'Cuộn hút DC cách ly với tiếp điểm AC.'}
            </p>
          </div>
        )}

        {selectedComp.type === 'transformer' && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Điện áp thứ cấp (S1–S2)
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {[12, 24, 48].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => updateComponentProperties(selectedComp.id, { secondaryVoltage: v })}
                  className={`rounded-md border py-1 font-mono text-xs font-medium cursor-pointer ${
                    (props.secondaryVoltage ?? 12) === v
                      ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {v}V~
                </button>
              ))}
            </div>
          </div>
        )}

        {selectedComp.type === 'inductor' && (
          <div className="space-y-2">
            <label htmlFor="insp-ind" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Độ tự cảm (mH)
            </label>
            <input
              id="insp-ind"
              type="number"
              min={1}
              max={5000}
              step={10}
              value={props.inductance ?? 100}
              onChange={(e) =>
                updateComponentProperties(
                  selectedComp.id,
                  { inductance: Math.max(1, Number(e.target.value) || 100) },
                  false
                )
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        )}

        {selectedComp.type === 'ac_capacitor' && (
          <div className="space-y-2">
            <label htmlFor="insp-ac-cap" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Điện dung tụ AC (µF)
            </label>
            <input
              id="insp-ac-cap"
              type="number"
              min={1}
              max={500}
              step={5}
              value={props.capacitance ?? 20}
              onChange={(e) =>
                updateComponentProperties(
                  selectedComp.id,
                  { capacitance: Math.max(1, Number(e.target.value) || 20) },
                  false
                )
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        )}

        {(selectedComp.type === 'ac_lamp' ||
          selectedComp.type === 'motor_1p' ||
          selectedComp.type === 'motor_3p') && (() => {
          const isMotor = selectedComp.type === 'motor_1p' || selectedComp.type === 'motor_3p';
          const motorSpecs = isMotor
            ? computeMotorSpecs(
                selectedComp.type as 'motor_1p' | 'motor_3p',
                props.ratedPower,
                props.ratedVoltage,
                props.poles,
                props.frequency ?? 50
              )
            : null;
          return (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="insp-power" className="font-medium text-slate-700 dark:text-slate-300">
                    Công suất định mức (W)
                  </label>
                  <span className="font-mono font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                    {(props.ratedPower ?? (selectedComp.type === 'ac_lamp' ? 60 : selectedComp.type === 'motor_3p' ? 1500 : 750)).toLocaleString('vi-VN')} W
                  </span>
                </div>
                <input
                  id="insp-power"
                  type="number"
                  min={5}
                  max={15000}
                  step={selectedComp.type === 'ac_lamp' ? 10 : 50}
                  value={props.ratedPower ?? (selectedComp.type === 'ac_lamp' ? 60 : selectedComp.type === 'motor_3p' ? 1500 : 750)}
                  onChange={(e) =>
                    updateComponentProperties(
                      selectedComp.id,
                      { ratedPower: Math.max(5, Number(e.target.value) || 60) },
                      false
                    )
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                {isMotor && (
                  <>
                    <input
                      aria-label="Thanh trượt công suất máy bơm"
                      type="range"
                      min={180}
                      max={selectedComp.type === 'motor_3p' ? 15000 : 9000}
                      step={50}
                      value={Math.min(
                        selectedComp.type === 'motor_3p' ? 15000 : 9000,
                        Math.max(180, props.ratedPower ?? (selectedComp.type === 'motor_3p' ? 1500 : 750))
                      )}
                      onChange={(e) =>
                        updateComponentProperties(selectedComp.id, { ratedPower: Number(e.target.value) }, false)
                      }
                      className="w-full accent-sky-600"
                    />
                    <div className="grid grid-cols-6 gap-1">
                      {[370, 750, 1500, 3000, 5500, 7500].map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => updateComponentProperties(selectedComp.id, { ratedPower: w })}
                          className={`rounded border py-1 font-mono text-[9.5px] font-medium cursor-pointer ${
                            (props.ratedPower ?? (selectedComp.type === 'motor_3p' ? 1500 : 750)) === w
                              ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          {w >= 1000 ? `${w / 1000}k` : `${w}`}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
              {isMotor && motorSpecs && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300">Số cực (P)</p>
                      <div className="mt-1 grid grid-cols-3 gap-1">
                        {([2, 4, 6] as MotorPoles[]).map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => updateComponentProperties(selectedComp.id, { poles: p })}
                            className={`rounded-md border py-1 font-mono text-[11px] font-semibold cursor-pointer ${
                              motorSpecs.poles === p
                                ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                          >
                            {p}P
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label htmlFor="insp-motor-v" className="block text-[11px] font-medium text-slate-700 dark:text-slate-300">
                        Áp định mức (V)
                      </label>
                      <input
                        id="insp-motor-v"
                        type="number"
                        min={24}
                        max={690}
                        step={10}
                        value={motorSpecs.ratedVoltage}
                        onChange={(e) =>
                          updateComponentProperties(
                            selectedComp.id,
                            { ratedVoltage: Math.max(24, Number(e.target.value) || motorSpecs.ratedVoltage) },
                            false
                          )
                        }
                        className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-[11px] tabular-nums space-y-1 dark:border-slate-700 dark:bg-slate-800/50">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Tốc độ định mức:</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {motorSpecs.ratedRpm} RPM
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Dòng định mức:</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {motorSpecs.ratedCurrentA} A
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Dây đồng cuộn dây:</span>
                      <span className="font-semibold text-amber-700 dark:text-amber-400">
                        {motorSpecs.coilWireGaugeMm2} mm²
                      </span>
                    </div>
                    {isSimulating && simComp && (
                      <div className="flex justify-between border-t border-slate-200 pt-1 dark:border-slate-700">
                        <span className="text-slate-500">Tốc độ thực tế:</span>
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          {simComp.actualRpm ?? 0} RPM
                        </span>
                      </div>
                    )}
                  </div>
                  <label className="flex cursor-pointer items-center justify-between rounded-lg border border-amber-200 bg-amber-50/60 px-2.5 py-2 text-[11px] text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                    <span>Giả lập kẹt rotor (quá tải nhiệt)</span>
                    <input
                      type="checkbox"
                      checked={Boolean(props.lockedRotor)}
                      onChange={(e) =>
                        updateComponentProperties(selectedComp.id, { lockedRotor: e.target.checked })
                      }
                      className="h-4 w-4 rounded accent-red-600"
                    />
                  </label>
                  <div className="border-t border-slate-200 pt-2.5 dark:border-slate-800 space-y-1.5">
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300">Đầu bơm nước</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {([
                        { id: 'none', label: 'Không' },
                        { id: 'pump', label: 'Đầu bơm nước' },
                      ] as Array<{ id: MotorHeadType; label: string }>).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateComponentProperties(selectedComp.id, { motorHead: opt.id })}
                          className={`rounded-md border py-1.5 text-[11px] font-semibold cursor-pointer ${
                            (props.motorHead ?? 'none') === opt.id
                              ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {props.motorHead === 'pump' && (
                      <p className="text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                        Nối cổng hút <strong className="font-mono">IN</strong> vào Bể nước ngầm hoặc bồn còn nước để bơm cấp nước ra <strong className="font-mono">OUT</strong>.
                      </p>
                    )}
                    {props.motorHead === 'pump' && isSimulating && simComp && (
                      <div className={`rounded-md border px-2.5 py-2 font-mono text-[10.5px] tabular-nums space-y-1 ${
                        simComp.status === 'running' && (simComp.pressureBar ?? 0) <= 0.05
                          ? 'border-amber-300 bg-amber-50/80 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200'
                          : 'border-sky-200 bg-sky-50/70 dark:border-sky-900/60 dark:bg-sky-950/30'
                      }`}>
                        {simComp.status === 'running' && (simComp.pressureBar ?? 0) <= 0.05 ? (
                          <div className="flex justify-between">
                            <span className="text-amber-800 dark:text-amber-300">Đầu ra OUT:</span>
                            <span className="font-semibold">Không có nước (IN)</span>
                          </div>
                        ) : (
                          <>
                            <div className="flex justify-between">
                              <span className="text-slate-600 dark:text-slate-400">Áp suất / Cột nước:</span>
                              <span className="font-semibold text-sky-800 dark:text-sky-300">
                                {(simComp.pressureBar ?? 0).toFixed(2)} bar · {(simComp.headM ?? 0).toFixed(1)} m
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-600 dark:text-slate-400">Lưu lượng / Thủy lực:</span>
                              <span className="font-semibold text-slate-900 dark:text-white">
                                {Math.round(simComp.flowRateLph ?? 0)} L/h · {Math.round(simComp.hydraulicPowerW ?? 0)} W
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })()}

        {selectedComp.type === 'multimeter' && (
          <div>
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">Chế độ đo</p>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => updateComponentProperties(selectedComp.id, { mode: 'voltage' })}
                className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  (props.mode ?? 'voltage') === 'voltage'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Điện áp (V)
              </button>
              <button
                type="button"
                onClick={() => updateComponentProperties(selectedComp.id, { mode: 'current' })}
                className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  props.mode === 'current'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Dòng điện (mA)
              </button>
            </div>
            <p className="mt-2 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
              {(props.mode ?? 'voltage') === 'voltage'
                ? 'Mắc song song với hai điểm cần đo hiệu điện thế (DC hoặc AC RMS).'
                : 'Mắc nối tiếp vào nhánh mạch cần đo cường độ dòng điện.'}
            </p>
          </div>
        )}

        {(selectedComp.type === 'rf_tx' || selectedComp.type === 'rf_rx') && (
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">Giao thức truyền</p>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                {(['rf', 'ir'] as WirelessProtocol[]).map((proto) => (
                  <button
                    key={proto}
                    type="button"
                    onClick={() => updateComponentProperties(selectedComp.id, { signalProtocol: proto })}
                    className={`rounded-md py-1.5 text-[11px] font-semibold cursor-pointer ${
                      (props.signalProtocol ?? 'rf') === proto
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {proto === 'rf' ? 'RF 433MHz' : 'IR Hồng ngoại'}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">Kênh (Channel)</p>
              <div className="mt-1.5 grid grid-cols-4 gap-1">
                {[1, 2, 3, 4].map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => updateComponentProperties(selectedComp.id, { channel: ch })}
                    className={`rounded-md border py-1 font-mono text-xs font-semibold cursor-pointer ${
                      (props.channel ?? 1) === ch
                        ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    CH{ch}
                  </button>
                ))}
              </div>
            </div>
            {selectedComp.type === 'rf_tx' && (
              <>
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="insp-tx-code" className="font-medium text-slate-700 dark:text-slate-300">
                      Mã lệnh phát (#)
                    </label>
                    <span className="font-mono font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                      #{props.dataCode ?? 1}
                    </span>
                  </div>
                  <input
                    id="insp-tx-code"
                    type="range"
                    min={0}
                    max={15}
                    value={props.dataCode ?? 1}
                    onChange={(e) =>
                      updateComponentProperties(selectedComp.id, { dataCode: Number(e.target.value) }, false)
                    }
                    className="mt-1 w-full accent-sky-600"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="insp-tx-range" className="font-medium text-slate-700 dark:text-slate-300">
                      Tầm phát sóng
                    </label>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {props.wirelessRange ?? ((props.signalProtocol ?? 'rf') === 'ir' ? 320 : 560)} px
                    </span>
                  </div>
                  <input
                    id="insp-tx-range"
                    type="range"
                    min={200}
                    max={900}
                    step={20}
                    value={props.wirelessRange ?? ((props.signalProtocol ?? 'rf') === 'ir' ? 320 : 560)}
                    onChange={(e) =>
                      updateComponentProperties(selectedComp.id, { wirelessRange: Number(e.target.value) }, false)
                    }
                    className="mt-1 w-full accent-sky-600"
                  />
                </div>
              </>
            )}
            {selectedComp.type === 'rf_rx' && isSimulating && simComp && (
              <div className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-800/60">
                {simComp.wirelessActive ? (
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    Đang giải mã lệnh #{simComp.receivedCode ?? 0} → OUT 5.0V
                  </span>
                ) : (
                  <span className="text-slate-500 dark:text-slate-400">
                    Chưa nhận được sóng phù hợp (OUT 0.0V)
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {selectedComp.type === 'motor_dc' && (
          <div className="space-y-2">
            <RangeNumberInput
              id="insp-mdc-v"
              label="Điện áp định mức"
              min={3}
              max={24}
              step={1}
              unit="V"
              value={props.voltage ?? 9}
              onChange={(val) => updateComponentProperties(selectedComp.id, { voltage: val }, false)}
            />
            {isSimulating && simComp && (
              <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                Chiều quay:{' '}
                <strong className="text-slate-900 dark:text-white">
                  {simComp.motorDirection === 'cw'
                    ? 'Thuận (CW)'
                    : simComp.motorDirection === 'ccw'
                      ? 'Ngược (CCW)'
                      : 'Dừng'}
                </strong>
              </p>
            )}
            <div className="border-t border-slate-200 pt-2.5 dark:border-slate-800 space-y-1.5">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">Đầu bơm nước</p>
              <div className="grid grid-cols-2 gap-1.5">
                {([
                  { id: 'none', label: 'Không' },
                  { id: 'pump', label: 'Đầu bơm nước' },
                ] as Array<{ id: MotorHeadType; label: string }>).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateComponentProperties(selectedComp.id, { motorHead: opt.id })}
                    className={`rounded-md border py-1.5 text-[11px] font-semibold cursor-pointer ${
                      (props.motorHead ?? 'none') === opt.id
                        ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {props.motorHead === 'pump' && (
                <div className="space-y-1.5">
                  <RangeNumberInput
                    id="insp-mdc-power"
                    label="Công suất bơm DC"
                    min={5}
                    max={150}
                    step={5}
                    unit="W"
                    value={Math.min(150, Math.max(5, props.ratedPower ?? 12))}
                    onChange={(val) => updateComponentProperties(selectedComp.id, { ratedPower: val }, false)}
                  />
                  <p className="text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                    Nối cổng hút <strong className="font-mono">IN</strong> vào Bể nước ngầm hoặc bồn còn nước để bơm cấp nước ra <strong className="font-mono">OUT</strong>.
                  </p>
                </div>
              )}
              {props.motorHead === 'pump' && isSimulating && simComp && (
                <div className={`rounded-md border px-2.5 py-2 font-mono text-[10.5px] tabular-nums space-y-1 ${
                  simComp.status === 'running' && (simComp.pressureBar ?? 0) <= 0.05
                    ? 'border-amber-300 bg-amber-50/80 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200'
                    : 'border-sky-200 bg-sky-50/70 dark:border-sky-900/60 dark:bg-sky-950/30'
                }`}>
                  {simComp.status === 'running' && (simComp.pressureBar ?? 0) <= 0.05 ? (
                    <div className="flex justify-between">
                      <span className="text-amber-800 dark:text-amber-300">Đầu ra OUT:</span>
                      <span className="font-semibold">Không có nước (IN)</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-600 dark:text-slate-400">Áp suất / Cột nước:</span>
                        <span className="font-semibold text-sky-800 dark:text-sky-300">
                          {(simComp.pressureBar ?? 0).toFixed(2)} bar · {(simComp.headM ?? 0).toFixed(1)} m
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600 dark:text-slate-400">Lưu lượng / Thủy lực:</span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {Math.round(simComp.flowRateLph ?? 0)} L/h · {Math.round(simComp.hydraulicPowerW ?? 0)} W
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {selectedComp.type === 'buzzer' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="insp-bz-freq" className="font-medium text-slate-700 dark:text-slate-300">
                Tần số âm thanh (Hz)
              </label>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {props.frequencyHz ?? 1200} Hz
              </span>
            </div>
            <input
              id="insp-bz-freq"
              type="range"
              min={200}
              max={4000}
              step={50}
              value={props.frequencyHz ?? 1200}
              onChange={(e) =>
                updateComponentProperties(selectedComp.id, { frequencyHz: Number(e.target.value) }, false)
              }
              className="w-full accent-sky-600"
            />
            <button
              type="button"
              onClick={toggleBuzzerMute}
              className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-medium cursor-pointer ${
                buzzerMuted
                  ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {buzzerMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span>{buzzerMuted ? 'Đã tắt tiếng còi' : 'Đang bật tiếng còi (Web Audio)'}</span>
            </button>
          </div>
        )}

        {selectedComp.type === 'speaker' && (() => {
          const activeBand: SpeakerBand = props.speakerBand ?? 'mid';
          const activeImpedance = props.impedance ?? 8;
          const activeRatedW = props.ratedPower ?? 10;
          const bandOrder: SpeakerBand[] = ['bass', 'mid', 'treble'];
          return (
            <div className="space-y-3" data-testid="speaker-inspector">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Dải tần loa (Crossover)
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {bandOrder.map((bandKey) => {
                    const spec = SPEAKER_BAND_SPECS[bandKey];
                    const active = activeBand === bandKey;
                    return (
                      <button
                        key={bandKey}
                        type="button"
                        data-testid={`speaker-band-${bandKey}`}
                        onClick={() => updateComponentProperties(selectedComp.id, { speakerBand: bandKey })}
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'text-white border-transparent shadow-sm'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                        style={active ? { backgroundColor: spec.accentColor } : undefined}
                      >
                        {spec.shortLabel}
                      </button>
                    );
                  })}
                </div>
                <p className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                  {SPEAKER_BAND_SPECS[activeBand].label} · Tần số lọc{' '}
                  {SPEAKER_BAND_SPECS[activeBand].centerFreqHz >= 1000
                    ? `${(SPEAKER_BAND_SPECS[activeBand].centerFreqHz / 1000).toFixed(1)} kHz`
                    : `${SPEAKER_BAND_SPECS[activeBand].centerFreqHz} Hz`}
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Trở kháng cuộn loa
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {[4, 8].map((ohm) => (
                    <button
                      key={ohm}
                      type="button"
                      onClick={() => updateComponentProperties(selectedComp.id, { impedance: ohm })}
                      className={`rounded-lg border py-1.5 font-mono text-xs font-semibold cursor-pointer ${
                        activeImpedance === ohm
                          ? 'border-sky-500 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {ohm} Ω
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="insp-spk-power" className="font-medium text-slate-700 dark:text-slate-300">
                    Công suất định mức
                  </label>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {activeRatedW} W
                  </span>
                </div>
                <input
                  id="insp-spk-power"
                  type="range"
                  min={1}
                  max={50}
                  step={1}
                  value={activeRatedW}
                  onChange={(e) =>
                    updateComponentProperties(selectedComp.id, { ratedPower: Number(e.target.value) }, false)
                  }
                  className="w-full accent-sky-600"
                />
              </div>

              <button
                type="button"
                onClick={toggleBuzzerMute}
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-medium cursor-pointer ${
                  buzzerMuted
                    ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {buzzerMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                <span>{buzzerMuted ? 'Đã tắt âm thanh mô phỏng' : 'Đang bật âm thanh (Web Audio)'}</span>
              </button>
            </div>
          );
        })()}

        {selectedComp.type === 'servo' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="insp-srv-ang" className="font-medium text-slate-700 dark:text-slate-300">
                Góc mặc định (khi chưa cấp SIG)
              </label>
              <span className="font-mono font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                {Math.round(isSimulating && simComp?.servoAngle !== undefined ? simComp.servoAngle : props.servoAngle ?? 90)}°
              </span>
            </div>
            <input
              id="insp-srv-ang"
              type="range"
              min={0}
              max={180}
              value={props.servoAngle ?? 90}
              onChange={(e) =>
                updateComponentProperties(selectedComp.id, { servoAngle: Number(e.target.value) }, false)
              }
              className="w-full accent-sky-600"
            />
          </div>
        )}

        {selectedComp.type === 'ultrasonic' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="insp-us-dist" className="font-medium text-slate-700 dark:text-slate-300">
                Khoảng cách vật cản
              </label>
              <span className="font-mono font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                {props.distanceCm ?? 120} cm
              </span>
            </div>
            <input
              id="insp-us-dist"
              type="range"
              min={2}
              max={400}
              value={props.distanceCm ?? 120}
              onChange={(e) =>
                updateComponentProperties(selectedComp.id, { distanceCm: Number(e.target.value) }, false)
              }
              className="w-full accent-sky-600"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500 tabular-nums">
              <span>2 cm (0V)</span>
              <span>
                ECHO: {(((Math.min(400, Math.max(2, props.distanceCm ?? 120)) - 2) / 398) * 5).toFixed(2)}V
              </span>
              <span>400 cm (5V)</span>
            </div>
          </div>
        )}

        {(selectedComp.type === 'water_tank' || selectedComp.type === 'underground_tank') && (() => {
          const isUnderground = selectedComp.type === 'underground_tank';
          const isInfinite = isUnderground && props.infiniteSource !== false;
          const volL = props.tankVolumeLiters ?? (isUnderground ? 2000 : 1000);
          const rawElev = props.tankElevationM ?? (isUnderground ? -1.5 : 4);
          const elevM = isUnderground ? Math.min(-0.5, rawElev) : Math.max(0, rawElev);
          const defaultLvl = isUnderground ? 100 : 70;
          const levelPct = isInfinite
            ? 100
            : isSimulating && simComp?.waterLevelPct !== undefined
              ? simComp.waterLevelPct
              : (props.waterLevelPct ?? defaultLvl);
          const dims = computeTankDimensions(volL);
          const pStatic = isUnderground
            ? 0
            : Math.round(((elevM + (dims.heightCm / 100) * (levelPct / 100)) * 0.0981) * 100) / 100;
          return (
            <div className="space-y-3">
              {isUnderground && (
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-sky-200 bg-sky-50/70 px-2.5 py-2 text-xs text-sky-900 dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-200">
                  <span className="font-medium">Nguồn nước vô cực (∞)</span>
                  <input
                    type="checkbox"
                    checked={isInfinite}
                    onChange={(e) =>
                      updateComponentProperties(selectedComp.id, {
                        infiniteSource: e.target.checked,
                        waterLevelPct: e.target.checked ? 100 : (props.waterLevelPct ?? 85),
                      })
                    }
                    className="h-4 w-4 rounded accent-sky-600"
                  />
                </label>
              )}

              {!isInfinite && (
                <div className="space-y-1">
                  <RangeNumberInput
                    id="insp-tank-vol"
                    label={isUnderground ? 'Thể tích bể ngầm' : 'Thể tích bồn'}
                    min={200}
                    max={10000}
                    step={100}
                    unit="L"
                    value={volL}
                    onChange={(val) => updateComponentProperties(selectedComp.id, { tankVolumeLiters: val }, false)}
                  />
                  <div className="grid grid-cols-4 gap-1">
                    {[500, 1000, 2000, 5000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => updateComponentProperties(selectedComp.id, { tankVolumeLiters: v })}
                        className={`rounded-md border py-1 font-mono text-[10px] font-medium cursor-pointer ${
                          volL === v
                            ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                        }`}
                      >
                        {v >= 1000 ? `${v / 1000}m³` : `${v}L`}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <RangeNumberInput
                id="insp-tank-elev"
                label={isUnderground ? 'Độ sâu âm nền' : 'Độ cao đặt bồn'}
                min={isUnderground ? -5 : 0}
                max={isUnderground ? -0.5 : 20}
                step={0.5}
                unit="m"
                accentClassName={isUnderground ? 'accent-amber-700' : 'accent-sky-600'}
                value={elevM}
                onChange={(val) => updateComponentProperties(selectedComp.id, { tankElevationM: val }, false)}
              />

              {!isInfinite && (
                <RangeNumberInput
                  id="insp-tank-lvl"
                  label="Mực nước ban đầu"
                  min={0}
                  max={100}
                  step={5}
                  unit="%"
                  value={props.waterLevelPct ?? defaultLvl}
                  onChange={(val) => updateComponentProperties(selectedComp.id, { waterLevelPct: val }, false)}
                />
              )}

              <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-2.5 font-mono text-[11px] tabular-nums space-y-1 dark:border-sky-900/60 dark:bg-sky-950/30">
                {isInfinite ? (
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Trữ lượng:</span>
                    <span className="font-semibold text-sky-800 dark:text-sky-300">∞ Vô cực (chỉ cổng OUT)</span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">Dài × Rộng × Cao:</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {dims.widthCm}×{dims.depthCm}×{dims.heightCm} cm
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">Độ dày thành bể:</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{dims.wallMm} mm</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between border-t border-sky-200 pt-1 dark:border-sky-900/60">
                  <span className="text-slate-600 dark:text-slate-400">Áp trọng lực đầu ra:</span>
                  <span className="font-semibold text-sky-800 dark:text-sky-300">
                    {isUnderground ? '0.00 bar (cần bơm hút)' : `${pStatic.toFixed(2)} bar`}
                  </span>
                </div>
              </div>
              {isUnderground && (
                <p className="text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                  Bể nước ngầm chỉ có 1 cổng ra <strong className="font-mono">OUT</strong> để nối vào cổng hút <strong className="font-mono">IN</strong> của máy bơm.
                </p>
              )}
            </div>
          );
        })()}

        {selectedComp.type === 'solenoid_valve' && (
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">Điện áp cuộn hút</p>
              <div className="mt-1.5 grid grid-cols-3 gap-1">
                {[12, 24, 220].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => updateComponentProperties(selectedComp.id, { coilVoltage: v })}
                    className={`rounded-md border py-1.5 font-mono text-[11px] font-semibold cursor-pointer ${
                      (props.coilVoltage ?? 24) === v
                        ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {v}V
                  </button>
                ))}
              </div>
            </div>
            <RangeNumberInput
              id="insp-sv-orifice"
              label="Lỗ van"
              min={6}
              max={40}
              step={1}
              unit="mm"
              value={props.valveOrificeMm ?? 15}
              onChange={(val) => updateComponentProperties(selectedComp.id, { valveOrificeMm: val }, false)}
            />
            {isSimulating && simComp && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-[11px] flex justify-between dark:border-slate-700 dark:bg-slate-800/60">
                <span className="text-slate-500">Trạng thái van:</span>
                <span className={`font-semibold ${simComp.valveOpen ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
                  {simComp.valveOpen ? `ĐANG MỞ · ${(simComp.pressureBar ?? 0).toFixed(2)} bar` : 'ĐANG ĐÓNG'}
                </span>
              </div>
            )}
          </div>
        )}

        {selectedComp.type === 'sprinkler_valve' && (() => {
          const openPct = props.valveOpenPct ?? 100;
          const orificeMm = props.nozzleOrificeMm ?? 2.5;
          const nozzleCount = props.nozzleCount ?? 1;
          const curFlow = simComp?.flowRateLph ?? 0;
          const curBar = simComp?.pressureBar ?? 0;
          return (
            <div className="space-y-3">
              <RangeNumberInput
                id="insp-sp-open"
                label="Độ mở van cơ"
                min={0}
                max={100}
                step={5}
                unit="%"
                value={openPct}
                onChange={(val) => updateComponentProperties(selectedComp.id, { valveOpenPct: val }, false)}
              />

              <RangeNumberInput
                id="insp-sp-orifice"
                label="Đường kính lỗ péc"
                min={1.0}
                max={8.0}
                step={0.5}
                unit="mm"
                value={orificeMm}
                onChange={(val) => updateComponentProperties(selectedComp.id, { nozzleOrificeMm: val }, false)}
              />

              <RangeNumberInput
                id="insp-sp-count"
                label="Số đầu péc phun"
                min={1}
                max={12}
                step={1}
                unit="péc"
                value={nozzleCount}
                onChange={(val) => updateComponentProperties(selectedComp.id, { nozzleCount: val }, false)}
              />

              <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-2.5 font-mono text-[11px] tabular-nums space-y-1 dark:border-sky-900/60 dark:bg-sky-950/30">
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Áp suất tại péc:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{curBar.toFixed(2)} bar</span>
                </div>
                <div className="flex justify-between border-t border-sky-200 pt-1 dark:border-sky-900/60">
                  <span className="text-slate-600 dark:text-slate-400">Lưu lượng phun:</span>
                  <span className="font-semibold text-sky-800 dark:text-sky-300">
                    {curFlow.toFixed(1)} L/h
                  </span>
                </div>
              </div>
            </div>
          );
        })()}

        {selectedComp.type === 'float_switch' && (() => {
          const mode = props.floatMode === 'drain' ? 'drain' : 'fill';
          const low = props.floatLowPct ?? 30;
          const high = props.floatHighPct ?? 90;
          const tanks = components.filter((c) => c.type === 'water_tank' || c.type === 'underground_tank');
          const manualLvl = props.waterLevelPct ?? 50;
          const liveLvl = isSimulating && simComp?.waterLevelPct !== undefined ? simComp.waterLevelPct : manualLvl;
          const isClosed = isSimulating && simComp ? simComp.status === 'closed' : (mode === 'fill' ? liveLvl < high : liveLvl > low);
          return (
            <div className="space-y-3">
              <div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">Chế độ hoạt động</p>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateComponentProperties(selectedComp.id, { floatMode: 'fill' })}
                    className={`rounded-md border py-1.5 text-[11px] font-semibold cursor-pointer ${
                      mode === 'fill'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    Chống tràn (cấp)
                  </button>
                  <button
                    type="button"
                    onClick={() => updateComponentProperties(selectedComp.id, { floatMode: 'drain' })}
                    className={`rounded-md border py-1.5 text-[11px] font-semibold cursor-pointer ${
                      mode === 'drain'
                        ? 'border-amber-600 bg-amber-50 text-amber-700 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    Chống cạn (hút)
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="insp-fs-tank" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Bồn / bể nước theo dõi
                </label>
                <select
                  id="insp-fs-tank"
                  value={props.targetTankId ?? ''}
                  onChange={(e) =>
                    updateComponentProperties(selectedComp.id, {
                      targetTankId: e.target.value || undefined,
                    })
                  }
                  className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="">Tự chọn bồn gần nhất</option>
                  {tanks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.properties.designator ?? t.id} — {t.properties.label ?? t.type}
                    </option>
                  ))}
                </select>
              </div>

              <RangeNumberInput
                id="insp-fs-low"
                label="Ngưỡng thấp"
                min={5}
                max={Math.max(10, high - 5)}
                step={1}
                unit="%"
                accentClassName="accent-emerald-600"
                value={low}
                onChange={(val) => updateComponentProperties(selectedComp.id, { floatLowPct: val }, false)}
              />

              <RangeNumberInput
                id="insp-fs-high"
                label="Ngưỡng cao"
                min={Math.min(95, low + 5)}
                max={100}
                step={1}
                unit="%"
                value={high}
                onChange={(val) => updateComponentProperties(selectedComp.id, { floatHighPct: val }, false)}
              />

              {tanks.length === 0 && (
                <RangeNumberInput
                  id="insp-fs-simlvl"
                  label="Mực nước giả lập"
                  min={0}
                  max={100}
                  step={1}
                  unit="%"
                  accentClassName="accent-orange-500"
                  value={manualLvl}
                  onChange={(val) => updateComponentProperties(selectedComp.id, { waterLevelPct: val }, false)}
                />
              )}

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-[11px] space-y-1 dark:border-slate-700 dark:bg-slate-800/60">
                <div className="flex justify-between">
                  <span className="text-slate-500">Mực nước đo:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{liveLvl.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">COM–NO:</span>
                  <span className={`font-semibold ${isClosed ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
                    {isClosed ? 'ĐÓNG (Bật bơm)' : 'MỞ (Ngắt bơm)'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">COM–NC:</span>
                  <span className={`font-semibold ${!isClosed ? 'text-sky-600 dark:text-sky-400' : 'text-slate-500'}`}>
                    {!isClosed ? 'ĐÓNG' : 'MỞ'}
                  </span>
                </div>
              </div>
            </div>
          );
        })()}

        {selectedComp.type === 'ground_pe' && (() => {
          const gType = props.groundType ?? 'pe';
          const rOhm = props.groundResistanceOhm ?? 4;
          const safe = rOhm <= 4;
          return (
            <div className="space-y-3">
              <div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Kiểu nối đất
                </p>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {([
                    { id: 'pe', label: 'PE Bảo vệ' },
                    { id: 'gnd', label: 'GND Tín hiệu' },
                    { id: 'neutral', label: 'PEN Trung tính' },
                  ] as const).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        updateComponentProperties(selectedComp.id, {
                          groundType: opt.id,
                          label: `${opt.id.toUpperCase()} ${rOhm}Ω`,
                        })
                      }
                      className={`rounded-md border py-1.5 text-[10.5px] font-semibold cursor-pointer ${
                        gType === opt.id
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="insp-pe-res" className="font-medium text-slate-700 dark:text-slate-300">
                    Điện trở nối đất (Rđ)
                  </label>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      safe ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {rOhm.toFixed(1)} Ω
                  </span>
                </div>
                <input
                  id="insp-pe-res"
                  type="range"
                  min={0.5}
                  max={100}
                  step={0.5}
                  value={rOhm}
                  onChange={(e) => {
                    const nextR = Number(e.target.value);
                    updateComponentProperties(
                      selectedComp.id,
                      {
                        groundResistanceOhm: nextR,
                        label: `${gType.toUpperCase()} ${nextR}Ω`,
                      },
                      false
                    );
                  }}
                  className="w-full accent-emerald-600"
                />
              </div>

              <div
                className={`rounded-lg border p-2.5 text-[11px] leading-snug ${
                  safe
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300'
                    : 'border-amber-200 bg-amber-50/70 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300'
                }`}
              >
                {safe
                  ? 'Đạt chuẩn an toàn nối đất (≤ 4Ω). Vỏ động cơ bơm và tủ điện được bảo vệ tiếp địa an toàn.'
                  : 'Cảnh báo: Điện trở nối đất > 4Ω — cần đóng thêm cọc tiếp địa để đảm bảo an toàn chống giật.'}
              </div>
            </div>
          );
        })()}

        {selectedComp.type === 'plc_unit' && (() => {
          const running = props.plcRunning !== false;
          return (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-indigo-200 bg-indigo-50/70 p-2.5 dark:border-indigo-900/60 dark:bg-indigo-950/30">
                <div>
                  <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                    Trạng thái PLC
                  </p>
                  <p className="text-[10.5px] text-indigo-700/80 dark:text-indigo-300/80">
                    {running ? 'RUN — đang quét chu kỳ I/O' : 'STOP — đã tạm dừng ngõ ra'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => updateComponentProperties(selectedComp.id, { plcRunning: !running })}
                  className={`rounded-md px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer ${
                    running
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-amber-600 hover:bg-amber-700'
                  }`}
                >
                  {running ? 'RUN' : 'STOP'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 font-mono text-[10.5px] tabular-nums">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800/60">
                  <p className="mb-1 text-[10px] font-bold text-sky-700 dark:text-sky-400">Ngõ vào DI</p>
                  {[0, 1, 2, 3].map((i) => {
                    const hi = isSimulating && (simComp?.pinVoltages[`ix${i}`] ?? 0) >= 10;
                    return (
                      <div key={i} className="flex items-center justify-between py-0.5">
                        <span className="text-slate-600 dark:text-slate-300">%IX0.{i}</span>
                        <span className={hi ? 'font-bold text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}>
                          {hi ? '1' : '0'}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800/60">
                  <p className="mb-1 text-[10px] font-bold text-amber-700 dark:text-amber-400">Ngõ ra DO</p>
                  {[0, 1, 2, 3].map((i) => {
                    const hi = isSimulating && Boolean(simComp?.plcOutputs?.[`%QX0.${i}`]);
                    return (
                      <div key={i} className="flex items-center justify-between py-0.5">
                        <span className="text-slate-600 dark:text-slate-300">%QX0.{i}</span>
                        <span className={hi ? 'font-bold text-amber-600 dark:text-amber-400' : 'text-slate-400'}>
                          {hi ? '1' : '0'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => openPlcDrawer()}
                className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Mở lập trình PLC (ST / Ladder)
              </button>
            </div>
          );
        })()}

        {/* Scale / Resize component */}
        <div className="border-t border-slate-200 pt-3 dark:border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="insp-comp-scale"
              className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300"
            >
              <Maximize2 className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              Kích thước hiển thị
            </label>
            <div className="flex items-center gap-1.5">
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {Math.round((selectedComp.scale ?? 1) * 100)}%
              </span>
              {(selectedComp.scale ?? 1) !== 1 && (
                <button
                  type="button"
                  onClick={() => setComponentScale(selectedComp.id, 1, true)}
                  className="text-[10px] font-medium text-sky-600 hover:underline dark:text-sky-400 cursor-pointer"
                >
                  Đặt lại
                </button>
              )}
            </div>
          </div>
          <input
            id="insp-comp-scale"
            type="range"
            min={0.6}
            max={1.8}
            step={0.1}
            value={selectedComp.scale ?? 1}
            onChange={(e) => setComponentScale(selectedComp.id, Number(e.target.value), false)}
            className="w-full accent-sky-600"
          />
        </div>

        {/* Multi-select Grouping & Saved Library controls */}
        {(selectedComponentIds.length > 1 || selectedComp.groupId) && (
          <div className="border-t border-slate-200 pt-3 dark:border-slate-800 space-y-2">
            {selectedComponentIds.length > 1 && (
              <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-2.5 space-y-2 dark:border-indigo-900/60 dark:bg-indigo-950/30">
                <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
                  Đang chọn {selectedComponentIds.length} linh kiện
                </p>
                <input
                  type="text"
                  placeholder="Tên nhóm (VD: Khối nguồn 5V)"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="w-full rounded-md border border-indigo-200 bg-white px-2 py-1 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-indigo-800 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    groupSelectedComponents(newGroupName.trim() || undefined);
                    setNewGroupName('');
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-indigo-600 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>Gom nhóm ({selectedComponentIds.length} linh kiện)</span>
                </button>
              </div>
            )}

            {selectedComp.groupId && (() => {
              const gId = selectedComp.groupId!;
              const gName = selectedComp.groupName || 'Nhóm linh kiện';
              const gMembers = components.filter((c) => c.groupId === gId);
              const memberIds = new Set(gMembers.map((c) => c.id));
              const gWires = wires.filter(
                (w) => memberIds.has(w.from.componentId) && memberIds.has(w.to.componentId)
              );
              const avgGroupScale =
                gMembers.length > 0
                  ? gMembers.reduce((sum, m) => sum + (m.scale ?? 1), 0) / gMembers.length
                  : 1;
              return (
                <div className="rounded-lg border border-indigo-200/80 bg-indigo-50/40 p-2.5 space-y-2 dark:border-indigo-900/60 dark:bg-indigo-950/30">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-indigo-900 dark:text-indigo-200 truncate">
                      Nhóm: {gName}
                    </span>
                    <span className="font-mono text-[10px] text-indigo-600 dark:text-indigo-400">
                      {gMembers.length} LK
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <label htmlFor="insp-group-scale" className="font-medium text-indigo-900 dark:text-indigo-200">
                        Kích thước nhóm
                      </label>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-semibold tabular-nums text-indigo-700 dark:text-indigo-300">
                          {Math.round(avgGroupScale * 100)}%
                        </span>
                        {Math.abs(avgGroupScale - 1) > 0.02 && (
                          <button
                            type="button"
                            onClick={() => scaleGroup(gId, 1, true)}
                            className="text-[10px] font-medium text-sky-600 hover:underline dark:text-sky-400 cursor-pointer"
                          >
                            100%
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      id="insp-group-scale"
                      data-testid="inspector-group-scale"
                      type="range"
                      min={0.5}
                      max={2.0}
                      step={0.05}
                      value={Number(avgGroupScale.toFixed(2))}
                      onChange={(e) => scaleGroup(gId, Number(e.target.value), false)}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => saveGroupTemplate(gId, gName)}
                      className="inline-flex items-center justify-center gap-1 rounded-md border border-indigo-300 bg-white py-1 text-[10.5px] font-medium text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300 cursor-pointer"
                      title="Lưu cụm này vào thư viện dùng lại"
                    >
                      <Save className="h-3 w-3" />
                      <span>Lưu</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        exportGroupToFile({
                          id: gId,
                          name: gName,
                          createdAt: Date.now(),
                          components: gMembers,
                          wires: gWires,
                          junctions: [],
                        })
                      }
                      className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-300 bg-white py-1 text-[10.5px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                      title="Xuất JSON nhóm này"
                    >
                      <Download className="h-3 w-3" />
                      <span>JSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => ungroupComponents(gId)}
                      className="inline-flex items-center justify-center gap-1 rounded-md border border-red-200 bg-white py-1 text-[10.5px] font-medium text-red-600 hover:bg-red-50 dark:border-red-900/70 dark:bg-slate-900 dark:text-red-400 cursor-pointer"
                      title="Rã nhóm"
                    >
                      <Unlink className="h-3 w-3" />
                      <span>Rã</span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Controls for 20 new AC/DC parts */}
        {selectedComp.type === 'diode_zener' && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">Điện áp Zener (Vz)</span>
              <span className="font-mono font-semibold text-sky-700 dark:text-sky-400">
                {props.zenerVoltage ?? 5.1} V
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {ZENER_VOLTAGE_OPTIONS.map((vz) => (
                <button
                  key={vz}
                  type="button"
                  onClick={() => updateComponentProperties(selectedComp.id, { zenerVoltage: vz })}
                  className={`rounded-md border py-1 font-mono text-[11px] font-medium cursor-pointer ${
                    (props.zenerVoltage ?? 5.1) === vz
                      ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {vz}V
                </button>
              ))}
            </div>
          </div>
        )}

        {selectedComp.type === 'reg_78xx' && (
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Mã IC ổn áp tuyến tính
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {([5, 12] as Array<5 | 12>).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => updateComponentProperties(selectedComp.id, { outputVoltage: v })}
                  className={`rounded-md border py-1.5 font-mono text-xs font-semibold cursor-pointer ${
                    (props.outputVoltage ?? 5) === v
                      ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  LM78{v === 5 ? '05' : '12'} ({v}V)
                </button>
              ))}
            </div>
          </div>
        )}

        {selectedComp.type === 'ic_555' && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="insp-555-freq" className="font-medium text-slate-700 dark:text-slate-300">
                Tần số xung NE555
              </label>
              <span className="font-mono font-semibold text-sky-700 dark:text-sky-400">
                {(props.oscFreqHz ?? 1).toFixed(1)} Hz
              </span>
            </div>
            <input
              id="insp-555-freq"
              type="range"
              min={0.5}
              max={10}
              step={0.5}
              value={props.oscFreqHz ?? 1}
              onChange={(e) =>
                updateComponentProperties(selectedComp.id, { oscFreqHz: Number(e.target.value) }, false)
              }
              className="w-full accent-sky-600"
            />
          </div>
        )}

        {selectedComp.type === 'mosfet_n' && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="insp-vgs" className="font-medium text-slate-700 dark:text-slate-300">
                Áp ngưỡng mở cổng Vgs(th)
              </label>
              <span className="font-mono font-semibold text-sky-700 dark:text-sky-400">
                {(props.vgsThreshold ?? 2.0).toFixed(1)} V
              </span>
            </div>
            <input
              id="insp-vgs"
              type="range"
              min={1.0}
              max={5.0}
              step={0.5}
              value={props.vgsThreshold ?? 2.0}
              onChange={(e) =>
                updateComponentProperties(selectedComp.id, { vgsThreshold: Number(e.target.value) }, false)
              }
              className="w-full accent-sky-600"
            />
          </div>
        )}

        {selectedComp.type === 'scr' && (
          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">Trạng thái chốt SCR</span>
              <span className={`font-mono font-semibold ${props.latched ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
                {props.latched ? 'ĐÃ CHỐT (ON)' : 'NGẮT (OFF)'}
              </span>
            </div>
            {props.latched && (
              <button
                type="button"
                onClick={() => resetScrLatch(selectedComp.id)}
                className="w-full rounded-md border border-amber-300 bg-amber-50 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300 cursor-pointer"
              >
                Ngắt chốt (Reset Latch)
              </button>
            )}
          </div>
        )}

        {selectedComp.type === 'fuse' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">Dòng định danh cầu chì</span>
              <span className="font-mono font-semibold text-sky-700 dark:text-sky-400">
                {props.tripCurrent ?? 1} A
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {FUSE_CURRENT_OPTIONS.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => updateComponentProperties(selectedComp.id, { tripCurrent: a })}
                  className={`rounded-md border py-1 font-mono text-[11px] font-medium cursor-pointer ${
                    (props.tripCurrent ?? 1) === a
                      ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {a}A
                </button>
              ))}
            </div>
            {props.blown && (
              <button
                type="button"
                onClick={() => replaceFuse(selectedComp.id)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-red-600 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Thay cầu chì mới</span>
              </button>
            )}
          </div>
        )}

        {selectedComp.type === 'rccb' && (
          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="insp-rccb-leak" className="font-medium text-slate-700 dark:text-slate-300">
                Dòng rò giả lập (mA)
              </label>
              <span className="font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                {props.simulatedLeakageMa ?? 0} / {props.leakageThresholdMa ?? 30} mA
              </span>
            </div>
            <input
              id="insp-rccb-leak"
              type="range"
              min={0}
              max={60}
              step={2}
              value={props.simulatedLeakageMa ?? 0}
              onChange={(e) =>
                updateComponentProperties(selectedComp.id, { simulatedLeakageMa: Number(e.target.value) }, false)
              }
              className="w-full accent-amber-500"
            />
            <button
              type="button"
              onClick={() => testRccb(selectedComp.id)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-amber-500 py-1.5 text-xs font-semibold text-white hover:bg-amber-600 cursor-pointer"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Test RCCB (Ngắt thử)</span>
            </button>
            {props.tripped && (
              <button
                type="button"
                onClick={() => updateComponentProperties(selectedComp.id, { tripped: false, closed: true, simulatedLeakageMa: 0 })}
                className="w-full rounded-md border border-emerald-300 bg-emerald-50 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 cursor-pointer"
              >
                Gạt lên lại (Reset RCCB)
              </button>
            )}
          </div>
        )}

        {selectedComp.type === 'overload_relay' && (
          <div className="space-y-2">
            <RangeNumberInput
              id="insp-ol-trip"
              label="Ngưỡng dòng quá tải"
              min={0.5}
              max={20}
              step={0.5}
              unit="A"
              value={props.tripCurrent ?? 4}
              onChange={(val) => updateComponentProperties(selectedComp.id, { tripCurrent: val }, false)}
            />
            {props.tripped && (
              <button
                type="button"
                onClick={() => resetOverloadRelay(selectedComp.id)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-red-600 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Reset rơ-le nhiệt</span>
              </button>
            )}
          </div>
        )}

        {selectedComp.type === 'timer_relay' && (
          <div className="space-y-2">
            <RangeNumberInput
              id="insp-timer-delay"
              label="Thời gian trễ (ON-delay)"
              min={0.5}
              max={10}
              step={0.5}
              unit="s"
              value={props.delaySeconds ?? 2}
              onChange={(val) => updateComponentProperties(selectedComp.id, { delaySeconds: val }, false)}
            />
            <div className="grid grid-cols-4 gap-1">
              {[5, 12, 24, 220].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => updateComponentProperties(selectedComp.id, { coilVoltage: v })}
                  className={`rounded-md border py-1 font-mono text-[10.5px] font-medium cursor-pointer ${
                    (props.coilVoltage ?? 220) === v
                      ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {v}V
                </button>
              ))}
            </div>
          </div>
        )}

        {selectedComp.type === 'limit_switch' && (
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Trạng thái cần gạt hành trình
            </span>
            <button
              type="button"
              onClick={() => updateComponentProperties(selectedComp.id, { closed: !props.closed })}
              className={`w-full rounded-lg border py-2 text-xs font-semibold cursor-pointer ${
                props.closed
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              {props.closed ? 'Đang bị chạm (NO đóng, NC mở)' : 'Trạng thái thường (NC đóng, NO mở)'}
            </button>
          </div>
        )}

        {selectedComp.type === 'ntc' && (
          <div className="space-y-1.5">
            <RangeNumberInput
              id="insp-ntc-temp"
              label="Nhiệt độ môi trường"
              min={-10}
              max={120}
              step={1}
              unit="°C"
              accentClassName="accent-orange-500"
              value={props.temperatureC ?? 25}
              onChange={(val) => updateComponentProperties(selectedComp.id, { temperatureC: val }, false)}
            />
            <p className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
              Điện trở ước tính: {formatResistance(getNtcResistance(props.temperatureC ?? 25))}
            </p>
            {isSimulating && simComp?.temperatureC !== undefined && (() => {
              const amb = props.temperatureC ?? 25;
              const eff = simComp.temperatureC;
              const delta = eff - amb;
              return (
                <div className="flex items-center justify-between rounded-md border border-orange-200/80 bg-orange-50/70 px-2 py-1 font-mono text-[11px] dark:border-orange-900/50 dark:bg-orange-950/30">
                  <span className="text-orange-800 dark:text-orange-300">Nhiệt độ hiệu dụng:</span>
                  <span className="font-bold" style={{ color: getTemperatureColor(eff) }}>
                    {eff.toFixed(1)} °C
                    {delta > 0.5 && <span className="ml-1 font-medium text-orange-600 dark:text-orange-400">(+{delta.toFixed(1)}°)</span>}
                  </span>
                </div>
              );
            })()}
          </div>
        )}

        {/* Live Simulation Readout */}
        {isSimulating && simComp && selectedComp.type !== 'breadboard' && (
          <div className="border-t border-slate-200 pt-3.5 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Thông số trực tiếp
              </span>
              {statusInfo && (
                <span className={`text-[11px] font-semibold ${statusInfo.className}`}>
                  {statusInfo.text}
                </span>
              )}
            </div>
            <div className="space-y-1 text-xs font-mono tabular-nums">
              {selectedComp.type === 'npn' && simComp.bjtCurrents ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-500">I_B (Base):</span>
                    <span>{formatCurrent(simComp.bjtCurrents.ib)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">I_C (Collector):</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{formatCurrent(simComp.bjtCurrents.ic)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">I_E (Emitter):</span>
                    <span>{formatCurrent(simComp.bjtCurrents.ie)}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Dòng điện (I):</span>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {formatCurrent(Math.abs(simComp.current))}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Sụt áp (ΔV):</span>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {formatVoltage(simComp.voltageDrop)}
                    </span>
                  </div>
                  {selectedComp.type === 'capacitor' && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Áp tích trữ (Vc):</span>
                      <span className="font-medium text-sky-700 dark:text-sky-400">
                        {formatVoltage(simComp.capacitorVoltage ?? 0)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-500">Công suất (P):</span>
                    <span
                      className={`font-medium ${
                        simComp.thermalState === 'overheated' || simComp.thermalState === 'burned'
                          ? 'text-red-600 dark:text-red-400 font-semibold'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {simComp.power >= 1000
                        ? `${(simComp.power / 1000).toFixed(2)} kW`
                        : simComp.power >= 1
                          ? `${simComp.power.toFixed(2)} W`
                          : `${(simComp.power * 1000).toFixed(1)} mW`}
                      {(() => {
                        const lim = simComp.ratedPowerLimit ?? getDefaultRatedPower(selectedComp);
                        if (!lim || selectedComp.type.startsWith('battery_')) return '';
                        return ` / ${lim < 1 ? lim.toFixed(2) : lim}W`;
                      })()}
                    </span>
                  </div>
                  {simComp.temperatureC !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Nhiệt độ (T):</span>
                      <span
                        className="font-semibold"
                        style={{ color: getTemperatureColor(simComp.temperatureC) }}
                      >
                        {simComp.temperatureC.toFixed(1)} °C
                      </span>
                    </div>
                  )}
                </>
              )}
              {Object.keys(simComp.pinVoltages).length > 0 && (
                <div className="pt-1 border-t border-slate-100 dark:border-slate-800/80 space-y-1">
                  {Object.entries(simComp.pinVoltages).map(([pin, v]) => (
                    <div key={pin} className="flex justify-between text-[11px]">
                      <span className="text-slate-500">Chân {pin}:</span>
                      <span className="text-slate-700 dark:text-slate-300">{formatVoltage(v)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {(selectedComp.type === 'multimeter' ||
              selectedComp.type === 'capacitor' ||
              selectedComp.type === 'ac_source_1p' ||
              selectedComp.type === 'ac_lamp' ||
              selectedComp.type === 'mcu' ||
              selectedComp.type === 'ldr' ||
              selectedComp.type === 'ultrasonic' ||
              selectedComp.type === 'rf_tx' ||
              selectedComp.type === 'rf_rx' ||
              selectedComp.type === 'motor_dc' ||
              selectedComp.type === 'servo') && (
              <SignalScope
                label={
                  selectedComp.type === 'ac_source_1p' || selectedComp.type === 'ac_lamp'
                    ? 'Sóng AC 50Hz'
                    : selectedComp.type === 'ultrasonic'
                      ? 'Tín hiệu ECHO'
                      : selectedComp.type === 'rf_rx'
                        ? 'Ngõ ra giải mã OUT'
                        : selectedComp.type === 'capacitor'
                          ? 'Áp tụ Vc'
                          : selectedComp.type === 'ldr'
                            ? 'Ánh sáng hiệu dụng'
                            : selectedComp.type === 'servo'
                              ? 'Góc Servo'
                              : 'Biến thiên tín hiệu'
                }
                unit={
                  selectedComp.type === 'ldr'
                    ? '%'
                    : selectedComp.type === 'servo'
                      ? '°'
                      : selectedComp.type === 'multimeter' && props.mode === 'current'
                        ? 'mA'
                        : 'V'
                }
                value={
                  selectedComp.type === 'capacitor'
                    ? simComp.capacitorVoltage ?? 0
                    : selectedComp.type === 'ldr'
                      ? simComp.effectiveLight ?? props.lightLevel ?? 0
                      : selectedComp.type === 'ultrasonic'
                        ? (simComp.pinVoltages.echo ?? 0) - (simComp.pinVoltages.gnd ?? 0)
                        : selectedComp.type === 'rf_rx'
                          ? (simComp.pinVoltages.out ?? 0) - (simComp.pinVoltages.gnd ?? 0)
                          : selectedComp.type === 'rf_tx'
                            ? (simComp.pinVoltages.data ?? 0) - (simComp.pinVoltages.gnd ?? 0)
                            : selectedComp.type === 'servo'
                              ? simComp.servoAngle ?? props.servoAngle ?? 90
                              : selectedComp.type === 'multimeter'
                                ? simComp.meterValue ?? simComp.voltageDrop
                                : selectedComp.type === 'mcu'
                                  ? ((simComp.analogReadA0 ?? 0) / 1023) * 5
                                  : simComp.voltageDrop
                }
                isAc={Boolean(
                  selectedComp.type === 'ac_source_1p' || selectedComp.type === 'ac_lamp'
                )}
                isSimulating={isSimulating}
              />
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Bảng linh kiện & thuộc tính trên desktop (có thể đóng/mở và kéo đổi chiều rộng tự do) */}
      {desktopOpen && (
        <aside
          data-testid="right-panel-desktop"
          style={{ width: `${desktopWidth}px` }}
          className="relative hidden md:flex shrink-0 flex-col border-l border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
        >
          {/* Thanh kéo thay đổi chiều rộng panel bên phải */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Kéo để thay đổi chiều rộng bảng Linh kiện & Thuộc tính"
            title="Kéo trái/phải để thay đổi chiều rộng"
            onPointerDown={startDesktopResize}
            className={`absolute left-0 top-0 bottom-0 z-20 flex w-2 -translate-x-1/2 cursor-col-resize touch-none items-center justify-center transition-colors ${
              desktopResizing ? 'bg-sky-500/25' : 'hover:bg-sky-500/15'
            }`}
          >
            <span
              className={`h-12 w-1 rounded-full transition-colors ${
                desktopResizing ? 'bg-sky-500' : 'bg-transparent hover:bg-sky-500'
              }`}
            />
          </div>

          <div className="flex items-center gap-1 border-b border-slate-200 p-1.5 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setTab('palette')}
              className={`flex-1 min-h-[34px] rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'palette'
                  ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {t.tabComponents}
            </button>
            <button
              type="button"
              onClick={() => setTab('inspector')}
              className={`flex-1 min-h-[34px] rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'inspector'
                  ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {t.tabProperties}
            </button>
            <button
              type="button"
              onClick={onToggleDesktop}
              className="inline-flex min-h-[34px] min-w-[34px] shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
              aria-label={t.collapsePanel}
              title={t.collapsePanel}
            >
              <PanelRightClose className="h-4 w-4" />
            </button>
          </div>
          <div className="studio-scroll flex-1 overflow-y-auto p-3.5">
            {tab === 'palette' ? renderPalette() : renderInspector()}
          </div>
        </aside>
      )}

      {/* Bảng trượt đáy (bottom sheet) có thể kéo đổi chiều cao và đóng/mở gọn gàng trên điện thoại */}
      <div className="md:hidden relative z-30 shrink-0 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {mobileOpen && (
          <div
            style={{ maxHeight: `${mobileSheetVh}dvh` }}
            className="flex flex-col rounded-t-2xl border-b border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900"
          >
            <button
              type="button"
              onPointerDown={startMobileSheetResize}
              aria-label={t.collapsePanel}
              className="flex w-full shrink-0 touch-none items-center justify-center py-2.5 cursor-row-resize"
            >
              <span className="h-1 w-12 rounded-full bg-slate-300 dark:bg-slate-600" />
            </button>
            <div className="flex items-center justify-between px-3 pb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                {tab === 'palette' ? t.mobilePaletteTitle : t.mobileInspectorTitle}
              </span>
              <button
                type="button"
                onClick={() => onMobileOpenChange(false)}
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                aria-label={t.closePanel}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="studio-scroll flex-1 overflow-y-auto overscroll-contain p-3.5">
              {tab === 'palette' ? renderPalette() : renderInspector()}
            </div>
          </div>
        )}

        <div className="flex h-12 items-center justify-between gap-2 px-2.5 pb-[env(safe-area-inset-bottom)]">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                if (mobileOpen && tab === 'palette') {
                  onMobileOpenChange(false);
                } else {
                  setTab('palette');
                  onMobileOpenChange(true);
                }
              }}
              className={`min-h-[36px] rounded-md px-3 text-xs font-semibold cursor-pointer ${
                tab === 'palette' && mobileOpen
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.tabComponents}
            </button>
            <button
              type="button"
              onClick={() => {
                if (mobileOpen && tab === 'inspector') {
                  onMobileOpenChange(false);
                } else {
                  setTab('inspector');
                  onMobileOpenChange(true);
                }
              }}
              className={`min-h-[36px] rounded-md px-3 text-xs font-semibold cursor-pointer ${
                tab === 'inspector' && mobileOpen
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.tabProperties}
            </button>
          </div>
          <button
            type="button"
            onClick={() => onMobileOpenChange(!mobileOpen)}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? t.collapsePanel : t.expandPanel}
          >
            <span>{mobileOpen ? t.collapsePanel : t.expandPanel}</span>
            {mobileOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </>
  );
};

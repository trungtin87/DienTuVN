import React from 'react';
import { COMPONENT_DEFS } from '../../engine/componentMeta';
import { BREADBOARD_LARGE_COLS } from '../../engine/componentMetaCatalog';
import {
  getComponentPinMode,
  getComponentPins,
  getFullPinoutSpec,
  resolvePinRole,
} from '../../engine/pinoutCatalog';
import type {
  CircuitComponent,
  ComponentSimulationResult,
  ComponentType,
} from '../../engine/types';
import { EXTENDED_MINI_ICONS, ExtendedPartSymbol } from './ExtendedPartSymbol';

interface CatalogPartSymbolProps {
  component: CircuitComponent;
  simResult?: ComponentSimulationResult;
  isSimulating: boolean;
  onToggleSwitch?: (id: string) => void;
}

function renderBreadboard(cols: number, label: string) {
  const width = cols * 20 + 24;
  const startX = -((cols - 1) * 20) / 2;
  const upperYs = [-80, -60, -40, -20, 0];
  const lowerYs = [20, 40, 60, 80, 100];
  return (
    <g>
      <rect
        x={-width / 2}
        y={-136}
        width={width}
        height={288}
        rx={10}
        className="fill-slate-100 stroke-slate-300 dark:fill-slate-800 dark:stroke-slate-600"
        strokeWidth={2}
      />
      <line x1={-width / 2 + 10} y1={-126} x2={width / 2 - 10} y2={-126} stroke="#ef4444" strokeWidth={2} />
      <line x1={-width / 2 + 10} y1={-94} x2={width / 2 - 10} y2={-94} stroke="#2563eb" strokeWidth={2} />
      <line x1={-width / 2 + 10} y1={114} x2={width / 2 - 10} y2={114} stroke="#ef4444" strokeWidth={2} />
      <line x1={-width / 2 + 10} y1={146} x2={width / 2 - 10} y2={146} stroke="#2563eb" strokeWidth={2} />
      <rect x={-width / 2 + 4} y={6} width={width - 8} height={8} rx={2} className="fill-slate-300/80 dark:fill-slate-700" />
      {Array.from({ length: cols }, (_, c) => {
        const cx = startX + c * 20;
        return (
          <g key={`c-${c}`}>
            <rect x={cx - 2.5} y={-122.5} width={5} height={5} rx={1} className="fill-slate-400" />
            <rect x={cx - 2.5} y={-102.5} width={5} height={5} rx={1} className="fill-slate-400" />
            {upperYs.map((y) => (
              <rect key={`u-${c}-${y}`} x={cx - 2.5} y={y - 2.5} width={5} height={5} rx={1} className="fill-slate-500/70" />
            ))}
            {lowerYs.map((y) => (
              <rect key={`l-${c}-${y}`} x={cx - 2.5} y={y - 2.5} width={5} height={5} rx={1} className="fill-slate-500/70" />
            ))}
            <rect x={cx - 2.5} y={117.5} width={5} height={5} rx={1} className="fill-slate-400" />
            <rect x={cx - 2.5} y={137.5} width={5} height={5} rx={1} className="fill-slate-400" />
          </g>
        );
      })}
      <text x={0} y={13} textAnchor="middle" fontSize={7.5} fontWeight={700} className="fill-slate-500 select-none font-mono">
        {label}
      </text>
    </g>
  );
}

export const CatalogPartSymbol: React.FC<CatalogPartSymbolProps> = ({
  component,
  simResult,
  isSimulating,
  onToggleSwitch,
}) => {
  const { type, properties, id } = component;
  const def = COMPONENT_DEFS[type];
  const isPowered =
    isSimulating &&
    (simResult?.status === 'on' ||
      simResult?.status === 'ok' ||
      simResult?.status === 'active' ||
      simResult?.status === 'high' ||
      simResult?.status === 'running' ||
      (simResult?.brightness ?? 0) > 0.05);

  switch (type) {
    case 'wire_junction':
      return (
        <g>
          <circle r={8} fill="transparent" />
          <circle
            r={5.2}
            className="fill-slate-900 dark:fill-slate-100 stroke-white dark:stroke-slate-900"
            strokeWidth={1.8}
          />
        </g>
      );

    case 'capacitor_nonpol':
      return (
        <g>
          <line x1={-20} y1={14} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <line x1={20} y1={14} x2={20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <ellipse cx={0} cy={-4} rx={26} ry={22} fill="#f59e0b" stroke="#b45309" strokeWidth={2} />
          <text x={0} y={0} textAnchor="middle" fill="#451a03" fontSize={10} fontWeight={700} className="select-none font-mono">
            {properties.capacitance ?? 10}µF
          </text>
        </g>
      );

    case 'slideswitch': {
      const pos = properties.switchPos ?? 0;
      return (
        <g
          className="cursor-pointer"
          onClick={(e) => {
            if (!onToggleSwitch) return;
            e.stopPropagation();
            onToggleSwitch(id);
          }}
        >
          <line x1={-20} y1={16} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <line x1={0} y1={16} x2={0} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <line x1={20} y1={16} x2={20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <rect x={-38} y={-14} width={76} height={30} rx={5} fill="#475569" stroke="#1e293b" strokeWidth={2} />
          <rect x={-30} y={-8} width={60} height={18} rx={3} fill="#0f172a" />
          <rect x={pos === 0 ? -26 : 2} y={-10} width={24} height={22} rx={3} fill="#e2e8f0" stroke="#64748b" strokeWidth={1.5} />
          <text x={0} y={-22} textAnchor="middle" fontSize={8.5} fontWeight={700} className="fill-slate-600 dark:fill-slate-300 font-mono select-none">
            {pos === 0 ? 'T1-COM' : 'COM-T2'}
          </text>
        </g>
      );
    }

    case 'photodiode':
      return (
        <g>
          <line x1={-60} y1={0} x2={-24} y2={0} stroke="#94a3b8" strokeWidth={3} />
          <line x1={24} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} />
          <rect x={-24} y={-16} width={48} height={32} rx={10} fill="#1e293b" stroke="#38bdf8" strokeWidth={2} />
          <path d="M -8 -8 L 6 0 L -8 8 Z" fill="#38bdf8" />
          <line x1={8} y1={-8} x2={8} y2={8} stroke="#e2e8f0" strokeWidth={2.5} />
          <text x={0} y={-22} textAnchor="middle" fontSize={8.5} fontWeight={700} className="fill-slate-600 dark:fill-slate-300 font-mono select-none">
            {properties.lightLevel ?? 50}%
          </text>
        </g>
      );

    case 'flex_sensor': {
      const angle = properties.bendAngle ?? 0;
      return (
        <g>
          <line x1={-60} y1={0} x2={-44} y2={0} stroke="#94a3b8" strokeWidth={3} />
          <line x1={44} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} />
          <path
            d={`M -44 0 Q 0 ${-angle * 0.22} 44 0`}
            fill="none"
            stroke="#f59e0b"
            strokeWidth={14}
            strokeLinecap="round"
          />
          <text x={0} y={-18} textAnchor="middle" fontSize={8.5} fontWeight={700} className="fill-slate-600 dark:fill-slate-300 font-mono select-none">
            Flex {angle}°
          </text>
        </g>
      );
    }

    case 'force_sensor':
      return (
        <g>
          <line x1={-20} y1={18} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <line x1={20} y1={18} x2={20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <circle cx={0} cy={-8} r={28} fill="#1e293b" stroke="#f97316" strokeWidth={2.5} />
          <circle cx={0} cy={-8} r={18} fill="#7c2d12" stroke="#fdba74" strokeWidth={1.2} strokeDasharray="3 2" />
          <text x={0} y={-5} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#fff" className="font-mono select-none">
            {properties.forceN ?? 0}N
          </text>
        </g>
      );

    case 'pir_sensor': {
      const motion = Boolean(properties.motionDetected);
      const outHigh = isSimulating && (simResult?.pinVoltages?.sig ?? 0) >= 2.0;
      return (
        <g
          className="cursor-pointer"
          onClick={(e) => {
            if (!onToggleSwitch) return;
            e.stopPropagation();
            onToggleSwitch(id);
          }}
        >
          <line x1={-20} y1={22} x2={-20} y2={40} stroke="#f59e0b" strokeWidth={3} />
          <line x1={0} y1={22} x2={0} y2={40} stroke="#ef4444" strokeWidth={3} />
          <line x1={20} y1={22} x2={20} y2={40} stroke="#334155" strokeWidth={3} />
          <rect
            x={-42}
            y={-34}
            width={84}
            height={60}
            rx={8}
            fill="#15803d"
            stroke={outHigh ? '#fde047' : motion ? '#fbbf24' : '#4ade80'}
            strokeWidth={2.5}
          />
          <circle cx={0} cy={-4} r={22} fill={motion ? '#fef08a' : '#f8fafc'} stroke="#94a3b8" strokeWidth={2} />
          <text x={0} y={-1} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={motion ? '#b45309' : '#334155'} className="font-mono select-none">
            {motion ? 'MOV!' : 'PIR'}
          </text>
        </g>
      );
    }

    case 'soil_moisture_sensor':
      return (
        <g>
          <line x1={-20} y1={-40} x2={-20} y2={-24} stroke="#ef4444" strokeWidth={2.5} />
          <line x1={0} y1={-40} x2={0} y2={-24} stroke="#334155" strokeWidth={2.5} />
          <line x1={20} y1={-40} x2={20} y2={-24} stroke="#22c55e" strokeWidth={2.5} />
          <rect x={-32} y={-24} width={64} height={24} rx={4} fill="#0284c7" stroke="#0c4a6e" strokeWidth={1.5} />
          <path d="M -24 0 L -24 40 L -10 46 L -10 0 Z M 10 0 L 10 46 L 24 40 L 24 0 Z" fill="#eab308" stroke="#a16207" strokeWidth={1.5} />
          <text x={0} y={-9} textAnchor="middle" fontSize={8} fontWeight={700} fill="#fff" className="font-mono select-none">
            {properties.soilMoisture ?? 45}%
          </text>
        </g>
      );

    case 'tilt_sensor': {
      const tilted = Boolean(properties.tilted);
      return (
        <g
          className="cursor-pointer"
          onClick={(e) => {
            if (!onToggleSwitch) return;
            e.stopPropagation();
            onToggleSwitch(id);
          }}
        >
          <line x1={-20} y1={16} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <line x1={20} y1={16} x2={20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <g transform={tilted ? 'rotate(28)' : undefined}>
            <rect x={-16} y={-32} width={32} height={48} rx={6} fill="#334155" stroke="#94a3b8" strokeWidth={2} />
            <circle cx={0} cy={tilted ? -18 : 4} r={7} fill="#cbd5e1" />
          </g>
        </g>
      );
    }

    case 'tmp36':
      return (
        <g>
          <line x1={-20} y1={16} x2={-20} y2={40} stroke="#ef4444" strokeWidth={3} />
          <line x1={0} y1={16} x2={0} y2={40} stroke="#f59e0b" strokeWidth={3} />
          <line x1={20} y1={16} x2={20} y2={40} stroke="#334155" strokeWidth={3} />
          <path d="M -28 16 L -28 -10 A 28 24 0 0 1 28 -10 L 28 16 Z" fill="#1e293b" stroke="#64748b" strokeWidth={2} />
          <text x={0} y={-6} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#38bdf8" className="font-mono select-none">TMP36</text>
          <text x={0} y={8} textAnchor="middle" fontSize={8} fontWeight={600} fill="#fbbf24" className="font-mono select-none">
            {properties.temperatureC ?? 25}°C
          </text>
        </g>
      );

    case 'dip_switch_4': {
      const states = properties.dipStates ?? [false, false, false, false];
      const topPins = def?.pins.filter((p) => p.y < 0) ?? [];
      return (
        <g
          className="cursor-pointer"
          onClick={(e) => {
            if (!onToggleSwitch) return;
            e.stopPropagation();
            onToggleSwitch(id);
          }}
        >
          {def?.pins.map((p) => (
            <line key={p.id} x1={p.x} y1={p.y < 0 ? -24 : 24} x2={p.x} y2={p.y} stroke="#94a3b8" strokeWidth={2.5} />
          ))}
          <rect x={-52} y={-24} width={104} height={48} rx={4} fill="#dc2626" stroke="#7f1d1d" strokeWidth={2} />
          {topPins.map((p, idx) => (
            <g key={`sw-${idx}`}>
              <rect x={p.x - 5} y={-16} width={10} height={32} rx={1.5} fill="#450a0a" />
              <rect x={p.x - 4} y={states[idx] ? -14 : 2} width={8} height={12} rx={1} fill="#f8fafc" />
            </g>
          ))}
        </g>
      );
    }

    case 'light_bulb': {
      const b = isSimulating ? Math.max(0, Math.min(1, simResult?.brightness ?? 0)) : 0;
      return (
        <g>
          <line x1={-20} y1={24} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <line x1={20} y1={24} x2={20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          {b > 0.05 && <circle cx={0} cy={-12} r={34} fill="#fde047" opacity={b * 0.45} />}
          <rect x={-16} y={6} width={32} height={20} rx={3} fill="#94a3b8" stroke="#475569" strokeWidth={1.5} />
          <circle cx={0} cy={-12} r={24} fill={b > 0.05 ? '#fef08a' : '#f1f5f9'} stroke="#64748b" strokeWidth={2} />
          <path d="M -8 4 L -8 -10 Q 0 -22 8 -10 L 8 4" fill="none" stroke={b > 0.05 ? '#d97706' : '#475569'} strokeWidth={2} />
        </g>
      );
    }

    case 'neopixel': {
      const pxColor = properties.pixelColor || '#22c55e';
      return (
        <g>
          <line x1={-40} y1={-20} x2={-22} y2={-20} stroke="#ef4444" strokeWidth={2.5} />
          <line x1={-40} y1={0} x2={-22} y2={0} stroke="#22c55e" strokeWidth={2.5} />
          <line x1={-40} y1={20} x2={-22} y2={20} stroke="#334155" strokeWidth={2.5} />
          <line x1={22} y1={0} x2={40} y2={0} stroke="#38bdf8" strokeWidth={2.5} />
          <rect x={-22} y={-24} width={44} height={48} rx={6} fill="#e2e8f0" stroke="#475569" strokeWidth={2} />
          <circle cx={0} cy={0} r={14} fill={isPowered ? pxColor : '#334155'} stroke="#0f172a" strokeWidth={1.5} />
        </g>
      );
    }

    case 'neopixel_ring_12': {
      const count = 12;
      const outerR = 44;
      const ledR = 35;
      const pxColor = properties.pixelColor || '#a855f7';
      return (
        <g>
          <line x1={-40} y1={38} x2={-40} y2={60} stroke="#ef4444" strokeWidth={2.5} />
          <line x1={-20} y1={42} x2={-20} y2={60} stroke="#334155" strokeWidth={2.5} />
          <line x1={20} y1={42} x2={20} y2={60} stroke="#22c55e" strokeWidth={2.5} />
          <line x1={40} y1={38} x2={40} y2={60} stroke="#38bdf8" strokeWidth={2.5} />
          <circle r={outerR} fill="#0f172a" stroke={isPowered ? pxColor : '#475569'} strokeWidth={2.5} />
          <circle r={26} className="fill-slate-50 dark:fill-slate-950 stroke-slate-700" strokeWidth={1.5} />
          {Array.from({ length: count }, (_, idx) => {
            const ang = (idx / count) * Math.PI * 2 - Math.PI / 2;
            return (
              <circle
                key={idx}
                cx={Math.cos(ang) * ledR}
                cy={Math.sin(ang) * ledR}
                r={4.2}
                fill={isPowered ? pxColor : '#334155'}
                stroke="#e2e8f0"
                strokeWidth={0.7}
              />
            );
          })}
          <text x={0} y={4} textAnchor="middle" fontSize={8} fontWeight={700} className="fill-slate-500 font-mono select-none">
            12px
          </text>
        </g>
      );
    }

    case 'neopixel_strip_8': {
      const count = 8;
      const width = 168;
      const halfPinX = 80;
      const pxColor = properties.pixelColor || '#38bdf8';
      const spacing = (width - 28) / (count - 1);
      const startX = -(width - 28) / 2;
      return (
        <g>
          <line x1={-halfPinX} y1={-20} x2={-width / 2} y2={-20} stroke="#ef4444" strokeWidth={2.5} />
          <line x1={-halfPinX} y1={0} x2={-width / 2} y2={0} stroke="#22c55e" strokeWidth={2.5} />
          <line x1={-halfPinX} y1={20} x2={-width / 2} y2={20} stroke="#334155" strokeWidth={2.5} />
          <line x1={width / 2} y1={0} x2={halfPinX} y2={0} stroke="#38bdf8" strokeWidth={2.5} />
          <rect x={-width / 2} y={-22} width={width} height={44} rx={6} fill="#0f172a" stroke={isPowered ? pxColor : '#475569'} strokeWidth={2} />
          {Array.from({ length: count }, (_, idx) => {
            const cx = startX + idx * spacing;
            return (
              <g key={idx}>
                <rect x={cx - 6} y={-8} width={12} height={16} rx={2} fill="#e2e8f0" stroke="#475569" strokeWidth={0.8} />
                <circle cx={cx} cy={0} r={4.2} fill={isPowered ? pxColor : '#334155'} opacity={isPowered ? 0.95 : 0.7} />
              </g>
            );
          })}
        </g>
      );
    }

    case 'battery_1v5':
      return (
        <g>
          <line x1={-60} y1={0} x2={-42} y2={0} stroke="#94a3b8" strokeWidth={3} />
          <line x1={42} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} />
          <rect x={42} y={-8} width={6} height={16} rx={1.5} fill="#cbd5e1" />
          <rect x={-42} y={-20} width={84} height={40} rx={5} fill="#1e293b" stroke="#64748b" strokeWidth={2} />
          <rect x={14} y={-19} width={27} height={38} rx={4} fill="#eab308" />
          <text x={-12} y={4} textAnchor="middle" fill="#f8fafc" fontSize={12} fontWeight={700} className="font-mono select-none">
            {(properties.voltage ?? 1.5).toFixed(1)}V
          </text>
        </g>
      );

    case 'battery_coin_3v':
      return (
        <g>
          <line x1={-20} y1={20} x2={-20} y2={40} stroke="#ef4444" strokeWidth={2.5} />
          <line x1={20} y1={20} x2={20} y2={40} stroke="#334155" strokeWidth={2.5} />
          <circle cx={0} cy={-4} r={30} fill="#cbd5e1" stroke="#475569" strokeWidth={2.5} />
          <text x={0} y={-6} textAnchor="middle" fontSize={9} fontWeight={700} fill="#0f172a" className="font-mono select-none">CR2032</text>
          <text x={0} y={8} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0369a1" className="font-mono select-none">
            {(properties.voltage ?? 3).toFixed(1)}V +
          </text>
        </g>
      );

    case 'solar_cell':
      return (
        <g>
          <line x1={-20} y1={26} x2={-20} y2={40} stroke="#ef4444" strokeWidth={2.5} />
          <line x1={20} y1={26} x2={20} y2={40} stroke="#334155" strokeWidth={2.5} />
          <rect x={-50} y={-32} width={100} height={60} rx={4} fill="#1e3a8a" stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={-50} y1={-12} x2={50} y2={-12} stroke="#93c5fd" strokeWidth={1} />
          <line x1={-50} y1={8} x2={50} y2={8} stroke="#93c5fd" strokeWidth={1} />
          <line x1={-16} y1={-32} x2={-16} y2={28} stroke="#93c5fd" strokeWidth={1} />
          <line x1={16} y1={-32} x2={16} y2={28} stroke="#93c5fd" strokeWidth={1} />
          <text x={0} y={4} textAnchor="middle" fontSize={9} fontWeight={700} fill="#fde047" className="font-mono select-none">
            {properties.lightLevel ?? 80}%
          </text>
        </g>
      );

    case 'breadboard_large':
      return renderBreadboard(BREADBOARD_LARGE_COLS, 'Breadboard Large');

    case 'arduino_uno': {
      const isFull = getComponentPinMode(component) === 'full';
      const spec = isFull ? getFullPinoutSpec('arduino_uno') : undefined;
      const bw = spec ? spec.width : 164;
      const bh = spec ? spec.height : 160;
      const activePins = def ? getComponentPins(component, def.pins) : [];
      return (
        <g>
          {activePins.map((p) => {
            const role = resolvePinRole(p);
            const leadColor =
              role === 'power' ? '#ef4444' : role === 'gnd' ? '#475569' : role === 'nc' ? '#94a3b8' : '#94a3b8';
            return (
              <line
                key={p.id}
                x1={p.x < 0 ? -bw / 2 : bw / 2}
                y1={p.y}
                x2={p.x}
                y2={p.y}
                stroke={leadColor}
                strokeWidth={role === 'nc' ? 1.8 : 2.5}
                strokeDasharray={role === 'nc' ? '2 2' : undefined}
              />
            );
          })}
          <rect x={-bw / 2} y={-bh / 2} width={bw} height={bh} rx={8} fill="#0e7490" stroke="#22d3ee" strokeWidth={2} />
          <rect x={-26} y={-bh / 2 - 8} width={52} height={22} rx={3} fill="#cbd5e1" stroke="#475569" strokeWidth={1.5} />
          <rect x={-22} y={-10} width={44} height={Math.min(68, bh / 2 - 20)} rx={3} fill="#0f172a" stroke="#475569" strokeWidth={1.5} />
          <text x={0} y={-42} textAnchor="middle" fontSize={10} fontWeight={700} fill="#ecfeff" className="font-mono select-none">ARDUINO</text>
          <text x={0} y={-28} textAnchor="middle" fontSize={9} fontWeight={700} fill="#67e8f9" className="font-mono select-none">
            {isFull ? 'UNO R3 · 28P' : 'UNO R3'}
          </text>
          {activePins.map((p) => {
            const role = resolvePinRole(p);
            return (
              <text
                key={`ul-${p.id}`}
                x={p.x < 0 ? -bw / 2 + 6 : bw / 2 - 6}
                y={p.y + 2.8}
                textAnchor={p.x < 0 ? 'start' : 'end'}
                fontSize={isFull ? 6.8 : 7.5}
                fontWeight={700}
                fill={role === 'power' ? '#fecaca' : role === 'gnd' ? '#cbd5e1' : role === 'nc' ? '#94a3b8' : '#f0f9ff'}
                className="font-mono select-none"
              >
                {p.label}
              </text>
            );
          })}
        </g>
      );
    }

    case 'power_supply':
      return (
        <g>
          <line x1={-20} y1={34} x2={-20} y2={60} stroke="#ef4444" strokeWidth={3} />
          <line x1={20} y1={34} x2={20} y2={60} stroke="#334155" strokeWidth={3} />
          <rect x={-60} y={-40} width={120} height={76} rx={7} fill="#e2e8f0" stroke="#475569" strokeWidth={2} />
          <rect x={-48} y={-28} width={96} height={36} rx={4} fill="#0f172a" />
          <text x={0} y={-6} textAnchor="middle" fontSize={15} fontWeight={700} fill="#22c55e" className="font-mono select-none">
            {(properties.voltage ?? 12).toFixed(1)} V
          </text>
          <text x={0} y={24} textAnchor="middle" fontSize={8} fontWeight={700} fill="#334155" className="font-mono select-none">DC PSU</text>
        </g>
      );

    case 'oscilloscope': {
      const v = isSimulating ? (simResult?.meterValue ?? 0) : 0;
      return (
        <g>
          <line x1={-20} y1={38} x2={-20} y2={60} stroke="#ef4444" strokeWidth={3} />
          <line x1={20} y1={38} x2={20} y2={60} stroke="#334155" strokeWidth={3} />
          <rect x={-64} y={-42} width={128} height={82} rx={8} fill="#334155" stroke="#64748b" strokeWidth={2} />
          <rect x={-54} y={-32} width={108} height={54} rx={4} fill="#020617" stroke="#22c55e" strokeWidth={1.2} />
          <line x1={-54} y1={-5} x2={54} y2={-5} stroke="#14532d" strokeWidth={0.8} strokeDasharray="3 3" />
          <path
            d={isSimulating && Math.abs(v) > 0.05 ? 'M -50 -5 Q -30 -24 -10 -5 T 30 -5 T 50 -5' : 'M -50 -5 L 50 -5'}
            fill="none"
            stroke="#4ade80"
            strokeWidth={2}
          />
          <text x={0} y={33} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#86efac" className="font-mono select-none">
            {isSimulating ? `${v.toFixed(2)} V` : 'SCOPE'}
          </text>
        </g>
      );
    }

    case 'mosfet_p':
      return (
        <g>
          {def?.pins.map((p) => (
            <line key={p.id} x1={p.x} y1={18} x2={p.x} y2={p.y} stroke="#94a3b8" strokeWidth={3} />
          ))}
          <rect x={-32} y={-30} width={64} height={20} rx={3} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.5} />
          <circle cx={0} cy={-20} r={5} fill="#475569" />
          <rect x={-34} y={-12} width={68} height={32} rx={4} fill="#0f172a" stroke={isPowered ? '#10b981' : '#64748b'} strokeWidth={2} />
          <text x={0} y={4} textAnchor="middle" fontSize={9} fontWeight={700} fill="#f8fafc" className="font-mono select-none">IRF9540</text>
        </g>
      );

    case 'reg_3v3': {
      const isFull = getComponentPinMode(component) === 'full';
      const spec = isFull ? getFullPinoutSpec('reg_3v3') : undefined;
      if (isFull && spec) {
        const bw = spec.width;
        const bh = spec.height;
        return (
          <g>
            {spec.pins.map((p) => {
              const isLeft = p.x < 0;
              const role = resolvePinRole(p);
              return (
                <line
                  key={`r33f-l-${p.id}`}
                  x1={isLeft ? -bw / 2 : bw / 2}
                  y1={p.y}
                  x2={p.x}
                  y2={p.y}
                  stroke={role === 'power' ? '#ef4444' : '#475569'}
                  strokeWidth={2.6}
                />
              );
            })}
            <rect x={-bw / 2} y={-bh / 2} width={bw} height={15} rx={3} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.3} />
            <rect x={-bw / 2} y={-bh / 2 + 13} width={bw} height={bh - 13} rx={5} fill="#0f172a" stroke="#38bdf8" strokeWidth={2} />
            {spec.pins.map((p) => {
              const isLeft = p.x < 0;
              const role = resolvePinRole(p);
              return (
                <text
                  key={`r33f-t-${p.id}`}
                  x={isLeft ? -bw / 2 + 6 : bw / 2 - 6}
                  y={p.y + 2.8}
                  textAnchor={isLeft ? 'start' : 'end'}
                  fontSize={6.5}
                  fontWeight={700}
                  fill={role === 'power' ? '#fca5a5' : '#cbd5e1'}
                  className="select-none font-mono"
                >
                  {p.label}
                </text>
              );
            })}
            <text x={0} y={2} textAnchor="middle" fontSize={9} fontWeight={700} fill="#7dd3fc" className="font-mono select-none">LD1117</text>
            <text x={0} y={14} textAnchor="middle" fontSize={6.8} fontWeight={700} fill="#34d399" className="font-mono select-none">SOT-223 · 3.3V</text>
          </g>
        );
      }
      return (
        <g>
          <line x1={-60} y1={0} x2={-38} y2={0} stroke="#ef4444" strokeWidth={3} />
          <line x1={0} y1={18} x2={0} y2={40} stroke="#334155" strokeWidth={3} />
          <line x1={38} y1={0} x2={60} y2={0} stroke="#0284c7" strokeWidth={3} />
          <rect x={-38} y={-28} width={76} height={46} rx={5} fill="#0f172a" stroke="#38bdf8" strokeWidth={2} />
          <text x={0} y={-4} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#7dd3fc" className="font-mono select-none">LD1117</text>
          <text x={0} y={10} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#34d399" className="font-mono select-none">3.3V</text>
        </g>
      );
    }

    default:
      return (
        <ExtendedPartSymbol
          component={component}
          simResult={simResult}
          isSimulating={isSimulating}
          onToggleSwitch={onToggleSwitch}
        />
      );
  }
};

export const CatalogMiniPartIcon: React.FC<{ type: ComponentType }> = ({ type }) => {
  if (type === 'wire_junction') {
    return (
      <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
        <line x1={4} y1={18} x2={32} y2={18} stroke="#64748b" strokeWidth={2.5} />
        <line x1={18} y1={18} x2={18} y2={32} stroke="#0284c7" strokeWidth={2.5} />
        <circle cx={18} cy={18} r={5} className="fill-slate-900 dark:fill-white" />
      </svg>
    );
  }
  if (type === 'neopixel_ring_12') {
    return (
      <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
        <circle cx={18} cy={18} r={11} fill="none" stroke="#0f172a" strokeWidth={5} />
        <circle cx={18} cy={7} r={2} fill="#ef4444" />
        <circle cx={29} cy={18} r={2} fill="#22c55e" />
        <circle cx={18} cy={29} r={2} fill="#38bdf8" />
        <circle cx={7} cy={18} r={2} fill="#eab308" />
      </svg>
    );
  }
  if (type === 'neopixel_strip_8' || type === 'neopixel') {
    return (
      <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
        <rect x={3} y={11} width={30} height={14} rx={3} fill="#0f172a" />
        <circle cx={9} cy={18} r={2.5} fill="#ef4444" />
        <circle cx={15} cy={18} r={2.5} fill="#22c55e" />
        <circle cx={21} cy={18} r={2.5} fill="#38bdf8" />
        <circle cx={27} cy={18} r={2.5} fill="#a855f7" />
      </svg>
    );
  }
  const colorMap: Partial<Record<ComponentType, { bg: string; fg: string; lbl: string }>> = {
    capacitor_nonpol: { bg: '#f59e0b', fg: '#451a03', lbl: 'C' },
    slideswitch: { bg: '#475569', fg: '#fff', lbl: 'SW' },
    photodiode: { bg: '#1e293b', fg: '#38bdf8', lbl: 'PD' },
    flex_sensor: { bg: '#f59e0b', fg: '#fff', lbl: 'FLX' },
    force_sensor: { bg: '#7c2d12', fg: '#fff', lbl: 'FSR' },
    pir_sensor: { bg: '#15803d', fg: '#fff', lbl: 'PIR' },
    soil_moisture_sensor: { bg: '#0284c7', fg: '#fff', lbl: 'SOIL' },
    tilt_sensor: { bg: '#334155', fg: '#fff', lbl: 'TLT' },
    tmp36: { bg: '#1e293b', fg: '#fbbf24', lbl: 'TMP' },
    dip_switch_4: { bg: '#dc2626', fg: '#fff', lbl: 'D4' },
    light_bulb: { bg: '#fef08a', fg: '#a16207', lbl: 'B' },
    battery_1v5: { bg: '#eab308', fg: '#0f172a', lbl: '1.5V' },
    battery_coin_3v: { bg: '#cbd5e1', fg: '#0369a1', lbl: '3V' },
    solar_cell: { bg: '#1e3a8a', fg: '#fde047', lbl: 'SOL' },
    breadboard_large: { bg: '#e2e8f0', fg: '#334155', lbl: 'BB+' },
    arduino_uno: { bg: '#0e7490', fg: '#ecfeff', lbl: 'UNO' },
    power_supply: { bg: '#e2e8f0', fg: '#15803d', lbl: 'PSU' },
    oscilloscope: { bg: '#0f172a', fg: '#4ade80', lbl: 'OSC' },
    mosfet_p: { bg: '#0f172a', fg: '#c4b5fd', lbl: 'MP' },
    reg_3v3: { bg: '#0f172a', fg: '#38bdf8', lbl: '3.3V' },
    ...EXTENDED_MINI_ICONS,
  };
  const info = colorMap[type];
  if (!info) return null;
  return (
    <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
      <rect x={4} y={8} width={28} height={20} rx={5} fill={info.bg} stroke="#64748b" strokeWidth={1.2} />
      <text x={18} y={21} textAnchor="middle" fill={info.fg} fontSize={info.lbl.length > 3 ? 6.5 : 8} fontWeight={700} className="font-mono">
        {info.lbl}
      </text>
    </svg>
  );
};

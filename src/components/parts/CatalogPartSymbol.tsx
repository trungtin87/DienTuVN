import React from 'react';
import { COMPONENT_DEFS } from '../../engine/componentMeta';
import {
  BREADBOARD_LARGE_COLS,
  BREADBOARD_SMALL_COLS,
} from '../../engine/componentMetaCatalog';
import { getCsvCategoryOf, isCsvComponentType } from '../../engine/componentMetaCsv';
import type {
  CircuitComponent,
  ComponentSimulationResult,
  ComponentType,
} from '../../engine/types';

interface CatalogPartSymbolProps {
  component: CircuitComponent;
  simResult?: ComponentSimulationResult;
  isSimulating: boolean;
  onToggleSwitch?: (id: string) => void;
}

const DIP_IC_TYPES = new Set<ComponentType>([
  'attiny',
  'ic_556',
  'opamp_741',
  'ic_lm339',
  'ic_lm393',
  'l293d',
  'ic_7400',
  'ic_7402',
  'ic_7408',
  'ic_7432',
  'ic_7486',
  'ic_7404',
  'ic_7414',
  'ic_74132',
  'ic_7410',
  'ic_7411',
  'ic_7427',
  'ic_7420',
  'ic_7421',
  'ic_7473',
  'ic_7474',
  'ic_7475',
  'ic_7493',
  'ic_7483',
  'ic_74595',
  'ic_cd4017',
  'ic_cd4511',
  'ic_pcf8574',
]);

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
  const { type, properties, rotation, id } = component;
  const def = COMPONENT_DEFS[type];
  const isPowered = isSimulating && (simResult?.status === 'on' || simResult?.status === 'ok' || simResult?.status === 'active' || simResult?.status === 'high' || simResult?.status === 'running' || (simResult?.brightness ?? 0) > 0.05);

  if (type === 'wire_junction') {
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
  }

  // Generic NeoPixel Strips
  if (type.startsWith('neopixel_strip_')) {
    const count = Number(type.replace('neopixel_strip_', '')) || 8;
    const width = Math.max(120, count * 18 + 24);
    const halfPinX = Math.round(width / 20) * 10;
    const pxColor = properties.pixelColor || '#38bdf8';
    const spacing = (width - 28) / Math.max(1, count - 1);
    const startX = -(width - 28) / 2;
    return (
      <g>
        <line x1={-halfPinX} y1={-20} x2={-width / 2} y2={-20} stroke="#ef4444" strokeWidth={2.5} />
        <line x1={-halfPinX} y1={0} x2={-width / 2} y2={0} stroke="#22c55e" strokeWidth={2.5} />
        <line x1={-halfPinX} y1={20} x2={-width / 2} y2={20} stroke="#334155" strokeWidth={2.5} />
        <line x1={width / 2} y1={0} x2={halfPinX} y2={0} stroke="#38bdf8" strokeWidth={2.5} />
        <rect
          x={-width / 2}
          y={-22}
          width={width}
          height={44}
          rx={6}
          fill="#0f172a"
          stroke={isPowered ? pxColor : '#475569'}
          strokeWidth={2}
        />
        {Array.from({ length: count }, (_, idx) => {
          const cx = count === 1 ? 0 : startX + idx * spacing;
          return (
            <g key={idx}>
              <rect x={cx - 6} y={-8} width={12} height={16} rx={2} fill="#e2e8f0" stroke="#475569" strokeWidth={0.8} />
              <circle
                cx={cx}
                cy={0}
                r={4.2}
                fill={isPowered ? pxColor : '#334155'}
                opacity={isPowered ? 0.95 : 0.7}
              />
            </g>
          );
        })}
      </g>
    );
  }

  // Generic NeoPixel Rings
  if (type.startsWith('neopixel_ring_')) {
    const count = Number(type.replace('neopixel_ring_', '')) || 12;
    const outerR = count === 12 ? 44 : count === 16 ? 52 : 62;
    const ledR = outerR - 9;
    const pinY = count === 24 ? 80 : 60;
    const pxColor = properties.pixelColor || '#a855f7';
    return (
      <g>
        <line x1={-40} y1={outerR - 6} x2={-40} y2={pinY} stroke="#ef4444" strokeWidth={2.5} />
        <line x1={-20} y1={outerR - 2} x2={-20} y2={pinY} stroke="#334155" strokeWidth={2.5} />
        <line x1={20} y1={outerR - 2} x2={20} y2={pinY} stroke="#22c55e" strokeWidth={2.5} />
        <line x1={40} y1={outerR - 6} x2={40} y2={pinY} stroke="#38bdf8" strokeWidth={2.5} />
        <circle r={outerR} fill="#0f172a" stroke={isPowered ? pxColor : '#475569'} strokeWidth={2.5} />
        <circle r={outerR - 18} className="fill-slate-50 dark:fill-slate-950 stroke-slate-700" strokeWidth={1.5} />
        {Array.from({ length: count }, (_, idx) => {
          const ang = (idx / count) * Math.PI * 2 - Math.PI / 2;
          const cx = Math.cos(ang) * ledR;
          const cy = Math.sin(ang) * ledR;
          return (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={count === 24 ? 3.5 : 4.2}
              fill={isPowered ? pxColor : '#334155'}
              stroke="#e2e8f0"
              strokeWidth={0.7}
            />
          );
        })}
        <text x={0} y={4} textAnchor="middle" fontSize={8} fontWeight={700} className="fill-slate-500 font-mono select-none">
          {count}px
        </text>
      </g>
    );
  }

  // Generic DIP IC Package Renderer
  if (DIP_IC_TYPES.has(type) && def) {
    const halfH = def.height / 2;
    const isActive = isSimulating && (simResult?.status === 'on' || simResult?.status === 'high' || simResult?.status === 'ok' || simResult?.logicOutput);
    const leftPins = def.pins.filter((p) => p.x < 0);
    const rightPins = def.pins.filter((p) => p.x > 0);
    return (
      <g>
        {def.pins.map((p) => (
          <line
            key={p.id}
            x1={p.x}
            y1={p.y}
            x2={p.x < 0 ? -44 : 44}
            y2={p.y}
            stroke="#94a3b8"
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        ))}
        <rect
          x={-44}
          y={-halfH + 4}
          width={88}
          height={def.height - 8}
          rx={5}
          fill="#0f172a"
          stroke={isActive ? '#10b981' : '#475569'}
          strokeWidth={2}
        />
        <path d={`M -10 ${-halfH + 4} A 10 10 0 0 0 10 ${-halfH + 4}`} fill="#334155" />
        {leftPins.map((p) => (
          <text key={`lbl-${p.id}`} x={-39} y={p.y + 3} fontSize={7} fontWeight={600} fill="#cbd5e1" className="select-none font-mono">
            {p.label}
          </text>
        ))}
        {rightPins.map((p) => (
          <text key={`lbl-${p.id}`} x={39} y={p.y + 3} textAnchor="end" fontSize={7} fontWeight={600} fill="#cbd5e1" className="select-none font-mono">
            {p.label}
          </text>
        ))}
        <g transform={`rotate(${-rotation})`}>
          <text x={0} y={3} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={isActive ? '#6ee7b7' : '#38bdf8'} className="select-none font-mono">
            {def.shortName}
          </text>
        </g>
      </g>
    );
  }

  switch (type) {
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
    case 'ambient_light_sensor':
      return (
        <g>
          {type === 'photodiode' ? (
            <>
              <line x1={-60} y1={0} x2={-24} y2={0} stroke="#94a3b8" strokeWidth={3} />
              <line x1={24} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} />
              <rect x={-24} y={-16} width={48} height={32} rx={10} fill="#1e293b" stroke="#38bdf8" strokeWidth={2} />
              <path d="M -8 -8 L 6 0 L -8 8 Z" fill="#38bdf8" />
              <line x1={8} y1={-8} x2={8} y2={8} stroke="#e2e8f0" strokeWidth={2.5} />
              <text x={0} y={-22} textAnchor="middle" fontSize={8.5} fontWeight={700} className="fill-slate-600 dark:fill-slate-300 font-mono select-none">
                {properties.lightLevel ?? 50}%
              </text>
            </>
          ) : (
            <>
              <line x1={-20} y1={16} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={3} />
              <line x1={20} y1={16} x2={20} y2={40} stroke="#94a3b8" strokeWidth={3} />
              <circle cx={0} cy={-4} r={24} fill="#fef3c7" stroke="#d97706" strokeWidth={2} />
              <circle cx={0} cy={-4} r={11} fill="#334155" />
              <text x={0} y={-1} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#fde047" className="font-mono select-none">
                {properties.lightLevel ?? 50}%
              </text>
            </>
          )}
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

    case 'ir_sensor':
      return (
        <g>
          <line x1={-20} y1={18} x2={-20} y2={40} stroke="#22c55e" strokeWidth={3} />
          <line x1={0} y1={18} x2={0} y2={40} stroke="#334155" strokeWidth={3} />
          <line x1={20} y1={18} x2={20} y2={40} stroke="#ef4444" strokeWidth={3} />
          <rect x={-26} y={-24} width={52} height={44} rx={8} fill="#0f172a" stroke="#f43f5e" strokeWidth={2} />
          <circle cx={0} cy={-2} r={13} fill="#1e293b" stroke="#fb7185" strokeWidth={1.5} />
          <text x={0} y={1} textAnchor="middle" fontSize={8} fontWeight={700} fill="#fda4af" className="font-mono select-none">IR</text>
        </g>
      );

    case 'ultrasonic_3pin':
      return (
        <g>
          <line x1={-20} y1={24} x2={-20} y2={40} stroke="#334155" strokeWidth={3} />
          <line x1={0} y1={24} x2={0} y2={40} stroke="#ef4444" strokeWidth={3} />
          <line x1={20} y1={24} x2={20} y2={40} stroke="#f59e0b" strokeWidth={3} />
          <rect x={-52} y={-30} width={104} height={58} rx={6} fill="#0f766e" stroke="#2dd4bf" strokeWidth={2} />
          <circle cx={-26} cy={-2} r={18} fill="#e2e8f0" stroke="#64748b" strokeWidth={2} />
          <circle cx={-26} cy={-2} r={10} fill="#334155" />
          <circle cx={26} cy={-2} r={18} fill="#e2e8f0" stroke="#64748b" strokeWidth={2} />
          <circle cx={26} cy={-2} r={10} fill="#334155" />
          <text x={0} y={22} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#ccfbf1" className="font-mono select-none">
            {properties.distanceCm ?? 100}cm
          </text>
        </g>
      );

    case 'pir_sensor': {
      const motion = Boolean(properties.motionDetected);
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
          <rect x={-42} y={-34} width={84} height={60} rx={8} fill="#15803d" stroke={motion ? '#fbbf24' : '#4ade80'} strokeWidth={2.5} />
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

    case 'gas_sensor':
      return (
        <g>
          <line x1={-20} y1={22} x2={-20} y2={40} stroke="#ef4444" strokeWidth={3} />
          <line x1={0} y1={22} x2={0} y2={40} stroke="#334155" strokeWidth={3} />
          <line x1={20} y1={22} x2={20} y2={40} stroke="#f59e0b" strokeWidth={3} />
          <circle cx={0} cy={-6} r={32} fill="#cbd5e1" stroke="#475569" strokeWidth={2.5} />
          <circle cx={0} cy={-6} r={22} fill="#475569" stroke="#e2e8f0" strokeWidth={1.5} strokeDasharray="3 2" />
          <text x={0} y={-8} textAnchor="middle" fontSize={8} fontWeight={700} fill="#f8fafc" className="font-mono select-none">MQ-2</text>
          <text x={0} y={4} textAnchor="middle" fontSize={8} fontWeight={700} fill="#fde047" className="font-mono select-none">
            {properties.gasLevel ?? 15}%
          </text>
        </g>
      );

    case 'keypad_4x4': {
      const keys = ['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D'];
      return (
        <g>
          {def?.pins.map((p) => (
            <line key={p.id} x1={p.x} y1={58} x2={p.x} y2={p.y} stroke="#94a3b8" strokeWidth={2.5} />
          ))}
          <rect x={-66} y={-76} width={132} height={136} rx={8} fill="#1e293b" stroke="#475569" strokeWidth={2} />
          {keys.map((k, idx) => {
            const col = idx % 4;
            const row = Math.floor(idx / 4);
            const kx = -45 + col * 30;
            const ky = -54 + row * 30;
            const active = properties.activeKey === k;
            return (
              <g key={k}>
                <rect x={kx - 11} y={ky - 11} width={22} height={22} rx={4} fill={active ? '#0284c7' : col === 3 ? '#3b82f6' : '#334155'} stroke="#94a3b8" strokeWidth={1} />
                <text x={kx} y={ky + 4} textAnchor="middle" fontSize={10} fontWeight={700} fill="#f8fafc" className="font-mono select-none">{k}</text>
              </g>
            );
          })}
        </g>
      );
    }

    case 'dip_switch_dpst':
    case 'dip_switch_4':
    case 'dip_switch_6': {
      const count = type === 'dip_switch_dpst' ? 2 : type === 'dip_switch_4' ? 4 : 6;
      const w = count === 2 ? 72 : count === 4 ? 104 : 144;
      const states = properties.dipStates ?? Array.from({ length: count }, () => false);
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
          <rect x={-w / 2} y={-24} width={w} height={48} rx={4} fill="#dc2626" stroke="#7f1d1d" strokeWidth={2} />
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

    case 'vibration_motor':
      return (
        <g>
          <line x1={-20} y1={20} x2={-20} y2={40} stroke="#ef4444" strokeWidth={3} />
          <line x1={20} y1={20} x2={20} y2={40} stroke="#334155" strokeWidth={3} />
          <circle cx={0} cy={-4} r={26} fill="#cbd5e1" stroke={isPowered ? '#f59e0b' : '#475569'} strokeWidth={2.5} />
          <circle cx={0} cy={-4} r={12} fill={isPowered ? '#fbbf24' : '#64748b'} />
          <text x={0} y={-1} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#0f172a" className="font-mono select-none">VIB</text>
        </g>
      );

    case 'motor_dc_encoder':
      return (
        <g>
          {def?.pins.map((p) => (
            <line key={p.id} x1={p.x} y1={34} x2={p.x} y2={p.y} stroke="#94a3b8" strokeWidth={2.5} />
          ))}
          <rect x={-48} y={-36} width={96} height={72} rx={10} fill="#1e293b" stroke={isPowered ? '#10b981' : '#64748b'} strokeWidth={2.5} />
          <circle cx={0} cy={-4} r={22} fill="#0f172a" stroke="#38bdf8" strokeWidth={2} />
          <text x={0} y={0} textAnchor="middle" fontSize={10} fontWeight={700} fill="#e2e8f0" className="font-mono select-none">M+ENC</text>
        </g>
      );

    case 'hobby_gearmotor':
      return (
        <g>
          <line x1={-60} y1={-20} x2={-44} y2={-20} stroke="#ef4444" strokeWidth={3} />
          <line x1={-60} y1={20} x2={-44} y2={20} stroke="#334155" strokeWidth={3} />
          <rect x={-44} y={-28} width={88} height={56} rx={6} fill="#eab308" stroke="#a16207" strokeWidth={2} />
          <rect x={-40} y={-18} width={28} height={36} rx={4} fill="#cbd5e1" stroke="#475569" strokeWidth={1.5} />
          <circle cx={22} cy={0} r={10} fill="#f8fafc" stroke="#475569" strokeWidth={2} />
          <text x={22} y={3} textAnchor="middle" fontSize={7} fontWeight={700} fill="#0f172a" className="font-mono select-none">G</text>
        </g>
      );

    case 'ir_remote':
      return (
        <g>
          <line x1={-20} y1={42} x2={-20} y2={60} stroke="#ef4444" strokeWidth={2.5} />
          <line x1={20} y1={42} x2={20} y2={60} stroke="#334155" strokeWidth={2.5} />
          <rect x={-34} y={-50} width={68} height={94} rx={10} fill="#0f172a" stroke="#475569" strokeWidth={2} />
          <circle cx={0} cy={-50} r={6} fill="#f43f5e" />
          <circle cx={-16} cy={-28} r={7} fill="#ef4444" />
          <circle cx={16} cy={-28} r={7} fill="#22c55e" />
          <circle cx={0} cy={-4} r={11} fill="#334155" stroke="#94a3b8" strokeWidth={1.5} />
          <text x={0} y={24} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#fda4af" className="font-mono select-none">
            #{properties.dataCode ?? 1}
          </text>
        </g>
      );

    case 'lcd_16x2_parallel':
      return (
        <g>
          {def?.pins.map((p) => (
            <line key={p.id} x1={p.x} y1={34} x2={p.x} y2={p.y} stroke="#94a3b8" strokeWidth={2} />
          ))}
          <rect x={-106} y={-44} width={212} height={82} rx={6} fill="#14532d" stroke="#166534" strokeWidth={2} />
          <rect x={-92} y={-30} width={184} height={52} rx={3} fill={isPowered ? '#bef264' : '#3f6212'} stroke="#1a2e05" strokeWidth={1.5} />
          <text x={-82} y={-8} fontSize={12} fontWeight={700} fill="#1a2e05" className="font-mono select-none">
            {isPowered ? (properties.displayText || 'LCD 16x2 READY') : ''}
          </text>
        </g>
      );

    case 'clock_display_7seg':
      return (
        <g>
          {def?.pins.map((p) => (
            <line key={p.id} x1={p.x} y1={22} x2={p.x} y2={40} stroke="#94a3b8" strokeWidth={2.5} />
          ))}
          <rect x={-70} y={-32} width={140} height={58} rx={6} fill="#0f172a" stroke="#475569" strokeWidth={2} />
          <text x={0} y={9} textAnchor="middle" fontSize={26} fontWeight={700} fill={isPowered ? '#ef4444' : '#450a0a'} className="font-mono select-none tracking-widest">
            {properties.displayText || '12:34'}
          </text>
        </g>
      );

    case 'battery_1v5':
      return (
        <g>
          <line x1={-60} y1={0} x2={-42} y2={0} stroke="#94a3b8" strokeWidth={3} />
          <line x1={42} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} />
          <rect x={42} y={-8} width={6} height={16} rx={1.5} fill="#cbd5e1" />
          <rect x={-42} y={-20} width={84} height={40} rx={5} fill="#1e293b" stroke="#64748b" strokeWidth={2} />
          <rect x={14} y={-19} width={27} height={38} rx={4} fill="#eab308" />
          <text x={-12} y={4} textAnchor="middle" fill="#f8fafc" fontSize={12} fontWeight={700} className="font-mono select-none">1.5V</text>
        </g>
      );

    case 'battery_coin_3v':
      return (
        <g>
          <line x1={-20} y1={20} x2={-20} y2={40} stroke="#ef4444" strokeWidth={2.5} />
          <line x1={20} y1={20} x2={20} y2={40} stroke="#334155" strokeWidth={2.5} />
          <circle cx={0} cy={-4} r={30} fill="#cbd5e1" stroke="#475569" strokeWidth={2.5} />
          <text x={0} y={-6} textAnchor="middle" fontSize={9} fontWeight={700} fill="#0f172a" className="font-mono select-none">CR2032</text>
          <text x={0} y={8} textAnchor="middle" fontSize={10} fontWeight={700} fill="#0369a1" className="font-mono select-none">3V +</text>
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

    case 'potato_battery':
      return (
        <g>
          <line x1={-20} y1={-40} x2={-20} y2={-16} stroke="#d97706" strokeWidth={3} />
          <line x1={20} y1={-40} x2={20} y2={-16} stroke="#94a3b8" strokeWidth={3} />
          <ellipse cx={0} cy={4} rx={38} ry={24} fill="#a16207" stroke="#713f12" strokeWidth={2} />
          <text x={0} y={8} textAnchor="middle" fontSize={9} fontWeight={700} fill="#fef3c7" className="font-mono select-none">0.9V</text>
        </g>
      );

    case 'lemon_battery':
      return (
        <g>
          <line x1={-20} y1={-40} x2={-20} y2={-16} stroke="#d97706" strokeWidth={3} />
          <line x1={20} y1={-40} x2={20} y2={-16} stroke="#94a3b8" strokeWidth={3} />
          <ellipse cx={0} cy={4} rx={36} ry={24} fill="#facc15" stroke="#a16207" strokeWidth={2} />
          <text x={0} y={8} textAnchor="middle" fontSize={9} fontWeight={700} fill="#422006" className="font-mono select-none">1.0V</text>
        </g>
      );

    case 'graphite':
      return (
        <g>
          <line x1={-60} y1={0} x2={-44} y2={0} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={44} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={2.5} />
          <rect x={-44} y={-6} width={88} height={12} rx={3} fill="#334155" stroke="#0f172a" strokeWidth={1.5} />
        </g>
      );

    case 'pencil':
      return (
        <g>
          <line x1={-60} y1={0} x2={-44} y2={0} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={44} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={2.5} />
          <rect x={-44} y={-8} width={12} height={16} rx={2} fill="#f472b6" />
          <rect x={-32} y={-8} width={62} height={16} fill="#facc15" stroke="#a16207" strokeWidth={1.2} />
          <polygon points="30,-8 46,0 30,8" fill="#fde68a" stroke="#a16207" strokeWidth={1} />
        </g>
      );

    case 'eraser':
      return (
        <g>
          <line x1={-60} y1={0} x2={-38} y2={0} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={38} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={2.5} />
          <rect x={-38} y={-16} width={76} height={32} rx={4} fill="#fbcfe8" stroke="#be185d" strokeWidth={2} />
          <rect x={-38} y={-16} width={28} height={32} rx={3} fill="#93c5fd" stroke="#1d4ed8" strokeWidth={1.5} />
        </g>
      );

    case 'paperclip':
      return (
        <g>
          <line x1={-60} y1={0} x2={-42} y2={0} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={42} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={2.5} />
          <path d="M -36 0 L 28 0 A 10 10 0 1 0 28 -14 L -26 -14 A 6 6 0 1 0 -26 10 L 20 10" fill="none" stroke="#94a3b8" strokeWidth={4} strokeLinecap="round" />
        </g>
      );

    case 'banana':
      return (
        <g>
          <line x1={-60} y1={0} x2={-40} y2={0} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={40} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={2.5} />
          <path d="M -42 -2 Q 0 32 42 -2 Q 0 10 -42 -2 Z" fill="#facc15" stroke="#a16207" strokeWidth={2} />
        </g>
      );

    case 'breadboard_small':
      return renderBreadboard(BREADBOARD_SMALL_COLS, 'Breadboard Small');
    case 'breadboard_large':
      return renderBreadboard(BREADBOARD_LARGE_COLS, 'Breadboard Large');

    case 'microbit':
    case 'microbit_breakout': {
      const isBrk = type === 'microbit_breakout';
      return (
        <g>
          {def?.pins.map((p) => (
            <line key={p.id} x1={p.x < 0 ? -62 : p.x > 0 && isBrk ? 62 : p.x} y1={isBrk ? p.y : 38} x2={p.x} y2={p.y} stroke="#eab308" strokeWidth={2.5} />
          ))}
          <rect x={-62} y={-50} width={124} height={96} rx={10} fill="#0f172a" stroke="#10b981" strokeWidth={2.2} />
          {/* 5x5 LED matrix */}
          {Array.from({ length: 25 }, (_, idx) => {
            const c = idx % 5;
            const r = Math.floor(idx / 5);
            return <circle key={idx} cx={-24 + c * 12} cy={-26 + r * 12} r={2.4} fill={isPowered && (idx % 2 === 0) ? '#ef4444' : '#334155'} />;
          })}
          <circle cx={-46} cy={-4} r={7} fill="#334155" stroke="#94a3b8" strokeWidth={1.2} />
          <circle cx={46} cy={-4} r={7} fill="#334155" stroke="#94a3b8" strokeWidth={1.2} />
          <text x={0} y={40} textAnchor="middle" fontSize={8} fontWeight={700} fill="#fde047" className="font-mono select-none">
            {isBrk ? 'micro:bit + BRK' : 'micro:bit'}
          </text>
        </g>
      );
    }

    case 'arduino_uno':
      return (
        <g>
          {def?.pins.map((p) => (
            <line key={p.id} x1={p.x < 0 ? -82 : 82} y1={p.y} x2={p.x} y2={p.y} stroke="#94a3b8" strokeWidth={2.5} />
          ))}
          <rect x={-82} y={-80} width={164} height={160} rx={8} fill="#0e7490" stroke="#22d3ee" strokeWidth={2} />
          <rect x={-26} y={-88} width={52} height={22} rx={3} fill="#cbd5e1" stroke="#475569" strokeWidth={1.5} />
          <rect x={-22} y={-10} width={44} height={68} rx={3} fill="#0f172a" stroke="#475569" strokeWidth={1.5} />
          <text x={0} y={-42} textAnchor="middle" fontSize={10} fontWeight={700} fill="#ecfeff" className="font-mono select-none">ARDUINO</text>
          <text x={0} y={-28} textAnchor="middle" fontSize={9} fontWeight={700} fill="#67e8f9" className="font-mono select-none">UNO R3</text>
          {def?.pins.map((p) => (
            <text
              key={`ul-${p.id}`}
              x={p.x < 0 ? -74 : 74}
              y={p.y + 3}
              textAnchor={p.x < 0 ? 'start' : 'end'}
              fontSize={7.5}
              fontWeight={700}
              fill="#f0f9ff"
              className="font-mono select-none"
            >
              {p.label}
            </text>
          ))}
        </g>
      );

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

    case 'function_generator':
      return (
        <g>
          <line x1={-20} y1={32} x2={-20} y2={60} stroke="#ef4444" strokeWidth={3} />
          <line x1={20} y1={32} x2={20} y2={60} stroke="#334155" strokeWidth={3} />
          <rect x={-60} y={-38} width={120} height={72} rx={7} fill="#1e293b" stroke="#64748b" strokeWidth={2} />
          <rect x={-48} y={-26} width={96} height={32} rx={4} fill="#0f172a" />
          <path d="M -38 -10 Q -26 -24 -14 -10 T 10 -10 T 34 -10" fill="none" stroke="#38bdf8" strokeWidth={2} />
          <text x={0} y={22} textAnchor="middle" fontSize={8} fontWeight={700} fill="#bae6fd" className="font-mono select-none">
            {properties.frequency ?? 1000}Hz · {properties.voltage ?? 5}V
          </text>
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

    case 'nmos_small':
    case 'pmos_small':
    case 'mosfet_p':
    case 'tip120': {
      const title =
        type === 'nmos_small'
          ? '2N7000'
          : type === 'pmos_small'
            ? 'BS250'
            : type === 'mosfet_p'
              ? 'IRF9540'
              : 'TIP120';
      return (
        <g>
          {def?.pins.map((p) => (
            <line key={p.id} x1={p.x} y1={18} x2={p.x} y2={p.y} stroke="#94a3b8" strokeWidth={3} />
          ))}
          <rect x={-32} y={-30} width={64} height={20} rx={3} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.5} />
          <circle cx={0} cy={-20} r={5} fill="#475569" />
          <rect x={-34} y={-12} width={68} height={32} rx={4} fill="#0f172a" stroke={isPowered ? '#10b981' : '#64748b'} strokeWidth={2} />
          <text x={0} y={4} textAnchor="middle" fontSize={9} fontWeight={700} fill="#f8fafc" className="font-mono select-none">{title}</text>
        </g>
      );
    }

    case 'relay_dpdt': {
      const energized = isSimulating && Boolean(simResult?.coilEnergized);
      return (
        <g>
          {def?.pins.map((p) => (
            <line key={p.id} x1={p.x < 0 ? -44 : 44} y1={p.y} x2={p.x} y2={p.y} stroke="#94a3b8" strokeWidth={2.5} />
          ))}
          <rect x={-44} y={-52} width={88} height={122} rx={7} fill="#0c4a6e" stroke={energized ? '#34d399' : '#38bdf8'} strokeWidth={2.2} />
          <rect x={-30} y={-22} width={22} height={44} rx={3} fill="#1e293b" stroke={energized ? '#fde047' : '#94a3b8'} strokeWidth={1.5} />
          <text x={0} y={-36} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#e0f2fe" className="font-mono select-none">DPDT</text>
          <text x={14} y={6} textAnchor="middle" fontSize={8} fontWeight={700} fill={energized ? '#6ee7b7' : '#cbd5e1'} className="font-mono select-none">
            {energized ? 'ON' : 'OFF'}
          </text>
        </g>
      );
    }

    case 'reg_3v3':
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

    case 'header_8pin':
      return (
        <g>
          {def?.pins.map((p) => (
            <g key={p.id}>
              <line x1={p.x} y1={2} x2={p.x} y2={p.y} stroke="#eab308" strokeWidth={2.5} />
              <circle cx={p.x} cy={-4} r={3} fill="#fde047" />
            </g>
          ))}
          <rect x={-90} y={-14} width={160} height={20} rx={3} fill="#0f172a" stroke="#475569" strokeWidth={1.8} />
        </g>
      );

    case 'usb_a':
      return (
        <g>
          {def?.pins.map((p) => (
            <line key={p.id} x1={p.x} y1={22} x2={p.x} y2={40} stroke="#94a3b8" strokeWidth={2.5} />
          ))}
          <rect x={-42} y={-30} width={84} height={54} rx={5} fill="#cbd5e1" stroke="#475569" strokeWidth={2} />
          <rect x={-30} y={-18} width={60} height={20} rx={2} fill="#0284c7" />
          <text x={0} y={14} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#0f172a" className="font-mono select-none">USB 5V</text>
        </g>
      );

    default:
      if (isCsvComponentType(type) && def) {
        const csvCat = getCsvCategoryOf(type);
        const w = def.width;
        const h = def.height;
        const isPowerRail = def.name.trim().toLowerCase() === 'công suất' || def.name.trim().toLowerCase() === 'power';
        const isGnd = def.name.trim().toLowerCase() === 'gnd';
        if (isPowerRail) {
          return (
            <g>
              <line x1={0} y1={-6} x2={0} y2={20} stroke="#ef4444" strokeWidth={3} />
              <line x1={-16} y1={-6} x2={16} y2={-6} stroke="#ef4444" strokeWidth={3.5} strokeLinecap="round" />
              <text x={0} y={-14} textAnchor="middle" fontSize={10} fontWeight={700} className="fill-red-600 dark:fill-red-400 font-mono select-none">
                +{properties.voltage ?? 5}V
              </text>
            </g>
          );
        }
        if (isGnd) {
          return (
            <g>
              <line x1={0} y1={-20} x2={0} y2={2} stroke="#334155" className="dark:stroke-slate-300" strokeWidth={3} />
              <line x1={-16} y1={2} x2={16} y2={2} stroke="#334155" className="dark:stroke-slate-300" strokeWidth={3} strokeLinecap="round" />
              <line x1={-10} y1={9} x2={10} y2={9} stroke="#334155" className="dark:stroke-slate-300" strokeWidth={2.5} strokeLinecap="round" />
              <line x1={-4} y1={16} x2={4} y2={16} stroke="#334155" className="dark:stroke-slate-300" strokeWidth={2} strokeLinecap="round" />
            </g>
          );
        }
        const palette: Record<string, { fill: string; stroke: string; accent: string }> = {
          csv_mcu: { fill: '#0e7490', stroke: '#22d3ee', accent: '#cffafe' },
          csv_displays: { fill: '#0f172a', stroke: '#38bdf8', accent: '#7dd3fc' },
          csv_sensors: { fill: '#1e3a8a', stroke: '#60a5fa', accent: '#dbeafe' },
          csv_controls: { fill: '#334155', stroke: '#94a3b8', accent: '#f1f5f9' },
          csv_drivers: { fill: '#7c2d12', stroke: '#fb923c', accent: '#ffedd5' },
          csv_comm: { fill: '#4c1d95', stroke: '#a78bfa', accent: '#ede9fe' },
          csv_audio: { fill: '#1e293b', stroke: '#f472b6', accent: '#fce7f3' },
          csv_power: { fill: '#991b1b', stroke: '#f87171', accent: '#fee2e2' },
          csv_ic: { fill: '#0f172a', stroke: '#64748b', accent: '#cbd5e1' },
          csv_misc: { fill: '#134e4a', stroke: '#2dd4bf', accent: '#ccfbf1' },
        };
        const pal = palette[csvCat ?? 'csv_misc'] ?? palette.csv_misc;
        const bodyW = Math.max(56, w - 20);
        const bodyH = Math.max(40, h - 18);
        return (
          <g>
            {def.pins.map((p) => {
              const bx = Math.abs(p.dirX) > 0 ? Math.sign(p.x) * (bodyW / 2) : p.x;
              const by = Math.abs(p.dirY) > 0 ? Math.sign(p.y) * (bodyH / 2) : p.y;
              return (
                <line key={p.id} x1={bx} y1={by} x2={p.x} y2={p.y} stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" />
              );
            })}
            <rect
              x={-bodyW / 2}
              y={-bodyH / 2}
              width={bodyW}
              height={bodyH}
              rx={7}
              fill={pal.fill}
              stroke={isPowered ? '#34d399' : pal.stroke}
              strokeWidth={2}
            />
            {csvCat === 'csv_displays' && (
              <rect
                x={-bodyW / 2 + 8}
                y={-bodyH / 2 + 8}
                width={bodyW - 16}
                height={bodyH - 22}
                rx={3}
                fill={isPowered ? '#0ea5e9' : '#020617'}
                fillOpacity={isPowered ? 0.35 : 0.9}
                stroke="#334155"
                strokeWidth={1}
              />
            )}
            <circle cx={bodyW / 2 - 9} cy={-bodyH / 2 + 9} r={2.5} fill={isPowered ? '#4ade80' : '#475569'} />
            <g transform={`rotate(${-rotation})`}>
              <text
                x={0}
                y={csvCat === 'csv_displays' ? bodyH / 2 - 12 : 3}
                textAnchor="middle"
                fontSize={def.shortName.length > 13 ? 7.2 : 8.5}
                fontWeight={700}
                fill={pal.accent}
                className="font-mono select-none"
              >
                {def.shortName}
              </text>
            </g>
          </g>
        );
      }
      return null;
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
  if (type.startsWith('neopixel_ring_')) {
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
  if (type.startsWith('neopixel_strip_') || type === 'neopixel') {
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
  if (DIP_IC_TYPES.has(type)) {
    return (
      <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
        <rect x={9} y={5} width={18} height={26} rx={3} fill="#0f172a" stroke="#38bdf8" strokeWidth={1.5} />
        <line x1={4} y1={11} x2={9} y2={11} stroke="#94a3b8" strokeWidth={2} />
        <line x1={4} y1={18} x2={9} y2={18} stroke="#94a3b8" strokeWidth={2} />
        <line x1={4} y1={25} x2={9} y2={25} stroke="#94a3b8" strokeWidth={2} />
        <line x1={27} y1={11} x2={32} y2={11} stroke="#94a3b8" strokeWidth={2} />
        <line x1={27} y1={18} x2={32} y2={18} stroke="#94a3b8" strokeWidth={2} />
        <line x1={27} y1={25} x2={32} y2={25} stroke="#94a3b8" strokeWidth={2} />
        <text x={18} y={20} textAnchor="middle" fill="#7dd3fc" fontSize={6.5} fontWeight={700}>IC</text>
      </svg>
    );
  }
  const colorMap: Partial<Record<ComponentType, { bg: string; fg: string; lbl: string }>> = {
    capacitor_nonpol: { bg: '#f59e0b', fg: '#451a03', lbl: 'C' },
    slideswitch: { bg: '#475569', fg: '#fff', lbl: 'SW' },
    photodiode: { bg: '#1e293b', fg: '#38bdf8', lbl: 'PD' },
    ambient_light_sensor: { bg: '#fef3c7', fg: '#b45309', lbl: 'ALS' },
    flex_sensor: { bg: '#f59e0b', fg: '#fff', lbl: 'FLX' },
    force_sensor: { bg: '#7c2d12', fg: '#fff', lbl: 'FSR' },
    ir_sensor: { bg: '#0f172a', fg: '#fb7185', lbl: 'IR' },
    ultrasonic_3pin: { bg: '#0f766e', fg: '#ccfbf1', lbl: 'US3' },
    pir_sensor: { bg: '#15803d', fg: '#fff', lbl: 'PIR' },
    soil_moisture_sensor: { bg: '#0284c7', fg: '#fff', lbl: 'SOIL' },
    tilt_sensor: { bg: '#334155', fg: '#fff', lbl: 'TLT' },
    tmp36: { bg: '#1e293b', fg: '#fbbf24', lbl: 'TMP' },
    gas_sensor: { bg: '#475569', fg: '#fde047', lbl: 'MQ2' },
    keypad_4x4: { bg: '#1e293b', fg: '#38bdf8', lbl: '4x4' },
    dip_switch_dpst: { bg: '#dc2626', fg: '#fff', lbl: 'D2' },
    dip_switch_4: { bg: '#dc2626', fg: '#fff', lbl: 'D4' },
    dip_switch_6: { bg: '#dc2626', fg: '#fff', lbl: 'D6' },
    light_bulb: { bg: '#fef08a', fg: '#a16207', lbl: 'B' },
    vibration_motor: { bg: '#cbd5e1', fg: '#0f172a', lbl: 'VIB' },
    motor_dc_encoder: { bg: '#1e293b', fg: '#6ee7b7', lbl: 'ENC' },
    hobby_gearmotor: { bg: '#eab308', fg: '#422006', lbl: 'GR' },
    ir_remote: { bg: '#0f172a', fg: '#fda4af', lbl: 'RC' },
    lcd_16x2_parallel: { bg: '#14532d', fg: '#bef264', lbl: 'LCD' },
    clock_display_7seg: { bg: '#0f172a', fg: '#ef4444', lbl: '12:3' },
    battery_1v5: { bg: '#eab308', fg: '#0f172a', lbl: '1.5V' },
    battery_coin_3v: { bg: '#cbd5e1', fg: '#0369a1', lbl: '3V' },
    solar_cell: { bg: '#1e3a8a', fg: '#fde047', lbl: 'SOL' },
    potato_battery: { bg: '#a16207', fg: '#fef3c7', lbl: 'POT' },
    lemon_battery: { bg: '#facc15', fg: '#422006', lbl: 'LEM' },
    graphite: { bg: '#334155', fg: '#e2e8f0', lbl: 'C' },
    pencil: { bg: '#facc15', fg: '#422006', lbl: 'PEN' },
    eraser: { bg: '#fbcfe8', fg: '#9d174d', lbl: 'ERS' },
    paperclip: { bg: '#cbd5e1', fg: '#0f172a', lbl: 'CLP' },
    banana: { bg: '#fde047', fg: '#713f12', lbl: 'BAN' },
    breadboard_small: { bg: '#e2e8f0', fg: '#334155', lbl: 'BB-' },
    breadboard_large: { bg: '#e2e8f0', fg: '#334155', lbl: 'BB+' },
    microbit: { bg: '#0f172a', fg: '#10b981', lbl: 'µBit' },
    microbit_breakout: { bg: '#0f172a', fg: '#eab308', lbl: 'µB+' },
    arduino_uno: { bg: '#0e7490', fg: '#ecfeff', lbl: 'UNO' },
    power_supply: { bg: '#0f172a', fg: '#22c55e', lbl: 'PSU' },
    function_generator: { bg: '#1e293b', fg: '#38bdf8', lbl: 'FG' },
    oscilloscope: { bg: '#020617', fg: '#4ade80', lbl: 'OSC' },
    nmos_small: { bg: '#0f172a', fg: '#6ee7b7', lbl: 'nM' },
    pmos_small: { bg: '#0f172a', fg: '#a78bfa', lbl: 'pM' },
    mosfet_p: { bg: '#0f172a', fg: '#c4b5fd', lbl: 'P-M' },
    tip120: { bg: '#0f172a', fg: '#fbbf24', lbl: 'TIP' },
    relay_dpdt: { bg: '#0c4a6e', fg: '#e0f2fe', lbl: 'RY2' },
    reg_3v3: { bg: '#0f172a', fg: '#7dd3fc', lbl: '3.3V' },
    header_8pin: { bg: '#0f172a', fg: '#fde047', lbl: 'H8' },
    usb_a: { bg: '#cbd5e1', fg: '#0284c7', lbl: 'USB' },
  };
  const info = colorMap[type];
  if (!info) {
    if (isCsvComponentType(type)) {
      const csvCat = getCsvCategoryOf(type);
      const colors: Record<string, { bg: string; fg: string; lbl: string }> = {
        csv_mcu: { bg: '#0e7490', fg: '#ecfeff', lbl: 'MCU' },
        csv_displays: { bg: '#0f172a', fg: '#38bdf8', lbl: 'DSP' },
        csv_sensors: { bg: '#1e3a8a', fg: '#bfdbfe', lbl: 'SNS' },
        csv_controls: { bg: '#334155', fg: '#f1f5f9', lbl: 'CTL' },
        csv_drivers: { bg: '#7c2d12', fg: '#fdba74', lbl: 'DRV' },
        csv_comm: { bg: '#4c1d95', fg: '#ddd6fe', lbl: 'RF' },
        csv_audio: { bg: '#1e293b', fg: '#f472b6', lbl: 'AUD' },
        csv_power: { bg: '#991b1b', fg: '#fecaca', lbl: 'PWR' },
        csv_ic: { bg: '#0f172a', fg: '#cbd5e1', lbl: 'IC' },
        csv_misc: { bg: '#134e4a', fg: '#99f6e4', lbl: 'MOD' },
      };
      const ci = colors[csvCat ?? 'csv_misc'] ?? colors.csv_misc;
      return (
        <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
          <rect x={4} y={7} width={28} height={22} rx={5} fill={ci.bg} stroke="#64748b" strokeWidth={1.2} />
          <text x={18} y={21} textAnchor="middle" fill={ci.fg} fontSize={7.5} fontWeight={700} fontFamily="monospace">
            {ci.lbl}
          </text>
        </svg>
      );
    }
    return null;
  }
  return (
    <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
      <rect x={4} y={7} width={28} height={22} rx={5} fill={info.bg} stroke="#64748b" strokeWidth={1.2} />
      <text x={18} y={21} textAnchor="middle" fill={info.fg} fontSize={7.5} fontWeight={700} fontFamily="monospace">
        {info.lbl}
      </text>
    </svg>
  );
};

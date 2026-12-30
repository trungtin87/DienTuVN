import React from 'react';
import {
  BREADBOARD_COLS,
  formatCapacitance,
  formatResistance,
  formatVoltage,
  getLdrResistance,
  getResistorColorBands,
  LED_COLOR_MAP,
} from '../../engine/componentMeta';
import { SMD_SUPPORTED_TYPES } from '../../engine/physics';
import {
  getComponentPinMode,
  getFullPinoutSpec,
  resolvePinRole,
} from '../../engine/pinoutCatalog';
import type {
  CircuitComponent,
  ComponentSimulationResult,
  McuDigitalPin,
  McuRuntimeState,
} from '../../engine/types';
import { ExtraPartSymbol } from './ExtraPartSymbol';
import { SmdPartSymbol } from './SmdPartSymbol';

interface PartSymbolProps {
  component: CircuitComponent;
  simResult?: ComponentSimulationResult;
  mcuState?: McuRuntimeState;
  isSimulating: boolean;
  onToggleSwitch?: (id: string) => void;
  onPushDown?: (id: string) => void;
  onPushUp?: (id: string) => void;
}

export const PartSymbol: React.FC<PartSymbolProps> = ({
  component,
  simResult,
  mcuState,
  isSimulating,
  onToggleSwitch,
  onPushDown,
  onPushUp,
}) => {
  const { type, properties } = component;
  const isBurned = Boolean(properties.burned || simResult?.thermalState === 'burned');
  const isOverheated = isSimulating && !isBurned && simResult?.thermalState === 'overheated';

  const renderSmokeOverlay = () => {
    if (!isBurned && !isOverheated) return null;
    return (
      <g className="pointer-events-none">
        <circle cx={-10} cy={-24} r={isBurned ? 12 : 8} fill={isBurned ? '#1e293b' : '#dc2626'} opacity={0.55} className="led-smoke" />
        <circle cx={8} cy={-30} r={isBurned ? 14 : 9} fill={isBurned ? '#475569' : '#f97316'} opacity={0.5} className="led-smoke" style={{ animationDelay: '0.35s' }} />
        <circle cx={0} cy={-16} r={11} fill="#dc2626" stroke="#ffffff" strokeWidth={1.6} />
        <text x={0} y={-11.5} textAnchor="middle" fill="#ffffff" fontSize={13} fontWeight={700} className="select-none">
          {isBurned ? '✕' : '!'}
        </text>
      </g>
    );
  };

  if (properties.mountStyle === 'smd' && SMD_SUPPORTED_TYPES.has(type)) {
    return (
      <g>
        <SmdPartSymbol component={component} simResult={simResult} isSimulating={isSimulating} />
        {renderSmokeOverlay()}
      </g>
    );
  }

  switch (type) {
    case 'battery_9v': {
      const voltage = properties.voltage ?? 9;
      return (
        <g>
          <line x1={-20} y1={-60} x2={-20} y2={-42} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <line x1={20} y1={-60} x2={20} y2={-42} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <rect x={-26} y={-46} width={12} height={8} rx={2} fill="#cbd5e1" stroke="#475569" strokeWidth={1.5} />
          <rect x={14} y={-46} width={12} height={8} rx={2} fill="#94a3b8" stroke="#475569" strokeWidth={1.5} />
          <rect
            x={-36}
            y={-38}
            width={72}
            height={88}
            rx={6}
            className="fill-slate-800 stroke-slate-600 dark:stroke-slate-500"
            strokeWidth={2}
          />
          <rect x={-35} y={-37} width={70} height={24} rx={5} fill={properties.customColor || '#d97706'} />
          <rect x={-35} y={-20} width={70} height={8} fill={properties.customColor || '#d97706'} />
          <text x={-20} y={-20} textAnchor="middle" fill="#fff" fontSize={14} fontWeight={700} className="select-none font-mono">+</text>
          <text x={20} y={-20} textAnchor="middle" fill="#fff" fontSize={16} fontWeight={700} className="select-none font-mono">-</text>
          <g transform={`translate(0, 16) rotate(${-component.rotation})`}>
            <text x={0} y={4} textAnchor="middle" fill="#f8fafc" fontSize={16} fontWeight={600} className="select-none font-mono">
              {voltage}V
            </text>
            <text x={0} y={19} textAnchor="middle" fill="#94a3b8" fontSize={9.5} className="select-none">
              Pin 9V
            </text>
          </g>
          {isSimulating && simResult?.status === 'short_circuit' && (
            <g transform="translate(0, -10)">
              <circle r={12} fill="#dc2626" />
              <text y={4} textAnchor="middle" fill="#fff" fontSize={14} fontWeight={700}>!</text>
            </g>
          )}
        </g>
      );
    }

    case 'battery_aa': {
      const voltage = properties.voltage ?? 5;
      return (
        <g>
          <line x1={-60} y1={0} x2={-44} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <line x1={44} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <rect x={42} y={-10} width={8} height={20} rx={2} fill="#cbd5e1" stroke="#475569" strokeWidth={1.5} />
          <rect
            x={-44}
            y={-24}
            width={86}
            height={48}
            rx={6}
            className="fill-slate-800 stroke-slate-600 dark:stroke-slate-500"
            strokeWidth={2}
          />
          <rect x={18} y={-23} width={23} height={46} rx={5} fill={properties.customColor || '#0284c7'} />
          <rect x={16} y={-23} width={8} height={46} fill={properties.customColor || '#0284c7'} />
          <text x={30} y={5} textAnchor="middle" fill="#fff" fontSize={14} fontWeight={700} className="select-none font-mono">+</text>
          <text x={-32} y={5} textAnchor="middle" fill="#cbd5e1" fontSize={16} fontWeight={700} className="select-none font-mono">-</text>
          <g transform={`translate(-8, 0) rotate(${-component.rotation})`}>
            <text x={0} y={5} textAnchor="middle" fill="#f8fafc" fontSize={14} fontWeight={600} className="select-none font-mono">
              {voltage}V
            </text>
          </g>
        </g>
      );
    }

    case 'resistor': {
      const resistance = properties.resistance ?? 330;
      const [b1, b2, b3, b4] = getResistorColorBands(resistance);
      return (
        <g>
          <line x1={-60} y1={0} x2={-34} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <line x1={34} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <rect
            x={-34}
            y={-14}
            width={68}
            height={28}
            rx={10}
            fill={properties.customColor || undefined}
            className={
              properties.customColor
                ? 'stroke-[#524633]'
                : 'fill-[#e7d3ad] dark:fill-[#d6c096] stroke-[#927a52]'
            }
            strokeWidth={1.75}
          />
          <rect x={-22} y={-13} width={6} height={26} fill={b1} />
          <rect x={-10} y={-13} width={6} height={26} fill={b2} />
          <rect x={2} y={-13} width={6} height={26} fill={b3} />
          <rect x={16} y={-13} width={5} height={26} fill={b4} />
          <g transform={`translate(0, -24) rotate(${-component.rotation})`}>
            <text
              x={0}
              y={3}
              textAnchor="middle"
              style={{ paintOrder: 'stroke' }}
              className="fill-slate-700 stroke-slate-50 stroke-[3px] dark:fill-slate-200 dark:stroke-slate-950 select-none font-mono"
              fontSize={11}
              fontWeight={600}
            >
              {formatResistance(resistance)}
            </text>
          </g>
        </g>
      );
    }

    case 'ldr': {
      const light = Math.min(
        100,
        Math.max(
          0,
          Math.round(
            isSimulating && simResult?.effectiveLight !== undefined
              ? simResult.effectiveLight
              : properties.lightLevel ?? 50
          )
        )
      );
      const rEff = getLdrResistance(light);
      const glowOpacity = 0.08 + (light / 100) * 0.55;
      return (
        <g>
          <line x1={-60} y1={0} x2={-26} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <line x1={26} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          {/* Ambient sun glow */}
          <circle cx={0} cy={0} r={26} fill="#facc15" opacity={glowOpacity} />
          {/* LDR disc */}
          <circle
            cx={0}
            cy={0}
            r={22}
            className="fill-amber-100 dark:fill-amber-900/60 stroke-amber-600"
            strokeWidth={2}
          />
          {/* Cadmium sulfide zigzag trace */}
          <path
            d="M -14 -4 L -8 -10 L -2 10 L 4 -10 L 10 10 L 14 2"
            fill="none"
            stroke="#b45309"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Light arrows */}
          <g stroke="#d97706" strokeWidth={1.6} strokeLinecap="round" opacity={0.35 + (light / 100) * 0.65}>
            <line x1={-22} y1={-24} x2={-12} y2={-14} />
            <line x1={-12} y1={-26} x2={-2} y2={-16} />
          </g>
          <g transform={`translate(0, -48) rotate(${-component.rotation})`}>
            <text
              x={0}
              y={3}
              textAnchor="middle"
              style={{ paintOrder: 'stroke' }}
              className="fill-slate-700 stroke-slate-50 stroke-[3px] dark:fill-slate-200 dark:stroke-slate-950 select-none font-mono"
              fontSize={10}
              fontWeight={600}
            >
              {light}% · {formatResistance(rEff)}
            </text>
          </g>
        </g>
      );
    }

    case 'diode': {
      const isOn = isSimulating && simResult?.status === 'on';
      return (
        <g>
          <line x1={-60} y1={0} x2={-30} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <line x1={30} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          {/* 1N4007 black cylinder */}
          <rect
            x={-30}
            y={-13}
            width={60}
            height={26}
            rx={4}
            className="fill-slate-900 stroke-slate-600"
            strokeWidth={1.5}
          />
          {/* Silver cathode stripe */}
          <rect x={14} y={-12.5} width={8} height={25} fill="#e2e8f0" />
          {/* Tiny arrow inside */}
          <path d="M -12 -6 L 2 0 L -12 6 Z" fill={isOn ? '#38bdf8' : '#64748b'} />
          <g transform={`translate(0, -22) rotate(${-component.rotation})`}>
            <text x={0} y={3} textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 font-mono select-none" fontSize={10} fontWeight={600}>
              1N4007
            </text>
          </g>
        </g>
      );
    }

    case 'npn': {
      const mode = simResult?.status;
      const conducting = isSimulating && (mode === 'active' || mode === 'saturated');
      return (
        <g>
          {/* Legs to (-20,40) C, (0,40) B, (20,40) E */}
          <line x1={-20} y1={14} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <line x1={0} y1={14} x2={0} y2={40} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <line x1={20} y1={14} x2={20} y2={40} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          {/* TO-92 flat housing */}
          <path
            d="M -30 16 L -30 -8 A 30 22 0 0 1 30 -8 L 30 16 Z"
            className="fill-slate-900 stroke-slate-600"
            strokeWidth={2}
          />
          {/* Subtle conducting ring */}
          {conducting && (
            <path
              d="M -30 16 L -30 -8 A 30 22 0 0 1 30 -8 L 30 16 Z"
              fill="none"
              stroke="#10b981"
              strokeWidth={3}
              opacity={0.75}
            />
          )}
          <g transform={`translate(0, -4) rotate(${-component.rotation})`}>
            <text x={0} y={2} textAnchor="middle" fill="#f8fafc" fontSize={11} fontWeight={700} className="select-none font-mono">
              NPN
            </text>
            <text x={0} y={14} textAnchor="middle" fill="#94a3b8" fontSize={8.5} className="select-none font-mono">
              C · B · E
            </text>
          </g>
        </g>
      );
    }

    case 'capacitor': {
      const uF = properties.capacitance ?? 100;
      const vCap = isSimulating ? simResult?.capacitorVoltage ?? 0 : 0;
      const chargePct = Math.min(1, Math.abs(vCap) / 9);
      return (
        <g>
          <line x1={-20} y1={22} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <line x1={20} y1={22} x2={20} y2={40} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          {/* Electrolytic can */}
          <rect
            x={-26}
            y={-32}
            width={52}
            height={54}
            rx={6}
            fill={properties.customColor || undefined}
            className={properties.customColor ? 'stroke-slate-600' : 'fill-sky-900 stroke-sky-700'}
            strokeWidth={2}
          />
          {/* Polarity stripe (-) on right */}
          <rect x={12} y={-31} width={13} height={52} rx={3} fill="#e2e8f0" />
          {/* Charge bar indicator inside */}
          {isSimulating && (
            <rect
              x={-21}
              y={16 - chargePct * 40}
              width={6}
              height={Math.max(2, chargePct * 40)}
              rx={2}
              fill="#38bdf8"
            />
          )}
          <g transform={`translate(-4, -6) rotate(${-component.rotation})`}>
            <text x={0} y={2} textAnchor="middle" fill="#f8fafc" fontSize={10.5} fontWeight={600} className="select-none font-mono">
              {formatCapacitance(uF)}
            </text>
            {isSimulating && (
              <text x={0} y={16} textAnchor="middle" fill="#7dd3fc" fontSize={9.5} className="select-none font-mono">
                {formatVoltage(vCap)}
              </text>
            )}
          </g>
        </g>
      );
    }

    case 'led': {
      const ledColor = properties.color ?? 'red';
      const meta = LED_COLOR_MAP[ledColor] ?? LED_COLOR_MAP.red;
      const customHex = properties.customColor?.trim();
      const effectiveHex = customHex || meta.hex;
      const effectiveGlow = customHex || meta.glow;
      const isOn = isSimulating && simResult?.status === 'on';
      const isOver = isSimulating && simResult?.status === 'overcurrent';
      const isRev = isSimulating && simResult?.status === 'reverse_biased';
      const brightness = isOver ? 1 : simResult?.brightness ?? 0;

      const bodyFill = isOn || isOver ? effectiveHex : effectiveHex + '40';
      const glowRadius = 18 + brightness * 36;

      return (
        <g>
          <line x1={-20} y1={16} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <line x1={20} y1={10} x2={20} y2={40} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <g transform={`translate(-29, 34) rotate(${-component.rotation})`}>
            <text x={0} y={3} textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono select-none" fontSize={10} fontWeight={600}>+</text>
          </g>
          <g transform={`translate(29, 34) rotate(${-component.rotation})`}>
            <text x={0} y={3} textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 font-mono select-none" fontSize={10} fontWeight={600}>-</text>
          </g>
          {(isOn || isOver) && (
            <circle
              cx={0}
              cy={-8}
              r={glowRadius}
              fill={isOver ? '#f97316' : effectiveGlow}
              opacity={isOver ? 0.5 : 0.16 + brightness * 0.36}
            />
          )}
          <rect x={-26} y={8} width={52} height={10} rx={3} fill={bodyFill} stroke={effectiveHex} strokeWidth={1.75} />
          <rect x={21} y={8} width={5} height={10} fill="rgba(15,23,42,0.28)" />
          <path
            d="M -22 8 L -22 -8 A 22 22 0 0 1 22 -8 L 22 8 Z"
            fill={isOver ? '#fef08a' : bodyFill}
            stroke={isOver ? '#dc2626' : effectiveHex}
            strokeWidth={2}
          />
          <path
            d="M -13 -12 A 13 13 0 0 1 -4 -22"
            fill="none"
            stroke="#ffffff"
            strokeWidth={3}
            strokeLinecap="round"
            opacity={isOn || isOver ? 0.85 : 0.45}
          />
          {isOver && (
            <g>
              <circle cx={-8} cy={-32} r={8} fill="#475569" className="led-smoke" />
              <circle cx={6} cy={-36} r={10} fill="#334155" className="led-smoke" style={{ animationDelay: '0.4s' }} />
              <circle cx={0} cy={-8} r={12} fill="#dc2626" stroke="#fff" strokeWidth={1.5} />
              <text x={0} y={-3} textAnchor="middle" fill="#fff" fontSize={14} fontWeight={700} className="select-none">!</text>
            </g>
          )}
          {isRev && (
            <g transform="translate(0, -8)">
              <circle r={11} fill="#475569" stroke="#f8fafc" strokeWidth={1.5} />
              <text y={4} textAnchor="middle" fill="#f8fafc" fontSize={11} fontWeight={700} className="select-none">✕</text>
            </g>
          )}
        </g>
      );
    }

    case 'switch': {
      const closed = Boolean(properties.closed);
      return (
        <g
          onClick={(e) => {
            e.stopPropagation();
            onToggleSwitch?.(component.id);
          }}
          className="cursor-pointer"
        >
          <rect x={-48} y={-24} width={96} height={48} fill="transparent" />
          <line x1={-60} y1={0} x2={-28} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <line x1={28} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <rect
            x={-40}
            y={-18}
            width={80}
            height={36}
            rx={6}
            fill={properties.customColor || undefined}
            className={
              properties.customColor
                ? 'stroke-slate-400 dark:stroke-slate-600'
                : 'fill-white dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-600'
            }
            strokeWidth={1.75}
          />
          <circle cx={-26} cy={0} r={5} className="fill-slate-700 dark:fill-slate-200" />
          <circle cx={26} cy={0} r={5} className="fill-slate-700 dark:fill-slate-200" />
          <line
            x1={-26}
            y1={0}
            x2={closed ? 26 : 18}
            y2={closed ? 0 : -20}
            stroke={closed ? '#059669' : '#64748b'}
            strokeWidth={4}
            strokeLinecap="round"
            style={{ transition: 'all 150ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
          <circle
            cx={closed ? 0 : -4}
            cy={closed ? 0 : -10}
            r={5}
            fill={closed ? '#10b981' : '#f59e0b'}
            stroke="#fff"
            strokeWidth={1.5}
          />
          <g transform={`translate(0, -26) rotate(${-component.rotation})`}>
            <text x={0} y={3} textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 select-none font-sans" fontSize={10} fontWeight={600}>
              {closed ? 'ĐÓNG' : 'MỞ'}
            </text>
          </g>
        </g>
      );
    }

    case 'push_button': {
      const closed = Boolean(properties.closed);
      return (
        <g>
          {/* Vỏ nút nhấn cho phép kéo thả di chuyển tự do */}
          <rect x={-48} y={-28} width={96} height={56} fill="transparent" />
          <line x1={-60} y1={0} x2={-30} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <line x1={30} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <rect
            x={-30}
            y={-22}
            width={60}
            height={44}
            rx={8}
            className="fill-slate-200 dark:fill-slate-800 stroke-slate-400 dark:stroke-slate-600"
            strokeWidth={2}
          />
          {/* Chỉ lõi nút đỏ nhỏ ở giữa kích hoạt nhấn giữ khi đang chạy mô phỏng */}
          <circle
            cx={0}
            cy={0}
            r={closed ? 12 : 14}
            fill={closed ? '#059669' : properties.customColor || '#ef4444'}
            stroke="#fff"
            strokeWidth={2}
            className={isSimulating ? 'cursor-pointer' : ''}
            onPointerDown={
              isSimulating
                ? (e) => {
                    e.stopPropagation();
                    onPushDown?.(component.id);
                  }
                : undefined
            }
            onPointerUp={
              isSimulating
                ? (e) => {
                    e.stopPropagation();
                    onPushUp?.(component.id);
                  }
                : undefined
            }
            onPointerLeave={
              isSimulating
                ? () => {
                    if (closed) onPushUp?.(component.id);
                  }
                : undefined
            }
          />
          <g transform={`translate(0, -28) rotate(${-component.rotation})`}>
            <text x={0} y={3} textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 select-none" fontSize={10} fontWeight={600}>
              {closed ? 'ĐANG NHẤN' : isSimulating ? 'BẤM GIỮ ĐỎ' : 'NHẤN GIỮ'}
            </text>
          </g>
        </g>
      );
    }

    case 'potentiometer': {
      const resistance = properties.resistance ?? 1000;
      const position = Math.min(1, Math.max(0, properties.position ?? 0.5));
      const angleDeg = -135 + position * 270;
      return (
        <g>
          <line x1={-40} y1={22} x2={-40} y2={40} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <line x1={0} y1={22} x2={0} y2={40} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <line x1={40} y1={22} x2={40} y2={40} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <rect x={-48} y={-28} width={96} height={54} rx={10} className="fill-sky-900 dark:fill-sky-950 stroke-sky-700 dark:stroke-sky-600" strokeWidth={2} />
          <circle cx={0} cy={-2} r={20} className="fill-slate-200 dark:fill-slate-700 stroke-slate-400" strokeWidth={1.5} />
          <g transform={`translate(0, -2) rotate(${angleDeg})`}>
            <line x1={0} y1={0} x2={0} y2={-16} stroke="#0284c7" strokeWidth={3.5} strokeLinecap="round" />
            <circle cx={0} cy={-14} r={2.5} fill="#0284c7" />
          </g>
          <g transform={`translate(0, -38) rotate(${-component.rotation})`}>
            <text
              x={0}
              y={3}
              textAnchor={
                component.rotation === 270
                  ? 'end'
                  : component.rotation === 90
                    ? 'start'
                    : 'middle'
              }
              style={{ paintOrder: 'stroke' }}
              className="fill-slate-700 stroke-slate-50 stroke-[3px] dark:fill-slate-200 dark:stroke-slate-950 select-none font-mono"
              fontSize={10.5}
              fontWeight={600}
            >
              {formatResistance(resistance)} · {Math.round(position * 100)}%
            </text>
          </g>
          <text x={-40} y={34} textAnchor="middle" className="fill-slate-400 font-mono select-none" fontSize={9}>1</text>
          <text x={0} y={34} textAnchor="middle" className="fill-sky-500 font-mono select-none" fontSize={9} fontWeight={700}>W</text>
          <text x={40} y={34} textAnchor="middle" className="fill-slate-400 font-mono select-none" fontSize={9}>2</text>
        </g>
      );
    }

    case 'logic_and':
    case 'logic_or':
    case 'logic_not': {
      const isHigh = isSimulating && Boolean(simResult?.logicOutput);
      const isNot = type === 'logic_not';
      const label = type === 'logic_and' ? 'AND' : type === 'logic_or' ? 'OR' : 'NOT';
      const isFull = getComponentPinMode(component) === 'full';
      return (
        <g>
          {isNot ? (
            <line x1={-60} y1={0} x2={-36} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          ) : (
            <>
              <line x1={-60} y1={-20} x2={-36} y2={-20} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
              <line x1={-60} y1={20} x2={-36} y2={20} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
            </>
          )}
          <line x1={36} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          {isFull && (
            <>
              <line x1={0} y1={-44} x2={0} y2={-30} stroke="#ef4444" strokeWidth={2.5} strokeLinecap="round" />
              <line x1={0} y1={30} x2={0} y2={44} stroke="#475569" strokeWidth={2.5} strokeLinecap="round" />
            </>
          )}
          {/* IC DIP body */}
          <rect
            x={-36}
            y={-30}
            width={72}
            height={60}
            rx={6}
            className="fill-slate-900 stroke-slate-600"
            strokeWidth={2}
          />
          {/* Status indicator LED on IC */}
          <circle
            cx={22}
            cy={-18}
            r={4.5}
            fill={isHigh ? '#10b981' : '#334155'}
            stroke="#0f172a"
            strokeWidth={1}
          />
          <g transform={`rotate(${-component.rotation})`}>
            <text x={0} y={2} textAnchor="middle" fill="#f8fafc" fontSize={13} fontWeight={700} className="select-none font-mono">
              {label}
            </text>
            {isSimulating && (
              <text x={0} y={17} textAnchor="middle" fill={isHigh ? '#34d399' : '#94a3b8'} fontSize={9} fontWeight={600} className="select-none font-mono">
                {isHigh ? 'CAO (5V)' : 'THẤP (0V)'}
              </text>
            )}
          </g>
        </g>
      );
    }

    case 'mcu': {
      const isFull = getComponentPinMode(component) === 'full';
      const spec = isFull ? getFullPinoutSpec('mcu') : undefined;
      if (isFull && spec) {
        const bw = spec.width;
        const bh = spec.height;
        return (
          <g>
            {spec.pins.map((p) => {
              const isLeft = p.x < 0;
              const role = resolvePinRole(p);
              const color = role === 'power' ? '#ef4444' : role === 'gnd' ? '#475569' : '#38bdf8';
              return (
                <line
                  key={`mcuf-l-${p.id}`}
                  x1={isLeft ? -bw / 2 : bw / 2}
                  y1={p.y}
                  x2={p.x}
                  y2={p.y}
                  stroke={color}
                  strokeWidth={2.4}
                />
              );
            })}
            <rect x={-bw / 2} y={-bh / 2} width={bw} height={bh} rx={10} className="fill-teal-800 dark:fill-teal-900 stroke-teal-600" strokeWidth={2} />
            {spec.pins.map((p) => {
              const isLeft = p.x < 0;
              const role = resolvePinRole(p);
              const isDio = p.id === 'd2' || p.id === 'd3' || p.id === 'd4' || p.id === 'd5';
              const high = isDio && isSimulating && Boolean(mcuState?.digitalOut[p.id as McuDigitalPin]);
              return (
                <g key={`mcuf-t-${p.id}`}>
                  {isDio && (
                    <circle cx={bw / 2 - 26} cy={p.y} r={2.8} fill={high ? '#facc15' : '#1e293b'} stroke="#0f172a" strokeWidth={0.8} />
                  )}
                  <text
                    x={isLeft ? -bw / 2 + 6 : bw / 2 - 6}
                    y={p.y + 2.6}
                    textAnchor={isLeft ? 'start' : 'end'}
                    fontSize={6.8}
                    fontWeight={700}
                    fill={role === 'power' ? '#fecaca' : role === 'gnd' ? '#e2e8f0' : '#bae6fd'}
                    className="select-none font-mono"
                  >
                    {p.label}
                  </text>
                </g>
              );
            })}
            <rect x={-26} y={-28} width={52} height={60} rx={4} fill="#0f172a" stroke="#334155" strokeWidth={1.5} />
            <text x={0} y={-4} textAnchor="middle" fill="#f8fafc" fontSize={9.5} fontWeight={700} className="select-none font-mono">MCU</text>
            <text x={0} y={9} textAnchor="middle" fill="#5eead4" fontSize={7.2} className="select-none font-mono">Mini 16P</text>
            <circle cx={0} cy={-bh / 2 + 16} r={3.5} fill={isSimulating ? '#10b981' : '#334155'} />
            <text x={0} y={-bh / 2 + 27} textAnchor="middle" fill="#ccfbf1" fontSize={6.8} className="select-none font-mono">
              {isSimulating ? 'RUN' : 'PWR'}
            </text>
          </g>
        );
      }
      const dioPins: Array<{ id: McuDigitalPin; label: string; y: number }> = [
        { id: 'd2', label: 'D2', y: -60 },
        { id: 'd3', label: 'D3', y: -20 },
        { id: 'd4', label: 'D4', y: 20 },
        { id: 'd5', label: 'D5', y: 60 },
      ];
      return (
        <g>
          {/* Left leads */}
          <line x1={-80} y1={-40} x2={-62} y2={-40} stroke="#ef4444" strokeWidth={3} />
          <line x1={-80} y1={0} x2={-62} y2={0} stroke="#334155" strokeWidth={3} />
          <line x1={-80} y1={40} x2={-62} y2={40} stroke="#0284c7" strokeWidth={3} />
          {/* Right leads */}
          {dioPins.map((p) => (
            <line key={p.id} x1={62} y1={p.y} x2={80} y2={p.y} stroke="#94a3b8" strokeWidth={3} />
          ))}
          {/* Teal PCB board */}
          <rect
            x={-62}
            y={-76}
            width={124}
            height={152}
            rx={10}
            className="fill-teal-800 dark:fill-teal-900 stroke-teal-600"
            strokeWidth={2}
          />
          {/* Main ATmega-style chip */}
          <rect x={-26} y={-28} width={52} height={60} rx={4} fill="#0f172a" stroke="#334155" strokeWidth={1.5} />
          <text x={0} y={-2} textAnchor="middle" fill="#f8fafc" fontSize={10} fontWeight={700} className="select-none font-mono">
            MCU
          </text>
          <text x={0} y={12} textAnchor="middle" fill="#5eead4" fontSize={8.5} className="select-none font-mono">
            Mini
          </text>
          {/* Power LED */}
          <circle cx={0} cy={-56} r={4} fill={isSimulating ? '#10b981' : '#334155'} />
          <text x={0} y={-44} textAnchor="middle" fill="#ccfbf1" fontSize={8} className="select-none font-mono">
            {isSimulating ? 'RUN' : 'PWR'}
          </text>
          {/* Left pin labels on board */}
          <text x={-55} y={-37} fill="#fecaca" fontSize={8.5} fontWeight={700} className="select-none font-mono">5V</text>
          <text x={-55} y={3} fill="#e2e8f0" fontSize={8.5} fontWeight={700} className="select-none font-mono">GND</text>
          <text x={-55} y={43} fill="#bae6fd" fontSize={8.5} fontWeight={700} className="select-none font-mono">A0</text>
          {/* Right pin labels & live HIGH indicator LEDs */}
          {dioPins.map((p) => {
            const high = isSimulating && Boolean(mcuState?.digitalOut[p.id]);
            return (
              <g key={p.id}>
                <circle cx={38} cy={p.y} r={3.5} fill={high ? '#facc15' : '#1e293b'} stroke="#0f172a" strokeWidth={1} />
                <text x={55} y={p.y + 3} textAnchor="end" fill="#f0fdfa" fontSize={8.5} fontWeight={700} className="select-none font-mono">
                  {p.label}
                </text>
              </g>
            );
          })}
          {/* Live A0 analog reading */}
          {isSimulating && (
            <text x={0} y={56} textAnchor="middle" fill="#bae6fd" fontSize={8.5} fontWeight={600} className="select-none font-mono">
              A0:{simResult?.analogReadA0 ?? 0}
            </text>
          )}
        </g>
      );
    }

    case 'breadboard': {
      const startX = -((BREADBOARD_COLS - 1) * 20) / 2;
      const endX = ((BREADBOARD_COLS - 1) * 20) / 2;
      return (
        <g>
          {/* Base plastic body */}
          <rect
            x={-96}
            y={-132}
            width={192}
            height={264}
            rx={10}
            className="fill-slate-100 dark:fill-slate-200 stroke-slate-300 dark:stroke-slate-500"
            strokeWidth={2}
          />
          {/* Power rail stripes */}
          <line x1={startX - 8} y1={-120} x2={endX + 8} y2={-120} stroke="#dc2626" strokeWidth={2} />
          <line x1={startX - 8} y1={-88} x2={endX + 8} y2={-88} stroke="#2563eb" strokeWidth={2} />
          <line x1={startX - 8} y1={96} x2={endX + 8} y2={96} stroke="#dc2626" strokeWidth={2} />
          <line x1={startX - 8} y1={128} x2={endX + 8} y2={128} stroke="#2563eb" strokeWidth={2} />
          {/* Power symbols */}
          <text x={startX - 16} y={-109} fill="#dc2626" fontSize={10} fontWeight={700} className="select-none font-mono">+</text>
          <text x={startX - 15} y={-93} fill="#2563eb" fontSize={11} fontWeight={700} className="select-none font-mono">-</text>
          <text x={startX - 16} y={107} fill="#dc2626" fontSize={10} fontWeight={700} className="select-none font-mono">+</text>
          <text x={startX - 15} y={123} fill="#2563eb" fontSize={11} fontWeight={700} className="select-none font-mono">-</text>
          {/* Central IC trench */}
          <rect x={-94} y={-1} width={188} height={10} fill="#cbd5e1" opacity={0.9} />
          {/* Subtle vertical conductive guide lines for 5-hole strips */}
          {Array.from({ length: BREADBOARD_COLS }, (_, c) => {
            const x = startX + c * 20;
            return (
              <g key={c}>
                <line x1={x} y1={-72} x2={x} y2={-8} stroke="#cbd5e1" strokeWidth={4} strokeLinecap="round" opacity={0.45} />
                <line x1={x} y1={16} x2={x} y2={80} stroke="#cbd5e1" strokeWidth={4} strokeLinecap="round" opacity={0.45} />
                <text x={x} y={-78} textAnchor="middle" fill="#64748b" fontSize={7.5} className="select-none font-mono">
                  {c + 1}
                </text>
              </g>
            );
          })}
        </g>
      );
    }

    case 'multimeter': {
      const mode = properties.mode ?? 'voltage';
      const val = simResult?.meterValue;
      const display = !isSimulating
        ? mode === 'voltage' ? '0.00 V' : '0.0 mA'
        : mode === 'voltage'
          ? formatVoltage(val ?? 0)
          : `${(val ?? 0).toFixed(1)} mA`;

      return (
        <g>
          <line x1={-20} y1={42} x2={-20} y2={60} stroke="#ef4444" strokeWidth={3} strokeLinecap="round" />
          <line x1={20} y1={42} x2={20} y2={60} stroke="#334155" strokeWidth={3} strokeLinecap="round" />
          <rect x={-44} y={-52} width={88} height={96} rx={10} className="fill-amber-400 dark:fill-amber-500 stroke-amber-600" strokeWidth={2} />
          <rect x={-35} y={-42} width={70} height={34} rx={4} fill="#cbd5c0" stroke="#475569" strokeWidth={1.5} />
          <text x={0} y={-20} textAnchor="middle" fill="#0f172a" fontSize={13} fontWeight={600} className="select-none font-mono">
            {display}
          </text>
          <circle cx={0} cy={14} r={16} fill="#1e293b" />
          <line
            x1={0}
            y1={14}
            x2={mode === 'voltage' ? -9 : 9}
            y2={4}
            stroke="#f8fafc"
            strokeWidth={3}
            strokeLinecap="round"
          />
          <text x={-26} y={6} textAnchor="middle" fill="#1e293b" fontSize={10} fontWeight={700} className="select-none font-mono">V</text>
          <text x={26} y={6} textAnchor="middle" fill="#1e293b" fontSize={10} fontWeight={700} className="select-none font-mono">mA</text>
          <circle cx={-20} cy={36} r={5} fill="#dc2626" stroke="#7f1d1d" strokeWidth={1.5} />
          <circle cx={20} cy={36} r={5} fill="#0f172a" stroke="#334155" strokeWidth={1.5} />
        </g>
      );
    }

    case 'led_rgb': {
      const rgb = simResult?.rgbChannels ?? { r: 0, g: 0, b: 0 };
      const rVal = Math.round(rgb.r * 255);
      const gVal = Math.round(rgb.g * 255);
      const bVal = Math.round(rgb.b * 255);
      const anyOn = isSimulating && (rVal > 0 || gVal > 0 || bVal > 0);
      const mixedHex = anyOn ? `rgb(${rVal}, ${gVal}, ${bVal})` : '#94a3b8';
      return (
        <g>
          <line x1={-40} y1={18} x2={-40} y2={40} stroke="#ef4444" strokeWidth={2.5} strokeLinecap="round" />
          <line x1={-20} y1={18} x2={-20} y2={40} stroke="#334155" strokeWidth={2.5} strokeLinecap="round" />
          <line x1={20} y1={18} x2={20} y2={40} stroke="#10b981" strokeWidth={2.5} strokeLinecap="round" />
          <line x1={40} y1={18} x2={40} y2={40} stroke="#3b82f6" strokeWidth={2.5} strokeLinecap="round" />
          {anyOn && <circle cx={0} cy={-12} r={34} fill={mixedHex} opacity={0.38} />}
          <rect x={-46} y={12} width={92} height={8} rx={2} className="fill-slate-200 dark:fill-slate-700 stroke-slate-400" strokeWidth={1.5} />
          <path
            d="M -26 12 L -26 -14 A 26 26 0 0 1 26 -14 L 26 12 Z"
            fill={anyOn ? mixedHex : '#e2e8f0'}
            fillOpacity={anyOn ? 0.92 : 0.45}
            stroke={anyOn ? mixedHex : '#64748b'}
            strokeWidth={2}
          />
          <path d="M -14 -18 A 14 14 0 0 1 -5 -28" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" opacity={0.75} />
          <text x={0} y={4} textAnchor="middle" fill={anyOn ? '#0f172a' : '#475569'} fontSize={8} fontWeight={700} className="select-none font-mono">
            {properties.commonType === 'anode' ? 'CA+' : 'CC-'}
          </text>
        </g>
      );
    }

    case 'led_matrix_custom': {
      const cols = Math.min(32, Math.max(2, properties.matrixCols ?? 8));
      const rows = Math.min(32, Math.max(2, properties.matrixRows ?? 8));
      const pattern = (properties.matrixPattern ?? '').split('\n');
      const stepX = Math.min(10, 220 / cols);
      const stepY = Math.min(10, 220 / rows);
      const width = cols * stepX;
      const height = rows * stepY;
      const dotR = Math.max(1.8, Math.min(stepX, stepY) * 0.34);
      const powered = isSimulating ? (simResult?.status === 'on' || (simResult?.brightness ?? 0) > 0.05) : true;
      const baseColor = properties.matrixColor ?? '#ef4444';
      const dots: React.ReactNode[] = [];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const active = pattern[y]?.[x] === '1';
          const lit = active && powered;
          dots.push(
            <circle
              key={`${x}-${y}`}
              cx={-width / 2 + stepX / 2 + x * stepX}
              cy={-height / 2 + stepY / 2 + y * stepY}
              r={dotR}
              fill={lit ? baseColor : active ? '#475569' : '#1e293b'}
              fillOpacity={lit ? (isSimulating ? 1 : 0.72) : 1}
              stroke={lit && isSimulating ? '#fecaca' : '#0f172a'}
              strokeWidth={0.5}
            />
          );
        }
      }
      return (
        <g>
          <rect
            x={-width / 2 - 8}
            y={-height / 2 - 8}
            width={width + 16}
            height={height + 16}
            rx={5}
            fill="#0f172a"
            stroke={isSimulating && powered ? baseColor : '#475569'}
            strokeWidth={2}
          />
          {dots}
          {[['vcc', -40], ['gnd', -20], ['din', 20], ['clk', 40]].map(([pin, x]) => (
            <line key={String(pin)} x1={Number(x)} y1={height / 2 + 8} x2={Number(x)} y2={height / 2 + 22} stroke="#94a3b8" strokeWidth={2.5} />
          ))}
        </g>
      );
    }

    case 'led_7seg': {
      const segs = isSimulating
        ? simResult?.segments ?? { a: false, b: false, c: false, d: false, e: false, f: false, g: false }
        : { a: false, b: false, c: false, d: false, e: false, f: false, g: false };
      const segCol = (on: boolean) => (on ? '#ef4444' : '#334155');
      return (
        <g>
          <line x1={-40} y1={-60} x2={-40} y2={-48} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={-20} y1={-60} x2={-20} y2={-48} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={0} y1={-60} x2={0} y2={-48} stroke="#64748b" strokeWidth={2.5} />
          <line x1={20} y1={-60} x2={20} y2={-48} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={40} y1={-60} x2={40} y2={-48} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={-40} y1={48} x2={-40} y2={60} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={-20} y1={48} x2={-20} y2={60} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={20} y1={48} x2={20} y2={60} stroke="#94a3b8" strokeWidth={2.5} />
          <rect x={-46} y={-48} width={92} height={96} rx={6} fill="#0f172a" stroke="#475569" strokeWidth={2} />
          {/* Segments a..g */}
          <rect x={-16} y={-36} width={32} height={6} rx={3} fill={segCol(segs.a)} />
          <rect x={16} y={-30} width={6} height={27} rx={3} fill={segCol(segs.b)} />
          <rect x={16} y={3} width={6} height={27} rx={3} fill={segCol(segs.c)} />
          <rect x={-16} y={30} width={32} height={6} rx={3} fill={segCol(segs.d)} />
          <rect x={-22} y={3} width={6} height={27} rx={3} fill={segCol(segs.e)} />
          <rect x={-22} y={-30} width={6} height={27} rx={3} fill={segCol(segs.f)} />
          <rect x={-16} y={-3} width={32} height={6} rx={3} fill={segCol(segs.g)} />
          <circle cx={30} cy={33} r={3} fill="#334155" />
        </g>
      );
    }

    case 'lcd_16x2': {
      const powered = isSimulating && simResult?.status === 'on';
      const line1 = powered ? (simResult?.lcdLines?.[0] ?? '') : '';
      const line2 = powered ? (simResult?.lcdLines?.[1] ?? '') : '';
      const isFull = getComponentPinMode(component) === 'full';
      const spec = isFull ? getFullPinoutSpec('lcd_16x2') : undefined;
      if (isFull && spec) {
        const bw = spec.width;
        const bh = spec.height;
        return (
          <g>
            {spec.pins.map((p) => {
              const isLeft = p.x < 0;
              const role = resolvePinRole(p);
              const color = role === 'power' ? '#ef4444' : role === 'gnd' ? '#475569' : '#38bdf8';
              return (
                <line
                  key={`lcdf-l-${p.id}`}
                  x1={isLeft ? -bw / 2 : bw / 2}
                  y1={p.y}
                  x2={p.x}
                  y2={p.y}
                  stroke={color}
                  strokeWidth={2.2}
                />
              );
            })}
            <rect x={-bw / 2} y={-bh / 2} width={bw} height={bh} rx={6} fill="#14532d" stroke="#166534" strokeWidth={2} />
            {spec.pins.map((p) => {
              const isLeft = p.x < 0;
              const role = resolvePinRole(p);
              return (
                <text
                  key={`lcdf-t-${p.id}`}
                  x={isLeft ? -bw / 2 + 5 : bw / 2 - 5}
                  y={p.y + 2.5}
                  textAnchor={isLeft ? 'start' : 'end'}
                  fontSize={6.1}
                  fontWeight={700}
                  fill={role === 'power' ? '#fecaca' : role === 'gnd' ? '#cbd5e1' : '#dbeafe'}
                  className="select-none font-mono"
                >
                  {p.label}
                </text>
              );
            })}
            <rect x={-52} y={-32} width={104} height={64} rx={3} fill="#0f172a" />
            <rect x={-48} y={-28} width={96} height={56} rx={2} fill={powered ? '#84cc16' : '#365314'} />
            {powered ? (
              <>
                <text x={-44} y={-6} fill="#14532d" fontSize={7.8} fontWeight={700} className="select-none font-mono">
                  {(line1 || 'LCD 16x2 Ready').slice(0, 16)}
                </text>
                <text x={-44} y={10} fill="#14532d" fontSize={7.8} fontWeight={700} className="select-none font-mono">
                  {line2.slice(0, 16)}
                </text>
              </>
            ) : (
              <text x={0} y={4} textAnchor="middle" fill="#65a30d" fontSize={7.5} className="select-none font-mono" opacity={0.75}>
                HD44780 · 18P
              </text>
            )}
          </g>
        );
      }
      return (
        <g>
          <line x1={-100} y1={-20} x2={-86} y2={-20} stroke="#ef4444" strokeWidth={3} />
          <line x1={-100} y1={20} x2={-86} y2={20} stroke="#334155" strokeWidth={3} />
          <line x1={86} y1={-20} x2={100} y2={-20} stroke="#0284c7" strokeWidth={3} />
          <line x1={86} y1={20} x2={100} y2={20} stroke="#0891b2" strokeWidth={3} />
          <rect x={-86} y={-44} width={172} height={88} rx={6} fill="#14532d" stroke="#166534" strokeWidth={2} />
          {/* Mounting holes */}
          <circle cx={-77} cy={-35} r={3} fill="#d97706" />
          <circle cx={77} cy={-35} r={3} fill="#d97706" />
          <circle cx={-77} cy={35} r={3} fill="#d97706" />
          <circle cx={77} cy={35} r={3} fill="#d97706" />
          {/* Bezel & Backlit LCD */}
          <rect x={-68} y={-28} width={136} height={56} rx={3} fill="#0f172a" />
          <rect
            x={-63}
            y={-23}
            width={126}
            height={46}
            rx={2}
            fill={powered ? '#84cc16' : '#365314'}
          />
          {powered ? (
            <>
              <text x={-58} y={-4} fill="#14532d" fontSize={10.5} fontWeight={700} className="select-none font-mono">
                {(line1 || 'LCD 16x2 Ready').slice(0, 16)}
              </text>
              <text x={-58} y={14} fill="#14532d" fontSize={10.5} fontWeight={700} className="select-none font-mono">
                {line2.slice(0, 16)}
              </text>
            </>
          ) : (
            <text x={0} y={4} textAnchor="middle" fill="#65a30d" fontSize={9.5} className="select-none font-mono" opacity={0.65}>
              LCD 16x2 (Cấp 5V)
            </text>
          )}
        </g>
      );
    }

    case 'ac_source_1p': {
      const voltage = properties.voltage ?? 220;
      return (
        <g>
          <line x1={40} y1={-20} x2={60} y2={-20} stroke="#ef4444" strokeWidth={3} strokeLinecap="round" />
          <line x1={40} y1={20} x2={60} y2={20} stroke="#334155" strokeWidth={3} strokeLinecap="round" />
          <rect x={-46} y={-40} width={88} height={80} rx={10} className="fill-slate-900 stroke-orange-500" strokeWidth={2} />
          <circle cx={-6} cy={-4} r={22} fill="none" stroke="#fb923c" strokeWidth={2} />
          <path d="M -18 -4 Q -12 -16 -6 -4 T 6 -4" fill="none" stroke="#fdba74" strokeWidth={2.5} strokeLinecap="round" />
          <g transform={`translate(-6, 28) rotate(${-component.rotation})`}>
            <text x={0} y={3} textAnchor="middle" fill="#f8fafc" fontSize={10.5} fontWeight={700} className="select-none font-mono">
              {voltage}V~ 50Hz
            </text>
          </g>
          <text x={32} y={-16} textAnchor="end" fill="#fca5a5" fontSize={9} fontWeight={700} className="select-none font-mono">L</text>
          <text x={32} y={24} textAnchor="end" fill="#cbd5e1" fontSize={9} fontWeight={700} className="select-none font-mono">N</text>
        </g>
      );
    }

    case 'ac_source_3p': {
      const voltage = properties.voltage ?? 380;
      return (
        <g>
          <line x1={44} y1={-40} x2={60} y2={-40} stroke="#ef4444" strokeWidth={3} />
          <line x1={44} y1={-20} x2={60} y2={-20} stroke="#eab308" strokeWidth={3} />
          <line x1={44} y1={20} x2={60} y2={20} stroke="#0284c7" strokeWidth={3} />
          <line x1={44} y1={40} x2={60} y2={40} stroke="#334155" strokeWidth={3} />
          <rect x={-52} y={-56} width={96} height={112} rx={10} className="fill-slate-900 stroke-red-500" strokeWidth={2} />
          <circle cx={-12} cy={-8} r={22} fill="none" stroke="#f87171" strokeWidth={2} />
          <path d="M -24 -8 Q -18 -20 -12 -8 T 0 -8" fill="none" stroke="#fca5a5" strokeWidth={2.5} strokeLinecap="round" />
          <g transform={`translate(-10, 32) rotate(${-component.rotation})`}>
            <text x={0} y={2} textAnchor="middle" fill="#f8fafc" fontSize={10.5} fontWeight={700} className="select-none font-mono">
              3P {voltage}V
            </text>
            <text x={0} y={14} textAnchor="middle" fill="#fbbf24" fontSize={8.5} className="select-none font-mono">
              50Hz ~
            </text>
          </g>
          <text x={38} y={-37} textAnchor="end" fill="#fca5a5" fontSize={8.5} fontWeight={700} className="select-none font-mono">L1</text>
          <text x={38} y={-17} textAnchor="end" fill="#fde047" fontSize={8.5} fontWeight={700} className="select-none font-mono">L2</text>
          <text x={38} y={23} textAnchor="end" fill="#7dd3fc" fontSize={8.5} fontWeight={700} className="select-none font-mono">L3</text>
          <text x={38} y={43} textAnchor="end" fill="#e2e8f0" fontSize={8.5} fontWeight={700} className="select-none font-mono">N</text>
        </g>
      );
    }

    case 'cb_1p': {
      const tripped = Boolean(properties.tripped);
      const on = Boolean(properties.closed) && !tripped;
      const tripI = properties.tripCurrent ?? 16;
      return (
        <g
          onClick={(e) => {
            e.stopPropagation();
            onToggleSwitch?.(component.id);
          }}
          className="cursor-pointer"
        >
          <line x1={-20} y1={-60} x2={-20} y2={-44} stroke="#94a3b8" strokeWidth={3} />
          <line x1={20} y1={-60} x2={20} y2={-44} stroke="#94a3b8" strokeWidth={3} />
          <line x1={-20} y1={44} x2={-20} y2={60} stroke="#94a3b8" strokeWidth={3} />
          <line x1={20} y1={44} x2={20} y2={60} stroke="#94a3b8" strokeWidth={3} />
          <rect
            x={-38}
            y={-44}
            width={76}
            height={88}
            rx={6}
            className="fill-slate-100 dark:fill-slate-200 stroke-slate-400"
            strokeWidth={2}
          />
          <rect x={-38} y={-44} width={76} height={16} rx={5} fill={tripped ? '#dc2626' : on ? '#059669' : '#64748b'} />
          <text x={0} y={-32} textAnchor="middle" fill="#fff" fontSize={8.5} fontWeight={700} className="select-none font-mono">
            {tripped ? 'TRIP!' : `CB ${tripI}A`}
          </text>
          {/* Toggle lever housing */}
          <rect x={-22} y={-14} width={44} height={36} rx={4} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.2} />
          <rect
            x={-16}
            y={on ? -8 : 8}
            width={32}
            height={14}
            rx={3}
            fill={tripped ? '#dc2626' : on ? '#059669' : '#1e293b'}
            style={{ transition: 'all 140ms ease' }}
          />
          <text x={0} y={36} textAnchor="middle" fill="#0f172a" fontSize={8.5} fontWeight={700} className="select-none font-mono">
            {tripped ? 'ĐÃ NHẢY' : on ? 'ON (I)' : 'OFF (O)'}
          </text>
        </g>
      );
    }

    case 'cb_3p': {
      const tripped = Boolean(properties.tripped);
      const on = Boolean(properties.closed) && !tripped;
      const tripI = properties.tripCurrent ?? 25;
      return (
        <g
          onClick={(e) => {
            e.stopPropagation();
            onToggleSwitch?.(component.id);
          }}
          className="cursor-pointer"
        >
          {[-40, 0, 40].map((lx) => (
            <React.Fragment key={lx}>
              <line x1={lx} y1={-60} x2={lx} y2={-44} stroke="#94a3b8" strokeWidth={3} />
              <line x1={lx} y1={44} x2={lx} y2={60} stroke="#94a3b8" strokeWidth={3} />
            </React.Fragment>
          ))}
          <rect x={-52} y={-44} width={104} height={88} rx={6} className="fill-slate-100 dark:fill-slate-200 stroke-slate-400" strokeWidth={2} />
          <rect x={-52} y={-44} width={104} height={16} rx={5} fill={tripped ? '#dc2626' : on ? '#059669' : '#64748b'} />
          <text x={0} y={-32} textAnchor="middle" fill="#fff" fontSize={8.5} fontWeight={700} className="select-none font-mono">
            {tripped ? 'TRIP 3P!' : `CB 3P ${tripI}A`}
          </text>
          {/* Coupled 3-pole DIN breaker bar */}
          <line x1={-24} y1={-16} x2={-24} y2={24} stroke="#cbd5e1" strokeWidth={8} strokeLinecap="round" />
          <line x1={0} y1={-16} x2={0} y2={24} stroke="#cbd5e1" strokeWidth={8} strokeLinecap="round" />
          <line x1={24} y1={-16} x2={24} y2={24} stroke="#cbd5e1" strokeWidth={8} strokeLinecap="round" />
          <rect
            x={-36}
            y={on ? -8 : 8}
            width={72}
            height={14}
            rx={3}
            fill={tripped ? '#dc2626' : on ? '#059669' : '#1e293b'}
            style={{ transition: 'all 140ms ease' }}
          />
          <text x={0} y={36} textAnchor="middle" fill="#0f172a" fontSize={8.5} fontWeight={700} className="select-none font-mono">
            {tripped ? 'ĐÃ NHẢY' : on ? 'ON (I)' : 'OFF (O)'}
          </text>
        </g>
      );
    }

    case 'relay': {
      const energized = isSimulating && Boolean(simResult?.coilEnergized);
      const coilV = properties.coilVoltage ?? 5;
      return (
        <g>
          {/* Control DC side (left) */}
          <line x1={-60} y1={-20} x2={-48} y2={-20} stroke="#0284c7" strokeWidth={3} />
          <line x1={-60} y1={20} x2={-48} y2={20} stroke="#334155" strokeWidth={3} />
          {/* Power AC side (right) */}
          <line x1={44} y1={-40} x2={60} y2={-40} stroke="#ef4444" strokeWidth={3} />
          <line x1={44} y1={0} x2={60} y2={0} stroke="#f97316" strokeWidth={3} />
          <line x1={44} y1={40} x2={60} y2={40} stroke="#64748b" strokeWidth={3} />
          {/* Relay housing */}
          <rect
            x={-48}
            y={-46}
            width={92}
            height={92}
            rx={8}
            className="fill-sky-950 stroke-sky-500"
            strokeWidth={2}
          />
          {/* Divider showing galvanic isolation */}
          <line x1={-4} y1={-40} x2={-4} y2={40} stroke="#38bdf8" strokeWidth={1.2} strokeDasharray="4 4" opacity={0.65} />
          {/* Coil box A1-A2 */}
          <rect
            x={-36}
            y={-18}
            width={22}
            height={36}
            rx={3}
            fill={energized ? '#0284c7' : '#1e293b'}
            stroke={energized ? '#7dd3fc' : '#64748b'}
            strokeWidth={1.5}
          />
          <text x={-25} y={4} textAnchor="middle" fill="#f8fafc" fontSize={7.5} fontWeight={700} className="select-none font-mono">
            {coilV}V
          </text>
          {/* Contact blade COM -> NO or NC */}
          <circle cx={34} cy={-36} r={3.5} fill="#ef4444" />
          <circle cx={34} cy={36} r={3.5} fill="#94a3b8" />
          <circle cx={8} cy={0} r={4} fill="#fbbf24" />
          <line
            x1={8}
            y1={0}
            x2={34}
            y2={energized ? -34 : 34}
            stroke={energized ? '#34d399' : '#cbd5e1'}
            strokeWidth={3}
            strokeLinecap="round"
            style={{ transition: 'all 140ms ease' }}
          />
          <text x={-36} y={-28} fill="#bae6fd" fontSize={7.5} className="select-none font-mono">A1</text>
          <text x={-36} y={36} fill="#cbd5e1" fontSize={7.5} className="select-none font-mono">A2</text>
          <text x={24} y={-32} textAnchor="end" fill="#fca5a5" fontSize={7} className="select-none font-mono">NO</text>
          <text x={24} y={37} textAnchor="end" fill="#cbd5e1" fontSize={7} className="select-none font-mono">NC</text>
          <circle cx={-25} cy={-34} r={3.5} fill={energized ? '#10b981' : '#334155'} />
        </g>
      );
    }

    case 'contactor': {
      const energized = isSimulating && Boolean(simResult?.coilEnergized);
      const coilV = properties.coilVoltage ?? 24;
      return (
        <g>
          {/* Control coil leads on left */}
          <line x1={-80} y1={-20} x2={-60} y2={-20} stroke="#0284c7" strokeWidth={3} />
          <line x1={-80} y1={20} x2={-60} y2={20} stroke="#334155" strokeWidth={3} />
          {/* 3-phase power leads top/bottom */}
          {[-40, 0, 40].map((lx) => (
            <React.Fragment key={lx}>
              <line x1={lx} y1={-60} x2={lx} y2={-48} stroke="#94a3b8" strokeWidth={3} />
              <line x1={lx} y1={48} x2={lx} y2={60} stroke="#94a3b8" strokeWidth={3} />
            </React.Fragment>
          ))}
          <rect
            x={-60}
            y={-48}
            width={116}
            height={96}
            rx={8}
            className="fill-slate-800 stroke-slate-500"
            strokeWidth={2}
          />
          <rect x={-59} y={-47} width={114} height={16} rx={6} fill={energized ? '#059669' : '#334155'} />
          <text x={-2} y={-36} textAnchor="middle" fill="#fff" fontSize={8.5} fontWeight={700} className="select-none font-mono">
            {properties.label || 'KM1'} · {coilV}V {energized ? '(HÚT)' : ''}
          </text>
          {/* 3 contact bridges */}
          {[-40, 0, 40].map((lx) => (
            <g key={lx}>
              <circle cx={lx} cy={-20} r={3} fill="#e2e8f0" />
              <circle cx={lx} cy={22} r={3} fill="#e2e8f0" />
              <line
                x1={lx}
                y1={-20}
                x2={energized ? lx : lx + 8}
                y2={energized ? 22 : 12}
                stroke={energized ? '#34d399' : '#94a3b8'}
                strokeWidth={3}
                strokeLinecap="round"
                style={{ transition: 'all 140ms ease' }}
              />
            </g>
          ))}
          {/* Mechanical tie dashed line */}
          <line x1={-40} y1={0} x2={40} y2={0} stroke="#38bdf8" strokeWidth={1.2} strokeDasharray="3 3" opacity={0.7} />
          <text x={-54} y={39} fill="#bae6fd" fontSize={8} fontWeight={600} className="select-none font-mono">A1-A2</text>
          <circle cx={42} cy={38} r={4} fill={energized ? '#10b981' : '#475569'} />
        </g>
      );
    }

    case 'transformer': {
      const vPri = properties.voltage ?? 220;
      const vSec = properties.secondaryVoltage ?? 12;
      const liveSec = isSimulating && simResult?.secondaryVoltage;
      return (
        <g>
          <line x1={-60} y1={-20} x2={-44} y2={-20} stroke="#ef4444" strokeWidth={3} />
          <line x1={-60} y1={20} x2={-44} y2={20} stroke="#334155" strokeWidth={3} />
          <line x1={44} y1={-20} x2={60} y2={-20} stroke="#f97316" strokeWidth={3} />
          <line x1={44} y1={20} x2={60} y2={20} stroke="#334155" strokeWidth={3} />
          <rect x={-48} y={-40} width={96} height={80} rx={8} className="fill-slate-100 dark:fill-slate-800 stroke-slate-400 dark:stroke-slate-600" strokeWidth={2} />
          {/* Iron core */}
          <line x1={-3} y1={-24} x2={-3} y2={24} stroke="#475569" strokeWidth={3} />
          <line x1={3} y1={-24} x2={3} y2={24} stroke="#475569" strokeWidth={3} />
          {/* Primary coil */}
          <path d="M -44 -20 L -22 -20 A 6 6 0 0 1 -22 -8 A 6 6 0 0 1 -22 4 A 6 6 0 0 1 -22 16 A 6 6 0 0 1 -22 20 L -44 20" fill="none" stroke="#d97706" strokeWidth={2.5} />
          {/* Secondary coil */}
          <path d="M 44 -20 L 22 -20 A 6 6 0 0 0 22 -8 A 6 6 0 0 0 22 4 A 6 6 0 0 0 22 16 A 6 6 0 0 0 22 20 L 44 20" fill="none" stroke="#0284c7" strokeWidth={2.5} />
          <g transform={`translate(0, -30) rotate(${-component.rotation})`}>
            <text x={0} y={2} textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 font-mono select-none" fontSize={9} fontWeight={700}>
              {vPri}V / {vSec}V
            </text>
          </g>
          {liveSec ? (
            <text x={0} y={34} textAnchor="middle" fill="#059669" fontSize={8.5} fontWeight={700} className="select-none font-mono">
              S: {liveSec.toFixed(1)}V~
            </text>
          ) : null}
        </g>
      );
    }

    case 'inductor': {
      const mH = properties.inductance ?? 100;
      return (
        <g>
          <line x1={-60} y1={0} x2={-36} y2={0} stroke="#94a3b8" strokeWidth={3} />
          <line x1={36} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} />
          <path
            d="M -36 0 A 9 9 0 0 1 -18 0 A 9 9 0 0 1 0 0 A 9 9 0 0 1 18 0 A 9 9 0 0 1 36 0"
            fill="none"
            stroke="#d97706"
            strokeWidth={3.5}
            strokeLinecap="round"
          />
          <line x1={-34} y1={-15} x2={34} y2={-15} stroke="#475569" strokeWidth={2} />
          <g transform={`translate(0, -24) rotate(${-component.rotation})`}>
            <text x={0} y={2} textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 font-mono select-none" fontSize={9.5} fontWeight={600}>
              {mH} mH
            </text>
          </g>
        </g>
      );
    }

    case 'ac_capacitor': {
      const uF = properties.capacitance ?? 20;
      return (
        <g>
          <line x1={-60} y1={0} x2={-8} y2={0} stroke="#94a3b8" strokeWidth={3} />
          <line x1={8} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} />
          <rect x={-32} y={-24} width={64} height={48} rx={6} className="fill-slate-100 dark:fill-slate-800 stroke-sky-600" strokeWidth={2} />
          <line x1={-8} y1={-16} x2={-8} y2={16} stroke="#0284c7" strokeWidth={3.5} strokeLinecap="round" />
          <line x1={8} y1={-16} x2={8} y2={16} stroke="#0284c7" strokeWidth={3.5} strokeLinecap="round" />
          <g transform={`translate(0, -32) rotate(${-component.rotation})`}>
            <text x={0} y={2} textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 font-mono select-none" fontSize={9.5} fontWeight={600}>
              {formatCapacitance(uF)} AC
            </text>
          </g>
        </g>
      );
    }

    case 'ac_lamp': {
      const isOn = isSimulating && simResult?.status === 'on';
      const brightness = simResult?.brightness ?? 0;
      const p = properties.ratedPower ?? 60;
      return (
        <g>
          <line x1={-20} y1={24} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <line x1={20} y1={24} x2={20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          {/* Warm incandescent halo */}
          {isOn && <circle cx={0} cy={-8} r={24 + brightness * 28} fill={properties.customColor || '#fde047'} opacity={0.18 + brightness * 0.4} />}
          {/* Screw base */}
          <rect x={-14} y={14} width={28} height={14} rx={3} fill="#64748b" stroke="#334155" strokeWidth={1.5} />
          <line x1={-14} y1={19} x2={14} y2={19} stroke="#94a3b8" strokeWidth={1.5} />
          <line x1={-14} y1={24} x2={14} y2={24} stroke="#94a3b8" strokeWidth={1.5} />
          {/* Bulb glass */}
          <circle
            cx={0}
            cy={-8}
            r={26}
            fill={isOn ? properties.customColor || '#fef08a' : '#f1f5f9'}
            fillOpacity={isOn ? 0.92 : 0.65}
            stroke={isOn ? properties.customColor || '#eab308' : '#64748b'}
            strokeWidth={2}
          />
          {/* Filament */}
          <path d="M -8 10 L -8 -8 L -4 -14 L 0 -8 L 4 -14 L 8 -8 L 8 10" fill="none" stroke={isOn ? '#ea580c' : '#64748b'} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          <g transform={`translate(0, -40) rotate(${-component.rotation})`}>
            <text x={0} y={2} textAnchor="middle" className="fill-slate-700 dark:fill-slate-200 font-mono select-none" fontSize={9.5} fontWeight={600}>
              {p}W
            </text>
          </g>
        </g>
      );
    }

    case 'motor_1p':
    case 'motor_3p': {
      const is3p = type === 'motor_3p';
      const isRunning = isSimulating && !isBurned && simResult?.status === 'running';
      const phaseLoss = isSimulating && !isBurned && simResult?.status === 'phase_loss';
      const speed = simResult?.motorSpeed ?? 1;
      const spinDuration = `${Math.max(0.18, 1.15 / Math.max(0.2, speed)).toFixed(2)}s`;
      const rpm = simResult?.actualRpm ?? 0;

      return (
        <g>
          {is3p ? (
            <>
              <line x1={-40} y1={-60} x2={-40} y2={-42} stroke="#ef4444" strokeWidth={3} />
              <line x1={0} y1={-60} x2={0} y2={-42} stroke="#eab308" strokeWidth={3} />
              <line x1={40} y1={-60} x2={40} y2={-42} stroke="#0284c7" strokeWidth={3} />
            </>
          ) : (
            <>
              <line x1={-20} y1={42} x2={-20} y2={60} stroke="#ef4444" strokeWidth={3} />
              <line x1={20} y1={42} x2={20} y2={60} stroke="#334155" strokeWidth={3} />
            </>
          )}
          {/* Motor outer casing */}
          <rect
            x={-46}
            y={-46}
            width={92}
            height={92}
            rx={16}
            fill={isBurned ? '#450a0a' : isOverheated ? '#7c2d12' : '#334155'}
            stroke={isBurned ? '#dc2626' : isOverheated ? '#f97316' : '#64748b'}
            strokeWidth={isBurned || isOverheated ? 2.5 : 2}
          />
          <circle
            cx={0}
            cy={0}
            r={34}
            fill={isBurned ? '#1f1212' : phaseLoss ? '#78350f' : isRunning ? '#064e3b' : '#1e293b'}
            stroke={isBurned ? '#dc2626' : phaseLoss ? '#f59e0b' : isRunning ? (isOverheated ? '#f97316' : '#10b981') : '#64748b'}
            strokeWidth={2.5}
          />
          {/* Rotor fan blades */}
          <g
            className={isRunning ? 'motor-rotor-spin' : undefined}
            style={isRunning ? { animationDuration: spinDuration } : undefined}
          >
            <path d="M 0 0 L -8 -24 A 8 8 0 0 1 8 -24 Z" fill={isBurned ? '#7f1d1d' : isRunning ? '#34d399' : '#94a3b8'} />
            <path d="M 0 0 L 24 -8 A 8 8 0 0 1 24 8 Z" fill={isBurned ? '#7f1d1d' : isRunning ? '#34d399' : '#94a3b8'} />
            <path d="M 0 0 L 8 24 A 8 8 0 0 1 -8 24 Z" fill={isBurned ? '#7f1d1d' : isRunning ? '#34d399' : '#94a3b8'} />
            <path d="M 0 0 L -24 8 A 8 8 0 0 1 -24 -8 Z" fill={isBurned ? '#7f1d1d' : isRunning ? '#34d399' : '#94a3b8'} />
          </g>
          <circle cx={0} cy={0} r={11} fill="#0f172a" stroke="#e2e8f0" strokeWidth={1.5} />
          <text x={0} y={3.5} textAnchor="middle" fill="#f8fafc" fontSize={8.5} fontWeight={700} className="select-none font-mono">
            {is3p ? '3~' : '1~'}
          </text>
          {isRunning && rpm > 0 && (
            <text x={0} y={36} textAnchor="middle" fill="#6ee7b7" fontSize={8} fontWeight={700} className="select-none font-mono">
              {rpm} RPM
            </text>
          )}
          {phaseLoss && !isBurned && (
            <g transform="translate(0, -30)">
              <circle r={10} fill="#f59e0b" />
              <text y={4} textAnchor="middle" fill="#0f172a" fontSize={12} fontWeight={700}>!</text>
            </g>
          )}
          {properties.motorHead === 'pump' && (
            <g transform={`translate(${is3p ? 50 : 46}, 0)`}>
              <rect x={-10} y={-14} width={22} height={28} rx={5} fill="#0284c7" stroke="#f8fafc" strokeWidth={1.4} />
              <line x1={12} y1={0} x2={is3p ? 22 : 18} y2={0} stroke="#0284c7" strokeWidth={4.5} />
              <line x1={2} y1={14} x2={2} y2={is3p ? 44 : 40} stroke="#0284c7" strokeWidth={4.5} />
              <text x={1} y={3.5} textAnchor="middle" fill="#ffffff" fontSize={7.5} fontWeight={700} className="select-none font-mono">
                BƠM
              </text>
              <text x={is3p ? 17 : 14} y={-6} textAnchor="middle" fill="#0369a1" fontSize={6.2} fontWeight={700} className="select-none font-mono">
                OUT
              </text>
              <text x={-7} y={is3p ? 31 : 28} textAnchor="middle" fill="#0369a1" fontSize={6.2} fontWeight={700} className="select-none font-mono">
                IN
              </text>
            </g>
          )}
          {renderSmokeOverlay()}
        </g>
      );
    }

    case 'rf_tx': {
      const protocol = properties.signalProtocol ?? 'rf';
      const ch = properties.channel ?? 1;
      const active = isSimulating && Boolean(simResult?.wirelessActive);
      const isIr = protocol === 'ir';
      return (
        <g>
          <line x1={-60} y1={-20} x2={-46} y2={-20} stroke="#ef4444" strokeWidth={3} />
          <line x1={-60} y1={0} x2={-46} y2={0} stroke="#f59e0b" strokeWidth={3} />
          <line x1={-60} y1={20} x2={-46} y2={20} stroke="#334155" strokeWidth={3} />
          {/* Antenna / IR emitter */}
          {isIr ? (
            <g>
              <circle cx={46} cy={0} r={7} fill={active ? '#f43f5e' : '#334155'} stroke="#94a3b8" strokeWidth={1.5} />
              {active && (
                <path
                  d="M 54 -14 L 84 -32 L 84 32 L 54 14 Z"
                  fill="#f43f5e"
                  fillOpacity={0.18}
                  className="pointer-events-none"
                />
              )}
            </g>
          ) : (
            <g>
              <path d="M 10 -40 L 10 -56" stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
              <circle cx={10} cy={-56} r={3.5} fill={active ? '#38bdf8' : '#64748b'} />
            </g>
          )}
          {/* Concentric live radio waves when transmitting */}
          {active && !isIr && (
            <g className="pointer-events-none">
              <circle cx={10} cy={-56} r={18} fill="none" stroke="#38bdf8" strokeWidth={2} className="rf-wave-ring" />
              <circle cx={10} cy={-56} r={30} fill="none" stroke="#0284c7" strokeWidth={1.6} className="rf-wave-ring" style={{ animationDelay: '0.45s' }} />
            </g>
          )}
          <rect x={-46} y={-40} width={92} height={80} rx={8} fill="#0f172a" stroke={active ? (isIr ? '#f43f5e' : '#38bdf8') : '#475569'} strokeWidth={2} />
          <rect x={-36} y={-28} width={72} height={22} rx={4} fill={isIr ? '#4c0519' : '#082f49'} />
          <text x={0} y={-13} textAnchor="middle" fill={isIr ? '#fda4af' : '#7dd3fc'} fontSize={10} fontWeight={700} className="select-none font-mono">
            {isIr ? 'IR TX' : 'RF TX'}
          </text>
          <text x={0} y={11} textAnchor="middle" fill="#e2e8f0" fontSize={10.5} fontWeight={700} className="select-none font-mono">
            CH{ch} · #{properties.dataCode ?? 1}
          </text>
          <circle cx={-30} cy={26} r={3.5} fill={active ? '#34d399' : '#334155'} />
          <text x={-21} y={29} fill="#94a3b8" fontSize={7.5} fontWeight={600} className="select-none font-mono">
            {active ? 'ĐANG PHÁT' : 'CHỜ'}
          </text>
        </g>
      );
    }

    case 'rf_rx': {
      const protocol = properties.signalProtocol ?? 'rf';
      const ch = properties.channel ?? 1;
      const active = isSimulating && Boolean(simResult?.wirelessActive);
      const isIr = protocol === 'ir';
      return (
        <g>
          <line x1={-60} y1={-20} x2={-46} y2={-20} stroke="#ef4444" strokeWidth={3} />
          <line x1={-60} y1={20} x2={-46} y2={20} stroke="#334155" strokeWidth={3} />
          <line x1={46} y1={0} x2={60} y2={0} stroke="#10b981" strokeWidth={3} />
          {!isIr ? (
            <g>
              <path d="M -10 -40 L -10 -56" stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
              <circle cx={-10} cy={-56} r={3.5} fill={active ? '#34d399' : '#64748b'} />
            </g>
          ) : (
            <circle cx={-46} cy={0} r={6} fill={active ? '#34d399' : '#1e293b'} stroke="#94a3b8" strokeWidth={1.5} />
          )}
          <rect x={-46} y={-40} width={92} height={80} rx={8} fill="#1e293b" stroke={active ? '#10b981' : '#475569'} strokeWidth={2} />
          <rect x={-36} y={-28} width={72} height={22} rx={4} fill={active ? '#064e3b' : '#0f172a'} />
          <text x={0} y={-13} textAnchor="middle" fill={active ? '#6ee7b7' : '#cbd5e1'} fontSize={10} fontWeight={700} className="select-none font-mono">
            {isIr ? 'IR RX' : 'RF RX'}
          </text>
          <text x={0} y={11} textAnchor="middle" fill="#f8fafc" fontSize={10.5} fontWeight={700} className="select-none font-mono">
            CH{ch}{active ? ` → #${simResult?.receivedCode ?? 1}` : ''}
          </text>
          <circle cx={-30} cy={26} r={3.5} fill={active ? '#34d399' : '#475569'} />
          <text x={-21} y={29} fill={active ? '#6ee7b7' : '#94a3b8'} fontSize={7.5} fontWeight={600} className="select-none font-mono">
            {active ? 'OUT 5V' : 'OUT 0V'}
          </text>
        </g>
      );
    }

    case 'motor_dc': {
      const running = isSimulating && !isBurned && simResult?.status === 'running';
      const dir = simResult?.motorDirection ?? 'stop';
      const speed = simResult?.motorSpeed ?? 0;
      const spinDuration = `${Math.max(0.18, 1.25 / Math.max(0.2, speed)).toFixed(2)}s`;
      return (
        <g>
          <line x1={-20} y1={38} x2={-20} y2={60} stroke="#ef4444" strokeWidth={3} />
          <line x1={20} y1={38} x2={20} y2={60} stroke="#334155" strokeWidth={3} />
          <rect
            x={-38}
            y={-40}
            width={76}
            height={80}
            rx={16}
            fill={isBurned ? '#450a0a' : isOverheated ? '#7c2d12' : properties.customColor || '#334155'}
            stroke={isBurned ? '#dc2626' : isOverheated ? '#f97316' : '#64748b'}
            strokeWidth={2}
          />
          <circle cx={0} cy={-2} r={28} fill={isBurned ? '#1f1212' : running ? '#082f49' : '#0f172a'} stroke={isBurned ? '#dc2626' : running ? '#38bdf8' : '#64748b'} strokeWidth={2.5} />
          <g
            className={running ? 'motor-rotor-spin' : undefined}
            style={
              running
                ? { animationDuration: spinDuration, animationDirection: dir === 'ccw' ? 'reverse' : 'normal' }
                : undefined
            }
          >
            <path d="M 0 -2 L -7 -22 A 7 7 0 0 1 7 -22 Z" fill={isBurned ? '#7f1d1d' : running ? '#38bdf8' : '#94a3b8'} />
            <path d="M 0 -2 L 20 -9 A 7 7 0 0 1 20 5 Z" fill={isBurned ? '#7f1d1d' : running ? '#38bdf8' : '#94a3b8'} />
            <path d="M 0 -2 L 7 18 A 7 7 0 0 1 -7 18 Z" fill={isBurned ? '#7f1d1d' : running ? '#38bdf8' : '#94a3b8'} />
            <path d="M 0 -2 L -20 5 A 7 7 0 0 1 -20 -9 Z" fill={isBurned ? '#7f1d1d' : running ? '#38bdf8' : '#94a3b8'} />
          </g>
          <circle cx={0} cy={-2} r={9} fill="#0f172a" stroke="#e2e8f0" strokeWidth={1.5} />
          <text x={0} y={1} textAnchor="middle" fill="#f8fafc" fontSize={8} fontWeight={700} className="select-none font-mono">
            M
          </text>
          {properties.motorHead === 'pump' && (
            <g transform="translate(40, 0)">
              <rect x={-9} y={-12} width={20} height={24} rx={5} fill="#0284c7" stroke="#f8fafc" strokeWidth={1.3} />
              <line x1={11} y1={0} x2={16} y2={0} stroke="#0284c7" strokeWidth={4} />
              <line x1={2} y1={12} x2={2} y2={36} stroke="#0284c7" strokeWidth={4} />
              <text x={1} y={3} textAnchor="middle" fill="#ffffff" fontSize={7} fontWeight={700} className="select-none font-mono">
                BƠM
              </text>
              <text x={12} y={-6} textAnchor="middle" fill="#0369a1" fontSize={6} fontWeight={700} className="select-none font-mono">
                OUT
              </text>
              <text x={-7} y={26} textAnchor="middle" fill="#0369a1" fontSize={6} fontWeight={700} className="select-none font-mono">
                IN
              </text>
            </g>
          )}
          {renderSmokeOverlay()}
        </g>
      );
    }

    case 'buzzer': {
      const sounding = isSimulating && simResult?.status === 'on';
      return (
        <g>
          <line x1={-20} y1={28} x2={-20} y2={40} stroke="#ef4444" strokeWidth={3} />
          <line x1={20} y1={28} x2={20} y2={40} stroke="#334155" strokeWidth={3} />
          {sounding && (
            <g className="pointer-events-none">
              <circle cx={0} cy={0} r={32} fill="none" stroke="#f59e0b" strokeWidth={2} className="buzzer-wave" />
              <circle cx={0} cy={0} r={42} fill="none" stroke="#fbbf24" strokeWidth={1.4} className="buzzer-wave" style={{ animationDelay: '0.2s' }} />
            </g>
          )}
          <circle cx={0} cy={0} r={31} fill="#0f172a" stroke={sounding ? '#f59e0b' : '#475569'} strokeWidth={2.5} />
          <circle cx={0} cy={0} r={19} fill="#1e293b" stroke="#64748b" strokeWidth={1.5} />
          <circle cx={0} cy={0} r={7} fill={sounding ? '#fbbf24' : '#334155'} />
          <text x={-16} y={20} fill="#fca5a5" fontSize={9} fontWeight={700} className="select-none font-mono">+</text>
          <text x={12} y={20} fill="#cbd5e1" fontSize={9} fontWeight={700} className="select-none font-mono">-</text>
        </g>
      );
    }

    case 'speaker': {
      const band = properties.speakerBand ?? 'mid';
      const impedance = properties.impedance ?? 8;
      const sounding = isSimulating && !isBurned && simResult?.status === 'on';
      const accent = band === 'bass' ? '#0284c7' : band === 'treble' ? '#f59e0b' : '#10b981';
      const bandTag = band === 'bass' ? 'BASS' : band === 'treble' ? 'TREB' : 'MID';
      const pulseDur = band === 'bass' ? '0.45s' : band === 'treble' ? '0.14s' : '0.26s';
      return (
        <g>
          {/* Hai chân nối */}
          <line x1={-20} y1={42} x2={-20} y2={60} stroke="#ef4444" strokeWidth={3} strokeLinecap="round" />
          <line x1={20} y1={42} x2={20} y2={60} stroke="#334155" strokeWidth={3} strokeLinecap="round" />
          {/* Sóng âm tỏa ra khi phát */}
          {sounding && (
            <g className="pointer-events-none">
              <circle cx={0} cy={-4} r={34} fill="none" stroke={accent} strokeWidth={2} className="buzzer-wave" style={{ animationDuration: pulseDur }} />
              <circle cx={0} cy={-4} r={44} fill="none" stroke={accent} strokeWidth={1.3} className="buzzer-wave" style={{ animationDuration: pulseDur, animationDelay: '0.15s' }} />
            </g>
          )}
          {/* Thùng loa */}
          <rect
            x={-38}
            y={-42}
            width={76}
            height={84}
            rx={10}
            fill={isBurned ? '#450a0a' : '#0f172a'}
            stroke={sounding ? accent : '#475569'}
            strokeWidth={2.4}
          />
          {/* Vành & màng loa rung theo dải tần */}
          <g
            className={sounding ? 'speaker-cone-pulse' : undefined}
            style={sounding ? { animationDuration: pulseDur } : undefined}
          >
            <circle cx={0} cy={-6} r={26} fill="#1e293b" stroke="#64748b" strokeWidth={2} />
            <circle cx={0} cy={-6} r={19} fill="#334155" stroke={sounding ? accent : '#475569'} strokeWidth={1.6} />
            <circle cx={0} cy={-6} r={8.5} fill={sounding ? accent : '#0f172a'} stroke="#94a3b8" strokeWidth={1.2} />
          </g>
          {/* Nhãn dải tần & trở kháng */}
          <text x={0} y={34} textAnchor="middle" fill={accent} fontSize={8.5} fontWeight={800} className="select-none font-mono">
            {bandTag} · {impedance}Ω
          </text>
          <text x={-28} y={34} fill="#fca5a5" fontSize={8.5} fontWeight={700} className="select-none font-mono">+</text>
          <text x={24} y={34} fill="#cbd5e1" fontSize={8.5} fontWeight={700} className="select-none font-mono">-</text>
          {renderSmokeOverlay()}
        </g>
      );
    }

    case 'servo': {
      const angle = isSimulating ? (simResult?.servoAngle ?? properties.servoAngle ?? 90) : (properties.servoAngle ?? 90);
      const hornRot = angle - 90;
      return (
        <g>
          <line x1={-20} y1={36} x2={-20} y2={60} stroke="#ef4444" strokeWidth={3} />
          <line x1={0} y1={36} x2={0} y2={60} stroke="#f59e0b" strokeWidth={3} />
          <line x1={20} y1={36} x2={20} y2={60} stroke="#334155" strokeWidth={3} />
          <rect x={-44} y={-24} width={88} height={60} rx={6} fill="#0369a1" stroke="#38bdf8" strokeWidth={2} />
          <rect x={-50} y={-10} width={100} height={14} rx={2} fill="#0284c7" stroke="#0c4a6e" strokeWidth={1.2} />
          <circle cx={0} cy={-2} r={20} fill="#0c4a6e" stroke="#bae6fd" strokeWidth={1.5} />
          {/* Rotating white servo horn */}
          <g transform={`translate(0, -2) rotate(${hornRot})`} style={{ transition: 'transform 160ms ease' }}>
            <rect x={-6} y={-34} width={12} height={40} rx={6} fill="#f8fafc" stroke="#94a3b8" strokeWidth={1.4} />
            <circle cx={0} cy={-26} r={2.2} fill="#64748b" />
            <circle cx={0} cy={-16} r={2.2} fill="#64748b" />
          </g>
          <circle cx={0} cy={-2} r={5} fill="#0f172a" stroke="#e2e8f0" strokeWidth={1.5} />
          <text x={0} y={29} textAnchor="middle" fill="#e0f2fe" fontSize={9.5} fontWeight={700} className="select-none font-mono">
            {angle}°
          </text>
        </g>
      );
    }

    case 'ultrasonic': {
      const dist = properties.distanceCm ?? 120;
      const powered = isSimulating && simResult?.status === 'ok';
      return (
        <g>
          <line x1={-40} y1={28} x2={-40} y2={40} stroke="#ef4444" strokeWidth={3} />
          <line x1={-20} y1={28} x2={-20} y2={40} stroke="#f59e0b" strokeWidth={3} />
          <line x1={20} y1={28} x2={20} y2={40} stroke="#0284c7" strokeWidth={3} />
          <line x1={40} y1={28} x2={40} y2={40} stroke="#334155" strokeWidth={3} />
          {powered && (
            <path
              d="M -18 -42 Q 0 -64 18 -42"
              fill="none"
              stroke="#38bdf8"
              strokeWidth={1.8}
              strokeDasharray="4 4"
              className="pointer-events-none"
            />
          )}
          <rect x={-56} y={-34} width={112} height={64} rx={6} fill="#0284c7" stroke="#38bdf8" strokeWidth={2} />
          {/* Dual piezo transducer drums */}
          <circle cx={-28} cy={-2} r={20} fill="#e2e8f0" stroke="#64748b" strokeWidth={2} />
          <circle cx={-28} cy={-2} r={12} fill="#334155" />
          <circle cx={28} cy={-2} r={20} fill="#e2e8f0" stroke="#64748b" strokeWidth={2} />
          <circle cx={28} cy={-2} r={12} fill="#334155" />
          <rect x={-14} y={14} width={28} height={12} rx={2} fill="#0f172a" />
          <text x={0} y={23} textAnchor="middle" fill="#7dd3fc" fontSize={7.5} fontWeight={700} className="select-none font-mono">
            {dist}cm
          </text>
        </g>
      );
    }

    case 'water_tank': {
      const volL = properties.tankVolumeLiters ?? 1000;
      const elevM = properties.tankElevationM ?? 4;
      const pct = Math.max(0, Math.min(100, isSimulating ? (simResult?.waterLevelPct ?? properties.waterLevelPct ?? 70) : (properties.waterLevelPct ?? 70)));
      const innerH = 82;
      const fillH = Math.round((pct / 100) * innerH);
      const fillY = 44 - fillH;
      return (
        <g>
          {/* Pipe stubs */}
          <line x1={-64} y1={-32} x2={-44} y2={-32} stroke="#0284c7" strokeWidth={6} strokeLinecap="round" />
          <line x1={44} y1={36} x2={64} y2={36} stroke="#0284c7" strokeWidth={6} strokeLinecap="round" />
          {/* Tank body */}
          <rect x={-44} y={-44} width={88} height={92} rx={10} fill="#e2e8f0" stroke="#475569" strokeWidth={2.5} />
          <clipPath id={`tank-clip-${component.id}`}>
            <rect x={-41} y={-40} width={82} height={84} rx={8} />
          </clipPath>
          <g clipPath={`url(#tank-clip-${component.id})`}>
            <rect x={-41} y={fillY} width={82} height={fillH + 2} fill="#0284c7" fillOpacity={0.78} />
            <rect x={-41} y={fillY} width={82} height={4} fill="#38bdf8" fillOpacity={0.95} />
          </g>
          <line x1={-34} y1={-44} x2={34} y2={-44} stroke="#94a3b8" strokeWidth={4} strokeLinecap="round" />
          {/* Level readout */}
          <rect x={-26} y={-14} width={52} height={24} rx={5} fill="#0f172a" fillOpacity={0.82} />
          <text x={0} y={-3} textAnchor="middle" fill="#7dd3fc" fontSize={9} fontWeight={700} className="select-none font-mono">
            {Math.round(pct)}%
          </text>
          <text x={0} y={7} textAnchor="middle" fill="#e2e8f0" fontSize={7.2} fontWeight={600} className="select-none font-mono">
            {volL}L · {elevM}m
          </text>
        </g>
      );
    }

    case 'underground_tank': {
      const isInfinite = properties.infiniteSource !== false;
      const volL = properties.tankVolumeLiters ?? 2000;
      const depthM = Math.min(-0.5, properties.tankElevationM ?? -1.5);
      const rawPct = isSimulating
        ? (simResult?.waterLevelPct ?? properties.waterLevelPct ?? 100)
        : (properties.waterLevelPct ?? 100);
      const pct = isInfinite ? 100 : Math.max(0, Math.min(100, rawPct));
      const innerH = 72;
      const fillH = Math.round((pct / 100) * innerH);
      const fillY = 38 - fillH;
      return (
        <g>
          {/* Mặt đất phía trên bể ngầm */}
          <line x1={-60} y1={-36} x2={60} y2={-36} stroke="#92400e" strokeWidth={4} strokeLinecap="round" />
          <line x1={-56} y1={-41} x2={-46} y2={-36} stroke="#b45309" strokeWidth={1.6} />
          <line x1={-40} y1={-41} x2={-30} y2={-36} stroke="#b45309" strokeWidth={1.6} />
          <line x1={32} y1={-41} x2={42} y2={-36} stroke="#b45309" strokeWidth={1.6} />
          <line x1={48} y1={-41} x2={58} y2={-36} stroke="#b45309" strokeWidth={1.6} />
          {/* Nhãn BỂ NGẦM trên nắp bể */}
          <rect x={-32} y={-50} width={64} height={14} rx={3} fill="#78350f" />
          <text x={0} y={-40.5} textAnchor="middle" fill="#fef3c7" fontSize={7.2} fontWeight={700} className="select-none font-mono">
            {isInfinite ? 'BỂ NGẦM ∞' : 'BỂ NGẦM'}
          </text>
          {/* Chỉ có 1 cổng hút ra OUT */}
          <line x1={50} y1={12} x2={64} y2={12} stroke="#0369a1" strokeWidth={6} strokeLinecap="round" />
          {/* Thành bê tông bể nước ngầm */}
          <rect x={-50} y={-36} width={100} height={78} rx={6} fill="#cbd5e1" stroke="#78350f" strokeWidth={3} />
          <clipPath id={`utank-clip-${component.id}`}>
            <rect x={-46} y={-32} width={92} height={70} rx={4} />
          </clipPath>
          <g clipPath={`url(#utank-clip-${component.id})`}>
            <rect x={-46} y={fillY} width={92} height={fillH + 2} fill="#0369a1" fillOpacity={0.86} />
            <path
              d={`M -46 ${fillY + 2} Q -30 ${fillY - 2} -14 ${fillY + 2} T 18 ${fillY + 2} T 46 ${fillY + 2}`}
              fill="none"
              stroke="#7dd3fc"
              strokeWidth={2.5}
              strokeOpacity={0.9}
            />
            {isInfinite && (
              <path
                d="M -38 22 Q -20 17 0 22 T 38 22"
                fill="none"
                stroke="#bae6fd"
                strokeWidth={1.6}
                strokeOpacity={0.55}
              />
            )}
          </g>
          {/* Thông số trực tiếp */}
          <rect x={-32} y={-11} width={64} height={26} rx={5} fill="#0f172a" fillOpacity={0.84} />
          <text x={0} y={1} textAnchor="middle" fill="#7dd3fc" fontSize={isInfinite ? 11.5 : 9.2} fontWeight={700} className="select-none font-mono">
            {isInfinite ? '∞' : `${Math.round(pct)}%`}
          </text>
          <text x={0} y={11.5} textAnchor="middle" fill="#e2e8f0" fontSize={6.8} fontWeight={600} className="select-none font-mono">
            {isInfinite ? `Vô cực · ${depthM}m` : `${volL}L · ${depthM}m`}
          </text>
        </g>
      );
    }

    case 'solenoid_valve': {
      const open = isSimulating && Boolean(simResult?.valveOpen);
      return (
        <g>
          {/* Electrical coil pins */}
          <line x1={-16} y1={-56} x2={-16} y2={-34} stroke="#ef4444" strokeWidth={3} />
          <line x1={16} y1={-56} x2={16} y2={-34} stroke="#334155" strokeWidth={3} />
          {/* Pipe stubs */}
          <line x1={-56} y1={12} x2={-30} y2={12} stroke="#0284c7" strokeWidth={6} strokeLinecap="round" />
          <line x1={30} y1={12} x2={56} y2={12} stroke="#0284c7" strokeWidth={6} strokeLinecap="round" />
          {/* Solenoid coil box */}
          <rect
            x={-26}
            y={-36}
            width={52}
            height={28}
            rx={5}
            fill={open ? '#065f46' : '#1e293b'}
            stroke={open ? '#10b981' : '#64748b'}
            strokeWidth={2}
          />
          <text x={0} y={-19} textAnchor="middle" fill={open ? '#a7f3d0' : '#cbd5e1'} fontSize={8} fontWeight={700} className="select-none font-mono">
            {open ? 'MỞ' : `${properties.coilVoltage ?? 24}V`}
          </text>
          {/* Stem */}
          <line x1={0} y1={-8} x2={0} y2={8} stroke={open ? '#10b981' : '#94a3b8'} strokeWidth={4} />
          {/* Bow-tie valve body */}
          <polygon points="-28,-4 0,12 -28,28" fill={open ? '#0284c7' : '#64748b'} stroke="#0f172a" strokeWidth={1.6} />
          <polygon points="28,-4 0,12 28,28" fill={open ? '#0284c7' : '#64748b'} stroke="#0f172a" strokeWidth={1.6} />
          <circle cx={0} cy={12} r={5} fill={open ? '#38bdf8' : '#ef4444'} stroke="#ffffff" strokeWidth={1.2} />
        </g>
      );
    }

    case 'sprinkler_valve': {
      const openPct = properties.valveOpenPct ?? 100;
      const flowLph = isSimulating ? (simResult?.flowRateLph ?? 0) : 0;
      const spraying = isSimulating && flowLph > 1;
      return (
        <g>
          {/* Pipe stub */}
          <line x1={-56} y1={16} x2={-18} y2={16} stroke="#0284c7" strokeWidth={6} strokeLinecap="round" />
          {/* Animated spray fan when pressurized & open */}
          {spraying && (
            <g className="pointer-events-none">
              <path d="M -8 -24 L -34 -46 M -4 -26 L -14 -52 M 0 -27 L 0 -54 M 4 -26 L 14 -52 M 8 -24 L 34 -46" stroke="#38bdf8" strokeWidth={2} strokeDasharray="4 4" strokeLinecap="round" className="wire-flow-fwd" />
              <circle cx={0} cy={-38} r={22} fill="#38bdf8" fillOpacity={0.12} />
            </g>
          )}
          {/* Valve body */}
          <rect x={-20} y={4} width={40} height={24} rx={5} fill={openPct > 0 ? '#0369a1' : '#475569'} stroke="#0f172a" strokeWidth={1.8} />
          {/* Riser & nozzle head */}
          <rect x={-6} y={-22} width={12} height={26} rx={2} fill="#64748b" stroke="#0f172a" strokeWidth={1.4} />
          <polygon points="-14,-22 14,-22 8,-30 -8,-30" fill={spraying ? '#0ea5e9' : '#334155'} stroke="#0f172a" strokeWidth={1.4} />
          {/* Manual valve handle */}
          <line x1={-16} y1={-4} x2={16} y2={-4} stroke={openPct > 0 ? '#ef4444' : '#94a3b8'} strokeWidth={3.5} strokeLinecap="round" />
          <text x={0} y={19} textAnchor="middle" fill="#f8fafc" fontSize={7.8} fontWeight={700} className="select-none font-mono">
            Ø{properties.nozzleOrificeMm ?? 2.5}
          </text>
        </g>
      );
    }

    case 'float_switch': {
      const mode = properties.floatMode === 'drain' ? 'drain' : 'fill';
      const low = properties.floatLowPct ?? 30;
      const high = properties.floatHighPct ?? 90;
      const lvl = isSimulating
        ? (simResult?.waterLevelPct ?? properties.waterLevelPct ?? 50)
        : (properties.waterLevelPct ?? 50);
      const noClosed = isSimulating
        ? simResult?.status === 'closed'
        : mode === 'fill'
          ? lvl < high
          : lvl > low;
      // Vị trí phao nổi di chuyển dọc theo mực nước
      const buoyY = 34 - Math.max(0, Math.min(100, lvl)) * 0.24;
      const badgeLabel = mode === 'fill'
        ? (noClosed ? 'CẤP BƠM' : 'ĐẦY · NGẮT')
        : (noClosed ? 'ĐỦ NƯỚC' : 'CẠN · NGẮT');
      return (
        <g>
          {/* Vỏ công tắc phao trên */}
          <rect x={-44} y={-40} width={88} height={46} rx={7} fill="#0f172a" stroke={noClosed ? '#10b981' : '#64748b'} strokeWidth={1.8} />
          {/* Đèn trạng thái */}
          <circle cx={-34} cy={-30} r={3.5} fill={noClosed ? '#10b981' : '#f59e0b'} />
          <text x={4} y={-28} textAnchor="middle" fill="#e2e8f0" fontSize={7.2} fontWeight={700} className="select-none font-mono">
            {mode === 'fill' ? 'CHỐNG TRÀN' : 'CHỐNG CẠN'}
          </text>
          {/* Chân dẫn nội bộ COM -> NO / NC */}
          <line x1={-52} y1={-16} x2={-22} y2={-16} stroke="#94a3b8" strokeWidth={2.4} />
          <line x1={26} y1={-26} x2={52} y2={-26} stroke={noClosed ? '#10b981' : '#64748b'} strokeWidth={2.4} />
          <line x1={26} y1={-2} x2={52} y2={-2} stroke={!noClosed ? '#38bdf8' : '#64748b'} strokeWidth={2.4} />
          {/* Điểm tiếp xúc */}
          <circle cx={-22} cy={-16} r={3.2} fill="#f8fafc" stroke="#334155" strokeWidth={1.2} />
          <circle cx={26} cy={-26} r={3} fill={noClosed ? '#10b981' : '#475569'} />
          <circle cx={26} cy={-2} r={3} fill={!noClosed ? '#38bdf8' : '#475569'} />
          {/* Lưỡi tiếp điểm đảo giữa NO và NC */}
          <line
            x1={-22}
            y1={-16}
            x2={25}
            y2={noClosed ? -26 : -2}
            stroke={noClosed ? '#34d399' : '#7dd3fc'}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <text x={1} y={-10} textAnchor="middle" fill={noClosed ? '#6ee7b7' : '#bae6fd'} fontSize={6.5} fontWeight={700} className="select-none font-mono">
            {badgeLabel}
          </text>
          {/* Ống thước mực nước & phao nổi phía dưới */}
          <line x1={-16} y1={6} x2={-16} y2={38} stroke="#64748b" strokeWidth={2} strokeDasharray="3 2" />
          <rect x={-4} y={8} width={44} height={32} rx={5} fill="#e0f2fe" fillOpacity={0.9} stroke="#0369a1" strokeWidth={1.5} />
          <rect
            x={-2.5}
            y={40 - Math.max(2, (Math.max(0, Math.min(100, lvl)) / 100) * 30)}
            width={41}
            height={Math.max(2, (Math.max(0, Math.min(100, lvl)) / 100) * 30)}
            rx={3}
            fill="#0284c7"
            fillOpacity={0.78}
          />
          {/* Quả phao cam nổi trên mặt nước */}
          <line x1={-16} y1={6} x2={-16} y2={buoyY} stroke="#334155" strokeWidth={1.8} />
          <circle cx={-16} cy={buoyY} r={7.5} fill="#f97316" stroke="#7c2d12" strokeWidth={1.5} />
          <circle cx={-18} cy={buoyY - 2} r={2} fill="#fed7aa" />
          {/* Chữ hiển thị mực nước % */}
          <text x={18} y={28} textAnchor="middle" fill="#0f172a" fontSize={8.5} fontWeight={700} className="select-none font-mono">
            {Math.round(lvl)}%
          </text>
          {/* Mốc ngưỡng thấp / cao nhỏ gọn */}
          <text x={18} y={48} textAnchor="middle" fill="#475569" fontSize={6.5} fontWeight={600} className="select-none font-mono">
            {low}%–{high}%
          </text>
        </g>
      );
    }

    case 'ground_pe': {
      const rOhm = properties.groundResistanceOhm ?? 4;
      const gType = properties.groundType ?? 'pe';
      const strokeColor = gType === 'pe' ? '#16a34a' : gType === 'neutral' ? '#0284c7' : '#475569';
      const badgeColor = gType === 'pe' ? '#eab308' : strokeColor;
      return (
        <g>
          {/* Thanh dây nối đất màu vàng-xanh chuẩn PE */}
          <line x1={0} y1={-40} x2={0} y2={-4} stroke={strokeColor} strokeWidth={4} strokeLinecap="round" />
          {gType === 'pe' && (
            <line x1={0} y1={-36} x2={0} y2={-6} stroke="#facc15" strokeWidth={2} strokeDasharray="6 6" strokeLinecap="round" />
          )}
          <circle cx={0} cy={-4} r={5} fill="#0f172a" stroke={badgeColor} strokeWidth={1.8} />
          {/* 3 vạch tiếp địa giảm dần */}
          <line x1={-24} y1={2} x2={24} y2={2} stroke={strokeColor} strokeWidth={3.6} strokeLinecap="round" />
          <line x1={-16} y1={11} x2={16} y2={11} stroke={strokeColor} strokeWidth={3.2} strokeLinecap="round" />
          <line x1={-8} y1={20} x2={8} y2={20} stroke={strokeColor} strokeWidth={2.8} strokeLinecap="round" />
          <rect x={-26} y={26} width={52} height={15} rx={4} fill="#0f172a" fillOpacity={0.88} />
          <text x={0} y={36.5} textAnchor="middle" fill={gType === 'pe' ? '#86efac' : '#cbd5e1'} fontSize={8} fontWeight={700} className="select-none font-mono">
            {gType.toUpperCase()} {rOhm}Ω
          </text>
        </g>
      );
    }

    case 'plc_unit': {
      const running = isSimulating && properties.plcRunning !== false;
      const isFull = getComponentPinMode(component) === 'full';
      const spec = isFull ? getFullPinoutSpec('plc_unit') : undefined;
      if (isFull && spec) {
        const bw = spec.width;
        const bh = spec.height;
        return (
          <g>
            {spec.pins.map((p) => {
              const isLeft = p.x < 0;
              const role = resolvePinRole(p);
              const color = role === 'power' ? '#ef4444' : role === 'gnd' ? '#475569' : role === 'nc' ? '#94a3b8' : isLeft ? '#0284c7' : '#d97706';
              return (
                <line
                  key={`plcf-l-${p.id}`}
                  x1={isLeft ? -bw / 2 : bw / 2}
                  y1={p.y}
                  x2={p.x}
                  y2={p.y}
                  stroke={color}
                  strokeWidth={role === 'nc' ? 1.8 : 2.5}
                  strokeDasharray={role === 'nc' ? '2 2' : undefined}
                />
              );
            })}
            <rect x={-bw / 2} y={-bh / 2} width={bw} height={bh} rx={8} fill="#1e293b" stroke="#475569" strokeWidth={2.2} />
            {spec.pins.map((p) => {
              const isLeft = p.x < 0;
              const role = resolvePinRole(p);
              const isOut = p.id.startsWith('qx');
              const isIn = p.id.startsWith('ix');
              const outHi = isOut && isSimulating && Boolean(simResult?.plcOutputs?.[`%QX0.${p.id.slice(2)}`]);
              const inHi = isIn && isSimulating && (simResult?.pinVoltages[p.id] ?? 0) >= 10;
              return (
                <g key={`plcf-t-${p.id}`}>
                  {(isIn || isOut) && (
                    <circle
                      cx={isLeft ? -bw / 2 + 10 : bw / 2 - 10}
                      cy={p.y}
                      r={2.8}
                      fill={outHi ? '#f59e0b' : inHi ? '#22c55e' : '#334155'}
                      stroke="#64748b"
                      strokeWidth={0.7}
                    />
                  )}
                  <text
                    x={isLeft ? -bw / 2 + (isIn ? 16 : 6) : bw / 2 - (isOut ? 16 : 6)}
                    y={p.y + 2.6}
                    textAnchor={isLeft ? 'start' : 'end'}
                    fontSize={6.8}
                    fontWeight={700}
                    fill={role === 'power' ? '#fca5a5' : role === 'gnd' ? '#cbd5e1' : role === 'nc' ? '#94a3b8' : isOut ? '#fcd34d' : '#93c5fd'}
                    className="select-none font-mono"
                  >
                    {p.label}
                  </text>
                </g>
              );
            })}
            <rect x={-bw / 2 + 24} y={-bh / 2 + 10} width={bw - 48} height={24} rx={4} fill="#312e81" />
            <text x={0} y={-bh / 2 + 26} textAnchor="middle" fill="#e0e7ff" fontSize={9} fontWeight={800} className="select-none font-mono">
              PLC 20P
            </text>
            <circle cx={-18} cy={-8} r={3.5} fill={running ? '#22c55e' : '#64748b'} />
            <text x={-10} y={-5} fill="#cbd5e1" fontSize={7} fontWeight={700} className="select-none font-mono">PWR</text>
            <circle cx={-18} cy={8} r={3.5} fill={running ? '#38bdf8' : '#f59e0b'} />
            <text x={-10} y={11} fill="#cbd5e1" fontSize={7} fontWeight={700} className="select-none font-mono">{running ? 'RUN' : 'STOP'}</text>
            <text x={0} y={bh / 2 - 14} textAnchor="middle" fill="#94a3b8" fontSize={6.5} fontWeight={700} className="select-none font-mono">
              IEC 61131-3 · 24VDC
            </text>
          </g>
        );
      }
      const inPins = ['ix0', 'ix1', 'ix2', 'ix3'];
      const outPins = ['qx0', 'qx1', 'qx2', 'qx3'];
      return (
        <g>
          {/* Chân nguồn & I/O bên trái */}
          {[-60, -40, -10, 10, 30, 50].map((py, idx) => (
            <line
              key={`plcl-${idx}`}
              x1={-80}
              y1={py}
              x2={-72}
              y2={py}
              stroke={idx === 0 ? '#ef4444' : idx === 1 ? '#334155' : '#0284c7'}
              strokeWidth={2.6}
            />
          ))}
          {/* Chân ngõ ra %QX bên phải */}
          {[-30, -10, 10, 30].map((py, idx) => (
            <line key={`plcr-${idx}`} x1={72} y1={py} x2={80} y2={py} stroke="#d97706" strokeWidth={2.6} />
          ))}
          {/* Vỏ PLC công nghiệp */}
          <rect x={-72} y={-76} width={144} height={152} rx={8} fill="#1e293b" stroke="#475569" strokeWidth={2.2} />
          <rect x={-64} y={-68} width={128} height={24} rx={4} fill="#312e81" />
          <text x={0} y={-52} textAnchor="middle" fill="#e0e7ff" fontSize={10.5} fontWeight={800} className="select-none font-mono">
            PLC COMPACT
          </text>
          {/* Đèn trạng thái PWR / RUN */}
          <circle cx={-48} cy={-32} r={3.5} fill={running ? '#22c55e' : '#64748b'} />
          <text x={-40} y={-29} fill="#cbd5e1" fontSize={7.5} fontWeight={700} className="select-none font-mono">
            PWR
          </text>
          <circle cx={-8} cy={-32} r={3.5} fill={running ? '#38bdf8' : '#f59e0b'} />
          <text x={0} y={-29} fill="#cbd5e1" fontSize={7.5} fontWeight={700} className="select-none font-mono">
            {running ? 'RUN' : 'STOP'}
          </text>
          {/* Nhãn %IX0.0..0.3 */}
          {inPins.map((pinId, idx) => {
            const v = simResult?.pinVoltages[pinId] ?? 0;
            const hi = isSimulating && v >= 10;
            const py = -10 + idx * 20;
            return (
              <g key={pinId}>
                <circle cx={-58} cy={py} r={3} fill={hi ? '#22c55e' : '#334155'} stroke="#64748b" strokeWidth={0.8} />
                <text x={-50} y={py + 3} fill="#93c5fd" fontSize={8} fontWeight={700} className="select-none font-mono">
                  I0.{idx}
                </text>
              </g>
            );
          })}
          {/* Nhãn %QX0.0..0.3 */}
          {outPins.map((pinId, idx) => {
            const qKey = `%QX0.${idx}`;
            const hi = isSimulating && Boolean(simResult?.plcOutputs?.[qKey]);
            const py = -30 + idx * 20;
            return (
              <g key={pinId}>
                <text x={48} y={py + 3} textAnchor="end" fill="#fcd34d" fontSize={8} fontWeight={700} className="select-none font-mono">
                  Q0.{idx}
                </text>
                <circle cx={58} cy={py} r={3.2} fill={hi ? '#f59e0b' : '#334155'} stroke="#64748b" strokeWidth={0.8} />
              </g>
            );
          })}
          {/* Thanh gá DIN phía dưới */}
          <rect x={-56} y={58} width={112} height={11} rx={3} fill="#0f172a" stroke="#334155" strokeWidth={1} />
          <text x={0} y={66.5} textAnchor="middle" fill="#94a3b8" fontSize={7} fontWeight={700} className="select-none font-mono">
            IEC 61131-3 · 24VDC
          </text>
        </g>
      );
    }

    default:
      return (
        <ExtraPartSymbol
          component={component}
          simResult={simResult}
          isSimulating={isSimulating}
          onToggleSwitch={onToggleSwitch}
        />
      );
  }
};

import React from 'react';
import { formatResistance } from '../../engine/componentMeta';
import { getNtcResistance } from '../../engine/physics';
import {
  getComponentPinMode,
  getFullPinoutSpec,
  resolvePinRole,
} from '../../engine/pinoutCatalog';
import type {
  CircuitComponent,
  ComponentSimulationResult,
  ComponentType,
} from '../../engine/types';
import { CatalogMiniPartIcon, CatalogPartSymbol } from './CatalogPartSymbol';

interface ExtraPartSymbolProps {
  component: CircuitComponent;
  simResult?: ComponentSimulationResult;
  isSimulating: boolean;
  onToggleSwitch?: (id: string) => void;
}

/** Biểu tượng SVG (xuyên lỗ THT) cho 20 linh kiện AC/DC mở rộng */
export const ExtraPartSymbol: React.FC<ExtraPartSymbolProps> = ({
  component,
  simResult,
  isSimulating,
  onToggleSwitch,
}) => {
  const { type, properties, rotation } = component;
  const isBurned = Boolean(properties.burned || simResult?.thermalState === 'burned');

  switch (type) {
    case 'diode_zener': {
      const vz = properties.zenerVoltage ?? 5.1;
      const isOn = isSimulating && !isBurned && simResult?.status === 'on';
      return (
        <g>
          <line x1={-60} y1={0} x2={-28} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <line x1={28} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <rect x={-28} y={-13} width={56} height={26} rx={5} fill={isBurned ? '#450a0a' : '#f97316'} stroke={isOn ? '#38bdf8' : '#9a3412'} strokeWidth={isOn ? 2.5 : 1.5} />
          {/* Ký hiệu Zener có hai ngạnh gập ở vạch Cathode */}
          <path d="M -10 -7 L 4 0 L -10 7 Z" fill="#0f172a" />
          <path d="M 1 -9 L 6 -6 L 6 6 L 11 9" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" />
          <g transform={`translate(0, -24) rotate(${-rotation})`}>
            <text x={0} y={3} textAnchor="middle" style={{ paintOrder: 'stroke' }} className="fill-slate-700 stroke-slate-50 stroke-[3px] dark:fill-slate-200 dark:stroke-slate-950 font-mono select-none" fontSize={10} fontWeight={700}>
              Zener {vz}V
            </text>
          </g>
        </g>
      );
    }

    case 'diode_schottky': {
      const isOn = isSimulating && !isBurned && simResult?.status === 'on';
      return (
        <g>
          <line x1={-60} y1={0} x2={-28} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <line x1={28} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <rect x={-28} y={-13} width={56} height={26} rx={5} fill={isBurned ? '#450a0a' : '#1e293b'} stroke={isOn ? '#34d399' : '#64748b'} strokeWidth={isOn ? 2.5 : 1.5} />
          <rect x={14} y={-12} width={6} height={24} fill="#cbd5e1" />
          {/* Ký hiệu vạch chữ S đặc trưng của Diode Schottky */}
          <path d="M -12 -7 L 2 0 L -12 7 Z" fill={isOn ? '#34d399' : '#e2e8f0'} />
          <path d="M 1 -8 L 1 -5 L 5 -5 L 5 5 L 9 5 L 9 8" fill="none" stroke={isOn ? '#34d399' : '#e2e8f0'} strokeWidth={2} strokeLinecap="round" />
          <g transform={`translate(0, -24) rotate(${-rotation})`}>
            <text x={0} y={3} textAnchor="middle" style={{ paintOrder: 'stroke' }} className="fill-slate-700 stroke-slate-50 stroke-[3px] dark:fill-slate-200 dark:stroke-slate-950 font-mono select-none" fontSize={9.5} fontWeight={700}>
              Schottky 0.25V
            </text>
          </g>
        </g>
      );
    }

    case 'bridge_rectifier': {
      const active = isSimulating && !isBurned && simResult?.status === 'ok';
      return (
        <g>
          <line x1={-60} y1={-20} x2={-42} y2={-20} stroke="#f59e0b" strokeWidth={3} />
          <line x1={-60} y1={20} x2={-42} y2={20} stroke="#f59e0b" strokeWidth={3} />
          <line x1={42} y1={-20} x2={60} y2={-20} stroke="#ef4444" strokeWidth={3} />
          <line x1={42} y1={20} x2={60} y2={20} stroke="#334155" strokeWidth={3} />
          <rect x={-42} y={-36} width={84} height={72} rx={8} fill={isBurned ? '#450a0a' : '#0f172a'} stroke={active ? '#10b981' : '#64748b'} strokeWidth={2.2} />
          <polygon points="0,-24 22,0 0,24 -22,0" fill="none" stroke={active ? '#34d399' : '#94a3b8'} strokeWidth={1.8} />
          <text x={-30} y={-16} fill="#fbbf24" fontSize={9} fontWeight={700} className="select-none font-mono">~</text>
          <text x={-30} y={23} fill="#fbbf24" fontSize={9} fontWeight={700} className="select-none font-mono">~</text>
          <text x={28} y={-16} textAnchor="end" fill="#f87171" fontSize={10} fontWeight={700} className="select-none font-mono">+</text>
          <text x={28} y={23} textAnchor="end" fill="#cbd5e1" fontSize={11} fontWeight={700} className="select-none font-mono">-</text>
          <text x={0} y={4} textAnchor="middle" fill="#e2e8f0" fontSize={8} fontWeight={700} className="select-none font-mono">DB107</text>
        </g>
      );
    }

    case 'pnp': {
      const mode = simResult?.status;
      const conducting = isSimulating && !isBurned && (mode === 'active' || mode === 'saturated');
      return (
        <g>
          <line x1={-20} y1={16} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <line x1={0} y1={16} x2={0} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <line x1={20} y1={16} x2={20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <path d="M -30 16 L -30 -12 A 30 22 0 0 1 30 -12 L 30 16 Z" fill={isBurned ? '#450a0a' : '#1e293b'} stroke={conducting ? '#38bdf8' : '#64748b'} strokeWidth={2.2} />
          <text x={0} y={-4} textAnchor="middle" fill={conducting ? '#7dd3fc' : '#f8fafc'} fontSize={10} fontWeight={700} className="select-none font-mono">PNP</text>
          <text x={-20} y={11} textAnchor="middle" fill="#94a3b8" fontSize={7.5} className="select-none font-mono">E</text>
          <text x={0} y={11} textAnchor="middle" fill="#94a3b8" fontSize={7.5} className="select-none font-mono">B</text>
          <text x={20} y={11} textAnchor="middle" fill="#94a3b8" fontSize={7.5} className="select-none font-mono">C</text>
        </g>
      );
    }

    case 'mosfet_n': {
      const isOn = isSimulating && !isBurned && simResult?.status === 'on';
      return (
        <g>
          <line x1={-20} y1={18} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <line x1={0} y1={18} x2={0} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <line x1={20} y1={18} x2={20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          {/* Tấm tản nhiệt kim loại TO-220 */}
          <rect x={-32} y={-34} width={64} height={22} rx={3} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.5} />
          <circle cx={0} cy={-23} r={5.5} fill="#475569" />
          <rect x={-34} y={-14} width={68} height={34} rx={4} fill={isBurned ? '#450a0a' : '#0f172a'} stroke={isOn ? '#10b981' : '#64748b'} strokeWidth={2.2} />
          <text x={0} y={0} textAnchor="middle" fill={isOn ? '#6ee7b7' : '#f8fafc'} fontSize={8.5} fontWeight={700} className="select-none font-mono">IRLZ44N</text>
          <text x={-20} y={14} textAnchor="middle" fill="#fbbf24" fontSize={7.5} className="select-none font-mono">G</text>
          <text x={0} y={14} textAnchor="middle" fill="#94a3b8" fontSize={7.5} className="select-none font-mono">D</text>
          <text x={20} y={14} textAnchor="middle" fill="#94a3b8" fontSize={7.5} className="select-none font-mono">S</text>
        </g>
      );
    }

    case 'optocoupler': {
      const isOn = isSimulating && !isBurned && simResult?.status === 'on';
      const isFull = getComponentPinMode(component) === 'full';
      const spec = isFull ? getFullPinoutSpec('optocoupler') : undefined;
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
                  key={`optf-l-${p.id}`}
                  x1={isLeft ? -bw / 2 : bw / 2}
                  y1={p.y}
                  x2={p.x}
                  y2={p.y}
                  stroke={role === 'gnd' ? '#475569' : '#38bdf8'}
                  strokeWidth={2.5}
                />
              );
            })}
            <rect x={-bw / 2} y={-bh / 2} width={bw} height={bh} rx={6} fill={isBurned ? '#450a0a' : '#1e293b'} stroke={isOn ? '#38bdf8' : '#64748b'} strokeWidth={2.2} />
            {spec.pins.map((p) => {
              const isLeft = p.x < 0;
              const role = resolvePinRole(p);
              return (
                <text
                  key={`optf-t-${p.id}`}
                  x={isLeft ? -bw / 2 + 6 : bw / 2 - 6}
                  y={p.y + 2.8}
                  textAnchor={isLeft ? 'start' : 'end'}
                  fontSize={7}
                  fontWeight={700}
                  fill={role === 'gnd' ? '#cbd5e1' : '#bae6fd'}
                  className="select-none font-mono"
                >
                  {p.label}
                </text>
              );
            })}
            <path d={`M -9 ${-bh / 2} A 9 9 0 0 0 9 ${-bh / 2}`} fill="#0f172a" stroke="#64748b" strokeWidth={1.4} />
            <line x1={0} y1={-bh / 2 + 12} x2={0} y2={bh / 2 - 10} stroke="#38bdf8" strokeWidth={1.1} strokeDasharray="3 3" opacity={0.7} />
            <text x={0} y={-4} textAnchor="middle" fill="#f8fafc" fontSize={8.5} fontWeight={700} className="select-none font-mono">PC817</text>
            <text x={0} y={8} textAnchor="middle" fill={isOn ? '#fde047' : '#94a3b8'} fontSize={6.2} fontWeight={600} className="select-none font-mono">
              DIP-4
            </text>
            <circle cx={0} cy={22} r={3} fill={isOn ? '#34d399' : '#334155'} />
          </g>
        );
      }
      return (
        <g>
          <line x1={-60} y1={-20} x2={-40} y2={-20} stroke="#ef4444" strokeWidth={3} />
          <line x1={-60} y1={20} x2={-40} y2={20} stroke="#334155" strokeWidth={3} />
          <line x1={40} y1={-20} x2={60} y2={-20} stroke="#0284c7" strokeWidth={3} />
          <line x1={40} y1={20} x2={60} y2={20} stroke="#334155" strokeWidth={3} />
          <rect x={-40} y={-32} width={80} height={64} rx={6} fill={isBurned ? '#450a0a' : '#1e293b'} stroke={isOn ? '#38bdf8' : '#64748b'} strokeWidth={2.2} />
          {/* Vạch cách ly quang */}
          <line x1={0} y1={-28} x2={0} y2={28} stroke="#38bdf8" strokeWidth={1.2} strokeDasharray="3 3" opacity={0.7} />
          {/* Biểu tượng LED nội */}
          <path d="M -24 -10 L -14 -10 L -19 4 Z" fill={isOn ? '#f97316' : '#64748b'} />
          <line x1={-24} y1={5} x2={-14} y2={5} stroke="#94a3b8" strokeWidth={2} />
          {/* Biểu tượng mũi tên ánh sáng */}
          <line x1={-10} y1={-4} x2={8} y2={-4} stroke={isOn ? '#fde047' : '#475569'} strokeWidth={1.6} />
          <line x1={-10} y1={4} x2={8} y2={4} stroke={isOn ? '#fde047' : '#475569'} strokeWidth={1.6} />
          {/* Transistor thu */}
          <line x1={14} y1={-12} x2={14} y2={12} stroke={isOn ? '#34d399' : '#94a3b8'} strokeWidth={2.4} />
          <line x1={14} y1={-6} x2={26} y2={-14} stroke={isOn ? '#34d399' : '#94a3b8'} strokeWidth={2} />
          <line x1={14} y1={6} x2={26} y2={14} stroke={isOn ? '#34d399' : '#94a3b8'} strokeWidth={2} />
          <text x={0} y={-21} textAnchor="middle" fill="#cbd5e1" fontSize={7.5} fontWeight={700} className="select-none font-mono">PC817</text>
        </g>
      );
    }

    case 'scr': {
      const isOn = isSimulating && !isBurned && (simResult?.status === 'on' || properties.latched);
      return (
        <g>
          <line x1={-20} y1={18} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <line x1={0} y1={18} x2={0} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <line x1={20} y1={18} x2={20} y2={40} stroke="#f59e0b" strokeWidth={3} />
          <rect x={-32} y={-28} width={64} height={46} rx={5} fill={isBurned ? '#450a0a' : '#0f172a'} stroke={isOn ? '#f97316' : '#64748b'} strokeWidth={2.2} />
          <circle cx={0} cy={-16} r={3.5} fill={isOn ? '#f97316' : '#334155'} />
          <text x={0} y={-1} textAnchor="middle" fill={isOn ? '#fdba74' : '#f8fafc'} fontSize={10} fontWeight={700} className="select-none font-mono">SCR</text>
          <text x={-20} y={13} textAnchor="middle" fill="#94a3b8" fontSize={7.5} className="select-none font-mono">A</text>
          <text x={0} y={13} textAnchor="middle" fill="#94a3b8" fontSize={7.5} className="select-none font-mono">K</text>
          <text x={20} y={13} textAnchor="middle" fill="#fbbf24" fontSize={7.5} className="select-none font-mono">G</text>
        </g>
      );
    }

    case 'triac': {
      const isOn = isSimulating && !isBurned && simResult?.status === 'on';
      return (
        <g>
          <line x1={-20} y1={18} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <line x1={0} y1={18} x2={0} y2={40} stroke="#94a3b8" strokeWidth={3} />
          <line x1={20} y1={18} x2={20} y2={40} stroke="#f59e0b" strokeWidth={3} />
          <rect x={-32} y={-32} width={64} height={18} rx={3} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.5} />
          <rect x={-34} y={-14} width={68} height={34} rx={4} fill={isBurned ? '#450a0a' : '#1e293b'} stroke={isOn ? '#a78bfa' : '#64748b'} strokeWidth={2.2} />
          <text x={0} y={0} textAnchor="middle" fill={isOn ? '#ddd6fe' : '#f8fafc'} fontSize={9.5} fontWeight={700} className="select-none font-mono">TRIAC</text>
          <text x={-20} y={14} textAnchor="middle" fill="#94a3b8" fontSize={6.8} className="select-none font-mono">T1</text>
          <text x={0} y={14} textAnchor="middle" fill="#94a3b8" fontSize={6.8} className="select-none font-mono">T2</text>
          <text x={20} y={14} textAnchor="middle" fill="#fbbf24" fontSize={7.5} className="select-none font-mono">G</text>
        </g>
      );
    }

    case 'reg_78xx': {
      const vOut = properties.outputVoltage === 12 ? 12 : 5;
      const active = isSimulating && !isBurned && simResult?.status === 'ok';
      const isFull = getComponentPinMode(component) === 'full';
      const spec = isFull ? getFullPinoutSpec('reg_78xx') : undefined;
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
                  key={`78f-l-${p.id}`}
                  x1={isLeft ? -bw / 2 : bw / 2}
                  y1={p.y}
                  x2={p.x}
                  y2={p.y}
                  stroke={role === 'power' ? '#ef4444' : '#475569'}
                  strokeWidth={2.6}
                />
              );
            })}
            <rect x={-bw / 2} y={-bh / 2} width={bw} height={16} rx={3} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.4} />
            <rect x={-bw / 2} y={-bh / 2 + 14} width={bw} height={bh - 14} rx={5} fill={isBurned ? '#450a0a' : '#0f172a'} stroke={active ? '#10b981' : '#64748b'} strokeWidth={2.2} />
            {spec.pins.map((p) => {
              const isLeft = p.x < 0;
              const role = resolvePinRole(p);
              return (
                <text
                  key={`78f-t-${p.id}`}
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
            <text x={0} y={2} textAnchor="middle" fill={active ? '#6ee7b7' : '#f8fafc'} fontSize={9.5} fontWeight={700} className="select-none font-mono">
              LM78{vOut === 12 ? '12' : '05'}
            </text>
            <text x={0} y={14} textAnchor="middle" fill="#94a3b8" fontSize={6.5} className="select-none font-mono">
              TO-220 · {vOut}V
            </text>
          </g>
        );
      }
      return (
        <g>
          <line x1={-60} y1={0} x2={-42} y2={0} stroke="#ef4444" strokeWidth={3} />
          <line x1={0} y1={22} x2={0} y2={40} stroke="#334155" strokeWidth={3} />
          <line x1={42} y1={0} x2={60} y2={0} stroke="#10b981" strokeWidth={3} />
          <rect x={-42} y={-34} width={84} height={18} rx={3} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.4} />
          <rect x={-42} y={-18} width={84} height={42} rx={5} fill={isBurned ? '#450a0a' : '#0f172a'} stroke={active ? '#10b981' : '#64748b'} strokeWidth={2.2} />
          <text x={0} y={-1} textAnchor="middle" fill={active ? '#6ee7b7' : '#f8fafc'} fontSize={11} fontWeight={700} className="select-none font-mono">
            LM78{vOut === 12 ? '12' : '05'}
          </text>
          <text x={0} y={14} textAnchor="middle" fill="#94a3b8" fontSize={8} className="select-none font-mono">
            OUT {vOut}V
          </text>
        </g>
      );
    }

    case 'ic_555': {
      const freq = properties.oscFreqHz ?? 1;
      const high = isSimulating && !isBurned && simResult?.status === 'high';
      const isFull = getComponentPinMode(component) === 'full';
      const spec = isFull ? getFullPinoutSpec('ic_555') : undefined;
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
                  key={`555-l-${p.id}`}
                  x1={isLeft ? -bw / 2 : bw / 2}
                  y1={p.y}
                  x2={p.x}
                  y2={p.y}
                  stroke={role === 'power' ? '#ef4444' : role === 'gnd' ? '#475569' : '#38bdf8'}
                  strokeWidth={2.5}
                />
              );
            })}
            <rect x={-bw / 2} y={-bh / 2} width={bw} height={bh} rx={6} fill={isBurned ? '#450a0a' : '#1e293b'} stroke={high ? '#38bdf8' : '#64748b'} strokeWidth={2.2} />
            {spec.pins.map((p) => {
              const isLeft = p.x < 0;
              const role = resolvePinRole(p);
              return (
                <text
                  key={`555-t-${p.id}`}
                  x={isLeft ? -bw / 2 + 6 : bw / 2 - 6}
                  y={p.y + 2.6}
                  textAnchor={isLeft ? 'start' : 'end'}
                  fontSize={6.6}
                  fontWeight={700}
                  fill={role === 'power' ? '#fca5a5' : role === 'gnd' ? '#cbd5e1' : '#bae6fd'}
                  className="select-none font-mono"
                >
                  {p.label}
                </text>
              );
            })}
            <path d={`M -10 ${-bh / 2} A 10 10 0 0 0 10 ${-bh / 2}`} fill="#0f172a" stroke="#64748b" strokeWidth={1.5} />
            <text x={0} y={-4} textAnchor="middle" fill="#f8fafc" fontSize={10.5} fontWeight={700} className="select-none font-mono">NE555</text>
            <text x={0} y={9} textAnchor="middle" fill={high ? '#38bdf8' : '#94a3b8'} fontSize={7.2} fontWeight={600} className="select-none font-mono">
              DIP-8 · ~{freq}Hz
            </text>
            <circle cx={0} cy={22} r={3.5} fill={high ? '#38bdf8' : '#334155'} />
          </g>
        );
      }
      return (
        <g>
          <line x1={-60} y1={-20} x2={-44} y2={-20} stroke="#ef4444" strokeWidth={3} />
          <line x1={-60} y1={20} x2={-44} y2={20} stroke="#334155" strokeWidth={3} />
          <line x1={44} y1={-20} x2={60} y2={-20} stroke="#0284c7" strokeWidth={3} />
          <line x1={44} y1={20} x2={60} y2={20} stroke="#f59e0b" strokeWidth={3} />
          <rect x={-44} y={-34} width={88} height={68} rx={6} fill={isBurned ? '#450a0a' : '#1e293b'} stroke={high ? '#38bdf8' : '#64748b'} strokeWidth={2.2} />
          <circle cx={-34} cy={-24} r={3} fill="#94a3b8" />
          <text x={0} y={-4} textAnchor="middle" fill="#f8fafc" fontSize={11} fontWeight={700} className="select-none font-mono">NE555</text>
          <text x={0} y={10} textAnchor="middle" fill={high ? '#38bdf8' : '#94a3b8'} fontSize={8.5} fontWeight={600} className="select-none font-mono">
            ~{freq} Hz {isSimulating ? (high ? 'CAO' : 'THẤP') : ''}
          </text>
          <circle cx={28} cy={-24} r={4} fill={high ? '#38bdf8' : '#334155'} />
        </g>
      );
    }

    case 'logic_nand':
    case 'logic_nor':
    case 'logic_xor': {
      const high = isSimulating && Boolean(simResult?.logicOutput);
      const label = type === 'logic_nand' ? 'NAND' : type === 'logic_nor' ? 'NOR' : 'XOR';
      const isFull = getComponentPinMode(component) === 'full';
      return (
        <g>
          <line x1={-60} y1={-20} x2={-42} y2={-20} stroke="#94a3b8" strokeWidth={3} />
          <line x1={-60} y1={20} x2={-42} y2={20} stroke="#94a3b8" strokeWidth={3} />
          <line x1={42} y1={0} x2={60} y2={0} stroke={high ? '#10b981' : '#94a3b8'} strokeWidth={3} />
          {isFull && (
            <>
              <line x1={0} y1={-44} x2={0} y2={-30} stroke="#ef4444" strokeWidth={2.5} />
              <line x1={0} y1={30} x2={0} y2={44} stroke="#475569" strokeWidth={2.5} />
            </>
          )}
          <rect x={-42} y={-30} width={84} height={60} rx={8} className="fill-slate-100 dark:fill-slate-900" stroke={high ? '#10b981' : '#64748b'} strokeWidth={2.2} />
          <text x={-2} y={4} textAnchor="middle" className="fill-slate-800 dark:fill-slate-100 font-mono select-none" fontSize={12} fontWeight={700}>
            {label}
          </text>
          {(type === 'logic_nand' || type === 'logic_nor') && (
            <circle cx={42} cy={0} r={5} fill={high ? '#10b981' : '#e2e8f0'} stroke="#475569" strokeWidth={1.8} />
          )}
          <circle cx={30} cy={-20} r={3.5} fill={high ? '#10b981' : '#64748b'} />
        </g>
      );
    }

    case 'fuse': {
      const blown = Boolean(properties.blown || properties.burned || simResult?.status === 'burned');
      const limit = properties.tripCurrent ?? 1;
      return (
        <g>
          <line x1={-60} y1={0} x2={-36} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <line x1={36} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          {/* Ống thủy tinh */}
          <rect x={-36} y={-12} width={72} height={24} rx={5} fill={blown ? '#fee2e2' : '#f1f5f9'} stroke={blown ? '#dc2626' : '#64748b'} strokeWidth={1.6} opacity={0.92} />
          {/* Hai nắp kim loại */}
          <rect x={-38} y={-12.5} width={14} height={25} rx={2} fill="#cbd5e1" stroke="#475569" strokeWidth={1.2} />
          <rect x={24} y={-12.5} width={14} height={25} rx={2} fill="#cbd5e1" stroke="#475569" strokeWidth={1.2} />
          {/* Dây tóc bên trong */}
          {blown ? (
            <>
              <line x1={-24} y1={0} x2={-6} y2={-4} stroke="#991b1b" strokeWidth={2} />
              <line x1={6} y1={4} x2={24} y2={0} stroke="#991b1b" strokeWidth={2} />
            </>
          ) : (
            <path d="M -24 0 Q -12 -6 0 0 T 24 0" fill="none" stroke="#d97706" strokeWidth={2.2} />
          )}
          <g transform={`translate(0, -22) rotate(${-rotation})`}>
            <text x={0} y={3} textAnchor="middle" style={{ paintOrder: 'stroke' }} className={`stroke-slate-50 stroke-[3px] dark:stroke-slate-950 font-mono select-none ${blown ? 'fill-red-600 dark:fill-red-400' : 'fill-slate-700 dark:fill-slate-200'}`} fontSize={9.5} fontWeight={700}>
              {blown ? 'ĐỨT CẦU CHÌ' : `${limit}A`}
            </text>
          </g>
        </g>
      );
    }

    case 'rccb': {
      const tripped = Boolean(properties.tripped);
      const closed = Boolean(properties.closed) && !tripped;
      const leakThresh = properties.leakageThresholdMa ?? 30;
      return (
        <g
          onClick={(e) => {
            e.stopPropagation();
            onToggleSwitch?.(component.id);
          }}
          className="cursor-pointer"
        >
          <line x1={-20} y1={-60} x2={-20} y2={-44} stroke="#ef4444" strokeWidth={3} />
          <line x1={20} y1={-60} x2={20} y2={-44} stroke="#38bdf8" strokeWidth={3} />
          <line x1={-20} y1={44} x2={-20} y2={60} stroke="#ef4444" strokeWidth={3} />
          <line x1={20} y1={44} x2={20} y2={60} stroke="#38bdf8" strokeWidth={3} />
          <rect x={-46} y={-44} width={92} height={88} rx={7} fill="#f8fafc" stroke={tripped ? '#dc2626' : '#475569'} strokeWidth={2.2} />
          <rect x={-45} y={-43} width={90} height={18} rx={5} fill={tripped ? '#dc2626' : '#0284c7'} />
          <text x={0} y={-31} textAnchor="middle" fill="#fff" fontSize={8.5} fontWeight={700} className="select-none font-mono">
            RCCB {leakThresh}mA
          </text>
          {/* Cần gạt */}
          <rect x={-26} y={-12} width={52} height={24} rx={4} fill={closed ? '#059669' : tripped ? '#dc2626' : '#64748b'} />
          <text x={0} y={4} textAnchor="middle" fill="#fff" fontSize={9} fontWeight={700} className="select-none font-mono">
            {tripped ? 'NHẢY!' : closed ? 'BẬT' : 'TẮT'}
          </text>
          <rect x={-22} y={20} width={44} height={14} rx={3} fill="#f59e0b" />
          <text x={0} y={30} textAnchor="middle" fill="#0f172a" fontSize={7.5} fontWeight={700} className="select-none font-mono">
            TEST (T)
          </text>
        </g>
      );
    }

    case 'overload_relay': {
      const tripped = Boolean(properties.tripped);
      const tripI = properties.tripCurrent ?? 4;
      return (
        <g>
          <line x1={-40} y1={-60} x2={-40} y2={-38} stroke="#ef4444" strokeWidth={3} />
          <line x1={-40} y1={38} x2={-40} y2={60} stroke="#ef4444" strokeWidth={3} />
          <line x1={40} y1={-60} x2={40} y2={-38} stroke="#0284c7" strokeWidth={3} />
          <line x1={40} y1={38} x2={40} y2={60} stroke="#0284c7" strokeWidth={3} />
          <rect x={-52} y={-38} width={104} height={76} rx={6} fill="#1e293b" stroke={tripped ? '#dc2626' : '#64748b'} strokeWidth={2.2} />
          <rect x={-51} y={-37} width={102} height={18} rx={4} fill={tripped ? '#dc2626' : '#334155'} />
          <text x={0} y={-25} textAnchor="middle" fill="#fff" fontSize={8} fontWeight={700} className="select-none font-mono">
            {tripped ? 'QUÁ TẢI (NHẢY)' : `OL · ${tripI}A`}
          </text>
          <path d="M -30 -8 L -18 -8 L -18 8 L -30 8 L -30 22" fill="none" stroke="#f59e0b" strokeWidth={2.5} />
          <text x={24} y={2} textAnchor="middle" fill={tripped ? '#f87171' : '#34d399'} fontSize={8} fontWeight={700} className="select-none font-mono">
            95–96
          </text>
          <text x={24} y={14} textAnchor="middle" fill={tripped ? '#fca5a5' : '#cbd5e1'} fontSize={7.5} className="select-none font-mono">
            {tripped ? 'MỞ' : 'NC ĐÓNG'}
          </text>
        </g>
      );
    }

    case 'ssr': {
      const energized = isSimulating && Boolean(simResult?.coilEnergized);
      return (
        <g>
          <line x1={-60} y1={-20} x2={-48} y2={-20} stroke="#ef4444" strokeWidth={3} />
          <line x1={-60} y1={20} x2={-48} y2={20} stroke="#334155" strokeWidth={3} />
          <line x1={48} y1={-20} x2={60} y2={-20} stroke="#f59e0b" strokeWidth={3} />
          <line x1={48} y1={20} x2={60} y2={20} stroke="#f59e0b" strokeWidth={3} />
          <rect x={-48} y={-40} width={96} height={80} rx={6} fill="#e2e8f0" stroke={energized ? '#ef4444' : '#64748b'} strokeWidth={2.2} />
          <rect x={-47} y={-39} width={94} height={20} rx={4} fill="#0f172a" />
          <text x={0} y={-26} textAnchor="middle" fill="#f8fafc" fontSize={9.5} fontWeight={700} className="select-none font-mono">SSR-25DA</text>
          <circle cx={-26} cy={-2} r={5} fill={energized ? '#ef4444' : '#94a3b8'} />
          <text x={-26} y={14} textAnchor="middle" fill="#334155" fontSize={7.5} fontWeight={700} className="select-none font-mono">DC 3-32V</text>
          <text x={24} y={2} textAnchor="middle" fill="#b45309" fontSize={8.5} fontWeight={700} className="select-none font-mono">AC</text>
          <text x={24} y={14} textAnchor="middle" fill="#334155" fontSize={7.5} fontWeight={700} className="select-none font-mono">220V</text>
        </g>
      );
    }

    case 'timer_relay': {
      const delay = properties.delaySeconds ?? 2;
      const active = isSimulating && simResult?.status === 'closed';
      const counting = isSimulating && simResult?.status === 'energized';
      return (
        <g>
          <line x1={-60} y1={-20} x2={-48} y2={-20} stroke="#0284c7" strokeWidth={3} />
          <line x1={-60} y1={20} x2={-48} y2={20} stroke="#334155" strokeWidth={3} />
          <line x1={48} y1={-20} x2={60} y2={-20} stroke="#f59e0b" strokeWidth={3} />
          <line x1={48} y1={20} x2={60} y2={20} stroke="#10b981" strokeWidth={3} />
          <rect x={-48} y={-40} width={96} height={80} rx={7} fill="#0f172a" stroke={active ? '#10b981' : counting ? '#f59e0b' : '#64748b'} strokeWidth={2.2} />
          <circle cx={0} cy={-6} r={18} fill="#1e293b" stroke={active ? '#34d399' : '#38bdf8'} strokeWidth={2} />
          <line x1={0} y1={-6} x2={0} y2={-17} stroke="#f8fafc" strokeWidth={2} strokeLinecap="round" />
          <line x1={0} y1={-6} x2={8} y2={-2} stroke={active ? '#34d399' : '#f59e0b'} strokeWidth={2} strokeLinecap="round" />
          <text x={0} y={24} textAnchor="middle" fill={active ? '#6ee7b7' : counting ? '#fde68a' : '#e2e8f0'} fontSize={8.5} fontWeight={700} className="select-none font-mono">
            {active ? 'ĐÓNG' : counting ? 'ĐẾM...' : `TRỄ ${delay}s`}
          </text>
        </g>
      );
    }

    case 'limit_switch': {
      const actuated = Boolean(properties.closed);
      return (
        <g
          onClick={(e) => {
            e.stopPropagation();
            onToggleSwitch?.(component.id);
          }}
          className="cursor-pointer"
        >
          <line x1={-60} y1={0} x2={-40} y2={0} stroke="#94a3b8" strokeWidth={3} />
          <line x1={40} y1={-20} x2={60} y2={-20} stroke="#10b981" strokeWidth={3} />
          <line x1={40} y1={20} x2={60} y2={20} stroke="#ef4444" strokeWidth={3} />
          <rect x={-40} y={-28} width={80} height={56} rx={6} fill="#1e293b" stroke={actuated ? '#10b981' : '#64748b'} strokeWidth={2} />
          {/* Cần gạt hành trình phía trên */}
          <line x1={-26} y1={-28} x2={18} y2={actuated ? -34 : -44} stroke="#cbd5e1" strokeWidth={3.5} strokeLinecap="round" />
          <circle cx={20} cy={actuated ? -34 : -45} r={5} fill="#ef4444" stroke="#fff" strokeWidth={1.2} />
          {/* Tiếp điểm bên trong */}
          <circle cx={-20} cy={0} r={3.5} fill="#fbbf24" />
          <line x1={-20} y1={0} x2={22} y2={actuated ? -16 : 16} stroke={actuated ? '#34d399' : '#f87171'} strokeWidth={2.5} strokeLinecap="round" />
          <text x={28} y={-14} textAnchor="end" fill="#6ee7b7" fontSize={7} className="select-none font-mono">NO</text>
          <text x={28} y={20} textAnchor="end" fill="#fca5a5" fontSize={7} className="select-none font-mono">NC</text>
        </g>
      );
    }

    case 'ntc': {
      const ambTemp = properties.temperatureC ?? 25;
      const liveTemp = isSimulating && simResult?.temperatureC !== undefined ? simResult.temperatureC : ambTemp;
      const ohms = getNtcResistance(ambTemp);
      const bodyFill = isBurned ? '#450a0a' : liveTemp >= 75 ? '#dc2626' : liveTemp >= 50 ? '#ea580c' : '#0284c7';
      const strokeColor = liveTemp >= 75 ? '#991b1b' : liveTemp >= 50 ? '#c2410c' : '#0369a1';
      return (
        <g>
          <line x1={-60} y1={0} x2={-22} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <line x1={22} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={3} strokeLinecap="round" />
          <circle cx={0} cy={0} r={21} fill={bodyFill} stroke={strokeColor} strokeWidth={2.2} />
          <text x={0} y={-3} textAnchor="middle" fill="#fff" fontSize={7.5} fontWeight={700} className="select-none font-mono">NTC</text>
          <text x={0} y={8} textAnchor="middle" fill="#fef08a" fontSize={7.5} fontWeight={700} className="select-none font-mono">
            {Number.isInteger(liveTemp) ? liveTemp : liveTemp.toFixed(1)}°C
          </text>
          <g transform={`translate(0, -29) rotate(${-rotation})`}>
            <text x={0} y={3} textAnchor="middle" style={{ paintOrder: 'stroke' }} className="fill-slate-700 stroke-slate-50 stroke-[3px] dark:fill-slate-200 dark:stroke-slate-950 font-mono select-none" fontSize={9.5} fontWeight={700}>
              {formatResistance(ohms)}
            </text>
          </g>
          {isSimulating && liveTemp > ambTemp + 0.5 && (
            <g transform={`translate(0, 29) rotate(${-rotation})`}>
              <text x={0} y={3} textAnchor="middle" style={{ paintOrder: 'stroke' }} className="fill-orange-600 stroke-slate-50 stroke-[3px] dark:fill-orange-400 dark:stroke-slate-950 font-mono select-none" fontSize={8.5} fontWeight={700}>
                +{(liveTemp - ambTemp).toFixed(1)}°C
              </text>
            </g>
          )}
        </g>
      );
    }

    default:
      return (
        <CatalogPartSymbol
          component={component}
          simResult={simResult}
          isSimulating={isSimulating}
          onToggleSwitch={onToggleSwitch}
        />
      );
  }
};

/** Biểu tượng dán bề mặt SMD cho các linh kiện bán dẫn và cảm biến mới */
export const ExtraSmdPartSymbol: React.FC<{
  component: CircuitComponent;
  simResult?: ComponentSimulationResult;
  isSimulating: boolean;
}> = ({ component, simResult, isSimulating }) => {
  const { type, properties, rotation } = component;
  const isBurned = Boolean(properties.burned || simResult?.thermalState === 'burned');

  switch (type) {
    case 'diode_zener':
    case 'diode_schottky': {
      const isZener = type === 'diode_zener';
      const active = isSimulating && !isBurned && simResult?.status === 'on';
      return (
        <g>
          <line x1={-60} y1={0} x2={-28} y2={0} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={28} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={2.5} />
          <rect x={-30} y={-8} width={10} height={16} rx={1.5} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.2} />
          <rect x={20} y={-8} width={10} height={16} rx={1.5} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.2} />
          <rect x={-22} y={-12} width={44} height={24} rx={2} fill={isBurned ? '#450a0a' : '#0f172a'} stroke={active ? '#34d399' : isZener ? '#f97316' : '#64748b'} strokeWidth={1.6} />
          <rect x={11} y={-11.5} width={6} height={23} fill={isZener ? '#fdba74' : '#e2e8f0'} />
          <g transform={`translate(0, -20) rotate(${-rotation})`}>
            <text x={0} y={3} textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 font-mono select-none" fontSize={8.5} fontWeight={700}>
              {isZener ? `Z${properties.zenerVoltage ?? 5.1} · SMD` : 'SS14 · SMD'}
            </text>
          </g>
        </g>
      );
    }

    case 'bridge_rectifier':
    case 'optocoupler': {
      const label = type === 'bridge_rectifier' ? 'MB6S' : 'PC817C';
      const active = isSimulating && !isBurned && (simResult?.status === 'ok' || simResult?.status === 'on');
      return (
        <g>
          <line x1={-60} y1={-20} x2={-32} y2={-20} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={-60} y1={20} x2={-32} y2={20} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={32} y1={-20} x2={60} y2={-20} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={32} y1={20} x2={60} y2={20} stroke="#94a3b8" strokeWidth={2.5} />
          <rect x={-34} y={-24} width={10} height={8} rx={1} fill="#cbd5e1" />
          <rect x={-34} y={16} width={10} height={8} rx={1} fill="#cbd5e1" />
          <rect x={24} y={-24} width={10} height={8} rx={1} fill="#cbd5e1" />
          <rect x={24} y={16} width={10} height={8} rx={1} fill="#cbd5e1" />
          <rect x={-26} y={-28} width={52} height={56} rx={3} fill={isBurned ? '#450a0a' : '#0f172a'} stroke={active ? '#10b981' : '#64748b'} strokeWidth={1.8} />
          <text x={0} y={3} textAnchor="middle" fill="#f8fafc" fontSize={9.5} fontWeight={700} className="select-none font-mono">
            {label}
          </text>
          <text x={0} y={16} textAnchor="middle" fill="#94a3b8" fontSize={7.5} className="select-none font-mono">
            SOP-4 SMD
          </text>
        </g>
      );
    }

    case 'pnp':
    case 'mosfet_n':
    case 'scr':
    case 'triac': {
      const code =
        type === 'pnp'
          ? '2TY'
          : type === 'mosfet_n'
          ? 'IRLZ'
          : type === 'scr'
          ? 'BT151'
          : 'BT136';
      const active =
        isSimulating &&
        !isBurned &&
        (simResult?.status === 'on' || simResult?.status === 'active' || simResult?.status === 'saturated');
      return (
        <g>
          <line x1={-20} y1={14} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={0} y1={14} x2={0} y2={40} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={20} y1={14} x2={20} y2={40} stroke="#94a3b8" strokeWidth={2.5} />
          <rect x={-25} y={8} width={10} height={8} rx={1} fill="#cbd5e1" />
          <rect x={-5} y={8} width={10} height={8} rx={1} fill="#cbd5e1" />
          <rect x={15} y={8} width={10} height={8} rx={1} fill="#cbd5e1" />
          <rect x={-28} y={-14} width={56} height={24} rx={2} fill={isBurned ? '#450a0a' : '#0f172a'} stroke={active ? '#10b981' : '#64748b'} strokeWidth={1.8} />
          <text x={0} y={2} textAnchor="middle" fill="#f8fafc" fontSize={8.5} fontWeight={700} className="select-none font-mono">
            {code} SMD
          </text>
        </g>
      );
    }

    case 'ntc': {
      const tempC = properties.temperatureC ?? 25;
      return (
        <g>
          <line x1={-60} y1={0} x2={-28} y2={0} stroke="#94a3b8" strokeWidth={2.5} />
          <line x1={28} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={2.5} />
          <rect x={-30} y={-12} width={10} height={24} rx={1.5} fill="#cbd5e1" />
          <rect x={20} y={-12} width={10} height={24} rx={1.5} fill="#cbd5e1" />
          <rect x={-20} y={-12} width={40} height={24} rx={2} fill="#0369a1" stroke={tempC >= 70 ? '#f97316' : '#075985'} strokeWidth={1.6} />
          <text x={0} y={4} textAnchor="middle" fill="#fde047" fontSize={9} fontWeight={700} className="select-none font-mono">
            {tempC}°C
          </text>
        </g>
      );
    }

    default:
      return null;
  }
};

/** Biểu tượng nhỏ rõ nét (36×36) trên thanh Palette cho 20 linh kiện mới */
export const ExtraMiniPartIcon: React.FC<{ type: ComponentType }> = ({ type }) => {
  switch (type) {
    case 'diode_zener':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8">
          <line x1={2} y1={18} x2={34} y2={18} stroke="#94a3b8" strokeWidth={2} />
          <rect x={8} y={11} width={20} height={14} rx={3} fill="#f97316" stroke="#9a3412" strokeWidth={1.2} />
          <path d="M 13 14 L 20 18 L 13 22 Z" fill="#0f172a" />
          <path d="M 19 13 L 22 15 L 22 21 L 25 23" fill="none" stroke="#0f172a" strokeWidth={1.8} />
        </svg>
      );
    case 'diode_schottky':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8">
          <line x1={2} y1={18} x2={34} y2={18} stroke="#94a3b8" strokeWidth={2} />
          <rect x={8} y={11} width={20} height={14} rx={3} fill="#1e293b" stroke="#34d399" strokeWidth={1.2} />
          <path d="M 12 14 L 19 18 L 12 22 Z" fill="#34d399" />
          <path d="M 19 13 L 19 15 L 22 15 L 22 21 L 25 21 L 25 23" fill="none" stroke="#e2e8f0" strokeWidth={1.5} />
        </svg>
      );
    case 'bridge_rectifier':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8">
          <rect x={6} y={6} width={24} height={24} rx={4} fill="#0f172a" stroke="#10b981" strokeWidth={1.6} />
          <polygon points="18,10 26,18 18,26 10,18" fill="none" stroke="#34d399" strokeWidth={1.4} />
          <text x={18} y={20.5} textAnchor="middle" fill="#fbbf24" fontSize={7} fontWeight={700}>~+</text>
        </svg>
      );
    case 'pnp':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8">
          <path d="M 8 24 L 8 15 A 10 9 0 0 1 28 15 L 28 24 Z" fill="#1e293b" stroke="#38bdf8" strokeWidth={1.6} />
          <line x1={12} y1={24} x2={12} y2={32} stroke="#94a3b8" strokeWidth={2} />
          <line x1={18} y1={24} x2={18} y2={32} stroke="#94a3b8" strokeWidth={2} />
          <line x1={24} y1={24} x2={24} y2={32} stroke="#94a3b8" strokeWidth={2} />
          <text x={18} y={19} textAnchor="middle" fill="#7dd3fc" fontSize={7} fontWeight={700}>PNP</text>
        </svg>
      );
    case 'mosfet_n':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8">
          <rect x={9} y={4} width={18} height={8} rx={1.5} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.2} />
          <rect x={8} y={12} width={20} height={13} rx={2} fill="#0f172a" stroke="#10b981" strokeWidth={1.5} />
          <line x1={12} y1={25} x2={12} y2={32} stroke="#94a3b8" strokeWidth={2} />
          <line x1={18} y1={25} x2={18} y2={32} stroke="#94a3b8" strokeWidth={2} />
          <line x1={24} y1={25} x2={24} y2={32} stroke="#94a3b8" strokeWidth={2} />
          <text x={18} y={21} textAnchor="middle" fill="#6ee7b7" fontSize={6.5} fontWeight={700}>MOS</text>
        </svg>
      );
    case 'optocoupler':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8">
          <rect x={6} y={8} width={24} height={20} rx={3} fill="#1e293b" stroke="#38bdf8" strokeWidth={1.5} />
          <line x1={18} y1={10} x2={18} y2={26} stroke="#38bdf8" strokeWidth={1} strokeDasharray="2 2" />
          <circle cx={12} cy={18} r={3} fill="#f97316" />
          <circle cx={24} cy={18} r={3} fill="#34d399" />
        </svg>
      );
    case 'scr':
    case 'triac':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8">
          <rect x={8} y={8} width={20} height={16} rx={3} fill="#0f172a" stroke={type === 'scr' ? '#f97316' : '#a78bfa'} strokeWidth={1.6} />
          <line x1={12} y1={24} x2={12} y2={32} stroke="#94a3b8" strokeWidth={2} />
          <line x1={18} y1={24} x2={18} y2={32} stroke="#94a3b8" strokeWidth={2} />
          <line x1={24} y1={24} x2={24} y2={32} stroke="#fbbf24" strokeWidth={2} />
          <text x={18} y={18.5} textAnchor="middle" fill="#f8fafc" fontSize={6.8} fontWeight={700}>{type === 'scr' ? 'SCR' : 'TRI'}</text>
        </svg>
      );
    case 'reg_78xx':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8">
          <rect x={7} y={6} width={22} height={7} rx={1.5} fill="#cbd5e1" />
          <rect x={7} y={12} width={22} height={15} rx={2} fill="#0f172a" stroke="#10b981" strokeWidth={1.5} />
          <text x={18} y={22.5} textAnchor="middle" fill="#6ee7b7" fontSize={7} fontWeight={700}>7805</text>
        </svg>
      );
    case 'ic_555':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8">
          <rect x={7} y={7} width={22} height={22} rx={3} fill="#1e293b" stroke="#38bdf8" strokeWidth={1.6} />
          <text x={18} y={20.5} textAnchor="middle" fill="#7dd3fc" fontSize={7.8} fontWeight={700}>555</text>
        </svg>
      );
    case 'logic_nand':
    case 'logic_nor':
    case 'logic_xor':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8">
          <rect x={6} y={8} width={22} height={20} rx={4} fill="#1e293b" stroke="#10b981" strokeWidth={1.5} />
          {type !== 'logic_xor' && <circle cx={29} cy={18} r={2.5} fill="#10b981" />}
          <text x={17} y={20.5} textAnchor="middle" fill="#f8fafc" fontSize={6.5} fontWeight={700}>
            {type === 'logic_nand' ? 'NAND' : type === 'logic_nor' ? 'NOR' : 'XOR'}
          </text>
        </svg>
      );
    case 'fuse':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8">
          <line x1={2} y1={18} x2={34} y2={18} stroke="#94a3b8" strokeWidth={2} />
          <rect x={6} y={12} width={24} height={12} rx={3} fill="#f1f5f9" stroke="#64748b" strokeWidth={1.4} />
          <rect x={5} y={12} width={6} height={12} fill="#cbd5e1" />
          <rect x={25} y={12} width={6} height={12} fill="#cbd5e1" />
          <path d="M 11 18 Q 14.5 14 18 18 T 25 18" fill="none" stroke="#d97706" strokeWidth={1.6} />
        </svg>
      );
    case 'rccb':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8">
          <rect x={7} y={5} width={22} height={26} rx={3} fill="#f8fafc" stroke="#0284c7" strokeWidth={1.8} />
          <rect x={8} y={6} width={20} height={7} fill="#0284c7" />
          <rect x={11} y={15} width={14} height={7} rx={2} fill="#059669" />
          <rect x={12} y={24} width={12} height={4} rx={1} fill="#f59e0b" />
        </svg>
      );
    case 'overload_relay':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8">
          <rect x={6} y={7} width={24} height={22} rx={3} fill="#1e293b" stroke="#f59e0b" strokeWidth={1.6} />
          <path d="M 11 12 L 15 12 L 15 24 L 11 24" fill="none" stroke="#f59e0b" strokeWidth={1.8} />
          <text x={22} y={21} textAnchor="middle" fill="#6ee7b7" fontSize={7} fontWeight={700}>OL</text>
        </svg>
      );
    case 'ssr':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8">
          <rect x={6} y={7} width={24} height={22} rx={3} fill="#e2e8f0" stroke="#475569" strokeWidth={1.5} />
          <rect x={7} y={8} width={22} height={7} fill="#0f172a" />
          <circle cx={12} cy={21} r={2.5} fill="#ef4444" />
          <text x={22} y={23} textAnchor="middle" fill="#b45309" fontSize={7} fontWeight={700}>AC</text>
        </svg>
      );
    case 'timer_relay':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8">
          <rect x={6} y={6} width={24} height={24} rx={4} fill="#0f172a" stroke="#38bdf8" strokeWidth={1.6} />
          <circle cx={18} cy={18} r={7} fill="none" stroke="#38bdf8" strokeWidth={1.5} />
          <line x1={18} y1={18} x2={18} y2={13} stroke="#f8fafc" strokeWidth={1.5} />
          <line x1={18} y1={18} x2={22} y2={20} stroke="#f59e0b" strokeWidth={1.5} />
        </svg>
      );
    case 'limit_switch':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8">
          <rect x={7} y={14} width={22} height={15} rx={3} fill="#1e293b" stroke="#10b981" strokeWidth={1.5} />
          <line x1={9} y1={14} x2={24} y2={7} stroke="#cbd5e1" strokeWidth={2.2} strokeLinecap="round" />
          <circle cx={25} cy={7} r={3} fill="#ef4444" />
        </svg>
      );
    case 'ntc':
      return (
        <svg viewBox="0 0 36 36" className="h-8 w-8">
          <line x1={2} y1={18} x2={34} y2={18} stroke="#94a3b8" strokeWidth={2} />
          <circle cx={18} cy={18} r={9} fill="#0284c7" stroke="#f97316" strokeWidth={1.6} />
          <text x={18} y={20.5} textAnchor="middle" fill="#fff" fontSize={6.5} fontWeight={700}>NTC</text>
        </svg>
      );
    default:
      return <CatalogMiniPartIcon type={type} />;
  }
};

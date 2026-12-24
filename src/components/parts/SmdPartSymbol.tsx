import React from 'react';
import {
  formatCapacitance,
  formatResistance,
  formatVoltage,
  LED_COLOR_MAP,
} from '../../engine/componentMeta';
import type { CircuitComponent, ComponentSimulationResult } from '../../engine/types';
import { ExtraSmdPartSymbol } from './ExtraPartSymbol';

interface SmdPartSymbolProps {
  component: CircuitComponent;
  simResult?: ComponentSimulationResult;
  isSimulating: boolean;
}

/** Mã số 3 chữ số thực tế cho điện trở dán SMD (ví dụ 330 -> 331, 1000 -> 102) */
function formatSmdResistorCode(ohms: number): string {
  if (ohms < 10) return `${ohms.toFixed(1).replace('.', 'R')}`;
  const exp = Math.floor(Math.log10(ohms)) - 1;
  const sig = Math.round(ohms / Math.pow(10, exp));
  const codeSig = sig >= 100 ? Math.round(sig / 10) : sig;
  const codeExp = sig >= 100 ? exp + 1 : exp;
  return `${codeSig}${Math.max(0, codeExp)}`;
}

/**
 * Biểu diễn linh kiện dán SMD nhìn từ trên xuống (top-down footprint),
 * giữ nguyên 100% tọa độ chân thế giới để không bao giờ bị tuột dây khi đổi THT <-> SMD.
 */
export const SmdPartSymbol: React.FC<SmdPartSymbolProps> = ({
  component,
  simResult,
  isSimulating,
}) => {
  const { type, properties } = component;
  const isBurned = Boolean(properties.burned || simResult?.thermalState === 'burned');

  switch (type) {
    case 'led': {
      const ledColor = properties.color ?? 'red';
      const meta = LED_COLOR_MAP[ledColor] ?? LED_COLOR_MAP.red;
      const isOn = isSimulating && !isBurned && simResult?.status === 'on';
      const isOver = isSimulating && !isBurned && (simResult?.status === 'overcurrent' || simResult?.thermalState === 'overheated');
      const brightness = isOver ? 1 : simResult?.brightness ?? 0;

      return (
        <g>
          {/* Giữ vết mạch nối mỏng từ pad vào chân thế giới (-20, 40) và (20, 40) */}
          <line x1={-20} y1={14} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={2.5} strokeLinecap="round" />
          <line x1={20} y1={14} x2={20} y2={40} stroke="#94a3b8" strokeWidth={2.5} strokeLinecap="round" />
          {/* Quầng sáng SMD phẳng nhìn từ trên xuống — đẹp để ghép ma trận chữ/biểu tượng */}
          {(isOn || isOver) && (
            <rect
              x={-30}
              y={-22}
              width={60}
              height={44}
              rx={12}
              fill={isOver ? '#f97316' : meta.glow}
              opacity={isOver ? 0.55 : 0.22 + brightness * 0.42}
            />
          )}
          {/* Hai pad hàn kim loại mạ thiếc */}
          <rect x={-26} y={-10} width={12} height={28} rx={2} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.2} />
          <rect x={14} y={-10} width={12} height={28} rx={2} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.2} />
          {/* Thân chip LED SMD 5050/2835 chữ nhật phẳng */}
          <rect
            x={-16}
            y={-12}
            width={32}
            height={32}
            rx={3}
            fill={isBurned ? '#1e293b' : '#f8fafc'}
            stroke={isBurned ? '#dc2626' : '#64748b'}
            strokeWidth={1.4}
          />
          {/* Nhân phát sáng (die) ở trung tâm */}
          <rect
            x={-10}
            y={-6}
            width={20}
            height={20}
            rx={4}
            fill={
              isBurned
                ? '#0f172a'
                : isOver
                  ? '#fef08a'
                  : isOn
                    ? meta.hex
                    : meta.hex + '66'
            }
            stroke={isBurned ? '#991b1b' : meta.hex}
            strokeWidth={1.2}
          />
          {/* Vạch vát góc đánh dấu cực âm Cathode (-) */}
          <polygon points="8,14 16,14 16,6" fill="#0f172a" opacity={0.75} />
          <text
            x={0}
            y={-18}
            textAnchor="middle"
            className="fill-slate-500 dark:fill-slate-400 font-mono select-none"
            fontSize={8}
            fontWeight={600}
          >
            SMD
          </text>
        </g>
      );
    }

    case 'resistor': {
      const resistance = properties.resistance ?? 330;
      return (
        <g>
          <line x1={-60} y1={0} x2={-30} y2={0} stroke="#94a3b8" strokeWidth={2.5} strokeLinecap="round" />
          <line x1={30} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={2.5} strokeLinecap="round" />
          {/* Hai đầu hàn bạc SMD 1206 */}
          <rect x={-32} y={-13} width={11} height={26} rx={1.5} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.2} />
          <rect x={21} y={-13} width={11} height={26} rx={1.5} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.2} />
          {/* Lớp phủ đen mờ in mã số */}
          <rect
            x={-22}
            y={-13}
            width={44}
            height={26}
            rx={1}
            fill={isBurned ? '#450a0a' : '#0f172a'}
            stroke={isBurned ? '#dc2626' : '#334155'}
            strokeWidth={1.2}
          />
          <g transform={`rotate(${-component.rotation})`}>
            <text
              x={0}
              y={4}
              textAnchor="middle"
              fill={isBurned ? '#fca5a5' : '#f8fafc'}
              fontSize={11}
              fontWeight={700}
              className="select-none font-mono"
            >
              {formatSmdResistorCode(resistance)}
            </text>
          </g>
          <g transform={`translate(0, -22) rotate(${-component.rotation})`}>
            <text
              x={0}
              y={3}
              textAnchor="middle"
              style={{ paintOrder: 'stroke' }}
              className="fill-slate-600 stroke-slate-50 stroke-[3px] dark:fill-slate-300 dark:stroke-slate-950 select-none font-mono"
              fontSize={9.5}
              fontWeight={600}
            >
              {formatResistance(resistance)} · SMD
            </text>
          </g>
        </g>
      );
    }

    case 'capacitor': {
      const uF = properties.capacitance ?? 100;
      const vCap = isSimulating ? simResult?.capacitorVoltage ?? 0 : 0;
      return (
        <g>
          <line x1={-20} y1={14} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={2.5} strokeLinecap="round" />
          <line x1={20} y1={14} x2={20} y2={40} stroke="#94a3b8" strokeWidth={2.5} strokeLinecap="round" />
          {/* Hai pad hàn nhôm / đồng */}
          <rect x={-28} y={-10} width={10} height={26} rx={1.5} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.2} />
          <rect x={18} y={-10} width={10} height={26} rx={1.5} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.2} />
          {/* Thân tụ gốm/tantalum vàng nâu nhìn từ trên xuống */}
          <rect
            x={-20}
            y={-14}
            width={40}
            height={34}
            rx={3}
            fill={isBurned ? '#292524' : '#d97706'}
            stroke={isBurned ? '#dc2626' : '#92400e'}
            strokeWidth={1.5}
          />
          {/* Vạch cực dương tụ Tantalum */}
          <rect x={-20} y={-14} width={7} height={34} rx={1} fill="#fef3c7" opacity={0.85} />
          <g transform={`translate(2, 4) rotate(${-component.rotation})`}>
            <text x={0} y={1} textAnchor="middle" fill="#fffbeb" fontSize={8.5} fontWeight={700} className="select-none font-mono">
              {formatCapacitance(uF)}
            </text>
            {isSimulating && (
              <text x={0} y={11} textAnchor="middle" fill="#fef08a" fontSize={7.5} className="select-none font-mono">
                {formatVoltage(vCap)}
              </text>
            )}
          </g>
        </g>
      );
    }

    case 'diode': {
      const isOn = isSimulating && !isBurned && simResult?.status === 'on';
      return (
        <g>
          <line x1={-60} y1={0} x2={-28} y2={0} stroke="#94a3b8" strokeWidth={2.5} strokeLinecap="round" />
          <line x1={28} y1={0} x2={60} y2={0} stroke="#94a3b8" strokeWidth={2.5} strokeLinecap="round" />
          {/* Pad hàn SMD SMA/SOD-123 */}
          <rect x={-30} y={-8} width={10} height={16} rx={1.5} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.2} />
          <rect x={20} y={-8} width={10} height={16} rx={1.5} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.2} />
          <rect
            x={-22}
            y={-12}
            width={44}
            height={24}
            rx={2}
            fill={isBurned ? '#450a0a' : '#0f172a'}
            stroke={isBurned ? '#dc2626' : '#475569'}
            strokeWidth={1.3}
          />
          <rect x={11} y={-11.5} width={6} height={23} fill="#e2e8f0" />
          <path d="M -9 -5 L 3 0 L -9 5 Z" fill={isOn ? '#38bdf8' : '#64748b'} />
          <g transform={`translate(0, -20) rotate(${-component.rotation})`}>
            <text x={0} y={3} textAnchor="middle" className="fill-slate-600 dark:fill-slate-300 font-mono select-none" fontSize={9} fontWeight={600}>
              M7 · SMD
            </text>
          </g>
        </g>
      );
    }

    case 'npn': {
      const mode = simResult?.status;
      const conducting = isSimulating && !isBurned && (mode === 'active' || mode === 'saturated');
      return (
        <g>
          {/* 3 chân dẫn mảnh SOT-23 khớp chính xác chân C(-20,40), B(0,40), E(20,40) */}
          <line x1={-20} y1={14} x2={-20} y2={40} stroke="#94a3b8" strokeWidth={2.5} strokeLinecap="round" />
          <line x1={0} y1={14} x2={0} y2={40} stroke="#94a3b8" strokeWidth={2.5} strokeLinecap="round" />
          <line x1={20} y1={14} x2={20} y2={40} stroke="#94a3b8" strokeWidth={2.5} strokeLinecap="round" />
          {/* Pads SOT-23 */}
          <rect x={-25} y={8} width={10} height={8} rx={1} fill="#cbd5e1" stroke="#64748b" strokeWidth={1} />
          <rect x={-5} y={8} width={10} height={8} rx={1} fill="#cbd5e1" stroke="#64748b" strokeWidth={1} />
          <rect x={15} y={8} width={10} height={8} rx={1} fill="#cbd5e1" stroke="#64748b" strokeWidth={1} />
          <rect x={-5} y={-22} width={10} height={8} rx={1} fill="#cbd5e1" stroke="#64748b" strokeWidth={1} />
          {/* Thân đen SOT-23 */}
          <rect
            x={-28}
            y={-14}
            width={56}
            height={24}
            rx={2}
            fill={isBurned ? '#450a0a' : '#0f172a'}
            stroke={isBurned ? '#dc2626' : conducting ? '#10b981' : '#475569'}
            strokeWidth={conducting ? 2 : 1.3}
          />
          <g transform={`translate(0, 0) rotate(${-component.rotation})`}>
            <text x={0} y={2} textAnchor="middle" fill="#f8fafc" fontSize={9.5} fontWeight={700} className="select-none font-mono">
              J3Y · SOT23
            </text>
          </g>
        </g>
      );
    }

    default:
      return (
        <ExtraSmdPartSymbol
          component={component}
          simResult={simResult}
          isSimulating={isSimulating}
        />
      );
  }
};

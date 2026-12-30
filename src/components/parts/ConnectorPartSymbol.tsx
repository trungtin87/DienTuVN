import React from 'react';
import { COMPONENT_DEFS } from '../../engine/componentMeta';
import {
  clampDynamicPinCount,
  getComponentPinMode,
  getComponentPins,
  getDynamicConnectorSpec,
  getFullPinoutSpec,
  resolvePinRole,
} from '../../engine/pinoutCatalog';
import type { CircuitComponent, ComponentType, PinDefinition } from '../../engine/types';

function roleLeadColor(pin: PinDefinition): string {
  const role = resolvePinRole(pin);
  if (role === 'power') return '#ef4444';
  if (role === 'gnd') return '#475569';
  if (role === 'nc') return '#94a3b8';
  return '#38bdf8';
}

function roleTextColor(pin: PinDefinition, fallback = '#e2e8f0'): string {
  const role = resolvePinRole(pin);
  if (role === 'power') return '#fca5a5';
  if (role === 'gnd') return '#cbd5e1';
  if (role === 'nc') return '#94a3b8';
  return fallback;
}

/**
 * Vẽ đường chân nối ngang ở lớp dưới thân cổng kết nối để mép bo tròn không bị hở.
 */
function renderConnectorLeadLines(pins: PinDefinition[], bodyWidth: number) {
  const halfBody = bodyWidth / 2;
  return (
    <g>
      {pins.map((p) => {
        const isLeft = p.x < 0;
        const color = roleLeadColor(p);
        return (
          <line
            key={`conn-line-${p.id}`}
            x1={isLeft ? -halfBody : halfBody}
            y1={p.y}
            x2={p.x}
            y2={p.y}
            stroke={color}
            strokeWidth={2.2}
          />
        );
      })}
    </g>
  );
}

/**
 * Vẽ nhãn tên chân nổi phía trên thân cổng kết nối (tránh bị khối <rect> nền che mất).
 */
function renderConnectorLeadLabels(
  pins: PinDefinition[],
  bodyWidth: number,
  textColor = '#e2e8f0',
  hideRightLabel = false
) {
  const halfBody = bodyWidth / 2;
  return (
    <g>
      {pins.map((p) => {
        const isLeft = p.x < 0;
        const showText = isLeft || !hideRightLabel;
        if (!showText) return null;
        return (
          <text
            key={`conn-lbl-${p.id}`}
            x={isLeft ? -halfBody + 5 : halfBody - 5}
            y={p.y + 2.5}
            textAnchor={isLeft ? 'start' : 'end'}
            fontSize={6.2}
            fontWeight={700}
            fill={roleTextColor(p, textColor)}
            className="select-none font-mono"
          >
            {p.label}
          </text>
        );
      })}
    </g>
  );
}

/** Nhãn nhỏ góc phải phân biệt đầu Đực (M) / đầu Cái (F) */
function GenderBadge({ x, y, gender }: { x: number; y: number; gender: 'male' | 'female' }) {
  const isMale = gender === 'male';
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect
        x={-8}
        y={-6}
        width={16}
        height={12}
        rx={3}
        fill={isMale ? '#b45309' : '#0369a1'}
        stroke="#f8fafc"
        strokeWidth={0.7}
      />
      <text
        x={0}
        y={2.4}
        textAnchor="middle"
        fontSize={6.2}
        fontWeight={800}
        fill="#ffffff"
        className="select-none font-mono"
      >
        {isMale ? 'Đ' : 'C'}
      </text>
    </g>
  );
}

interface ConnectorPartSymbolProps {
  component: CircuitComponent;
}

export const ConnectorPartSymbol: React.FC<ConnectorPartSymbolProps> = ({ component }) => {
  const { type, properties } = component;
  const def = COMPONENT_DEFS[type];
  if (!def) return null;

  const isFull = getComponentPinMode(component) === 'full';
  const gender: 'male' | 'female' = properties.gender === 'male' ? 'male' : 'female';
  const pins = getComponentPins(component, def.pins);
  const fullSpec = isFull ? getFullPinoutSpec(type) : undefined;
  const bw = fullSpec ? fullSpec.width : def.width;
  const bh = fullSpec ? fullSpec.height : def.height;

  switch (type) {
    case 'jack_audio_35': {
      return (
        <g>
          {renderConnectorLeadLines(pins, bw)}
          <rect
            x={-bw / 2}
            y={-bh / 2}
            width={bw}
            height={bh}
            rx={6}
            fill="#1e293b"
            stroke="#475569"
            strokeWidth={2}
          />
          {renderConnectorLeadLabels(pins, bw, '#f8fafc')}
          {/* Đầu cắm / lỗ cắm 3.5mm phía phải */}
          {gender === 'male' ? (
            <g transform={`translate(${bw / 2 - 22}, -2)`}>
              <rect x={-16} y={-5} width={16} height={10} rx={2} fill="#475569" />
              <rect x={0} y={-3} width={22} height={6} rx={2} fill="#cbd5e1" stroke="#475569" strokeWidth={0.7} />
              <rect x={6} y={-3} width={2} height={6} fill="#0f172a" />
              <rect x={12} y={-3} width={2} height={6} fill="#0f172a" />
              {isFull && <rect x={16} y={-3} width={1.8} height={6} fill="#0f172a" />}
              <polygon points="22,-3 26,0 22,3" fill="#e2e8f0" />
            </g>
          ) : (
            <g transform={`translate(${bw / 2 - 20}, -2)`}>
              <circle cx={0} cy={0} r={14} fill="#334155" stroke="#94a3b8" strokeWidth={2} />
              <circle cx={0} cy={0} r={8.5} fill="#020617" stroke="#facc15" strokeWidth={1.3} />
              <circle cx={0} cy={0} r={3.5} fill="#0f172a" />
            </g>
          )}
          <text
            x={-bw / 2 + 46}
            y={bh / 2 - 7}
            textAnchor="middle"
            fontSize={6.5}
            fontWeight={700}
            fill="#7dd3fc"
            className="select-none font-mono"
          >
            {isFull ? '3.5 TRRS' : '3.5 TRS'}
          </text>
          <GenderBadge x={bw / 2 - 12} y={-bh / 2 + 10} gender={gender} />
        </g>
      );
    }

    case 'jack_dc_barrel': {
      return (
        <g>
          {renderConnectorLeadLines(pins, bw)}
          <rect
            x={-bw / 2}
            y={-bh / 2}
            width={bw}
            height={bh}
            rx={6}
            fill="#0f172a"
            stroke="#475569"
            strokeWidth={2}
          />
          {renderConnectorLeadLabels(pins, bw, '#f8fafc')}
          {gender === 'male' ? (
            <g transform={`translate(${bw / 2 - 20}, 0)`}>
              <rect x={-14} y={-8} width={14} height={16} rx={2} fill="#334155" />
              <rect x={0} y={-6} width={18} height={12} rx={2} fill="#e2e8f0" stroke="#64748b" strokeWidth={0.8} />
              <rect x={16} y={-6} width={4} height={12} rx={1} fill="#facc15" />
            </g>
          ) : (
            <g transform={`translate(${bw / 2 - 20}, 0)`}>
              <circle cx={0} cy={0} r={16} fill="#334155" stroke="#94a3b8" strokeWidth={2} />
              <circle cx={0} cy={0} r={10} fill="#020617" />
              <circle cx={0} cy={0} r={3.5} fill="#eab308" stroke="#fef08a" strokeWidth={0.8} />
            </g>
          )}
          <text
            x={4}
            y={bh / 2 - 7}
            textAnchor="middle"
            fontSize={6.2}
            fontWeight={700}
            fill="#fca5a5"
            className="select-none font-mono"
          >
            DC 5.5×2.1
          </text>
          <GenderBadge x={bw / 2 - 12} y={-bh / 2 + 10} gender={gender} />
        </g>
      );
    }

    case 'usb_20':
    case 'usb_30': {
      const is30 = type === 'usb_30';
      const tongueColor = is30 ? '#2563eb' : '#1e293b';
      const accentColor = is30 ? '#60a5fa' : '#94a3b8';
      return (
        <g>
          {renderConnectorLeadLines(pins, bw)}
          <rect
            x={-bw / 2}
            y={-bh / 2}
            width={bw}
            height={bh}
            rx={6}
            fill="#334155"
            stroke="#94a3b8"
            strokeWidth={2}
          />
          {renderConnectorLeadLabels(pins, bw, is30 ? '#bfdbfe' : '#e2e8f0')}
          {/* Khung cổng USB Type-A */}
          <g transform={`translate(${isFull && is30 ? 0 : bw / 2 - 22}, -2)`}>
            <rect
              x={-16}
              y={-22}
              width={32}
              height={44}
              rx={3}
              fill="#cbd5e1"
              stroke="#475569"
              strokeWidth={1.6}
            />
            <rect x={-12} y={-18} width={24} height={36} rx={2} fill="#0f172a" />
            <rect x={-9} y={-15} width={7} height={30} rx={1} fill={tongueColor} stroke={accentColor} strokeWidth={0.8} />
            {/* 4 tiếp điểm vàng USB 2.0 */}
            <rect x={-7} y={-12} width={3} height={4} fill="#facc15" />
            <rect x={-7} y={-5} width={3} height={4} fill="#facc15" />
            <rect x={-7} y={2} width={3} height={4} fill="#facc15" />
            <rect x={-7} y={9} width={3} height={4} fill="#facc15" />
            {/* 5 tiếp điểm SuperSpeed USB 3.0 */}
            {is30 && (
              <>
                <rect x={3} y={-13} width={4} height={3} fill="#facc15" />
                <rect x={3} y={-7} width={4} height={3} fill="#facc15" />
                <rect x={3} y={-1} width={4} height={3} fill="#facc15" />
                <rect x={3} y={5} width={4} height={3} fill="#facc15" />
                <rect x={3} y={11} width={4} height={3} fill="#facc15" />
              </>
            )}
          </g>
          <text
            x={isFull && is30 ? 0 : -4}
            y={bh / 2 - 7}
            textAnchor="middle"
            fontSize={6.5}
            fontWeight={800}
            fill={is30 ? '#93c5fd' : '#f8fafc'}
            className="select-none font-mono"
          >
            {is30 ? 'USB 3.0 SS' : 'USB 2.0'}
          </text>
          <GenderBadge x={isFull && is30 ? 0 : bw / 2 - 12} y={-bh / 2 + 10} gender={gender} />
        </g>
      );
    }

    case 'usb_mini':
    case 'usb_micro': {
      const isMicro = type === 'usb_micro';
      return (
        <g>
          {renderConnectorLeadLines(pins, bw)}
          <rect
            x={-bw / 2}
            y={-bh / 2}
            width={bw}
            height={bh}
            rx={6}
            fill="#1e293b"
            stroke="#64748b"
            strokeWidth={2}
          />
          {renderConnectorLeadLabels(pins, bw, '#e2e8f0')}
          <g transform={`translate(${bw / 2 - 22}, -2)`}>
            {isMicro ? (
              <polygon
                points="-11,-18 11,-18 11,10 6,18 -6,18 -11,10"
                fill="#cbd5e1"
                stroke="#475569"
                strokeWidth={1.6}
              />
            ) : (
              <polygon
                points="-12,-18 12,-18 12,18 -12,18 -15,12 -15,-12"
                fill="#cbd5e1"
                stroke="#475569"
                strokeWidth={1.6}
              />
            )}
            <polygon
              points={isMicro ? '-7,-14 7,-14 7,8 4,14 -4,14 -7,8' : '-8,-14 8,-14 8,14 -8,14 -10,10 -10,-10'}
              fill="#0f172a"
            />
            {[-9, -4.5, 0, 4.5, 9].map((py, idx) => (
              <rect key={idx} x={-2} y={py - 1.2} width={5} height={2.4} fill="#facc15" />
            ))}
          </g>
          <text
            x={4}
            y={bh / 2 - 7}
            textAnchor="middle"
            fontSize={6.2}
            fontWeight={800}
            fill="#e2e8f0"
            className="select-none font-mono"
          >
            {isMicro ? 'MICRO-USB' : 'MINI-USB'}
          </text>
          <GenderBadge x={bw / 2 - 12} y={-bh / 2 + 10} gender={gender} />
        </g>
      );
    }

    case 'usb_type_c': {
      return (
        <g>
          {renderConnectorLeadLines(pins, bw)}
          <rect
            x={-bw / 2}
            y={-bh / 2}
            width={bw}
            height={bh}
            rx={8}
            fill="#0f172a"
            stroke="#38bdf8"
            strokeWidth={2}
          />
          {renderConnectorLeadLabels(pins, bw, '#bae6fd')}
          {/* Khung oval đảo chiều USB Type-C */}
          <g transform="translate(0, -4)">
            <rect
              x={-16}
              y={-32}
              width={32}
              height={64}
              rx={16}
              fill="#cbd5e1"
              stroke="#475569"
              strokeWidth={1.8}
            />
            <rect x={-11} y={-27} width={22} height={54} rx={11} fill="#020617" />
            <rect x={-3} y={-22} width={6} height={44} rx={2} fill="#334155" stroke="#94a3b8" strokeWidth={0.8} />
            {[-17, -11, -5, 1, 7, 13, 19].map((py, idx) => (
              <rect key={idx} x={-6.5} y={py - 1} width={13} height={2} fill="#facc15" />
            ))}
          </g>
          <text
            x={0}
            y={bh / 2 - 10}
            textAnchor="middle"
            fontSize={7.2}
            fontWeight={800}
            fill="#38bdf8"
            className="select-none font-mono"
          >
            {isFull ? 'TYPE-C 15P' : 'TYPE-C'}
          </text>
          <GenderBadge x={0} y={-bh / 2 + 11} gender={gender} />
        </g>
      );
    }

    case 'lightning_port': {
      return (
        <g>
          {renderConnectorLeadLines(pins, bw)}
          <rect
            x={-bw / 2}
            y={-bh / 2}
            width={bw}
            height={bh}
            rx={7}
            fill="#1e293b"
            stroke="#eab308"
            strokeWidth={2}
          />
          {renderConnectorLeadLabels(pins, bw, '#fef08a')}
          <g transform={`translate(${isFull ? 0 : bw / 2 - 22}, -2)`}>
            <rect x={-11} y={-26} width={22} height={52} rx={10} fill="#e2e8f0" stroke="#64748b" strokeWidth={1.5} />
            {Array.from({ length: 8 }).map((_, idx) => (
              <rect
                key={idx}
                x={-6.5}
                y={-21 + idx * 5.6}
                width={13}
                height={3.2}
                rx={1}
                fill="#facc15"
                stroke="#a16207"
                strokeWidth={0.4}
              />
            ))}
          </g>
          <text
            x={isFull ? 0 : 2}
            y={bh / 2 - 7}
            textAnchor="middle"
            fontSize={6.2}
            fontWeight={800}
            fill="#fde047"
            className="select-none font-mono"
          >
            LIGHTNING
          </text>
          <GenderBadge x={isFull ? 0 : bw / 2 - 12} y={-bh / 2 + 10} gender={gender} />
        </g>
      );
    }

    case 'pin_header': {
      const dynSpec = getDynamicConnectorSpec(component);
      const count = clampDynamicPinCount('pin_header', properties.pinCount);
      const dbw = dynSpec ? dynSpec.width : bw;
      const dbh = dynSpec ? dynSpec.height : bh;
      const isTwoCol = Boolean(dynSpec?.twoColumn);
      const isMale = gender === 'male';

      return (
        <g>
          {renderConnectorLeadLines(pins, dbw)}
          <rect
            x={-dbw / 2}
            y={-dbh / 2}
            width={dbw}
            height={dbh}
            rx={4}
            fill="#0f172a"
            stroke="#64748b"
            strokeWidth={1.8}
          />
          {renderConnectorLeadLabels(pins, dbw, '#f8fafc')}
          {/* Vẽ chốt kim (Đực) hoặc lỗ cắm (Cái) đúng số lượng chân */}
          {pins.map((p) => {
            const isLeft = p.x < 0;
            const cx = isTwoCol ? (isLeft ? -14 : 14) : 10;
            return isMale ? (
              <g key={`hd-pin-${p.id}`}>
                <rect
                  x={cx - 4.5}
                  y={p.y - 4.5}
                  width={9}
                  height={9}
                  rx={1.5}
                  fill="#1e293b"
                  stroke="#475569"
                  strokeWidth={0.9}
                />
                <rect x={cx - 2.4} y={p.y - 2.4} width={4.8} height={4.8} fill="#facc15" />
              </g>
            ) : (
              <g key={`hd-skt-${p.id}`}>
                <rect
                  x={cx - 5.2}
                  y={p.y - 5.2}
                  width={10.4}
                  height={10.4}
                  rx={1.5}
                  fill="#334155"
                  stroke="#94a3b8"
                  strokeWidth={0.9}
                />
                <circle cx={cx} cy={p.y} r={2.8} fill="#020617" stroke="#facc15" strokeWidth={0.8} />
              </g>
            );
          })}
          <text
            x={0}
            y={-dbh / 2 + 11}
            textAnchor="middle"
            fontSize={6.2}
            fontWeight={800}
            fill="#fde047"
            className="select-none font-mono"
          >
            CN {count}P
          </text>
          <GenderBadge x={0} y={dbh / 2 - 10} gender={gender} />
        </g>
      );
    }

    case 'terminal_block': {
      const dynSpec = getDynamicConnectorSpec(component);
      const count = clampDynamicPinCount('terminal_block', properties.pinCount);
      const dbw = dynSpec ? dynSpec.width : bw;
      const dbh = dynSpec ? dynSpec.height : bh;

      return (
        <g>
          {renderConnectorLeadLines(pins, dbw)}
          <rect
            x={-dbw / 2}
            y={-dbh / 2}
            width={dbw}
            height={dbh}
            rx={4}
            fill="#15803d"
            stroke="#14532d"
            strokeWidth={2}
          />
          {renderConnectorLeadLabels(pins, dbw, '#ecfdf5')}
          {pins.map((p) => (
            <g key={`tb-screw-${p.id}`}>
              <rect
                x={-8}
                y={p.y - 7.5}
                width={36}
                height={15}
                rx={2}
                fill="#166534"
                stroke="#052e16"
                strokeWidth={0.8}
              />
              {/* Ốc vít siết dây */}
              <circle cx={4} cy={p.y} r={5.4} fill="#cbd5e1" stroke="#475569" strokeWidth={1} />
              <line x1={0.5} y1={p.y - 2} x2={7.5} y2={p.y + 2} stroke="#334155" strokeWidth={1.3} />
              {/* Ngõ đưa dây vào */}
              <circle cx={20} cy={p.y} r={4.2} fill="#052e16" stroke="#86efac" strokeWidth={0.7} />
            </g>
          ))}
          <text
            x={0}
            y={-dbh / 2 + 11}
            textAnchor="middle"
            fontSize={6.2}
            fontWeight={800}
            fill="#dcfce7"
            className="select-none font-mono"
          >
            DOMINO {count}P
          </text>
        </g>
      );
    }

    case 'rj11_jack':
    case 'rj45_jack': {
      const is45 = type === 'rj45_jack';
      const slots = is45 ? 8 : isFull ? 6 : 4;
      const bodyFill = is45 ? '#334155' : '#475569';
      return (
        <g>
          {renderConnectorLeadLines(pins, bw)}
          <rect
            x={-bw / 2}
            y={-bh / 2}
            width={bw}
            height={bh}
            rx={6}
            fill={bodyFill}
            stroke="#94a3b8"
            strokeWidth={2}
          />
          {renderConnectorLeadLabels(pins, bw, '#f8fafc')}
          <g transform={`translate(${isFull && is45 ? 2 : bw / 2 - 26}, 0)`}>
            <rect
              x={-18}
              y={is45 ? -34 : -24}
              width={36}
              height={is45 ? 68 : 48}
              rx={3}
              fill="#0f172a"
              stroke="#cbd5e1"
              strokeWidth={1.4}
            />
            {/* Ngàm khóa RJ ở phía trên */}
            <rect x={-18} y={-8} width={6} height={16} fill="#334155" />
            {/* Các lá đồng mạ vàng */}
            {Array.from({ length: slots }).map((_, idx) => {
              const span = is45 ? 52 : 34;
              const startY = -span / 2;
              const py = slots > 1 ? startY + (idx * span) / (slots - 1) : 0;
              return (
                <rect
                  key={idx}
                  x={2}
                  y={py - 1.5}
                  width={12}
                  height={3}
                  rx={0.8}
                  fill="#facc15"
                />
              );
            })}
            {/* Đèn báo Link/Activity trên RJ45 */}
            {is45 && (
              <>
                <rect x={12} y={-30} width={5} height={8} rx={1} fill="#22c55e" stroke="#052e16" strokeWidth={0.6} />
                <rect x={12} y={22} width={5} height={8} rx={1} fill="#eab308" stroke="#422006" strokeWidth={0.6} />
              </>
            )}
          </g>
          <text
            x={isFull && is45 ? 2 : 0}
            y={bh / 2 - 7}
            textAnchor="middle"
            fontSize={6.5}
            fontWeight={800}
            fill="#f8fafc"
            className="select-none font-mono"
          >
            {is45 ? 'RJ45 LAN' : isFull ? 'RJ11 6P6C' : 'RJ11 6P4C'}
          </text>
          <GenderBadge x={isFull && is45 ? 2 : bw / 2 - 12} y={-bh / 2 + 10} gender={gender} />
        </g>
      );
    }

    case 'ac_plug_1p':
    case 'ac_socket_1p': {
      const isPlug = type === 'ac_plug_1p';
      return (
        <g>
          {renderConnectorLeadLines(pins, bw)}
          <rect
            x={-bw / 2}
            y={-bh / 2}
            width={bw}
            height={bh}
            rx={10}
            fill={isPlug ? '#1e293b' : '#f8fafc'}
            stroke={isPlug ? '#f59e0b' : '#334155'}
            strokeWidth={2.2}
          />
          {renderConnectorLeadLabels(pins, bw, isPlug ? '#f8fafc' : '#0f172a')}
          {isPlug ? (
            <g transform={`translate(${bw / 2 - 22}, -2)`}>
              {/* Đế phích cắm & 3 chấu đồng L / N / PE */}
              <circle cx={-2} cy={0} r={19} fill="#334155" stroke="#94a3b8" strokeWidth={1.6} />
              <line x1={-2} y1={-12} x2={18} y2={-12} stroke="#facc15" strokeWidth={4.5} strokeLinecap="round" />
              <line x1={-2} y1={12} x2={18} y2={12} stroke="#cbd5e1" strokeWidth={4.5} strokeLinecap="round" />
              <line x1={-6} y1={0} x2={15} y2={0} stroke="#22c55e" strokeWidth={3.5} strokeLinecap="round" />
            </g>
          ) : (
            <g transform={`translate(${bw / 2 - 24}, -2)`}>
              {/* Mặt ổ cắm AC tròn âm 2P+PE */}
              <circle cx={0} cy={0} r={21} fill="#e2e8f0" stroke="#475569" strokeWidth={1.8} />
              <circle cx={0} cy={-10} r={4.2} fill="#0f172a" stroke="#ef4444" strokeWidth={1.2} />
              <circle cx={0} cy={10} r={4.2} fill="#0f172a" stroke="#334155" strokeWidth={1.2} />
              <rect x={8} y={-2.5} width={6} height={5} rx={1} fill="#16a34a" />
              <rect x={-14} y={-2.5} width={6} height={5} rx={1} fill="#16a34a" />
            </g>
          )}
          <text
            x={-2}
            y={bh / 2 - 6}
            textAnchor="middle"
            fontSize={6.2}
            fontWeight={800}
            fill={isPlug ? '#fde68a' : '#0f172a'}
            className="select-none font-mono"
          >
            {isPlug ? 'PHÍCH 220V' : 'Ổ CẮM 220V'}
          </text>
          <GenderBadge x={bw / 2 - 12} y={-bh / 2 + 10} gender={isPlug ? 'male' : 'female'} />
        </g>
      );
    }

    case 'ac_plug_3p':
    case 'ac_socket_3p': {
      const isPlug = type === 'ac_plug_3p';
      return (
        <g>
          {renderConnectorLeadLines(pins, bw)}
          <rect
            x={-bw / 2}
            y={-bh / 2}
            width={bw}
            height={bh}
            rx={10}
            fill="#991b1b"
            stroke="#450a0a"
            strokeWidth={2.2}
          />
          {renderConnectorLeadLabels(pins, bw, '#fee2e2')}
          <g transform={`translate(${bw / 2 - 28}, -2)`}>
            {/* Vỏ công nghiệp IEC 60309 đỏ 3P+N+PE (5 chấu tròn) */}
            <circle cx={0} cy={0} r={24} fill={isPlug ? '#b91c1c' : '#7f1d1d'} stroke="#fecaca" strokeWidth={2} />
            <circle cx={0} cy={0} r={19} fill={isPlug ? '#dc2626' : '#0f172a'} stroke="#450a0a" strokeWidth={1.2} />
            {[
              { x: -9, y: -7, c: '#ef4444' }, // L1
              { x: 9, y: -7, c: '#eab308' },  // L2
              { x: 10, y: 7, c: '#3b82f6' },  // L3
              { x: -9, y: 7, c: '#e2e8f0' },  // N
              { x: 0, y: 12, c: '#22c55e' },  // PE (chân lớn hơn)
            ].map((pin, idx) => (
              <circle
                key={idx}
                cx={pin.x}
                cy={pin.y}
                r={idx === 4 ? 4.2 : 3.2}
                fill={isPlug ? '#facc15' : '#020617'}
                stroke={pin.c}
                strokeWidth={1.5}
              />
            ))}
          </g>
          <text
            x={0}
            y={bh / 2 - 7}
            textAnchor="middle"
            fontSize={6.4}
            fontWeight={800}
            fill="#fef2f2"
            className="select-none font-mono"
          >
            {isPlug ? 'PHÍCH 380V 3P' : 'Ổ CẮM 380V 3P'}
          </text>
          <GenderBadge x={bw / 2 - 12} y={-bh / 2 + 10} gender={isPlug ? 'male' : 'female'} />
        </g>
      );
    }

    default:
      return null;
  }
};

export const CONNECTOR_MINI_ICONS: Partial<Record<ComponentType, { bg: string; fg: string; lbl: string }>> = {
  jack_audio_35: { bg: '#1e293b', fg: '#facc15', lbl: '3.5' },
  jack_dc_barrel: { bg: '#0f172a', fg: '#fca5a5', lbl: 'DC' },
  usb_20: { bg: '#334155', fg: '#f8fafc', lbl: 'USB2' },
  usb_30: { bg: '#1d4ed8', fg: '#dbeafe', lbl: 'USB3' },
  usb_mini: { bg: '#334155', fg: '#e2e8f0', lbl: 'MINI' },
  usb_micro: { bg: '#1e293b', fg: '#e2e8f0', lbl: 'µUSB' },
  usb_type_c: { bg: '#0f172a', fg: '#38bdf8', lbl: 'USB-C' },
  lightning_port: { bg: '#1e293b', fg: '#fde047', lbl: 'LTG' },
  pin_header: { bg: '#0f172a', fg: '#facc15', lbl: '2–24P' },
  terminal_block: { bg: '#15803d', fg: '#dcfce7', lbl: 'TB' },
  rj11_jack: { bg: '#475569', fg: '#f8fafc', lbl: 'RJ11' },
  rj45_jack: { bg: '#334155', fg: '#4ade80', lbl: 'RJ45' },
  ac_plug_1p: { bg: '#1e293b', fg: '#facc15', lbl: 'P-1P' },
  ac_socket_1p: { bg: '#e2e8f0', fg: '#0f172a', lbl: 'O-1P' },
  ac_plug_3p: { bg: '#b91c1c', fg: '#fef08a', lbl: 'P-3P' },
  ac_socket_3p: { bg: '#7f1d1d', fg: '#fecaca', lbl: 'O-3P' },
};

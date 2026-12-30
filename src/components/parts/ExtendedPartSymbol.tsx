import React from 'react';
import type { CircuitComponent, ComponentSimulationResult, ComponentType } from '../../engine/types';

interface ExtendedPartSymbolProps {
  component: CircuitComponent;
  simResult?: ComponentSimulationResult;
  isSimulating: boolean;
  onToggleSwitch?: (id: string) => void;
}

const PILOT_COLORS = {
  red: { off: '#7f1d1d', on: '#ef4444', glow: '#fca5a5' },
  yellow: { off: '#713f12', on: '#eab308', glow: '#fef08a' },
  green: { off: '#14532d', on: '#22c55e', glow: '#86efac' },
} as const;

export const ExtendedPartSymbol: React.FC<ExtendedPartSymbolProps> = ({
  component,
  simResult,
  isSimulating,
  onToggleSwitch,
}) => {
  const { type, properties, id } = component;
  const powered =
    isSimulating &&
    (simResult?.status === 'on' ||
      simResult?.status === 'ok' ||
      simResult?.status === 'active' ||
      simResult?.status === 'high' ||
      simResult?.status === 'running' ||
      (simResult?.brightness ?? 0) > 0.05);

  switch (type) {
    case 'esp32':
      return (
        <g>
          <rect x={-52} y={-68} width={104} height={136} rx={8} fill="#0f172a" stroke="#334155" strokeWidth={2} />
          <rect x={-32} y={-60} width={64} height={36} rx={4} fill="#cbd5e1" stroke="#64748b" strokeWidth={1.2} />
          <text x={0} y={-39} textAnchor="middle" fontSize={7.5} fontWeight={700} fill="#0f172a" className="select-none font-mono">
            ESP-WROOM
          </text>
          <rect x={-16} y={42} width={32} height={16} rx={2} fill="#94a3b8" />
          <circle cx={-34} cy={50} r={3} fill={powered ? '#ef4444' : '#450a0a'} />
          <circle cx={34} cy={50} r={3} fill={powered ? '#38bdf8' : '#0c4a6e'} />
          <text x={0} y={10} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#38bdf8" className="select-none font-mono">
            ESP32
          </text>
          <text x={0} y={24} textAnchor="middle" fontSize={6.5} fill="#94a3b8" className="select-none font-mono">
            Wi-Fi · 3.3V
          </text>
        </g>
      );

    case 'oled_ssd1306': {
      const msg = properties.displayText || 'DIENTUVN';
      const bitmap = properties.oledBitmap;
      const hasBitmap = typeof bitmap === 'string' && bitmap.length === 512;
      const textLines = msg.split('\n').slice(0, 4);
      return (
        <g>
          <rect x={-52} y={-38} width={104} height={76} rx={6} fill="#1d4ed8" stroke="#1e3a8a" strokeWidth={2} />
          <rect x={-44} y={-22} width={88} height={50} rx={3} fill="#020617" stroke="#334155" strokeWidth={1.5} />
          {powered ? (
            hasBitmap ? (
              <g transform="translate(-40, -18)">
                {Array.from({ length: 16 }).map((_, ry) =>
                  Array.from({ length: 32 }).map((__, cx) => {
                    if (bitmap[ry * 32 + cx] !== '1') return null;
                    return (
                      <rect
                        key={`${ry}_${cx}`}
                        x={cx * 2.5}
                        y={ry * 2.6}
                        width={2.2}
                        height={2.2}
                        fill="#38bdf8"
                      />
                    );
                  })
                )}
              </g>
            ) : textLines.length > 1 ? (
              <>
                <rect x={-42} y={-20} width={84} height={9} fill="#0284c7" fillOpacity={0.25} />
                <text x={0} y={-13} textAnchor="middle" fontSize={5.4} fill="#facc15" fontWeight={700} className="select-none font-mono">
                  OLED 0.96&quot; · SD
                </text>
                {textLines.map((ln, idx) => (
                  <text
                    key={idx}
                    x={-40}
                    y={-3 + idx * 8.2}
                    fontSize={6.2}
                    fill="#38bdf8"
                    fontWeight={600}
                    className="select-none font-mono"
                  >
                    {ln.slice(0, 18)}
                  </text>
                ))}
              </>
            ) : (
              <>
                <rect x={-42} y={-20} width={84} height={12} fill="#0284c7" fillOpacity={0.25} />
                <text x={0} y={-11} textAnchor="middle" fontSize={6.5} fill="#facc15" fontWeight={700} className="select-none font-mono">
                  OLED 0.96&quot; I2C
                </text>
                <text x={0} y={8} textAnchor="middle" fontSize={9.2} fill="#38bdf8" fontWeight={700} className="select-none font-mono">
                  {msg.slice(0, 13)}
                </text>
              </>
            )
          ) : (
            <text x={0} y={6} textAnchor="middle" fontSize={7.5} fill="#334155" className="select-none font-mono">
              SSD1306 OFF
            </text>
          )}
        </g>
      );
    }

    case 'opamp_lm358':
    case 'comparator_lm393': {
      const isComp = type === 'comparator_lm393';
      return (
        <g>
          <line x1={-56} y1={-16} x2={-34} y2={-16} stroke="#64748b" strokeWidth={2.5} />
          <line x1={-56} y1={16} x2={-34} y2={16} stroke="#64748b" strokeWidth={2.5} />
          <line x1={38} y1={0} x2={56} y2={0} stroke="#64748b" strokeWidth={2.5} />
          <line x1={0} y1={-44} x2={0} y2={-18} stroke="#64748b" strokeWidth={2} />
          <line x1={0} y1={18} x2={0} y2={44} stroke="#64748b" strokeWidth={2} />
          <polygon
            points="-36,-32 -36,32 40,0"
            fill={isComp ? '#1e293b' : '#0f172a'}
            stroke={powered ? '#38bdf8' : '#64748b'}
            strokeWidth={2}
          />
          <text x={-26} y={-12} fontSize={10} fontWeight={700} fill="#22c55e" className="select-none font-mono">+</text>
          <text x={-26} y={20} fontSize={11} fontWeight={700} fill="#ef4444" className="select-none font-mono">-</text>
          <text x={-4} y={3} textAnchor="middle" fontSize={7.8} fontWeight={700} fill="#e2e8f0" className="select-none font-mono">
            {isComp ? 'LM393' : 'LM358'}
          </text>
        </g>
      );
    }

    case 'ic_74hc595':
    case 'ic_cd4017':
    case 'ic_cd4511': {
      const h = type === 'ic_cd4511' ? 140 : type === 'ic_74hc595' ? 104 : 96;
      const lbl = type === 'ic_74hc595' ? '74HC595' : type === 'ic_cd4017' ? 'CD4017' : 'CD4511';
      const sub = type === 'ic_74hc595' ? 'SHIFT 8B' : type === 'ic_cd4017' ? 'COUNTER' : 'BCD-7SEG';
      return (
        <g>
          <rect x={-48} y={-h / 2} width={96} height={h} rx={6} fill="#1e293b" stroke={powered ? '#38bdf8' : '#475569'} strokeWidth={2} />
          <path d={`M -8 ${-h / 2} A 8 8 0 0 0 8 ${-h / 2}`} fill="#0f172a" stroke="#475569" strokeWidth={1.5} />
          <text x={0} y={-4} textAnchor="middle" fontSize={10} fontWeight={700} fill="#f8fafc" className="select-none font-mono">
            {lbl}
          </text>
          <text x={0} y={11} textAnchor="middle" fontSize={6.8} fill="#94a3b8" className="select-none font-mono">
            {sub}
          </text>
          <circle cx={0} cy={26} r={3.5} fill={powered ? '#22c55e' : '#334155'} />
        </g>
      );
    }

    case 'driver_l298n':
      return (
        <g>
          <rect x={-52} y={-54} width={104} height={108} rx={7} fill="#991b1b" stroke="#450a0a" strokeWidth={2} />
          <rect x={-32} y={-46} width={64} height={28} rx={3} fill="#334155" stroke="#94a3b8" strokeWidth={1.2} />
          <line x1={-20} y1={-46} x2={-20} y2={-18} stroke="#64748b" strokeWidth={1.5} />
          <line x1={0} y1={-46} x2={0} y2={-18} stroke="#64748b" strokeWidth={1.5} />
          <line x1={20} y1={-46} x2={20} y2={-18} stroke="#64748b" strokeWidth={1.5} />
          <text x={0} y={4} textAnchor="middle" fontSize={10} fontWeight={700} fill="#fef2f2" className="select-none font-mono">
            L298N
          </text>
          <text x={0} y={18} textAnchor="middle" fontSize={6.8} fill="#fecaca" className="select-none font-mono">
            CẦU H · L293D
          </text>
          <circle cx={34} cy={38} r={4} fill={powered ? '#ef4444' : '#450a0a'} />
        </g>
      );

    case 'dht22': {
      const temp = Math.round(properties.temperatureC ?? 28);
      const hum = Math.round(properties.humidityPct ?? 65);
      return (
        <g>
          <rect x={-36} y={-34} width={72} height={70} rx={6} fill="#f8fafc" stroke="#94a3b8" strokeWidth={2} />
          <rect x={-26} y={-24} width={52} height={26} rx={3} fill="#e2e8f0" stroke="#cbd5e1" strokeWidth={1.2} />
          <text x={0} y={-8} textAnchor="middle" fontSize={7.8} fontWeight={700} fill="#0f172a" className="select-none font-mono">
            {temp}°C · {hum}%
          </text>
          <text x={0} y={20} textAnchor="middle" fontSize={8} fontWeight={700} fill="#0284c7" className="select-none font-mono">
            DHT22
          </text>
        </g>
      );
    }

    case 'crystal':
      return (
        <g>
          <line x1={-40} y1={0} x2={-18} y2={0} stroke="#64748b" strokeWidth={2.5} />
          <line x1={18} y1={0} x2={40} y2={0} stroke="#64748b" strokeWidth={2.5} />
          <rect x={-24} y={-16} width={48} height={32} rx={12} fill="#cbd5e1" stroke="#475569" strokeWidth={2} />
          <line x1={-8} y1={-9} x2={-8} y2={9} stroke="#0f172a" strokeWidth={2} />
          <rect x={-4} y={-9} width={8} height={18} fill="none" stroke="#0f172a" strokeWidth={1.8} />
          <line x1={8} y1={-9} x2={8} y2={9} stroke="#0f172a" strokeWidth={2} />
        </g>
      );

    case 'varistor_mov':
      return (
        <g>
          <line x1={-40} y1={0} x2={-20} y2={0} stroke="#64748b" strokeWidth={2.5} />
          <line x1={20} y1={0} x2={40} y2={0} stroke="#64748b" strokeWidth={2.5} />
          <circle cx={0} cy={0} r={22} fill="#2563eb" stroke="#1e3a8a" strokeWidth={2} />
          <text x={0} y={-2} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#eff6ff" className="select-none font-mono">
            MOV
          </text>
          <text x={0} y={9} textAnchor="middle" fontSize={6.5} fill="#bfdbfe" className="select-none font-mono">
            {properties.voltage ?? 275}V
          </text>
        </g>
      );

    case 'estop_button': {
      const latched = Boolean(properties.estopLatched || properties.closed === false);
      return (
        <g
          className="cursor-pointer"
          onClick={(e) => {
            if (!onToggleSwitch) return;
            e.stopPropagation();
            onToggleSwitch(id);
          }}
        >
          <line x1={-40} y1={0} x2={-24} y2={0} stroke="#64748b" strokeWidth={2.5} />
          <line x1={24} y1={0} x2={40} y2={0} stroke="#64748b" strokeWidth={2.5} />
          <rect x={-26} y={-24} width={52} height={48} rx={6} fill="#facc15" stroke="#a16207" strokeWidth={2} />
          <circle cx={0} cy={0} r={latched ? 15 : 18} fill={latched ? '#991b1b' : '#dc2626'} stroke="#7f1d1d" strokeWidth={2} />
          <text x={0} y={3} textAnchor="middle" fontSize={6.8} fontWeight={700} fill="#ffffff" className="select-none font-mono">
            {latched ? 'LOCK' : 'STOP'}
          </text>
        </g>
      );
    }

    case 'pilot_lamp': {
      const pColor = properties.pilotColor ?? 'green';
      const pal = PILOT_COLORS[pColor];
      const lit = isSimulating && (simResult?.brightness ?? 0) > 0.05;
      return (
        <g>
          <line x1={-40} y1={0} x2={-22} y2={0} stroke="#64748b" strokeWidth={2.5} />
          <line x1={22} y1={0} x2={40} y2={0} stroke="#64748b" strokeWidth={2.5} />
          {lit && <circle cx={0} cy={0} r={27} fill={pal.glow} fillOpacity={0.38} />}
          <circle cx={0} cy={0} r={21} fill="#334155" stroke="#0f172a" strokeWidth={2} />
          <circle cx={0} cy={0} r={15} fill={lit ? pal.on : pal.off} stroke="#f8fafc" strokeWidth={1.2} />
          <circle cx={-5} cy={-5} r={4} fill="#ffffff" fillOpacity={lit ? 0.55 : 0.18} />
        </g>
      );
    }

    case 'vfd_drive': {
      const freq = properties.vfdFreqHz ?? 50;
      return (
        <g>
          <rect x={-50} y={-54} width={100} height={108} rx={7} fill="#334155" stroke="#0f172a" strokeWidth={2} />
          <rect x={-36} y={-40} width={72} height={28} rx={3} fill="#020617" stroke="#475569" strokeWidth={1.5} />
          <text x={0} y={-22} textAnchor="middle" fontSize={12} fontWeight={700} fill={powered ? '#4ade80' : '#14532d'} className="select-none font-mono">
            {freq.toFixed(1)}Hz
          </text>
          <text x={0} y={8} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#f8fafc" className="select-none font-mono">
            BIẾN TẦN
          </text>
          <text x={0} y={22} textAnchor="middle" fontSize={7.5} fill="#cbd5e1" className="select-none font-mono">
            VFD DRIVE
          </text>
          <circle cx={-20} cy={38} r={4} fill={powered ? '#22c55e' : '#334155'} />
          <circle cx={0} cy={38} r={4} fill="#f59e0b" />
          <circle cx={20} cy={38} r={4} fill="#ef4444" />
        </g>
      );
    }

    case 'submersible_pump_dc': {
      const running = isSimulating && simResult?.status === 'running';
      return (
        <g>
          <line x1={0} y1={-48} x2={0} y2={-26} stroke="#0284c7" strokeWidth={5} />
          <line x1={0} y1={26} x2={0} y2={48} stroke="#0284c7" strokeWidth={5} />
          <line x1={-56} y1={-18} x2={-30} y2={-18} stroke="#ef4444" strokeWidth={2.5} />
          <line x1={-56} y1={18} x2={-30} y2={18} stroke="#334155" strokeWidth={2.5} />
          <rect x={-34} y={-28} width={68} height={56} rx={12} fill="#0e7490" stroke="#155e75" strokeWidth={2} />
          <circle cx={0} cy={0} r={16} fill={running ? '#38bdf8' : '#164e63'} stroke="#e0f2fe" strokeWidth={1.8} />
          <text x={0} y={3.5} textAnchor="middle" fontSize={7.2} fontWeight={700} fill="#ffffff" className="select-none font-mono">
            {running ? 'BƠM!' : '12V'}
          </text>
        </g>
      );
    }

    case 'microphone': {
      const level = Math.max(0, Math.min(1, properties.micLevel ?? 0));
      const recording = Boolean(properties.micRecording);
      const barH = Math.max(4, Math.round(level * 28));
      return (
        <g>
          <rect x={-38} y={-34} width={76} height={68} rx={8} fill="#0f172a" stroke={recording ? '#ef4444' : powered ? '#10b981' : '#475569'} strokeWidth={2} />
          <rect x={-18} y={-24} width={22} height={32} rx={11} fill="#334155" stroke="#cbd5e1" strokeWidth={1.5} />
          <line x1={-12} y1={-14} x2={-2} y2={-14} stroke="#94a3b8" strokeWidth={1.2} />
          <line x1={-12} y1={-8} x2={-2} y2={-8} stroke="#94a3b8" strokeWidth={1.2} />
          <line x1={-12} y1={-2} x2={-2} y2={-2} stroke="#94a3b8" strokeWidth={1.2} />
          <path d="M -22 -4 A 15 15 0 0 0 8 -4" fill="none" stroke="#94a3b8" strokeWidth={1.8} />
          <line x1={-7} y1={11} x2={-7} y2={19} stroke="#94a3b8" strokeWidth={2} />
          <rect x={18} y={-20} width={8} height={28} rx={2} fill="#1e293b" stroke="#334155" strokeWidth={1} />
          <rect x={19} y={8 - barH} width={6} height={barH} rx={1.5} fill={recording ? '#ef4444' : '#22c55e'} />
          <circle cx={-26} cy={-22} r={3.5} fill={recording ? '#ef4444' : powered ? '#22c55e' : '#334155'} />
          <text x={0} y={28} textAnchor="middle" fontSize={6.8} fontWeight={700} fill="#e2e8f0" className="select-none font-mono">
            {recording ? 'REC ●' : 'MIC'}
          </text>
        </g>
      );
    }

    case 'sd_card': {
      const count = properties.sdMediaItems?.length ?? 0;
      return (
        <g>
          <rect x={-44} y={-38} width={88} height={76} rx={6} fill="#1e3a8a" stroke={powered ? '#38bdf8' : '#334155'} strokeWidth={2} />
          <path
            d="M -22 -28 L 14 -28 L 24 -18 L 24 20 L -22 20 Z"
            fill="#0f172a"
            stroke="#94a3b8"
            strokeWidth={1.5}
          />
          <rect x={-14} y={-22} width={5} height={11} rx={1} fill="#facc15" />
          <rect x={-6} y={-22} width={5} height={11} rx={1} fill="#facc15" />
          <rect x={2} y={-22} width={5} height={11} rx={1} fill="#facc15" />
          <rect x={10} y={-22} width={5} height={11} rx={1} fill="#facc15" />
          <text x={1} y={4} textAnchor="middle" fontSize={7.8} fontWeight={700} fill="#f8fafc" className="select-none font-mono">
            µSD
          </text>
          <text x={1} y={14} textAnchor="middle" fontSize={5.8} fill="#7dd3fc" className="select-none font-mono">
            {count} tệp
          </text>
          <text x={0} y={32} textAnchor="middle" fontSize={6.4} fontWeight={700} fill="#cbd5e1" className="select-none font-mono">
            SD CARD SPI
          </text>
        </g>
      );
    }

    default:
      return null;
  }
};

export const EXTENDED_MINI_ICONS: Partial<Record<ComponentType, { bg: string; fg: string; lbl: string }>> = {
  esp32: { bg: '#0f172a', fg: '#38bdf8', lbl: 'ESP' },
  oled_ssd1306: { bg: '#1d4ed8', fg: '#e0f2fe', lbl: 'OLED' },
  opamp_lm358: { bg: '#0f172a', fg: '#4ade80', lbl: '358' },
  comparator_lm393: { bg: '#1e293b', fg: '#38bdf8', lbl: '393' },
  ic_74hc595: { bg: '#1e293b', fg: '#facc15', lbl: '595' },
  ic_cd4017: { bg: '#1e293b', fg: '#fb923c', lbl: '4017' },
  ic_cd4511: { bg: '#1e293b', fg: '#c4b5fd', lbl: '4511' },
  driver_l298n: { bg: '#991b1b', fg: '#fef2f2', lbl: '298N' },
  dht22: { bg: '#e2e8f0', fg: '#0284c7', lbl: 'DHT' },
  crystal: { bg: '#cbd5e1', fg: '#0f172a', lbl: 'XTAL' },
  varistor_mov: { bg: '#2563eb', fg: '#eff6ff', lbl: 'MOV' },
  estop_button: { bg: '#dc2626', fg: '#fef08a', lbl: 'STOP' },
  pilot_lamp: { bg: '#16a34a', fg: '#ffffff', lbl: 'HL' },
  vfd_drive: { bg: '#334155', fg: '#4ade80', lbl: 'VFD' },
  submersible_pump_dc: { bg: '#0e7490', fg: '#e0f2fe', lbl: 'BƠM' },
  microphone: { bg: '#0f172a', fg: '#34d399', lbl: 'MIC' },
  sd_card: { bg: '#1e3a8a', fg: '#facc15', lbl: 'µSD' },
};

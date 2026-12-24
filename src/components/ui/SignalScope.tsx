import React, { useEffect, useState } from 'react';

interface SignalScopeProps {
  value: number;
  unit: string;
  label: string;
  isAc?: boolean;
  isSimulating: boolean;
}

const MAX_SAMPLES = 44;

export const SignalScope: React.FC<SignalScopeProps> = ({
  value,
  unit,
  label,
  isAc = false,
  isSimulating,
}) => {
  const [samples, setSamples] = useState<number[]>([]);

  useEffect(() => {
    if (!isSimulating) {
      setSamples([]);
      return;
    }
    setSamples((prev) => {
      if (isAc && Math.abs(value) > 0.5) {
        // Synthesize a clean 2-cycle 50Hz RMS sine wave snapshot for visual waveform intuition
        const amp = value * Math.SQRT2;
        const tOffset = (Date.now() / 80) % (Math.PI * 2);
        return Array.from({ length: MAX_SAMPLES }, (_, i) => {
          const theta = (i / (MAX_SAMPLES - 1)) * Math.PI * 4 + tOffset;
          return amp * Math.sin(theta);
        });
      }
      if (prev.length === 0) {
        return Array.from({ length: 16 }, () => value);
      }
      const next = [...prev, value];
      return next.length > MAX_SAMPLES ? next.slice(next.length - MAX_SAMPLES) : next;
    });
  }, [value, isAc, isSimulating]);

  if (!isSimulating || samples.length < 2) return null;

  const w = 236;
  const h = 58;
  const padY = 6;
  const minVal = Math.min(0, ...samples);
  const maxVal = Math.max(isAc ? 1 : 5, ...samples);
  const span = Math.max(0.5, maxVal - minVal);

  const points = samples
    .map((v, i) => {
      const x = (i / (samples.length - 1)) * w;
      const y = h - padY - ((v - minVal) / span) * (h - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const zeroY = h - padY - ((0 - minVal) / span) * (h - padY * 2);

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-950 p-2.5 dark:border-slate-800">
      <div className="mb-1.5 flex items-center justify-between text-[10px] font-mono">
        <span className="text-slate-400">{label}</span>
        <span className={isAc ? 'text-orange-400 font-semibold' : 'text-emerald-400 font-semibold'}>
          {value.toFixed(value >= 100 ? 1 : 2)} {unit}
          {isAc ? ' RMS' : ''}
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-[58px] w-full" aria-label={`Biểu đồ sóng ${label}`}>
        <line x1={0} y1={zeroY} x2={w} y2={zeroY} stroke="#334155" strokeDasharray="3 3" strokeWidth={1} />
        <line x1={0} y1={h / 2} x2={w} y2={h / 2} stroke="#1e293b" strokeWidth={0.8} />
        <polyline
          points={points}
          fill="none"
          stroke={isAc ? '#fb923c' : '#34d399'}
          strokeWidth={1.8}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

import React, { useEffect, useState } from 'react';

interface RangeNumberInputProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  valueBadge?: string;
  accentClassName?: string;
  onChange: (value: number) => void;
}

/**
 * Điều khiển tham số kết hợp thanh trượt (range) và ô nhập số trực tiếp,
 * thuận tiện khi chỉnh chính xác trên cả chuột lẫn màn hình cảm ứng.
 */
export const RangeNumberInput: React.FC<RangeNumberInputProps> = ({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  valueBadge,
  accentClassName = 'accent-sky-600',
  onChange,
}) => {
  const [draft, setDraft] = useState<string>(String(value));
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) {
      setDraft(String(value));
    }
  }, [value, editing]);

  const commit = (raw: string) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const clamped = Math.min(max, Math.max(min, parsed));
    const rounded = step < 1 ? Math.round(clamped * 100) / 100 : clamped;
    setDraft(String(rounded));
    onChange(rounded);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <label htmlFor={id} className="font-medium text-slate-700 dark:text-slate-300 truncate">
          {label}
        </label>
        <div className="flex shrink-0 items-center gap-1">
          {valueBadge && (
            <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
              {valueBadge}
            </span>
          )}
          <input
            type="number"
            inputMode="decimal"
            min={min}
            max={max}
            step={step}
            value={draft}
            aria-label={`${label} (nhập trực tiếp)`}
            onFocus={() => setEditing(true)}
            onChange={(e) => {
              const raw = e.target.value;
              setDraft(raw);
              const n = Number(raw);
              if (raw.trim() !== '' && Number.isFinite(n) && n >= min && n <= max) {
                onChange(step < 1 ? Math.round(n * 100) / 100 : n);
              }
            }}
            onBlur={() => {
              setEditing(false);
              commit(draft);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                (e.currentTarget as HTMLInputElement).blur();
              } else if (e.key === 'Escape') {
                setDraft(String(value));
                setEditing(false);
                (e.currentTarget as HTMLInputElement).blur();
              }
            }}
            className="w-16 rounded-md border border-slate-300 bg-white px-1.5 py-0.5 text-right font-mono text-[11px] font-semibold tabular-nums text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          {unit && (
            <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
              {unit}
            </span>
          )}
        </div>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`w-full ${accentClassName}`}
      />
    </div>
  );
};

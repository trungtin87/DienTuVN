import React, { useEffect, useState } from 'react';

export interface ColorPreset {
  name: string;
  value: string;
}

interface ColorPickerControlProps {
  label?: string;
  value: string;
  presets: ColorPreset[];
  onChange: (hex: string) => void;
  ariaLabel?: string;
}

function normalizeHex(input: string): string | null {
  const raw = input.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toLowerCase();
  if (/^[0-9a-fA-F]{6}$/.test(raw)) return `#${raw.toLowerCase()}`;
  if (/^#[0-9a-fA-F]{3}$/.test(raw)) {
    const r = raw[1];
    const g = raw[2];
    const b = raw[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return null;
}

/**
 * Bộ chọn màu kết hợp: các ô màu nhanh + color picker hệ thống + ô nhập mã Hex tự do.
 */
export const ColorPickerControl: React.FC<ColorPickerControlProps> = ({
  label,
  value,
  presets,
  onChange,
  ariaLabel = 'Chọn màu tùy chỉnh',
}) => {
  const safeHex = normalizeHex(value) ?? '#ef4444';
  const [hexDraft, setHexDraft] = useState(safeHex);

  useEffect(() => {
    setHexDraft(safeHex);
  }, [safeHex]);

  return (
    <div className="space-y-1.5">
      {label && (
        <p className="text-xs font-medium text-slate-700 dark:text-slate-300">{label}</p>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        {presets.map((c) => {
          const active = safeHex === c.value.toLowerCase();
          return (
            <button
              key={c.value}
              type="button"
              onClick={() => onChange(c.value)}
              className={`h-6 w-6 rounded-full border-2 transition-transform cursor-pointer shrink-0 ${
                active
                  ? 'scale-110 border-sky-500 ring-2 ring-sky-500/30'
                  : 'border-white dark:border-slate-800 hover:scale-105'
              }`}
              style={{ backgroundColor: c.value }}
              aria-label={`Chọn màu ${c.name}`}
              title={c.name}
            />
          );
        })}

        <label
          className="relative flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-slate-300 dark:border-slate-600"
          title="Mở bảng chọn màu bất kỳ"
          style={{ backgroundColor: safeHex }}
        >
          <input
            type="color"
            value={safeHex}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 h-10 w-10 -translate-x-1 -translate-y-1 cursor-pointer opacity-0"
            aria-label={ariaLabel}
          />
        </label>

        <input
          type="text"
          value={hexDraft}
          onChange={(e) => {
            const next = e.target.value;
            setHexDraft(next);
            const parsed = normalizeHex(next);
            if (parsed) onChange(parsed);
          }}
          onBlur={() => {
            const parsed = normalizeHex(hexDraft);
            if (parsed) {
              setHexDraft(parsed);
              onChange(parsed);
            } else {
              setHexDraft(safeHex);
            }
          }}
          maxLength={7}
          spellCheck={false}
          aria-label="Mã màu Hex"
          placeholder="#ff0000"
          className="w-[74px] rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-700 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        />
      </div>
    </div>
  );
};

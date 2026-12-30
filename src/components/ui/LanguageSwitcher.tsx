import React from 'react';
import type { AppLanguage } from '../../i18n/translations';

/** Biểu tượng cờ Việt Nam (SVG nội tuyến 100% offline, không phụ thuộc CDN) */
export const VietnamFlagIcon: React.FC<{ className?: string }> = ({ className = 'h-3.5 w-5' }) => (
  <svg
    viewBox="0 0 30 20"
    className={`rounded-[2px] shadow-[0_0_0_0.5px_rgba(15,23,42,0.2)] shrink-0 ${className}`}
    aria-hidden="true"
  >
    <rect width="30" height="20" fill="#da251d" />
    <polygon
      fill="#ffff00"
      points="15,4 16.47,8.53 21.24,8.53 17.38,11.33 18.85,15.85 15,13.06 11.15,15.85 12.62,11.33 8.76,8.53 13.53,8.53"
    />
  </svg>
);

/** Biểu tượng cờ Mỹ (SVG nội tuyến 100% offline, không phụ thuộc CDN) */
export const UsFlagIcon: React.FC<{ className?: string }> = ({ className = 'h-3.5 w-5' }) => (
  <svg
    viewBox="0 0 38 20"
    className={`rounded-[2px] shadow-[0_0_0_0.5px_rgba(15,23,42,0.2)] shrink-0 ${className}`}
    aria-hidden="true"
  >
    <rect width="38" height="20" fill="#ffffff" />
    {[0, 2, 4, 6, 8, 10, 12].map((idx) => (
      <rect
        key={idx}
        x="0"
        y={(idx * 20) / 13}
        width="38"
        height={20 / 13}
        fill="#b22234"
      />
    ))}
    <rect x="0" y="0" width="15.2" height={(7 * 20) / 13} fill="#3c3b6e" />
    {[2.1, 5.2, 8.3].map((cy, r) =>
      [2.2, 6.2, 10.2, 13.3].map((cx, c) => (
        <circle key={`${r}-${c}`} cx={cx} cy={cy} r={0.72} fill="#ffffff" />
      ))
    )}
    {[3.65, 6.75].map((cy, r) =>
      [4.2, 8.2, 11.8].map((cx, c) => (
        <circle key={`s-${r}-${c}`} cx={cx} cy={cy} r={0.72} fill="#ffffff" />
      ))
    )}
  </svg>
);

interface LanguageSwitcherProps {
  language: AppLanguage;
  onChange: (lang: AppLanguage) => void;
  compact?: boolean;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  language,
  onChange,
  compact = false,
}) => {
  return (
    <div
      role="group"
      aria-label={language === 'en' ? 'Language selector' : 'Chọn ngôn ngữ'}
      className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800/80"
    >
      <button
        type="button"
        onClick={() => onChange('vi')}
        aria-pressed={language === 'vi'}
        title="Tiếng Việt (Mặc định)"
        aria-label="Chuyển sang Tiếng Việt"
        className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] font-bold transition-colors cursor-pointer ${
          language === 'vi'
            ? 'bg-white text-slate-900 shadow-sm ring-1 ring-sky-500/60 dark:bg-slate-900 dark:text-white'
            : 'text-slate-500 opacity-70 hover:opacity-100 hover:bg-white/60 dark:text-slate-400 dark:hover:bg-slate-900/60'
        }`}
      >
        <VietnamFlagIcon className={compact ? 'h-3 w-[18px]' : 'h-3.5 w-[21px]'} />
        {!compact && <span className="hidden 2xl:inline">VI</span>}
      </button>
      <button
        type="button"
        onClick={() => onChange('en')}
        aria-pressed={language === 'en'}
        title="English (US)"
        aria-label="Switch to English"
        className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] font-bold transition-colors cursor-pointer ${
          language === 'en'
            ? 'bg-white text-slate-900 shadow-sm ring-1 ring-sky-500/60 dark:bg-slate-900 dark:text-white'
            : 'text-slate-500 opacity-70 hover:opacity-100 hover:bg-white/60 dark:text-slate-400 dark:hover:bg-slate-900/60'
        }`}
      >
        <UsFlagIcon className={compact ? 'h-3 w-[18px]' : 'h-3.5 w-[21px]'} />
        {!compact && <span className="hidden 2xl:inline">EN</span>}
      </button>
    </div>
  );
};

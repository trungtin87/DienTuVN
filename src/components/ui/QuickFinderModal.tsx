import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Search, X } from 'lucide-react';
import {
  PALETTE_GROUPS,
  searchComponents,
  type PaletteCategory,
} from '../../engine/componentMeta';
import type { ComponentType } from '../../engine/types';
import {
  getCategoryTitle,
  getComponentShortName,
  getUiText,
} from '../../i18n/translations';
import { useCircuitStore } from '../../store/useCircuitStore';

interface QuickFinderModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (type: ComponentType) => void;
}

const CATEGORY_TITLES: Record<PaletteCategory, string> = PALETTE_GROUPS.reduce(
  (acc, g) => {
    acc[g.id] = g.title;
    return acc;
  },
  {} as Record<PaletteCategory, string>
);

export const QuickFinderModal: React.FC<QuickFinderModalProps> = ({
  open,
  onClose,
  onSelect,
}) => {
  const language = useCircuitStore((s) => s.language);
  const t = getUiText(language).quickFinder;
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const results = useMemo(() => searchComponents(query), [query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const raf = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const el = itemRefs.current[activeIndex];
    if (el) el.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev + 1) % results.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = results[activeIndex];
      if (target) {
        onSelect(target.type);
        onClose();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/40 pt-[14vh] px-4 backdrop-blur-[2px]"
      onMouseDown={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.dialogAria}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-3.5 py-3 dark:border-slate-800">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.placeholder}
            className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
            aria-label={t.inputAria}
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            aria-label={t.closeAria}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="studio-scroll max-h-[340px] overflow-y-auto p-1.5">
          {results.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              {t.empty(query)}
            </p>
          ) : (
            results.map((def, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={def.type}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onSelect(def.type);
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-50 text-sky-900 dark:bg-sky-950/60 dark:text-sky-100'
                      : 'text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold truncate">
                        {language === 'en'
                          ? getComponentShortName(def.type, def.name, 'en')
                          : def.name}
                      </span>
                      <span className="shrink-0 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        {getCategoryTitle(def.category, CATEGORY_TITLES[def.category], language)}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {def.description}
                    </p>
                  </div>
                  {active && (
                    <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-3.5 py-2 text-[10px] text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
          <span>{t.footerHint}</span>
          <span className="font-mono font-semibold">Shift + Space</span>
        </div>
      </div>
    </div>
  );
};

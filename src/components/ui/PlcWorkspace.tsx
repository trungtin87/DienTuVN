import React, { useEffect, useRef, useState } from 'react';
import * as Blockly from 'blockly/core';
import 'blockly/blocks';
import { Copy, RotateCcw } from 'lucide-react';
import {
  DEFAULT_PLC_START_STOP_STATE,
  generatePlcLadderText,
  generatePlcStructuredText,
  PLC_AUTO_PUMP_VALVE_STATE,
  PLC_TOOLBOX_CONFIG,
  getPlcToolboxConfig,
  registerPlcBlocks,
} from '../../engine/plcBlockly';
import { useCircuitStore } from '../../store/useCircuitStore';

interface PlcWorkspaceProps {
  theme: 'light' | 'dark';
  isCompact: boolean;
}

const PLC_LIGHT_THEME = Blockly.Theme.defineTheme('machky_plc_light', {
  name: 'machky_plc_light',
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: '#f8fafc',
    toolboxBackgroundColour: '#ffffff',
    toolboxForegroundColour: '#1e293b',
    flyoutBackgroundColour: '#f1f5f9',
    flyoutForegroundColour: '#1e293b',
    scrollbarColour: '#cbd5e1',
  },
});

const PLC_DARK_THEME = Blockly.Theme.defineTheme('machky_plc_dark', {
  name: 'machky_plc_dark',
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: '#0f172a',
    toolboxBackgroundColour: '#1e293b',
    toolboxForegroundColour: '#f1f5f9',
    flyoutBackgroundColour: '#1e293b',
    flyoutForegroundColour: '#f1f5f9',
    scrollbarColour: '#475569',
  },
});

export const PlcWorkspace: React.FC<PlcWorkspaceProps> = ({ theme, isCompact }) => {
  const { plcBlocklyState, plcStCode, setPlcBlocklyState, setPlcStCode, language, showToast } =
    useCircuitStore();
  const isEn = language === 'en';
  const hostRef = useRef<HTMLDivElement | null>(null);
  const wsRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const loadingRef = useRef(false);
  const [viewMode, setViewMode] = useState<'split' | 'blocks' | 'code'>(isCompact ? 'blocks' : 'split');
  const [codeLang, setCodeLang] = useState<'st' | 'ld'>('st');
  const [ladderText, setLadderText] = useState<string>(() =>
    generatePlcLadderText(plcBlocklyState ?? DEFAULT_PLC_START_STOP_STATE)
  );

  useEffect(() => {
    if (!hostRef.current) return;
    registerPlcBlocks(language);

    const ws = Blockly.inject(hostRef.current, {
      toolbox: getPlcToolboxConfig(language) ?? PLC_TOOLBOX_CONFIG,
      horizontalLayout: isCompact,
      toolboxPosition: 'start',
      theme: theme === 'dark' ? PLC_DARK_THEME : PLC_LIGHT_THEME,
      grid: { spacing: 20, length: 2, colour: theme === 'dark' ? '#334155' : '#cbd5e1', snap: true },
      trashcan: true,
      move: { scrollbars: { horizontal: true, vertical: true }, drag: true, wheel: true },
      zoom: { controls: true, wheel: true, startScale: isCompact ? 0.58 : 0.62, maxScale: 1.5, minScale: 0.35 },
      sounds: false,
    });
    wsRef.current = ws;

    loadingRef.current = true;
    try {
      const initial = (plcBlocklyState ?? DEFAULT_PLC_START_STOP_STATE) as Record<string, unknown>;
      Blockly.serialization.workspaces.load(initial, ws);
      setLadderText(generatePlcLadderText(initial));
      if (!plcStCode) {
        setPlcStCode(generatePlcStructuredText(initial));
      }
    } catch {
      ws.clear();
      Blockly.serialization.workspaces.load(DEFAULT_PLC_START_STOP_STATE, ws);
      setLadderText(generatePlcLadderText(DEFAULT_PLC_START_STOP_STATE));
    } finally {
      loadingRef.current = false;
    }

    const onChange = (event: Blockly.Events.Abstract) => {
      if (loadingRef.current || event.isUiEvent) return;
      const saved = Blockly.serialization.workspaces.save(ws) as Record<string, unknown>;
      setPlcBlocklyState(saved);
      setLadderText(generatePlcLadderText(saved));
    };
    ws.addChangeListener(onChange);

    const resizeObs = new ResizeObserver(() => {
      if (hostRef.current && hostRef.current.clientWidth > 0 && hostRef.current.clientHeight > 0) {
        Blockly.svgResize(ws);
      }
    });
    resizeObs.observe(hostRef.current);

    const raf = window.requestAnimationFrame(() => {
      Blockly.svgResize(ws);
      if (ws.getTopBlocks(false).length > 0) {
        ws.zoomToFit();
      }
    });

    return () => {
      window.cancelAnimationFrame(raf);
      resizeObs.disconnect();
      ws.removeChangeListener(onChange);
      ws.dispose();
      wsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, language, isCompact]);

  useEffect(() => {
    const ws = wsRef.current;
    if (!ws || viewMode === 'code') return;
    const raf = window.requestAnimationFrame(() => Blockly.svgResize(ws));
    return () => window.cancelAnimationFrame(raf);
  }, [viewMode]);

  const loadPreset = (preset: Record<string, unknown>, label: string) => {
    const ws = wsRef.current;
    if (!ws) return;
    loadingRef.current = true;
    try {
      ws.clear();
      Blockly.serialization.workspaces.load(preset, ws);
    } finally {
      loadingRef.current = false;
    }
    setPlcBlocklyState(preset);
    setLadderText(generatePlcLadderText(preset));
    window.requestAnimationFrame(() => {
      Blockly.svgResize(ws);
      ws.zoomToFit();
    });
    showToast(
      isEn ? `Loaded PLC preset "${label}"!` : `Đã nạp mẫu PLC "${label}"!`,
      'success'
    );
  };

  const displayedCode =
    codeLang === 'st'
      ? plcStCode || generatePlcStructuredText(plcBlocklyState ?? DEFAULT_PLC_START_STOP_STATE)
      : ladderText;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(displayedCode);
      showToast(
        codeLang === 'st'
          ? isEn ? 'Copied Structured Text code!' : 'Đã chép mã Structured Text!'
          : isEn ? 'Copied Ladder diagram!' : 'Đã chép sơ đồ Ladder!',
        'success'
      );
    } catch {
      showToast(
        isEn ? 'Auto-copy is unavailable in this browser.' : 'Không thể chép tự động trên trình duyệt này.',
        'info'
      );
    }
  };

  return (
    <div className="flex h-full w-full flex-col overflow-hidden" data-testid="plc-workspace">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-indigo-200/70 bg-indigo-50/60 px-3 py-1.5 dark:border-indigo-900/50 dark:bg-indigo-950/30">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              loadPreset(
                DEFAULT_PLC_START_STOP_STATE,
                isEn ? 'Self-latch Start/Stop' : 'Tự giữ Start/Stop'
              )
            }
            className="inline-flex min-h-[26px] items-center gap-1 rounded-md border border-indigo-200 bg-white px-2 py-0.5 text-[11px] font-medium text-indigo-800 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-200 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>{isEn ? 'Start/Stop' : 'Tự giữ'}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              loadPreset(
                PLC_AUTO_PUMP_VALVE_STATE,
                isEn ? 'Pump + Solenoid Valve' : 'Bơm + Van điện từ'
              )
            }
            className="inline-flex min-h-[26px] items-center gap-1 rounded-md border border-cyan-200 bg-white px-2 py-0.5 text-[11px] font-medium text-cyan-800 hover:bg-cyan-50 dark:border-cyan-800 dark:bg-slate-900 dark:text-cyan-200 cursor-pointer"
          >
            <span>{isEn ? 'Pump + Valve TON' : 'Bơm + Van TON'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 text-[10.5px] font-semibold dark:border-slate-700 dark:bg-slate-900">
            {(['blocks', 'split', 'code'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`rounded px-2 py-0.5 cursor-pointer ${
                  viewMode === m
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                {m === 'blocks'
                  ? isEn ? 'Blocks' : 'Khối'
                  : m === 'split'
                    ? isEn ? 'Split' : 'Song song'
                    : isEn ? 'PLC Code' : 'Mã PLC'}
              </button>
            ))}
          </div>
          <div className="inline-flex rounded-md border border-slate-200 bg-white p-0.5 text-[10.5px] font-semibold dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              data-testid="plc-lang-st"
              onClick={() => setCodeLang('st')}
              className={`rounded px-2 py-0.5 cursor-pointer ${
                codeLang === 'st' ? 'bg-amber-500 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              ST
            </button>
            <button
              type="button"
              data-testid="plc-lang-ld"
              onClick={() => setCodeLang('ld')}
              className={`rounded px-2 py-0.5 cursor-pointer ${
                codeLang === 'ld' ? 'bg-amber-500 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Ladder
            </button>
          </div>
          <button
            type="button"
            onClick={copyCode}
            className="inline-flex min-h-[26px] items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
            title={isEn ? 'Copy PLC code' : 'Sao chép mã PLC'}
          >
            <Copy className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <div
          ref={hostRef}
          aria-hidden={viewMode === 'code'}
          className={`machky-blockly-host h-full min-w-0 ${
            viewMode === 'code'
              ? 'hidden'
              : viewMode === 'blocks'
                ? 'w-full'
                : 'w-[62%] border-r border-slate-200 dark:border-slate-800'
          }`}
        />
        {viewMode !== 'blocks' && (
          <textarea
            value={displayedCode}
            readOnly={codeLang === 'ld'}
            onChange={(e) => {
              if (codeLang === 'st') setPlcStCode(e.target.value);
            }}
            spellCheck={false}
            data-testid="plc-code-output"
            aria-label={codeLang === 'st' ? 'Mã IEC 61131-3 Structured Text' : 'Sơ đồ thang Ladder Diagram'}
            wrap="off"
            className={`h-full min-w-0 resize-none whitespace-pre overflow-auto bg-slate-950 p-3 font-mono text-[11px] leading-6 text-emerald-300 outline-none ${
              viewMode === 'code' ? 'w-full' : 'w-[38%]'
            }`}
          />
        )}
      </div>
    </div>
  );
};

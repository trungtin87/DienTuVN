import React, { useEffect, useRef, useState } from 'react';
import * as Blockly from 'blockly/core';
import 'blockly/blocks';
import { Blocks, Cpu, FileCode2, Maximize2, Minimize2, RotateCcw, Workflow, X } from 'lucide-react';
import {
  ARDUINO_TOOLBOX_CONFIG,
  DEFAULT_BLINK_BLOCKLY_STATE,
  SENSOR_LCD_BLOCKLY_STATE,
  SERVO_SWEEP_BLOCKLY_STATE,
  generateArduinoCppFromBlockly,
  getArduinoToolboxConfig,
  registerArduinoBlocks,
} from '../../engine/arduinoBlockly';
import { isProgrammableChip, useCircuitStore } from '../../store/useCircuitStore';
import { COMPONENT_DEFS } from '../../engine/componentMeta';
import { PlcWorkspace } from './PlcWorkspace';

const CODE_HEIGHT_KEY = 'mach_ky_code_height_v1';
const CODE_WIDTH_KEY = 'mach_ky_code_width_v1';
const DEFAULT_DOCK_HEIGHT = 340;
const DEFAULT_SIDE_WIDTH = 600;

const LIGHT_THEME = Blockly.Theme.defineTheme('machky_light', {
  name: 'machky_light',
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

const DARK_THEME = Blockly.Theme.defineTheme('machky_dark', {
  name: 'machky_dark',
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

function loadStoredSize(key: string, fallback: number, min: number, max: number): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const n = Number(raw);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  } catch {
    return fallback;
  }
}

export const CodeDrawer: React.FC = () => {
  const {
    codeDrawerOpen,
    setCodeDrawerOpen,
    codeDrawerTab: activeTab,
    setCodeDrawerTab: setActiveTab,
    blocklyState,
    blocklyStates,
    activeMcuId,
    setBlocklyState,
    setBlocklyStateForMcu,
    setArduinoCodeForMcu,
    setActiveMcuId,
    arduinoCodeByMcu,
    theme,
    isSimulating,
    components,
    simulationResult,
    language,
    showToast,
  } = useCircuitStore();
  const isEn = language === 'en';

  const containerRef = useRef<HTMLDivElement | null>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const loadingRef = useRef(false);
  const [maximized, setMaximized] = useState(false);
  const [autoSyncCode, setAutoSyncCode] = useState(true);
  const [generatedFallbackCode, setGeneratedFallbackCode] = useState<string>(() =>
    generateArduinoCppFromBlockly(DEFAULT_BLINK_BLOCKLY_STATE)
  );
  const [dockHeight, setDockHeight] = useState<number>(() =>
    typeof window !== 'undefined'
      ? loadStoredSize(CODE_HEIGHT_KEY, DEFAULT_DOCK_HEIGHT, 200, Math.round(window.innerHeight * 0.78))
      : DEFAULT_DOCK_HEIGHT
  );
  const [sideWidth, setSideWidth] = useState<number>(() =>
    typeof window !== 'undefined'
      ? loadStoredSize(CODE_WIDTH_KEY, DEFAULT_SIDE_WIDTH, 340, Math.round(window.innerWidth * 0.85))
      : DEFAULT_SIDE_WIDTH
  );
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [isCompact, setIsCompact] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const [resizing, setResizing] = useState(false);

  const programmableChips = components.filter(isProgrammableChip);
  const activeChip =
    programmableChips.find((chip) => chip.id === activeMcuId) ?? programmableChips[0] ?? null;

  useEffect(() => {
    const onWinResize = () => {
      setIsDesktop(window.innerWidth >= 768);
      setIsCompact(window.innerWidth < 640);
    };
    window.addEventListener('resize', onWinResize);
    return () => window.removeEventListener('resize', onWinResize);
  }, []);

  // Đồng bộ 1-chiều từ workspace Blockly sang mã nguồn Arduino C++
  const syncCodeFromState = (state: Record<string, unknown> | null) => {
    const cpp = generateArduinoCppFromBlockly(state ?? DEFAULT_BLINK_BLOCKLY_STATE);
    setGeneratedFallbackCode(cpp);
    if (activeChip) {
      setArduinoCodeForMcu(activeChip.id, cpp);
    }
    return cpp;
  };

  // Căn giữa & tính lại tỷ lệ hiển thị gọn gàng cho các khối lệnh trong workspace
  const syncWorkspaceLayout = (ws: Blockly.WorkspaceSvg, shouldCenter: boolean) => {
    const el = containerRef.current;
    if (!el || el.clientWidth <= 0 || el.clientHeight <= 0) return;

    Blockly.svgResize(ws);
    if (!shouldCenter) return;

    const topBlocks = ws.getTopBlocks(false);
    if (topBlocks.length === 0) return;

    ws.zoomToFit();
    const minScale = window.innerWidth < 640 ? 0.5 : 0.6;
    const maxScale = window.innerWidth < 640 ? 0.8 : 0.94;
    if (ws.scale > maxScale || ws.scale < minScale) {
      ws.setScale(Math.max(minScale, Math.min(maxScale, ws.scale)));
    }
    ws.scrollCenter();
  };

  useEffect(() => {
    if (!codeDrawerOpen || !containerRef.current) return;
    registerArduinoBlocks(language);

    const ws = Blockly.inject(containerRef.current, {
      toolbox: getArduinoToolboxConfig(language) ?? ARDUINO_TOOLBOX_CONFIG,
      horizontalLayout: isCompact,
      toolboxPosition: 'start',
      theme: theme === 'dark' ? DARK_THEME : LIGHT_THEME,
      grid: { spacing: 20, length: 2, colour: theme === 'dark' ? '#334155' : '#cbd5e1', snap: true },
      trashcan: true,
      move: {
        scrollbars: { horizontal: true, vertical: true },
        drag: true,
        wheel: true,
      },
      zoom: {
        controls: true,
        wheel: true,
        startScale: isCompact ? 0.72 : 0.9,
        maxScale: 1.6,
        minScale: 0.42,
      },
      sounds: false,
    });
    workspaceRef.current = ws;

    const loadState = (state: Record<string, unknown> | null) => {
      loadingRef.current = true;
      try {
        ws.clear();
        Blockly.serialization.workspaces.load(
          (state ?? DEFAULT_BLINK_BLOCKLY_STATE) as Record<string, unknown>,
          ws
        );
      } catch {
        ws.clear();
        Blockly.serialization.workspaces.load(DEFAULT_BLINK_BLOCKLY_STATE, ws);
      } finally {
        loadingRef.current = false;
      }
    };

    const activeState =
      activeChip ? blocklyStates[activeChip.id] ?? blocklyState : blocklyState;
    loadState(activeState);
    if (autoSyncCode) {
      syncCodeFromState(activeState);
    } else {
      setGeneratedFallbackCode(generateArduinoCppFromBlockly(activeState ?? DEFAULT_BLINK_BLOCKLY_STATE));
    }

    const onChange = (event: Blockly.Events.Abstract) => {
      if (loadingRef.current || event.isUiEvent) return;
      const saved = Blockly.serialization.workspaces.save(ws) as Record<string, unknown>;
      if (activeChip) setBlocklyStateForMcu(activeChip.id, saved);
      else setBlocklyState(saved);
      if (autoSyncCode) {
        const cpp = generateArduinoCppFromBlockly(saved);
        setGeneratedFallbackCode(cpp);
        if (activeChip) setArduinoCodeForMcu(activeChip.id, cpp);
      }
    };
    ws.addChangeListener(onChange);

    const resizeObs = new ResizeObserver(() => {
      if (containerRef.current && containerRef.current.clientWidth > 0 && containerRef.current.clientHeight > 0) {
        Blockly.svgResize(ws);
      }
    });
    resizeObs.observe(containerRef.current);

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        syncWorkspaceLayout(ws, true);
      });
    });
    const t = window.setTimeout(() => syncWorkspaceLayout(ws, true), 90);
    const onResize = () => Blockly.svgResize(ws);
    window.addEventListener('resize', onResize);

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(t);
      resizeObs.disconnect();
      window.removeEventListener('resize', onResize);
      ws.removeChangeListener(onChange);
      ws.dispose();
      workspaceRef.current = null;
    };
    // Chỉ khởi tạo lại khi mở ngăn, đổi giao diện, đổi ngôn ngữ, đổi chip hoặc vượt ngưỡng mobile/desktop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codeDrawerOpen, theme, language, activeChip?.id, isCompact]);

  useEffect(() => {
    if (!activeMcuId && programmableChips[0]) setActiveMcuId(programmableChips[0].id);
  }, [activeMcuId, programmableChips, setActiveMcuId]);

  // Reflow & căn giữa lại khối lệnh khi chuyển về tab Khối hoặc phóng lớn/thu nhỏ panel
  useEffect(() => {
    const ws = workspaceRef.current;
    if (!ws) return;
    if (activeTab === 'code' && autoSyncCode) {
      const latest = Blockly.serialization.workspaces.save(ws) as Record<string, unknown>;
      syncCodeFromState(latest);
      return;
    }
    if (activeTab !== 'blocks') return;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        syncWorkspaceLayout(ws, true);
      });
    });
    const timer = window.setTimeout(() => syncWorkspaceLayout(ws, true), 70);
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maximized, activeTab]);

  // Chỉ gọi svgResize khi người dùng đang kéo thay đổi kích thước để không giật góc nhìn
  useEffect(() => {
    const ws = workspaceRef.current;
    if (!ws || activeTab !== 'blocks') return;
    const frame = window.requestAnimationFrame(() => {
      syncWorkspaceLayout(ws, false);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [dockHeight, sideWidth, activeTab]);

  if (!codeDrawerOpen) return null;

  const loadPresetState = (preset: Record<string, unknown>, label: string) => {
    const ws = workspaceRef.current;
    if (!ws) return;
    loadingRef.current = true;
    try {
      ws.clear();
      Blockly.serialization.workspaces.load(preset, ws);
    } finally {
      loadingRef.current = false;
    }
    if (activeChip) setBlocklyStateForMcu(activeChip.id, preset);
    else setBlocklyState(preset);
    syncCodeFromState(preset);
    setActiveTab('blocks');
    window.requestAnimationFrame(() => syncWorkspaceLayout(ws, true));
    showToast(isEn ? `Loaded preset "${label}"!` : `Đã nạp mẫu "${label}"!`, 'success');
  };

  // Kéo thay đổi chiều cao khi ngăn nằm phía dưới (docked mode)
  const startVerticalResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startY = e.clientY;
    const startH = dockHeight;
    setResizing(true);
    let latestH = startH;

    const onMove = (ev: PointerEvent) => {
      const maxH = Math.round(window.innerHeight * 0.78);
      latestH = Math.min(maxH, Math.max(200, Math.round(startH + (startY - ev.clientY))));
      setDockHeight(latestH);
    };
    const onUp = () => {
      setResizing(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      try {
        window.localStorage.setItem(CODE_HEIGHT_KEY, String(latestH));
      } catch {
        // Bỏ qua lỗi lưu trữ
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  // Kéo thay đổi chiều rộng khi ngăn phóng lớn bên phải trên desktop
  const startHorizontalResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = sideWidth;
    setResizing(true);
    let latestW = startW;

    const onMove = (ev: PointerEvent) => {
      const maxW = Math.round(window.innerWidth * 0.85);
      latestW = Math.min(maxW, Math.max(340, Math.round(startW + (startX - ev.clientX))));
      setSideWidth(latestW);
    };
    const onUp = () => {
      setResizing(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      try {
        window.localStorage.setItem(CODE_WIDTH_KEY, String(latestW));
      } catch {
        // Bỏ qua lỗi lưu trữ
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleSwitchTab = (nextTab: 'blocks' | 'code' | 'plc') => {
    if (nextTab === 'code' && autoSyncCode && workspaceRef.current) {
      const saved = Blockly.serialization.workspaces.save(workspaceRef.current) as Record<string, unknown>;
      syncCodeFromState(saved);
    }
    setActiveTab(nextTab);
  };

  const currentCodeValue = activeChip
    ? arduinoCodeByMcu[activeChip.id] ?? generatedFallbackCode
    : generatedFallbackCode;

  const drawerStyle: React.CSSProperties | undefined = maximized
    ? isDesktop
      ? { width: `${sideWidth}px` }
      : undefined
    : { height: `${Math.min(dockHeight, Math.round((typeof window !== 'undefined' ? window.innerHeight : 800) * 0.78))}px` };

  return (
    <section
      aria-label={isEn ? 'Code & Blockly drawer' : 'Ngăn lập trình mã lệnh'}
      data-testid="code-drawer"
      style={drawerStyle}
      className={
        maximized
          ? 'fixed inset-0 z-50 flex flex-col bg-white shadow-2xl dark:bg-slate-900 md:inset-auto md:right-0 md:top-14 md:bottom-0 md:z-40 md:border-l md:border-slate-200 md:dark:border-slate-800'
          : 'relative z-20 flex shrink-0 flex-col border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
      }
    >
      {/* Thanh kéo đổi chiều cao (khi dock ở cạnh dưới) */}
      {!maximized && (
        <div
          role="separator"
          aria-orientation="horizontal"
          aria-label="Kéo để thay đổi chiều cao cửa sổ Mã lệnh"
          title="Kéo lên/xuống để thay đổi chiều cao"
          onPointerDown={startVerticalResize}
          className={`group flex h-2 w-full shrink-0 cursor-row-resize touch-none items-center justify-center transition-colors ${
            resizing ? 'bg-sky-500/20' : 'hover:bg-sky-500/15'
          }`}
        >
          <span
            className={`h-1 w-12 rounded-full transition-colors ${
              resizing ? 'bg-sky-500' : 'bg-slate-300 group-hover:bg-sky-500 dark:bg-slate-700'
            }`}
          />
        </div>
      )}

      {/* Thanh kéo đổi chiều rộng nằm gọn ở mép ngoài bên trái cửa sổ Mã lệnh (desktop) */}
      {maximized && isDesktop && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Kéo để thay đổi chiều rộng cửa sổ Mã lệnh"
          title="Kéo trái/phải để thay đổi chiều rộng"
          onPointerDown={startHorizontalResize}
          className={`group absolute right-full top-0 bottom-0 z-[90] flex w-2.5 cursor-col-resize touch-none items-center justify-center transition-colors ${
            resizing ? 'bg-sky-500/25' : 'bg-transparent hover:bg-sky-500/15'
          }`}
        >
          <span
            className={`h-10 w-0.5 rounded-full transition-colors ${
              resizing ? 'bg-sky-500' : 'bg-transparent group-hover:bg-sky-500'
            }`}
          />
        </div>
      )}

      {/* Thanh tiêu đề kèm 2 tab độc lập Khối / Arduino */}
      <div className="flex min-h-[44px] shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-1 dark:border-slate-800">
        <div className="flex min-w-0 items-center gap-2">
          <div
            role="tablist"
            aria-label={isEn ? 'Programming mode' : 'Chế độ lập trình'}
            className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'blocks'}
              onClick={() => handleSwitchTab('blocks')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'blocks'
                  ? 'bg-white text-sky-700 shadow-sm dark:bg-slate-900 dark:text-sky-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Blocks className="h-3.5 w-3.5" />
              <span>{isEn ? 'Blocks' : 'Khối'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'code'}
              onClick={() => handleSwitchTab('code')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'code'
                  ? 'bg-white text-sky-700 shadow-sm dark:bg-slate-900 dark:text-sky-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <FileCode2 className="h-3.5 w-3.5" />
              <span>Arduino</span>
            </button>
            <button
              type="button"
              role="tab"
              data-testid="code-tab-plc"
              aria-selected={activeTab === 'plc'}
              onClick={() => handleSwitchTab('plc')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'plc'
                  ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Workflow className="h-3.5 w-3.5" />
              <span>PLC</span>
            </button>
          </div>

          {programmableChips.length > 0 ? (
            <select
              value={activeChip?.id ?? ''}
              onChange={(e) => setActiveMcuId(e.target.value)}
              className="max-w-[125px] sm:max-w-[180px] truncate rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              aria-label={isEn ? 'Select target chip' : 'Chọn chip lập trình'}
            >
              {programmableChips.map((chip) => (
                <option key={chip.id} value={chip.id}>
                  {COMPONENT_DEFS[chip.type]?.shortName ?? chip.type} — {chip.id}
                </option>
              ))}
            </select>
          ) : (
            <span className="hidden xl:inline text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {activeTab === 'plc'
                ? 'IEC 61131-3 · ST & Ladder'
                : activeTab === 'code'
                  ? isEn ? 'Arduino C++ Source' : 'Mã Arduino C++'
                  : isEn ? '8 Arduino C++ Block Groups' : '8 nhóm khối chuẩn Arduino C++'}
            </span>
          )}
          {isSimulating && activeChip && (
            <span className="hidden xl:inline font-mono text-[11px] tabular-nums text-sky-700 dark:text-sky-400 whitespace-nowrap">
              A0: {simulationResult?.components[activeChip.id]?.analogReadA0 ?? 0} / 1023
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {activeTab === 'blocks' && (
            <>
              <button
                type="button"
                onClick={() => loadPresetState(DEFAULT_BLINK_BLOCKLY_STATE, 'Blink D2')}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                title={isEn ? 'Load D2 LED Blink preset' : 'Nạp mẫu nhấp nháy LED D2'}
              >
                <RotateCcw className="h-3 w-3" />
                <span className="hidden sm:inline">{isEn ? 'Blink' : 'Mẫu Blink'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  loadPresetState(
                    SENSOR_LCD_BLOCKLY_STATE,
                    isEn ? 'Sensor + LCD' : 'Đọc cảm biến + LCD'
                  )
                }
                className="inline-flex min-h-[30px] items-center gap-1 rounded-md border border-cyan-200 bg-cyan-50/70 px-2 py-1 text-[11px] font-medium text-cyan-800 hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-300 whitespace-nowrap cursor-pointer"
                title={isEn ? 'Load analog sensor A0 + LCD 16x2 + Serial sample' : 'Nạp mẫu đọc cảm biến A0 hiển thị lên LCD 16x2 và Serial'}
              >
                <Cpu className="h-3 w-3" />
                <span className="hidden sm:inline">{isEn ? 'Sensor + LCD' : 'Cảm biến + LCD'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  loadPresetState(SERVO_SWEEP_BLOCKLY_STATE, isEn ? 'Servo Sweep' : 'Quét Servo')
                }
                className="hidden lg:inline-flex min-h-[30px] items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                title={isEn ? 'Load Servo 0°–180° sweep loop sample' : 'Nạp mẫu quét Servo 0°–180° với vòng lặp for'}
              >
                <span>Servo</span>
              </button>
            </>
          )}
          {activeTab === 'code' && (
            <label className="hidden sm:inline-flex items-center gap-1.5 mr-1 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={autoSyncCode}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setAutoSyncCode(checked);
                  if (checked && workspaceRef.current) {
                    const saved = Blockly.serialization.workspaces.save(workspaceRef.current) as Record<string, unknown>;
                    syncCodeFromState(saved);
                  }
                }}
                className="accent-sky-600"
              />
              <span>{isEn ? 'Auto sync' : 'Tự đồng bộ'}</span>
            </label>
          )}
          <button
            type="button"
            onClick={() => setMaximized((value) => !value)}
            className="min-h-[30px] min-w-[30px] inline-flex items-center justify-center rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            aria-label={maximized ? (isEn ? 'Dock code drawer' : 'Thu nhỏ ngăn lập trình') : (isEn ? 'Expand code drawer' : 'Mở rộng ngăn lập trình')}
            title={maximized ? (isEn ? 'Dock to bottom' : 'Thu về cạnh dưới') : (isEn ? 'Expand to right side' : 'Phóng lớn bên phải')}
          >
            {maximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setCodeDrawerOpen(false)}
            className="min-h-[30px] min-w-[30px] inline-flex items-center justify-center rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            aria-label={isEn ? 'Close code drawer' : 'Đóng ngăn mã lệnh'}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Nội dung chiếm trọn 100% khung của tab đang chọn */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <div
          ref={containerRef}
          aria-hidden={activeTab !== 'blocks'}
          className={`machky-blockly-host h-full w-full ${activeTab === 'blocks' ? 'block' : 'hidden'}`}
        />
        {activeTab === 'code' && (
          <textarea
            value={currentCodeValue}
            onChange={(e) => {
              const next = e.target.value;
              setAutoSyncCode(false);
              setGeneratedFallbackCode(next);
              if (activeChip) setArduinoCodeForMcu(activeChip.id, next);
            }}
            spellCheck={false}
            aria-label="Trình soạn mã Arduino"
            data-testid="arduino-code-editor"
            className="h-full w-full resize-none bg-slate-950 p-4 font-mono text-xs leading-6 text-slate-100 outline-none"
          />
        )}
        {activeTab === 'plc' && <PlcWorkspace theme={theme} isCompact={isCompact} />}
      </div>
    </section>
  );
};

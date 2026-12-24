import React, { useEffect, useRef, useState } from 'react';
import * as Blockly from 'blockly/core';
import 'blockly/blocks';
import * as Vi from 'blockly/msg/vi';
import { Maximize2, Minimize2, RotateCcw, X } from 'lucide-react';
import { DEFAULT_BLINK_BLOCKLY_STATE } from '../../engine/blocklyRuntime';
import { isProgrammableChip, useCircuitStore } from '../../store/useCircuitStore';
import { COMPONENT_DEFS } from '../../engine/componentMeta';

let blocksRegistered = false;

function registerCustomMcuBlocks() {
  if (blocksRegistered) return;
  blocksRegistered = true;

  Blockly.setLocale(Vi as unknown as { [key: string]: string });

  Blockly.defineBlocksWithJsonArray([
    {
      type: 'mcu_on_start',
      message0: 'Khi bắt đầu %1 %2',
      args0: [
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'BODY' },
      ],
      colour: '#0284c7',
      tooltip: 'Chạy một lần khi bắt đầu mô phỏng.',
      helpUrl: '',
    },
    {
      type: 'mcu_forever',
      message0: 'Lặp mãi mãi %1 %2',
      args0: [
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'BODY' },
      ],
      colour: '#0284c7',
      tooltip: 'Lặp lại liên tục trong suốt quá trình mô phỏng.',
      helpUrl: '',
    },
    {
      type: 'mcu_digital_write',
      message0: 'Ghi chân Digital %1 mức %2',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: [
            ['D2', 'd2'],
            ['D3', 'd3'],
            ['D4', 'd4'],
            ['D5', 'd5'],
          ],
        },
        {
          type: 'field_dropdown',
          name: 'LEVEL',
          options: [
            ['CAO (5V)', 'HIGH'],
            ['THẤP (0V)', 'LOW'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#059669',
      tooltip: 'Đặt điện áp ngõ ra của chân Digital (5V hoặc 0V).',
      helpUrl: '',
    },
    {
      type: 'mcu_analog_read',
      message0: 'Đọc chân Analog A0',
      output: 'Number',
      colour: '#7c3aed',
      tooltip: 'Trả về giá trị từ 0 đến 1023 tương ứng 0V – 5V tại chân A0.',
      helpUrl: '',
    },
    {
      type: 'mcu_lcd_print',
      message0: 'In chữ ra LCD dòng %1: %2',
      args0: [
        {
          type: 'field_dropdown',
          name: 'LINE',
          options: [
            ['1', '1'],
            ['2', '2'],
          ],
        },
        {
          type: 'input_value',
          name: 'TEXT',
          check: ['String', 'Number'],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#0891b2',
      tooltip: 'Hiển thị chuỗi ký tự hoặc giá trị cảm biến A0 lên màn hình LCD 16x2 (tối đa 16 ký tự).',
      helpUrl: '',
    },
    {
      type: 'mcu_wait',
      message0: 'Chờ %1 giây',
      args0: [
        {
          type: 'input_value',
          name: 'SECONDS',
          check: 'Number',
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#d97706',
      tooltip: 'Tạm dừng thực thi trong khoảng thời gian (giây).',
      helpUrl: '',
    },
  ]);
}

const TOOLBOX_CONFIG = {
  kind: 'categoryToolbox',
  contents: [
    {
      kind: 'category',
      name: 'Điều khiển',
      colour: '#0284c7',
      contents: [
        { kind: 'block', type: 'mcu_on_start' },
        { kind: 'block', type: 'mcu_forever' },
        {
          kind: 'block',
          type: 'mcu_wait',
          inputs: {
            SECONDS: { shadow: { type: 'math_number', fields: { NUM: 0.5 } } },
          },
        },
      ],
    },
    {
      kind: 'category',
      name: 'Chân I/O & LCD',
      colour: '#059669',
      contents: [
        { kind: 'block', type: 'mcu_digital_write' },
        { kind: 'block', type: 'mcu_analog_read' },
        {
          kind: 'block',
          type: 'mcu_lcd_print',
          inputs: {
            TEXT: { shadow: { type: 'text', fields: { TEXT: 'Xin chao!' } } },
          },
        },
        { kind: 'block', type: 'text', fields: { TEXT: 'Mach Ky' } },
      ],
    },
    {
      kind: 'category',
      name: 'Logic & Toán',
      colour: '#7c3aed',
      contents: [
        { kind: 'block', type: 'controls_if' },
        { kind: 'block', type: 'logic_compare' },
        { kind: 'block', type: 'math_number', fields: { NUM: 512 } },
        { kind: 'block', type: 'logic_boolean' },
      ],
    },
  ],
};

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
    flyoutBackgroundColour: '#0f172a',
    flyoutForegroundColour: '#f1f5f9',
    scrollbarColour: '#475569',
  },
});

export const CodeDrawer: React.FC = () => {
  const {
    codeDrawerOpen,
    setCodeDrawerOpen,
    blocklyState,
    blocklyStates,
    activeMcuId,
    setBlocklyState,
    setBlocklyStateForMcu,
    setActiveMcuId,
    arduinoCodeByMcu,
    setArduinoCodeForMcu,
    theme,
    isSimulating,
    components,
    simulationResult,
    showToast,
  } = useCircuitStore();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const loadingRef = useRef(false);
  const [maximized, setMaximized] = useState(false);
  const [sideMode, setSideMode] = useState<'blocks' | 'code'>('blocks');

  const programmableChips = components.filter(isProgrammableChip);
  const activeChip =
    programmableChips.find((chip) => chip.id === activeMcuId) ?? programmableChips[0] ?? null;

  useEffect(() => {
    if (!codeDrawerOpen || !containerRef.current) return;
    registerCustomMcuBlocks();

    const ws = Blockly.inject(containerRef.current, {
      toolbox: TOOLBOX_CONFIG,
      theme: theme === 'dark' ? DARK_THEME : LIGHT_THEME,
      grid: { spacing: 20, length: 2, colour: theme === 'dark' ? '#334155' : '#cbd5e1', snap: true },
      trashcan: true,
      zoom: { controls: true, wheel: true, startScale: 0.9, maxScale: 1.8, minScale: 0.5 },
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
        // Fallback to default blink if stored state is invalid
        ws.clear();
        Blockly.serialization.workspaces.load(DEFAULT_BLINK_BLOCKLY_STATE, ws);
      } finally {
        loadingRef.current = false;
      }
    };

    const activeState =
      activeChip ? blocklyStates[activeChip.id] ?? blocklyState : blocklyState;
    loadState(activeState);

    const onChange = (event: Blockly.Events.Abstract) => {
      if (loadingRef.current || event.isUiEvent) return;
      const saved = Blockly.serialization.workspaces.save(ws) as Record<string, unknown>;
      if (activeChip) setBlocklyStateForMcu(activeChip.id, saved);
      else setBlocklyState(saved);
    };
    ws.addChangeListener(onChange);

    // Resize smoothly after drawer paints
    const t = window.setTimeout(() => Blockly.svgResize(ws), 40);
    const onResize = () => Blockly.svgResize(ws);
    window.addEventListener('resize', onResize);

    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', onResize);
      ws.removeChangeListener(onChange);
      ws.dispose();
      workspaceRef.current = null;
    };
    // Re-init only when opening drawer or changing theme cleanly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codeDrawerOpen, theme, activeChip?.id]);

  useEffect(() => {
    if (!activeMcuId && programmableChips[0]) setActiveMcuId(programmableChips[0].id);
  }, [activeMcuId, programmableChips]);

  useEffect(() => {
    const ws = workspaceRef.current;
    if (!ws) return;
    const frame = window.requestAnimationFrame(() => {
      Blockly.svgResize(ws);
      ws.scrollCenter();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [maximized, sideMode]);

  if (!codeDrawerOpen) return null;

  const handleResetBlink = () => {
    const ws = workspaceRef.current;
    if (!ws) return;
    loadingRef.current = true;
    ws.clear();
    Blockly.serialization.workspaces.load(DEFAULT_BLINK_BLOCKLY_STATE, ws);
    loadingRef.current = false;
    if (activeChip) setBlocklyStateForMcu(activeChip.id, DEFAULT_BLINK_BLOCKLY_STATE);
    else setBlocklyState(DEFAULT_BLINK_BLOCKLY_STATE);
    showToast('Đã khôi phục chương trình mẫu Blink D2.', 'success');
  };

  return (
    <section
      aria-label="Ngăn lập trình khối Blockly"
      className={
        maximized
          ? 'fixed right-0 top-12 bottom-0 z-40 flex w-[50vw] min-w-[420px] flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900'
          : 'relative z-20 flex h-[320px] sm:h-[340px] shrink-0 flex-col border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
      }
    >
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-3 dark:border-slate-800">
        <div className="flex min-w-0 items-center gap-3">
          <h2 className="text-xs font-semibold text-slate-900 dark:text-white whitespace-nowrap">
            Mã lệnh khối
          </h2>
          {programmableChips.length > 0 ? (
            <select
              value={activeChip?.id ?? ''}
              onChange={(e) => setActiveMcuId(e.target.value)}
              className="max-w-[220px] rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              aria-label="Chọn chip lập trình"
            >
              {programmableChips.map((chip) => (
                <option key={chip.id} value={chip.id}>
                  {COMPONENT_DEFS[chip.type]?.shortName ?? chip.type} — {chip.id}
                </option>
              ))}
            </select>
          ) : (
            <span className="hidden md:inline text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Thêm chip hỗ trợ lập trình vào vùng vẽ
            </span>
          )}
          {isSimulating && activeChip && (
            <span className="hidden lg:inline font-mono text-[11px] text-sky-700 dark:text-sky-400 whitespace-nowrap">
              A0: {simulationResult?.components[activeChip.id]?.analogReadA0 ?? 0} / 1023
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleResetBlink}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            title="Nạp chương trình mẫu nhấp nháy LED D2"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Mẫu Blink</span>
          </button>
          <button
            type="button"
            onClick={() => setMaximized((value) => !value)}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            aria-label={maximized ? 'Thu nhỏ ngăn lập trình' : 'Mở rộng ngăn lập trình sang bên phải'}
          >
            {maximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setCodeDrawerOpen(false)}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            aria-label="Đóng ngăn mã lệnh"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      {maximized && (
        <div className="flex h-9 shrink-0 items-center gap-1 border-b border-slate-200 px-3 dark:border-slate-800">
          <button type="button" onClick={() => setSideMode('blocks')} className={`rounded-md px-2 py-1 text-[11px] ${sideMode === 'blocks' ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300' : 'text-slate-500'}`}>Khối</button>
          <button type="button" onClick={() => setSideMode('code')} className={`rounded-md px-2 py-1 text-[11px] ${sideMode === 'code' ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300' : 'text-slate-500'}`}>Arduino</button>
        </div>
      )}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {(!maximized || sideMode === 'blocks') && (
          <div ref={containerRef} className={maximized ? 'h-full w-1/2 min-w-0 border-r border-slate-200 dark:border-slate-800' : 'h-full w-full'} />
        )}
        {maximized && (
          <textarea
            value={activeChip ? arduinoCodeByMcu[activeChip.id] ?? '// Viết mã Arduino cho chip này\nvoid setup() {\n}\n\nvoid loop() {\n}\n' : '// Thêm chip để lập trình Arduino'}
            onChange={(e) => activeChip && setArduinoCodeForMcu(activeChip.id, e.target.value)}
            spellCheck={false}
            aria-label="Trình soạn mã Arduino"
            className={sideMode === 'blocks' ? 'h-full w-1/2 resize-none bg-slate-950 p-3 font-mono text-xs leading-5 text-slate-100 outline-none' : 'h-full w-full resize-none bg-slate-950 p-3 font-mono text-xs leading-5 text-slate-100 outline-none'}
          />
        )}
      </div>
    </section>
  );
};

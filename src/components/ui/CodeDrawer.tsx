import React, { useEffect, useRef } from 'react';
import * as Blockly from 'blockly/core';
import 'blockly/blocks';
import * as Vi from 'blockly/msg/vi';
import { RotateCcw, X } from 'lucide-react';
import { DEFAULT_BLINK_BLOCKLY_STATE } from '../../engine/blocklyRuntime';
import { useCircuitStore } from '../../store/useCircuitStore';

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
    setBlocklyState,
    theme,
    isSimulating,
    components,
    simulationResult,
    showToast,
  } = useCircuitStore();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const loadingRef = useRef(false);

  const firstMcu = components.find((c) => c.type === 'mcu');
  const mcuSim = firstMcu ? simulationResult?.components[firstMcu.id] : undefined;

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

    loadState(blocklyState);

    const onChange = (event: Blockly.Events.Abstract) => {
      if (loadingRef.current || event.isUiEvent) return;
      const saved = Blockly.serialization.workspaces.save(ws) as Record<string, unknown>;
      setBlocklyState(saved);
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
  }, [codeDrawerOpen, theme]);

  if (!codeDrawerOpen) return null;

  const handleResetBlink = () => {
    const ws = workspaceRef.current;
    if (!ws) return;
    loadingRef.current = true;
    ws.clear();
    Blockly.serialization.workspaces.load(DEFAULT_BLINK_BLOCKLY_STATE, ws);
    loadingRef.current = false;
    setBlocklyState(DEFAULT_BLINK_BLOCKLY_STATE);
    showToast('Đã khôi phục chương trình mẫu Blink D2.', 'success');
  };

  return (
    <section
      aria-label="Ngăn lập trình khối Blockly"
      className="relative z-20 flex h-[320px] sm:h-[340px] shrink-0 flex-col border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex h-10 shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-3 dark:border-slate-800">
        <div className="flex min-w-0 items-center gap-3">
          <h2 className="text-xs font-semibold text-slate-900 dark:text-white whitespace-nowrap">
            Mã lệnh khối (MCU Mini)
          </h2>
          {isSimulating && firstMcu && (
            <span className="hidden sm:inline font-mono text-[11px] tabular-nums text-sky-700 dark:text-sky-400 whitespace-nowrap">
              A0: {mcuSim?.analogReadA0 ?? 0} / 1023
            </span>
          )}
          {!firstMcu && (
            <span className="hidden md:inline text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Thêm bo mạch MCU Mini vào vùng vẽ để chạy chương trình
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
            onClick={() => setCodeDrawerOpen(false)}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            aria-label="Đóng ngăn mã lệnh"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div ref={containerRef} className="flex-1 min-h-0 w-full" />
    </section>
  );
};

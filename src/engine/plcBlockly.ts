import * as Blockly from 'blockly/core';
import { ensureBlocklyLocale, type BlocklyLang } from './blocklyLocale';
import {
  PLC_BLOCK_EN,
  PLC_CATEGORY_NAMES_EN,
  PLC_IO_LABEL_EN,
  localizeBlockDefinitions,
} from './blocklyI18n';

let lastPlcLang: BlocklyLang | null = null;

const PLC_IO_OPTIONS: [string, string][] = [
  ['%IX0.0 (Start)', '%IX0.0'],
  ['%IX0.1 (Stop)', '%IX0.1'],
  ['%IX0.2 (Cảm biến mức)', '%IX0.2'],
  ['%IX0.3 (Công tắc phao)', '%IX0.3'],
  ['%IX0.4 (Cảm biến áp)', '%IX0.4'],
  ['%IX0.5 (Nút khẩn E-Stop)', '%IX0.5'],
  ['%QX0.0 (Bơm / Motor)', '%QX0.0'],
  ['%QX0.1 (Van điện từ)', '%QX0.1'],
  ['%QX0.2 (Đèn báo chạy)', '%QX0.2'],
  ['%QX0.3 (Còi cảnh báo)', '%QX0.3'],
  ['%MX0.0 (Cờ trung gian M0)', '%MX0.0'],
  ['%MX0.1 (Cờ trung gian M1)', '%MX0.1'],
];

const PLC_OUT_OPTIONS: [string, string][] = [
  ['%QX0.0 (Bơm / Motor)', '%QX0.0'],
  ['%QX0.1 (Van điện từ)', '%QX0.1'],
  ['%QX0.2 (Đèn báo chạy)', '%QX0.2'],
  ['%QX0.3 (Còi cảnh báo)', '%QX0.3'],
  ['%QX0.4 (Quạt làm mát)', '%QX0.4'],
  ['%MX0.0 (Cờ trung gian M0)', '%MX0.0'],
  ['%MX0.1 (Cờ trung gian M1)', '%MX0.1'],
];

export function registerPlcBlocks(lang: BlocklyLang = 'vi'): void {
  ensureBlocklyLocale(lang);
  if (lastPlcLang === lang) return;
  lastPlcLang = lang;

  const blockDefs: Record<string, unknown>[] = [
    {
      type: 'plc_program',
      message0: 'CHƯƠNG TRÌNH PLC %1 %2 %3',
      args0: [
        { type: 'field_input', name: 'NAME', text: 'PLC_Main' },
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'RUNGS' },
      ],
      colour: '#4338ca',
      tooltip: 'Khối chương trình chính IEC 61131-3 (PROGRAM ... END_PROGRAM)',
    },
    {
      type: 'plc_comment',
      message0: '(* Ghi chú: %1 *)',
      args0: [{ type: 'field_input', name: 'TEXT', text: 'Mạch điều khiển' }],
      previousStatement: null,
      nextStatement: null,
      colour: '#64748b',
      tooltip: 'Ghi chú cho nhánh Ladder / Structured Text',
    },
    {
      type: 'plc_contact_no',
      message0: 'NO [ ] %1',
      args0: [{ type: 'field_dropdown', name: 'ADDR', options: PLC_IO_OPTIONS }],
      output: 'Boolean',
      colour: '#0284c7',
      tooltip: 'Tiếp điểm thường mở (Normally Open)',
    },
    {
      type: 'plc_contact_nc',
      message0: 'NC [/] %1',
      args0: [{ type: 'field_dropdown', name: 'ADDR', options: PLC_IO_OPTIONS }],
      output: 'Boolean',
      colour: '#0369a1',
      tooltip: 'Tiếp điểm thường đóng (Normally Closed / NOT)',
    },
    {
      type: 'plc_logic_and',
      message0: '%1 AND (Nối tiếp) %2',
      args0: [
        { type: 'input_value', name: 'A', check: 'Boolean' },
        { type: 'input_value', name: 'B', check: 'Boolean' },
      ],
      output: 'Boolean',
      inputsInline: true,
      colour: '#0d9488',
      tooltip: 'Mắc nối tiếp 2 điều kiện logic (AND)',
    },
    {
      type: 'plc_logic_or',
      message0: '%1 OR (Song song) %2',
      args0: [
        { type: 'input_value', name: 'A', check: 'Boolean' },
        { type: 'input_value', name: 'B', check: 'Boolean' },
      ],
      output: 'Boolean',
      inputsInline: true,
      colour: '#0f766e',
      tooltip: 'Mắc song song 2 điều kiện logic (OR / Tự giữ)',
    },
    {
      type: 'plc_coil',
      message0: 'Khi %1  →  Cuộn dây ( ) %2',
      args0: [
        { type: 'input_value', name: 'COND', check: 'Boolean' },
        { type: 'field_dropdown', name: 'ADDR', options: PLC_OUT_OPTIONS },
      ],
      previousStatement: null,
      nextStatement: null,
      inputsInline: true,
      colour: '#d97706',
      tooltip: 'Xuất tín hiệu ra cuộn dây ngõ ra PLC',
    },
    {
      type: 'plc_set_reset',
      message0: 'Khi %1  →  %2 %3',
      args0: [
        { type: 'input_value', name: 'COND', check: 'Boolean' },
        {
          type: 'field_dropdown',
          name: 'OP',
          options: [
            ['SET (S)', 'SET'],
            ['RESET (R)', 'RESET'],
          ],
        },
        { type: 'field_dropdown', name: 'ADDR', options: PLC_OUT_OPTIONS },
      ],
      previousStatement: null,
      nextStatement: null,
      inputsInline: true,
      colour: '#b45309',
      tooltip: 'Chốt giữ (SET) hoặc xóa (RESET) trạng thái bit ngõ ra',
    },
    {
      type: 'plc_timer_ton',
      message0: 'TON %1 khi %2 trễ %3 giây  →  %4',
      args0: [
        { type: 'field_input', name: 'NAME', text: 'T1' },
        { type: 'input_value', name: 'IN', check: 'Boolean' },
        { type: 'field_number', name: 'PT', value: 5, min: 1, max: 3600 },
        { type: 'field_dropdown', name: 'OUT', options: PLC_OUT_OPTIONS },
      ],
      previousStatement: null,
      nextStatement: null,
      inputsInline: true,
      colour: '#7c3aed',
      tooltip: 'Timer đóng trễ TON (IEC 61131-3)',
    },
    {
      type: 'plc_counter_ctu',
      message0: 'CTU %1 xung %2 đủ %3 lần  →  %4',
      args0: [
        { type: 'field_input', name: 'NAME', text: 'C1' },
        { type: 'input_value', name: 'CU', check: 'Boolean' },
        { type: 'field_number', name: 'PV', value: 10, min: 1, max: 9999 },
        { type: 'field_dropdown', name: 'OUT', options: PLC_OUT_OPTIONS },
      ],
      previousStatement: null,
      nextStatement: null,
      inputsInline: true,
      colour: '#9333ea',
      tooltip: 'Bộ đếm tiến CTU (IEC 61131-3)',
    },
  ];
  Blockly.defineBlocksWithJsonArray(
    localizeBlockDefinitions(blockDefs, lang, PLC_BLOCK_EN, PLC_IO_LABEL_EN)
  );
}

export const PLC_TOOLBOX_CONFIG: Blockly.utils.toolbox.ToolboxInfo = {
  kind: 'categoryToolbox',
  contents: [
    {
      kind: 'category',
      name: 'Chương trình',
      colour: '#4338ca',
      contents: [
        { kind: 'block', type: 'plc_program' },
        { kind: 'block', type: 'plc_comment' },
      ],
    },
    {
      kind: 'category',
      name: 'Tiếp điểm & Logic',
      colour: '#0284c7',
      contents: [
        { kind: 'block', type: 'plc_contact_no' },
        { kind: 'block', type: 'plc_contact_nc' },
        { kind: 'block', type: 'plc_logic_and' },
        { kind: 'block', type: 'plc_logic_or' },
      ],
    },
    {
      kind: 'category',
      name: 'Cuộn dây (Output)',
      colour: '#d97706',
      contents: [
        { kind: 'block', type: 'plc_coil' },
        { kind: 'block', type: 'plc_set_reset' },
      ],
    },
    {
      kind: 'category',
      name: 'Timer & Counter',
      colour: '#7c3aed',
      contents: [
        { kind: 'block', type: 'plc_timer_ton' },
        { kind: 'block', type: 'plc_counter_ctu' },
      ],
    },
  ],
};

/** Trả về cấu hình Toolbox PLC đã dịch tên danh mục sang tiếng Việt hoặc tiếng Anh */
export function getPlcToolboxConfig(
  lang: BlocklyLang = 'vi'
): Blockly.utils.toolbox.ToolboxInfo {
  if (lang !== 'en') return PLC_TOOLBOX_CONFIG;
  return {
    ...PLC_TOOLBOX_CONFIG,
    contents: PLC_TOOLBOX_CONFIG.contents.map((cat) => {
      if (cat.kind === 'category' && 'name' in cat) {
        return {
          ...cat,
          name: PLC_CATEGORY_NAMES_EN[cat.name] ?? cat.name,
        };
      }
      return cat;
    }),
  };
}

/** Mẫu 1: Mạch khởi động tự giữ Start / Stop cho Động cơ hoặc Bơm */
export const DEFAULT_PLC_START_STOP_STATE: Record<string, unknown> = {
  blocks: {
    languageVersion: 0,
    blocks: [
      {
        type: 'plc_program',
        x: 36,
        y: 32,
        fields: { NAME: 'KhoiDongTuGiu' },
        inputs: {
          RUNGS: {
            block: {
              type: 'plc_comment',
              fields: { TEXT: 'Mạch tự giữ Start (%IX0.0) / Stop (%IX0.1) → Motor (%QX0.0)' },
              next: {
                block: {
                  type: 'plc_coil',
                  fields: { ADDR: '%QX0.0' },
                  inputs: {
                    COND: {
                      block: {
                        type: 'plc_logic_and',
                        inputs: {
                          A: {
                            block: {
                              type: 'plc_logic_or',
                              inputs: {
                                A: { block: { type: 'plc_contact_no', fields: { ADDR: '%IX0.0' } } },
                                B: { block: { type: 'plc_contact_no', fields: { ADDR: '%QX0.0' } } },
                              },
                            },
                          },
                          B: { block: { type: 'plc_contact_nc', fields: { ADDR: '%IX0.1' } } },
                        },
                      },
                    },
                  },
                  next: {
                    block: {
                      type: 'plc_coil',
                      fields: { ADDR: '%QX0.2' },
                      inputs: {
                        COND: { block: { type: 'plc_contact_no', fields: { ADDR: '%QX0.0' } } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    ],
  },
};

/** Mẫu 2: Tự động bơm nước & mở van điện từ tưới theo phao bồn + trễ TON */
export const PLC_AUTO_PUMP_VALVE_STATE: Record<string, unknown> = {
  blocks: {
    languageVersion: 0,
    blocks: [
      {
        type: 'plc_program',
        x: 36,
        y: 32,
        fields: { NAME: 'TuoiTuDong' },
        inputs: {
          RUNGS: {
            block: {
              type: 'plc_comment',
              fields: { TEXT: 'Bơm nước (%QX0.0) và mở van điện từ (%QX0.1) sau 3 giây' },
              next: {
                block: {
                  type: 'plc_coil',
                  fields: { ADDR: '%QX0.0' },
                  inputs: {
                    COND: {
                      block: {
                        type: 'plc_logic_and',
                        inputs: {
                          A: { block: { type: 'plc_contact_no', fields: { ADDR: '%IX0.3' } } },
                          B: { block: { type: 'plc_contact_nc', fields: { ADDR: '%IX0.5' } } },
                        },
                      },
                    },
                  },
                  next: {
                    block: {
                      type: 'plc_timer_ton',
                      fields: { NAME: 'T_Valve', PT: 3, OUT: '%QX0.1' },
                      inputs: {
                        IN: { block: { type: 'plc_contact_no', fields: { ADDR: '%QX0.0' } } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    ],
  },
};

interface BlockNode {
  type?: string;
  fields?: Record<string, unknown>;
  inputs?: Record<string, { block?: BlockNode }>;
  next?: { block?: BlockNode };
}

function safeName(raw: unknown, fallback: string): string {
  const txt = String(raw ?? fallback).replace(/[^a-zA-Z0-9_]/g, '_');
  return txt.length > 0 ? txt : fallback;
}

function exprToSt(node: BlockNode | undefined): string {
  if (!node) return 'FALSE';
  switch (node.type) {
    case 'plc_contact_no':
      return String(node.fields?.ADDR ?? '%IX0.0');
    case 'plc_contact_nc':
      return `NOT ${String(node.fields?.ADDR ?? '%IX0.1')}`;
    case 'plc_logic_and': {
      const a = exprToSt(node.inputs?.A?.block);
      const b = exprToSt(node.inputs?.B?.block);
      return `(${a} AND ${b})`;
    }
    case 'plc_logic_or': {
      const a = exprToSt(node.inputs?.A?.block);
      const b = exprToSt(node.inputs?.B?.block);
      return `(${a} OR ${b})`;
    }
    default:
      return 'FALSE';
  }
}

function exprToLadder(node: BlockNode | undefined): string {
  if (!node) return '[   ]';
  switch (node.type) {
    case 'plc_contact_no':
      return `[ ${String(node.fields?.ADDR ?? '%IX0.0')} ]`;
    case 'plc_contact_nc':
      return `[/${String(node.fields?.ADDR ?? '%IX0.1')}]`;
    case 'plc_logic_and':
      return `${exprToLadder(node.inputs?.A?.block)}---${exprToLadder(node.inputs?.B?.block)}`;
    case 'plc_logic_or':
      return `(${exprToLadder(node.inputs?.A?.block)} || ${exprToLadder(node.inputs?.B?.block)})`;
    default:
      return '[ ? ]';
  }
}

/** Biên dịch trạng thái Blockly PLC sang mã nguồn IEC 61131-3 Structured Text (ST) */
export function generatePlcStructuredText(state: Record<string, unknown> | null): string {
  const topBlocks = ((state?.blocks as { blocks?: BlockNode[] } | undefined)?.blocks ?? []) as BlockNode[];
  const prog = topBlocks.find((b) => b.type === 'plc_program');
  const progName = safeName(prog?.fields?.NAME, 'PLC_Main');

  const vars: string[] = [];
  const body: string[] = [];
  const seenVar = new Set<string>();

  const walkRung = (node: BlockNode | undefined) => {
    let cur = node;
    while (cur) {
      switch (cur.type) {
        case 'plc_comment': {
          const text = String(cur.fields?.TEXT ?? '').replace(/\*\)/g, '');
          body.push(`(* ${text} *)`);
          break;
        }
        case 'plc_coil': {
          const addr = String(cur.fields?.ADDR ?? '%QX0.0');
          const cond = exprToSt(cur.inputs?.COND?.block);
          body.push(`${addr} := ${cond};`);
          break;
        }
        case 'plc_set_reset': {
          const addr = String(cur.fields?.ADDR ?? '%QX0.0');
          const op = String(cur.fields?.OP ?? 'SET');
          const cond = exprToSt(cur.inputs?.COND?.block);
          body.push(`IF ${cond} THEN`);
          body.push(`  ${addr} := ${op === 'SET' ? 'TRUE' : 'FALSE'};`);
          body.push('END_IF;');
          break;
        }
        case 'plc_timer_ton': {
          const name = safeName(cur.fields?.NAME, 'T1');
          const pt = Math.max(1, Number(cur.fields?.PT ?? 5));
          const out = String(cur.fields?.OUT ?? '%QX0.1');
          const inExpr = exprToSt(cur.inputs?.IN?.block);
          if (!seenVar.has(name)) {
            seenVar.add(name);
            vars.push(`  ${name} : TON;`);
          }
          body.push(`${name}(IN := ${inExpr}, PT := T#${pt}s);`);
          body.push(`${out} := ${name}.Q;`);
          break;
        }
        case 'plc_counter_ctu': {
          const name = safeName(cur.fields?.NAME, 'C1');
          const pv = Math.max(1, Math.round(Number(cur.fields?.PV ?? 10)));
          const out = String(cur.fields?.OUT ?? '%QX0.2');
          const cuExpr = exprToSt(cur.inputs?.CU?.block);
          if (!seenVar.has(name)) {
            seenVar.add(name);
            vars.push(`  ${name} : CTU;`);
          }
          body.push(`${name}(CU := ${cuExpr}, R := FALSE, PV := ${pv});`);
          body.push(`${out} := ${name}.Q;`);
          break;
        }
        default:
          break;
      }
      cur = cur.next?.block;
    }
  };

  if (prog) {
    walkRung(prog.inputs?.RUNGS?.block);
  } else {
    walkRung(topBlocks[0]);
  }

  const lines: string[] = [`PROGRAM ${progName}`];
  if (vars.length > 0) {
    lines.push('VAR');
    lines.push(...vars);
    lines.push('END_VAR');
    lines.push('');
  }
  if (body.length === 0) {
    lines.push('(* Kéo khối tiếp điểm và cuộn dây để sinh mã PLC ST *)');
  } else {
    lines.push(...body);
  }
  lines.push(`END_PROGRAM`);
  return lines.join('\n');
}

/** Sinh sơ đồ thang (Ladder Diagram ASCII) tương ứng từ Blockly PLC */
export function generatePlcLadderText(state: Record<string, unknown> | null): string {
  const topBlocks = ((state?.blocks as { blocks?: BlockNode[] } | undefined)?.blocks ?? []) as BlockNode[];
  const prog = topBlocks.find((b) => b.type === 'plc_program');
  const lines: string[] = ['|  L1                                                         N  |'];
  let rungIdx = 1;

  const walkRung = (node: BlockNode | undefined) => {
    let cur = node;
    while (cur) {
      switch (cur.type) {
        case 'plc_comment': {
          lines.push(`|  // ${String(cur.fields?.TEXT ?? '')}`);
          break;
        }
        case 'plc_coil': {
          const addr = String(cur.fields?.ADDR ?? '%QX0.0');
          lines.push(`|  R${rungIdx++}: ---${exprToLadder(cur.inputs?.COND?.block)}---( ${addr} )---|`);
          break;
        }
        case 'plc_set_reset': {
          const op = String(cur.fields?.OP ?? 'SET') === 'SET' ? 'S' : 'R';
          const addr = String(cur.fields?.ADDR ?? '%QX0.0');
          lines.push(`|  R${rungIdx++}: ---${exprToLadder(cur.inputs?.COND?.block)}---( ${op}: ${addr} )---|`);
          break;
        }
        case 'plc_timer_ton': {
          const name = safeName(cur.fields?.NAME, 'T1');
          const pt = Math.max(1, Number(cur.fields?.PT ?? 5));
          const out = String(cur.fields?.OUT ?? '%QX0.1');
          lines.push(`|  R${rungIdx++}: ---${exprToLadder(cur.inputs?.IN?.block)}---[ TON ${name} T#${pt}s ]---( ${out} )---|`);
          break;
        }
        case 'plc_counter_ctu': {
          const name = safeName(cur.fields?.NAME, 'C1');
          const pv = Math.max(1, Math.round(Number(cur.fields?.PV ?? 10)));
          const out = String(cur.fields?.OUT ?? '%QX0.2');
          lines.push(`|  R${rungIdx++}: ---${exprToLadder(cur.inputs?.CU?.block)}---[ CTU ${name} PV=${pv} ]---( ${out} )---|`);
          break;
        }
        default:
          break;
      }
      cur = cur.next?.block;
    }
  };

  if (prog) walkRung(prog.inputs?.RUNGS?.block);
  else walkRung(topBlocks[0]);

  return lines.join('\n');
}

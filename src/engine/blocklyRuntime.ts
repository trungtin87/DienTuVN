import type { McuDigitalPin, McuRuntimeState } from './types';

export interface BlocklyJsonBlock {
  type: string;
  id?: string;
  fields?: Record<string, unknown>;
  inputs?: Record<string, { block?: BlocklyJsonBlock; shadow?: BlocklyJsonBlock }>;
  next?: { block?: BlocklyJsonBlock };
  extraState?: Record<string, unknown>;
}

export interface BlocklyWorkspaceJson {
  blocks?: {
    languageVersion?: number;
    blocks?: BlocklyJsonBlock[];
  };
}

export type AnalogPinKey = 'a0' | 'a1' | 'a2' | 'a3';
export type AnalogPinReads = Partial<Record<AnalogPinKey, number>>;

export type AstStmt =
  | { kind: 'write'; pin: McuDigitalPin; high: boolean }
  | { kind: 'wait'; seconds: number }
  | { kind: 'lcd_print'; line: 0 | 1; textExpr: AstExpr }
  | { kind: 'lcd_clear' }
  | { kind: 'var_set'; name: string; valueExpr: AstExpr }
  | { kind: 'if'; condition: AstExpr; thenBody: AstStmt[]; elseBody: AstStmt[] };

export type AstExpr =
  | { kind: 'number'; value: number }
  | { kind: 'text'; value: string }
  | { kind: 'bool'; value: boolean }
  | { kind: 'analog_read'; pin: AnalogPinKey }
  | { kind: 'var_get'; name: string }
  | { kind: 'math'; op: 'ADD' | 'MINUS' | 'MULTIPLY' | 'DIVIDE' | 'POWER'; left: AstExpr; right: AstExpr }
  | { kind: 'map'; val: AstExpr; fl: AstExpr; fh: AstExpr; tl: AstExpr; th: AstExpr }
  | { kind: 'concat'; left: AstExpr; right: AstExpr }
  | { kind: 'logic_op'; op: 'AND' | 'OR'; left: AstExpr; right: AstExpr }
  | { kind: 'logic_not'; inner: AstExpr }
  | { kind: 'compare'; op: 'EQ' | 'NEQ' | 'LT' | 'LTE' | 'GT' | 'GTE'; left: AstExpr; right: AstExpr };

export interface CompiledProgram {
  onStart: AstStmt[];
  forever: AstStmt[];
}

function isDigitalPin(val: unknown): val is McuDigitalPin {
  return val === 'd2' || val === 'd3' || val === 'd4' || val === 'd5';
}

function toAnalogPin(val: unknown): AnalogPinKey {
  const s = String(val ?? 'a0').toLowerCase();
  return s === 'a1' || s === 'a2' || s === 'a3' ? s : 'a0';
}

function pickInput(block: BlocklyJsonBlock, name: string): BlocklyJsonBlock | undefined {
  return block.inputs?.[name]?.block ?? block.inputs?.[name]?.shadow;
}

function parseExpr(block?: BlocklyJsonBlock): AstExpr {
  if (!block) return { kind: 'number', value: 0 };
  switch (block.type) {
    case 'math_number': {
      const n = Number(block.fields?.NUM ?? 0);
      return { kind: 'number', value: Number.isFinite(n) ? n : 0 };
    }
    case 'text': {
      return { kind: 'text', value: String(block.fields?.TEXT ?? '') };
    }
    case 'logic_boolean':
      return { kind: 'bool', value: block.fields?.BOOL === 'TRUE' || block.fields?.BOOL === true };
    case 'ard_const_val': {
      const v = String(block.fields?.VAL ?? 'LOW');
      if (v === 'HIGH' || v === 'true') return { kind: 'bool', value: true };
      if (v === 'LOW' || v === 'false') return { kind: 'bool', value: false };
      return { kind: 'text', value: v };
    }
    case 'mcu_analog_read':
      return { kind: 'analog_read', pin: toAnalogPin(block.fields?.PIN) };
    case 'ard_var_get':
      return { kind: 'var_get', name: String(block.fields?.NAME ?? 'val').trim() || 'val' };
    case 'math_arithmetic': {
      const opRaw = String(block.fields?.OP ?? 'ADD');
      const op = (['ADD', 'MINUS', 'MULTIPLY', 'DIVIDE', 'POWER'].includes(opRaw)
        ? opRaw
        : 'ADD') as 'ADD' | 'MINUS' | 'MULTIPLY' | 'DIVIDE' | 'POWER';
      return { kind: 'math', op, left: parseExpr(pickInput(block, 'A')), right: parseExpr(pickInput(block, 'B')) };
    }
    case 'ard_map':
      return {
        kind: 'map',
        val: parseExpr(pickInput(block, 'VAL')),
        fl: parseExpr(pickInput(block, 'FL')),
        fh: parseExpr(pickInput(block, 'FH')),
        tl: parseExpr(pickInput(block, 'TL')),
        th: parseExpr(pickInput(block, 'TH')),
      };
    case 'ard_str_concat':
      return {
        kind: 'concat',
        left: parseExpr(pickInput(block, 'A')),
        right: parseExpr(pickInput(block, 'B')),
      };
    case 'logic_operation': {
      const op = String(block.fields?.OP ?? 'AND') === 'OR' ? 'OR' : 'AND';
      return { kind: 'logic_op', op, left: parseExpr(pickInput(block, 'A')), right: parseExpr(pickInput(block, 'B')) };
    }
    case 'logic_negate':
      return { kind: 'logic_not', inner: parseExpr(pickInput(block, 'BOOL')) };
    case 'logic_compare': {
      const opRaw = String(block.fields?.OP ?? 'GT');
      const op = (['EQ', 'NEQ', 'LT', 'LTE', 'GT', 'GTE'].includes(opRaw)
        ? opRaw
        : 'GT') as 'EQ' | 'NEQ' | 'LT' | 'LTE' | 'GT' | 'GTE';
      return { kind: 'compare', op, left: parseExpr(pickInput(block, 'A')), right: parseExpr(pickInput(block, 'B')) };
    }
    default:
      return { kind: 'number', value: 0 };
  }
}

function parseChain(startBlock?: BlocklyJsonBlock): AstStmt[] {
  const stmts: AstStmt[] = [];
  let cur: BlocklyJsonBlock | undefined = startBlock;
  let guard = 0;

  while (cur && guard < 200) {
    guard++;
    switch (cur.type) {
      case 'mcu_digital_write': {
        const rawPin = String(cur.fields?.PIN ?? 'd2').toLowerCase();
        const pin: McuDigitalPin = isDigitalPin(rawPin) ? rawPin : 'd2';
        const level = String(cur.fields?.LEVEL ?? 'HIGH').toUpperCase();
        stmts.push({ kind: 'write', pin, high: level === 'HIGH' });
        break;
      }
      case 'mcu_lcd_print': {
        const rawLine = Number(cur.fields?.LINE ?? 1);
        const line: 0 | 1 = rawLine === 2 ? 1 : 0;
        stmts.push({ kind: 'lcd_print', line, textExpr: parseExpr(pickInput(cur, 'TEXT')) });
        break;
      }
      case 'ard_lcd_clear': {
        stmts.push({ kind: 'lcd_clear' });
        break;
      }
      case 'ard_var_decl':
      case 'ard_var_set': {
        const name = String(cur.fields?.NAME ?? 'val').trim() || 'val';
        stmts.push({ kind: 'var_set', name, valueExpr: parseExpr(pickInput(cur, 'VALUE')) });
        break;
      }
      case 'mcu_wait': {
        const secInput = pickInput(cur, 'SECONDS');
        let seconds = Number(cur.fields?.SECONDS ?? 0.5);
        if (secInput) {
          const expr = parseExpr(secInput);
          if (expr.kind === 'number') seconds = expr.value;
        }
        stmts.push({ kind: 'wait', seconds: Math.max(0.05, Math.min(30, Number.isFinite(seconds) ? seconds : 0.5)) });
        break;
      }
      case 'controls_if': {
        const condBlock = pickInput(cur, 'IF0');
        const doBlock = cur.inputs?.DO0?.block;
        const elseBlock = cur.inputs?.ELSE?.block;
        stmts.push({
          kind: 'if',
          condition: parseExpr(condBlock),
          thenBody: parseChain(doBlock),
          elseBody: parseChain(elseBlock),
        });
        break;
      }
      default:
        break;
    }
    cur = cur.next?.block;
  }

  return stmts;
}

export function compileBlocklyWorkspace(state: Record<string, unknown> | null | undefined): CompiledProgram {
  const program: CompiledProgram = { onStart: [], forever: [] };
  if (!state || typeof state !== 'object') return program;

  const ws = state as BlocklyWorkspaceJson;
  const topBlocks = ws.blocks?.blocks;
  if (!Array.isArray(topBlocks)) return program;

  for (const blk of topBlocks) {
    if (blk.type === 'mcu_on_start') {
      const body = blk.inputs?.BODY?.block ?? blk.next?.block;
      program.onStart.push(...parseChain(body));
    } else if (blk.type === 'mcu_forever') {
      const body = blk.inputs?.BODY?.block ?? blk.next?.block;
      program.forever.push(...parseChain(body));
    }
  }
  return program;
}

function formatRuntimeValue(v: number | boolean | string): string {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return 'Err';
    return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
  }
  if (typeof v === 'boolean') return v ? '1' : '0';
  return v;
}

function evalExpr(
  expr: AstExpr,
  analogPins: AnalogPinReads,
  vars: Record<string, number | boolean | string>
): number | boolean | string {
  switch (expr.kind) {
    case 'number':
      return expr.value;
    case 'text':
      return expr.value;
    case 'bool':
      return expr.value;
    case 'analog_read':
      return analogPins[expr.pin] ?? 0;
    case 'var_get':
      return vars[expr.name] ?? 0;
    case 'math': {
      const l = Number(evalExpr(expr.left, analogPins, vars));
      const r = Number(evalExpr(expr.right, analogPins, vars));
      switch (expr.op) {
        case 'ADD':
          return l + r;
        case 'MINUS':
          return l - r;
        case 'MULTIPLY':
          return l * r;
        case 'DIVIDE':
          return Math.abs(r) < 1e-9 ? 0 : Math.round((l / r) * 100) / 100;
        case 'POWER':
          return Math.pow(l, r);
      }
    }
    case 'map': {
      const val = Number(evalExpr(expr.val, analogPins, vars));
      const fl = Number(evalExpr(expr.fl, analogPins, vars));
      const fh = Number(evalExpr(expr.fh, analogPins, vars));
      const tl = Number(evalExpr(expr.tl, analogPins, vars));
      const th = Number(evalExpr(expr.th, analogPins, vars));
      if (Math.abs(fh - fl) < 1e-9) return tl;
      return Math.trunc(((val - fl) * (th - tl)) / (fh - fl) + tl);
    }
    case 'concat': {
      const l = evalExpr(expr.left, analogPins, vars);
      const r = evalExpr(expr.right, analogPins, vars);
      return `${formatRuntimeValue(l)}${formatRuntimeValue(r)}`;
    }
    case 'logic_op': {
      const l = Boolean(evalExpr(expr.left, analogPins, vars));
      const r = Boolean(evalExpr(expr.right, analogPins, vars));
      return expr.op === 'OR' ? l || r : l && r;
    }
    case 'logic_not':
      return !Boolean(evalExpr(expr.inner, analogPins, vars));
    case 'compare': {
      const lv = evalExpr(expr.left, analogPins, vars);
      const rv = evalExpr(expr.right, analogPins, vars);
      const l = Number(lv);
      const r = Number(rv);
      switch (expr.op) {
        case 'EQ':
          return typeof lv === 'string' || typeof rv === 'string'
            ? String(lv) === String(rv)
            : Math.abs(l - r) < 1e-6;
        case 'NEQ':
          return typeof lv === 'string' || typeof rv === 'string'
            ? String(lv) !== String(rv)
            : Math.abs(l - r) >= 1e-6;
        case 'LT':
          return l < r;
        case 'LTE':
          return l <= r;
        case 'GT':
          return l > r;
        case 'GTE':
          return l >= r;
      }
    }
  }
}

interface ExecFrame {
  stmts: AstStmt[];
  index: number;
}

/**
 * Deterministic, eval-free step interpreter for MCU Blockly programs.
 */
export class McuBlocklyRunner {
  private program: CompiledProgram;
  private stack: ExecFrame[] = [];
  private vars: Record<string, number | boolean | string> = {};
  private waitRemaining = 0;
  private started = false;
  public state: McuRuntimeState;

  constructor(program: CompiledProgram) {
    this.program = program;
    this.state = {
      digitalOut: { d2: false, d3: false, d4: false, d5: false },
      lcdLines: ['', ''],
    };
  }

  setProgram(program: CompiledProgram): void {
    this.program = program;
    this.reset();
  }

  reset(): void {
    this.stack = [];
    this.vars = {};
    this.waitRemaining = 0;
    this.started = false;
    this.state = {
      digitalOut: { d2: false, d3: false, d4: false, d5: false },
      lcdLines: ['', ''],
    };
  }

  /**
   * Advances program execution by `dt` seconds with the latest A0..A3 readings (0..1023).
   * Returns true if any digital output pin or LCD line changed.
   */
  step(dt: number, analogA0: number, analogPins?: AnalogPinReads): boolean {
    const reads: AnalogPinReads = {
      a0: analogA0,
      a1: analogPins?.a1 ?? 0,
      a2: analogPins?.a2 ?? 0,
      a3: analogPins?.a3 ?? 0,
    };
    let changed = false;

    if (!this.started) {
      this.started = true;
      if (this.program.onStart.length > 0) {
        this.stack.push({ stmts: this.program.onStart, index: 0 });
      }
    }

    if (this.waitRemaining > 0) {
      this.waitRemaining -= dt;
      if (this.waitRemaining > 1e-4) return false;
      this.waitRemaining = 0;
    }

    let ops = 0;
    while (ops < 128) {
      ops++;
      if (this.stack.length === 0) {
        if (this.program.forever.length === 0) break;
        this.stack.push({ stmts: this.program.forever, index: 0 });
      }

      const frame = this.stack[this.stack.length - 1];
      if (frame.index >= frame.stmts.length) {
        this.stack.pop();
        continue;
      }

      const stmt = frame.stmts[frame.index++];
      if (stmt.kind === 'write') {
        if (this.state.digitalOut[stmt.pin] !== stmt.high) {
          this.state.digitalOut[stmt.pin] = stmt.high;
          changed = true;
        }
      } else if (stmt.kind === 'var_set') {
        this.vars[stmt.name] = evalExpr(stmt.valueExpr, reads, this.vars);
      } else if (stmt.kind === 'lcd_clear') {
        if (this.state.lcdLines[0] !== '' || this.state.lcdLines[1] !== '') {
          this.state.lcdLines = ['', ''];
          changed = true;
        }
      } else if (stmt.kind === 'lcd_print') {
        const val = formatRuntimeValue(evalExpr(stmt.textExpr, reads, this.vars)).slice(0, 16);
        if (this.state.lcdLines[stmt.line] !== val) {
          const nextLines: [string, string] = [this.state.lcdLines[0], this.state.lcdLines[1]];
          nextLines[stmt.line] = val;
          this.state.lcdLines = nextLines;
          changed = true;
        }
      } else if (stmt.kind === 'wait') {
        this.waitRemaining = stmt.seconds;
        break;
      } else if (stmt.kind === 'if') {
        const cond = Boolean(evalExpr(stmt.condition, reads, this.vars));
        const branch = cond ? stmt.thenBody : stmt.elseBody;
        if (branch.length > 0) {
          this.stack.push({ stmts: branch, index: 0 });
        }
      }
    }

    return changed;
  }
}

/**
 * Default Blockly workspace: classic Blink LED on pin D2 (0.5s HIGH, 0.5s LOW).
 */
export const DEFAULT_BLINK_BLOCKLY_STATE: Record<string, unknown> = {
  blocks: {
    languageVersion: 0,
    blocks: [
      {
        type: 'mcu_on_start',
        id: 'start_1',
        x: 36,
        y: 28,
        inputs: {
          BODY: {
            block: {
              type: 'mcu_digital_write',
              id: 'init_d2',
              fields: { PIN: 'd2', LEVEL: 'LOW' },
            },
          },
        },
      },
      {
        type: 'mcu_forever',
        id: 'forever_1',
        x: 36,
        y: 148,
        inputs: {
          BODY: {
            block: {
              type: 'mcu_digital_write',
              id: 'blink_on',
              fields: { PIN: 'd2', LEVEL: 'HIGH' },
              next: {
                block: {
                  type: 'mcu_wait',
                  id: 'wait_on',
                  inputs: {
                    SECONDS: {
                      shadow: {
                        type: 'math_number',
                        id: 'num_on',
                        fields: { NUM: 0.6 },
                      },
                    },
                  },
                  next: {
                    block: {
                      type: 'mcu_digital_write',
                      id: 'blink_off',
                      fields: { PIN: 'd2', LEVEL: 'LOW' },
                      next: {
                        block: {
                          type: 'mcu_wait',
                          id: 'wait_off',
                          inputs: {
                            SECONDS: {
                              shadow: {
                                type: 'math_number',
                                id: 'num_off',
                                fields: { NUM: 0.6 },
                              },
                            },
                          },
                        },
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

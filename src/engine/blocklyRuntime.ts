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

export type AstStmt =
  | { kind: 'write'; pin: McuDigitalPin; high: boolean }
  | { kind: 'wait'; seconds: number }
  | { kind: 'lcd_print'; line: 0 | 1; textExpr: AstExpr }
  | { kind: 'if'; condition: AstExpr; thenBody: AstStmt[]; elseBody: AstStmt[] };

export type AstExpr =
  | { kind: 'number'; value: number }
  | { kind: 'text'; value: string }
  | { kind: 'bool'; value: boolean }
  | { kind: 'analog_read' }
  | { kind: 'compare'; op: 'EQ' | 'NEQ' | 'LT' | 'LTE' | 'GT' | 'GTE'; left: AstExpr; right: AstExpr };

export interface CompiledProgram {
  onStart: AstStmt[];
  forever: AstStmt[];
}

function isDigitalPin(val: unknown): val is McuDigitalPin {
  return val === 'd2' || val === 'd3' || val === 'd4' || val === 'd5';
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
    case 'mcu_analog_read':
      return { kind: 'analog_read' };
    case 'logic_compare': {
      const opRaw = String(block.fields?.OP ?? 'GT');
      const op = (['EQ', 'NEQ', 'LT', 'LTE', 'GT', 'GTE'].includes(opRaw)
        ? opRaw
        : 'GT') as 'EQ' | 'NEQ' | 'LT' | 'LTE' | 'GT' | 'GTE';
      const a = block.inputs?.A?.block ?? block.inputs?.A?.shadow;
      const b = block.inputs?.B?.block ?? block.inputs?.B?.shadow;
      return { kind: 'compare', op, left: parseExpr(a), right: parseExpr(b) };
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
        const txtInput = cur.inputs?.TEXT?.block ?? cur.inputs?.TEXT?.shadow;
        stmts.push({ kind: 'lcd_print', line, textExpr: parseExpr(txtInput) });
        break;
      }
      case 'mcu_wait': {
        const secInput = cur.inputs?.SECONDS?.block ?? cur.inputs?.SECONDS?.shadow;
        let seconds = Number(cur.fields?.SECONDS ?? 0.5);
        if (secInput) {
          const expr = parseExpr(secInput);
          if (expr.kind === 'number') seconds = expr.value;
        }
        stmts.push({ kind: 'wait', seconds: Math.max(0.05, Math.min(30, Number.isFinite(seconds) ? seconds : 0.5)) });
        break;
      }
      case 'controls_if': {
        const condBlock = cur.inputs?.IF0?.block ?? cur.inputs?.IF0?.shadow;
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

function evalExpr(expr: AstExpr, analogA0: number): number | boolean | string {
  switch (expr.kind) {
    case 'number':
      return expr.value;
    case 'text':
      return expr.value;
    case 'bool':
      return expr.value;
    case 'analog_read':
      return analogA0;
    case 'compare': {
      const l = Number(evalExpr(expr.left, analogA0));
      const r = Number(evalExpr(expr.right, analogA0));
      switch (expr.op) {
        case 'EQ':
          return Math.abs(l - r) < 1e-6;
        case 'NEQ':
          return Math.abs(l - r) >= 1e-6;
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
    this.waitRemaining = 0;
    this.started = false;
    this.state = {
      digitalOut: { d2: false, d3: false, d4: false, d5: false },
      lcdLines: ['', ''],
    };
  }

  /**
   * Advances program execution by `dt` seconds with the latest A0 reading (0..1023).
   * Returns true if any digital output pin changed.
   */
  step(dt: number, analogA0: number): boolean {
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
    while (ops < 64) {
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
      } else if (stmt.kind === 'lcd_print') {
        const val = String(evalExpr(stmt.textExpr, analogA0)).slice(0, 16);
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
        const cond = Boolean(evalExpr(stmt.condition, analogA0));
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

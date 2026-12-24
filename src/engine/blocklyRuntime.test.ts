import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compileBlocklyWorkspace,
  DEFAULT_BLINK_BLOCKLY_STATE,
  McuBlocklyRunner,
} from './blocklyRuntime';

test('Compiles and runs default Blink Blockly program toggling D2 on/off over time', () => {
  const program = compileBlocklyWorkspace(DEFAULT_BLINK_BLOCKLY_STATE);
  assert.equal(program.onStart.length, 1);
  assert.equal(program.forever.length, 4);

  const runner = new McuBlocklyRunner(program);
  // First step executes onStart (LOW) + forever start (HIGH) then waits 0.6s
  runner.step(0.05, 0);
  assert.equal(runner.state.digitalOut.d2, true);

  // During wait, D2 stays HIGH
  runner.step(0.3, 0);
  assert.equal(runner.state.digitalOut.d2, true);

  // After wait finishes, switches D2 LOW and starts next 0.6s wait
  runner.step(0.4, 0);
  assert.equal(runner.state.digitalOut.d2, false);

  // After second wait finishes, loops back to HIGH
  runner.step(0.7, 0);
  assert.equal(runner.state.digitalOut.d2, true);
});

test('Executes conditional If block reading Analog A0 threshold', () => {
  const ws = {
    blocks: {
      blocks: [
        {
          type: 'mcu_forever',
          inputs: {
            BODY: {
              block: {
                type: 'controls_if',
                inputs: {
                  IF0: {
                    block: {
                      type: 'logic_compare',
                      fields: { OP: 'GT' },
                      inputs: {
                        A: { block: { type: 'mcu_analog_read' } },
                        B: { shadow: { type: 'math_number', fields: { NUM: 512 } } },
                      },
                    },
                  },
                  DO0: {
                    block: { type: 'mcu_digital_write', fields: { PIN: 'd3', LEVEL: 'HIGH' } },
                  },
                  ELSE: {
                    block: { type: 'mcu_digital_write', fields: { PIN: 'd3', LEVEL: 'LOW' } },
                  },
                },
                next: {
                  block: {
                    type: 'mcu_wait',
                    inputs: { SECONDS: { shadow: { type: 'math_number', fields: { NUM: 0.1 } } } },
                  },
                },
              },
            },
          },
        },
      ],
    },
  };

  const runner = new McuBlocklyRunner(compileBlocklyWorkspace(ws));
  runner.step(0.05, 200);
  assert.equal(runner.state.digitalOut.d3, false);

  runner.step(0.2, 800);
  assert.equal(runner.state.digitalOut.d3, true);
});

test('Executes mcu_lcd_print updating both LCD 16x2 lines and truncating at 16 chars', () => {
  const ws = {
    blocks: {
      blocks: [
        {
          type: 'mcu_on_start',
          inputs: {
            BODY: {
              block: {
                type: 'mcu_lcd_print',
                fields: { LINE: '1' },
                inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: 'Xin chao Mach Ky 2026' } } } },
                next: {
                  block: {
                    type: 'mcu_lcd_print',
                    fields: { LINE: '2' },
                    inputs: { TEXT: { block: { type: 'mcu_analog_read' } } },
                  },
                },
              },
            },
          },
        },
      ],
    },
  };

  const runner = new McuBlocklyRunner(compileBlocklyWorkspace(ws));
  runner.step(0.05, 742);
  assert.equal(runner.state.lcdLines[0], 'Xin chao Mach Ky');
  assert.equal(runner.state.lcdLines[1], '742');
});

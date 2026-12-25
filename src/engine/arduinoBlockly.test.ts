import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARDUINO_TOOLBOX_CONFIG,
  DEFAULT_BLINK_BLOCKLY_STATE,
  SENSOR_LCD_BLOCKLY_STATE,
  SERVO_SWEEP_BLOCKLY_STATE,
  generateArduinoCppFromBlockly,
} from './arduinoBlockly';

test('ARDUINO_TOOLBOX_CONFIG có đủ 8 nhóm danh mục chuẩn Arduino', () => {
  assert.equal(ARDUINO_TOOLBOX_CONFIG.contents.length, 8);
  const names = ARDUINO_TOOLBOX_CONFIG.contents.map((c) => c.name);
  assert.ok(names.includes('Cấu trúc'));
  assert.ok(names.includes('Chân I/O'));
  assert.ok(names.includes('Thời gian'));
  assert.ok(names.includes('Logic & Toán'));
  assert.ok(names.includes('Biến & Mảng'));
  assert.ok(names.includes('Hàm'));
  assert.ok(names.includes('Serial & Chuỗi'));
  assert.ok(names.includes('Ngoại vi'));
});

test('generateArduinoCppFromBlockly sinh code chuẩn cho cả 3 mẫu khối nhanh', () => {
  const blinkCpp = generateArduinoCppFromBlockly(DEFAULT_BLINK_BLOCKLY_STATE);
  assert.match(blinkCpp, /void setup\(\)/);
  assert.match(blinkCpp, /void loop\(\)/);
  assert.match(blinkCpp, /pinMode\(2, OUTPUT\)/);
  assert.match(blinkCpp, /digitalWrite\(2, HIGH\)/);
  assert.match(blinkCpp, /delay\(600\)/);

  const lcdCpp = generateArduinoCppFromBlockly(SENSOR_LCD_BLOCKLY_STATE);
  assert.match(lcdCpp, /#include <LiquidCrystal\.h>/);
  assert.match(lcdCpp, /LiquidCrystal lcd/);
  assert.match(lcdCpp, /lcd\.begin\(16, 2\)/);
  assert.match(lcdCpp, /Serial\.begin\(9600\)/);
  assert.match(lcdCpp, /analogRead\(A0\)/);
  assert.match(lcdCpp, /if \(.*rawVal > 512.*\) \{/);
  assert.match(lcdCpp, /\} else \{/);

  const servoCpp = generateArduinoCppFromBlockly(SERVO_SWEEP_BLOCKLY_STATE);
  assert.match(servoCpp, /#include <Servo\.h>/);
  assert.match(servoCpp, /Servo myServo;/);
  assert.match(servoCpp, /myServo\.attach\(9\)/);
  assert.match(servoCpp, /for \(int pos = 0; pos <= 180; pos \+= 15\)/);
  assert.match(servoCpp, /myServo\.write\(pos\)/);
});

test('generateArduinoCppFromBlockly chuyển đổi đầy đủ biến toàn cục, mảng, hàm, ngắt, PWM, NeoPixel và toán học', () => {
  const complexState: Record<string, unknown> = {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'ard_var_decl',
          fields: { QUAL: 'const ', TYPE: 'int', NAME: 'LED_PIN' },
          inputs: { VALUE: { shadow: { type: 'math_number', fields: { NUM: 9 } } } },
        },
        {
          type: 'ard_array_decl',
          fields: { TYPE: 'int', NAME: 'pins', SIZE: 3, ITEMS: '2, 3, 4' },
        },
        {
          type: 'ard_func_def',
          fields: { RET: 'int', NAME: 'scalePct', PARAMS: 'int raw' },
          inputs: {
            BODY: {
              block: {
                type: 'ard_return',
                inputs: {
                  VALUE: {
                    block: {
                      type: 'ard_map',
                      inputs: {
                        VAL: { block: { type: 'ard_var_get', fields: { NAME: 'raw' } } },
                        FL: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
                        FH: { shadow: { type: 'math_number', fields: { NUM: 1023 } } },
                        TL: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
                        TH: { shadow: { type: 'math_number', fields: { NUM: 100 } } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        {
          type: 'mcu_on_start',
          inputs: {
            BODY: {
              block: {
                type: 'ard_attach_interrupt',
                fields: { PIN: '2', ISR: 'onBtn', MODE: 'RISING' },
                next: {
                  block: {
                    type: 'ard_neopixel_begin',
                    fields: { PIN: '6', COUNT: 12 },
                  },
                },
              },
            },
          },
        },
        {
          type: 'mcu_forever',
          inputs: {
            BODY: {
              block: {
                type: 'ard_analog_write',
                fields: { PIN: '9' },
                inputs: {
                  VALUE: {
                    block: {
                      type: 'ard_constrain',
                      inputs: {
                        VAL: { block: { type: 'ard_func_call_expr', fields: { NAME: 'scalePct', ARGS: 'analogRead(A0)' } } },
                        LOW: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
                        HIGH: { shadow: { type: 'math_number', fields: { NUM: 255 } } },
                      },
                    },
                  },
                },
                next: {
                  block: {
                    type: 'ard_delay_us',
                    inputs: { US: { shadow: { type: 'math_number', fields: { NUM: 50 } } } },
                    next: {
                      block: {
                        type: 'ard_neopixel_set',
                        inputs: {
                          IDX: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
                          R: { shadow: { type: 'math_number', fields: { NUM: 255 } } },
                          G: { shadow: { type: 'math_number', fields: { NUM: 100 } } },
                          B: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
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

  const cpp = generateArduinoCppFromBlockly(complexState);
  assert.match(cpp, /#include <Adafruit_NeoPixel\.h>/);
  assert.match(cpp, /const int LED_PIN = 9;/);
  assert.match(cpp, /int pins\[3\] = \{ 2, 3, 4 \};/);
  assert.match(cpp, /int scalePct\(int raw\) \{/);
  assert.match(cpp, /return map\(raw, 0, 1023, 0, 100\);/);
  assert.match(cpp, /attachInterrupt\(digitalPinToInterrupt\(2\), onBtn, RISING\);/);
  assert.match(cpp, /strip\.begin\(\);/);
  assert.match(cpp, /analogWrite\(9, constrain\(scalePct\(analogRead\(A0\)\), 0, 255\)\);/);
  assert.match(cpp, /delayMicroseconds\(50\);/);
  assert.match(cpp, /strip\.setPixelColor\(0, strip\.Color\(255, 100, 0\)\);/);
});

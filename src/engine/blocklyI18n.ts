import type { BlocklyLang } from './blocklyLocale';

export interface BlockTextOverride {
  message0: string;
  tooltip: string;
  /** Map thay nhãn hiển thị trong field_dropdown theo giá trị value (không đổi value gốc) */
  dropdownLabels?: Record<string, Record<string, string>>;
  /** Map thay text mặc định cho field_input */
  defaultInputs?: Record<string, string>;
}

/** Bản dịch tiếng Anh cho toàn bộ khối Arduino Blockly tùy chỉnh */
export const ARDUINO_BLOCK_EN: Record<string, BlockTextOverride> = {
  mcu_on_start: {
    message0: 'On start (setup) %1 %2',
    tooltip: 'Runs once inside setup() when the board powers on.',
  },
  mcu_forever: {
    message0: 'Forever (loop) %1 %2',
    tooltip: 'Runs repeatedly inside loop().',
  },
  ard_switch_case: {
    message0: 'switch (%1) %2 case %3 : %4 %5 case %6 : %7 %8 default : %9 %10',
    tooltip: 'Branch execution with switch / case / default.',
  },
  ard_for: {
    message0: 'for (%1 from %2 to %3 step %4) %5 %6',
    tooltip: 'Standard Arduino C++ for-loop.',
  },
  ard_while: {
    message0: 'while (%1) %2 %3',
    tooltip: 'Repeats while the condition remains true.',
  },
  ard_do_while: {
    message0: 'do %1 %2 while (%3)',
    tooltip: 'Runs at least once, then repeats while the condition is true.',
  },
  ard_break: {
    message0: 'break (exit loop)',
    tooltip: 'Immediately exits the current loop or switch.',
  },
  ard_continue: {
    message0: 'continue (next turn)',
    tooltip: 'Skips the rest of this iteration and moves to the next.',
  },
  ard_return: {
    message0: 'return %1',
    tooltip: 'Returns a value (or leave empty for void functions).',
  },
  ard_pin_mode: {
    message0: 'pinMode pin %1 mode %2',
    tooltip: 'Configures pin mode (OUTPUT, INPUT, INPUT_PULLUP).',
  },
  mcu_digital_write: {
    message0: 'digitalWrite pin %1 level %2',
    tooltip: 'Outputs HIGH (5V/3.3V) or LOW (0V) on a digital pin.',
  },
  ard_digital_read: {
    message0: 'digitalRead pin %1',
    tooltip: 'Reads HIGH / LOW state from a digital pin.',
  },
  ard_analog_write: {
    message0: 'analogWrite (PWM) pin %1 value %2',
    tooltip: 'Outputs PWM duty cycle (0–255) for LED dimming or motor speed.',
  },
  mcu_analog_read: {
    message0: 'analogRead pin %1',
    tooltip: 'Reads 0–1023 analog value from pin A0–A5.',
  },
  ard_tone: {
    message0: 'tone pin %1 freq %2 Hz for %3 ms',
    tooltip: 'Plays a tone on a buzzer/speaker at frequency (Hz) for duration (ms).',
  },
  ard_no_tone: {
    message0: 'noTone pin %1',
    tooltip: 'Stops tone generation on the selected pin.',
  },
  ard_pulse_in: {
    message0: 'pulseIn pin %1 level %2',
    tooltip: 'Measures pulse width (µs), useful for HC-SR04 ultrasonic sensors.',
  },
  ard_attach_interrupt: {
    message0: 'attachInterrupt pin %1 call %2 mode %3',
    tooltip: 'Attaches an external interrupt handler on pin D2 or D3.',
  },
  mcu_wait: {
    message0: 'Wait %1 s',
    tooltip: 'Pauses program execution (seconds), synced with live simulation.',
  },
  ard_delay_ms: {
    message0: 'delay %1 ms',
    tooltip: 'Pauses program execution in milliseconds (ms).',
  },
  ard_delay_us: {
    message0: 'delayMicroseconds %1 µs',
    tooltip: 'Pauses program execution in microseconds (µs).',
  },
  ard_millis: {
    message0: 'millis()',
    tooltip: 'Returns elapsed time (ms) since startup.',
  },
  ard_micros: {
    message0: 'micros()',
    tooltip: 'Returns elapsed time (µs) since startup.',
  },
  ard_modulo: {
    message0: '%1 %% %2',
    tooltip: 'Remainder after integer division (%).',
  },
  ard_map: {
    message0: 'map %1 from [%2..%3] to [%4..%5]',
    tooltip: 'Linearly re-maps a number from one range to another.',
  },
  ard_constrain: {
    message0: 'constrain %1 in [%2..%3]',
    tooltip: 'Clamps a value between [min, max].',
  },
  ard_min_max: {
    message0: '%1 ( %2 , %3 )',
    tooltip: 'Computes min, max, or power pow(a, b).',
  },
  ard_unary_math: {
    message0: '%1 ( %2 )',
    tooltip: 'Computes absolute value abs(x) or square root sqrt(x).',
  },
  ard_random: {
    message0: 'random from %1 to %2',
    tooltip: 'Generates a pseudo-random number in [min, max).',
  },
  ard_const_val: {
    message0: '%1',
    tooltip: 'Arduino constants: HIGH, LOW, true, false.',
  },
  ard_var_decl: {
    message0: '%1 %2 %3 = %4',
    tooltip: 'Declares an Arduino variable or constant (int, long, float, bool, String, char).',
    dropdownLabels: {
      QUAL: { '': 'var', 'const ': 'const' },
    },
  },
  ard_var_get: {
    message0: 'var %1',
    tooltip: 'Gets the current value of a variable.',
  },
  ard_var_set: {
    message0: 'set %1 = %2',
    tooltip: 'Assigns a new value to a declared variable.',
  },
  ard_var_inc_dec: {
    message0: '%1 %2',
    tooltip: 'Increments (++) or decrements (--) a variable by 1.',
  },
  ard_array_decl: {
    message0: 'array %1 %2 [ %3 ] = { %4 }',
    tooltip: 'Declares a 1D Arduino array.',
  },
  ard_array_get: {
    message0: '%1 [ %2 ]',
    tooltip: 'Reads the element at the specified array index.',
  },
  ard_array_set: {
    message0: '%1 [ %2 ] = %3',
    tooltip: 'Writes a value to an array element.',
  },
  ard_func_def: {
    message0: 'func %1 %2 ( %3 ) %4 %5',
    tooltip: 'Defines a custom Arduino function (void or returning a value).',
  },
  ard_func_call: {
    message0: 'call %1 ( %2 )',
    tooltip: 'Calls a custom function with optional arguments.',
  },
  ard_func_call_expr: {
    message0: 'result of %1 ( %2 )',
    tooltip: 'Calls a value-returning function inside an expression.',
  },
  ard_serial_begin: {
    message0: 'Serial.begin( %1 )',
    tooltip: 'Initializes Serial Monitor baud rate.',
  },
  ard_serial_print: {
    message0: 'Serial.print( %1 )',
    tooltip: 'Prints data to Serial Monitor without newline.',
  },
  ard_serial_println: {
    message0: 'Serial.println( %1 )',
    tooltip: 'Prints data to Serial Monitor with newline.',
  },
  ard_serial_available: {
    message0: 'Serial.available()',
    tooltip: 'Number of bytes waiting in the Serial buffer.',
  },
  ard_serial_read: {
    message0: 'Serial.read()',
    tooltip: 'Reads 1 byte from the Serial Monitor.',
  },
  ard_str_concat: {
    message0: 'concat %1 + %2',
    tooltip: 'Joins two strings or values into an Arduino String.',
  },
  mcu_lcd_print: {
    message0: 'LCD 16x2 line %1: %2',
    tooltip: 'Prints text or numbers on LCD 16x2 (up to 16 chars).',
  },
  ard_lcd_clear: {
    message0: 'LCD 16x2 clear screen',
    tooltip: 'Calls lcd.clear() to wipe the LCD 16x2 display.',
  },
  ard_servo_attach: {
    message0: 'Servo %1 attach pin %2',
    tooltip: 'Initializes and attaches a servo motor to a PWM pin.',
  },
  ard_servo_write: {
    message0: 'Servo %1 angle %2 °',
    tooltip: 'Moves servo motor to target angle (0°–180°).',
  },
  ard_neopixel_begin: {
    message0: 'NeoPixel pin %1 count %2',
    tooltip: 'Initializes a NeoPixel LED strip or ring.',
  },
  ard_neopixel_set: {
    message0: 'NeoPixel LED %1 R:%2 G:%3 B:%4',
    tooltip: 'Sets RGB color (0–255) for one NeoPixel LED.',
  },
  ard_neopixel_show: {
    message0: 'NeoPixel update (show)',
    tooltip: 'Calls strip.show() to apply LED colors.',
  },
  ard_rgb_write: {
    message0: 'RGB LED (D%1,D%2,D%3) R:%4 G:%5 B:%6',
    tooltip: 'Outputs PWM values to the 3 pins of an RGB LED.',
  },
  ard_matrix_draw: {
    message0: 'LED Matrix (%1, %2) state %3',
    tooltip: 'Turns one LED matrix pixel HIGH or LOW.',
  },
};

export const ARDUINO_CATEGORY_NAMES_EN: Record<string, string> = {
  'Cấu trúc': 'Structure',
  'Chân I/O': 'I/O Pins',
  'Thời gian': 'Timing',
  'Logic & Toán': 'Logic & Math',
  'Biến & Mảng': 'Variables & Arrays',
  'Hàm': 'Functions',
  'Serial & Chuỗi': 'Serial & Strings',
  'Ngoại vi': 'Peripherals',
};

/** Bản dịch tiếng Anh cho toàn bộ khối PLC Blockly tùy chỉnh */
export const PLC_BLOCK_EN: Record<string, BlockTextOverride> = {
  plc_program: {
    message0: 'PLC PROGRAM %1 %2 %3',
    tooltip: 'Main IEC 61131-3 program block (PROGRAM ... END_PROGRAM)',
  },
  plc_comment: {
    message0: '(* Comment: %1 *)',
    tooltip: 'Comment line for Ladder / Structured Text',
    defaultInputs: { TEXT: 'Control circuit' },
  },
  plc_contact_no: {
    message0: 'NO [ ] %1',
    tooltip: 'Normally Open contact',
  },
  plc_contact_nc: {
    message0: 'NC [/] %1',
    tooltip: 'Normally Closed contact (NOT)',
  },
  plc_logic_and: {
    message0: '%1 AND (Series) %2',
    tooltip: 'Series connection of 2 logic conditions (AND)',
  },
  plc_logic_or: {
    message0: '%1 OR (Parallel) %2',
    tooltip: 'Parallel connection of 2 logic conditions (OR / Latch)',
  },
  plc_coil: {
    message0: 'When %1  →  Coil ( ) %2',
    tooltip: 'Drives a PLC output coil',
  },
  plc_set_reset: {
    message0: 'When %1  →  %2 %3',
    tooltip: 'Latches (SET) or clears (RESET) an output bit',
  },
  plc_timer_ton: {
    message0: 'TON %1 when %2 delay %3 s  →  %4',
    tooltip: 'On-delay timer TON (IEC 61131-3)',
  },
  plc_counter_ctu: {
    message0: 'CTU %1 pulse %2 target %3  →  %4',
    tooltip: 'Up counter CTU (IEC 61131-3)',
  },
};

export const PLC_IO_LABEL_EN: Record<string, string> = {
  '%IX0.0': '%IX0.0 (Start)',
  '%IX0.1': '%IX0.1 (Stop)',
  '%IX0.2': '%IX0.2 (Level sensor)',
  '%IX0.3': '%IX0.3 (Float switch)',
  '%IX0.4': '%IX0.4 (Pressure sensor)',
  '%IX0.5': '%IX0.5 (E-Stop)',
  '%QX0.0': '%QX0.0 (Pump / Motor)',
  '%QX0.1': '%QX0.1 (Solenoid valve)',
  '%QX0.2': '%QX0.2 (Run lamp)',
  '%QX0.3': '%QX0.3 (Alarm buzzer)',
  '%QX0.4': '%QX0.4 (Cooling fan)',
  '%MX0.0': '%MX0.0 (Memory M0)',
  '%MX0.1': '%MX0.1 (Memory M1)',
};

export const PLC_CATEGORY_NAMES_EN: Record<string, string> = {
  'Chương trình': 'Program',
  'Tiếp điểm & Logic': 'Contacts & Logic',
  'Cuộn dây (Output)': 'Coils (Output)',
  'Timer & Counter': 'Timers & Counters',
};

/** Áp dụng bản dịch tiếng Anh (nếu lang === 'en') lên mảng JSON khối Blockly mà không thay đổi value nội bộ */
export function localizeBlockDefinitions<T extends Record<string, unknown>>(
  defs: T[],
  lang: BlocklyLang,
  overrides: Record<string, BlockTextOverride>,
  dropdownValueMap?: Record<string, string>
): T[] {
  if (lang !== 'en') return defs;
  return defs.map((raw) => {
    const type = String(raw.type ?? '');
    const ov = overrides[type];
    const cloned: Record<string, unknown> = { ...raw };
    if (ov) {
      cloned.message0 = ov.message0;
      cloned.tooltip = ov.tooltip;
    }
    if (Array.isArray(raw.args0)) {
      cloned.args0 = raw.args0.map((arg) => {
        if (!arg || typeof arg !== 'object') return arg;
        const a = { ...(arg as Record<string, unknown>) };
        const fieldName = String(a.name ?? '');
        if (a.type === 'field_input' && ov?.defaultInputs?.[fieldName]) {
          a.text = ov.defaultInputs[fieldName];
        }
        if (a.type === 'field_dropdown' && Array.isArray(a.options)) {
          const perField = ov?.dropdownLabels?.[fieldName];
          a.options = a.options.map((opt) => {
            if (!Array.isArray(opt) || opt.length < 2) return opt;
            const [label, value] = opt as [string, string];
            const mapped = perField?.[value] ?? dropdownValueMap?.[value] ?? label;
            return [mapped, value];
          });
        }
        return a;
      });
    }
    return cloned as T;
  });
}

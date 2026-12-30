import * as Blockly from 'blockly/core';
import 'blockly/blocks';
import { ensureBlocklyLocale, type BlocklyLang } from './blocklyLocale';
import {
  ARDUINO_BLOCK_EN,
  ARDUINO_CATEGORY_NAMES_EN,
  localizeBlockDefinitions,
} from './blocklyI18n';
import { DEFAULT_BLINK_BLOCKLY_STATE, type BlocklyJsonBlock, type BlocklyWorkspaceJson } from './blocklyRuntime';

export { DEFAULT_BLINK_BLOCKLY_STATE };

const DIGITAL_PINS: Array<[string, string]> = [
  ['D0', '0'],
  ['D1', '1'],
  ['D2', 'd2'],
  ['D3', 'd3'],
  ['D4', 'd4'],
  ['D5', 'd5'],
  ['D6', '6'],
  ['D7', '7'],
  ['D8', '8'],
  ['D9', '9'],
  ['D10', '10'],
  ['D11', '11'],
  ['D12', '12'],
  ['D13', '13'],
  ['A0', 'A0'],
  ['A1', 'A1'],
  ['A2', 'A2'],
  ['A3', 'A3'],
];

const PWM_PINS: Array<[string, string]> = [
  ['D3 (PWM)', '3'],
  ['D5 (PWM)', '5'],
  ['D6 (PWM)', '6'],
  ['D9 (PWM)', '9'],
  ['D10 (PWM)', '10'],
  ['D11 (PWM)', '11'],
];

const ANALOG_PINS: Array<[string, string]> = [
  ['A0', 'A0'],
  ['A1', 'A1'],
  ['A2', 'A2'],
  ['A3', 'A3'],
  ['A4', 'A4'],
  ['A5', 'A5'],
];

const ARDUINO_TYPES: Array<[string, string]> = [
  ['int', 'int'],
  ['long', 'long'],
  ['float', 'float'],
  ['bool', 'bool'],
  ['String', 'String'],
  ['char', 'char'],
];

let lastArduinoLang: BlocklyLang | null = null;

/**
 * Đăng ký toàn bộ khối lệnh Blockly chuẩn Arduino C++ (8 nhóm danh mục) theo ngôn ngữ vi/en.
 */
export function registerArduinoBlocks(lang: BlocklyLang = 'vi'): void {
  ensureBlocklyLocale(lang);
  if (lastArduinoLang === lang) return;
  lastArduinoLang = lang;

  const blockDefs: Record<string, unknown>[] = [
    // ===== 1. CẤU TRÚC & ĐIỀU KHIỂN =====
    {
      type: 'mcu_on_start',
      message0: 'Khi bắt đầu (setup) %1 %2',
      args0: [
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'BODY' },
      ],
      colour: '#0284c7',
      tooltip: 'Chạy một lần trong hàm setup() khi khởi động.',
      helpUrl: '',
    },
    {
      type: 'mcu_forever',
      message0: 'Lặp mãi mãi (loop) %1 %2',
      args0: [
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'BODY' },
      ],
      colour: '#0284c7',
      tooltip: 'Chạy lặp liên tục trong hàm loop().',
      helpUrl: '',
    },
    {
      type: 'ard_switch_case',
      message0: 'switch (%1) %2 case %3 : %4 %5 case %6 : %7 %8 default : %9 %10',
      args0: [
        { type: 'input_value', name: 'EXPR' },
        { type: 'input_dummy' },
        { type: 'input_value', name: 'CASE1' },
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'DO1' },
        { type: 'input_value', name: 'CASE2' },
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'DO2' },
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'DEFAULT' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#0284c7',
      tooltip: 'Cấu trúc rẽ nhánh switch / case / default.',
      helpUrl: '',
    },
    {
      type: 'ard_for',
      message0: 'for (%1 từ %2 đến %3 bước %4) %5 %6',
      args0: [
        { type: 'field_input', name: 'VAR', text: 'i' },
        { type: 'input_value', name: 'FROM', check: 'Number' },
        { type: 'input_value', name: 'TO', check: 'Number' },
        { type: 'input_value', name: 'STEP', check: 'Number' },
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'BODY' },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#0284c7',
      tooltip: 'Vòng lặp for chuẩn Arduino C++.',
      helpUrl: '',
    },
    {
      type: 'ard_while',
      message0: 'while (%1) %2 %3',
      args0: [
        { type: 'input_value', name: 'COND', check: 'Boolean' },
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'BODY' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#0284c7',
      tooltip: 'Lặp khi điều kiện còn đúng.',
      helpUrl: '',
    },
    {
      type: 'ard_do_while',
      message0: 'do %1 %2 while (%3)',
      args0: [
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'BODY' },
        { type: 'input_value', name: 'COND', check: 'Boolean' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#0284c7',
      tooltip: 'Thực hiện ít nhất 1 lần rồi lặp khi điều kiện còn đúng.',
      helpUrl: '',
    },
    {
      type: 'ard_break',
      message0: 'break (thoát vòng lặp)',
      previousStatement: null,
      colour: '#0284c7',
      tooltip: 'Thoát ngay khỏi vòng lặp hoặc switch hiện tại.',
      helpUrl: '',
    },
    {
      type: 'ard_continue',
      message0: 'continue (lượt kế tiếp)',
      previousStatement: null,
      colour: '#0284c7',
      tooltip: 'Bỏ qua phần còn lại và chuyển sang lượt lặp kế tiếp.',
      helpUrl: '',
    },
    {
      type: 'ard_return',
      message0: 'return %1',
      args0: [{ type: 'input_value', name: 'VALUE' }],
      previousStatement: null,
      colour: '#0284c7',
      tooltip: 'Trả về giá trị (hoặc để trống cho hàm void).',
      helpUrl: '',
    },

    // ===== 2. CHÂN I/O =====
    {
      type: 'ard_pin_mode',
      message0: 'pinMode chân %1 chế độ %2',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS },
        {
          type: 'field_dropdown',
          name: 'MODE',
          options: [
            ['OUTPUT', 'OUTPUT'],
            ['INPUT', 'INPUT'],
            ['INPUT_PULLUP', 'INPUT_PULLUP'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#059669',
      tooltip: 'Thiết lập chế độ chân (OUTPUT, INPUT, INPUT_PULLUP).',
      helpUrl: '',
    },
    {
      type: 'mcu_digital_write',
      message0: 'digitalWrite chân %1 mức %2',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS },
        {
          type: 'field_dropdown',
          name: 'LEVEL',
          options: [
            ['HIGH (5V)', 'HIGH'],
            ['LOW (0V)', 'LOW'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#059669',
      tooltip: 'Ghi mức điện áp HIGH (5V) hoặc LOW (0V) ra chân Digital.',
      helpUrl: '',
    },
    {
      type: 'ard_digital_read',
      message0: 'digitalRead chân %1',
      args0: [{ type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS }],
      output: ['Number', 'Boolean'],
      colour: '#059669',
      tooltip: 'Đọc trạng thái HIGH / LOW từ chân Digital.',
      helpUrl: '',
    },
    {
      type: 'ard_analog_write',
      message0: 'analogWrite (PWM) chân %1 giá trị %2',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: PWM_PINS },
        { type: 'input_value', name: 'VALUE', check: 'Number' },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#059669',
      tooltip: 'Xuất xung PWM (0–255) điều chỉnh độ sáng LED / tốc độ động cơ.',
      helpUrl: '',
    },
    {
      type: 'mcu_analog_read',
      message0: 'analogRead chân %1',
      args0: [{ type: 'field_dropdown', name: 'PIN', options: ANALOG_PINS }],
      output: 'Number',
      colour: '#059669',
      tooltip: 'Đọc giá trị analog 0–1023 từ chân A0–A5.',
      helpUrl: '',
    },
    {
      type: 'ard_tone',
      message0: 'tone chân %1 tần số %2 Hz trong %3 ms',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS },
        { type: 'input_value', name: 'FREQ', check: 'Number' },
        { type: 'input_value', name: 'DURATION', check: 'Number' },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#059669',
      tooltip: 'Phát âm thanh còi buzzer theo tần số (Hz) và thời lượng (ms).',
      helpUrl: '',
    },
    {
      type: 'ard_no_tone',
      message0: 'noTone chân %1',
      args0: [{ type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS }],
      previousStatement: null,
      nextStatement: null,
      colour: '#059669',
      tooltip: 'Ngắt phát âm thanh trên chân đã chọn.',
      helpUrl: '',
    },
    {
      type: 'ard_pulse_in',
      message0: 'pulseIn chân %1 mức %2',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS },
        {
          type: 'field_dropdown',
          name: 'LEVEL',
          options: [
            ['HIGH', 'HIGH'],
            ['LOW', 'LOW'],
          ],
        },
      ],
      output: 'Number',
      colour: '#059669',
      tooltip: 'Đo độ rộng xung (µs), thường dùng đọc cảm biến siêu âm HC-SR04.',
      helpUrl: '',
    },
    {
      type: 'ard_attach_interrupt',
      message0: 'attachInterrupt chân %1 gọi hàm %2 kiểu %3',
      args0: [
        {
          type: 'field_dropdown',
          name: 'PIN',
          options: [
            ['D2', '2'],
            ['D3', '3'],
          ],
        },
        { type: 'field_input', name: 'ISR', text: 'onInterrupt' },
        {
          type: 'field_dropdown',
          name: 'MODE',
          options: [
            ['RISING', 'RISING'],
            ['FALLING', 'FALLING'],
            ['CHANGE', 'CHANGE'],
            ['LOW', 'LOW'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#059669',
      tooltip: 'Đăng ký hàm ngắt ngoài trên chân D2 hoặc D3.',
      helpUrl: '',
    },

    // ===== 3. THỜI GIAN =====
    {
      type: 'mcu_wait',
      message0: 'Chờ %1 giây',
      args0: [{ type: 'input_value', name: 'SECONDS', check: 'Number' }],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#d97706',
      tooltip: 'Tạm dừng chương trình (giây), đồng bộ mô phỏng trực tiếp.',
      helpUrl: '',
    },
    {
      type: 'ard_delay_ms',
      message0: 'delay %1 ms',
      args0: [{ type: 'input_value', name: 'MS', check: 'Number' }],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#d97706',
      tooltip: 'Tạm dừng chương trình theo mili giây (ms).',
      helpUrl: '',
    },
    {
      type: 'ard_delay_us',
      message0: 'delayMicroseconds %1 µs',
      args0: [{ type: 'input_value', name: 'US', check: 'Number' }],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#d97706',
      tooltip: 'Tạm dừng chương trình theo micro giây (µs).',
      helpUrl: '',
    },
    {
      type: 'ard_millis',
      message0: 'millis()',
      output: 'Number',
      colour: '#d97706',
      tooltip: 'Trả về thời gian chạy (ms) từ lúc khởi động.',
      helpUrl: '',
    },
    {
      type: 'ard_micros',
      message0: 'micros()',
      output: 'Number',
      colour: '#d97706',
      tooltip: 'Trả về thời gian chạy (µs) từ lúc khởi động.',
      helpUrl: '',
    },

    // ===== 4. LOGIC & TOÁN HỌC =====
    {
      type: 'ard_modulo',
      message0: '%1 %% %2',
      args0: [
        { type: 'input_value', name: 'A', check: 'Number' },
        { type: 'input_value', name: 'B', check: 'Number' },
      ],
      inputsInline: true,
      output: 'Number',
      colour: '#7c3aed',
      tooltip: 'Phép chia lấy phần dư (%).',
      helpUrl: '',
    },
    {
      type: 'ard_map',
      message0: 'map %1 từ [%2..%3] sang [%4..%5]',
      args0: [
        { type: 'input_value', name: 'VAL', check: 'Number' },
        { type: 'input_value', name: 'FL', check: 'Number' },
        { type: 'input_value', name: 'FH', check: 'Number' },
        { type: 'input_value', name: 'TL', check: 'Number' },
        { type: 'input_value', name: 'TH', check: 'Number' },
      ],
      inputsInline: true,
      output: 'Number',
      colour: '#7c3aed',
      tooltip: 'Quy đổi tuyến tính một giá trị sang dải mới.',
      helpUrl: '',
    },
    {
      type: 'ard_constrain',
      message0: 'constrain %1 trong [%2..%3]',
      args0: [
        { type: 'input_value', name: 'VAL', check: 'Number' },
        { type: 'input_value', name: 'LOW', check: 'Number' },
        { type: 'input_value', name: 'HIGH', check: 'Number' },
      ],
      inputsInline: true,
      output: 'Number',
      colour: '#7c3aed',
      tooltip: 'Giới hạn giá trị trong đoạn [min, max].',
      helpUrl: '',
    },
    {
      type: 'ard_min_max',
      message0: '%1 ( %2 , %3 )',
      args0: [
        {
          type: 'field_dropdown',
          name: 'OP',
          options: [
            ['min', 'min'],
            ['max', 'max'],
            ['pow', 'pow'],
          ],
        },
        { type: 'input_value', name: 'A', check: 'Number' },
        { type: 'input_value', name: 'B', check: 'Number' },
      ],
      inputsInline: true,
      output: 'Number',
      colour: '#7c3aed',
      tooltip: 'Tính min, max hoặc lũy thừa pow(a, b).',
      helpUrl: '',
    },
    {
      type: 'ard_unary_math',
      message0: '%1 ( %2 )',
      args0: [
        {
          type: 'field_dropdown',
          name: 'OP',
          options: [
            ['abs', 'abs'],
            ['sqrt', 'sqrt'],
          ],
        },
        { type: 'input_value', name: 'A', check: 'Number' },
      ],
      inputsInline: true,
      output: 'Number',
      colour: '#7c3aed',
      tooltip: 'Tính trị tuyệt đối abs(x) hoặc căn bậc hai sqrt(x).',
      helpUrl: '',
    },
    {
      type: 'ard_random',
      message0: 'random từ %1 đến %2',
      args0: [
        { type: 'input_value', name: 'MIN', check: 'Number' },
        { type: 'input_value', name: 'MAX', check: 'Number' },
      ],
      inputsInline: true,
      output: 'Number',
      colour: '#7c3aed',
      tooltip: 'Sinh số ngẫu nhiên trong khoảng [min, max).',
      helpUrl: '',
    },
    {
      type: 'ard_const_val',
      message0: '%1',
      args0: [
        {
          type: 'field_dropdown',
          name: 'VAL',
          options: [
            ['HIGH', 'HIGH'],
            ['LOW', 'LOW'],
            ['true', 'true'],
            ['false', 'false'],
          ],
        },
      ],
      output: ['Number', 'Boolean'],
      colour: '#7c3aed',
      tooltip: 'Hằng số Arduino: HIGH, LOW, true, false.',
      helpUrl: '',
    },

    // ===== 5. BIẾN & MẢNG =====
    {
      type: 'ard_var_decl',
      message0: '%1 %2 %3 = %4',
      args0: [
        {
          type: 'field_dropdown',
          name: 'QUAL',
          options: [
            ['biến', ''],
            ['const', 'const '],
          ],
        },
        { type: 'field_dropdown', name: 'TYPE', options: ARDUINO_TYPES },
        { type: 'field_input', name: 'NAME', text: 'val' },
        { type: 'input_value', name: 'VALUE' },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#e11d48',
      tooltip: 'Khai báo biến hoặc hằng số Arduino (int, long, float, bool, String, char).',
      helpUrl: '',
    },
    {
      type: 'ard_var_get',
      message0: 'biến %1',
      args0: [{ type: 'field_input', name: 'NAME', text: 'val' }],
      output: null,
      colour: '#e11d48',
      tooltip: 'Lấy giá trị của biến.',
      helpUrl: '',
    },
    {
      type: 'ard_var_set',
      message0: 'gán %1 = %2',
      args0: [
        { type: 'field_input', name: 'NAME', text: 'val' },
        { type: 'input_value', name: 'VALUE' },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#e11d48',
      tooltip: 'Gán giá trị mới cho biến đã khai báo.',
      helpUrl: '',
    },
    {
      type: 'ard_var_inc_dec',
      message0: '%1 %2',
      args0: [
        { type: 'field_input', name: 'NAME', text: 'i' },
        {
          type: 'field_dropdown',
          name: 'OP',
          options: [
            ['++', '++'],
            ['--', '--'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#e11d48',
      tooltip: 'Tăng (++) hoặc giảm (--) giá trị biến đi 1.',
      helpUrl: '',
    },
    {
      type: 'ard_array_decl',
      message0: 'mảng %1 %2 [ %3 ] = { %4 }',
      args0: [
        { type: 'field_dropdown', name: 'TYPE', options: ARDUINO_TYPES },
        { type: 'field_input', name: 'NAME', text: 'arr' },
        { type: 'field_number', name: 'SIZE', value: 4, min: 1 },
        { type: 'field_input', name: 'ITEMS', text: '0, 1, 2, 3' },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#e11d48',
      tooltip: 'Khai báo mảng 1 chiều Arduino.',
      helpUrl: '',
    },
    {
      type: 'ard_array_get',
      message0: '%1 [ %2 ]',
      args0: [
        { type: 'field_input', name: 'NAME', text: 'arr' },
        { type: 'input_value', name: 'INDEX', check: 'Number' },
      ],
      inputsInline: true,
      output: null,
      colour: '#e11d48',
      tooltip: 'Đọc phần tử tại vị trí index của mảng.',
      helpUrl: '',
    },
    {
      type: 'ard_array_set',
      message0: '%1 [ %2 ] = %3',
      args0: [
        { type: 'field_input', name: 'NAME', text: 'arr' },
        { type: 'input_value', name: 'INDEX', check: 'Number' },
        { type: 'input_value', name: 'VALUE' },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#e11d48',
      tooltip: 'Gán giá trị cho phần tử của mảng.',
      helpUrl: '',
    },

    // ===== 6. HÀM =====
    {
      type: 'ard_func_def',
      message0: 'hàm %1 %2 ( %3 ) %4 %5',
      args0: [
        {
          type: 'field_dropdown',
          name: 'RET',
          options: [
            ['void', 'void'],
            ['int', 'int'],
            ['float', 'float'],
            ['bool', 'bool'],
            ['String', 'String'],
          ],
        },
        { type: 'field_input', name: 'NAME', text: 'myFunc' },
        { type: 'field_input', name: 'PARAMS', text: '' },
        { type: 'input_dummy' },
        { type: 'input_statement', name: 'BODY' },
      ],
      colour: '#0f766e',
      tooltip: 'Định nghĩa hàm Arduino tùy chỉnh (void hoặc có giá trị trả về).',
      helpUrl: '',
    },
    {
      type: 'ard_func_call',
      message0: 'gọi hàm %1 ( %2 )',
      args0: [
        { type: 'field_input', name: 'NAME', text: 'myFunc' },
        { type: 'field_input', name: 'ARGS', text: '' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#0f766e',
      tooltip: 'Gọi hàm tùy chỉnh kèm danh sách tham số.',
      helpUrl: '',
    },
    {
      type: 'ard_func_call_expr',
      message0: 'kết quả %1 ( %2 )',
      args0: [
        { type: 'field_input', name: 'NAME', text: 'myFunc' },
        { type: 'field_input', name: 'ARGS', text: '' },
      ],
      output: null,
      colour: '#0f766e',
      tooltip: 'Gọi hàm trả về giá trị dùng trong biểu thức.',
      helpUrl: '',
    },

    // ===== 7. CHUỖI & SERIAL MONITOR =====
    {
      type: 'ard_serial_begin',
      message0: 'Serial.begin( %1 )',
      args0: [
        {
          type: 'field_dropdown',
          name: 'BAUD',
          options: [
            ['9600', '9600'],
            ['115200', '115200'],
            ['57600', '57600'],
            ['19200', '19200'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#4f46e5',
      tooltip: 'Khởi tạo cổng nối tiếp Serial Monitor.',
      helpUrl: '',
    },
    {
      type: 'ard_serial_print',
      message0: 'Serial.print( %1 )',
      args0: [{ type: 'input_value', name: 'DATA' }],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#4f46e5',
      tooltip: 'In dữ liệu ra Serial Monitor không xuống dòng.',
      helpUrl: '',
    },
    {
      type: 'ard_serial_println',
      message0: 'Serial.println( %1 )',
      args0: [{ type: 'input_value', name: 'DATA' }],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#4f46e5',
      tooltip: 'In dữ liệu ra Serial Monitor kèm xuống dòng.',
      helpUrl: '',
    },
    {
      type: 'ard_serial_available',
      message0: 'Serial.available()',
      output: 'Number',
      colour: '#4f46e5',
      tooltip: 'Số byte sẵn sàng để đọc trên Serial.',
      helpUrl: '',
    },
    {
      type: 'ard_serial_read',
      message0: 'Serial.read()',
      output: ['Number', 'String'],
      colour: '#4f46e5',
      tooltip: 'Đọc 1 byte từ Serial Monitor.',
      helpUrl: '',
    },
    {
      type: 'ard_str_concat',
      message0: 'nối chuỗi %1 + %2',
      args0: [
        { type: 'input_value', name: 'A' },
        { type: 'input_value', name: 'B' },
      ],
      inputsInline: true,
      output: 'String',
      colour: '#4f46e5',
      tooltip: 'Ghép 2 chuỗi hoặc giá trị thành String Arduino.',
      helpUrl: '',
    },

    // ===== 8. THIẾT BỊ NGOẠI VI =====
    {
      type: 'mcu_lcd_print',
      message0: 'LCD 16x2 dòng %1: %2',
      args0: [
        {
          type: 'field_dropdown',
          name: 'LINE',
          options: [
            ['1', '1'],
            ['2', '2'],
          ],
        },
        { type: 'input_value', name: 'TEXT', check: ['String', 'Number'] },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#0891b2',
      tooltip: 'In chuỗi hoặc số lên LCD 16x2 (tối đa 16 ký tự).',
      helpUrl: '',
    },
    {
      type: 'ard_lcd_clear',
      message0: 'LCD 16x2 xóa màn hình',
      previousStatement: null,
      nextStatement: null,
      colour: '#0891b2',
      tooltip: 'Gọi lcd.clear() để xóa sạch nội dung LCD 16x2.',
      helpUrl: '',
    },
    {
      type: 'ard_servo_attach',
      message0: 'Servo %1 gắn chân %2',
      args0: [
        { type: 'field_input', name: 'NAME', text: 'myServo' },
        { type: 'field_dropdown', name: 'PIN', options: PWM_PINS },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#0891b2',
      tooltip: 'Khởi tạo và gắn động cơ Servo vào chân PWM.',
      helpUrl: '',
    },
    {
      type: 'ard_servo_write',
      message0: 'Servo %1 quay góc %2 °',
      args0: [
        { type: 'field_input', name: 'NAME', text: 'myServo' },
        { type: 'input_value', name: 'ANGLE', check: 'Number' },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#0891b2',
      tooltip: 'Điều khiển góc quay Servo (0°–180°).',
      helpUrl: '',
    },
    {
      type: 'ard_neopixel_begin',
      message0: 'NeoPixel chân %1 số LED %2',
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS },
        { type: 'field_number', name: 'COUNT', value: 12, min: 1, max: 256 },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#0891b2',
      tooltip: 'Khởi tạo dải/vòng LED NeoPixel.',
      helpUrl: '',
    },
    {
      type: 'ard_neopixel_set',
      message0: 'NeoPixel LED %1 màu R:%2 G:%3 B:%4',
      args0: [
        { type: 'input_value', name: 'IDX', check: 'Number' },
        { type: 'input_value', name: 'R', check: 'Number' },
        { type: 'input_value', name: 'G', check: 'Number' },
        { type: 'input_value', name: 'B', check: 'Number' },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#0891b2',
      tooltip: 'Đặt màu RGB (0–255) cho 1 bóng NeoPixel.',
      helpUrl: '',
    },
    {
      type: 'ard_neopixel_show',
      message0: 'NeoPixel cập nhật (show)',
      previousStatement: null,
      nextStatement: null,
      colour: '#0891b2',
      tooltip: 'Gọi strip.show() để hiển thị màu mới.',
      helpUrl: '',
    },
    {
      type: 'ard_rgb_write',
      message0: 'LED RGB (D%1,D%2,D%3) màu R:%4 G:%5 B:%6',
      args0: [
        { type: 'field_number', name: 'RP', value: 9, min: 0, max: 13 },
        { type: 'field_number', name: 'GP', value: 10, min: 0, max: 13 },
        { type: 'field_number', name: 'BP', value: 11, min: 0, max: 13 },
        { type: 'input_value', name: 'R', check: 'Number' },
        { type: 'input_value', name: 'G', check: 'Number' },
        { type: 'input_value', name: 'B', check: 'Number' },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#0891b2',
      tooltip: 'Xuất xung PWM ra 3 chân của LED RGB.',
      helpUrl: '',
    },
    {
      type: 'ard_matrix_draw',
      message0: 'Ma trận LED điểm (%1, %2) bật %3',
      args0: [
        { type: 'input_value', name: 'ROW', check: 'Number' },
        { type: 'input_value', name: 'COL', check: 'Number' },
        {
          type: 'field_dropdown',
          name: 'STATE',
          options: [
            ['HIGH', 'HIGH'],
            ['LOW', 'LOW'],
          ],
        },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
      colour: '#0891b2',
      tooltip: 'Bật/tắt 1 điểm ảnh trên ma trận LED.',
      helpUrl: '',
    },
  ];
  Blockly.defineBlocksWithJsonArray(
    localizeBlockDefinitions(blockDefs, lang, ARDUINO_BLOCK_EN)
  );
}

/**
 * Khay danh mục Toolbox chuẩn Arduino gồm đủ 8 nhóm màu phân biệt rõ ràng.
 */
export const ARDUINO_TOOLBOX_CONFIG = {
  kind: 'categoryToolbox',
  contents: [
    {
      kind: 'category',
      name: 'Cấu trúc',
      colour: '#0284c7',
      contents: [
        { kind: 'block', type: 'mcu_on_start' },
        { kind: 'block', type: 'mcu_forever' },
        { kind: 'block', type: 'controls_if' },
        { kind: 'block', type: 'ard_switch_case' },
        {
          kind: 'block',
          type: 'ard_for',
          inputs: {
            FROM: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            TO: { shadow: { type: 'math_number', fields: { NUM: 10 } } },
            STEP: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
          },
        },
        { kind: 'block', type: 'ard_while' },
        { kind: 'block', type: 'ard_do_while' },
        { kind: 'block', type: 'ard_break' },
        { kind: 'block', type: 'ard_continue' },
        { kind: 'block', type: 'ard_return' },
      ],
    },
    {
      kind: 'category',
      name: 'Chân I/O',
      colour: '#059669',
      contents: [
        { kind: 'block', type: 'ard_pin_mode' },
        { kind: 'block', type: 'mcu_digital_write' },
        { kind: 'block', type: 'ard_digital_read' },
        {
          kind: 'block',
          type: 'ard_analog_write',
          inputs: { VALUE: { shadow: { type: 'math_number', fields: { NUM: 128 } } } },
        },
        { kind: 'block', type: 'mcu_analog_read' },
        {
          kind: 'block',
          type: 'ard_tone',
          inputs: {
            FREQ: { shadow: { type: 'math_number', fields: { NUM: 1000 } } },
            DURATION: { shadow: { type: 'math_number', fields: { NUM: 200 } } },
          },
        },
        { kind: 'block', type: 'ard_no_tone' },
        { kind: 'block', type: 'ard_pulse_in' },
        { kind: 'block', type: 'ard_attach_interrupt' },
      ],
    },
    {
      kind: 'category',
      name: 'Thời gian',
      colour: '#d97706',
      contents: [
        {
          kind: 'block',
          type: 'mcu_wait',
          inputs: { SECONDS: { shadow: { type: 'math_number', fields: { NUM: 0.5 } } } },
        },
        {
          kind: 'block',
          type: 'ard_delay_ms',
          inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: 500 } } } },
        },
        {
          kind: 'block',
          type: 'ard_delay_us',
          inputs: { US: { shadow: { type: 'math_number', fields: { NUM: 10 } } } },
        },
        { kind: 'block', type: 'ard_millis' },
        { kind: 'block', type: 'ard_micros' },
      ],
    },
    {
      kind: 'category',
      name: 'Logic & Toán',
      colour: '#7c3aed',
      contents: [
        { kind: 'block', type: 'math_number', fields: { NUM: 0 } },
        { kind: 'block', type: 'math_arithmetic' },
        { kind: 'block', type: 'ard_modulo' },
        {
          kind: 'block',
          type: 'ard_map',
          inputs: {
            FL: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            FH: { shadow: { type: 'math_number', fields: { NUM: 1023 } } },
            TL: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            TH: { shadow: { type: 'math_number', fields: { NUM: 100 } } },
          },
        },
        {
          kind: 'block',
          type: 'ard_constrain',
          inputs: {
            LOW: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            HIGH: { shadow: { type: 'math_number', fields: { NUM: 255 } } },
          },
        },
        { kind: 'block', type: 'ard_min_max' },
        { kind: 'block', type: 'ard_unary_math' },
        {
          kind: 'block',
          type: 'ard_random',
          inputs: {
            MIN: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            MAX: { shadow: { type: 'math_number', fields: { NUM: 100 } } },
          },
        },
        { kind: 'block', type: 'logic_compare' },
        { kind: 'block', type: 'logic_operation' },
        { kind: 'block', type: 'logic_negate' },
        { kind: 'block', type: 'logic_boolean' },
        { kind: 'block', type: 'ard_const_val' },
      ],
    },
    {
      kind: 'category',
      name: 'Biến & Mảng',
      colour: '#e11d48',
      contents: [
        {
          kind: 'block',
          type: 'ard_var_decl',
          inputs: { VALUE: { shadow: { type: 'math_number', fields: { NUM: 0 } } } },
        },
        { kind: 'block', type: 'ard_var_get' },
        {
          kind: 'block',
          type: 'ard_var_set',
          inputs: { VALUE: { shadow: { type: 'math_number', fields: { NUM: 0 } } } },
        },
        { kind: 'block', type: 'ard_var_inc_dec' },
        { kind: 'block', type: 'ard_array_decl' },
        {
          kind: 'block',
          type: 'ard_array_get',
          inputs: { INDEX: { shadow: { type: 'math_number', fields: { NUM: 0 } } } },
        },
        {
          kind: 'block',
          type: 'ard_array_set',
          inputs: {
            INDEX: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            VALUE: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
      ],
    },
    {
      kind: 'category',
      name: 'Hàm',
      colour: '#0f766e',
      contents: [
        { kind: 'block', type: 'ard_func_def' },
        { kind: 'block', type: 'ard_func_call' },
        { kind: 'block', type: 'ard_func_call_expr' },
      ],
    },
    {
      kind: 'category',
      name: 'Serial & Chuỗi',
      colour: '#4f46e5',
      contents: [
        { kind: 'block', type: 'ard_serial_begin' },
        {
          kind: 'block',
          type: 'ard_serial_print',
          inputs: { DATA: { shadow: { type: 'text', fields: { TEXT: 'Gia tri: ' } } } },
        },
        {
          kind: 'block',
          type: 'ard_serial_println',
          inputs: { DATA: { shadow: { type: 'text', fields: { TEXT: 'Xin chao!' } } } },
        },
        { kind: 'block', type: 'ard_serial_available' },
        { kind: 'block', type: 'ard_serial_read' },
        { kind: 'block', type: 'text', fields: { TEXT: 'Mach Ky' } },
        { kind: 'block', type: 'ard_str_concat' },
      ],
    },
    {
      kind: 'category',
      name: 'Ngoại vi',
      colour: '#0891b2',
      contents: [
        {
          kind: 'block',
          type: 'mcu_lcd_print',
          inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: 'Xin chao!' } } } },
        },
        { kind: 'block', type: 'ard_lcd_clear' },
        { kind: 'block', type: 'ard_servo_attach' },
        {
          kind: 'block',
          type: 'ard_servo_write',
          inputs: { ANGLE: { shadow: { type: 'math_number', fields: { NUM: 90 } } } },
        },
        { kind: 'block', type: 'ard_neopixel_begin' },
        {
          kind: 'block',
          type: 'ard_neopixel_set',
          inputs: {
            IDX: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            R: { shadow: { type: 'math_number', fields: { NUM: 255 } } },
            G: { shadow: { type: 'math_number', fields: { NUM: 80 } } },
            B: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
        { kind: 'block', type: 'ard_neopixel_show' },
        {
          kind: 'block',
          type: 'ard_rgb_write',
          inputs: {
            R: { shadow: { type: 'math_number', fields: { NUM: 255 } } },
            G: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            B: { shadow: { type: 'math_number', fields: { NUM: 128 } } },
          },
        },
        {
          kind: 'block',
          type: 'ard_matrix_draw',
          inputs: {
            ROW: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            COL: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
          },
        },
      ],
    },
  ],
};

/** Trả về cấu hình Toolbox Arduino đã dịch tên danh mục sang tiếng Việt hoặc tiếng Anh */
export function getArduinoToolboxConfig(lang: BlocklyLang = 'vi') {
  if (lang !== 'en') return ARDUINO_TOOLBOX_CONFIG;
  return {
    ...ARDUINO_TOOLBOX_CONFIG,
    contents: ARDUINO_TOOLBOX_CONFIG.contents.map((cat) => ({
      ...cat,
      name: ARDUINO_CATEGORY_NAMES_EN[cat.name] ?? cat.name,
    })),
  };
}

// ===== GENERATOR CHUYỂN ĐỔI 1-CHIỀU BLOCKLY JSON -> ARDUINO C++ =====

interface GenCtx {
  includes: Set<string>;
  globals: string[];
  globalKeys: Set<string>;
  outputPins: Set<string>;
  functions: string[];
  needsLcd: boolean;
  needsNeoPixel: boolean;
  neoPin: string;
  neoCount: number;
  servoNames: Set<string>;
}

function normPin(raw: unknown): string {
  const s = String(raw ?? '2').trim();
  if (/^d\d+$/i.test(s)) return s.slice(1);
  return s || '2';
}

function sanitizeIdent(raw: unknown, fallback: string): string {
  const s = String(raw ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_]/g, '_');
  if (!s) return fallback;
  return /^\d/.test(s) ? `_${s}` : s;
}

function escapeCppStr(raw: unknown): string {
  return String(raw ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, '\\n');
}

function addGlobalOnce(ctx: GenCtx, key: string, line: string): void {
  if (ctx.globalKeys.has(key)) return;
  ctx.globalKeys.add(key);
  ctx.globals.push(line);
}

function genExpr(block: BlocklyJsonBlock | undefined, ctx: GenCtx): string {
  if (!block) return '0';
  const inp = (name: string) => block.inputs?.[name]?.block ?? block.inputs?.[name]?.shadow;

  switch (block.type) {
    case 'math_number': {
      const n = Number(block.fields?.NUM ?? 0);
      return Number.isFinite(n) ? String(n) : '0';
    }
    case 'text':
      return `"${escapeCppStr(block.fields?.TEXT ?? '')}"`;
    case 'logic_boolean':
      return block.fields?.BOOL === 'TRUE' || block.fields?.BOOL === true ? 'true' : 'false';
    case 'ard_const_val':
      return String(block.fields?.VAL ?? 'LOW');
    case 'math_arithmetic': {
      const opMap: Record<string, string> = { ADD: '+', MINUS: '-', MULTIPLY: '*', DIVIDE: '/' };
      const op = String(block.fields?.OP ?? 'ADD');
      const a = genExpr(inp('A'), ctx);
      const b = genExpr(inp('B'), ctx);
      if (op === 'POWER') return `pow(${a}, ${b})`;
      return `(${a} ${opMap[op] ?? '+'} ${b})`;
    }
    case 'ard_modulo':
      return `(${genExpr(inp('A'), ctx)} % ${genExpr(inp('B'), ctx)})`;
    case 'ard_map':
      return `map(${genExpr(inp('VAL'), ctx)}, ${genExpr(inp('FL'), ctx)}, ${genExpr(inp('FH'), ctx)}, ${genExpr(inp('TL'), ctx)}, ${genExpr(inp('TH'), ctx)})`;
    case 'ard_constrain':
      return `constrain(${genExpr(inp('VAL'), ctx)}, ${genExpr(inp('LOW'), ctx)}, ${genExpr(inp('HIGH'), ctx)})`;
    case 'ard_min_max': {
      const op = String(block.fields?.OP ?? 'min');
      return `${op}(${genExpr(inp('A'), ctx)}, ${genExpr(inp('B'), ctx)})`;
    }
    case 'ard_unary_math': {
      const op = String(block.fields?.OP ?? 'abs');
      return `${op}(${genExpr(inp('A'), ctx)})`;
    }
    case 'ard_random':
      return `random(${genExpr(inp('MIN'), ctx)}, ${genExpr(inp('MAX'), ctx)})`;
    case 'logic_compare': {
      const opMap: Record<string, string> = {
        EQ: '==',
        NEQ: '!=',
        LT: '<',
        LTE: '<=',
        GT: '>',
        GTE: '>=',
      };
      const op = opMap[String(block.fields?.OP ?? 'EQ')] ?? '==';
      return `(${genExpr(inp('A'), ctx)} ${op} ${genExpr(inp('B'), ctx)})`;
    }
    case 'logic_operation': {
      const op = String(block.fields?.OP ?? 'AND') === 'OR' ? '||' : '&&';
      return `(${genExpr(inp('A'), ctx)} ${op} ${genExpr(inp('B'), ctx)})`;
    }
    case 'logic_negate':
      return `(!${genExpr(inp('BOOL'), ctx)})`;
    case 'ard_digital_read':
      return `digitalRead(${normPin(block.fields?.PIN)})`;
    case 'mcu_analog_read':
      return `analogRead(${String(block.fields?.PIN ?? 'A0')})`;
    case 'ard_pulse_in':
      return `pulseIn(${normPin(block.fields?.PIN)}, ${String(block.fields?.LEVEL ?? 'HIGH')})`;
    case 'ard_millis':
      return 'millis()';
    case 'ard_micros':
      return 'micros()';
    case 'ard_var_get':
      return sanitizeIdent(block.fields?.NAME, 'val');
    case 'ard_array_get':
      return `${sanitizeIdent(block.fields?.NAME, 'arr')}[${genExpr(inp('INDEX'), ctx)}]`;
    case 'ard_func_call_expr':
      return `${sanitizeIdent(block.fields?.NAME, 'myFunc')}(${String(block.fields?.ARGS ?? '').trim()})`;
    case 'ard_serial_available':
      return 'Serial.available()';
    case 'ard_serial_read':
      return 'Serial.read()';
    case 'ard_str_concat':
      return `(String(${genExpr(inp('A'), ctx)}) + String(${genExpr(inp('B'), ctx)}))`;
    default:
      return '0';
  }
}

function genChain(startBlock: BlocklyJsonBlock | undefined, ctx: GenCtx, indent: string, isTopScope = false): string[] {
  const lines: string[] = [];
  let cur = startBlock;
  let guard = 0;

  while (cur && guard < 300) {
    guard++;
    const inp = (name: string) => cur?.inputs?.[name]?.block ?? cur?.inputs?.[name]?.shadow;

    switch (cur.type) {
      case 'controls_if': {
        const extra = cur.extraState as { elseIfCount?: number; hasElse?: boolean } | undefined;
        const elseIfCount = extra?.elseIfCount ?? 0;
        const hasElse = Boolean(extra?.hasElse || cur.inputs?.ELSE?.block);
        const cond0 = genExpr(inp('IF0'), ctx);
        lines.push(`${indent}if (${cond0}) {`);
        lines.push(...genChain(cur.inputs?.DO0?.block, ctx, indent + '  '));
        for (let i = 1; i <= elseIfCount; i++) {
          const ci = genExpr(inp(`IF${i}`), ctx);
          lines.push(`${indent}} else if (${ci}) {`);
          lines.push(...genChain(cur.inputs?.[`DO${i}`]?.block, ctx, indent + '  '));
        }
        if (hasElse) {
          lines.push(`${indent}} else {`);
          lines.push(...genChain(cur.inputs?.ELSE?.block, ctx, indent + '  '));
        }
        lines.push(`${indent}}`);
        break;
      }
      case 'ard_switch_case': {
        lines.push(`${indent}switch (${genExpr(inp('EXPR'), ctx)}) {`);
        lines.push(`${indent}  case ${genExpr(inp('CASE1'), ctx)}:`);
        lines.push(...genChain(cur.inputs?.DO1?.block, ctx, indent + '    '));
        lines.push(`${indent}    break;`);
        lines.push(`${indent}  case ${genExpr(inp('CASE2'), ctx)}:`);
        lines.push(...genChain(cur.inputs?.DO2?.block, ctx, indent + '    '));
        lines.push(`${indent}    break;`);
        if (cur.inputs?.DEFAULT?.block) {
          lines.push(`${indent}  default:`);
          lines.push(...genChain(cur.inputs?.DEFAULT?.block, ctx, indent + '    '));
          lines.push(`${indent}    break;`);
        }
        lines.push(`${indent}}`);
        break;
      }
      case 'ard_for': {
        const v = sanitizeIdent(cur.fields?.VAR, 'i');
        const from = genExpr(inp('FROM'), ctx);
        const to = genExpr(inp('TO'), ctx);
        const step = genExpr(inp('STEP'), ctx);
        lines.push(`${indent}for (int ${v} = ${from}; ${v} <= ${to}; ${v} += ${step}) {`);
        lines.push(...genChain(cur.inputs?.BODY?.block, ctx, indent + '  '));
        lines.push(`${indent}}`);
        break;
      }
      case 'ard_while':
        lines.push(`${indent}while (${genExpr(inp('COND'), ctx)}) {`);
        lines.push(...genChain(cur.inputs?.BODY?.block, ctx, indent + '  '));
        lines.push(`${indent}}`);
        break;
      case 'ard_do_while':
        lines.push(`${indent}do {`);
        lines.push(...genChain(cur.inputs?.BODY?.block, ctx, indent + '  '));
        lines.push(`${indent}} while (${genExpr(inp('COND'), ctx)});`);
        break;
      case 'ard_break':
        lines.push(`${indent}break;`);
        break;
      case 'ard_continue':
        lines.push(`${indent}continue;`);
        break;
      case 'ard_return': {
        const val = inp('VALUE');
        lines.push(val ? `${indent}return ${genExpr(val, ctx)};` : `${indent}return;`);
        break;
      }
      case 'ard_pin_mode': {
        const p = normPin(cur.fields?.PIN);
        const m = String(cur.fields?.MODE ?? 'OUTPUT');
        lines.push(`${indent}pinMode(${p}, ${m});`);
        break;
      }
      case 'mcu_digital_write': {
        const p = normPin(cur.fields?.PIN);
        const lv = String(cur.fields?.LEVEL ?? 'HIGH').toUpperCase();
        ctx.outputPins.add(p);
        lines.push(`${indent}digitalWrite(${p}, ${lv});`);
        break;
      }
      case 'ard_analog_write': {
        const p = normPin(cur.fields?.PIN);
        ctx.outputPins.add(p);
        lines.push(`${indent}analogWrite(${p}, ${genExpr(inp('VALUE'), ctx)});`);
        break;
      }
      case 'ard_tone': {
        const p = normPin(cur.fields?.PIN);
        lines.push(`${indent}tone(${p}, ${genExpr(inp('FREQ'), ctx)}, ${genExpr(inp('DURATION'), ctx)});`);
        break;
      }
      case 'ard_no_tone':
        lines.push(`${indent}noTone(${normPin(cur.fields?.PIN)});`);
        break;
      case 'ard_attach_interrupt': {
        const p = normPin(cur.fields?.PIN);
        const isr = sanitizeIdent(cur.fields?.ISR, 'onInterrupt');
        const mode = String(cur.fields?.MODE ?? 'RISING');
        lines.push(`${indent}attachInterrupt(digitalPinToInterrupt(${p}), ${isr}, ${mode});`);
        break;
      }
      case 'mcu_wait': {
        const secRaw = inp('SECONDS');
        const expr = genExpr(secRaw, ctx);
        const num = Number(expr);
        if (Number.isFinite(num)) {
          lines.push(`${indent}delay(${Math.round(num * 1000)});`);
        } else {
          lines.push(`${indent}delay((unsigned long)(${expr} * 1000));`);
        }
        break;
      }
      case 'ard_delay_ms':
        lines.push(`${indent}delay(${genExpr(inp('MS'), ctx)});`);
        break;
      case 'ard_delay_us':
        lines.push(`${indent}delayMicroseconds(${genExpr(inp('US'), ctx)});`);
        break;
      case 'ard_var_decl': {
        const qual = String(cur.fields?.QUAL ?? '');
        const typ = String(cur.fields?.TYPE ?? 'int');
        const name = sanitizeIdent(cur.fields?.NAME, 'val');
        const decl = `${qual}${typ} ${name} = ${genExpr(inp('VALUE'), ctx)};`;
        if (isTopScope) {
          addGlobalOnce(ctx, `var:${name}`, decl);
        } else {
          lines.push(`${indent}${decl}`);
        }
        break;
      }
      case 'ard_var_set':
        lines.push(`${indent}${sanitizeIdent(cur.fields?.NAME, 'val')} = ${genExpr(inp('VALUE'), ctx)};`);
        break;
      case 'ard_var_inc_dec':
        lines.push(`${indent}${sanitizeIdent(cur.fields?.NAME, 'i')}${String(cur.fields?.OP ?? '++')};`);
        break;
      case 'ard_array_decl': {
        const typ = String(cur.fields?.TYPE ?? 'int');
        const name = sanitizeIdent(cur.fields?.NAME, 'arr');
        const size = Math.max(1, Math.round(Number(cur.fields?.SIZE ?? 4)));
        const items = String(cur.fields?.ITEMS ?? '').trim();
        const decl = `${typ} ${name}[${size}] = { ${items} };`;
        if (isTopScope) {
          addGlobalOnce(ctx, `arr:${name}`, decl);
        } else {
          lines.push(`${indent}${decl}`);
        }
        break;
      }
      case 'ard_array_set':
        lines.push(
          `${indent}${sanitizeIdent(cur.fields?.NAME, 'arr')}[${genExpr(inp('INDEX'), ctx)}] = ${genExpr(inp('VALUE'), ctx)};`
        );
        break;
      case 'ard_func_call':
        lines.push(`${indent}${sanitizeIdent(cur.fields?.NAME, 'myFunc')}(${String(cur.fields?.ARGS ?? '').trim()});`);
        break;
      case 'ard_serial_begin':
        lines.push(`${indent}Serial.begin(${String(cur.fields?.BAUD ?? '9600')});`);
        break;
      case 'ard_serial_print':
        lines.push(`${indent}Serial.print(${genExpr(inp('DATA'), ctx)});`);
        break;
      case 'ard_serial_println':
        lines.push(`${indent}Serial.println(${genExpr(inp('DATA'), ctx)});`);
        break;
      case 'mcu_lcd_print': {
        ctx.needsLcd = true;
        ctx.includes.add('#include <LiquidCrystal.h>');
        addGlobalOnce(ctx, 'lcd', 'LiquidCrystal lcd(12, 11, 5, 4, 3, 2);');
        const line = Number(cur.fields?.LINE ?? 1) === 2 ? 1 : 0;
        lines.push(`${indent}lcd.setCursor(0, ${line});`);
        lines.push(`${indent}lcd.print(${genExpr(inp('TEXT'), ctx)});`);
        break;
      }
      case 'ard_lcd_clear':
        ctx.needsLcd = true;
        ctx.includes.add('#include <LiquidCrystal.h>');
        addGlobalOnce(ctx, 'lcd', 'LiquidCrystal lcd(12, 11, 5, 4, 3, 2);');
        lines.push(`${indent}lcd.clear();`);
        break;
      case 'ard_servo_attach': {
        ctx.includes.add('#include <Servo.h>');
        const name = sanitizeIdent(cur.fields?.NAME, 'myServo');
        ctx.servoNames.add(name);
        addGlobalOnce(ctx, `servo:${name}`, `Servo ${name};`);
        lines.push(`${indent}${name}.attach(${normPin(cur.fields?.PIN)});`);
        break;
      }
      case 'ard_servo_write': {
        ctx.includes.add('#include <Servo.h>');
        const name = sanitizeIdent(cur.fields?.NAME, 'myServo');
        ctx.servoNames.add(name);
        addGlobalOnce(ctx, `servo:${name}`, `Servo ${name};`);
        lines.push(`${indent}${name}.write(${genExpr(inp('ANGLE'), ctx)});`);
        break;
      }
      case 'ard_neopixel_begin': {
        ctx.includes.add('#include <Adafruit_NeoPixel.h>');
        ctx.needsNeoPixel = true;
        ctx.neoPin = normPin(cur.fields?.PIN);
        ctx.neoCount = Math.max(1, Math.round(Number(cur.fields?.COUNT ?? 12)));
        addGlobalOnce(
          ctx,
          'neopixel',
          `Adafruit_NeoPixel strip(${ctx.neoCount}, ${ctx.neoPin}, NEO_GRB + NEO_KHZ800);`
        );
        lines.push(`${indent}strip.begin();`);
        lines.push(`${indent}strip.show();`);
        break;
      }
      case 'ard_neopixel_set': {
        ctx.includes.add('#include <Adafruit_NeoPixel.h>');
        ctx.needsNeoPixel = true;
        addGlobalOnce(
          ctx,
          'neopixel',
          `Adafruit_NeoPixel strip(${ctx.neoCount}, ${ctx.neoPin}, NEO_GRB + NEO_KHZ800);`
        );
        lines.push(
          `${indent}strip.setPixelColor(${genExpr(inp('IDX'), ctx)}, strip.Color(${genExpr(inp('R'), ctx)}, ${genExpr(inp('G'), ctx)}, ${genExpr(inp('B'), ctx)}));`
        );
        break;
      }
      case 'ard_neopixel_show':
        ctx.includes.add('#include <Adafruit_NeoPixel.h>');
        ctx.needsNeoPixel = true;
        addGlobalOnce(
          ctx,
          'neopixel',
          `Adafruit_NeoPixel strip(${ctx.neoCount}, ${ctx.neoPin}, NEO_GRB + NEO_KHZ800);`
        );
        lines.push(`${indent}strip.show();`);
        break;
      case 'ard_rgb_write': {
        const rp = String(cur.fields?.RP ?? 9);
        const gp = String(cur.fields?.GP ?? 10);
        const bp = String(cur.fields?.BP ?? 11);
        ctx.outputPins.add(rp);
        ctx.outputPins.add(gp);
        ctx.outputPins.add(bp);
        lines.push(`${indent}analogWrite(${rp}, ${genExpr(inp('R'), ctx)});`);
        lines.push(`${indent}analogWrite(${gp}, ${genExpr(inp('G'), ctx)});`);
        lines.push(`${indent}analogWrite(${bp}, ${genExpr(inp('B'), ctx)});`);
        break;
      }
      case 'ard_matrix_draw':
        lines.push(
          `${indent}// Ma trận LED (${genExpr(inp('ROW'), ctx)}, ${genExpr(inp('COL'), ctx)}) = ${String(cur.fields?.STATE ?? 'HIGH')}`
        );
        break;
      default:
        break;
    }
    cur = cur.next?.block;
  }

  return lines;
}

/**
 * Chuyển đổi 1-chiều workspace Blockly JSON sang mã nguồn Arduino C++ chuẩn.
 */
export function generateArduinoCppFromBlockly(state: Record<string, unknown> | null | undefined): string {
  const ctx: GenCtx = {
    includes: new Set(),
    globals: [],
    globalKeys: new Set(),
    outputPins: new Set(),
    functions: [],
    needsLcd: false,
    needsNeoPixel: false,
    neoPin: '6',
    neoCount: 12,
    servoNames: new Set(),
  };

  const setupBody: string[] = [];
  const loopBody: string[] = [];

  const ws = (state ?? {}) as BlocklyWorkspaceJson;
  const topBlocks = Array.isArray(ws.blocks?.blocks) ? ws.blocks!.blocks! : [];

  for (const blk of topBlocks) {
    if (blk.type === 'mcu_on_start') {
      setupBody.push(...genChain(blk.inputs?.BODY?.block ?? blk.next?.block, ctx, '  ', false));
    } else if (blk.type === 'mcu_forever') {
      loopBody.push(...genChain(blk.inputs?.BODY?.block ?? blk.next?.block, ctx, '  ', false));
    } else if (blk.type === 'ard_var_decl' || blk.type === 'ard_array_decl') {
      genChain(blk, ctx, '', true);
    } else if (blk.type === 'ard_func_def') {
      const ret = String(blk.fields?.RET ?? 'void');
      const name = sanitizeIdent(blk.fields?.NAME, 'myFunc');
      const params = String(blk.fields?.PARAMS ?? '').trim();
      const body = genChain(blk.inputs?.BODY?.block, ctx, '  ', false);
      ctx.functions.push([`${ret} ${name}(${params}) {`, ...body, '}'].join('\n'));
    }
  }

  // Tự động thêm pinMode(..., OUTPUT) cho các chân ghi ra nếu người dùng chưa khai báo thủ công
  const explicitPinModes = new Set<string>();
  for (const line of setupBody) {
    const m = line.match(/pinMode\((\w+),/);
    if (m) explicitPinModes.add(m[1]);
  }
  const autoSetup: string[] = [];
  if (ctx.needsLcd && !setupBody.some((l) => l.includes('lcd.begin'))) {
    autoSetup.push('  lcd.begin(16, 2);');
  }
  for (const pin of ctx.outputPins) {
    if (!explicitPinModes.has(pin)) {
      autoSetup.push(`  pinMode(${pin}, OUTPUT);`);
    }
  }

  const parts: string[] = ['// Mã Arduino C++ được tự động đồng bộ từ tab Khối (Blockly)'];
  if (ctx.includes.size > 0) {
    parts.push([...ctx.includes].join('\n'));
  }
  if (ctx.globals.length > 0) {
    parts.push(ctx.globals.join('\n'));
  }
  if (ctx.functions.length > 0) {
    parts.push(ctx.functions.join('\n\n'));
  }
  parts.push(['void setup() {', ...autoSetup, ...setupBody, '}'].join('\n'));
  parts.push(['void loop() {', ...loopBody, '}'].join('\n'));

  return parts.join('\n\n') + '\n';
}

// ===== MẪU KHỐI NHANH =====

/**
 * Mẫu 2: Đọc cảm biến A0 -> quy đổi % -> in lên LCD 16x2 + Serial + bật đèn D2 khi vượt ngưỡng.
 */
export const SENSOR_LCD_BLOCKLY_STATE: Record<string, unknown> = {
  blocks: {
    languageVersion: 0,
    blocks: [
      {
        type: 'mcu_on_start',
        id: 'sl_start',
        x: 24,
        y: 20,
        inputs: {
          BODY: {
            block: {
              type: 'ard_serial_begin',
              id: 'sl_ser',
              fields: { BAUD: '9600' },
              next: {
                block: {
                  type: 'ard_pin_mode',
                  id: 'sl_pm',
                  fields: { PIN: 'd2', MODE: 'OUTPUT' },
                  next: {
                    block: {
                      type: 'mcu_lcd_print',
                      id: 'sl_lcd0',
                      fields: { LINE: '1' },
                      inputs: {
                        TEXT: { shadow: { type: 'text', id: 'sl_t0', fields: { TEXT: 'Cam bien A0:' } } },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      {
        type: 'mcu_forever',
        id: 'sl_loop',
        x: 24,
        y: 190,
        inputs: {
          BODY: {
            block: {
              type: 'ard_var_decl',
              id: 'sl_var',
              fields: { QUAL: '', TYPE: 'int', NAME: 'rawVal' },
              inputs: {
                VALUE: {
                  block: { type: 'mcu_analog_read', id: 'sl_a0', fields: { PIN: 'A0' } },
                },
              },
              next: {
                block: {
                  type: 'mcu_lcd_print',
                  id: 'sl_lcd1',
                  fields: { LINE: '2' },
                  inputs: {
                    TEXT: { block: { type: 'ard_var_get', id: 'sl_vg1', fields: { NAME: 'rawVal' } } },
                  },
                  next: {
                    block: {
                      type: 'ard_serial_println',
                      id: 'sl_sp',
                      inputs: {
                        DATA: { block: { type: 'ard_var_get', id: 'sl_vg2', fields: { NAME: 'rawVal' } } },
                      },
                      next: {
                        block: {
                          type: 'controls_if',
                          id: 'sl_if',
                          extraState: { hasElse: true },
                          inputs: {
                            IF0: {
                              block: {
                                type: 'logic_compare',
                                id: 'sl_cmp',
                                fields: { OP: 'GT' },
                                inputs: {
                                  A: { block: { type: 'ard_var_get', id: 'sl_vg3', fields: { NAME: 'rawVal' } } },
                                  B: { shadow: { type: 'math_number', id: 'sl_th', fields: { NUM: 512 } } },
                                },
                              },
                            },
                            DO0: {
                              block: {
                                type: 'mcu_digital_write',
                                id: 'sl_hi',
                                fields: { PIN: 'd2', LEVEL: 'HIGH' },
                              },
                            },
                            ELSE: {
                              block: {
                                type: 'mcu_digital_write',
                                id: 'sl_lo',
                                fields: { PIN: 'd2', LEVEL: 'LOW' },
                              },
                            },
                          },
                          next: {
                            block: {
                              type: 'ard_delay_ms',
                              id: 'sl_dl',
                              inputs: {
                                MS: { shadow: { type: 'math_number', id: 'sl_ms', fields: { NUM: 250 } } },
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

/**
 * Mẫu 3: Quét Servo 0° -> 180° bằng vòng lặp for.
 */
export const SERVO_SWEEP_BLOCKLY_STATE: Record<string, unknown> = {
  blocks: {
    languageVersion: 0,
    blocks: [
      {
        type: 'mcu_on_start',
        id: 'sv_start',
        x: 24,
        y: 20,
        inputs: {
          BODY: {
            block: {
              type: 'ard_servo_attach',
              id: 'sv_att',
              fields: { NAME: 'myServo', PIN: '9' },
            },
          },
        },
      },
      {
        type: 'mcu_forever',
        id: 'sv_loop',
        x: 24,
        y: 130,
        inputs: {
          BODY: {
            block: {
              type: 'ard_for',
              id: 'sv_for',
              fields: { VAR: 'pos' },
              inputs: {
                FROM: { shadow: { type: 'math_number', id: 'sv_f', fields: { NUM: 0 } } },
                TO: { shadow: { type: 'math_number', id: 'sv_t', fields: { NUM: 180 } } },
                STEP: { shadow: { type: 'math_number', id: 'sv_s', fields: { NUM: 15 } } },
                BODY: {
                  block: {
                    type: 'ard_servo_write',
                    id: 'sv_wr',
                    fields: { NAME: 'myServo' },
                    inputs: {
                      ANGLE: { block: { type: 'ard_var_get', id: 'sv_ang', fields: { NAME: 'pos' } } },
                    },
                    next: {
                      block: {
                        type: 'ard_delay_ms',
                        id: 'sv_dl',
                        inputs: {
                          MS: { shadow: { type: 'math_number', id: 'sv_ms', fields: { NUM: 100 } } },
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

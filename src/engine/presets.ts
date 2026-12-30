import { DEFAULT_BLINK_BLOCKLY_STATE } from './blocklyRuntime';
import { PLC_AUTO_PUMP_VALVE_STATE } from './plcBlockly';
import type { CircuitProject } from './types';

// Helper tạo khối shadow số cho chương trình Blockly máy tính bỏ túi
const numBlk = (n: number, id: string) => ({
  type: 'math_number',
  id,
  fields: { NUM: n },
});

const txtBlk = (t: string, id: string) => ({
  type: 'text',
  id,
  fields: { TEXT: t },
});

const varGet = (name: string, id: string) => ({
  type: 'ard_var_get',
  id,
  fields: { NAME: name },
});

const concat = (a: Record<string, unknown>, b: Record<string, unknown>, id: string) => ({
  type: 'ard_str_concat',
  id,
  inputs: { A: { block: a }, B: { block: b } },
});

/** Chương trình Blockly máy tính bỏ túi 4 phép tính (+ - * /) đọc từ A0, A1, A2 và hiển thị LCD 16x2 */
export const MCU_CALCULATOR_BLOCKLY_STATE: Record<string, unknown> = {
  blocks: {
    languageVersion: 0,
    blocks: [
      {
        type: 'mcu_on_start',
        id: 'calc_start',
        x: 36,
        y: 24,
        inputs: {
          BODY: {
            block: {
              type: 'mcu_lcd_print',
              id: 'calc_boot_1',
              fields: { LINE: '1' },
              inputs: { TEXT: { shadow: txtBlk('May Tinh Bo Tui', 'calc_boot_t1') } },
              next: {
                block: {
                  type: 'mcu_lcd_print',
                  id: 'calc_boot_2',
                  fields: { LINE: '2' },
                  inputs: { TEXT: { shadow: txtBlk('VR1:A VR2:B VR3', 'calc_boot_t2') } },
                  next: {
                    block: {
                      type: 'mcu_digital_write',
                      id: 'calc_led_init',
                      fields: { PIN: 'd2', LEVEL: 'LOW' },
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
        id: 'calc_loop',
        x: 36,
        y: 196,
        inputs: {
          BODY: {
            block: {
              type: 'ard_var_decl',
              id: 'calc_var_a',
              fields: { QUAL: '', TYPE: 'int', NAME: 'a' },
              inputs: {
                VALUE: {
                  block: {
                    type: 'ard_map',
                    id: 'calc_map_a',
                    inputs: {
                      VAL: { block: { type: 'mcu_analog_read', id: 'calc_rd_a0', fields: { PIN: 'A0' } } },
                      FL: { shadow: numBlk(0, 'ma_fl') },
                      FH: { shadow: numBlk(1023, 'ma_fh') },
                      TL: { shadow: numBlk(0, 'ma_tl') },
                      TH: { shadow: numBlk(99, 'ma_th') },
                    },
                  },
                },
              },
              next: {
                block: {
                  type: 'ard_var_decl',
                  id: 'calc_var_b',
                  fields: { QUAL: '', TYPE: 'int', NAME: 'b' },
                  inputs: {
                    VALUE: {
                      block: {
                        type: 'ard_map',
                        id: 'calc_map_b',
                        inputs: {
                          VAL: { block: { type: 'mcu_analog_read', id: 'calc_rd_a1', fields: { PIN: 'A1' } } },
                          FL: { shadow: numBlk(0, 'mb_fl') },
                          FH: { shadow: numBlk(1023, 'mb_fh') },
                          TL: { shadow: numBlk(0, 'mb_tl') },
                          TH: { shadow: numBlk(99, 'mb_th') },
                        },
                      },
                    },
                  },
                  next: {
                    block: {
                      type: 'ard_var_decl',
                      id: 'calc_var_op',
                      fields: { QUAL: '', TYPE: 'int', NAME: 'op' },
                      inputs: {
                        VALUE: {
                          block: {
                            type: 'ard_map',
                            id: 'calc_map_op',
                            inputs: {
                              VAL: { block: { type: 'mcu_analog_read', id: 'calc_rd_a2', fields: { PIN: 'A2' } } },
                              FL: { shadow: numBlk(0, 'mo_fl') },
                              FH: { shadow: numBlk(1023, 'mo_fh') },
                              TL: { shadow: numBlk(0, 'mo_tl') },
                              TH: { shadow: numBlk(4, 'mo_th') },
                            },
                          },
                        },
                      },
                      next: {
                        block: {
                          type: 'controls_if',
                          id: 'calc_if_add',
                          extraState: { hasElse: true },
                          inputs: {
                            IF0: {
                              block: {
                                type: 'logic_compare',
                                id: 'cmp_add',
                                fields: { OP: 'LT' },
                                inputs: {
                                  A: { block: varGet('op', 'g_op_1') },
                                  B: { shadow: numBlk(1, 'n_1') },
                                },
                              },
                            },
                            DO0: {
                              block: {
                                type: 'mcu_digital_write',
                                id: 'err_off_1',
                                fields: { PIN: 'd2', LEVEL: 'LOW' },
                                next: {
                                  block: {
                                    type: 'mcu_lcd_print',
                                    id: 'l1_add',
                                    fields: { LINE: '1' },
                                    inputs: {
                                      TEXT: {
                                        block: concat(
                                          concat(
                                            concat(txtBlk('TINH: ', 't_p1'), varGet('a', 'ga1'), 'c1'),
                                            txtBlk('+', 't_add'),
                                            'c2'
                                          ),
                                          varGet('b', 'gb1'),
                                          'c3'
                                        ),
                                      },
                                    },
                                    next: {
                                      block: {
                                        type: 'mcu_lcd_print',
                                        id: 'l2_add',
                                        fields: { LINE: '2' },
                                        inputs: {
                                          TEXT: {
                                            block: concat(
                                              txtBlk('= ', 'eq1'),
                                              {
                                                type: 'math_arithmetic',
                                                id: 'm_add',
                                                fields: { OP: 'ADD' },
                                                inputs: {
                                                  A: { block: varGet('a', 'ga1r') },
                                                  B: { block: varGet('b', 'gb1r') },
                                                },
                                              },
                                              'c4'
                                            ),
                                          },
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                            ELSE: {
                              block: {
                                type: 'controls_if',
                                id: 'calc_if_sub',
                                extraState: { hasElse: true },
                                inputs: {
                                  IF0: {
                                    block: {
                                      type: 'logic_compare',
                                      id: 'cmp_sub',
                                      fields: { OP: 'LT' },
                                      inputs: {
                                        A: { block: varGet('op', 'g_op_2') },
                                        B: { shadow: numBlk(2, 'n_2') },
                                      },
                                    },
                                  },
                                  DO0: {
                                    block: {
                                      type: 'mcu_digital_write',
                                      id: 'err_off_2',
                                      fields: { PIN: 'd2', LEVEL: 'LOW' },
                                      next: {
                                        block: {
                                          type: 'mcu_lcd_print',
                                          id: 'l1_sub',
                                          fields: { LINE: '1' },
                                          inputs: {
                                            TEXT: {
                                              block: concat(
                                                concat(
                                                  concat(txtBlk('TINH: ', 't_p2'), varGet('a', 'ga2'), 'c5'),
                                                  txtBlk('-', 't_sub'),
                                                  'c6'
                                                ),
                                                varGet('b', 'gb2'),
                                                'c7'
                                              ),
                                            },
                                          },
                                          next: {
                                            block: {
                                              type: 'mcu_lcd_print',
                                              id: 'l2_sub',
                                              fields: { LINE: '2' },
                                              inputs: {
                                                TEXT: {
                                                  block: concat(
                                                    txtBlk('= ', 'eq2'),
                                                    {
                                                      type: 'math_arithmetic',
                                                      id: 'm_sub',
                                                      fields: { OP: 'MINUS' },
                                                      inputs: {
                                                        A: { block: varGet('a', 'ga2r') },
                                                        B: { block: varGet('b', 'gb2r') },
                                                      },
                                                    },
                                                    'c8'
                                                  ),
                                                },
                                              },
                                            },
                                          },
                                        },
                                      },
                                    },
                                  },
                                  ELSE: {
                                    block: {
                                      type: 'controls_if',
                                      id: 'calc_if_mul',
                                      extraState: { hasElse: true },
                                      inputs: {
                                        IF0: {
                                          block: {
                                            type: 'logic_compare',
                                            id: 'cmp_mul',
                                            fields: { OP: 'LT' },
                                            inputs: {
                                              A: { block: varGet('op', 'g_op_3') },
                                              B: { shadow: numBlk(3, 'n_3') },
                                            },
                                          },
                                        },
                                        DO0: {
                                          block: {
                                            type: 'mcu_digital_write',
                                            id: 'err_off_3',
                                            fields: { PIN: 'd2', LEVEL: 'LOW' },
                                            next: {
                                              block: {
                                                type: 'mcu_lcd_print',
                                                id: 'l1_mul',
                                                fields: { LINE: '1' },
                                                inputs: {
                                                  TEXT: {
                                                    block: concat(
                                                      concat(
                                                        concat(txtBlk('TINH: ', 't_p3'), varGet('a', 'ga3'), 'c9'),
                                                        txtBlk('x', 't_mul'),
                                                        'c10'
                                                      ),
                                                      varGet('b', 'gb3'),
                                                      'c11'
                                                    ),
                                                  },
                                                },
                                                next: {
                                                  block: {
                                                    type: 'mcu_lcd_print',
                                                    id: 'l2_mul',
                                                    fields: { LINE: '2' },
                                                    inputs: {
                                                      TEXT: {
                                                        block: concat(
                                                          txtBlk('= ', 'eq3'),
                                                          {
                                                            type: 'math_arithmetic',
                                                            id: 'm_mul',
                                                            fields: { OP: 'MULTIPLY' },
                                                            inputs: {
                                                              A: { block: varGet('a', 'ga3r') },
                                                              B: { block: varGet('b', 'gb3r') },
                                                            },
                                                          },
                                                          'c12'
                                                        ),
                                                      },
                                                    },
                                                  },
                                                },
                                              },
                                            },
                                          },
                                        },
                                        ELSE: {
                                          block: {
                                            type: 'mcu_lcd_print',
                                            id: 'l1_div',
                                            fields: { LINE: '1' },
                                            inputs: {
                                              TEXT: {
                                                block: concat(
                                                  concat(
                                                    concat(txtBlk('TINH: ', 't_p4'), varGet('a', 'ga4'), 'c13'),
                                                    txtBlk('/', 't_div'),
                                                    'c14'
                                                  ),
                                                  varGet('b', 'gb4'),
                                                  'c15'
                                                ),
                                              },
                                            },
                                            next: {
                                              block: {
                                                type: 'controls_if',
                                                id: 'calc_if_div0',
                                                extraState: { hasElse: true },
                                                inputs: {
                                                  IF0: {
                                                    block: {
                                                      type: 'logic_compare',
                                                      id: 'cmp_div0',
                                                      fields: { OP: 'EQ' },
                                                      inputs: {
                                                        A: { block: varGet('b', 'gb_chk') },
                                                        B: { shadow: numBlk(0, 'n_0') },
                                                      },
                                                    },
                                                  },
                                                  DO0: {
                                                    block: {
                                                      type: 'mcu_digital_write',
                                                      id: 'err_on_div0',
                                                      fields: { PIN: 'd2', LEVEL: 'HIGH' },
                                                      next: {
                                                        block: {
                                                          type: 'mcu_lcd_print',
                                                          id: 'l2_div0',
                                                          fields: { LINE: '2' },
                                                          inputs: {
                                                            TEXT: { shadow: txtBlk('= Loi chia 0!', 't_err0') },
                                                          },
                                                        },
                                                      },
                                                    },
                                                  },
                                                  ELSE: {
                                                    block: {
                                                      type: 'mcu_digital_write',
                                                      id: 'err_off_div',
                                                      fields: { PIN: 'd2', LEVEL: 'LOW' },
                                                      next: {
                                                        block: {
                                                          type: 'mcu_lcd_print',
                                                          id: 'l2_div',
                                                          fields: { LINE: '2' },
                                                          inputs: {
                                                            TEXT: {
                                                              block: concat(
                                                                txtBlk('= ', 'eq4'),
                                                                {
                                                                  type: 'math_arithmetic',
                                                                  id: 'm_div',
                                                                  fields: { OP: 'DIVIDE' },
                                                                  inputs: {
                                                                    A: { block: varGet('a', 'ga4r') },
                                                                    B: { block: varGet('b', 'gb4r') },
                                                                  },
                                                                },
                                                                'c16'
                                                              ),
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
        },
      },
    ],
  },
};

export interface PresetDefinition {
  id: string;
  name: string;
  description: string;
  project: CircuitProject;
}

export const DEFAULT_PROJECT: CircuitProject = {
  project_name: 'mach_den_led_co_ban',
  version: '1.0',
  components: [
    {
      id: 'bat_1',
      type: 'battery_9v',
      x: 200,
      y: 300,
      rotation: 90,
      properties: { voltage: 9, label: 'Pin 9V' },
    },
    {
      id: 'sw_1',
      type: 'switch',
      x: 380,
      y: 180,
      rotation: 0,
      properties: { closed: true, label: 'Công tắc' },
    },
    {
      id: 'res_1',
      type: 'resistor',
      x: 580,
      y: 180,
      rotation: 0,
      properties: { resistance: 330, label: 'R1' },
    },
    {
      id: 'led_1',
      type: 'led',
      x: 780,
      y: 300,
      rotation: 90,
      properties: {
        color: 'red',
        forwardVoltage: 2.0,
        maxCurrent: 0.03,
        label: 'LED1',
      },
    },
  ],
  wires: [
    {
      id: 'wire_1',
      from: { componentId: 'bat_1', pin: 'pos' },
      to: { componentId: 'sw_1', pin: 'p1' },
      color: '#ef4444',
    },
    {
      id: 'wire_2',
      from: { componentId: 'sw_1', pin: 'p2' },
      to: { componentId: 'res_1', pin: 'p1' },
      color: '#ef4444',
    },
    {
      id: 'wire_3',
      from: { componentId: 'res_1', pin: 'p2' },
      to: { componentId: 'led_1', pin: 'anode' },
      color: '#f97316',
    },
    {
      id: 'wire_4',
      from: { componentId: 'led_1', pin: 'cathode' },
      to: { componentId: 'bat_1', pin: 'neg' },
      color: '#334155',
    },
  ],
  blocklyState: null,
};

export const CIRCUIT_PRESETS: PresetDefinition[] = [
  {
    id: 'basic_led',
    name: 'Mạch đèn LED cơ bản',
    description: 'Pin 9V, công tắc, điện trở hạn dòng 330Ω và đèn LED đỏ',
    project: DEFAULT_PROJECT,
  },
  {
    id: 'ldr_npn_auto_light',
    name: 'Mạch đèn tự động (LDR + Transistor NPN)',
    description: 'Kéo thanh sáng LDR về 0% (trời tối) đèn tự bật nhờ transistor NPN bão hòa',
    project: {
      project_name: 'mach_den_tu_dong_ldr_npn',
      version: '1.0',
      components: [
        {
          id: 'bat_1',
          type: 'battery_9v',
          x: 120,
          y: 260,
          rotation: 90,
          properties: { voltage: 9, label: 'Pin 9V' },
        },
        {
          id: 'rc_1',
          type: 'resistor',
          x: 340,
          y: 80,
          rotation: 0,
          properties: { resistance: 330, label: 'Rc 330Ω' },
        },
        {
          id: 'rb_1',
          type: 'resistor',
          x: 340,
          y: 240,
          rotation: 0,
          properties: { resistance: 10000, label: 'Rb 10kΩ' },
        },
        {
          id: 'ldr_1',
          type: 'ldr',
          x: 340,
          y: 380,
          rotation: 0,
          properties: { lightLevel: 15, label: 'LDR' },
        },
        {
          id: 'led_1',
          type: 'led',
          x: 560,
          y: 80,
          rotation: 90,
          properties: {
            color: 'yellow',
            forwardVoltage: 2.0,
            maxCurrent: 0.03,
            label: 'Đèn đường',
          },
        },
        {
          id: 'q_1',
          type: 'npn',
          x: 620,
          y: 360,
          rotation: 0,
          properties: { beta: 100, label: 'Q1 (NPN)' },
        },
      ],
      wires: [
        { id: 'w1', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'rb_1', pin: 'p1' }, color: '#ef4444' },
        { id: 'w2', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'rc_1', pin: 'p1' }, color: '#ef4444' },
        { id: 'w3', from: { componentId: 'rb_1', pin: 'p2' }, to: { componentId: 'ldr_1', pin: 'p2' }, color: '#f97316' },
        { id: 'w4', from: { componentId: 'rb_1', pin: 'p2' }, to: { componentId: 'q_1', pin: 'base' }, color: '#eab308' },
        { id: 'w5', from: { componentId: 'ldr_1', pin: 'p1' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
        { id: 'w6', from: { componentId: 'rc_1', pin: 'p2' }, to: { componentId: 'led_1', pin: 'anode' }, color: '#ef4444' },
        { id: 'w7', from: { componentId: 'led_1', pin: 'cathode' }, to: { componentId: 'q_1', pin: 'collector' }, color: '#0284c7' },
        { id: 'w8', from: { componentId: 'q_1', pin: 'emitter' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
      ],
      blocklyState: null,
    },
  },
  {
    id: 'mcu_blink_led',
    name: 'Mạch nhấp nháy LED (MCU + Codeblocks)',
    description: 'Bo mạch MCU Mini chạy khối lệnh Blockly chớp tắt đèn LED trên chân D2',
    project: {
      project_name: 'mach_nhap_nhay_led_mcu',
      version: '1.0',
      components: [
        {
          id: 'mcu_1',
          type: 'mcu',
          x: 340,
          y: 240,
          rotation: 0,
          properties: { label: 'MCU Mini', usbPowered: true },
        },
        {
          id: 'res_1',
          type: 'resistor',
          x: 560,
          y: 180,
          rotation: 0,
          properties: { resistance: 220, label: 'R1 220Ω' },
        },
        {
          id: 'led_1',
          type: 'led',
          x: 720,
          y: 240,
          rotation: 90,
          properties: {
            color: 'green',
            forwardVoltage: 2.0,
            maxCurrent: 0.03,
            label: 'LED D2',
          },
        },
        {
          id: 'pot_1',
          type: 'potentiometer',
          x: 120,
          y: 240,
          rotation: 270,
          properties: { resistance: 10000, position: 0.5, label: 'Cảm biến A0' },
        },
      ],
      wires: [
        { id: 'w1', from: { componentId: 'mcu_1', pin: 'd2' }, to: { componentId: 'res_1', pin: 'p1' }, color: '#10b981' },
        { id: 'w2', from: { componentId: 'res_1', pin: 'p2' }, to: { componentId: 'led_1', pin: 'anode' }, color: '#ef4444' },
        { id: 'w3', from: { componentId: 'led_1', pin: 'cathode' }, to: { componentId: 'mcu_1', pin: 'gnd' }, color: '#334155' },
        { id: 'w4', from: { componentId: 'mcu_1', pin: 'v5' }, to: { componentId: 'pot_1', pin: 'p1' }, color: '#ef4444' },
        { id: 'w5', from: { componentId: 'pot_1', pin: 'p2' }, to: { componentId: 'mcu_1', pin: 'gnd' }, color: '#334155' },
        { id: 'w6', from: { componentId: 'pot_1', pin: 'wiper' }, to: { componentId: 'mcu_1', pin: 'a0' }, color: '#0284c7' },
      ],
      blocklyState: DEFAULT_BLINK_BLOCKLY_STATE,
    },
  },
  {
    id: 'dimmer_pot',
    name: 'Điều chỉnh độ sáng LED (Biến trở)',
    description: 'Dùng biến trở 1kΩ kết hợp đồng hồ đo điện áp để thay đổi độ sáng LED',
    project: {
      project_name: 'mach_chiet_ap_led',
      version: '1.0',
      components: [
        {
          id: 'pwr_1',
          type: 'battery_aa',
          x: 460,
          y: 440,
          rotation: 180,
          properties: { voltage: 9, label: 'Nguồn 9V' },
        },
        {
          id: 'pot_1',
          type: 'potentiometer',
          x: 280,
          y: 220,
          rotation: 0,
          properties: { resistance: 1000, position: 0.35, label: 'VR1' },
        },
        {
          id: 'res_1',
          type: 'resistor',
          x: 500,
          y: 180,
          rotation: 0,
          properties: { resistance: 220, label: 'R1' },
        },
        {
          id: 'led_1',
          type: 'led',
          x: 700,
          y: 280,
          rotation: 90,
          properties: {
            color: 'green',
            forwardVoltage: 2.2,
            maxCurrent: 0.03,
            label: 'LED Xanh',
          },
        },
        {
          id: 'mm_1',
          type: 'multimeter',
          x: 460,
          y: 300,
          rotation: 0,
          properties: { mode: 'voltage', label: 'Vôn kế' },
        },
      ],
      wires: [
        { id: 'w1', from: { componentId: 'pwr_1', pin: 'pos' }, to: { componentId: 'pot_1', pin: 'p1' }, color: '#ef4444' },
        { id: 'w2', from: { componentId: 'pot_1', pin: 'wiper' }, to: { componentId: 'res_1', pin: 'p1' }, color: '#f97316' },
        { id: 'w3', from: { componentId: 'res_1', pin: 'p2' }, to: { componentId: 'led_1', pin: 'anode' }, color: '#ef4444' },
        { id: 'w4', from: { componentId: 'led_1', pin: 'cathode' }, to: { componentId: 'pwr_1', pin: 'neg' }, color: '#334155' },
        { id: 'w5', from: { componentId: 'mm_1', pin: 'pos' }, to: { componentId: 'led_1', pin: 'anode' }, color: '#0284c7' },
        { id: 'w6', from: { componentId: 'mm_1', pin: 'neg' }, to: { componentId: 'pwr_1', pin: 'neg' }, color: '#334155' },
      ],
      blocklyState: null,
    },
  },
  {
    id: 'parallel_leds',
    name: 'Hai đèn LED mắc song song',
    description: 'So sánh dòng điện và ngưỡng áp giữa LED Đỏ (2.0V) và LED Xanh dương (3.0V)',
    project: {
      project_name: 'mach_led_song_song',
      version: '1.0',
      components: [
        {
          id: 'bat_1',
          type: 'battery_9v',
          x: 180,
          y: 300,
          rotation: 90,
          properties: { voltage: 9, label: 'Pin 9V' },
        },
        {
          id: 'res_1',
          type: 'resistor',
          x: 420,
          y: 200,
          rotation: 0,
          properties: { resistance: 470, label: 'R1' },
        },
        {
          id: 'led_1',
          type: 'led',
          x: 620,
          y: 200,
          rotation: 90,
          properties: { color: 'red', forwardVoltage: 2.0, maxCurrent: 0.03, label: 'LED Đỏ' },
        },
        {
          id: 'res_2',
          type: 'resistor',
          x: 420,
          y: 360,
          rotation: 0,
          properties: { resistance: 330, label: 'R2' },
        },
        {
          id: 'led_2',
          type: 'led',
          x: 620,
          y: 360,
          rotation: 90,
          properties: { color: 'blue', forwardVoltage: 3.0, maxCurrent: 0.03, label: 'LED Xanh' },
        },
        {
          id: 'sw_1',
          type: 'switch',
          x: 280,
          y: 120,
          rotation: 0,
          properties: { closed: true, label: 'Công tắc tổng' },
        },
      ],
      wires: [
        { id: 'w1', from: { componentId: 'bat_1', pin: 'pos' }, to: { componentId: 'sw_1', pin: 'p1' }, color: '#ef4444' },
        { id: 'w2', from: { componentId: 'sw_1', pin: 'p2' }, to: { componentId: 'res_1', pin: 'p1' }, color: '#ef4444' },
        { id: 'w3', from: { componentId: 'sw_1', pin: 'p2' }, to: { componentId: 'res_2', pin: 'p1' }, color: '#f97316' },
        { id: 'w4', from: { componentId: 'res_1', pin: 'p2' }, to: { componentId: 'led_1', pin: 'anode' }, color: '#ef4444' },
        { id: 'w5', from: { componentId: 'res_2', pin: 'p2' }, to: { componentId: 'led_2', pin: 'anode' }, color: '#0284c7' },
        { id: 'w6', from: { componentId: 'led_1', pin: 'cathode' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
        { id: 'w7', from: { componentId: 'led_2', pin: 'cathode' }, to: { componentId: 'bat_1', pin: 'neg' }, color: '#334155' },
      ],
      blocklyState: null,
    },
  },
  {
    id: 'mcu_relay_ac_lamp',
    name: 'MCU (5V DC) đóng cắt Bóng đèn AC 220V qua Relay & CB',
    description: 'Cách ly hoàn toàn mạch điều khiển MCU 5V (kèm LCD 16x2) và mạch tải AC 220V qua Relay & CB 16A',
    project: {
      project_name: 'mach_mcu_relay_den_ac_220v',
      version: '1.0',
      components: [
        {
          id: 'lcd_1',
          type: 'lcd_16x2',
          x: 240,
          y: 80,
          rotation: 0,
          properties: { label: 'LCD 16x2' },
        },
        {
          id: 'mcu_1',
          type: 'mcu',
          x: 240,
          y: 280,
          rotation: 0,
          properties: { label: 'MCU Mini', usbPowered: true },
        },
        {
          id: 'ry_1',
          type: 'relay',
          x: 500,
          y: 260,
          rotation: 0,
          properties: { coilVoltage: 5, label: 'Relay 5V' },
        },
        {
          id: 'ac1_1',
          type: 'ac_source_1p',
          x: 680,
          y: 80,
          rotation: 0,
          properties: { voltage: 220, frequency: 50, label: 'AC 220V' },
        },
        {
          id: 'cb1_1',
          type: 'cb_1p',
          x: 840,
          y: 220,
          rotation: 0,
          properties: { closed: true, tripCurrent: 16, tripped: false, label: 'CB 16A' },
        },
        {
          id: 'lamp_1',
          type: 'ac_lamp',
          x: 720,
          y: 400,
          rotation: 0,
          properties: { ratedPower: 60, label: 'Đèn 220V' },
        },
      ],
      wires: [
        // DC 5V control side
        { id: 'w1', from: { componentId: 'mcu_1', pin: 'v5' }, to: { componentId: 'lcd_1', pin: 'vcc' }, color: '#ef4444' },
        { id: 'w2', from: { componentId: 'mcu_1', pin: 'gnd' }, to: { componentId: 'lcd_1', pin: 'gnd' }, color: '#334155' },
        { id: 'w3', from: { componentId: 'mcu_1', pin: 'd4' }, to: { componentId: 'lcd_1', pin: 'sda' }, color: '#0284c7' },
        { id: 'w4', from: { componentId: 'mcu_1', pin: 'd5' }, to: { componentId: 'lcd_1', pin: 'scl' }, color: '#10b981' },
        { id: 'w5', from: { componentId: 'mcu_1', pin: 'd2' }, to: { componentId: 'ry_1', pin: 'a1' }, color: '#f97316' },
        { id: 'w6', from: { componentId: 'mcu_1', pin: 'gnd' }, to: { componentId: 'ry_1', pin: 'a2' }, color: '#334155' },
        // AC 220V power side
        { id: 'w7', from: { componentId: 'ac1_1', pin: 'l' }, to: { componentId: 'cb1_1', pin: 'l_in' }, color: '#ef4444' },
        { id: 'w8', from: { componentId: 'ac1_1', pin: 'n' }, to: { componentId: 'cb1_1', pin: 'n_in' }, color: '#334155' },
        { id: 'w9', from: { componentId: 'cb1_1', pin: 'l_out' }, to: { componentId: 'ry_1', pin: 'com' }, color: '#ef4444' },
        { id: 'w10', from: { componentId: 'ry_1', pin: 'no' }, to: { componentId: 'lamp_1', pin: 'p1' }, color: '#f97316' },
        { id: 'w11', from: { componentId: 'cb1_1', pin: 'n_out' }, to: { componentId: 'lamp_1', pin: 'p2' }, color: '#334155' },
      ],
      blocklyState: {
        blocks: {
          languageVersion: 0,
          blocks: [
            {
              type: 'mcu_on_start',
              id: 's_ry',
              x: 36,
              y: 24,
              inputs: {
                BODY: {
                  block: {
                    type: 'mcu_lcd_print',
                    id: 'lcd_init1',
                    fields: { LINE: '1' },
                    inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: 'Mach Ky AC 220V' } } } },
                  },
                },
              },
            },
            {
              type: 'mcu_forever',
              id: 'f_ry',
              x: 36,
              y: 140,
              inputs: {
                BODY: {
                  block: {
                    type: 'mcu_digital_write',
                    id: 'ry_on',
                    fields: { PIN: 'd2', LEVEL: 'HIGH' },
                    next: {
                      block: {
                        type: 'mcu_lcd_print',
                        id: 'lcd_on',
                        fields: { LINE: '2' },
                        inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: 'Den AC: BAT' } } } },
                        next: {
                          block: {
                            type: 'mcu_wait',
                            id: 'w_on',
                            inputs: { SECONDS: { shadow: { type: 'math_number', fields: { NUM: 2.2 } } } },
                            next: {
                              block: {
                                type: 'mcu_digital_write',
                                id: 'ry_off',
                                fields: { PIN: 'd2', LEVEL: 'LOW' },
                                next: {
                                  block: {
                                    type: 'mcu_lcd_print',
                                    id: 'lcd_off',
                                    fields: { LINE: '2' },
                                    inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: 'Den AC: TAT' } } } },
                                    next: {
                                      block: {
                                        type: 'mcu_wait',
                                        id: 'w_off',
                                        inputs: { SECONDS: { shadow: { type: 'math_number', fields: { NUM: 1.2 } } } },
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
            },
          ],
        },
      },
    },
  },
  {
    id: 'contactor_motor_3p',
    name: 'Khởi động từ (Contactor) điều khiển Động cơ 3 pha 380V',
    description: 'Dùng nguồn điều khiển 24V DC qua công tắc kích cuộn hút KM1 đóng cắt đồng thời 3 pha qua CB 3P cho động cơ 380V',
    project: {
      project_name: 'mach_contactor_dong_co_3_pha',
      version: '1.0',
      components: [
        // 24V DC control side
        {
          id: 'pwr_1',
          type: 'battery_aa',
          x: 180,
          y: 340,
          rotation: 270,
          properties: { voltage: 24, label: 'Nguồn 24V DC' },
        },
        {
          id: 'sw_1',
          type: 'switch',
          x: 340,
          y: 280,
          rotation: 0,
          properties: { closed: true, label: 'Nút chạy KM1' },
        },
        // 3-phase 380V AC power side
        {
          id: 'ac3_1',
          type: 'ac_source_3p',
          x: 360,
          y: 100,
          rotation: 0,
          properties: { voltage: 380, frequency: 50, label: '3P 380V' },
        },
        {
          id: 'cb3_1',
          type: 'cb_3p',
          x: 600,
          y: 140,
          rotation: 0,
          properties: { closed: true, tripCurrent: 25, tripped: false, label: 'CB 3P' },
        },
        {
          id: 'km_1',
          type: 'contactor',
          x: 600,
          y: 340,
          rotation: 0,
          properties: { coilVoltage: 24, label: 'KM1' },
        },
        {
          id: 'm3p_1',
          type: 'motor_3p',
          x: 600,
          y: 520,
          rotation: 0,
          properties: { ratedPower: 1500, label: 'Motor 3P' },
        },
      ],
      wires: [
        // DC 24V control loop
        { id: 'w1', from: { componentId: 'pwr_1', pin: 'pos' }, to: { componentId: 'sw_1', pin: 'p1' }, color: '#ef4444' },
        { id: 'w2', from: { componentId: 'sw_1', pin: 'p2' }, to: { componentId: 'km_1', pin: 'a1' }, color: '#f97316' },
        { id: 'w3', from: { componentId: 'km_1', pin: 'a2' }, to: { componentId: 'pwr_1', pin: 'neg' }, color: '#334155' },
        // 3-phase AC supply -> CB 3P
        { id: 'w4', from: { componentId: 'ac3_1', pin: 'l1' }, to: { componentId: 'cb3_1', pin: 'l1_in' }, color: '#ef4444' },
        { id: 'w5', from: { componentId: 'ac3_1', pin: 'l2' }, to: { componentId: 'cb3_1', pin: 'l2_in' }, color: '#eab308' },
        { id: 'w6', from: { componentId: 'ac3_1', pin: 'l3' }, to: { componentId: 'cb3_1', pin: 'l3_in' }, color: '#0284c7' },
        // CB 3P -> Contactor KM1
        { id: 'w7', from: { componentId: 'cb3_1', pin: 'l1_out' }, to: { componentId: 'km_1', pin: 'l1_in' }, color: '#ef4444' },
        { id: 'w8', from: { componentId: 'cb3_1', pin: 'l2_out' }, to: { componentId: 'km_1', pin: 'l2_in' }, color: '#eab308' },
        { id: 'w9', from: { componentId: 'cb3_1', pin: 'l3_out' }, to: { componentId: 'km_1', pin: 'l3_in' }, color: '#0284c7' },
        // Contactor KM1 -> Motor 3P
        { id: 'w10', from: { componentId: 'km_1', pin: 'l1_out' }, to: { componentId: 'm3p_1', pin: 'u' }, color: '#ef4444' },
        { id: 'w11', from: { componentId: 'km_1', pin: 'l2_out' }, to: { componentId: 'm3p_1', pin: 'v' }, color: '#eab308' },
        { id: 'w12', from: { componentId: 'km_1', pin: 'l3_out' }, to: { componentId: 'm3p_1', pin: 'w' }, color: '#0284c7' },
      ],
      blocklyState: null,
    },
  },
  {
    id: 'optical_coupling_lamp_ldr',
    name: 'Cặp quang không dây (LED → LDR + Còi báo)',
    description: 'Hai mạch tách biệt hoàn toàn: bật đèn LED bên trái sẽ chiếu sáng sang quang trở LDR bên phải, kích NPN bật đèn và còi báo',
    project: {
      project_name: 'mach_cap_quang_led_ldr',
      version: '1.0',
      components: [
        // Left optical emitter circuit
        {
          id: 'bat_tx',
          type: 'battery_9v',
          x: 100,
          y: 280,
          rotation: 90,
          properties: { voltage: 9, label: 'Pin phát 9V' },
        },
        {
          id: 'sw_tx',
          type: 'switch',
          x: 200,
          y: 120,
          rotation: 0,
          properties: { closed: true, label: 'Bật đèn chiếu' },
        },
        {
          id: 'res_tx',
          type: 'resistor',
          x: 340,
          y: 140,
          rotation: 90,
          properties: { resistance: 330, label: 'R1 330Ω' },
        },
        {
          id: 'led_tx',
          type: 'led',
          x: 340,
          y: 320,
          rotation: 90,
          properties: { color: 'yellow', forwardVoltage: 2.0, maxCurrent: 0.03, label: 'Đèn chiếu' },
        },
        // Right optical receiver circuit (zero wires to left side!)
        {
          id: 'ldr_rx',
          type: 'ldr',
          x: 520,
          y: 320,
          rotation: 90,
          properties: { lightLevel: 0, opticalCoupling: true, label: 'LDR nhận' },
        },
        {
          id: 'rpd_rx',
          type: 'resistor',
          x: 640,
          y: 480,
          rotation: 0,
          properties: { resistance: 2200, label: 'R2 2.2kΩ' },
        },
        {
          id: 'q_rx',
          type: 'npn',
          x: 780,
          y: 320,
          rotation: 0,
          properties: { beta: 100, label: 'Q1 (NPN)' },
        },
        {
          id: 'res_rx',
          type: 'resistor',
          x: 800,
          y: 120,
          rotation: 0,
          properties: { resistance: 330, label: 'R3 330Ω' },
        },
        {
          id: 'led_rx',
          type: 'led',
          x: 940,
          y: 200,
          rotation: 90,
          properties: { color: 'green', forwardVoltage: 2.0, maxCurrent: 0.03, label: 'LED báo' },
        },
        {
          id: 'bz_rx',
          type: 'buzzer',
          x: 1000,
          y: 360,
          rotation: 0,
          properties: { frequencyHz: 1100, label: 'Còi báo' },
        },
        {
          id: 'bat_rx',
          type: 'battery_9v',
          x: 620,
          y: 120,
          rotation: 0,
          properties: { voltage: 9, label: 'Pin nhận 9V' },
        },
      ],
      wires: [
        // Left emitter loop
        { id: 'wl1', from: { componentId: 'bat_tx', pin: 'pos' }, to: { componentId: 'sw_tx', pin: 'p1' }, color: '#ef4444' },
        { id: 'wl2', from: { componentId: 'sw_tx', pin: 'p2' }, to: { componentId: 'res_tx', pin: 'p1' }, color: '#ef4444' },
        { id: 'wl3', from: { componentId: 'res_tx', pin: 'p2' }, to: { componentId: 'led_tx', pin: 'anode' }, color: '#f97316' },
        { id: 'wl4', from: { componentId: 'led_tx', pin: 'cathode' }, to: { componentId: 'bat_tx', pin: 'neg' }, color: '#334155' },
        // Right receiver loop (completely isolated electrically)
        { id: 'wr1', from: { componentId: 'bat_rx', pin: 'pos' }, to: { componentId: 'ldr_rx', pin: 'p1' }, color: '#ef4444' },
        { id: 'wr2', from: { componentId: 'ldr_rx', pin: 'p2' }, to: { componentId: 'q_rx', pin: 'base' }, color: '#eab308' },
        { id: 'wr3', from: { componentId: 'ldr_rx', pin: 'p2' }, to: { componentId: 'rpd_rx', pin: 'p1' }, color: '#eab308' },
        { id: 'wr4', from: { componentId: 'rpd_rx', pin: 'p2' }, to: { componentId: 'bat_rx', pin: 'neg' }, color: '#334155' },
        { id: 'wr5', from: { componentId: 'q_rx', pin: 'emitter' }, to: { componentId: 'bat_rx', pin: 'neg' }, color: '#334155' },
        { id: 'wr6', from: { componentId: 'bat_rx', pin: 'pos' }, to: { componentId: 'res_rx', pin: 'p1' }, color: '#ef4444' },
        { id: 'wr7', from: { componentId: 'res_rx', pin: 'p2' }, to: { componentId: 'led_rx', pin: 'anode' }, color: '#10b981' },
        { id: 'wr8', from: { componentId: 'led_rx', pin: 'cathode' }, to: { componentId: 'q_rx', pin: 'collector' }, color: '#0284c7' },
        { id: 'wr9', from: { componentId: 'bat_rx', pin: 'pos' }, to: { componentId: 'bz_rx', pin: 'pos' }, color: '#f97316' },
        { id: 'wr10', from: { componentId: 'bz_rx', pin: 'neg' }, to: { componentId: 'q_rx', pin: 'collector' }, color: '#0284c7' },
      ],
      blocklyState: null,
    },
  },
  {
    id: 'rf_wireless_remote',
    name: 'Điều khiển không dây RF 433MHz (TX → RX → Motor DC)',
    description: 'Mạch phát RF bên trái truyền sóng CH1 không dây sang bộ thu giải mã bên phải để quay động cơ DC',
    project: {
      project_name: 'mach_dieu_khien_rf_motor_dc',
      version: '1.0',
      components: [
        // Left RF transmitter circuit
        {
          id: 'bat_tx',
          type: 'battery_aa',
          x: 100,
          y: 260,
          rotation: 270,
          properties: { voltage: 5, label: 'Nguồn TX 5V' },
        },
        {
          id: 'sw_tx',
          type: 'switch',
          x: 240,
          y: 160,
          rotation: 0,
          properties: { closed: true, label: 'Nút phát RF' },
        },
        {
          id: 'tx_1',
          type: 'rf_tx',
          x: 380,
          y: 260,
          rotation: 0,
          properties: {
            channel: 1,
            signalProtocol: 'rf',
            dataCode: 5,
            wirelessRange: 640,
            label: 'TX CH1',
          },
        },
        // Right RF receiver circuit (zero wires to left side!)
        {
          id: 'rx_1',
          type: 'rf_rx',
          x: 720,
          y: 260,
          rotation: 0,
          properties: { channel: 1, signalProtocol: 'rf', label: 'RX CH1' },
        },
        {
          id: 'bat_rx',
          type: 'battery_aa',
          x: 600,
          y: 420,
          rotation: 180,
          properties: { voltage: 5, label: 'Nguồn RX 5V' },
        },
        {
          id: 'mdc_1',
          type: 'motor_dc',
          x: 900,
          y: 260,
          rotation: 0,
          properties: { voltage: 5, label: 'Quạt DC' },
        },
      ],
      wires: [
        // Left transmitter loop
        { id: 'wt1', from: { componentId: 'bat_tx', pin: 'pos' }, to: { componentId: 'tx_1', pin: 'vcc' }, color: '#ef4444' },
        { id: 'wt2', from: { componentId: 'bat_tx', pin: 'pos' }, to: { componentId: 'sw_tx', pin: 'p1' }, color: '#ef4444' },
        { id: 'wt3', from: { componentId: 'sw_tx', pin: 'p2' }, to: { componentId: 'tx_1', pin: 'data' }, color: '#f97316' },
        { id: 'wt4', from: { componentId: 'bat_tx', pin: 'neg' }, to: { componentId: 'tx_1', pin: 'gnd' }, color: '#334155' },
        // Right receiver loop
        { id: 'wr1', from: { componentId: 'bat_rx', pin: 'pos' }, to: { componentId: 'rx_1', pin: 'vcc' }, color: '#ef4444' },
        { id: 'wr2', from: { componentId: 'bat_rx', pin: 'neg' }, to: { componentId: 'rx_1', pin: 'gnd' }, color: '#334155' },
        { id: 'wr3', from: { componentId: 'rx_1', pin: 'out' }, to: { componentId: 'mdc_1', pin: 'pos' }, color: '#10b981' },
        { id: 'wr4', from: { componentId: 'mdc_1', pin: 'neg' }, to: { componentId: 'bat_rx', pin: 'neg' }, color: '#334155' },
      ],
      blocklyState: null,
    },
  },
  {
    id: 'plc_hydraulic_mech_combo',
    name: 'Tổng hợp PLC + Bể ngầm, Bơm nước & Van péc',
    description: 'Mạch điện bơm 220V hút từ bể nước ngầm (IN → OUT) cấp bồn 1000L qua ống HDPE/PVC tới van điện từ 24V & péc tưới kèm tiếp địa PE và chương trình PLC TON',
    project: {
      project_name: 'mach_plc_bom_nuoc_be_ngam',
      version: '1.0',
      components: [
        // Nguồn & động lực bơm 1 pha
        {
          id: 'ac1_1',
          type: 'ac_source_1p',
          x: 120,
          y: 180,
          rotation: 0,
          properties: { voltage: 220, frequency: 50, label: 'AC 220V' },
        },
        {
          id: 'cb1_1',
          type: 'cb_1p',
          x: 340,
          y: 180,
          rotation: 0,
          properties: { closed: true, tripCurrent: 16, tripped: false, label: 'CB 16A' },
        },
        {
          id: 'm1p_pump',
          type: 'motor_1p',
          x: 340,
          y: 340,
          rotation: 0,
          properties: {
            ratedPower: 750,
            motorHead: 'pump',
            label: 'Bơm M1 (%QX0.0)',
          },
        },
        // Thủy lực: bồn chứa, nguồn 24V, công tắc điều khiển van, van điện từ, péc tưới
        {
          id: 'tk_1',
          type: 'water_tank',
          x: 620,
          y: 220,
          rotation: 0,
          properties: {
            tankVolumeLiters: 1000,
            tankElevationM: 4,
            waterLevelPct: 75,
            label: 'Bồn 1000L',
          },
        },
        {
          id: 'psu_24',
          type: 'power_supply',
          x: 840,
          y: 60,
          rotation: 0,
          properties: { voltage: 24, label: 'Nguồn PLC 24V' },
        },
        {
          id: 'sw_vlv',
          type: 'switch',
          x: 740,
          y: 140,
          rotation: 0,
          properties: { closed: true, label: 'Van (%QX0.1)' },
        },
        {
          id: 'sv_1',
          type: 'solenoid_valve',
          x: 860,
          y: 240,
          rotation: 0,
          properties: {
            coilVoltage: 24,
            valveOrificeMm: 18,
            maxPressureBar: 10,
            label: 'Van ĐT 24V',
          },
        },
        {
          id: 'pr_1',
          type: 'sprinkler_valve',
          x: 1060,
          y: 236,
          rotation: 0,
          properties: {
            valveOpenPct: 100,
            nozzleOrificeMm: 3,
            nozzleCount: 4,
            maxPressureBar: 6,
            label: 'Péc tưới x4',
          },
        },
        // Bể nước ngầm cấp vào cổng hút IN của máy bơm M1
        {
          id: 'tk_sump',
          type: 'underground_tank',
          x: 520,
          y: 500,
          rotation: 0,
          properties: {
            infiniteSource: true,
            tankVolumeLiters: 2000,
            tankElevationM: -1.5,
            waterLevelPct: 100,
            label: 'Bể ngầm ∞',
          },
        },
        // An toàn tiếp địa & bộ điều khiển PLC trung tâm
        {
          id: 'pe_1',
          type: 'ground_pe',
          x: 120,
          y: 360,
          rotation: 0,
          properties: {
            groundType: 'pe',
            groundResistanceOhm: 4,
            label: 'PE ≤4Ω',
          },
        },
        {
          id: 'plc_1',
          type: 'plc_unit',
          x: 1020,
          y: 480,
          rotation: 0,
          properties: {
            plcRunning: true,
            label: 'PLC TuoiTuDong',
          },
        },
      ],
      wires: [
        // Mạch điện AC 220V cấp bơm
        { id: 'we1', from: { componentId: 'ac1_1', pin: 'l' }, to: { componentId: 'cb1_1', pin: 'l_in' }, color: '#ef4444' },
        { id: 'we2', from: { componentId: 'ac1_1', pin: 'n' }, to: { componentId: 'cb1_1', pin: 'n_in' }, color: '#334155' },
        { id: 'we3', from: { componentId: 'cb1_1', pin: 'l_out' }, to: { componentId: 'm1p_pump', pin: 'l' }, color: '#ef4444' },
        { id: 'we4', from: { componentId: 'cb1_1', pin: 'n_out' }, to: { componentId: 'm1p_pump', pin: 'n' }, color: '#334155' },
        // Mạch điều khiển 24V DC mở van điện từ
        { id: 'wc1', from: { componentId: 'psu_24', pin: 'pos' }, to: { componentId: 'sw_vlv', pin: 'p1' }, color: '#f97316' },
        { id: 'wc2', from: { componentId: 'sw_vlv', pin: 'p2' }, to: { componentId: 'sv_1', pin: 'a1' }, color: '#f97316' },
        { id: 'wc3', from: { componentId: 'psu_24', pin: 'neg' }, to: { componentId: 'sv_1', pin: 'a2' }, color: '#334155' },
        // Đường ống nước (cách ly hoàn toàn với điện)
        {
          id: 'wp_suction',
          kind: 'pipe',
          pipeMaterial: 'hdpe',
          pipeDiameterMm: 32,
          pipeWallMm: 3.0,
          from: { componentId: 'tk_sump', pin: 'out' },
          to: { componentId: 'm1p_pump', pin: 'p_in' },
          waypoints: [
            { x: 584, y: 580 },
            { x: 388, y: 580 },
          ],
          color: '#0369a1',
        },
        {
          id: 'wp1',
          kind: 'pipe',
          pipeMaterial: 'hdpe',
          pipeDiameterMm: 32,
          pipeWallMm: 2.0,
          from: { componentId: 'm1p_pump', pin: 'p_out' },
          to: { componentId: 'tk_1', pin: 'in' },
          color: '#0284c7',
        },
        {
          id: 'wp2',
          kind: 'pipe',
          pipeMaterial: 'pvc',
          pipeDiameterMm: 25,
          pipeWallMm: 2.3,
          from: { componentId: 'tk_1', pin: 'out' },
          to: { componentId: 'sv_1', pin: 'in' },
          color: '#0ea5e9',
        },
        {
          id: 'wp3',
          kind: 'pipe',
          pipeMaterial: 'pvc',
          pipeDiameterMm: 25,
          pipeWallMm: 2.3,
          from: { componentId: 'sv_1', pin: 'out' },
          to: { componentId: 'pr_1', pin: 'in' },
          color: '#06b6d4',
        },
      ],
      blocklyState: null,
      plcBlocklyState: PLC_AUTO_PUMP_VALVE_STATE,
    },
  },
  {
    id: 'mcu_pocket_calculator_lcd',
    name: 'MCU Máy tính bỏ túi (LCD 16x2 + Cộng/Trừ/Nhân/Chia)',
    description: 'Dùng Arduino Uno R3, LCD 16x2 và 3 biến trở VR1 (Số A), VR2 (Số B), VR3 (Phép + − × ÷); tự báo LED đỏ nếu chia cho 0',
    project: {
      project_name: 'mach_mcu_may_tinh_bo_tui_lcd',
      version: '1.0',
      components: [
        {
          id: 'vr_a',
          type: 'potentiometer',
          x: 160,
          y: 120,
          rotation: 270,
          properties: { resistance: 10000, position: 0.42, label: 'Số A (0–99)' },
        },
        {
          id: 'vr_b',
          type: 'potentiometer',
          x: 160,
          y: 280,
          rotation: 270,
          properties: { resistance: 10000, position: 0.18, label: 'Số B (0–99)' },
        },
        {
          id: 'vr_op',
          type: 'potentiometer',
          x: 160,
          y: 440,
          rotation: 270,
          properties: { resistance: 10000, position: 0.1, label: 'Phép + - × ÷' },
        },
        {
          id: 'uno_1',
          type: 'arduino_uno',
          x: 460,
          y: 280,
          rotation: 0,
          properties: { label: 'Uno R3', usbPowered: true },
        },
        {
          id: 'lcd_1',
          type: 'lcd_16x2',
          x: 820,
          y: 180,
          rotation: 0,
          properties: { label: 'LCD 16x2' },
        },
        {
          id: 'res_err',
          type: 'resistor',
          x: 700,
          y: 380,
          rotation: 0,
          properties: { resistance: 330, label: 'R1 330Ω' },
        },
        {
          id: 'led_err',
          type: 'led',
          x: 860,
          y: 380,
          rotation: 90,
          properties: { color: 'red', forwardVoltage: 2.0, maxCurrent: 0.03, label: 'Lỗi ÷0' },
        },
      ],
      wires: [
        // Cấp nguồn 5V / GND cho 3 biến trở (p1 = GND, p2 = 5V để xoay phải tăng giá trị)
        { id: 'wa1', from: { componentId: 'uno_1', pin: 'gnd' }, to: { componentId: 'vr_a', pin: 'p1' }, color: '#334155' },
        { id: 'wa2', from: { componentId: 'uno_1', pin: 'v5' }, to: { componentId: 'vr_a', pin: 'p2' }, color: '#ef4444' },
        { id: 'wa3', from: { componentId: 'vr_a', pin: 'wiper' }, to: { componentId: 'uno_1', pin: 'a0' }, color: '#f97316' },

        { id: 'wb1', from: { componentId: 'uno_1', pin: 'gnd' }, to: { componentId: 'vr_b', pin: 'p1' }, color: '#334155' },
        { id: 'wb2', from: { componentId: 'uno_1', pin: 'v5' }, to: { componentId: 'vr_b', pin: 'p2' }, color: '#ef4444' },
        { id: 'wb3', from: { componentId: 'vr_b', pin: 'wiper' }, to: { componentId: 'uno_1', pin: 'a1' }, color: '#eab308' },

        { id: 'wo1', from: { componentId: 'uno_1', pin: 'gnd' }, to: { componentId: 'vr_op', pin: 'p1' }, color: '#334155' },
        { id: 'wo2', from: { componentId: 'uno_1', pin: 'v5' }, to: { componentId: 'vr_op', pin: 'p2' }, color: '#ef4444' },
        { id: 'wo3', from: { componentId: 'vr_op', pin: 'wiper' }, to: { componentId: 'uno_1', pin: 'a2' }, color: '#10b981' },

        // LCD 16x2 I2C (đi dây vòng dưới thân LCD cho gọn mắt)
        { id: 'wl1', from: { componentId: 'uno_1', pin: 'v5' }, to: { componentId: 'lcd_1', pin: 'vcc' }, color: '#ef4444' },
        { id: 'wl2', from: { componentId: 'uno_1', pin: 'gnd' }, to: { componentId: 'lcd_1', pin: 'gnd' }, color: '#334155' },
        {
          id: 'wl3',
          from: { componentId: 'uno_1', pin: 'd4' },
          to: { componentId: 'lcd_1', pin: 'sda' },
          color: '#0284c7',
          waypoints: [
            { x: 640, y: 260 },
            { x: 960, y: 260 },
            { x: 960, y: 160 },
          ],
        },
        {
          id: 'wl4',
          from: { componentId: 'uno_1', pin: 'd5' },
          to: { componentId: 'lcd_1', pin: 'scl' },
          color: '#10b981',
          waypoints: [
            { x: 640, y: 280 },
            { x: 980, y: 280 },
            { x: 980, y: 200 },
          ],
        },

        // Đèn LED đỏ báo lỗi chia cho 0 (chân D2)
        { id: 'we1', from: { componentId: 'uno_1', pin: 'd2' }, to: { componentId: 'res_err', pin: 'p1' }, color: '#f97316' },
        { id: 'we2', from: { componentId: 'res_err', pin: 'p2' }, to: { componentId: 'led_err', pin: 'anode' }, color: '#ef4444' },
        { id: 'we3', from: { componentId: 'led_err', pin: 'cathode' }, to: { componentId: 'uno_1', pin: 'gnd' }, color: '#334155' },
      ],
      blocklyState: MCU_CALCULATOR_BLOCKLY_STATE,
    },
  },
  {
    id: 'ac_pump_float_switch_auto',
    name: 'Tự động bơm AC 220V + Phao điện chống tràn',
    description: 'Bơm hút từ bể ngầm ∞ lên bồn cao 1000L; phao điện FS1 tự bật bơm khi ≤ 30%, ngắt khi ≥ 90% và tự cấp lại khi péc xả cạn',
    project: {
      project_name: 'mach_ac_220v_phao_dien_tu_dong_bom',
      version: '1.0',
      components: [
        {
          id: 'ac_1',
          type: 'ac_source_1p',
          x: 120,
          y: 300,
          rotation: 0,
          properties: { voltage: 220, frequency: 50, label: 'AC 220V' },
        },
        {
          id: 'pe_1',
          type: 'ground_pe',
          x: 120,
          y: 440,
          rotation: 0,
          properties: { groundType: 'pe', groundResistanceOhm: 4, label: 'PE ≤4Ω' },
        },
        {
          id: 'cb_1',
          type: 'cb_1p',
          x: 290,
          y: 220,
          rotation: 0,
          properties: { closed: true, tripCurrent: 16, tripped: false, label: 'CB 16A' },
        },
        {
          id: 'fs_1',
          type: 'float_switch',
          x: 420,
          y: 220,
          rotation: 0,
          properties: {
            floatMode: 'fill',
            targetTankId: 'tk_high',
            floatLowPct: 30,
            floatHighPct: 90,
            label: 'FS1 Chống tràn',
          },
        },
        {
          id: 'm_pump',
          type: 'motor_1p',
          x: 560,
          y: 340,
          rotation: 0,
          properties: {
            ratedPower: 750,
            ratedVoltage: 220,
            poles: 2,
            motorHead: 'pump',
            label: 'Bơm M1 750W',
          },
        },
        {
          id: 'tk_sump',
          type: 'underground_tank',
          x: 420,
          y: 540,
          rotation: 0,
          properties: {
            infiniteSource: true,
            tankVolumeLiters: 2000,
            tankElevationM: -1.5,
            waterLevelPct: 100,
            label: 'Bể ngầm ∞',
          },
        },
        {
          id: 'tk_high',
          type: 'water_tank',
          x: 800,
          y: 260,
          rotation: 0,
          properties: {
            tankVolumeLiters: 1000,
            tankElevationM: 5,
            waterLevelPct: 25,
            label: 'Bồn cao 1000L',
          },
        },
        {
          id: 'nz_1',
          type: 'sprinkler_valve',
          x: 1000,
          y: 280,
          rotation: 0,
          properties: {
            valveOpenPct: 45,
            nozzleOrificeMm: 2.5,
            nozzleCount: 1,
            maxPressureBar: 6,
            label: 'Péc xả',
          },
        },
      ],
      wires: [
        // Cấp nguồn AC 220V qua CB 16A
        {
          id: 'w_l1',
          from: { componentId: 'ac_1', pin: 'l' },
          to: { componentId: 'cb_1', pin: 'l_in' },
          waypoints: [
            { x: 216, y: 280 },
            { x: 216, y: 160 },
          ],
          color: '#ef4444',
        },
        {
          id: 'w_n1',
          from: { componentId: 'ac_1', pin: 'n' },
          to: { componentId: 'cb_1', pin: 'n_in' },
          waypoints: [
            { x: 234, y: 320 },
            { x: 234, y: 120 },
            { x: 310, y: 120 },
          ],
          color: '#334155',
        },
        // Pha nóng đi qua tiếp điểm COM -> NO của phao điện chống tràn FS1
        {
          id: 'w_fs_in',
          from: { componentId: 'cb_1', pin: 'l_out' },
          to: { componentId: 'fs_1', pin: 'com' },
          waypoints: [
            { x: 270, y: 340 },
            { x: 344, y: 340 },
            { x: 344, y: 204 },
          ],
          color: '#ef4444',
        },
        {
          id: 'w_fs_out',
          from: { componentId: 'fs_1', pin: 'no' },
          to: { componentId: 'm_pump', pin: 'l' },
          waypoints: [
            { x: 492, y: 194 },
            { x: 492, y: 428 },
            { x: 540, y: 428 },
          ],
          color: '#f97316',
        },
        // Trung tính N trực tiếp vào bơm M1
        {
          id: 'w_n2',
          from: { componentId: 'cb_1', pin: 'n_out' },
          to: { componentId: 'm_pump', pin: 'n' },
          waypoints: [
            { x: 310, y: 452 },
            { x: 580, y: 452 },
          ],
          color: '#334155',
        },
        // Đường ống nước: Bể ngầm -> Cổng hút IN -> Cổng đẩy OUT -> Bồn cao -> Péc xả
        {
          id: 'wp_suction',
          kind: 'pipe',
          pipeMaterial: 'hdpe',
          pipeDiameterMm: 32,
          pipeWallMm: 3.0,
          from: { componentId: 'tk_sump', pin: 'out' },
          to: { componentId: 'm_pump', pin: 'p_in' },
          waypoints: [{ x: 608, y: 552 }],
          color: '#0369a1',
        },
        {
          id: 'wp_discharge',
          kind: 'pipe',
          pipeMaterial: 'hdpe',
          pipeDiameterMm: 32,
          pipeWallMm: 2.0,
          from: { componentId: 'm_pump', pin: 'p_out' },
          to: { componentId: 'tk_high', pin: 'in' },
          waypoints: [
            { x: 680, y: 340 },
            { x: 680, y: 228 },
          ],
          color: '#0284c7',
        },
        {
          id: 'wp_drain',
          kind: 'pipe',
          pipeMaterial: 'pvc',
          pipeDiameterMm: 25,
          pipeWallMm: 2.3,
          from: { componentId: 'tk_high', pin: 'out' },
          to: { componentId: 'nz_1', pin: 'in' },
          color: '#0ea5e9',
        },
      ],
      blocklyState: null,
    },
  },
  {
    id: 'esp32_media_hub',
    name: 'ESP32 Media: Loa + Micro + Thẻ SD + OLED',
    description:
      'Mạch thử nghiệm đầy đủ gồm ESP32, Micro thu âm, Thẻ nhớ microSD (kèm sẵn tệp văn bản & ảnh bitmap 32×16), Loa (523Hz) và màn hình OLED SSD1306. Gạt 3 công tắc để bật/tắt nhanh Nhạc, Micro và màn hình Text OLED.',
    project: {
      project_name: 'mach_esp32_media_hub',
      version: '1.0',
      components: [
        {
          id: 'psu_1',
          type: 'power_supply',
          x: 140,
          y: 140,
          rotation: 0,
          properties: {
            voltage: 5,
            label: 'Nguồn 5V DC',
          },
        },
        {
          id: 'sw_nhac',
          type: 'switch',
          x: 360,
          y: 120,
          rotation: 0,
          properties: {
            closed: false,
            label: 'Mở Nhạc (Loa)',
          },
        },
        {
          id: 'sw_mic',
          type: 'switch',
          x: 360,
          y: 260,
          rotation: 0,
          properties: {
            closed: true,
            label: 'Mở Micro',
          },
        },
        {
          id: 'sw_text',
          type: 'switch',
          x: 360,
          y: 380,
          rotation: 0,
          properties: {
            closed: true,
            label: 'Mở Text OLED',
          },
        },
        {
          id: 'esp_1',
          type: 'esp32',
          x: 640,
          y: 300,
          rotation: 0,
          properties: {
            usbPowered: false,
            label: 'ESP32 DevKit',
          },
        },
        {
          id: 'oled_1',
          type: 'oled_ssd1306',
          x: 940,
          y: 180,
          rotation: 0,
          properties: {
            label: 'OLED SSD1306',
            displayText: '1.DIENTUVN DEMO\n2.Gạt SW để test\n3.Mở Thẻ SD xem\n4.Cuộn dòng ▲/▼',
          },
        },
        {
          id: 'sd_1',
          type: 'sd_card',
          x: 940,
          y: 380,
          rotation: 0,
          properties: {
            label: 'Thẻ microSD',
            sdScrollLine: 0,
            sdSelectedId: 'txt_demo_1',
            sdMediaItems: [
              {
                id: 'txt_demo_1',
                name: 'huong_dan.txt',
                kind: 'text',
                createdAt: 1700000000000,
                sizeBytes: 124,
                textContent:
                  '1.DIENTUVN DEMO\n2.Gat SW de test\n3.Mo The SD xem\n4.Cuon dong ▲/▼\n5.Thu am bang MIC\n6.Anh bitmap 32x16',
              },
              {
                id: 'img_demo_heart',
                name: 'trai_tim.bmp',
                kind: 'image',
                createdAt: 1700000000001,
                sizeBytes: 64,
                bitmap32x16: [
                  '00000000000000000000000000000000',
                  '00000000001110000111000000000000',
                  '00000000011111001111100000000000',
                  '00000000111111111111110000000000',
                  '00000000111111111111110000000000',
                  '00000000111111111111110000000000',
                  '00000000011111111111100000000000',
                  '00000000001111111111000000000000',
                  '00000000000111111110000000000000',
                  '00000000000011111100000000000000',
                  '00000000000001111000000000000000',
                  '00000000000000110000000000000000',
                  '00000000000000000000000000000000',
                  '00000000000000000000000000000000',
                  '00000000000000000000000000000000',
                  '00000000000000000000000000000000',
                ].join(''),
              },
            ],
          },
        },
        {
          id: 'mic_1',
          type: 'microphone',
          x: 640,
          y: 520,
          rotation: 0,
          properties: {
            micLevel: 0.4,
            micRecording: false,
            label: 'Micro Thu Âm',
          },
        },
        {
          id: 'spk_1',
          type: 'speaker',
          x: 360,
          y: 520,
          rotation: 0,
          properties: {
            speakerBand: 'mid',
            impedance: 8,
            ratedPower: 10,
            frequencyHz: 523,
            label: 'Loa Test (523Hz)',
          },
        },
        {
          id: 'j_vcc',
          type: 'wire_junction',
          x: 240,
          y: 260,
          rotation: 0,
          properties: {},
        },
        {
          id: 'j_gnd',
          type: 'wire_junction',
          x: 200,
          y: 620,
          rotation: 0,
          properties: {},
        },
      ],
      wires: [
        // Thanh nguồn dương +5V DC
        {
          id: 'w_vcc_main',
          from: { componentId: 'psu_1', pin: 'pos' },
          to: { componentId: 'j_vcc', pin: 'p' },
          waypoints: [{ x: 120, y: 260 }],
          color: '#ef4444',
        },
        {
          id: 'w_vcc_nhac',
          from: { componentId: 'j_vcc', pin: 'p' },
          to: { componentId: 'sw_nhac', pin: 'p1' },
          waypoints: [{ x: 240, y: 120 }],
          color: '#ef4444',
        },
        {
          id: 'w_vcc_mic',
          from: { componentId: 'j_vcc', pin: 'p' },
          to: { componentId: 'sw_mic', pin: 'p1' },
          color: '#ef4444',
        },
        {
          id: 'w_vcc_text',
          from: { componentId: 'j_vcc', pin: 'p' },
          to: { componentId: 'sw_text', pin: 'p1' },
          waypoints: [{ x: 240, y: 380 }],
          color: '#ef4444',
        },
        {
          id: 'w_vcc_esp',
          from: { componentId: 'j_vcc', pin: 'p' },
          to: { componentId: 'esp_1', pin: 'vin' },
          waypoints: [
            { x: 240, y: 210 },
            { x: 520, y: 210 },
            { x: 520, y: 270 },
          ],
          color: '#ef4444',
        },
        {
          id: 'w_vcc_sd',
          from: { componentId: 'j_vcc', pin: 'p' },
          to: { componentId: 'sd_1', pin: 'vcc' },
          waypoints: [
            { x: 240, y: 70 },
            { x: 820, y: 70 },
            { x: 820, y: 356 },
          ],
          color: '#ef4444',
        },

        // Công tắc 1: Mở Nhạc -> Loa 523Hz + chân G12 ESP32
        {
          id: 'w_nhac_spk',
          from: { componentId: 'sw_nhac', pin: 'p2' },
          to: { componentId: 'spk_1', pin: 'pos' },
          waypoints: [
            { x: 460, y: 120 },
            { x: 460, y: 460 },
            { x: 340, y: 460 },
          ],
          color: '#f97316',
        },
        {
          id: 'w_nhac_esp',
          from: { componentId: 'sw_nhac', pin: 'p2' },
          to: { componentId: 'esp_1', pin: 'd12' },
          waypoints: [
            { x: 480, y: 120 },
            { x: 480, y: 320 },
          ],
          color: '#f97316',
        },

        // Công tắc 2: Mở Micro -> nguồn Micro (chân OUT Micro nối riêng vào G13 ESP32)
        {
          id: 'w_mic_pwr',
          from: { componentId: 'sw_mic', pin: 'p2' },
          to: { componentId: 'mic_1', pin: 'vcc' },
          waypoints: [
            { x: 500, y: 260 },
            { x: 500, y: 588 },
            { x: 620, y: 588 },
          ],
          color: '#10b981',
        },
        {
          id: 'w_mic_sig',
          from: { componentId: 'mic_1', pin: 'out' },
          to: { componentId: 'esp_1', pin: 'd13' },
          waypoints: [
            { x: 660, y: 588 },
            { x: 740, y: 588 },
            { x: 740, y: 440 },
            { x: 540, y: 440 },
            { x: 540, y: 340 },
          ],
          color: '#10b981',
        },

        // Công tắc 3: Mở Text OLED -> nguồn OLED + chân G14 ESP32
        {
          id: 'w_text_oled',
          from: { componentId: 'sw_text', pin: 'p2' },
          to: { componentId: 'oled_1', pin: 'vcc' },
          waypoints: [
            { x: 460, y: 380 },
            { x: 460, y: 100 },
            { x: 910, y: 100 },
          ],
          color: '#0284c7',
        },
        {
          id: 'w_text_esp',
          from: { componentId: 'sw_text', pin: 'p2' },
          to: { componentId: 'esp_1', pin: 'd14' },
          waypoints: [
            { x: 510, y: 380 },
            { x: 510, y: 360 },
          ],
          color: '#0284c7',
        },

        // Bus I2C (ESP32 -> OLED) và SPI (ESP32 -> Thẻ SD)
        {
          id: 'w_i2c_sda',
          from: { componentId: 'esp_1', pin: 'sda' },
          to: { componentId: 'oled_1', pin: 'sda' },
          waypoints: [
            { x: 780, y: 260 },
            { x: 780, y: 86 },
            { x: 950, y: 86 },
          ],
          color: '#8b5cf6',
        },
        {
          id: 'w_i2c_scl',
          from: { componentId: 'esp_1', pin: 'scl' },
          to: { componentId: 'oled_1', pin: 'scl' },
          waypoints: [
            { x: 796, y: 280 },
            { x: 796, y: 108 },
            { x: 930, y: 108 },
          ],
          color: '#eab308',
        },
        {
          id: 'w_spi_cs',
          from: { componentId: 'esp_1', pin: 'd2' },
          to: { componentId: 'sd_1', pin: 'cs' },
          waypoints: [
            { x: 770, y: 310 },
            { x: 770, y: 404 },
          ],
          color: '#f59e0b',
        },
        {
          id: 'w_spi_sck',
          from: { componentId: 'esp_1', pin: 'd4' },
          to: { componentId: 'sd_1', pin: 'sck' },
          waypoints: [
            { x: 756, y: 330 },
            { x: 756, y: 444 },
            { x: 1020, y: 444 },
            { x: 1020, y: 356 },
          ],
          color: '#06b6d4',
        },
        {
          id: 'w_spi_mosi',
          from: { componentId: 'esp_1', pin: 'd5' },
          to: { componentId: 'sd_1', pin: 'mosi' },
          waypoints: [
            { x: 744, y: 350 },
            { x: 744, y: 460 },
            { x: 1036, y: 460 },
            { x: 1036, y: 380 },
          ],
          color: '#ec4899',
        },

        // Thanh GND chung
        {
          id: 'w_gnd_main',
          from: { componentId: 'psu_1', pin: 'neg' },
          to: { componentId: 'j_gnd', pin: 'p' },
          waypoints: [
            { x: 160, y: 620 },
          ],
          color: '#334155',
        },
        {
          id: 'w_gnd_spk',
          from: { componentId: 'j_gnd', pin: 'p' },
          to: { componentId: 'spk_1', pin: 'neg' },
          waypoints: [{ x: 380, y: 620 }],
          color: '#334155',
        },
        {
          id: 'w_gnd_mic',
          from: { componentId: 'j_gnd', pin: 'p' },
          to: { componentId: 'mic_1', pin: 'gnd' },
          waypoints: [{ x: 640, y: 620 }],
          color: '#334155',
        },
        {
          id: 'w_gnd_sd',
          from: { componentId: 'j_gnd', pin: 'p' },
          to: { componentId: 'sd_1', pin: 'gnd' },
          waypoints: [
            { x: 840, y: 620 },
            { x: 840, y: 380 },
          ],
          color: '#334155',
        },
        {
          id: 'w_gnd_esp',
          from: { componentId: 'j_gnd', pin: 'p' },
          to: { componentId: 'esp_1', pin: 'gnd' },
          waypoints: [
            { x: 560, y: 620 },
            { x: 560, y: 290 },
          ],
          color: '#334155',
        },
        {
          id: 'w_gnd_oled',
          from: { componentId: 'j_gnd', pin: 'p' },
          to: { componentId: 'oled_1', pin: 'gnd' },
          waypoints: [
            { x: 1060, y: 620 },
            { x: 1060, y: 118 },
            { x: 890, y: 118 },
          ],
          color: '#334155',
        },
      ],
      blocklyState: null,
    },
  },
];

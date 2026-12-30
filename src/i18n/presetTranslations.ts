import type { AppLanguage } from './translations';

interface PresetTextEn {
  name: string;
  description: string;
}

export const PRESET_TEXT_EN: Record<string, PresetTextEn> = {
  basic_led: {
    name: 'Basic LED Circuit',
    description: '9V battery, switch, 330Ω current-limiting resistor, and red LED',
  },
  ldr_npn_auto_light: {
    name: 'Auto Night Light (LDR + NPN Transistor)',
    description: 'Slide LDR light level down to 0% (dark) and the LED turns on automatically via NPN transistor',
  },
  mcu_blink_led: {
    name: 'LED Blink (MCU + Codeblocks)',
    description: 'MCU Mini board runs Blockly code to blink the LED on pin D2',
  },
  dimmer_pot: {
    name: 'LED Brightness Dimmer (Potentiometer)',
    description: 'Use a 1kΩ potentiometer and multimeter to control and measure LED brightness',
  },
  parallel_leds: {
    name: 'Two LEDs in Parallel',
    description: 'Compare current and forward voltage between a Red LED (2.0V) and a Blue LED (3.0V)',
  },
  mcu_relay_ac_lamp: {
    name: 'MCU (5V DC) Switching 220V AC Lamp via Relay & MCB',
    description: 'Fully isolates the 5V MCU control side (with LCD 16x2) from the 220V AC lamp via Relay & 16A MCB',
  },
  contactor_motor_3p: {
    name: 'Contactor Driving 3-Phase 380V Motor',
    description: '24V DC switch energizes coil KM1 to close all 3 phases through a 3P MCB to a 380V motor',
  },
  optical_coupling_lamp_ldr: {
    name: 'Wireless Optical Link (LED → LDR + Buzzer)',
    description: 'Two isolated circuits: turning on the left LED shines light on the right LDR to trigger NPN, LED, and buzzer',
  },
  rf_wireless_remote: {
    name: 'RF 433MHz Wireless Control (TX → RX → DC Motor)',
    description: 'Left RF transmitter sends CH1 signal wirelessly to the right receiver to spin the DC motor',
  },
  plc_hydraulic_mech_combo: {
    name: 'PLC + Cistern, Water Pump & Solenoid Valve',
    description: '220V pump draws from underground tank (IN → OUT) to 1000L tank via HDPE/PVC pipes into 24V valve & sprinkler with PE ground and PLC TON timer',
  },
  mcu_pocket_calculator_lcd: {
    name: 'MCU Pocket Calculator (LCD 16x2 + Add/Sub/Mul/Div)',
    description: 'Arduino Uno R3, LCD 16x2, and 3 pots: VR1 (A), VR2 (B), VR3 (+ − × ÷); red LED warns on divide-by-zero',
  },
  ac_pump_float_switch_auto: {
    name: 'Auto 220V AC Pump + Float Switch',
    description: 'Draws from cistern ∞ to 1000L overhead tank; float switch FS1 starts pump at ≤ 30% and stops at ≥ 90%',
  },
  esp32_media_hub: {
    name: 'ESP32 Media Hub: Speaker + Mic + SD + OLED',
    description: 'Complete test circuit with ESP32, microphone, microSD (preloaded text & 32×16 bitmap), 523Hz speaker, and SSD1306 OLED. Flip 3 switches for Music, Mic, and OLED Text.',
  },
};

export function getPresetName(preset: { id: string; name: string }, lang: AppLanguage): string {
  return lang === 'en' ? PRESET_TEXT_EN[preset.id]?.name ?? preset.name : preset.name;
}

export function getPresetDescription(
  preset: { id: string; description: string },
  lang: AppLanguage
): string {
  return lang === 'en'
    ? PRESET_TEXT_EN[preset.id]?.description ?? preset.description
    : preset.description;
}

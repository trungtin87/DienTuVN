// Auto-generated from danh_sach_linh_kien.csv (deduplicated against existing components)
// Format: [typeId, name, description, categoryId]
export type CsvCategoryId =
  | 'csv_mcu'
  | 'csv_displays'
  | 'csv_sensors'
  | 'csv_controls'
  | 'csv_drivers'
  | 'csv_comm'
  | 'csv_audio'
  | 'csv_power'
  | 'csv_ic'
  | 'csv_misc';

export const CSV_CATALOG_ROWS: ReadonlyArray<readonly [string, string, string, CsvCategoryId]> = [
  [
    "csv_cong_suat",
    "Công suất",
    "Một đường nguồn với điện áp do bạn chọn.",
    "csv_power"
  ],
  [
    "csv_gnd",
    "GND",
    "Đầu còn lại của mọi mạch.",
    "csv_power"
  ],
  [
    "csv_esp32_c3_devkitm_1",
    "ESP32-C3-DevKitM-1",
    "Một bo mạch RISC-V chạy firmware của bạn ở 160 MHz, trên đúng bản đồ bộ nhớ thật.",
    "csv_mcu"
  ],
  [
    "csv_push_to_break_switch",
    "Push-to-break switch",
    "A normally closed push switch: it conducts until you press it. Pressing it turns a lamp off.",
    "csv_controls"
  ],
  [
    "csv_raspberry_pi_pico",
    "Raspberry Pi Pico",
    "Bo mạch RP2040 chạy trên lõi Cortex-M0+ do chúng tôi tự viết. Chọn một chương trình và nhấn Chạy.",
    "csv_mcu"
  ],
  [
    "csv_raspberry_pi_pico_w",
    "Raspberry Pi Pico W",
    "Raspberry Pi Pico W (RP2040). The same board and the same pinout as a Pico, with the CYW43439 on it. The WiFi is simulated (no radio; real internet through the Cloud panel’s switch), and the on-board LED, which hangs off that chip rather than off GP25, is driven through the same path. Everything else is the Pico.",
    "csv_mcu"
  ],
  [
    "csv_raspberry_pi_pico_2",
    "Raspberry Pi Pico 2",
    "The RP2350 on the Pico’s board and pinout: a Cortex-M33 tại 150 MHz with an FPU, running real Arduino-Pico builds.",
    "csv_mcu"
  ],
  [
    "csv_raspberry_pi_pico_2_w",
    "Raspberry Pi Pico 2 W",
    "The Pico 2 with the Pico W’s radio chip: WiFi on a simulated network, and its LED on the radio chip.",
    "csv_mcu"
  ],
  [
    "csv_raspberry_pi_4_model_b",
    "Raspberry Pi 4 Model B",
    "Raspberry Pi 4 Model B: the 40-pin header, driven by main.py with RPi.GPIO or gpiozero.",
    "csv_mcu"
  ],
  [
    "csv_raspberry_pi_5",
    "Raspberry Pi 5",
    "Raspberry Pi 5: the 40-pin header, driven by main.py with gpiozero.",
    "csv_mcu"
  ],
  [
    "csv_raspberry_pi_zero_2_w",
    "Raspberry Pi Zero 2 W",
    "Raspberry Pi Zero 2 W: the 40-pin header, driven by main.py with RPi.GPIO or gpiozero.",
    "csv_mcu"
  ],
  [
    "csv_raspberry_pi_3_model_b",
    "Raspberry Pi 3 Model B+",
    "Raspberry Pi 3 Model B+: the 40-pin header, driven by main.py with RPi.GPIO or gpiozero.",
    "csv_mcu"
  ],
  [
    "csv_raspberry_pi_zero_w",
    "Raspberry Pi Zero W",
    "Raspberry Pi Zero W: the 40-pin header, driven by main.py with RPi.GPIO or gpiozero.",
    "csv_mcu"
  ],
  [
    "csv_stm32f411_black_pill",
    "STM32F411 Black Pill",
    "The Black Pill on our own Cortex-M4 core. Pick a program and press Run.",
    "csv_mcu"
  ],
  [
    "csv_stm32_nucleo_f411re",
    "STM32 Nucleo-F411RE",
    "ST’s Nucleo-64 with an STM32F411 at 100 MHz, Uno headers and morpho pins. Pick a program and press Run.",
    "csv_mcu"
  ],
  [
    "csv_stm32_blue_pill_f103",
    "STM32 Blue Pill (F103)",
    "The Blue Pill on our own Cortex-M3 core, with an ADC. Pick a program and press Run.",
    "csv_mcu"
  ],
  [
    "csv_arduino_due",
    "Arduino Due",
    "The Arduino Due: a SAM3X8E Cortex-M3 at 84 MHz with Mega headers, a real DAC and two USB ports. Pick a program and press Run.",
    "csv_mcu"
  ],
  [
    "csv_arduino_uno_r4_minima",
    "Arduino Uno R4 Minima",
    "The Uno R4 Minima on our own Cortex-M4 core: an Uno shape, a Renesas RA4M1 at 48 MHz. Pick a program and press Run.",
    "csv_mcu"
  ],
  [
    "csv_man_hinh_oled_128x64",
    "Màn hình OLED, 128x64",
    "The small OLED over I2C at 0x3C. Two wires plus power.",
    "csv_displays"
  ],
  [
    "csv_man_hinh_tft_240x320",
    "Màn hình TFT, 240x320",
    "A 2.4 inch color TFT over SPI, for games and gauges.",
    "csv_displays"
  ],
  [
    "csv_ma_tran_led_8x8",
    "Ma trận LED, 8x8",
    "An 8x8 LED matrix on three wires. Chain more for a longer sign.",
    "csv_displays"
  ],
  [
    "csv_ma_tran_led_max7221_8x8",
    "Ma trận LED MAX7221 8x8",
    "The MAX7219 matrix with a true SPI port: CLK only shifts while CS is low, so it shares a bus with an SD card. LedControl drives it unchanged.",
    "csv_displays"
  ],
  [
    "csv_led_rgb_dinh_dia_chi",
    "LED RGB định địa chỉ",
    "RGB LEDs on one wire, as a strip or a 16 wide panel.",
    "csv_misc"
  ],
  [
    "csv_freenove_8_rgb_led_module_ws2812",
    "Freenove 8 RGB LED Module (WS2812)",
    "Eight WS2812s in a ring on one board, S V G in and out: the Freenove ESP32 kit’s LED module.",
    "csv_mcu"
  ],
  [
    "csv_dai_led_apa102_dotstar",
    "Dải LED APA102 (DotStar)",
    "Addressable LEDs with a clock: any speed works, and each LED has a 5-bit brightness on top of its color.",
    "csv_displays"
  ],
  [
    "csv_dai_led_rgb_lpd8806",
    "Dải LED RGB LPD8806",
    "The clocked strip before NeoPixels: two wires, no timing, 7-bit color in green, red, blue order. Adafruit LPD8806.h drives it.",
    "csv_displays"
  ],
  [
    "csv_ws2811_led_strip_12_v",
    "WS2811 LED strip, 12 V",
    "Addressable LEDs, one chip for every three on a 12 V strip, or 12 mm pixels. RGB order, one data wire.",
    "csv_displays"
  ],
  [
    "csv_pixel_strand_ws2801",
    "Pixel strand, WS2801",
    "A strand of 12 mm RGB pixels on a clock and a data wire: 24 bits each, shown when the clock rests.",
    "csv_displays"
  ],
  [
    "csv_ws2812_8x8_matrix_64_leds",
    "WS2812 8x8 matrix, 64 LEDs",
    "Sixty-four NeoPixels in a square board: pick how the chain runs and draw with Adafruit_NeoMatrix.",
    "csv_displays"
  ],
  [
    "csv_ws2812_32x8_flexible_matrix_256_leds",
    "WS2812 32x8 flexible matrix, 256 LEDs",
    "The 256-LED flexible sign panel, chained in zigzag columns: scroll text across it.",
    "csv_displays"
  ],
  [
    "csv_sk6812_rgbw_led_strip",
    "SK6812 RGBW LED strip",
    "NeoPixels with a real white LED in each: 32 bits a pixel, NEO_GRBW.",
    "csv_displays"
  ],
  [
    "csv_ws2815_led_strip_12_v",
    "WS2815 LED strip, 12 V",
    "Addressable strip on 12 V, with a backup data line that skips a dead LED.",
    "csv_displays"
  ],
  [
    "csv_cob_led_strip_12_v",
    "COB LED strip, 12 V",
    "A dotless bar of light on 12 V: dim it with PWM through a MOSFET module.",
    "csv_displays"
  ],
  [
    "csv_grove_chainable_rgb_led_p9813",
    "Grove Chainable RGB LED, P9813",
    "Seeed’s chainable RGB LED on two wires, clock and data, for ChainableLED. Chain modules out to in; each keeps one packet.",
    "csv_displays"
  ],
  [
    "csv_can_joystick",
    "Cần joystick",
    "Two axes and a push switch. Drag the cap to move it.",
    "csv_controls"
  ],
  [
    "csv_joystick_shield_funduino",
    "Joystick shield, Funduino",
    "A thumb stick and six buttons on an Uno shield: the game controller in every kit.",
    "csv_controls"
  ],
  [
    "csv_encoder_xoay_ky_040",
    "Encoder xoay, KY-040",
    "A shaft that counts clicks, either way around, with a switch under it. Turn it with the pointer or the wheel.",
    "csv_drivers"
  ],
  [
    "csv_nut_may_choi_game",
    "Nút máy chơi game",
    "A D-pad plus A and B, six switches to ground. Click them, or use the arrow keys, Z and X.",
    "csv_misc"
  ],
  [
    "csv_nes_controller",
    "NES controller",
    "The classic game pad: a CD4021 and eight buttons, read on three pins with NESpad or shiftIn().",
    "csv_controls"
  ],
  [
    "csv_wii_nunchuk_wiichuck",
    "Wii Nunchuk, WiiChuck",
    "A Wii Nunchuk over I2C at 0x52: thumb stick, C and Z buttons and a tilt sensor, for NintendoExtensionCtrl.h.",
    "csv_sensors"
  ],
  [
    "csv_ps2_wireless_gamepad",
    "PS2 wireless gamepad",
    "The robot kit PS2 wireless pad and receiver: 16 buttons, two sticks, pressures and rumble, for PS2X_lib.h.",
    "csv_drivers"
  ],
  [
    "csv_may_choi_game_cam_tay",
    "Máy chơi game cầm tay",
    "An OLED, a D-pad and four buttons in one case. Wire it as an OLED plus six switches and an old sketch still works.",
    "csv_displays"
  ],
  [
    "csv_ban_phim_ps_2",
    "Bàn phím PS/2",
    "A real PS/2 keyboard on two wires, scan code set 2. Click it while it runs and type on it for real; Escape gives the keyboard back.",
    "csv_controls"
  ],
  [
    "csv_nut_arcade",
    "Nút arcade",
    "The 30 mm cabinet button with a microswitch under it. Hold it while the simulation runs.",
    "csv_controls"
  ],
  [
    "csv_illuminated_pushbutton_16_mm",
    "Illuminated pushbutton, 16 mm",
    "A momentary button with a red LED inside, wired apart from the switch.",
    "csv_controls"
  ],
  [
    "csv_rotary_selector_switch_1p12t",
    "Rotary selector switch, 1P12T",
    "One knob, twelve positions: the common joins the one it points at.",
    "csv_controls"
  ],
  [
    "csv_encoder_quay_i2c_seesaw",
    "Encoder quay I2C, seesaw",
    "Adafruit’s STEMMA QT rotary encoder (4991): a 24-detent knob, a push switch and a NeoPixel, all read over I2C at 0x36 through seesaw.",
    "csv_displays"
  ],
  [
    "csv_nut_arcade_co_led",
    "Nút arcade có LED",
    "The cabinet button with a lamp inside: the switch on two tabs, a 5 V or 12 V LED on the other two.",
    "csv_controls"
  ],
  [
    "csv_can_joystick_arcade",
    "Cần joystick arcade",
    "The Sanwa JLF style lever: four microswitches to a common GND. Drag the ball, or use the arrow keys or W A S D.",
    "csv_controls"
  ],
  [
    "csv_sequential_gearshift",
    "Sequential gearshift",
    "Push forward to close UP, pull back to close DN: two microswitches on one COM, and a spring to center.",
    "csv_controls"
  ],
  [
    "csv_bang_so_quay",
    "Bảng số quay",
    "A telephone dial: its pulse contacts open once a step, ten a second, while the off-normal contacts say it is running.",
    "csv_sensors"
  ],
  [
    "csv_lcd_keypad_shield",
    "LCD keypad shield",
    "A 16x2 LCD on D4 to D9 and five buttons on A0, on one shield.",
    "csv_displays"
  ],
  [
    "csv_tm1650_four_digit_display",
    "TM1650 four-digit display",
    "Four red digits with points on two wires, where each command byte is an I2C address of its own.",
    "csv_displays"
  ],
  [
    "csv_man_hinh_led_4_chu_so_saa1064",
    "Màn hình LED 4 chữ số, SAA1064",
    "Philips’ I2C LED driver with four seven-segment digits: constant-current segments, 0x38 to 0x3B from one ADR pin, static or multiplexed, 3 to 21 mA.",
    "csv_drivers"
  ],
  [
    "csv_led_and_key_board_tm1638",
    "LED and key board, TM1638",
    "Eight digits, eight LEDs and eight buttons on three wires. STB low, bytes least significant bit first.",
    "csv_displays"
  ],
  [
    "csv_four_digit_display_ht16k33_backpack",
    "Four-digit display, HT16K33 backpack",
    "Four digits and a colon on two I2C wires at 0x70. The chip scans, dims and blinks the display itself.",
    "csv_displays"
  ],
  [
    "csv_alphanumeric_display_ht16k33_backpack",
    "Alphanumeric display, HT16K33 backpack",
    "Four letters of fourteen segments on two I2C wires, for words, scores and clocks.",
    "csv_displays"
  ],
  [
    "csv_led_matrix_8x8_ht16k33_backpack",
    "LED matrix 8x8, HT16K33 backpack",
    "An 8x8 red LED matrix on two I2C wires, drawn with Adafruit_GFX.",
    "csv_displays"
  ],
  [
    "csv_segment_lcd_ht1621",
    "Segment LCD, HT1621",
    "A six-digit LCD with a battery icon on three wires (CS, WR, DATA), for the HT1621 library.",
    "csv_power"
  ],
  [
    "csv_eight_digit_display_max7219",
    "Eight-digit display, MAX7219",
    "Eight seven-segment digits on three wires. The chip scans them itself; LedControl writes a digit at a time.",
    "csv_displays"
  ],
  [
    "csv_lcd_ky_tu_20x4",
    "LCD ký tự, 20x4",
    "Four rows of twenty on the same controller as the 16x2. Text that runs off row 0 carries on in row 2.",
    "csv_displays"
  ],
  [
    "csv_lcd_ky_tu_20x4_co_mach_chuyen_i2c",
    "LCD ký tự, 20x4, có mạch chuyển I2C",
    "The 20x4 on four wires, through the same PCF8574 backpack at 0x27.",
    "csv_displays"
  ],
  [
    "csv_grove_lcd_rgb_backlight",
    "Grove LCD RGB Backlight",
    "A 16x2 LCD on one Grove plug whose backlight is any color: setRGB() sets the PCA9633's red, green and blue.",
    "csv_displays"
  ],
  [
    "csv_tft_touch_shield_2_4_inch_ili9341_mcufrien",
    "TFT touch shield, 2.4 inch ILI9341 (MCUFRIEND)",
    "A 240x320 color touch screen and a microSD slot that plug onto the Uno, for MCUFRIEND_kbv and TouchScreen.h.",
    "csv_displays"
  ],
  [
    "csv_tft_touch_shield_3_5_inch_ili9486_mcufrien",
    "TFT touch shield, 3.5 inch ILI9486 (MCUFRIEND)",
    "A 320x480 color touch screen and a microSD slot that plug onto the Uno, for MCUFRIEND_kbv and TouchScreen.h.",
    "csv_displays"
  ],
  [
    "csv_animatronic_eye_2x_sg90",
    "Animatronic eye, 2x SG90",
    "An eyeball on two SG90 servos: X looks side to side, Y up and down, 90 on both is straight ahead.",
    "csv_misc"
  ],
  [
    "csv_split_flap_display_module",
    "Split-flap display module",
    "One character of a split-flap sign: a 28BYJ-48 turns a drum of 40 flaps, and a hall sensor finds home once a turn.",
    "csv_displays"
  ],
  [
    "csv_oled_display_1_3_inch_sh1106",
    "OLED display, 1.3 inch SH1106",
    "The 1.3 inch OLED. It looks like an SSD1306 and is not: 132 columns, page addressing only.",
    "csv_displays"
  ],
  [
    "csv_man_hinh_oled_1_12_inch_sh1107",
    "Màn hình OLED, 1.12 inch SH1107",
    "A square 128x128 OLED on I2C, the Grove 1.12 inch: sixteen pages of RAM for a 2 KB frame.",
    "csv_displays"
  ],
  [
    "csv_grayscale_oled_ssd1327",
    "Grayscale OLED, SSD1327",
    "A 1.5 inch 128x128 OLED with sixteen grays, over I2C or SPI, for U8g2 and Adafruit_SSD1327.h.",
    "csv_displays"
  ],
  [
    "csv_man_hinh_oled_128x32",
    "Màn hình OLED, 128x32",
    "The 0.91 inch strip: the same SSD1306, 32 rows tall.",
    "csv_displays"
  ],
  [
    "csv_oled_display_64x48_0_66_inch",
    "OLED display, 64x48 (0.66 inch)",
    "The tiny 0.66 inch OLED of the WEMOS D1 mini shield and the SparkFun Micro OLED: an SSD1306 on I2C, its 64 columns in the middle of the 128.",
    "csv_mcu"
  ],
  [
    "csv_oled_2_42_inch_ssd1309",
    "OLED, 2.42 inch SSD1309",
    "The big 128x64 OLED over SPI or I2C: SSD1306 commands, no charge pump, and a RES pin it really needs.",
    "csv_displays"
  ],
  [
    "csv_color_oled_ssd1351",
    "Color OLED, SSD1351",
    "A 1.5 inch 128x128 color OLED over SPI: RGB565 pixels, remap and a command lock, for Adafruit_SSD1351.h.",
    "csv_displays"
  ],
  [
    "csv_color_oled_96x64_ssd1331",
    "Color OLED 96x64, SSD1331",
    "A 0.95 inch 96x64 color OLED over SPI: RGB565 pixels and the chip’s own line, rectangle and copy commands, for Adafruit_SSD1331.h.",
    "csv_displays"
  ],
  [
    "csv_oled_thang_xam_256x64_ssd1322",
    "OLED thang xám 256x64, SSD1322",
    "A wide 3.12 inch OLED, 256 by 64 in sixteen grays, over 4-wire SPI. U8g2 drives it with the SSD1322 NHD_256X64 constructors.",
    "csv_displays"
  ],
  [
    "csv_tft_display_1_8_inch_st7735",
    "TFT display, 1.8 inch ST7735",
    "A 1.8 inch color TFT, 128x160, on the ILI9341 command set. Pick the tab color your library was told.",
    "csv_displays"
  ],
  [
    "csv_ips_display_st7789",
    "IPS display, ST7789",
    "An IPS color TFT, 240x240, 240x320 or 135x240. It shows a negative until the driver sends INVON.",
    "csv_displays"
  ],
  [
    "csv_tft_1_69_inch_st7789_240x280",
    "TFT 1.69 inch ST7789 240x280",
    "A 1.69 inch 240x280 IPS color TFT with rounded corners on an ST7789V2 over SPI, for Adafruit_ST7789 init(240, 280).",
    "csv_displays"
  ],
  [
    "csv_7_inch_hdmi_touch_screen",
    "7 inch HDMI touch screen",
    "A 7 inch 1024x600 HDMI touch screen for a Raspberry Pi, powered from 5V. Drawn only: the picture and touch are not simulated.",
    "csv_mcu"
  ],
  [
    "csv_vfd_tube_iv_11",
    "VFD tube IV-11",
    "A Soviet VFD tube: one green seven-segment digit that needs 1.5 V on its filament and 25 V on its grid and anodes.",
    "csv_displays"
  ],
  [
    "csv_max6921_vfd_tube_driver",
    "MAX6921 VFD tube driver",
    "A 20-output VFD tube driver: three pins shift 20 bits in, and each output drives a segment or grid straight from the tube supply, up to 76 V.",
    "csv_power"
  ],
  [
    "csv_round_display_gc9a01",
    "Round display, GC9A01",
    "A 1.28 inch round 240x240 IPS screen over SPI: watch faces, gauges and dials.",
    "csv_displays"
  ],
  [
    "csv_e_paper_display_ssd1680_2_13_inch",
    "E-paper display, SSD1680 2.13 inch",
    "250x122 black and white e-paper over SPI. Seconds to refresh, and it keeps the picture with no power.",
    "csv_displays"
  ],
  [
    "csv_man_hinh_e_paper_2_9_inch",
    "Màn hình e-paper, 2.9 inch",
    "296x128 black and white e-paper over SPI. Three seconds to refresh, and it keeps the picture with no power.",
    "csv_displays"
  ],
  [
    "csv_e_paper_4_2_inch_ssd1683",
    "E-paper 4.2 inch SSD1683",
    "A 400x300 e-paper panel over SPI for GxEPD2: full and partial refresh, BUSY high, and no power to keep it.",
    "csv_displays"
  ],
  [
    "csv_e_paper_1_54_inch_ssd1681",
    "E-paper 1.54 inch SSD1681",
    "A 200x200 e-paper panel over SPI for GxEPD2: full and partial refresh, BUSY high, and no power to keep it.",
    "csv_displays"
  ],
  [
    "csv_e_paper_2_9_inch_3_color_black_white_and_r",
    "E-paper 2.9 inch 3-color, black, white and red",
    "A 296x128 e-paper panel in black, white and red over SPI for GxEPD2_3C: one slow refresh, and no power to keep it.",
    "csv_displays"
  ],
  [
    "csv_e_paper_7_3_inch_7_color",
    "E-paper 7.3 inch 7-color",
    "An 800x480 ACeP panel in seven pigments for GxEPD2_7C: a 32 s refresh, and no power tới keep the picture.",
    "csv_displays"
  ],
  [
    "csv_e_paper_2_66_inch_black_white_and_red",
    "E-paper 2.66 inch black, white and red",
    "A 296x152 e-paper panel in black, white and red over SPI for GxEPD2_3C: one 18 s refresh, and no power to keep it.",
    "csv_displays"
  ],
  [
    "csv_e_paper_2_13_inch_black_white_and_red",
    "E-paper 2.13 inch black, white and red",
    "A 250x122 e-paper panel in black, white and red over SPI for GxEPD2_3C: one 15 s refresh, and no power to keep it.",
    "csv_displays"
  ],
  [
    "csv_e_paper_1_54_inch_black_white_and_red",
    "E-paper 1.54 inch black, white and red",
    "A 200x200 e-paper panel in black, white and red over SPI for GxEPD2_3C: one 14 s refresh, and no power to keep it.",
    "csv_displays"
  ],
  [
    "csv_e_paper_5_83_inch_black_white_and_red",
    "E-paper 5.83 inch black, white and red",
    "A 648x480 e-paper HAT in black, white and red over SPI for GxEPD2_3C: BUSY low, a PWR pin, one 20 s refresh.",
    "csv_displays"
  ],
  [
    "csv_e_paper_7_5_inch_hat_v2",
    "E-paper 7.5 inch HAT V2",
    "An 800x480 e-paper HAT for dashboards and calendars: 5 s full refresh, 0.4 s partial, no power tới keep the picture.",
    "csv_displays"
  ],
  [
    "csv_e_paper_2_13_inch_tri_color_adafruit_il037",
    "E-paper 2.13 inch tri-color, Adafruit IL0373",
    "A 212x104 black, white and red e-ink breakout with its own regulator and level shifter, safe on a 5 V Uno.",
    "csv_power"
  ],
  [
    "csv_e_paper_2_9_inch_uc8151",
    "E-paper 2.9 inch UC8151",
    "A 296x128 e-paper panel on a UC8151 over SPI for GxEPD2_290_T5D: BUSY low, full and partial refresh, and no power to keep it.",
    "csv_displays"
  ],
  [
    "csv_e_paper_6_inch_bare_panel_ed060sc4",
    "E-paper 6 inch bare panel, ED060SC4",
    "The Inkplate 6’s bare 800x600 glass: no controller, eight data lines and the gate and source clocks, eight shades of gray.",
    "csv_displays"
  ],
  [
    "csv_touch_tft_2_8_inch_ili9341_with_xpt2046",
    "Touch TFT, 2.8 inch ILI9341 with XPT2046",
    "The 2.8 inch TFT with a resistive touch panel on its own SPI bus. Press on the picture to touch it.",
    "csv_displays"
  ],
  [
    "csv_touch_tft_2_8_inch_ili9341_with_ft6206",
    "Touch TFT, 2.8 inch ILI9341 with FT6206",
    "The 2.8 inch color TFT with a capacitive touch panel: the display on SPI, the touch on I2C.",
    "csv_displays"
  ],
  [
    "csv_touch_tft_3_5_inch_ili9488_with_xpt2046",
    "Touch TFT, 3.5 inch ILI9488 with XPT2046",
    "The red 3.5 inch board: 320x480, 18-bit color only over SPI, and a resistive touch panel on its own chip select.",
    "csv_displays"
  ],
  [
    "csv_touch_tft_4_inch_st7796s_with_xpt2046",
    "Touch TFT, 4 inch ST7796S with XPT2046",
    "The 4 inch 320x480 board: RGB565 over SPI like the ILI9341, with a resistive touch panel on its own chip select.",
    "csv_displays"
  ],
  [
    "csv_hx8357d_3_5_inch_tft_320x480",
    "HX8357D 3.5 inch TFT, 320x480",
    "A big 320x480 color screen on SPI: Adafruit_HX8357 and the GFX calls you know.",
    "csv_displays"
  ],
  [
    "csv_ili9225_2_2_inch_tft",
    "ILI9225 2.2 inch TFT",
    "The red 2.2 inch 176x220 board: an ILI9225 on SPI, RS for register or data. Drive it with TFT_22_ILI9225.",
    "csv_displays"
  ],
  [
    "csv_man_hinh_tft_ili9163c_1_44_inch",
    "Màn hình TFT ILI9163C 1,44 inch",
    "A 128x128 color screen on four SPI wires. The red board starts its picture 32 rows into memory, which is why TFT_ILI9163C adds 32.",
    "csv_displays"
  ],
  [
    "csv_nokia_5110_display_pcd8544",
    "Nokia 5110 display, PCD8544",
    "The 84x48 screen out of a Nokia phone. Dark on gray, readable without the backlight, and invisible until Vop is set.",
    "csv_displays"
  ],
  [
    "csv_12864_lcd_st7920",
    "12864 LCD, ST7920",
    "The blue 128x64 LCD from 3D printer kits: three-wire serial or 8-bit parallel, text and graphics, for U8g2.",
    "csv_displays"
  ],
  [
    "csv_sharp_memory_lcd",
    "Sharp Memory LCD",
    "A 144x168 reflective LCD that holds its picture with no refresh. Flip VCOM every second or it fades.",
    "csv_displays"
  ],
  [
    "csv_graphic_lcd_st7567",
    "Graphic LCD, ST7567",
    "The 2.4 inch 128x64 LCD on write-only SPI, RS picking command or pixels, for U8g2’s ST7567 constructors.",
    "csv_displays"
  ],
  [
    "csv_graphic_lcd_122x32_sed1520",
    "Graphic LCD 122x32, SED1520",
    "The small 122x32 graphic LCD on two SED1520 drivers: an 8-bit parallel bus, one enable per half, pages of eight rows.",
    "csv_displays"
  ],
  [
    "csv_graphic_lcd_240x64_t6963c",
    "Graphic LCD 240x64, T6963C",
    "A wide 240x64 graphic LCD on the T6963C: an 8-bit bus with a status check, a text layer with a built-in font and a graphics layer.",
    "csv_displays"
  ],
  [
    "csv_nextion_touch_display_2_8_inch_nx3224t028",
    "Nextion touch display, 2.8 inch NX3224T028",
    "A serial touch screen with its own processor: set t0.txt and n0.val with text commands ended by three 0xFF bytes, and read touch events back.",
    "csv_displays"
  ],
  [
    "csv_dwin_dgus_ii_display_4_3_inch",
    "DWIN DGUS II display, 4.3 inch",
    "DWIN’s 4.3 inch 480x272 serial touch screen on DGUS II: write and read VPs with 5A A5 frames over UART2, and touches come back as uploads.",
    "csv_displays"
  ],
  [
    "csv_thanh_led_10_vach",
    "Thanh LED, 10 vạch",
    "Ten LEDs in a row in one DIP, each with its own two legs and its own resistor.",
    "csv_controls"
  ],
  [
    "csv_led_7_doan_bon_chu_so_quet_luan_phien",
    "LED 7 đoạn bốn chữ số, quét luân phiên",
    "Four digits on twelve legs: one digit at a time, fast enough that the eye sees all four.",
    "csv_misc"
  ],
  [
    "csv_two_digit_seven_segment_multiplexed",
    "Two-digit seven segment, multiplexed",
    "Two digits on ten legs: scan them a digit at a time, segments shared.",
    "csv_displays"
  ],
  [
    "csv_three_digit_seven_segment_multiplexed",
    "Three-digit seven segment, multiplexed",
    "Three digits on eleven legs, multiplexed like the four-digit one.",
    "csv_displays"
  ],
  [
    "csv_led_matrix_bare_8x8_1088as",
    "LED matrix, bare 8x8 (1088AS)",
    "64 red LEDs on 16 legs, no chip: scan it from the board or a 74HC595.",
    "csv_displays"
  ],
  [
    "csv_led_matrix_bicolor_8x8",
    "LED matrix, bicolor 8x8",
    "Red and green tại every dot, 24 legs: both on is orange.",
    "csv_displays"
  ],
  [
    "csv_rgb_led_matrix_panel_64x32_hub75",
    "RGB LED matrix panel, 64x32 HUB75",
    "The 2048-LED sign panel: no memory of its own, so Adafruit_Protomatter scans it row by row.",
    "csv_displays"
  ],
  [
    "csv_nixie_tube_in_14",
    "Nixie tube, IN-14",
    "Ten glowing neon digits in glass: 170 V through a resistor on the anode, and ground on the digit you want.",
    "csv_displays"
  ],
  [
    "csv_nixie_driver_k155id1_sn74141",
    "Nixie driver, K155ID1 / SN74141",
    "The chip made for Nixie tubes: a BCD digit in, that cathode pulled tới ground; 10 to 15 blank the tube.",
    "csv_displays"
  ],
  [
    "csv_nixie_power_supply_170_v",
    "Nixie power supply, 170 V",
    "A little boost board that turns 12 V into the 170 V a Nixie tube needs, about 15 mA of it.",
    "csv_power"
  ],
  [
    "csv_led_cube_8x8x8",
    "LED cube, 8x8x8",
    "512 LEDs on 64 column and 8 layer pins: scan one layer at a time from 74HC595s and see a steady 3D picture.",
    "csv_displays"
  ],
  [
    "csv_dekatron_counting_tube_gc10b",
    "Dekatron counting tube, GC10B",
    "A 1950s neon counting tube on a 5 V driver: pulse the two guides and the glow steps round ten cathodes.",
    "csv_displays"
  ],
  [
    "csv_bien_tro_truot",
    "Biến trở trượt",
    "The same track laid out straight, with a knob you push along it.",
    "csv_misc"
  ],
  [
    "csv_sim_racing_pedal_pot",
    "Sim racing pedal (pot)",
    "A throttle, clutch or brake with a 10 k pot on its pivot, as in a G29 set. OUT never reaches the rails.",
    "csv_controls"
  ],
  [
    "csv_module_cam_bien_quang_tro",
    "Module cảm biến quang trở",
    "The LDR on a board with a comparator: an analog level, and a digital output set by its trimmer.",
    "csv_ic"
  ],
  [
    "csv_module_cam_bien_nhiet_do_ntc",
    "Module cảm biến nhiệt độ NTC",
    "A 10 k thermistor in a divider on a little board: an analog voltage that falls as it warms.",
    "csv_misc"
  ],
  [
    "csv_light_sensor_bh1750",
    "Light sensor, BH1750",
    "A light meter on I2C that answers in lux: the count is lux times 1.2, with no calibration.",
    "csv_sensors"
  ],
  [
    "csv_temperature_sensor_lm35",
    "Temperature sensor, LM35",
    "Ten millivolts a degree from zero, no offset. Needs 4 V, so a 3.3 V board is out of its datasheet.",
    "csv_mcu"
  ],
  [
    "csv_temperature_sensor_lm34_fahrenheit",
    "Temperature sensor, LM34 (Fahrenheit)",
    "10 mV a degree Fahrenheit from 0 V tại 0 F, the LM35 for American dự án: 770 mV is 77 F.",
    "csv_sensors"
  ],
  [
    "csv_temperature_sensor_ad22103",
    "Temperature sensor, AD22103",
    "Ratiometric analog thermometer for 3.3 V boards: 250 mV tại 0 C plus 28 mV a degree, scaling with its supply.",
    "csv_power"
  ],
  [
    "csv_temperature_sensor_mcp9700",
    "Temperature sensor, MCP9700",
    "Analog temperature sensor in TO-92: 500 mV tại 0 C and 10 mV per degree (MCP9700), or 400 mV and 19.5 mV per degree (MCP9701).",
    "csv_sensors"
  ],
  [
    "csv_nhiet_ke_hong_ngoai_mlx90614",
    "Nhiệt kế hồng ngoại MLX90614",
    "Reads the temperature of what it points at, and its own, over SMBus at 0x5A.",
    "csv_misc"
  ],
  [
    "csv_camera_nhiet_amg8833",
    "Camera nhiệt AMG8833",
    "An 8x8 grid of temperatures ten times a second over I2C at 0x69.",
    "csv_misc"
  ],
  [
    "csv_thermal_camera_mlx90640",
    "Thermal camera, MLX90640",
    "A 32x24 thermal camera on I2C at 0x33: 768 raw pixels in two subpages and an EEPROM calibration.",
    "csv_comm"
  ],
  [
    "csv_humidity_sensor_aht20",
    "Humidity sensor, AHT20",
    "Temperature and humidity over I2C tại 0x38, one 80 ms measurement at a time.",
    "csv_sensors"
  ],
  [
    "csv_temp_and_humidity_dht20",
    "Temp and humidity, DHT20",
    "The DHT11’s I2C successor: an AHT20 inside a DHT case tại 0x38, 80 ms a reading with a CRC, for DHT20.h.",
    "csv_sensors"
  ],
  [
    "csv_humidity_sensor_am2320",
    "Humidity sensor, AM2320",
    "Temperature and humidity over I2C at 0x5C, woken by its address, CRC-16 checked, for Adafruit_AM2320.h.",
    "csv_sensors"
  ],
  [
    "csv_temperature_and_humidity_dht22",
    "Temperature and humidity, DHT22",
    "Measures temperature and humidity on one wire, forty bits and a checksum. Drag the two sliders for the weather it reads.",
    "csv_misc"
  ],
  [
    "csv_waterproof_ultrasonic_jsn_sr04t",
    "Waterproof ultrasonic, JSN-SR04T",
    "A sealed probe on a cable, 20 cm to 6 m: HC-SR04 style TRIG and ECHO or 9600 baud frames, for NewPing.h.",
    "csv_sensors"
  ],
  [
    "csv_sonar_range_finder_lv_maxsonar_ez1",
    "Sonar range finder, LV-MaxSonar-EZ1",
    "MaxBotix ultrasonic range finder, 6 to 254 inches every 49 ms, three ways at once: analog (Vcc/512 per inch), pulse width (147 us per inch) and inverted serial.",
    "csv_sensors"
  ],
  [
    "csv_ultrasonic_distance_srf05",
    "Ultrasonic distance, SRF05",
    "Ultrasonic ranger, 1 cm to 4 m, 58 us a centimeter, with a one-pin mode: tie MODE to 0V and the echo comes back on TRIG.",
    "csv_sensors"
  ],
  [
    "csv_waterproof_ultrasonic_a01nyub_7_5_m",
    "Waterproof ultrasonic, A01NYUB (7.5 m)",
    "DFRobot’s sealed ultrasonic for tanks and bins, 28 cm to 7.5 m, as a 9600 baud frame every 100 ms.",
    "csv_sensors"
  ],
  [
    "csv_digital_distance_sensor_10_cm_sharp_gp2y0d",
    "Digital distance sensor 10 cm, Sharp GP2Y0D810",
    "Yes or no, is something within 10 cm: OUT goes low and the red LED lights. 2.7 to 6.2 V, for mini sumo and touchless switches.",
    "csv_sensors"
  ],
  [
    "csv_distance_sensor_us_100",
    "Distance sensor, US-100",
    "Sonar distance, 2 to 450 cm, over 9600 baud serial or as an HC-SR04 style echo, with its own thermometer.",
    "csv_sensors"
  ],
  [
    "csv_inductive_sensor_lj12a3",
    "Inductive sensor, LJ12A3",
    "An M12 inductive proximity switch on 6 to 36 V: its NPN output sinks while iron is within 4 mm of its face.",
    "csv_sensors"
  ],
  [
    "csv_through_beam_sensor_e3f2",
    "Through-beam sensor, E3F2",
    "An M18 emitter and receiver on 10 to 30 V: its NPN output switches as anything breaks the beam, Light-ON or Dark-ON.",
    "csv_sensors"
  ],
  [
    "csv_tank_level_probe_4_20ma",
    "Tank level probe, 4-20mA",
    "A submersible probe for 0 to 5 m of water on a two-wire 4-20 mA loop: 250 ohm turns it into 1 to 5 V for an ADC.",
    "csv_sensors"
  ],
  [
    "csv_photogate_vernier",
    "Photogate, Vernier",
    "An IR beam across a 75 mm gap: SIG goes low while a flag cuts it, timed to the microsecond.",
    "csv_sensors"
  ],
  [
    "csv_pendulum_timer",
    "Pendulum timer",
    "A pendulum swinging through a photogate: the readout is the full period, exact even for wide swings.",
    "csv_sensors"
  ],
  [
    "csv_force_sensor_vernier",
    "Force sensor, Vernier",
    "A strain gauge beam with a hook: ±10 or ±50 N as 0 tới 5 V, 2.5 V tại zero, for analogRead and Hooke's law.",
    "csv_mcu"
  ],
  [
    "csv_spring_scale_lab",
    "Spring scale lab",
    "A spring and a mass on a Vernier force sensor: read the weight, or let it bounce and time the period for k.",
    "csv_sensors"
  ],
  [
    "csv_smart_pulley_vernier",
    "Smart pulley, Vernier",
    "A ten-spoke pulley on a photogate as an Atwood machine: a pulse for every 0.015 m of string.",
    "csv_sensors"
  ],
  [
    "csv_picket_fence_drop",
    "Picket fence drop",
    "Eight black bars dropped through a photogate: the bars come faster as it falls, and the times give g.",
    "csv_sensors"
  ],
  [
    "csv_sound_detector_sparkfun",
    "Sound detector, SparkFun",
    "A microphone with an amplifier and three outputs: AUDIO, an ENVELOPE you can analogRead for loudness, and a GATE that goes high on sound.",
    "csv_sensors"
  ],
  [
    "csv_temperature_probe_ds18b20_waterproof",
    "Temperature probe, DS18B20 waterproof",
    "The DS18B20 sealed in a steel tube on a cable, for water, soil and fridges. Same 1-Wire chip: red VDD, black GND, yellow DQ, 4k7 to VDD.",
    "csv_sensors"
  ],
  [
    "csv_bucket_rain_counter_reed_switch",
    "Bucket rain counter, reed switch",
    "The weather kit's rain gauge bucket on its own: a reed switch that closes once per 0.2794 mm of rain. Count it on an interrupt.",
    "csv_sensors"
  ],
  [
    "csv_air_quality_sensor_sensirion_sen55",
    "Air quality sensor, Sensirion SEN55",
    "Particles, humidity, temperature, VOC and NOx in one box at I2C 0x69: read with Sensirion's SensirionI2CSen5x.h. SEL to GND.",
    "csv_sensors"
  ],
  [
    "csv_water_leak_rope_sensing_cable",
    "Water leak rope, sensing cable",
    "Two steel wires in a braided rope that conduct where it lies in water. A 1 M pull-up on an analog pin reads it: dry near 1023, wet far lower.",
    "csv_sensors"
  ],
  [
    "csv_doppler_radar_hb100_10_525_ghz",
    "Doppler radar, HB100 10.525 GHz",
    "A 10.525 GHz doppler radar: anything moving toward it shows on IF as 19.49 Hz per km/h, only microvolts big. Pair it with the LM358 amplifier.",
    "csv_sensors"
  ],
  [
    "csv_hb100_amplifier_lm358",
    "HB100 amplifier, LM358",
    "The HB100's two-stage LM358 amplifier: a gain of about 12 000 around half the supply, so an Uno can count the doppler frequency on A0.",
    "csv_power"
  ],
  [
    "csv_smart_plug_meter_hlw8012",
    "Smart plug meter, HLW8012",
    "The energy meter chip in a Sonoff POW: watts as pulses on CF, amps or volts on CF1, for HLW8012.h.",
    "csv_ic"
  ],
  [
    "csv_tilt_switch_module_ky_020",
    "Tilt switch module, KY-020",
    "A KY-020 ball tilt module: an SW-520D style can with a ball inside and a 10 k resistor. Standing up, the ball closes the contacts and S is low; tipped, S goes high. Click to tip it.",
    "csv_sensors"
  ],
  [
    "csv_heartbeat_sensor_ky_039",
    "Heartbeat sensor, KY-039",
    "A KY-039 heartbeat sensor: an IR LED and a phototransistor with a fingertip between them. S sits high with a finger on it and rises a few hundredths of a volt with each beat. Drag the heart rate; far left is no finger.",
    "csv_sensors"
  ],
  [
    "csv_power_monitor_cse7766",
    "Power monitor, CSE7766",
    "The energy meter chip in the Sonoff POW R2: volts, amps and watts as 4800 baud frames, the way ESPHome reads it.",
    "csv_ic"
  ],
  [
    "csv_single_phase_energy_meter_atm90e26",
    "Single-phase energy meter, ATM90E26",
    "A single-phase energy meter IC over SPI: mains volts, amps, watts, power factor, frequency and kWh, with IRQ, WarnOut and pulse outputs.",
    "csv_sensors"
  ],
  [
    "csv_cam_bien_do_thoi_gian_bay_vl53l0x",
    "Cảm biến đo thời gian bay VL53L0X",
    "Times a pulse of laser light to the target and back: millimeters over I2C, up to about 1.2 m.",
    "csv_sensors"
  ],
  [
    "csv_lidar_tf_luna",
    "Lidar, TF-Luna",
    "A lidar to 8 m: pin 5 picks 115200 baud serial frames or I2C at 0x10, with strength and chip temperature.",
    "csv_sensors"
  ],
  [
    "csv_cam_bien_khoang_cach_hong_ngoai_sharp_gp2y",
    "Cảm biến khoảng cách hồng ngoại, Sharp GP2Y0A21",
    "10 to 80 cm by triangulation: VO falls from 2.3 V at 10 cm tới 0.4 V tại 80, a reading every 38 ms. Also the GP2Y0A02, GP2Y0A41 and GP2Y0A710.",
    "csv_misc"
  ],
  [
    "csv_max30102_pulse_oximeter",
    "MAX30102 pulse oximeter",
    "Red and infrared light through a fingertip: the pulse and the blood oxygen, over I2C.",
    "csv_sensors"
  ],
  [
    "csv_pulse_oximeter_max30101_green_led",
    "Pulse oximeter, MAX30101 (green LED)",
    "The MAX30102 with a third, green LED for heart rate: same registers at 0x57, slot code 3 reads green.",
    "csv_sensors"
  ],
  [
    "csv_pulse_oximeter_max30100",
    "Pulse oximeter, MAX30100",
    "Older sibling of the MAX30102: heart rate and SpO2 on the RCWL-0530, read with MAX30100_PulseOximeter.h. For learning, not diagnosis.",
    "csv_sensors"
  ],
  [
    "csv_cam_bien_nhip_tim",
    "Cảm biến nhịp tim",
    "A green LED and a light sensor on a fingertip: the pulse as a wave on S, centered on half the supply.",
    "csv_power"
  ],
  [
    "csv_heart_monitor_ecg_ad8232",
    "Heart monitor (ECG), AD8232",
    "Three electrodes and a gain of 1100: a synthetic heartbeat on OUTPUT for analogRead and the Serial Plotter, with lead-off pins.",
    "csv_sensors"
  ],
  [
    "csv_muscle_sensor_myoware",
    "Muscle sensor, MyoWare",
    "Flex and ENV climbs: a gain of 200 on the muscle’s EMG, rectified and smoothed. The muscle is a slider. For learning, not diagnosis.",
    "csv_sensors"
  ],
  [
    "csv_ecg_and_respiration_front_end_ads1292r",
    "ECG and respiration front end, ADS1292R",
    "ProtoCentral’s two-channel ECG board: the heartbeat on channel 2, breathing on channel 1, 24 bits over SPI with DRDY and lead-off detection.",
    "csv_sensors"
  ],
  [
    "csv_cam_bien_cu_dong_apds_9960",
    "Cảm biến cử động APDS-9960",
    "Light, color, proximity and hand swipes from one little chip, over I2C.",
    "csv_sensors"
  ],
  [
    "csv_apds_9930_light_and_proximity_sensor",
    "APDS-9930 light and proximity sensor",
    "Ambient light in lux and a hand’s proximity at I2C 0x39, INT low past a threshold: the Keyestudio kit’s optical proximity lesson.",
    "csv_sensors"
  ],
  [
    "csv_gesture_sensor_paj7620",
    "Gesture sensor, PAJ7620",
    "Nine hand gestures, up to wave, as flags over I2C at 0x73, with an INT pin, for RevEng_PAJ7620 or DFRobot.",
    "csv_sensors"
  ],
  [
    "csv_mini_pir_motion_am312",
    "Mini PIR motion, AM312",
    "A tiny three-pin PIR with a fixed 2.3 s hold and block, 2.7 to 12 V in, 3.0 V out, for digitalRead().",
    "csv_sensors"
  ],
  [
    "csv_mini_pir_motion_sensor_hc_sr505",
    "Mini PIR motion sensor, HC-SR505",
    "The long mini PIR: OUT goes to 3.3 V on movement and holds 8 s after it stops. 4.5 to 20 V, nothing to adjust.",
    "csv_sensors"
  ],
  [
    "csv_cam_bien_chuyen_dong_vi_song",
    "Cảm biến chuyển động vi sóng",
    "A microwave radar that sees movement through plastic and thin walls. OUT holds 3.3 V for two seconds after.",
    "csv_sensors"
  ],
  [
    "csv_cong_tac_luoi_ga_reed",
    "Công tắc lưỡi gà (reed)",
    "Two blades in glass that snap shut when a magnet comes near. Drag the magnet along it.",
    "csv_sensors"
  ],
  [
    "csv_door_and_window_contact_mc_38",
    "Door and window contact, MC-38",
    "The white wired alarm contact: a reed block for the frame, a magnet for the door, and COM, NC and NO leads. Drag the door open.",
    "csv_sensors"
  ],
  [
    "csv_cam_bien_hall_a3144",
    "Cảm biến Hall, A3144",
    "A south pole near the face pulls OUT low. It needs a pull-up and ignores the north pole.",
    "csv_sensors"
  ],
  [
    "csv_hall_effect_latch_us1881",
    "Hall effect latch, US1881",
    "Hall effect latch: a south pole pulls OUT low and it stays low until a north pole lets it go. Open drain, 3.5 to 24 V, for motors, encoders and RPM.",
    "csv_sensors"
  ],
  [
    "csv_hall_effect_switch_drv5032_low_power",
    "Hall effect switch, DRV5032 (low power)",
    "A microamp Hall switch: a magnet pulls OUT low, checked 20 or 5 times a second, so it runs for years on a coin cell.",
    "csv_sensors"
  ],
  [
    "csv_hall_sensor_49e_linear",
    "Hall sensor, 49E linear",
    "An analog Hall sensor: half the supply with no field, up 1.4 mV a gauss for a south pole and down for a north.",
    "csv_power"
  ],
  [
    "csv_cam_bien_ngat_quang_dang_khe",
    "Cảm biến ngắt quang, dạng khe",
    "A beam across a slot. Spin the encoder wheel through it and count the pulses.",
    "csv_drivers"
  ],
  [
    "csv_ir_speed_sensor_module_h2010_lm393",
    "IR speed sensor module (H2010, LM393)",
    "A slotted IR switch and an LM393 on one board: count the slots of a wheel to get its speed.",
    "csv_sensors"
  ],
  [
    "csv_touch_sensor_ttp223",
    "Touch sensor, TTP223",
    "A finger on the pad drives SIG high within 60 ms. No pull-up, no bounce.",
    "csv_sensors"
  ],
  [
    "csv_touch_keypad_ttp224",
    "Touch keypad, TTP224",
    "Four touch pads on a red board: a finger drives its OUT high, 200 ms for the first touch, 100 ms after.",
    "csv_sensors"
  ],
  [
    "csv_cam_ung_dien_dung_mpr121",
    "Cảm ứng điện dung, MPR121",
    "Twelve touch electrodes on I2C tại 0x5A: a status bit each, and IRQ low when they change.",
    "csv_sensors"
  ],
  [
    "csv_touch_keypad_ttp229_16_key",
    "Touch keypad, TTP229 16-key",
    "Sixteen touch pads on two wires: clock SCL and each pulse puts the next key on SDO, low while touched. Link TP2 for 16 keys.",
    "csv_sensors"
  ],
  [
    "csv_touch_panel_gt911",
    "Touch panel, GT911",
    "A capacitive touch panel on a Goodix GT911 tại 0x5D or 0x14: press the glass, read the point over I2C.",
    "csv_sensors"
  ],
  [
    "csv_resistive_touch_tsc2007",
    "Resistive touch, TSC2007",
    "A resistive touch panel on a TSC2007 controller: 12-bit X, Y and pressure over I2C, INT low while pressed.",
    "csv_sensors"
  ],
  [
    "csv_touch_panel_ft6236",
    "Touch panel, FT6236",
    "A capacitive touch panel with its controller on I2C: where the finger is, for Adafruit_FT6206.",
    "csv_sensors"
  ],
  [
    "csv_touch_controller_cst816s_round",
    "Touch controller, CST816S round",
    "The touch chip under round GC9A01 screens: taps, swipes and long presses over I2C, and a nap after two seconds.",
    "csv_sensors"
  ],
  [
    "csv_touch_keys_at42qt1070",
    "Touch keys, AT42QT1070",
    "Seven capacitive touch keys over I2C at 0x1B with per-key thresholds, signal and reference counts, for the Adafruit AT42QT1070 breakout.",
    "csv_sensors"
  ],
  [
    "csv_touch_keys_cap1188",
    "Touch keys, CAP1188",
    "Eight capacitive touch keys over I2C at 0x29 with delta counts, per-key thresholds and an interrupt flag, for Adafruit_CAP1188.h.",
    "csv_sensors"
  ],
  [
    "csv_fingerprint_sensor_r30x_as608",
    "Fingerprint sensor, R30x / AS608",
    "An optical sensor with its own template library on serial at 57600 baud: image, search, enroll.",
    "csv_sensors"
  ],
  [
    "csv_fingerprint_module_gt_521f52",
    "Fingerprint module, GT-521F52",
    "SparkFun’s fingerprint scanner: 12-byte packets at 9600 baud to light it, enroll a finger in three captures and identify it among 3000.",
    "csv_sensors"
  ],
  [
    "csv_mang_cam_ung",
    "Màng cảm ứng",
    "A piece of foil for the CapacitiveSensor library. A finger adds about 100 pF, and the count climbs.",
    "csv_misc"
  ],
  [
    "csv_bo_nhan_xu_ch_926",
    "Bộ nhận xu, CH-926",
    "On 12 V, a burst of pulses on COIN for each coin it knows, pulling the line low for each.",
    "csv_sensors"
  ],
  [
    "csv_soil_moisture_sensor_capacitive",
    "Soil moisture sensor, capacitive",
    "No metal in the soil: a capacitor in a stake. Wetter reads lower, which surprises everybody.",
    "csv_sensors"
  ],
  [
    "csv_npk_7_in_1_soil_sensor",
    "NPK 7-in-1 soil sensor",
    "Soil moisture, temperature, EC, pH, nitrogen, phosphorus and potassium over RS-485 Modbus, via a MAX485.",
    "csv_sensors"
  ],
  [
    "csv_cam_bien_dien_dan_da_gsr",
    "Cảm biến điện dẫn da (GSR)",
    "Two finger straps and an op-amp: sweatier skin conducts more, and the reading falls.",
    "csv_sensors"
  ],
  [
    "csv_air_quality_sensor_mq_135",
    "Air quality sensor, MQ-135",
    "An MQ-135 air quality sensor on an LM393 board. It reacts to NH3, CO2, alcohol, benzene and more and cannot tell them apart; CO2 is read above the air’s own. It reads high while it warms up. Drag the slider to let gas in.",
    "csv_sensors"
  ],
  [
    "csv_alcohol_sensor_mq_3",
    "Alcohol sensor, MQ-3",
    "An MQ-3 alcohol sensor on an LM393 board. It reads in mg/L, as its datasheet does. It reads high while it warms up. Drag the slider to let gas in.",
    "csv_sensors"
  ],
  [
    "csv_carbon_monoxide_sensor_mq_7",
    "Carbon monoxide sensor, MQ-7",
    "An MQ-7 carbon monoxide sensor on an LM393 board. Its 5 V / 1.4 V heater cycle is not simulated: the board holds the heater at 5 V and the model reads the datasheet’s CO curve throughout. It reads high while it warms up. Drag the slider to let gas in.",
    "csv_sensors"
  ],
  [
    "csv_methane_sensor_mq_4",
    "Methane sensor, MQ-4",
    "An MQ-4 methane (natural gas) sensor on an LM393 board. It reads high while it warms up. Drag the slider to let gas in.",
    "csv_sensors"
  ],
  [
    "csv_lpg_and_natural_gas_sensor_mq_5",
    "LPG and natural gas sensor, MQ-5",
    "An MQ-5 LPG and natural gas sensor on an LM393 board. It reads high while it warms up. Drag the slider to let gas in.",
    "csv_sensors"
  ],
  [
    "csv_lpg_sensor_mq_6",
    "LPG sensor, MQ-6",
    "An MQ-6 LPG (propane and butane) sensor on an LM393 board. It reads high while it warms up. Drag the slider to let gas in.",
    "csv_sensors"
  ],
  [
    "csv_hydrogen_sensor_mq_8",
    "Hydrogen sensor, MQ-8",
    "An MQ-8 hydrogen sensor on an LM393 board. It reads high while it warms up. Drag the slider to let gas in.",
    "csv_sensors"
  ],
  [
    "csv_co_and_flammable_gas_sensor_mq_9",
    "CO and flammable gas sensor, MQ-9",
    "An MQ-9 CO and flammable gas sensor on an LM393 board. Its 5 V / 1.5 V heater cycle is not simulated: the board holds the heater at 5 V and the model reads the datasheet’s CO curve throughout. It reads high while it warms up. Drag the slider to let gas in.",
    "csv_sensors"
  ],
  [
    "csv_ozone_sensor_mq_131",
    "Ozone sensor, MQ-131",
    "An MQ-131 ozone sensor (low concentration, ppb) on an LM393 board. Ozone raises its resistance, so AO falls as ozone rises. It reads high while it warms up. Drag the slider to let gas in.",
    "csv_sensors"
  ],
  [
    "csv_hydrogen_sulfide_sensor_mq_136",
    "Hydrogen sulfide sensor, MQ-136",
    "An MQ-136 hydrogen sulfide sensor on an LM393 board. It also answers to ammonia and CO, and cannot tell them apart. It reads high while it warms up. Drag the slider to let gas in.",
    "csv_sensors"
  ],
  [
    "csv_ammonia_sensor_mq_137",
    "Ammonia sensor, MQ-137",
    "An MQ-137 ammonia sensor on an LM393 board. It reads high while it warms up. Drag the slider to let gas in.",
    "csv_sensors"
  ],
  [
    "csv_sound_sensor_ky_038",
    "Sound sensor, KY-038",
    "A microphone with no amplifier. Claps light it; talking barely moves it. Press clap.",
    "csv_sensors"
  ],
  [
    "csv_i2s_microphone_inmp441",
    "I2S microphone, INMP441",
    "A microphone with its own 24-bit converter, read over I2S by an ESP32: -26 dBFS at 94 dB SPL, from a synthetic tone, noise or voice.",
    "csv_mcu"
  ],
  [
    "csv_audio_adc_pcm1808_module",
    "Audio ADC, PCM1808 module",
    "TI’s 24-bit stereo audio ADC on the purple module: line in on L and R, I2S or left-justified out. Needs a system clock on SCK (256 fs) from the board.",
    "csv_sensors"
  ],
  [
    "csv_electret_microphone",
    "Electret microphone",
    "A capsule with a JFET inside: feed it through 2.2 k and sound makes -44 dBV a pascal on OUT.",
    "csv_sensors"
  ],
  [
    "csv_mic_amplifier_max9814",
    "Mic amplifier, MAX9814",
    "A microphone with 40 to 60 dB of gain and an AGC that holds a shout to 1.6 V p-p, around 1.23 V on OUT.",
    "csv_sensors"
  ],
  [
    "csv_mic_amplifier_max4466",
    "Mic amplifier, MAX4466",
    "A microphone with an adjustable 25x to 125x amplifier, no AGC, around half the supply on OUT: the Adafruit board for sound level meters and voice recorders.",
    "csv_power"
  ],
  [
    "csv_i2s_microphone_sph0645",
    "I2S microphone, SPH0645",
    "Adafruit’s I2S MEMS mic for an ESP32: 18-bit samples, -26 dBFS tại 94 dB SPL, data on BCLK’s rising edge.",
    "csv_mcu"
  ],
  [
    "csv_big_sound_sensor_ky_037",
    "Big sound sensor, KY-037",
    "A KY-037 sound sensor: the KY-038 board with the bigger 10 mm capsule, 2 dB more sensitive, and still no amplifier. A clap pulses DO high. Drag the level or press clap.",
    "csv_sensors"
  ],
  [
    "csv_i2s_microphone_ics_43434",
    "I2S microphone, ICS-43434",
    "TDK’s 24-bit I2S microphone on Adafruit’s breakout: sound as numbers straight into an ESP32, left or right slot.",
    "csv_mcu"
  ],
  [
    "csv_cam_bien_lua",
    "Cảm biến lửa",
    "An infrared eye on a comparator board. DO goes low when a flame comes within half a meter.",
    "csv_sensors"
  ],
  [
    "csv_cam_bien_mua",
    "Cảm biến mưa",
    "A plate of interleaved traces. Rain on it and AO falls; past the trimmer DO goes low.",
    "csv_sensors"
  ],
  [
    "csv_water_level_sensor",
    "Water level sensor",
    "Bare traces and a transistor: S jumps the moment the tip gets wet and creeps up after.",
    "csv_sensors"
  ],
  [
    "csv_liquid_level_xkc_y25_v",
    "Liquid level, XKC-Y25-V",
    "Senses liquid through a plastic tank wall, no hole: OUT high or low by its MODE wire, half a second late.",
    "csv_misc"
  ],
  [
    "csv_cam_bien_luu_luong_nuoc_yf_s201",
    "Cảm biến lưu lượng nước, YF-S201",
    "A pinwheel and a Hall sensor in a pipe: SIG pulses 7.5 times a second per liter a minute. Also the YF-S401, YF-B10 and YF-DN50.",
    "csv_sensors"
  ],
  [
    "csv_dong_sensor_tcrt5000",
    "Dòng sensor, TCRT5000",
    "An infrared LED and eye side by side. Low over white, high over the black line.",
    "csv_sensors"
  ],
  [
    "csv_reflective_optical_sensor_cny70",
    "Reflective optical sensor, CNY70",
    "Vishay’s infrared LED and phototransistor in one cube: read it with analogRead() through a pull-up, low over white, high over black.",
    "csv_sensors"
  ],
  [
    "csv_reflectance_sensor_pololu_qtr_1a",
    "Reflectance sensor, Pololu QTR-1A",
    "One QRE1113 IR sensor on a tiny red board: an analog OUT near 0 V over white and near VIN over a black line. Read it with analogRead().",
    "csv_sensors"
  ],
  [
    "csv_do_line_5_kenh",
    "Dò line 5 kênh",
    "Five TCRT5000s in a row on one board, the robot car's eyes. Each output is high over the black line.",
    "csv_sensors"
  ],
  [
    "csv_cam_bien_vat_can_fc_51",
    "Cảm biến vật cản, FC-51",
    "An IR LED and receiver on a comparator board. OUT goes low when something comes within about 13 cm, closer for black.",
    "csv_comm"
  ],
  [
    "csv_vibration_sensor_sw_420",
    "Vibration sensor, SW-420",
    "A vibration switch on a comparator board. DO is low when still and pulses high for a knock, so a sketch takes the first edge.",
    "csv_sensors"
  ],
  [
    "csv_knock_sensor_ky_031",
    "Knock sensor, KY-031",
    "A KY-031 knock module: a spring switch and a 10 k resistor. A knock makes the spring touch its pin a few times in 30 ms, and S pulses low. Press knock or shake.",
    "csv_sensors"
  ],
  [
    "csv_spring_vibration_switch_sw_18010p",
    "Spring vibration switch, SW-18010P",
    "An SW-18010P spring vibration switch, normally open. A knock makes the spring touch its center pin for a few milliseconds at a time. Press knock or shake.",
    "csv_sensors"
  ],
  [
    "csv_mercury_tilt_switch_ky_017",
    "Mercury tilt switch, KY-017",
    "A KY-017 mercury tilt module: a drop of mercury in a glass bulb and a 10 k resistor. Tipped, the drop closes the contacts and S goes low. Click to tip it.",
    "csv_sensors"
  ],
  [
    "csv_button_module_ky_004",
    "Button module, KY-004",
    "A KY-004 button module: a tactile switch and a 10 k resistor. S is high, and low while it is held. Press and hold it.",
    "csv_controls"
  ],
  [
    "csv_mini_reed_switch_ky_021",
    "Mini reed switch, KY-021",
    "A KY-021 mini reed module: a reed switch and a 10 k resistor. A magnet closes it and S goes low; it lets go only a little further out. Drag the magnet.",
    "csv_sensors"
  ],
  [
    "csv_reed_switch_module_ky_025",
    "Reed switch module, KY-025",
    "A KY-025 reed module: a reed switch on an LM393 board. AO is two levels, high with no magnet and low with one; DO goes high on the magnet. Drag the magnet.",
    "csv_sensors"
  ],
  [
    "csv_linear_hall_sensor_ky_024",
    "Linear Hall sensor, KY-024",
    "A KY-024 linear Hall module: a 49E on an LM393 board. AO follows the field from half the supply; DO goes high past the trimmer, for one pole only. Drag the magnet, click to flip it.",
    "csv_power"
  ],
  [
    "csv_analog_hall_sensor_ky_035",
    "Analog Hall sensor, KY-035",
    "A KY-035 analog Hall module: a bare 49E, so S sits at half the supply and moves 1.4 mV a gauss on 5 V, up for a south pole. Drag the magnet, click to flip it.",
    "csv_power"
  ],
  [
    "csv_hall_magnetic_sensor_ky_003",
    "Hall magnetic sensor, KY-003",
    "A KY-003 Hall switch module: an A3144 with its own 10 k pull-up, so S reads high, and low with its lamp lit while a south pole is within about 10 mm. Drag the magnet, click to flip it.",
    "csv_sensors"
  ],
  [
    "csv_digital_temperature_module_ky_028",
    "Digital temperature module, KY-028",
    "A KY-028 digital temperature module: a 10 k NTC on an LM393 board. AO falls as it warms; DO goes high when it is warmer than the trimmer. Drag the slider.",
    "csv_controls"
  ],
  [
    "csv_touch_wire_sensor_ky_036",
    "Touch wire sensor, KY-036",
    "Touch the wire and your body's mains hum switches a Darlington: DO pulses high at 50 or 60 Hz.",
    "csv_sensors"
  ],
  [
    "csv_ambient_light_sensor_temt6000",
    "Ambient light sensor, TEMT6000",
    "A TEMT6000 ambient light sensor: a phototransistor over 10 k, so SIG is 5 mV a lux on 5 V (50 uA at 100 lux, from the datasheet). Drag the light.",
    "csv_sensors"
  ],
  [
    "csv_analog_rotation_sensor",
    "Analog rotation sensor",
    "An analog rotation sensor (Keyestudio, DFRobot): a 10 k pot across + and -, its wiper on S, so S is 0 to the supply as it turns. Drag the knob up or down.",
    "csv_power"
  ],
  [
    "csv_steam_sensor",
    "Steam sensor",
    "A steam sensor (Keyestudio): bare comb traces that steam or a breath fogs, so S rises with the wet. Keyestudio gives no figures, so the curve is the water-level board’s. Drag the slider.",
    "csv_sensors"
  ],
  [
    "csv_ir_proximity_switch_e18_d80nk",
    "IR proximity switch, E18-D80NK",
    "An E18-D80NK IR proximity switch: an NPN open-collector output that pulls OUT low while something is within its range screw, 40 cm here. It needs a pull-up. Drag the target.",
    "csv_sensors"
  ],
  [
    "csv_load_cell_with_hx711",
    "Load cell with HX711",
    "A 24-bit converter with a bar load cell, or your own cell on E+ E- A- A+. Clock SCK and it hands you grams.",
    "csv_sensors"
  ],
  [
    "csv_load_cell_bar_tal220f",
    "Load cell, bar (TAL220F)",
    "The bare aluminum bar on four wires: a strain gauge bridge, 1 mV per volt at full load. Bring your own amp.",
    "csv_sensors"
  ],
  [
    "csv_mach_hx711_chan_noi_cau",
    "Mạch HX711, chân nối cầu",
    "The green HX711 load cell amplifier with E+ E- A- A+ B- B+ free for your own bridge: a load cell or strain gauges.",
    "csv_sensors"
  ],
  [
    "csv_strain_gauge_bf350_3aa",
    "Strain gauge, BF350-3AA",
    "A 350 Ω foil strain gauge: its resistance rises 2.1 x the stretch. Glue it on, wire a quarter bridge and read it with an HX711.",
    "csv_sensors"
  ],
  [
    "csv_load_cell_adc_nau7802_qwiic_scale",
    "Load cell ADC, NAU7802 Qwiic Scale",
    "A 24-bit I2C load cell amplifier with its bar cell: a kitchen scale on two wires.",
    "csv_sensors"
  ],
  [
    "csv_sim_racing_handbrake",
    "Sim racing handbrake",
    "A drift lever with a magnet and a 49E Hall sensor: OUT climbs from 2.56 to 3.68 V, steepest at the end.",
    "csv_sensors"
  ],
  [
    "csv_h_pattern_gearshift_6_r",
    "H-pattern gearshift, 6+R",
    "Six gears and reverse for sim racing: two pots read the stick, X across the gate and Y forward and back.",
    "csv_controls"
  ],
  [
    "csv_ky_027_magic_light_cup",
    "KY-027 magic light cup",
    "A mercury tilt switch and an LED on one board: tip it to pour light from cup to cup.",
    "csv_sensors"
  ],
  [
    "csv_crash_sensor_module_collision_switch",
    "Crash sensor module (collision switch)",
    "A lever switch on a board with a lamp: S goes low when something bumps it.",
    "csv_sensors"
  ],
  [
    "csv_led_module_keyestudio",
    "LED module, Keyestudio",
    "An LED on a three-pin board with its resistor and a transistor: S high lights it.",
    "csv_ic"
  ],
  [
    "csv_ceramic_piezo_vibration_sensor_keyestudio",
    "Ceramic piezo vibration sensor, Keyestudio",
    "A piezo disc on a board: knock it and S rings with an analog burst, an electronic drum.",
    "csv_sensors"
  ],
  [
    "csv_pulse_sensor_module_keyestudio_ky_039_kind",
    "Pulse sensor module, Keyestudio (KY-039 kind)",
    "An IR LED and a phototransistor round a fingertip: S carries the pulse as a small analog wave.",
    "csv_sensors"
  ],
  [
    "csv_piezo_disc_knock_sensor",
    "Piezo disc knock sensor",
    "A bare piezo disc that makes its own voltage when knocked: across 1 M on an analog pin, a drum pad.",
    "csv_sensors"
  ],
  [
    "csv_dong_sensor_array_pololu_qtr_8a",
    "Dòng sensor array, Pololu QTR-8A",
    "Eight IR reflectance sensors, each an analog voltage: low over white, high over the line. For a Mega’s A0 to A7.",
    "csv_mcu"
  ],
  [
    "csv_dong_sensor_array_pololu_qtr_8rc",
    "Dòng sensor array, Pololu QTR-8RC",
    "Eight IR reflectance sensors read by timing, for QTRSensors: dozens of microseconds on white, milliseconds on black.",
    "csv_sensors"
  ],
  [
    "csv_motor_driver_tb6612fng",
    "Motor driver, TB6612FNG",
    "Two MOSFET H bridges for two motors. STBY must be high, and PWM low is a brake.",
    "csv_drivers"
  ],
  [
    "csv_motor_driver_l9110s",
    "Motor driver, L9110S",
    "Two tiny bridges on one supply. Each output follows its input, and no coast: equal inputs brake.",
    "csv_power"
  ],
  [
    "csv_dc_motor_driver_ta6586",
    "DC motor driver, TA6586",
    "A one-chip H bridge for a DC motor, from two logic pins: forward, backward, brake and standby, on 3 to 14 V.",
    "csv_drivers"
  ],
  [
    "csv_driver_dong_co_kep_mx1508",
    "Driver động cơ kép MX1508",
    "Two small motors on one 2 to 9.6 V supply, four inputs. The L9110S board with a coast.",
    "csv_power"
  ],
  [
    "csv_driver_dong_co_kep_drv8835",
    "Driver động cơ kép DRV8835",
    "Two small motors from 0 to 11 V with the logic on its own VCC, so a 3.3 V board runs them off two AA cells. MODE picks IN/IN or PHASE/ENABLE.",
    "csv_drivers"
  ],
  [
    "csv_drv8871_motor_driver",
    "DRV8871 motor driver",
    "One H bridge, two inputs, no enable and no logic supply: a 3.3 V board drives a 12 V or 24 V motor.",
    "csv_power"
  ],
  [
    "csv_ibt_2_bts7960_motor_driver_43_a",
    "IBT-2 BTS7960 motor driver, 43 A",
    "Two 43 A half bridges and a 5 V buffer: a car seat motor or a scooter motor from an Arduino.",
    "csv_mcu"
  ],
  [
    "csv_xy_160d_dual_motor_driver_7_a",
    "XY-160D dual motor driver, 7 A",
    "Two 7 A MOSFET H bridges with optocoupled inputs: two big gear motors from 3.3 V or 5 V pins, PWM on ENA and ENB.",
    "csv_drivers"
  ],
  [
    "csv_module_quat_l9110",
    "Module quạt L9110",
    "A motor and propeller with its own H bridge: INA high spins it, INB high reverses it.",
    "csv_drivers"
  ],
  [
    "csv_quat_pc_4_chan_pwm",
    "Quạt PC, 4 chân PWM",
    "A 12 V computer fan you can slow down and read back: a duty cycle on PWM sets it, TACH pulses twice a turn.",
    "csv_drivers"
  ],
  [
    "csv_blower_fan_5015_5_v",
    "Blower fan, 5015 5 V",
    "A 5 V radial blower that pushes air out of a side duct, the part cooling fan of 3D printers.",
    "csv_drivers"
  ],
  [
    "csv_pin_aa_pin_cuc_ao_lipo",
    "Pin: AA, pin cúc áo, LiPo",
    "A voltage behind an internal resistance: 1.6 V a fresh AA, 4.2 V a full LiPo, and less once a motor starts.",
    "csv_power"
  ],
  [
    "csv_solar_panel_6_v_1_w",
    "Solar panel, 6 V 1 W",
    "A current source set by the sunlight, 0.2 A in full sun, with its own diode across it: about 7.2 V open.",
    "csv_power"
  ],
  [
    "csv_solar_panel_renogy_100_w",
    "Solar panel, Renogy 100 W",
    "The 100 W 12 V roof panel: 22.3 V open, 5.86 A short, 18.6 V at its peak. Drag the sun and watch it.",
    "csv_power"
  ],
  [
    "csv_victron_mppt_75_15",
    "Victron MPPT 75/15",
    "A SmartSolar solar charger: it finds the panel’s best point and sends VE.Direct text once a second.",
    "csv_power"
  ],
  [
    "csv_current_shunt_100_a_75_mv",
    "Current shunt, 100 A 75 mV",
    "The battery monitor’s 750 micro-ohm: 0.75 mV an amp on its two small screws, up to 100 A.",
    "csv_power"
  ],
  [
    "csv_li_ion_charger_tp4056",
    "Li-ion charger, TP4056",
    "Charges one lithium-ion cell at up to 1 A to 4.2 V. What goes into the cell comes in at the input.",
    "csv_power"
  ],
  [
    "csv_mach_sac_li_ion_2a_tp5100",
    "Mạch sạc Li-ion 2A, TP5100",
    "Switching charger for one cell (4.2 V) or two in series (8.4 V): up to 2 A from 5 to 18 V, about 90 % efficient, red while charging and green when done.",
    "csv_power"
  ],
  [
    "csv_li_ion_charger_mcp73831_breakout",
    "Li-ion charger, MCP73831 breakout",
    "Microchip’s one-cell LiPo charger: constant current set by one resistor, then 4.2 V, with a STAT pin a sketch can read.",
    "csv_power"
  ],
  [
    "csv_charger_bq24074",
    "Charger, BQ24074",
    "Charges a LiPo from USB while OUT runs your project at 4.4 V, then switches it to the cell when USB goes.",
    "csv_power"
  ],
  [
    "csv_pouch_cell_li_po_1s",
    "Pouch cell, Li-Po 1S",
    "A 3.7 V pouch with its protection board: a real rest curve, a charge it keeps, and a cut-off at 2.4 V.",
    "csv_misc"
  ],
  [
    "csv_tp4056_charger_usb_c",
    "TP4056 charger, USB-C",
    "The one-cell lithium charger with a USB-C socket.",
    "csv_power"
  ],
  [
    "csv_fuel_gauge_max17048",
    "Fuel gauge, MAX17048",
    "Reads a LiPo over I2C at 0x36: its voltage, a percent from a LiPo voltage curve, the charge rate and alerts.",
    "csv_power"
  ],
  [
    "csv_ip5306_power_bank_board",
    "IP5306 power bank board",
    "One 18650 cell to 5 V at 2.1 A, charged at 2.1 A from USB. Under 45 mA for 32 s it switches itself off.",
    "csv_power"
  ],
  [
    "csv_battery_fuel_gauge_max17043",
    "Battery fuel gauge, MAX17043",
    "Lithium cell fuel gauge over I2C at 0x36: the cell voltage and a state of charge in percent, for Adafruit_MAX1704X.h.",
    "csv_power"
  ],
  [
    "csv_power_manager_axp192",
    "Power manager, AXP192",
    "The power chip in the M5StickC, Core2 and T-Beam: LiPo charger, six rails to power other parts, a power key and a battery ADC.",
    "csv_power"
  ],
  [
    "csv_power_manager_axp2101",
    "Power manager, AXP2101",
    "The power chip in the T-Beam Supreme and Core2 v1.1: charger, fuel gauge, thirteen rails and power key interrupts, read with XPowersLib.",
    "csv_power"
  ],
  [
    "csv_e_paper_power_chip_tps65186",
    "E-paper power chip, TPS65186",
    "The Inkplate 6’s e-paper power chip: woken and set up over I2C, it brings up the panel’s high voltages and VCOM.",
    "csv_displays"
  ],
  [
    "csv_lipo_charger_usb_dc_solar_with_load_sharin",
    "LiPo charger, USB/DC/solar with load sharing, MCP73871",
    "Charges a LiPo from USB, a 5 V adapter or a solar panel while your project runs from OUT; STAT1, STAT2 and PG say which state it is in.",
    "csv_power"
  ],
  [
    "csv_lipo_fuel_gauge_lc709203f",
    "LiPo fuel gauge, LC709203F",
    "Adafruit’s LiPo gauge at I2C 0x0B: cell voltage, percent and temperature, every word checked with a CRC, and a low-charge alarm on INT.",
    "csv_power"
  ],
  [
    "csv_fuel_gauge_bq27441_g1",
    "Fuel gauge, BQ27441-G1",
    "TI’s one-cell LiPo fuel gauge at I2C 0x55: voltage, percent, mAh left, current and power, with SparkFun’s library and a GPOUT alert.",
    "csv_power"
  ],
  [
    "csv_bo_on_ap",
    "Bộ ổn áp",
    "78xx, 79xx, AMS1117, LD1117, MCP1700, HT7333, AP2112K or AP7361C: holds its output until the input is less than that plus the dropout.",
    "csv_power"
  ],
  [
    "csv_lm317_regulator",
    "LM317 regulator",
    "The LM317 adjustable regulator: OUT sits 1.25 V above ADJ, so Vout = 1.25 V x (1 + R2/R1).",
    "csv_power"
  ],
  [
    "csv_dien_ap_tham_chieu_loai_shunt_tl431",
    "Điện áp tham chiếu loại shunt TL431",
    "A Zener you set with two resistors: it sinks what it takes tới hold REF tại 2.495 V, so Vka = 2.495 V x (1 + R1/R2).",
    "csv_ic"
  ],
  [
    "csv_charge_pump_icl7660",
    "Charge pump, ICL7660",
    "A charge pump: two capacitors and it makes minus the supply, -5 V from 5 V for an op amp, 55 ohm out.",
    "csv_power"
  ],
  [
    "csv_module_buck_converter_lm2596",
    "Module buck converter LM2596",
    "A 150 kHz step-down switcher on a blue board: turn the trimmer to set OUT, and it draws less current than it gives.",
    "csv_power"
  ],
  [
    "csv_mp1584_mini_buck_converter",
    "MP1584 mini buck converter",
    "A thumbnail-sized adjustable step-down converter, up to 3 A.",
    "csv_power"
  ],
  [
    "csv_mini560_5_a_buck_module",
    "Mini560 5 A buck module",
    "A stamp-sized 4 to 18 V in, 5 A step-down module with a synchronous stage: 3.3, 5, 6.4, 9 or 12 V out for a Pi, servos or LEDs.",
    "csv_power"
  ],
  [
    "csv_module_boost_converter_mt3608",
    "Module boost converter MT3608",
    "A 1.2 MHz step-up switcher: turn the trimmer to set VOUT above VIN, and it draws more current than it gives.",
    "csv_power"
  ],
  [
    "csv_li_ion_protection_board",
    "Li-ion protection board",
    "The DW01A board on every lithium pack, or a 2S or 3S board: it cuts the pack off when too full, too empty, or a motor stalls.",
    "csv_drivers"
  ],
  [
    "csv_low_voltage_alarm_lipo",
    "Low-voltage alarm, LiPo",
    "Plugs onto a LiPo, shows the volts, and screams when a cell drops under 3.3 V, before the pack is ruined.",
    "csv_power"
  ],
  [
    "csv_usb_power_bank",
    "USB power bank",
    "5 V from a phone power bank, until it decides the load is too small and switches off after 32 seconds.",
    "csv_power"
  ],
  [
    "csv_battery_shield_v3",
    "Battery shield V3",
    "One or two 18650s with 5 V and 3.3 V out and a switch: the robot kit power board that never sleeps on you.",
    "csv_power"
  ],
  [
    "csv_xl6009_boost_converter_module",
    "XL6009 boost converter module",
    "An adjustable step-up converter, up to 28 V out.",
    "csv_power"
  ],
  [
    "csv_mains_transformer_230_v_or_120_v_to_12_v",
    "Mains transformer, 230 V or 120 V to 12 V",
    "Two windings on one iron core: mains AC in, low-voltage AC out, with nothing joining the two sides. Rectify it for DC.",
    "csv_misc"
  ],
  [
    "csv_dc_jack_and_adapter",
    "DC jack and adapter",
    "A DC barrel jack with a wall adapter in it: 12, 9 or 5 V, center positive, up to its rated current.",
    "csv_misc"
  ],
  [
    "csv_nguon_usb",
    "Nguồn USB",
    "USB power: a 5 V USB-C or micro-USB breakout, or a PD trigger asking a charger for 9 to 20 V.",
    "csv_power"
  ],
  [
    "csv_nguon_dien_ap_dc",
    "Nguồn điện áp DC",
    "A DC voltage source: V+ held the set voltage above V-, floating.",
    "csv_misc"
  ],
  [
    "csv_dc_current_source",
    "DC current source",
    "The textbook circle with an arrow: the set current leaves at I+ whatever voltage that takes. Norton’s half of circuit analysis.",
    "csv_misc"
  ],
  [
    "csv_mains_ac_wall_socket",
    "Mains AC, wall socket",
    "120 V 60 Hz (or your country’s) between L and N, for what a relay or SSR switches.",
    "csv_drivers"
  ],
  [
    "csv_dual_power_supply_v",
    "Dual power supply, ±V",
    "Plus and minus the same voltage around a common ground, for op-amps.",
    "csv_power"
  ],
  [
    "csv_bridge_rectifier_db107",
    "Bridge rectifier, DB107",
    "Four diodes in one package: AC in, DC out, about 1.4 V under the peak.",
    "csv_misc"
  ],
  [
    "csv_screw_terminal_block_2_way",
    "Screw terminal block, 2-way",
    "Two screws on legs that plug into a breadboard, for the wires of a motor or a battery.",
    "csv_power"
  ],
  [
    "csv_screw_terminal_block_3_way",
    "Screw terminal block, 3-way",
    "Three screws on legs that plug into a breadboard.",
    "csv_misc"
  ],
  [
    "csv_bo_mach_mo_rong_gpio_esp32_cua_freenove",
    "Bo mạch mở rộng GPIO ESP32 của Freenove",
    "The base a Freenove ESP32-WROVER plugs into, with every pin in labeled rows on a breadboard and 3.3 V and 5 V rail tabs.",
    "csv_mcu"
  ],
  [
    "csv_logic_level_converter_4_channel_bss138",
    "Logic level converter, 4-channel BSS138",
    "Four bi-directional channels between 3.3 V and 5 V logic, I2C included.",
    "csv_ic"
  ],
  [
    "csv_txs0108e_8_channel",
    "TXS0108E 8-channel",
    "An 8-channel level shifter, 1.8 or 3.3 V to 5 V, with no direction pin, 4k pull-ups and an OE pin.",
    "csv_power"
  ],
  [
    "csv_txb0108_8_channel",
    "TXB0108 8-channel",
    "An 8-channel level shifter that senses direction by itself, 1.2 to 3.6 V to 1.65 to 5.5 V, for push-pull lines: each side drives through about 4k.",
    "csv_ic"
  ],
  [
    "csv_i2c_level_shifter_pca9306",
    "I2C level shifter, PCA9306",
    "A 2-channel I2C level translator: SCL and SDA each through one pass switch, a low passes both ways and each side's pull-up makes its own high.",
    "csv_controls"
  ],
  [
    "csv_xl4015_5_a_buck_converter_module",
    "XL4015 5 A buck converter module",
    "A 5 A step-down module: 8 to 36 V in, the trimmer sets the output below it.",
    "csv_power"
  ],
  [
    "csv_xl6019_buck_boost_converter_module",
    "XL6019 buck-boost converter module",
    "Holds its output whether the input is above it or below it: a battery that sags past 12 V still gives 12 V.",
    "csv_power"
  ],
  [
    "csv_5_v_buck_boost_regulator_pololu_s9v11f5",
    "5 V buck-boost regulator, Pololu S9V11F5",
    "Holds 5 V whether the input is above or below it: 3 to 16 V in, down to 2 V once running, up to 1.5 A, with an EN pin.",
    "csv_power"
  ],
  [
    "csv_tps61023_5_v_boost_board_miniboost",
    "TPS61023 5 V boost board (MiniBoost)",
    "One Li-ion cell or two AA up to 5 V at 1 A, with an EN pin that cuts the output off completely.",
    "csv_power"
  ],
  [
    "csv_pd_trigger_board_zy12pdn",
    "PD trigger board, ZY12PDN",
    "Asks a Power Delivery charger for 5, 9, 12, 15 or 20 V and puts it on two pads.",
    "csv_power"
  ],
  [
    "csv_reverse_battery_protection_p_mosfet",
    "Reverse battery protection, P-MOSFET",
    "A P-channel MOSFET that passes the supply one way around and blocks it the other.",
    "csv_power"
  ],
  [
    "csv_fuse_glass_or_ptc_polyfuse",
    "Fuse, glass or PTC polyfuse",
    "A glass fuse melts open on a fault and stays open until you click in a new one. A PTC polyfuse trips, then resets.",
    "csv_misc"
  ],
  [
    "csv_cn3791_mppt_solar_charger",
    "CN3791 MPPT solar charger",
    "Charges one Li-ion cell from a solar panel, holding the panel at its best voltage so a cloudy day still charges.",
    "csv_power"
  ],
  [
    "csv_ltc4150_coulomb_counter",
    "LTC4150 coulomb counter",
    "A battery fuel gauge: one pulse on INT for every 0.17 mAh in or out, and POL says which way.",
    "csv_power"
  ],
  [
    "csv_ams1117_3_3_regulator_module",
    "AMS1117-3.3 regulator module",
    "A 3.3 V regulator board for 5 V in, with its capacitors and a power lamp.",
    "csv_power"
  ],
  [
    "csv_7805_regulator_module_heat_sink",
    "7805 regulator module, heat sink",
    "A 7805 on a heat sink with its capacitors: 7 to 35 V in, 5 V out.",
    "csv_power"
  ],
  [
    "csv_optocoupler_board_4_channel_pc817",
    "Optocoupler board, 4-channel PC817",
    "Four isolated inputs: a 24 V sensor on one side, a 3.3 V board on the other, light between.",
    "csv_sensors"
  ],
  [
    "csv_crystal_16_mhz_hc_49",
    "Crystal, 16 MHz HC-49",
    "The 16 MHz clock of a breadboard ATmega328P, with a 22 pF capacitor from each leg to ground.",
    "csv_ic"
  ],
  [
    "csv_ceramic_resonator_16_mhz_3_pin",
    "Ceramic resonator, 16 MHz 3-pin",
    "A 16 MHz clock in one three-legged part, its capacitors inside: the middle leg to ground.",
    "csv_ic"
  ],
  [
    "csv_varistor_mov_10d431k",
    "Varistor (MOV), 10D431K",
    "Clamps a surge above about 430 V either way around, so what is behind it never sees it.",
    "csv_misc"
  ],
  [
    "csv_supercapacitor",
    "Supercapacitor",
    "0.1 to 100 farads in a small can: fills in seconds, holds a light for minutes.",
    "csv_sensors"
  ],
  [
    "csv_panel_voltmeter_3_wire_0_to_99_9_v",
    "Panel voltmeter, 3-wire 0 to 99.9 V",
    "Three green digits that show the volts on one wire while two others power it.",
    "csv_misc"
  ],
  [
    "csv_midi_out_port_din_5",
    "MIDI OUT port, DIN-5",
    "A DIN-5 MIDI OUT jack with the CA-033 resistors for 5 V or 3.3 V: Serial at 31250 baud on TX sends notes down the cable.",
    "csv_comm"
  ],
  [
    "csv_midi_in_board_6n138",
    "MIDI IN board, 6N138",
    "A DIN-5 MIDI IN jack, a 6N138 opto-isolator and its pull-up: notes from the cable arrive on RX at 31250 baud.",
    "csv_comm"
  ],
  [
    "csv_breadboard_power_supply_mb102",
    "Breadboard power supply, MB102",
    "The Elegoo kit power module: a 9 V battery on its jack, 5 V or 3.3 V on each pair of rails by jumper.",
    "csv_power"
  ],
  [
    "csv_accelerometer_and_gyroscope_mpu6050",
    "Accelerometer and gyroscope, MPU6050",
    "Six axes over I2C. Drag the board to tip it and the accelerometer follows gravity.",
    "csv_misc"
  ],
  [
    "csv_imu_chin_truc_mpu_9250",
    "IMU chín trục, MPU-9250",
    "An MPU6050 with a compass inside: set BYPASS_EN and the AK8963 answers at 0x0C. Drag it to tip it.",
    "csv_sensors"
  ],
  [
    "csv_imu_and_barometer_gy_91_mpu_9250_bmp280",
    "IMU and barometer, GY-91 (MPU-9250 + BMP280)",
    "Ten degrees of freedom on one board: an MPU-9250 (accel, gyro, compass) and a BMP280 barometer on the same I2C pins.",
    "csv_sensors"
  ],
  [
    "csv_imu_mpu_6500",
    "IMU, MPU-6500",
    "Six axes over I2C at 0x68, WHO_AM_I 0x70: the chip in many boards sold as MPU6050, for MPU6500_WE.h.",
    "csv_sensors"
  ],
  [
    "csv_imu_bmi160",
    "IMU, BMI160",
    "Accelerometer and gyroscope over I2C at 0x69 or 0x68, with power modes and ranges, for DFRobot_BMI160.h.",
    "csv_sensors"
  ],
  [
    "csv_imu_icm_42688_p",
    "IMU, ICM-42688-P",
    "Six axes over I2C at 0x68, WHO_AM_I 0x47, banked registers and 16 g or 2000 dps full scale: the drone-grade chip that replaced the MPU-6000.",
    "csv_sensors"
  ],
  [
    "csv_imu_icm_20602",
    "IMU, ICM-20602",
    "Six axes over I2C at 0x68, WHO_AM_I 0x12, the MPU-6500 register map with a smaller, quieter die; asleep at power-up.",
    "csv_sensors"
  ],
  [
    "csv_attitude_sensor_9_axis_jy901_wt901",
    "Attitude sensor 9-axis, JY901 / WT901",
    "WitMotion’s 9-axis IMU with the fusion done on board: roll, pitch and yaw as ready-made serial packets at 9600 baud.",
    "csv_sensors"
  ],
  [
    "csv_ai_vision_camera_huskylens",
    "AI vision camera, HUSKYLENS",
    "DFRobot’s AI camera: it learns a face, object, line, color or tag and tells the Arduino where it is and its ID.",
    "csv_mcu"
  ],
  [
    "csv_module_camera_ov7670",
    "Module camera, OV7670",
    "The 0.3 MP VGA camera on an 18-pin header, no FIFO: SCCB registers at 0x21, and an 8-bit parallel bus clocked out on PCLK with VSYNC and HREF, from your XCLK.",
    "csv_misc"
  ],
  [
    "csv_accelerometer_adxl345",
    "Accelerometer, ADXL345",
    "Three axes of acceleration on I2C at 0x53, 2 to 16 g, from the GY-291 board. Drag it to tip it.",
    "csv_misc"
  ],
  [
    "csv_accelerometer_lis3dh",
    "Accelerometer, LIS3DH",
    "Three axes of 2 to 16 g over I2C at 0x18 or 0x19, 8 to 12 bits, with data ready and tap detection on INT.",
    "csv_misc"
  ],
  [
    "csv_imu_mpu6886_m5stack_unit_imu",
    "IMU, MPU6886 (M5Stack Unit IMU)",
    "The IMU in the M5StickC and ATOM on a Grove unit: accelerometer, gyroscope and temperature at 0x68, for M5’s MPU6886.h.",
    "csv_mcu"
  ],
  [
    "csv_accelerometer_adxl362_sparkfun",
    "Accelerometer, ADXL362 (SparkFun)",
    "A three-axis accelerometer that runs on microamps: 12-bit X, Y and Z at 2, 4 or 8 g over SPI, for the ADXL362 library.",
    "csv_misc"
  ],
  [
    "csv_gyroscope_l3gd20h",
    "Gyroscope, L3GD20H",
    "A three-axis gyroscope over I2C: how fast it turns about X, Y and Z, up to 2000 degrees a second.",
    "csv_misc"
  ],
  [
    "csv_accelerometer_mma7660",
    "Accelerometer, MMA7660",
    "Three-axis tilt sensor over I2C at 0x4C, six bits a axis at 21 counts a g, with a tilt register for portrait and landscape.",
    "csv_sensors"
  ],
  [
    "csv_accelerometer_bma400",
    "Accelerometer, BMA400",
    "Ultra-low-power three-axis accelerometer over I2C tại 0x14: 12 bit tại +-2 to +-16 g, wakes asleep, with a die thermometer.",
    "csv_misc"
  ],
  [
    "csv_accelerometer_lis2dw12",
    "Accelerometer, LIS2DW12",
    "ST’s low-power three-axis accelerometer: 14 bits at 2 to 16 g, single conversions on demand, a temperature sensor and tap detection on INT1.",
    "csv_sensors"
  ],
  [
    "csv_accelerometer_adxl335_analog",
    "Accelerometer, ADXL335 analog",
    "Three analog outputs, one an axis: 1.65 V at 0 g and 330 mV a g on the GY-61’s 3.3 V.",
    "csv_misc"
  ],
  [
    "csv_temperature_sensor_ds18b20",
    "Temperature sensor, DS18B20",
    "A thermometer with a 64-bit serial number, so any number share one wire. Needs a 4k7 pull-up.",
    "csv_sensors"
  ],
  [
    "csv_thermostat_chip_ds1621",
    "Thermostat chip, DS1621",
    "A thermometer in half degrees over I2C with a thermostat pin: TOUT turns on at TH and off below TL.",
    "csv_ic"
  ],
  [
    "csv_temperature_sensor_adt7410",
    "Temperature sensor, ADT7410",
    "High-accuracy digital thermometer over I2C at 0x48: 16 bits at 1/128 degree, with limit registers and an ID of 0xCB.",
    "csv_sensors"
  ],
  [
    "csv_thermocouple_converter_max6675",
    "Thermocouple converter, MAX6675",
    "A K-type thermocouple on SPI, a quarter degree a count up to 1023. Read it no faster than four times a second.",
    "csv_misc"
  ],
  [
    "csv_pressure_humidity_and_temperature_bme280",
    "Pressure, humidity and temperature, BME280",
    "Temperature, humidity and air pressure as raw counts, and the datasheet sums that turn them into weather.",
    "csv_sensors"
  ],
  [
    "csv_temperature_and_humidity_sht31",
    "Temperature and humidity, SHT31",
    "Measures temperature and humidity over I2C tại 0x44, a CRC on every word, 15 ms a reading.",
    "csv_misc"
  ],
  [
    "csv_uv_va_anh_sang_ltr_390",
    "UV và ánh sáng, LTR-390",
    "The UV index and the visible light from one sensor, 13 to 20-bit counts at gain 1 to 18.",
    "csv_sensors"
  ],
  [
    "csv_ambient_light_opt3001",
    "Ambient light, OPT3001",
    "Light in lux with the eye's response, 0.01 to 83865 lux, auto-ranging over I2C.",
    "csv_sensors"
  ],
  [
    "csv_ambient_light_veml7700",
    "Ambient light, VEML7700",
    "Lux over I2C tại 0x10 with gain and integration time, 0.0042 lux a count tại best, for Adafruit_VEML7700.h.",
    "csv_sensors"
  ],
  [
    "csv_lux_sensor_tsl2561",
    "Lux sensor, TSL2561",
    "Full-spectrum and IR counts over I2C at 0x39, lux by the datasheet formula, for Adafruit_TSL2561_U.h.",
    "csv_sensors"
  ],
  [
    "csv_uv_sensor_veml6070",
    "UV sensor, VEML6070",
    "A UVA count over I2C tại 0x38 and 0x39, 187 a UV index tại 1 T, with the ACK alert, for Adafruit_VEML6070.h.",
    "csv_sensors"
  ],
  [
    "csv_lux_sensor_tsl2591",
    "Lux sensor, TSL2591",
    "Lux over I2C tại 0x29 with a 600M:1 range, gain 1x to 9876x, full-spectrum and IR, for Adafruit_TSL2591.h.",
    "csv_sensors"
  ],
  [
    "csv_ambient_light_max44009",
    "Ambient light, MAX44009",
    "Lux over I2C at 0x4A from 0.045 to 188,006 lux in one floating-point reading, for the Max44009 library.",
    "csv_sensors"
  ],
  [
    "csv_uv_ir_and_light_sensor_si1145",
    "UV, IR and light sensor, Si1145",
    "UV index, visible and infrared light over I2C at 0x60: the sunlight sensor for Adafruit_SI1145.h and weather stations.",
    "csv_sensors"
  ],
  [
    "csv_uva_and_uvb_sensor_veml6075",
    "UVA and UVB sensor, VEML6075",
    "Vishay’s UV sensor: UVA, UVB and two leak channels, turned into a UV index with the application note’s coefficients.",
    "csv_sensors"
  ],
  [
    "csv_light_and_proximity_sensor_ltr_559",
    "Light and proximity sensor, LTR-559",
    "Lite-On’s ambient light and proximity sensor on Pimoroni’s board: two photodiodes for lux and an infrared LED that sees a hand coming.",
    "csv_sensors"
  ],
  [
    "csv_proximity_and_light_vcnl4040",
    "Proximity and light, VCNL4040",
    "Proximity and ambient light sensor over I2C at 0x60: 16-bit counts, low byte first, both sensors in shutdown until started.",
    "csv_sensors"
  ],
  [
    "csv_ambient_light_veml6030",
    "Ambient light, VEML6030",
    "Ambient light sensor over I2C tại 0x48 with gain and integration time: 0.0576 lux a count tại reset, down to 0.0036 lux.",
    "csv_sensors"
  ],
  [
    "csv_ambient_light_ltr_303",
    "Ambient light, LTR-303",
    "Two-channel ambient light sensor over I2C at 0x29: visible-plus-infrared and infrared counts, and the data sheet lux formula.",
    "csv_sensors"
  ],
  [
    "csv_accelerometer_and_compass_lsm303agr",
    "Accelerometer and compass, LSM303AGR",
    "An accelerometer at 0x19 and a magnetometer at 0x1E in one package: a tilt-compensated compass.",
    "csv_sensors"
  ],
  [
    "csv_magnetometer_lis3mdl",
    "Magnetometer, LIS3MDL",
    "The Earth's field on three axes, up to 6842 counts a gauss, for a compass heading.",
    "csv_sensors"
  ],
  [
    "csv_compass_qmc5883l_gy_271",
    "Compass, QMC5883L (GY-271)",
    "The GY-271 compass most sellers ship now: the Earth’s field on three axes over I2C at 0x0D, turned by a heading slider, for QMC5883LCompass.h.",
    "csv_sensors"
  ],
  [
    "csv_compass_hmc5883l_gy_271",
    "Compass, HMC5883L (GY-271)",
    "The classic GY-271 compass at 0x1E: X, Z and Y in 230 to 1370 counts a gauss, the self test and DRDY, for Adafruit_HMC5883_U.h.",
    "csv_sensors"
  ],
  [
    "csv_orientation_bno055",
    "Orientation, BNO055",
    "Heading, roll and pitch from Bosch’s fusion chip at 0x28, a quaternion and gravity, for Adafruit_BNO055.h.",
    "csv_ic"
  ],
  [
    "csv_imu_hub_bno085",
    "IMU hub, BNO085",
    "A sensor hub that fuses nine axes itself and sends rotation vectors, gravity and raw readings as SH-2 reports at 0x4A, for Adafruit_BNO08x.h.",
    "csv_sensors"
  ],
  [
    "csv_9_axis_imu_icm_20948",
    "9-axis IMU, ICM-20948",
    "Accelerometer, gyroscope and AK09916 compass at 0x69, read through the chip’s I2C master, for ICM_20948.h.",
    "csv_sensors"
  ],
  [
    "csv_pressure_sensor_bmp581_sparkfun_qwiic",
    "Pressure sensor, BMP581 (SparkFun Qwiic)",
    "Bosch’s most precise barometer on SparkFun’s Qwiic board: 24-bit pressure at 0x47, normal, forced or non-stop, for SparkFun’s BMP581 library.",
    "csv_sensors"
  ],
  [
    "csv_pressure_sensor_lps22hb",
    "Pressure sensor, LPS22HB",
    "ST’s 260 to 1260 hPa barometer tại 0x5D or 0x5C, the Nano 33 BLE Sense’s: one-shot or 75 Hz, for Adafruit_LPS2X.h and Arduino_LPS22HB.h.",
    "csv_mcu"
  ],
  [
    "csv_magnetometer_mmc5603",
    "Magnetometer, MMC5603",
    "Three-axis compass over I2C tại 0x30: 20-bit readings tại 16384 counts a gauss, plus a die temperature, for Adafruit_MMC56x3.h.",
    "csv_sensors"
  ],
  [
    "csv_magnetometer_mmc5983ma",
    "Magnetometer, MMC5983MA",
    "Three-axis compass over I2C tại 0x30: 18-bit readings tại 16384 counts a gauss, +-8 gauss range, with SET and RESET pulses.",
    "csv_sensors"
  ],
  [
    "csv_six_axis_imu_lsm6dsox",
    "Six-axis IMU, LSM6DSOX",
    "An accelerometer and a gyroscope tại 12.5 Hz to 6.66 kHz over I2C, little-endian sixteen-bit outputs.",
    "csv_sensors"
  ],
  [
    "csv_imu_lsm6ds3",
    "IMU, LSM6DS3",
    "Six axes over I2C tại 0x6B or 0x6A, WHO_AM_I 0x69: the Nano 33 IoT IMU, for Arduino_LSM6DS3 and SparkFun.",
    "csv_mcu"
  ],
  [
    "csv_imu_bmi270_bmm150",
    "IMU, BMI270 + BMM150",
    "Six axes at 0x68 and a compass at 0x10, the Nano 33 BLE Sense Rev2 pair, run by Bosch’s config file.",
    "csv_mcu"
  ],
  [
    "csv_accelerometer_mma8451",
    "Accelerometer, MMA8451",
    "A 14-bit accelerometer over I2C at 0x1D that tells portrait from landscape itself, for Adafruit_MMA8451.h.",
    "csv_misc"
  ],
  [
    "csv_magnetic_angle_as5600",
    "Magnetic angle, AS5600",
    "A magnet’s angle in 4096 steps over I2C at 0x36, with ZPOS and MPOS, magnet status and OUT analog or PWM.",
    "csv_misc"
  ],
  [
    "csv_magnetic_angle_sensor_mt6701",
    "Magnetic angle sensor, MT6701",
    "Contactless 14-bit rotary encoder over I2C at 0x06: 16384 steps a turn from a magnet over the chip, for knobs, gimbals and BLDC motors.",
    "csv_sensors"
  ],
  [
    "csv_magnetic_angle_sensor_as5048b",
    "Magnetic angle sensor, AS5048B",
    "Contactless 14-bit rotary encoder over I2C at 0x40: 16384 steps a turn, with field magnitude and gain diagnostics.",
    "csv_sensors"
  ],
  [
    "csv_imu_qmi8658c",
    "IMU, QMI8658C",
    "The six-axis IMU on Waveshare’s round ESP32-S3 displays: tilt and turn it, and SensorLib reads g and degrees a second.",
    "csv_mcu"
  ],
  [
    "csv_three_channel_current_monitor_ina3221",
    "Three-channel current monitor, INA3221",
    "Three shunts, three bus voltages, one I2C address: each rail of a project measured at once.",
    "csv_misc"
  ],
  [
    "csv_power_and_energy_monitor_ina228",
    "Power and energy monitor, INA228",
    "A 20-bit power monitor on a 15 milliohm shunt that adds up energy and charge as it goes.",
    "csv_misc"
  ],
  [
    "csv_power_monitor_ina238",
    "Power monitor, INA238",
    "TI’s 16-bit I2C current, voltage, power and temperature monitor for buses up to 85 V, with limits that pull its ALERT pin.",
    "csv_misc"
  ],
  [
    "csv_power_monitor_ina226",
    "Power monitor, INA226",
    "Current, bus voltage and power through a real 0.1 ohm shunt, 2.5 uV a count, over I2C.",
    "csv_sensors"
  ],
  [
    "csv_power_monitor_ina260",
    "Power monitor, INA260",
    "Current to 15 A through its own 2 milliohm shunt, bus volts and watts over I2C, for Adafruit_INA260.h.",
    "csv_misc"
  ],
  [
    "csv_rtd_converter_max31865",
    "RTD converter, MAX31865",
    "A PT100 platinum probe as a 15-bit resistance ratio over SPI mode 1, with fault thresholds.",
    "csv_misc"
  ],
  [
    "csv_thermocouple_converter_max31855",
    "Thermocouple converter, MAX31855",
    "A K-type thermocouple in 32 bits: the tip in quarter degrees, the cold junction, and open and short faults.",
    "csv_misc"
  ],
  [
    "csv_thermocouple_max31856",
    "Thermocouple, MAX31856",
    "Any thermocouple, K, J, T and five more: 19-bit tip temperature and the cold junction on SPI, with faults on FLT, for Adafruit_MAX31856.h.",
    "csv_misc"
  ],
  [
    "csv_lightning_sensor_as3935",
    "Lightning sensor, AS3935",
    "Fire lightning at a distance: INT goes high, and SPI reads the storm’s distance in km and its energy.",
    "csv_sensors"
  ],
  [
    "csv_thermocouple_amplifier_mcp9600",
    "Thermocouple amplifier, MCP9600",
    "K-type thermocouple amplifier over I2C at 0x60: hot junction, cold junction and raw voltage, for Adafruit_MCP9600.h.",
    "csv_misc"
  ],
  [
    "csv_barometric_pressure_dps310",
    "Barometric pressure, DPS310",
    "Pressure to a fraction of a pascal and temperature over I2C, with up to 128 times oversampling.",
    "csv_sensors"
  ],
  [
    "csv_pressure_sensor_bmp388",
    "Pressure sensor, BMP388",
    "Pressure and temperature over I2C at 0x77 or 0x76, raw counts with Bosch trim, oversampling and IIR filter.",
    "csv_sensors"
  ],
  [
    "csv_barometric_altimeter_mpl3115a2",
    "Barometric altimeter, MPL3115A2",
    "NXP’s altimeter: pressure or altitude straight from its registers, temperature, one-shot or automatic, with up to 128 times oversampling.",
    "csv_sensors"
  ],
  [
    "csv_gas_and_weather_bme680",
    "Gas and weather, BME680",
    "Temperature, humidity, pressure and a heated gas plate over I2C, raw counts and calibration to work through.",
    "csv_sensors"
  ],
  [
    "csv_gas_sensor_bme688",
    "Gas sensor, BME688",
    "Bosch’s BME688: temperature, humidity, pressure and a heated gas plate that steps through a heater profile.",
    "csv_sensors"
  ],
  [
    "csv_air_quality_sensor_pmsa003i_i2c",
    "Air quality sensor, PMSA003I (I2C)",
    "The PMS5003’s I2C sibling: PM1.0, PM2.5 and PM10 and the linh kiệnicle counts tại 0x12, for Adafruit_PM25AQI or ESPHome.",
    "csv_sensors"
  ],
  [
    "csv_laser_dust_sensor_grove_hm3301",
    "Laser dust sensor, Grove HM3301",
    "Seeed’s Grove laser PM2.5 sensor: PM1.0, PM2.5 and PM10 and particle counts in a 29 byte I2C frame at 0x40.",
    "csv_sensors"
  ],
  [
    "csv_laser_rangefinder_40_m_lidar_lite_v3",
    "Laser rangefinder 40 m, LIDAR-Lite v3",
    "Garmin’s laser rangefinder: 5 cm tới 40 m in centimeters over I2C tại 0x62, for drones, rovers and mowers.",
    "csv_sensors"
  ],
  [
    "csv_water_depth_sensor_ms5837_30ba_bar30",
    "Water depth sensor, MS5837-30BA (Bar30)",
    "The Bar30’s 30 bar pressure sensor: depth to 2 mm and water temperature over I2C, for ROVs and dive loggers.",
    "csv_sensors"
  ],
  [
    "csv_laser_distance_vl53l1x",
    "Laser distance, VL53L1X",
    "Laser time of flight to 4 m over I2C tại 0x29, sixteen-bit register addresses.",
    "csv_misc"
  ],
  [
    "csv_multizone_tof_vl53l5cx",
    "Multizone ToF, VL53L5CX",
    "64 distances tại một lần: an 8x8 or 4x4 time-of-flight grid tới 4 m over I2C, once its firmware is uploaded.",
    "csv_misc"
  ],
  [
    "csv_co2_sensor_scd41",
    "CO2 sensor, SCD41",
    "Real CO2 in ppm, with temperature and humidity, over I2C at 0x62: a reading every five seconds.",
    "csv_sensors"
  ],
  [
    "csv_co2_sensor_scd30",
    "CO2 sensor, SCD30",
    "Real NDIR CO2 in ppm with temperature and humidity at 0x61, every 2 s, with RDY and PWM pins.",
    "csv_sensors"
  ],
  [
    "csv_temperature_and_humidity_sht40",
    "Temperature and humidity, SHT40",
    "Temperature and humidity over I2C tại 0x44, one-byte commands, 8.3 ms a precise reading.",
    "csv_misc"
  ],
  [
    "csv_temperature_and_humidity_htu21d",
    "Temperature and humidity, HTU21D",
    "Temperature and humidity over I2C at 0x40 on the GY-21, hold and no-hold commands, a CRC on each reading, for Adafruit_HTU21DF.h.",
    "csv_misc"
  ],
  [
    "csv_temperature_sensor_tmp117",
    "Temperature sensor, TMP117",
    "A 0.1 degree class thermometer over I2C, 7.8125 m°C a count, with averaging, one-shot and an ALERT pin.",
    "csv_sensors"
  ],
  [
    "csv_temperature_sensor_mcp9808",
    "Temperature sensor, MCP9808",
    "A ±0.25 °C thermometer over I2C, 0.0625 °C a count, with upper, lower and critical alert limits.",
    "csv_sensors"
  ],
  [
    "csv_temperature_sensor_lm75a",
    "Temperature sensor, LM75A",
    "The cheap I2C thermometer on the CJMCU-75 module: 0.125 °C every 100 ms and a thermostat output.",
    "csv_sensors"
  ],
  [
    "csv_temperature_sensor_tmp102",
    "Temperature sensor, TMP102",
    "SparkFun’s tiny I2C thermometer: 0.0625 °C a count, four readings a second and an alert pin.",
    "csv_sensors"
  ],
  [
    "csv_body_temp_max30205",
    "Body temp, MAX30205",
    "A clinical thermometer chip over I2C: ±0.1 °C from 37 tới 39 °C, 0.0039 °C a count, and an OS alarm pin.",
    "csv_sensors"
  ],
  [
    "csv_temperature_and_humidity_shtc3",
    "Temperature and humidity, SHTC3",
    "Sensirion’s low-power temperature and humidity sensor tại 0x70: it sleeps between readings, wakes in 240 us, for Adafruit_SHTC3.h.",
    "csv_sensors"
  ],
  [
    "csv_temperature_and_humidity_si7021",
    "Temperature and humidity, Si7021",
    "Silicon Labs’ temperature and humidity sensor tại 0x40 under a filter cover: humidity with its temperature, for Adafruit_Si7021.h.",
    "csv_sensors"
  ],
  [
    "csv_temperature_and_humidity_hdc1080",
    "Temperature and humidity, HDC1080",
    "Texas Instruments’ humidity and temperature sensor tại 0x40 on the small purple CJMCU-1080 board: 14 bits each, for ClosedCube_HDC1080.h.",
    "csv_sensors"
  ],
  [
    "csv_humidity_sensor_hts221",
    "Humidity sensor, HTS221",
    "Humidity and temperature over I2C with factory calibration, the sensor on the Nano 33 BLE Sense.",
    "csv_mcu"
  ],
  [
    "csv_humidity_and_temperature_hdc2080",
    "Humidity and temperature, HDC2080",
    "Low-power humidity and temperature sensor over I2C tại 0x40: 16-bit results read low byte first, triggered by one register write.",
    "csv_sensors"
  ],
  [
    "csv_humidity_and_temperature_hs3003",
    "Humidity and temperature, HS3003",
    "14-bit humidity and temperature sensor over I2C tại 0x44: a bare address write starts a measurement, four bytes read it back.",
    "csv_sensors"
  ],
  [
    "csv_humidity_and_temperature_hih6130",
    "Humidity and temperature, HIH6130",
    "Honeywell HumidIcon humidity and temperature sensor over I2C tại 0x27: a bare address write measures, four bytes read it back.",
    "csv_sensors"
  ],
  [
    "csv_air_quality_sensor_sgp30",
    "Air quality sensor, SGP30",
    "CO2eq and TVOC over I2C at 0x58, after a 15 s warm-up. The heart of an air quality monitor.",
    "csv_sensors"
  ],
  [
    "csv_air_quality_ccs811",
    "Air quality, CCS811",
    "eCO2 in ppm and TVOC in ppb over I2C at 0x5A on the CJMCU-811, boot mode, drive modes and nINT.",
    "csv_sensors"
  ],
  [
    "csv_air_quality_ens160",
    "Air quality, ENS160",
    "Air quality index 1 to 5, TVOC and eCO2 over I2C tại 0x53, a sample a second, for ScioSense_ENS160.h.",
    "csv_sensors"
  ],
  [
    "csv_voc_sensor_sgp40",
    "VOC sensor, SGP40",
    "Raw VOC ticks over I2C tại 0x59 with CRCs, made a VOC Index by Sensirion’s algorithm in Adafruit_SGP40.h.",
    "csv_sensors"
  ],
  [
    "csv_voc_and_nox_sensor_sgp41",
    "VOC and NOx sensor, SGP41",
    "Sensirion’s VOC and NOx sensor: raw signals over I2C that the Gas Index Algorithm turns into the two air quality indexes.",
    "csv_sensors"
  ],
  [
    "csv_color_sensor_tcs34725",
    "Color sensor, TCS34725",
    "Red, green, blue and clear counts over I2C at 0x29, with a white LED to light the card. The eye of a color sorter.",
    "csv_sensors"
  ],
  [
    "csv_color_sensor_tcs3200_tcs230_gy_31",
    "Color sensor, TCS3200 / TCS230 (GY-31)",
    "S2 and S3 pick red, green, blue or clear, and OUT is a square wave whose frequency is that color: read it with pulseIn.",
    "csv_sensors"
  ],
  [
    "csv_spectral_sensor_as7341",
    "Spectral sensor, AS7341",
    "Eight color bands, clear and near-IR on one chip: pick a light and read it with Adafruit_AS7341.h.",
    "csv_sensors"
  ],
  [
    "csv_6_channel_visible_spectral_sensor_as7262",
    "6-channel visible spectral sensor, AS7262",
    "ams’ six-band spectrometer from violet to red, behind a virtual register interface, with calibrated readings and its own white LED.",
    "csv_sensors"
  ],
  [
    "csv_pressure_and_temperature_bmp280",
    "Pressure and temperature, BMP280",
    "The same sensor without the humidity: pressure, temperature, and so altitude.",
    "csv_sensors"
  ],
  [
    "csv_barometer_ms5611_gy_63",
    "Barometer, MS5611 (GY-63)",
    "The drone altimeter: 24-bit pressure and temperature over I2C at 0x77, about 10 cm a count, for MS5611.h.",
    "csv_sensors"
  ],
  [
    "csv_cam_bien_ap_suat_bmp180",
    "Cảm biến áp suất BMP180",
    "Bosch’s older barometer on its GY-68 board: pressure and temperature, read through the Adafruit BMP085 library.",
    "csv_sensors"
  ],
  [
    "csv_current_monitor_ina219",
    "Current monitor, INA219",
    "A 0.1 ohm shunt in series with a load, and the current, voltage and power it sees, over I2C.",
    "csv_misc"
  ],
  [
    "csv_current_sensor_acs712",
    "Current sensor, ACS712",
    "A Hall sensor beside a strip of copper in series with the load: 2.5 V at no current, 185, 100 or 66 mV an amp.",
    "csv_sensors"
  ],
  [
    "csv_hall_current_sensor_wcs1800",
    "Hall current sensor, WCS1800",
    "Hall current sensor with a 9 mm hole: pass a wire through it and VOUT moves 60 mV per amp around half the supply, plus or minus 35 A, with nothing cut.",
    "csv_power"
  ],
  [
    "csv_current_monitor_ina169",
    "Current monitor, INA169",
    "High-side current monitor on a 0.1 ohm shunt: OUT is 1 V per amp, read with analogRead(). 2.7 tới 60 V, up to 5 A.",
    "csv_audio"
  ],
  [
    "csv_current_and_voltage_sensor_max471",
    "Current and voltage sensor, MAX471",
    "A 35 milliohm resistor in the supply lead and an amplifier: AT is 1 V an amp, VT a fifth of the voltage.",
    "csv_power"
  ],
  [
    "csv_voltage_sensor_0_to_25_v",
    "Voltage sensor, 0 to 25 V",
    "A 30 k and 7.5 k divider on a red board: S is a fifth of the voltage on the screw terminal, so 25 V reads 5 V.",
    "csv_sensors"
  ],
  [
    "csv_soil_moisture_sensor_resistive_fc_28",
    "Soil moisture sensor, resistive FC-28",
    "A two-pronged fork in the soil on an LM393 board. Wetter soil conducts better, AO falls, and DO goes low.",
    "csv_sensors"
  ],
  [
    "csv_pressure_sender_0_5_4_5_v",
    "Pressure sender, 0.5-4.5 V",
    "The stainless water and oil pressure sender: 0.5 V at no pressure to 4.5 V at full scale, 30 psi to 1.6 MPa by model.",
    "csv_sensors"
  ],
  [
    "csv_pressure_sensor_mpx5010_mpx5700",
    "Pressure sensor, MPX5010 / MPX5700",
    "NXP silicon pressure sensors, 0.2 to 4.7 V: 0 to 10 kPa differential, or 700 kPa gauge, differential or absolute.",
    "csv_sensors"
  ],
  [
    "csv_pressure_sensor_hx710b",
    "Pressure sensor, HX710B",
    "An MPS20N0040D 0 to 40 kPa air pressure bridge on a 24-bit HX710B, read like an HX711 on OUT and SCK.",
    "csv_sensors"
  ],
  [
    "csv_water_quality_sensor_ph_tds_ec_do_ntu",
    "Water quality sensor, pH, TDS, EC, DO, NTU",
    "A probe in the water and its signal board: TDS, pH, turbidity, dissolved oxygen or conductivity as a voltage, on the maker’s own curve.",
    "csv_sensors"
  ],
  [
    "csv_uv_sensor_guva_s12sd",
    "UV sensor, GUVA-S12SD",
    "A UV photodiode and an op-amp: about 0.11 V per UV index, and nothing at all from a lamp.",
    "csv_sensors"
  ],
  [
    "csv_uv_sensor_ml8511_gy_8511",
    "UV sensor, ML8511 (GY-8511)",
    "UVA and UVB as a voltage: 1.0 V in the dark, 0.12 V more per mW/cm2, read with analogRead. EN high runs it.",
    "csv_sensors"
  ],
  [
    "csv_weather_meter_kit_sen_15901",
    "Weather meter kit, SEN-15901",
    "Three sensors of reeds and magnets: a closure a second per 2.4 km/h of wind, a vane of 16 resistances, a closure per 0.2794 mm of rain.",
    "csv_sensors"
  ],
  [
    "csv_float_switch_zp4510",
    "Float switch, ZP4510",
    "A reed in a stem and a magnet in the float: closed when the water lifts it, or open with the float turned over.",
    "csv_sensors"
  ],
  [
    "csv_geiger_counter_radiationd_v1_1",
    "Geiger counter, RadiationD-v1.1",
    "A J305 tube on the CAJOE board: VIN pulses low for each count, at random, about 123 counts a minute per uSv/h.",
    "csv_ic"
  ],
  [
    "csv_ac_energy_meter_pzem_004t_v3_0",
    "AC energy meter, PZEM-004T v3.0",
    "An AC energy meter on Modbus. Real mains can kill: only a qualified person should wire it.",
    "csv_comm"
  ],
  [
    "csv_two_channel_energy_meter_jsy_mk_194t",
    "Two-channel energy meter, JSY-MK-194T",
    "Two AC channels on one Modbus module: volts, amps, watts, kWh both ways and power factor, the solar router’s meter.",
    "csv_power"
  ],
  [
    "csv_air_quality_sensor_pms5003",
    "Air quality sensor, PMS5003",
    "Dust sliders in, PM1.0, PM2.5 and PM10 out as the sensor’s real 32 byte serial frames, for the PMS library, Adafruit_PM25AQI or plain Serial parsing.",
    "csv_sensors"
  ],
  [
    "csv_co2_sensor_mh_z19b",
    "CO2 sensor, MH-Z19B",
    "CO2 in ppm from the 0x86 serial read at 9600 baud, a 1004 ms PWM and a 0.4 to 2 V output, with zero and span calibration, for MHZ19.h.",
    "csv_mcu"
  ],
  [
    "csv_co2_sensor_senseair_s8",
    "CO2 sensor, Senseair S8",
    "CO2 in ppm over Modbus RTU at 9600 baud, address 0xFE: meter status, ids, the ABC period and background or zero calibration, for s8_uart.h.",
    "csv_mcu"
  ],
  [
    "csv_dust_sensor_sds011",
    "Dust sensor, SDS011",
    "PM2.5 and PM10 as the sensor’s real 10 byte serial frames once a second, with query, sleep and working period commands, for SdsDustSensor.h.",
    "csv_sensors"
  ],
  [
    "csv_presence_radar_ld2410",
    "Presence radar, LD2410",
    "A 24 GHz radar that tells a moving person from a still one, distances and energies at 256000 baud and OUT high, for ld2410.h.",
    "csv_sensors"
  ],
  [
    "csv_dust_sensor_gp2y1010au0f",
    "Dust sensor, GP2Y1010AU0F",
    "Pulse its LED 0.32 ms every 10 ms and read VO 0.28 ms in: 0.9 V clean, about 0.5 V more per 0.1 mg/m3.",
    "csv_sensors"
  ],
  [
    "csv_dust_sensor_ppd42ns_grove",
    "Dust sensor, PPD42NS (Grove)",
    "Counts dust as low pulses on two outputs: measure the low time and read particles per 0.01 cubic foot.",
    "csv_sensors"
  ],
  [
    "csv_soil_sensor_adafruit_stemma",
    "Soil sensor, Adafruit STEMMA",
    "A capacitive plant probe on I2C: no exposed metal tới corrode, and a thermometer too.",
    "csv_sensors"
  ],
  [
    "csv_proximity_vl6180x",
    "Proximity, VL6180X",
    "Time of flight to 100 mm and beyond in millimeters, plus a lux meter, over I2C at 0x29.",
    "csv_sensors"
  ],
  [
    "csv_lidar_tfmini_plus",
    "Lidar, TFmini Plus",
    "A lidar to 12 m: 9-byte frames at 115200 baud, 100 a second, with strength and temperature, or I2C.",
    "csv_sensors"
  ],
  [
    "csv_lidar_tfmini_s",
    "Lidar, TFmini-S",
    "A lidar to 12 m (7 m on dark targets): 9-byte frames at 115200 baud, 100 a second, with strength and temperature, or I2C at 0x10.",
    "csv_sensors"
  ],
  [
    "csv_tracking_radar_ld2450",
    "Tracking radar, LD2450",
    "A 24 GHz radar that tracks up to three people: x, y and speed ten times a second at 256000 baud, for LD2450.h.",
    "csv_sensors"
  ],
  [
    "csv_dust_sensor_sps30",
    "Dust sensor, SPS30",
    "PM1.0 to PM10, particle counts and size every second, over SHDLC serial or I2C at 0x69, for sps30.h.",
    "csv_sensors"
  ],
  [
    "csv_ac_voltage_sensor_zmpt101b",
    "AC voltage sensor, ZMPT101B",
    "An AC voltage sensor for analogRead(). Real mains can kill: only a qualified person should wire it.",
    "csv_sensors"
  ],
  [
    "csv_clamp_ct_sct_013",
    "Clamp CT, SCT-013",
    "A clip-on current transformer: 100 A of mains load in, 50 mA out on a 3.5 mm plug, or 1 V at its rating.",
    "csv_misc"
  ],
  [
    "csv_leaf_wetness_sensor_meter_phytos_31",
    "Leaf wetness sensor, METER PHYTOS 31",
    "A fake leaf that senses dew and rain: OUT is 10.5% of EXC dry, up to 50% wet.",
    "csv_sensors"
  ],
  [
    "csv_formaldehyde_sensor_ze08_ch2o_gravity",
    "Formaldehyde sensor, ZE08-CH2O (Gravity)",
    "Formaldehyde (HCHO) from 0 to 5 ppm on DFRobot’s Gravity board: 9600-baud frames or a 0.4 tới 2 V output, for DFRobotHCHOSensor.h.",
    "csv_sensors"
  ],
  [
    "csv_gas_sensor_winsen_ze03_co_o2_h2s",
    "Gas sensor, Winsen ZE03 (CO, O2, H2S ...)",
    "One gas from an electrochemical cell, CO by default: 9600-baud frames every second or on request, and an analog VO.",
    "csv_sensors"
  ],
  [
    "csv_gas_sensor_mics_6814_grove",
    "Gas sensor, MiCS-6814 (Grove)",
    "CO, NO2 and NH3 tại once from SGX’s three-element MiCS-6814, read by the Grove board’s ATmega168 tại 0x04, for MutichannelGasSensor.h.",
    "csv_sensors"
  ],
  [
    "csv_presence_radar_hlk_ld2420",
    "Presence radar, HLK-LD2420",
    "A tiny 24 GHz radar that knows someone is in the room even sitting still: ON and the range in cm over serial, OT2 high.",
    "csv_sensors"
  ],
  [
    "csv_ac_current_sensor_zmct103c_module",
    "AC current sensor, ZMCT103C module",
    "Mains current through a 1000:1 transformer, out as an AC wave around half the supply for EmonLib’s calcIrms().",
    "csv_power"
  ],
  [
    "csv_air_contaminant_gas_sensor_tgs2600",
    "Air contaminant gas sensor, TGS2600",
    "Figaro’s heated tin oxide sensor for hydrogen, ethanol and CO at a few ppm: its resistance falls with the gas, read across a load resistor.",
    "csv_sensors"
  ],
  [
    "csv_co_and_voc_gas_sensor_mics_5524",
    "CO and VOC gas sensor, MiCS-5524",
    "Adafruit’s CO, alcohol and VOC breakout: one analog pin that rises with the gas, and a pin to turn the heater off.",
    "csv_sensors"
  ],
  [
    "csv_linear_hall_sensor_drv5055",
    "Linear Hall sensor, DRV5055",
    "TI’s ratiometric linear Hall sensor: half the supply with no field, up for south and down for north, 12.5 to 100 mV/mT by option.",
    "csv_power"
  ],
  [
    "csv_3_axis_magnetometer_lis2mdl",
    "3-axis magnetometer, LIS2MDL",
    "ST’s magnetometer for compasses: the Earth’s field in 1.5 milligauss counts, 10 tới 100 Hz, with hard-iron offset registers.",
    "csv_misc"
  ],
  [
    "csv_presence_radar_hlk_ld2412",
    "Presence radar, HLK-LD2412",
    "A 24 GHz radar that sees people sitting still: moving and still targets, 14 gates and a light sensor, the way ESPHome reads it.",
    "csv_sensors"
  ],
  [
    "csv_fall_detection_radar_mr60fda2",
    "Fall detection radar, MR60FDA2",
    "A 60 GHz radar for care and bathrooms: someone there, someone fallen, as packets at 115200 baud. Set height and sensitivity over RX.",
    "csv_sensors"
  ],
  [
    "csv_capacitive_fingerprint_sensor_id809",
    "Capacitive fingerprint sensor, ID809",
    "DFRobot’s round capacitive fingerprint reader: enroll with three touches, search 80 prints, verify and delete over 115200 baud UART.",
    "csv_sensors"
  ],
  [
    "csv_sixteen_bit_adc_ads1115",
    "Sixteen-bit ADC, ADS1115",
    "Four sixteen-bit analog inputs, single or in pairs. The gain sets the full scale, not the supply.",
    "csv_power"
  ],
  [
    "csv_twelve_bit_adc_ads1015",
    "Twelve-bit ADC, ADS1015",
    "Four twelve-bit analog inputs tại up to 3300 readings a second: the ADS1115’s faster sibling, same pins.",
    "csv_ic"
  ],
  [
    "csv_eight_channel_adc_mcp3008",
    "Eight-channel ADC, MCP3008",
    "Eight 10-bit analog inputs on SPI in a DIP-16: the code is 1024 times the input over VREF, as gpiozero and spidev read it on a Pi.",
    "csv_controls"
  ],
  [
    "csv_adc0804_parallel_adc",
    "ADC0804 parallel ADC",
    "An 8-bit ADC on a data bus: WR starts it, INTR says done about 100 us later, RD puts the byte on DB0 to DB7.",
    "csv_ic"
  ],
  [
    "csv_eight_channel_12_bit_adc_mcp3208",
    "Eight-channel 12-bit ADC, MCP3208",
    "Eight 12-bit analog inputs on SPI in a DIP-16, the MCP3008’s pins: the code is 4096 times the input over VREF, as MCP_ADC reads it.",
    "csv_controls"
  ],
  [
    "csv_adc_ads1256_24_bit_8_channel_board",
    "ADC, ADS1256 24-bit 8-channel board",
    "TI’s 24-bit delta-sigma ADC on the blue board: 8 inputs or 4 pairs, PGA to 64, up to 30 kSPS. Reads a bare load cell with no amplifier.",
    "csv_sensors"
  ],
  [
    "csv_dac_mcp4921_12_bit_spi",
    "DAC, MCP4921 12-bit SPI",
    "One 12-bit analog output from your own reference on VREFA, set over SPI with buffer, gain, shutdown and LDAC: waveforms and audio.",
    "csv_audio"
  ],
  [
    "csv_digital_potentiometer_mcp41010_10k_spi",
    "Digital potentiometer, MCP41010 10k SPI",
    "A real 10 k resistor whose wiper a sketch moves in 256 steps over SPI, with a shutdown command: volume, gain and bias trims.",
    "csv_controls"
  ],
  [
    "csv_adc_mcp3421_18_bit_i2c",
    "ADC, MCP3421 18-bit I2C",
    "Microchip’s one-channel delta-sigma ADC: a differential input, up to 18 bits, a PGA to 8 and a 2.048 V reference on I2C. Reads microvolts.",
    "csv_ic"
  ],
  [
    "csv_adc_ads1220_24_bit_4_channel_board",
    "ADC, ADS1220 24-bit 4-channel board",
    "TI’s 24-bit delta-sigma ADC: 4 inputs or 2 pairs, PGA to 128, an external reference pair and a temperature sensor on SPI. Reads a bare load cell.",
    "csv_sensors"
  ],
  [
    "csv_16_bit_adc_with_temperature_sensor_ads1118",
    "16-bit ADC with temperature sensor, ADS1118",
    "TI’s 16-bit SPI ADC: four inputs or two differential pairs, a PGA to ±0.256 V, 860 samples a second and its own temperature sensor for thermocouples.",
    "csv_sensors"
  ],
  [
    "csv_adc_and_dac_pcf8591_yl_40",
    "ADC and DAC, PCF8591 (YL-40)",
    "Four 8-bit inputs and one analog output on I2C at 0x48, with the YL-40 board LDR, thermistor and trimmer on jumpers.",
    "csv_audio"
  ],
  [
    "csv_dac_mcp4725",
    "DAC, MCP4725",
    "A 12-bit analog voltage out over I2C at 0x60, VCC x code / 4096, with an EEPROM that keeps it, for Adafruit_MCP4725.h.",
    "csv_comm"
  ],
  [
    "csv_dac0808_8_bit_dac",
    "DAC0808 8-bit DAC",
    "Eight logic inputs set how much of a reference current IO sinks; an op-amp turns it into 0 V to VREF.",
    "csv_audio"
  ],
  [
    "csv_quad_dac_mcp4728",
    "Quad DAC, MCP4728",
    "Four 12-bit voltages over I2C tại 0x60, each from VDD or 2.048 V tại 1x or 2x, kept in EEPROM.",
    "csv_comm"
  ],
  [
    "csv_digital_potentiometer_mcp4131",
    "Digital potentiometer, MCP4131",
    "A real 10 k pot (or 5 k, 50 k, 100 k) whose wiper an SPI sketch sets in 129 steps, two bytes with CS low.",
    "csv_controls"
  ],
  [
    "csv_lm3914_bar_graph_driver",
    "LM3914 bar-graph driver",
    "One voltage in, ten LEDs out as a bar or a dot, each lit at ten times the reference current.",
    "csv_drivers"
  ],
  [
    "csv_digital_pot_mcp4151",
    "Digital pot, MCP4151",
    "The 8-bit MCP4131: a real 10 k pot (or 5 k, 50 k, 100 k) with 257 wiper steps, set over SPI in two bytes.",
    "csv_misc"
  ],
  [
    "csv_six_channel_pot_ad5206",
    "Six-channel pot, AD5206",
    "Six real 10 k pots in one chip, 256 steps each: send the channel and the level over SPI.",
    "csv_ic"
  ],
  [
    "csv_digital_pot_x9c103",
    "Digital pot, X9C103",
    "A real 10 k pot with 100 taps: pulses on INC step it up or down, and it keeps its wiper with power off.",
    "csv_misc"
  ],
  [
    "csv_dual_dac_mcp4822",
    "Dual DAC, MCP4822",
    "Two 12-bit analog outputs over SPI from a 2.048 V reference, gain 1x or 2x, LDAC to update both at once.",
    "csv_audio"
  ],
  [
    "csv_waveform_generator_ad9833",
    "Waveform generator, AD9833",
    "A direct digital synthesis chip over SPI: sine, triangle or square on OUT at the frequency its registers set, from a 25 MHz clock, for the AD9833 Arduino libraries.",
    "csv_mcu"
  ],
  [
    "csv_direct_digital_synthesizer_ad9850",
    "Direct digital synthesizer, AD9850",
    "Direct digital synthesis from a 125 MHz clock: a 40-bit serial word sets a sine and a square wave to a fraction of a hertz.",
    "csv_ic"
  ],
  [
    "csv_clock_generator_si5351a",
    "Clock generator, Si5351A",
    "Three clock outputs from 2.5 kHz to 200 MHz off one 25 MHz crystal, set over I2C: the VFO, beacon and retro CPU clock chip.",
    "csv_ic"
  ],
  [
    "csv_rf_power_detector_ad8318",
    "RF power detector, AD8318",
    "Logarithmic RF power detector, 1 MHz to 8 GHz: VOUT falls about 24.5 mV per dB, 2.1 V with no signal to 0.5 V near 0 dBm. Read it with analogRead().",
    "csv_comm"
  ],
  [
    "csv_rf_synthesizer_adf4351",
    "RF synthesizer, ADF4351",
    "Wideband PLL synthesizer, 35 MHz to 4.4 GHz from a 25 MHz reference: six 32-bit registers over CLK, DATA and LE, and LD high once it locks.",
    "csv_comm"
  ],
  [
    "csv_stereo_audio_dac_pt8211",
    "Stereo audio DAC, PT8211",
    "Two 16-bit line outputs from I2S-style serial in, LSB justified, 2.5 V peak to peak around half the supply.",
    "csv_power"
  ],
  [
    "csv_neotrellis_4x4_rgb_keypad",
    "NeoTrellis 4x4 RGB keypad",
    "Sixteen silicone keys over sixteen NeoPixels on one I2C board at 0x2E, for Adafruit_NeoTrellis.h and MultiTrellis grids.",
    "csv_controls"
  ],
  [
    "csv_real_time_clock_ds3231",
    "Real-time clock, DS3231",
    "A clock that keeps time whatever the sketch is doing. Every register is BCD, which catches everybody.",
    "csv_ic"
  ],
  [
    "csv_real_time_clock_ds1307",
    "Real-time clock, DS1307",
    "The older clock: the same BCD registers, 56 bytes of RAM, and a halt bit that keeps a new one stopped. Five volts only.",
    "csv_ic"
  ],
  [
    "csv_real_time_clock_pcf8563",
    "Real-time clock, PCF8563",
    "A clock and calendar tại I2C 0x51 with an alarm, a countdown timer and a VL flag, for RTClib’s RTC_PCF8563.",
    "csv_ic"
  ],
  [
    "csv_real_time_clock_pcf8523",
    "Real-time clock, PCF8523",
    "The Adalogger’s clock at I2C 0x68: time, date, an alarm, two timers and battery switch-over, for RTClib.",
    "csv_power"
  ],
  [
    "csv_dong_ho_thoi_gian_thuc_ds1302",
    "Đồng hồ thời gian thực, DS1302",
    "The kit clock with a coin cell: BCD time and 31 bytes of RAM behind CLK, DAT and RST.",
    "csv_ic"
  ],
  [
    "csv_real_time_clock_rv_3028",
    "Real-time clock, RV-3028",
    "Micro Crystal’s 1 ppm, 45 nA clock tại 0x52 on Pimoroni’s board: BCD time, alarm, timer and a UNIX counter.",
    "csv_ic"
  ],
  [
    "csv_rtc_module_pcf85063a",
    "RTC module, PCF85063A",
    "NXP’s small BCD clock tại 0x51 on Soldered’s board: an alarm, a countdown timer, INT and CLKOUT.",
    "csv_ic"
  ],
  [
    "csv_real_time_clock_with_battery_mcp7940n",
    "Real-time clock with battery, MCP7940N",
    "Microchip’s battery-backed clock at 0x6F: two alarms on MFP, a power-fail time stamp and 64 bytes of SRAM. Set ST to start it.",
    "csv_power"
  ],
  [
    "csv_bluetooth_spp_and_ble_module_jdy_33",
    "Bluetooth SPP and BLE module, JDY-33",
    "A cheap dual-mode Bluetooth serial module: classic SPP for Android and PCs, BLE for iPhones, JDY AT commands at 9600 baud.",
    "csv_comm"
  ],
  [
    "csv_ble_5_0_serial_module_e104_bt52",
    "BLE 5.0 serial module, E104-BT52",
    "Ebyte’s tiny BLE 5.0 module: AT commands with no line ending at 115200 baud, then a transparent link, with LINK and DATA pins.",
    "csv_sensors"
  ],
  [
    "csv_i2c_eeprom_24lc256",
    "I2C EEPROM, 24LC256",
    "Thirty-two kilobytes that keep. Two address bytes, 64-byte pages, and 5 ms of silence after every write.",
    "csv_comm"
  ],
  [
    "csv_spi_sram_23lc1024",
    "SPI SRAM, 23LC1024",
    "128 KB of fast SPI memory, 24-bit addresses, byte, page or sequential, for SRAM_23LC.h. Lost without power.",
    "csv_ic"
  ],
  [
    "csv_i2c_fram_mb85rc256v",
    "I2C FRAM, MB85RC256V",
    "32 KB of memory that survives power off and writes instantly, on I2C at 0x50, for Adafruit_FRAM_I2C.",
    "csv_misc"
  ],
  [
    "csv_rom_song_song_2k_at28c16",
    "ROM song song 2K, AT28C16",
    "2K x 8 parallel EEPROM: put an address on A0 to A10 and its byte comes out. Holds a hex-digit decoder until you write your own bytes.",
    "csv_comm"
  ],
  [
    "csv_ram_16_x_4_74ls189",
    "RAM 16 x 4 74LS189",
    "64-bit RAM, 16 words of 4 bits. The outputs are the stored word inverted, so a 74LS04 usually follows it.",
    "csv_misc"
  ],
  [
    "csv_i_o_expander_pcf8574",
    "I/O expander, PCF8574",
    "Eight more pins on two wires. No registers: a byte out is the pins, a byte in is what they read.",
    "csv_ic"
  ],
  [
    "csv_16_bit_i_o_expander_pcf8575",
    "16-bit I/O expander, PCF8575",
    "Sixteen more pins over I2C tại 0x20 to 0x27: two bytes write and read P0 tới P15, quasi-bidirectional, with an open-drain INT.",
    "csv_ic"
  ],
  [
    "csv_spi_flash_w25q32_4_mb",
    "SPI flash, W25Q32 (4 MB)",
    "Winbond’s 4 MB SPI NOR flash: JEDEC ID EF 40 16, page program, sector and block erase with their busy times.",
    "csv_comm"
  ],
  [
    "csv_i_o_expander_mcp23017",
    "I/O expander, MCP23017",
    "Sixteen more pins, two ports of registers, and interrupts. Tie RESET and the address pins or it is not there.",
    "csv_ic"
  ],
  [
    "csv_i_o_expander_sx1509",
    "I/O expander, SX1509",
    "Sixteen more pins over I2C, each able to fade, blink or breathe an LED, and a keypad scanner, at 3.3 V.",
    "csv_controls"
  ],
  [
    "csv_gpio_expander_aw9523_adafruit",
    "GPIO expander, AW9523 (Adafruit)",
    "Sixteen extra pins over I2C, each an input, an output or a dimmable 37 mA LED driver that needs no resistor.",
    "csv_drivers"
  ],
  [
    "csv_i_o_expander_mcp23008",
    "I/O expander, MCP23008",
    "Eight more pins on two I2C wires: each one an input with an optional pull-up or a push-pull output, and an interrupt pin that says which one changed.",
    "csv_ic"
  ],
  [
    "csv_servo_mo_hinh",
    "Servo mô hình",
    "A pulse width, not a duty cycle. The horn turns to wherever you send it.",
    "csv_sensors"
  ],
  [
    "csv_serial_bus_servo_lx_16a",
    "Serial bus servo, LX-16A",
    "Many servos on one wire: each moves to 0 to 240 degrees by its ID over 115200 baud, and says where it is.",
    "csv_drivers"
  ],
  [
    "csv_robot_hand_5_sg90_servos",
    "Robot hand, 5 SG90 servos",
    "Five fingers on five SG90 tendons: write(0) opens a finger and write(180) closes it, one Servo per pin.",
    "csv_drivers"
  ],
  [
    "csv_humanoid_robot_17_lx_16a_servos",
    "Humanoid robot, 17 LX-16A servos",
    "Seventeen bus servos on one wire, IDs 1 to 17, and an MPU6050 in the chest. Joints only: no gravity, it never falls.",
    "csv_drivers"
  ],
  [
    "csv_biped_robot_6_servos",
    "Biped robot, 6 servos",
    "Hip, knee and ankle MG996Rs on each leg. The legs follow their servos; there is no gravity, so it never falls.",
    "csv_drivers"
  ],
  [
    "csv_pneumatic_cylinder_and_12_v_valve",
    "Pneumatic cylinder and 12 V valve",
    "A 12 V 5/2 valve and an air cylinder: power the coil and the rod shoots out, cut it and it pulls back.",
    "csv_drivers"
  ],
  [
    "csv_fog_machine_show_control_input",
    "Fog machine, show-control input",
    "A fog machine that fogs while its show-control contact is closed: drive it from a relay’s COM and NO.",
    "csv_drivers"
  ],
  [
    "csv_adafruit_jewel_7_rgb_leds",
    "Adafruit Jewel, 7 RGB LEDs",
    "Seven NeoPixels in a 23 mm flower: one in the middle, six around. Adafruit_NeoPixel with 7 LEDs drives it.",
    "csv_misc"
  ],
  [
    "csv_robot_vacuum_base",
    "Robot vacuum base",
    "Two wheel motors, a side brush, two bumper switches and two TCRT5000 cliff sensors in a room with stairs.",
    "csv_drivers"
  ],
  [
    "csv_microwave_door_interlock",
    "Microwave door interlock",
    "Upper and lower latch, stop and monitor switches in the Sharp R-5960 order: the monitor opens first.",
    "csv_ic"
  ],
  [
    "csv_servo_mg996r_metal_gear",
    "Servo, MG996R metal gear",
    "The strong standard-size servo: the same pulses as the SG90, 0.17 s per 60 degrees on 4.8 V, 0.14 s on 6 V.",
    "csv_drivers"
  ],
  [
    "csv_servo_mg995_metal_gear",
    "Servo, MG995 metal gear",
    "A standard-size metal-gear servo, 180 degrees.",
    "csv_drivers"
  ],
  [
    "csv_servo_ds3218_270_degree",
    "Servo, DS3218 270 degree",
    "A 20 kg-cm digital servo with 270 degrees of travel.",
    "csv_drivers"
  ],
  [
    "csv_bus_servo_sts3215",
    "Bus servo, STS3215",
    "The SO-101 arm servo: position, speed, load and temperature by ID on one serial wire, for SCServo.",
    "csv_drivers"
  ],
  [
    "csv_servo_ds3225_25_kg_270_degree",
    "Servo, DS3225 25 kg 270 degree",
    "A 25 kg-cm waterproof digital servo with 270 degrees of travel.",
    "csv_drivers"
  ],
  [
    "csv_pan_tilt_kit_two_sg90_servos",
    "Pan-tilt kit, two SG90 servos",
    "Two micro servos in brackets that aim a camera or a sensor left, right, up and down.",
    "csv_sensors"
  ],
  [
    "csv_may_bom_nuoc_mini",
    "Máy bơm nước mini",
    "A thumb-sized submersible pump: a motor and impeller, up tới 120 L/h on 6 V.",
    "csv_drivers"
  ],
  [
    "csv_fish_feeder_auger_with_cam_switch",
    "Fish feeder, auger with cam switch",
    "A Pololu 1000:1 gearmotor turns a feed screw; a cam switch clicks once a turn, one portion.",
    "csv_controls"
  ],
  [
    "csv_dong_co_co_hop_so_va_encoder",
    "Động cơ có hộp số và encoder",
    "A gearbox motor with a two-channel Hall encoder on its back: count the edges on A and B for how far and how fast, and which way.",
    "csv_sensors"
  ],
  [
    "csv_optical_encoder_600_p_r_lpd3806",
    "Optical encoder 600 P/R, LPD3806",
    "The CNC jog wheel: 600 pulses a turn on A and B, open collector, so count 2400 edges a turn with pull-ups and interrupts.",
    "csv_power"
  ],
  [
    "csv_n20_gear_motor_with_encoder",
    "N20 gear motor with encoder",
    "A tiny metal gearmotor with a Hall encoder on its back shaft, for small robots that count wheel turns.",
    "csv_sensors"
  ],
  [
    "csv_jga25_370_gear_motor_with_encoder",
    "JGA25-370 gear motor with encoder",
    "A 12 V metal gearmotor with a Hall encoder: 374 pulses a wheel turn, for robot cars and PID speed control.",
    "csv_sensors"
  ],
  [
    "csv_khung_xe_robot_2wd",
    "Khung xe robot, 2WD",
    "Two TT gear motors on a deck. Drive one wheel faster than the other and it turns.",
    "csv_drivers"
  ],
  [
    "csv_4wd_robot_car_chassis",
    "4WD robot car chassis",
    "Four TT motors on rubber or mecanum wheels: on mecanum it drives, spins, and slides sideways or diagonally.",
    "csv_drivers"
  ],
  [
    "csv_robot_tu_can_bang",
    "Robot tự cân bằng",
    "An inverted pendulum on two wheels, with its own MPU6050 and TB6612. Let go and it falls, unless your loop drives the wheels under it.",
    "csv_drivers"
  ],
  [
    "csv_motor_driver_drv8833",
    "Motor driver, DRV8833",
    "Two small H bridges from 2.7 V up. Both inputs low coasts, both high brakes.",
    "csv_drivers"
  ],
  [
    "csv_drv8313_bldc_driver",
    "DRV8313 BLDC driver",
    "Three half bridges with enables, the driver of gimbal motors and SimpleFOC boards.",
    "csv_drivers"
  ],
  [
    "csv_cong_tac_hanh_trinh_loai_can_gat",
    "Công tắc hành trình, loại cần gạt",
    "COM rests on NC and moves to NO while the lever is held. The robot limit switch.",
    "csv_drivers"
  ],
  [
    "csv_canh_tay_robot_4_servo",
    "Cánh tay robot, 4 servo",
    "Base, shoulder, elbow and claw: four SG90s, each on its own signal pin.",
    "csv_drivers"
  ],
  [
    "csv_claw_machine_cabinet_stepper_gantry",
    "Claw machine cabinet, stepper gantry",
    "A claw machine you wire up: two NEMA 17s move the gantry, a winch and a servo work the claw, and the prize breaks the chute beam.",
    "csv_drivers"
  ],
  [
    "csv_claw_machine_cabinet_gear_motor_gantry",
    "Claw machine cabinet, gear motor gantry",
    "A claw machine on two gear motors: drive them from an H bridge, lower the winch, close the servo claw and carry a prize to the chute.",
    "csv_drivers"
  ],
  [
    "csv_tu_ban_hang_tu_dong",
    "Tủ bán hàng tự động",
    "Four spirals on continuous servos and a beam across the bin. Turn a spiral once and its front snack falls through the beam.",
    "csv_misc"
  ],
  [
    "csv_pinball_table",
    "Pinball table",
    "A table you wire up: servo flippers, two pop bumpers on one kicker coil, three targets, a drain beam and a plunger. The ball closes the switches it hits.",
    "csv_drivers"
  ],
  [
    "csv_parking_barrier",
    "Parking barrier",
    "An MG996R arm, a traffic light and an HC-SR04 on one post. Send a car: it waits at the line until the arm is up.",
    "csv_sensors"
  ],
  [
    "csv_may_phan_loai_keo_theo_mau",
    "Máy phân loại kẹo theo màu",
    "A feed disc carries each candy under a TCS34725, then drops it on a servo chute. Point the chute at the right bin in time.",
    "csv_drivers"
  ],
  [
    "csv_touchless_soap_dispenser",
    "Touchless soap dispenser",
    "An FC-51 beside the spout and a gear pump under the bottle. Bring a hand in, run the pump, and soap drops into it.",
    "csv_drivers"
  ],
  [
    "csv_servo_driver_pca9685_16_channel",
    "Servo driver, PCA9685 16-channel",
    "Sixteen servo pulses from two I2C wires. It wakes up asleep, at 200 Hz.",
    "csv_drivers"
  ],
  [
    "csv_led_driver_tlc5940",
    "LED driver, TLC5940",
    "Sixteen LED sinks with 4096 steps of PWM each and dot correction, one resistor setting every current, for Tlc5940.h.",
    "csv_drivers"
  ],
  [
    "csv_driver_led_tlc59116_i2c",
    "Driver LED TLC59116 (I2C)",
    "Sixteen LEDs from two I2C wires with no resistors: each output sinks a set current, with an 8-bit PWM and group dimming or blinking.",
    "csv_drivers"
  ],
  [
    "csv_led_driver_tlc59711",
    "LED driver, TLC59711",
    "Twelve 16-bit PWM current sinks in four RGB groups: LEDs need no resistors, and boards chain.",
    "csv_drivers"
  ],
  [
    "csv_led_driver_24_channel_pwm_tlc5947",
    "LED driver 24-channel PWM, TLC5947",
    "Twenty-four 12-bit PWM current sinks on three wires: eight RGB LEDs or a row of bars, no resistors, chainable.",
    "csv_drivers"
  ],
  [
    "csv_stepper_motor_28byj_48_with_uln2003",
    "Stepper motor, 28BYJ-48 with ULN2003",
    "Four coils and a 1:64 gearbox: 4096 half-steps to a turn, and a stall if the sequence jumps.",
    "csv_drivers"
  ],
  [
    "csv_motor_driver_l293d",
    "Motor driver, L293D",
    "Four half bridges. A pair across a motor turns it both ways, and keeps 2.4 V for itself doing it.",
    "csv_drivers"
  ],
  [
    "csv_module_relay",
    "Module relay",
    "A logic level on one side, something that has nothing to do with logic on the other.",
    "csv_drivers"
  ],
  [
    "csv_30_a_relay_board",
    "30 A relay board",
    "A big relay with a 30 A contact on its own board, for heaters, pumps and car fans.",
    "csv_drivers"
  ],
  [
    "csv_motor_driver_module_l298n",
    "Motor driver module, L298N",
    "Two H bridges for a robot car. Three jumpers decide how it is powered and whether ENA and ENB are pins.",
    "csv_drivers"
  ],
  [
    "csv_vnh2sp30_motor_driver",
    "VNH2SP30 motor driver",
    "One big brushed motor, 14 A: INA, INB and PWM, brakes tới ground.",
    "csv_drivers"
  ],
  [
    "csv_cytron_md10c_motor_driver",
    "Cytron MD10C motor driver",
    "One brushed motor, 13 A, 5 to 30 V: just DIR and PWM.",
    "csv_drivers"
  ],
  [
    "csv_cytron_mdd20a_dual_motor_driver",
    "Cytron MDD20A dual motor driver",
    "Two brushed motors, 20 A each: DIR and PWM per motor.",
    "csv_drivers"
  ],
  [
    "csv_l293d_motor_shield",
    "L293D motor shield",
    "Four DC motors or two steppers on two L293Ds and a 74HC595, for AFMotor.",
    "csv_drivers"
  ],
  [
    "csv_adafruit_motor_shield_v2",
    "Adafruit Motor Shield v2",
    "Four DC motors or two steppers over I2C: a PCA9685 and two TB6612s.",
    "csv_drivers"
  ],
  [
    "csv_cnc_shield_v3_with_a4988s",
    "CNC shield v3 with A4988s",
    "Four A4988 stepper drivers on an Uno for GRBL: X, Y, Z and A.",
    "csv_drivers"
  ],
  [
    "csv_multi_function_shield",
    "Multi-function shield",
    "A 4-digit display on two 74HC595s, four LEDs, three buttons, a trimmer and a buzzer, on one shield.",
    "csv_displays"
  ],
  [
    "csv_arduino_motor_shield_rev3",
    "Arduino Motor Shield Rev3",
    "Arduino’s own L298P shield: two DC motors by DIR, PWM and BRAKE pins.",
    "csv_mcu"
  ],
  [
    "csv_otto_diy_biped_robot",
    "Otto DIY biped robot",
    "The walking, dancing Otto robot: four servos for legs and feet, HC-SR04 eyes and a buzzer, for a Nano.",
    "csv_mcu"
  ],
  [
    "csv_arduino_ethernet_shield_2",
    "Arduino Ethernet Shield 2",
    "A W5500 and a microSD slot on SPI: the card works, the network is not simulated.",
    "csv_mcu"
  ],
  [
    "csv_elegoo_smart_robot_car_v4_shield_tb6612",
    "Elegoo Smart Robot Car V4 shield, TB6612",
    "The V4 robot car’s shield from its schematic: a TB6612 for both motors on D5 to D8, a WS2812, an MPU6050, the mode key and the battery on A3.",
    "csv_power"
  ],
  [
    "csv_keyestudio_ks0085_smart_home_kit",
    "Keyestudio KS0085 smart home kit",
    "The smart home kit’s fifteen modules on their Project 15 pins: PIR, buzzer, buttons, LEDs, fan, door and window servos, gas, relay, LCD, light, soil and steam.",
    "csv_displays"
  ],
  [
    "csv_mach_dieu_khien_dong_co_buoc_a4988",
    "Mạch điều khiển động cơ bước, A4988",
    "STEP and DIR in, two coil currents out, and it does nothing until RST is tied to SLP.",
    "csv_drivers"
  ],
  [
    "csv_stepper_driver_drv8825",
    "Stepper driver, DRV8825",
    "The A4988 footprint with 1/32 steps and a 45 V rail. The mode pins mean something else.",
    "csv_drivers"
  ],
  [
    "csv_tmc2208_stepper_driver",
    "TMC2208 stepper driver",
    "The quiet 3D printer driver: STEP and DIR like an A4988, but 1/8 step left alone and no reset to link.",
    "csv_drivers"
  ],
  [
    "csv_tmc2209_stepper_driver",
    "TMC2209 stepper driver",
    "The TMC2208 with 1/32 and 1/64 on its mode pins, a SPREAD pin, and 29 V at most.",
    "csv_drivers"
  ],
  [
    "csv_tmc2100_stepper_driver",
    "TMC2100 stepper driver",
    "Trinamic in standalone mode: each CFG pin low, high or left open, nine step settings from two pins.",
    "csv_drivers"
  ],
  [
    "csv_drv8834_low_voltage_stepper_driver",
    "DRV8834 low-voltage stepper driver",
    "For small low-voltage steppers, 2.5 to 10.8 V: M0 open is a third setting, and SLP must be driven high.",
    "csv_drivers"
  ],
  [
    "csv_drv8880_stepper_driver",
    "DRV8880 stepper driver",
    "A 45 V carrier whose ENABLE is active high, with two pins that turn the current down to 75, 50 or 25 percent.",
    "csv_drivers"
  ],
  [
    "csv_tb67s109_stepper_driver",
    "TB67S109 stepper driver",
    "Toshiba’s 4 A, 47 V driver on a StepStick: up to 1/32 step, but all mode pins low is standby and EN must be driven low.",
    "csv_drivers"
  ],
  [
    "csv_tb6600_stepper_driver",
    "TB6600 stepper driver",
    "The boxed CNC driver: PUL, DIR and ENA are optocouplers, the DIP switches set the microsteps and up to 4 A, and ENA lit turns it off.",
    "csv_drivers"
  ],
  [
    "csv_dm542_stepper_driver",
    "DM542 stepper driver",
    "The big-motor stepper driver: opto-isolated PUL, DIR and ENA, 18 to 50 V, 1 to 4.2 A peak, 400 to 25600 pulses a turn for a NEMA 23.",
    "csv_drivers"
  ],
  [
    "csv_stepper_driver_tmc2130_silentstepstick_spi",
    "Stepper driver, TMC2130 SilentStepStick (SPI)",
    "Trinamic’s SPI StepStick: STEP and DIR, plus registers for 1/256 microsteps, run and hold current, direction and status, for TMCStepper.",
    "csv_drivers"
  ],
  [
    "csv_stepper_driver_easydriver_a3967",
    "Stepper driver, EasyDriver (A3967)",
    "SparkFun’s red EasyDriver: STEP and DIR for small steppers, 1/8 step out of the box, 150 to 750 mA, the AccelStepper classic.",
    "csv_drivers"
  ],
  [
    "csv_stepper_driver_with_motion_controller_tmc5",
    "Stepper driver with motion controller, TMC5160 (SPI)",
    "Trinamic’s SPI driver with its own ramp generator: write a target position and it moves there and stops. About 3 A RMS, 8 to 60 V, for TMCStepper.",
    "csv_drivers"
  ],
  [
    "csv_stepper_driver_with_motion_engine_l6470_ds",
    "Stepper driver with motion engine, L6470 dSPIN AutoDriver",
    "ST’s dSPIN on SparkFun’s AutoDriver: send Run, Move, GoTo or GoHome over SPI and it makes every step itself, with acceleration.",
    "csv_drivers"
  ],
  [
    "csv_dong_co_buoc_nema_17",
    "Động cơ bước, NEMA 17",
    "Two coils, 200 steps a turn, and lost steps if you ask it to go faster than it can.",
    "csv_misc"
  ],
  [
    "csv_dong_co_buoc_hai_truc",
    "Động cơ bước hai trục",
    "Two steppers on one axis, a hand each, like a clock: two pairs of coils, 200 steps a turn.",
    "csv_ic"
  ],
  [
    "csv_irf520_mosfet_module",
    "IRF520 MOSFET module",
    "The purple MOSFET board: SIG to the gate, but the IRF520 is only half on from a 5 V pin.",
    "csv_drivers"
  ],
  [
    "csv_d4184_dual_mosfet_switch_module",
    "D4184 dual MOSFET switch module",
    "Two logic-level MOSFETs in parallel: a 3.3 V or 5 V pin switches up tới 15 A.",
    "csv_drivers"
  ],
  [
    "csv_module_relay_hai_kenh",
    "Module relay, hai kênh",
    "Two relays with optocouplers, active low: LOW on IN is on.",
    "csv_drivers"
  ],
  [
    "csv_module_relay_bon_kenh",
    "Module relay, bốn kênh",
    "Four relays in a row, active low, each on its own terminal.",
    "csv_drivers"
  ],
  [
    "csv_8_channel_relay_board",
    "8-channel relay board",
    "Eight SRD relays with optocouplers, active low, on 5, 12 or 24 V coils: a whole room of lamps from one header.",
    "csv_drivers"
  ],
  [
    "csv_16_channel_relay_board",
    "16-channel relay board",
    "Sixteen relays on one board, IN1 to IN16, 12 V coils.",
    "csv_drivers"
  ],
  [
    "csv_relay_shield_arduino_4_relays",
    "Relay shield, Arduino 4 Relays",
    "Four relays on one Uno shield, on D4, D7, D8 and D12: HIGH is on, each with NO, COM and NC on a screw terminal.",
    "csv_mcu"
  ],
  [
    "csv_solid_state_relay_ssr_25da_g3mb_202p",
    "Solid-state relay, SSR-25DA / G3MB-202P",
    "An LED in, a TRIAC or MOSFET out, no click. The AC ones turn off only at a current zero, so on DC they stay on.",
    "csv_mcu"
  ],
  [
    "csv_ssr_module_1_channel_g3mb_202p",
    "SSR module, 1-channel G3MB-202P",
    "One solid-state relay for AC loads, low level trigger, no click.",
    "csv_drivers"
  ],
  [
    "csv_ssr_board_2_channel_g3mb_202p",
    "SSR board, 2-channel G3MB-202P",
    "Two solid-state relays for AC loads, low level trigger.",
    "csv_drivers"
  ],
  [
    "csv_ssr_board_4_channel_g3mb_202p",
    "SSR board, 4-channel G3MB-202P",
    "Four solid-state relays for AC loads, low level trigger.",
    "csv_drivers"
  ],
  [
    "csv_ssr_board_8_channel_g3mb_202p",
    "SSR board, 8-channel G3MB-202P",
    "Eight solid-state relays for AC loads, low level trigger.",
    "csv_drivers"
  ],
  [
    "csv_ac_dimmer_robotdyn",
    "AC dimmer, RobotDyn",
    "Z-C pulses at each zero of the AC; a pulse on PSM later fires its TRIAC. Phase-control dimming with RBDdimmer.",
    "csv_mcu"
  ],
  [
    "csv_drv2605l_haptic_driver",
    "DRV2605L haptic driver",
    "Plays 123 haptic effects (clicks, buzzes, ramps) on a vibration motor, I2C at 0x5A, Adafruit_DRV2605.",
    "csv_drivers"
  ],
  [
    "csv_van_dien_tu",
    "Van điện từ",
    "A coil and a plunger. It needs a transistor, and a diode across it for the kick when it lets go.",
    "csv_ic"
  ],
  [
    "csv_solenoid_valve_12_v_water",
    "Solenoid valve, 12 V water",
    "A normally closed 12 V water valve: power the coil and water flows.",
    "csv_sensors"
  ],
  [
    "csv_solenoid_lock_12_v",
    "Solenoid lock, 12 V",
    "A 12 V cabinet lock: locked with no power, open while the coil is on.",
    "csv_drivers"
  ],
  [
    "csv_bo_kich_thang_12_v",
    "Bộ kích thẳng, 12 V",
    "A rod that pushes out and pulls in on 12 V. Reverse the wires to reverse it; at each end a limit switch stops it by itself.",
    "csv_controls"
  ],
  [
    "csv_brushless_motor_and_30_a_esc",
    "Brushless motor and 30 A ESC",
    "An A2212 1000KV outrunner on a 30 A ESC: a servo pulse is the throttle, and it will not spin until it has seen 1000 us to arm.",
    "csv_sensors"
  ],
  [
    "csv_gimbal_motor_gm2804_with_as5600",
    "Gimbal motor GM2804 with AS5600",
    "A three-phase gimbal motor with a magnetic angle sensor on its back, for SimpleFOC: smooth, silent and it holds any angle.",
    "csv_sensors"
  ],
  [
    "csv_nam_cham_dien_giu_p20_15",
    "Nam châm điện giữ, P20/15",
    "A coil in a steel cup: 2.5 kg on a flat plate with the current on, nothing with it off. A MOSFET and a diode drive it.",
    "csv_drivers"
  ],
  [
    "csv_module_peltier_tec1_12706",
    "Module Peltier, TEC1-12706",
    "Six amps at 12 V pumps heat from one face to the other. Its cold face is only as cold as the heat sink on its hot one is good.",
    "csv_misc"
  ],
  [
    "csv_loa_8_ohm",
    "Loa, 8 ohm",
    "Eight ohms, so 100 ohms in series or a transistor, and tone() plays through it.",
    "csv_ic"
  ],
  [
    "csv_3_5_mm_audio_jack",
    "3.5 mm audio jack",
    "A stereo headphone jack on a breakout: tip left, ring right, and shunts that tell a sketch a plug is in.",
    "csv_audio"
  ],
  [
    "csv_i2s_amplifier_max98357a",
    "I2S amplifier, MAX98357A",
    "Samples in over I2S, up to 3 W out: a speaker on its terminal plays what an ESP32 sends it, at 3 to 15 dB.",
    "csv_mcu"
  ],
  [
    "csv_audio_amplifier_tda2030",
    "Audio amplifier, TDA2030",
    "A class AB amp board: audio in, about 33 times out into a speaker, clipping near its rails.",
    "csv_audio"
  ],
  [
    "csv_stereo_amplifier_pam8403",
    "Stereo amplifier, PAM8403",
    "Two 3 W class-D amplifiers on a green board: 24 dB of gain, each speaker across its own bridged pair.",
    "csv_audio"
  ],
  [
    "csv_i2s_dac_pcm5102a",
    "I2S DAC, PCM5102A",
    "TI’s 32-bit stereo DAC on the purple GY-PCM5102: I2S in from an ESP32 or Pico, 2.1 V rms line out on its jack.",
    "csv_mcu"
  ],
  [
    "csv_vs1053_mp3_midi_codec",
    "VS1053 MP3/MIDI codec",
    "The VS1053 codec on SPI with DREQ flow control: real-time MIDI plays notes, MP3 data is timed, not decoded.",
    "csv_sensors"
  ],
  [
    "csv_mp3_player_yx5300",
    "MP3 player, YX5300",
    "The red serial MP3 board: 8-byte commands at 9600 baud play tệps by number or folder, for MD_YX5300.h.",
    "csv_audio"
  ],
  [
    "csv_i2s_dac_uda1334a_adafruit",
    "I2S DAC, UDA1334A (Adafruit)",
    "Adafruit’s I2S stereo DAC: samples in from an ESP32, line-level stereo out on its jack, no master clock needed.",
    "csv_mcu"
  ],
  [
    "csv_i2s_amplifier_ns4168",
    "I2S amplifier, NS4168",
    "The mono I2S class-D amp in M5Stack’s Atom Echo: 2.5 W into a speaker, CTRL picks the channel or shuts it down.",
    "csv_mcu"
  ],
  [
    "csv_mp3_player_jq6500",
    "MP3 player, JQ6500",
    "Serial MP3 module with microSD and 16 MB flash: 7E-framed commands at 9600 baud play tệps by number or folder, for JQ6500_Serial.h.",
    "csv_comm"
  ],
  [
    "csv_amplifier_tda7297",
    "Amplifier, TDA7297",
    "2 x 15 W stereo bridge amplifier board for 6 to 18 V: 30 dB of gain, speakers across L+ and L-, an input from a phone or tone().",
    "csv_misc"
  ],
  [
    "csv_voice_module_wt588d",
    "Voice module, WT588D",
    "Voice playback chip with up to 220 recorded voices: one-wire commands pick a voice, set the volume or stop, and BUSY says when it is done.",
    "csv_ic"
  ],
  [
    "csv_8x16_led_matrix_tm1640",
    "8x16 LED matrix, TM1640",
    "A red 8x16 dot matrix on two wires: one byte a column, written least significant bit first with no acknowledge, and eight brightness steps.",
    "csv_displays"
  ],
  [
    "csv_16x9_charlieplex_led_matrix_is31fl3731",
    "16x9 CharliePlex LED matrix, IS31FL3731",
    "Adafruit’s 144-LED CharliePlex board: every LED its own 8-bit PWM, eight frames to flip between, and a movie mode that plays them by itself.",
    "csv_displays"
  ],
  [
    "csv_4_character_intelligent_display_dl1414",
    "4-character intelligent display, DL1414",
    "The 1980s “intelligent” display: four red seventeen-segment characters with their own ASCII ROM. Seven data lines, two address lines, one strobe.",
    "csv_displays"
  ],
  [
    "csv_128x64_graphic_lcd_uc1701_mini12864",
    "128x64 graphic LCD, UC1701 Mini12864",
    "The Mini12864 graphic LCD: 128x64 dots of dark ink on gray-green glass over write-only SPI, ST7565-style commands, U8g2 ready.",
    "csv_displays"
  ],
  [
    "csv_fm_radio_module_rda5807m",
    "FM radio module, RDA5807M",
    "A single-chip FM stereo receiver on I2C: tune and seek, read RSSI, the stereo flag and RDS station names from simulated stations.",
    "csv_comm"
  ],
  [
    "csv_audio_codec_es8388",
    "Audio codec, ES8388",
    "The stereo codec on the ESP32 Audio Kit and LyraT: I2C to set it up, I2S both ways, line in through a PGA and line out with volume.",
    "csv_mcu"
  ],
  [
    "csv_audio_codec_es8311",
    "Audio codec, ES8311",
    "The mono codec behind the ESP32-S3-BOX’s speaker and microphone: Espressif’s es8311 driver sets it up, I2S carries the sound.",
    "csv_mcu"
  ],
  [
    "csv_mono_amplifier_2_5_w_pam8302a",
    "Mono amplifier 2.5 W, PAM8302A",
    "Adafruit’s one-channel class-D amp: 20 dB of gain, a speaker across OUT+ and OUT-, 2.5 W from 5 V, and a shutdown pin.",
    "csv_audio"
  ],
  [
    "csv_stereo_amplifier_2_8_w_with_i2c_gain_tpa20",
    "Stereo amplifier 2.8 W with I2C gain, TPA2016",
    "Adafruit’s stereo class-D amp: 2.8 W a channel, volume set in code over I2C from -28 to +30 dB, each side switchable.",
    "csv_audio"
  ],
  [
    "csv_modulino_buzzer",
    "Modulino Buzzer",
    "Arduino’s Qwiic piezo node. tone(frequency, milliseconds) plays a note on the node and noTone() stops it.",
    "csv_mcu"
  ],
  [
    "csv_modulino_pixels",
    "Modulino Pixels",
    "Arduino’s Qwiic node with eight RGB LEDs. set(index, color, brightness) fills them and show() sends the row.",
    "csv_mcu"
  ],
  [
    "csv_may_in_hoa_don_nhiet",
    "Máy in hóa đơn nhiệt",
    "Text, bold, inverse, double size and barcodes on a paper roll, over TTL serial at 19200 baud.",
    "csv_misc"
  ],
  [
    "csv_ban_phim_4x4",
    "Bàn phím, 4x4",
    "Sixteen keys on eight pins. Scan a row tại a time, and mind the ghosting.",
    "csv_misc"
  ],
  [
    "csv_ban_phim_4x3_kieu_dien_thoai",
    "Bàn phím, 4x3 kiểu điện thoại",
    "The twelve keys off a telephone, on seven pins. The same scan, two pins cheaper.",
    "csv_misc"
  ],
  [
    "csv_ban_phim_5x4_kieu_may_tinh_bo_tui",
    "Bàn phím, 5x4 kiểu máy tính bỏ túi",
    "Twenty keys on nine pins, printed the way a desk calculator is: four operators, a point, clear and equals.",
    "csv_misc"
  ],
  [
    "csv_keypad_1x4_strip",
    "Keypad, 1x4 strip",
    "Four keys on one common line: scan it with the Keypad library as one row of four. The ribbon is not in key order.",
    "csv_sensors"
  ],
  [
    "csv_keyboard_switch_with_diode_cherry_mx_gater",
    "Keyboard switch with diode (Cherry MX, Gateron, Kailh choc)",
    "A mechanical key switch with its matrix diode: COL, switch, diode, ROW. Pick MX Red, Brown or Blue, Gateron or Kailh choc, with or without a hot-swap socket.",
    "csv_displays"
  ],
  [
    "csv_bo_dieu_khien_ban_phim_tca8418",
    "Bộ điều khiển bàn phím, TCA8418",
    "TI’s I2C keypad scanner on Adafruit’s breakout, with a 4x4 keypad: a ten-event FIFO of presses and releases, an INT pin, and ten spare GPIOs.",
    "csv_controls"
  ],
  [
    "csv_power_led_1_w_or_3_w_star",
    "Power LED, 1 W or 3 W star",
    "A 350 or 700 mA die on an aluminum star: a MOSFET and a power resistor, or it burns.",
    "csv_drivers"
  ],
  [
    "csv_led_strip_12_v_single_color",
    "LED strip, 12 V single color",
    "Plain 12 V LED strip in one color: three LEDs and a resistor per cuttable segment.",
    "csv_displays"
  ],
  [
    "csv_led_strip_12_v_rgb",
    "LED strip, 12 V RGB",
    "Plain 12 V RGB strip: pull R, G and B low through a MOSFET each.",
    "csv_displays"
  ],
  [
    "csv_el_wire_with_inverter",
    "EL wire with inverter",
    "Glowing wire on a 2xAA or 12 V inverter: switch its DC input with a MOSFET and it lights.",
    "csv_drivers"
  ],
  [
    "csv_led_hai_mau_ky_011",
    "LED hai màu, KY-011",
    "Red and yellow-green dice under one lens on a shared leg. PWM the two legs for orange and yellow.",
    "csv_misc"
  ],
  [
    "csv_mo_dun_den_giao_thong",
    "Mô-đun đèn giao thông",
    "Red, yellow and green LEDs with their resistors on a little board: a pin high lights each.",
    "csv_misc"
  ],
  [
    "csv_mo_dun_laser_ky_008",
    "Mô-đun laser KY-008",
    "A red laser diode behind a resistor between S and GND: S high lights the beam.",
    "csv_ic"
  ],
  [
    "csv_infrared_led_940_nm",
    "Infrared LED, 940 nm",
    "An IR LED behind its resistor: flash it at 38 kHz and every VS1838B it points at reads the code. Hover to see its beam.",
    "csv_comm"
  ],
  [
    "csv_ky_005_infrared_led_module",
    "KY-005 infrared LED module",
    "An IR LED on a three-pin board, S to the anode: IRremote sends with it and another board’s receiver decodes it.",
    "csv_comm"
  ],
  [
    "csv_ky_034_7_color_flash_led",
    "KY-034 7-color flash LED",
    "An LED with its own chip: power S and it cycles seven colors by itself. PWM restarts it on red.",
    "csv_sensors"
  ],
  [
    "csv_transistor_npn_hoac_pnp",
    "Transistor (NPN hoặc PNP)",
    "The part that lets a board pin run something a board pin cannot run.",
    "csv_ic"
  ],
  [
    "csv_opto_4n35",
    "Opto, 4N35",
    "An infrared LED and a phototransistor in one DIP-6, with no wire between them: switch a circuit you cannot connect to.",
    "csv_comm"
  ],
  [
    "csv_opto_triac_moc3021",
    "Opto-TRIAC, MOC3021",
    "An LED and a light-fired TRIAC in one DIP: a board pin drives a mains TRIAC’s gate through light alone.",
    "csv_sensors"
  ],
  [
    "csv_schmitt_trigger_optocoupler_h11l1",
    "Schmitt trigger optocoupler, H11L1",
    "An LED in, a clean open-collector logic edge out, with hysteresis and only light between the two sides: MIDI in, zero-cross, isolated pulses.",
    "csv_mcu"
  ],
  [
    "csv_jfet_2n5457_j201",
    "JFET, 2N5457 / J201",
    "The transistor that is on until its gate turns it off: IDSS with the gate at the source, a nanoamp of gate.",
    "csv_ic"
  ],
  [
    "csv_scr_2n5060_c106",
    "SCR, 2N5060 / C106",
    "A gate pulse turns it on and only the anode current turns it off: a latch on DC, half-wave control on AC.",
    "csv_sensors"
  ],
  [
    "csv_triac_bt136_bta16",
    "TRIAC, BT136 / BTA16",
    "Two SCRs back to back on one gate: it switches AC both ways and turns off at every current zero.",
    "csv_mcu"
  ],
  [
    "csv_di_ot",
    "Đi-ốt",
    "One way only. For flyback, for steering, and for a battery in backwards.",
    "csv_power"
  ],
  [
    "csv_mang_4_dien_tro",
    "Mạng 4 điện trở",
    "Four pull-ups or pull-downs in one row of pins.",
    "csv_power"
  ],
  [
    "csv_mang_8_dien_tro",
    "Mạng 8 điện trở",
    "Eight pull-ups in one part, the partner every DIP switch wants.",
    "csv_power"
  ],
  [
    "csv_cong_tac_nghieng",
    "Công tắc nghiêng",
    "A ball that rolls off the contacts when you tip it. Click to tip it.",
    "csv_misc"
  ],
  [
    "csv_loa_piezo",
    "Loa piezo",
    "Makes whatever tone you drive it with, and shows it.",
    "csv_audio"
  ],
  [
    "csv_toggle_switch_spdt",
    "Toggle switch, SPDT",
    "A bat-handle ON-ON toggle: throw it to move the middle leg between the outer two.",
    "csv_controls"
  ],
  [
    "csv_rocker_switch_spst",
    "Rocker switch, SPST",
    "An on-off rocker: I connects its two legs, O opens them.",
    "csv_controls"
  ],
  [
    "csv_emergency_stop_button",
    "Emergency stop button",
    "A latching mushroom button with a normally closed contact: press to cut the circuit.",
    "csv_controls"
  ],
  [
    "csv_24v_opto_input_dst_1r4p",
    "24V opto input, DST-1R4P",
    "Four PC817 opto inputs for 24 V PLC signals: 24 V on an input pulls its Q output low on the 5 V side.",
    "csv_misc"
  ],
  [
    "csv_433_mhz_key_fob_4_buttons",
    "433 MHz key fob, 4 buttons",
    "The garage remote: hold A to D and its EV1527 code reaches every XY-MK-5V, ready for rc-switch.",
    "csv_controls"
  ],
  [
    "csv_433_mhz_door_sensor",
    "433 MHz door sensor",
    "Click to open the door: the magnet moves away and it sends its EV1527 code to every XY-MK-5V.",
    "csv_sensors"
  ],
  [
    "csv_ppm_encoder_3dr_arduppm",
    "PPM encoder, 3DR (ArduPPM)",
    "Eight receiver channels in, one PPM wire out to a flight controller, with ArduPPM’s failsafe if a channel goes quiet.",
    "csv_controls"
  ],
  [
    "csv_ablenet_big_red_adaptive_switch",
    "AbleNet BIG Red adaptive switch",
    "A big 5 in adaptive switch on a 3.5 mm mono plug: press anywhere on the top to close it.",
    "csv_controls"
  ],
  [
    "csv_buzz_wire_game",
    "Buzz-wire game",
    "The steady-hand game: the wand touching the wire joins WAND to WIRE, and the posts are START and END.",
    "csv_misc"
  ],
  [
    "csv_magstripe_card_reader_magtek_ttl",
    "Magstripe card reader, MagTek TTL",
    "On 5 V, a swipe pulls CP low, then STROBE pulses once a bit with DATA low for a one: track 2, as MagTek’s TTL readers send it.",
    "csv_misc"
  ],
  [
    "csv_touch_object_banana_foil_pencil_drawing",
    "Touch object: banana, foil, pencil drawing",
    "A banana, apple, foil, pencil drawing or play dough with a clip lead. Touch it, and a CapacitiveSensor sketch reads the touch: a fruit piano.",
    "csv_sensors"
  ],
  [
    "csv_modulino_buttons",
    "Modulino Buttons",
    "Arduino’s Qwiic node with three buttons and three lamps. Read A, B and C with update() and isPressed(); light the lamps with setLeds().",
    "csv_mcu"
  ],
  [
    "csv_modulino_knob",
    "Modulino Knob",
    "Arduino’s Qwiic rotary encoder node with a push switch. get() counts detents, set() moves the count and isPressed() reads the shaft.",
    "csv_mcu"
  ],
  [
    "csv_membrane_potentiometer_softpot",
    "Membrane potentiometer, SoftPot",
    "A thin touch strip that reads where you press, 10 k end to end. With no finger the wiper floats, so it needs a pull-down.",
    "csv_sensors"
  ],
  [
    "csv_coi_buzzer",
    "Còi buzzer",
    "Sounds when it is driven, and shows it on screen.",
    "csv_audio"
  ],
  [
    "csv_coi_bao_dong_12_v",
    "Còi báo động, 12 V",
    "A 12 V horn with its own oscillator: give it 6 tới 12 V through a MOSFET and it wails.",
    "csv_drivers"
  ],
  [
    "csv_signal_tower_patlite_lr4",
    "Signal tower, Patlite LR4",
    "A 24 V stack light with red, amber and green tiers and a buzzer: switch a color wire to light its tier, 40 mA each.",
    "csv_sensors"
  ],
  [
    "csv_arduino_nano",
    "Arduino Nano",
    "The same ATmega328P, small enough to push into the breadboard, with two extra analog pins.",
    "csv_mcu"
  ],
  [
    "csv_arduino_mega_2560_r3",
    "Arduino Mega 2560 R3",
    "Fifty-four digital pins, sixteen analog inputs and four serial ports, at the real addresses.",
    "csv_mcu"
  ],
  [
    "csv_arduino_leonardo",
    "Arduino Leonardo",
    "Arduino Leonardo (ATmega32U4). An Uno-shaped board whose USB goes straight to the chip: Serial is the USB and Serial1 is pins 0 and 1. Load one of the built-in programs, or your own ELF, and the monitor shows what it prints.",
    "csv_mcu"
  ],
  [
    "csv_esp32_c6_devkitc_1",
    "ESP32-C6-DevKitC-1",
    "ESP32-C6-DevKitC-1. A RISC-V board with thirty-one GPIOs and an addressable RGB LED on GPIO 8: load one of the built-in programs, or your own ELF, and its UART appears in the serial monitor.",
    "csv_mcu"
  ],
  [
    "csv_esp32_devkit_v1",
    "ESP32 DevKit V1",
    "The classic ESP32 on our own Xtensa core, at 240 MHz. Write your sketch or pick an example, and press Run: it compiles in the tab.",
    "csv_mcu"
  ],
  [
    "csv_esp32_s3_devkitc_1",
    "ESP32-S3-DevKitC-1",
    "The ESP32-S3-DevKitC-1 on our own Xtensa core, at 240 MHz, with its RGB LED on the RMT. Write your sketch or pick an example, and press Run: it compiles in the tab.",
    "csv_mcu"
  ],
  [
    "csv_esp8266_nodemcu_v1_0",
    "ESP8266 NodeMCU V1.0",
    "The NodeMCU on our own Xtensa core, at 80 MHz. D0 to D8 are not GPIO numbers and both LEDs are active low, here as on the desk.",
    "csv_mcu"
  ],
  [
    "csv_seeed_xiao_samd21",
    "Seeed XIAO SAMD21",
    "Seeed XIAO SAMD21 (ATSAMD21G18A). A thumbnail-sized Cortex-M0+ board: eleven pads that are all analog inputs, Serial on the chip’s own USB and Serial1 on D6 and D7.",
    "csv_mcu"
  ],
  [
    "csv_arduino_pro_mini_5_v_16_mhz",
    "Arduino Pro Mini, 5 V 16 MHz",
    "The Nano without its USB: the same chip and the same programs, in the smallest Arduino there is.",
    "csv_mcu"
  ],
  [
    "csv_arduino_pro_mini_3_3_v_8_mhz",
    "Arduino Pro Mini, 3.3 V 8 MHz",
    "The Pro Mini at 3.3 V and 8 MHz. A sketch built for 16 MHz runs at half speed on it, as it does on the bench.",
    "csv_mcu"
  ],
  [
    "csv_arduino_micro",
    "Arduino Micro",
    "The Leonardo shrunk to push into a breadboard: USB on the chip, pin 13 LED and all.",
    "csv_mcu"
  ],
  [
    "csv_sparkfun_pro_micro",
    "SparkFun Pro Micro",
    "The Leonardo’s chip on a Pro Mini footprint. No pin 13 LED: its lamps are RX and TX, lit by pulling low.",
    "csv_mcu"
  ],
  [
    "csv_wemos_d1_mini",
    "Wemos D1 mini",
    "The NodeMCU’s ESP8266 on a board a third the size, with the same D0 to D8 names.",
    "csv_mcu"
  ],
  [
    "csv_esp_01s",
    "ESP-01S",
    "An ESP8266 with eight pins and four of them GPIO. Wired with jumpers, because it will not sit in a breadboard.",
    "csv_mcu"
  ],
  [
    "csv_mo_dun_esp_12f",
    "Mô-đun ESP-12F",
    "The bare ESP8266 module a NodeMCU carries: 22 pads and no resistors, so the circuit pulls EN up, GPIO15 down, GPIO0 and GPIO2 up.",
    "csv_mcu"
  ],
  [
    "csv_seeed_xiao_esp32_c3",
    "Seeed XIAO ESP32-C3",
    "The ESP32-C3 on a thumbnail. D0 to D10 are the XIAO’s own numbers, not GPIOs.",
    "csv_mcu"
  ],
  [
    "csv_seeed_xiao_esp32_c6",
    "Seeed XIAO ESP32-C6",
    "The ESP32-C6 on a thumbnail. D0 to D10 are the XIAO’s own numbers, and the user LED is on GPIO 15, lit LOW.",
    "csv_mcu"
  ],
  [
    "csv_esp32_devkitc_v4",
    "ESP32-DevKitC V4",
    "Espressif’s own ESP32 board: thirty-eight pins named by GPIO, an inch between the rows, no user LED.",
    "csv_mcu"
  ],
  [
    "csv_freenove_esp32_wrover",
    "Freenove ESP32-WROVER",
    "Freenove’s ESP32-WROVER: forty pins named by GPIO, a blue LED on GPIO 2 and an OV2640 socket. The OV2640 is not simulated.",
    "csv_mcu"
  ],
  [
    "csv_espressif_esp32_s3_box_3",
    "Espressif ESP32-S3-BOX-3",
    "Espressif’s ESP32-S3 box: a 2.4 inch 320x240 screen wired as the board wires it, a CONFIG button and sixteen GPIOs on the dock’s Pmod headers. Touch, the IMU and audio are drawn but not simulated.",
    "csv_mcu"
  ],
  [
    "csv_lilygo_t_watch_s3",
    "LilyGO T-Watch S3",
    "LilyGO’s ESP32-S3 watch: a 240x240 screen and a real-time clock inside, wired as LilyGO wires them. No header; touch, motion, audio and LoRa are not simulated.",
    "csv_mcu"
  ],
  [
    "csv_lilygo_t_deck",
    "LilyGO T-Deck",
    "LilyGO’s ESP32-S3 handheld: a 320x240 screen and a trackball inside, wired as LilyGO wires them. The keyboard is drawn but not simulated yet; no header.",
    "csv_mcu"
  ],
  [
    "csv_esp32_c6_supermini",
    "ESP32-C6 SuperMini",
    "The ESP32-C6 on a thumbnail board: every GPIO by its number, a blue LED lit HIGH on GPIO 15 and a WS2812 on GPIO 8.",
    "csv_mcu"
  ],
  [
    "csv_teensy_4_0",
    "Teensy 4.0",
    "PJRC’s Teensy 4.0 on our own Cortex-M7 core: an NXP i.MX RT1062 at 600 MHz with a hardware FPU. Write a Teensyduino sketch and press Run.",
    "csv_mcu"
  ],
  [
    "csv_teensy_4_1",
    "Teensy 4.1",
    "The Teensy 4.0’s i.MX RT1062 on 48 pins, with Serial8 and A14 to A17. Write a Teensyduino sketch and press Run.",
    "csv_mcu"
  ],
  [
    "csv_wemos_lolin32_lite",
    "Wemos LOLIN32 Lite",
    "A classic ESP32 with a LiPo socket. The blue LED on GPIO 22 lights when the pin is LOW.",
    "csv_power"
  ],
  [
    "csv_seeed_xiao_esp32_s3",
    "Seeed XIAO ESP32-S3",
    "The ESP32-S3 on a thumbnail. D0 to D10 are the XIAO’s own numbers, and the user LED is on GPIO 21, lit LOW.",
    "csv_mcu"
  ],
  [
    "csv_arduino_nano_esp32",
    "Arduino Nano ESP32",
    "An ESP32-S3 on the Nano outline, with an orange LED on D13 and an RGB LED that lights LOW.",
    "csv_mcu"
  ],
  [
    "csv_arduino_nano_rp2040_connect",
    "Arduino Nano RP2040 Connect",
    "The Pico’s RP2040 on the Nano outline, with an LED on D13. The radio and the IMU are not modeled.",
    "csv_mcu"
  ],
  [
    "csv_esp32_c3_supermini",
    "ESP32-C3 SuperMini",
    "The smallest C3 board in common use, with a blue LED that lights when its pin is LOW.",
    "csv_mcu"
  ],
  [
    "csv_arduino_uno_r4_wifi",
    "Arduino Uno R4 WiFi",
    "The Uno R4 with a 12 x 8 LED matrix to draw on, and WiFi on a simulated network.",
    "csv_mcu"
  ],
  [
    "csv_arduino_uno_q",
    "Arduino UNO Q",
    "The UNO Q’s STM32U585 microcontroller on the Uno’s headers. Sketches, Serial and Wire run; the Linux side is drawn, not simulated.",
    "csv_mcu"
  ],
  [
    "csv_cheap_yellow_display_esp32_2432s028r",
    "Cheap Yellow Display (ESP32-2432S028R)",
    "A classic ESP32 behind a 2.8 inch touch screen, wired as the board wires it, with an RGB LED that lights LOW.",
    "csv_mcu"
  ],
  [
    "csv_lilygo_ttgo_t_display",
    "LilyGO TTGO T-Display",
    "A classic ESP32 with a 1.14 inch color screen and two buttons on the board.",
    "csv_mcu"
  ],
  [
    "csv_soldered_inkplate_6_6_inch_e_paper",
    "Soldered Inkplate 6 (6 inch e-paper)",
    "An ESP32 behind a 6 inch 800x600 e-paper panel with eight grays, a microSD slot and 16 spare expander pins.",
    "csv_mcu"
  ],
  [
    "csv_heltec_wifi_lora_32_v3",
    "Heltec WiFi LoRa 32 V3",
    "The Meshtastic board: an ESP32-S3 with an OLED on GPIO 17 and 18 and a white LED on GPIO 35. The LoRa radio is drawn only.",
    "csv_mcu"
  ],
  [
    "csv_lilygo_t_display_s3",
    "LilyGO T-Display S3",
    "An ESP32-S3 behind a 1.9 inch screen, with buttons on GPIO 0 and 14. The parallel screen is drawn but not simulated yet.",
    "csv_mcu"
  ],
  [
    "csv_waveshare_esp32_s3_zero",
    "Waveshare ESP32-S3-Zero",
    "The ESP32-S3 on a 23.5 mm board, its pads named by GPIO and a NeoPixel on GPIO 21.",
    "csv_mcu"
  ],
  [
    "csv_xiao_esp32s3_sense",
    "XIAO ESP32S3 Sense",
    "The XIAO ESP32-S3 with its camera board. D0 to D10 are the XIAO’s numbers; the camera is drawn only.",
    "csv_mcu"
  ],
  [
    "csv_m5stack_atoms3",
    "M5Stack AtomS3",
    "An ESP32-S3 in a 24 mm cube. The screen is a button on GPIO 41, and the IMU is on SDA 38 and SCL 39.",
    "csv_mcu"
  ],
  [
    "csv_adafruit_feather_esp32_s3",
    "Adafruit Feather ESP32-S3",
    "The ESP32-S3 on the Feather outline: a red LED on 13 and a NeoPixel on 33 that GPIO 21 powers.",
    "csv_mcu"
  ],
  [
    "csv_adafruit_qt_py_esp32_s3",
    "Adafruit QT Py ESP32-S3",
    "The ESP32-S3 on the QT Py outline, fourteen pads and a NeoPixel on GPIO 39 that GPIO 38 powers.",
    "csv_mcu"
  ],
  [
    "csv_m5stickc_plus2",
    "M5StickC Plus2",
    "An ESP32 stick: a 135x240 screen, buttons A and B on 37 and 39, an IMU and an RTC on 21 and 22, a buzzer on 2.",
    "csv_mcu"
  ],
  [
    "csv_lilygo_t_beam",
    "LilyGO T-Beam",
    "An ESP32 with an SX1276 LoRa radio on its own SPI lines and a NEO-6M GPS on GPIO 34 and 12.",
    "csv_mcu"
  ],
  [
    "csv_lilygo_t5_e_paper",
    "LilyGO T5 e-paper",
    "An ESP32 behind a 2.13 inch 122x250 SSD1680 e-paper panel, with a microSD slot on its own SPI lines.",
    "csv_mcu"
  ],
  [
    "csv_esp32_cam_ai_thinker",
    "ESP32-CAM (AI Thinker)",
    "An ESP32 with an OV2640 camera that answers with a test card, a microSD slot and a white flash LED on GPIO 4.",
    "csv_mcu"
  ],
  [
    "csv_lolin_s2_mini_esp32_s2",
    "LOLIN S2 Mini (ESP32-S2)",
    "Wemos’ ESP32-S2 board on the D1 mini outline: WiFi, the chip’s own USB on USB-C, and 27 pins named by GPIO in two double rows. The blue LED is GPIO 15; Serial is the USB port.",
    "csv_mcu"
  ],
  [
    "csv_wemos_d1_r2",
    "Wemos D1 R2",
    "The ESP8266 on the Uno outline. The holes carry the Uno’s D numbers: D2 is GPIO 16, and the blue LED is on GPIO 2.",
    "csv_mcu"
  ],
  [
    "csv_wemos_d1_r32",
    "Wemos D1 R32",
    "A classic ESP32 on the Uno’s outline. The holes are GPIOs: the one printed D2 is GPIO 26.",
    "csv_mcu"
  ],
  [
    "csv_seeed_xiao_rp2040",
    "Seeed XIAO RP2040",
    "The Pico’s RP2040 on a thumbnail, with a three-color user LED lit LOW and its own NeoPixel.",
    "csv_mcu"
  ],
  [
    "csv_waveshare_rp2040_zero",
    "Waveshare RP2040-Zero",
    "The Pico’s RP2040 on a 23.5 mm board, its pins named by GPIO and a NeoPixel on GP16.",
    "csv_mcu"
  ],
  [
    "csv_adafruit_feather_rp2040",
    "Adafruit Feather RP2040",
    "The Pico’s RP2040 on the Feather outline: a red LED on 13, a NeoPixel on 16, STEMMA QT on SDA and SCL and a LiPo socket.",
    "csv_power"
  ],
  [
    "csv_adafruit_qt_py_rp2040",
    "Adafruit QT Py RP2040",
    "The Pico’s RP2040 on a 21.8 mm QT Py: fourteen pads, STEMMA QT on Wire1 and a NeoPixel on 12 that GPIO 11 powers.",
    "csv_mcu"
  ],
  [
    "csv_adafruit_kb2040",
    "Adafruit KB2040",
    "The Pico’s RP2040 on a Pro Micro footprint for keyboards: STEMMA QT on Wire and a NeoPixel on 17.",
    "csv_mcu"
  ],
  [
    "csv_adafruit_itsybitsy_32u4",
    "Adafruit ItsyBitsy 32u4",
    "The Leonardo’s ATmega32U4 tại 5 V and 16 MHz on a 35 mm board: 33 pads, USB to the chip, a red LED on 13.",
    "csv_mcu"
  ],
  [
    "csv_arduino_nano_r4",
    "Arduino Nano R4",
    "The Uno R4’s RA4M1 tại 48 MHz on the Nano outline, at 5 V: A0 to A7, six PWM pins and a 14-bit ADC.",
    "csv_mcu"
  ],
  [
    "csv_esp32_h2_devkitm_1",
    "ESP32-H2-DevKitM-1",
    "The ESP32-H2 on Espressif’s DevKitM-1: a RISC-V chip for Thread, Zigbee and Bluetooth LE, with no WiFi. GPIO, ADC and PWM run; the radio does not.",
    "csv_mcu"
  ],
  [
    "csv_arduino_leonardo_eth",
    "Arduino Leonardo ETH",
    "The Leonardo’s ATmega32U4 with a W5500 Ethernet controller and a microSD slot. The board runs; the W5500 and the card are not simulated.",
    "csv_mcu"
  ],
  [
    "csv_stm32f401_black_pill",
    "STM32F401 Black Pill",
    "WeAct’s Black Pill with the cheaper STM32F401CE: 84 MHz, 96 KB of RAM, the F411 board’s pins. LED on PC13, KEY on PA0.",
    "csv_mcu"
  ],
  [
    "csv_adafruit_circuit_playground_express",
    "Adafruit Circuit Playground Express",
    "Adafruit’s round learning board: ten NeoPixels, motion, light, temperature, a speaker, two buttons, a switch and touch pads, all simulated.",
    "csv_sensors"
  ],
  [
    "csv_weact_ch32v203c8t6_risc_v_144_mhz",
    "WeAct CH32V203C8T6 (RISC-V, 144 MHz)",
    "WeAct’s BluePill Plus with a WCH CH32V203C8T6: a 144 MHz RISC-V core, 64 KB of flash and 20 KB of RAM, a blue LED on PB2 and a KEY button on PA0. Runs sketches written for the openwch Arduino core.",
    "csv_mcu"
  ],
  [
    "csv_nucleo_l476rg",
    "Nucleo-L476RG",
    "ST's Nucleo-64 with the low-power STM32L476 at 80 MHz, Uno headers and morpho pins. Pick a program and press Run.",
    "csv_mcu"
  ],
  [
    "csv_adafruit_metro_m4_express_samd51",
    "Adafruit Metro M4 Express (SAMD51)",
    "An Uno-shaped SAMD51 at 120 MHz with native USB serial, a NeoPixel and two true analog outputs (the DAC on A0 and A1).",
    "csv_displays"
  ],
  [
    "csv_seeed_wio_terminal_samd51",
    "Seeed Wio Terminal (SAMD51)",
    "A SAMD51 in a case with a 2.4 inch screen, three keys, a 5-way switch, a buzzer, a light sensor and a Raspberry Pi header. Its WiFi chip is not simulated.",
    "csv_mcu"
  ],
  [
    "csv_pic16f877a_40_pin_dip_not_simulated_yet",
    "PIC16F877A, 40-pin DIP (not simulated yet)",
    "The classic 40-pin PIC with its real pins on a breadboard. Not simulated yet: wire it and see the circuit, the code cannot run.",
    "csv_controls"
  ],
  [
    "csv_pic10f320_8_pin_dip_not_simulated_yet",
    "PIC10F320, 8-pin DIP (not simulated yet)",
    "Microchip’s 8-pin PIC with its real pins. Not simulated yet: you can wire it and see the circuit, but its code cannot run.",
    "csv_comm"
  ],
  [
    "csv_padauk_pms150c_8_pin_not_simulated_yet",
    "Padauk PMS150C, 8-pin (not simulated yet)",
    "Padauk’s tiny 8-pin chip with its real pins. Not simulated yet: you can wire it and see the circuit, but its code cannot run.",
    "csv_comm"
  ],
  [
    "csv_avr128db28_28_pin_dip_not_simulated_yet",
    "AVR128DB28, 28-pin DIP (not simulated yet)",
    "The 28-pin AVR DB with its real pins on a breadboard. Not simulated yet: wire it and see the circuit, the code cannot run.",
    "csv_controls"
  ],
  [
    "csv_stm32f030f4p6_20_pin_tssop_not_simulated_y",
    "STM32F030F4P6, 20-pin TSSOP (not simulated yet)",
    "ST’s 20-pin Cortex-M0 with its real pins, on a breakout that fits a breadboard. Not simulated yet: wire it and see the circuit, the code cannot run.",
    "csv_misc"
  ],
  [
    "csv_stspin32g4_motor_driver_stm32g4_not_simula",
    "STSPIN32G4 motor driver + STM32G4 (not simulated yet)",
    "ST’s motor driver with an STM32G4 inside, 64 pads drawn as they are. Not simulated yet: wire it, the code cannot run.",
    "csv_drivers"
  ],
  [
    "csv_stm32_nucleo_g431rb_not_simulated_yet",
    "STM32 Nucleo-G431RB (not simulated yet)",
    "ST’s Nucleo-64 with an STM32G431: both morpho headers and the Arduino pins. Not simulated yet: wire it, the code cannot run.",
    "csv_mcu"
  ],
  [
    "csv_adafruit_feather_stm32f405_not_simulated_y",
    "Adafruit Feather STM32F405 (not simulated yet)",
    "Adafruit’s Feather with an STM32F405 at 168 MHz, with its real pins. Not simulated yet: wire it, the code cannot run.",
    "csv_mcu"
  ],
  [
    "csv_atmega328p_16_mhz_crystal",
    "ATmega328P, 16 MHz crystal",
    "The Uno’s chip on its own, for an Arduino on a breadboard. Wire VCC to 5 V or it does not run.",
    "csv_mcu"
  ],
  [
    "csv_atmega328p_xung_nhip_noi_8_mhz",
    "ATmega328P, xung nhịp nội 8 MHz",
    "The ATmega328P on its internal 8 MHz clock, no crystal, with PB6 and PB7 free as pins.",
    "csv_ic"
  ],
  [
    "csv_timer_ne555",
    "Timer NE555",
    "The real 555, astable or monostable, with the timing the capacitor gives it.",
    "csv_ic"
  ],
  [
    "csv_74hc595_shift_register",
    "74HC595 shift register",
    "Eight outputs from three pins. Shift a byte in and latch it.",
    "csv_ic"
  ],
  [
    "csv_cd74hc4067_analog_multiplexer",
    "CD74HC4067 analog multiplexer",
    "Sixteen channels to one pin through analog switches: four address lines pick which one.",
    "csv_misc"
  ],
  [
    "csv_74hc4051_analog_multiplexer",
    "74HC4051 analog multiplexer",
    "Eight channels to one pin through analog switches: three address lines pick which one.",
    "csv_misc"
  ],
  [
    "csv_bo_dieu_khien_led_ba_mau_nlsf595",
    "Bộ điều khiển LED ba màu NLSF595",
    "A 595 whose outputs sink current: eight cathodes of common-anode RGB LEDs on three pins.",
    "csv_misc"
  ],
  [
    "csv_74hc74_hai_flip_flop",
    "74HC74, hai flip-flop",
    "Hai flip-flop D có chân preset và clear. Dùng một con để chia tần số clock.",
    "csv_ic"
  ],
  [
    "csv_74hc00_bon_cong_nand",
    "74HC00, bốn cổng NAND",
    "Bốn cổng NAND trong vỏ DIP-14, có chân nguồn và độ trễ lan truyền thật.",
    "csv_controls"
  ],
  [
    "csv_74hc04_sau_bo_dao",
    "74HC04, sáu bộ đảo",
    "Sáu bộ đảo, cùng vỏ đóng, cùng luật chơi.",
    "csv_misc"
  ],
  [
    "csv_74hc08_bon_cong_and",
    "74HC08, bốn cổng AND",
    "Bốn cổng AND.",
    "csv_misc"
  ],
  [
    "csv_74hc32_bon_cong_or",
    "74HC32, bốn cổng OR",
    "Bốn cổng OR.",
    "csv_misc"
  ],
  [
    "csv_74hc86_bon_cong_xor",
    "74HC86, bốn cổng XOR",
    "Bốn cổng XOR.",
    "csv_ic"
  ],
  [
    "csv_74hc02_quad_nor",
    "74HC02 quad NOR",
    "Four NOR gates, with the outputs on the other pins.",
    "csv_ic"
  ],
  [
    "csv_74hc14_schmitt_inverter",
    "74HC14 Schmitt inverter",
    "Six inverters with hysteresis. Clean up a slow edge, or make an oscillator from one R and one C.",
    "csv_ic"
  ],
  [
    "csv_bo_giai_ma_3_sang_8_74hc138",
    "Bộ giải mã 3 sang 8 74HC138",
    "Three address lines pick one of eight outputs and pull it low.",
    "csv_misc"
  ],
  [
    "csv_74hc161_4_bit_counter",
    "74HC161 4-bit counter",
    "Counts 0 to 15 with every output changing on the same edge.",
    "csv_ic"
  ],
  [
    "csv_74hc165_input_shift_register",
    "74HC165 input shift register",
    "Eight inputs on three pins. Load the switches, then clock them out.",
    "csv_ic"
  ],
  [
    "csv_bo_dem_len_xuong_74hc193",
    "Bộ đếm lên/xuống 74HC193",
    "Counts up on one clock and down on the other.",
    "csv_ic"
  ],
  [
    "csv_bo_dem_thap_phan_cd4017",
    "Bộ đếm thập phân CD4017",
    "Ten outputs, one high tại a time, stepping along on every clock.",
    "csv_ic"
  ],
  [
    "csv_cd4046_phase_locked_loop",
    "CD4046 phase-locked loop",
    "A VCO set by R1, R2 and C1 and two phase comparators: lock to a clock, or make a tone that tracks a voltage.",
    "csv_ic"
  ],
  [
    "csv_bo_dem_chia_12_74ls92",
    "Bộ đếm chia 12 74LS92",
    "Divide by 2 and by 6: wired as a divide by 12 it counts 0 to 5, then 8 to 13.",
    "csv_misc"
  ],
  [
    "csv_cd4511_7_segment_driver",
    "CD4511 7-segment driver",
    "Four wires in, one lit digit out.",
    "csv_displays"
  ],
  [
    "csv_cong_tac_dip_4_vi_tri",
    "Công tắc DIP 4 vị trí",
    "Four little switches in a chip-sized body.",
    "csv_controls"
  ],
  [
    "csv_cong_tac_dip_8_vi_tri",
    "Công tắc DIP 8 vị trí",
    "Eight switches, one byte, set by hand.",
    "csv_controls"
  ],
  [
    "csv_cong_logic",
    "Cổng logic",
    "Cổng AND, OR, NAND, NOR hay XOR lý tưởng, để dạy khái niệm trước khi học chip.",
    "csv_ic"
  ],
  [
    "csv_cong_tac_bit",
    "Công tắc bit",
    "One ideal logic input, 0 or 1, and an input pin when the circuit becomes a chip.",
    "csv_ic"
  ],
  [
    "csv_den_bit",
    "Đèn bit",
    "One ideal logic lamp, and an output pin when the circuit becomes a chip.",
    "csv_ic"
  ],
  [
    "csv_cong_tac_so",
    "Công tắc số",
    "Up to eight bits as one number you click to count, and a multi-bit chip input.",
    "csv_ic"
  ],
  [
    "csv_man_hinh_so",
    "Màn hình số",
    "Up to eight bits shown in hex, decimal and binary, and a multi-bit chip output.",
    "csv_ic"
  ],
  [
    "csv_bit_hang",
    "Bit hằng",
    "A clean 0 or 1 for an input that must be tied, inside a chip or out.",
    "csv_ic"
  ],
  [
    "csv_buoc_xung_nhip",
    "Bước xung nhịp",
    "A clock that ticks once a click, or runs free, for watching a counter move.",
    "csv_ic"
  ],
  [
    "csv_rom_chuong_trinh",
    "ROM chương trình",
    "The Kestrel CPU's program: 256 instructions written in its own assembly.",
    "csv_misc"
  ],
  [
    "csv_terminal",
    "Terminal",
    "A text screen that takes one byte a clock, for a computer built from gates.",
    "csv_ic"
  ],
  [
    "csv_lm358_dual_op_amp",
    "LM358 dual op-amp",
    "Two op-amps in a DIP-8 on one supply: outputs from ground tới 1.5 V under VCC.",
    "csv_power"
  ],
  [
    "csv_lm324_quad_op_amp",
    "LM324 quad op-amp",
    "Four LM358-type op-amps in a DIP-14, VCC on pin 4 and GND on pin 11.",
    "csv_controls"
  ],
  [
    "csv_lm741_op_amp_ua741",
    "LM741 op-amp (uA741)",
    "The classic single op-amp, for split supplies: it stays 1.5 V away from both rails.",
    "csv_audio"
  ],
  [
    "csv_tl072_dual_jfet_op_amp",
    "TL072 dual JFET op-amp",
    "Two fast JFET-input op-amps in a DIP-8, for split supplies like +-12 V.",
    "csv_controls"
  ],
  [
    "csv_khuech_dai_am_thanh_lm386",
    "Khuếch đại âm thanh LM386",
    "A speaker amplifier in a DIP-8: gain 20, or 200 with 10 uF from pin 1 to 8, output centered on half the supply.",
    "csv_power"
  ],
  [
    "csv_ad620_instrumentation_amp",
    "AD620 instrumentation amp",
    "One resistor sets the gain, 1 + 49.4 k / RG: millivolts from a bridge in, volts out, common mode ignored.",
    "csv_audio"
  ],
  [
    "csv_icl8038_function_generator",
    "ICL8038 function generator",
    "Sine, triangle and square from two resistors and a capacitor: f = 0.33 / RC, sweepable by a voltage.",
    "csv_misc"
  ],
  [
    "csv_lm13700_dual_ota",
    "LM13700 dual OTA",
    "Two amplifiers whose gain is a current: gm = 19.2 x IABC. The heart of analog synth filters and VCAs.",
    "csv_audio"
  ],
  [
    "csv_ina125_in_amp_with_reference",
    "INA125 in-amp with reference",
    "An instrumentation amplifier with its own 2.5, 5 or 10 V reference: one resistor sets the gain, 4 to 10,000.",
    "csv_audio"
  ],
  [
    "csv_spectrum_analyzer_chip_msgeq7",
    "Spectrum analyzer chip, MSGEQ7",
    "Seven audio bands, 63 Hz to 16 kHz, read one tại a time on one analog pin: the chip behind music-reactive LEDs.",
    "csv_audio"
  ],
  [
    "csv_op_amp_kep_njm4558",
    "Op-amp kép NJM4558",
    "The 4558 of guitar pedals: two op-amps, 3 MHz, 1 V/us, on +-4 tới +-18 V.",
    "csv_audio"
  ],
  [
    "csv_lf353_dual_jfet_op_amp",
    "LF353 dual JFET op-amp",
    "Two JFET-input op-amps, the TL072 class: 3 MHz, 13 V/us, 1.5 V from each rail on +-15 V.",
    "csv_audio"
  ],
  [
    "csv_mc33078_dual_audio_op_amp",
    "MC33078 dual audio op-amp",
    "Two low-noise audio op-amps: 16 MHz, 7 V/us, within 0.9 V of the top rail and 0.4 V of the bottom.",
    "csv_audio"
  ],
  [
    "csv_ne5534_low_noise_op_amp",
    "NE5534 low-noise op-amp",
    "The single of the NE5532: 10 MHz, 13 V/us, 2 V from each rail, with pins for external compensation.",
    "csv_audio"
  ],
  [
    "csv_opa1678_dual_audio_op_amp",
    "OPA1678 dual audio op-amp",
    "Two audio op-amps on 4.5 to 36 V: 16 MHz, 9 V/us, output within 0.8 V of each rail. SOIC, not DIP.",
    "csv_controls"
  ],
  [
    "csv_bo_tao_tin_hieu",
    "Bộ tạo tín hiệu",
    "Sine, square or triangle at the frequency and amplitude you set.",
    "csv_misc"
  ],
  [
    "csv_bo_tao_ham_song",
    "Bộ tạo hàm sóng",
    "The bench box: four shapes, knobs on the face, and a real 50 ohm output that a load pulls down.",
    "csv_misc"
  ],
  [
    "csv_signal_generator_xr2206",
    "Signal generator, XR2206",
    "The DIY kit: sine, triangle and square from 1 Hz to 1 MHz, set by a range jumper and two knobs.",
    "csv_misc"
  ],
  [
    "csv_may_phan_tich_logic_bon_kenh",
    "Máy phân tích logic, bốn kênh",
    "Four probes, every edge with the time it happened, a timing diagram on the face and the whole capture as CSV.",
    "csv_misc"
  ],
  [
    "csv_ammeter_digital_dc",
    "Ammeter, digital DC",
    "Break a wire and put it in the gap: everything that flows through that branch flows through its 1 ohm shunt, so it reads mA as mV. Never put it straight across a battery.",
    "csv_power"
  ],
  [
    "csv_voltmeter_digital_dc",
    "Voltmeter, digital DC",
    "Touch the red lead to a point and the black lead to ground, no wire to cut: 10 Mohm in, so a 5 V rail reads 5 V and a divider of two 10k resistors reads 2.5 V.",
    "csv_sensors"
  ],
  [
    "csv_analog_panel_meter_85c1",
    "Analog panel meter, 85C1",
    "A needle voltmeter or ammeter that swings and settles. On a PWM pin it reads the average: a real gauge.",
    "csv_misc"
  ],
  [
    "csv_nguon_cap_ban",
    "Nguồn cấp bàn",
    "0 to 30 V with a current limit, and CV and CC lamps that say which of the two it is holding.",
    "csv_misc"
  ],
  [
    "csv_bo_dem_tan_so",
    "Bộ đếm tần số",
    "Clip it on anything: frequency, period, duty, high time and a running pulse total, counted rather than sampled.",
    "csv_sensors"
  ],
  [
    "csv_que_do_logic",
    "Que đo logic",
    "High, low, pulsing, and nothing at all for a pin nobody is driving, which is the fault a voltmeter cannot find.",
    "csv_misc"
  ],
  [
    "csv_may_kiem_tra_linh_kien",
    "Máy kiểm tra linh kiện",
    "Push an unknown part into the three sockets and it names it, measures it, and says which leg is which.",
    "csv_misc"
  ],
  [
    "csv_remote_hong_ngoai_21_nut",
    "Remote hồng ngoại, 21 nút",
    "NEC frames from twenty-one buttons: a 9 ms leader, 32 bits, and a repeat every 110 ms while you hold one.",
    "csv_misc"
  ],
  [
    "csv_infrared_receiver_vs1838b",
    "Infrared receiver, VS1838B",
    "It inverts, and that is the whole of it: OUT idles high and drops while a burst arrives.",
    "csv_comm"
  ],
  [
    "csv_mo_dun_serial_bluetooth_hc_05",
    "Mô-đun serial Bluetooth, HC-05",
    "A serial bridge, honestly. No radio is modeled: the far end is the phone in the Bluetooth pane, or the serial monitor.",
    "csv_comm"
  ],
  [
    "csv_bluetooth_serial_module_hc_06",
    "Bluetooth serial module, HC-06",
    "Four pins and AT commands while nothing is connected. The phone is the Bluetooth pane; there is no radio.",
    "csv_comm"
  ],
  [
    "csv_hm_10_ble_module",
    "HM-10 BLE module",
    "Bluetooth 4.0 (BLE) as a serial port to the phone in the Bluetooth pane, with the HM-10’s AT commands while nothing is connected.",
    "csv_comm"
  ],
  [
    "csv_rs_485_module_max485",
    "RS-485 module, MAX485",
    "A MAX485 RS-485 transceiver board: DE and RE pick send or listen, and two or more on one A/B pair carry any UART half duplex over a real terminated bus.",
    "csv_comm"
  ],
  [
    "csv_rs_232_transceiver_max232",
    "RS-232 transceiver, MAX232",
    "Turns a 5 V UART into inverted +-7 V RS-232 levels and back, two channels each way, from one 5 V supply with its charge pump.",
    "csv_power"
  ],
  [
    "csv_usb_to_ttl_ch340_cp2102",
    "USB to TTL, CH340/CP2102",
    "A CH340G or CP2102 adapter: a computer's serial port tại 3.3 or 5 V, with DTR for a Pro Mini's auto-reset.",
    "csv_mcu"
  ],
  [
    "csv_i2c_to_uart_sc16is750",
    "I2C to UART, SC16IS750",
    "One more hardware UART over I2C: 64-byte FIFOs both ways, any baud the 14.7456 MHz crystal divides to, eight GPIOs.",
    "csv_comm"
  ],
  [
    "csv_digital_isolator_adum1201",
    "Digital isolator, ADuM1201",
    "A 2-channel digital isolator, one line each way, with separate supplies and grounds on its two sides: 20 to 50 ns across.",
    "csv_sensors"
  ],
  [
    "csv_ht12e_remote_encoder",
    "HT12E remote encoder",
    "Sends 8 address and 4 data bits as serial words while TE is low, to an HT12D by wire or 433 MHz radio.",
    "csv_comm"
  ],
  [
    "csv_ht12d_remote_decoder",
    "HT12D remote decoder",
    "Latches 4 data bits and raises VT after three words in a row carry its 8-bit address from an HT12E.",
    "csv_ic"
  ],
  [
    "csv_rs_232_transceiver_max3232",
    "RS-232 transceiver, MAX3232",
    "The 3 V to 5.5 V MAX232: a 3.3 V or 5 V UART to RS-232 levels and back, with four 0.1 uF capacitors.",
    "csv_comm"
  ],
  [
    "csv_can_transceiver_sn65hvd230",
    "CAN transceiver, SN65HVD230",
    "A 3.3 V CAN transceiver: CTX drives CANH and CANL, CRX follows the bus, and two boards wired together loop TX to RX.",
    "csv_comm"
  ],
  [
    "csv_can_bus_module_mcp2515_tja1050",
    "CAN bus module, MCP2515 + TJA1050",
    "A CAN controller on SPI with its transceiver: real frames at 500 kbit/s or any rate, with arbitration, ACK, filters and masks, for mcp_can or autowp-mcp2515.",
    "csv_comm"
  ],
  [
    "csv_gsm_modem_sim800l",
    "GSM modem, SIM800L",
    "Send and receive SMS and calls with AT commands, on a simulated network. Power it from one Li-ion cell: 5 V resets it.",
    "csv_comm"
  ],
  [
    "csv_gsm_modem_sim900a",
    "GSM modem, SIM900A",
    "The bigger SIMCom board on 5 V: the same AT commands, SMS and calls, on a simulated network.",
    "csv_comm"
  ],
  [
    "csv_esp_01_at_wifi_modem",
    "ESP-01 AT WiFi modem",
    "An ESP-01 on its stock AT firmware: WiFi for an Uno over serial, with WiFiEsp, on the simulated network.",
    "csv_comm"
  ],
  [
    "csv_espc2_01_at_wifi_modem_esp32_c2",
    "ESPC2-01 AT WiFi modem (ESP32-C2)",
    "An ESP32-C2 (ESP8684) on the ESP-01 outline with ESP-AT 3: WiFi for an Uno over serial with raw AT commands, on the simulated network.",
    "csv_mcu"
  ],
  [
    "csv_4g_lte_modem_sim7600g_h",
    "4G LTE modem, SIM7600G-H",
    "A SIMCom 4G LTE module: AT commands at 115200 baud, SMS and calls on a simulated network, from a 5 V to 26 V VIN.",
    "csv_comm"
  ],
  [
    "csv_cat_1_cellular_modem_a7670e",
    "Cat-1 cellular modem, A7670E",
    "SIMCom’s Cat-1 cellular modem on a five-pin board: AT commands tại 115200 baud, SMS and calls on a simulated network, PWRKEY tới restart it.",
    "csv_comm"
  ],
  [
    "csv_obd_ii_interpreter_elm327",
    "OBD-II interpreter ELM327",
    "The chip in every OBD-II adapter, on its UART: AT commands and 01 0C style requests, with the car on sliders.",
    "csv_comm"
  ],
  [
    "csv_pololu_micro_maestro_servo_controller",
    "Pololu Micro Maestro servo controller",
    "Six servos from one serial line: the board makes the pulses, with speed and acceleration per channel.",
    "csv_sensors"
  ],
  [
    "csv_can_transceiver_with_standby_tja1042",
    "CAN transceiver with standby, TJA1042",
    "NXP’s 5 V CAN transceiver with a VIO pin for 3.3 V boards and an STB pin: tie STB low to talk, leave it open and it sleeps.",
    "csv_comm"
  ],
  [
    "csv_can_module_tja1050",
    "CAN module, TJA1050",
    "A 5 V CAN transceiver module: CTX in, CRX out at 5 V, CANH and CANL to the bus, 120 ohm terminator, 450 us dominant time-out.",
    "csv_comm"
  ],
  [
    "csv_half_bridge_gate_driver_ir2104",
    "Half-bridge gate driver, IR2104",
    "One input runs both MOSFETs of a half bridge with 520 ns of dead time; the high side floats on a bootstrap from VCC to VB.",
    "csv_drivers"
  ],
  [
    "csv_dfplayer_mini_mp3_module",
    "DFPlayer Mini MP3 module",
    "Numbered files from a microSD card, played on command over serial, with BUSY low while one plays.",
    "csv_comm"
  ],
  [
    "csv_voice_recorder_isd1820",
    "Voice recorder, ISD1820",
    "Hold REC to record what its mic hears, then PLAYE or PLAYL plays it back on a speaker. Up to 20 seconds.",
    "csv_sensors"
  ],
  [
    "csv_rfid_reader_mfrc522",
    "RFID reader, MFRC522",
    "Tap one of the cards beside it on the antenna and MFRC522.h reads its UID and its blocks.",
    "csv_comm"
  ],
  [
    "csv_rfid_reader_125_khz_rdm6300",
    "RFID reader 125 kHz, RDM6300",
    "Hold an EM4100 card or fob over the coil: its number comes out of TX at 9600 baud, for rdm6300.h.",
    "csv_comm"
  ],
  [
    "csv_nfc_reader_pn532",
    "NFC reader, PN532",
    "Tap one of the cards beside it on the antenna and Adafruit_PN532.h reads its UID and its blocks, over I2C or SPI.",
    "csv_comm"
  ],
  [
    "csv_barcode_qr_reader_gm65",
    "Barcode/QR reader, GM65",
    "Reads barcodes and QR codes: hold a code up to its window and its text goes out on TX at 9600 baud.",
    "csv_misc"
  ],
  [
    "csv_mo_dun_the_microsd",
    "Mô-đun thẻ microSD",
    "A real FAT16 card behind SD.h. Watch the files a sketch writes appear, and download them.",
    "csv_comm"
  ],
  [
    "csv_data_logging_shield_sd_and_ds1307",
    "Data logging shield, SD and DS1307",
    "An SD card and a real-time clock on one Uno shield, for timestamped logs.",
    "csv_comm"
  ],
  [
    "csv_module_gps_neo_6m",
    "Module GPS, NEO-6M",
    "NMEA at 9600 baud, once a second, from wherever you set it. Click it to lose the fix.",
    "csv_comm"
  ],
  [
    "csv_gps_u_blox_neo_m9n",
    "GPS, u-blox NEO-M9N",
    "SparkFun’s multi-GNSS GPS: NMEA at 38400 baud for TinyGPSPlus, with a PPS pin. Click it for no fix.",
    "csv_comm"
  ],
  [
    "csv_gps_quectel_l76k",
    "GPS, Quectel L76K",
    "A small GPS plus BeiDou module: NMEA at 9600 baud for TinyGPSPlus, with a PPS pin. Click it for no fix.",
    "csv_comm"
  ],
  [
    "csv_ethernet_module_enc28j60",
    "Ethernet module, ENC28J60",
    "Wired Ethernet on SPI for an Uno: EtherCard or UIPEthernet, DHCP, DNS and HTTP on a simulated router. Click it to pull the cable.",
    "csv_comm"
  ],
  [
    "csv_gps_over_i2c_pa1010d",
    "GPS over I2C, PA1010D",
    "Adafruit’s Mini GPS: NMEA over I2C at 0x10 or serial at 9600, GPS plus GLONASS, and it obeys PMTK rate and sentence commands.",
    "csv_comm"
  ],
  [
    "csv_rs_485_module_auto_direction_xy_017",
    "RS-485 module, auto direction (XY-017)",
    "TTL to RS-485 with automatic flow control: just TXD and RXD, no DE or RE pin to switch. Modbus with two wires from the board.",
    "csv_sensors"
  ],
  [
    "csv_2_4_ghz_radio_nrf24l01",
    "2.4 GHz radio, nRF24L01+",
    "Put two down and they talk: RF24.h, auto-ack, retries, and the packets on a shared air line.",
    "csv_sensors"
  ],
  [
    "csv_mo_dun_lora_sx1278_ra_02",
    "Mô-đun LoRa, SX1278 (Ra-02)",
    "Put two down and they talk: LoRa.h or RadioLib, packets that take as long on the air as real ones, on a shared air line.",
    "csv_sensors"
  ],
  [
    "csv_lora_rfm95w_breakout",
    "LoRa RFM95W breakout",
    "Adafruit’s RFM95W: the SX1276 LoRa radio tại 868 or 915 MHz on SPI, 5 V safe, for LoRa.h, RadioLib and RadioHead’s RH_RF95.",
    "csv_comm"
  ],
  [
    "csv_lora_sx1262_ebyte_e22",
    "LoRa SX1262 (Ebyte E22)",
    "The Meshtastic radio: RadioLib commands, BUSY and DIO1, and it talks tới an SX1278 when the settings match.",
    "csv_comm"
  ],
  [
    "csv_lora_module_semtech_lr1121",
    "LoRa module, Semtech LR1121",
    "Semtech’s LR1121 multi-band LoRa transceiver: SPI commands in the LR11xx style, an interrupt on DIO9, and the same air as the SX1262 and SX1278.",
    "csv_comm"
  ],
  [
    "csv_lora_2_4_ghz_module_semtech_sx1280",
    "LoRa 2.4 GHz module, Semtech SX1280",
    "Semtech’s SX1280: LoRa at 2.4 GHz with wide bandwidths, SPI commands in the SX128x style, and an air of its own beside the sub-GHz radios.",
    "csv_comm"
  ],
  [
    "csv_fsk_packet_radio_rfm69hcw",
    "FSK packet radio, RFM69HCW",
    "HopeRF’s RFM69HCW: SPI registers, a 66-byte FIFO, sync word, address filter and CRC, 433, 868 or 915 MHz FSK.",
    "csv_comm"
  ],
  [
    "csv_shockburst_radio_nrf905",
    "ShockBurst radio, nRF905",
    "Nordic’s nRF905: 433, 868 or 915 MHz ShockBurst packets, 32-byte payloads with address match and CRC in hardware, on CE, TXEN, PWR and SPI.",
    "csv_comm"
  ],
  [
    "csv_lora_module_ra_01sc_llcc68",
    "LoRa module, Ra-01SC (LLCC68)",
    "Semtech’s low-cost LoRa radio on Ai-Thinker’s stamp module: SX1262 commands, SF5 tới SF11, kilometers on a coin of power.",
    "csv_comm"
  ],
  [
    "csv_e32_uart_lora_module_433_mhz",
    "E32 UART LoRa module (433 MHz)",
    "LoRa as a serial port at 433 MHz: bytes into one E32 come out of every other on its channel, set with C0 and five bytes over M0 and M1.",
    "csv_comm"
  ],
  [
    "csv_e220_uart_lora_module",
    "E220 UART LoRa module",
    "LoRa as a serial port: bytes into one E220 come out of every other on its channel, set over M0 and M1.",
    "csv_comm"
  ],
  [
    "csv_hc_12_433_mhz_serial_radio",
    "HC-12 433 MHz serial radio",
    "A wireless serial cable: bytes into one HC-12 come out of every other on its channel. SET low is AT mode for channel, rate and power.",
    "csv_comm"
  ],
  [
    "csv_radio_module_xbee_802_15_4",
    "Radio module, XBee 802.15.4",
    "Digi’s XBee as a wireless serial cable: bytes in one come out of the others on its PAN and channel, with +++ and AT commands to set them.",
    "csv_comm"
  ],
  [
    "csv_cc1101_sub_ghz_radio",
    "CC1101 sub-GHz radio",
    "Packets tại 433 MHz over SPI with the ELECHOUSE library: FIFOs, GDO0, CRC and sync word, RSSI by distance.",
    "csv_comm"
  ],
  [
    "csv_mach_vo_tuyen_2_4_ghz_cc2500",
    "Mạch vô tuyến 2,4 GHz CC2500",
    "TI’s 2.4 GHz packet radio: the CC1101’s SPI registers, FIFOs, GDO0 and CRC tại 2.4 GHz, with its own air.",
    "csv_comm"
  ],
  [
    "csv_si4432_433_mhz_transceiver",
    "Si4432 433 MHz transceiver",
    "Packets at 433 MHz over SPI: FSK or GFSK, 64-byte FIFOs, sync word and header checks, and a CRC, between two Si4432 modules.",
    "csv_comm"
  ],
  [
    "csv_rf_transmitter_fs1000a",
    "RF transmitter, FS1000A",
    "DATA high is the 433 MHz carrier on: rc-switch or RH_ASK sends, and every receiver on the canvas hears it.",
    "csv_comm"
  ],
  [
    "csv_rf_receiver_xy_mk_5v",
    "RF receiver, XY-MK-5V",
    "Hears every FS1000A on the canvas, and hisses random noise when nothing sends, like the real one.",
    "csv_comm"
  ],
  [
    "csv_433_mhz_keyfob_receiver",
    "433 MHz keyfob + receiver",
    "A four-button EV1527 keyfob and its RX480E receiver: press A to D and D0 to D3 switch, toggle or latch.",
    "csv_controls"
  ],
  [
    "csv_rc_receiver_fs_ia6b",
    "RC receiver, FS-iA6B",
    "Six servo pulses at 50 Hz and i-BUS on one wire, from an FS-i6 transmitter you drive with sliders.",
    "csv_drivers"
  ],
  [
    "csv_i2c_multiplexer_tca9548a",
    "I2C multiplexer, TCA9548A",
    "Eight I2C buses behind one address: two sensors with the same address on two channels, one at a time.",
    "csv_misc"
  ],
  [
    "csv_ethernet_module_w5500",
    "Ethernet module, W5500",
    "Wired Ethernet on SPI with eight hardware sockets: DHCP, DNS, a web server and HTTP out on the simulated network, for Ethernet.h.",
    "csv_comm"
  ],
  [
    "csv_sensor_shield_v5_0_for_uno",
    "Sensor Shield V5.0 for Uno",
    "Every Uno pin as a G V S triple, with IIC, COM, Bluetooth, APC220, SD and URF01 headers: plug sensors and servos straight in.",
    "csv_sensors"
  ],
  [
    "csv_lora_shield_dragino_rfm95w",
    "LoRa shield, Dragino RFM95W",
    "An RFM95W LoRa radio on an Uno shield, on LoRa.h’s default pins: NSS D10, RESET D9 and DIO0 D2, so LoRa.begin() just works.",
    "csv_comm"
  ],
  [
    "csv_breadboard_co_nua",
    "Breadboard cỡ nửa",
    "The same board, half the length, for a circuit that fits.",
    "csv_misc"
  ],
  [
    "csv_uno_proto_shield",
    "Uno proto shield",
    "Breadboard holes on a shield the Uno’s size, for the circuit that rides on top.",
    "csv_misc"
  ],
  [
    "csv_74hc10_triple_3_input_nand",
    "74HC10 triple 3-input NAND",
    "Three NAND gates of three inputs each.",
    "csv_ic"
  ],
  [
    "csv_74hc107_dual_jk_flip_flop",
    "74HC107 dual JK flip-flop",
    "Two JK flip-flops with reset, on the corner-supply pinout.",
    "csv_power"
  ],
  [
    "csv_74hc11_triple_3_input_and",
    "74HC11 triple 3-input AND",
    "Three AND gates of three inputs each.",
    "csv_misc"
  ],
  [
    "csv_74hc112_dual_jk_flip_flop",
    "74HC112 dual JK flip-flop",
    "Two JK flip-flops with set and reset: the usual lab JK.",
    "csv_ic"
  ],
  [
    "csv_74hc123_dual_monostable",
    "74HC123 dual monostable",
    "Two one-shots: a trigger makes one pulse K RX CX long, retriggerable.",
    "csv_sensors"
  ],
  [
    "csv_74hc125_quad_tri_state_buffer",
    "74HC125 quad tri-state buffer",
    "Four buffers that let go of the wire while their enable is high.",
    "csv_ic"
  ],
  [
    "csv_74hc126_quad_tri_state_buffer",
    "74HC126 quad tri-state buffer",
    "Four buffers that let go of the wire while their enable is low.",
    "csv_ic"
  ],
  [
    "csv_74hc132_quad_schmitt_nand",
    "74HC132 quad Schmitt NAND",
    "Four NAND gates with hysteresis: debouncers and RC oscillators.",
    "csv_ic"
  ],
  [
    "csv_74hc139_dual_2_to_4_decoder",
    "74HC139 dual 2-to-4 decoder",
    "Two decoders: a 2-bit address pulls one of four outputs low.",
    "csv_ic"
  ],
  [
    "csv_74hc147_priority_encoder",
    "74HC147 priority encoder",
    "Nine inputs in, the number of the highest one out in BCD.",
    "csv_controls"
  ],
  [
    "csv_74hc148_priority_encoder",
    "74HC148 priority encoder",
    "Eight inputs in, the number of the highest one out.",
    "csv_controls"
  ],
  [
    "csv_74hc151_8_input_multiplexer",
    "74HC151 8-input multiplexer",
    "Picks one of eight inputs by a 3-bit address.",
    "csv_misc"
  ],
  [
    "csv_74hc153_dual_4_input_multiplexer",
    "74HC153 dual 4-input multiplexer",
    "Two 4-to-1 selectors sharing one address.",
    "csv_misc"
  ],
  [
    "csv_74hc154_4_to_16_decoder",
    "74HC154 4-to-16 decoder",
    "A 4-bit address pulls one of sixteen outputs low.",
    "csv_ic"
  ],
  [
    "csv_74hc157_quad_2_input_multiplexer",
    "74HC157 quad 2-input multiplexer",
    "Four 2-to-1 switches on one select pin.",
    "csv_misc"
  ],
  [
    "csv_74hc164_shift_register",
    "74HC164 shift register",
    "Serial in, eight outputs out, no latch.",
    "csv_ic"
  ],
  [
    "csv_74hc166_shift_register",
    "74HC166 shift register",
    "Eight inputs read on the clock and shifted out.",
    "csv_ic"
  ],
  [
    "csv_74hc173_4_bit_register",
    "74HC173 4-bit register",
    "Four D flip-flops with a load enable and tri-state outputs.",
    "csv_ic"
  ],
  [
    "csv_74hc174_hex_d_flip_flop",
    "74HC174 hex D flip-flop",
    "Six D flip-flops on one clock, with a reset.",
    "csv_ic"
  ],
  [
    "csv_74hc175_quad_d_flip_flop",
    "74HC175 quad D flip-flop",
    "Four D flip-flops with Q and QN, and a reset.",
    "csv_ic"
  ],
  [
    "csv_74hc190_up_down_decade_counter",
    "74HC190 up/down decade counter",
    "Counts 0 to 9 up or down on one clock.",
    "csv_ic"
  ],
  [
    "csv_74hc191_up_down_binary_counter",
    "74HC191 up/down binary counter",
    "Counts 0 to 15 up or down on one clock.",
    "csv_ic"
  ],
  [
    "csv_74hc192_up_down_decade_counter",
    "74HC192 up/down decade counter",
    "Counts 0 to 9: one clock up, one clock down.",
    "csv_ic"
  ],
  [
    "csv_thanh_ghi_dich_da_nang_74hc194",
    "Thanh ghi dịch đa năng 74HC194",
    "Four bits that hold, shift left, shift right or load in parallel.",
    "csv_ic"
  ],
  [
    "csv_74ls195_4_bit_parallel_access_shift_regist",
    "74LS195 4-bit parallel-access shift register",
    "Four bits that load in parallel or shift right, with J and K feeding the first stage.",
    "csv_ic"
  ],
  [
    "csv_74hc20_dual_4_input_nand",
    "74HC20 dual 4-input NAND",
    "Two NAND gates of four inputs each.",
    "csv_ic"
  ],
  [
    "csv_74hc21_dual_4_input_and",
    "74HC21 dual 4-input AND",
    "Two AND gates of four inputs each.",
    "csv_misc"
  ],
  [
    "csv_74hc221_dual_monostable",
    "74HC221 dual monostable",
    "Two one-shots that ignore triggers until their pulse is over.",
    "csv_sensors"
  ],
  [
    "csv_74hc244_octal_buffer",
    "74HC244 octal buffer",
    "Eight tri-state buffers in two groups of four.",
    "csv_ic"
  ],
  [
    "csv_74hc245_two_way_bus_buffer",
    "74HC245 two-way bus buffer",
    "Eight two-way buffers between an A bus and a B bus.",
    "csv_ic"
  ],
  [
    "csv_mach_chot_co_dia_chi_8_bit_74hc259",
    "Mạch chốt có địa chỉ 8 bit 74HC259",
    "Eight outputs set one at a time from three address wires and one data wire, and held until you change them.",
    "csv_misc"
  ],
  [
    "csv_74hc27_triple_3_input_nor",
    "74HC27 triple 3-input NOR",
    "Three NOR gates of three inputs each.",
    "csv_ic"
  ],
  [
    "csv_74hc273_octal_d_flip_flop",
    "74HC273 octal D flip-flop",
    "Eight D flip-flops on one clock, with a reset.",
    "csv_ic"
  ],
  [
    "csv_74hc283_4_bit_adder",
    "74HC283 4-bit adder",
    "Adds two 4-bit numbers and a carry.",
    "csv_misc"
  ],
  [
    "csv_74hc30_8_input_nand",
    "74HC30 8-input NAND",
    "One NAND gate with eight inputs.",
    "csv_ic"
  ],
  [
    "csv_74hc373_octal_latch",
    "74HC373 octal latch",
    "Eight transparent latches with tri-state outputs.",
    "csv_ic"
  ],
  [
    "csv_74hc374_octal_register",
    "74HC374 octal register",
    "Eight D flip-flops with tri-state outputs.",
    "csv_ic"
  ],
  [
    "csv_74hc390_dual_decade_counter",
    "74HC390 dual decade counter",
    "Two divide-by-10 ripple counters.",
    "csv_ic"
  ],
  [
    "csv_74hc393_dual_4_bit_counter",
    "74HC393 dual 4-bit counter",
    "Two binary ripple counters, 0 to 15 each.",
    "csv_ic"
  ],
  [
    "csv_74hc4052_dual_4_channel_mux",
    "74HC4052 dual 4-channel mux",
    "Two 4-to-1 analog switches on one address.",
    "csv_ic"
  ],
  [
    "csv_74hc4053_triple_2_channel_mux",
    "74HC4053 triple 2-channel mux",
    "Three analog changeover switches.",
    "csv_ic"
  ],
  [
    "csv_74hc4066_quad_analog_switch",
    "74HC4066 quad analog switch",
    "Four on/off analog switches, each with its own enable.",
    "csv_controls"
  ],
  [
    "csv_74hc42_bcd_to_decimal_decoder",
    "74HC42 BCD to decimal decoder",
    "A BCD digit pulls one of ten outputs low.",
    "csv_ic"
  ],
  [
    "csv_74hc4514_4_to_16_decoder_with_address_hold",
    "74HC4514 4-to-16 decoder with address hold",
    "Four address bits pick one of sixteen outputs, with a latch to hold the choice.",
    "csv_ic"
  ],
  [
    "csv_74hc573_octal_latch",
    "74HC573 octal latch",
    "Eight transparent latches, inputs on one side and outputs on the other.",
    "csv_ic"
  ],
  [
    "csv_74hc574_octal_register",
    "74HC574 octal register",
    "Eight D flip-flops, inputs on one side and outputs on the other.",
    "csv_ic"
  ],
  [
    "csv_74hc597_shift_register",
    "74HC597 shift register",
    "Eight inputs sampled into a store, then shifted out.",
    "csv_ic"
  ],
  [
    "csv_74hc688_8_bit_comparator",
    "74HC688 8-bit comparator",
    "Low when two bytes are equal.",
    "csv_ic"
  ],
  [
    "csv_74hc7266_quad_xnor",
    "74HC7266 quad XNOR",
    "Four XNOR gates: high when the inputs agree.",
    "csv_misc"
  ],
  [
    "csv_74hc73_dual_jk_flip_flop",
    "74HC73 dual JK flip-flop",
    "Two JK flip-flops with reset, clocked on the falling edge.",
    "csv_ic"
  ],
  [
    "csv_74hc75_4_bit_latch",
    "74HC75 4-bit latch",
    "Four transparent latches with Q and Q-bar, in two pairs with their own enable.",
    "csv_ic"
  ],
  [
    "csv_74hc76_dual_jk_flip_flop",
    "74HC76 dual JK flip-flop",
    "Two JK flip-flops with set and reset, clocked on the falling edge.",
    "csv_ic"
  ],
  [
    "csv_74hc85_4_bit_magnitude_comparator",
    "74HC85 4-bit magnitude comparator",
    "Says whether A is greater than, equal to or less than B.",
    "csv_ic"
  ],
  [
    "csv_74ls47_7_segment_decoder",
    "74LS47 7-segment decoder",
    "A BCD digit lights a common-anode display.",
    "csv_displays"
  ],
  [
    "csv_74ls83_4_bit_adder",
    "74LS83 4-bit adder",
    "The 7483 adder, with its power on pins 5 and 12.",
    "csv_misc"
  ],
  [
    "csv_74ls90_decade_counter",
    "74LS90 decade counter",
    "Divide by 2 and by 5: counts 0 tới 9 in BCD.",
    "csv_ic"
  ],
  [
    "csv_74ls93_binary_counter",
    "74LS93 binary counter",
    "Divide by 2 and by 8: counts 0 tới 15.",
    "csv_ic"
  ],
  [
    "csv_waterproof_ultrasonic_a02yyuw_uart",
    "Waterproof ultrasonic, A02YYUW (UART)",
    "A sealed probe, 3 cm to 4.5 m, that sends millimeters as a 9600 baud frame every 100 ms: no trigger needed.",
    "csv_sensors"
  ],
  [
    "csv_aquarium_heater_12_v_or_mains",
    "Aquarium heater, 12 V or mains",
    "A coil in a glass tube, 25 to 100 W into the tank. Put a DS18B20 on it and your sketch is the thermostat.",
    "csv_sensors"
  ],
  [
    "csv_parallel_rom_32k_at28c256",
    "Parallel ROM 32K, AT28C256",
    "The 32K program ROM of a breadboard computer, filled from Z80 or 6502 assembly when the circuit starts.",
    "csv_misc"
  ],
  [
    "csv_ca3140_bimos_op_amp",
    "CA3140 BiMOS op-amp",
    "Single op-amp whose output reaches V-.",
    "csv_audio"
  ],
  [
    "csv_cd4001_quad_nor",
    "CD4001 quad NOR",
    "Four NOR gates, 3 V to 18 V.",
    "csv_ic"
  ],
  [
    "csv_cd4002_dual_4_input_nor",
    "CD4002 dual 4-input NOR",
    "Two NOR gates of four inputs.",
    "csv_ic"
  ],
  [
    "csv_cd40106_hex_schmitt_inverter",
    "CD40106 hex Schmitt inverter",
    "Six Schmitt inverters: one R and one C make an oscillator.",
    "csv_ic"
  ],
  [
    "csv_cd4011_quad_nand",
    "CD4011 quad NAND",
    "Four NAND gates, 3 V to 18 V.",
    "csv_ic"
  ],
  [
    "csv_cd4012_dual_4_input_nand",
    "CD4012 dual 4-input NAND",
    "Two NAND gates of four inputs.",
    "csv_ic"
  ],
  [
    "csv_flip_flop_d_kep_cd4013",
    "Flip-flop D kép CD4013",
    "Two D flip-flops with set and reset.",
    "csv_ic"
  ],
  [
    "csv_cd4015_dual_shift_register",
    "CD4015 dual shift register",
    "Two 4-stage serial-in, parallel-out shift registers, each with its own clock and reset.",
    "csv_ic"
  ],
  [
    "csv_cd4020_14_stage_counter",
    "CD4020 14-stage counter",
    "Divides its clock by up to 16384.",
    "csv_ic"
  ],
  [
    "csv_cd4021_input_register",
    "CD4021 input register",
    "Eight inputs on three pins, loaded tại once and clocked out: the chip inside the NES controller.",
    "csv_controls"
  ],
  [
    "csv_cd4022_octal_counter_with_8_decoded_output",
    "CD4022 octal counter with 8 decoded outputs",
    "One of eight outputs is high at a time and the high one walks along with the clock.",
    "csv_ic"
  ],
  [
    "csv_cd4023_triple_3_input_nand",
    "CD4023 triple 3-input NAND",
    "Three NAND gates of three inputs.",
    "csv_ic"
  ],
  [
    "csv_cd4024_7_stage_counter",
    "CD4024 7-stage counter",
    "Divides its clock by up to 128.",
    "csv_ic"
  ],
  [
    "csv_cd4025_triple_3_input_nor",
    "CD4025 triple 3-input NOR",
    "Three NOR gates of three inputs.",
    "csv_ic"
  ],
  [
    "csv_cd4026_counter_with_7_segment_outputs",
    "CD4026 counter with 7-segment outputs",
    "Counts clock pulses and drives a common-cathode digit itself.",
    "csv_displays"
  ],
  [
    "csv_cd4027_dual_jk_flip_flop",
    "CD4027 dual JK flip-flop",
    "Two JK flip-flops with set and reset, clocked on the rising edge.",
    "csv_ic"
  ],
  [
    "csv_cd4028_bcd_to_decimal",
    "CD4028 BCD to decimal",
    "A BCD code on D C B A drives one of ten outputs high; codes past 9 drive none.",
    "csv_misc"
  ],
  [
    "csv_cd4029_up_down_counter_binary_or_decade",
    "CD4029 up/down counter, binary or decade",
    "Counts up or down in binary (0 to 15) or decade (0 to 9), loads a preset at once, and chains through its carry.",
    "csv_ic"
  ],
  [
    "csv_cd4030_quad_xor",
    "CD4030 quad XOR",
    "Four XOR gates, the older 4070.",
    "csv_ic"
  ],
  [
    "csv_cd4033_counter_with_7_segment_outputs_and_",
    "CD4033 counter with 7-segment outputs and ripple blanking",
    "Counts clock pulses and drives a common-cathode digit, blanking its leading zeros.",
    "csv_displays"
  ],
  [
    "csv_cd4040_12_stage_counter",
    "CD4040 12-stage counter",
    "Divides its clock by up to 4096, all twelve stages out.",
    "csv_ic"
  ],
  [
    "csv_cd4047_multivibrator",
    "CD4047 multivibrator",
    "One R and one C make a square wave or a one-shot pulse, with Q and Q-bar.",
    "csv_sensors"
  ],
  [
    "csv_cd4049_hex_inverter_buffer",
    "CD4049 hex inverter buffer",
    "Six inverters whose inputs may go above the supply.",
    "csv_power"
  ],
  [
    "csv_cd4050_hex_buffer",
    "CD4050 hex buffer",
    "Six buffers whose inputs may go above the supply.",
    "csv_power"
  ],
  [
    "csv_cd4060_counter_with_oscillator",
    "CD4060 counter with oscillator",
    "An RC oscillator and a 14-stage divider in one chip.",
    "csv_ic"
  ],
  [
    "csv_cd4069_hex_inverter",
    "CD4069 hex inverter",
    "Six inverters, 3 V to 18 V.",
    "csv_ic"
  ],
  [
    "csv_cd4070_quad_xor",
    "CD4070 quad XOR",
    "Four XOR gates, 3 V to 18 V.",
    "csv_ic"
  ],
  [
    "csv_cd4071_quad_or",
    "CD4071 quad OR",
    "Four OR gates, 3 V to 18 V.",
    "csv_misc"
  ],
  [
    "csv_cd4077_quad_xnor",
    "CD4077 quad XNOR",
    "Four XNOR gates, 3 V to 18 V.",
    "csv_misc"
  ],
  [
    "csv_cd4081_quad_and",
    "CD4081 quad AND",
    "Four AND gates, 3 V to 18 V.",
    "csv_misc"
  ],
  [
    "csv_cd4093_quad_schmitt_nand",
    "CD4093 quad Schmitt NAND",
    "Four NAND gates with hysteresis: oscillators and debouncers.",
    "csv_ic"
  ],
  [
    "csv_thanh_ghi_dich_va_luu_8_bit_cd4094",
    "Thanh ghi dịch và lưu 8 bit CD4094",
    "Serial in, eight latched tri-state outputs, strobe and output enable.",
    "csv_misc"
  ],
  [
    "csv_cd4510_up_down_bcd_counter",
    "CD4510 up/down BCD counter",
    "Counts 0 to 9 up or down, loads a digit from four jam inputs, and carries to the next digit.",
    "csv_ic"
  ],
  [
    "csv_cd4520_dual_binary_counter",
    "CD4520 dual binary counter",
    "Two 4-bit binary counters, 0 to 15 each, that count on a clock or an enable.",
    "csv_ic"
  ],
  [
    "csv_cd4543_7_segment_lcd_driver",
    "CD4543 7-segment LCD driver",
    "A BCD digit, latched, on an LCD or either kind of LED display.",
    "csv_displays"
  ],
  [
    "csv_wch_ch32v003_risc_v_16_kb",
    "WCH CH32V003 (RISC-V, 16 KB)",
    "The cheapest RISC-V chip there is, 48 MHz with 16 KB of flash and 2 KB of RAM. Blink, Serial and a 10-bit ADC; no interrupts yet.",
    "csv_comm"
  ],
  [
    "csv_dcc_command_station",
    "DCC command station",
    "Model railroad DCC on two rails: NMRA packets for a loco and a turnout that NmraDcc decoders read.",
    "csv_misc"
  ],
  [
    "csv_dew_heater_strap",
    "Dew heater strap",
    "A strap around the lens, a few watts on 12 V, keeps the glass above the dew point all night, so the stars stay sharp.",
    "csv_misc"
  ],
  [
    "csv_flip_flop_d_co_set_va_reset",
    "flip-flop D có set và reset",
    "A D flip-flop with set and reset that beat the clock: S high makes Q 1, R high makes it 0.",
    "csv_ic"
  ],
  [
    "csv_tai_dien_tu",
    "Tải điện tử",
    "Takes current out of a supply, charger, converter or battery: hold the amps, the volts, the ohms or the watts, and run a discharge test that counts mAh.",
    "csv_power"
  ],
  [
    "csv_esp32_s3_cam",
    "ESP32-S3-CAM",
    "The common ESP32-S3 camera board: 8 MB of PSRAM, an OV2640 socket and forty-four pins named by GPIO. The camera is drawn but not simulated: esp_camera_init() fails and says so.",
    "csv_mcu"
  ],
  [
    "csv_ultrasonic_distance_hc_sr04p_3_3_v",
    "Ultrasonic distance, HC-SR04P (3.3 V)",
    "The HC-SR04’s pins and timing on 3.3 V or 5 V, so ECHO is safe on a 3.3 V ESP32 or Pico: 2 cm to 4 m.",
    "csv_mcu"
  ],
  [
    "csv_heat_bed_mk2b_mk3",
    "Heat bed, MK2B / MK3",
    "A 3D printer bed whose copper trace is the element: 11 A at 12 V, held by a PID loop on its thermistor.",
    "csv_misc"
  ],
  [
    "csv_silicone_heating_pad",
    "Silicone heating pad",
    "A foil element sealed in silicone: 5 V and an amp warms a plate, an incubator or a seed tray, with a thermistor beside it to close the loop.",
    "csv_audio"
  ],
  [
    "csv_kettle_element",
    "Kettle element",
    "2200 W under a steel plate: a liter to the boil in about three minutes, then it holds at 100 C. Mains-rated: switch it with a relay, never a pin.",
    "csv_drivers"
  ],
  [
    "csv_lm311_comparator",
    "LM311 comparator",
    "Fast comparator. COL pulls down to EMIT; STRB low forces it off.",
    "csv_ic"
  ],
  [
    "csv_lm339_quad_comparator",
    "LM339 quad comparator",
    "Quad comparator, open collector. Outputs on pins 1, 2, 13, 14.",
    "csv_ic"
  ],
  [
    "csv_lm393_dual_comparator",
    "LM393 dual comparator",
    "Dual comparator. Open collector: give each output a pull-up.",
    "csv_ic"
  ],
  [
    "csv_lm833_dual_audio_op_amp",
    "LM833 dual audio op-amp",
    "Dual 16 MHz audio op-amp for split supplies.",
    "csv_audio"
  ],
  [
    "csv_lmv358_dual_rail_to_rail_op_amp",
    "LMV358 dual rail-to-rail op-amp",
    "LM358 pinout, 2.7 V to 5.5 V, rail to rail out.",
    "csv_audio"
  ],
  [
    "csv_9_axis_imu_lsm9ds1",
    "9-axis IMU, LSM9DS1",
    "The Nano 33 BLE’s nine-axis IMU: acceleration and rotation tại 0x6B, the field tại 0x1E, for Arduino_LSM9DS1.h and Adafruit_LSM9DS1.h.",
    "csv_mcu"
  ],
  [
    "csv_mcp23s08_8_bit_spi_port_expander",
    "MCP23S08 8-bit SPI port expander",
    "Eight I/O pins over SPI, with pull-ups and interrupt on change.",
    "csv_power"
  ],
  [
    "csv_mcp23s17_16_bit_spi_port_expander",
    "MCP23S17 16-bit SPI port expander",
    "Sixteen I/O pins over SPI: the MCP23017 with a different bus.",
    "csv_ic"
  ],
  [
    "csv_mcp6002_dual_rail_to_rail_op_amp",
    "MCP6002 dual rail-to-rail op-amp",
    "Dual rail-to-rail op-amp, 1.8 V to 6 V.",
    "csv_audio"
  ],
  [
    "csv_mcp6004_quad_rail_to_rail_op_amp",
    "MCP6004 quad rail-to-rail op-amp",
    "Quad rail-to-rail op-amp, 1.8 V to 6 V.",
    "csv_audio"
  ],
  [
    "csv_tft_2_4_inch_240x320_touch_8_bit",
    "TFT 2.4 inch 240x320 touch, 8-bit",
    "The display and touch film inside the 2.4 inch Uno TFT shield: the 8-bit bus on LCD_D0 to D7 and LCD_RD, WR, RS, CS, RST, and the film shared with them.",
    "csv_displays"
  ],
  [
    "csv_tft_3_5_inch_320x480_touch_8_bit",
    "TFT 3.5 inch 320x480 touch, 8-bit",
    "The display and touch film inside the 3.5 inch Uno TFT shield: the 8-bit bus on LCD_D0 to D7 and LCD_RD, WR, RS, CS, RST, and the film shared with them.",
    "csv_displays"
  ],
  [
    "csv_arduino_mkr_wifi_1010",
    "Arduino MKR WiFi 1010",
    "A 48 MHz SAMD21 Arm board on the MKR outline, 3.3 V, with a 12-bit converter and WiFiNINA on a simulated network.",
    "csv_mcu"
  ],
  [
    "csv_magnetometer_mlx90393",
    "Magnetometer, MLX90393",
    "A three-axis magnetometer tại I2C 0x0C that takes commands, not registers: gain 1x to 5x, for Adafruit_MLX90393.h and MLX90393.h.",
    "csv_misc"
  ],
  [
    "csv_bo_ma_hoa_ban_phim_16_phim_mm74c922",
    "Bộ mã hóa bàn phím 16 phím MM74C922",
    "Scans a 4 by 4 keypad by itself and puts the key number on four wires, debounced.",
    "csv_controls"
  ],
  [
    "csv_2_to_1_multiplexer",
    "2-to-1 multiplexer",
    "A two-way switch for logic: Y is A while SEL is low and B while SEL is high.",
    "csv_controls"
  ],
  [
    "csv_arduino_nano_33_ble_sense",
    "Arduino Nano 33 BLE Sense",
    "The nRF52840 on the Nano outline with its own APDS-9960 gesture, color and light sensor on Wire1. Bluetooth is not simulated.",
    "csv_mcu"
  ],
  [
    "csv_arduino_nano_33_iot",
    "Arduino Nano 33 IoT",
    "A 48 MHz SAMD21 Arm board on the Nano outline, 3.3 V, with a 12-bit converter and WiFiNINA on a simulated network.",
    "csv_mcu"
  ],
  [
    "csv_arduino_nano_every",
    "Arduino Nano Every",
    "The Nano’s footprint with an ATmega4809 and a SAMD11 USB bridge. Serial goes through the bridge; A4 and A5 are SDA and SCL.",
    "csv_mcu"
  ],
  [
    "csv_ne5532_dual_audio_op_amp",
    "NE5532 dual audio op-amp",
    "Dual audio op-amp for split supplies.",
    "csv_audio"
  ],
  [
    "csv_ne556_dual_timer",
    "NE556 dual timer",
    "Two 555 timers in one DIP-14.",
    "csv_controls"
  ],
  [
    "csv_nichrome_wire_coil",
    "Nichrome wire coil",
    "Resistance wire, set by gauge and length: 30 cm of 28 AWG is 6.6 ohm, 22 W on 12 V.",
    "csv_misc"
  ],
  [
    "csv_op07_precision_op_amp",
    "OP07 precision op-amp",
    "Precision single op-amp.",
    "csv_audio"
  ],
  [
    "csv_opa2134_dual_audio_op_amp",
    "OPA2134 dual audio op-amp",
    "Dual FET-input audio op-amp for split supplies.",
    "csv_audio"
  ],
  [
    "csv_bo_mo_rong_cong_16_bit_i2c_pca9555",
    "Bộ mở rộng cổng 16 bit I2C PCA9555",
    "Sixteen I/O pins over I2C, with polarity inversion and an interrupt pin.",
    "csv_misc"
  ],
  [
    "csv_qi_wireless_charging_receiver",
    "Qi wireless charging receiver",
    "Slide it onto a powered Qi pad and VOUT gives 5 V; slide it off and the power is gone.",
    "csv_misc"
  ],
  [
    "csv_qi_wireless_charging_pad",
    "Qi wireless charging pad",
    "Set a Qi receiver on it, center over center, and the receiver puts out 5 V: no wire between them.",
    "csv_misc"
  ],
  [
    "csv_mmwave_presence_radar_sen0395",
    "mmWave presence radar, SEN0395",
    "A 24 GHz radar that sees someone sitting still, to 9 m: a $JYBSS line each second at 115200 baud, and IO2 high.",
    "csv_sensors"
  ],
  [
    "csv_sram_32k_62256",
    "SRAM 32K, 62256",
    "The 32K RAM of a breadboard computer: variables, the stack, and anything a program writes.",
    "csv_ic"
  ],
  [
    "csv_mosfet_gate_driver_6_a_tc4420",
    "MOSFET gate driver 6 A, TC4420",
    "Microchip’s 6 A gate driver: a 3.3 V or 5 V pin in, a 4.5 to 18 V swing out to charge a power MOSFET’s gate in nanoseconds.",
    "csv_drivers"
  ],
  [
    "csv_bo_mo_rong_cong_8_bit_i2c_tca9534",
    "Bộ mở rộng cổng 8 bit I2C TCA9534",
    "Eight I/O pins over I2C with weak pull-ups and an interrupt pin.",
    "csv_power"
  ],
  [
    "csv_tl081_jfet_op_amp",
    "TL081 JFET op-amp",
    "Single JFET op-amp, the 741 pinout.",
    "csv_audio"
  ],
  [
    "csv_tl084_quad_jfet_op_amp",
    "TL084 quad JFET op-amp",
    "Quad JFET op-amp, VCC+ on pin 4.",
    "csv_audio"
  ],
  [
    "csv_tlc555_cmos_timer",
    "TLC555 CMOS timer",
    "CMOS 555: from 2 V, output tới both rails.",
    "csv_ic"
  ],
  [
    "csv_3d_hall_sensor_tlv493d",
    "3D Hall sensor, TLV493D",
    "A magnet’s field along X, Y and Z, ±130 mT tại 0.098 mT a count, over I2C tại 0x5E, for Infineon’s Tlv493d.h.",
    "csv_sensors"
  ],
  [
    "csv_tpic6b595_power_shift_register",
    "TPIC6B595 power shift register",
    "A 595 whose outputs sink 150 mA each, up to 50 V.",
    "csv_ic"
  ],
  [
    "csv_load_switch_2_a_tps22918_breakout",
    "Load switch 2 A, TPS22918 breakout",
    "TI’s 2 A load switch on a logic pin: 60 milliohm, a slow controlled turn-on and a discharge that pulls the output low when it is off.",
    "csv_controls"
  ],
  [
    "csv_uln2003a_darlington_array",
    "ULN2003A Darlington array",
    "Seven 500 mA Darlington switches a pin turns on. COM catches a coil's kick.",
    "csv_misc"
  ],
  [
    "csv_uln2003_stepper_driver_board",
    "ULN2003 stepper driver board",
    "The 28BYJ-48 driver board alone: IN1 tới IN4 sink OUT1 to OUT4.",
    "csv_drivers"
  ],
  [
    "csv_uln2803a_darlington_array",
    "ULN2803A Darlington array",
    "Eight 500 mA Darlington switches in a DIP-18.",
    "csv_controls"
  ],
  [
    "csv_distance_time_of_flight_vl53l4cd",
    "Distance, time of flight, VL53L4CD",
    "Time-of-flight distance in millimeters out to 1.3 m over I2C at 0x29, for ST’s VL53L4CD library.",
    "csv_misc"
  ],
  [
    "csv_6502_cpu_w65c02s",
    "6502 CPU, W65C02S",
    "The CMOS 6502 of Ben Eater’s breadboard computer: a 16-bit address bus, 8-bit data and every 65C02 opcode.",
    "csv_misc"
  ],
  [
    "csv_65c22_via_w65c22",
    "65C22 VIA, W65C22",
    "The 6502 computer’s I/O chip: two 8-bit ports, two 16-bit timers and interrupts on the CPU bus.",
    "csv_ic"
  ],
  [
    "csv_6551_acia_w65c51n",
    "6551 ACIA, W65C51N",
    "The 6502 computer’s serial port: a UART with its own baud rate generator, on the CPU bus.",
    "csv_comm"
  ],
  [
    "csv_seeed_xiao_nrf52840",
    "Seeed XIAO nRF52840",
    "The nRF52840 at 64 MHz on a thumbnail board, with an RGB LED lit LOW. Bluetooth is not simulated.",
    "csv_mcu"
  ],
  [
    "csv_z80_cpu",
    "Z80 CPU",
    "A Z80 on a real bus: clock it, wire ROM and RAM, run your own assembly and watch the registers.",
    "csv_ic"
  ]
];

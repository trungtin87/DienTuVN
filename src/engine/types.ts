export type ComponentType =
  // DC Basic & Power
  | 'battery_9v'
  | 'battery_aa'
  | 'resistor'
  | 'led'
  | 'switch'
  | 'push_button'
  | 'potentiometer'
  | 'ldr'
  | 'capacitor'
  // Semiconductors
  | 'diode'
  | 'diode_zener'
  | 'diode_schottky'
  | 'bridge_rectifier'
  | 'npn'
  | 'pnp'
  | 'mosfet_n'
  | 'optocoupler'
  | 'scr'
  | 'triac'
  // Logic & MCU & ICs
  | 'mcu'
  | 'reg_78xx'
  | 'ic_555'
  | 'logic_and'
  | 'logic_or'
  | 'logic_not'
  | 'logic_nand'
  | 'logic_nor'
  | 'logic_xor'
  // Digital Display Outputs
  | 'led_rgb'
  | 'led_7seg'
  | 'led_matrix_custom'
  | 'lcd_16x2'
  // AC Power & Industrial Protection/Control
  | 'ac_source_1p'
  | 'ac_source_3p'
  | 'cb_1p'
  | 'cb_3p'
  | 'fuse'
  | 'rccb'
  | 'overload_relay'
  | 'relay'
  | 'contactor'
  | 'ssr'
  | 'timer_relay'
  // AC Passives & Loads
  | 'transformer'
  | 'inductor'
  | 'ac_capacitor'
  | 'ac_lamp'
  | 'motor_1p'
  | 'motor_3p'
  // Wireless, Sensors & Interactive Tinkercad Components
  | 'rf_tx'
  | 'rf_rx'
  | 'limit_switch'
  | 'ntc'
  | 'motor_dc'
  | 'buzzer'
  | 'servo'
  | 'ultrasonic'
  // Tools
  | 'breadboard'
  | 'breadboard_small'
  | 'breadboard_large'
  | 'multimeter'
  | 'wire_junction'
  // General (Catalog additions)
  | 'capacitor_nonpol'
  // Input & Sensors (Catalog additions)
  | 'slideswitch'
  | 'photodiode'
  | 'ambient_light_sensor'
  | 'flex_sensor'
  | 'force_sensor'
  | 'ir_sensor'
  | 'ultrasonic_3pin'
  | 'pir_sensor'
  | 'soil_moisture_sensor'
  | 'tilt_sensor'
  | 'tmp36'
  | 'gas_sensor'
  | 'keypad_4x4'
  | 'dip_switch_dpst'
  | 'dip_switch_4'
  | 'dip_switch_6'
  // Output & Displays (Catalog additions)
  | 'light_bulb'
  | 'neopixel'
  | 'neopixel_ring_12'
  | 'neopixel_ring_16'
  | 'neopixel_ring_24'
  | 'neopixel_strip_4'
  | 'neopixel_strip_6'
  | 'neopixel_strip_8'
  | 'neopixel_strip_10'
  | 'neopixel_strip_12'
  | 'neopixel_strip_16'
  | 'neopixel_strip_20'
  | 'vibration_motor'
  | 'motor_dc_encoder'
  | 'hobby_gearmotor'
  | 'ir_remote'
  | 'lcd_16x2_parallel'
  | 'clock_display_7seg'
  // Power (Catalog additions)
  | 'battery_1v5'
  | 'battery_coin_3v'
  | 'solar_cell'
  // Everyday Objects
  | 'potato_battery'
  | 'lemon_battery'
  | 'graphite'
  | 'pencil'
  | 'eraser'
  | 'paperclip'
  | 'banana'
  // Microcontrollers
  | 'microbit'
  | 'microbit_breakout'
  | 'arduino_uno'
  | 'attiny'
  // Instruments
  | 'power_supply'
  | 'function_generator'
  | 'oscilloscope'
  // Integrated Circuits
  | 'ic_556'
  | 'opamp_741'
  | 'ic_lm339'
  | 'ic_lm393'
  // Power Control
  | 'nmos_small'
  | 'pmos_small'
  | 'mosfet_p'
  | 'tip120'
  | 'relay_dpdt'
  | 'reg_3v3'
  | 'l293d'
  // Connectors
  | 'header_8pin'
  | 'usb_a'
  // Logic ICs
  | 'ic_7400'
  | 'ic_7402'
  | 'ic_7408'
  | 'ic_7432'
  | 'ic_7486'
  | 'ic_7404'
  | 'ic_7414'
  | 'ic_74132'
  | 'ic_7410'
  | 'ic_7411'
  | 'ic_7427'
  | 'ic_7420'
  | 'ic_7421'
  | 'ic_7473'
  | 'ic_7474'
  | 'ic_7475'
  | 'ic_7493'
  | 'ic_7483'
  | 'ic_74595'
  | 'ic_cd4017'
  | 'ic_cd4511'
  | 'ic_pcf8574'
  // Extended CSV hardware catalog (1,065+ deduplicated parts)
  | `csv_${string}`;

export type LedColor = 'red' | 'green' | 'blue' | 'yellow';

export type MultimeterMode = 'voltage' | 'current';

export type McuDigitalPin = 'd2' | 'd3' | 'd4' | 'd5';

export type CommonPolarity = 'cathode' | 'anode';

export type WirelessProtocol = 'rf' | 'ir';

export type MountStyle = 'tht' | 'smd';

export type WireGauge = 0.25 | 0.5 | 0.75 | 1.0 | 1.5 | 2.5 | 4.0 | 6.0;

export type MotorPoles = 2 | 4 | 6;

export type ThermalState = 'normal' | 'warm' | 'overheated' | 'burned';

export interface WireJunction {
  id: string;
  x: number;
  y: number;
  wireIds: string[];
}

export interface PinDefinition {
  id: string;
  label: string;
  /** Local offset in SVG canvas pixels relative to component center (x, y) */
  x: number;
  y: number;
  /** Preferred direction vector for wire routing */
  dirX: number;
  dirY: number;
}

export interface CircuitComponentProperties {
  /** Battery or AC RMS voltage in Volts */
  voltage?: number;
  /** AC frequency in Hz (default 50Hz) */
  frequency?: number;
  /** Resistor or potentiometer total resistance in Ohms */
  resistance?: number;
  /** Potentiometer wiper position from 0.0 to 1.0 */
  position?: number;
  /** LDR ambient light intensity percentage 0..100 */
  lightLevel?: number;
  /** Whether LDR reacts to light emitted by nearby LEDs / AC lamps (default true) */
  opticalCoupling?: boolean;
  /** Wireless channel 1..4 for RF/IR transmitter & receiver */
  channel?: number;
  /** Wireless protocol: 'rf' (360° radio) or 'ir' (directional infrared beam) */
  signalProtocol?: WirelessProtocol;
  /** Encoded command/data code 0..15 transmitted by RF/IR TX */
  dataCode?: number;
  /** Wireless range in canvas pixels */
  wirelessRange?: number;
  /** Piezo buzzer tone frequency in Hz (200..4000) */
  frequencyHz?: number;
  /** Ultrasonic HC-SR04 target distance in cm (2..400) */
  distanceCm?: number;
  /** Servo SG90 manual/override angle 0..180 degrees */
  servoAngle?: number;
  /** LED visual color */
  color?: LedColor;
  /** Diode / LED forward voltage threshold in Volts */
  forwardVoltage?: number;
  /** Zener breakdown voltage (3.3, 5.1, 9.1, 12V) */
  zenerVoltage?: number;
  /** LM78xx regulated output voltage (5 or 12V) */
  outputVoltage?: number;
  /** NE555 astable oscillation frequency in Hz */
  oscFreqHz?: number;
  /** LED safe maximum current in Amps (e.g., 0.02 or 0.03) */
  maxCurrent?: number;
  /** NPN / PNP transistor current gain beta (hFE) */
  beta?: number;
  /** MOSFET gate threshold voltage Vgs(th) in Volts */
  vgsThreshold?: number;
  /** Capacitor capacitance in microfarads (uF) */
  capacitance?: number;
  /** Inductor inductance in millihenries (mH) */
  inductance?: number;
  /** Rated power in Watts for AC lamps / motors */
  ratedPower?: number;
  /** Rated coil voltage for Relay / Contactor / Timer Relay (5, 12, 24, or 220V) */
  coilVoltage?: number;
  /** CB / Fuse / Overload Relay trip threshold in Amps */
  tripCurrent?: number;
  /** RCCB leakage current threshold in mA (default 30mA) */
  leakageThresholdMa?: number;
  /** Simulated L-N ground leakage current in mA for RCCB testing */
  simulatedLeakageMa?: number;
  /** CB / RCCB / Overload Relay tripped state (auto-opened by overload/leakage) */
  tripped?: boolean;
  /** Fuse blown state */
  blown?: boolean;
  /** Timer Relay delay in seconds before switching NO contact */
  delaySeconds?: number;
  /** NTC thermistor ambient temperature in Celsius (-10..120) */
  temperatureC?: number;
  /** Transformer secondary RMS voltage in Volts */
  secondaryVoltage?: number;
  /** Common polarity for RGB LED / 7-segment display */
  commonType?: CommonPolarity;
  /** Switch / push button / limit switch / CB closed/actuated state */
  closed?: boolean;
  /** SCR latched conduction state */
  latched?: boolean;
  /** Multimeter measurement mode */
  mode?: MultimeterMode;
  /** Optional custom display label */
  label?: string;
  /** Physical mounting footprint: through-hole ('tht') or top-down surface mount ('smd') */
  mountStyle?: MountStyle;
  /** Motor stator pole count (2 / 4 / 6) */
  poles?: MotorPoles;
  /** Motor rated speed in RPM (auto-calculated from poles, frequency, and slip) */
  ratedRpm?: number;
  /** Motor winding copper wire cross-section in mm² */
  coilWireGaugeMm2?: number;
  /** Rated operating voltage in Volts */
  ratedVoltage?: number;
  /** Rated operating current in Amps */
  ratedCurrent?: number;
  /** Simulate mechanically stalled/locked rotor condition */
  lockedRotor?: boolean;
  /** True when component is permanently damaged / open-circuit until replaced */
  burned?: boolean;
  /** Vietnamese explanation of why the component burned out */
  burnReason?: string;
  /** Flex sensor bend angle 0..180 degrees */
  bendAngle?: number;
  /** Force sensor applied force 0..10 N */
  forceN?: number;
  /** PIR sensor motion detected state */
  motionDetected?: boolean;
  /** Soil moisture percentage 0..100 */
  soilMoisture?: number;
  /** Tilt sensor tilted state */
  tilted?: boolean;
  /** Gas sensor concentration percentage 0..100 */
  gasLevel?: number;
  /** Slide switch position (0 = T1, 1 = T2) */
  switchPos?: 0 | 1;
  /** DIP switch channel closed states */
  dipStates?: boolean[];
  /** Currently pressed key label on Keypad 4x4 (e.g. '1', 'A', '*') */
  activeKey?: string;
  /** Function generator waveform type */
  waveform?: 'sine' | 'square' | 'triangle';
  /** NeoPixel display color hex */
  pixelColor?: string;
  /** 4-digit 7-seg clock display value (e.g. '1234') */
  displayText?: string;
  /** Custom LED matrix column count */
  matrixCols?: number;
  /** Custom LED matrix row count */
  matrixRows?: number;
  /** LED matrix active-cell pattern, one row per line */
  matrixPattern?: string;
  /** Custom LED matrix dot color */
  matrixColor?: string;
}

export interface CircuitComponent {
  id: string;
  type: ComponentType;
  x: number;
  y: number;
  /** Rotation in degrees: 0, 90, 180, 270 */
  rotation: number;
  /** Optional uniform visual/pin scale factor (0.6..1.8, default 1.0) */
  scale?: number;
  /** Optional reusable group identifier */
  groupId?: string;
  /** Optional display name for the group */
  groupName?: string;
  properties: CircuitComponentProperties;
}

export interface SavedComponentGroup {
  id: string;
  name: string;
  createdAt: number;
  components: CircuitComponent[];
  wires: Wire[];
  junctions?: WireJunction[];
}

export interface WireEndpoint {
  componentId: string;
  pin: string;
}

export interface WireWaypoint {
  x: number;
  y: number;
}

export interface CanvasText {
  id: string;
  x: number;
  y: number;
  text: string;
  fontSize: number;
  color: string;
}

export interface Wire {
  id: string;
  from: WireEndpoint;
  to: WireEndpoint;
  color: string;
  /** Optional user-placed bend waypoints for manual wire routing */
  waypoints?: WireWaypoint[];
  /** Wire conductor cross-section in mm² (default 1.5 mm² for backward compatibility) */
  gaugeMm2?: WireGauge;
  /** True when wire overheated past breaking threshold and opened the circuit */
  burned?: boolean;
  /** Vietnamese explanation of wire damage */
  burnReason?: string;
}

export interface CircuitProject {
  project_name: string;
  version: string;
  components: CircuitComponent[];
  wires: Wire[];
  /** Optional electrical wire-to-wire junction dots */
  junctions?: WireJunction[];
  /** Optional text annotations placed directly on the circuit canvas */
  canvasTexts?: CanvasText[];
  /** Serialized Google Blockly workspace JSON state */
  blocklyState?: Record<string, unknown> | null;
  /** Blockly workspace JSON states keyed by programmable chip component ID */
  blocklyStates?: Record<string, Record<string, unknown>>;
  arduinoCodeByMcu?: Record<string, string>;
}

export type ComponentStatus =
  | 'ok'
  | 'on'
  | 'off'
  | 'open'
  | 'closed'
  | 'reverse_biased'
  | 'overcurrent'
  | 'short_circuit'
  | 'floating'
  | 'cutoff'
  | 'active'
  | 'saturated'
  | 'charging'
  | 'discharging'
  | 'high'
  | 'low'
  | 'tripped'
  | 'energized'
  | 'running'
  | 'phase_loss'
  | 'transmitting'
  | 'receiving'
  | 'overheated'
  | 'burned';

export interface McuRuntimeState {
  digitalOut: Record<McuDigitalPin, boolean>;
  lcdLines: [string, string];
}

export interface TransientState {
  /** Capacitor voltage across p1 - p2 in Volts */
  capacitorVoltages: Record<string, number>;
  /** Current MCU pin outputs and LCD buffer keyed by component ID */
  mcuStates: Record<string, McuRuntimeState>;
}

export interface ComponentSimulationResult {
  id: string;
  /** Node voltage in Volts (DC or AC RMS magnitude) at each pin */
  pinVoltages: Record<string, number>;
  /** Signed current in Amps flowing through primary path (RMS for AC) */
  current: number;
  /** Absolute voltage drop across the component in Volts */
  voltageDrop: number;
  /** Power dissipated/supplied in Watts */
  power: number;
  /** Normalized brightness 0..1 for LEDs / AC Lamps */
  brightness: number;
  /** Explicit human-readable state code */
  status: ComponentStatus;
  /** True when energized by AC 50Hz domain */
  isAc?: boolean;
  /** True if relay/contactor coil is energized */
  coilEnergized?: boolean;
  /** True if CB/Aptomat should auto-trip on next step */
  shouldTrip?: boolean;
  /** Additional readout value for multimeter (V or mA) */
  meterValue?: number;
  /** For potentiometer: branch currents p1->wiper and wiper->p2 */
  wiperCurrents?: { p1ToWiper: number; wiperToP2: number };
  /** For NPN BJT: base, collector, emitter currents */
  bjtCurrents?: { ib: number; ic: number; ie: number };
  /** For Capacitor: signed voltage p1 - p2 after transient step */
  capacitorVoltage?: number;
  /** For Inductor / AC Cap: computed reactance at 50Hz in Ohms */
  reactance?: number;
  /** For LDR: effective computed resistance in Ohms */
  effectiveResistance?: number;
  /** For MCU: read Analog value 0..1023 at pin A0 */
  analogReadA0?: number;
  /** For Logic Gate: output logic level */
  logicOutput?: boolean;
  /** For RGB LED: normalized channel brightness 0..1 */
  rgbChannels?: { r: number; g: number; b: number };
  /** For 7-segment display: active segments */
  segments?: Record<'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g', boolean>;
  /** For LCD 16x2: live 2-line display text */
  lcdLines?: [string, string];
  /** For Motors: spinning speed 0..1 */
  motorSpeed?: number;
  /** For Transformer: secondary RMS voltage */
  secondaryVoltage?: number;
  /** For LDR: extra light % received from nearby lit LEDs / lamps */
  coupledLight?: number;
  /** For LDR: total effective light % (ambient + coupled) */
  effectiveLight?: number;
  /** For RF/IR TX & RX: true when actively transmitting or receiving a decoded signal */
  wirelessActive?: boolean;
  /** For RF/IR RX: decoded data code received from matching transmitter */
  receivedCode?: number;
  /** For Servo SG90: current horn angle 0..180 degrees */
  servoAngle?: number;
  /** For Piezo Buzzer: live active tone frequency in Hz */
  buzzerFreq?: number;
  /** For Ultrasonic HC-SR04: target distance in cm */
  distanceCm?: number;
  /** For DC Motor: rotation direction determined by polarity */
  motorDirection?: 'cw' | 'ccw' | 'stop';
  /** For Motors: live speed in RPM scaled by applied voltage */
  actualRpm?: number;
  /** For Motors: rated nameplate speed in RPM */
  ratedRpm?: number;
  /** Rated safe power limit in Watts */
  ratedPowerLimit?: number;
  /** Actual dissipated power / ratedPowerLimit */
  powerRatio?: number;
  /** Thermal status for real-time glow/smoke/burnout rendering */
  thermalState?: ThermalState;
  /** Explanation when burned or overheated */
  burnReason?: string;
}

export interface OpticalLink {
  sourceId: string;
  targetId: string;
  lightPercent: number;
  color: string;
  distance: number;
}

export interface WirelessLink {
  txId: string;
  rxId: string;
  channel: number;
  protocol: WirelessProtocol;
  dataCode: number;
  distance: number;
}

export interface WireSimulationResult {
  id: string;
  /** Signed current in Amps flowing from `from` endpoint to `to` endpoint */
  current: number;
  /** Electrical node voltage in Volts (DC or AC RMS) */
  voltage: number;
  /** Whether current magnitude is above display threshold */
  active: boolean;
  /** True when wire carries alternating current (AC 50Hz) */
  isAc?: boolean;
  /** Optional AC phase label (L, L1, L2, L3, N, S) */
  phaseLabel?: string;
  /** Wire conductor cross-section in mm² */
  gaugeMm2?: number;
  /** Rated safe ampacity in Amps */
  ampacity?: number;
  /** |current| / ampacity */
  loadRatio?: number;
  /** Wire thermal condition */
  thermalState?: ThermalState;
}

export interface SimulationWarning {
  componentId?: string;
  wireId?: string;
  code:
    | 'overcurrent'
    | 'short_circuit'
    | 'singular'
    | 'reverse_led'
    | 'cb_tripped'
    | 'phase_loss'
    | 'wire_hot'
    | 'wire_burned'
    | 'overpower'
    | 'motor_overheat'
    | 'burned';
  message: string;
}

export interface SimulationResult {
  ok: boolean;
  /** Pin key (`${componentId}:${pin}`) -> voltage in Volts */
  pinVoltages: Record<string, number>;
  /** Component ID -> detailed simulation state */
  components: Record<string, ComponentSimulationResult>;
  /** Wire ID -> flow current & voltage */
  wires: Record<string, WireSimulationResult>;
  /** Total source current in Amps across active batteries/MCU */
  totalCurrent: number;
  /** Total AC RMS load current in Amps */
  totalAcCurrent: number;
  /** Active warnings */
  warnings: SimulationWarning[];
  /** Node count in electrical graph */
  nodeCount: number;
  /** Next capacitor voltages for transient simulation continuity */
  nextCapacitorVoltages: Record<string, number>;
  /** CB / RCCB IDs that auto-tripped this step due to short circuit / overload / leakage */
  trippedCbIds: string[];
  /** Fuse IDs that exceeded rated current and blew open */
  blownFuseIds?: string[];
  /** Active spatial light beams from LEDs / AC lamps to nearby LDRs */
  opticalLinks: OpticalLink[];
  /** Active spatial RF / IR wireless links from TX to RX */
  wirelessLinks: WirelessLink[];
  /** Solver iteration count for diagnostics */
  iterations: number;
}

import type { PaletteCategory } from '../engine/componentMeta';
import type { ComponentType } from '../engine/types';

export type AppLanguage = 'vi' | 'en';

export interface UiDictionary {
  topBar: {
    projectNameAria: string;
    start: string;
    stop: string;
    code: string;
    codeAria: string;
    codeTitle: string;
    find: string;
    findAria: string;
    findTitle: string;
    gridModeAria: string;
    gridDots: string;
    gridLines: string;
    gridDashed: string;
    gridHidden: string;
    snapToGrid: string;
    autoRoutePrefix: string;
    autoRouteLabel: string;
    on: string;
    off: string;
    autoRouteTitleOn: string;
    autoRouteTitleOff: string;
    textTool: string;
    textToolLong: string;
    textToolTitle: string;
    undo: string;
    undoTitle: string;
    redo: string;
    redoTitle: string;
    presets: string;
    presetsAria: string;
    presetsHint: string;
    import: string;
    importFull: string;
    importAria: string;
    importTitle: string;
    export: string;
    exportFull: string;
    exportAria: string;
    exportTitle: string;
    clearAll: string;
    clearAllFull: string;
    lightTheme: string;
    darkTheme: string;
    hidePanel: string;
    showPanel: string;
    hidePanelTitle: string;
    showPanelTitle: string;
    moreMenuAria: string;
    moreMenuTitle: string;
    language: string;
    confirmClearTitle: string;
    confirmClearDesc: string;
    cancel: string;
    confirmClearBtn: string;
    toastCleared: string;
    toastInvalidPng: string;
    toastInvalidJson: string;
    toastReadError: string;
    toastOpenedPreset: (name: string) => string;
    toastOpenedJson: (name: string) => string;
    toastRestoredQr: (name: string) => string;
    toastRestoredPng: (name: string) => string;
  };
  rightPanel: {
    tabComponents: string;
    tabProperties: string;
    mobilePaletteTitle: string;
    mobileInspectorTitle: string;
    collapsePanel: string;
    expandPanel: string;
    closePanel: string;
    filterPlaceholder: string;
    filterAria: string;
    clearFilter: string;
    foundCount: (count: number) => string;
    firstSixtyNote: string;
    noMatch: string;
    addAria: (name: string) => string;
    localLibrary: string;
    saveProject: string;
    saveProjectTitle: string;
    importGroupTitle: string;
    pinMode: string;
    pinCountBadge: (n: number) => string;
    compactMode: (n: number) => string;
    fullMode: (n: number) => string;
    rolePower: string;
    roleGnd: string;
    roleSignal: string;
    roleNc: string;
    headerPinCount: string;
    terminalPoleCount: string;
    customRange: (min: number, max: number) => string;
    connectorGender: string;
    male: string;
    female: string;
  };
  quickFinder: {
    dialogAria: string;
    placeholder: string;
    inputAria: string;
    closeAria: string;
    empty: (q: string) => string;
    footerHint: string;
  };
  exportModal: {
    dialogAria: string;
    title: string;
    closeAria: string;
    tabPreview: string;
    tabBom: string;
    themeLight: string;
    themeDark: string;
    themeTransparent: string;
    titleBlockSection: string;
    collapse: string;
    edit: string;
    orgLabel: string;
    subtitleLabel: string;
    subtitlePlaceholder: string;
    drawingTitleLabel: string;
    drawingCodeLabel: string;
    revisionLabel: string;
    dateLabel: string;
    authorLabel: string;
    designerLabel: string;
    designerPlaceholder: string;
    notesLabel: string;
    notesPlaceholder: string;
    showFrame: string;
    showOnCanvas: string;
    includeQr: string;
  };
}

export const UI_TEXT: Record<AppLanguage, UiDictionary> = {
  vi: {
    topBar: {
      projectNameAria: 'Tên dự án',
      start: 'Bắt đầu',
      stop: 'Dừng',
      code: 'Mã lệnh',
      codeAria: 'Mở hoặc đóng mã lệnh Blockly',
      codeTitle: 'Lập trình khối Blockly cho từng chip hỗ trợ',
      find: 'Tìm',
      findAria: 'Tìm linh kiện nhanh',
      findTitle: 'Tìm linh kiện nhanh (Shift+Space)',
      gridModeAria: 'Kiểu lưới',
      gridDots: 'Điểm',
      gridLines: 'Vạch liền',
      gridDashed: 'Vạch đứt',
      gridHidden: 'Ẩn',
      snapToGrid: 'Bắt dính theo lưới',
      autoRoutePrefix: 'Đi dây:',
      autoRouteLabel: 'Tự động đi dây',
      on: 'BẬT',
      off: 'TẮT',
      autoRouteTitleOn: 'Tự động đi dây đang BẬT — nhấn để khóa hoàn toàn tọa độ dây khi kéo thả',
      autoRouteTitleOff: 'Tự động đi dây đang TẮT — mọi điểm uốn dây được giữ nguyên 100%',
      textTool: 'Ghi chữ',
      textToolLong: 'Ghi chữ lên mạch',
      textToolTitle: 'Nhấp vùng vẽ để ghi chữ',
      undo: 'Hoàn tác',
      undoTitle: 'Hoàn tác (Ctrl+Z)',
      redo: 'Làm lại',
      redoTitle: 'Làm lại (Ctrl+Y)',
      presets: 'Mạch mẫu',
      presetsAria: 'Chọn mạch mẫu',
      presetsHint: 'Nhấn để nạp sơ đồ',
      import: 'Nhập',
      importFull: 'Nhập JSON / PNG',
      importAria: 'Nhập JSON hoặc PNG',
      importTitle: 'Nhập file JSON hoặc ảnh PNG có mã QR',
      export: 'Xuất',
      exportFull: 'Xuất mạch & BOM',
      exportAria: 'Xuất mạch và danh sách linh kiện',
      exportTitle: 'Xuất mạch (JSON/SVG/PNG) & danh sách linh kiện (BOM CSV/MD)',
      clearAll: 'Xóa tất cả',
      clearAllFull: 'Xóa toàn bộ mạch',
      lightTheme: 'Giao diện sáng',
      darkTheme: 'Giao diện tối',
      hidePanel: 'Ẩn bảng',
      showPanel: 'Hiện bảng',
      hidePanelTitle: 'Ẩn bảng bên phải để mở rộng vùng mạch',
      showPanelTitle: 'Hiện bảng linh kiện & thuộc tính',
      moreMenuAria: 'Mở menu công cụ',
      moreMenuTitle: 'Công cụ, lưới, ghi chữ, mạch mẫu, xuất nhập',
      language: 'Ngôn ngữ',
      confirmClearTitle: 'Xóa toàn bộ mạch?',
      confirmClearDesc: 'Thao tác này sẽ xóa tất cả linh kiện và dây nối trên vùng vẽ. Bạn vẫn có thể nhấn Hoàn tác nếu cần.',
      cancel: 'Hủy',
      confirmClearBtn: 'Xóa hết',
      toastCleared: 'Đã xóa toàn bộ linh kiện và dây nối.',
      toastInvalidPng: 'Ảnh PNG này không chứa dữ liệu mạch hoặc mã QR DIENTUVN hợp lệ.',
      toastInvalidJson: 'File JSON không hợp lệ hoặc sai cấu trúc mạch.',
      toastReadError: 'Không thể đọc file đã chọn.',
      toastOpenedPreset: (name) => `Đã tải mẫu "${name}".`,
      toastOpenedJson: (name) => `Đã mở mạch "${name}".`,
      toastRestoredQr: (name) => `Đã khôi phục mạch "${name}" từ mã QR trong ảnh PNG!`,
      toastRestoredPng: (name) => `Đã mở mạch "${name}" từ dữ liệu ảnh PNG!`,
    },
    rightPanel: {
      tabComponents: 'Linh kiện',
      tabProperties: 'Thuộc tính',
      mobilePaletteTitle: 'Danh mục linh kiện',
      mobileInspectorTitle: 'Thuộc tính đang chọn',
      collapsePanel: 'Thu gọn',
      expandPanel: 'Mở bảng',
      closePanel: 'Đóng bảng',
      filterPlaceholder: 'Lọc nhanh linh kiện (esp32, oled, relay...)',
      filterAria: 'Lọc linh kiện trong bảng',
      clearFilter: 'Xóa',
      foundCount: (count) => `Tìm thấy ${count} linh kiện`,
      firstSixtyNote: ' (hiển thị 60 kết quả đầu)',
      noMatch: 'Không tìm thấy linh kiện phù hợp.',
      addAria: (name) => `Thêm ${name}`,
      localLibrary: 'Thư viện cục bộ',
      saveProject: 'Lưu dự án',
      saveProjectTitle: 'Lưu toàn bộ mạch hiện tại vào thư viện cục bộ để kéo lại như một nhóm',
      importGroupTitle: 'Nhập nhóm linh kiện từ tệp JSON',
      pinMode: 'Chế độ chân',
      pinCountBadge: (n) => `${n} chân`,
      compactMode: (n) => `Rút gọn (${n})`,
      fullMode: (n) => `Đủ chân (${n})`,
      rolePower: 'Nguồn',
      roleGnd: 'GND',
      roleSignal: 'Tín hiệu',
      roleNc: 'NC',
      headerPinCount: 'Số chân header / jack',
      terminalPoleCount: 'Số cực domino',
      customRange: (min, max) => `Tùy chỉnh (${min}–${max}):`,
      connectorGender: 'Kiểu đầu nối',
      male: 'Đầu đực (Male)',
      female: 'Đầu cái (Female)',
    },
    quickFinder: {
      dialogAria: 'Tìm linh kiện nhanh',
      placeholder: 'Tìm linh kiện nhanh... (vd: bien ap, cb, relay, lcd)',
      inputAria: 'Từ khóa tìm linh kiện',
      closeAria: 'Đóng hộp tìm kiếm',
      empty: (q) => `Không tìm thấy linh kiện phù hợp với “${q}”.`,
      footerHint: '↑ ↓ để chọn · Enter để đặt linh kiện · Esc để đóng',
    },
    exportModal: {
      dialogAria: 'Xem trước khi xuất và in sơ đồ mạch',
      title: 'Xem trước khi xuất / In sơ đồ',
      closeAria: 'Đóng hộp xuất',
      tabPreview: 'Ảnh & In',
      tabBom: 'Danh sách LK (BOM)',
      themeLight: 'Sáng',
      themeDark: 'Tối',
      themeTransparent: 'Trong suốt',
      titleBlockSection: 'Thông tin khung bản vẽ',
      collapse: 'Thu gọn',
      edit: 'Chỉnh sửa',
      orgLabel: 'Đơn vị / Thương hiệu',
      subtitleLabel: 'Dòng phụ dưới thương hiệu',
      subtitlePlaceholder: 'Ví dụ: BẢN VẼ ĐIỆN & THỦY LỰC',
      drawingTitleLabel: 'Tên bản vẽ / Dự án',
      drawingCodeLabel: 'Mã bản vẽ',
      revisionLabel: 'Phiên bản',
      dateLabel: 'Ngày lập',
      authorLabel: 'Tác giả ứng dụng',
      designerLabel: 'Người thiết kế',
      designerPlaceholder: 'Nhập tên của bạn...',
      notesLabel: 'Ghi chú kỹ thuật',
      notesPlaceholder: 'Ghi chú thi công, bảo vệ, áp suất...',
      showFrame: 'Khung bản vẽ kỹ thuật',
      showOnCanvas: 'Hiện viền tham khảo trên canvas',
      includeQr: 'Kèm mã QR khôi phục mạch',
    },
  },
  en: {
    topBar: {
      projectNameAria: 'Project name',
      start: 'Start',
      stop: 'Stop',
      code: 'Code',
      codeAria: 'Open or close Blockly code drawer',
      codeTitle: 'Blockly visual programming for supported chips',
      find: 'Find',
      findAria: 'Quick find component',
      findTitle: 'Quick find component (Shift+Space)',
      gridModeAria: 'Grid style',
      gridDots: 'Dots',
      gridLines: 'Lines',
      gridDashed: 'Dashed',
      gridHidden: 'Hidden',
      snapToGrid: 'Snap to grid',
      autoRoutePrefix: 'Route:',
      autoRouteLabel: 'Auto-routing',
      on: 'ON',
      off: 'OFF',
      autoRouteTitleOn: 'Auto-routing is ON — click to lock all wire waypoints while dragging',
      autoRouteTitleOff: 'Auto-routing is OFF — all manual wire bends remain locked 100%',
      textTool: 'Text',
      textToolLong: 'Add text annotation',
      textToolTitle: 'Click canvas to place text',
      undo: 'Undo',
      undoTitle: 'Undo (Ctrl+Z)',
      redo: 'Redo',
      redoTitle: 'Redo (Ctrl+Y)',
      presets: 'Presets',
      presetsAria: 'Choose preset circuit',
      presetsHint: 'Click to load schematic',
      import: 'Import',
      importFull: 'Import JSON / PNG',
      importAria: 'Import JSON or PNG',
      importTitle: 'Import JSON file or PNG with embedded QR',
      export: 'Export',
      exportFull: 'Export & BOM',
      exportAria: 'Export schematic and BOM',
      exportTitle: 'Export schematic (JSON/SVG/PNG) & Bill of Materials (CSV/MD)',
      clearAll: 'Clear all',
      clearAllFull: 'Clear entire circuit',
      lightTheme: 'Light theme',
      darkTheme: 'Dark theme',
      hidePanel: 'Hide',
      showPanel: 'Panel',
      hidePanelTitle: 'Collapse right panel to expand canvas',
      showPanelTitle: 'Show components & properties panel',
      moreMenuAria: 'Open tools menu',
      moreMenuTitle: 'Tools, grid, text, presets, import/export',
      language: 'Language',
      confirmClearTitle: 'Clear entire circuit?',
      confirmClearDesc: 'This removes all components and wires from the canvas. You can still press Undo if needed.',
      cancel: 'Cancel',
      confirmClearBtn: 'Clear all',
      toastCleared: 'Cleared all components and wires.',
      toastInvalidPng: 'This PNG does not contain valid DIENTUVN circuit data or QR code.',
      toastInvalidJson: 'Invalid JSON file or malformed circuit structure.',
      toastReadError: 'Unable to read the selected file.',
      toastOpenedPreset: (name) => `Loaded preset "${name}".`,
      toastOpenedJson: (name) => `Opened project "${name}".`,
      toastRestoredQr: (name) => `Restored "${name}" from QR code inside PNG!`,
      toastRestoredPng: (name) => `Opened "${name}" from PNG metadata!`,
    },
    rightPanel: {
      tabComponents: 'Parts',
      tabProperties: 'Properties',
      mobilePaletteTitle: 'Component Library',
      mobileInspectorTitle: 'Selected Properties',
      collapsePanel: 'Collapse',
      expandPanel: 'Open panel',
      closePanel: 'Close panel',
      filterPlaceholder: 'Quick filter parts (esp32, oled, relay...)',
      filterAria: 'Filter components in palette',
      clearFilter: 'Clear',
      foundCount: (count) => `Found ${count} parts`,
      firstSixtyNote: ' (showing first 60)',
      noMatch: 'No matching components found.',
      addAria: (name) => `Add ${name}`,
      localLibrary: 'Local library',
      saveProject: 'Save project',
      saveProjectTitle: 'Save current circuit to local library as a reusable group',
      importGroupTitle: 'Import component group from JSON',
      pinMode: 'Pin mode',
      pinCountBadge: (n) => `${n} pins`,
      compactMode: (n) => `Compact (${n})`,
      fullMode: (n) => `Full (${n})`,
      rolePower: 'Power',
      roleGnd: 'GND',
      roleSignal: 'Signal',
      roleNc: 'NC',
      headerPinCount: 'Header / jack pin count',
      terminalPoleCount: 'Terminal block poles',
      customRange: (min, max) => `Custom (${min}–${max}):`,
      connectorGender: 'Connector gender',
      male: 'Male (Pins)',
      female: 'Female (Socket)',
    },
    quickFinder: {
      dialogAria: 'Quick find component',
      placeholder: 'Search parts... (e.g. resistor, relay, lcd, usb c)',
      inputAria: 'Component search query',
      closeAria: 'Close search modal',
      empty: (q) => `No components matched “${q}”.`,
      footerHint: '↑ ↓ to select · Enter to place part · Esc to close',
    },
    exportModal: {
      dialogAria: 'Export preview and print schematic',
      title: 'Export Preview / Print Schematic',
      closeAria: 'Close export dialog',
      tabPreview: 'Image & Print',
      tabBom: 'Parts List (BOM)',
      themeLight: 'Light',
      themeDark: 'Dark',
      themeTransparent: 'Transparent',
      titleBlockSection: 'Title Block Details',
      collapse: 'Collapse',
      edit: 'Edit',
      orgLabel: 'Organization / Brand',
      subtitleLabel: 'Brand subtitle',
      subtitlePlaceholder: 'e.g. ELECTRICAL & HYDRAULIC DRAWING',
      drawingTitleLabel: 'Drawing / Project title',
      drawingCodeLabel: 'Drawing code',
      revisionLabel: 'Revision',
      dateLabel: 'Date',
      authorLabel: 'App author',
      designerLabel: 'Designer',
      designerPlaceholder: 'Enter your name...',
      notesLabel: 'Technical notes',
      notesPlaceholder: 'Wiring, protection, pressure notes...',
      showFrame: 'Engineering title block frame',
      showOnCanvas: 'Show reference frame on canvas',
      includeQr: 'Embed restore QR code',
    },
  },
};

export const CATEGORY_TITLES_EN: Record<PaletteCategory, string> = {
  basic: '1. Basic Components',
  input: '2. Inputs & Sensors',
  output: '3. Outputs & Displays',
  power: '4. DC Power Sources',
  breadboards: '5. Breadboards',
  mcu: '6. MCUs & Instruments',
  instruments: '6. Instruments',
  semi: '7. Semiconductors & ICs',
  logic: '8. Logic Gates & Counters',
  ac_power: '9. Industrial AC & Wireless',
  ac_loads: '9. AC Loads',
  wireless: '9. Wireless',
  hydraulics: '10. Hydraulics & Irrigation',
  connectors: '11. Connectors & AC Outlets',
  tools: 'Tools',
};

/** Tên ngắn tiếng Anh cho bảng linh kiện (fallback về def.shortName nếu chưa có) */
export const COMPONENT_SHORT_NAMES_EN: Partial<Record<ComponentType, string>> = {
  battery_9v: '9V Battery',
  battery_aa: 'AA Battery',
  battery_1v5: '1.5V Cell',
  battery_coin_3v: 'CR2032 3V',
  solar_cell: 'Solar Cell',
  power_supply: 'DC Supply',
  resistor: 'Resistor',
  capacitor: 'Cap (Pol)',
  capacitor_nonpol: 'Cap (Non-Pol)',
  inductor: 'Inductor',
  diode: 'Diode',
  diode_zener: 'Zener Diode',
  diode_schottky: 'Schottky',
  bridge_rectifier: 'Bridge Rect.',
  led: 'LED',
  led_rgb: 'RGB LED',
  led_7seg: '7-Segment',
  led_matrix_custom: 'LED Matrix',
  lcd_16x2: 'LCD 16x2',
  oled_ssd1306: 'OLED I2C',
  light_bulb: 'Light Bulb',
  neopixel: 'NeoPixel',
  neopixel_ring_12: 'Neo Ring 12',
  neopixel_strip_8: 'Neo Strip 8',
  switch: 'Switch',
  push_button: 'Push Button',
  slideswitch: 'Slide Switch',
  dip_switch_4: 'DIP-4 Switch',
  potentiometer: 'Potentiometer',
  ldr: 'LDR Sensor',
  ntc: 'NTC Therm.',
  photodiode: 'Photodiode',
  flex_sensor: 'Flex Sensor',
  force_sensor: 'Force FSR',
  pir_sensor: 'PIR Motion',
  soil_moisture_sensor: 'Soil Moist.',
  tilt_sensor: 'Tilt Switch',
  tmp36: 'TMP36 Temp',
  dht22: 'DHT11/DHT22',
  ultrasonic: 'Ultrasonic',
  limit_switch: 'Limit Switch',
  microphone: 'Microphone',
  sd_card: 'microSD',
  npn: 'NPN BJT',
  pnp: 'PNP BJT',
  mosfet_n: 'N-MOSFET',
  mosfet_p: 'P-MOSFET',
  optocoupler: 'Opto PC817',
  scr: 'SCR',
  triac: 'TRIAC',
  reg_78xx: 'LM78xx Reg',
  reg_3v3: 'LD1117 3.3V',
  ic_555: 'NE555 Timer',
  opamp_lm358: 'LM358 OpAmp',
  comparator_lm393: 'LM393 Comp',
  ic_74hc595: '74HC595 Shift',
  ic_cd4017: 'CD4017 Count',
  ic_cd4511: 'CD4511 BCD',
  driver_l298n: 'L298N Driver',
  mcu: 'MCU Mini',
  arduino_uno: 'Arduino Uno',
  esp32: 'ESP32 Wi-Fi',
  plc_unit: 'PLC Unit',
  multimeter: 'Multimeter',
  oscilloscope: 'Oscilloscope',
  breadboard: 'Breadboard',
  breadboard_large: 'Large Board',
  wire_junction: 'Junction',
  logic_and: 'AND Gate',
  logic_or: 'OR Gate',
  logic_not: 'NOT Gate',
  logic_nand: 'NAND Gate',
  logic_nor: 'NOR Gate',
  logic_xor: 'XOR Gate',
  ac_source_1p: 'AC 1P 220V',
  ac_source_3p: 'AC 3P 380V',
  cb_1p: 'MCB 1P',
  cb_3p: 'MCB 3P',
  fuse: 'Fuse',
  rccb: 'RCCB',
  overload_relay: 'Overload',
  relay: 'Relay',
  contactor: 'Contactor',
  ssr: 'SSR Relay',
  timer_relay: 'Timer Relay',
  transformer: 'Transformer',
  ac_capacitor: 'AC Cap',
  ac_lamp: 'AC Lamp',
  motor_dc: 'DC Motor',
  motor_1p: 'Motor 1P',
  motor_3p: 'Motor 3P',
  buzzer: 'Buzzer',
  speaker: 'Speaker',
  servo: 'Servo SG90',
  rf_tx: 'RF/IR TX',
  rf_rx: 'RF/IR RX',
  crystal: 'Crystal',
  varistor_mov: 'MOV Varistor',
  estop_button: 'E-Stop',
  pilot_lamp: 'Pilot Lamp',
  vfd_drive: 'VFD Drive',
  ground_pe: 'Earth PE',
  water_tank: 'Water Tank',
  underground_tank: 'Cistern',
  solenoid_valve: 'Solenoid',
  sprinkler_valve: 'Sprinkler',
  float_switch: 'Float Switch',
  submersible_pump_dc: 'DC Pump',
  jack_audio_35: '3.5mm Jack',
  jack_dc_barrel: 'DC Barrel',
  usb_20: 'USB 2.0',
  usb_30: 'USB 3.0',
  usb_mini: 'Mini-USB',
  usb_micro: 'Micro-USB',
  usb_type_c: 'USB Type-C',
  lightning_port: 'Lightning',
  pin_header: 'Header 2–24P',
  terminal_block: 'Terminal 2–12P',
  rj11_jack: 'RJ11 Jack',
  rj45_jack: 'RJ45 LAN',
  ac_plug_1p: 'AC Plug 1P',
  ac_socket_1p: 'AC Socket 1P',
  ac_plug_3p: 'AC Plug 3P',
  ac_socket_3p: 'AC Socket 3P',
};

export function getCategoryTitle(
  id: PaletteCategory,
  fallbackVi: string,
  lang: AppLanguage
): string {
  return lang === 'en' ? CATEGORY_TITLES_EN[id] ?? fallbackVi : fallbackVi;
}

export function getComponentShortName(
  type: ComponentType,
  fallbackVi: string,
  lang: AppLanguage
): string {
  return lang === 'en' ? COMPONENT_SHORT_NAMES_EN[type] ?? fallbackVi : fallbackVi;
}

export function getUiText(lang: AppLanguage): UiDictionary {
  return UI_TEXT[lang] ?? UI_TEXT.vi;
}

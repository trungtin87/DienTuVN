import { create } from 'zustand';
import {
  compileBlocklyWorkspace,
  DEFAULT_BLINK_BLOCKLY_STATE,
  McuBlocklyRunner,
} from '../engine/blocklyRuntime';
import { COMPONENT_DEFS } from '../engine/componentMeta';
import { CIRCUIT_PRESETS, DEFAULT_PROJECT } from '../engine/presets';
import {
  AMBIENT_TEMP_C,
  getComponentThermalParams,
  stepTemperatureC,
} from '../engine/physics';
import { solveCircuit } from '../engine/solver';
import {
  computePipeRatedPressureBar,
  isFluidPin,
  isTankComponent,
  PIPE_MATERIAL_SPECS,
} from '../engine/hydraulics';
import {
  DEFAULT_PLC_START_STOP_STATE,
  generatePlcStructuredText,
} from '../engine/plcBlockly';
import {
  getWirePolylinePoints,
  projectPointToPolyline,
  splitPolylineWaypoints,
} from '../utils/wireGeometry';
import {
  ensureComponentDesignators,
  generateNextDesignator,
} from '../utils/designator';
import type {
  CircuitComponent,
  CircuitComponentProperties,
  CircuitProject,
  ComponentType,
  CanvasText,
  DrawingTitleBlock,
  McuRuntimeState,
  PipeMaterial,
  SavedComponentGroup,
  SimulationResult,
  Wire,
  WireEndpoint,
  WireGauge,
  WireJunction,
  WireWaypoint,
} from '../engine/types';
import {
  loadAutoRouteFromStorage,
  loadLanguageFromStorage,
  loadProjectFromStorage,
  loadSavedGroups,
  loadThemeFromStorage,
  parseGroupJson,
  saveAutoRouteToStorage,
  saveLanguageToStorage,
  saveProjectToStorage,
  saveSavedGroups,
  saveThemeToStorage,
  syncOutdatedPresetGroups,
} from '../utils/storage';
import type { AppLanguage } from '../i18n/translations';

export const GRID_SIZE = 20;
const MAX_HISTORY = 40;
const DEFAULT_TRANSIENT_DT = 0.05; // 50ms fixed simulation step

export function snapToGrid(value: number): number {
  return Math.round(value / GRID_SIZE) * GRID_SIZE;
}

interface Snapshot {
  components: CircuitComponent[];
  wires: Wire[];
  junctions: WireJunction[];
}

export type Selection =
  | { kind: 'component'; id: string }
  | { kind: 'wire'; id: string }
  | null;

// Module-level mutable transient runtime kept outside Redux/Zustand snapshots for smooth ticking
let capacitorVoltages: Record<string, number> = {};
let mcuRunners: Record<string, McuBlocklyRunner> = {};
let componentHeat: Record<string, number> = {};
let wireHeat: Record<string, number> = {};
let timerAccum: Record<string, number> = {};
let timerActiveIds: Record<string, boolean> = {};
let overloadHeat: Record<string, number> = {};
let componentTemps: Record<string, number> = {};
let wireTemps: Record<string, number> = {};
let tankLevels: Record<string, number> = {};
let floatSwitchStates: Record<string, boolean> = {};
let simTimeSec = 0;

export function isProgrammableChip(component: CircuitComponent): boolean {
  return component.type === 'mcu' || component.type === 'arduino_uno';
}

function getOscPhaseHighSnapshot(components: CircuitComponent[]): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const c of components) {
    if (c.type === 'ic_555') {
      const freq = Math.max(0.2, Math.min(20, c.properties.oscFreqHz ?? 1));
      const period = 1 / freq;
      out[c.id] = (simTimeSec % period) < period * 0.5;
    }
  }
  return out;
}

function getMcuStatesSnapshot(): Record<string, McuRuntimeState> {
  const out: Record<string, McuRuntimeState> = {};
  for (const [id, runner] of Object.entries(mcuRunners)) {
    out[id] = {
      digitalOut: { ...runner.state.digitalOut },
      lcdLines: [runner.state.lcdLines[0], runner.state.lcdLines[1]],
    };
  }
  return out;
}

function resetTransientRuntime(
  components: CircuitComponent[],
  blocklyState: Record<string, unknown> | null,
  blocklyStates: Record<string, Record<string, unknown>> = {}
) {
  capacitorVoltages = {};
  mcuRunners = {};
  componentHeat = {};
  wireHeat = {};
  timerAccum = {};
  timerActiveIds = {};
  overloadHeat = {};
  componentTemps = {};
  wireTemps = {};
  tankLevels = {};
  floatSwitchStates = {};
  simTimeSec = 0;
  for (const c of components) {
    if (c.type === 'capacitor') {
      capacitorVoltages[c.id] = 0;
    } else if (isProgrammableChip(c)) {
      const state = blocklyStates[c.id] ?? blocklyState ?? DEFAULT_BLINK_BLOCKLY_STATE;
      mcuRunners[c.id] = new McuBlocklyRunner(compileBlocklyWorkspace(state));
    }
  }
}

function syncMcuRunnersProgram(
  components: CircuitComponent[],
  blocklyState: Record<string, unknown> | null,
  blocklyStates: Record<string, Record<string, unknown>> = {}
) {
  const existingIds = new Set<string>();
  for (const c of components) {
    if (isProgrammableChip(c)) {
      existingIds.add(c.id);
      const state = blocklyStates[c.id] ?? blocklyState ?? DEFAULT_BLINK_BLOCKLY_STATE;
      const compiled = compileBlocklyWorkspace(state);
      if (mcuRunners[c.id]) {
        mcuRunners[c.id].setProgram(compiled);
      } else {
        mcuRunners[c.id] = new McuBlocklyRunner(compiled);
      }
    }
  }
  for (const id of Object.keys(mcuRunners)) {
    if (!existingIds.has(id)) delete mcuRunners[id];
  }
}

interface CircuitState {
  projectName: string;
  components: CircuitComponent[];
  wires: Wire[];
  junctions: WireJunction[];
  canvasTexts: CanvasText[];
  blocklyState: Record<string, unknown> | null;
  blocklyStates: Record<string, Record<string, unknown>>;
  arduinoCodeByMcu: Record<string, string>;
  plcBlocklyState: Record<string, unknown> | null;
  plcStCode: string;
  titleBlock: DrawingTitleBlock;
  activeMcuId: string | null;
  codeDrawerOpen: boolean;
  codeDrawerTab: 'blocks' | 'code' | 'plc';
  gridMode: 'dots' | 'lines' | 'dashed' | 'hidden';
  snapToGridEnabled: boolean;
  autoRouteEnabled: boolean;
  textPlacementMode: boolean;
  selection: Selection;
  selectionSource: 'canvas' | 'palette';
  selectedComponentIds: string[];
  savedGroups: SavedComponentGroup[];
  pendingWireFrom: WireEndpoint | null;
  pendingWaypoints: WireWaypoint[];
  activeWireColor: string;
  isSimulating: boolean;
  buzzerMuted: boolean;
  simulationResult: SimulationResult | null;
  mcuPinSnapshot: Record<string, McuRuntimeState>;
  history: Snapshot[];
  future: Snapshot[];
  theme: 'light' | 'dark';
  language: AppLanguage;
  showPinLabels: boolean;
  showThermalOverlay: boolean;
  toastMessage: { text: string; tone: 'info' | 'success' | 'error' } | null;

  // Actions
  setProjectName: (name: string) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setLanguage: (language: AppLanguage) => void;
  toggleLanguage: () => void;
  toggleShowPinLabels: () => void;
  toggleThermalOverlay: () => void;
  toggleBuzzerMute: () => void;
  setCodeDrawerOpen: (open: boolean) => void;
  toggleCodeDrawer: () => void;
  setCodeDrawerTab: (tab: 'blocks' | 'code' | 'plc') => void;
  openPlcDrawer: () => void;
  setBlocklyState: (state: Record<string, unknown> | null) => void;
  setBlocklyStateForMcu: (mcuId: string, state: Record<string, unknown> | null) => void;
  setArduinoCodeForMcu: (mcuId: string, code: string) => void;
  setPlcBlocklyState: (state: Record<string, unknown> | null) => void;
  setPlcStCode: (code: string) => void;
  updateTitleBlock: (patch: Partial<DrawingTitleBlock>) => void;
  setActiveMcuId: (mcuId: string | null) => void;
  setGridMode: (mode: 'dots' | 'lines' | 'dashed' | 'hidden') => void;
  setSnapToGridEnabled: (enabled: boolean) => void;
  setAutoRouteEnabled: (enabled: boolean) => void;
  setTextPlacementMode: (enabled: boolean) => void;
  addCanvasText: (text: Omit<CanvasText, 'id'>) => void;
  updateCanvasText: (id: string, patch: Partial<Omit<CanvasText, 'id'>>) => void;
  deleteCanvasText: (id: string) => void;
  setActiveWireColor: (color: string) => void;
  setSelection: (selection: Selection, source?: 'canvas' | 'palette') => void;
  toggleSelectComponent: (id: string) => void;
  setSelectedComponentIds: (ids: string[]) => void;
  clearMultiSelection: () => void;
  setPendingWireFrom: (endpoint: WireEndpoint | null) => void;
  addPendingWaypoint: (pt: WireWaypoint) => void;
  popPendingWaypoint: () => void;
  showToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
  clearToast: () => void;

  // History helpers
  commitHistory: () => void;
  undo: () => void;
  redo: () => void;

  // Component manipulation
  addComponent: (type: ComponentType, x: number, y: number) => string;
  moveComponent: (id: string, x: number, y: number, snap?: boolean) => void;
  moveGroup: (groupId: string, dx: number, dy: number, snap?: boolean) => void;
  setComponentScale: (id: string, scale: number, recordHistory?: boolean) => void;
  rotateComponent: (id: string) => void;
  duplicateComponent: (id: string) => void;
  updateComponentProperties: (
    id: string,
    patch: Partial<CircuitComponentProperties>,
    recordHistory?: boolean
  ) => void;
  toggleSwitch: (id: string) => void;
  deleteSelected: () => void;
  deleteComponent: (id: string) => void;

  // Grouping & reusable library
  groupSelectedComponents: (name?: string) => string | null;
  ungroupComponents: (groupId: string) => void;
  scaleGroup: (groupId: string, nextScale: number, recordHistory?: boolean) => void;
  saveGroupTemplate: (groupId: string, name?: string) => void;
  saveProjectToLibrary: (name?: string) => void;
  insertGroupTemplate: (templateId: string, x: number, y: number) => void;
  deleteGroupTemplate: (templateId: string) => void;
  importGroupTemplate: (rawJson: string) => boolean;

  // Wire & repair manipulation
  addWire: (from: WireEndpoint, to: WireEndpoint, waypoints?: WireWaypoint[]) => boolean;
  insertJunctionOnWire: (wireId: string, x: number, y: number, startWiring?: boolean) => string | null;
  connectWireToWirePoint: (
    from: WireEndpoint,
    targetWireId: string,
    x: number,
    y: number,
    waypoints?: WireWaypoint[]
  ) => boolean;
  updateWireColor: (id: string, color: string) => void;
  updateWireGauge: (id: string, gaugeMm2: WireGauge) => void;
  updateWireLength: (id: string, lengthM: number | undefined) => void;
  updatePipeProps: (
    id: string,
    patch: {
      pipeDiameterMm?: number;
      pipeWallMm?: number;
      pipeMaterial?: PipeMaterial;
      pipeMaxPressureBar?: number;
      lengthM?: number;
    }
  ) => void;
  updateWireWaypoints: (id: string, waypoints: WireWaypoint[] | undefined, recordHistory?: boolean) => void;
  toggleJunction: (x: number, y: number, wireA: string, wireB: string) => void;
  replaceComponent: (id: string) => void;
  replaceFuse: (id: string) => void;
  resetOverloadRelay: (id: string) => void;
  testRccb: (id: string) => void;
  resetScrLatch: (id: string) => void;
  replaceWire: (id: string) => void;
  replaceAllBurnedWires: () => void;
  deleteWire: (id: string) => void;

  // Simulation
  startSimulation: () => void;
  stopSimulation: () => void;
  toggleSimulation: () => void;
  stepSimulation: (dt?: number) => void;

  // Project IO
  loadProject: (project: CircuitProject) => void;
  clearAll: () => void;
  getProjectSnapshot: () => CircuitProject;
}

function cloneSnapshot(
  components: CircuitComponent[],
  wires: Wire[],
  junctions: WireJunction[]
): Snapshot {
  return {
    components: components.map((c) => ({ ...c, properties: { ...c.properties } })),
    wires: wires.map((w) => ({
      ...w,
      from: { ...w.from },
      to: { ...w.to },
      ...(w.waypoints ? { waypoints: w.waypoints.map((pt) => ({ ...pt })) } : {}),
    })),
    junctions: junctions.map((j) => ({ ...j, wireIds: [...j.wireIds] })),
  };
}

function generateId(prefix: string, existingIds: Set<string>): string {
  let n = 1;
  while (existingIds.has(`${prefix}_${n}`)) {
    n++;
  }
  return `${prefix}_${n}`;
}

function computeInstantSim(
  isSimulating: boolean,
  components: CircuitComponent[],
  wires: Wire[],
  junctions: WireJunction[] = []
): SimulationResult | null {
  if (!isSimulating) return null;
  const result = solveCircuit(components, wires, {
    dt: 0,
    transient: { capacitorVoltages, mcuStates: getMcuStatesSnapshot() },
    junctions,
    timerActiveIds,
    oscPhaseHighIds: getOscPhaseHighSnapshot(components),
    tankLevels,
    floatSwitchStates,
  });
  capacitorVoltages = { ...result.nextCapacitorVoltages };
  if (result.nextTankLevels) tankLevels = { ...result.nextTankLevels };
  if (result.nextFloatSwitchStates) floatSwitchStates = { ...result.nextFloatSwitchStates };
  return result;
}

const rawInitialProject =
  typeof window !== 'undefined'
    ? loadProjectFromStorage() ?? DEFAULT_PROJECT
    : DEFAULT_PROJECT;

const initialProject: CircuitProject = {
  ...rawInitialProject,
  components: ensureComponentDesignators(rawInitialProject.components),
};

const rawSavedGroups: SavedComponentGroup[] =
  typeof window !== 'undefined' ? loadSavedGroups() : [];
const syncedGroupsResult = syncOutdatedPresetGroups(rawSavedGroups, CIRCUIT_PRESETS);
const initialSavedGroups: SavedComponentGroup[] = syncedGroupsResult.groups;
if (typeof window !== 'undefined' && syncedGroupsResult.changed) {
  saveSavedGroups(initialSavedGroups);
}

const initialAutoRoute: boolean =
  typeof window !== 'undefined' ? loadAutoRouteFromStorage() : true;

const initialTheme: 'light' | 'dark' =
  typeof window !== 'undefined' ? loadThemeFromStorage() : 'light';

const initialLanguage: AppLanguage =
  typeof window !== 'undefined' ? loadLanguageFromStorage() : 'vi';

const DEFAULT_TITLE_BLOCK: DrawingTitleBlock = {
  organization: 'DIENTUVN',
  subtitle: 'BẢN VẼ ĐIỆN & THỦY LỰC',
  drawingTitle: '',
  drawingCode: 'DVN-001',
  revision: '1.0',
  author: 'Bùi Trung Tín (f5tc5t87)',
  designer: '',
  date: new Date().toISOString().slice(0, 10),
  notes: '',
  showFrame: true,
  showOnCanvas: false,
};

function persist(
  projectName: string,
  components: CircuitComponent[],
  wires: Wire[],
  blocklyState: Record<string, unknown> | null,
  junctions: WireJunction[] = [],
  blocklyStates?: Record<string, Record<string, unknown>>,
  canvasTexts?: CanvasText[],
  arduinoCodeByMcu?: Record<string, string>
) {
  if (typeof window !== 'undefined') {
    const live = useCircuitStore.getState();
    saveProjectToStorage({
      project_name: projectName,
      version: '1.0',
      components,
      wires,
      junctions,
      canvasTexts: canvasTexts ?? live.canvasTexts ?? [],
      blocklyState,
      blocklyStates: blocklyStates ?? live.blocklyStates ?? {},
      arduinoCodeByMcu: arduinoCodeByMcu ?? live.arduinoCodeByMcu ?? {},
      plcBlocklyState: live.plcBlocklyState ?? DEFAULT_PLC_START_STOP_STATE,
      plcStCode: live.plcStCode ?? '',
      titleBlock: live.titleBlock ?? DEFAULT_TITLE_BLOCK,
    });
  }
}

export const useCircuitStore = create<CircuitState>((set, get) => ({
  projectName: initialProject.project_name,
  components: initialProject.components,
  wires: initialProject.wires,
  junctions: initialProject.junctions ?? [],
  canvasTexts: initialProject.canvasTexts ?? [],
  blocklyState: initialProject.blocklyState ?? DEFAULT_BLINK_BLOCKLY_STATE,
  blocklyStates: initialProject.blocklyStates ?? {},
  arduinoCodeByMcu: initialProject.arduinoCodeByMcu ?? {},
  plcBlocklyState: initialProject.plcBlocklyState ?? DEFAULT_PLC_START_STOP_STATE,
  plcStCode:
    initialProject.plcStCode ??
    generatePlcStructuredText(initialProject.plcBlocklyState ?? DEFAULT_PLC_START_STOP_STATE),
  titleBlock: {
    ...DEFAULT_TITLE_BLOCK,
    ...(initialProject.titleBlock ?? {}),
  },
  activeMcuId: null,
  codeDrawerOpen: false,
  codeDrawerTab: 'blocks',
  gridMode: 'dots',
  snapToGridEnabled: true,
  autoRouteEnabled: initialAutoRoute,
  textPlacementMode: false,
  selection: null,
  selectionSource: 'canvas',
  selectedComponentIds: [],
  savedGroups: initialSavedGroups,
  pendingWireFrom: null,
  pendingWaypoints: [],
  activeWireColor: '#ef4444',
  isSimulating: false,
  buzzerMuted: false,
  simulationResult: null,
  mcuPinSnapshot: {},
  history: [],
  future: [],
  theme: initialTheme,
  language: initialLanguage,
  showPinLabels: true,
  showThermalOverlay: false,
  toastMessage: null,

  setProjectName: (name) => {
    const cleaned = name.trim() || 'mach_dien';
    set({ projectName: cleaned });
    const { components, wires, blocklyState, junctions } = get();
    persist(cleaned, components, wires, blocklyState, junctions);
  },

  setTheme: (theme) => {
    set({ theme });
    if (typeof window !== 'undefined') {
      saveThemeToStorage(theme);
    }
  },

  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark';
    get().setTheme(next);
  },

  setLanguage: (language) => {
    set({ language });
    if (typeof window !== 'undefined') {
      saveLanguageToStorage(language);
      document.documentElement.lang = language;
    }
  },

  toggleLanguage: () => {
    const next: AppLanguage = get().language === 'vi' ? 'en' : 'vi';
    get().setLanguage(next);
  },

  toggleShowPinLabels: () => set((s) => ({ showPinLabels: !s.showPinLabels })),
  toggleThermalOverlay: () => set((s) => ({ showThermalOverlay: !s.showThermalOverlay })),
  toggleBuzzerMute: () => set((s) => ({ buzzerMuted: !s.buzzerMuted })),

  setCodeDrawerOpen: (open) => set({ codeDrawerOpen: open }),
  toggleCodeDrawer: () => set((s) => ({ codeDrawerOpen: !s.codeDrawerOpen })),
  setCodeDrawerTab: (codeDrawerTab) => set({ codeDrawerTab }),
  openPlcDrawer: () => set({ codeDrawerOpen: true, codeDrawerTab: 'plc' }),

  setBlocklyState: (blocklyState) => {
    const { projectName, components, wires, isSimulating, junctions, activeMcuId, blocklyStates, canvasTexts } = get();
    const nextStates = activeMcuId ? { ...blocklyStates, [activeMcuId]: blocklyState ?? {} } : blocklyStates;
    set({ blocklyState, blocklyStates: nextStates });
    persist(projectName, components, wires, blocklyState, junctions, nextStates, canvasTexts);
    if (isSimulating) {
      syncMcuRunnersProgram(components, blocklyState, nextStates);
    }
  },

  setBlocklyStateForMcu: (mcuId, blocklyState) => {
    const { projectName, components, wires, isSimulating, junctions, blocklyStates, canvasTexts } = get();
    const nextStates = { ...blocklyStates, [mcuId]: blocklyState ?? {} };
    set({ blocklyStates: nextStates, activeMcuId: mcuId });
    persist(projectName, components, wires, blocklyState, junctions, nextStates, canvasTexts);
    if (isSimulating) syncMcuRunnersProgram(components, blocklyState, nextStates);
  },

  setArduinoCodeForMcu: (mcuId, code) => {
    const state = get();
    const next = { ...state.arduinoCodeByMcu, [mcuId]: code };
    set({ arduinoCodeByMcu: next });
    persist(state.projectName, state.components, state.wires, state.blocklyState, state.junctions, state.blocklyStates, state.canvasTexts, next);
  },

  setPlcBlocklyState: (plcBlocklyState) => {
    const state = get();
    const st = generatePlcStructuredText(plcBlocklyState);
    set({ plcBlocklyState, plcStCode: st });
    persist(state.projectName, state.components, state.wires, state.blocklyState, state.junctions);
  },

  setPlcStCode: (plcStCode) => {
    const state = get();
    set({ plcStCode });
    persist(state.projectName, state.components, state.wires, state.blocklyState, state.junctions);
  },

  updateTitleBlock: (patch) => {
    const state = get();
    const titleBlock: DrawingTitleBlock = {
      ...DEFAULT_TITLE_BLOCK,
      ...state.titleBlock,
      ...patch,
    };
    set({ titleBlock });
    persist(state.projectName, state.components, state.wires, state.blocklyState, state.junctions);
  },

  setActiveMcuId: (mcuId) => set({ activeMcuId: mcuId }),
  setGridMode: (gridMode) => set({ gridMode }),
  setSnapToGridEnabled: (snapToGridEnabled) => set({ snapToGridEnabled }),
  setAutoRouteEnabled: (autoRouteEnabled) => {
    set({ autoRouteEnabled });
    if (typeof window !== 'undefined') {
      saveAutoRouteToStorage(autoRouteEnabled);
    }
  },
  setTextPlacementMode: (textPlacementMode) =>
    set(
      textPlacementMode
        ? { textPlacementMode: true, pendingWireFrom: null, pendingWaypoints: [] }
        : { textPlacementMode: false }
    ),

  addCanvasText: (text) => {
    const state = get();
    state.commitHistory();
    const id = generateId('text', new Set(state.canvasTexts.map((t) => t.id)));
    const next = [...state.canvasTexts, { ...text, id }];
    set({ canvasTexts: next, textPlacementMode: false });
    persist(state.projectName, state.components, state.wires, state.blocklyState, state.junctions, state.blocklyStates, next);
  },

  updateCanvasText: (id, patch) => {
    const state = get();
    const next = state.canvasTexts.map((text) => (text.id === id ? { ...text, ...patch } : text));
    set({ canvasTexts: next });
    persist(state.projectName, state.components, state.wires, state.blocklyState, state.junctions, state.blocklyStates, next);
  },

  deleteCanvasText: (id) => {
    const state = get();
    state.commitHistory();
    const next = state.canvasTexts.filter((text) => text.id !== id);
    set({ canvasTexts: next });
    persist(state.projectName, state.components, state.wires, state.blocklyState, state.junctions, state.blocklyStates, next);
  },

  setActiveWireColor: (color) => set({ activeWireColor: color }),
  setSelection: (selection, source = 'canvas') =>
    set({
      selection,
      selectionSource: source,
      selectedComponentIds: selection?.kind === 'component' ? [selection.id] : [],
    }),
  toggleSelectComponent: (id) =>
    set((s) => {
      const exists = s.selectedComponentIds.includes(id);
      const nextIds = exists
        ? s.selectedComponentIds.filter((x) => x !== id)
        : [...s.selectedComponentIds, id];
      const nextSel: Selection =
        nextIds.length > 0 ? { kind: 'component', id: nextIds[nextIds.length - 1] } : null;
      return {
        selectedComponentIds: nextIds,
        selection: nextSel,
        selectionSource: 'canvas',
      };
    }),
  setSelectedComponentIds: (ids) =>
    set(() => {
      const unique = Array.from(new Set(ids));
      return {
        selectedComponentIds: unique,
        selection: unique.length > 0 ? { kind: 'component', id: unique[unique.length - 1] } : null,
        selectionSource: 'canvas',
      };
    }),
  clearMultiSelection: () => set({ selectedComponentIds: [], selection: null }),
  setPendingWireFrom: (endpoint) => set({ pendingWireFrom: endpoint, pendingWaypoints: [] }),
  addPendingWaypoint: (pt) =>
    set((s) => {
      const snapped = { x: snapToGrid(pt.x), y: snapToGrid(pt.y) };
      const last = s.pendingWaypoints[s.pendingWaypoints.length - 1];
      if (last && last.x === snapped.x && last.y === snapped.y) return {};
      return { pendingWaypoints: [...s.pendingWaypoints, snapped] };
    }),
  popPendingWaypoint: () =>
    set((s) => ({ pendingWaypoints: s.pendingWaypoints.slice(0, -1) })),
  showToast: (text, tone = 'info') => set({ toastMessage: { text, tone } }),
  clearToast: () => set({ toastMessage: null }),

  commitHistory: () => {
    const { components, wires, junctions, history } = get();
    const nextHistory = [...history, cloneSnapshot(components, wires, junctions)].slice(-MAX_HISTORY);
    set({ history: nextHistory, future: [] });
  },

  undo: () => {
    const { history, future, components, wires, junctions, isSimulating, projectName, blocklyState } = get();
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    const nextHistory = history.slice(0, -1);
    const nextFuture = [cloneSnapshot(components, wires, junctions), ...future].slice(0, MAX_HISTORY);
    set({
      components: prev.components,
      wires: prev.wires,
      junctions: prev.junctions,
      history: nextHistory,
      future: nextFuture,
      selection: null,
      pendingWireFrom: null,
      simulationResult: computeInstantSim(isSimulating, prev.components, prev.wires, prev.junctions),
    });
    persist(projectName, prev.components, prev.wires, blocklyState, prev.junctions);
  },

  redo: () => {
    const { history, future, components, wires, junctions, isSimulating, projectName, blocklyState } = get();
    if (future.length === 0) return;
    const next = future[0];
    const nextFuture = future.slice(1);
    const nextHistory = [...history, cloneSnapshot(components, wires, junctions)].slice(-MAX_HISTORY);
    set({
      components: next.components,
      wires: next.wires,
      junctions: next.junctions,
      history: nextHistory,
      future: nextFuture,
      selection: null,
      pendingWireFrom: null,
      simulationResult: computeInstantSim(isSimulating, next.components, next.wires, next.junctions),
    });
    persist(projectName, next.components, next.wires, blocklyState, next.junctions);
  },

  addComponent: (type, x, y) => {
    const state = get();
    state.commitHistory();
    const def = COMPONENT_DEFS[type];
    const ids = new Set(state.components.map((c) => c.id));
    const id = generateId(def.idPrefix, ids);
    const snapPoint = (value: number) => state.snapToGridEnabled ? snapToGrid(value) : value;
    let targetX = snapPoint(x);
    let targetY = snapPoint(y);
    for (let attempt = 0; attempt < 12; attempt++) {
      const collides = state.components.some(
        (c) => Math.abs(c.x - targetX) < 30 && Math.abs(c.y - targetY) < 30
      );
      if (!collides) break;
      targetX = snapToGrid(targetX + 80);
      if (attempt % 3 === 2) {
        targetX = snapToGrid(x);
        targetY = snapToGrid(targetY + 80);
      }
    }
    const newComp: CircuitComponent = {
      id,
      type,
      x: targetX,
      y: targetY,
      rotation: 0,
      properties: {
        ...def.defaultProperties,
        label: def.shortName,
        ...(type !== 'wire_junction'
          ? { designator: generateNextDesignator(type, state.components) }
          : {}),
      },
    };
    const components = [...state.components, newComp];
    if (state.isSimulating && (type === 'mcu' || type === 'arduino_uno')) {
      mcuRunners[id] = new McuBlocklyRunner(
        compileBlocklyWorkspace(state.blocklyStates[id] ?? state.blocklyState ?? DEFAULT_BLINK_BLOCKLY_STATE)
      );
    }
    set({
      components,
      selection: { kind: 'component', id },
      selectionSource: 'palette',
      selectedComponentIds: [id],
      pendingWireFrom: null,
      simulationResult: computeInstantSim(state.isSimulating, components, state.wires, state.junctions),
    });
    persist(state.projectName, components, state.wires, state.blocklyState, state.junctions);
    return id;
  },

  moveComponent: (id, x, y, snap = true) => {
    set((state) => {
      const nx = snap && state.snapToGridEnabled ? snapToGrid(x) : x;
      const ny = snap && state.snapToGridEnabled ? snapToGrid(y) : y;
      const target = state.components.find((c) => c.id === id);
      if (target && target.x === nx && target.y === ny) return {};
      const components = state.components.map((c) =>
        c.id === id ? { ...c, x: nx, y: ny } : c
      );
      persist(state.projectName, components, state.wires, state.blocklyState, state.junctions);
      const hasSpatialCoupling =
        state.isSimulating &&
        components.some(
          (c) =>
            c.type === 'ldr' ||
            c.type === 'rf_tx' ||
            c.type === 'rf_rx'
        );
      return hasSpatialCoupling
        ? {
            components,
            simulationResult: computeInstantSim(true, components, state.wires, state.junctions),
          }
        : { components };
    });
  },

  moveGroup: (groupId, dx, dy, snap = false) => {
    set((state) => {
      const rdx = snap && state.snapToGridEnabled ? snapToGrid(dx) : dx;
      const rdy = snap && state.snapToGridEnabled ? snapToGrid(dy) : dy;
      if (rdx === 0 && rdy === 0) return {};
      const components = state.components.map((c) =>
        c.groupId === groupId ? { ...c, x: c.x + rdx, y: c.y + rdy } : c
      );
      persist(state.projectName, components, state.wires, state.blocklyState, state.junctions);
      const hasSpatialCoupling =
        state.isSimulating &&
        components.some((c) => c.type === 'ldr' || c.type === 'rf_tx' || c.type === 'rf_rx');
      return hasSpatialCoupling
        ? {
            components,
            simulationResult: computeInstantSim(true, components, state.wires, state.junctions),
          }
        : { components };
    });
  },

  setComponentScale: (id, scale, recordHistory = false) => {
    const clamped = Math.round(Math.min(1.8, Math.max(0.6, scale)) * 20) / 20;
    const state = get();
    if (recordHistory) state.commitHistory();
    const components = state.components.map((c) =>
      c.id === id ? { ...c, scale: clamped } : c
    );
    set({
      components,
      simulationResult: state.isSimulating
        ? computeInstantSim(true, components, state.wires, state.junctions)
        : state.simulationResult,
    });
    persist(state.projectName, components, state.wires, state.blocklyState, state.junctions);
  },

  rotateComponent: (id) => {
    const state = get();
    state.commitHistory();
    const components = state.components.map((c) =>
      c.id === id ? { ...c, rotation: (c.rotation + 90) % 360 } : c
    );
    set({
      components,
      simulationResult: state.isSimulating
        ? computeInstantSim(true, components, state.wires, state.junctions)
        : state.simulationResult,
    });
    persist(state.projectName, components, state.wires, state.blocklyState, state.junctions);
  },

  duplicateComponent: (id) => {
    const state = get();
    const target = state.components.find((c) => c.id === id);
    if (!target) return;
    state.commitHistory();
    const def = COMPONENT_DEFS[target.type];
    const ids = new Set(state.components.map((c) => c.id));
    const newId = generateId(def.idPrefix, ids);
    const copy: CircuitComponent = {
      ...target,
      id: newId,
      x: snapToGrid(target.x + 60),
      y: snapToGrid(target.y + 60),
      properties: {
        ...target.properties,
        ...(target.type !== 'wire_junction'
          ? { designator: generateNextDesignator(target.type, state.components) }
          : {}),
      },
    };
    const components = [...state.components, copy];
    set({
      components,
      selection: { kind: 'component', id: newId },
      simulationResult: computeInstantSim(state.isSimulating, components, state.wires, state.junctions),
    });
    persist(state.projectName, components, state.wires, state.blocklyState, state.junctions);
  },

  updateComponentProperties: (id, patch, recordHistory = true) => {
    const state = get();
    if (recordHistory) state.commitHistory();
    const components = state.components.map((c) =>
      c.id === id ? { ...c, properties: { ...c.properties, ...patch } } : c
    );
    if (patch.infiniteSource === true) {
      tankLevels[id] = 100;
    } else if (typeof patch.waterLevelPct === 'number') {
      tankLevels[id] = Math.max(0, Math.min(100, patch.waterLevelPct));
    }
    set({
      components,
      simulationResult: computeInstantSim(state.isSimulating, components, state.wires, state.junctions),
    });
    persist(state.projectName, components, state.wires, state.blocklyState, state.junctions);
  },

  toggleSwitch: (id) => {
    const state = get();
    const target = state.components.find((c) => c.id === id);
    if (!target) return;
    if (target.type === 'cb_1p' || target.type === 'cb_3p' || target.type === 'rccb') {
      if (target.properties.tripped) {
        state.updateComponentProperties(
          id,
          { tripped: false, closed: true, simulatedLeakageMa: 0 },
          false
        );
        state.showToast(`Đã gạt lại ${target.properties.label || id}.`, 'info');
      } else {
        state.updateComponentProperties(id, { closed: !target.properties.closed }, false);
      }
      return;
    }
    if (target.type === 'slideswitch') {
      const nextPos: 0 | 1 = (target.properties.switchPos ?? 0) === 0 ? 1 : 0;
      state.updateComponentProperties(id, { switchPos: nextPos }, false);
      return;
    }
    if (target.type === 'tilt_sensor') {
      const nextTilted = !target.properties.tilted;
      state.updateComponentProperties(id, { tilted: nextTilted, closed: !nextTilted }, false);
      return;
    }
    if (target.type === 'pir_sensor') {
      state.updateComponentProperties(id, { motionDetected: !target.properties.motionDetected }, false);
      return;
    }
    if (target.type === 'estop_button') {
      const nextLatched = !(target.properties.estopLatched || target.properties.closed === false);
      state.updateComponentProperties(id, { estopLatched: nextLatched, closed: !nextLatched }, false);
      return;
    }
    const nextClosed = !target.properties.closed;
    state.updateComponentProperties(id, { closed: nextClosed }, false);
    if (target.id === 'sw_nhac') {
      state.showToast(
        nextClosed
          ? 'Đã bật Nhạc: loa đang phát âm thanh test 523Hz (kiểm tra nút loa trên thanh công cụ).'
          : 'Đã tắt Nhạc (Loa ngắt nguồn).',
        'info'
      );
    } else if (target.id === 'sw_mic') {
      state.showToast(
        nextClosed
          ? 'Đã bật nguồn Micro: nhấn vào Micro để thu âm thật từ máy tính/điện thoại!'
          : 'Đã ngắt nguồn Micro (OUT = 0V).',
        'info'
      );
    } else if (target.id === 'sw_text') {
      if (nextClosed) {
        const sd = state.components.find((c) => c.type === 'sd_card');
        const oled = state.components.find((c) => c.type === 'oled_ssd1306');
        const items = sd?.properties.sdMediaItems ?? [];
        const textItem =
          items.find((it) => it.id === sd?.properties.sdSelectedId && it.kind === 'text') ??
          items.find((it) => it.kind === 'text');
        if (oled && textItem?.textContent) {
          const lines = textItem.textContent.split('\n').slice(0, 4).join('\n');
          state.updateComponentProperties(oled.id, { oledBitmap: undefined, displayText: lines }, false);
        }
        state.showToast('Đã bật OLED: chọn Thẻ microSD để cuộn dòng ▲/▼ hoặc xem ảnh 32×16!', 'info');
      } else {
        state.showToast('Đã tắt màn hình OLED SSD1306.', 'info');
      }
    }
  },

  deleteSelected: () => {
    const { selection, deleteComponent, deleteWire } = get();
    if (!selection) return;
    if (selection.kind === 'component') deleteComponent(selection.id);
    else deleteWire(selection.id);
  },

  deleteComponent: (id) => {
    const state = get();
    state.commitHistory();
    const components = state.components.filter((c) => c.id !== id);
    const wires = state.wires.filter(
      (w) => w.from.componentId !== id && w.to.componentId !== id
    );
    const removedWireIds = new Set(
      state.wires
        .filter((w) => w.from.componentId === id || w.to.componentId === id)
        .map((w) => w.id)
    );
    const junctions = state.junctions
      .map((j) => ({ ...j, wireIds: j.wireIds.filter((wid) => !removedWireIds.has(wid)) }))
      .filter((j) => j.wireIds.length >= 2);
    delete capacitorVoltages[id];
    delete mcuRunners[id];
    delete componentHeat[id];
    set({
      components,
      wires,
      junctions,
      selection: null,
      pendingWireFrom:
        state.pendingWireFrom?.componentId === id ? null : state.pendingWireFrom,
      simulationResult: computeInstantSim(state.isSimulating, components, wires, junctions),
    });
    persist(state.projectName, components, wires, state.blocklyState, junctions);
  },

  addWire: (from, to, waypoints) => {
    const state = get();
    if (from.componentId === to.componentId && from.pin === to.pin) {
      set({ pendingWireFrom: null, pendingWaypoints: [] });
      return false;
    }

    const duplicate = state.wires.some(
      (w) =>
        (w.from.componentId === from.componentId &&
          w.from.pin === from.pin &&
          w.to.componentId === to.componentId &&
          w.to.pin === to.pin) ||
        (w.from.componentId === to.componentId &&
          w.from.pin === to.pin &&
          w.to.componentId === from.componentId &&
          w.to.pin === from.pin)
    );
    if (duplicate) {
      set({ pendingWireFrom: null, pendingWaypoints: [] });
      state.showToast('Hai chân này đã được nối dây.', 'info');
      return false;
    }

    state.commitHistory();
    const wireIds = new Set(state.wires.map((w) => w.id));
    const id = generateId('wire', wireIds);
    const fromComp = state.components.find((c) => c.id === from.componentId);
    const toComp = state.components.find((c) => c.id === to.componentId);
    const isPipe = Boolean(
      (fromComp && isFluidPin(fromComp.type, from.pin)) ||
        (toComp && isFluidPin(toComp.type, to.pin))
    );

    const color = isPipe
      ? PIPE_MATERIAL_SPECS.pvc.color
      : from.pin === 'neg' ||
          to.pin === 'neg' ||
          from.pin === 'cathode' ||
          to.pin === 'cathode' ||
          from.pin === 'gnd' ||
          to.pin === 'gnd'
        ? '#334155'
        : state.activeWireColor;

    const cleanWaypoints = waypoints && waypoints.length > 0
      ? waypoints.map((pt) => ({ x: snapToGrid(pt.x), y: snapToGrid(pt.y) }))
      : undefined;

    const basePipeProps = isPipe
      ? {
          kind: 'pipe' as const,
          pipeDiameterMm: 25,
          pipeWallMm: 2.0,
          pipeMaterial: 'pvc' as const,
          pipeMaxPressureBar: computePipeRatedPressureBar(25, 2.0, 'pvc'),
        }
      : {};

    const newWire: Wire = cleanWaypoints
      ? { id, from, to, color, ...basePipeProps, waypoints: cleanWaypoints }
      : { id, from, to, color, ...basePipeProps };
    const wires = [...state.wires, newWire];
    set({
      wires,
      pendingWireFrom: null,
      pendingWaypoints: [],
      selection: { kind: 'wire', id },
      simulationResult: computeInstantSim(state.isSimulating, state.components, wires, state.junctions),
    });
    persist(state.projectName, state.components, wires, state.blocklyState, state.junctions);
    return true;
  },

  insertJunctionOnWire: (wireId, x, y, startWiring = false) => {
    const state = get();
    const targetWire = state.wires.find((w) => w.id === wireId);
    if (!targetWire) return null;

    const compsById: Record<string, CircuitComponent> = {};
    for (const c of state.components) compsById[c.id] = c;
    const poly = getWirePolylinePoints(targetWire, compsById);
    const proj = projectPointToPolyline({ x, y }, poly, GRID_SIZE / 2);
    const jx = proj ? proj.point.x : Math.round(x / (GRID_SIZE / 2)) * (GRID_SIZE / 2);
    const jy = proj ? proj.point.y : Math.round(y / (GRID_SIZE / 2)) * (GRID_SIZE / 2);

    // Nếu gần một nút nối có sẵn (<= 14px), tái sử dụng nút nối đó luôn
    const nearby = state.components.find(
      (c) => c.type === 'wire_junction' && Math.hypot(c.x - jx, c.y - jy) <= 14
    );
    if (nearby) {
      if (startWiring) {
        set({ pendingWireFrom: { componentId: nearby.id, pin: 'p' }, pendingWaypoints: [] });
      }
      return nearby.id;
    }

    state.commitHistory();
    const compIds = new Set(state.components.map((c) => c.id));
    const juncId = generateId('jnc', compIds);
    const newJunction: CircuitComponent = {
      id: juncId,
      type: 'wire_junction',
      x: jx,
      y: jy,
      rotation: 0,
      properties: { label: 'J' },
    };

    const split = proj
      ? splitPolylineWaypoints(poly, proj.segmentIndex, { x: jx, y: jy })
      : { before: [], after: [] };

    const wireIds = new Set(state.wires.map((w) => w.id));
    const w1Id = generateId('wire', wireIds);
    wireIds.add(w1Id);
    const w2Id = generateId('wire', wireIds);

    const w1: Wire = {
      id: w1Id,
      from: { ...targetWire.from },
      to: { componentId: juncId, pin: 'p' },
      color: targetWire.color,
      ...(targetWire.gaugeMm2 !== undefined ? { gaugeMm2: targetWire.gaugeMm2 } : {}),
      ...(targetWire.burned ? { burned: true, burnReason: targetWire.burnReason } : {}),
      ...(split.before.length > 0 ? { waypoints: split.before } : {}),
    };
    const w2: Wire = {
      id: w2Id,
      from: { componentId: juncId, pin: 'p' },
      to: { ...targetWire.to },
      color: targetWire.color,
      ...(targetWire.gaugeMm2 !== undefined ? { gaugeMm2: targetWire.gaugeMm2 } : {}),
      ...(targetWire.burned ? { burned: true, burnReason: targetWire.burnReason } : {}),
      ...(split.after.length > 0 ? { waypoints: split.after } : {}),
    };

    const nextComponents = [...state.components, newJunction];
    const nextWires = state.wires.flatMap((w) => (w.id === wireId ? [w1, w2] : [w]));
    const nextJunctions = state.junctions.map((j) => ({
      ...j,
      wireIds: j.wireIds.map((wid) => {
        if (wid !== wireId) return wid;
        const dStart = Math.hypot(j.x - (poly[0]?.x ?? jx), j.y - (poly[0]?.y ?? jy));
        const dSplit = Math.hypot(jx - (poly[0]?.x ?? jx), jy - (poly[0]?.y ?? jy));
        return dStart <= dSplit ? w1Id : w2Id;
      }),
    }));

    set({
      components: nextComponents,
      wires: nextWires,
      junctions: nextJunctions,
      selection: { kind: 'component', id: juncId },
      pendingWireFrom: startWiring ? { componentId: juncId, pin: 'p' } : state.pendingWireFrom,
      pendingWaypoints: startWiring ? [] : state.pendingWaypoints,
      simulationResult: computeInstantSim(state.isSimulating, nextComponents, nextWires, nextJunctions),
    });
    persist(state.projectName, nextComponents, nextWires, state.blocklyState, nextJunctions);
    return juncId;
  },

  connectWireToWirePoint: (from, targetWireId, x, y, waypoints) => {
    const state = get();
    const targetWire = state.wires.find((w) => w.id === targetWireId);
    if (!targetWire) return false;

    const juncId = state.insertJunctionOnWire(targetWireId, x, y, false);
    if (!juncId) return false;

    if (from.componentId === juncId && from.pin === 'p') {
      set({ pendingWireFrom: null, pendingWaypoints: [] });
      return false;
    }

    // Thêm dây mới từ điểm nguồn `from` tới nút nối `juncId:p`
    const fresh = get();
    const ok = fresh.addWire(from, { componentId: juncId, pin: 'p' }, waypoints);
    if (ok) {
      fresh.showToast('Đã nối dây vào điểm trên dây.', 'success');
    }
    return ok;
  },

  updateWireColor: (id, color) => {
    const state = get();
    state.commitHistory();
    const wires = state.wires.map((w) => (w.id === id ? { ...w, color } : w));
    set({ wires });
    persist(state.projectName, state.components, wires, state.blocklyState, state.junctions);
  },

  updateWireGauge: (id, gaugeMm2) => {
    const state = get();
    state.commitHistory();
    wireHeat[id] = 0;
    const wires = state.wires.map((w) =>
      w.id === id ? { ...w, gaugeMm2 } : w
    );
    set({
      wires,
      simulationResult: computeInstantSim(state.isSimulating, state.components, wires, state.junctions),
    });
    persist(state.projectName, state.components, wires, state.blocklyState, state.junctions);
  },

  updateWireLength: (id, lengthM) => {
    const state = get();
    state.commitHistory();
    const cleanLen =
      lengthM !== undefined && Number.isFinite(lengthM) && lengthM > 0
        ? Math.min(2000, Math.round(lengthM * 10) / 10)
        : undefined;
    const wires = state.wires.map((w) => {
      if (w.id !== id) return w;
      if (cleanLen === undefined) {
        const { lengthM: _removed, ...rest } = w;
        return rest;
      }
      return { ...w, lengthM: cleanLen };
    });
    set({
      wires,
      simulationResult: computeInstantSim(state.isSimulating, state.components, wires, state.junctions),
    });
    persist(state.projectName, state.components, wires, state.blocklyState, state.junctions);
  },

  updatePipeProps: (id, patch) => {
    const state = get();
    state.commitHistory();
    const wires = state.wires.map((w) => {
      if (w.id !== id) return w;
      const nextDia = patch.pipeDiameterMm ?? w.pipeDiameterMm ?? 25;
      const nextWall = patch.pipeWallMm ?? w.pipeWallMm ?? 2.0;
      const nextMat: PipeMaterial = patch.pipeMaterial ?? w.pipeMaterial ?? 'pvc';
      const autoMaxP = computePipeRatedPressureBar(nextDia, nextWall, nextMat);
      const hasLengthPatch = 'lengthM' in patch;
      const nextLength = hasLengthPatch
        ? patch.lengthM !== undefined && Number.isFinite(patch.lengthM) && patch.lengthM >= 0
          ? Math.min(2000, Math.round(patch.lengthM * 10) / 10)
          : undefined
        : w.lengthM;
      const nextWire: Wire = {
        ...w,
        kind: 'pipe' as const,
        pipeDiameterMm: nextDia,
        pipeWallMm: nextWall,
        pipeMaterial: nextMat,
        pipeMaxPressureBar: patch.pipeMaxPressureBar ?? autoMaxP,
        color: PIPE_MATERIAL_SPECS[nextMat]?.color ?? w.color,
      };
      if (nextLength === undefined) {
        delete nextWire.lengthM;
      } else {
        nextWire.lengthM = nextLength;
      }
      return nextWire;
    });
    set({
      wires,
      simulationResult: computeInstantSim(state.isSimulating, state.components, wires, state.junctions),
    });
    persist(state.projectName, state.components, wires, state.blocklyState, state.junctions);
  },

  updateWireWaypoints: (id, waypoints, recordHistory = true) => {
    const state = get();
    if (recordHistory) state.commitHistory();
    const wires = state.wires.map((w) => {
      if (w.id !== id) return w;
      if (!waypoints || waypoints.length === 0) {
        const { waypoints: _removed, ...rest } = w;
        return rest;
      }
      return {
        ...w,
        waypoints: waypoints.map((pt) => ({ x: Math.round(pt.x), y: Math.round(pt.y) })),
      };
    });
    set({ wires });
    persist(state.projectName, state.components, wires, state.blocklyState, state.junctions);
  },

  toggleJunction: (x, y, wireA, wireB) => {
    const state = get();
    state.commitHistory();
    const existingIdx = state.junctions.findIndex(
      (j) => Math.hypot(j.x - x, j.y - y) < 12
    );
    let junctions: WireJunction[];
    if (existingIdx >= 0) {
      junctions = state.junctions.filter((_, i) => i !== existingIdx);
      state.showToast('Đã bỏ chấm nối tại giao điểm (2 dây tách rời).', 'info');
    } else {
      const ids = new Set(state.junctions.map((j) => j.id));
      const id = generateId('junc', ids);
      junctions = [...state.junctions, { id, x: Math.round(x), y: Math.round(y), wireIds: [wireA, wireB] }];
      state.showToast('Đã thêm chấm nối điện giữa 2 dây giao nhau.', 'success');
    }
    set({
      junctions,
      simulationResult: computeInstantSim(state.isSimulating, state.components, state.wires, junctions),
    });
    persist(state.projectName, state.components, state.wires, state.blocklyState, junctions);
  },

  replaceComponent: (id) => {
    const state = get();
    state.commitHistory();
    componentHeat[id] = 0;
    overloadHeat[id] = 0;
    const components = state.components.map((c) => {
      if (c.id !== id) return c;
      const { burned: _b, burnReason: _r, ...restProps } = c.properties;
      return {
        ...c,
        properties: { ...restProps, burned: false, lockedRotor: false, blown: false, tripped: false },
      };
    });
    set({
      components,
      simulationResult: computeInstantSim(state.isSimulating, components, state.wires, state.junctions),
    });
    state.showToast('Đã thay linh kiện mới!', 'success');
    persist(state.projectName, components, state.wires, state.blocklyState, state.junctions);
  },

  replaceFuse: (id) => {
    const state = get();
    state.commitHistory();
    const components = state.components.map((c) =>
      c.id === id ? { ...c, properties: { ...c.properties, blown: false, burned: false } } : c
    );
    set({
      components,
      simulationResult: computeInstantSim(state.isSimulating, components, state.wires, state.junctions),
    });
    state.showToast('Đã thay cầu chì mới!', 'success');
    persist(state.projectName, components, state.wires, state.blocklyState, state.junctions);
  },

  resetOverloadRelay: (id) => {
    const state = get();
    overloadHeat[id] = 0;
    state.updateComponentProperties(id, { tripped: false }, false);
    state.showToast('Đã Reset rơ-le nhiệt (đóng lại tiếp điểm 95–96).', 'success');
  },

  testRccb: (id) => {
    const state = get();
    const target = state.components.find((c) => c.id === id);
    if (!target) return;
    state.updateComponentProperties(id, { closed: false, tripped: true }, false);
    state.showToast(`Test RCCB thành công: ${target.properties.label || id} đã nhảy cắt điện!`, 'info');
  },

  resetScrLatch: (id) => {
    const state = get();
    state.updateComponentProperties(id, { latched: false }, false);
    state.showToast('Đã ngắt chốt (Reset Latch) của SCR.', 'info');
  },

  groupSelectedComponents: (name) => {
    const state = get();
    const ids = state.selectedComponentIds;
    if (ids.length < 2) {
      state.showToast('Giữ Shift và chọn ít nhất 2 linh kiện để gom nhóm.', 'info');
      return null;
    }
    state.commitHistory();
    const groupId = `grp_${Date.now()}`;
    const groupName = (name ?? '').trim() || `Nhóm ${ids.length} linh kiện`;
    const idSet = new Set(ids);
    const components = state.components.map((c) =>
      idSet.has(c.id) ? { ...c, groupId, groupName } : c
    );
    set({
      components,
      selectedComponentIds: [ids[0]],
      selection: { kind: 'component', id: ids[0] },
    });
    persist(state.projectName, components, state.wires, state.blocklyState, state.junctions);
    state.showToast(`Đã gom nhóm "${groupName}"!`, 'success');
    return groupId;
  },

  ungroupComponents: (groupId) => {
    const state = get();
    state.commitHistory();
    const components = state.components.map((c) => {
      if (c.groupId !== groupId) return c;
      const { groupId: _g, groupName: _n, ...rest } = c;
      return rest;
    });
    set({ components });
    persist(state.projectName, components, state.wires, state.blocklyState, state.junctions);
    state.showToast('Đã rã nhóm linh kiện.', 'info');
  },

  scaleGroup: (groupId, nextScale, recordHistory = true) => {
    const state = get();
    const members = state.components.filter((c) => c.groupId === groupId);
    if (members.length === 0) return;

    const clampedTarget = Math.max(0.5, Math.min(2.0, Number.isFinite(nextScale) ? nextScale : 1));
    const currentAvgScale =
      members.reduce((sum, c) => sum + (c.scale ?? 1), 0) / members.length;
    const safeAvg = currentAvgScale > 0.05 ? currentAvgScale : 1;
    const ratio = clampedTarget / safeAvg;
    if (Math.abs(ratio - 1) < 0.005) return;

    if (recordHistory) state.commitHistory();

    const cx = members.reduce((sum, c) => sum + c.x, 0) / members.length;
    const cy = members.reduce((sum, c) => sum + c.y, 0) / members.length;
    const memberIds = new Set(members.map((c) => c.id));

    const components = state.components.map((c) => {
      if (c.groupId !== groupId) return c;
      const newScale = Math.round(Math.max(0.5, Math.min(2.0, (c.scale ?? 1) * ratio)) * 100) / 100;
      return {
        ...c,
        x: Math.round((cx + (c.x - cx) * ratio) * 10) / 10,
        y: Math.round((cy + (c.y - cy) * ratio) * 10) / 10,
        scale: newScale,
      };
    });

    const wires = state.wires.map((w) => {
      if (
        !w.waypoints ||
        w.waypoints.length === 0 ||
        !memberIds.has(w.from.componentId) ||
        !memberIds.has(w.to.componentId)
      ) {
        return w;
      }
      return {
        ...w,
        waypoints: w.waypoints.map((wp) => ({
          x: Math.round((cx + (wp.x - cx) * ratio) * 10) / 10,
          y: Math.round((cy + (wp.y - cy) * ratio) * 10) / 10,
        })),
      };
    });

    set({
      components,
      wires,
      simulationResult: computeInstantSim(state.isSimulating, components, wires, state.junctions),
    });
    persist(state.projectName, components, wires, state.blocklyState, state.junctions);
  },

  saveGroupTemplate: (groupId, name) => {
    const state = get();
    const members = state.components.filter((c) => c.groupId === groupId);
    if (members.length === 0) return;
    const memberIds = new Set(members.map((c) => c.id));
    const minX = Math.min(...members.map((c) => c.x));
    const minY = Math.min(...members.map((c) => c.y));
    const relComps = members.map((c) => ({
      ...c,
      x: c.x - minX,
      y: c.y - minY,
      properties: { ...c.properties },
    }));
    const relWires = state.wires
      .filter((w) => memberIds.has(w.from.componentId) && memberIds.has(w.to.componentId))
      .map((w) => ({
        ...w,
        from: { ...w.from },
        to: { ...w.to },
        ...(w.waypoints
          ? { waypoints: w.waypoints.map((pt) => ({ x: pt.x - minX, y: pt.y - minY })) }
          : {}),
      }));
    const tplName = (name ?? members[0].groupName ?? 'Nhóm đã lưu').trim();
    const tpl: SavedComponentGroup = {
      id: `tpl_${Date.now()}`,
      name: tplName,
      createdAt: Date.now(),
      components: relComps,
      wires: relWires,
    };
    const next = [tpl, ...state.savedGroups].slice(0, 30);
    set({ savedGroups: next });
    saveSavedGroups(next);
    state.showToast(`Đã lưu "${tplName}" vào thư viện nhóm!`, 'success');
  },

  saveProjectToLibrary: (name) => {
    const state = get();
    if (state.components.length === 0) {
      state.showToast('Chưa có linh kiện nào để lưu vào thư viện.', 'info');
      return;
    }
    const minX = Math.min(...state.components.map((c) => c.x));
    const minY = Math.min(...state.components.map((c) => c.y));
    const relComps = state.components.map((c) => {
      const { groupId: _g, groupName: _n, ...rest } = c;
      return {
        ...rest,
        x: c.x - minX,
        y: c.y - minY,
        properties: { ...c.properties },
      };
    });
    const relWires = state.wires.map((w) => ({
      ...w,
      from: { ...w.from },
      to: { ...w.to },
      ...(w.waypoints
        ? { waypoints: w.waypoints.map((pt) => ({ x: pt.x - minX, y: pt.y - minY })) }
        : {}),
    }));
    const tplName = (name ?? state.projectName ?? 'Dự án đã lưu').trim() || 'Dự án đã lưu';
    const tpl: SavedComponentGroup = {
      id: `tpl_${Date.now()}`,
      name: tplName,
      createdAt: Date.now(),
      components: relComps,
      wires: relWires,
    };
    const next = [tpl, ...state.savedGroups].slice(0, 30);
    set({ savedGroups: next });
    saveSavedGroups(next);
    state.showToast(`Đã lưu dự án "${tplName}" vào thư viện cục bộ!`, 'success');
  },

  insertGroupTemplate: (templateId, x, y) => {
    const state = get();
    const tpl = state.savedGroups.find((g) => g.id === templateId);
    if (!tpl) return;
    state.commitHistory();
    const compIds = new Set(state.components.map((c) => c.id));
    const wireIds = new Set(state.wires.map((w) => w.id));
    const idMap: Record<string, string> = {};
    const newGroupId = `grp_${Date.now()}`;
    const baseX = snapToGrid(x);
    const baseY = snapToGrid(y);

    const runningComps: CircuitComponent[] = [...state.components];
    const addedComps: CircuitComponent[] = tpl.components.map((c) => {
      const def = COMPONENT_DEFS[c.type];
      const newId = generateId(def?.idPrefix ?? 'c', compIds);
      compIds.add(newId);
      idMap[c.id] = newId;
      const nextComp: CircuitComponent = {
        ...c,
        id: newId,
        x: baseX + c.x,
        y: baseY + c.y,
        groupId: newGroupId,
        groupName: tpl.name,
        properties: {
          ...c.properties,
          ...(c.type !== 'wire_junction'
            ? { designator: generateNextDesignator(c.type, runningComps) }
            : {}),
        },
      };
      runningComps.push(nextComp);
      return nextComp;
    });

    const addedWires: Wire[] = tpl.wires
      .filter((w) => idMap[w.from.componentId] && idMap[w.to.componentId])
      .map((w) => {
        const newWid = generateId('wire', wireIds);
        wireIds.add(newWid);
        return {
          ...w,
          id: newWid,
          from: { componentId: idMap[w.from.componentId], pin: w.from.pin },
          to: { componentId: idMap[w.to.componentId], pin: w.to.pin },
          ...(w.waypoints
            ? { waypoints: w.waypoints.map((pt) => ({ x: baseX + pt.x, y: baseY + pt.y })) }
            : {}),
        };
      });

    const components = [...state.components, ...addedComps];
    const wires = [...state.wires, ...addedWires];
    set({
      components,
      wires,
      selectedComponentIds: addedComps.map((c) => c.id),
      selection: addedComps[0] ? { kind: 'component', id: addedComps[0].id } : null,
      selectionSource: 'palette',
      simulationResult: computeInstantSim(state.isSimulating, components, wires, state.junctions),
    });
    persist(state.projectName, components, wires, state.blocklyState, state.junctions);
    state.showToast(`Đã chèn nhóm "${tpl.name}"!`, 'success');
  },

  deleteGroupTemplate: (templateId) => {
    const state = get();
    const next = state.savedGroups.filter((g) => g.id !== templateId);
    set({ savedGroups: next });
    saveSavedGroups(next);
    state.showToast('Đã xóa nhóm khỏi thư viện.', 'info');
  },

  importGroupTemplate: (rawJson) => {
    const state = get();
    const parsed = parseGroupJson(rawJson);
    if (!parsed) {
      state.showToast('Tệp nhóm JSON không hợp lệ.', 'error');
      return false;
    }
    const tpl: SavedComponentGroup = { ...parsed, id: `tpl_${Date.now()}` };
    const next = [tpl, ...state.savedGroups].slice(0, 30);
    set({ savedGroups: next });
    saveSavedGroups(next);
    state.showToast(`Đã nhập nhóm "${tpl.name}" vào thư viện!`, 'success');
    return true;
  },

  replaceWire: (id) => {
    const state = get();
    state.commitHistory();
    wireHeat[id] = 0;
    const wires = state.wires.map((w) => {
      if (w.id !== id) return w;
      const { burned: _b, burnReason: _r, ...rest } = w;
      return { ...rest, burned: false };
    });
    set({
      wires,
      simulationResult: computeInstantSim(state.isSimulating, state.components, wires, state.junctions),
    });
    state.showToast('Đã thay dây dẫn mới!', 'success');
    persist(state.projectName, state.components, wires, state.blocklyState, state.junctions);
  },

  replaceAllBurnedWires: () => {
    const state = get();
    const hasBurned = state.wires.some((w) => w.burned);
    if (!hasBurned) return;
    state.commitHistory();
    wireHeat = {};
    const wires = state.wires.map((w) => {
      if (!w.burned) return w;
      const { burned: _b, burnReason: _r, ...rest } = w;
      return { ...rest, burned: false };
    });
    set({
      wires,
      simulationResult: computeInstantSim(state.isSimulating, state.components, wires, state.junctions),
    });
    state.showToast('Đã thay tất cả dây dẫn bị đứt!', 'success');
    persist(state.projectName, state.components, wires, state.blocklyState, state.junctions);
  },

  deleteWire: (id) => {
    const state = get();
    state.commitHistory();
    const wires = state.wires.filter((w) => w.id !== id);
    const junctions = state.junctions
      .map((j) => ({ ...j, wireIds: j.wireIds.filter((wid) => wid !== id) }))
      .filter((j) => j.wireIds.length >= 2);
    delete wireHeat[id];
    set({
      wires,
      junctions,
      selection: null,
      simulationResult: computeInstantSim(state.isSimulating, state.components, wires, junctions),
    });
    persist(state.projectName, state.components, wires, state.blocklyState, junctions);
  },

  startSimulation: () => {
    const { components, wires, junctions, blocklyState, blocklyStates } = get();
    resetTransientRuntime(components, blocklyState, blocklyStates);
    // Initial tick runs onStart + first forever statement immediately so outputs respond on click!
    for (const runner of Object.values(mcuRunners)) {
      runner.step(0, 0);
    }
    const mcuStates = getMcuStatesSnapshot();
    let nextComponents = components;
    let result = solveCircuit(nextComponents, wires, {
      dt: DEFAULT_TRANSIENT_DT,
      transient: { capacitorVoltages, mcuStates },
      junctions,
      timerActiveIds,
      oscPhaseHighIds: getOscPhaseHighSnapshot(nextComponents),
      tankLevels,
      floatSwitchStates,
    });
    let alertToast: string | null = null;
    let stateMutated = false;

    if (result.trippedCbIds.length > 0) {
      const tripSet = new Set(result.trippedCbIds);
      nextComponents = nextComponents.map((c) =>
        tripSet.has(c.id) ? { ...c, properties: { ...c.properties, closed: false, tripped: true } } : c
      );
      alertToast = 'CB / RCCB đã tự nhảy (Trip) do quá dòng, ngắn mạch hoặc dòng rò!';
      stateMutated = true;
    }
    if (result.blownFuseIds && result.blownFuseIds.length > 0) {
      const blownSet = new Set(result.blownFuseIds);
      nextComponents = nextComponents.map((c) =>
        blownSet.has(c.id) ? { ...c, properties: { ...c.properties, blown: true } } : c
      );
      alertToast = alertToast ?? 'Cầu chì đã ĐỨT do quá dòng định danh!';
      stateMutated = true;
    }
    if (stateMutated) {
      result = solveCircuit(nextComponents, wires, {
        dt: 0,
        transient: { capacitorVoltages, mcuStates },
        junctions,
        timerActiveIds,
        oscPhaseHighIds: getOscPhaseHighSnapshot(nextComponents),
        tankLevels: result.nextTankLevels ?? tankLevels,
        floatSwitchStates: result.nextFloatSwitchStates ?? floatSwitchStates,
      });
    }
    capacitorVoltages = { ...result.nextCapacitorVoltages };
    if (result.nextTankLevels) tankLevels = { ...result.nextTankLevels };
    if (result.nextFloatSwitchStates) floatSwitchStates = { ...result.nextFloatSwitchStates };
    set({
      components: nextComponents,
      isSimulating: true,
      simulationResult: result,
      mcuPinSnapshot: mcuStates,
      pendingWireFrom: null,
      ...(alertToast ? { toastMessage: { text: alertToast, tone: 'error' as const } } : {}),
    });
  },

  stopSimulation: () => {
    capacitorVoltages = {};
    mcuRunners = {};
    componentHeat = {};
    wireHeat = {};
    timerAccum = {};
    timerActiveIds = {};
    overloadHeat = {};
    componentTemps = {};
    wireTemps = {};
    tankLevels = {};
    floatSwitchStates = {};
    simTimeSec = 0;
    set({
      isSimulating: false,
      simulationResult: null,
      mcuPinSnapshot: {},
    });
  },

  toggleSimulation: () => {
    if (get().isSimulating) get().stopSimulation();
    else get().startSimulation();
  },

  stepSimulation: (dt = DEFAULT_TRANSIENT_DT) => {
    const { isSimulating, components, wires, junctions, simulationResult, projectName, blocklyState } = get();
    if (!isSimulating) return;

    const prevOsc = getOscPhaseHighSnapshot(components);
    simTimeSec += dt;
    const nextOsc = getOscPhaseHighSnapshot(components);

    const hasCaps = components.some((c) => c.type === 'capacitor');
    const hasMcu = components.some(isProgrammableChip);
    const hasTimer = components.some((c) => c.type === 'timer_relay');
    const hasOverload = components.some((c) => c.type === 'overload_relay' && !c.properties.tripped);
    const has555 = components.some((c) => c.type === 'ic_555');
    const hasScrUnlatched = components.some((c) => c.type === 'scr' && !c.properties.latched);
    const hasOverheatedComp = simulationResult
      ? Object.values(simulationResult.components).some((c) => c.thermalState === 'overheated')
      : false;
    const hasOverheatedWire = simulationResult
      ? Object.values(simulationResult.wires).some((w) => w.thermalState === 'overheated')
      : false;
    const hasWaterTank = components.some(
      (c) => isTankComponent(c.type) || c.type === 'float_switch'
    );

    const oscChanged =
      has555 && Object.keys(nextOsc).some((id) => Boolean(prevOsc[id]) !== Boolean(nextOsc[id]));

    let tempsChanged = false;
    let nextCompMap = simulationResult ? simulationResult.components : null;
    let nextWireMap = simulationResult ? simulationResult.wires : null;
    if (simulationResult) {
      for (const c of components) {
        const res = simulationResult.components[c.id];
        if (!res || res.temperatureC === undefined) continue;
        const baseAmb = c.type === 'ntc' ? (c.properties.temperatureC ?? AMBIENT_TEMP_C) : AMBIENT_TEMP_C;
        const curT = componentTemps[c.id] ?? baseAmb;
        const { tauSec } = getComponentThermalParams(c.type);
        const targetT = res.temperatureC;
        if (Math.abs(targetT - curT) >= 0.2) {
          const stepped = stepTemperatureC(curT, targetT, dt, tauSec);
          if (Math.abs(stepped - curT) >= 0.1 || Math.abs(stepped - targetT) < 0.2) {
            componentTemps[c.id] = Math.abs(stepped - targetT) < 0.2 ? targetT : stepped;
            if (nextCompMap && nextCompMap === simulationResult.components) {
              nextCompMap = { ...simulationResult.components };
            }
            if (nextCompMap) {
              nextCompMap[c.id] = { ...res, temperatureC: componentTemps[c.id] };
              tempsChanged = true;
            }
          }
        }
      }
      for (const w of wires) {
        const wr = simulationResult.wires[w.id];
        if (!wr || wr.temperatureC === undefined) continue;
        const curT = wireTemps[w.id] ?? AMBIENT_TEMP_C;
        const targetT = wr.temperatureC;
        if (Math.abs(targetT - curT) >= 0.2) {
          const stepped = stepTemperatureC(curT, targetT, dt, 1.8);
          if (Math.abs(stepped - curT) >= 0.1 || Math.abs(stepped - targetT) < 0.2) {
            wireTemps[w.id] = Math.abs(stepped - targetT) < 0.2 ? targetT : stepped;
            if (nextWireMap && nextWireMap === simulationResult.wires) {
              nextWireMap = { ...simulationResult.wires };
            }
            if (nextWireMap) {
              nextWireMap[w.id] = { ...wr, temperatureC: wireTemps[w.id] };
              tempsChanged = true;
            }
          }
        }
      }
    }

    if (
      !hasCaps &&
      !hasMcu &&
      !hasTimer &&
      !hasOverload &&
      !oscChanged &&
      !hasScrUnlatched &&
      !hasOverheatedComp &&
      !hasOverheatedWire &&
      !hasWaterTank
    ) {
      if (tempsChanged && simulationResult && nextCompMap && nextWireMap) {
        set({
          simulationResult: {
            ...simulationResult,
            components: nextCompMap,
            wires: nextWireMap,
          },
        });
      }
      return;
    }

    let mcuChanged = false;
    for (const c of components) {
      if (isProgrammableChip(c) && mcuRunners[c.id]) {
        const compRes = simulationResult?.components[c.id];
        const isMcuPowered =
          !c.properties.burned &&
          (Boolean(c.properties.usbPowered) || compRes?.status === 'ok');
        if (!isMcuPowered) continue;
        const a0 = compRes?.analogReadA0 ?? 0;
        if (mcuRunners[c.id].step(dt, a0, compRes?.analogReads)) {
          mcuChanged = true;
        }
      }
    }

    let dynamicChanged = oscChanged;
    let newlyBurnedToast: string | null = null;
    let nextComponents = components;
    let nextWires = wires;
    let thermalChanged = false;

    // Đếm trễ ON-Delay cho Timer Relay
    if (hasTimer && simulationResult) {
      for (const c of components) {
        if (c.type !== 'timer_relay') continue;
        const energized = Boolean(simulationResult.components[c.id]?.coilEnergized);
        const delay = Math.max(0.2, c.properties.delaySeconds ?? 2);
        if (energized) {
          timerAccum[c.id] = (timerAccum[c.id] ?? 0) + dt;
          if (!timerActiveIds[c.id] && timerAccum[c.id] >= delay) {
            timerActiveIds[c.id] = true;
            dynamicChanged = true;
          }
        } else {
          if (timerActiveIds[c.id]) {
            timerActiveIds[c.id] = false;
            dynamicChanged = true;
          }
          timerAccum[c.id] = 0;
        }
      }
    }

    // Chốt dẫn tự giữ SCR khi đã có xung kích Gate
    if (hasScrUnlatched && simulationResult) {
      for (const c of components) {
        if (c.type === 'scr' && !c.properties.latched && simulationResult.components[c.id]?.status === 'on') {
          nextComponents = nextComponents.map((item) =>
            item.id === c.id ? { ...item, properties: { ...item.properties, latched: true } } : item
          );
          dynamicChanged = true;
        }
      }
    }

    // Tích lũy nhiệt bảo vệ Rơ-le nhiệt (Overload Relay)
    if (hasOverload && simulationResult) {
      for (const c of components) {
        if (c.type !== 'overload_relay' || c.properties.tripped) continue;
        const iNow = Math.abs(simulationResult.components[c.id]?.current ?? 0);
        const tripI = c.properties.tripCurrent ?? 4;
        if (iNow > tripI * 1.05) {
          overloadHeat[c.id] = (overloadHeat[c.id] ?? 0) + dt;
          if (overloadHeat[c.id] >= 1.5) {
            nextComponents = nextComponents.map((item) =>
              item.id === c.id ? { ...item, properties: { ...item.properties, tripped: true } } : item
            );
            overloadHeat[c.id] = 0;
            thermalChanged = true;
            newlyBurnedToast = `Rơ-le nhiệt ${c.properties.label || c.id} đã nhảy (mở 95–96) do quá tải!`;
          }
        } else if ((overloadHeat[c.id] ?? 0) > 0) {
          overloadHeat[c.id] = Math.max(0, overloadHeat[c.id] - dt * 0.5);
        }
      }
    }

    if (simulationResult) {
      for (const c of components) {
        if (c.properties.burned) continue;
        const r = simulationResult.components[c.id];
        if (r?.thermalState === 'overheated') {
          const speed = Math.min(3.5, Math.max(0.8, (r.powerRatio ?? 1.5) - 0.3));
          componentHeat[c.id] = (componentHeat[c.id] ?? 0) + dt * speed;
          if (componentHeat[c.id] >= 1.2) {
            const reason = r.burnReason ?? 'Quá tải công suất kéo dài gây cháy linh kiện';
            nextComponents = nextComponents.map((item) =>
              item.id === c.id
                ? { ...item, properties: { ...item.properties, burned: true, burnReason: reason } }
                : item
            );
            componentHeat[c.id] = 0;
            thermalChanged = true;
            newlyBurnedToast = newlyBurnedToast ?? reason;
          }
        } else if ((componentHeat[c.id] ?? 0) > 0) {
          componentHeat[c.id] = Math.max(0, componentHeat[c.id] - dt * 0.5);
        }
      }

      for (const w of wires) {
        if (w.burned) continue;
        const wr = simulationResult.wires[w.id];
        if (wr?.thermalState === 'overheated') {
          const speed = Math.min(4.0, Math.max(0.9, (wr.loadRatio ?? 1.5) - 0.2));
          wireHeat[w.id] = (wireHeat[w.id] ?? 0) + dt * speed;
          if (wireHeat[w.id] >= 1.0) {
            const reason = `Dây ${wr.gaugeMm2 ?? 1.5} mm² cháy đứt do quá dòng (${Math.abs(wr.current).toFixed(2)}A / ${wr.ampacity}A)!`;
            nextWires = nextWires.map((item) =>
              item.id === w.id ? { ...item, burned: true, burnReason: reason } : item
            );
            wireHeat[w.id] = 0;
            thermalChanged = true;
            newlyBurnedToast = newlyBurnedToast ?? reason;
          }
        } else if ((wireHeat[w.id] ?? 0) > 0) {
          wireHeat[w.id] = Math.max(0, wireHeat[w.id] - dt * 0.5);
        }
      }
    }

    if (!hasCaps && !mcuChanged && !thermalChanged && !dynamicChanged && !hasWaterTank) return;

    const mcuStates = getMcuStatesSnapshot();
    let result = solveCircuit(nextComponents, nextWires, {
      dt,
      transient: { capacitorVoltages, mcuStates },
      junctions,
      timerActiveIds,
      oscPhaseHighIds: nextOsc,
      tankLevels,
      floatSwitchStates,
    });
    let trippedToast: string | null = null;
    let postChanged = false;
    if (result.trippedCbIds.length > 0) {
      const tripSet = new Set(result.trippedCbIds);
      nextComponents = nextComponents.map((c) =>
        tripSet.has(c.id) ? { ...c, properties: { ...c.properties, closed: false, tripped: true } } : c
      );
      trippedToast = 'CB / RCCB đã tự nhảy (Trip) do quá dòng, ngắn mạch hoặc dòng rò!';
      postChanged = true;
    }
    if (result.blownFuseIds && result.blownFuseIds.length > 0) {
      const blownSet = new Set(result.blownFuseIds);
      nextComponents = nextComponents.map((c) =>
        blownSet.has(c.id) ? { ...c, properties: { ...c.properties, blown: true } } : c
      );
      trippedToast = trippedToast ?? 'Cầu chì đã ĐỨT do quá dòng định danh!';
      postChanged = true;
    }
    if (postChanged) {
      result = solveCircuit(nextComponents, nextWires, {
        dt: 0,
        transient: { capacitorVoltages, mcuStates },
        junctions,
        timerActiveIds,
        oscPhaseHighIds: nextOsc,
        tankLevels: result.nextTankLevels ?? tankLevels,
        floatSwitchStates: result.nextFloatSwitchStates ?? floatSwitchStates,
      });
    }
    capacitorVoltages = { ...result.nextCapacitorVoltages };
    if (result.nextTankLevels) tankLevels = { ...result.nextTankLevels };
    if (result.nextFloatSwitchStates) floatSwitchStates = { ...result.nextFloatSwitchStates };
    // Giữ giá trị nhiệt độ tích phân mượt qua từng tick mô phỏng động
    for (const c of nextComponents) {
      const r = result.components[c.id];
      if (r && componentTemps[c.id] !== undefined) {
        result.components[c.id] = { ...r, temperatureC: componentTemps[c.id] };
      }
    }
    for (const w of nextWires) {
      const wr = result.wires[w.id];
      if (wr && wireTemps[w.id] !== undefined) {
        result.wires[w.id] = { ...wr, temperatureC: wireTemps[w.id] };
      }
    }
    if (thermalChanged) {
      persist(projectName, nextComponents, nextWires, blocklyState, junctions);
    }
    const toastText = trippedToast ?? newlyBurnedToast;
    set({
      components: nextComponents,
      wires: nextWires,
      simulationResult: result,
      mcuPinSnapshot: mcuStates,
      ...(toastText ? { toastMessage: { text: toastText, tone: 'error' as const } } : {}),
    });
  },

  loadProject: (project) => {
    const state = get();
    state.commitHistory();
    const nextBlockly = project.blocklyState ?? state.blocklyState ?? DEFAULT_BLINK_BLOCKLY_STATE;
    const nextBlocklyStates = project.blocklyStates ?? {};
    const nextCanvasTexts = project.canvasTexts ?? [];
    const nextArduinoCode = project.arduinoCodeByMcu ?? {};
    const nextPlcBlockly = project.plcBlocklyState ?? state.plcBlocklyState ?? DEFAULT_PLC_START_STOP_STATE;
    const nextPlcSt = project.plcStCode ?? generatePlcStructuredText(nextPlcBlockly);
    const nextJunctions = (project.junctions ?? []).map((j) => ({ ...j, wireIds: [...j.wireIds] }));
    const nextComponents = ensureComponentDesignators(
      project.components.map((c) => ({ ...c, properties: { ...c.properties } }))
    );
    if (state.isSimulating) {
      resetTransientRuntime(nextComponents, nextBlockly, nextBlocklyStates);
      for (const runner of Object.values(mcuRunners)) runner.step(0, 0);
    }
    const mcuStates = getMcuStatesSnapshot();
    const nextSim = state.isSimulating
      ? solveCircuit(nextComponents, project.wires, {
          dt: 0,
          transient: { capacitorVoltages, mcuStates },
          junctions: nextJunctions,
          tankLevels: {},
          floatSwitchStates: {},
        })
      : null;
    if (nextSim) {
      capacitorVoltages = { ...nextSim.nextCapacitorVoltages };
      tankLevels = { ...(nextSim.nextTankLevels ?? {}) };
      floatSwitchStates = { ...(nextSim.nextFloatSwitchStates ?? {}) };
    } else {
      tankLevels = {};
      floatSwitchStates = {};
    }
    set({
      projectName: project.project_name,
      components: nextComponents,
      wires: project.wires.map((w) => ({
        ...w,
        from: { ...w.from },
        to: { ...w.to },
        ...(w.waypoints ? { waypoints: w.waypoints.map((pt) => ({ ...pt })) } : {}),
      })),
      junctions: nextJunctions,
      blocklyState: nextBlockly,
      blocklyStates: nextBlocklyStates,
      canvasTexts: nextCanvasTexts,
      arduinoCodeByMcu: nextArduinoCode,
      plcBlocklyState: nextPlcBlockly,
      plcStCode: nextPlcSt,
      titleBlock: {
        ...DEFAULT_TITLE_BLOCK,
        ...(project.titleBlock ?? {}),
        drawingTitle: project.titleBlock?.drawingTitle ?? '',
      },
      selection: null,
      pendingWireFrom: null,
      simulationResult: nextSim,
      mcuPinSnapshot: mcuStates,
    });
    persist(
      project.project_name,
      nextComponents,
      project.wires,
      nextBlockly,
      nextJunctions,
      nextBlocklyStates,
      nextCanvasTexts,
      nextArduinoCode
    );
  },

  clearAll: () => {
    const state = get();
    state.commitHistory();
    capacitorVoltages = {};
    mcuRunners = {};
    componentHeat = {};
    wireHeat = {};
    set({
      components: [],
      wires: [],
      junctions: [],
      canvasTexts: [],
      blocklyStates: {},
      arduinoCodeByMcu: {},
      activeMcuId: null,
      selection: null,
      pendingWireFrom: null,
      mcuPinSnapshot: {},
      simulationResult: state.isSimulating ? solveCircuit([], []) : null,
    });
    persist(state.projectName, [], [], state.blocklyState, [], {}, []);
  },

  getProjectSnapshot: () => {
    const {
      projectName,
      components,
      wires,
      junctions,
      canvasTexts,
      blocklyState,
      blocklyStates,
      arduinoCodeByMcu,
      plcBlocklyState,
      plcStCode,
      titleBlock,
    } = get();
    return {
      project_name: projectName,
      version: '1.0',
      components,
      wires,
      junctions,
      canvasTexts,
      blocklyState,
      blocklyStates,
      arduinoCodeByMcu,
      plcBlocklyState,
      plcStCode,
      titleBlock,
    };
  },
}));

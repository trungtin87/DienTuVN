import { COMPONENT_DEFS } from '../engine/componentMeta';
import type { CircuitProject, SavedComponentGroup } from '../engine/types';
import { ensureComponentDesignators } from './designator';

const STORAGE_KEY = 'mach_ky_current_project_v1';
const THEME_KEY = 'mach_ky_theme_v1';
const GROUPS_KEY = 'mach_ky_saved_groups_v1';

export function saveProjectToStorage(project: CircuitProject): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function loadProjectFromStorage(): CircuitProject | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return parseProjectJson(raw);
  } catch {
    return null;
  }
}

export function saveThemeToStorage(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

export function loadThemeFromStorage(): 'light' | 'dark' {
  try {
    const val = localStorage.getItem(THEME_KEY);
    if (val === 'light' || val === 'dark') return val;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore
  }
  return 'light';
}

export function parseProjectJson(raw: string): CircuitProject | null {
  try {
    const parsed = JSON.parse(raw) as Partial<CircuitProject>;
    if (!parsed || !Array.isArray(parsed.components) || !Array.isArray(parsed.wires)) {
      return null;
    }

    const components = parsed.components.filter(
      (c) =>
        c &&
        typeof c.id === 'string' &&
        typeof c.type === 'string' &&
        c.type in COMPONENT_DEFS &&
        typeof c.x === 'number' &&
        typeof c.y === 'number'
    ).map((c) => ({
      ...c,
      rotation: typeof c.rotation === 'number' ? ((c.rotation % 360) + 360) % 360 : 0,
      ...(typeof c.scale === 'number' && Number.isFinite(c.scale)
        ? { scale: Math.min(1.8, Math.max(0.6, c.scale)) }
        : {}),
      ...(typeof c.groupId === 'string' ? { groupId: c.groupId } : {}),
      ...(typeof c.groupName === 'string' ? { groupName: c.groupName } : {}),
      properties: c.properties && typeof c.properties === 'object' ? { ...c.properties } : {},
    }));

    const compIds = new Set(components.map((c) => c.id));
    const wires = parsed.wires.filter(
      (w) =>
        w &&
        typeof w.id === 'string' &&
        w.from &&
        w.to &&
        compIds.has(w.from.componentId) &&
        compIds.has(w.to.componentId)
    ).map((w) => ({
      ...w,
      color: typeof w.color === 'string' ? w.color : '#ef4444',
    }));

    const wireIds = new Set(wires.map((w) => w.id));
    const junctions = Array.isArray(parsed.junctions)
      ? parsed.junctions
          .filter(
            (jn) =>
              jn &&
              typeof jn.id === 'string' &&
              typeof jn.x === 'number' &&
              typeof jn.y === 'number' &&
              Array.isArray(jn.wireIds)
          )
          .map((jn) => ({
            ...jn,
            wireIds: jn.wireIds.filter((id) => typeof id === 'string' && wireIds.has(id)),
          }))
          .filter((jn) => jn.wireIds.length >= 2)
      : [];

    return {
      project_name:
        typeof parsed.project_name === 'string' && parsed.project_name.trim()
          ? parsed.project_name.trim()
          : 'mach_moi',
      version: typeof parsed.version === 'string' ? parsed.version : '1.0',
      components: ensureComponentDesignators(components),
      wires,
      junctions,
      canvasTexts: Array.isArray(parsed.canvasTexts)
        ? parsed.canvasTexts.filter(
            (text) =>
              text &&
              typeof text.id === 'string' &&
              typeof text.text === 'string' &&
              typeof text.x === 'number' &&
              typeof text.y === 'number'
          ).map((text) => ({
            id: text.id,
            text: text.text,
            x: text.x,
            y: text.y,
            fontSize: typeof text.fontSize === 'number' ? text.fontSize : 16,
            color: typeof text.color === 'string' ? text.color : '#334155',
            ...(text.fontFamily === 'mono' || text.fontFamily === 'sans' || text.fontFamily === 'serif'
              ? { fontFamily: text.fontFamily }
              : {}),
            ...(typeof text.bold === 'boolean' ? { bold: text.bold } : {}),
            ...(typeof text.italic === 'boolean' ? { italic: text.italic } : {}),
            ...(typeof text.rotation === 'number' && Number.isFinite(text.rotation)
              ? { rotation: text.rotation }
              : {}),
            ...(typeof text.bgColor === 'string' ? { bgColor: text.bgColor } : {}),
            ...(typeof text.borderColor === 'string' ? { borderColor: text.borderColor } : {}),
          }))
        : [],
      blocklyState:
        parsed.blocklyState && typeof parsed.blocklyState === 'object'
          ? parsed.blocklyState
          : null,
      blocklyStates:
        parsed.blocklyStates && typeof parsed.blocklyStates === 'object'
          ? parsed.blocklyStates
          : {},
      arduinoCodeByMcu:
        parsed.arduinoCodeByMcu && typeof parsed.arduinoCodeByMcu === 'object'
          ? parsed.arduinoCodeByMcu as Record<string, string>
          : {},
      plcBlocklyState:
        parsed.plcBlocklyState && typeof parsed.plcBlocklyState === 'object'
          ? parsed.plcBlocklyState
          : null,
      plcStCode: typeof parsed.plcStCode === 'string' ? parsed.plcStCode : '',
      ...(parsed.titleBlock && typeof parsed.titleBlock === 'object'
        ? {
            titleBlock: {
              ...(typeof parsed.titleBlock.organization === 'string' ? { organization: parsed.titleBlock.organization } : {}),
              ...(typeof parsed.titleBlock.drawingTitle === 'string' ? { drawingTitle: parsed.titleBlock.drawingTitle } : {}),
              ...(typeof parsed.titleBlock.drawingCode === 'string' ? { drawingCode: parsed.titleBlock.drawingCode } : {}),
              ...(typeof parsed.titleBlock.revision === 'string' ? { revision: parsed.titleBlock.revision } : {}),
              ...(typeof parsed.titleBlock.author === 'string' ? { author: parsed.titleBlock.author } : {}),
              ...(typeof parsed.titleBlock.designer === 'string' ? { designer: parsed.titleBlock.designer } : {}),
              ...(typeof parsed.titleBlock.date === 'string' ? { date: parsed.titleBlock.date } : {}),
              ...(typeof parsed.titleBlock.notes === 'string' ? { notes: parsed.titleBlock.notes } : {}),
              ...(typeof parsed.titleBlock.showFrame === 'boolean' ? { showFrame: parsed.titleBlock.showFrame } : {}),
              ...(typeof parsed.titleBlock.showOnCanvas === 'boolean' ? { showOnCanvas: parsed.titleBlock.showOnCanvas } : {}),
            },
          }
        : {}),
    };
  } catch {
    return null;
  }
}

export function exportProjectToFile(project: CircuitProject): void {
  const json = JSON.stringify(project, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = project.project_name.replace(/[^a-zA-Z0-9_-]/g, '_') || 'mach_dien';
  a.href = url;
  a.download = `${safeName}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function loadSavedGroups(): SavedComponentGroup[] {
  try {
    const raw = localStorage.getItem(GROUPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (g): g is SavedComponentGroup =>
        g &&
        typeof g.id === 'string' &&
        typeof g.name === 'string' &&
        Array.isArray(g.components) &&
        Array.isArray(g.wires)
    );
  } catch {
    return [];
  }
}

export function saveSavedGroups(groups: SavedComponentGroup[]): void {
  try {
    localStorage.setItem(GROUPS_KEY, JSON.stringify(groups));
  } catch {
    // Bỏ qua lỗi đầy bộ nhớ hoặc chế độ ẩn danh
  }
}

export function parseGroupJson(raw: string): SavedComponentGroup | null {
  try {
    const parsed = JSON.parse(raw) as Partial<SavedComponentGroup>;
    if (!parsed || typeof parsed.name !== 'string' || !Array.isArray(parsed.components) || !Array.isArray(parsed.wires)) {
      return null;
    }
    const components = parsed.components
      .filter(
        (c) =>
          c &&
          typeof c.id === 'string' &&
          typeof c.type === 'string' &&
          c.type in COMPONENT_DEFS &&
          typeof c.x === 'number' &&
          typeof c.y === 'number'
      )
      .map((c) => ({
        ...c,
        rotation: typeof c.rotation === 'number' ? ((c.rotation % 360) + 360) % 360 : 0,
        ...(typeof c.scale === 'number' && Number.isFinite(c.scale)
          ? { scale: Math.min(1.8, Math.max(0.6, c.scale)) }
          : {}),
        properties: c.properties && typeof c.properties === 'object' ? { ...c.properties } : {},
      }));
    if (components.length === 0) return null;
    const compIds = new Set(components.map((c) => c.id));
    const wires = parsed.wires.filter(
      (w) =>
        w &&
        typeof w.id === 'string' &&
        w.from &&
        w.to &&
        compIds.has(w.from.componentId) &&
        compIds.has(w.to.componentId)
    );
    return {
      id: typeof parsed.id === 'string' && parsed.id ? parsed.id : `grp_${Date.now()}`,
      name: parsed.name.trim() || 'Nhóm linh kiện',
      createdAt: typeof parsed.createdAt === 'number' ? parsed.createdAt : Date.now(),
      components,
      wires,
      junctions: Array.isArray(parsed.junctions) ? parsed.junctions : [],
    };
  } catch {
    return null;
  }
}

export function exportGroupToFile(group: SavedComponentGroup): void {
  const json = JSON.stringify(group, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = group.name.replace(/[^a-zA-Z0-9_-]/g, '_') || 'nhom_linh_kien';
  a.href = url;
  a.download = `${safeName}.group.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

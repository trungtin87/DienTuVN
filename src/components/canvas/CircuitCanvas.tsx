import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  BoxSelect,
  ChevronDown,
  ChevronUp,
  Group,
  Maximize2,
  Minus,
  PanelRightOpen,
  Plus,
  Thermometer,
  Unlink,
  X,
} from 'lucide-react';
import {
  COMPONENT_DEFS,
  formatCurrent,
  getPinWorldPosition,
} from '../../engine/componentMeta';
import { isFluidPin } from '../../engine/hydraulics';
import { getTemperatureColor, SPEAKER_BAND_SPECS } from '../../engine/physics';
import {
  getComponentFrameSize,
  getComponentPinMode,
  getComponentPins,
  getFullPinoutSpec,
  resolvePinRole,
} from '../../engine/pinoutCatalog';
import type { CircuitComponent, ComponentType, WireEndpoint } from '../../engine/types';
import { GRID_SIZE, snapToGrid, useCircuitStore } from '../../store/useCircuitStore';
import {
  computeAllWirePolylines,
  computeSmartSnap,
  findSegmentCrossings,
  moveOrthogonalSegment,
  projectPointToPolyline,
  type AlignmentGuide,
  type Point2D,
} from '../../utils/wireGeometry';
import { getDefaultDesignatorOffset, getDesignatorPrefix } from '../../utils/designator';
import { PartSymbol } from '../parts/PartSymbol';
import {
  buildOrthogonalPath,
  buildWaypointPoints,
  pointsToRoundedPath,
  WireRenderer,
} from './WireRenderer';

function getTextFontFamilyCss(family?: 'mono' | 'sans' | 'serif'): string {
  switch (family) {
    case 'sans':
      return 'ui-sans-serif, system-ui, -apple-system, sans-serif';
    case 'serif':
      return 'ui-serif, Georgia, Cambria, serif';
    default:
      return 'ui-monospace, SFMono-Regular, Menlo, monospace';
  }
}

function estimateTextMetrics(text: {
  text: string;
  fontSize: number;
  fontFamily?: 'mono' | 'sans' | 'serif';
  bold?: boolean;
}) {
  const charFactor =
    text.fontFamily === 'sans' ? 0.56 : text.fontFamily === 'serif' ? 0.58 : 0.63;
  const boldBoost = text.bold ? 1.07 : 1;
  const contentLen = Math.max(1, text.text.length);
  const w = Math.max(36, contentLen * text.fontSize * charFactor * boldBoost);
  const h = Math.max(16, text.fontSize * 1.25);
  const padX = 8;
  const padY = 5;
  return {
    x: -padX,
    y: -h + text.fontSize * 0.12 - padY,
    width: w + padX * 2,
    height: h + padY * 2,
    cx: (-padX + (w + padX)) / 2,
    cy: (-h + text.fontSize * 0.12 - padY + (text.fontSize * 0.12 + padY)) / 2,
  };
}

interface ViewBox {
  x: number;
  y: number;
  zoom: number;
}

const MIN_ZOOM = 0.45;
const MAX_ZOOM = 2.4;

interface CircuitCanvasProps {
  cursorWorldRef?: React.MutableRefObject<{ x: number; y: number } | null>;
  rightPanelOpen?: boolean;
  onToggleRightPanel?: () => void;
}

export const CircuitCanvas: React.FC<CircuitCanvasProps> = ({
  cursorWorldRef,
  rightPanelOpen = true,
  onToggleRightPanel,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const {
    components,
    wires,
    junctions,
    canvasTexts,
    gridMode,
    snapToGridEnabled,
    autoRouteEnabled,
    textPlacementMode,
    selection,
    selectedComponentIds,
    pendingWireFrom,
    pendingWaypoints,
    isSimulating,
    simulationResult,
    mcuPinSnapshot,
    projectName,
    codeDrawerOpen,
    showPinLabels,
    showThermalOverlay,
    toggleThermalOverlay,
    activeWireColor,
    setSelection,
    toggleSelectComponent,
    setSelectedComponentIds,
    clearMultiSelection,
    groupSelectedComponents,
    ungroupComponents,
    scaleGroup,
    saveGroupTemplate,
    insertGroupTemplate,
    setPendingWireFrom,
    addPendingWaypoint,
    popPendingWaypoint,
    addComponent,
    moveComponent,
    moveGroup,
    addWire,
    insertJunctionOnWire,
    connectWireToWirePoint,
    updateWireWaypoints,
    toggleJunction,
    toggleSwitch,
    replaceAllBurnedWires,
    updateComponentProperties,
    addCanvasText,
    setTextPlacementMode,
    commitHistory,
    deleteSelected,
    rotateComponent,
    undo,
    redo,
  } = useCircuitStore();

  const [view, setView] = useState<ViewBox>({ x: 0, y: 0, zoom: 1 });
  const [cursorWorld, setCursorWorld] = useState<{ x: number; y: number } | null>(null);
  const [hoveredPin, setHoveredPin] = useState<string | null>(null);
  const [hoveredWireSnap, setHoveredWireSnap] = useState<{ wireId: string; x: number; y: number } | null>(null);
  const [selectedCanvasTextId, setSelectedCanvasTextId] = useState<string | null>(null);
  const [warningExpanded, setWarningExpanded] = useState(true);
  const [auditExpanded, setAuditExpanded] = useState(false);
  const [marqueeMode, setMarqueeMode] = useState(false);
  const [marqueeBox, setMarqueeBox] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const canvasBoxRef = useRef<HTMLDivElement | null>(null);
  const [draftText, setDraftText] = useState<{
    id?: string;
    x: number;
    y: number;
    value: string;
  } | null>(null);

  // Tự đóng thanh sửa chữ/nhãn PCB khi người dùng chuyển sang chọn linh kiện hoặc dây dẫn
  useEffect(() => {
    if (selection) {
      setSelectedCanvasTextId(null);
      setEditingDesignatorId(null);
    }
  }, [selection]);
  const [editingDesignatorId, setEditingDesignatorId] = useState<string | null>(null);
  const [textClipboard, setTextClipboard] = useState<{
    text: string;
    fontSize: number;
    color: string;
    fontFamily?: 'mono' | 'sans' | 'serif';
    bold?: boolean;
    italic?: boolean;
    rotation?: number;
    bgColor?: string;
    borderColor?: string;
  } | null>(null);
  const [smartGuides, setSmartGuides] = useState<AlignmentGuide[]>([]);
  const [dragState, setDragState] = useState<{
    kind:
      | 'component'
      | 'pan'
      | 'marquee'
      | 'waypoint'
      | 'segment'
      | 'text'
      | 'text-resize'
      | 'text-rotate'
      | 'designator';
    id?: string;
    groupId?: string;
    wireId?: string;
    wpIndex?: number;
    segIndex?: number;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
    originFontSize?: number;
    originAngle?: number;
    centerX?: number;
    centerY?: number;
    startDist?: number;
    startAngle?: number;
    originPoints?: Point2D[];
    moved: boolean;
  } | null>(null);

  const componentsById = useMemo(() => {
    const map = new Map<string, CircuitComponent>();
    for (const c of components) map.set(c.id, c);
    return map;
  }, [components]);

  const componentsByIdRecord = useMemo(() => {
    const rec: Record<string, CircuitComponent> = {};
    for (const c of components) rec[c.id] = c;
    return rec;
  }, [components]);

  // Tính khung bao nét đứt cho các nhóm linh kiện đã gom nhóm (groupId)
  const groupBoxes = useMemo(() => {
    const grouped = new Map<string, { id: string; name: string; members: CircuitComponent[] }>();
    for (const c of components) {
      if (!c.groupId) continue;
      const entry = grouped.get(c.groupId);
      if (entry) {
        entry.members.push(c);
      } else {
        grouped.set(c.groupId, {
          id: c.groupId,
          name: c.groupName || 'Nhóm',
          members: [c],
        });
      }
    }
    const boxes: Array<{ id: string; name: string; x: number; y: number; width: number; height: number }> = [];
    for (const g of grouped.values()) {
      if (g.members.length < 2) continue;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const m of g.members) {
        const def = COMPONENT_DEFS[m.type];
        const s = m.scale ?? 1;
        const rotMod = ((m.rotation % 180) + 180) % 180;
        const hw = ((rotMod === 90 ? def?.height ?? 60 : def?.width ?? 60) * s) / 2;
        const hh = ((rotMod === 90 ? def?.width ?? 60 : def?.height ?? 60) * s) / 2;
        minX = Math.min(minX, m.x - hw);
        maxX = Math.max(maxX, m.x + hw);
        minY = Math.min(minY, m.y - hh);
        maxY = Math.max(maxY, m.y + hh);
      }
      const pad = 20;
      boxes.push({
        id: g.id,
        name: g.name,
        x: minX - pad,
        y: minY - pad - 10,
        width: maxX - minX + pad * 2,
        height: maxY - minY + pad * 2 + 10,
      });
    }
    return boxes;
  }, [components]);

  // Điểm tham chiếu (chân linh kiện + điểm uốn) cho bắt dính từ tính smart alignment guides
  const snapReferencePoints = useMemo(() => {
    const pts: Point2D[] = [];
    for (const c of components) {
      if (c.type === 'breadboard' || c.type === 'breadboard_large' || c.type === 'wire_junction') continue;
      const def = COMPONENT_DEFS[c.type];
      if (!def) continue;
      for (const p of getComponentPins(c, def.pins)) {
        const wp = getPinWorldPosition(c, p.id);
        if (wp) pts.push({ x: wp.x, y: wp.y });
      }
    }
    return pts;
  }, [components]);

  // Tính đường polyline trực giao & phát hiện cầu nhảy / giao điểm cho tất cả dây
  const { polylineMap, bridgesByWireId, allCrossings } = useMemo(() => {
    const pMap = computeAllWirePolylines(wires, componentsByIdRecord, autoRouteEnabled);
    const list = wires.map((w) => ({
      id: w.id,
      points: pMap[w.id] ?? [],
    }));
    const crossingInfo = findSegmentCrossings(list, junctions);
    return {
      polylineMap: pMap,
      bridgesByWireId: crossingInfo.bridgesByWireId,
      allCrossings: crossingInfo.allCrossings,
    };
  }, [autoRouteEnabled, componentsByIdRecord, junctions, wires]);

  const screenToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left) / view.zoom + view.x,
        y: (clientY - rect.top) / view.zoom + view.y,
      };
    },
    [view]
  );

  const getSnappedPoint = useCallback(
    (point: Point2D, refs: Point2D[]) => {
      if (!snapToGridEnabled) return { point, guides: [] as AlignmentGuide[] };
      return computeSmartSnap(point, refs, 10, GRID_SIZE);
    },
    [snapToGridEnabled]
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!selectedCanvasTextId) return;
      const target = event.target as HTMLElement | null;
      if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA') return;
      const selected = canvasTexts.find((item) => item.id === selectedCanvasTextId);
      if (!selected) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c') {
        event.preventDefault();
        setTextClipboard({
          text: selected.text,
          fontSize: selected.fontSize,
          color: selected.color,
          fontFamily: selected.fontFamily,
          bold: selected.bold,
          italic: selected.italic,
          rotation: selected.rotation,
          bgColor: selected.bgColor,
          borderColor: selected.borderColor,
        });
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'v' && textClipboard) {
        event.preventDefault();
        const rect = svgRef.current?.getBoundingClientRect();
        if (!rect) return;
        addCanvasText({
          x: selected.x + 24,
          y: selected.y + 24,
          text: textClipboard.text,
          fontSize: textClipboard.fontSize,
          color: textClipboard.color,
          fontFamily: textClipboard.fontFamily,
          bold: textClipboard.bold,
          italic: textClipboard.italic,
          rotation: textClipboard.rotation,
          bgColor: textClipboard.bgColor,
          borderColor: textClipboard.borderColor,
        });
      } else if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        useCircuitStore.getState().deleteCanvasText(selected.id);
        setSelectedCanvasTextId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [addCanvasText, canvasTexts, selectedCanvasTextId, textClipboard]);

  // Fit circuit cleanly in view
  const fitToView = useCallback(() => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || components.length === 0) {
      setView({ x: 0, y: 0, zoom: 1 });
      return;
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const c of components) {
      minX = Math.min(minX, c.x - 90);
      maxX = Math.max(maxX, c.x + 90);
      minY = Math.min(minY, c.y - 90);
      maxY = Math.max(maxY, c.y + 90);
    }
    const width = Math.max(200, maxX - minX);
    const height = Math.max(200, maxY - minY);
    const pad = 80;
    const zoom = Math.min(
      1.25,
      Math.max(MIN_ZOOM, Math.min((rect.width - pad) / width, (rect.height - pad) / height))
    );
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    setView({
      x: cx - rect.width / (2 * zoom),
      y: cy - rect.height / (2 * zoom),
      zoom,
    });
  }, [components]);

  // Fit whenever initial mount, project switches, or Code Drawer opens/closes
  const lastFitKey = useRef<string>('');
  useEffect(() => {
    const key = `${projectName}::${codeDrawerOpen ? 'open' : 'closed'}`;
    if (lastFitKey.current === key || !svgRef.current) return;
    lastFitKey.current = key;
    const raf = window.requestAnimationFrame(() => {
      fitToView();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [codeDrawerOpen, fitToView, projectName]);

  // Global keyboard shortcuts (Delete, Escape, R rotate, Undo/Redo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape') {
        setPendingWireFrom(null);
        setSelection(null);
      } else if (e.key === 'Backspace' && pendingWireFrom) {
        e.preventDefault();
        if (pendingWaypoints.length > 0) {
          popPendingWaypoint();
        } else {
          setPendingWireFrom(null);
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteSelected();
      } else if (e.key.toLowerCase() === 'r' && selection?.kind === 'component') {
        e.preventDefault();
        rotateComponent(selection.id);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    deleteSelected,
    pendingWaypoints.length,
    pendingWireFrom,
    popPendingWaypoint,
    redo,
    rotateComponent,
    selection,
    setPendingWireFrom,
    setSelection,
    undo,
  ]);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const world = screenToWorld(e.clientX, e.clientY);
    setCursorWorld(world);
    if (cursorWorldRef) cursorWorldRef.current = world;

    if (!dragState) {
      if (pendingWireFrom) {
        const snap = getSnappedPoint(world, snapReferencePoints);
        setSmartGuides(snap.guides);
        let bestSnap: { wireId: string; x: number; y: number; dist: number } | null = null;
        for (const w of wires) {
          const poly = polylineMap[w.id];
          if (!poly || poly.length < 2) continue;
          const proj = projectPointToPolyline(world, poly, GRID_SIZE / 2);
          if (proj && proj.distance <= 18 && (!bestSnap || proj.distance < bestSnap.dist)) {
            bestSnap = { wireId: w.id, x: proj.point.x, y: proj.point.y, dist: proj.distance };
          }
        }
        if (bestSnap) {
          setHoveredWireSnap({ wireId: bestSnap.wireId, x: bestSnap.x, y: bestSnap.y });
        } else if (hoveredWireSnap) {
          setHoveredWireSnap(null);
        }
      } else {
        if (smartGuides.length > 0) setSmartGuides([]);
        if (hoveredWireSnap) setHoveredWireSnap(null);
      }
      return;
    }
    const dx = (e.clientX - dragState.startClientX) / view.zoom;
    const dy = (e.clientY - dragState.startClientY) / view.zoom;

    if (dragState.kind === 'pan') {
      setView((v) => ({
        ...v,
        x: dragState.originX - dx,
        y: dragState.originY - dy,
      }));
    } else if (dragState.kind === 'marquee') {
      setMarqueeBox({
        x1: dragState.originX,
        y1: dragState.originY,
        x2: world.x,
        y2: world.y,
      });
    } else if (dragState.kind === 'text' && dragState.id) {
      if (!dragState.moved && Math.hypot(dx, dy) > 2) {
        commitHistory();
        setDragState((d) => (d ? { ...d, moved: true } : null));
      }
      const nextX = dragState.originX + dx;
      const nextY = dragState.originY + dy;
      useCircuitStore.getState().updateCanvasText(dragState.id, {
        x: snapToGridEnabled ? snapToGrid(nextX) : nextX,
        y: snapToGridEnabled ? snapToGrid(nextY) : nextY,
      });
    } else if (dragState.kind === 'text-resize' && dragState.id) {
      const cx = dragState.centerX ?? dragState.originX;
      const cy = dragState.centerY ?? dragState.originY;
      const startDist = Math.max(12, dragState.startDist ?? 24);
      const curDist = Math.hypot(world.x - cx, world.y - cy);
      const ratio = curDist / startDist;
      const baseSize = dragState.originFontSize ?? 16;
      const nextSize = Math.round(Math.min(96, Math.max(8, baseSize * ratio)));
      if (!dragState.moved && Math.abs(nextSize - baseSize) >= 1) {
        commitHistory();
        setDragState((d) => (d ? { ...d, moved: true } : null));
      }
      useCircuitStore.getState().updateCanvasText(dragState.id, { fontSize: nextSize });
    } else if (dragState.kind === 'text-rotate' && dragState.id) {
      const cx = dragState.centerX ?? dragState.originX;
      const cy = dragState.centerY ?? dragState.originY;
      const curAngle = (Math.atan2(world.y - cy, world.x - cx) * 180) / Math.PI;
      const delta = curAngle - (dragState.startAngle ?? 0);
      let nextRot = (dragState.originAngle ?? 0) + delta;
      // Chuẩn hóa về [-180, 180]
      while (nextRot > 180) nextRot -= 360;
      while (nextRot < -180) nextRot += 360;
      if (e.shiftKey) {
        nextRot = Math.round(nextRot / 45) * 45;
      } else {
        nextRot = Math.round(nextRot);
      }
      if (!dragState.moved && Math.abs(delta) > 1) {
        commitHistory();
        setDragState((d) => (d ? { ...d, moved: true } : null));
      }
      useCircuitStore.getState().updateCanvasText(dragState.id, { rotation: nextRot });
    } else if (dragState.kind === 'designator' && dragState.id) {
      if (!dragState.moved && Math.hypot(dx, dy) > 2) {
        commitHistory();
        setDragState((d) => (d ? { ...d, moved: true } : null));
      }
      updateComponentProperties(
        dragState.id,
        {
          designatorOffsetX: Math.round(dragState.originX + dx),
          designatorOffsetY: Math.round(dragState.originY + dy),
        },
        false
      );
    } else if (dragState.kind === 'component' && dragState.id) {
      if (!dragState.moved && Math.hypot(dx, dy) > 3) {
        commitHistory();
        setDragState((d) => (d ? { ...d, moved: true } : null));
      }
      const rawPt = { x: dragState.originX + dx, y: dragState.originY + dy };
      const otherRefs = components
        .filter(
          (c) =>
            c.id !== dragState.id &&
            (!dragState.groupId || c.groupId !== dragState.groupId) &&
            c.type !== 'breadboard'
        )
        .map((c) => ({ x: c.x, y: c.y }));
      const snap = getSnappedPoint(rawPt, otherRefs);
      setSmartGuides(snap.guides);
      if (dragState.groupId) {
        const anchor = componentsById.get(dragState.id);
        if (anchor) {
          const stepDx = snap.point.x - anchor.x;
          const stepDy = snap.point.y - anchor.y;
          if (stepDx !== 0 || stepDy !== 0) {
            moveGroup(dragState.groupId, stepDx, stepDy, false);
          }
        }
      } else {
        moveComponent(dragState.id, snap.point.x, snap.point.y, false);
      }
    } else if (
      dragState.kind === 'waypoint' &&
      dragState.wireId &&
      dragState.wpIndex !== undefined
    ) {
      const targetWire = wires.find((w) => w.id === dragState.wireId);
      if (!targetWire) return;
      if (!dragState.moved && Math.hypot(dx, dy) > 2) {
        commitHistory();
        setDragState((d) => (d ? { ...d, moved: true } : null));
      }
      const snap = getSnappedPoint(world, snapReferencePoints);
      setSmartGuides(snap.guides);
      const nextWps = [...(targetWire.waypoints ?? [])];
      if (dragState.wpIndex < nextWps.length) {
        nextWps[dragState.wpIndex] = snap.point;
        updateWireWaypoints(targetWire.id, nextWps, false);
      }
    } else if (
      dragState.kind === 'segment' &&
      dragState.wireId &&
      dragState.segIndex !== undefined
    ) {
      const sourcePoly = dragState.originPoints ?? polylineMap[dragState.wireId];
      if (!sourcePoly || sourcePoly.length < 2) return;
      if (!dragState.moved && Math.hypot(dx, dy) > 2) {
        commitHistory();
        setDragState((d) => (d ? { ...d, moved: true } : null));
      }
      const snap = getSnappedPoint(world, snapReferencePoints);
      setSmartGuides(snap.guides);
      const movedWps = moveOrthogonalSegment(
        sourcePoly,
        dragState.segIndex,
        snap.point.x,
        snap.point.y,
        snapToGridEnabled ? GRID_SIZE / 2 : 1
      );
      updateWireWaypoints(dragState.wireId, movedWps, false);
    }
  };

  const handlePointerUp = () => {
    if (dragState?.kind === 'marquee' && marqueeBox) {
      const minX = Math.min(marqueeBox.x1, marqueeBox.x2);
      const maxX = Math.max(marqueeBox.x1, marqueeBox.x2);
      const minY = Math.min(marqueeBox.y1, marqueeBox.y2);
      const maxY = Math.max(marqueeBox.y1, marqueeBox.y2);
      if (maxX - minX > 6 || maxY - minY > 6) {
        const hitIds = components
          .filter((c) => c.x >= minX && c.x <= maxX && c.y >= minY && c.y <= maxY)
          .map((c) => c.id);
        setSelectedComponentIds(hitIds);
      } else {
        clearMultiSelection();
      }
      setMarqueeBox(null);
      if (marqueeMode) setMarqueeMode(false);
    } else if (dragState?.kind === 'designator' && dragState.id && !dragState.moved) {
      setEditingDesignatorId(dragState.id);
      setSelectedCanvasTextId(null);
      setSelection(null);
    }
    setDragState(null);
    setSmartGuides([]);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (textPlacementMode && e.button === 0) {
      e.preventDefault();
      const world = screenToWorld(e.clientX, e.clientY);
      const tx = snapToGridEnabled ? snapToGrid(world.x) : world.x;
      const ty = snapToGridEnabled ? snapToGrid(world.y) : world.y;
      setDraftText({ x: tx, y: ty, value: '' });
      setTextPlacementMode(false);
      setSelection(null);
      return;
    }
    if (e.button === 2 && pendingWireFrom) {
      setPendingWireFrom(null);
      setHoveredWireSnap(null);
      return;
    }
    if (e.button !== 0 && e.button !== 1) return;
    if (pendingWireFrom) {
      if (e.button === 0) {
        const world = screenToWorld(e.clientX, e.clientY);
        let targetSnap = hoveredWireSnap;
        if (!targetSnap) {
          let bestDist = 18;
          for (const w of wires) {
            const poly = polylineMap[w.id];
            if (!poly || poly.length < 2) continue;
            const proj = projectPointToPolyline(world, poly, GRID_SIZE / 2);
            if (proj && proj.distance <= bestDist) {
              bestDist = proj.distance;
              targetSnap = { wireId: w.id, x: proj.point.x, y: proj.point.y };
            }
          }
        }
        if (targetSnap) {
          connectWireToWirePoint(
            pendingWireFrom,
            targetSnap.wireId,
            targetSnap.x,
            targetSnap.y,
            pendingWaypoints.length > 0 ? pendingWaypoints : undefined
          );
          setHoveredWireSnap(null);
          return;
        }
        addPendingWaypoint(world);
      } else {
        setPendingWireFrom(null);
        setHoveredWireSnap(null);
      }
      return;
    }
    setSelectedCanvasTextId(null);
    setEditingDesignatorId(null);
    if (e.button === 0 && (marqueeMode || e.shiftKey)) {
      const world = screenToWorld(e.clientX, e.clientY);
      setSelection(null);
      setMarqueeBox({ x1: world.x, y1: world.y, x2: world.x, y2: world.y });
      setDragState({
        kind: 'marquee',
        startClientX: e.clientX,
        startClientY: e.clientY,
        originX: world.x,
        originY: world.y,
        moved: false,
      });
      return;
    }
    setSelection(null);
    setDragState({
      kind: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: view.x,
      originY: view.y,
      moved: false,
    });
  };

  const handleComponentPointerDown = (e: React.PointerEvent<SVGGElement>, comp: CircuitComponent) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    if (pendingWireFrom) {
      setPendingWireFrom(null);
      return;
    }
    setSelectedCanvasTextId(null);
    setEditingDesignatorId(null);
    if (e.shiftKey) {
      toggleSelectComponent(comp.id);
      return;
    }
    setSelection({ kind: 'component', id: comp.id }, 'canvas');
    setDragState({
      kind: 'component',
      id: comp.id,
      groupId: comp.groupId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: comp.x,
      originY: comp.y,
      moved: false,
    });
  };

  const handlePinClick = (e: React.MouseEvent, endpoint: WireEndpoint) => {
    e.stopPropagation();
    if (!pendingWireFrom) {
      setPendingWireFrom(endpoint);
      return;
    }
    if (
      pendingWireFrom.componentId === endpoint.componentId &&
      pendingWireFrom.pin === endpoint.pin
    ) {
      setPendingWireFrom(null);
      return;
    }
    addWire(
      pendingWireFrom,
      endpoint,
      pendingWaypoints.length > 0 ? pendingWaypoints : undefined
    );
  };

  const handleWireHoverPoint = useCallback(
    (wireId: string, clientX: number, clientY: number) => {
      if (!pendingWireFrom) {
        if (hoveredWireSnap) setHoveredWireSnap(null);
        return;
      }
      const poly = polylineMap[wireId];
      if (!poly || poly.length < 2) return;
      const world = screenToWorld(clientX, clientY);
      const proj = projectPointToPolyline(world, poly, GRID_SIZE / 2);
      if (proj && proj.distance <= 18) {
        setHoveredWireSnap({ wireId, x: proj.point.x, y: proj.point.y });
      } else {
        setHoveredWireSnap(null);
      }
    },
    [hoveredWireSnap, pendingWireFrom, polylineMap, screenToWorld]
  );

  const handleWirePointClick = useCallback(
    (e: React.MouseEvent | React.PointerEvent, wireId: string, clientX: number, clientY: number) => {
      if (!pendingWireFrom) return;
      e.stopPropagation();
      const poly = polylineMap[wireId];
      const world = screenToWorld(clientX, clientY);
      const proj = poly ? projectPointToPolyline(world, poly, GRID_SIZE / 2) : null;
      const pt = proj ? proj.point : { x: snapToGridEnabled ? snapToGrid(world.x) : world.x, y: snapToGridEnabled ? snapToGrid(world.y) : world.y };
      connectWireToWirePoint(
        pendingWireFrom,
        wireId,
        pt.x,
        pt.y,
        pendingWaypoints.length > 0 ? pendingWaypoints : undefined
      );
      setHoveredWireSnap(null);
    },
    [connectWireToWirePoint, pendingWaypoints, pendingWireFrom, polylineMap, screenToWorld, snapToGridEnabled]
  );

  const handleWireDoubleClick = useCallback(
    (e: React.MouseEvent, wireId: string, clientX: number, clientY: number) => {
      e.stopPropagation();
      const world = screenToWorld(clientX, clientY);
      const poly = polylineMap[wireId];
      const proj = poly ? projectPointToPolyline(world, poly, GRID_SIZE / 2) : null;
      const pt = proj ? proj.point : { x: snapToGridEnabled ? snapToGrid(world.x) : world.x, y: snapToGridEnabled ? snapToGrid(world.y) : world.y };
      insertJunctionOnWire(wireId, pt.x, pt.y, true);
    },
    [insertJunctionOnWire, polylineMap, screenToWorld]
  );

  const handleWaypointPointerDown = (e: React.PointerEvent, wireId: string, wpIndex: number) => {
    if (e.button !== 0) return;
    const wire = wires.find((w) => w.id === wireId);
    const wp = wire?.waypoints?.[wpIndex];
    if (!wp) return;
    setSelection({ kind: 'wire', id: wireId });
    setDragState({
      kind: 'waypoint',
      wireId,
      wpIndex,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: wp.x,
      originY: wp.y,
      moved: false,
    });
  };

  const handleWaypointDoubleClick = (e: React.MouseEvent, wireId: string, wpIndex: number) => {
    e.stopPropagation();
    const wire = wires.find((w) => w.id === wireId);
    if (!wire?.waypoints) return;
    const nextWps = wire.waypoints.filter((_, idx) => idx !== wpIndex);
    updateWireWaypoints(wireId, nextWps.length > 0 ? nextWps : undefined, true);
  };

  const handleInsertWaypoint = (
    e: React.PointerEvent,
    wireId: string,
    insertIndex: number,
    pt: { x: number; y: number }
  ) => {
    if (e.button !== 0) return;
    const wire = wires.find((w) => w.id === wireId);
    if (!wire) return;
    const snapped = { x: snapToGridEnabled ? snapToGrid(pt.x) : pt.x, y: snapToGridEnabled ? snapToGrid(pt.y) : pt.y };
    const nextWps = [...(wire.waypoints ?? [])];
    nextWps.splice(insertIndex, 0, snapped);
    updateWireWaypoints(wireId, nextWps, true);
    setSelection({ kind: 'wire', id: wireId });
    setDragState({
      kind: 'waypoint',
      wireId,
      wpIndex: insertIndex,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: snapped.x,
      originY: snapped.y,
      moved: true,
    });
  };

  const handleSegmentPointerDown = (
    e: React.PointerEvent,
    wireId: string,
    segIndex: number
  ) => {
    if (e.button !== 0) return;
    const poly = polylineMap[wireId];
    const originPoints = poly ? poly.map((pt) => ({ x: pt.x, y: pt.y })) : undefined;
    setSelection({ kind: 'wire', id: wireId });
    setDragState({
      kind: 'segment',
      wireId,
      segIndex,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: 0,
      originY: 0,
      originPoints,
      moved: false,
    });
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mouseWorldX = (e.clientX - rect.left) / view.zoom + view.x;
    const mouseWorldY = (e.clientY - rect.top) / view.zoom + view.y;
    setView((prev) => {
      const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, prev.zoom * factor));
      return {
        zoom: nextZoom,
        x: mouseWorldX - (e.clientX - rect.left) / nextZoom,
        y: mouseWorldY - (e.clientY - rect.top) / nextZoom,
      };
    });
  };

  const handleDrop = (e: React.DragEvent<SVGSVGElement>) => {
    e.preventDefault();
    const world = screenToWorld(e.clientX, e.clientY);
    const dropX = snapToGridEnabled ? snapToGrid(world.x) : world.x;
    const dropY = snapToGridEnabled ? snapToGrid(world.y) : world.y;
    const groupTplId = e.dataTransfer.getData('application/machky-group');
    if (groupTplId) {
      insertGroupTemplate(groupTplId, dropX, dropY);
      return;
    }
    const type = e.dataTransfer.getData('application/machky-component') as ComponentType;
    if (!type || !(type in COMPONENT_DEFS)) return;
    addComponent(type, dropX, dropY);
  };

  const handleDragOver = (e: React.DragEvent<SVGSVGElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  // Pending wire preview path
  const pendingPreviewPath = useMemo(() => {
    if (!pendingWireFrom || !cursorWorld) return null;
    const comp = componentsById.get(pendingWireFrom.componentId);
    if (!comp) return null;
    const start = getPinWorldPosition(comp, pendingWireFrom.pin);
    if (!start) return null;
    const endPt = hoveredWireSnap
      ? { x: hoveredWireSnap.x, y: hoveredWireSnap.y }
      : { x: snapToGridEnabled ? snapToGrid(cursorWorld.x) : cursorWorld.x, y: snapToGridEnabled ? snapToGrid(cursorWorld.y) : cursorWorld.y };
    if (pendingWaypoints.length > 0) {
      return pointsToRoundedPath(buildWaypointPoints([start, ...pendingWaypoints, endPt]));
    }
    return buildOrthogonalPath(start, {
      ...endPt,
      dirX: 0,
      dirY: 0,
    });
  }, [componentsById, cursorWorld, hoveredWireSnap, pendingWaypoints, pendingWireFrom]);

  const zoomPercent = Math.round(view.zoom * 100);
  const warningsCount = simulationResult?.warnings.length ?? 0;
  const selectedCanvasText = canvasTexts.find((item) => item.id === selectedCanvasTextId) ?? null;
  const componentAuditWarnings = useMemo(() => {
    const warnings: string[] = [];
    for (const comp of components) {
      const props = comp.properties;
      if (comp.type === 'resistor' && props.resistance === undefined) warnings.push(`${comp.id}: thiếu điện trở`);
      if (comp.type === 'capacitor' && props.capacitance === undefined) warnings.push(`${comp.id}: thiếu điện dung`);
      if (comp.type === 'led_matrix_custom' && (props.matrixRows === undefined || props.matrixCols === undefined)) warnings.push(`${comp.id}: chưa cấu hình kích thước ma trận`);
      if ((comp.type === 'battery_9v' || comp.type === 'battery_aa') && props.voltage === undefined) warnings.push(`${comp.id}: thiếu điện áp nguồn`);
      if (comp.type === 'ac_source_1p' && (props.voltage === undefined || props.frequency === undefined)) warnings.push(`${comp.id}: thiếu điện áp/tần số AC`);
      if (comp.type === 'relay' || comp.type === 'contactor') {
        if (props.coilVoltage === undefined) warnings.push(`${comp.id}: thiếu điện áp cuộn hút`);
      }
    }
    return warnings;
  }, [components]);

  return (
    <div
      ref={canvasBoxRef}
      className="relative flex-1 min-h-0 h-full overflow-hidden bg-slate-50 dark:bg-slate-950 select-none"
      data-testid="circuit-canvas-container"
      data-simulating={isSimulating ? 'true' : 'false'}
      data-component-count={components.length}
      data-wire-count={wires.length}
      data-warning-count={warningsCount}
    >
      <svg
        ref={svgRef}
        className={`w-full h-full touch-none ${
          dragState?.kind === 'pan'
            ? 'cursor-grabbing'
            : marqueeMode
              ? 'cursor-crosshair'
              : textPlacementMode
                ? 'cursor-text'
                : pendingWireFrom
                  ? 'cursor-crosshair'
                  : 'cursor-default'
        }`}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          handlePointerUp();
          setCursorWorld(null);
        }}
        onWheel={handleWheel}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onContextMenu={(e) => {
          if (pendingWireFrom) {
            e.preventDefault();
            setPendingWireFrom(null);
          }
        }}
        aria-label="Vùng vẽ mạch điện"
      >
        <defs>
          <pattern id="grid-dots" width={GRID_SIZE} height={GRID_SIZE} patternUnits="userSpaceOnUse">
            <circle cx={1} cy={1} r={1} className="fill-slate-300/80 dark:fill-slate-700/80" />
          </pattern>
          <pattern id="grid-lines" width={GRID_SIZE} height={GRID_SIZE} patternUnits="userSpaceOnUse">
            <path d={`M ${GRID_SIZE} 0 L 0 0 0 ${GRID_SIZE}`} fill="none" className="stroke-slate-200/90 dark:stroke-slate-800/80" strokeWidth={1} />
          </pattern>
          <pattern id="grid-dashed" width={GRID_SIZE} height={GRID_SIZE} patternUnits="userSpaceOnUse">
            <path d={`M ${GRID_SIZE} 0 L 0 0 0 ${GRID_SIZE}`} fill="none" className="stroke-slate-300/90 dark:stroke-slate-700/90" strokeWidth={1} strokeDasharray="3 3" />
          </pattern>
        </defs>

        <g transform={`scale(${view.zoom}) translate(${-view.x}, ${-view.y})`}>
          {/* Infinite-feeling blueprint grid */}
          {gridMode !== 'hidden' && (
            <rect
              x={-4000}
              y={-4000}
              width={8000}
              height={8000}
              fill={`url(#grid-${gridMode})`}
            />
          )}

          {/* Wires layer with automatic jump-arc bridges */}
          <g>
            {wires.map((wire) => (
              <WireRenderer
                key={wire.id}
                wire={wire}
                componentsById={componentsById}
                points={polylineMap[wire.id]}
                bridges={bridgesByWireId[wire.id]}
                isSelected={selection?.kind === 'wire' && selection.id === wire.id}
                isSimulating={isSimulating}
                simResult={simulationResult?.wires[wire.id]}
                onSelect={(id) => setSelection({ kind: 'wire', id })}
                isWiringMode={Boolean(pendingWireFrom)}
                onWireHoverPoint={handleWireHoverPoint}
                onWireHoverLeave={(id) => {
                  if (hoveredWireSnap?.wireId === id) setHoveredWireSnap(null);
                }}
                onWirePointClick={handleWirePointClick}
                onWireDoubleClick={handleWireDoubleClick}
                onWaypointPointerDown={handleWaypointPointerDown}
                onWaypointDoubleClick={handleWaypointDoubleClick}
                onInsertWaypoint={handleInsertWaypoint}
                onSegmentPointerDown={handleSegmentPointerDown}
              />
            ))}
          </g>

          {/* Smart alignment guides while dragging/routing */}
          {smartGuides.length > 0 && (
            <g className="pointer-events-none" aria-hidden="true">
              {smartGuides.map((g, idx) =>
                g.axis === 'x' ? (
                  <line
                    key={`gx-${idx}`}
                    x1={g.value}
                    y1={g.from}
                    x2={g.value}
                    y2={g.to}
                    stroke="#0284c7"
                    strokeWidth={1.2}
                    strokeDasharray="4 4"
                    opacity={0.75}
                  />
                ) : (
                  <line
                    key={`gy-${idx}`}
                    x1={g.from}
                    y1={g.value}
                    x2={g.to}
                    y2={g.value}
                    stroke="#0284c7"
                    strokeWidth={1.2}
                    strokeDasharray="4 4"
                    opacity={0.75}
                  />
                )
              )}
            </g>
          )}

          {/* Khung quét chọn nhiều linh kiện (Marquee box) */}
          {marqueeBox && (
            <rect
              data-testid="marquee-select-box"
              x={Math.min(marqueeBox.x1, marqueeBox.x2)}
              y={Math.min(marqueeBox.y1, marqueeBox.y2)}
              width={Math.abs(marqueeBox.x2 - marqueeBox.x1)}
              height={Math.abs(marqueeBox.y2 - marqueeBox.y1)}
              fill="rgba(14, 165, 233, 0.12)"
              stroke="#0284c7"
              strokeWidth={1.5 / view.zoom}
              strokeDasharray={`${5 / view.zoom} ${4 / view.zoom}`}
              pointerEvents="none"
            />
          )}

          {/* Clickable crossings: bridge (unconnected) <-> solid junction dot (connected) */}
          <g>
            {allCrossings.map((cr, idx) => (
              <g
                key={`cr-${cr.wireA}-${cr.wireB}-${idx}`}
                transform={`translate(${cr.x}, ${cr.y})`}
                className="cursor-pointer group"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleJunction(cr.x, cr.y, cr.wireA, cr.wireB);
                }}
              >
                <title>
                  {cr.hasJunction
                    ? 'Chấm nối điện (nhấn để tách thành cầu nhảy)'
                    : 'Hai dây không nối nhau (nhấn để tạo chấm nối điện)'}
                </title>
                <circle r={9} fill="transparent" />
                {cr.hasJunction ? (
                  <circle
                    r={4.8}
                    className="fill-slate-900 stroke-white dark:fill-slate-100 dark:stroke-slate-900"
                    strokeWidth={1.6}
                  />
                ) : (
                  <circle
                    r={6}
                    fill="none"
                    stroke="#0284c7"
                    strokeWidth={1.4}
                    strokeDasharray="2 2"
                    className="opacity-0 group-hover:opacity-90 transition-opacity"
                  />
                )}
              </g>
            ))}
          </g>

          {/* Pending wire preview & placed manual bend points */}
          {hoveredWireSnap && pendingWireFrom && (
            <g className="pointer-events-none" transform={`translate(${hoveredWireSnap.x}, ${hoveredWireSnap.y})`}>
              <circle r={11} fill="#0284c7" fillOpacity={0.22} />
              <circle r={5.5} fill="#0284c7" stroke="#ffffff" strokeWidth={2} />
            </g>
          )}
          {pendingPreviewPath && (
            <g className="pointer-events-none">
              <path
                d={pendingPreviewPath}
                fill="none"
                stroke={activeWireColor}
                strokeWidth={3}
                strokeDasharray="6 4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="opacity-85"
              />
              {pendingWaypoints.map((pt, idx) => (
                <circle
                  key={`pwp-${idx}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={4.5}
                  fill="#0284c7"
                  stroke="#ffffff"
                  strokeWidth={1.8}
                />
              ))}
            </g>
          )}

          {/* Group bounding boxes layer */}
          {groupBoxes.length > 0 && (
            <g className="pointer-events-none" aria-hidden="true">
              {groupBoxes.map((box) => (
                <g key={`grp-${box.id}`}>
                  <rect
                    x={box.x}
                    y={box.y}
                    width={box.width}
                    height={box.height}
                    rx={12}
                    fill="#6366f1"
                    fillOpacity={0.04}
                    stroke="#6366f1"
                    strokeWidth={1.5}
                    strokeDasharray="6 4"
                  />
                  <text
                    x={box.x + 10}
                    y={box.y + 13}
                    fontSize={10}
                    fontWeight={700}
                    className="fill-indigo-600 dark:fill-indigo-400 select-none"
                  >
                    {box.name}
                  </text>
                </g>
              ))}
            </g>
          )}

          {/* Components layer */}
          <g>
            {components.map((comp) => {
              const def = COMPONENT_DEFS[comp.type];
              if (!def) return null;
              const isMultiSelected = selectedComponentIds.includes(comp.id);
              const isSelected =
                (selection?.kind === 'component' && selection.id === comp.id) || isMultiSelected;
              const simRes = simulationResult?.components[comp.id];
              const compScale = comp.scale ?? 1;
              const frameSize = getComponentFrameSize(comp, def);
              const activePins = getComponentPins(comp, def.pins);
              const isFullPinout = getComponentPinMode(comp) === 'full';

              return (
                <g
                  key={comp.id}
                  transform={`translate(${comp.x}, ${comp.y})`}
                  data-testid={`component-${comp.id}`}
                >
                  {/* Rotated & scaled symbol */}
                  <g
                    transform={`rotate(${comp.rotation}) scale(${compScale})`}
                    onPointerDown={(e) => handleComponentPointerDown(e, comp)}
                    className="cursor-move"
                  >
                    {isSelected && (
                      <rect
                        x={-frameSize.width / 2 - 10}
                        y={-frameSize.height / 2 - 10}
                        width={frameSize.width + 20}
                        height={frameSize.height + 20}
                        rx={10}
                        fill={isMultiSelected ? '#6366f1' : '#0284c7'}
                        fillOpacity={0.08}
                        stroke={isMultiSelected ? '#6366f1' : '#0284c7'}
                        strokeWidth={1.5 / compScale}
                        strokeDasharray="5 3"
                        className="pointer-events-none"
                      />
                    )}
                    {showThermalOverlay &&
                      isSimulating &&
                      simRes?.temperatureC !== undefined &&
                      (simRes.temperatureC >= 26 || comp.type === 'ntc') && (() => {
                        const tColor = getTemperatureColor(simRes.temperatureC);
                        const intensity = Math.min(0.42, Math.max(0.12, (simRes.temperatureC - 24) / 140));
                        return (
                          <rect
                            x={-frameSize.width / 2 - 12}
                            y={-frameSize.height / 2 - 12}
                            width={frameSize.width + 24}
                            height={frameSize.height + 24}
                            rx={14}
                            fill={tColor}
                            fillOpacity={intensity}
                            stroke={tColor}
                            strokeOpacity={Math.min(0.85, intensity * 1.9)}
                            strokeWidth={1.6 / compScale}
                            className="pointer-events-none"
                          />
                        );
                      })()}
                    <PartSymbol
                      component={comp}
                      simResult={simRes}
                      mcuState={mcuPinSnapshot[comp.id]}
                      isSimulating={isSimulating}
                      onToggleSwitch={toggleSwitch}
                      onPushDown={(id) => updateComponentProperties(id, { closed: true }, false)}
                      onPushUp={(id) => updateComponentProperties(id, { closed: false }, false)}
                    />
                  </g>

                  {/* Huy hiệu nhiệt độ nổi ở góc trên phải halo để không đè nhãn PCB */}
                  {showThermalOverlay &&
                    isSimulating &&
                    simRes?.temperatureC !== undefined &&
                    (simRes.temperatureC >= 26 || comp.type === 'ntc') && (() => {
                      const tColor = getTemperatureColor(simRes.temperatureC);
                      const pillX = (frameSize.width / 2) * compScale - 10;
                      const pillY = -(frameSize.height / 2) * compScale - 22;
                      return (
                        <g transform={`translate(${pillX}, ${pillY})`} className="pointer-events-none">
                          <rect
                            x={-21}
                            y={-8.5}
                            width={42}
                            height={15}
                            rx={5}
                            fill={tColor}
                            fillOpacity={0.95}
                            stroke="#ffffff"
                            strokeWidth={1}
                            strokeOpacity={0.85}
                          />
                          <text
                            x={0}
                            y={2.5}
                            textAnchor="middle"
                            fontSize={9.5}
                            fontWeight={700}
                            fill="#ffffff"
                            className="font-mono tabular-nums select-none"
                          >
                            {Math.round(simRes.temperatureC)}°C
                          </text>
                        </g>
                      );
                    })()}

                  {/* Unrotated compact live readout label during simulation */}
                  {isSimulating &&
                    simRes &&
                    comp.type !== 'multimeter' &&
                    comp.type !== 'breadboard' &&
                    comp.type !== 'breadboard_large' &&
                    comp.type !== 'wire_junction' &&
                    comp.type !== 'oscilloscope' &&
                    comp.type !== 'mcu' &&
                    comp.type !== 'lcd_16x2' &&
                    comp.type !== 'ac_source_1p' &&
                    comp.type !== 'ac_source_3p' && (() => {
                      const rotMod = ((comp.rotation % 180) + 180) % 180;
                      const halfH = ((rotMod === 90 ? frameSize.width : frameSize.height) / 2) * compScale;
                      let maxBottomPinY = halfH;
                      let hasBottomPin = false;
                      for (const p of activePins) {
                        const wp = getPinWorldPosition(comp, p.id);
                        if (!wp) continue;
                        if (wp.dirY > 0) hasBottomPin = true;
                        const ly = wp.y - comp.y;
                        if (ly > maxBottomPinY) maxBottomPinY = ly;
                      }
                      const liveLabelY =
                        comp.type === 'led'
                          ? halfH + 32
                          : hasBottomPin
                            ? Math.max(halfH + 24, maxBottomPinY + 19)
                            : halfH + 22;
                      return (
                    <g
                      transform={`translate(0, ${liveLabelY})`}
                      className="pointer-events-none"
                    >
                      <text
                        x={0}
                        y={0}
                        textAnchor="middle"
                        fontSize={10.5}
                        fontWeight={600}
                        style={{ paintOrder: 'stroke' }}
                        className={`font-mono select-none stroke-slate-50 stroke-[3.5px] dark:stroke-slate-950 ${
                          simRes.status === 'overcurrent' ||
                          simRes.status === 'short_circuit' ||
                          simRes.status === 'tripped' ||
                          simRes.status === 'burned' ||
                          simRes.thermalState === 'overheated'
                            ? 'fill-red-600 dark:fill-red-400'
                            : simRes.status === 'on' ||
                                simRes.status === 'saturated' ||
                                simRes.status === 'active' ||
                                simRes.status === 'high' ||
                                simRes.status === 'energized' ||
                                simRes.status === 'running' ||
                                simRes.status === 'transmitting' ||
                                simRes.status === 'receiving'
                              ? 'fill-emerald-700 dark:fill-emerald-400'
                              : simRes.status === 'reverse_biased' ||
                                  simRes.status === 'phase_loss' ||
                                  simRes.thermalState === 'warm'
                                ? 'fill-amber-600 dark:fill-amber-400'
                                : 'fill-slate-500 dark:fill-slate-400'
                        }`}
                      >
                        {simRes.status === 'burned'
                          ? comp.type.startsWith('motor_')
                            ? 'CHÁY CUỘN DÂY!'
                            : 'ĐÃ CHÁY!'
                          : simRes.thermalState === 'overheated'
                            ? comp.type.startsWith('motor_')
                              ? 'QUÁ NHIỆT!'
                              : 'QUÁ CÔNG SUẤT!'
                            : simRes.status === 'tripped'
                          ? comp.type === 'rccb'
                            ? 'RCCB NHẢY!'
                            : comp.type === 'overload_relay'
                              ? 'QUÁ TẢI (NHẢY)'
                              : 'CB ĐÃ NHẢY!'
                          : simRes.status === 'phase_loss'
                            ? 'MẤT PHA!'
                            : simRes.status === 'overcurrent'
                              ? `QUÁ DÒNG · ${formatCurrent(simRes.current)}`
                              : simRes.status === 'short_circuit'
                                ? 'NGẮN MẠCH!'
                                : simRes.status === 'reverse_biased'
                                  ? 'NGƯỢC CỰC'
                                  : comp.type === 'fuse'
                                    ? comp.properties.blown
                                      ? 'ĐỨT CẦU CHÌ'
                                      : `${formatCurrent(simRes.current)}`
                                    : comp.type === 'rccb'
                                      ? simRes.status === 'closed'
                                        ? `BẬT · ${simRes.current.toFixed(2)}A`
                                        : 'NGẮT'
                                      : comp.type === 'overload_relay'
                                        ? `NC ĐÓNG · ${simRes.current.toFixed(2)}A`
                                        : comp.type === 'ssr'
                                          ? simRes.coilEnergized
                                            ? 'KÍCH AC'
                                            : 'NGẮT'
                                          : comp.type === 'timer_relay'
                                            ? simRes.status === 'active' || simRes.coilEnergized
                                              ? 'ĐÓNG'
                                              : 'CHỜ TRỄ'
                                            : comp.type === 'limit_switch'
                                              ? comp.properties.closed
                                                ? 'NO ĐÓNG'
                                                : 'NC ĐÓNG'
                                              : comp.type === 'ic_555'
                                                ? simRes.logicOutput
                                                  ? 'XUNG CAO (5V)'
                                                  : 'XUNG THẤP (0V)'
                                                : comp.type === 'reg_78xx'
                                                  ? `ỔN ÁP ${comp.properties.outputVoltage ?? 5}V`
                                                  : comp.type === 'scr'
                                                    ? comp.properties.latched || simRes.status === 'on'
                                                      ? 'ĐÃ CHỐT (ON)'
                                                      : 'CHỜ KÍCH'
                                                    : comp.type === 'triac'
                                                      ? simRes.status === 'on' || simRes.status === 'active'
                                                        ? 'DẪN AC'
                                                        : 'NGẮT'
                                                      : comp.type === 'mosfet_n'
                                                        ? simRes.status === 'on' || simRes.status === 'saturated' || simRes.status === 'active'
                                                          ? `MỞ (ON) · ${formatCurrent(simRes.current)}`
                                                          : 'NGẮT'
                                                        : comp.type === 'optocoupler'
                                                          ? simRes.status === 'on' || simRes.status === 'active' || simRes.status === 'saturated'
                                                            ? 'CÁCH LY ON'
                                                            : 'OFF'
                                                            : comp.type === 'ntc'
                                                              ? `${Math.round(simRes.temperatureC ?? comp.properties.temperatureC ?? 25)}°C · ${formatCurrent(simRes.current)}`
                                                              : comp.type === 'rf_tx'
                                    ? simRes.wirelessActive
                                      ? `PHÁT CH${comp.properties.channel ?? 1}`
                                      : 'CHỜ'
                                    : comp.type === 'rf_rx'
                                      ? simRes.wirelessActive
                                        ? `NHẬN #${simRes.receivedCode ?? 0}`
                                        : 'OUT 0V'
                                      : comp.type === 'motor_dc'
                                        ? simRes.motorDirection === 'cw'
                                          ? (comp.properties.motorHead ?? 'none') !== 'none'
                                            ? `THUẬN · ${(simRes.pressureBar ?? 0).toFixed(1)} bar`
                                            : `THUẬN · ${simRes.actualRpm ?? 0} RPM`
                                          : simRes.motorDirection === 'ccw'
                                            ? (comp.properties.motorHead ?? 'none') !== 'none'
                                              ? `NGƯỢC · ${(simRes.pressureBar ?? 0).toFixed(1)} bar`
                                              : `NGƯỢC · ${simRes.actualRpm ?? 0} RPM`
                                            : 'DỪNG'
                                        : comp.type === 'water_tank'
                                          ? `${Math.round(simRes.waterLevelPct ?? comp.properties.waterLevelPct ?? 70)}% · ${(simRes.pressureBar ?? 0).toFixed(2)} bar`
                                          : comp.type === 'underground_tank'
                                            ? comp.properties.infiniteSource !== false
                                              ? '∞ Vô cực · Bể ngầm'
                                              : `${Math.round(simRes.waterLevelPct ?? comp.properties.waterLevelPct ?? 85)}% · Bể ngầm`
                                            : comp.type === 'solenoid_valve'
                                              ? simRes.valveOpen
                                                ? `MỞ · ${(simRes.pressureBar ?? 0).toFixed(2)} bar`
                                                : 'ĐÓNG'
                                              : comp.type === 'sprinkler_valve'
                                                ? (simRes.flowRateLph ?? 0) > 0.5
                                                  ? `${Math.round(simRes.flowRateLph ?? 0)} L/h · ${(simRes.pressureBar ?? 0).toFixed(2)} bar`
                                                  : 'KHÔNG ÁP'
                                                : comp.type === 'buzzer'
                                                ? simRes.buzzerFreq
                                                  ? `KÊU · ${Math.round(simRes.buzzerFreq)}Hz`
                                                  : 'IM'
                                                : comp.type === 'speaker'
                                                  ? (() => {
                                                      const spec = SPEAKER_BAND_SPECS[simRes.speakerBand ?? comp.properties.speakerBand ?? 'mid'];
                                                      const freqTxt = spec.centerFreqHz >= 1000
                                                        ? `${(spec.centerFreqHz / 1000).toFixed(1)}kHz`
                                                        : `${spec.centerFreqHz}Hz`;
                                                      return (simRes.speakerVolume ?? 0) > 0.02
                                                        ? `${spec.shortLabel} · ${freqTxt}`
                                                        : 'TẮT';
                                                    })()
                                                  : comp.type === 'servo'
                                                    ? `GÓC ${Math.round(simRes.servoAngle ?? 90)}°`
                                                  : comp.type === 'ultrasonic'
                                                    ? `${Math.round(simRes.distanceCm ?? comp.properties.distanceCm ?? 120)} cm · ${Math.max(0, (simRes.pinVoltages.echo ?? 0) - (simRes.pinVoltages.gnd ?? 0)).toFixed(1)}V`
                                                    : comp.type === 'ldr' && (simRes.coupledLight ?? 0) > 0
                                                      ? `+${Math.round(simRes.coupledLight ?? 0)}% · ${formatCurrent(simRes.current)}`
                                                      : comp.type === 'relay' || comp.type === 'contactor'
                                                        ? simRes.coilEnergized
                                                          ? 'HÚT (ON)'
                                                          : 'NHẢ (OFF)'
                                                        : comp.type === 'motor_1p' || comp.type === 'motor_3p'
                                                          ? simRes.status === 'running'
                                                            ? comp.properties.motorHead === 'pump'
                                                              ? (simRes.pressureBar ?? 0) > 0.05
                                                                ? `BƠM · ${(simRes.pressureBar ?? 0).toFixed(1)} bar`
                                                                : 'KHÔNG NƯỚC (IN)'
                                                              : `${simRes.actualRpm ?? 0} RPM · ${simRes.current.toFixed(2)}A`
                                                            : 'DỪNG'
                                                          : comp.type === 'transformer'
                                                            ? simRes.secondaryVoltage
                                                              ? `THỨ CẤP: ${simRes.secondaryVoltage.toFixed(1)}V~`
                                                              : 'KHÔNG ÁP'
                                                      : comp.type === 'cb_1p' || comp.type === 'cb_3p'
                                                        ? simRes.status === 'closed'
                                                          ? `ĐÓNG · ${simRes.current.toFixed(2)} A`
                                                          : 'NGẮT'
                                                        : comp.type === 'npn' || comp.type === 'pnp'
                                                          ? simRes.status === 'saturated'
                                                            ? `BÃO HÒA · ${formatCurrent(simRes.current)}`
                                                            : simRes.status === 'active'
                                                              ? `KHUẾCH ĐẠI · ${formatCurrent(simRes.current)}`
                                                              : 'NGẮT (OFF)'
                                                          : comp.type === 'capacitor'
                                                            ? simRes.status === 'charging'
                                                              ? `NẠP · ${formatCurrent(simRes.current)}`
                                                              : simRes.status === 'discharging'
                                                                ? `XẢ · ${formatCurrent(simRes.current)}`
                                                                : 'ỔN ĐỊNH'
                                                            : comp.type === 'logic_and' ||
                                                                comp.type === 'logic_or' ||
                                                                comp.type === 'logic_not' ||
                                                                comp.type === 'logic_nand' ||
                                                                comp.type === 'logic_nor' ||
                                                                comp.type === 'logic_xor'
                                                              ? simRes.logicOutput
                                                                ? 'RA: CAO (5V)'
                                                                : 'RA: THẤP (0V)'
                                                              : comp.type === 'switch' || comp.type === 'push_button'
                                                                ? simRes.status === 'closed'
                                                                  ? `ĐÓNG · ${formatCurrent(simRes.current)}`
                                                                  : 'MẠCH HỞ'
                                                                : formatCurrent(simRes.current)}
                      </text>
                    </g>
                      );
                    })()}

                  {/* Clickable connection pins in world-oriented coordinates */}
                  {activePins.map((pin) => {
                    const pos = getPinWorldPosition(comp, pin.id);
                    if (!pos) return null;
                    const lx = pos.x - comp.x;
                    const ly = pos.y - comp.y;
                    const pinKey = `${comp.id}:${pin.id}`;
                    const pinRole = resolvePinRole(pin);
                    const isHovered = hoveredPin === pinKey;
                    const isSource =
                      pendingWireFrom?.componentId === comp.id &&
                      pendingWireFrom?.pin === pin.id;
                    const isWireConnected = wires.some(
                      (w) =>
                        (w.from.componentId === comp.id && w.from.pin === pin.id) ||
                        (w.to.componentId === comp.id && w.to.pin === pin.id)
                    );
                    const isBreadboard =
                      comp.type === 'breadboard' ||
                      comp.type === 'breadboard_large';
                    const isJunction = comp.type === 'wire_junction';
                    const isMcu =
                      comp.type === 'mcu' ||
                      comp.type === 'arduino_uno' ||
                      def.category === 'connectors' ||
                      (isFullPinout &&
                        (Boolean(getFullPinoutSpec(comp.type)?.twoColumn) ||
                          comp.type === 'oled_ssd1306'));
                    const shortLabel =
                      pin.id === 'anode' ? 'A' : pin.id === 'cathode' ? 'K' : pin.label;
                    const labelX = Math.abs(pos.dirX) > 0 ? 0 : 12;
                    const labelY = Math.abs(pos.dirX) > 0 ? -11 : 3;

                    const isFluid = isFluidPin(comp.type, pin.id);
                    const hideInactivePumpPin =
                      (pin.id === 'p_out' || pin.id === 'p_in') &&
                      comp.properties.motorHead !== 'pump' &&
                      !isWireConnected &&
                      !isHovered &&
                      !isSource &&
                      !pendingWireFrom;
                    if (hideInactivePumpPin) return null;

                    return (
                      <g
                        key={pin.id}
                        transform={`translate(${lx}, ${ly})`}
                        onClick={(e) => {
                          if (isJunction && !pendingWireFrom) {
                            e.stopPropagation();
                            setSelection({ kind: 'component', id: comp.id }, 'canvas');
                            return;
                          }
                          handlePinClick(e, { componentId: comp.id, pin: pin.id });
                        }}
                        onDoubleClick={(e) => {
                          if (isJunction) {
                            e.stopPropagation();
                            setPendingWireFrom({ componentId: comp.id, pin: pin.id });
                          }
                        }}
                        onPointerDown={(e) => {
                          // Khi không trong chế độ nối dây, để Nút nối nhận thao tác chọn và kéo thả như linh kiện thường
                          if (isJunction && !pendingWireFrom) {
                            return;
                          }
                          e.stopPropagation();
                        }}
                        onPointerEnter={() => setHoveredPin(pinKey)}
                        onPointerLeave={() => setHoveredPin(null)}
                        className={isJunction && !pendingWireFrom ? 'cursor-move' : 'cursor-crosshair'}
                        role="button"
                        tabIndex={isBreadboard ? -1 : 0}
                        aria-label={
                          isJunction
                            ? `Nút nối ${comp.id} (kéo để di chuyển, nhấp đúp để nối dây)`
                            : `Chân ${pin.label} của ${comp.properties.label || comp.id}`
                        }
                      >
                        <circle r={isBreadboard ? 7 : isJunction ? 12 : 13} fill="transparent" />
                        {(isHovered || isSource || (isJunction && isSelected)) && (
                          <circle
                            r={isBreadboard ? 7 : isJunction ? 10.5 : 10}
                            fill={isSource ? '#0284c7' : isJunction && isSelected ? '#0284c7' : '#38bdf8'}
                            fillOpacity={isJunction && isSelected ? 0.28 : 0.32}
                            stroke={isJunction && isSelected ? '#0284c7' : 'none'}
                            strokeWidth={isJunction && isSelected ? 1.8 : 0}
                          />
                        )}
                        <circle
                          r={
                            isBreadboard
                              ? isHovered || isSource
                                ? 4.5
                                : 3.2
                              : isJunction
                                ? isHovered || isSource || isSelected
                                  ? 6.5
                                  : 5.2
                                : isHovered || isSource
                                  ? 6
                                  : 5
                          }
                          className={
                            isSource
                              ? 'fill-sky-500 stroke-white dark:stroke-slate-900'
                              : isJunction
                                ? 'fill-slate-900 dark:fill-slate-100 stroke-white dark:stroke-slate-900'
                                : isFluid
                                  ? isWireConnected
                                    ? 'fill-cyan-600 stroke-white dark:stroke-slate-900'
                                    : 'fill-cyan-100 dark:fill-cyan-950 stroke-cyan-600 dark:stroke-cyan-400'
                                  : isBreadboard
                                    ? 'fill-slate-700 stroke-slate-400'
                                    : pinRole === 'power'
                                      ? isWireConnected
                                        ? 'fill-red-600 stroke-white dark:stroke-slate-900'
                                        : 'fill-red-50 dark:fill-red-950 stroke-red-500 dark:stroke-red-400'
                                      : pinRole === 'gnd'
                                        ? isWireConnected
                                          ? 'fill-slate-900 dark:fill-slate-100 stroke-white dark:stroke-slate-900'
                                          : 'fill-slate-200 dark:fill-slate-800 stroke-slate-600 dark:stroke-slate-300'
                                        : pinRole === 'nc'
                                          ? 'fill-slate-100 dark:fill-slate-900 stroke-slate-400 dark:stroke-slate-500'
                                          : isWireConnected
                                            ? 'fill-slate-800 dark:fill-slate-100 stroke-white dark:stroke-slate-900'
                                            : 'fill-white dark:fill-slate-900 stroke-sky-600 dark:stroke-sky-400'
                          }
                          strokeDasharray={pinRole === 'nc' && !isWireConnected ? '2 1.5' : undefined}
                          strokeWidth={isBreadboard ? 1 : isJunction ? 1.8 : 2}
                        />
                        {((!isBreadboard && !isMcu && !isJunction && showPinLabels) || (isHovered && !isJunction)) && (
                          <text
                            x={labelX}
                            y={labelY}
                            textAnchor="middle"
                            fontSize={9}
                            fontWeight={600}
                            style={{ paintOrder: 'stroke' }}
                            className="fill-slate-600 stroke-slate-50 stroke-[3px] dark:fill-slate-300 dark:stroke-slate-950 font-mono pointer-events-none select-none"
                          >
                            {shortLabel}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </g>

          {/* Spatial optical rays & wireless RF/IR link overlay */}
          {isSimulating && simulationResult && (
            <g className="pointer-events-none" aria-hidden="true">
              {simulationResult.opticalLinks.map((link) => {
                const src = componentsById.get(link.sourceId);
                const dst = componentsById.get(link.targetId);
                if (!src || !dst) return null;
                const midX = (src.x + dst.x) / 2;
                const midY = (src.y + dst.y) / 2 - 12;
                return (
                  <g key={`opt-${link.sourceId}-${link.targetId}`}>
                    <line
                      x1={src.x}
                      y1={src.y}
                      x2={dst.x}
                      y2={dst.y}
                      stroke={link.color}
                      strokeWidth={10}
                      strokeOpacity={0.14}
                      strokeLinecap="round"
                    />
                    <line
                      x1={src.x}
                      y1={src.y}
                      x2={dst.x}
                      y2={dst.y}
                      stroke={link.color}
                      strokeWidth={2.5}
                      strokeDasharray="7 5"
                      strokeLinecap="round"
                      className="optical-ray-flow"
                    />
                    <rect
                      x={midX - 24}
                      y={midY - 9}
                      width={48}
                      height={16}
                      rx={8}
                      className="fill-white/95 stroke-amber-400 dark:fill-slate-900/95 dark:stroke-amber-500"
                      strokeWidth={1}
                    />
                    <text
                      x={midX}
                      y={midY + 2.5}
                      textAnchor="middle"
                      fontSize={9.5}
                      fontWeight={700}
                      className="font-mono fill-amber-700 dark:fill-amber-300"
                    >
                      +{Math.round(link.lightPercent)}%
                    </text>
                  </g>
                );
              })}

              {simulationResult.wirelessLinks.map((link) => {
                const tx = componentsById.get(link.txId);
                const rx = componentsById.get(link.rxId);
                if (!tx || !rx) return null;
                const dx = rx.x - tx.x;
                const dy = rx.y - tx.y;
                const ctrlX = (tx.x + rx.x) / 2;
                const ctrlY = (tx.y + rx.y) / 2 - Math.min(72, Math.max(28, Math.hypot(dx, dy) * 0.2));
                const labelX = 0.25 * tx.x + 0.5 * ctrlX + 0.25 * rx.x;
                const labelY = 0.25 * tx.y + 0.5 * ctrlY + 0.25 * rx.y - 8;
                const stroke = link.protocol === 'ir' ? '#f43f5e' : '#38bdf8';
                const text = `${link.protocol.toUpperCase()} CH${link.channel} · #${link.dataCode}`;
                return (
                  <g key={`wr-${link.txId}-${link.rxId}`}>
                    <path
                      d={`M ${tx.x} ${tx.y} Q ${ctrlX} ${ctrlY} ${rx.x} ${rx.y}`}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={8}
                      strokeOpacity={0.14}
                      strokeLinecap="round"
                    />
                    <path
                      d={`M ${tx.x} ${tx.y} Q ${ctrlX} ${ctrlY} ${rx.x} ${rx.y}`}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={2.4}
                      strokeDasharray="6 6"
                      strokeLinecap="round"
                      className="optical-ray-flow"
                    />
                    <rect
                      x={labelX - 42}
                      y={labelY - 9}
                      width={84}
                      height={16}
                      rx={8}
                      className="fill-white/95 dark:fill-slate-900/95"
                      stroke={stroke}
                      strokeWidth={1}
                    />
                    <text
                      x={labelX}
                      y={labelY + 2.5}
                      textAnchor="middle"
                      fontSize={9}
                      fontWeight={700}
                      className={`font-mono ${
                        link.protocol === 'ir'
                          ? 'fill-rose-700 dark:fill-rose-300'
                          : 'fill-sky-700 dark:fill-sky-300'
                      }`}
                    >
                      {text}
                    </text>
                  </g>
                );
              })}
            </g>
          )}
          {/* Lớp nhãn ký hiệu linh kiện kiểu mạch in PCB thật (kéo thả vị trí độc lập) */}
          <g aria-label="Nhãn ký hiệu linh kiện">
            {components.map((comp) => {
              if (comp.type === 'wire_junction' || comp.properties.designatorVisible === false) {
                return null;
              }
              const des = comp.properties.designator?.trim() || getDesignatorPrefix(comp.type);
              const defOff = getDefaultDesignatorOffset(comp.type);
              const ox = comp.properties.designatorOffsetX ?? defOff.x;
              const oy = comp.properties.designatorOffsetY ?? defOff.y;
              const size = comp.properties.designatorSize ?? 11;
              const fill = comp.properties.designatorColor || '#0369a1';
              const isEditing = editingDesignatorId === comp.id;

              return (
                <g
                  key={`des-${comp.id}`}
                  transform={`translate(${comp.x + ox}, ${comp.y + oy})`}
                  data-testid={`designator-${comp.id}`}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    e.stopPropagation();
                    setSelectedCanvasTextId(null);
                    setSelection(null);
                    setDragState({
                      kind: 'designator',
                      id: comp.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      originX: ox,
                      originY: oy,
                      moved: false,
                    });
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    setEditingDesignatorId(comp.id);
                    setSelectedCanvasTextId(null);
                    setSelection(null);
                  }}
                  className="cursor-move"
                >
                  {isEditing && (
                    <rect
                      x={-4}
                      y={-size - 1}
                      width={Math.max(24, des.length * size * 0.68 + 8)}
                      height={size + 6}
                      rx={3}
                      fill="#0284c7"
                      fillOpacity={0.14}
                      stroke="#0284c7"
                      strokeWidth={1.2}
                      strokeDasharray="3 2"
                      className="pointer-events-none"
                    />
                  )}
                  <text
                    x={0}
                    y={0}
                    fill={fill}
                    fontSize={size}
                    fontWeight={700}
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    style={{ paintOrder: 'stroke' }}
                    className="stroke-slate-50 stroke-[3px] dark:stroke-slate-950 select-none"
                  >
                    {des}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Lớp chữ ghi chú tùy chỉnh phong cách Illustrator (Bounding Box + 4 góc resize + tay xoay) */}
          <g aria-label="Chữ ghi chú trên mạch">
            {canvasTexts.map((text) => {
              const isTextSelected = selectedCanvasTextId === text.id;
              const box = estimateTextMetrics(text);
              const rot = text.rotation ?? 0;
              const hasBg = Boolean(text.bgColor && text.bgColor !== 'transparent');
              const hasBorder = Boolean(text.borderColor && text.borderColor !== 'transparent');
              const handleR = Math.max(4.5, 5.5 / view.zoom);
              const rotateY = box.y - 22;

              const corners = [
                { key: 'nw', x: box.x, y: box.y, cursor: 'nwse-resize' },
                { key: 'ne', x: box.x + box.width, y: box.y, cursor: 'nesw-resize' },
                { key: 'sw', x: box.x, y: box.y + box.height, cursor: 'nesw-resize' },
                { key: 'se', x: box.x + box.width, y: box.y + box.height, cursor: 'nwse-resize' },
              ];

              const startRotate = (e: React.PointerEvent) => {
                e.stopPropagation();
                if (e.button !== 0) return;
                const worldPt = screenToWorld(e.clientX, e.clientY);
                const centerX = text.x + box.cx;
                const centerY = text.y + box.cy;
                const startAngle =
                  (Math.atan2(worldPt.y - centerY, worldPt.x - centerX) * 180) / Math.PI;
                setDragState({
                  kind: 'text-rotate',
                  id: text.id,
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  originX: text.x,
                  originY: text.y,
                  originAngle: rot,
                  centerX,
                  centerY,
                  startAngle,
                  moved: false,
                });
              };

              const startResize = (e: React.PointerEvent) => {
                e.stopPropagation();
                if (e.button !== 0) return;
                const worldPt = screenToWorld(e.clientX, e.clientY);
                const centerX = text.x + box.cx;
                const centerY = text.y + box.cy;
                const startDist = Math.hypot(worldPt.x - centerX, worldPt.y - centerY);
                setDragState({
                  kind: 'text-resize',
                  id: text.id,
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  originX: text.x,
                  originY: text.y,
                  originFontSize: text.fontSize,
                  centerX,
                  centerY,
                  startDist,
                  moved: false,
                });
              };

              return (
                <g
                  key={text.id}
                  data-testid={`canvas-text-${text.id}`}
                  transform={`translate(${text.x}, ${text.y}) rotate(${rot} ${box.cx} ${box.cy})`}
                >
                  {(hasBg || hasBorder) && (
                    <rect
                      x={box.x}
                      y={box.y}
                      width={box.width}
                      height={box.height}
                      rx={4}
                      fill={hasBg ? text.bgColor : 'transparent'}
                      stroke={hasBorder ? text.borderColor : 'none'}
                      strokeWidth={hasBorder ? 1.5 : 0}
                      className="pointer-events-none"
                    />
                  )}
                  <text
                    x={0}
                    y={0}
                    fill={text.color}
                    fontSize={text.fontSize}
                    fontWeight={text.bold ? 700 : 500}
                    fontStyle={text.italic ? 'italic' : 'normal'}
                    fontFamily={getTextFontFamilyCss(text.fontFamily)}
                    onPointerDown={(e) => {
                      if (e.button !== 0) return;
                      e.stopPropagation();
                      setSelection(null);
                      setEditingDesignatorId(null);
                      setSelectedCanvasTextId(text.id);
                      setDragState({
                        kind: 'text',
                        id: text.id,
                        startClientX: e.clientX,
                        startClientY: e.clientY,
                        originX: text.x,
                        originY: text.y,
                        moved: false,
                      });
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setDraftText({ id: text.id, x: text.x, y: text.y, value: text.text });
                    }}
                    className="cursor-move select-none"
                  >
                    {text.text}
                  </text>

                  {isTextSelected && (
                    <g data-testid={`text-bbox-${text.id}`}>
                      {/* Khung chọn Bounding Box */}
                      <rect
                        x={box.x}
                        y={box.y}
                        width={box.width}
                        height={box.height}
                        rx={3}
                        fill="#0284c7"
                        fillOpacity={0.05}
                        stroke="#0284c7"
                        strokeWidth={1.4 / view.zoom}
                        strokeDasharray="4 2"
                        className="pointer-events-none"
                      />
                      {/* Cuống và tay xoay phía trên */}
                      <line
                        x1={box.cx}
                        y1={box.y}
                        x2={box.cx}
                        y2={rotateY}
                        stroke="#0284c7"
                        strokeWidth={1.3 / view.zoom}
                        className="pointer-events-none"
                      />
                      <g
                        transform={`translate(${box.cx}, ${rotateY})`}
                        onPointerDown={startRotate}
                        className="cursor-grab active:cursor-grabbing"
                        role="button"
                        aria-label="Kéo để xoay chữ"
                      >
                        <title>Kéo để xoay (giữ Shift để bắt góc 45°)</title>
                        <circle r={handleR * 2.2} fill="transparent" />
                        <circle
                          r={handleR * 1.1}
                          fill="#ffffff"
                          stroke="#0284c7"
                          strokeWidth={1.8 / view.zoom}
                        />
                        <circle r={handleR * 0.35} fill="#0284c7" />
                      </g>
                      {/* 4 điểm neo ở 4 góc để kéo phóng to / thu nhỏ tỷ lệ chữ */}
                      {corners.map((corner) => (
                        <g
                          key={corner.key}
                          transform={`translate(${corner.x}, ${corner.y})`}
                          onPointerDown={startResize}
                          style={{ cursor: corner.cursor }}
                          data-testid={`text-handle-${corner.key}`}
                          role="button"
                          aria-label={`Kéo góc ${corner.key} để đổi cỡ chữ`}
                        >
                          <circle r={handleR * 2.2} fill="transparent" />
                          <rect
                            x={-handleR}
                            y={-handleR}
                            width={handleR * 2}
                            height={handleR * 2}
                            rx={1.5}
                            fill="#ffffff"
                            stroke="#0284c7"
                            strokeWidth={1.6 / view.zoom}
                          />
                        </g>
                      ))}
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </g>
      </svg>

      {/* Empty canvas guide */}
      {components.length === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
          <div className="max-w-sm text-center">
            <p className="text-base font-semibold text-slate-700 dark:text-slate-200">
              Vùng vẽ đang trống
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Chọn linh kiện ở bảng bên phải hoặc mở một mạch mẫu để bắt đầu mô phỏng.
            </p>
          </div>
        </div>
      )}

      {/* Khung lớp phủ phía trên: xếp chồng tự động, tuyệt đối không đè lên nhau trên desktop và mobile */}
      <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-20 flex flex-col gap-2">
        {/* Hàng 1: Cảnh báo mạch (thu gọn được) + chế độ thao tác + nút mở lại bảng bên phải */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-start gap-2 max-w-full">
            {isSimulating && simulationResult && simulationResult.warnings.length > 0 && (
              <div
                role="alert"
                className="pointer-events-auto max-w-[min(420px,calc(100vw-24px))] rounded-lg border border-red-200 bg-white/95 text-xs text-red-700 shadow-sm dark:border-red-900/60 dark:bg-slate-900/95 dark:text-red-300"
              >
                <button
                  type="button"
                  onClick={() => setWarningExpanded((v) => !v)}
                  aria-expanded={warningExpanded}
                  className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left font-semibold cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 whitespace-nowrap">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    Cảnh báo mạch ({simulationResult.warnings.length})
                  </span>
                  {warningExpanded ? (
                    <ChevronUp className="h-3.5 w-3.5 shrink-0 opacity-70" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
                  )}
                </button>
                {warningExpanded && (
                  <div className="max-h-56 overflow-y-auto border-t border-red-100 divide-y divide-red-100/80 dark:border-red-900/40 dark:divide-red-900/30">
                    {simulationResult.warnings.map((w, idx) => {
                      const canJump = Boolean(w.wireId || w.componentId);
                      const targetSelected =
                        (w.wireId && selection?.kind === 'wire' && selection.id === w.wireId) ||
                        (w.componentId && selection?.kind === 'component' && selection.id === w.componentId);
                      return (
                        <button
                          key={`${w.code}-${w.wireId ?? w.componentId ?? idx}`}
                          type="button"
                          disabled={!canJump}
                          onClick={() => {
                            if (w.wireId) {
                              setSelection({ kind: 'wire', id: w.wireId });
                            } else if (w.componentId) {
                              setSelection({ kind: 'component', id: w.componentId }, 'canvas');
                            }
                          }}
                          className={`flex w-full flex-col items-start gap-0.5 px-3 py-1.5 text-left leading-snug transition-colors ${
                            canJump ? 'hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer' : 'cursor-default'
                          } ${targetSelected ? 'bg-red-50/90 dark:bg-red-950/60 font-medium' : ''}`}
                        >
                          <span>{w.message}</span>
                          {canJump && (
                            <span className="text-[10.5px] font-medium text-red-500 dark:text-red-400">
                              {w.wireId ? 'Bấm để chọn sợi dây lỗi' : 'Bấm để chọn linh kiện'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                    {simulationResult.warnings.some((w) => w.code === 'wire_burned') && (
                      <div className="px-3 py-1.5 bg-red-50/50 dark:bg-red-950/30">
                        <button
                          type="button"
                          onClick={replaceAllBurnedWires}
                          className="w-full rounded-md border border-red-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 dark:border-red-800 dark:bg-slate-900 dark:text-red-300 dark:hover:bg-red-950/60 cursor-pointer"
                        >
                          Thay tất cả dây cháy đứt
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {pendingWireFrom && (
              <div className="pointer-events-auto max-w-[calc(100vw-24px)] rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium leading-snug text-white shadow-sm">
                <span className="hidden sm:inline">
                  Nhấn lên dây để tạo nút nối · Nhấn vùng trống để đặt điểm bẻ góc · Backspace lùi · Esc/chuột phải hủy
                </span>
                <span className="inline-flex items-center gap-2 sm:hidden">
                  <span>Chạm dây nối T hoặc chạm trống bẻ góc</span>
                  <button
                    type="button"
                    onClick={() => setPendingWireFrom(null)}
                    className="rounded bg-sky-700 px-1.5 py-0.5 text-[11px]"
                  >
                    Hủy
                  </button>
                </span>
              </div>
            )}

            {textPlacementMode && (
              <div className="pointer-events-auto flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm">
                <span>Chạm vào vùng vẽ để chèn chữ</span>
                <button
                  type="button"
                  onClick={() => setTextPlacementMode(false)}
                  className="rounded bg-emerald-700 px-2 py-0.5 text-[11px] hover:bg-emerald-800 cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            )}
          </div>

          {/* Nút nổi mở lại bảng bên phải khi đang ẩn trên desktop */}
          {!rightPanelOpen && onToggleRightPanel && (
            <button
              type="button"
              onClick={onToggleRightPanel}
              className="pointer-events-auto hidden md:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              aria-label="Mở bảng linh kiện và thuộc tính"
            >
              <PanelRightOpen className="h-3.5 w-3.5" />
              <span>Bảng linh kiện</span>
            </button>
          )}
        </div>

        {/* Hàng 2: Thanh công cụ thuộc tính chữ kiểu Illustrator */}
        {selectedCanvasText && (
          <div
            data-testid="text-property-toolbar"
            className="pointer-events-auto flex w-fit max-w-full flex-wrap items-center gap-1.5 self-end rounded-lg border border-slate-200 bg-white/95 p-1.5 shadow-md backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/95"
          >
            <input
              value={selectedCanvasText.text}
              onChange={(e) =>
                useCircuitStore
                  .getState()
                  .updateCanvasText(selectedCanvasText.id, { text: e.target.value })
              }
              className="w-28 sm:w-36 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              aria-label="Nội dung chữ"
            />
            <select
              value={selectedCanvasText.fontFamily ?? 'mono'}
              onChange={(e) =>
                useCircuitStore.getState().updateCanvasText(selectedCanvasText.id, {
                  fontFamily: e.target.value as 'mono' | 'sans' | 'serif',
                })
              }
              aria-label="Font chữ"
              className="rounded-md border border-slate-200 bg-white px-1.5 py-1 text-[11px] text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="mono">Mono</option>
              <option value="sans">Sans</option>
              <option value="serif">Serif</option>
            </select>
            <button
              type="button"
              onClick={() =>
                useCircuitStore.getState().updateCanvasText(selectedCanvasText.id, {
                  bold: !selectedCanvasText.bold,
                })
              }
              aria-pressed={Boolean(selectedCanvasText.bold)}
              title="In đậm"
              className={`min-h-[28px] min-w-[28px] rounded-md px-1.5 text-xs font-bold cursor-pointer ${
                selectedCanvasText.bold
                  ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              B
            </button>
            <button
              type="button"
              onClick={() =>
                useCircuitStore.getState().updateCanvasText(selectedCanvasText.id, {
                  italic: !selectedCanvasText.italic,
                })
              }
              aria-pressed={Boolean(selectedCanvasText.italic)}
              title="In nghiêng"
              className={`min-h-[28px] min-w-[28px] rounded-md px-1.5 font-serif text-xs italic cursor-pointer ${
                selectedCanvasText.italic
                  ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              I
            </button>
            <div className="flex items-center gap-0.5 rounded-md border border-slate-200 px-0.5 dark:border-slate-700">
              <button
                type="button"
                onClick={() =>
                  useCircuitStore.getState().updateCanvasText(selectedCanvasText.id, {
                    fontSize: Math.max(8, selectedCanvasText.fontSize - 2),
                  })
                }
                className="min-h-[26px] rounded px-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Giảm cỡ chữ"
              >
                A−
              </button>
              <input
                type="number"
                min={8}
                max={96}
                value={selectedCanvasText.fontSize}
                onChange={(e) =>
                  useCircuitStore.getState().updateCanvasText(selectedCanvasText.id, {
                    fontSize: Math.min(96, Math.max(8, Number(e.target.value) || 16)),
                  })
                }
                aria-label="Cỡ chữ"
                className="w-10 bg-transparent text-center font-mono text-[11px] tabular-nums text-slate-800 outline-none dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() =>
                  useCircuitStore.getState().updateCanvasText(selectedCanvasText.id, {
                    fontSize: Math.min(96, selectedCanvasText.fontSize + 2),
                  })
                }
                className="min-h-[26px] rounded px-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Tăng cỡ chữ"
              >
                A+
              </button>
            </div>
            {/* Màu chữ */}
            <label className="inline-flex items-center gap-1 text-[10.5px] text-slate-500 dark:text-slate-400" title="Màu chữ">
              <span>Chữ</span>
              <input
                type="color"
                value={selectedCanvasText.color}
                onChange={(e) =>
                  useCircuitStore
                    .getState()
                    .updateCanvasText(selectedCanvasText.id, { color: e.target.value })
                }
                className="h-6 w-6 cursor-pointer rounded border border-slate-300 bg-transparent p-0 dark:border-slate-600"
                aria-label="Màu chữ"
              />
            </label>
            {/* Màu nền + bật/tắt trong suốt */}
            <div className="inline-flex items-center gap-1 text-[10.5px] text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={() =>
                  useCircuitStore.getState().updateCanvasText(selectedCanvasText.id, {
                    bgColor:
                      selectedCanvasText.bgColor && selectedCanvasText.bgColor !== 'transparent'
                        ? 'transparent'
                        : '#fef3c7',
                  })
                }
                className={`rounded border px-1.5 py-0.5 text-[10px] font-medium cursor-pointer ${
                  selectedCanvasText.bgColor && selectedCanvasText.bgColor !== 'transparent'
                    ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                    : 'border-slate-200 text-slate-500 dark:border-slate-700'
                }`}
                title="Bật/tắt màu nền khung text"
              >
                Nền
              </button>
              {selectedCanvasText.bgColor && selectedCanvasText.bgColor !== 'transparent' && (
                <input
                  type="color"
                  value={selectedCanvasText.bgColor}
                  onChange={(e) =>
                    useCircuitStore
                      .getState()
                      .updateCanvasText(selectedCanvasText.id, { bgColor: e.target.value })
                  }
                  className="h-6 w-6 cursor-pointer rounded border border-slate-300 bg-transparent p-0 dark:border-slate-600"
                  aria-label="Màu nền chữ"
                />
              )}
            </div>
            {/* Màu viền + bật/tắt trong suốt */}
            <div className="inline-flex items-center gap-1 text-[10.5px] text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={() =>
                  useCircuitStore.getState().updateCanvasText(selectedCanvasText.id, {
                    borderColor:
                      selectedCanvasText.borderColor && selectedCanvasText.borderColor !== 'transparent'
                        ? 'transparent'
                        : '#0284c7',
                  })
                }
                className={`rounded border px-1.5 py-0.5 text-[10px] font-medium cursor-pointer ${
                  selectedCanvasText.borderColor && selectedCanvasText.borderColor !== 'transparent'
                    ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                    : 'border-slate-200 text-slate-500 dark:border-slate-700'
                }`}
                title="Bật/tắt viền khung text"
              >
                Viền
              </button>
              {selectedCanvasText.borderColor && selectedCanvasText.borderColor !== 'transparent' && (
                <input
                  type="color"
                  value={selectedCanvasText.borderColor}
                  onChange={(e) =>
                    useCircuitStore
                      .getState()
                      .updateCanvasText(selectedCanvasText.id, { borderColor: e.target.value })
                  }
                  className="h-6 w-6 cursor-pointer rounded border border-slate-300 bg-transparent p-0 dark:border-slate-600"
                  aria-label="Màu viền chữ"
                />
              )}
            </div>
            {/* Góc xoay + nút đưa về 0° */}
            <button
              type="button"
              onClick={() =>
                useCircuitStore
                  .getState()
                  .updateCanvasText(selectedCanvasText.id, { rotation: 0 })
              }
              title="Nhấn để đặt góc xoay về 0°"
              className="rounded-md border border-slate-200 px-1.5 py-0.5 font-mono text-[10.5px] tabular-nums text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              {Math.round(selectedCanvasText.rotation ?? 0)}°
            </button>
            <button
              type="button"
              onClick={() =>
                setTextClipboard({
                  text: selectedCanvasText.text,
                  fontSize: selectedCanvasText.fontSize,
                  color: selectedCanvasText.color,
                  fontFamily: selectedCanvasText.fontFamily,
                  bold: selectedCanvasText.bold,
                  italic: selectedCanvasText.italic,
                  rotation: selectedCanvasText.rotation,
                  bgColor: selectedCanvasText.bgColor,
                  borderColor: selectedCanvasText.borderColor,
                })
              }
              className="min-h-[28px] rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              Sao chép
            </button>
            {textClipboard && (
              <button
                type="button"
                onClick={() =>
                  addCanvasText({
                    x: selectedCanvasText.x + 24,
                    y: selectedCanvasText.y + 24,
                    text: textClipboard.text,
                    fontSize: textClipboard.fontSize,
                    color: textClipboard.color,
                    fontFamily: textClipboard.fontFamily,
                    bold: textClipboard.bold,
                    italic: textClipboard.italic,
                    rotation: textClipboard.rotation,
                    bgColor: textClipboard.bgColor,
                    borderColor: textClipboard.borderColor,
                  })
                }
                className="min-h-[28px] rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                Dán
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                useCircuitStore.getState().deleteCanvasText(selectedCanvasText.id);
                setSelectedCanvasTextId(null);
              }}
              className="min-h-[28px] rounded-md px-2 py-0.5 text-[11px] font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950 cursor-pointer"
            >
              Xóa
            </button>
            <button
              type="button"
              onClick={() => setSelectedCanvasTextId(null)}
              className="min-h-[28px] rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Đóng thanh chỉnh chữ"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Inline popover chỉnh sửa nhanh nhãn ký hiệu PCB ngay trên canvas */}
      {editingDesignatorId && (() => {
        const comp = componentsById.get(editingDesignatorId);
        if (!comp) return null;
        const defOff = getDefaultDesignatorOffset(comp.type);
        const ox = comp.properties.designatorOffsetX ?? defOff.x;
        const oy = comp.properties.designatorOffsetY ?? defOff.y;
        const boxW = canvasBoxRef.current?.clientWidth ?? 800;
        const boxH = canvasBoxRef.current?.clientHeight ?? 600;
        const popW = Math.min(280, Math.max(220, boxW - 24));
        const left = Math.max(12, Math.min(boxW - popW - 12, (comp.x + ox - view.x) * view.zoom));
        const top = Math.max(12, Math.min(boxH - 120, (comp.y + oy - view.y) * view.zoom + 12));
        return (
          <div
            data-testid="designator-editor-popover"
            className="absolute z-30 flex flex-col gap-2 rounded-lg border border-sky-400 bg-white p-2.5 shadow-lg dark:border-sky-500 dark:bg-slate-900"
            style={{ left, top, width: popW }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                Ký hiệu PCB ({comp.id})
              </span>
              <button
                type="button"
                onClick={() => setEditingDesignatorId(null)}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Đóng"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                autoFocus
                type="text"
                value={comp.properties.designator ?? ''}
                onChange={(e) =>
                  updateComponentProperties(comp.id, { designator: e.target.value }, false)
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === 'Escape') setEditingDesignatorId(null);
                }}
                aria-label="Sửa ký hiệu PCB"
                className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs font-bold text-slate-900 outline-none focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              />
              <input
                type="color"
                value={comp.properties.designatorColor || '#0369a1'}
                onChange={(e) =>
                  updateComponentProperties(comp.id, { designatorColor: e.target.value }, false)
                }
                aria-label="Màu nhãn PCB"
                className="h-7 w-7 cursor-pointer rounded border border-slate-300 bg-transparent p-0 dark:border-slate-600"
              />
              <input
                type="number"
                min={8}
                max={20}
                value={comp.properties.designatorSize ?? 11}
                onChange={(e) =>
                  updateComponentProperties(
                    comp.id,
                    { designatorSize: Math.min(20, Math.max(8, Number(e.target.value) || 11)) },
                    false
                  )
                }
                aria-label="Cỡ nhãn PCB"
                className="w-12 rounded-md border border-slate-300 bg-white px-1 py-1 text-center font-mono text-xs text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div className="flex items-center justify-between gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  updateComponentProperties(comp.id, {
                    designatorOffsetX: defOff.x,
                    designatorOffsetY: defOff.y,
                  });
                }}
                className="rounded-md border border-slate-200 px-2 py-1 font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                Đặt lại vị trí
              </button>
              <button
                type="button"
                onClick={() => {
                  updateComponentProperties(comp.id, { designatorVisible: false });
                  setEditingDesignatorId(null);
                }}
                className="rounded-md px-2 py-1 font-medium text-amber-700 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950/50 cursor-pointer"
              >
                Ẩn nhãn
              </button>
            </div>
          </div>
        );
      })()}

      {/* Inline popover nhập/sửa chữ ghi chú (kẹp gọn trong khung canvas thực tế) */}
      {draftText && (() => {
        const boxW = canvasBoxRef.current?.clientWidth ?? 800;
        const boxH = canvasBoxRef.current?.clientHeight ?? 600;
        const popW = Math.min(316, Math.max(220, boxW - 24));
        const left = Math.max(12, Math.min(boxW - popW - 12, (draftText.x - view.x) * view.zoom));
        const top = Math.max(12, Math.min(boxH - 64, (draftText.y - view.y) * view.zoom));
        return (
          <div
            className="absolute z-30 flex items-center gap-1.5 rounded-lg border border-sky-400 bg-white p-1.5 shadow-lg dark:border-sky-500 dark:bg-slate-900"
            style={{ left, top, maxWidth: boxW - 24 }}
          >
            <input
              autoFocus
              value={draftText.value}
              placeholder="Nhập nội dung ghi chú..."
              onChange={(e) =>
                setDraftText((prev) => (prev ? { ...prev, value: e.target.value } : null))
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const trimmed = draftText.value.trim();
                  if (draftText.id) {
                    if (trimmed) {
                      useCircuitStore.getState().updateCanvasText(draftText.id, { text: trimmed });
                    } else {
                      useCircuitStore.getState().deleteCanvasText(draftText.id);
                      setSelectedCanvasTextId(null);
                    }
                  } else if (trimmed) {
                    addCanvasText({
                      x: draftText.x,
                      y: draftText.y,
                      text: trimmed,
                      fontSize: 16,
                      color: '#0f172a',
                    });
                  }
                  setDraftText(null);
                } else if (e.key === 'Escape') {
                  setDraftText(null);
                }
              }}
              className="w-40 sm:w-48 min-w-0 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 outline-none focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={() => {
                const trimmed = draftText.value.trim();
                if (draftText.id) {
                  if (trimmed) {
                    useCircuitStore.getState().updateCanvasText(draftText.id, { text: trimmed });
                  } else {
                    useCircuitStore.getState().deleteCanvasText(draftText.id);
                    setSelectedCanvasTextId(null);
                  }
                } else if (trimmed) {
                  addCanvasText({
                    x: draftText.x,
                    y: draftText.y,
                    text: trimmed,
                    fontSize: 16,
                    color: '#0f172a',
                  });
                }
                setDraftText(null);
              }}
              className="shrink-0 rounded-md bg-sky-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-sky-700 cursor-pointer"
            >
              Lưu
            </button>
            <button
              type="button"
              onClick={() => setDraftText(null)}
              className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              Hủy
            </button>
          </div>
        );
      })()}

      {/* Cảnh báo rà tham số gọn (mặc định thu gọn thành nút nhỏ để không che vùng mạch) */}
      {!isSimulating && componentAuditWarnings.length > 0 && (
        <div className="absolute bottom-14 left-2.5 z-10 max-w-[min(340px,calc(100%-20px))] rounded-lg border border-amber-200 bg-white/95 text-[11px] text-amber-800 shadow-sm dark:border-amber-900/60 dark:bg-slate-900/95 dark:text-amber-300">
          <button
            type="button"
            onClick={() => setAuditExpanded((v) => !v)}
            aria-expanded={auditExpanded}
            className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 font-semibold cursor-pointer"
          >
            <span>Cần rà tham số ({componentAuditWarnings.length})</span>
            {auditExpanded ? (
              <ChevronDown className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5 shrink-0" />
            )}
          </button>
          {auditExpanded && (
            <p className="border-t border-amber-100 px-2.5 py-1.5 dark:border-amber-900/40">
              {componentAuditWarnings[0]}
            </p>
          )}
        </div>
      )}

      {/* Thanh đáy: Zoom trái + Tổng dòng phải; trên điện thoại thanh tác vụ nhóm tự xếp lên trên để không tràn viền */}
      <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-10 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-2 sm:contents">
        <div className="pointer-events-auto flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white/95 p-0.5 sm:p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900/95">
          <button
            type="button"
            onClick={() => setView((v) => ({ ...v, zoom: Math.max(MIN_ZOOM, v.zoom * 0.85) }))}
            className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            aria-label="Thu nhỏ"
            title="Thu nhỏ"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="min-w-[40px] sm:min-w-[44px] text-center font-mono text-[11px] sm:text-xs font-medium tabular-nums text-slate-600 dark:text-slate-300">
            {zoomPercent}%
          </span>
          <button
            type="button"
            onClick={() => setView((v) => ({ ...v, zoom: Math.min(MAX_ZOOM, v.zoom * 1.18) }))}
            className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            aria-label="Phóng to"
            title="Phóng to"
          >
            <Plus className="h-4 w-4" />
          </button>
          <div className="mx-0.5 h-4 w-px bg-slate-200 dark:bg-slate-700" />
          <button
            type="button"
            onClick={fitToView}
            className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            aria-label="Vừa khung hình"
            title="Vừa khung hình"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <div className="mx-0.5 h-4 w-px bg-slate-200 dark:bg-slate-700" />
          <button
            type="button"
            onClick={() => setMarqueeMode((v) => !v)}
            aria-pressed={marqueeMode}
            data-testid="marquee-mode-btn"
            className={`min-h-[34px] inline-flex items-center gap-1 rounded-md px-2 text-[11px] font-medium cursor-pointer transition-colors ${
              marqueeMode
                ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
            aria-label="Chế độ quét chọn nhiều linh kiện"
            title="Quét kéo chọn nhiều linh kiện (hoặc giữ Shift + kéo)"
          >
            <BoxSelect className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Quét chọn</span>
          </button>
          <div className="mx-0.5 h-4 w-px bg-slate-200 dark:bg-slate-700" />
          <button
            type="button"
            onClick={toggleThermalOverlay}
            aria-pressed={showThermalOverlay}
            data-testid="thermal-overlay-btn"
            className={`min-h-[34px] inline-flex items-center gap-1 rounded-md px-2 text-[11px] font-medium cursor-pointer transition-colors ${
              showThermalOverlay
                ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
            aria-label="Bật tắt lớp phủ nhiệt độ linh kiện"
            title="Hiển thị bản đồ nhiệt độ (°C) trên linh kiện khi mô phỏng"
          >
            <Thermometer className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Nhiệt độ</span>
          </button>
        </div>

        {isSimulating && simulationResult && (
          <div className="sm:order-3 truncate rounded-lg border border-slate-200 bg-white/95 px-2.5 sm:px-3 py-1.5 font-mono text-[11px] sm:text-xs tabular-nums text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-200">
            {simulationResult.totalCurrent > 1e-5 && (
              <span>DC: {formatCurrent(simulationResult.totalCurrent)}</span>
            )}
            {simulationResult.totalAcCurrent > 0.005 && (
              <>
                {simulationResult.totalCurrent > 1e-5 && (
                  <span className="mx-1.5 sm:mx-2 text-slate-300 dark:text-slate-600">·</span>
                )}
                <span className="text-orange-600 dark:text-orange-400">
                  AC: {simulationResult.totalAcCurrent.toFixed(2)} A
                </span>
              </>
            )}
            {simulationResult.totalCurrent <= 1e-5 && simulationResult.totalAcCurrent <= 0.005 && (
              <span>0.0 mA</span>
            )}
            <span className="hidden sm:inline mx-2 text-slate-300 dark:text-slate-600">·</span>
            <span className="hidden sm:inline">{simulationResult.nodeCount} nút</span>
          </div>
        )}
        </div>

        {/* Thanh tác vụ nổi khi chọn nhiều linh kiện hoặc đang chọn một nhóm */}
        {(() => {
          const singleComp =
            selectedComponentIds.length === 1
              ? componentsById.get(selectedComponentIds[0])
              : selection?.kind === 'component'
                ? componentsById.get(selection.id)
                : undefined;
          const activeGroupId = selectedComponentIds.length <= 1 ? singleComp?.groupId : undefined;
          if (selectedComponentIds.length < 2 && !activeGroupId) return null;
          return (
            <div
              data-testid="multi-select-toolbar"
              className="pointer-events-auto self-start sm:self-auto sm:order-2 flex max-w-full flex-wrap items-center gap-1 rounded-lg border border-indigo-200 bg-white/95 px-2 py-1 shadow-md dark:border-indigo-800 dark:bg-slate-900/95"
            >
              {selectedComponentIds.length >= 2 && (
                <>
                  <span className="px-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                    {selectedComponentIds.length} LK
                  </span>
                  <button
                    type="button"
                    onClick={() => groupSelectedComponents()}
                    className="inline-flex min-h-[28px] items-center gap-1 rounded-md bg-indigo-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-indigo-700 cursor-pointer whitespace-nowrap"
                  >
                    <Group className="h-3 w-3" />
                    <span>Gom nhóm</span>
                  </button>
                  <button
                    type="button"
                    onClick={clearMultiSelection}
                    className="inline-flex min-h-[28px] items-center rounded-md px-1.5 py-1 text-[11px] text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                    aria-label="Bỏ chọn nhiều"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
              {activeGroupId && (() => {
                const members = components.filter((c) => c.groupId === activeGroupId);
                const avgScale =
                  members.length > 0
                    ? members.reduce((sum, m) => sum + (m.scale ?? 1), 0) / members.length
                    : 1;
                return (
                  <>
                    <span className="px-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 truncate max-w-[110px]">
                      {singleComp?.groupName || 'Nhóm'}
                    </span>
                    <div className="inline-flex items-center rounded-md border border-indigo-200 bg-indigo-50/70 dark:border-indigo-800 dark:bg-indigo-950/60">
                      <button
                        type="button"
                        data-testid="group-scale-down"
                        onClick={() => scaleGroup(activeGroupId, Math.max(0.5, Number((avgScale - 0.1).toFixed(2))))}
                        className="inline-flex h-[26px] w-[24px] items-center justify-center text-indigo-700 hover:bg-indigo-100 dark:text-indigo-300 dark:hover:bg-indigo-900/60 rounded-l-md cursor-pointer"
                        title="Thu nhỏ nhóm"
                        aria-label="Thu nhỏ nhóm"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span
                        data-testid="group-scale-label"
                        className="min-w-[36px] text-center font-mono text-[10.5px] font-semibold tabular-nums text-indigo-800 dark:text-indigo-200"
                      >
                        {Math.round(avgScale * 100)}%
                      </span>
                      <button
                        type="button"
                        data-testid="group-scale-up"
                        onClick={() => scaleGroup(activeGroupId, Math.min(2.0, Number((avgScale + 0.1).toFixed(2))))}
                        className="inline-flex h-[26px] w-[24px] items-center justify-center text-indigo-700 hover:bg-indigo-100 dark:text-indigo-300 dark:hover:bg-indigo-900/60 rounded-r-md cursor-pointer"
                        title="Phóng to nhóm"
                        aria-label="Phóng to nhóm"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => saveGroupTemplate(activeGroupId, singleComp?.groupName)}
                      className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer whitespace-nowrap"
                      title="Lưu nhóm này vào thư viện cục bộ"
                    >
                      <BookmarkPlus className="h-3 w-3" />
                      <span className="hidden sm:inline">Lưu</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => ungroupComponents(activeGroupId)}
                      className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300 cursor-pointer whitespace-nowrap"
                    >
                      <Unlink className="h-3 w-3" />
                      <span>Rã nhóm</span>
                    </button>
                  </>
                );
              })()}
            </div>
          );
        })()}
      </div>
    </div>
  );
};

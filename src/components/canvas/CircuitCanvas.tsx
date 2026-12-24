import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import {
  COMPONENT_DEFS,
  formatCurrent,
  getPinWorldPosition,
} from '../../engine/componentMeta';
import type { CircuitComponent, ComponentType, WireEndpoint } from '../../engine/types';
import { GRID_SIZE, snapToGrid, useCircuitStore } from '../../store/useCircuitStore';
import {
  computeSmartSnap,
  findSegmentCrossings,
  getWirePolylinePoints,
  moveOrthogonalSegment,
  projectPointToPolyline,
  type AlignmentGuide,
  type Point2D,
} from '../../utils/wireGeometry';
import { PartSymbol } from '../parts/PartSymbol';
import {
  buildOrthogonalPath,
  buildWaypointPoints,
  pointsToRoundedPath,
  WireRenderer,
} from './WireRenderer';

interface ViewBox {
  x: number;
  y: number;
  zoom: number;
}

const MIN_ZOOM = 0.45;
const MAX_ZOOM = 2.4;

interface CircuitCanvasProps {
  cursorWorldRef?: React.MutableRefObject<{ x: number; y: number } | null>;
}

export const CircuitCanvas: React.FC<CircuitCanvasProps> = ({ cursorWorldRef }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const {
    components,
    wires,
    junctions,
    canvasTexts,
    gridMode,
    snapToGridEnabled,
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
    activeWireColor,
    setSelection,
    toggleSelectComponent,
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
  const [textClipboard, setTextClipboard] = useState<{
    text: string;
    fontSize: number;
    color: string;
  } | null>(null);
  const [smartGuides, setSmartGuides] = useState<AlignmentGuide[]>([]);
  const [dragState, setDragState] = useState<{
    kind: 'component' | 'pan' | 'waypoint' | 'segment' | 'text';
    id?: string;
    groupId?: string;
    wireId?: string;
    wpIndex?: number;
    segIndex?: number;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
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
      if (c.type === 'breadboard' || c.type === 'breadboard_small' || c.type === 'breadboard_large' || c.type === 'wire_junction') continue;
      const def = COMPONENT_DEFS[c.type];
      if (!def) continue;
      for (const p of def.pins) {
        const wp = getPinWorldPosition(c, p.id);
        if (wp) pts.push({ x: wp.x, y: wp.y });
      }
    }
    return pts;
  }, [components]);

  // Tính đường polyline trực giao & phát hiện cầu nhảy / giao điểm cho tất cả dây
  const { polylineMap, bridgesByWireId, allCrossings } = useMemo(() => {
    const list = wires.map((w) => ({
      id: w.id,
      points: getWirePolylinePoints(w, componentsByIdRecord),
    }));
    const pMap: Record<string, Point2D[]> = {};
    for (const item of list) pMap[item.id] = item.points;
    const crossingInfo = findSegmentCrossings(list, junctions);
    return {
      polylineMap: pMap,
      bridgesByWireId: crossingInfo.bridgesByWireId,
      allCrossings: crossingInfo.allCrossings,
    };
  }, [componentsByIdRecord, junctions, wires]);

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
        setTextClipboard({ text: selected.text, fontSize: selected.fontSize, color: selected.color });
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
      } else if (smartGuides.length > 0) {
        setSmartGuides([]);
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
      const poly = polylineMap[dragState.wireId];
      if (!poly || poly.length < 2) return;
      if (!dragState.moved && Math.hypot(dx, dy) > 2) {
        commitHistory();
        setDragState((d) => (d ? { ...d, moved: true } : null));
      }
      const snap = getSnappedPoint(world, snapReferencePoints);
      setSmartGuides(snap.guides);
      const movedWps = moveOrthogonalSegment(
        poly,
        dragState.segIndex,
        snap.point.x,
        snap.point.y,
        GRID_SIZE / 2
      );
      updateWireWaypoints(dragState.wireId, movedWps, false);
    }
  };

  const handlePointerUp = () => {
    setDragState(null);
    setSmartGuides([]);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (textPlacementMode && e.button === 0) {
      const world = screenToWorld(e.clientX, e.clientY);
      const text = window.prompt('Nhập chữ ghi chú trên mạch:');
      if (text?.trim()) {
        addCanvasText({
          x: snapToGridEnabled ? snapToGrid(world.x) : world.x,
          y: snapToGridEnabled ? snapToGrid(world.y) : world.y,
          text: text.trim(),
          fontSize: 16,
          color: '#334155',
        });
      } else {
        setTextPlacementMode(false);
      }
      return;
    }
    if (e.button === 2 && pendingWireFrom) {
      setPendingWireFrom(null);
      return;
    }
    if (e.button !== 0 && e.button !== 1) return;
    if (pendingWireFrom) {
      if (e.button === 0) {
        addPendingWaypoint(screenToWorld(e.clientX, e.clientY));
      } else {
        setPendingWireFrom(null);
      }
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
    (e: React.MouseEvent, wireId: string, clientX: number, clientY: number) => {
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
    [connectWireToWirePoint, pendingWaypoints, pendingWireFrom, polylineMap, screenToWorld]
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
    setSelection({ kind: 'wire', id: wireId });
    setDragState({
      kind: 'segment',
      wireId,
      segIndex,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: 0,
      originY: 0,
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
    const type = e.dataTransfer.getData('application/machky-component') as ComponentType;
    if (!type || !(type in COMPONENT_DEFS)) return;
    const world = screenToWorld(e.clientX, e.clientY);
    addComponent(type, snapToGridEnabled ? snapToGrid(world.x) : world.x, snapToGridEnabled ? snapToGrid(world.y) : world.y);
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
          dragState?.kind === 'pan' ? 'cursor-grabbing' : pendingWireFrom ? 'cursor-crosshair' : 'cursor-default'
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
          <g aria-label="Chữ ghi chú trên mạch">
            {canvasTexts.map((text) => (
              <text
                key={text.id}
                x={text.x}
                y={text.y}
                fill={text.color}
                fontSize={text.fontSize}
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.stopPropagation();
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
                  const next = window.prompt('Sửa chữ ghi chú:', text.text);
                  if (next === null) return;
                  if (next.trim()) {
                    useCircuitStore.getState().updateCanvasText(text.id, { text: next.trim() });
                  } else {
                    useCircuitStore.getState().deleteCanvasText(text.id);
                  }
                }}
                className="cursor-text select-text"
              >
                {text.text}
              </text>
            ))}
          </g>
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
                        x={-def.width / 2 - 10}
                        y={-def.height / 2 - 10}
                        width={def.width + 20}
                        height={def.height + 20}
                        rx={10}
                        fill={isMultiSelected ? '#6366f1' : '#0284c7'}
                        fillOpacity={0.08}
                        stroke={isMultiSelected ? '#6366f1' : '#0284c7'}
                        strokeWidth={1.5 / compScale}
                        strokeDasharray="5 3"
                        className="pointer-events-none"
                      />
                    )}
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

                  {/* Unrotated compact live readout label during simulation */}
                  {isSimulating &&
                    simRes &&
                    comp.type !== 'multimeter' &&
                    comp.type !== 'breadboard' &&
                    comp.type !== 'breadboard_small' &&
                    comp.type !== 'breadboard_large' &&
                    comp.type !== 'wire_junction' &&
                    comp.type !== 'oscilloscope' &&
                    comp.type !== 'mcu' &&
                    comp.type !== 'lcd_16x2' &&
                    comp.type !== 'ac_source_1p' &&
                    comp.type !== 'ac_source_3p' && (() => {
                      const rotMod = ((comp.rotation % 180) + 180) % 180;
                      const halfH = ((rotMod === 90 ? def.width : def.height) / 2) * compScale;
                      let maxBottomPinY = halfH;
                      let hasBottomPin = false;
                      for (const p of def.pins) {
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
                                                            ? `${comp.properties.temperatureC ?? 25}°C · ${formatCurrent(simRes.current)}`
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
                                          ? `THUẬN · ${simRes.actualRpm ?? 0} RPM`
                                          : simRes.motorDirection === 'ccw'
                                            ? `NGƯỢC · ${simRes.actualRpm ?? 0} RPM`
                                            : 'DỪNG'
                                        : comp.type === 'buzzer'
                                          ? simRes.buzzerFreq
                                            ? `KÊU · ${Math.round(simRes.buzzerFreq)}Hz`
                                            : 'IM'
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
                                                      ? `${simRes.actualRpm ?? 0} RPM · ${simRes.current.toFixed(2)}A`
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
                  {def.pins.map((pin) => {
                    const pos = getPinWorldPosition(comp, pin.id);
                    if (!pos) return null;
                    const lx = pos.x - comp.x;
                    const ly = pos.y - comp.y;
                    const pinKey = `${comp.id}:${pin.id}`;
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
                      comp.type === 'breadboard_small' ||
                      comp.type === 'breadboard_large';
                    const isJunction = comp.type === 'wire_junction';
                    const isMcu = comp.type === 'mcu' || comp.type === 'arduino_uno';
                    const shortLabel =
                      pin.id === 'anode' ? 'A' : pin.id === 'cathode' ? 'K' : pin.label;
                    const labelX = Math.abs(pos.dirX) > 0 ? 0 : 12;
                    const labelY = Math.abs(pos.dirX) > 0 ? -11 : 3;

                    return (
                      <g
                        key={pin.id}
                        transform={`translate(${lx}, ${ly})`}
                        onClick={(e) => handlePinClick(e, { componentId: comp.id, pin: pin.id })}
                        onPointerDown={(e) => e.stopPropagation()}
                        onPointerEnter={() => setHoveredPin(pinKey)}
                        onPointerLeave={() => setHoveredPin(null)}
                        className="cursor-crosshair"
                        role="button"
                        tabIndex={isBreadboard ? -1 : 0}
                        aria-label={`Chân ${pin.label} của ${comp.properties.label || comp.id}`}
                      >
                        <circle r={isBreadboard ? 7 : isJunction ? 12 : 13} fill="transparent" />
                        {(isHovered || isSource) && (
                          <circle
                            r={isBreadboard ? 7 : isJunction ? 9 : 10}
                            fill={isSource ? '#0284c7' : '#38bdf8'}
                            fillOpacity={0.32}
                          />
                        )}
                        <circle
                          r={
                            isBreadboard
                              ? isHovered || isSource
                                ? 4.5
                                : 3.2
                              : isJunction
                                ? isHovered || isSource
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
                                : isWireConnected
                                  ? 'fill-slate-800 dark:fill-slate-100 stroke-white dark:stroke-slate-900'
                                  : isBreadboard
                                    ? 'fill-slate-700 stroke-slate-400'
                                    : 'fill-white dark:fill-slate-900 stroke-sky-600 dark:stroke-sky-400'
                          }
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

      {/* Pending wire banner hint */}
      {pendingWireFrom && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm whitespace-nowrap">
          Nhấn lên dây để tạo nút nối · Nhấn vùng trống để đặt điểm bẻ góc · Backspace lùi điểm · Esc/chuột phải hủy
        </div>
      )}

      {selectedCanvasText && (
        <div className="absolute right-3 top-3 flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 p-1.5 shadow-sm dark:border-slate-700 dark:bg-slate-900/95">
          <input
            value={selectedCanvasText.text}
            onChange={(e) => useCircuitStore.getState().updateCanvasText(selectedCanvasText.id, { text: e.target.value })}
            className="w-36 rounded-md border border-slate-200 px-2 py-1 text-xs outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800"
            aria-label="Nội dung chữ"
          />
          <button
            type="button"
            onClick={() => useCircuitStore.getState().updateCanvasText(selectedCanvasText.id, { fontSize: Math.max(8, selectedCanvasText.fontSize - 2) })}
            className="rounded-md px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
          >A−</button>
          <span className="min-w-8 text-center font-mono text-[11px] text-slate-500">{selectedCanvasText.fontSize}</span>
          <button
            type="button"
            onClick={() => useCircuitStore.getState().updateCanvasText(selectedCanvasText.id, { fontSize: Math.min(96, selectedCanvasText.fontSize + 2) })}
            className="rounded-md px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
          >A+</button>
          <input
            type="color"
            value={selectedCanvasText.color}
            onChange={(e) => useCircuitStore.getState().updateCanvasText(selectedCanvasText.id, { color: e.target.value })}
            className="h-7 w-8 cursor-pointer rounded border-0 bg-transparent p-0"
            aria-label="Màu chữ"
          />
          <button
            type="button"
            onClick={() => setTextClipboard({ text: selectedCanvasText.text, fontSize: selectedCanvasText.fontSize, color: selectedCanvasText.color })}
            className="rounded-md px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
          >Copy</button>
          {textClipboard && (
            <button
              type="button"
              onClick={() => addCanvasText({ x: selectedCanvasText.x + 24, y: selectedCanvasText.y + 24, text: textClipboard.text, fontSize: textClipboard.fontSize, color: textClipboard.color })}
              className="rounded-md px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >Paste</button>
          )}
          <button
            type="button"
            onClick={() => {
              useCircuitStore.getState().deleteCanvasText(selectedCanvasText.id);
              setSelectedCanvasTextId(null);
            }}
            className="rounded-md px-2 py-1 text-[11px] text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950"
          >Xóa</button>
        </div>
      )}

      {/* Live simulation warning toast strip */}
      {isSimulating && simulationResult && simulationResult.warnings.length > 0 && (
        <div
          role="alert"
          className="absolute top-3 left-3 max-w-md rounded-lg border border-red-200 bg-white/95 px-3.5 py-2 text-xs text-red-700 shadow-sm dark:border-red-900/60 dark:bg-slate-900/95 dark:text-red-300"
        >
          <p className="font-semibold">Cảnh báo mạch ({simulationResult.warnings.length})</p>
          <p className="mt-0.5 leading-snug">{simulationResult.warnings[0].message}</p>
        </div>
      )}

      {!isSimulating && componentAuditWarnings.length > 0 && (
        <div className="absolute bottom-16 left-3 max-w-sm rounded-lg border border-amber-200 bg-white/95 px-3 py-2 text-[11px] text-amber-800 shadow-sm dark:border-amber-900/60 dark:bg-slate-900/95 dark:text-amber-300">
          <p className="font-semibold">Cần rà tham số ({componentAuditWarnings.length})</p>
          <p className="mt-0.5 truncate">{componentAuditWarnings[0]}</p>
        </div>
      )}

      {/* Bottom-left compact zoom controls */}
      <div className="absolute bottom-3 left-3 flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900/95">
        <button
          type="button"
          onClick={() => setView((v) => ({ ...v, zoom: Math.max(MIN_ZOOM, v.zoom * 0.85) }))}
          className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          aria-label="Thu nhỏ"
          title="Thu nhỏ"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="min-w-[44px] text-center font-mono text-xs font-medium tabular-nums text-slate-600 dark:text-slate-300">
          {zoomPercent}%
        </span>
        <button
          type="button"
          onClick={() => setView((v) => ({ ...v, zoom: Math.min(MAX_ZOOM, v.zoom * 1.18) }))}
          className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          aria-label="Phóng to"
          title="Phóng to"
        >
          <Plus className="h-4 w-4" />
        </button>
        <div className="mx-0.5 h-4 w-px bg-slate-200 dark:bg-slate-700" />
        <button
          type="button"
          onClick={fitToView}
          className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          aria-label="Vừa khung hình"
          title="Vừa khung hình"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Bottom-right subtle live summary */}
      {isSimulating && simulationResult && (
        <div className="pointer-events-none absolute bottom-3 right-3 rounded-lg border border-slate-200 bg-white/95 px-3 py-1.5 font-mono text-xs tabular-nums text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-200">
          {simulationResult.totalCurrent > 1e-5 && (
            <span>DC: {formatCurrent(simulationResult.totalCurrent)}</span>
          )}
          {simulationResult.totalAcCurrent > 0.005 && (
            <>
              {simulationResult.totalCurrent > 1e-5 && (
                <span className="mx-2 text-slate-300 dark:text-slate-600">·</span>
              )}
              <span className="text-orange-600 dark:text-orange-400">
                AC: {simulationResult.totalAcCurrent.toFixed(2)} A
              </span>
            </>
          )}
          {simulationResult.totalCurrent <= 1e-5 && simulationResult.totalAcCurrent <= 0.005 && (
            <span>I tổng: 0.0 mA</span>
          )}
          <span className="mx-2 text-slate-300 dark:text-slate-600">·</span>
          <span>{simulationResult.nodeCount} nút</span>
        </div>
      )}
    </div>
  );
};

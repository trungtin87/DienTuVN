import React from 'react';
import { COMPONENT_DEFS, getPinWorldPosition } from '../../engine/componentMeta';
import { evaluateWireThermal } from '../../engine/physics';
import { getComponentFrameSize } from '../../engine/pinoutCatalog';
import type { CircuitComponent, Wire, WireSimulationResult } from '../../engine/types';
import { buildSvgPathWithBridges, type CrossingBridge } from '../../utils/wireGeometry';

export interface Point {
  x: number;
  y: number;
}

interface Rect {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function getComponentBodyRect(comp: CircuitComponent, pad = 12): Rect | null {
  if (
    comp.type === 'breadboard' ||
    comp.type === 'breadboard_large' ||
    comp.type === 'wire_junction'
  ) {
    return null;
  }
  const def = COMPONENT_DEFS[comp.type];
  if (!def) return null;
  const rad = ((comp.rotation % 180) + 180) % 180;
  const swapped = rad === 90;
  const size = getComponentFrameSize(comp, def);
  const hw = (swapped ? size.height : size.width) / 2 + pad;
  const hh = (swapped ? size.width : size.height) / 2 + pad;
  return {
    minX: comp.x - hw,
    maxX: comp.x + hw,
    minY: comp.y - hh,
    maxY: comp.y + hh,
  };
}

function segmentHitsRect(a: Point, b: Point, r: Rect): boolean {
  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);
  if (Math.abs(a.y - b.y) < 0.5) {
    // horizontal
    return a.y > r.minY && a.y < r.maxY && maxX > r.minX && minX < r.maxX;
  }
  if (Math.abs(a.x - b.x) < 0.5) {
    // vertical
    return a.x > r.minX && a.x < r.maxX && maxY > r.minY && minY < r.maxY;
  }
  return false;
}

function detourPointsAroundRects(pts: Point[], rects: Rect[]): Point[] {
  if (rects.length === 0) return pts;
  let result = pts;
  for (const r of rects) {
    const next: Point[] = [result[0]];
    for (let i = 0; i < result.length - 1; i++) {
      const a = result[i];
      const b = result[i + 1];
      // Skip short stub segments right at the pin exits
      if (i === 0 || i === result.length - 2 || !segmentHitsRect(a, b, r)) {
        next.push(b);
        continue;
      }
      if (Math.abs(a.y - b.y) < 0.5) {
        // Detour horizontal segment above or below the component body
        const goAbove = Math.abs(a.y - r.minY) <= Math.abs(r.maxY - a.y);
        const detourY = goAbove ? r.minY - 8 : r.maxY + 8;
        next.push({ x: a.x, y: detourY }, { x: b.x, y: detourY }, b);
      } else if (Math.abs(a.x - b.x) < 0.5) {
        // Detour vertical segment left or right of the component body
        const goLeft = Math.abs(a.x - r.minX) <= Math.abs(r.maxX - a.x);
        const detourX = goLeft ? r.minX - 8 : r.maxX + 8;
        next.push({ x: detourX, y: a.y }, { x: detourX, y: b.y }, b);
      } else {
        next.push(b);
      }
    }
    result = next;
  }
  return result;
}

function collapsePoints(pts: Point[]): Point[] {
  // Remove consecutive duplicates first
  const dedup: Point[] = [];
  for (const pt of pts) {
    const prev = dedup[dedup.length - 1];
    if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) > 0.5) {
      dedup.push(pt);
    }
  }
  // Remove redundant middle points on straight horizontal or vertical runs (including reversals)
  let changed = true;
  let curr = dedup;
  while (changed && curr.length > 2) {
    changed = false;
    const next: Point[] = [curr[0]];
    for (let i = 1; i < curr.length - 1; i++) {
      const a = next[next.length - 1];
      const b = curr[i];
      const c = curr[i + 1];
      const sameX = Math.abs(a.x - b.x) < 0.5 && Math.abs(b.x - c.x) < 0.5;
      const sameY = Math.abs(a.y - b.y) < 0.5 && Math.abs(b.y - c.y) < 0.5;
      if (sameX || sameY) {
        changed = true;
        continue;
      }
      next.push(b);
    }
    next.push(curr[curr.length - 1]);
    curr = next;
  }
  return curr;
}

/**
 * Generates a neat rounded orthogonal (Manhattan) SVG path between two pins.
 */
export function buildOrthogonalPath(
  p1: { x: number; y: number; dirX: number; dirY: number },
  p2: { x: number; y: number; dirX: number; dirY: number },
  avoidRects: Rect[] = []
): string {
  const stub = 20;
  const s1: Point = { x: p1.x + p1.dirX * stub, y: p1.y + p1.dirY * stub };
  const s2: Point = { x: p2.x + p2.dirX * stub, y: p2.y + p2.dirY * stub };

  let pts: Point[] = [{ x: p1.x, y: p1.y }, s1];

  const dx = s2.x - s1.x;
  const dy = s2.y - s1.y;

  const r1 = avoidRects[0];
  const r2 = avoidRects[1];

  if (Math.abs(p1.dirX) === Math.abs(p2.dirX)) {
    // Both horizontal or both vertical
    if (Math.abs(p1.dirX) > 0) {
      const midX = s1.x + dx / 2;
      pts.push({ x: midX, y: s1.y }, { x: midX, y: s2.y });
    } else {
      const midY = s1.y + dy / 2;
      pts.push({ x: s1.x, y: midY }, { x: s2.x, y: midY });
    }
  } else {
    // Perpendicular exit directions: pick side-clearance route if direct corner crosses either body
    const cornerA: Point = Math.abs(p1.dirX) > 0 ? { x: s2.x, y: s1.y } : { x: s1.x, y: s2.y };
    const hitsAny =
      avoidRects.some(
        (r) => segmentHitsRect(s1, cornerA, r) || segmentHitsRect(cornerA, s2, r)
      );

    if (!hitsAny) {
      pts.push(cornerA);
    } else if (Math.abs(p1.dirX) > 0 && r2) {
      // p1 exits horizontally, p2 exits vertically -> skirt past the closer vertical edge of r2
      const goLeft = s1.x <= (r2.minX + r2.maxX) / 2;
      const sideX = goLeft ? r2.minX - 10 : r2.maxX + 10;
      pts.push({ x: sideX, y: s1.y }, { x: sideX, y: s2.y });
    } else if (Math.abs(p2.dirX) > 0 && r1) {
      // p1 exits vertically, p2 exits horizontally -> skirt past the closer vertical edge of r1
      const goLeft = s2.x <= (r1.minX + r1.maxX) / 2;
      const sideX = goLeft ? r1.minX - 10 : r1.maxX + 10;
      pts.push({ x: s1.x, y: s2.y }, { x: sideX, y: s2.y });
      // Ensure we skirt cleanly when s1 is opposite s2.y across r1
      if (segmentHitsRect(s1, { x: s1.x, y: s2.y }, r1)) {
        pts = [{ x: p1.x, y: p1.y }, s1, { x: sideX, y: s1.y }, { x: sideX, y: s2.y }];
      }
    } else {
      pts.push(cornerA);
    }
  }

  pts.push(s2, { x: p2.x, y: p2.y });
  // Final body-avoidance pass for any remaining crossings
  const hasCrossing = avoidRects.some((r) => {
    for (let i = 1; i < pts.length - 2; i++) {
      if (segmentHitsRect(pts[i], pts[i + 1], r)) return true;
    }
    return false;
  });
  if (hasCrossing) {
    // Check if routing via outer side of r2 (when p2 is vertical) clears everything cleanly
    if (Math.abs(p2.dirY) > 0 && r2) {
      const goRight = s1.x >= (r2.minX + r2.maxX) / 2;
      const sideX = goRight ? r2.maxX + 10 : r2.minX - 10;
      const candidate: Point[] = [
        { x: p1.x, y: p1.y },
        s1,
        { x: sideX, y: s1.y },
        { x: sideX, y: s2.y },
        s2,
        { x: p2.x, y: p2.y },
      ];
      pts = detourPointsAroundRects(candidate, avoidRects);
    } else {
      pts = detourPointsAroundRects(pts, avoidRects);
    }
  }

  const clean = collapsePoints(pts);

  if (clean.length <= 2) {
    return clean.map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
  }

  // Round corners tightly for crisp Tinkercad/CAD wiring appearance
  const radius = 6;
  let d = `M ${clean[0].x} ${clean[0].y}`;
  for (let i = 1; i < clean.length - 1; i++) {
    const prev = clean[i - 1];
    const curr = clean[i];
    const next = clean[i + 1];
    const d1 = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    const d2 = Math.hypot(next.x - curr.x, next.y - curr.y);
    const r = Math.min(radius, d1 / 2, d2 / 2);
    if (r < 1) {
      d += ` L ${curr.x} ${curr.y}`;
      continue;
    }
    const ax = curr.x - ((curr.x - prev.x) / d1) * r;
    const ay = curr.y - ((curr.y - prev.y) / d1) * r;
    const bx = curr.x + ((next.x - curr.x) / d2) * r;
    const by = curr.y + ((next.y - curr.y) / d2) * r;
    d += ` L ${ax} ${ay} Q ${curr.x} ${curr.y} ${bx} ${by}`;
  }
  const last = clean[clean.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

export function pointsToRoundedPath(pts: Point[], radius = 6): string {
  const clean = collapsePoints(pts);
  if (clean.length <= 2) {
    return clean.map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
  }
  let d = `M ${clean[0].x} ${clean[0].y}`;
  for (let i = 1; i < clean.length - 1; i++) {
    const prev = clean[i - 1];
    const curr = clean[i];
    const next = clean[i + 1];
    const d1 = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    const d2 = Math.hypot(next.x - curr.x, next.y - curr.y);
    const r = Math.min(radius, d1 / 2, d2 / 2);
    if (r < 1) {
      d += ` L ${curr.x} ${curr.y}`;
      continue;
    }
    const ax = curr.x - ((curr.x - prev.x) / d1) * r;
    const ay = curr.y - ((curr.y - prev.y) / d1) * r;
    const bx = curr.x + ((next.x - curr.x) / d2) * r;
    const by = curr.y + ((next.y - curr.y) / d2) * r;
    d += ` L ${ax} ${ay} Q ${curr.x} ${curr.y} ${bx} ${by}`;
  }
  const last = clean[clean.length - 1];
  d += ` L ${last.x} ${last.y}`;
  return d;
}

/**
 * Expands a list of anchor points (pin1, ...waypoints, pin2) into a clean orthogonal polyline.
 */
export function buildWaypointPoints(anchors: Point[]): Point[] {
  if (anchors.length <= 1) return anchors;
  const out: Point[] = [anchors[0]];
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (Math.abs(a.x - b.x) > 0.5 && Math.abs(a.y - b.y) > 0.5) {
      // Horizontal-first orthogonal elbow
      out.push({ x: b.x, y: a.y });
    }
    out.push(b);
  }
  return collapsePoints(out);
}

interface WireRendererProps {
  wire: Wire;
  componentsById: Map<string, CircuitComponent>;
  points?: Point[];
  bridges?: CrossingBridge[];
  isSelected: boolean;
  isSimulating: boolean;
  simResult?: WireSimulationResult;
  onSelect: (wireId: string) => void;
  isWiringMode?: boolean;
  onWireHoverPoint?: (wireId: string, clientX: number, clientY: number) => void;
  onWireHoverLeave?: (wireId: string) => void;
  onWirePointClick?: (
    e: React.MouseEvent | React.PointerEvent,
    wireId: string,
    clientX: number,
    clientY: number
  ) => void;
  onWireDoubleClick?: (e: React.MouseEvent, wireId: string, clientX: number, clientY: number) => void;
  onWaypointPointerDown?: (e: React.PointerEvent, wireId: string, wpIndex: number) => void;
  onWaypointDoubleClick?: (e: React.MouseEvent, wireId: string, wpIndex: number) => void;
  onInsertWaypoint?: (e: React.PointerEvent, wireId: string, insertIndex: number, pt: Point) => void;
  onSegmentPointerDown?: (e: React.PointerEvent, wireId: string, segIndex: number, isHoriz: boolean) => void;
}

export const WireRenderer: React.FC<WireRendererProps> = ({
  wire,
  componentsById,
  points,
  bridges = [],
  isSelected,
  isSimulating,
  simResult,
  onSelect,
  isWiringMode = false,
  onWireHoverPoint,
  onWireHoverLeave,
  onWirePointClick,
  onWireDoubleClick,
  onWaypointPointerDown,
  onWaypointDoubleClick,
  onInsertWaypoint,
  onSegmentPointerDown,
}) => {
  const fromComp = componentsById.get(wire.from.componentId);
  const toComp = componentsById.get(wire.to.componentId);
  if (!fromComp || !toComp) return null;

  const p1 = getPinWorldPosition(fromComp, wire.from.pin);
  const p2 = getPinWorldPosition(toComp, wire.to.pin);
  if (!p1 || !p2) return null;

  const hasManualWaypoints = Boolean(wire.waypoints && wire.waypoints.length > 0);
  const polyPts: Point[] =
    points && points.length >= 2
      ? points
      : hasManualWaypoints
        ? buildWaypointPoints([{ x: p1.x, y: p1.y }, ...(wire.waypoints ?? []), { x: p2.x, y: p2.y }])
        : [];

  let d: string;
  if (polyPts.length >= 2 && bridges.length > 0) {
    d = buildSvgPathWithBridges(polyPts, bridges, 6);
  } else if (polyPts.length >= 2) {
    d = pointsToRoundedPath(polyPts);
  } else {
    const avoidRects: Rect[] = [];
    const r1 = getComponentBodyRect(fromComp, 10);
    const r2 = getComponentBodyRect(toComp, 10);
    if (r1) avoidRects.push(r1);
    if (r2) avoidRects.push(r2);
    d = buildOrthogonalPath(p1, p2, avoidRects);
  }

  const isPipe = wire.kind === 'pipe';
  const isPipeBurst = isPipe && isSimulating && Boolean(simResult?.pipeBurst);
  const isBurned = !isPipe && Boolean(wire.burned);
  const current = simResult?.current ?? 0;
  const absCurrent = Math.abs(current);
  const isActive = isSimulating && !isBurned && (simResult?.active || absCurrent >= 1e-7);
  const thermal = !isPipe && isSimulating
    ? evaluateWireThermal(isBurned ? 0 : current, wire.gaugeMm2, isBurned)
    : evaluateWireThermal(0, wire.gaugeMm2, isBurned);
  const isOverheated = !isPipe && isSimulating && !isBurned && thermal.thermalState === 'overheated';
  const displayStroke = isBurned || isPipeBurst ? '#dc2626' : (thermal.colorOverride ?? wire.color);
  const isHot = !isPipe && isSimulating && !isBurned && (thermal.thermalState === 'warm' || thermal.thermalState === 'overheated');
  const isFaultWire = isBurned || isOverheated || isPipeBurst;

  const pipeStrokeW = isPipe
    ? Math.max(6, Math.min(13, (wire.pipeDiameterMm ?? 25) * 0.24))
    : 0;

  // Tốc độ và độ rõ dòng chảy theo thang log/min-max để dòng nhỏ (0.1 µA – 10 mA như ESP32/OLED/SD/Micro) luôn chạy rõ từ Dương sang Âm
  const currentLogNorm = isPipe
    ? 1
    : Math.max(0, Math.min(1, (Math.log10(Math.max(1e-7, absCurrent)) + 7) / 6.5));
  const durationSec = isPipe
    ? Math.max(0.35, Math.min(1.6, 1200 / Math.max(100, simResult?.flowRateLph ?? 200)))
    : Math.max(0.3, Math.min(1.65, 1.65 - currentLogNorm * 1.35));
  const flowOpacity = isPipe ? 1 : 0.78 + currentLogNorm * 0.22;
  const reverse = !isPipe && current < 0;

  // Midpoint anchors for quick click-and-drag bend insertion when selected
  const handleAnchors: Point[] = [
    { x: p1.x, y: p1.y },
    ...(wire.waypoints ?? []),
    { x: p2.x, y: p2.y },
  ];

  return (
    <g
      className={isWiringMode ? 'cursor-crosshair' : 'cursor-pointer'}
      data-wire-id={wire.id}
      data-wire-fault={isFaultWire ? (isBurned ? 'burned' : 'overheated') : undefined}
      onPointerDown={(e) => {
        if (isWiringMode && e.button === 0 && onWirePointClick) {
          e.stopPropagation();
          e.preventDefault();
          onWirePointClick(e, wire.id, e.clientX, e.clientY);
        }
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (isWiringMode) return;
        onSelect(wire.id);
      }}
      onDoubleClick={(e) => {
        if (onWireDoubleClick) {
          e.stopPropagation();
          onWireDoubleClick(e, wire.id, e.clientX, e.clientY);
        }
      }}
      onPointerMove={(e) => {
        if (isWiringMode && onWireHoverPoint) {
          onWireHoverPoint(wire.id, e.clientX, e.clientY);
        }
      }}
      onPointerLeave={() => {
        if (onWireHoverLeave) onWireHoverLeave(wire.id);
      }}
    >
      {/* Generous invisible hit area for easy selection & wire-tapping */}
      <path d={d} fill="none" stroke="transparent" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />

      {/* Warm/Overheat/Burned fault halo (nhấp nháy đỏ khi quá dòng hoặc cháy đứt) */}
      {(isFaultWire || isHot) && (
        <path
          d={d}
          fill="none"
          stroke={isFaultWire ? '#ef4444' : '#f97316'}
          strokeWidth={isFaultWire ? 11 : 10}
          strokeOpacity={isFaultWire ? 0.52 : 0.25}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`${isFaultWire ? 'wire-fault-blink' : 'wire-heat-pulse'} pointer-events-none`}
        />
      )}

      {/* Selection halo */}
      {isSelected && (
        <path
          d={d}
          fill="none"
          stroke="#0284c7"
          strokeWidth={8}
          strokeOpacity={0.32}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Main wire or cylindrical hydraulic pipe */}
      {isPipe ? (
        <>
          <path
            d={d}
            fill="none"
            stroke={displayStroke}
            strokeWidth={pipeStrokeW + (isSelected ? 2 : 0)}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={isPipeBurst ? 'wire-fault-blink' : undefined}
          />
          <path
            d={d}
            fill="none"
            stroke="#e0f2fe"
            strokeWidth={Math.max(2, pipeStrokeW - 4)}
            strokeOpacity={0.55}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none"
          />
          {isSimulating && (simResult?.flowRateLph ?? 0) > 1 && (
            <path
              d={d}
              fill="none"
              stroke={isPipeBurst ? '#93c5fd' : '#38bdf8'}
              strokeWidth={Math.max(2.2, pipeStrokeW - 4.5)}
              strokeDasharray="6 10"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none wire-flow-fwd"
              style={{
                animationDuration: `${durationSec.toFixed(2)}s`,
                animationDirection: simResult?.reverseFlow ? 'reverse' : 'normal',
              }}
            />
          )}
          {(() => {
            const pts = polyPts.length >= 2 ? polyPts : [p1, p2];
            const midSeg = Math.floor((pts.length - 1) / 2);
            const midA = pts[midSeg];
            const midB = pts[midSeg + 1] ?? midA;
            const mx = (midA.x + midB.x) / 2;
            const my = (midA.y + midB.y) / 2;
            const pBar = simResult?.pressureBar ?? 0;
            const vMs = simResult?.velocityMs ?? 0;
            const flowLph = simResult?.flowRateLph ?? 0;
            const segLen = Math.hypot(midB.x - midA.x, midB.y - midA.y);
            const segAngleDeg = (Math.atan2(midB.y - midA.y, midB.x - midA.x) * 180) / Math.PI;
            const chevronAngle = simResult?.reverseFlow ? segAngleDeg + 180 : segAngleDeg;
            const showChevron = isSimulating && flowLph > 1 && !isPipeBurst && segLen >= 28;
            const showTelemetry =
              isSimulating && !isPipeBurst && (isSelected || (pBar > 0.25 && segLen >= 88) || ((wire.lengthM ?? 0) > 0 && segLen >= 60));
            const pipeLen = wire.lengthM;
            const telemetryLabel =
              pipeLen !== undefined && pipeLen > 0
                ? `${pipeLen}m · ${pBar.toFixed(1)}b · -${(simResult?.frictionLossBar ?? 0).toFixed(1)}b`
                : `${pBar.toFixed(1)} bar · ${vMs.toFixed(1)} m/s`;
            const pillW = Math.max(76, telemetryLabel.length * 4.7 + 12);
            return (
              <>
                {showChevron && (
                  <g
                    transform={`translate(${mx}, ${my}) rotate(${chevronAngle})`}
                    className="pointer-events-none"
                  >
                    <path
                      d="M -4 -3.5 L 3 0 L -4 3.5"
                      fill="none"
                      stroke="#f0f9ff"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                )}
                {isPipeBurst && (
                  <g transform={`translate(${mx}, ${my})`} className="pointer-events-none">
                    {/* Tia nước phun vỡ ống */}
                    <circle cx={-8} cy={-6} r={3} fill="#38bdf8" className="pipe-burst-spray" style={{ animationDelay: '0s' }} />
                    <circle cx={0} cy={-8} r={3.5} fill="#bae6fd" className="pipe-burst-spray" style={{ animationDelay: '0.18s' }} />
                    <circle cx={9} cy={-5} r={2.8} fill="#0ea5e9" className="pipe-burst-spray" style={{ animationDelay: '0.35s' }} />
                    <circle cx={-4} cy={-10} r={2.2} fill="#e0f2fe" className="pipe-burst-spray" style={{ animationDelay: '0.5s' }} />
                    {/* Vết nứt chữ X đỏ */}
                    <path d="M -6 -6 L 6 6 M 6 -6 L -6 6" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" />
                    <path d="M -6 -6 L 6 6 M 6 -6 L -6 6" stroke="#991b1b" strokeWidth={1.6} strokeLinecap="round" />
                    {/* Nhãn cảnh báo vỡ ống */}
                    <rect x={-40} y={-34} width={80} height={17} rx={4} fill="#dc2626" stroke="#fef2f2" strokeWidth={1} />
                    <text x={0} y={-22.5} textAnchor="middle" fill="#ffffff" fontSize={8.2} fontWeight={700} className="select-none font-mono">
                      VỠ ỐNG! {pBar.toFixed(1)}b
                    </text>
                  </g>
                )}
                {showTelemetry && (
                  <g transform={`translate(${mx}, ${my - 16})`} className="pointer-events-none">
                    <rect x={-pillW / 2} y={-9} width={pillW} height={14} rx={4} fill="#0f172a" fillOpacity={isSelected ? 0.92 : 0.78} />
                    <text x={0} y={1} textAnchor="middle" fill="#7dd3fc" fontSize={7.1} fontWeight={600} className="select-none font-mono">
                      {telemetryLabel}
                    </text>
                  </g>
                )}
              </>
            );
          })()}
        </>
      ) : (
        <path
          d={d}
          fill="none"
          stroke={displayStroke}
          strokeWidth={isSelected || isFaultWire ? 4 : wire.gaugeMm2 && wire.gaugeMm2 >= 2.5 ? 3.8 : wire.gaugeMm2 && wire.gaugeMm2 <= 0.5 ? 2.4 : 3}
          strokeDasharray={isBurned ? '6 6' : undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`transition-[stroke-width,stroke] ${
            isBurned ? 'wire-fault-blink' : ''
          } ${
            !isBurned && !thermal.colorOverride && wire.color === '#334155' ? 'dark:stroke-slate-400' : ''
          }`}
        />
      )}

      {/* Interactive invisible orthogonal segment drag handles */}
      {!isWiringMode &&
        polyPts.length >= 2 &&
        onSegmentPointerDown &&
        polyPts.slice(0, -1).map((a, segIdx) => {
          const b = polyPts[segIdx + 1];
          const isHoriz = Math.abs(a.y - b.y) < 1;
          const isVert = Math.abs(a.x - b.x) < 1;
          if (!isHoriz && !isVert) return null;
          if (Math.hypot(b.x - a.x, b.y - a.y) < 22) return null;
          return (
            <line
              key={`seg-${segIdx}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke="transparent"
              strokeWidth={12}
              className={isHoriz ? 'cursor-ns-resize' : 'cursor-ew-resize'}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.stopPropagation();
                onSegmentPointerDown(e, wire.id, segIdx, isHoriz);
              }}
            />
          );
        })}

      {/* Animated current flow when simulating (chỉ cho dây điện, KHÔNG vẽ hạt điện trên ống nước) */}
      {isActive && !isPipe && simResult?.isAc && (
        <path
          d={d}
          fill="none"
          stroke="#fb923c"
          strokeOpacity={flowOpacity}
          strokeWidth={4}
          strokeDasharray="6 10"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="wire-ac-flow pointer-events-none"
          style={{ animationDuration: `${Math.max(0.4, Math.min(1.8, durationSec * 0.7)).toFixed(2)}s` }}
        />
      )}
      {isActive && !isPipe && !simResult?.isAc && (
        <path
          d={d}
          fill="none"
          stroke="#fef08a"
          strokeOpacity={flowOpacity}
          strokeWidth={isSelected ? 4.4 : 3.8}
          strokeDasharray="4 20"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="wire-current-flow pointer-events-none"
          style={{
            animationDuration: `${durationSec.toFixed(2)}s`,
            animationDirection: reverse ? 'reverse' : 'normal',
          }}
        />
      )}

      {/* Nhãn suy hao chiều dài dây AC khi người dùng bật lengthM > 0 */}
      {isSimulating && !isPipe && (wire.lengthM ?? 0) > 0 && simResult?.isAc && (() => {
        const pts = polyPts.length >= 2 ? polyPts : [p1, p2];
        const midSeg = Math.floor((pts.length - 1) / 2);
        const midA = pts[midSeg];
        const midB = pts[midSeg + 1] ?? midA;
        const mx = (midA.x + midB.x) / 2;
        const my = (midA.y + midB.y) / 2;
        const dv = simResult.voltageDropV ?? 0;
        const lbl = dv > 0.05 ? `${wire.lengthM}m · -${dv.toFixed(1)}V` : `${wire.lengthM}m`;
        const w = Math.max(48, lbl.length * 4.8 + 10);
        const isHighDrop = dv >= 10;
        return (
          <g transform={`translate(${mx}, ${my - 14})`} className="pointer-events-none">
            <rect
              x={-w / 2}
              y={-8}
              width={w}
              height={13}
              rx={3.5}
              fill={isHighDrop ? '#7c2d12' : '#0f172a'}
              fillOpacity={0.88}
            />
            <text
              x={0}
              y={1}
              textAnchor="middle"
              fill={isHighDrop ? '#fdba74' : '#fde68a'}
              fontSize={7.0}
              fontWeight={600}
              className="select-none font-mono"
            >
              {lbl}
            </text>
          </g>
        );
      })()}

      {/* Manual wire bend handles & midpoint '+' inserters when selected */}
      {isSelected && (
        <g>
          {handleAnchors.slice(0, -1).map((a, segIdx) => {
            const b = handleAnchors[segIdx + 1];
            const dist = Math.hypot(b.x - a.x, b.y - a.y);
            if (dist < 44) return null;
            const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
            return (
              <g
                key={`ins-${segIdx}`}
                transform={`translate(${mid.x}, ${mid.y})`}
                className="cursor-copy"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onInsertWaypoint?.(e, wire.id, segIdx, mid);
                }}
              >
                <circle r={9} fill="transparent" />
                <circle
                  r={5.5}
                  className="fill-white stroke-sky-600 dark:fill-slate-900 dark:stroke-sky-400"
                  strokeWidth={1.5}
                />
                <path d="M -2.5 0 L 2.5 0 M 0 -2.5 L 0 2.5" className="stroke-sky-600 dark:stroke-sky-400" strokeWidth={1.4} strokeLinecap="round" />
              </g>
            );
          })}
          {(wire.waypoints ?? []).map((wp, idx) => (
            <g
              key={`wp-${idx}`}
              transform={`translate(${wp.x}, ${wp.y})`}
              className="cursor-grab active:cursor-grabbing"
              onPointerDown={(e) => {
                e.stopPropagation();
                onWaypointPointerDown?.(e, wire.id, idx);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onWaypointDoubleClick?.(e, wire.id, idx);
              }}
            >
              <circle r={11} fill="transparent" />
              <circle
                r={5.5}
                fill="#0284c7"
                stroke="#ffffff"
                strokeWidth={2}
              />
            </g>
          ))}
        </g>
      )}
    </g>
  );
};

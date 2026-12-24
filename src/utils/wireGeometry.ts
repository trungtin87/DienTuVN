import { getPinWorldPosition } from '../engine/componentMeta';
import type { CircuitComponent, Wire, WireJunction, WireWaypoint } from '../engine/types';

export interface Point2D {
  x: number;
  y: number;
}

export interface CrossingBridge {
  x: number;
  y: number;
  orientation: 'horizontal' | 'vertical';
  otherWireId: string;
}

export interface AlignmentGuide {
  axis: 'x' | 'y';
  value: number;
  from: number;
  to: number;
}

/**
 * Xây dựng mảng điểm trực giao (Vuông góc L/Z/U) cho một dây dẫn,
 * dùng chung cho bộ vẽ SVG, phát hiện cầu nhảy (jump arc) và kéo thả đoạn dây.
 */
export function getWirePolylinePoints(
  wire: Wire,
  componentsById: Record<string, CircuitComponent>
): Point2D[] {
  const fromComp = componentsById[wire.from.componentId];
  const toComp = componentsById[wire.to.componentId];
  if (!fromComp || !toComp) return [];

  const start = getPinWorldPosition(fromComp, wire.from.pin);
  const end = getPinWorldPosition(toComp, wire.to.pin);
  if (!start || !end) return [];

  const waypoints = wire.waypoints ?? [];
  if (waypoints.length > 0) {
    const pts: Point2D[] = [{ x: start.x, y: start.y }];
    let prev = pts[0];
    for (const wp of waypoints) {
      if (Math.abs(prev.x - wp.x) > 0.5 && Math.abs(prev.y - wp.y) > 0.5) {
        // Bẻ góc vuông gọn gàng theo hướng ưu tiên của chân đầu
        const horizFirst = Math.abs(start.dirX) >= Math.abs(start.dirY);
        if (pts.length === 1 && !horizFirst) {
          pts.push({ x: prev.x, y: wp.y });
        } else {
          pts.push({ x: wp.x, y: prev.y });
        }
      }
      pts.push({ x: wp.x, y: wp.y });
      prev = { x: wp.x, y: wp.y };
    }
    if (Math.abs(prev.x - end.x) > 0.5 && Math.abs(prev.y - end.y) > 0.5) {
      pts.push({ x: prev.x, y: end.y });
    }
    pts.push({ x: end.x, y: end.y });
    return simplifyOrthogonalPoints(pts);
  }

  return buildAutoOrthogonalPoints(start, end);
}

function buildAutoOrthogonalPoints(
  start: { x: number; y: number; dirX: number; dirY: number },
  end: { x: number; y: number; dirX: number; dirY: number }
): Point2D[] {
  const sHoriz = Math.abs(start.dirX) >= Math.abs(start.dirY);
  const eHoriz = Math.abs(end.dirX) >= Math.abs(end.dirY);
  const pts: Point2D[] = [{ x: start.x, y: start.y }];

  if (Math.abs(start.x - end.x) < 1 || Math.abs(start.y - end.y) < 1) {
    pts.push({ x: end.x, y: end.y });
    return pts;
  }

  if (sHoriz && eHoriz) {
    const midX = Math.round((start.x + end.x) / 2);
    pts.push({ x: midX, y: start.y }, { x: midX, y: end.y }, { x: end.x, y: end.y });
  } else if (!sHoriz && !eHoriz) {
    const midY = Math.round((start.y + end.y) / 2);
    pts.push({ x: start.x, y: midY }, { x: end.x, y: midY }, { x: end.x, y: end.y });
  } else if (sHoriz && !eHoriz) {
    pts.push({ x: end.x, y: start.y }, { x: end.x, y: end.y });
  } else {
    pts.push({ x: start.x, y: end.y }, { x: end.x, y: end.y });
  }

  return simplifyOrthogonalPoints(pts);
}

/** Loại bỏ các điểm trùng nhau hoặc thẳng hàng dư thừa */
export function simplifyOrthogonalPoints(pts: Point2D[]): Point2D[] {
  if (pts.length <= 2) return pts;
  const dedup: Point2D[] = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const prev = dedup[dedup.length - 1];
    if (Math.hypot(pts[i].x - prev.x, pts[i].y - prev.y) > 0.5) {
      dedup.push(pts[i]);
    }
  }
  if (dedup.length <= 2) return dedup;
  const out: Point2D[] = [dedup[0]];
  for (let i = 1; i < dedup.length - 1; i++) {
    const a = out[out.length - 1];
    const b = dedup[i];
    const c = dedup[i + 1];
    const sameX = Math.abs(a.x - b.x) < 0.8 && Math.abs(b.x - c.x) < 0.8;
    const sameY = Math.abs(a.y - b.y) < 0.8 && Math.abs(b.y - c.y) < 0.8;
    if (!sameX && !sameY) {
      out.push(b);
    }
  }
  out.push(dedup[dedup.length - 1]);
  return out;
}

/**
 * Tìm tất cả giao điểm vuông góc giữa các dây dẫn khác nhau.
 * Nếu vị trí giao điểm chưa có chấm nối (junction), trả về cầu nhảy (bridge) cho dây vẽ sau.
 */
export function findSegmentCrossings(
  wirePolylines: Array<{ id: string; points: Point2D[] }>,
  junctions: WireJunction[] = [],
  margin = 8
): {
  bridgesByWireId: Record<string, CrossingBridge[]>;
  allCrossings: Array<{ x: number; y: number; wireA: string; wireB: string; hasJunction: boolean }>;
} {
  const bridgesByWireId: Record<string, CrossingBridge[]> = {};
  const allCrossings: Array<{
    x: number;
    y: number;
    wireA: string;
    wireB: string;
    hasJunction: boolean;
  }> = [];

  for (let i = 0; i < wirePolylines.length; i++) {
    const wA = wirePolylines[i];
    for (let j = i + 1; j < wirePolylines.length; j++) {
      const wB = wirePolylines[j];
      for (let sa = 0; sa < wA.points.length - 1; sa++) {
        const a1 = wA.points[sa];
        const a2 = wA.points[sa + 1];
        const aHoriz = Math.abs(a1.y - a2.y) < 1;
        const aVert = Math.abs(a1.x - a2.x) < 1;
        if (!aHoriz && !aVert) continue;

        for (let sb = 0; sb < wB.points.length - 1; sb++) {
          const b1 = wB.points[sb];
          const b2 = wB.points[sb + 1];
          const bHoriz = Math.abs(b1.y - b2.y) < 1;
          const bVert = Math.abs(b1.x - b2.x) < 1;
          if (!bHoriz && !bVert) continue;
          if (aHoriz === bHoriz) continue; // Song song không cắt vuông góc

          const h1 = aHoriz ? a1 : b1;
          const h2 = aHoriz ? a2 : b2;
          const v1 = aVert ? a1 : b1;
          const v2 = aVert ? a2 : b2;

          const ix = v1.x;
          const iy = h1.y;
          const minHX = Math.min(h1.x, h2.x) + margin;
          const maxHX = Math.max(h1.x, h2.x) - margin;
          const minVY = Math.min(v1.y, v2.y) + margin;
          const maxVY = Math.max(v1.y, v2.y) - margin;

          if (ix > minHX && ix < maxHX && iy > minVY && iy < maxVY) {
            const hasJunction = junctions.some(
              (jn) => Math.hypot(jn.x - ix, jn.y - iy) < 10
            );
            allCrossings.push({ x: ix, y: iy, wireA: wA.id, wireB: wB.id, hasJunction });
            if (!hasJunction) {
              // Vẽ cầu nhảy trên dây nằm trên (wB) để nhìn rõ 2 dây không chập nhau
              if (!bridgesByWireId[wB.id]) bridgesByWireId[wB.id] = [];
              bridgesByWireId[wB.id].push({
                x: ix,
                y: iy,
                orientation: bHoriz ? 'horizontal' : 'vertical',
                otherWireId: wA.id,
              });
            }
          }
        }
      }
    }
  }

  return { bridgesByWireId, allCrossings };
}

/**
 * Chuyển đổi mảng điểm polyline thành chuỗi SVG path `d`,
 * tự động uốn cong hình bán nguyệt (jump arc) tại các vị trí có cầu nhảy.
 */
export function buildSvgPathWithBridges(
  points: Point2D[],
  bridges: CrossingBridge[] = [],
  arcRadius = 6
): string {
  if (points.length < 2) return '';
  const parts: string[] = [`M ${points[0].x} ${points[0].y}`];

  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const isHoriz = Math.abs(p1.y - p2.y) < 1;
    const isVert = Math.abs(p1.x - p2.x) < 1;

    if (isHoriz && bridges.length > 0) {
      const dir = p2.x >= p1.x ? 1 : -1;
      const segBridges = bridges
        .filter(
          (b) =>
            b.orientation === 'horizontal' &&
            Math.abs(b.y - p1.y) < 1.5 &&
            b.x > Math.min(p1.x, p2.x) + arcRadius + 1 &&
            b.x < Math.max(p1.x, p2.x) - arcRadius - 1
        )
        .sort((a, b) => (dir === 1 ? a.x - b.x : b.x - a.x));

      for (const b of segBridges) {
        const enterX = b.x - dir * arcRadius;
        const exitX = b.x + dir * arcRadius;
        // Vẽ bán nguyệt nhảy lên trên (sweep=1 khi đi trái->phải, sweep=0 khi phải->trái)
        parts.push(`L ${enterX} ${p1.y}`);
        parts.push(`A ${arcRadius} ${arcRadius} 0 0 ${dir === 1 ? 1 : 0} ${exitX} ${p1.y}`);
      }
      parts.push(`L ${p2.x} ${p2.y}`);
    } else if (isVert && bridges.length > 0) {
      const dir = p2.y >= p1.y ? 1 : -1;
      const segBridges = bridges
        .filter(
          (b) =>
            b.orientation === 'vertical' &&
            Math.abs(b.x - p1.x) < 1.5 &&
            b.y > Math.min(p1.y, p2.y) + arcRadius + 1 &&
            b.y < Math.max(p1.y, p2.y) - arcRadius - 1
        )
        .sort((a, b) => (dir === 1 ? a.y - b.y : b.y - a.y));

      for (const b of segBridges) {
        const enterY = b.y - dir * arcRadius;
        const exitY = b.y + dir * arcRadius;
        parts.push(`L ${p1.x} ${enterY}`);
        parts.push(`A ${arcRadius} ${arcRadius} 0 0 ${dir === 1 ? 1 : 0} ${p1.x} ${exitY}`);
      }
      parts.push(`L ${p2.x} ${p2.y}`);
    } else {
      parts.push(`L ${p2.x} ${p2.y}`);
    }
  }

  return parts.join(' ');
}

/**
 * Dịch chuyển nguyên một đoạn dây thẳng (ngang hoặc dọc) giống Pen/Direct Select trong Illustrator.
 * Trả về mảng waypoints mới (đã loại bỏ điểm đầu và cuối của chân linh kiện).
 */
export function moveOrthogonalSegment(
  points: Point2D[],
  segmentIndex: number,
  targetX: number,
  targetY: number,
  snapGrid = 10
): WireWaypoint[] {
  if (points.length < 2 || segmentIndex < 0 || segmentIndex >= points.length - 1) {
    return [];
  }
  const cloned = points.map((p) => ({ x: p.x, y: p.y }));
  const a = cloned[segmentIndex];
  const b = cloned[segmentIndex + 1];
  const isHoriz = Math.abs(a.y - b.y) < 1;
  const gx = Math.round(targetX / snapGrid) * snapGrid;
  const gy = Math.round(targetY / snapGrid) * snapGrid;

  const isStartFixed = segmentIndex === 0;
  const isEndFixed = segmentIndex + 1 === cloned.length - 1;

  if (isHoriz) {
    const newY = gy;
    if (isStartFixed && isEndFixed) {
      return [
        { x: a.x, y: newY },
        { x: b.x, y: newY },
      ];
    }
    if (isStartFixed) {
      cloned[segmentIndex + 1].y = newY;
      cloned.splice(1, 0, { x: a.x, y: newY });
    } else if (isEndFixed) {
      cloned[segmentIndex].y = newY;
      cloned.splice(segmentIndex + 1, 0, { x: b.x, y: newY });
    } else {
      cloned[segmentIndex].y = newY;
      cloned[segmentIndex + 1].y = newY;
    }
  } else {
    const newX = gx;
    if (isStartFixed && isEndFixed) {
      return [
        { x: newX, y: a.y },
        { x: newX, y: b.y },
      ];
    }
    if (isStartFixed) {
      cloned[segmentIndex + 1].x = newX;
      cloned.splice(1, 0, { x: newX, y: a.y });
    } else if (isEndFixed) {
      cloned[segmentIndex].x = newX;
      cloned.splice(segmentIndex + 1, 0, { x: newX, y: b.y });
    } else {
      cloned[segmentIndex].x = newX;
      cloned[segmentIndex + 1].x = newX;
    }
  }

  const simplified = simplifyOrthogonalPoints(cloned);
  return simplified.slice(1, -1).map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));
}

/**
 * Bắt dính từ tính vào trục thẳng hàng (X/Y) của các chân linh kiện và điểm uốn hiện có,
 * trả về tọa độ đã snap và danh sách đường gióng smart guide để vẽ lên Canvas.
 */
export function computeSmartSnap(
  point: Point2D,
  referencePoints: Point2D[],
  threshold = 10,
  fallbackGrid = 10
): { point: Point2D; guides: AlignmentGuide[] } {
  let bestDx = threshold + 1;
  let bestDy = threshold + 1;
  let snapX: number | null = null;
  let snapY: number | null = null;
  let refForX: Point2D | null = null;
  let refForY: Point2D | null = null;

  for (const rp of referencePoints) {
    const dx = Math.abs(point.x - rp.x);
    if (dx <= threshold && dx < bestDx) {
      bestDx = dx;
      snapX = rp.x;
      refForX = rp;
    }
    const dy = Math.abs(point.y - rp.y);
    if (dy <= threshold && dy < bestDy) {
      bestDy = dy;
      snapY = rp.y;
      refForY = rp;
    }
  }

  const finalX = snapX !== null ? snapX : Math.round(point.x / fallbackGrid) * fallbackGrid;
  const finalY = snapY !== null ? snapY : Math.round(point.y / fallbackGrid) * fallbackGrid;
  const guides: AlignmentGuide[] = [];

  if (snapX !== null && refForX) {
    guides.push({
      axis: 'x',
      value: snapX,
      from: Math.min(finalY, refForX.y) - 24,
      to: Math.max(finalY, refForX.y) + 24,
    });
  }
  if (snapY !== null && refForY) {
    guides.push({
      axis: 'y',
      value: snapY,
      from: Math.min(finalX, refForY.x) - 24,
      to: Math.max(finalX, refForY.x) + 24,
    });
  }

  return { point: { x: finalX, y: finalY }, guides };
}

export interface PolylineProjection {
  point: Point2D;
  segmentIndex: number;
  distance: number;
}

/**
 * Chiếu một điểm bất kỳ lên đường gấp khúc polyline gần nhất của dây dẫn.
 * Giữ điểm nằm chính xác trên đoạn ngang/dọc và làm tròn tọa độ theo lưới trên trục của đoạn.
 */
export function projectPointToPolyline(
  pt: Point2D,
  polyline: Point2D[],
  snapGrid = 10
): PolylineProjection | null {
  if (polyline.length < 2) return null;
  let best: PolylineProjection | null = null;
  for (let i = 0; i < polyline.length - 1; i++) {
    const a = polyline[i];
    const b = polyline[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-6) continue;
    const tRaw = ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / lenSq;
    const t = Math.max(0, Math.min(1, tRaw));
    let px = a.x + t * dx;
    let py = a.y + t * dy;

    if (Math.abs(a.y - b.y) < 0.8) {
      // Đoạn ngang: giữ nguyên Y, snap X theo lưới nhưng không vượt quá đầu mút
      const minX = Math.min(a.x, b.x);
      const maxX = Math.max(a.x, b.x);
      const sx = Math.round(px / snapGrid) * snapGrid;
      px = Math.max(minX, Math.min(maxX, sx));
      py = a.y;
    } else if (Math.abs(a.x - b.x) < 0.8) {
      // Đoạn dọc: giữ nguyên X, snap Y theo lưới nhưng không vượt quá đầu mút
      const minY = Math.min(a.y, b.y);
      const maxY = Math.max(a.y, b.y);
      const sy = Math.round(py / snapGrid) * snapGrid;
      py = Math.max(minY, Math.min(maxY, sy));
      px = a.x;
    }

    const dist = Math.hypot(pt.x - px, pt.y - py);
    if (!best || dist < best.distance) {
      best = { point: { x: Math.round(px), y: Math.round(py) }, segmentIndex: i, distance: dist };
    }
  }
  return best;
}

/**
 * Tách mảng waypoints của một polyline tại đoạn `segmentIndex` quanh điểm nối `splitPt`.
 */
export function splitPolylineWaypoints(
  polyline: Point2D[],
  segmentIndex: number,
  splitPt: Point2D
): { before: WireWaypoint[]; after: WireWaypoint[] } {
  if (polyline.length < 2) return { before: [], after: [] };
  const clampedIdx = Math.max(0, Math.min(polyline.length - 2, segmentIndex));
  const beforeRaw = [...polyline.slice(0, clampedIdx + 1), splitPt];
  const afterRaw = [splitPt, ...polyline.slice(clampedIdx + 1)];
  const beforeClean = simplifyOrthogonalPoints(beforeRaw).slice(1, -1);
  const afterClean = simplifyOrthogonalPoints(afterRaw).slice(1, -1);
  return {
    before: beforeClean.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) })),
    after: afterClean.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) })),
  };
}

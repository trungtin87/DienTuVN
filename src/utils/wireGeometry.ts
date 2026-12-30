import { COMPONENT_DEFS, getPinWorldPosition } from '../engine/componentMeta';
import { getComponentFrameSize } from '../engine/pinoutCatalog';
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

export interface ObstacleRect {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface AutoRouteOptions {
  gridStep?: number;
  bodyPadding?: number;
  laneSpacing?: number;
  bendPenalty?: number;
  overlapPenalty?: number;
  proximityPenalty?: number;
  bodyPenalty?: number;
  stubLength?: number;
  maxExpansions?: number;
}

interface RoutedSegment {
  wireId: string;
  a: Point2D;
  b: Point2D;
  horiz: boolean;
}

function getObstacleForComponent(comp: CircuitComponent, pad: number): ObstacleRect | null {
  if (
    comp.type === 'breadboard' ||
    comp.type === 'breadboard_large' ||
    comp.type === 'wire_junction'
  ) {
    return null;
  }
  const def = COMPONENT_DEFS[comp.type];
  if (!def) return null;
  const swapped = ((comp.rotation % 180) + 180) % 180 === 90;
  const scale = comp.scale ?? 1;
  const size = getComponentFrameSize(comp, def);
  const hw = ((swapped ? size.height : size.width) / 2) * scale + pad;
  const hh = ((swapped ? size.width : size.height) / 2) * scale + pad;
  return {
    id: comp.id,
    minX: comp.x - hw,
    maxX: comp.x + hw,
    minY: comp.y - hh,
    maxY: comp.y + hh,
  };
}

function getSegmentOverlapMetrics(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  existing: RoutedSegment[],
  laneSpacing: number
): { overlapCount: number; overlapLen: number; nearCount: number; nearLen: number } {
  const horiz = Math.abs(ay - by) < 0.5;
  let overlapCount = 0;
  let overlapLen = 0;
  let nearCount = 0;
  let nearLen = 0;
  for (const seg of existing) {
    if (seg.horiz !== horiz) continue;
    if (horiz) {
      const minA = Math.min(ax, bx);
      const maxA = Math.max(ax, bx);
      const minS = Math.min(seg.a.x, seg.b.x);
      const maxS = Math.max(seg.a.x, seg.b.x);
      const span = Math.min(maxA, maxS) - Math.max(minA, minS);
      if (span <= 1) continue;
      const dy = Math.abs(ay - seg.a.y);
      if (dy < 2) {
        overlapCount += 1;
        overlapLen += span;
      } else if (dy < laneSpacing - 1) {
        nearCount += 1;
        nearLen += span;
      }
    } else {
      const minA = Math.min(ay, by);
      const maxA = Math.max(ay, by);
      const minS = Math.min(seg.a.y, seg.b.y);
      const maxS = Math.max(seg.a.y, seg.b.y);
      const span = Math.min(maxA, maxS) - Math.max(minA, minS);
      if (span <= 1) continue;
      const dx = Math.abs(ax - seg.a.x);
      if (dx < 2) {
        overlapCount += 1;
        overlapLen += span;
      } else if (dx < laneSpacing - 1) {
        nearCount += 1;
        nearLen += span;
      }
    }
  }
  return { overlapCount, overlapLen, nearCount, nearLen };
}

function segmentOverlapPenalty(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  existing: RoutedSegment[],
  laneSpacing: number,
  overlapPenalty: number,
  proximityPenalty: number
): number {
  const m = getSegmentOverlapMetrics(ax, ay, bx, by, existing, laneSpacing);
  return (
    m.overlapCount * overlapPenalty +
    m.overlapLen * 3.5 +
    m.nearCount * proximityPenalty +
    m.nearLen * 0.45
  );
}

/** Chuẩn hóa vector hướng thoát chân về đúng 1 trong 4 trục trực giao */
function normalizeCardinalDir(dx: number, dy: number): { dx: number; dy: number; dirIdx: number } {
  if (Math.abs(dx) >= Math.abs(dy)) {
    const sx = dx < 0 ? -1 : 1;
    return { dx: sx, dy: 0, dirIdx: sx > 0 ? 0 : 1 };
  }
  const sy = dy < 0 ? -1 : 1;
  return { dx: 0, dy: sy, dirIdx: sy > 0 ? 2 : 3 };
}

function buildSortedUniqueTracks(values: number[], mustKeep: number[], minGap = 1): number[] {
  const result: number[] = [];
  // Ưu tiên giữ nguyên tuyệt đối tọa độ trục chân để không bao giờ bị lệch góc xéo
  for (const v of mustKeep) {
    if (!Number.isFinite(v)) continue;
    if (!result.some((existing) => Math.abs(existing - v) < 0.25)) {
      result.push(v);
    }
  }
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    const rounded = Math.round(v);
    if (!result.some((existing) => Math.abs(existing - rounded) < minGap)) {
      result.push(rounded);
    }
  }
  result.sort((a, b) => a - b);
  return result;
}

/**
 * Thuật toán tự động đi dây trực giao kiểu Tinkercad / KiCad (Sparse-Track Manhattan A*):
 * - Luôn giữ ĐÚNG trục tọa độ của chân linh kiện (KHÔNG làm tròn lệch trục gây móc xéo).
 * - Mọi đoạn dây đều vuông góc 90° tuyệt đối.
 * - Ưu tiên đường thẳng (0 góc) -> chữ L (1 góc) -> chữ Z (2 góc) ngắn gọn, dễ đọc.
 * - Khi bị chắn thân linh kiện hoặc chồng dây, dùng A* trên lưới tọa độ thưa (Hanan tracks + làn song song).
 */
export function routeWireManhattan(
  start: { x: number; y: number; dirX: number; dirY: number },
  end: { x: number; y: number; dirX: number; dirY: number },
  obstacles: ObstacleRect[],
  existingSegments: RoutedSegment[] = [],
  options: AutoRouteOptions = {}
): Point2D[] {
  const bendPenalty = options.bendPenalty ?? 140;
  const bodyPenalty = options.bodyPenalty ?? 12000;
  const overlapPenalty = options.overlapPenalty ?? 260;
  const proximityPenalty = options.proximityPenalty ?? 42;
  const laneSpacing = options.laneSpacing ?? 14;
  const baseStub = options.stubLength ?? 18;
  const maxExpansions = options.maxExpansions ?? 2200;
  const backtrackPenalty = 480;

  const sDir = normalizeCardinalDir(start.dirX, start.dirY);
  const eDir = normalizeCardinalDir(end.dirX, end.dirY);
  const oppositeDir = (d: number) => (d === 0 ? 1 : d === 1 ? 0 : d === 2 ? 3 : 2);

  // Rút ngắn đoạn thoát chân nếu 2 chân đối diện nhau quá gần để không bị lố qua nhau
  let sStub = baseStub;
  let eStub = baseStub;
  const directDx = end.x - start.x;
  const directDy = end.y - start.y;
  if (sDir.dy === 0 && eDir.dy === 0 && sDir.dx === -eDir.dx && Math.sign(directDx) === sDir.dx) {
    const gap = Math.abs(directDx);
    if (gap < baseStub * 2) {
      sStub = Math.max(4, Math.floor(gap / 2));
      eStub = Math.max(4, gap - sStub);
    }
  } else if (sDir.dx === 0 && eDir.dx === 0 && sDir.dy === -eDir.dy && Math.sign(directDy) === sDir.dy) {
    const gap = Math.abs(directDy);
    if (gap < baseStub * 2) {
      sStub = Math.max(4, Math.floor(gap / 2));
      eStub = Math.max(4, gap - sStub);
    }
  }

  // Giữ nguyên tuyệt đối tọa độ trục chân (KHÔNG snap lệch!) để loại bỏ mọi nét xéo/móc câu
  const s1: Point2D = {
    x: start.x + sDir.dx * sStub,
    y: start.y + sDir.dy * sStub,
  };
  const e1: Point2D = {
    x: end.x + eDir.dx * eStub,
    y: end.y + eDir.dy * eStub,
  };

  // Trường hợp hiếm: 2 chân nối thẳng mặt nhau không lệch trục
  const alignedStraightX =
    Math.abs(start.x - end.x) < 0.5 &&
    sDir.dx === 0 &&
    eDir.dx === 0 &&
    Math.sign(end.y - start.y) === sDir.dy &&
    sDir.dy === -eDir.dy;
  const alignedStraightY =
    Math.abs(start.y - end.y) < 0.5 &&
    sDir.dy === 0 &&
    eDir.dy === 0 &&
    Math.sign(end.x - start.x) === sDir.dx &&
    sDir.dx === -eDir.dx;

  const hitsRect = (a: Point2D, b: Point2D, r: ObstacleRect): boolean => {
    const minX = Math.min(a.x, b.x);
    const maxX = Math.max(a.x, b.x);
    const minY = Math.min(a.y, b.y);
    const maxY = Math.max(a.y, b.y);
    if (Math.abs(a.y - b.y) < 0.5) {
      return a.y > r.minY + 0.5 && a.y < r.maxY - 0.5 && maxX > r.minX + 0.5 && minX < r.maxX - 0.5;
    }
    if (Math.abs(a.x - b.x) < 0.5) {
      return a.x > r.minX + 0.5 && a.x < r.maxX - 0.5 && maxY > r.minY + 0.5 && minY < r.maxY - 0.5;
    }
    return false;
  };

  const evalCandidate = (rawPts: Point2D[]) => {
    const clean = simplifyOrthogonalPoints(rawPts);
    let cost = 0;
    let bodyHits = 0;
    let overlapCount = 0;
    let bends = 0;
    for (let i = 0; i < clean.length - 1; i++) {
      const a = clean[i];
      const b = clean[i + 1];
      const len = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
      cost += len;

      const isStartSeg = i === 0;
      const isEndSeg = i === clean.length - 2;
      const segDir = normalizeCardinalDir(b.x - a.x, b.y - a.y).dirIdx;

      if (i > 0) {
        bends += 1;
        cost += bendPenalty;
      }
      // Phạt nếu đoạn thoát/vào chân đi ngược chiều pin
      if (isStartSeg && segDir === oppositeDir(sDir.dirIdx)) cost += backtrackPenalty;
      if (isEndSeg && segDir === eDir.dirIdx) cost += backtrackPenalty;

      // Chỉ kiểm tra va chạm thân linh kiện trên phần ngoài đoạn thoát chân (sStub / eStub)
      // để đường thẳng / chữ L đi tới các chân sát thân (như motor_1p IN) không bị giật bậc nhỏ
      let checkA = a;
      let checkB = b;
      let skipBodyCheck = false;
      if (isStartSeg && len <= sStub + 1) {
        skipBodyCheck = true;
      } else if (isEndSeg && len <= eStub + 1) {
        skipBodyCheck = true;
      } else {
        if (isStartSeg && len > sStub) {
          const ux = (b.x - a.x) / len;
          const uy = (b.y - a.y) / len;
          checkA = { x: a.x + ux * sStub, y: a.y + uy * sStub };
        }
        if (isEndSeg && len > eStub) {
          const ux = (b.x - a.x) / len;
          const uy = (b.y - a.y) / len;
          checkB = { x: b.x - ux * eStub, y: b.y - uy * eStub };
        }
      }

      if (!skipBodyCheck && Math.hypot(checkB.x - checkA.x, checkB.y - checkA.y) > 0.5) {
        for (const r of obstacles) {
          if (hitsRect(checkA, checkB, r)) {
            bodyHits += 1;
            cost += bodyPenalty;
          }
        }
      }

      const ov = getSegmentOverlapMetrics(a.x, a.y, b.x, b.y, existingSegments, laneSpacing);
      overlapCount += ov.overlapCount;
      cost +=
        ov.overlapCount * overlapPenalty +
        ov.overlapLen * 3.5 +
        ov.nearCount * proximityPenalty +
        ov.nearLen * 0.45;
    }
    return { pts: clean, cost, bodyHits, overlapCount, bends };
  };

  if (alignedStraightX || alignedStraightY) {
    const direct = evalCandidate([
      { x: start.x, y: start.y },
      { x: end.x, y: end.y },
    ]);
    if (direct.bodyHits === 0 && direct.overlapCount === 0) {
      return direct.pts;
    }
  }

  // Tạo tập ứng viên trực tiếp kiểu Tinkercad (0, 1, 2 góc vuông) ngay trên đúng trục chân
  const quickCandidates: Point2D[][] = [];
  if (Math.abs(s1.x - e1.x) < 0.5 || Math.abs(s1.y - e1.y) < 0.5) {
    quickCandidates.push([{ x: start.x, y: start.y }, s1, e1, { x: end.x, y: end.y }]);
  } else {
    // Nếu 2 chân vuông góc nhau (1 ngang, 1 dọc), ưu tiên góc chữ L trực tiếp (chỉ 1 góc vuông, không giật bậc nhỏ)
    const sIsHoriz = sDir.dy === 0;
    const eIsHoriz = eDir.dy === 0;
    if (sIsHoriz !== eIsHoriz) {
      const corner: Point2D = sIsHoriz
        ? { x: end.x, y: start.y }
        : { x: start.x, y: end.y };
      const forwardFromStart =
        sIsHoriz
          ? (corner.x - start.x) * sDir.dx >= sStub - 0.5
          : (corner.y - start.y) * sDir.dy >= sStub - 0.5;
      const forwardFromEnd =
        eIsHoriz
          ? (corner.x - end.x) * eDir.dx >= eStub - 0.5
          : (corner.y - end.y) * eDir.dy >= eStub - 0.5;
      if (forwardFromStart && forwardFromEnd) {
        quickCandidates.push([{ x: start.x, y: start.y }, corner, { x: end.x, y: end.y }]);
      }
    }
    const midX = Math.round((s1.x + e1.x) / 2);
    const midY = Math.round((s1.y + e1.y) / 2);
    quickCandidates.push(
      [{ x: start.x, y: start.y }, s1, { x: e1.x, y: s1.y }, e1, { x: end.x, y: end.y }],
      [{ x: start.x, y: start.y }, s1, { x: s1.x, y: e1.y }, e1, { x: end.x, y: end.y }],
      [
        { x: start.x, y: start.y },
        s1,
        { x: midX, y: s1.y },
        { x: midX, y: e1.y },
        e1,
        { x: end.x, y: end.y },
      ],
      [
        { x: start.x, y: start.y },
        s1,
        { x: s1.x, y: midY },
        { x: e1.x, y: midY },
        e1,
        { x: end.x, y: end.y },
      ]
    );
  }

  let bestQuick: ReturnType<typeof evalCandidate> | null = null;
  for (const cand of quickCandidates) {
    const res = evalCandidate(cand);
    if (!bestQuick || res.cost < bestQuick.cost) {
      bestQuick = res;
    }
  }

  // Nếu có đường 0/1/2 góc hoàn toàn sạch sẽ (không đâm thân linh kiện, không đè dây) -> dùng ngay!
  if (bestQuick && bestQuick.bodyHits === 0 && bestQuick.overlapCount === 0) {
    return bestQuick.pts;
  }

  // Xây dựng lưới tọa độ thưa (Hanan-style sparse tracks) quanh hành lang đầu-cuối
  const margin = 120;
  let bMinX = Math.min(start.x, end.x, s1.x, e1.x) - margin;
  let bMaxX = Math.max(start.x, end.x, s1.x, e1.x) + margin;
  let bMinY = Math.min(start.y, end.y, s1.y, e1.y) - margin;
  let bMaxY = Math.max(start.y, end.y, s1.y, e1.y) + margin;

  const relevantObs: ObstacleRect[] = [];
  for (const r of obstacles) {
    if (r.maxX >= bMinX && r.minX <= bMaxX && r.maxY >= bMinY && r.minY <= bMaxY) {
      relevantObs.push(r);
      bMinX = Math.min(bMinX, r.minX - laneSpacing * 2.5);
      bMaxX = Math.max(bMaxX, r.maxX + laneSpacing * 2.5);
      bMinY = Math.min(bMinY, r.minY - laneSpacing * 2.5);
      bMaxY = Math.max(bMaxY, r.maxY + laneSpacing * 2.5);
    }
  }

  const rawXs: number[] = [Math.round((s1.x + e1.x) / 2)];
  const rawYs: number[] = [Math.round((s1.y + e1.y) / 2)];
  const clearPad = 10;

  for (const r of relevantObs) {
    rawXs.push(r.minX - clearPad, r.minX - clearPad - laneSpacing, r.maxX + clearPad, r.maxX + clearPad + laneSpacing);
    rawYs.push(r.minY - clearPad, r.minY - clearPad - laneSpacing, r.maxY + clearPad, r.maxY + clearPad + laneSpacing);
  }
  for (const seg of existingSegments) {
    const minSx = Math.min(seg.a.x, seg.b.x);
    const maxSx = Math.max(seg.a.x, seg.b.x);
    const minSy = Math.min(seg.a.y, seg.b.y);
    const maxSy = Math.max(seg.a.y, seg.b.y);
    if (maxSx < bMinX || minSx > bMaxX || maxSy < bMinY || minSy > bMaxY) continue;
    if (seg.horiz) {
      rawYs.push(seg.a.y - laneSpacing, seg.a.y + laneSpacing);
    } else {
      rawXs.push(seg.a.x - laneSpacing, seg.a.x + laneSpacing);
    }
  }

  const mustXs = [s1.x, e1.x];
  const mustYs = [s1.y, e1.y];
  // Chỉ giữ thêm trục ngoài cùng khi cần né song song
  const xs = buildSortedUniqueTracks(
    rawXs.filter((x) => x >= bMinX && x <= bMaxX),
    mustXs,
    2
  );
  const ys = buildSortedUniqueTracks(
    rawYs.filter((y) => y >= bMinY && y <= bMaxY),
    mustYs,
    2
  );

  const findTrackIdx = (arr: number[], val: number) => {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < arr.length; i++) {
      const d = Math.abs(arr[i] - val);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  };

  const sIx = findTrackIdx(xs, s1.x);
  const sIy = findTrackIdx(ys, s1.y);
  const eIx = findTrackIdx(xs, e1.x);
  const eIy = findTrackIdx(ys, e1.y);
  const desiredEndDir = oppositeDir(eDir.dirIdx);

  type AStarNode = {
    key: string;
    ix: number;
    iy: number;
    dir: number;
    g: number;
    f: number;
    parent: string | null;
  };

  const dirs = [
    { dix: 1, diy: 0 },
    { dix: -1, diy: 0 },
    { dix: 0, diy: 1 },
    { dix: 0, diy: -1 },
  ];
  const makeKey = (ix: number, iy: number, d: number) => `${ix},${iy},${d}`;
  const heur = (ix: number, iy: number) => Math.abs(xs[eIx] - xs[ix]) + Math.abs(ys[eIy] - ys[iy]);

  const open: AStarNode[] = [];
  const bestG = new Map<string, number>();
  const nodes = new Map<string, AStarNode>();

  const startNode: AStarNode = {
    key: makeKey(sIx, sIy, sDir.dirIdx),
    ix: sIx,
    iy: sIy,
    dir: sDir.dirIdx,
    g: 0,
    f: heur(sIx, sIy),
    parent: null,
  };
  open.push(startNode);
  bestG.set(startNode.key, 0);
  nodes.set(startNode.key, startNode);

  let goalKey: string | null = null;
  let goalCost = Infinity;
  let expansions = 0;

  while (open.length > 0 && expansions < maxExpansions) {
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const cur = open.splice(bestIdx, 1)[0];
    if (cur.g > goalCost) break;

    if (cur.ix === eIx && cur.iy === eIy) {
      const entryPenalty =
        cur.dir === desiredEndDir ? 0 : cur.dir === eDir.dirIdx ? backtrackPenalty : bendPenalty;
      const total = cur.g + entryPenalty;
      if (total < goalCost) {
        goalCost = total;
        goalKey = cur.key;
      }
      continue;
    }
    expansions += 1;

    const ax = xs[cur.ix];
    const ay = ys[cur.iy];

    for (let dIdx = 0; dIdx < 4; dIdx++) {
      // Không quay đầu 180° ngược lại đoạn vừa đi
      if (dIdx === oppositeDir(cur.dir)) continue;

      const nix = cur.ix + dirs[dIdx].dix;
      const niy = cur.iy + dirs[dIdx].diy;
      if (nix < 0 || nix >= xs.length || niy < 0 || niy >= ys.length) continue;

      const bx = xs[nix];
      const by = ys[niy];
      const segLen = Math.abs(bx - ax) + Math.abs(by - ay);
      if (segLen < 0.5) continue;

      let edgeCost = segLen;
      if (cur.dir !== dIdx) edgeCost += bendPenalty;

      const aPt = { x: ax, y: ay };
      const bPt = { x: bx, y: by };
      for (const r of relevantObs) {
        if (hitsRect(aPt, bPt, r)) {
          edgeCost += bodyPenalty;
        }
      }
      edgeCost += segmentOverlapPenalty(
        ax,
        ay,
        bx,
        by,
        existingSegments,
        laneSpacing,
        overlapPenalty,
        proximityPenalty
      );

      const ng = cur.g + edgeCost;
      if (ng >= goalCost) continue;
      const nKey = makeKey(nix, niy, dIdx);
      const prevG = bestG.get(nKey);
      if (prevG === undefined || ng < prevG) {
        bestG.set(nKey, ng);
        const node: AStarNode = {
          key: nKey,
          ix: nix,
          iy: niy,
          dir: dIdx,
          g: ng,
          f: ng + heur(nix, niy),
          parent: cur.key,
        };
        nodes.set(nKey, node);
        open.push(node);
      }
    }
  }

  if (goalKey) {
    const rev: Point2D[] = [{ x: end.x, y: end.y }];
    let curKey: string | null = goalKey;
    while (curKey) {
      const n = nodes.get(curKey);
      if (!n) break;
      rev.push({ x: xs[n.ix], y: ys[n.iy] });
      curKey = n.parent;
    }
    rev.push({ x: start.x, y: start.y });
    rev.reverse();
    const astarRes = evalCandidate(rev);
    if (!bestQuick || astarRes.cost <= bestQuick.cost) {
      return astarRes.pts;
    }
  }

  return bestQuick ? bestQuick.pts : buildAutoOrthogonalPoints(start, end);
}

/**
 * Tính đường polyline cho toàn bộ danh sách dây dẫn:
 * - Khi autoRouteEnabled = false: TUYỆT ĐỐI giữ nguyên 100% waypoints người dùng đặt và không chạy A*.
 * - Khi autoRouteEnabled = true: dây có waypoints tay vẫn giữ nguyên; dây tự động dùng lưới tọa độ thưa
 *   (Tinkercad-style) né thân linh kiện & tách làn dây song song, KHÔNG BAO GIỜ tạo đoạn xéo.
 */
export function computeAllWirePolylines(
  wires: Wire[],
  componentsById: Record<string, CircuitComponent>,
  autoRouteEnabled: boolean
): Record<string, Point2D[]> {
  const polylineMap: Record<string, Point2D[]> = {};
  if (!autoRouteEnabled) {
    for (const w of wires) {
      polylineMap[w.id] = getWirePolylinePoints(w, componentsById);
    }
    return polylineMap;
  }

  const allObstacles: ObstacleRect[] = [];
  for (const c of Object.values(componentsById)) {
    // Dùng padding gọn (6px) để không nuốt nhầm các chân sát thân như motor_1p / solenoid_valve
    const ob = getObstacleForComponent(c, 6);
    if (ob) allObstacles.push(ob);
  }

  const occupied: RoutedSegment[] = [];
  const registerPolyline = (wireId: string, pts: Point2D[]) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const horiz = Math.abs(a.y - b.y) < 0.8;
      if (Math.hypot(b.x - a.x, b.y - a.y) < 2) continue;
      occupied.push({ wireId, a, b, horiz });
    }
  };

  // Ưu tiên giữ nguyên dây có waypoints do người dùng đặt tay trước để dây tự động né chúng
  for (const w of wires) {
    if (w.waypoints && w.waypoints.length > 0) {
      const pts = getWirePolylinePoints(w, componentsById);
      polylineMap[w.id] = pts;
      registerPolyline(w.id, pts);
    }
  }

  // Các dây còn lại chạy định tuyến trực giao lần lượt (dây ngắn trước để bố cục gọn đẹp nhất)
  const autoWires = wires
    .filter((w) => !polylineMap[w.id])
    .map((w) => {
      const fromComp = componentsById[w.from.componentId];
      const toComp = componentsById[w.to.componentId];
      const start = fromComp ? getPinWorldPosition(fromComp, w.from.pin) : null;
      const end = toComp ? getPinWorldPosition(toComp, w.to.pin) : null;
      const dist = start && end ? Math.abs(end.x - start.x) + Math.abs(end.y - start.y) : 0;
      return { w, start, end, dist };
    })
    .sort((a, b) => a.dist - b.dist);

  for (const { w, start, end } of autoWires) {
    if (!start || !end) {
      polylineMap[w.id] = [];
      continue;
    }
    const pts = routeWireManhattan(start, end, allObstacles, occupied);
    polylineMap[w.id] = pts;
    registerPolyline(w.id, pts);
  }

  return polylineMap;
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

/** Loại bỏ các điểm trùng nhau hoặc thẳng hàng dư thừa (kể cả đoạn gập ngược trên cùng trục) */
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
  let curr = dedup;
  let changed = true;
  while (changed && curr.length > 2) {
    changed = false;
    const out: Point2D[] = [curr[0]];
    for (let i = 1; i < curr.length - 1; i++) {
      const a = out[out.length - 1];
      const b = curr[i];
      const c = curr[i + 1];
      const sameX = Math.abs(a.x - b.x) < 0.8 && Math.abs(b.x - c.x) < 0.8;
      const sameY = Math.abs(a.y - b.y) < 0.8 && Math.abs(b.y - c.y) < 0.8;
      if (sameX || sameY) {
        changed = true;
        continue;
      }
      out.push(b);
    }
    out.push(curr[curr.length - 1]);
    curr = out;
  }
  return curr;
}

/**
 * Tìm tất cả giao điểm vuông góc giữa các dây dẫn khác nhau.
 * Nếu vị trí giao điểm chưa có chấm nối (junction), trả về cầu nhảy (bridge) cho dây vẽ sau.
 */
export function findSegmentCrossings(
  wirePolylines: Array<{ id: string; points: Point2D[] }>,
  junctions: WireJunction[] = [],
  margin = 14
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

import { COMPONENT_DEFS, getBreadboardInternalGroups, getPinKey } from './componentMeta';
import {
  BREADBOARD_LARGE_COLS,
  BREADBOARD_SMALL_COLS,
  getBreadboardInternalGroupsForCols,
} from './componentMetaCatalog';
import type { CircuitComponent, Wire, WireJunction } from './types';

export interface CircuitGraph {
  /** Mapping from pinKey (`compId:pinId`) to merged electrical node index (0..nodeCount-1) */
  pinToNode: Record<string, number>;
  /** Mapping from node index to list of pinKeys belonging to that node */
  nodeToPins: string[][];
  /** Total number of electrical nodes */
  nodeCount: number;
  /** Adjacency map of wires per pinKey for spanning-tree wire current calculation */
  wireAdj: Record<string, Array<{ wireId: string; toPin: string; direction: 1 | -1 }>>;
  /** Chosen reference (ground = 0V) node index, or -1 if empty */
  groundNode: number;
}

class UnionFind {
  private parent: Map<string, string> = new Map();
  private rank: Map<string, number> = new Map();

  add(x: string): void {
    if (!this.parent.has(x)) {
      this.parent.set(x, x);
      this.rank.set(x, 0);
    }
  }

  find(x: string): string {
    this.add(x);
    let root = x;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!;
    }
    let cur = x;
    while (this.parent.get(cur) !== root) {
      const next = this.parent.get(cur)!;
      this.parent.set(cur, root);
      cur = next;
    }
    return root;
  }

  union(a: string, b: string): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra === rb) return;
    const rankA = this.rank.get(ra) ?? 0;
    const rankB = this.rank.get(rb) ?? 0;
    if (rankA < rankB) {
      this.parent.set(ra, rb);
    } else if (rankA > rankB) {
      this.parent.set(rb, ra);
    } else {
      this.parent.set(rb, ra);
      this.rank.set(ra, rankA + 1);
    }
  }
}

const BREADBOARD_GROUPS = getBreadboardInternalGroups();
const BREADBOARD_SMALL_GROUPS = getBreadboardInternalGroupsForCols(BREADBOARD_SMALL_COLS);
const BREADBOARD_LARGE_GROUPS = getBreadboardInternalGroupsForCols(BREADBOARD_LARGE_COLS);

/**
 * Merges connected component pins into electrical nodes using Union-Find.
 * Automatically shorts internal vertical 5-hole strips and horizontal power rails on Breadboards.
 * Skips burned (open-circuit) wires and merges wires sharing an explicit junction dot.
 */
export function buildCircuitGraph(
  components: CircuitComponent[],
  wires: Wire[],
  junctions: WireJunction[] = []
): CircuitGraph {
  const uf = new UnionFind();
  const validPins = new Set<string>();
  const wireAdj: CircuitGraph['wireAdj'] = {};
  const activeWireById = new Map<string, Wire>();

  for (const comp of components) {
    const def = COMPONENT_DEFS[comp.type];
    if (!def) continue;
    for (const pin of def.pins) {
      const key = getPinKey(comp.id, pin.id);
      validPins.add(key);
      uf.add(key);
      wireAdj[key] = [];
    }

    // Merge breadboard internal conductive rails and 5-hole strips
    if (comp.type === 'breadboard') {
      for (const group of BREADBOARD_GROUPS) {
        const firstKey = getPinKey(comp.id, group[0]);
        for (let i = 1; i < group.length; i++) {
          uf.union(firstKey, getPinKey(comp.id, group[i]));
        }
      }
    } else if (comp.type === 'breadboard_small') {
      for (const group of BREADBOARD_SMALL_GROUPS) {
        const firstKey = getPinKey(comp.id, group[0]);
        for (let i = 1; i < group.length; i++) {
          uf.union(firstKey, getPinKey(comp.id, group[i]));
        }
      }
    } else if (comp.type === 'breadboard_large') {
      for (const group of BREADBOARD_LARGE_GROUPS) {
        const firstKey = getPinKey(comp.id, group[0]);
        for (let i = 1; i < group.length; i++) {
          uf.union(firstKey, getPinKey(comp.id, group[i]));
        }
      }
    }
  }

  for (const wire of wires) {
    // Bỏ qua dây đã cháy/đứt mạch để mô phỏng hở mạch thực tế
    if (wire.burned) continue;
    const fromKey = getPinKey(wire.from.componentId, wire.from.pin);
    const toKey = getPinKey(wire.to.componentId, wire.to.pin);
    if (!validPins.has(fromKey) || !validPins.has(toKey)) continue;
    if (fromKey === toKey) continue;
    uf.union(fromKey, toKey);
    activeWireById.set(wire.id, wire);
    wireAdj[fromKey].push({ wireId: wire.id, toPin: toKey, direction: 1 });
    wireAdj[toKey].push({ wireId: wire.id, toPin: fromKey, direction: -1 });
  }

  // Nối thông điện giữa các dây có chấm nối (junction) chủ đích
  for (const j of junctions) {
    const connectedPins: string[] = [];
    for (const wid of j.wireIds) {
      const w = activeWireById.get(wid);
      if (!w) continue;
      connectedPins.push(getPinKey(w.from.componentId, w.from.pin));
    }
    for (let i = 1; i < connectedPins.length; i++) {
      uf.union(connectedPins[0], connectedPins[i]);
    }
  }

  const rootToNode = new Map<string, number>();
  const pinToNode: Record<string, number> = {};
  const nodeToPins: string[][] = [];

  for (const pinKey of validPins) {
    const root = uf.find(pinKey);
    let nodeIdx = rootToNode.get(root);
    if (nodeIdx === undefined) {
      nodeIdx = nodeToPins.length;
      rootToNode.set(root, nodeIdx);
      nodeToPins.push([]);
    }
    pinToNode[pinKey] = nodeIdx;
    nodeToPins[nodeIdx].push(pinKey);
  }

  // Pick negative terminal of first battery, or GND pin of first MCU, as ground (0V)
  let groundNode = nodeToPins.length > 0 ? 0 : -1;
  const firstBattery = components.find(
    (c) =>
      c.type === 'battery_9v' ||
      c.type === 'battery_aa' ||
      c.type === 'battery_1v5' ||
      c.type === 'battery_coin_3v' ||
      c.type === 'solar_cell' ||
      c.type === 'potato_battery' ||
      c.type === 'lemon_battery' ||
      c.type === 'power_supply' ||
      c.type === 'function_generator'
  );
  if (firstBattery) {
    const negKey = getPinKey(firstBattery.id, 'neg');
    if (pinToNode[negKey] !== undefined) {
      groundNode = pinToNode[negKey];
    }
  } else {
    const firstMcu = components.find(
      (c) =>
        c.type === 'mcu' ||
        c.type === 'arduino_uno' ||
        c.type === 'microbit' ||
        c.type === 'microbit_breakout' ||
        COMPONENT_DEFS[c.type]?.category === 'csv_mcu' ||
        c.type === 'usb_a'
    );
    if (firstMcu) {
      const gndKey = getPinKey(firstMcu.id, 'gnd');
      if (pinToNode[gndKey] !== undefined) {
        groundNode = pinToNode[gndKey];
      }
    }
  }

  return {
    pinToNode,
    nodeToPins,
    nodeCount: nodeToPins.length,
    wireAdj,
    groundNode,
  };
}

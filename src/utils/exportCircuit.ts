import {
  COMPONENT_DEFS,
  formatCapacitance,
  formatResistance,
  getPinWorldPosition,
  PALETTE_GROUPS,
} from '../engine/componentMeta';
import type { CircuitComponent, CircuitProject } from '../engine/types';
import { getDefaultDesignatorOffset } from './designator';
import {
  compressCircuitPayload,
  injectPngMetadata,
  PNG_META_KEYWORD,
  QR_MAX_BYTES,
  renderQrCanvas,
} from './pngQrCodec';

export type ExportTheme = 'light' | 'dark' | 'transparent';

export interface CircuitExportOptions {
  theme: ExportTheme;
  showGrid: boolean;
  showDesignators: boolean;
  includeQr: boolean;
  padding: number;
  pngScale: 1 | 2 | 3;
}

export const DEFAULT_EXPORT_OPTIONS: CircuitExportOptions = {
  theme: 'light',
  showGrid: false,
  showDesignators: true,
  includeQr: true,
  padding: 36,
  pngScale: 2,
};

export interface ExportBounds {
  minX: number;
  minY: number;
  width: number;
  height: number;
}

export interface BomItem {
  index: number;
  type: string;
  name: string;
  category: string;
  spec: string;
  quantity: number;
  ids: string[];
}

export interface CircuitBomReport {
  projectName: string;
  exportedAt: string;
  totalParts: number;
  uniqueTypes: number;
  totalWires: number;
  junctionCount: number;
  items: BomItem[];
  wireSummary: Array<{ color: string; gaugeMm2: number; count: number }>;
  netlist: Array<{ wireId: string; from: string; to: string; color: string; gaugeMm2: number }>;
}

const CATEGORY_TITLE_MAP: Record<string, string> = Object.fromEntries(
  PALETTE_GROUPS.map((g) => [g.id, g.title])
);

function getSpecSummary(comp: CircuitComponent): string {
  const p = comp.properties;
  const parts: string[] = [];
  if (p.resistance !== undefined && comp.type !== 'ntc') {
    parts.push(formatResistance(p.resistance));
  }
  if (p.capacitance !== undefined) {
    parts.push(formatCapacitance(p.capacitance));
  }
  if (p.inductance !== undefined) {
    parts.push(`${p.inductance} mH`);
  }
  if (p.voltage !== undefined) {
    parts.push(`${p.voltage} V`);
  }
  if (p.secondaryVoltage !== undefined) {
    parts.push(`thứ cấp ${p.secondaryVoltage} V`);
  }
  if (p.zenerVoltage !== undefined) {
    parts.push(`Vz ${p.zenerVoltage} V`);
  }
  if (p.outputVoltage !== undefined) {
    parts.push(`Vout ${p.outputVoltage} V`);
  }
  if (p.ratedPower !== undefined && comp.type !== 'resistor') {
    parts.push(`${p.ratedPower} W`);
  }
  if (p.tripCurrent !== undefined) {
    parts.push(`In ${p.tripCurrent} A`);
  }
  if (p.coilVoltage !== undefined) {
    parts.push(`Cuộn ${p.coilVoltage} V`);
  }
  if (p.color) {
    parts.push(`Màu ${p.color}`);
  }
  if (p.frequency !== undefined) {
    parts.push(`${p.frequency} Hz`);
  }
  if (p.oscFreqHz !== undefined) {
    parts.push(`${p.oscFreqHz} Hz`);
  }
  if (p.temperatureC !== undefined) {
    parts.push(`${p.temperatureC} °C`);
  }
  if (p.lightLevel !== undefined) {
    parts.push(`Sáng ${p.lightLevel}%`);
  }
  if (p.distanceCm !== undefined) {
    parts.push(`${p.distanceCm} cm`);
  }
  return parts.join(', ') || '—';
}

export function buildCircuitBom(project: CircuitProject): CircuitBomReport {
  const realComponents = project.components.filter((c) => c.type !== 'wire_junction');
  const junctionCompCount = project.components.length - realComponents.length;

  const grouped = new Map<string, Omit<BomItem, 'index'>>();
  for (const comp of realComponents) {
    const def = COMPONENT_DEFS[comp.type];
    const name = def?.name ?? comp.type;
    const category = def ? (CATEGORY_TITLE_MAP[def.category] ?? def.category) : 'Khác';
    const spec = getSpecSummary(comp);
    const key = `${comp.type}::${spec}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.quantity += 1;
      existing.ids.push(comp.id);
    } else {
      grouped.set(key, {
        type: comp.type,
        name,
        category,
        spec,
        quantity: 1,
        ids: [comp.id],
      });
    }
  }

  const items: BomItem[] = Array.from(grouped.values())
    .sort((a, b) => a.category.localeCompare(b.category, 'vi') || a.name.localeCompare(b.name, 'vi'))
    .map((item, idx) => ({ index: idx + 1, ...item }));

  const wireGroups = new Map<string, { color: string; gaugeMm2: number; count: number }>();
  for (const w of project.wires) {
    const gauge = w.gaugeMm2 ?? 1.5;
    const key = `${w.color}::${gauge}`;
    const entry = wireGroups.get(key);
    if (entry) entry.count += 1;
    else wireGroups.set(key, { color: w.color, gaugeMm2: gauge, count: 1 });
  }

  return {
    projectName: project.project_name || 'mach_dien',
    exportedAt: new Date().toISOString(),
    totalParts: realComponents.length,
    uniqueTypes: items.length,
    totalWires: project.wires.length,
    junctionCount: junctionCompCount + (project.junctions?.length ?? 0),
    items,
    wireSummary: Array.from(wireGroups.values()),
    netlist: project.wires.map((w) => ({
      wireId: w.id,
      from: `${w.from.componentId}:${w.from.pin}`,
      to: `${w.to.componentId}:${w.to.pin}`,
      color: w.color,
      gaugeMm2: w.gaugeMm2 ?? 1.5,
    })),
  };
}

function escapeCsvCell(val: string | number): string {
  const s = String(val);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function formatBomCsv(report: CircuitBomReport): string {
  const header = ['STT', 'Nhóm', 'Mã loại', 'Tên linh kiện', 'Thông số / Giá trị', 'Số lượng', 'Danh sách ID'];
  const lines = [header.map(escapeCsvCell).join(',')];
  for (const item of report.items) {
    lines.push(
      [
        item.index,
        item.category,
        item.type,
        item.name,
        item.spec,
        item.quantity,
        item.ids.join(' '),
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  lines.push('');
  lines.push(escapeCsvCell(`Tổng số linh kiện: ${report.totalParts}`));
  lines.push(escapeCsvCell(`Tổng số đoạn dây: ${report.totalWires}`));
  lines.push(escapeCsvCell(`Số nút nối điện (junction): ${report.junctionCount}`));
  return `\uFEFF${lines.join('\r\n')}`;
}

export function formatBomMarkdown(report: CircuitBomReport): string {
  const out: string[] = [
    `# Báo cáo mạch: ${report.projectName}`,
    '',
    `- Ngày xuất: ${new Date(report.exportedAt).toLocaleString('vi-VN')}`,
    `- Tổng số linh kiện: **${report.totalParts}** (${report.uniqueTypes} chủng loại)`,
    `- Tổng số dây nối: **${report.totalWires}**`,
    `- Số nút nối T / chấm nối: **${report.junctionCount}**`,
    '',
    '## 1. Danh sách linh kiện (BOM)',
    '',
    '| STT | Tên linh kiện | Thông số | SL | Mã ID |',
    '| --- | --- | --- | ---: | --- |',
  ];
  for (const item of report.items) {
    out.push(`| ${item.index} | ${item.name} | ${item.spec} | ${item.quantity} | \`${item.ids.join(', ')}\` |`);
  }
  if (report.wireSummary.length > 0) {
    out.push('', '## 2. Tổng hợp dây dẫn', '', '| Màu dây | Tiết diện (mm²) | Số đoạn |', '| --- | ---: | ---: |');
    for (const w of report.wireSummary) {
      out.push(`| \`${w.color}\` | ${w.gaugeMm2} | ${w.count} |`);
    }
  }
  if (report.netlist.length > 0) {
    out.push('', '## 3. Sơ đồ kết nối (Netlist)', '');
    for (const n of report.netlist) {
      out.push(`- \`${n.wireId}\`: \`${n.from}\` ↔ \`${n.to}\` (${n.gaugeMm2} mm²)`);
    }
  }
  return out.join('\n');
}

function safeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]/g, '_') || 'mach_dien';
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportBomCsvFile(project: CircuitProject): void {
  const report = buildCircuitBom(project);
  const blob = new Blob([formatBomCsv(report)], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, `${safeFileName(project.project_name)}_linh_kien.csv`);
}

export function exportBomJsonFile(project: CircuitProject): void {
  const report = buildCircuitBom(project);
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json;charset=utf-8' });
  triggerDownload(blob, `${safeFileName(project.project_name)}_bom.json`);
}

export function exportBomReportFile(project: CircuitProject): void {
  const report = buildCircuitBom(project);
  const blob = new Blob([formatBomMarkdown(report)], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `${safeFileName(project.project_name)}_bao_cao.md`);
}

/**
 * Tính toán chính xác khung bao (viewBox) dựa trên toàn bộ linh kiện, chân nối,
 * dây dẫn, nhãn ký hiệu PCB và chữ ghi chú Illustrator cộng thêm khoảng lề padding.
 */
export function computeExportBounds(
  project: CircuitProject,
  padding = 36,
  includeDesignators = true
): ExportBounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const expand = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };

  const byId = new Map<string, CircuitComponent>();
  for (const c of project.components) {
    byId.set(c.id, c);
    const def = COMPONENT_DEFS[c.type];
    const s = c.scale ?? 1;
    const rotMod = ((c.rotation % 180) + 180) % 180;
    const rawW = (def?.width ?? 64) * s;
    const rawH = (def?.height ?? 64) * s;
    const hw = (rotMod === 90 ? rawH : rawW) / 2;
    const hh = (rotMod === 90 ? rawW : rawH) / 2;
    expand(c.x - hw - 14, c.y - hh - 18);
    expand(c.x + hw + 14, c.y + hh + 14);

    if (def) {
      for (const pin of def.pins) {
        const pt = getPinWorldPosition(c, pin.id);
        if (pt) {
          expand(pt.x - 12, pt.y - 12);
          expand(pt.x + 12, pt.y + 12);
        }
      }
    }

    if (includeDesignators && c.type !== 'wire_junction' && c.properties.designatorVisible !== false) {
      const defOff = getDefaultDesignatorOffset(c.type);
      const dx = c.properties.designatorOffsetX ?? defOff.x;
      const dy = c.properties.designatorOffsetY ?? defOff.y;
      const label = c.properties.designator ?? 'X1';
      const fontSize = c.properties.designatorSize ?? 11;
      const lw = Math.max(24, label.length * fontSize * 0.72);
      expand(c.x + dx - 4, c.y + dy - fontSize - 4);
      expand(c.x + dx + lw + 4, c.y + dy + 6);
    }
  }

  for (const w of project.wires) {
    const fc = byId.get(w.from.componentId);
    const tc = byId.get(w.to.componentId);
    if (fc) {
      const pt = getPinWorldPosition(fc, w.from.pin);
      if (pt) expand(pt.x, pt.y);
    }
    if (tc) {
      const pt = getPinWorldPosition(tc, w.to.pin);
      if (pt) expand(pt.x, pt.y);
    }
    if (w.waypoints) {
      for (const wp of w.waypoints) expand(wp.x, wp.y);
    }
  }

  if (project.junctions) {
    for (const j of project.junctions) {
      expand(j.x - 8, j.y - 8);
      expand(j.x + 8, j.y + 8);
    }
  }

  if (project.canvasTexts) {
    for (const t of project.canvasTexts) {
      const fs = t.fontSize || 16;
      const estW = Math.max(24, (t.text?.length || 4) * fs * 0.65);
      const estH = fs * 1.4;
      const cx = t.x + estW / 2;
      const cy = t.y - fs * 0.35;
      const rad = ((t.rotation ?? 0) * Math.PI) / 180;
      const absCos = Math.abs(Math.cos(rad));
      const absSin = Math.abs(Math.sin(rad));
      const rotHW = (estW * absCos + estH * absSin) / 2 + 12;
      const rotHH = (estW * absSin + estH * absCos) / 2 + 12;
      expand(cx - rotHW, cy - rotHH);
      expand(cx + rotHW, cy + rotHH);
    }
  }

  if (!Number.isFinite(minX)) {
    return { minX: 0, minY: 0, width: 640, height: 360 };
  }

  const safePad = Math.max(8, Math.min(140, Math.round(padding)));
  const x0 = Math.floor(minX - safePad);
  const y0 = Math.floor(minY - safePad);
  const w = Math.max(240, Math.ceil(maxX - minX + safePad * 2));
  const h = Math.max(160, Math.ceil(maxY - minY + safePad * 2));
  return { minX: x0, minY: y0, width: w, height: h };
}

function cleanFontFamily(raw: string | null | undefined, isMonoHint: boolean): string {
  const s = (raw ?? '').trim();
  if (!s || s.includes('var(')) {
    return isMonoHint
      ? 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
      : 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  }
  return s;
}

function isSafePaintValue(val: string | null | undefined): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed || trimmed.includes('var(')) return false;
  return true;
}

const VISUAL_TAGS = new Set([
  'path',
  'circle',
  'ellipse',
  'rect',
  'line',
  'polyline',
  'polygon',
  'text',
  'tspan',
  'g',
]);

/**
 * Nướng trực tiếp toàn bộ computed style vào từng phần tử SVG nhân bản
 * để file SVG xuất ra hoàn toàn độc lập với CSS biến / Tailwind / Dark Mode.
 */
function flattenSvgStylesPair(origEl: Element, cloneEl: Element, isDarkExport: boolean): void {
  const tag = origEl.tagName.toLowerCase();
  if (VISUAL_TAGS.has(tag)) {
    const cs = window.getComputedStyle(origEl);
    const hasExplicitFill = cloneEl.hasAttribute('fill') && isSafePaintValue(cloneEl.getAttribute('fill'));
    const hasExplicitStroke = cloneEl.hasAttribute('stroke') && isSafePaintValue(cloneEl.getAttribute('stroke'));

    if (tag !== 'g') {
      if (!hasExplicitFill && isSafePaintValue(cs.fill)) {
        cloneEl.setAttribute('fill', cs.fill);
      } else if (!hasExplicitFill && cs.fill.includes('var(')) {
        cloneEl.setAttribute('fill', isDarkExport ? '#f1f5f9' : '#0f172a');
      }

      if (cs.fillOpacity && cs.fillOpacity !== '1') {
        cloneEl.setAttribute('fill-opacity', cs.fillOpacity);
      }

      if (!hasExplicitStroke && isSafePaintValue(cs.stroke) && cs.stroke !== 'none') {
        cloneEl.setAttribute('stroke', cs.stroke);
      }
      if (cs.strokeOpacity && cs.strokeOpacity !== '1') {
        cloneEl.setAttribute('stroke-opacity', cs.strokeOpacity);
      }
      if (cs.strokeWidth && parseFloat(cs.strokeWidth) > 0 && cs.stroke !== 'none') {
        cloneEl.setAttribute('stroke-width', cs.strokeWidth);
      }
      if (cs.strokeLinecap && cs.strokeLinecap !== 'butt') {
        cloneEl.setAttribute('stroke-linecap', cs.strokeLinecap);
      }
      if (cs.strokeLinejoin && cs.strokeLinejoin !== 'miter') {
        cloneEl.setAttribute('stroke-linejoin', cs.strokeLinejoin);
      }
      if (cs.strokeDasharray && cs.strokeDasharray !== 'none') {
        cloneEl.setAttribute('stroke-dasharray', cs.strokeDasharray);
      }
    }

    if (cs.opacity && cs.opacity !== '1') {
      cloneEl.setAttribute('opacity', cs.opacity);
    }
    if (cs.visibility === 'hidden') {
      cloneEl.setAttribute('visibility', 'hidden');
    }

    if (tag === 'text' || tag === 'tspan') {
      const cls = origEl.getAttribute('class') ?? '';
      const isMono = /font-mono|mono/i.test(cls) || /mono/i.test(cs.fontFamily);
      cloneEl.setAttribute('font-family', cleanFontFamily(cs.fontFamily, isMono));
      if (cs.fontSize) cloneEl.setAttribute('font-size', cs.fontSize);
      if (cs.fontWeight && cs.fontWeight !== '400') cloneEl.setAttribute('font-weight', cs.fontWeight);
      if (cs.fontStyle && cs.fontStyle !== 'normal') cloneEl.setAttribute('font-style', cs.fontStyle);
      if (cs.textAnchor) cloneEl.setAttribute('text-anchor', cs.textAnchor);
      if (cs.dominantBaseline && cs.dominantBaseline !== 'auto') {
        cloneEl.setAttribute('dominant-baseline', cs.dominantBaseline);
      }
      if (cs.letterSpacing && cs.letterSpacing !== 'normal') {
        cloneEl.setAttribute('letter-spacing', cs.letterSpacing);
      }
      // Đảm bảo màu chữ luôn có độ tương phản tốt khi xuất
      const fillVal = cloneEl.getAttribute('fill');
      if (!fillVal || fillVal === 'none') {
        cloneEl.setAttribute('fill', isDarkExport ? '#f1f5f9' : '#0f172a');
      }
    }
  }

  // Xóa class và style phụ thuộc bên ngoài (giữ lại style thuần không có var() nếu cần)
  cloneEl.removeAttribute('class');
  const styleAttr = cloneEl.getAttribute('style');
  if (styleAttr && (styleAttr.includes('var(') || styleAttr.includes('animation'))) {
    cloneEl.removeAttribute('style');
  }

  const origKids = origEl.children;
  const cloneKids = cloneEl.children;
  const len = Math.min(origKids.length, cloneKids.length);
  for (let i = 0; i < len; i++) {
    flattenSvgStylesPair(origKids[i], cloneKids[i], isDarkExport);
  }
}

export interface BuiltExportSvg {
  svgString: string;
  width: number;
  height: number;
  bounds: ExportBounds;
}

/**
 * Tạo chuỗi SVG độc lập hoàn chỉnh, đã nướng style trực tiếp theo chủ đề xuất (mặc định Sáng).
 */
export function buildExportSvg(
  project: CircuitProject,
  options: CircuitExportOptions = DEFAULT_EXPORT_OPTIONS
): BuiltExportSvg | null {
  const svgEl = document.querySelector<SVGSVGElement>('svg[aria-label="Vùng vẽ mạch điện"]');
  if (!svgEl) return null;

  const isDarkExport = options.theme === 'dark';
  const htmlEl = document.documentElement;
  const hadDarkClass = htmlEl.classList.contains('dark');

  // Tạm chuyển class .dark đồng bộ trong 1 lượt JS để getComputedStyle lấy đúng bảng màu mục tiêu (không nhấp nháy UI)
  if (isDarkExport && !hadDarkClass) {
    htmlEl.classList.add('dark');
  } else if (!isDarkExport && hadDarkClass) {
    htmlEl.classList.remove('dark');
  }

  let clone: SVGSVGElement;
  try {
    clone = svgEl.cloneNode(true) as SVGSVGElement;
    flattenSvgStylesPair(svgEl, clone, isDarkExport);
  } finally {
    if (isDarkExport && !hadDarkClass) {
      htmlEl.classList.remove('dark');
    } else if (!isDarkExport && hadDarkClass) {
      htmlEl.classList.add('dark');
    }
  }

  // Tính toán viewBox chuẩn theo toàn bộ nội dung thực tế + padding
  const bounds = computeExportBounds(project, options.padding, options.showDesignators);

  // Loại bỏ các thành phần giao diện tương tác chỉ dùng khi chỉnh sửa
  clone
    .querySelectorAll(
      '[data-testid^="text-bbox-"], [data-testid^="text-handle-"], [data-testid="marquee-select-box"]'
    )
    .forEach((node) => node.remove());

  // Ẩn/hiện nhãn ký hiệu PCB
  if (!options.showDesignators) {
    clone.querySelectorAll('[aria-label="Nhãn ký hiệu linh kiện"]').forEach((node) => node.remove());
  }

  // Tắt hoặc tô màu lại pattern lưới theo đúng theme xuất
  const gridRects = clone.querySelectorAll('rect[fill^="url(#grid-"]');
  if (!options.showGrid) {
    gridRects.forEach((r) => r.remove());
  } else {
    gridRects.forEach((r) => {
      r.setAttribute('x', String(bounds.minX));
      r.setAttribute('y', String(bounds.minY));
      r.setAttribute('width', String(bounds.width));
      r.setAttribute('height', String(bounds.height));
    });
    const gridDotColor = isDarkExport ? '#334155' : '#cbd5e1';
    const gridLineColor = isDarkExport ? '#1e293b' : '#e2e8f0';
    clone.querySelectorAll('#grid-dots circle').forEach((c) => c.setAttribute('fill', gridDotColor));
    clone.querySelectorAll('#grid-lines path').forEach((p) => p.setAttribute('stroke', gridLineColor));
    clone.querySelectorAll('#grid-dashed path').forEach((p) => p.setAttribute('stroke', gridDotColor));
  }

  // Đặt lại transform của nhóm gốc (world group) về đơn vị để không bị lệch do zoom/pan trên màn hình
  const worldGroup = clone.querySelector(':scope > g');
  if (worldGroup) {
    worldGroup.setAttribute('transform', 'translate(0, 0)');
  }

  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(bounds.width));
  clone.setAttribute('height', String(bounds.height));
  clone.setAttribute('viewBox', `${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}`);
  clone.removeAttribute('class');
  clone.removeAttribute('style');

  // Chèn nền đặc (trừ khi chọn nền trong suốt)
  if (options.theme !== 'transparent') {
    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bg.setAttribute('x', String(bounds.minX));
    bg.setAttribute('y', String(bounds.minY));
    bg.setAttribute('width', String(bounds.width));
    bg.setAttribute('height', String(bounds.height));
    bg.setAttribute('fill', isDarkExport ? '#020617' : '#ffffff');
    const defs = clone.querySelector(':scope > defs');
    if (defs && defs.nextSibling) {
      clone.insertBefore(bg, defs.nextSibling);
    } else {
      clone.insertBefore(bg, clone.firstChild);
    }
  }

  const serializer = new XMLSerializer();
  return {
    svgString: serializer.serializeToString(clone),
    width: bounds.width,
    height: bounds.height,
    bounds,
  };
}

export interface RenderedExportBundle {
  svgString: string;
  dataUrl: string;
  width: number;
  height: number;
  pixelWidth: number;
  pixelHeight: number;
  qrEmbedded: boolean;
  qrExceeded: boolean;
  payloadBytes: number;
  payload: string;
  canvas: HTMLCanvasElement;
}

/**
 * Kết xuất đồng bộ SVG + PNG Canvas kèm vùng lề dưới tách biệt dành riêng cho mã QR
 * (tuyệt đối không đè lên linh kiện hay dây dẫn).
 */
export async function renderExportCanvasBundle(
  project: CircuitProject,
  options: CircuitExportOptions = DEFAULT_EXPORT_OPTIONS
): Promise<RenderedExportBundle | null> {
  const built = buildExportSvg(project, options);
  if (!built) return null;

  const { payload, byteLength, qrSupported } = compressCircuitPayload(project);
  const wantQr = options.includeQr && qrSupported && byteLength <= QR_MAX_BYTES;
  const qrSize = wantQr ? 104 : 0;
  const footerHeight = wantQr ? qrSize + 28 : 0;
  const totalWidth = Math.max(built.width, wantQr ? 320 : 240);
  const totalHeight = built.height + footerHeight;

  const svgBlob = new Blob([built.svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Không thể render SVG sang PNG'));
      img.src = url;
    });

    const scale = options.pngScale;
    const canvas = document.createElement('canvas');
    canvas.width = totalWidth * scale;
    canvas.height = totalHeight * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (options.theme !== 'transparent') {
      ctx.fillStyle = options.theme === 'dark' ? '#020617' : '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.scale(scale, scale);
    // Căn giữa sơ đồ nếu canvas được mở rộng cho footer QR
    const drawOffsetX = (totalWidth - built.width) / 2;
    ctx.drawImage(img, drawOffsetX, 0, built.width, built.height);

    let qrEmbedded = false;
    if (wantQr) {
      try {
        const qrCanvas = await renderQrCanvas(payload, qrSize * scale);
        const footerTop = built.height;
        const isDark = options.theme === 'dark';

        // Dải lề dưới tách biệt sạch sẽ cho mã QR (ở chế độ trong suốt dùng nền trắng mờ để chữ rõ trên mọi nền)
        if (options.theme === 'transparent') {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        } else {
          ctx.fillStyle = isDark ? '#0f172a' : '#f8fafc';
        }
        ctx.fillRect(0, footerTop, totalWidth, footerHeight);
        ctx.strokeStyle = isDark ? '#334155' : '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, footerTop + 0.5);
        ctx.lineTo(totalWidth, footerTop + 0.5);
        ctx.stroke();

        // Tên mạch & thông tin ngắn bên trái footer
        ctx.save();
        ctx.textAlign = 'left';
        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.font = 'bold 14px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
        ctx.fillText(project.project_name || 'mach_dien', 18, footerTop + 44);
        ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
        ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
        const partCount = project.components.filter((c) => c.type !== 'wire_junction').length;
        ctx.fillText(`${partCount} linh kiện · ${project.wires.length} đoạn dây`, 18, footerTop + 66);
        ctx.fillStyle = isDark ? '#64748b' : '#64748b';
        ctx.font = '10.5px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
        ctx.fillText('DIENTUVN · Quét mã QR bên phải để mở lại mạch', 18, footerTop + 88);
        ctx.restore();

        // Khung mã QR gọn gàng ở góc dưới phải của dải lề riêng
        const cardPad = 6;
        const cardSize = qrSize + cardPad * 2;
        const qrX = totalWidth - cardSize - 16;
        const qrY = footerTop + Math.round((footerHeight - cardSize) / 2);

        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = isDark ? '#475569' : '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(qrX, qrY, cardSize, cardSize, 8);
        ctx.fill();
        ctx.stroke();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(qrCanvas, qrX + cardPad, qrY + cardPad, qrSize, qrSize);
        ctx.restore();
        qrEmbedded = true;
      } catch {
        qrEmbedded = false;
      }
    }

    return {
      svgString: built.svgString,
      dataUrl: canvas.toDataURL('image/png'),
      width: totalWidth,
      height: totalHeight,
      pixelWidth: canvas.width,
      pixelHeight: canvas.height,
      qrEmbedded,
      qrExceeded: options.includeQr && !qrSupported,
      payloadBytes: byteLength,
      payload,
      canvas,
    };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function exportCanvasSvgFile(
  projectName: string,
  optionsOrIsDark: CircuitExportOptions | boolean = DEFAULT_EXPORT_OPTIONS,
  project?: CircuitProject
): boolean {
  const opts: CircuitExportOptions =
    typeof optionsOrIsDark === 'boolean'
      ? { ...DEFAULT_EXPORT_OPTIONS, theme: optionsOrIsDark ? 'dark' : 'light' }
      : optionsOrIsDark;
  const fallbackProject: CircuitProject = project ?? {
    project_name: projectName,
    version: '1.0',
    components: [],
    wires: [],
    junctions: [],
  };
  const built = buildExportSvg(fallbackProject, opts);
  if (!built) return false;
  const blob = new Blob([built.svgString], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `${safeFileName(projectName)}.svg`);
  return true;
}

export interface ExportPngResult {
  ok: boolean;
  qrEmbedded: boolean;
  qrExceeded: boolean;
  payloadBytes: number;
}

export async function exportCanvasPngFile(
  project: CircuitProject,
  optionsOrIsDark: CircuitExportOptions | boolean = DEFAULT_EXPORT_OPTIONS
): Promise<ExportPngResult> {
  const opts: CircuitExportOptions =
    typeof optionsOrIsDark === 'boolean'
      ? { ...DEFAULT_EXPORT_OPTIONS, theme: optionsOrIsDark ? 'dark' : 'light' }
      : optionsOrIsDark;

  const bundle = await renderExportCanvasBundle(project, opts);
  if (!bundle) {
    return { ok: false, qrEmbedded: false, qrExceeded: false, payloadBytes: 0 };
  }

  try {
    const rawPngBlob = await new Promise<Blob | null>((resolve) =>
      bundle.canvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (!rawPngBlob) {
      return {
        ok: false,
        qrEmbedded: bundle.qrEmbedded,
        qrExceeded: bundle.qrExceeded,
        payloadBytes: bundle.payloadBytes,
      };
    }

    const pngBytes = new Uint8Array(await rawPngBlob.arrayBuffer());
    const taggedBytes = injectPngMetadata(pngBytes, PNG_META_KEYWORD, bundle.payload);
    const taggedCopy = new Uint8Array(taggedBytes.byteLength);
    taggedCopy.set(taggedBytes);
    const finalBlob = new Blob([taggedCopy.buffer], { type: 'image/png' });
    triggerDownload(finalBlob, `${safeFileName(project.project_name)}.png`);

    return {
      ok: true,
      qrEmbedded: bundle.qrEmbedded,
      qrExceeded: bundle.qrExceeded,
      payloadBytes: bundle.payloadBytes,
    };
  } catch {
    return {
      ok: false,
      qrEmbedded: bundle.qrEmbedded,
      qrExceeded: bundle.qrExceeded,
      payloadBytes: bundle.payloadBytes,
    };
  }
}

/**
 * In trực tiếp sơ đồ mạch nét căng ở chế độ Sáng (ẩn toàn bộ UI app qua @media print).
 */
export async function printCircuitDiagram(
  project: CircuitProject,
  options: CircuitExportOptions
): Promise<boolean> {
  const printOpts: CircuitExportOptions = {
    ...options,
    theme: options.theme === 'dark' ? 'dark' : 'light',
    pngScale: 2,
  };
  const bundle = await renderExportCanvasBundle(project, printOpts);
  if (!bundle) return false;

  let printRoot = document.getElementById('machky-print-root');
  if (!printRoot) {
    printRoot = document.createElement('div');
    printRoot.id = 'machky-print-root';
    document.body.appendChild(printRoot);
  }
  const img = document.createElement('img');
  img.src = bundle.dataUrl;
  img.alt = project.project_name || 'Sơ đồ mạch';
  printRoot.replaceChildren(img);

  await new Promise<void>((resolve) => {
    if (img.complete) resolve();
    else {
      img.onload = () => resolve();
      img.onerror = () => resolve();
    }
  });
  window.print();
  return true;
}

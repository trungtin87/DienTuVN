import {
  COMPONENT_DEFS,
  formatCapacitance,
  formatResistance,
  PALETTE_GROUPS,
} from '../engine/componentMeta';
import type { CircuitComponent, CircuitProject } from '../engine/types';
import {
  compressCircuitPayload,
  injectPngMetadata,
  PNG_META_KEYWORD,
  QR_MAX_BYTES,
  renderQrCanvas,
} from './pngQrCodec';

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
  // Prefix UTF-8 BOM so Microsoft Excel displays Vietnamese diacritics properly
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

function buildExportSvgString(isDark: boolean): { svgString: string; width: number; height: number } | null {
  const svgEl = document.querySelector<SVGSVGElement>('svg[aria-label="Vùng vẽ mạch điện"]');
  if (!svgEl) return null;
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  const rect = svgEl.getBoundingClientRect();
  const width = Math.max(800, Math.round(rect.width || 1200));
  const height = Math.max(500, Math.round(rect.height || 700));
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  clone.setAttribute('viewBox', `0 0 ${width} ${height}`);
  const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bg.setAttribute('x', '0');
  bg.setAttribute('y', '0');
  bg.setAttribute('width', String(width));
  bg.setAttribute('height', String(height));
  bg.setAttribute('fill', isDark ? '#020617' : '#f8fafc');
  clone.insertBefore(bg, clone.firstChild);
  const serializer = new XMLSerializer();
  return { svgString: serializer.serializeToString(clone), width, height };
}

export function exportCanvasSvgFile(projectName: string, isDark = false): boolean {
  const built = buildExportSvgString(isDark);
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
  isDark = false
): Promise<ExportPngResult> {
  const built = buildExportSvgString(isDark);
  if (!built) {
    return { ok: false, qrEmbedded: false, qrExceeded: false, payloadBytes: 0 };
  }
  const { payload, byteLength, qrSupported } = compressCircuitPayload(project);
  const svgBlob = new Blob([built.svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Không thể render SVG sang PNG'));
      img.src = url;
    });

    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = built.width * scale;
    canvas.height = built.height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { ok: false, qrEmbedded: false, qrExceeded: !qrSupported, payloadBytes: byteLength };
    }
    ctx.fillStyle = isDark ? '#020617' : '#f8fafc';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, built.width, built.height);

    // Vẽ thẻ QR ở góc dưới bên phải (nếu dữ liệu nén vừa 1 mã QR đơn)
    let qrEmbedded = false;
    if (qrSupported && byteLength <= QR_MAX_BYTES) {
      try {
        const qrSize = Math.min(180, Math.max(128, Math.round(Math.min(built.width, built.height) * 0.28)));
        const qrCanvas = await renderQrCanvas(payload, qrSize * scale);
        const pad = 10;
        const cardW = qrSize + pad * 2;
        const cardH = qrSize + pad * 2 + 26;
        const cardX = built.width - cardW - 14;
        const cardY = built.height - cardH - 14;

        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = isDark ? '#334155' : '#cbd5e1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(cardX, cardY, cardW, cardH, 10);
        ctx.fill();
        ctx.stroke();

        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(qrCanvas, cardX + pad, cardY + pad, qrSize, qrSize);

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        const rawTitle = (project.project_name || 'mach_dien').slice(0, 20);
        ctx.fillText(rawTitle, cardX + cardW / 2, cardY + qrSize + pad + 12);
        ctx.fillStyle = '#64748b';
        ctx.font = '9px ui-sans-serif, system-ui, sans-serif';
        ctx.fillText('Mạch Ký · Quét mở lại', cardX + cardW / 2, cardY + qrSize + pad + 23);
        ctx.restore();
        qrEmbedded = true;
      } catch {
        qrEmbedded = false;
      }
    }

    const rawPngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (!rawPngBlob) {
      return { ok: false, qrEmbedded, qrExceeded: !qrSupported, payloadBytes: byteLength };
    }

    // Luôn chèn metadata lossless tEXt vào PNG để mở lại được cả với mạch lớn vượt giới hạn 1 QR
    const pngBytes = new Uint8Array(await rawPngBlob.arrayBuffer());
    const taggedBytes = injectPngMetadata(pngBytes, PNG_META_KEYWORD, payload);
    const taggedCopy = new Uint8Array(taggedBytes.byteLength);
    taggedCopy.set(taggedBytes);
    const finalBlob = new Blob([taggedCopy.buffer], { type: 'image/png' });
    triggerDownload(finalBlob, `${safeFileName(project.project_name)}.png`);

    return {
      ok: true,
      qrEmbedded,
      qrExceeded: !qrSupported,
      payloadBytes: byteLength,
    };
  } catch {
    return { ok: false, qrEmbedded: false, qrExceeded: !qrSupported, payloadBytes: byteLength };
  } finally {
    URL.revokeObjectURL(url);
  }
}

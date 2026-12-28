import React, { useMemo } from 'react';
import { COMPONENT_DEFS } from '../../engine/componentMeta';
import type { CircuitComponent, CircuitProject } from '../../engine/types';
import { getWirePolylinePoints } from '../../utils/wireGeometry';

interface PresetThumbnailProps {
  project: CircuitProject;
  className?: string;
}

/** Màu khối thu nhỏ theo nhóm linh kiện để nhìn nhanh bố cục mạch */
function getMiniBlockStyle(comp: CircuitComponent): { fill: string; stroke: string } {
  const cat = COMPONENT_DEFS[comp.type]?.category;
  if (comp.type === 'water_tank' || comp.type === 'underground_tank') {
    return { fill: '#0ea5e9', stroke: '#0369a1' };
  }
  if (
    comp.type === 'solenoid_valve' ||
    comp.type === 'sprinkler_valve' ||
    comp.type === 'float_switch'
  ) {
    return { fill: '#38bdf8', stroke: '#0284c7' };
  }
  if (comp.type === 'lcd_16x2') {
    return { fill: '#10b981', stroke: '#047857' };
  }
  if (cat === 'power' || cat === 'ac_power') {
    return { fill: '#ef4444', stroke: '#991b1b' };
  }
  if (cat === 'mcu' || cat === 'logic' || comp.type === 'plc_unit') {
    return { fill: '#6366f1', stroke: '#3730a3' };
  }
  if (cat === 'output' || cat === 'ac_loads') {
    return { fill: '#f59e0b', stroke: '#b45309' };
  }
  if (cat === 'input' || cat === 'wireless') {
    return { fill: '#14b8a6', stroke: '#0f766e' };
  }
  return { fill: '#64748b', stroke: '#334155' };
}

/**
 * Ảnh thu nhỏ vector SVG thuần (100% offline, không phụ thuộc CDN)
 * tự động vẽ lại sơ đồ thật từ danh sách linh kiện và dây nối/ống nước của mạch mẫu.
 */
export const PresetThumbnail: React.FC<PresetThumbnailProps> = ({ project, className = '' }) => {
  const scene = useMemo(() => {
    const comps = project.components ?? [];
    if (comps.length === 0) return null;

    const byId: Record<string, CircuitComponent> = {};
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const c of comps) {
      byId[c.id] = c;
      const def = COMPONENT_DEFS[c.type];
      const hw = ((def?.width ?? 60) / 2) * (Math.abs(Math.cos((c.rotation * Math.PI) / 180)) + 0.25);
      const hh = ((def?.height ?? 44) / 2) * (Math.abs(Math.cos((c.rotation * Math.PI) / 180)) + 0.25);
      minX = Math.min(minX, c.x - hw);
      minY = Math.min(minY, c.y - hh);
      maxX = Math.max(maxX, c.x + hw);
      maxY = Math.max(maxY, c.y + hh);
    }

    const wirePaths = project.wires
      .map((w) => {
        const pts = getWirePolylinePoints(w, byId);
        if (pts.length < 2) return null;
        for (const p of pts) {
          minX = Math.min(minX, p.x);
          minY = Math.min(minY, p.y);
          maxX = Math.max(maxX, p.x);
          maxY = Math.max(maxY, p.y);
        }
        const d = pts
          .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(' ');
        return {
          id: w.id,
          d,
          isPipe: w.kind === 'pipe',
          color: w.kind === 'pipe' ? '#0284c7' : w.color || '#475569',
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const pad = 28;
    const width = Math.max(120, maxX - minX + pad * 2);
    const height = Math.max(80, maxY - minY + pad * 2);
    const viewBox = `${(minX - pad).toFixed(1)} ${(minY - pad).toFixed(1)} ${width.toFixed(1)} ${height.toFixed(1)}`;
    const strokeUnit = Math.max(width, height) / 120;

    return {
      viewBox,
      strokeUnit,
      wirePaths,
      comps,
    };
  }, [project]);

  if (!scene) {
    return (
      <div
        className={`flex items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-[10px] text-slate-400 dark:border-slate-700 dark:bg-slate-800 ${className}`}
      >
        Trống
      </div>
    );
  }

  return (
    <svg
      viewBox={scene.viewBox}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      className={`rounded-md border border-slate-200/90 bg-slate-50 dark:border-slate-700/80 dark:bg-slate-950/70 ${className}`}
    >
      {/* Dây nối & đường ống nước */}
      {scene.wirePaths.map((wp) => (
        <path
          key={wp.id}
          d={wp.d}
          fill="none"
          stroke={wp.color}
          strokeWidth={wp.isPipe ? scene.strokeUnit * 2.1 : scene.strokeUnit * 1.15}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={wp.isPipe ? 0.95 : 0.85}
        />
      ))}

      {/* Khối linh kiện thu gọn theo đúng vị trí thật */}
      {scene.comps.map((c) => {
        const def = COMPONENT_DEFS[c.type];
        const w = Math.max(24, def?.width ?? 54);
        const h = Math.max(18, def?.height ?? 38);
        const style = getMiniBlockStyle(c);
        const isCircular =
          c.type === 'motor_dc' || c.type === 'motor_1p' || c.type === 'motor_3p' || c.type === 'ac_lamp';
        return (
          <g key={c.id} transform={`translate(${c.x}, ${c.y}) rotate(${c.rotation})`}>
            {isCircular ? (
              <circle
                cx={0}
                cy={0}
                r={Math.min(w, h) * 0.48}
                fill={style.fill}
                fillOpacity={0.92}
                stroke={style.stroke}
                strokeWidth={scene.strokeUnit * 0.9}
              />
            ) : (
              <rect
                x={-w / 2}
                y={-h / 2}
                width={w}
                height={h}
                rx={6}
                fill={style.fill}
                fillOpacity={0.92}
                stroke={style.stroke}
                strokeWidth={scene.strokeUnit * 0.9}
              />
            )}
            {/* Chấm sáng nhỏ giữa linh kiện tạo điểm nhấn rõ ràng */}
            <rect
              x={-w * 0.24}
              y={-h * 0.14}
              width={w * 0.48}
              height={h * 0.28}
              rx={3}
              fill="#ffffff"
              fillOpacity={0.35}
            />
          </g>
        );
      })}
    </svg>
  );
};

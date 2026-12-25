import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode,
  FileJson,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import type { CircuitProject } from '../../engine/types';
import {
  buildCircuitBom,
  exportBomCsvFile,
  exportBomJsonFile,
  exportBomReportFile,
  exportCanvasPngFile,
  exportCanvasSvgFile,
  formatBomMarkdown,
} from '../../utils/exportCircuit';
import { exportProjectToFile } from '../../utils/storage';

interface ExportModalProps {
  open: boolean;
  project: CircuitProject;
  isDark: boolean;
  onClose: () => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  project,
  isDark,
  onClose,
  onNotify,
}) => {
  const [copied, setCopied] = useState(false);
  const [pngNotice, setPngNotice] = useState<{ tone: 'info' | 'warning'; text: string } | null>(null);
  const report = useMemo(() => (open ? buildCircuitBom(project) : null), [open, project]);

  if (!open || !report) return null;

  const handleCopyBom = async () => {
    try {
      await navigator.clipboard.writeText(formatBomMarkdown(report));
      setCopied(true);
      onNotify('Đã sao chép danh sách linh kiện & kết nối!', 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Không thể sao chép vào clipboard.', 'error');
    }
  };

  const handleExportSvg = () => {
    const ok = exportCanvasSvgFile(project.project_name, isDark);
    onNotify(ok ? 'Đã xuất ảnh sơ đồ SVG.' : 'Không tìm thấy vùng vẽ SVG.', ok ? 'success' : 'error');
  };

  const handleExportPng = async () => {
    const res = await exportCanvasPngFile(project, isDark);
    if (!res.ok) {
      onNotify('Không thể xuất ảnh PNG.', 'error');
      return;
    }
    if (res.qrExceeded) {
      const msg = `Mạch hơi lớn (${res.payloadBytes} byte > 2953 byte) nên vượt quá 1 mã QR. Ảnh PNG vẫn đã nhúng đầy đủ dữ liệu mạch bên trong file (metadata) để nhập lại bình thường!`;
      setPngNotice({ tone: 'warning', text: msg });
      onNotify('Đã xuất PNG kèm dữ liệu mạch (vượt dung lượng 1 mã QR).', 'info');
    } else if (res.qrEmbedded) {
      setPngNotice({
        tone: 'info',
        text: `Đã xuất PNG kèm mã QR và dữ liệu gốc (${res.payloadBytes} byte). Bạn có thể chọn chính ảnh PNG này ở nút Nhập để mở lại mạch.`,
      });
      onNotify('Đã xuất ảnh PNG kèm mã QR & dữ liệu mạch!', 'success');
    } else {
      onNotify('Đã xuất ảnh PNG kèm dữ liệu mạch.', 'success');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
      onMouseDown={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Xuất mạch và danh sách linh kiện"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Xuất mạch & danh sách linh kiện (BOM)
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
              {project.project_name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Đóng hộp xuất"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-5 space-y-4">
          {/* Summary counts */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400">Tổng linh kiện</p>
              <p className="font-mono text-base font-bold text-slate-900 dark:text-white">{report.totalParts}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400">Chủng loại</p>
              <p className="font-mono text-base font-bold text-sky-600 dark:text-sky-400">{report.uniqueTypes}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400">Đoạn dây</p>
              <p className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">{report.totalWires}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400">Nút nối điện</p>
              <p className="font-mono text-base font-bold text-indigo-600 dark:text-indigo-400">{report.junctionCount}</p>
            </div>
          </div>

          {/* Export action groups */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800 space-y-2">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">Xuất mạch thiết kế</p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    exportProjectToFile(project);
                    onNotify('Đã xuất file mạch JSON.', 'success');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer"
                >
                  <FileJson className="h-3.5 w-3.5" />
                  <span>Mạch .JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportSvg}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <FileCode className="h-3.5 w-3.5" />
                  <span>Ảnh .SVG</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPng}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                  title="Xuất ảnh PNG có nhúng mã QR và dữ liệu mạch để mở lại"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>PNG + QR</span>
                </button>
              </div>
              {pngNotice && (
                <p
                  role="status"
                  className={`rounded-md px-2.5 py-1.5 text-[11px] leading-snug ${
                    pngNotice.tone === 'warning'
                      ? 'border border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                      : 'border border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200'
                  }`}
                >
                  {pngNotice.text}
                </p>
              )}
            </div>

            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800 space-y-2">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">Xuất danh sách linh kiện (BOM)</p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    exportBomCsvFile(project);
                    onNotify('Đã xuất file Excel/CSV linh kiện.', 'success');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>BOM .CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportBomJsonFile(project);
                    onNotify('Đã xuất file BOM JSON.', 'success');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>BOM .JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportBomReportFile(project);
                    onNotify('Đã xuất báo cáo mạch & linh kiện (.md).', 'success');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Báo cáo .MD</span>
                </button>
              </div>
            </div>
          </div>

          {/* Live BOM table preview */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/60">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Xem trước danh sách linh kiện trong mạch
              </span>
              <button
                type="button"
                onClick={handleCopyBom}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
              </button>
            </div>
            {report.items.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Chưa có linh kiện nào trong mạch thiết kế.
              </p>
            ) : (
              <div className="max-h-56 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-100 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-1.5 font-semibold w-10">#</th>
                      <th className="px-3 py-1.5 font-semibold">Tên linh kiện</th>
                      <th className="px-3 py-1.5 font-semibold">Thông số</th>
                      <th className="px-3 py-1.5 font-semibold text-right w-12">SL</th>
                      <th className="px-3 py-1.5 font-semibold">Mã ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {report.items.map((item) => (
                      <tr key={`${item.type}-${item.spec}`} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-3 py-1.5 font-mono text-slate-400">{item.index}</td>
                        <td className="px-3 py-1.5 font-medium text-slate-800 dark:text-slate-100">{item.name}</td>
                        <td className="px-3 py-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">{item.spec}</td>
                        <td className="px-3 py-1.5 font-mono font-semibold text-right text-slate-900 dark:text-white">{item.quantity}</td>
                        <td className="px-3 py-1.5 font-mono text-[10.5px] text-slate-500 dark:text-slate-400">{item.ids.join(', ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

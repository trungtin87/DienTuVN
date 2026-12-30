import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Download,
  FileCode,
  FileJson,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Maximize2,
  Printer,
  RefreshCw,
  X,
} from 'lucide-react';
import type { CircuitProject } from '../../engine/types';
import {
  buildCircuitBom,
  DEFAULT_EXPORT_OPTIONS,
  exportBomCsvFile,
  exportBomJsonFile,
  exportBomReportFile,
  exportCanvasPngFile,
  exportCanvasSvgFile,
  formatBomMarkdown,
  printCircuitDiagram,
  renderExportCanvasBundle,
  type CircuitExportOptions,
  type ExportTheme,
  type RenderedExportBundle,
} from '../../utils/exportCircuit';
import { useCircuitStore } from '../../store/useCircuitStore';
import { getUiText } from '../../i18n/translations';
import { exportProjectToFile } from '../../utils/storage';
import { RangeNumberInput } from './RangeNumberInput';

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
  onClose,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'bom'>('preview');
  const [options, setOptions] = useState<CircuitExportOptions>(DEFAULT_EXPORT_OPTIONS);
  const [previewZoom, setPreviewZoom] = useState<'fit' | number>('fit');
  const [preview, setPreview] = useState<RenderedExportBundle | null>(null);
  const [rendering, setRendering] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showTitleEditor, setShowTitleEditor] = useState(false);
  const [pngNotice, setPngNotice] = useState<{ tone: 'info' | 'warning'; text: string } | null>(null);

  const storeTitleBlock = useCircuitStore((s) => s.titleBlock);
  const language = useCircuitStore((s) => s.language);
  const t = getUiText(language).exportModal;
  const updateTitleBlock = useCircuitStore((s) => s.updateTitleBlock);
  const storeProjectName = useCircuitStore((s) => s.projectName);
  const setProjectName = useCircuitStore((s) => s.setProjectName);

  const liveProject = useMemo<CircuitProject>(
    () => ({
      ...project,
      project_name: storeProjectName || project.project_name,
      titleBlock: storeTitleBlock,
    }),
    [project, storeProjectName, storeTitleBlock]
  );

  const report = useMemo(() => (open ? buildCircuitBom(liveProject) : null), [open, liveProject]);

  // Mỗi khi mở modal, luôn mặc định Giao diện Sáng để in/xuất rõ nét nhất
  useEffect(() => {
    if (open) {
      setOptions({
        ...DEFAULT_EXPORT_OPTIONS,
        showTitleBlock: storeTitleBlock.showFrame ?? true,
      });
      setPreviewZoom('fit');
      setPngNotice(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Render bản xem trước trực tiếp (chính xác 100% với file sẽ xuất ra)
  useEffect(() => {
    if (!open || activeTab !== 'preview') return;
    let cancelled = false;
    setRendering(true);

    const timer = window.setTimeout(async () => {
      const bundle = await renderExportCanvasBundle(liveProject, options);
      if (cancelled) return;
      setPreview(bundle);
      setRendering(false);
      if (bundle?.qrExceeded) {
        setPngNotice({
          tone: 'warning',
          text: `Mạch hơi lớn (${bundle.payloadBytes} byte > 2953 byte) nên vượt quá 1 mã QR. File PNG vẫn nhúng đủ dữ liệu mạch bên trong để mở lại.`,
        });
      } else {
        setPngNotice(null);
      }
    }, 60);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, activeTab, liveProject, options]);

  if (!open || !report) return null;

  const updateOpt = <K extends keyof CircuitExportOptions>(key: K, val: CircuitExportOptions[K]) => {
    setOptions((prev) => ({ ...prev, [key]: val }));
  };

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
    const ok = exportCanvasSvgFile(liveProject.project_name, options, liveProject);
    onNotify(ok ? 'Đã tải sơ đồ vector SVG sắc nét.' : 'Không tìm thấy vùng vẽ SVG.', ok ? 'success' : 'error');
  };

  const handleExportPng = async () => {
    const res = await exportCanvasPngFile(liveProject, options);
    if (!res.ok) {
      onNotify('Không thể xuất ảnh PNG.', 'error');
      return;
    }
    if (res.qrExceeded) {
      setPngNotice({
        tone: 'warning',
        text: `Mạch hơi lớn (${res.payloadBytes} byte > 2953 byte) nên vượt quá 1 mã QR. Ảnh PNG vẫn đã nhúng đầy đủ dữ liệu gốc để mở lại.`,
      });
      onNotify('Đã tải PNG kèm dữ liệu mạch (vượt dung lượng 1 QR).', 'info');
    } else if (res.qrEmbedded) {
      setPngNotice({
        tone: 'info',
        text: `Đã xuất PNG kèm mã QR tách biệt ở lề dưới (${res.payloadBytes} byte). Chọn lại chính ảnh này ở nút Nhập để mở lại mạch.`,
      });
      onNotify('Đã tải ảnh PNG kèm mã QR & dữ liệu mạch!', 'success');
    } else {
      onNotify('Đã tải ảnh PNG độ nét cao.', 'success');
    }
  };

  const handlePrint = async () => {
    setPrinting(true);
    try {
      const ok = await printCircuitDiagram(liveProject, options);
      if (!ok) onNotify('Không thể chuẩn bị bản in.', 'error');
    } finally {
      setPrinting(false);
    }
  };

  const themeOptions: Array<{ id: ExportTheme; label: string }> = [
    { id: 'light', label: t.themeLight },
    { id: 'dark', label: t.themeDark },
    { id: 'transparent', label: t.themeTransparent },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/55 p-2.5 sm:p-4 backdrop-blur-[2px]"
      onMouseDown={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.dialogAria}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header kèm 2 tab gọn: Xem trước ảnh / Danh sách linh kiện (BOM) */}
        <div className="flex shrink-0 flex-col gap-2 border-b border-slate-200 px-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 py-2.5 sm:py-3 dark:border-slate-800">
          <div className="flex items-start sm:items-center justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {t.title}
              </h2>
              <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {report.titleBlock.organization} · {report.titleBlock.drawingCode} · {liveProject.project_name}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 sm:hidden rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
              aria-label={t.closeAria}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <div
              role="tablist"
              className="grid flex-1 grid-cols-2 sm:flex sm:flex-none items-center gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'preview'}
                onClick={() => setActiveTab('preview')}
                className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'preview'
                    ? 'bg-white text-sky-700 shadow-sm dark:bg-slate-900 dark:text-sky-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {t.tabPreview}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'bom'}
                onClick={() => setActiveTab('bom')}
                className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'bom'
                    ? 'bg-white text-sky-700 shadow-sm dark:bg-slate-900 dark:text-sky-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {t.tabBom} ({report.totalParts})
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="hidden sm:inline-flex shrink-0 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
              aria-label={t.closeAria}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Nội dung chính */}
        {activeTab === 'preview' ? (
          <div className="flex flex-1 min-h-0 flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
            {/* Cột trái: Khung xem trước trực tiếp (Live Preview) */}
            <div className="flex shrink-0 lg:shrink lg:flex-1 min-h-[240px] sm:min-h-[300px] lg:min-h-0 flex-col bg-slate-100 dark:bg-slate-950 lg:overflow-hidden">
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white/80 px-3 py-2 text-[11px] dark:border-slate-800 dark:bg-slate-900/80">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewZoom('fit')}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium cursor-pointer ${
                      previewZoom === 'fit'
                        ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Maximize2 className="h-3 w-3" />
                    <span>Vừa khít</span>
                  </button>
                  <input
                    type="range"
                    min={50}
                    max={200}
                    step={10}
                    value={previewZoom === 'fit' ? 100 : previewZoom}
                    onChange={(e) => setPreviewZoom(Number(e.target.value))}
                    aria-label="Tỷ lệ xem trước"
                    className="w-24 sm:w-28 accent-sky-600"
                  />
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300 w-10">
                    {previewZoom === 'fit' ? 'Fit' : `${previewZoom}%`}
                  </span>
                </div>
                <span className="hidden sm:inline font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                  {preview
                    ? `${preview.pixelWidth} × ${preview.pixelHeight} px @ ${options.pngScale}x`
                    : 'Đang tính...'}
                </span>
              </div>

              <div
                className={`relative flex flex-1 max-h-[42vh] lg:max-h-none items-center justify-center overflow-auto p-3 sm:p-4 ${
                  options.theme === 'transparent' ? 'export-checkerboard' : ''
                }`}
              >
                {rendering && !preview && (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    <span>Đang tạo bản xem trước...</span>
                  </div>
                )}
                {preview && (
                  <img
                    src={preview.dataUrl}
                    alt="Xem trước sơ đồ mạch sẽ xuất"
                    data-testid="export-preview-image"
                    style={
                      previewZoom === 'fit'
                        ? { maxWidth: '100%', maxHeight: '100%', width: 'auto', height: 'auto' }
                        : {
                            width: `${Math.round((preview.width * previewZoom) / 100)}px`,
                            maxWidth: 'none',
                            height: 'auto',
                          }
                    }
                    className={`rounded-md shadow-md transition-opacity ${
                      rendering ? 'opacity-65' : 'opacity-100'
                    } ${options.theme === 'transparent' ? '' : 'border border-slate-200 dark:border-slate-700'}`}
                  />
                )}
              </div>
            </div>

            {/* Cột phải: Tùy chọn xuất & nút hành động */}
            <div className="flex w-full shrink-0 flex-col gap-3.5 sm:gap-4 lg:overflow-y-auto border-t lg:w-72 lg:border-l lg:border-t-0 border-slate-200 bg-white p-3.5 sm:p-4 dark:border-slate-800 dark:bg-slate-900">
              {/* Chọn nền xuất (Mặc định Sáng) */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Màu nền xuất
                </p>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                  {themeOptions.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateOpt('theme', t.id)}
                      data-testid={`export-theme-${t.id}`}
                      aria-pressed={options.theme === t.id}
                      className={`rounded-md px-1.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                        options.theme === t.id
                          ? 'bg-white text-sky-700 shadow-sm dark:bg-slate-900 dark:text-sky-300'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Độ phân giải PNG */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Độ nét ảnh PNG
                </p>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                  {([1, 2, 3] as const).map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => updateOpt('pngScale', sc)}
                      aria-pressed={options.pngScale === sc}
                      className={`rounded-md py-1 text-xs font-mono font-semibold cursor-pointer ${
                        options.pngScale === sc
                          ? 'bg-white text-sky-700 shadow-sm dark:bg-slate-900 dark:text-sky-300'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {sc}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Căn lề Padding */}
              <RangeNumberInput
                id="export-padding"
                label="Căn lề"
                min={16}
                max={96}
                step={4}
                unit="px"
                value={options.padding}
                onChange={(val) => updateOpt('padding', val)}
              />

              {/* Tùy chọn hiển thị */}
              <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Hiển thị khi xuất
                </p>
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.showTitleBlock}
                    onChange={(e) => {
                      updateOpt('showTitleBlock', e.target.checked);
                      updateTitleBlock({ showFrame: e.target.checked });
                    }}
                    className="accent-sky-600"
                  />
                  <span>Khung tên bản vẽ kỹ thuật</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.showGrid}
                    onChange={(e) => updateOpt('showGrid', e.target.checked)}
                    className="accent-sky-600"
                  />
                  <span>Lưới nền</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.showDesignators}
                    onChange={(e) => updateOpt('showDesignators', e.target.checked)}
                    className="accent-sky-600"
                  />
                  <span>Nhãn ký hiệu PCB (R1, U1...)</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={options.includeQr}
                    onChange={(e) => updateOpt('includeQr', e.target.checked)}
                    className="accent-sky-600"
                  />
                  <span>Mã QR dữ liệu JSON (lề dưới)</span>
                </label>
              </div>

              {/* Khung tên bản vẽ / Thông tin dự án có thể chỉnh sửa */}
              <div className="border-t border-slate-200 pt-3 dark:border-slate-800 space-y-2">
                <button
                  type="button"
                  onClick={() => setShowTitleEditor((v) => !v)}
                  className="flex w-full items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-600 hover:text-sky-700 dark:text-slate-300 dark:hover:text-sky-300 cursor-pointer"
                >
                  <span>{t.titleBlockSection}</span>
                  <span className="font-mono text-[10px] text-sky-600 dark:text-sky-400">
                    {showTitleEditor ? t.collapse : t.edit}
                  </span>
                </button>
                {showTitleEditor && (
                  <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px] dark:border-slate-700 dark:bg-slate-800/50">
                    <label className="block space-y-0.5">
                      <span className="text-slate-500 dark:text-slate-400">{t.orgLabel}</span>
                      <input
                        type="text"
                        value={storeTitleBlock.organization ?? 'DIENTUVN'}
                        onChange={(e) => updateTitleBlock({ organization: e.target.value })}
                        className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <span className="text-slate-500 dark:text-slate-400">{t.subtitleLabel}</span>
                      <input
                        type="text"
                        placeholder={t.subtitlePlaceholder}
                        value={storeTitleBlock.subtitle ?? 'BẢN VẼ ĐIỆN & THỦY LỰC'}
                        onChange={(e) => updateTitleBlock({ subtitle: e.target.value })}
                        className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <span className="text-slate-500 dark:text-slate-400">{t.drawingTitleLabel}</span>
                      <input
                        type="text"
                        value={storeTitleBlock.drawingTitle ?? storeProjectName}
                        onChange={(e) => {
                          updateTitleBlock({ drawingTitle: e.target.value });
                          setProjectName(e.target.value);
                        }}
                        className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="block space-y-0.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.drawingCodeLabel}</span>
                        <input
                          type="text"
                          value={storeTitleBlock.drawingCode ?? 'DVN-001'}
                          onChange={(e) => updateTitleBlock({ drawingCode: e.target.value })}
                          className="w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                        />
                      </label>
                      <label className="block space-y-0.5">
                        <span className="text-slate-500 dark:text-slate-400">{t.revisionLabel}</span>
                        <input
                          type="text"
                          value={storeTitleBlock.revision ?? '1.0'}
                          onChange={(e) => updateTitleBlock({ revision: e.target.value })}
                          className="w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                        />
                      </label>
                    </div>
                    <label className="block space-y-0.5">
                      <span className="text-slate-500 dark:text-slate-400">{t.dateLabel}</span>
                      <input
                        type="date"
                        value={storeTitleBlock.date ?? new Date().toISOString().slice(0, 10)}
                        onChange={(e) => updateTitleBlock({ date: e.target.value })}
                        className="w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <span className="text-slate-500 dark:text-slate-400">{t.authorLabel}</span>
                      <input
                        type="text"
                        value={storeTitleBlock.author ?? 'Bùi Trung Tín (f5tc5t87)'}
                        onChange={(e) => updateTitleBlock({ author: e.target.value })}
                        className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <span className="text-slate-500 dark:text-slate-400">{t.designerLabel}</span>
                      <input
                        type="text"
                        placeholder={t.designerPlaceholder}
                        value={storeTitleBlock.designer ?? ''}
                        onChange={(e) => updateTitleBlock({ designer: e.target.value })}
                        className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                      />
                    </label>
                    <label className="block space-y-0.5">
                      <span className="text-slate-500 dark:text-slate-400">{t.notesLabel}</span>
                      <textarea
                        rows={2}
                        placeholder={t.notesPlaceholder}
                        value={storeTitleBlock.notes ?? ''}
                        onChange={(e) => updateTitleBlock({ notes: e.target.value })}
                        className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                      />
                    </label>
                  </div>
                )}
              </div>

              {pngNotice && (
                <p
                  role="status"
                  className={`rounded-md px-2.5 py-2 text-[11px] leading-snug ${
                    pngNotice.tone === 'warning'
                      ? 'border border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                      : 'border border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200'
                  }`}
                >
                  {pngNotice.text}
                </p>
              )}

              {/* Các nút hành động chính */}
              <div className="mt-auto space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={handleExportPng}
                  data-testid="btn-download-png"
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer"
                >
                  <ImageIcon className="h-4 w-4" />
                  <span>Tải PNG {options.includeQr ? '+ QR' : ''}</span>
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={handleExportSvg}
                    data-testid="btn-download-svg"
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    <FileCode className="h-3.5 w-3.5" />
                    <span>Tải SVG</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrint}
                    disabled={printing}
                    data-testid="btn-print-diagram"
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>In trực tiếp</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    exportProjectToFile(liveProject);
                    onNotify('Đã xuất file mạch JSON.', 'success');
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <FileJson className="h-3.5 w-3.5" />
                  <span>Tải file gốc .JSON</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Tab 2: Danh sách linh kiện (BOM) & Xuất báo cáo */
          <div className="max-h-[75vh] overflow-y-auto p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-[11px] dark:border-sky-900/60 dark:bg-sky-950/30">
              <div className="min-w-0">
                <span className="font-bold text-sky-900 dark:text-sky-200">
                  {report.titleBlock.organization}
                </span>
                <span className="mx-1.5 text-slate-400">·</span>
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {report.titleBlock.drawingTitle}
                </span>
              </div>
              <div className="font-mono text-[10.5px] text-slate-600 dark:text-slate-300">
                {report.titleBlock.drawingCode} · Rev {report.titleBlock.revision} · {report.titleBlock.author}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400">Tổng linh kiện</p>
                <p className="font-mono text-base font-bold text-slate-900 dark:text-white">{report.totalParts}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400">Chủng loại</p>
                <p className="font-mono text-base font-bold text-sky-600 dark:text-sky-400">{report.uniqueTypes}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400">Dây dẫn điện</p>
                <p className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">
                  {report.totalWires}
                  {report.totalWireLengthM > 0 && (
                    <span className="ml-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      ({report.totalWireLengthM}m)
                    </span>
                  )}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400">Đường ống nước</p>
                <p className="font-mono text-base font-bold text-cyan-600 dark:text-cyan-400">
                  {report.totalPipes}
                  {report.totalPipeLengthM > 0 && (
                    <span className="ml-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                      ({report.totalPipeLengthM}m)
                    </span>
                  )}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400">Nút nối điện</p>
                <p className="font-mono text-base font-bold text-indigo-600 dark:text-indigo-400">{report.junctionCount}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  exportBomCsvFile(liveProject);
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
                  exportBomJsonFile(liveProject);
                  onNotify('Đã xuất file BOM JSON.', 'success');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>BOM .JSON</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  exportBomReportFile(liveProject);
                  onNotify('Đã xuất báo cáo mạch & linh kiện (.md).', 'success');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Báo cáo .MD</span>
              </button>
              <button
                type="button"
                onClick={handleCopyBom}
                className="ml-auto inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Đã chép' : 'Sao chép MD'}</span>
              </button>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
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

            {(report.wireSummary.length > 0 || report.pipeSummary.length > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {report.wireSummary.length > 0 && (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                      Tổng hợp dây dẫn điện ({report.totalWires} đoạn)
                    </div>
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                        <tr>
                          <th className="px-2.5 py-1 font-medium">Màu</th>
                          <th className="px-2.5 py-1 font-medium">mm²</th>
                          <th className="px-2.5 py-1 font-medium text-right">SL</th>
                          <th className="px-2.5 py-1 font-medium text-right">Chiều dài</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                        {report.wireSummary.map((w) => (
                          <tr key={`${w.color}-${w.gaugeMm2}`}>
                            <td className="px-2.5 py-1 flex items-center gap-1.5">
                              <span
                                className="inline-block h-2.5 w-2.5 rounded-full border border-slate-300"
                                style={{ backgroundColor: w.color }}
                              />
                              <span className="truncate">{w.color}</span>
                            </td>
                            <td className="px-2.5 py-1">{w.gaugeMm2}</td>
                            <td className="px-2.5 py-1 text-right">{w.count}</td>
                            <td className="px-2.5 py-1 text-right">
                              {w.totalLengthM > 0 ? `${w.totalLengthM} m` : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {report.pipeSummary.length > 0 && (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="bg-cyan-50 px-3 py-1.5 text-[11px] font-semibold text-cyan-800 dark:bg-cyan-950/40 dark:text-cyan-300">
                      Tổng hợp đường ống nước ({report.totalPipes} đoạn)
                    </div>
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">
                        <tr>
                          <th className="px-2.5 py-1 font-medium">Vật liệu</th>
                          <th className="px-2.5 py-1 font-medium">Quy cách</th>
                          <th className="px-2.5 py-1 font-medium text-right">SL</th>
                          <th className="px-2.5 py-1 font-medium text-right">Chiều dài</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                        {report.pipeSummary.map((p) => (
                          <tr key={`${p.material}-${p.diameterMm}-${p.wallMm}`}>
                            <td className="px-2.5 py-1 font-sans">{p.material}</td>
                            <td className="px-2.5 py-1">Ø{p.diameterMm}×{p.wallMm}mm</td>
                            <td className="px-2.5 py-1 text-right">{p.count}</td>
                            <td className="px-2.5 py-1 text-right">
                              {p.totalLengthM > 0 ? `${p.totalLengthM} m` : 'MĐ'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

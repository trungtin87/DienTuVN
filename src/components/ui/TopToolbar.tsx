import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Code2,
  Download,
  FolderOpen,
  Grid3X3,
  Magnet,
  Moon,
  MoreHorizontal,
  PanelRightClose,
  PanelRightOpen,
  Play,
  Redo2,
  Route,
  Search,
  Square,
  Sun,
  Trash2,
  Type,
  Undo2,
  Upload,
} from 'lucide-react';
import { CIRCUIT_PRESETS } from '../../engine/presets';
import { useCircuitStore } from '../../store/useCircuitStore';
import { extractCircuitFromPngFile } from '../../utils/pngQrCodec';
import { parseProjectJson } from '../../utils/storage';
import { ExportModal } from './ExportModal';
import { PresetThumbnail } from './PresetThumbnail';
import { PWAInstallButton } from './PWAControls';

interface TopToolbarProps {
  rightPanelOpen: boolean;
  onToggleRightPanel: () => void;
  onOpenFinder: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  rightPanelOpen,
  onToggleRightPanel,
  onOpenFinder,
}) => {
  const {
    projectName,
    isSimulating,
    codeDrawerOpen,
    history,
    future,
    theme,
    gridMode,
    snapToGridEnabled,
    autoRouteEnabled,
    textPlacementMode,
    setProjectName,
    setGridMode,
    setSnapToGridEnabled,
    setAutoRouteEnabled,
    setTextPlacementMode,
    toggleSimulation,
    toggleCodeDrawer,
    undo,
    redo,
    loadProject,
    clearAll,
    getProjectSnapshot,
    toggleTheme,
    showToast,
  } = useCircuitStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showPresets, setShowPresets] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showMenuPresets, setShowMenuPresets] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  const handleImportClick = () => {
    setShowMobileMenu(false);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const isPng =
        file.type === 'image/png' || file.name.toLowerCase().endsWith('.png');
      if (isPng) {
        const { project, source } = await extractCircuitFromPngFile(file);
        if (!project) {
          showToast('Ảnh PNG này không chứa dữ liệu mạch hoặc mã QR DIENTUVN hợp lệ.', 'error');
          return;
        }
        loadProject(project);
        showToast(
          source === 'qr'
            ? `Đã khôi phục mạch "${project.project_name}" từ mã QR trong ảnh PNG!`
            : `Đã mở mạch "${project.project_name}" từ dữ liệu ảnh PNG!`,
          'success'
        );
        return;
      }

      const text = await file.text();
      const parsed = parseProjectJson(text);
      if (!parsed) {
        showToast('File JSON không hợp lệ hoặc sai cấu trúc mạch.', 'error');
        return;
      }
      loadProject(parsed);
      showToast(`Đã mở mạch "${parsed.project_name}".`, 'success');
    } catch {
      showToast('Không thể đọc file đã chọn.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleExport = () => {
    setShowMobileMenu(false);
    setShowExportModal(true);
  };

  const handleClear = () => {
    clearAll();
    setConfirmClear(false);
    setShowMobileMenu(false);
    showToast('Đã xóa toàn bộ linh kiện và dây nối.', 'info');
  };

  return (
    <header className="relative z-30 flex h-12 md:h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-2.5 sm:px-4 dark:border-slate-800 dark:bg-slate-900">
      {/* Zone 1: Brand + editable project name */}
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex items-center gap-1.5 shrink-0">
          <img
            src={`${import.meta.env.BASE_URL}assets/aistudio/Gemini_Generated_Image_abf166565356c5cc_ae75cb0a.png`}
            alt="Logo DIENTUVN"
            className="h-7 w-7 sm:h-8 sm:w-8 rounded-full object-cover ring-1 ring-amber-400/50 shadow-sm shrink-0"
          />
          <span className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            DIENTUVN
          </span>
        </div>
        <span className="hidden md:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
          /
        </span>
        <input
          type="text"
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          aria-label="Tên dự án"
          className="hidden md:block w-32 lg:w-44 truncate rounded-md border border-transparent bg-transparent px-1.5 py-1 font-mono text-xs text-slate-600 hover:border-slate-200 focus:border-sky-500 focus:bg-slate-50 focus:outline-none dark:text-slate-300 dark:hover:border-slate-700 dark:focus:bg-slate-800"
        />
      </div>

      {/* Zone 2: Primary actions & responsive overflow menu */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <button
          type="button"
          onClick={toggleSimulation}
          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 sm:px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
            isSimulating
              ? 'bg-red-600 text-white hover:bg-red-700'
              : 'bg-sky-600 text-white hover:bg-sky-700'
          }`}
        >
          {isSimulating ? (
            <>
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>Dừng</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Bắt đầu</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={toggleCodeDrawer}
          aria-pressed={codeDrawerOpen}
          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2 sm:px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
            codeDrawerOpen
              ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
          }`}
          aria-label="Mở hoặc đóng mã lệnh Blockly"
          title="Lập trình khối Blockly cho từng chip hỗ trợ"
        >
          <Code2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Mã lệnh</span>
        </button>

        {/* Desktop quick tools (hiển thị trực tiếp từ lg trở lên) */}
        <button
          type="button"
          onClick={onOpenFinder}
          className="hidden xl:inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          aria-label="Tìm linh kiện nhanh"
          title="Tìm linh kiện nhanh (Shift+Space)"
        >
          <Search className="h-3.5 w-3.5" />
          <span>Tìm</span>
        </button>

        <div className="hidden lg:flex items-center gap-1 rounded-lg border border-slate-200 p-0.5 dark:border-slate-700">
          <Grid3X3 className="ml-1 h-3.5 w-3.5 text-slate-400" />
          <select
            value={gridMode}
            onChange={(e) => setGridMode(e.target.value as 'dots' | 'lines' | 'dashed' | 'hidden')}
            className="rounded-md border-0 bg-transparent px-1 py-1 text-[11px] text-slate-700 outline-none dark:bg-slate-900 dark:text-slate-200"
            aria-label="Kiểu lưới"
          >
            <option value="dots">Điểm</option>
            <option value="lines">Vạch liền</option>
            <option value="dashed">Vạch đứt</option>
            <option value="hidden">Ẩn</option>
          </select>
          <button
            type="button"
            onClick={() => setSnapToGridEnabled(!snapToGridEnabled)}
            className={`rounded-md p-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              snapToGridEnabled
                ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
            }`}
            aria-pressed={snapToGridEnabled}
            title="Bắt dính theo lưới"
            aria-label="Bắt dính theo lưới"
          >
            <Magnet className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setAutoRouteEnabled(!autoRouteEnabled)}
          aria-pressed={autoRouteEnabled}
          aria-label={`Tự động đi dây: ${autoRouteEnabled ? 'BẬT' : 'TẮT'}`}
          title={
            autoRouteEnabled
              ? 'Tự động đi dây đang BẬT — nhấn để khóa hoàn toàn tọa độ dây khi kéo thả'
              : 'Tự động đi dây đang TẮT — mọi điểm uốn dây được giữ nguyên 100%'
          }
          className={`hidden lg:inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
            autoRouteEnabled
              ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
              : 'border-amber-500 bg-amber-50 text-amber-800 dark:border-amber-500/70 dark:bg-amber-950/50 dark:text-amber-300'
          }`}
        >
          <Route className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Đi dây:</span>
          <span className="font-bold">{autoRouteEnabled ? 'BẬT' : 'TẮT'}</span>
        </button>

        <button
          type="button"
          onClick={() => setTextPlacementMode(!textPlacementMode)}
          className={`hidden lg:inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
            textPlacementMode
              ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
          }`}
          aria-pressed={textPlacementMode}
          title="Nhấp vùng vẽ để ghi chữ"
        >
          <Type className="h-3.5 w-3.5" />
          <span>Ghi chữ</span>
        </button>

        <div className="hidden sm:block h-5 w-px bg-slate-200 dark:bg-slate-700" />

        {/* Undo / Redo luôn hiển thị */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={undo}
            disabled={history.length === 0}
            className="min-h-[36px] min-w-[34px] inline-flex items-center justify-center rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            aria-label="Hoàn tác"
            title="Hoàn tác (Ctrl+Z)"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={future.length === 0}
            className="min-h-[36px] min-w-[34px] inline-flex items-center justify-center rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            aria-label="Làm lại"
            title="Làm lại (Ctrl+Y)"
          >
            <Redo2 className="h-4 w-4" />
          </button>
        </div>

        {/* Presets on md+ */}
        <div className="hidden md:block relative">
          <button
            type="button"
            onClick={() => setShowPresets((v) => !v)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            aria-expanded={showPresets}
            aria-label="Chọn mạch mẫu"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span>Mạch mẫu</span>
          </button>

          {showPresets && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowPresets(false)}
                aria-hidden="true"
              />
              <div className="studio-scroll absolute right-0 top-full z-50 mt-1.5 max-h-[75vh] w-[520px] max-w-[92vw] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                <div className="mb-1.5 flex items-center justify-between px-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Mạch mẫu ({CIRCUIT_PRESETS.length})
                  </p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500">
                    Nhấn để nạp sơ đồ
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {CIRCUIT_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        loadProject(preset.project);
                        setShowPresets(false);
                        showToast(`Đã tải mẫu "${preset.name}".`, 'success');
                      }}
                      className="group flex flex-col overflow-hidden rounded-lg border border-slate-200/80 bg-white p-1.5 text-left transition-colors hover:border-sky-400 hover:bg-sky-50/40 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-sky-500/70 dark:hover:bg-slate-800/80 cursor-pointer"
                    >
                      <PresetThumbnail
                        project={preset.project}
                        className="h-24 w-full transition-transform group-hover:scale-[1.01]"
                      />
                      <p className="mt-1.5 line-clamp-2 px-0.5 text-xs font-semibold leading-snug text-slate-900 dark:text-slate-100">
                        {preset.name}
                      </p>
                      <p className="mt-0.5 line-clamp-2 px-0.5 text-[10px] leading-snug text-slate-500 dark:text-slate-400">
                        {preset.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Desktop import / export / clear / theme */}
        <button
          type="button"
          onClick={handleImportClick}
          className="hidden md:inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          aria-label="Nhập JSON hoặc PNG"
          title="Nhập file JSON hoặc ảnh PNG có mã QR"
        >
          <Upload className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Nhập</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json,.png,image/png"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Chọn file JSON hoặc PNG để nhập mạch"
        />

        <button
          type="button"
          onClick={handleExport}
          className="hidden md:inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          aria-label="Xuất mạch và danh sách linh kiện"
          title="Xuất mạch (JSON/SVG/PNG) & danh sách linh kiện (BOM CSV/MD)"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Xuất</span>
        </button>

        <button
          type="button"
          onClick={() => setConfirmClear(true)}
          className="hidden md:inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg p-1.5 text-slate-600 hover:bg-red-50 hover:text-red-600 dark:text-slate-300 dark:hover:bg-red-950/50 dark:hover:text-red-400 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          aria-label="Xóa tất cả"
          title="Xóa tất cả"
        >
          <Trash2 className="h-4 w-4" />
        </button>

        <div className="hidden md:flex items-center">
          <PWAInstallButton />
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="hidden md:inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
          title={theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Nút ẩn/hiện bảng linh kiện trên desktop (md+) */}
        <button
          type="button"
          onClick={onToggleRightPanel}
          aria-pressed={rightPanelOpen}
          aria-label={rightPanelOpen ? 'Ẩn bảng linh kiện' : 'Hiện bảng linh kiện'}
          title={rightPanelOpen ? 'Ẩn bảng bên phải để mở rộng vùng mạch' : 'Hiện bảng linh kiện & thuộc tính'}
          className={`hidden md:inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
            rightPanelOpen
              ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          {rightPanelOpen ? (
            <PanelRightClose className="h-4 w-4" />
          ) : (
            <PanelRightOpen className="h-4 w-4" />
          )}
          <span className="hidden xl:inline">{rightPanelOpen ? 'Ẩn bảng' : 'Hiện bảng'}</span>
        </button>

        {/* Menu Công cụ đầy đủ cho mobile & tablet nhỏ (< lg) */}
        <div className="relative lg:hidden">
          <button
            type="button"
            onClick={() => setShowMobileMenu((v) => !v)}
            aria-expanded={showMobileMenu}
            aria-label="Mở menu công cụ"
            title="Công cụ, lưới, ghi chữ, mạch mẫu, xuất nhập"
            className={`inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border p-1.5 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              showMobileMenu || textPlacementMode
                ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
            }`}
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {showMobileMenu && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowMobileMenu(false)}
                aria-hidden="true"
              />
              <div
                role="menu"
                aria-label="Menu công cụ mở rộng"
                className="studio-scroll absolute right-0 top-full z-50 mt-1.5 max-h-[calc(100dvh-64px)] w-[min(300px,calc(100vw-16px))] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900"
              >
                {/* Tên dự án cho màn hình điện thoại */}
                <div className="md:hidden px-2 py-1.5 border-b border-slate-100 dark:border-slate-800 mb-1.5">
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Tên dự án
                  </label>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    aria-label="Đổi tên dự án"
                  />
                </div>

                {/* Tìm nhanh & Ghi chữ */}
                <button
                  type="button"
                  onClick={() => {
                    setShowMobileMenu(false);
                    onOpenFinder();
                  }}
                  className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Search className="h-4 w-4 text-slate-500" />
                  <span>Tìm nhanh linh kiện</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTextPlacementMode(!textPlacementMode);
                    setShowMobileMenu(false);
                  }}
                  aria-pressed={textPlacementMode}
                  className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium cursor-pointer ${
                    textPlacementMode
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Type className="h-4 w-4" />
                    <span>Ghi chữ lên mạch</span>
                  </span>
                  <span className="text-[11px] opacity-75">
                    {textPlacementMode ? 'Đang bật' : 'Tắt'}
                  </span>
                </button>

                {/* Cài đặt lưới */}
                <div className="mt-1 rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="mobile-grid-mode"
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
                    >
                      <Grid3X3 className="h-3.5 w-3.5 text-slate-500" />
                      Kiểu lưới
                    </label>
                    <select
                      id="mobile-grid-mode"
                      value={gridMode}
                      onChange={(e) =>
                        setGridMode(e.target.value as 'dots' | 'lines' | 'dashed' | 'hidden')
                      }
                      className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <option value="dots">Điểm</option>
                      <option value="lines">Vạch liền</option>
                      <option value="dashed">Vạch đứt</option>
                      <option value="hidden">Ẩn</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSnapToGridEnabled(!snapToGridEnabled)}
                    aria-pressed={snapToGridEnabled}
                    className="flex min-h-[36px] w-full items-center justify-between rounded-md px-1.5 text-xs text-slate-700 hover:bg-white/70 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <Magnet className="h-3.5 w-3.5 text-slate-500" />
                      Bắt dính theo lưới
                    </span>
                    <span
                      className={`text-[11px] font-semibold ${
                        snapToGridEnabled
                          ? 'text-sky-600 dark:text-sky-400'
                          : 'text-slate-400'
                      }`}
                    >
                      {snapToGridEnabled ? 'Bật' : 'Tắt'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutoRouteEnabled(!autoRouteEnabled)}
                    aria-pressed={autoRouteEnabled}
                    className="flex min-h-[36px] w-full items-center justify-between rounded-md px-1.5 text-xs text-slate-700 hover:bg-white/70 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <Route className="h-3.5 w-3.5 text-slate-500" />
                      Tự động đi dây
                    </span>
                    <span
                      className={`text-[11px] font-bold ${
                        autoRouteEnabled
                          ? 'text-sky-600 dark:text-sky-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {autoRouteEnabled ? 'BẬT' : 'TẮT'}
                    </span>
                  </button>
                </div>

                {/* Mạch mẫu (dành cho mobile < md) */}
                <div className="md:hidden mt-1 border-t border-slate-100 pt-1 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowMenuPresets((v) => !v)}
                    aria-expanded={showMenuPresets}
                    className="flex min-h-[40px] w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <FolderOpen className="h-4 w-4 text-slate-500" />
                      <span>Mạch mẫu ({CIRCUIT_PRESETS.length})</span>
                    </span>
                    {showMenuPresets ? (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    )}
                  </button>
                  {showMenuPresets && (
                    <div className="mt-0.5 max-h-64 space-y-1 overflow-y-auto pl-1 pr-1">
                      {CIRCUIT_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            loadProject(preset.project);
                            setShowMobileMenu(false);
                            setShowMenuPresets(false);
                            showToast(`Đã tải mẫu "${preset.name}".`, 'success');
                          }}
                          className="flex w-full items-center gap-2 rounded-lg p-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <PresetThumbnail
                            project={preset.project}
                            className="h-11 w-14 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-[11px] font-semibold leading-snug text-slate-900 dark:text-slate-100">
                              {preset.name}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Nhập / Xuất / Xóa / Giao diện (mobile < md) */}
                <div className="md:hidden mt-1 border-t border-slate-100 pt-1 space-y-0.5 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={handleImportClick}
                    className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Upload className="h-4 w-4 text-slate-500" />
                    <span>Nhập JSON / PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExport}
                    className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Download className="h-4 w-4 text-slate-500" />
                    <span>Xuất mạch &amp; BOM</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleTheme();
                      setShowMobileMenu(false);
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {theme === 'dark' ? (
                      <Sun className="h-4 w-4 text-slate-500" />
                    ) : (
                      <Moon className="h-4 w-4 text-slate-500" />
                    )}
                    <span>{theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}</span>
                  </button>
                  <div className="px-2.5 py-1 empty:hidden">
                    <PWAInstallButton />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMobileMenu(false);
                      setConfirmClear(true);
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Xóa toàn bộ mạch</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Inline confirm clear modal */}
      {confirmClear && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-xs rounded-xl border border-slate-200 bg-white p-5 shadow-lg dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Xóa toàn bộ mạch?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Thao tác này sẽ xóa tất cả linh kiện và dây nối trên vùng vẽ. Bạn vẫn có thể nhấn Hoàn tác nếu cần.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[38px] rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="min-h-[38px] rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                Xóa hết
              </button>
            </div>
          </div>
        </div>
      )}
      <ExportModal
        open={showExportModal}
        project={getProjectSnapshot()}
        isDark={theme === 'dark'}
        onClose={() => setShowExportModal(false)}
        onNotify={showToast}
      />
    </header>
  );
};

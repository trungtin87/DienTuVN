import React, { useRef, useState } from 'react';
import {
  Code2,
  Download,
  FolderOpen,
  Grid3X3,
  Magnet,
  Moon,
  Play,
  Redo2,
  Square,
  Sun,
  Trash2,
  Type,
  Undo2,
  Upload,
} from 'lucide-react';
import { CIRCUIT_PRESETS } from '../../engine/presets';
import { useCircuitStore } from '../../store/useCircuitStore';
import { parseProjectJson } from '../../utils/storage';
import { ExportModal } from './ExportModal';
import { PWAInstallButton } from './PWAControls';

export const TopToolbar: React.FC = () => {
  const {
    projectName,
    isSimulating,
    codeDrawerOpen,
    history,
    future,
    theme,
    gridMode,
    snapToGridEnabled,
    textPlacementMode,
    setProjectName,
    setGridMode,
    setSnapToGridEnabled,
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
  const [confirmClear, setConfirmClear] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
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
    setShowExportModal(true);
  };

  const handleClear = () => {
    clearAll();
    setConfirmClear(false);
    showToast('Đã xóa toàn bộ linh kiện và dây nối.', 'info');
  };

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 sm:px-4 dark:border-slate-800 dark:bg-slate-900">
      {/* Zone 1: Brand + editable project name */}
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
          Mạch Ký
        </span>
        <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">/</span>
        <input
          type="text"
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          aria-label="Tên dự án"
          className="hidden sm:block w-36 md:w-44 truncate rounded-md border border-transparent bg-transparent px-1.5 py-1 font-mono text-xs text-slate-600 hover:border-slate-200 focus:border-sky-500 focus:bg-slate-50 focus:outline-none dark:text-slate-300 dark:hover:border-slate-700 dark:focus:bg-slate-800"
        />
      </div>

      {/* Zone 2: Primary Simulation Button + Code + Secondary Toolbar */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={toggleSimulation}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

        <div className="hidden lg:flex items-center gap-1 rounded-lg border border-slate-200 p-0.5 dark:border-slate-700">
          <Grid3X3 className="ml-1 h-3.5 w-3.5 text-slate-400" />
          <select
            value={gridMode}
            onChange={(e) => setGridMode(e.target.value as 'dots' | 'lines' | 'dashed' | 'hidden')}
            className="rounded-md border-0 bg-transparent px-1 py-1 text-[11px] text-slate-700 outline-none dark:text-slate-200"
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
            className={`rounded-md p-1 ${snapToGridEnabled ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300' : 'text-slate-400'}`}
            aria-pressed={snapToGridEnabled}
            title="Bắt dính theo lưới"
            aria-label="Bắt dính theo lưới"
          >
            <Magnet className="h-3.5 w-3.5" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => setTextPlacementMode(!textPlacementMode)}
          className={`hidden lg:inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium ${
            textPlacementMode
              ? 'border-sky-600 bg-sky-50 text-sky-700 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
              : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
          }`}
          aria-pressed={textPlacementMode}
          title="Nhấp vùng vẽ để ghi chữ"
        >
          <Type className="h-3.5 w-3.5" />
          <span>Ghi chữ</span>
        </button>

        <div className="hidden sm:block h-5 w-px bg-slate-200 dark:bg-slate-700" />

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={undo}
            disabled={history.length === 0}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Hoàn tác"
            title="Hoàn tác (Ctrl+Z)"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={future.length === 0}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Làm lại"
            title="Làm lại (Ctrl+Y)"
          >
            <Redo2 className="h-4 w-4" />
          </button>
        </div>

        <div className="hidden md:block relative">
          <button
            type="button"
            onClick={() => setShowPresets((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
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
              <div className="absolute right-0 top-full z-50 mt-1.5 w-72 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                {CIRCUIT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      loadProject(preset.project);
                      setShowPresets(false);
                      showToast(`Đã tải mẫu "${preset.name}".`, 'success');
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {preset.name}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                      {preset.description}
                    </p>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={handleImportClick}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
          aria-label="Nhập JSON"
          title="Nhập file JSON"
        >
          <Upload className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Nhập</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Chọn file JSON để nhập mạch"
        />

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Xuất mạch và danh sách linh kiện"
          title="Xuất mạch (JSON/SVG/PNG) & danh sách linh kiện (BOM CSV/MD)"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Xuất</span>
        </button>

        <button
          type="button"
          onClick={() => setConfirmClear(true)}
          className="rounded-lg p-1.5 text-slate-600 hover:bg-red-50 hover:text-red-600 dark:text-slate-300 dark:hover:bg-red-950/50 dark:hover:text-red-400"
          aria-label="Xóa tất cả"
          title="Xóa tất cả"
        >
          <Trash2 className="h-4 w-4" />
        </button>

        <PWAInstallButton />

        <button
          type="button"
          onClick={toggleTheme}
          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
          title={theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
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
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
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

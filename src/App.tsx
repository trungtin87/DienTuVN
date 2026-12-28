import React, { Suspense, useEffect, useRef, useState } from 'react';
import { CircuitCanvas } from './components/canvas/CircuitCanvas';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { OfflineIndicator } from './components/ui/PWAControls';

const CodeDrawer = React.lazy(() =>
  import('./components/ui/CodeDrawer').then((m) => ({ default: m.CodeDrawer }))
);
import { QuickFinderModal } from './components/ui/QuickFinderModal';
import { RightPanel } from './components/ui/RightPanel';
import { TopToolbar } from './components/ui/TopToolbar';
import { COMPONENT_DEFS } from './engine/componentMeta';
import type { ComponentType } from './engine/types';
import { useCircuitStore } from './store/useCircuitStore';
import {
  stopBuzzerAudio,
  stopSpeakerAudio,
  updateBuzzerAudio,
  updateSpeakerAudio,
  type ActiveSpeakerAudio,
} from './utils/audio';

export default function App() {
  const {
    theme,
    toastMessage,
    clearToast,
    isSimulating,
    simulationResult,
    buzzerMuted,
    codeDrawerOpen,
    stepSimulation,
    addComponent,
    showToast,
  } = useCircuitStore();

  const [finderOpen, setFinderOpen] = useState(false);
  const [rightPanelOpen, setRightPanelOpen] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('mach_ky_right_panel_open_v1');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [rightPanelWidth, setRightPanelWidth] = useState<number>(() => {
    try {
      const saved = window.localStorage.getItem('mach_ky_right_panel_width_v1');
      if (!saved) return 320;
      const n = Number(saved);
      return Number.isFinite(n) ? Math.min(520, Math.max(240, Math.round(n))) : 320;
    } catch {
      return 320;
    }
  });
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const cursorWorldRef = useRef<{ x: number; y: number } | null>(null);

  const handleRightPanelWidthChange = (width: number, persistNow = false) => {
    const clamped = Math.min(520, Math.max(240, Math.round(width)));
    setRightPanelWidth(clamped);
    if (persistNow) {
      try {
        window.localStorage.setItem('mach_ky_right_panel_width_v1', String(clamped));
      } catch {
        // Bỏ qua lỗi lưu trữ cục bộ
      }
    }
  };

  const toggleRightPanel = () => {
    setRightPanelOpen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('mach_ky_right_panel_open_v1', next ? '1' : '0');
      } catch {
        // Bỏ qua lỗi lưu trữ cục bộ
      }
      return next;
    });
  };

  // Tự thu gọn bảng dưới trên mobile khi mở ngăn Blockly để giữ vùng nhìn mạch
  useEffect(() => {
    if (codeDrawerOpen) setMobilePanelOpen(false);
  }, [codeDrawerOpen]);

  // Đồng bộ class `.dark` của Tailwind v4 trên thẻ <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Phím tắt toàn cục Shift + Space mở hộp Tìm linh kiện nhanh
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.shiftKey || e.code !== 'Space') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      setFinderOpen((v) => !v);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Vòng lặp mô phỏng transient & MCU Blockly theo bước thời gian cố định 50ms
  useEffect(() => {
    if (!isSimulating) return;
    const id = window.setInterval(() => {
      stepSimulation(0.05);
    }, 50);
    return () => window.clearInterval(id);
  }, [isSimulating, stepSimulation]);

  // Đồng bộ âm thanh còi Piezo và Loa 3 dải (Bass / Mid / Treble) theo mô phỏng trực tiếp
  useEffect(() => {
    if (!isSimulating || !simulationResult || buzzerMuted) {
      stopBuzzerAudio();
      stopSpeakerAudio();
      return;
    }
    let activeFreq: number | null = null;
    const activeSpeakers: ActiveSpeakerAudio[] = [];
    for (const [id, res] of Object.entries(simulationResult.components)) {
      if (activeFreq === null && res.buzzerFreq && res.buzzerFreq > 0) {
        activeFreq = res.buzzerFreq;
      }
      if (res.speakerFreq && res.speakerFreq > 0 && res.speakerBand) {
        activeSpeakers.push({
          id,
          band: res.speakerBand,
          freqHz: res.speakerFreq,
          volume: res.speakerVolume ?? 0.5,
        });
      }
    }
    updateBuzzerAudio(activeFreq, buzzerMuted);
    updateSpeakerAudio(activeSpeakers, buzzerMuted);
  }, [isSimulating, simulationResult, buzzerMuted]);

  useEffect(() => {
    return () => {
      stopBuzzerAudio();
      stopSpeakerAudio();
    };
  }, []);

  // Tự ẩn thông báo nổi sau 2.8 giây
  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(clearToast, 2800);
    return () => window.clearTimeout(t);
  }, [toastMessage, clearToast]);

  const handleQuickInsert = (type: ComponentType) => {
    const pt = cursorWorldRef.current ?? { x: 460, y: 260 };
    addComponent(type, pt.x, pt.y);
    showToast(`Đã đặt ${COMPONENT_DEFS[type].shortName} tại vùng vẽ.`, 'info');
  };

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopToolbar
        rightPanelOpen={rightPanelOpen}
        onToggleRightPanel={toggleRightPanel}
        onOpenFinder={() => setFinderOpen(true)}
      />
      <main className="relative flex flex-1 min-h-0 flex-col md:flex-row overflow-hidden">
        <div className="flex flex-1 min-w-0 min-h-0 flex-col overflow-hidden">
          <ErrorBoundary areaLabel="vùng vẽ sơ đồ mạch">
            <CircuitCanvas
              cursorWorldRef={cursorWorldRef}
              rightPanelOpen={rightPanelOpen}
              onToggleRightPanel={toggleRightPanel}
            />
          </ErrorBoundary>
          {codeDrawerOpen && (
            <ErrorBoundary areaLabel="trình soạn mã Blockly & PLC">
              <Suspense
                fallback={
                  <div className="flex h-48 shrink-0 items-center justify-center border-t border-slate-200 bg-white text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                    Đang tải trình soạn mã Blockly &amp; PLC...
                  </div>
                }
              >
                <CodeDrawer />
              </Suspense>
            </ErrorBoundary>
          )}
        </div>
        <RightPanel
          desktopOpen={rightPanelOpen}
          desktopWidth={rightPanelWidth}
          onDesktopWidthChange={handleRightPanelWidthChange}
          onToggleDesktop={toggleRightPanel}
          mobileOpen={mobilePanelOpen}
          onMobileOpenChange={setMobilePanelOpen}
          onOpenFinder={() => setFinderOpen(true)}
        />
      </main>

      <QuickFinderModal
        open={finderOpen}
        onClose={() => setFinderOpen(false)}
        onSelect={handleQuickInsert}
      />

      <OfflineIndicator />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`pointer-events-none fixed bottom-20 md:bottom-5 left-1/2 z-50 max-w-[calc(100vw-24px)] -translate-x-1/2 rounded-lg px-3.5 py-2 text-center text-xs font-medium shadow-md ${
            toastMessage.tone === 'error'
              ? 'bg-red-600 text-white'
              : toastMessage.tone === 'success'
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
          }`}
        >
          {toastMessage.text}
        </div>
      )}
    </div>
  );
}

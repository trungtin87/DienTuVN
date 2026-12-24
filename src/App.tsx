import React, { useEffect, useRef, useState } from 'react';
import { CircuitCanvas } from './components/canvas/CircuitCanvas';
import { CodeDrawer } from './components/ui/CodeDrawer';
import { OfflineIndicator } from './components/ui/PWAControls';
import { QuickFinderModal } from './components/ui/QuickFinderModal';
import { RightPanel } from './components/ui/RightPanel';
import { TopToolbar } from './components/ui/TopToolbar';
import { COMPONENT_DEFS } from './engine/componentMeta';
import type { ComponentType } from './engine/types';
import { useCircuitStore } from './store/useCircuitStore';
import { stopBuzzerAudio, updateBuzzerAudio } from './utils/audio';

export default function App() {
  const {
    theme,
    toastMessage,
    clearToast,
    isSimulating,
    simulationResult,
    buzzerMuted,
    stepSimulation,
    addComponent,
    showToast,
  } = useCircuitStore();

  const [finderOpen, setFinderOpen] = useState(false);
  const cursorWorldRef = useRef<{ x: number; y: number } | null>(null);

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Global Shift + Space shortcut for Quick Component Finder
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

  // Real-time transient & MCU Blockly simulation loop (50ms fixed step)
  useEffect(() => {
    if (!isSimulating) return;
    const id = window.setInterval(() => {
      stepSimulation(0.05);
    }, 50);
    return () => window.clearInterval(id);
  }, [isSimulating, stepSimulation]);

  // Sync Web Audio API Piezo Buzzer tone with live simulation
  useEffect(() => {
    if (!isSimulating || !simulationResult || buzzerMuted) {
      stopBuzzerAudio();
      return;
    }
    let activeFreq: number | null = null;
    for (const res of Object.values(simulationResult.components)) {
      if (res.buzzerFreq && res.buzzerFreq > 0) {
        activeFreq = res.buzzerFreq;
        break;
      }
    }
    updateBuzzerAudio(activeFreq, buzzerMuted);
  }, [isSimulating, simulationResult, buzzerMuted]);

  useEffect(() => {
    return () => stopBuzzerAudio();
  }, []);

  // Auto-dismiss transient toast feedback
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
      <TopToolbar />
      <main className="flex flex-1 min-h-0 flex-col md:flex-row overflow-hidden">
        <div className="flex flex-1 min-w-0 min-h-0 flex-col overflow-hidden">
          <CircuitCanvas cursorWorldRef={cursorWorldRef} />
          <CodeDrawer />
        </div>
        <RightPanel />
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
          className={`fixed top-16 left-1/2 z-50 -translate-x-1/2 rounded-lg px-3.5 py-2 text-xs font-medium shadow-md whitespace-nowrap ${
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

import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';
import { useCircuitStore } from '../../store/useCircuitStore';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const language = useCircuitStore((s) => s.language);
  const isEn = language === 'en';
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 transition-colors"
        aria-label={isEn ? 'Install PWA app' : 'Cài đặt ứng dụng PWA'}
        title={isEn ? 'Install app for offline use' : 'Cài đặt ứng dụng để dùng offline'}
      >
        <Download className="h-3.5 w-3.5" />
        <span className="hidden lg:inline">{isEn ? 'Install' : 'Cài đặt'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 transition-colors"
          aria-label={isEn ? 'iOS install guide' : 'Hướng dẫn cài đặt trên iOS'}
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{isEn ? 'Get app' : 'Cài app'}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 shadow-lg dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  {isEn ? 'Install on iPhone / iPad' : 'Cài đặt trên iPhone / iPad'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label={isEn ? 'Close guide' : 'Đóng hướng dẫn'}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300 list-decimal pl-5">
                {isEn ? (
                  <>
                    <li>Tap the <strong>Share</strong> button in Safari.</li>
                    <li>Scroll down and choose <strong>Add to Home Screen</strong>.</li>
                  </>
                ) : (
                  <>
                    <li>Chạm vào nút <strong>Chia sẻ</strong> trên thanh công cụ Safari.</li>
                    <li>Cuộn xuống và chọn <strong>Thêm vào Màn hình chính</strong>.</li>
                  </>
                )}
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-lg bg-slate-900 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
              >
                {isEn ? 'Got it' : 'Đã hiểu'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const language = useCircuitStore((s) => s.language);
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-28 md:bottom-16 left-3 z-40 inline-flex max-w-[calc(100vw-24px)] items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 shadow-sm dark:border-amber-800 dark:bg-amber-950/90 dark:text-amber-200"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">
        {language === 'en' ? 'Offline — Data saved locally' : 'Ngoại tuyến — Dữ liệu lưu cục bộ'}
      </span>
    </div>
  );
};

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  areaLabel?: string;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Ranh giới bắt lỗi giao diện cục bộ (Error Boundary) để tránh trắng trang
 * khi Blockly hoặc dữ liệu mạch nhập vào gặp ngoại lệ không mong muốn.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Lỗi hiển thị không xác định.',
    };
  }

  componentDidCatch(error: Error): void {
    // Giữ lại thông báo gọn trong console để dễ gỡ lỗi kỹ thuật
    console.error(`[ErrorBoundary:${this.props.areaLabel ?? 'app'}]`, error);
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="flex flex-1 min-h-[180px] flex-col items-center justify-center gap-3 border border-amber-200 bg-amber-50/70 p-6 text-center text-slate-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-slate-100"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="max-w-md space-y-1">
          <h3 className="text-sm font-semibold">
            Đã xảy ra sự cố tại {this.props.areaLabel ?? 'vùng làm việc'}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {this.state.errorMessage}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={this.handleRetry}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Thử hiển thị lại</span>
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
          >
            Tải lại trang
          </button>
        </div>
      </div>
    );
  }
}

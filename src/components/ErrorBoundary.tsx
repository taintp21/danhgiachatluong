import { Component, type ErrorInfo, type ReactNode } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  CircleHelp,
  Copy,
  House,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';

type ErrorBoundaryProps = {
  children: ReactNode;
  context?: string;
};

type ErrorBoundaryState = {
  hasError: boolean;
  error: Error | null;
  componentStack: string;
  showDetails: boolean;
  copied: boolean;
};

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    error: null,
    componentStack: '',
    showDetails: false,
    copied: false,
  };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ componentStack: errorInfo.componentStack ?? '' });
    // Keep the original diagnostic in DevTools for developers/support.
    console.error('[Application Error Boundary]', error, errorInfo);
  }

  private retry = () => {
    this.setState({
      hasError: false,
      error: null,
      componentStack: '',
      showDetails: false,
      copied: false,
    });
  };

  private copyDiagnostics = async () => {
    const diagnostics = [
      'Application error',
      this.props.context ? `Context: ${this.props.context}` : '',
      `URL: ${window.location.href}`,
      `Time: ${new Date().toISOString()}`,
      this.state.error?.message ?? 'Unknown error',
      this.state.error?.stack ?? '',
      this.state.componentStack,
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      await navigator.clipboard.writeText(diagnostics);
      this.setState({ copied: true });
    } catch {
      this.setState({ copied: false });
    }
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    const errorMessage = this.state.error?.message || 'Đã xảy ra lỗi không xác định.';

    return (
      <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:px-8">
        <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-3xl flex-col items-center justify-center">
          <div className="w-full overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_80px_-32px_rgba(15,23,42,0.22)] dark:border-slate-800 dark:bg-slate-900">
            <div className="h-1.5 w-full bg-gradient-to-r from-red-700 via-red-500 to-amber-400" />
            <div className="px-6 py-10 sm:px-12 sm:py-12">
              <div className="mx-auto flex max-w-xl flex-col items-center text-center">
                <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-red-100 bg-red-50 text-red-600 shadow-sm dark:border-red-950 dark:bg-red-950/50 dark:text-red-300">
                  <AlertTriangle size={30} strokeWidth={1.8} />
                </div>

                <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-red-100 bg-red-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                  Đã xảy ra sự cố
                </p>

                <h1 className="font-banner text-2xl font-bold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                  Rất tiếc, ứng dụng gặp lỗi
                </h1>
                <p className="mt-4 max-w-lg text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base">
                  Một sự cố không mong muốn đã xảy ra khi hiển thị nội dung. Dữ liệu của bạn chưa
                  chắc đã bị ảnh hưởng. Vui lòng thử tải lại ứng dụng hoặc quay về trang chủ.
                </p>
                {this.props.context && (
                  <p className="mt-2 rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {this.props.context}
                  </p>
                )}

                <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-red-800 focus:outline-none focus:ring-4 focus:ring-red-200 dark:bg-red-600 dark:hover:bg-red-500 dark:focus:ring-red-950"
                  >
                    <RefreshCw size={17} />
                    Tải lại ứng dụng
                  </button>
                  <button
                    type="button"
                    onClick={() => window.location.assign('/')}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 dark:focus:ring-slate-700"
                  >
                    <House size={17} />
                    Về trang chủ
                  </button>
                </div>
              </div>

              <div className="mx-auto mt-10 max-w-xl border-t border-slate-100 pt-6 dark:border-slate-800">
                <div className="flex items-start gap-3 text-left">
                  <div className="mt-0.5 rounded-lg bg-slate-100 p-2 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <ShieldCheck size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      Thông tin dành cho bộ phận hỗ trợ
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
                      Nếu sự cố tiếp tục xuất hiện, hãy gửi thông tin kỹ thuật bên dưới cho quản trị
                      viên để được hỗ trợ.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  aria-expanded={this.state.showDetails}
                  onClick={() =>
                    this.setState((current) => ({ showDetails: !current.showDetails }))
                  }
                  className="mt-5 flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <span className="inline-flex items-center gap-2">
                    <CircleHelp size={16} /> Chi tiết lỗi kỹ thuật
                  </span>
                  <ChevronDown
                    size={17}
                    className={`transition-transform ${this.state.showDetails ? 'rotate-180' : ''}`}
                  />
                </button>

                {this.state.showDetails && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-100 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/70">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Thông báo lỗi
                      </span>
                      <button
                        type="button"
                        onClick={this.copyDiagnostics}
                        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-slate-600 transition hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                      >
                        <Copy size={13} /> {this.state.copied ? 'Đã sao chép' : 'Sao chép'}
                      </button>
                    </div>
                    <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words bg-white p-4 font-mono text-xs leading-5 text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                      {this.props.context ? `Context: ${this.props.context}` : ''}
                      {'\n'}URL: {window.location.href}
                      {'\n'}Time: {new Date().toISOString()}
                      {'\n\n'}
                      {errorMessage}
                      {this.state.error?.stack ? `\n\n${this.state.error.stack}` : ''}
                      {this.state.componentStack
                        ? `\n\nComponent stack:${this.state.componentStack}`
                        : ''}
                    </pre>
                  </div>
                )}
              </div>
            </div>
            <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/80 px-6 py-4 text-center dark:border-slate-800 dark:bg-slate-950/60 sm:flex-row sm:px-12">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Phần mềm đánh giá chất lượng cán bộ, đảng viên
              </span>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                Vui lòng liên hệ quản trị viên nếu cần hỗ trợ
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={this.retry}
            className="mt-5 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
          >
            Thử hiển thị lại nội dung <RefreshCw size={13} />
          </button>
        </div>
      </main>
    );
  }
}

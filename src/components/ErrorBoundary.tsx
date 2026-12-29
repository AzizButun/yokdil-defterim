import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

/** Beklenmeyen bir hatada beyaz ekran yerine açıklama gösterir. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Beklenmeyen hata:', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-lg font-bold">Bir şeyler ters gitti</h1>
        <p className="text-sm leading-relaxed text-slate-400">Kayıtlı cümlelerin duruyor. Sayfayı yenileyip tekrar dene.</p>
        <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
          Sayfayı yenile
        </button>
      </div>
    );
  }
}

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught error:', error, info);
  }

  private handleReload = () => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0b1220] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#111c2d] border border-[#263854] rounded-xl p-6 text-center arcade-shadow">
            <h1 className="font-arcade text-base text-amber-400 mb-4">Error inesperado</h1>
            <p className="text-sm text-slate-300 mb-6 leading-relaxed">
              Ocurrió un problema al cargar el juego. Puedes recargar la página para continuar jugando.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm transition-colors arcade-btn-shadow whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Recargar juego
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

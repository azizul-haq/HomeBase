import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Uncaught React ErrorBoundary error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F6F8] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-xl border border-[#E5EAEB] shadow-lg overflow-hidden">
            <div className="bg-[#122D2D] px-6 py-5 border-b-4 border-[#147A6E]">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-[#DF7B22] flex items-center justify-center shrink-0">
                  <AlertTriangle className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h1 className="text-[16px] font-bold text-white leading-tight">
                    Something went wrong
                  </h1>
                  <p className="text-[11px] text-[#C2D8D8] mt-0.5">
                    HomeBase encountered an unexpected error
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-[13px] text-[#475569] leading-relaxed">
                Don&apos;t worry — your workspace data is safe. Please reload the page to continue.
              </p>

              {this.state.errorMessage && (
                <div className="rounded-lg bg-[#F8FAFB] border border-[#E5EAEB] px-3 py-2 text-[11px] text-[#64748B] font-mono break-words">
                  {this.state.errorMessage}
                </div>
              )}

              <div className="flex items-center gap-2.5 pt-2">
                <Button
                  type="button"
                  onClick={this.handleReload}
                  className="bg-[#147A6E] hover:bg-[#0F5E55] text-white gap-1.5 flex-1"
                >
                  <RefreshCw className="h-4 w-4" /> Reload Page
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={this.handleGoHome}
                  className="border-[#E5EAEB] text-[#334155] gap-1.5"
                >
                  <Home className="h-4 w-4" /> Home
                </Button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

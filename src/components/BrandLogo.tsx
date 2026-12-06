import React from 'react';

interface BrandLogoProps {
  variant?: 'dark' | 'light';
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({
  variant = 'dark',
  showWordmark = true,
  size = 'md',
}: BrandLogoProps) {
  const sizeClass =
    size === 'sm' ? 'w-11 h-11' : size === 'lg' ? 'w-20 h-20' : 'w-13 h-13';
  const primaryColor = variant === 'light' ? '#FFFFFF' : '#071F45';

  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 select-none">
      <span
        className={`inline-flex items-center justify-center shrink-0 overflow-hidden ${sizeClass} ${
          variant === 'light' ? 'bg-white rounded-md p-1 shadow-xs' : 'rounded-sm'
        }`}
      >
        <img
          src="/assets/aistudio/rta_logo_1_42ab901e.png"
          alt="Ṛta Wealth Pvt. Ltd. official logo"
          className={`w-full h-full object-contain ${
            variant === 'dark' ? 'mix-blend-multiply' : ''
          }`}
        />
      </span>
      {showWordmark && (
        <span
          className="font-display text-lg sm:text-xl font-semibold tracking-tight whitespace-nowrap"
          style={{ color: primaryColor }}
        >
          Ṛta Wealth
        </span>
      )}
    </span>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class RtaErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F8F5] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E2E6ED] p-8 rounded-lg">
            <h1 className="font-display text-2xl text-[#071F45] mb-3">
              Platform Recovery Notice
            </h1>
            <p className="text-sm text-[#39465A] mb-6 leading-relaxed">
              A component encountered an unexpected state. No financial records were modified.
            </p>
            <p className="font-mono-num text-xs bg-[#F0F2F5] p-3 rounded text-[#C74646] mb-6 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 bg-[#071F45] text-white text-sm font-medium rounded hover:bg-[#0A2852] transition-colors"
            >
              Return to Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

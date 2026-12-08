import { Button, Result } from 'antd';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface FallbackProps {
  onReset: () => void;
}

function DefaultErrorFallback({ onReset }: FallbackProps) {
  const { t } = useTranslation('common');

  return (
    <Result
      status="error"
      title={t('errors.unexpectedTitle')}
      subTitle={t('errors.unexpectedDescription')}
      extra={
        <Button type="primary" onClick={onReset}>
          {t('errors.retry')}
        </Button>
      }
    />
  );
}

interface AppErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode | undefined;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  override state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('Unhandled render error:', error, info.componentStack);
    }
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  override render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback ?? <DefaultErrorFallback onReset={this.handleReset} />;
    }
    return this.props.children;
  }
}

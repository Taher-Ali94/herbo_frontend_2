import { Loader2, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  text?: string;
  className?: string;
  variant?: 'default' | 'dots' | 'pulse';
  fullScreen?: boolean;
}

const LoadingSpinner = ({ 
  size = 'md', 
  text, 
  className = '',
  variant = 'default',
  fullScreen = false
}: LoadingSpinnerProps) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-8 w-8',
    lg: 'h-12 w-12',
    xl: 'h-16 w-16'
  };

  const renderSpinner = () => {
    switch (variant) {
      case 'dots':
        return (
          <div className="flex space-x-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={cn(
                  'rounded-full bg-primary animate-pulse',
                  size === 'sm' ? 'h-2 w-2' : size === 'md' ? 'h-3 w-3' : 'h-4 w-4'
                )}
                style={{
                  animationDelay: `${i * 0.2}s`,
                  animationDuration: '1s'
                }}
              />
            ))}
          </div>
        );
      case 'pulse':
        return (
          <div className={cn(
            'rounded-full bg-primary animate-pulse',
            sizeClasses[size]
          )} />
        );
      default:
        return <Loader2 className={cn('animate-spin text-primary', sizeClasses[size])} />;
    }
  };

  const content = (
    <div className={cn('flex flex-col items-center justify-center space-y-2', className)}>
      {renderSpinner()}
      {text && (
        <p className="text-sm text-muted-foreground animate-pulse">{text}</p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="bg-background border rounded-lg p-6 shadow-lg">
          {content}
        </div>
      </div>
    );
  }

  return content;
};

// Page loading component
export const PageLoader = ({ text = "Loading..." }: { text?: string }) => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="text-center space-y-4">
      <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
        <RefreshCw className="h-6 w-6 text-primary animate-spin" />
      </div>
      <div className="space-y-2">
        <h3 className="text-lg font-semibold text-foreground">{text}</h3>
        <p className="text-sm text-muted-foreground">Please wait while we load your content</p>
      </div>
    </div>
  </div>
);

// Skeleton loading components
export const SkeletonCard = () => (
  <div className="rounded-lg border bg-card p-4 space-y-3 animate-pulse">
    <div className="h-48 bg-muted rounded-md" />
    <div className="space-y-2">
      <div className="h-4 bg-muted rounded w-3/4" />
      <div className="h-4 bg-muted rounded w-1/2" />
    </div>
    <div className="flex justify-between items-center">
      <div className="h-6 bg-muted rounded w-16" />
      <div className="h-8 bg-muted rounded w-20" />
    </div>
  </div>
);

export const SkeletonText = ({ lines = 3 }: { lines?: number }) => (
  <div className="space-y-2">
    {Array.from({ length: lines }).map((_, i) => (
      <div
        key={i}
        className={cn(
          'h-4 bg-muted rounded animate-pulse',
          i === lines - 1 ? 'w-3/4' : 'w-full'
        )}
      />
    ))}
  </div>
);

export default LoadingSpinner;

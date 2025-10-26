import { useEffect, useState } from 'react';

interface PerformanceMetrics {
  loadTime: number;
  firstContentfulPaint: number;
  largestContentfulPaint: number;
  firstInputDelay: number;
  cumulativeLayoutShift: number;
  timeToInteractive: number;
}

export const usePerformanceMonitoring = () => {
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const [isSupported, setIsSupported] = useState(false);

  useEffect(() => {
    // Check if Performance Observer is supported
    if (!('PerformanceObserver' in window)) {
      setIsSupported(false);
      return;
    }

    setIsSupported(true);
    const performanceMetrics: Partial<PerformanceMetrics> = {};

    // Get basic load time
    const loadTime = performance.timing.loadEventEnd - performance.timing.navigationStart;
    performanceMetrics.loadTime = loadTime;

    // Observe Core Web Vitals
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        switch (entry.entryType) {
          case 'paint':
            if (entry.name === 'first-contentful-paint') {
              performanceMetrics.firstContentfulPaint = entry.startTime;
            }
            break;
          case 'largest-contentful-paint':
            performanceMetrics.largestContentfulPaint = entry.startTime;
            break;
          case 'first-input':
            performanceMetrics.firstInputDelay = entry.processingStart - entry.startTime;
            break;
          case 'layout-shift':
            if (!(entry as any).hadRecentInput) {
              performanceMetrics.cumulativeLayoutShift = 
                (performanceMetrics.cumulativeLayoutShift || 0) + (entry as any).value;
            }
            break;
        }
      }
    });

    // Observe different entry types
    try {
      observer.observe({ entryTypes: ['paint', 'largest-contentful-paint', 'first-input', 'layout-shift'] });
    } catch (error) {
      console.warn('Performance monitoring not fully supported:', error);
    }

    // Calculate Time to Interactive (simplified)
    const calculateTTI = () => {
      const navigationStart = performance.timing.navigationStart;
      const domContentLoaded = performance.timing.domContentLoadedEventEnd - navigationStart;
      performanceMetrics.timeToInteractive = domContentLoaded;
    };

    // Wait for page to be fully loaded
    if (document.readyState === 'complete') {
      calculateTTI();
      setMetrics(performanceMetrics as PerformanceMetrics);
    } else {
      window.addEventListener('load', () => {
        calculateTTI();
        setMetrics(performanceMetrics as PerformanceMetrics);
      });
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  const getPerformanceScore = (metrics: PerformanceMetrics): number => {
    let score = 100;

    // FCP scoring (0-2.5s is good)
    if (metrics.firstContentfulPaint > 2500) score -= 20;
    else if (metrics.firstContentfulPaint > 1500) score -= 10;

    // LCP scoring (0-2.5s is good)
    if (metrics.largestContentfulPaint > 4000) score -= 25;
    else if (metrics.largestContentfulPaint > 2500) score -= 15;

    // FID scoring (0-100ms is good)
    if (metrics.firstInputDelay > 300) score -= 25;
    else if (metrics.firstInputDelay > 100) score -= 15;

    // CLS scoring (0-0.1 is good)
    if (metrics.cumulativeLayoutShift > 0.25) score -= 20;
    else if (metrics.cumulativeLayoutShift > 0.1) score -= 10;

    return Math.max(0, score);
  };

  const logPerformanceMetrics = () => {
    if (metrics) {
      const score = getPerformanceScore(metrics);
      console.group('🚀 Performance Metrics');
      console.log('Overall Score:', score);
      console.log('Load Time:', `${metrics.loadTime}ms`);
      console.log('First Contentful Paint:', `${metrics.firstContentfulPaint}ms`);
      console.log('Largest Contentful Paint:', `${metrics.largestContentfulPaint}ms`);
      console.log('First Input Delay:', `${metrics.firstInputDelay}ms`);
      console.log('Cumulative Layout Shift:', metrics.cumulativeLayoutShift);
      console.log('Time to Interactive:', `${metrics.timeToInteractive}ms`);
      console.groupEnd();
    }
  };

  return {
    metrics,
    isSupported,
    getPerformanceScore: metrics ? () => getPerformanceScore(metrics) : null,
    logPerformanceMetrics
  };
};

// Hook for monitoring component render performance
export const useRenderPerformance = (componentName: string) => {
  useEffect(() => {
    const startTime = performance.now();
    
    return () => {
      const endTime = performance.now();
      const renderTime = endTime - startTime;
      
      if (renderTime > 16) { // More than one frame (60fps)
        console.warn(`🐌 Slow render detected in ${componentName}: ${renderTime.toFixed(2)}ms`);
      }
    };
  }, [componentName]);
};

// Hook for monitoring API call performance
export const useAPIPerformance = () => {
  const trackAPICall = (url: string, startTime: number) => {
    const endTime = performance.now();
    const duration = endTime - startTime;
    
    if (duration > 3000) { // More than 3 seconds
      console.warn(`🐌 Slow API call detected: ${url} took ${duration.toFixed(2)}ms`);
    }
    
    return duration;
  };

  return { trackAPICall };
};

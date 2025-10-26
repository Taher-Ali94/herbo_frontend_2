import { useEffect, useState } from 'react';

interface AnalyticsEvent {
  event: string;
  properties?: Record<string, any>;
  timestamp: number;
}

interface UserAnalytics {
  userId?: string;
  sessionId: string;
  pageViews: number;
  events: AnalyticsEvent[];
  startTime: number;
}

export const useAnalytics = () => {
  const [analytics, setAnalytics] = useState<UserAnalytics>({
    sessionId: generateSessionId(),
    pageViews: 0,
    events: [],
    startTime: Date.now()
  });

  // Generate unique session ID
  function generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Track page view
  const trackPageView = (page: string, properties?: Record<string, any>) => {
    const event: AnalyticsEvent = {
      event: 'page_view',
      properties: {
        page,
        url: window.location.href,
        referrer: document.referrer,
        ...properties
      },
      timestamp: Date.now()
    };

    setAnalytics(prev => ({
      ...prev,
      pageViews: prev.pageViews + 1,
      events: [...prev.events, event]
    }));

    // Send to analytics service (if configured)
    if (process.env.NODE_ENV === 'production') {
      // Example: Send to Google Analytics, Mixpanel, etc.
      // gtag('event', 'page_view', { page_title: page, page_location: window.location.href });
    }
  };

  // Track custom events
  const trackEvent = (eventName: string, properties?: Record<string, any>) => {
    const event: AnalyticsEvent = {
      event: eventName,
      properties: {
        ...properties,
        timestamp: Date.now()
      },
      timestamp: Date.now()
    };

    setAnalytics(prev => ({
      ...prev,
      events: [...prev.events, event]
    }));

    // Send to analytics service
    if (process.env.NODE_ENV === 'production') {
      // gtag('event', eventName, properties);
    }
  };

  // Track e-commerce events
  const trackPurchase = (transactionId: string, value: number, currency: string = 'INR', items: any[]) => {
    trackEvent('purchase', {
      transaction_id: transactionId,
      value,
      currency,
      items
    });
  };

  const trackAddToCart = (itemId: string, itemName: string, category: string, price: number) => {
    trackEvent('add_to_cart', {
      item_id: itemId,
      item_name: itemName,
      item_category: category,
      price,
      currency: 'INR'
    });
  };

  const trackRemoveFromCart = (itemId: string, itemName: string, category: string, price: number) => {
    trackEvent('remove_from_cart', {
      item_id: itemId,
      item_name: itemName,
      item_category: category,
      price,
      currency: 'INR'
    });
  };

  const trackSearch = (searchTerm: string, resultsCount: number) => {
    trackEvent('search', {
      search_term: searchTerm,
      results_count: resultsCount
    });
  };

  const trackUserEngagement = (action: string, element: string, value?: any) => {
    trackEvent('user_engagement', {
      action,
      element,
      value
    });
  };

  // Track errors
  const trackError = (error: Error, context?: string) => {
    trackEvent('error', {
      error_message: error.message,
      error_stack: error.stack,
      context,
      url: window.location.href,
      user_agent: navigator.userAgent
    });
  };

  // Track performance metrics
  const trackPerformance = (metricName: string, value: number, unit: string = 'ms') => {
    trackEvent('performance_metric', {
      metric_name: metricName,
      value,
      unit
    });
  };

  // Get analytics summary
  const getAnalyticsSummary = () => {
    const sessionDuration = Date.now() - analytics.startTime;
    const eventsByType = analytics.events.reduce((acc, event) => {
      acc[event.event] = (acc[event.event] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      sessionId: analytics.sessionId,
      sessionDuration: Math.round(sessionDuration / 1000), // in seconds
      pageViews: analytics.pageViews,
      totalEvents: analytics.events.length,
      eventsByType,
      userId: analytics.userId
    };
  };

  // Set user ID
  const setUserId = (userId: string) => {
    setAnalytics(prev => ({ ...prev, userId }));
  };

  // Export analytics data
  const exportAnalytics = () => {
    const data = {
      ...analytics,
      summary: getAnalyticsSummary(),
      exportedAt: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics_${analytics.sessionId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Initialize analytics on mount
  useEffect(() => {
    trackPageView(window.location.pathname);
    
    // Track session start
    trackEvent('session_start', {
      user_agent: navigator.userAgent,
      screen_resolution: `${screen.width}x${screen.height}`,
      viewport_size: `${window.innerWidth}x${window.innerHeight}`,
      language: navigator.language,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
    });

    // Track page visibility changes
    const handleVisibilityChange = () => {
      trackEvent('page_visibility_change', {
        hidden: document.hidden,
        visibility_state: document.visibilityState
      });
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Track beforeunload
    const handleBeforeUnload = () => {
      trackEvent('session_end', {
        session_duration: Date.now() - analytics.startTime
      });
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  return {
    analytics,
    trackPageView,
    trackEvent,
    trackPurchase,
    trackAddToCart,
    trackRemoveFromCart,
    trackSearch,
    trackUserEngagement,
    trackError,
    trackPerformance,
    getAnalyticsSummary,
    setUserId,
    exportAnalytics
  };
};

// Hook for tracking component interactions
export const useComponentAnalytics = (componentName: string) => {
  const { trackUserEngagement } = useAnalytics();

  const trackInteraction = (action: string, element?: string, value?: any) => {
    trackUserEngagement(action, `${componentName}.${element || 'unknown'}`, value);
  };

  return { trackInteraction };
};

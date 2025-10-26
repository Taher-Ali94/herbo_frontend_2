// Production configuration for Herbomark
export const productionConfig = {
  api: {
    baseURL: 'https://api.herbomark.com/api',
    timeout: 10000,
    retryAttempts: 3,
    retryDelay: 1000
  },
  analytics: {
    enabled: true,
    googleAnalytics: {
      trackingId: process.env.VITE_GA_TRACKING_ID || '',
      enabled: !!process.env.VITE_GA_TRACKING_ID
    },
    mixpanel: {
      token: process.env.VITE_MIXPANEL_TOKEN || '',
      enabled: !!process.env.VITE_MIXPANEL_TOKEN
    }
  },
  pwa: {
    enabled: true,
    offlineMode: true,
    cacheStrategy: 'networkFirst'
  },
  performance: {
    monitoring: true,
    reporting: true,
    thresholds: {
      fcp: 1500, // First Contentful Paint
      lcp: 2500, // Largest Contentful Paint
      fid: 100,  // First Input Delay
      cls: 0.1   // Cumulative Layout Shift
    }
  },
  features: {
    darkMode: true,
    multiLanguage: true,
    pushNotifications: true,
    offlineSupport: true,
    analytics: process.env.VITE_ENABLE_ANALYTICS === 'true',
    pwa: process.env.VITE_ENABLE_PWA === 'true',
    performanceMonitoring: process.env.VITE_ENABLE_PERFORMANCE_MONITORING === 'true'
  },
  cdn: {
    baseURL: process.env.VITE_CDN_URL || 'https://cdn.herbomark.com',
    assetsURL: process.env.VITE_ASSETS_URL || 'https://assets.herbomark.com'
  },
  security: {
    csp: {
      enabled: true,
      directives: {
        'default-src': ["'self'"],
        'script-src': ["'self'", "'unsafe-inline'", "https://www.google-analytics.com"],
        'style-src': ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        'font-src': ["'self'", "https://fonts.gstatic.com"],
        'img-src': ["'self'", "data:", "https:", "blob:"],
        'connect-src': ["'self'", "https://api.herbomark.com", "https://www.google-analytics.com"]
      }
    }
  }
};

export default productionConfig;

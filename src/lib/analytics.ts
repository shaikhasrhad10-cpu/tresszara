type AnalyticsWindow = Window & {
  dataLayer?: Array<Record<string, unknown>>;
  gtag?: (...args: unknown[]) => void;
  umami?: { track: (event: string, data?: Record<string, unknown>) => void };
};

export function trackStoreEvent(event: string, data: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return;
  const analyticsWindow = window as AnalyticsWindow;
  try {
    analyticsWindow.umami?.track(event, data);
    analyticsWindow.gtag?.('event', event, data);
    analyticsWindow.dataLayer?.push({ event, ...data });
  } catch {
    // Analytics should never block shopping interactions.
  }
}

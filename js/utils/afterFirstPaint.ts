/**
 * Resolves once the browser has shown the first contentful paint.
 *
 * Why: lazy chunks (App, OverlayManager, views.css, AchievementUI; about
 * 390 KiB) were requested ~88 ms after navigation, before the first paint at
 * ~135 ms. On a slow connection they share bandwidth with the CSS and the
 * font the first paint needs, and Lighthouse's simulation (12.x, as in CI)
 * counts every request that starts before the first paint into FCP and LCP:
 * 0.75 instead of the 0.90 budget, LCP 4.9 s.
 *
 * requestAnimationFrame is not enough: it fires when the frame is produced
 * (~81 ms), the paint is presented later (~135 ms). The `paint` performance
 * entry for first-contentful-paint arrives after the presentation. Where it
 * is not available, or in a background tab that never paints, the timeout
 * bounds the wait so the app always starts.
 */
export function afterFirstPaint(maxWaitMs = 1000): Promise<void> {
  return new Promise(resolve => {
    const painted =
      typeof performance !== 'undefined' &&
      typeof performance.getEntriesByName === 'function' &&
      performance.getEntriesByName('first-contentful-paint').length > 0;
    if (painted) {
      resolve();
      return;
    }

    const supportsPaint =
      typeof PerformanceObserver !== 'undefined' &&
      (PerformanceObserver.supportedEntryTypes ?? []).includes('paint');
    let done = false;
    const finish = (): void => {
      if (done) return;
      done = true;
      clearTimeout(fallback);
      observer?.disconnect();
      resolve();
    };
    const observer = supportsPaint
      ? new PerformanceObserver(list => {
          if (list.getEntries().some(e => e.name === 'first-contentful-paint')) finish();
        })
      : undefined;
    const fallback = setTimeout(finish, maxWaitMs);

    if (observer) {
      observer.observe({ type: 'paint', buffered: true });
    } else if (typeof requestAnimationFrame === 'function') {
      // No paint timing (older engines, jsdom): one frame is the best signal.
      requestAnimationFrame(() => setTimeout(finish, 0));
    } else {
      finish();
    }
  });
}

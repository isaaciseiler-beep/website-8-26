import { type ComponentType, lazy } from 'react';

declare global { interface Window { /** Reloads the page, at most once a minute (index.html). False when it won't. */ reloadOnce?: () => boolean } }

/** Part of the site that loads when it is needed. An update replaces the files an open tab knows about, and a request can simply be dropped,
    so it asks again, and then reloads the page for the current files. The error page is only for when that didn't help either. */
export const lazyPart = <P,>(load: () => Promise<{ default: ComponentType<P> }>) => lazy(async () => {
  try { return await load(); } catch { await new Promise(resolve => window.setTimeout(resolve, 350)); }
  try { return await load(); } catch (error) {
    // The page is on its way out, so it keeps waiting instead of showing an error first.
    if (window.reloadOnce?.()) return new Promise<never>(() => undefined);
    throw error;
  }
});

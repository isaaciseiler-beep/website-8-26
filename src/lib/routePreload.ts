/** Warm code on navigation intent, without mounting a destination or changing history. */
const loaders: Record<string, () => Promise<unknown>> = {
  '/about': () => import('@/pages/AboutPage'),
  '/experience/arcade': () => import('@/pages/ExperienceGamePage'),
  '/fulbrightmap': () => import('@/pages/FulbrightMapPage'),
  '/strike-tracker': () => import('@/pages/StrikeTrackerPage'),
  '/404': () => import('@/pages/NotFound'),
  '/work': () => import('@/pages/WorkPage'),
  '/writing': () => import('@/pages/WritingPage'),
  '/admin': () => import('@/pages/AdminPage'),
  '/site-card': () => import('@/pages/SiteCardPage'),
  '/privacy': () => import('@/pages/PrivacyPage'),
  '/terms': () => import('@/pages/TermsPage'),
  '/writing/:slug': () => import('@/pages/PostPage'),
  '/photos': () => import('@/pages/PhotosPage'),
  '/projects/artificial-intelligence-in-state-government-index': () => import('@/pages/AIStateGovernmentIndexPage'),
};
const pending = new Map<string, Promise<unknown>>();
export function warmRoute(path: string) {
  const pathname = path.split(/[?#]/)[0];
  // A file isn't a page, so there is no code to fetch.
  if (/\.\w+$/.test(pathname)) return Promise.resolve();
  const eager = ['/', '/agents', '/about', '/classic', '/projects/adaptive-portfolio', '/photos/map', '/photos/locations', '/projects', '/credentials', '/experience', '/latest'].includes(pathname) || pathname.startsWith('/latest/');
  const key = loaders[pathname] ? pathname : eager ? '' : pathname.startsWith('/writing/') ? '/writing/:slug' : pathname.startsWith('/projects/') ? '/projects/:id' : '/404';
  if (!key) return Promise.resolve();
  if (pending.has(key)) return pending.get(key)!;
  const load = loaders[key] ?? (() => import('@/pages/ProjectDetailPage'));
  const request = load().catch(() => { pending.delete(key); });
  pending.set(key, request);
  return request;
}

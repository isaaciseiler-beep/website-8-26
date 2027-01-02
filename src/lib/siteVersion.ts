/** Which files the newest version starts from. The build writes them to /version.json (generate-project-preview-pages). */
export interface SiteVersion { script: string; style: string }

const CHECK_EVERY_MS = 4 * 60_000;
const TAKEN = 'version-taken';
let newer: string | null = null;
let checked = 0;

/** This page is current if it was made from the same files. */
const isHere = ({ script, style }: SiteVersion) => Boolean(document.querySelector(`script[src="${script}"]`) && document.querySelector(`link[href="${style}"]`));

export async function checkVersion(now = Date.now()) {
  if (newer || document.visibilityState === 'hidden' || now - checked < CHECK_EVERY_MS) return;
  checked = now;
  try {
    const response = await fetch('/version.json', { cache: 'no-store' });
    if (!response.ok) return;
    const latest = await response.json() as SiteVersion;
    if (latest.script && latest.style && !isHere(latest)) newer = latest.script + latest.style;
  } catch { /* Offline, or no such file. The next check asks again. */ }
}

/** An open tab quietly learns of a new version when it is returned to, and every few minutes while it is being looked at. */
export function watchVersion() {
  checked = Date.now();
  const check = () => void checkVersion();
  const timer = window.setInterval(check, CHECK_EVERY_MS);
  window.addEventListener('focus', check);
  document.addEventListener('visibilitychange', check);
  return () => { window.clearInterval(timer); window.removeEventListener('focus', check); document.removeEventListener('visibilitychange', check); };
}

/** True once for each new version, so a stale copy of the page can never set off a loop. */
export function takeVersion() {
  if (!newer || !navigator.onLine) return false;
  try {
    if (sessionStorage.getItem(TAKEN) === newer) return false;
    sessionStorage.setItem(TAKEN, newer);
    return true;
  } catch { return false; }
}

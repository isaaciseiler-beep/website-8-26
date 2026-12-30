import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const here = { script: '/assets/index-a.js', style: '/assets/index-a.css' };
const answer = (body: unknown, ok = true) => vi.stubGlobal('fetch', vi.fn(async () => ({ ok, json: async () => body })));
const fresh = async () => { vi.resetModules(); return import('@/lib/siteVersion'); };
beforeEach(() => {
  sessionStorage.clear();
  document.head.innerHTML = `<script type="text/plain" src="${here.script}"></script><link href="${here.style}">`;
});
afterEach(() => { vi.unstubAllGlobals(); document.head.innerHTML = ''; });

it('stays as it is on the current version, offline, or without an answer', async () => {
  for (const [body, ok] of [[here, true], [{}, true], [{ ...here, script: '/assets/index-b.js' }, false]] as const) {
    answer(body, ok);
    const { checkVersion, takeVersion } = await fresh();
    await checkVersion();
    expect(takeVersion()).toBe(false);
  }
});

it('takes a new version once, even when only the styles changed or the page comes back stale', async () => {
  answer({ ...here, style: '/assets/index-b.css' });
  const first = await fresh();
  await first.checkVersion();
  expect(first.takeVersion()).toBe(true);
  const reloaded = await fresh();
  await reloaded.checkVersion();
  expect(reloaded.takeVersion()).toBe(false);
});

it('asks at most every few minutes', async () => {
  answer(here);
  const { checkVersion } = await fresh();
  const start = Date.now();
  await checkVersion(start);
  await checkVersion(start + 60_000);
  expect(fetch).toHaveBeenCalledTimes(1);
  await checkVersion(start + 5 * 60_000);
  expect(fetch).toHaveBeenCalledTimes(2);
});

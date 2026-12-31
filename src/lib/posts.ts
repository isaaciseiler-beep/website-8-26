import { useEffect, useSyncExternalStore } from "react";
import type { Post, PostCard } from "../../server/substack";

/** undefined until Substack has answered, null if it couldn't. */
type Answer<T> = T | null | undefined;
let list: Answer<PostCard[]>;
let asking: Promise<void> | null = null;
const posts = new Map<string, Answer<Post>>();
const loading = new Set<string>();
const listeners = new Set<() => void>();
const subscribe = (notify: () => void) => { listeners.add(notify); return () => { listeners.delete(notify); }; };
const tell = () => listeners.forEach(notify => notify());

export function loadPosts() {
  if (list) return Promise.resolve();
  return asking ??= fetch("/api/writing").then(response => response.ok ? response.json() : null, () => null).catch(() => null)
    .then((answer: { posts?: PostCard[] } | null) => { list = Array.isArray(answer?.posts) ? answer.posts : null; asking = null; tell(); });
}

/** Asks once a visit. The menu only listens, so it never makes a request of its own. */
export function usePosts(ask = false) {
  useEffect(() => { if (ask) void loadPosts(); }, [ask]);
  return useSyncExternalStore(subscribe, () => list, () => undefined);
}

export function loadPost(slug: string) {
  if (posts.get(slug) || loading.has(slug)) return;
  loading.add(slug);
  void fetch(`/api/writing?post=${encodeURIComponent(slug)}`).then(response => response.ok ? response.json() : null).catch(() => null)
    .then((answer: { post?: Post } | null) => { posts.set(slug, answer?.post ?? null); loading.delete(slug); tell(); });
}

export function usePost(slug: string) {
  useEffect(() => loadPost(slug), [slug]);
  return useSyncExternalStore(subscribe, () => posts.get(slug), () => undefined);
}

const STORED = /https(?::\/\/|%3A%2F%2F)substack-(?:post-media|video)\.s3\.amazonaws\.com(?:\/|%2F)[^\s"?]+$/i;
/** Where the picture itself is kept, however Substack wrapped its address. */
export const pictureKept = (src: string) => { const found = STORED.exec(src)?.[0]; try { return found ? decodeURIComponent(found) : src; } catch { return src; } };
/** Substack keeps photos as they left the camera, and its image server makes copies at any width. */
export const pictureAt = (src: string) => {
  const kept = pictureKept(src);
  if (!STORED.test(kept)) return { src };
  const at = (width: number) => `https://substackcdn.com/image/fetch/w_${width},c_limit,f_auto,q_auto:good/${encodeURIComponent(kept)}`;
  return { src: at(1456), srcSet: [640, 1080, 1456, 2200].map(width => `${at(width)} ${width}w`).join(", "), sizes: "(max-width: 767px) 100vw, 65vw" };
};

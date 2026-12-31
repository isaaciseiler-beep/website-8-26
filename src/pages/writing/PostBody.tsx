import { createElement, Fragment, useMemo, type ReactNode } from "react";
import { pictureAt, pictureKept } from "@/lib/posts";

/** Kept as they are, without any of their attributes. Anything else gives up its tag and keeps its words. */
const PLAIN = new Set(["p", "h3", "h4", "h5", "h6", "ul", "ol", "li", "blockquote", "em", "strong", "s", "del", "sup", "sub", "code", "pre", "hr", "br"]);
const RENAMED: Record<string, string> = { b: "strong", i: "em", h1: "h2", h2: "h2" };
/** Substack's own buttons and sign-up boxes, and anything that could run. */
const DROPPED = "script, style, svg, form, input, button, noscript, object, embed, .button-wrapper, .subscription-widget-wrap, .subscription-widget-wrap-editor, .image-link-expand, .captioned-button-wrap";

const safe = (address: string | null) => {
  try { const url = new URL(address ?? ""); return /^(https?|mailto):$/.test(url.protocol) ? url.href : null; } catch { return null; }
};
const youTube = (address: string | null) => /^https:\/\/www\.youtube(?:-nocookie)?\.com\/embed\/([\w-]{6,20})/.exec(address ?? "")?.[1];

function draw(node: Node, key: number): ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent;
  if (!(node instanceof Element)) return null;
  const name = node.tagName.toLowerCase();
  const inside = () => [...node.childNodes].map(draw);
  if (name === "img") {
    const src = safe(node.getAttribute("src"));
    // The place is held before the picture arrives, so the words below it never jump.
    const [width, height] = ["width", "height"].map(side => Number(node.getAttribute(side)) || undefined);
    return src && <span key={key} className="post-picture loading-frame"><img {...pictureAt(src)} alt={node.getAttribute("alt") ?? ""} width={width} height={height} loading="lazy" decoding="async" /></span>;
  }
  if (name === "figure") {
    const caption = node.querySelector("figcaption");
    const pictures = [...node.querySelectorAll("img")];
    if (!pictures.length) return <Fragment key={key}>{inside()}</Fragment>;
    return <figure key={key}><div className="post-pictures" data-count={Math.min(pictures.length, 3)}>{pictures.map(draw)}</div>{caption?.textContent?.trim() && <figcaption>{[...caption.childNodes].map(draw)}</figcaption>}</figure>;
  }
  if (name === "iframe") {
    const video = youTube(node.getAttribute("src"));
    return video && <iframe key={key} className="post-video" src={`https://www.youtube-nocookie.com/embed/${video}`} title="Video" loading="lazy" allowFullScreen />;
  }
  if (name === "a") {
    const note = /#(footnote-(?:anchor-)?[\w-]+)$/.exec(node.getAttribute("href") ?? "")?.[1];
    const id = /^footnote-[\w-]+$/.test(node.id) ? node.id : undefined;
    if (note) return <a key={key} id={id} href={`#${note}`} className={note.startsWith("footnote-anchor") ? undefined : "post-note-mark"}>{inside()}</a>;
    const href = safe(node.getAttribute("href"));
    return href ? <a key={key} href={href} target="_blank" rel="noopener noreferrer">{inside()}</a> : <Fragment key={key}>{inside()}</Fragment>;
  }
  if (name === "p" && !node.textContent?.trim() && !node.querySelector("img, iframe")) return null;
  const tag = RENAMED[name] ?? (PLAIN.has(name) ? name : null);
  if (tag === "hr" || tag === "br") return createElement(tag, { key });
  return tag ? createElement(tag, { key }, ...inside()) : <Fragment key={key}>{inside()}</Fragment>;
}

/** A post's words, drawn from Substack's HTML into the site's own elements. None of that HTML is ever put on the page. */
export default function PostBody({ html, lead }: { html: string; lead?: string }) {
  const body = useMemo(() => {
    const { body } = new DOMParser().parseFromString(html, "text/html");
    body.querySelectorAll(DROPPED).forEach(element => element.remove());
    // The cover already opens the page, so it isn't shown twice.
    const first = body.querySelector("img");
    if (lead && first && pictureKept(first.src) === pictureKept(lead)) (first.closest("figure") ?? first).remove();
    return [...body.childNodes].map(draw);
  }, [html, lead]);
  return <div className="post-body">{body}</div>;
}

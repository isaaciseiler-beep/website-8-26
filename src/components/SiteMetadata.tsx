import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { metadataForPath } from "@/lib/seo";

// Keep client-side navigation consistent with the prebuilt entry documents.
export default function SiteMetadata() {
  const { pathname } = useLocation();
  useEffect(() => {
    const metadata = metadataForPath(pathname);
    // The built page already describes itself, in more detail than this. Leave it for crawlers that run the app.
    if (document.head.querySelector("script[data-site-structured-data]") && document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href === metadata.canonical) return;
    document.title = metadata.title;
    const meta = (attribute: "name" | "property" | "itemprop", key: string, content: string) => {
      let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        document.head.append(element);
      }
      element.content = content;
    };
    const link = (selector: string, rel: string, href: string, type?: string) => {
      let element = document.head.querySelector<HTMLLinkElement>(selector);
      if (!element) {
        element = document.createElement("link");
        element.rel = rel;
        document.head.append(element);
      }
      if (type) element.type = type;
      element.href = href;
    };
    meta("name", "description", metadata.description);
    for (const bot of ["robots", "googlebot", "bingbot"]) meta("name", bot, metadata.robots);
    for (const [key, value] of Object.entries({ "og:title": metadata.shareTitle, "og:description": metadata.description, "og:url": metadata.canonical, "og:type": "website", "og:image": metadata.card.url, "og:image:url": metadata.card.url, "og:image:secure_url": metadata.card.url, "og:image:alt": metadata.card.alt })) meta("property", key, value);
    for (const [key, value] of Object.entries({ "twitter:title": metadata.shareTitle, "twitter:description": metadata.description, "twitter:image": metadata.card.url, "twitter:image:alt": metadata.card.alt })) meta("name", key, value);
    for (const [key, value] of Object.entries({ name: metadata.title, description: metadata.description, image: metadata.card.url })) meta("itemprop", key, value);
    // Image dimensions vary by project; don't carry a previous route's dimensions.
    for (const key of ["og:image:width", "og:image:height", "og:image:type"]) document.head.querySelector(`meta[property="${key}"]`)?.remove();
    link('link[rel="canonical"]', "canonical", metadata.canonical);
    link('link[rel="image_src"]', "image_src", metadata.card.url);
    link('link[rel="alternate"][type="text/markdown"]:not([title])', "alternate", `${metadata.canonical.endsWith("/") ? `${metadata.canonical}index` : metadata.canonical}.md`, "text/markdown");
    for (const script of document.head.querySelectorAll('script[type="application/ld+json"]')) script.remove();
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.dataset.siteStructuredData = "";
    script.textContent = JSON.stringify(metadata.structuredData).replaceAll("<", "\\u003c");
    document.head.append(script);
  }, [pathname]);
  return null;
}

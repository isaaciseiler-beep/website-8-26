import { createRoot } from "react-dom/client";
import { inject } from "@vercel/analytics";
import App from "./App.tsx";
import { installQuietLinks } from "./lib/quietLinks";
import { loadPosts } from "./lib/posts";
import "./index.css";
import "./components/picture-loading.css";

// Page views without cookies, for everyone. Only the page's own address goes, never what follows it.
if (import.meta.env.PROD && !["localhost", "127.0.0.1"].includes(location.hostname)) inject({ mode: "production", beforeSend: event => ({ ...event, url: event.url.split(/[?#]/)[0] }) });

installQuietLinks();
// Whether the menu has Writing in it depends on there being a post. It can wait for the page.
window.addEventListener("load", () => window.setTimeout(() => void loadPosts(), 1000), { once: true });
createRoot(document.getElementById("root")!).render(<App />);

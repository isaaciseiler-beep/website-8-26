import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { installQuietLinks } from "./lib/quietLinks";
import { loadPosts } from "./lib/posts";
import "@fontsource/jetbrains-mono/latin-300.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-500.css";
import "./index.css";
import "./components/picture-loading.css";

installQuietLinks();
// Whether the menu has Writing in it depends on there being a post. It can wait for the page.
window.addEventListener("load", () => window.setTimeout(() => void loadPosts(), 1000), { once: true });
createRoot(document.getElementById("root")!).render(<App />);

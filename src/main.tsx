import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { installQuietLinks } from "./lib/quietLinks";
import "./index.css";
import "./components/picture-loading.css";

installQuietLinks();
createRoot(document.getElementById("root")!).render(<App />);

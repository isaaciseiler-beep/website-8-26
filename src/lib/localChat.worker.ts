import { WebWorkerMLCEngineHandler } from "@mlc-ai/web-llm";

/** The model runs here, off the page, so scrolling stays smooth while it thinks. */
const handler = new WebWorkerMLCEngineHandler();
self.onmessage = (message: MessageEvent) => handler.onmessage(message);

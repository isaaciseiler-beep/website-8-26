import { WebWorkerMLCEngineHandler } from "@mlc-ai/web-llm";
import { countedAdd } from "@/lib/localProgress";

/** WebLLM saves every file with `cache.add`, which says nothing until it is done. This changes it in here only. */
if (typeof Cache !== "undefined") Cache.prototype.add = countedAdd(message => self.postMessage(message));

/** The model runs here, off the page, so scrolling stays smooth while it thinks. */
const handler = new WebWorkerMLCEngineHandler();
self.onmessage = (message: MessageEvent) => handler.onmessage(message);

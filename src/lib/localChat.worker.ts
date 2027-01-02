import { WebWorkerMLCEngineHandler } from "@mlc-ai/web-llm";
import { countedAdd } from "@/lib/localProgress";
import { sealOnQuestion } from "@/lib/localSeal";

/** WebLLM saves every file with `cache.add`, which says nothing until it is done. This changes it in here only. */
if (typeof Cache !== "undefined") Cache.prototype.add = countedAdd(message => self.postMessage(message));

/** The model runs here, off the page, so scrolling stays smooth while it thinks. */
const handler = new WebWorkerMLCEngineHandler();
const sealed = sealOnQuestion(self as unknown as Record<string, unknown>);
self.onmessage = (message: MessageEvent) => {
  // By the first question the model is all here. From then on this worker has no way to reach the internet.
  sealed(message.data);
  handler.onmessage(message);
};

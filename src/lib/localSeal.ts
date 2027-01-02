/** Every way a worker can reach the internet. */
const WAYS = ["fetch", "XMLHttpRequest", "WebSocket", "WebSocketStream", "WebTransport", "EventSource", "importScripts", "Worker"];

const shut = () => { throw new Error("The local model can't use the internet"); };
const close = (owner: Record<string, unknown>, name: string) => {
  if (name in owner) Object.defineProperty(owner, name, { value: shut, writable: false, configurable: false });
};

/** Takes the internet away from the worker the model runs in, for good. The files it saved can still be read. */
export const seal = (scope: Record<string, unknown>) => {
  for (const name of WAYS) close(scope, name);
  const cache = (scope.Cache as { prototype?: Record<string, unknown> } | undefined)?.prototype;
  if (cache) for (const name of ["add", "addAll"]) close(cache, name);
};

/** Seals the worker before it reads its first question. Loading a model needs the internet, and answering never does. */
export const sealOnQuestion = (scope: Record<string, unknown>) => {
  let done = false;
  return (message: unknown) => {
    if (done || !/^(?:chatCompletion|completion|embedding|forwardTokens)/.test(String((message as { kind?: unknown } | null)?.kind))) return;
    done = true;
    seal(scope);
  };
};

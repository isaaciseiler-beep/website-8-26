/** How far the move has come. WebLLM counts a file only once all of it is here, which on a slow connection leaves the dot still for minutes.
 * So the worker also says how much of the unfinished files has arrived. */
export interface Arriving { kind: "arriving"; /** Bytes here that WebLLM hasn't counted, and never will count twice. */ bytes: number }

const EVERY = 250;
/** WebLLM counts these itself once they are whole. The rest, such as the tokenizer, it never does. */
const isWeights = (url: string) => /\.bin(?:$|\?)/.test(url);

/** Does what `cache.add` does, and says how much has arrived along the way. */
export const countedAdd = (tell: (message: Arriving) => void, load: typeof fetch = fetch) => {
  const open = new Map<string, number>();
  let whole = 0, told = 0;
  const say = () => { told = Date.now(); tell({ kind: "arriving", bytes: [...open.values()].reduce((all, one) => all + one, whole) }); };
  return async function add(this: Pick<Cache, "put">, request: RequestInfo | URL) {
    const url = request instanceof Request ? request.url : String(request);
    const response = await load(request);
    if (!response.ok) throw new TypeError(`Could not fetch a model file: ${response.status}`);
    if (!response.body) { await this.put(request, response); return; }
    let size = 0;
    const counted = response.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        size += chunk.byteLength;
        open.set(url, size);
        if (Date.now() - told >= EVERY) say();
        controller.enqueue(chunk);
      },
    }));
    try {
      await this.put(request, new Response(counted, { status: response.status, headers: response.headers }));
      if (!isWeights(url)) whole += size;
    } finally {
      // Said before WebLLM hears that the file is whole, so nothing is ever counted twice.
      open.delete(url);
      say();
    }
  };
};

/** Downloading takes nearly all the time, and getting the model going takes the rest. */
const DOWNLOAD = .9;

/** Puts both counts together. It only ever goes forward. */
export const makeProgress = (total: number, onProgress: (done: number) => void) => {
  let counted = 0, arriving = 0, best = 0, loading = false;
  const move = (to: number) => { if (to > best) onProgress(best = Math.min(1, to)); };
  const download = () => move(DOWNLOAD * Math.min(1, counted + arriving / total));
  return {
    arrived: (bytes: number) => { arriving = bytes; if (!loading) download(); },
    /** WebLLM fills up once for the download, then starts over to load what came. */
    reported: (progress: number) => {
      if (progress < counted) loading = true;
      counted = progress;
      if (loading) move(DOWNLOAD + (1 - DOWNLOAD) * progress); else download();
    },
  };
};

// These belong to one anonymous render. They are never carried to another
// request or populated by a client header or cookie.
const reads = Symbol.for('mayami.current-catalog-reads');
type SavedRead = { url: string; body: string; take: () => Response };
type ReadBindings = { [reads]?: SavedRead[] };

export function withCatalogReads<T extends object>(bindings: T, entries: SavedRead[]) {
  return entries.length ? { ...bindings, [reads]: entries } : bindings;
}

/** When a live row changes, render the new content with the response just
 * received. Only the exact two reads of the anonymous catalog client qualify. */
export function reuseCatalogReads(bindings: object, send: typeof fetch = fetch): typeof fetch {
  const pending = (bindings as ReadBindings)[reads];
  if (!pending?.length) return send;
  return async (input, options) => {
    if ((typeof input === 'string' || input instanceof URL) &&
        options?.method?.toUpperCase() === 'POST' && typeof options.body === 'string') {
      const match = pending.findIndex(entry => entry.url === String(input) && entry.body === options.body);
      if (match !== -1) {
        options.signal?.throwIfAborted();
        return pending.splice(match, 1)[0]!.take();
      }
    }
    return send(input, options);
  };
}

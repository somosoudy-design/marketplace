/**
 * One pool per browser tab. When a query is no longer observed a queued read
 * should be removed, not held until a new seller signs in.
 */
export function readPool(capacity: number) {
  if (!Number.isSafeInteger(capacity) || capacity < 1) throw new Error('Límite de lecturas inválido.');
  const waiting = new Set<() => void>();
  let running = 0;
  function next() {
    if (running < capacity) waiting.values().next().value?.();
  }
  return function limited<T>(signal: AbortSignal, task: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const abort = () => {
        waiting.delete(begin);
        reject(signal.reason ?? new Error('Consulta interrumpida.'));
      };
      const begin = () => {
        waiting.delete(begin);
        signal.removeEventListener('abort', abort);
        running++;
        Promise.resolve()
          .then(() => {
            signal.throwIfAborted();
            return task();
          })
          .then((value) => {
            signal.throwIfAborted();
            return value;
          })
          .then(resolve, reject)
          .finally(() => {
            running--;
            next();
          });
      };
      if (signal.aborted) return abort();
      signal.addEventListener('abort', abort, { once: true });
      waiting.add(begin);
      next();
    });
  };
}

/** Keep lists of UUIDs small enough for a normal URL. A row outside the
 * requested group, a duplicate or a truncated required group is not usable. */
export async function readIdGroups<T extends { id: string }>(
  ids: readonly string[],
  signal: AbortSignal,
  read: (part: string[]) => Promise<T[]>,
  mode: 'visible' | 'exact' | 'all-or-empty' = 'visible',
): Promise<T[]> {
  const unique = [...new Set(ids)];
  const rows: T[] = [];
  const inconsistent = () => new Error('La lista cambió durante la consulta. Actualízala para continuar.');
  for (let start = 0; start < unique.length; start += 40) {
    signal.throwIfAborted();
    const part = unique.slice(start, start + 40),
      expected = new Set(part);
    const current = await read(part);
    signal.throwIfAborted();
    if (!Array.isArray(current)) throw inconsistent();
    for (const row of current) {
      if (!row?.id || !expected.delete(row.id)) throw inconsistent();
      rows.push(row);
    }
    if (mode === 'exact' && expected.size) throw inconsistent();
    if (mode === 'all-or-empty' && rows.length && rows.length !== start + part.length) throw inconsistent();
  }
  return rows;
}

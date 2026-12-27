import { describe, test, expect, vi } from 'vitest';
import { readPool, readIdGroups } from '../src/lib/limited-reads';
const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
describe('Consultas del directorio', () => {
  test('respeta el máximo y conserva la cola aunque falle una tienda', async () => {
    const read = readPool(4),
      signal = new AbortController().signal;
    const order: number[] = [];
    let count = 0,
      max = 0;
    const results = await Promise.allSettled(
      Array.from({ length: 35 }, (_, i) =>
        read(signal, async () => {
          order.push(i);
          count++;
          max = Math.max(max, count);
          try {
            if (i === 1) throw new Error('sin respuesta');
            await pause();
            return i;
          } finally {
            count--;
          }
        }),
      ),
    );
    expect(max).toBe(4);
    expect(order).toEqual(Array.from({ length: 35 }, (_, i) => i));
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
    expect(results.at(-1)).toEqual({ status: 'fulfilled', value: 34 });
  });
  test('rechaza capacidades inválidas', () => {
    for (const cap of [0, -1, 0.5, Infinity]) expect(() => readPool(cap)).toThrow('Límite');
  });
  test('no inicia filas anteriores tras cambiar de página', async () => {
    const run = readPool(1),
      first = new AbortController(),
      queued = new AbortController(),
      last = new AbortController();
    let finish!: () => void;
    const wait = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const stale = vi.fn(async () => 1);
    const a = run(first.signal, async () => {
      await wait;
      return 2;
    });
    await Promise.resolve();
    const b = run(queued.signal, stale),
      c = run(last.signal, async () => 3);
    queued.abort();
    first.abort();
    await expect(b).rejects.toMatchObject({ name: 'AbortError' });
    await expect(run(queued.signal, stale)).rejects.toMatchObject({ name: 'AbortError' });
    finish();
    await expect(a).rejects.toMatchObject({ name: 'AbortError' });
    await expect(c).resolves.toEqual(3);
    expect(stale).not.toHaveBeenCalled();
  });
  const group = Array.from({ length: 1023 }, (_, i) => String(i));
  test('recorre todos los identificadores distintos, con grupos pequeños y sin depender del orden recibido', async () => {
    const lengths: number[] = [];
    const rows = await readIdGroups(
      [...group, '5', '56'],
      new AbortController().signal,
      async (part) => {
        lengths.push(part.length);
        return part.reverse().map((id) => ({ id }));
      },
      'exact',
    );
    expect(Math.max(...lengths)).toBe(40);
    expect(lengths).toHaveLength(26);
    expect(lengths.at(-1)).toBe(23);
    expect(new Set(rows.map((r) => r.id))).toEqual(new Set(group));
  });
  test('no confunde tiendas omitidas o ajenas con una selección válida', async () => {
    for (const rows of [[], [{ id: 'A' }], [{ id: 'A' }, { id: 'A' }], [{ id: 'A' }, { id: 'B' }, { id: 'C' }]]) {
      await expect(readIdGroups(['A', 'B'], new AbortController().signal, async () => rows, 'exact')).rejects.toThrow(
        'lista',
      );
    }
    await expect(readIdGroups(['A', 'B'], new AbortController().signal, async () => [{ id: 'A' }])).resolves.toEqual([
      { id: 'A' },
    ]);
  });
  test('distingue un directorio vacío de uno que descarta un grupo completo', async () => {
    const signal = new AbortController().signal;
    await expect(readIdGroups(group, signal, async () => [], 'all-or-empty')).resolves.toEqual([]);
    for (const missing of ['0', '40', '1000']) {
      await expect(
        readIdGroups(
          group,
          signal,
          async (part) => (part[0] === missing ? [] : part.map((id) => ({ id }))),
          'all-or-empty',
        ),
      ).rejects.toThrow('lista');
    }
  });
  test('cambiar de cuenta cancela el resto de la consulta', async () => {
    const control = new AbortController(),
      groups: number[] = [];
    await expect(
      readIdGroups(group, control.signal, async (part) => {
        groups.push(part.length);
        control.abort();
        return part.map((id) => ({ id }));
      }),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(groups).toEqual([40]);
  });
});
